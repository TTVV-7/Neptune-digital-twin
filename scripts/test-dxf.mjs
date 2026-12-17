// npm run test:dxf: the DXF reader (src/dxf.js) in Node, on the fixtures in scripts/fixtures: an R12
// drawing (POLYLINE and VERTEX with a bulge, blocks inside blocks taking the insert's layer, text,
// a point, a solid, layers off and frozen, no units), an R2000 one in mm (LWPOLYLINE with bulges,
// an ellipse, a spline, MTEXT with its formatting, a block scaled and turned, a dimension drawn from
// its block, a hatch's boundaries, a true-colour layer, an arc mirrored by its extrusion, something
// it doesn't draw), one in feet, and a binary DXF and a DWG refused with a clear message.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ACI, DxfError, aciColour, parseDxf, unitsOf } from '../src/dxf.js';

const FIXTURES = join( import.meta.dirname, 'fixtures' );
const read = name => readFileSync( join( FIXTURES, name ) );

const near = ( a, b, tol = 1 ) => Math.abs( a - b ) <= tol;
const hasPoint = ( points, [ x, y ], tol = 1 ) => points.some( p => near( p[ 0 ], x, tol ) && near( p[ 1 ], y, tol ) );
const onLayer = ( drawing, layer ) => drawing.lines.filter( l => l.layer === layer );

test( 'the colour index: AutoCAD\'s 256 colours', () => {

	assert.equal( ACI.length, 256 );
	assert.equal( aciColour( 1 ), '#ff0000' );
	assert.equal( aciColour( 2 ), '#ffff00' );
	assert.equal( aciColour( 3 ), '#00ff00' );
	assert.equal( aciColour( 5 ), '#0000ff' );
	assert.equal( aciColour( 7 ), '#ffffff' );
	assert.equal( aciColour( 8 ), '#414141' );
	assert.equal( aciColour( 9 ), '#808080' );
	assert.equal( aciColour( 10 ), '#ff0000' );
	assert.equal( aciColour( 11 ), '#ff7f7f' );
	assert.equal( aciColour( 12 ), '#cc0000' );
	assert.equal( aciColour( 21 ), '#ff9f7f' );
	assert.equal( aciColour( 23 ), '#cc7f66' );
	assert.equal( aciColour( 30 ), '#ff7f00' );
	assert.equal( aciColour( 60 ), '#bfff00' );
	assert.equal( aciColour( 250 ), '#333333' );
	assert.equal( aciColour( 255 ), '#ffffff' );
	// Off is a negative colour: the same colour.
	assert.equal( aciColour( - 6 ), '#ff00ff' );

} );

test( 'units from $INSUNITS', () => {

	assert.deepEqual( unitsOf( 4 ), { key: 'mm', name: 'millimetres', metres: 0.001 } );
	assert.equal( unitsOf( 2 ).key, 'ft' );
	assert.equal( unitsOf( 2 ).metres, 0.3048 );
	assert.equal( unitsOf( 6 ).key, 'm' );
	assert.equal( unitsOf( 21 ).key, 'us-ft' );
	assert.equal( unitsOf( 0 ), null );
	assert.equal( unitsOf( undefined ), null );

} );

test( 'R12: polyline with a bulge, nested blocks on the insert\'s layer, text, point, solid, layers off and frozen', () => {

	const d = parseDxf( read( 'r12-building-mm.dxf' ) );
	assert.equal( d.version, 'AC1009' );
	assert.equal( d.units, null, 'no $INSUNITS: unitless' );
	const layer = name => d.layers.find( l => l.name === name );
	assert.deepEqual( d.layers.map( l => l.name ), [ '0', 'WALLS', 'TEXT', 'DOORS', 'HIDDEN-OFF', 'FROZEN' ] );
	assert.deepEqual( layer( 'WALLS' ), { name: 'WALLS', colour: '#ff0000', aci: 1, on: true, frozen: false, locked: false } );
	assert.equal( layer( 'HIDDEN-OFF' ).on, false );
	assert.equal( layer( 'HIDDEN-OFF' ).colour, '#ff00ff' );
	assert.equal( layer( 'FROZEN' ).frozen, true );
	assert.equal( layer( 'FROZEN' ).colour, '#414141' );

	// The outline, closed, its east end a semicircle out to x = 20000.
	const walls = onLayer( d, 'WALLS' );
	const outline = walls.find( l => l.closed && l.from === 'polyline' );
	assert.ok( outline, 'the closed polyline' );
	assert.ok( hasPoint( outline.points, [ 20000, 6000 ] ), 'the bulge reaches east to (20000, 6000)' );
	assert.ok( hasPoint( outline.points, [ 0, 12000 ] ) );
	assert.ok( outline.points.every( p => p[ 0 ] <= 20000.5 ) );
	assert.ok( walls.some( l => l.from === 'line' && hasPoint( l.points, [ 7000, 0 ] ) && hasPoint( l.points, [ 7000, 12000 ] ) ) );
	// A solid's outline: corners 1, 2, 4, 3.
	const solid = walls.find( l => l.from === 'solid' );
	assert.deepEqual( solid.points, [ [ 18000, 0 ], [ 20000, 0 ], [ 20000, 500 ], [ 18000, 500 ] ] );
	assert.equal( solid.closed, true );
	assert.deepEqual( d.circles, [ { layer: 'WALLS', centre: [ 3000, 6000 ], radius: 500 } ] );
	const ring = walls.find( l => l.from === 'circle' );
	assert.equal( ring.smooth.length, ring.points.length, 'a circle is all curve' );
	assert.equal( walls.find( l => l.from === 'line' ).smooth, undefined, 'a line has no curve' );

	// The double door: two doors in a block, turned 90° and put in the west wall at (0, 5000); drawn on
	// layer 0 in the blocks, so on DOORS.
	const doors = onLayer( d, 'DOORS' );
	assert.equal( doors.length, 4, 'two leaves and two swings' );
	assert.ok( doors.some( l => hasPoint( l.points, [ 0, 5000 ] ) && hasPoint( l.points, [ - 900, 5000 ] ) ), 'the first leaf runs west' );
	assert.ok( doors.some( l => hasPoint( l.points, [ 0, 6800 ] ) && hasPoint( l.points, [ - 900, 6800 ] ) ), 'the second leaf, mirrored, too' );
	// The first swing: from the leaf's end round to the wall, radius 900 about (0, 5000).
	const swing = doors.find( l => l.from === 'arc' && hasPoint( l.points, [ 0, 5900 ] ) );
	assert.ok( swing, 'the first swing' );
	assert.ok( swing.points.every( p => near( Math.hypot( p[ 0 ], p[ 1 ] - 5000 ), 900, 0.5 ) ) );

	assert.deepEqual( d.texts.map( t => [ t.layer, t.text ] ), [ [ 'TEXT', 'OFFICE Ø150' ], [ 'TEXT', 'GRID A' ] ] );
	assert.deepEqual( d.texts[ 0 ].at, [ 1000, 1000 ] );
	assert.equal( d.texts[ 0 ].height, 350 );
	assert.equal( d.texts[ 0 ].rotation, 0 );
	assert.equal( d.texts[ 0 ].align, 'left' );
	// Centred: on its alignment point, turned 90°.
	assert.deepEqual( d.texts[ 1 ].at, [ 10500, 6000 ] );
	assert.equal( d.texts[ 1 ].align, 'center' );
	assert.equal( d.texts[ 1 ].rotation, 90 );
	assert.deepEqual( d.points, [ { layer: 'TEXT', at: [ 7000, 6000 ] } ] );
	assert.ok( onLayer( d, 'HIDDEN-OFF' ).length === 1 && onLayer( d, 'FROZEN' ).length === 1, 'layers off and frozen are still read' );
	assert.deepEqual( d.extents, { min: [ - 900, 0 ], max: [ 20000, 12000 ] }, 'paper space left out' );
	assert.equal( d.counts.WALLS, 4 );
	assert.ok( d.warnings.includes( 'Left out: 1 paper space entity' ) );
	assert.equal( d.counts.DOORS, 1, 'one insert' );

} );

test( 'R2000 in mm: bulges, ellipse, spline, MTEXT, a scaled and turned block, a dimension, a hatch', () => {

	const d = parseDxf( read( 'r2000-site-mm.dxf' ) );
	assert.equal( d.version, 'AC1015' );
	assert.deepEqual( d.units, { key: 'mm', name: 'millimetres', metres: 0.001 } );
	const layer = name => d.layers.find( l => l.name === name );
	assert.equal( layer( 'C-TRENCH' ).colour, '#3d9bff', 'a true colour wins over the index' );
	assert.equal( layer( 'C-PIT' ).colour, '#ff7f00' );

	// The slot: round ends out to x = 10000 and x = 0, at y = 3000.
	const pit = onLayer( d, 'C-PIT' ).find( l => l.from === 'polyline' );
	assert.equal( pit.closed, true );
	assert.ok( hasPoint( pit.points, [ 10000, 3000 ] ) );
	assert.ok( hasPoint( pit.points, [ 0, 3000 ] ) );
	assert.ok( pit.points.every( p => p[ 1 ] >= - 0.5 && p[ 1 ] <= 6000.5 ) );
	// Its corners are its own; the points round its ends are along the curve (smooth), for snaps.
	const index = q => pit.points.findIndex( p => Math.abs( p[ 0 ] - q[ 0 ] ) < 1 && Math.abs( p[ 1 ] - q[ 1 ] ) < 1 );
	for ( const corner of [ [ 3000, 0 ], [ 7000, 0 ], [ 7000, 6000 ], [ 3000, 6000 ] ] ) assert.ok( ! pit.smooth.includes( index( corner ) ), `${ corner } is a corner` );
	assert.ok( pit.smooth.includes( index( [ 10000, 3000 ] ) ) );
	assert.equal( pit.smooth.length, pit.points.length - 4 );

	// The trench's bend: a quarter circle about (10000, 15000), through its middle at -45°.
	const trench = onLayer( d, 'C-TRENCH' ).find( l => l.from === 'polyline' );
	assert.equal( trench.closed, false );
	assert.deepEqual( trench.points[ 0 ], [ 0, 10000 ] );
	assert.deepEqual( trench.points.at( - 1 ), [ 15000, 15000 ] );
	assert.ok( hasPoint( trench.points, [ 10000 + 5000 * Math.SQRT1_2, 15000 - 5000 * Math.SQRT1_2 ], 2 ) );

	// The ellipse, 4 m by 2 m.
	const tank = onLayer( d, 'C-PIT' ).find( l => l.from === 'ellipse' );
	assert.ok( tank.closed );
	assert.ok( hasPoint( tank.points, [ 22000, 3000 ] ) && hasPoint( tank.points, [ 20000, 4000 ] ) && hasPoint( tank.points, [ 18000, 3000 ] ) );

	// The spline (a cubic Bézier): its ends and its middle.
	const drain = onLayer( d, 'C-TRENCH' ).find( l => l.from === 'spline' );
	assert.deepEqual( drain.points[ 0 ], [ 0, 20000 ] );
	assert.deepEqual( drain.points.at( - 1 ), [ 12000, 20000 ] );
	assert.ok( hasPoint( drain.points, [ 6000, 20000 ], 2 ) );

	// MTEXT, its formatting taken out.
	const notes = d.texts.filter( t => t.layer === 'A-ANNO' );
	assert.equal( notes[ 0 ].text, 'PIT P1\nDEPTH 2.5 m 1/2' );
	assert.equal( notes[ 0 ].height, 500 );
	assert.equal( notes[ 0 ].align, 'left' );
	assert.equal( notes[ 0 ].valign, 'top' );
	assert.equal( notes[ 1 ].text, 'TANK T1' );
	assert.equal( notes[ 1 ].rotation, 90, 'turned by its direction' );
	assert.equal( notes[ 1 ].align, 'center' );
	assert.equal( notes[ 1 ].valign, 'middle' );

	// The columns: a block of two in a block, scaled twice and turned 90°, at (25000, 0): 800 mm
	// squares about (25000, 0) and (25000, 12000), on S-COLS.
	const columns = onLayer( d, 'S-COLS' );
	assert.equal( columns.length, 2 );
	const square = columns.find( l => hasPoint( l.points, [ 24600, 11600 ] ) );
	assert.ok( square && square.closed );
	assert.ok( hasPoint( square.points, [ 25400, 12400 ] ) );
	assert.ok( columns.some( l => hasPoint( l.points, [ 24600, - 400 ] ) && hasPoint( l.points, [ 25400, 400 ] ) ) );

	// The dimension, from its block: its line, extension lines and text, on its layer.
	const dims = onLayer( d, 'A-DIMS' );
	assert.equal( dims.length, 3 );
	assert.ok( dims.some( l => hasPoint( l.points, [ 0, - 1000 ] ) && hasPoint( l.points, [ 10000, - 1000 ] ) ) );
	assert.deepEqual( d.texts.filter( t => t.layer === 'A-DIMS' ).map( t => t.text ), [ '10000' ] );

	// The hatch: its two boundaries, outlines only.
	const hatch = onLayer( d, 'A-HATCH' );
	assert.equal( hatch.length, 2 );
	assert.ok( hatch.every( l => l.from === 'hatch' && l.closed ) );
	assert.ok( hatch.some( l => hasPoint( l.points, [ 34000, 14000 ] ) ) );
	assert.ok( hatch.some( l => hasPoint( l.points, [ 42000, 12000 ] ) && hasPoint( l.points, [ 44000, 10000 ] ) ) );

	// An arc with its extrusion down the Z axis: mirrored, from (35000, 0) round to (36000, 1000).
	const mirrored = onLayer( d, 'C-PIT' ).find( l => l.from === 'arc' );
	assert.ok( hasPoint( mirrored.points, [ 35000, 0 ] ) && hasPoint( mirrored.points, [ 36000, 1000 ] ) );
	assert.ok( mirrored.points.every( p => p[ 0 ] >= 34999 && p[ 1 ] >= - 1 ) );

	assert.ok( d.warnings.some( w => /3DSOLID/.test( w ) ), 'says what it left out' );

} );

test( 'R2000 in feet', () => {

	const d = parseDxf( read( 'r2000-lot-ft.dxf' ).toString( 'utf8' ) );
	assert.deepEqual( d.units, { key: 'ft', name: 'feet', metres: 0.3048 } );
	const lot = onLayer( d, 'LOT' );
	assert.equal( lot.length, 1 );
	assert.deepEqual( lot[ 0 ].points, [ [ 0, 0 ], [ 100, 0 ], [ 100, 50 ], [ 0, 50 ] ] );
	assert.deepEqual( d.texts[ 0 ], { layer: 'NOTES', at: [ 50, 25 ], height: 2.5, rotation: 0, text: 'LOT 12', align: 'center', valign: 'middle' } );
	assert.deepEqual( d.extents, { min: [ 0, 0 ], max: [ 100, 50 ] } );

} );

test( 'binary DXF and DWG are refused, saying what to do', () => {

	assert.throws( () => parseDxf( read( 'binary.dxf' ) ), err => err instanceof DxfError && /binary/i.test( err.message ) && /ASCII/.test( err.message ) );
	assert.throws( () => parseDxf( Buffer.from( 'AC1032\0\0\0\0\0\0\u0001' ) ), err => err instanceof DxfError && /DWG/.test( err.message ) && /DXF/.test( err.message ) );
	assert.throws( () => parseDxf( 'hello, world' ), err => err instanceof DxfError && /not a DXF/i.test( err.message ) );

} );

// A drawing of just these entities.
const dxfOf = ( ...entities ) => `0\nSECTION\n2\nENTITIES\n${ entities.join( '' ) }0\nENDSEC\n0\nEOF\n`;
const lwpolyline = bulge => `0\nLWPOLYLINE\n8\nA\n90\n2\n70\n0\n10\n1\n20\n0\n42\n${ bulge }\n10\n-1\n20\n0\n`;
const hatchLoop = bulge => `0\nHATCH\n8\nH\n10\n0\n20\n0\n30\n0\n2\nSOLID\n70\n1\n71\n0\n91\n1\n92\n2\n72\n1\n73\n1\n93\n2\n10\n1\n20\n0\n42\n${ bulge }\n10\n-1\n20\n0\n42\n0\n97\n0\n75\n0\n76\n1\n98\n0\n`;

// All but (at most) one of the points are r from (cx, cy), spanning the y range given.
function isArc( points, [ cx, cy ], r, [ y0, y1 ] ) {

	const arc = points.filter( p => Math.abs( Math.hypot( p[ 0 ] - cx, p[ 1 ] - cy ) - r ) < 1e-6 );
	assert.ok( arc.length >= points.length - 1, `points on the circle about (${ cx }, ${ cy }) r ${ r }: ${ JSON.stringify( points ) }` );
	const ys = arc.map( p => p[ 1 ] );
	assert.ok( Math.abs( Math.min( ...ys ) - y0 ) < 0.01 && Math.abs( Math.max( ...ys ) - y1 ) < 0.01, `y from ${ y0 } to ${ y1 }: ${ Math.min( ...ys ) }..${ Math.max( ...ys ) }` );

}

test( 'bulges over 1 (arcs past half a circle): the centre on the right side', () => {

	// (1, 0) to (-1, 0), bulge 2: 253.7° counterclockwise about (0, 0.75), radius 1.25, over the top.
	let d = parseDxf( dxfOf( lwpolyline( 2 ) ) );
	let line = d.lines[ 0 ];
	isArc( line.points, [ 0, 0.75 ], 1.25, [ 0, 2 ] );
	assert.deepEqual( line.points[ 0 ], [ 1, 0 ] );
	assert.deepEqual( line.points.at( - 1 ), [ - 1, 0 ] );
	assert.ok( Math.hypot( line.points.at( - 2 )[ 0 ] + 1, line.points.at( - 2 )[ 1 ] ) < 0.3, 'it ends at the next vertex, not a jump to it' );
	assert.ok( Math.abs( d.extents.min[ 1 ] ) < 1e-9 && Math.abs( d.extents.max[ 1 ] - 2 ) < 0.01, JSON.stringify( d.extents ) );

	// Bulge -2: the mirror, underneath.
	d = parseDxf( dxfOf( lwpolyline( - 2 ) ) );
	isArc( d.lines[ 0 ].points, [ 0, - 0.75 ], 1.25, [ - 2, 0 ] );

	// tan(3π/8) = 2.414: three quarters of a circle about (0, 1), radius √2.
	d = parseDxf( dxfOf( lwpolyline( Math.tan( 3 * Math.PI / 8 ) ) ) );
	isArc( d.lines[ 0 ].points, [ 0, 1 ], Math.SQRT2, [ 0, 1 + Math.SQRT2 ] );
	assert.ok( Math.abs( d.extents.max[ 1 ] - ( 1 + Math.SQRT2 ) ) < 0.01 && Math.abs( d.extents.min[ 0 ] + Math.SQRT2 ) < 0.01, JSON.stringify( d.extents ) );

	// The same in a hatch's polyline boundary.
	for ( const [ bulge, centre, r, ys ] of [ [ 2, [ 0, 0.75 ], 1.25, [ 0, 2 ] ], [ Math.tan( 3 * Math.PI / 8 ), [ 0, 1 ], Math.SQRT2, [ 0, 1 + Math.SQRT2 ] ] ] ) {

		d = parseDxf( dxfOf( hatchLoop( bulge ) ) );
		line = d.lines[ 0 ];
		assert.equal( line.from, 'hatch' );
		assert.ok( line.closed );
		isArc( line.points, centre, r, ys );
		assert.ok( Math.hypot( line.points.at( - 1 )[ 0 ] + 1, line.points.at( - 1 )[ 1 ] ) < 0.3, 'the arc ends next to (-1, 0)' );

	}

} );

test( 'MTEXT: spaces at the 250-character chunk joins kept, \\P a new paragraph', () => {

	const mtext = '0\nMTEXT\n8\nA\n10\n0\n20\n0\n40\n1\n3\nCONTRACTOR TO VERIFY \n1\nALL DIMENSIONS\n'
		+ '0\nMTEXT\n8\nA\n10\n0\n20\n0\n40\n1\n3\nSLAB\n1\n THK\n'
		+ '0\nMTEXT\n8\nA\n10\n0\n20\n0\n40\n1\n1\nSLAB\\P12;THK \\pxi-3,l3;LIST\n';
	const d = parseDxf( dxfOf( mtext ) );
	assert.deepEqual( d.texts.map( t => t.text ), [ 'CONTRACTOR TO VERIFY ALL DIMENSIONS', 'SLAB THK', 'SLAB\n12;THK LIST' ] );

} );

test( 'TEXT aligned (72 = 3) and fit (72 = 5): at its first point, left, turned along to its second', () => {

	const text = ( h, x2, y2, word ) => `0\nTEXT\n8\nA\n10\n2\n20\n3\n40\n1\n72\n${ h }\n11\n${ x2 }\n21\n${ y2 }\n1\n${ word }\n`;
	const d = parseDxf( dxfOf( text( 3, 12, 3, 'ALIGNED' ), text( 5, 2, 13, 'FIT' ), text( 1, 12, 3, 'CENTRED' ) ) );
	const [ aligned, fit, centred ] = d.texts;
	assert.deepEqual( [ aligned.at, aligned.align, aligned.valign, aligned.rotation ], [ [ 2, 3 ], 'left', 'baseline', 0 ] );
	assert.deepEqual( [ fit.at, fit.align, fit.valign, fit.rotation ], [ [ 2, 3 ], 'left', 'baseline', 90 ] );
	assert.deepEqual( [ centred.at, centred.align ], [ [ 12, 3 ], 'center' ] );

} );

test( 'survey coordinates with strays at 0, 0 and miles off: they\'re left out, the extents are the drawing\'s', () => {

	const line = ( x, y, x2, y2 ) => `0\nLINE\n8\nA\n10\n${ x }\n20\n${ y }\n11\n${ x2 }\n21\n${ y2 }\n`;
	const site = Array.from( { length: 40 }, ( _, i ) => line( 496300 + i * 3, 5461200, 496300 + i * 3, 5461300 ) );
	const strays = [ line( 258, 3580, 358, 3580 ), line( 0, 0, 1, 1 ), line( 3886025, 5461300, 3886026, 5461300 ) ];
	const text = '0\nTEXT\n8\nA\n10\n0\n20\n0\n40\n1\n1\nORIGIN\n';
	const d = parseDxf( dxfOf( ...site, ...strays, text ) );
	assert.equal( d.lines.length, 40 );
	assert.equal( d.texts.length, 0 );
	assert.deepEqual( d.extents, { min: [ 496300, 5461200 ], max: [ 496417, 5461300 ] } );
	assert.ok( d.warnings.includes( 'Left out: 4 far from the rest of the drawing' ), d.warnings.join( '; ' ) );

	// A drawing spread out evenly keeps all of it; so does one with too little in it to tell.
	const spread = parseDxf( dxfOf( ...Array.from( { length: 30 }, ( _, i ) => line( i * 1000, 0, i * 1000 + 5, 5 ) ) ) );
	assert.equal( spread.lines.length, 30 );
	const few = parseDxf( dxfOf( line( 0, 0, 1, 1 ), line( 500000, 5000000, 500001, 5000001 ) ) );
	assert.equal( few.lines.length, 2 );

} );

test( 'elevations: contours\' elevations, a 3D polyline\'s and a line\'s own Zs, a point, text and a block inserted at a Z', () => {

	const d = parseDxf( read( 'r2010-utilities-z-m.dxf' ) );
	assert.deepEqual( d.zRange, { min: 0, max: 19 } );
	const contours = onLayer( d, 'C-TOPO-MAJR' );
	assert.deepEqual( contours.map( l => l.z ), [ [ 18, 18, 18 ], [ 19, 19, 19 ] ] );
	const [ main, service, rim ] = onLayer( d, 'C-WATR' );
	assert.deepEqual( main.z, [ 17.2, 16.4, 16 ] );
	assert.deepEqual( service.z, [ 15.5, 15 ] );
	// The block's rim at 0.3 in it, inserted at 17.0.
	assert.ok( rim.z.every( z => near( z, 17.3, 1e-9 ) ) );
	assert.equal( d.circles[ 0 ].z, 17.3 );
	assert.equal( d.points[ 0 ].z, 18.45 );
	assert.equal( d.texts[ 0 ].z, 18.45 );
	// A 2D line has none.
	assert.equal( onLayer( d, 'C-ANNO' )[ 0 ].z, undefined );
	// A 2D drawing has no range.
	assert.equal( parseDxf( read( 'r2000-site-mm.dxf' ) ).zRange, null );

} );
