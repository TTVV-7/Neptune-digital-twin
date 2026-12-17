// npm run test:cad-underlay: a DXF made into a CAD underlay and placed on the site, in Node
// (cad-underlay-design.js, and the drawing layers it brings: cad-layers.js): stored compactly
// (simplified, to the millimetre, packed) and read back the same, in metres whatever the drawing's
// units (mm, feet); placed with the drawing's middle on the view's middle, with its coordinates as
// metres east and north of the site point, or with a point of it on the site point; turned and
// scaled; kept under the size a project can be saved at, hatches and then text left out first; a
// layer per DXF layer in a group of its own, off and frozen ones off; and what get_project and
// view_site say of it.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { parseDxf } from '../src/dxf.js';
import { KIND, LAYOUT_BYTES, MAX_BYTES, ROOM_MARGIN, UNITS, decodeLayer, decodeNumbers, drawingOf, encodeNumbers, makeUnderlay, normalizeUnderlay, placeUnderlay, saveUnderlay, simplifyLine, siteOf, underlayExtentsOnSite, underlayShapes, underlayRoom, underlaySummary, withLayerIds } from '../src/cad-underlay-design.js';
import { addGroupLayers, addLayer, emptyLayers, groupLayers, normaliseLayers, removeGroup, saveLayers, updateLayer } from '../src/cad-layers.js';

const FIXTURES = join( import.meta.dirname, 'fixtures' );
const drawing = name => parseDxf( readFileSync( join( FIXTURES, name ) ) );
const near = ( a, b, tol = 0.002 ) => Math.abs( a - b ) <= tol;
const nearPoint = ( p, q, tol = 0.002 ) => near( p[ 0 ], q[ 0 ], tol ) && near( p[ 1 ], q[ 1 ], tol );

test( 'numbers pack into a short string and back', () => {

	const values = [ 0, 1, - 1, 15, - 16, 16, 1000, - 123456, 2 ** 31, - ( 2 ** 40 ), 7 ];
	const packed = encodeNumbers( values );
	assert.equal( typeof packed, 'string' );
	assert.match( packed, /^[A-Za-z0-9_-]*$/ );
	assert.deepEqual( decodeNumbers( packed ), values );
	assert.equal( encodeNumbers( [] ), '' );
	assert.deepEqual( decodeNumbers( '' ), [] );
	// Small steps take a character or two.
	assert.ok( encodeNumbers( [ 3, - 7, 12 ] ).length <= 4 );

} );

test( 'a line simplified: points within the tolerance of the line through them go', () => {

	const wobbly = [ [ 0, 0 ], [ 1, 0.001 ], [ 2, - 0.001 ], [ 3, 0 ], [ 3, 4 ] ];
	assert.deepEqual( simplifyLine( wobbly, 0.002 ), [ [ 0, 0 ], [ 3, 0 ], [ 3, 4 ] ] );
	assert.deepEqual( simplifyLine( wobbly, 0 ), wobbly );
	// A closed square keeps its four corners.
	const square = [ [ 0, 0 ], [ 0.5, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ] ];
	assert.deepEqual( simplifyLine( square, 0.01, true ), [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ] ] );

} );

test( 'a drawing in mm stored and read back in metres, to the millimetre', () => {

	const d = drawing( 'r2000-site-mm.dxf' );
	const { params, report } = makeUnderlay( d, { name: 'site.dxf' } );
	assert.equal( params.file, 'site.dxf' );
	assert.equal( params.units, 'mm' );
	assert.equal( params.importUnits, 'mm' );
	assert.equal( params.scale, 1 );
	assert.deepEqual( params.extents, d.extents );
	// Only layers with something on them.
	assert.deepEqual( params.layers.map( l => l.name ), [ 'C-PIT', 'C-TRENCH', 'A-ANNO', 'A-DIMS', 'A-HATCH', 'S-COLS' ] );
	assert.ok( report.bytes > 0 && report.bytes === JSON.stringify( params ).length );
	assert.deepEqual( report.dropped, [] );
	const counts = Object.fromEntries( report.layers.map( l => [ l.name, l ] ) );
	assert.equal( counts[ 'C-PIT' ].lines, 3 );
	assert.equal( counts[ 'A-ANNO' ].texts, 2 );
	assert.equal( counts[ 'A-HATCH' ].hatch, 2 );

	// Placed with its base point at the drawing's own (0, 0): metres from there.
	const placed = { ...params, base: [ 0, 0 ] };
	const pit = decodeLayer( placed, placed.layers[ 0 ] );
	const slot = pit.lines.find( l => l.closed && l.points.some( p => nearPoint( p, [ 10, 3 ] ) ) );
	assert.ok( slot, 'the slot, its round end out at 10 m' );
	assert.ok( slot.points.some( p => nearPoint( p, [ 0, 3 ] ) ) );
	// Its corners are corners, the points round its ends along a curve, as the DXF had them.
	const at = q => slot.points.findIndex( p => nearPoint( p, q ) );
	assert.ok( slot.smooth.includes( at( [ 10, 3 ] ) ) && slot.smooth.includes( at( [ 0, 3 ] ) ) );
	for ( const corner of [ [ 3, 0 ], [ 7, 0 ], [ 7, 6 ], [ 3, 6 ] ] ) assert.ok( ! slot.smooth.includes( at( corner ) ), `${ corner }` );
	// Every point is on the millimetre.
	for ( const line of pit.lines ) for ( const p of line.points ) for ( const v of p ) assert.ok( near( v * 1000, Math.round( v * 1000 ), 1e-6 ) );
	const notes = decodeLayer( placed, placed.layers.find( l => l.name === 'A-ANNO' ) ).texts;
	assert.deepEqual( notes.map( t => t.text ), [ 'PIT P1\nDEPTH 2.5 m 1/2', 'TANK T1' ] );
	assert.ok( nearPoint( notes[ 0 ].at, [ 3, 8 ] ) );
	assert.equal( notes[ 0 ].height, 0.5 );
	assert.equal( notes[ 0 ].align, 'left' );
	assert.equal( notes[ 0 ].valign, 'top' );
	assert.equal( notes[ 1 ].rotation, 90 );

	// Saved and loaded: the same.
	const again = normalizeUnderlay( JSON.parse( JSON.stringify( saveUnderlay( placed ) ) ) );
	assert.deepEqual( again, normalizeUnderlay( placed ) );
	assert.deepEqual( decodeLayer( again, again.layers[ 0 ] ), pit );

} );

test( 'a drawing in feet is in metres on the site; its units can be changed after, and scaled', () => {

	const d = drawing( 'r2000-lot-ft.dxf' );
	const { params } = makeUnderlay( d, { name: 'lot.dxf' } );
	assert.equal( params.units, 'ft' );
	const placed = { ...params, base: [ 0, 0 ] };
	const lot = decodeLayer( placed, placed.layers[ 0 ] ).lines[ 0 ];
	assert.ok( nearPoint( lot.points[ 2 ], [ 30.48, 15.24 ] ), '100 ft × 50 ft' );
	const at = { east: 0, north: 0, heading: 0 };
	assert.ok( nearPoint( siteOf( placed, at, [ 100, 50 ] ), [ 30.48, 15.24 ] ) );
	// Read as US survey feet instead: a touch longer.
	const survey = { ...placed, units: 'us-ft' };
	assert.ok( nearPoint( siteOf( survey, at, [ 100, 0 ] ), [ 100 * 1200 / 3937, 0 ], 1e-6 ) );
	// Unitless, the units are guessed from its size (and can be picked): 20000 across is mm.
	const unitless = makeUnderlay( drawing( 'r12-building-mm.dxf' ), { name: 'building.dxf' } );
	assert.equal( unitless.params.units, 'mm' );
	assert.equal( unitless.report.guessedUnits, 'mm', 'a 20000 across drawing is probably in mm' );
	assert.equal( makeUnderlay( drawing( 'r2000-lot-ft.dxf' ), { name: 'b' } ).report.guessedUnits, null, 'its units were given' );
	assert.equal( makeUnderlay( drawing( 'r12-building-mm.dxf' ), { name: 'b', units: 'mm' } ).params.units, 'mm' );
	// Scaled twice: twice as far.
	assert.ok( nearPoint( siteOf( { ...placed, scale: 2 }, at, [ 100, 50 ] ), [ 60.96, 30.48 ] ) );
	assert.equal( UNITS.ft.metres, 0.3048 );

} );

test( 'placed: the middle on the view\'s middle, coordinates as site metres, or a point on the site point', () => {

	const { params } = makeUnderlay( drawing( 'r2000-site-mm.dxf' ), { name: 'site.dxf' } );
	const { min, max } = params.extents;
	const middle = [ ( min[ 0 ] + max[ 0 ] ) / 2, ( min[ 1 ] + max[ 1 ] ) / 2 ];

	// Default: the drawing's middle where the view looks.
	const centred = placeUnderlay( params, 'centre', { centre: { east: 12, north: - 30 } } );
	assert.deepEqual( centred.params.base, middle );
	assert.deepEqual( [ centred.east, centred.north, centred.heading ], [ 12, - 30, 0 ] );
	assert.ok( nearPoint( siteOf( centred.params, centred, middle ), [ 12, - 30 ] ) );
	const box = underlayExtentsOnSite( centred.params, centred );
	assert.ok( near( box.east1 - box.east0, ( max[ 0 ] - min[ 0 ] ) / 1000 ) );
	assert.ok( near( ( box.east0 + box.east1 ) / 2, 12 ) );

	// Surveyed from the site point: (x, y) in the drawing is x m east and y m north (here in mm).
	const survey = placeUnderlay( params, 'origin', {} );
	assert.deepEqual( survey.params.base, [ 0, 0 ] );
	assert.deepEqual( [ survey.east, survey.north, survey.heading ], [ 0, 0, 0 ] );
	assert.ok( nearPoint( siteOf( survey.params, survey, [ 25000, 12000 ] ), [ 25, 12 ] ) );

	// A point of the drawing on the site point.
	const point = placeUnderlay( params, 'point', { point: [ 7000, 3000 ] } );
	assert.deepEqual( point.params.base, [ 7000, 3000 ] );
	assert.ok( nearPoint( siteOf( point.params, point, [ 7000, 3000 ] ), [ 0, 0 ] ) );

	// Turned 90° (clockwise, as a heading): the drawing's +x runs south.
	const turned = { ...survey, heading: 90 };
	assert.ok( nearPoint( siteOf( survey.params, turned, [ 10000, 0 ] ), [ 0, - 10 ] ) );
	assert.ok( nearPoint( drawingOf( survey.params, turned, [ 0, - 10 ] ), [ 10000, 0 ], 0.01 ) );
	// And the local frame decodeLayer gives (east, north as if heading 0) agrees with siteOf.
	const local = decodeLayer( survey.params, survey.params.layers[ 0 ] ).lines[ 0 ].points[ 0 ];
	assert.ok( nearPoint( siteOf( survey.params, survey, [ local[ 0 ] * 1000, local[ 1 ] * 1000 ] ), local ) );

} );

test( 'kept under the size a project can be saved at: hatches, then text, then detail go first', () => {

	// A big drawing: a thousand wiggly lines, a hundred round hatches and a thousand texts.
	const lines = [];
	const texts = [];
	for ( let k = 0; k < 1000; k ++ ) lines.push( { layer: 'TOPO', closed: false, from: 'polyline', points: Array.from( { length: 60 }, ( _, i ) => [ i * 1000, k * 1000 + Math.sin( i ) * 300 + ( i % 7 ) * 3 ] ) } );
	for ( let k = 0; k < 100; k ++ ) lines.push( { layer: 'HATCH', closed: true, from: 'hatch', points: Array.from( { length: 60 }, ( _, i ) => [ k * 3000 + 2000 * Math.cos( i / 60 * 2 * Math.PI ), 2000 * Math.sin( i / 60 * 2 * Math.PI ) ] ) } );
	for ( let k = 0; k < 1000; k ++ ) texts.push( { layer: 'TEXT', at: [ k * 100, 0 ], height: 250, rotation: 0, text: `Spot level ${ k }`, align: 'left', valign: 'baseline' } );
	const big = { version: 'AC1015', units: { key: 'mm', name: 'millimetres', metres: 0.001 }, layers: [ 'TOPO', 'HATCH', 'TEXT' ].map( name => ( { name, colour: '#ffffff', aci: 7, on: true, frozen: false, locked: false } ) ), lines, circles: [], texts, points: [], extents: { min: [ 0, - 300 ], max: [ 59000, 1000300 ] }, counts: {}, warnings: [] };

	const all = makeUnderlay( big, { name: 'big.dxf', maxBytes: 10e6 } );
	assert.deepEqual( all.report.dropped, [] );
	const tight = makeUnderlay( big, { name: 'big.dxf', maxBytes: Math.round( all.report.bytes * 0.97 ) } );
	assert.deepEqual( tight.report.dropped, [ 'hatch' ], 'hatches go first' );
	assert.ok( tight.report.bytes <= all.report.bytes * 0.97 );
	assert.ok( tight.report.warnings.some( w => /hatch/i.test( w ) ) );
	const tighter = makeUnderlay( big, { name: 'big.dxf', maxBytes: Math.round( all.report.bytes * 0.6 ) } );
	assert.deepEqual( tighter.report.dropped.slice( 0, 2 ), [ 'hatch', 'text' ] );
	assert.ok( tighter.report.bytes <= all.report.bytes * 0.6 );
	assert.ok( tighter.report.tolerance > all.report.tolerance, 'and then less detail' );
	// The default budget keeps a project under the 1 MB a project can be saved at.
	const fits = makeUnderlay( big, { name: 'big.dxf' } );
	assert.ok( fits.report.bytes < 900000, `${ fits.report.bytes } bytes` );
	assert.equal( fits.report.fits, true );

	// The room a project has for one: 1 MB less the project without it, less a margin; MAX_BYTES at
	// the most, none when it's full.
	assert.equal( LAYOUT_BYTES, 1024 * 1024 );
	assert.equal( underlayRoom( 2000 ), MAX_BYTES );
	assert.equal( underlayRoom( 600000 ), LAYOUT_BYTES - 600000 - ROOM_MARGIN );
	assert.equal( underlayRoom( 2e6 ), 0 );
	// A project with 600 kB in it already: the drawing simplified further to fit what's left.
	const room = underlayRoom( 600000 );
	const crowded = makeUnderlay( big, { name: 'big.dxf', maxBytes: room } );
	assert.ok( crowded.report.bytes <= room && crowded.report.fits );
	assert.ok( crowded.report.tolerance >= fits.report.tolerance );
	// Even the coarsest try doesn't fit: said plainly, and not to be imported.
	const full = makeUnderlay( big, { name: 'big.dxf', maxBytes: 5000 } );
	assert.equal( full.report.fits, false );
	assert.ok( full.report.warnings.some( w => /^Too big for this project: even with its hatch and text left out and its lines simplified to 1000 mm it's \d+ kB, and the project has room for 5 kB more\. Untick layers/.test( w ) ), full.report.warnings.join( ' | ' ) );

} );

test( 'a layer of its own for each DXF layer, in the underlay\'s group; off and frozen ones off', () => {

	const { params } = makeUnderlay( drawing( 'r12-building-mm.dxf' ), { name: 'building.dxf', units: 'mm' } );
	assert.deepEqual( params.layers.map( l => [ l.name, l.colour, !! l.off ] ), [
		[ 'WALLS', '#ff0000', false ], [ 'TEXT', '#00ff00', false ], [ 'DOORS', '#0000ff', false ], [ 'HIDDEN-OFF', '#ff00ff', true ], [ 'FROZEN', '#414141', true ],
	] );

	let state = addLayer( emptyLayers(), { name: 'Existing services' } ).state;
	state = { ...state, current: 'l1' };
	const added = addGroupLayers( state, 'iabc12345', params.layers.map( l => ( { name: l.name, colour: l.colour, shown: ! l.off } ) ) );
	state = added.state;
	assert.equal( added.ids.length, 5 );
	assert.equal( state.current, 'l1', 'the current layer stays yours' );
	assert.deepEqual( groupLayers( state, 'iabc12345' ).map( l => [ l.name, l.shown ] ), [ [ 'WALLS', true ], [ 'TEXT', true ], [ 'DOORS', true ], [ 'HIDDEN-OFF', false ], [ 'FROZEN', false ] ] );
	// Names are unique within a group, not across: a second drawing's WALLS is WALLS too.
	const second = addGroupLayers( state, 'idef67890', [ { name: 'WALLS', colour: '#ff0000' }, { name: 'Existing services' } ] );
	assert.deepEqual( groupLayers( second.state, 'idef67890' ).map( l => l.name ), [ 'WALLS', 'Existing services' ] );
	// A drawing's layer can't be the current one.
	assert.equal( normaliseLayers( { ...saveLayers( state ), current: added.ids[ 0 ] } ).current, null );
	// Saved with their group, and loaded the same.
	const saved = saveLayers( updateLayer( state, added.ids[ 0 ], { locked: true, colour: '#123456' } ) );
	assert.deepEqual( saved.layers[ 1 ], { id: added.ids[ 0 ], name: 'WALLS', colour: '#123456', locked: true, group: 'iabc12345' } );
	assert.deepEqual( normaliseLayers( JSON.parse( JSON.stringify( saved ) ) ).layers[ 1 ].group, 'iabc12345' );
	// Defpoints (dimensions' definition points, never plotted) comes in off.
	const defpoints = makeUnderlay( { ...drawing( 'r2000-lot-ft.dxf' ), lines: [ { layer: 'Defpoints', points: [ [ 0, 0 ], [ 1, 1 ] ], closed: false, from: 'line' } ], texts: [], layers: [ { name: 'Defpoints', colour: '#ffffff', aci: 7, on: true, frozen: false, locked: false } ] }, { name: 'd' } );
	assert.equal( defpoints.params.layers[ 0 ].off, true );
	// More than a hundred layers in a drawing is fine: the hundred is for your own.
	const many = addGroupLayers( emptyLayers(), 'ibig', Array.from( { length: 250 }, ( _, i ) => ( { name: `L${ i }` } ) ) );
	assert.equal( normaliseLayers( saveLayers( many.state ) ).layers.length, 250 );
	// Taken away with the underlay; yours stay.
	assert.deepEqual( removeGroup( state, 'iabc12345' ).layers.map( l => l.name ), [ 'Existing services' ] );

	// The ids kept in the underlay's params, layer by layer.
	const withIds = withLayerIds( params, added.ids );
	assert.deepEqual( withIds.layers.map( l => l.id ), added.ids );
	assert.deepEqual( normalizeUnderlay( saveUnderlay( withIds ) ).layers.map( l => l.id ), added.ids );

} );

test( 'get_project\'s summary and view_site\'s lines', () => {

	const { params } = makeUnderlay( drawing( 'r2000-site-mm.dxf' ), { name: 'site.dxf' } );
	const placed = placeUnderlay( params, 'origin', {} );
	let state = emptyLayers();
	const added = addGroupLayers( state, 'iu1', placed.params.layers.map( l => ( { name: l.name, colour: l.colour } ) ) );
	state = updateLayer( added.state, added.ids[ 1 ], { shown: false } );
	const item = { kind: KIND, name: 'site', id: 'iu1', east: placed.east, north: placed.north, up: null, heading: 0, params: saveUnderlay( withLayerIds( placed.params, added.ids ) ) };
	const said = underlaySummary( item, state );
	assert.equal( said.file, 'site.dxf' );
	assert.equal( said.units, 'mm' );
	assert.equal( said.elevation, 'on the ground' );
	assert.deepEqual( said.base_point, { x: 0, y: 0, east: 0, north: 0 } );
	assert.deepEqual( said.layers.find( l => l.name === 'C-TRENCH' ), { name: 'C-TRENCH', colour: '#3d9bff', lines: 2, shown: false } );
	assert.ok( near( said.extents.east[ 1 ], 44 ) && said.extents.north[ 1 ] > 21 && said.extents.north[ 1 ] < 21.5 );
	assert.ok( near( said.extents.east[ 0 ], 0 ) && near( said.extents.north[ 0 ], - 1.2 ) );
	assert.equal( JSON.stringify( said ).includes( params.layers[ 0 ].lines.slice( 0, 12 ) ), false, 'no packed geometry' );

	const shapes = underlayShapes( item, state );
	assert.ok( shapes.length > 5 );
	assert.ok( shapes.every( s => s.type === 'line' && s.points.length >= 2 && Array.isArray( s.colour ) ) );
	assert.ok( ! shapes.some( s => s.layer === 'C-TRENCH' ), 'a layer that\'s off isn\'t drawn' );
	assert.ok( shapes.some( s => s.layer === 'C-PIT' && s.points.some( p => nearPoint( p, [ 10, 3 ], 0.05 ) ) ) );
	// A cap on how much it draws.
	assert.ok( underlayShapes( item, state, { maxPoints: 50 } ).reduce( ( n, s ) => n + s.points.length, 0 ) <= 60 );

} );

test( 'elevations kept: each point\'s Z stored to the millimetre and read back in its units; useZ saved', () => {

	const { params, report } = makeUnderlay( drawing( 'r2010-utilities-z-m.dxf' ), { name: 'utilities.dxf' } );
	assert.ok( report.fits );
	assert.deepEqual( params.zRange, { min: 0, max: 19 } );
	const saved = normalizeUnderlay( JSON.parse( JSON.stringify( { ...params, useZ: true } ) ) );
	assert.equal( saved.useZ, true );
	const layer = name => decodeLayer( saved, saved.layers.find( l => l.name === name ) );
	assert.deepEqual( layer( 'C-TOPO-MAJR' ).lines.map( l => l.z ), [ [ 18, 18, 18 ], [ 19, 19, 19 ] ] );
	const water = layer( 'C-WATR' );
	assert.deepEqual( water.lines[ 0 ].z, [ 17.2, 16.4, 16 ] );
	assert.deepEqual( water.lines[ 1 ].z, [ 15.5, 15 ] );
	assert.equal( water.circles[ 0 ].z, 17.3 );
	const spot = layer( 'C-SPOT' );
	assert.deepEqual( spot.pointZ, [ 18.45 ] );
	assert.equal( spot.texts[ 0 ].z, 18.45 );
	assert.equal( layer( 'C-ANNO' ).lines[ 0 ].z, undefined );
	// Its units changed to feet: its Zs are feet too (its scale is for plan only).
	const feet = normalizeUnderlay( { ...saved, units: 'ft', scale: 2 } );
	assert.ok( Math.abs( decodeLayer( feet, feet.layers.find( l => l.name === 'C-WATR' ) ).lines[ 0 ].z[ 0 ] - 17.2 * 0.3048 ) < 1e-6 );
	// Without a range, useZ isn't kept.
	assert.equal( normalizeUnderlay( { ...saved, zRange: undefined } ).useZ, undefined );
	// get_project says so.
	const summary = underlaySummary( { kind: KIND, east: 0, north: 0, up: - 10, heading: 0, params: saved } );
	assert.match( summary.elevation, /^at its own elevations \(Z 0 to 19 m\), its Z 0 at -10 m above the site point$/ );
	assert.deepEqual( summary.z_range, { min: 0, max: 19, units: 'm' } );

} );

test( 'a sloping 3D line keeps its bends in Z when simplified', () => {

	// Straight on plan, bent in elevation: the middle point stays.
	const kept = simplifyLine( [ [ 0, 0, 0, 10 ], [ 5, 0, 0, 12 ], [ 10, 0, 0, 10 ] ], 0.01 );
	assert.equal( kept.length, 3 );
	// Straight in 3D: it goes.
	assert.equal( simplifyLine( [ [ 0, 0, 0, 10 ], [ 5, 0, 0, 11 ], [ 10, 0, 0, 12 ] ], 0.01 ).length, 2 );

} );
