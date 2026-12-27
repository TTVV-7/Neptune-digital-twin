// City Drive's wind turbines, pylons with their wires, and solar farms (power-plan.js, power.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { planPower, powerTest, turbineSize } from '../src/drive-app/city/power-plan.js';
import { buildPower, holds } from '../src/drive-app/city/power.js';

const power = ( cls, tags = {}, id = undefined ) => ( { id, subtype: 'power', class: cls, source_tags: JSON.stringify( { power: cls, ...tags } ) } );
const WIND = { 'generator:source': 'wind', 'generator:method': 'wind_turbine' };

test( 'a turbine is as big as the map has it, or as one of its power is', () => {

	assert.deepEqual( turbineSize( power( 'generator', { ...WIND, 'height:hub': '95', 'rotor:diameter': '112' } ) ), [ 95, 112 ] );
	const [ hub, wide ] = turbineSize( power( 'generator', { ...WIND, 'generator:output:electricity': '3 MW' } ) );
	assert.ok( wide > 85 && wide < 110 && hub > 75 && hub < 110 );
	const small = turbineSize( power( 'generator', { ...WIND, 'generator:output:electricity': '100 kW' } ) );
	assert.ok( small[ 1 ] < 22 && small[ 0 ] >= small[ 1 ] / 2 + 6 );
	// (Its whole height, to the tip of a blade.)
	assert.deepEqual( turbineSize( power( 'generator', { ...WIND, height: '150', 'rotor:diameter': '100' } ) ), [ 100, 100 ] );

} );

// A line going east with a bend at its third pylon, cut in two at a tile's edge between two of them, and one piece the other way round.
const at = [ [ - 600, 0 ], [ - 300, 0 ], [ 0, 0 ], [ 250, 250 ], [ 500, 500 ] ], line = { voltage: '400000' };
const things = [ ...at.map( spot => [ 1, spot, power( 'power_tower' ) ] ), [ 2, [ at[ 0 ], at[ 1 ], [ - 150, 0 ] ], power( 'power_line', line, 'w1' ) ], [ 2, [ at[ 4 ], at[ 3 ], at[ 2 ], [ - 150, 0 ] ], power( 'power_line', line, 'w1' ) ] ];

test( 'wires go from each pylon to the next, over a cut in the line, and pylons stand square to them', () => {

	const { pylons, spans } = planPower( things, { half: 1000 } );
	assert.equal( pylons.length, 5 );
	assert.equal( spans.length, 4 );
	for ( const [ a, b ] of spans ) assert.ok( Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) < 360 );
	const turn = i => pylons.find( p => p[ 0 ] === at[ i ][ 0 ] )[ 3 ], same = ( a, b ) => Math.abs( Math.sin( a - b ) ) < 0.01;
	assert.ok( same( turn( 1 ), Math.PI / 2 ) && same( turn( 4 ), Math.PI / 4 ) && same( turn( 2 ), Math.PI * 3 / 8 ) );
	assert.equal( pylons[ 0 ][ 2 ], 50 );

} );

test( 'a span over the edge of two squares is hung in one of them, and a second circuit on the same pylons isn\'t hung again', () => {

	const move = by => things.map( ( [ type, shape, p ] ) => [ type, type === 1 ? [ shape[ 0 ] - by, shape[ 1 ] ] : shape.map( q => [ q[ 0 ] - by, q[ 1 ] ] ), p ] );
	const all = [ 0, 800 ].map( by => planPower( move( by ), { half: 400 } ) );
	assert.equal( all[ 0 ].spans.length + ( all[ 1 ]?.spans.length ?? 0 ) + planPower( move( - 800 ), { half: 400 } ).spans.length, 4 );
	assert.equal( planPower( [ ...things, [ 2, [ ...at ], power( 'power_line', line, 'w2' ) ] ], { half: 1000 } ).spans.length, 4 );

} );

test( 'a solar farm\'s rows are inside it, not on a roof, and only so many', () => {

	const block = [ [ 10, 10 ], [ 210, 10 ], [ 210, 90 ], [ 10, 90 ] ], sun = { 'generator:source': 'solar', 'generator:method': 'photovoltaic' };
	const { panels } = planPower( [ [ 3, block, power( 'generator', sun ) ] ], { half: 1000 } );
	assert.ok( panels.length > 100 && panels.length < 230 );
	assert.ok( panels.every( ( [ x, y ] ) => x > 14 && x < 206 && y >= 10 && y <= 90 ) );
	assert.equal( planPower( [ [ 3, block, power( 'generator', { ...sun, location: 'roof' } ) ] ], { half: 1000 } ), null );
	const vast = [ [ - 3000, - 3000 ], [ 3000, - 3000 ], [ 3000, 3000 ], [ - 3000, 3000 ] ];
	assert.ok( planPower( [ [ 3, vast, power( 'plant', { 'plant:source': 'solar' } ) ] ], { half: 3000 } ).panels.length < 5700 );

} );

test( 'they\'re built where they\'re planned, small enough to have by the hundred', () => {

	const built = buildPower( { turbines: [ [ 1000, 2000, 95, 112, 7 ], [ 3000, 2000, 60, 60, 8 ] ], pylons: [ [ 0, 0, 50, 0 ], [ 0, 3000, 50, 0 ] ], spans: [ [ 0, 0, 50, 0, 0, 3000, 50, 314 ] ], panels: [ 500, 500, 606, 500 ], facing: 314 }, () => 5 );
	assert.deepEqual( built.count, { turbines: 2, pylons: 2, spans: 1, panels: 2 } );
	for ( const child of built.group.children ) if ( child.isInstancedMesh ) { const n = child.geometry.attributes.position.count / 3; assert.ok( n < 2600, `${ n } triangles` ); for ( const v of child.geometry.attributes.position.array ) assert.ok( Number.isFinite( v ) ); }
	const wires = built.group.children.find( c => c.isLineSegments ).geometry.attributes.position.array;
	let low = Infinity, wide = 0;
	for ( let i = 0; i < wires.length; i += 3 ) { low = Math.min( low, wires[ i + 1 ] ); wide = Math.max( wide, Math.abs( wires[ i ] ) ); }
	// (Clear of a truck under them, and none crossed over to the other side though one pylon is turned about.)
	assert.ok( low > 5 + 15, `lowest at ${ low - 5 } m` );
	assert.ok( wide < 12 );
	for ( let i = 0; i < wires.length; i += 6 ) assert.ok( Math.abs( wires[ i ] - wires[ i + 3 ] ) < 0.01 );
	assert.equal( holds( 40, 0 ).length, 7 );
	built.update( { x: 0, z: 0 } );
	assert.ok( built.group.children.every( c => c.visible ) );
	built.update( { x: 90000, z: 0 } );
	assert.ok( built.group.children.every( c => ! c.visible ) );

} );

test( 'nothing grows through the panels, or at a turbine\'s foot', () => {

	const on = powerTest( { panels: [ 5000, - 3000 ], turbines: [ [ 100, 100, 80, 80, 1 ] ], pylons: [] } );
	assert.ok( on( 504, - 302 ) && on( 12, 8 ) );
	assert.ok( ! on( 515, - 300 ) && ! on( 30, 10 ) );
	assert.equal( powerTest( undefined ), null );

} );
