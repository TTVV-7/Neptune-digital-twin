// The Promenade of Brooklyn Heights (terrace.js), without a browser: room for the highway's two decks under its walk, the hill
// banked up to it, its ways in left open, its benches, lamps and trees where they should be, and that it can be drawn.
//   npm run test:city-terrace
import assert from 'node:assert/strict';
import test from 'node:test';
import { SKY_PARKS, banked, layPark, parkLamps, parkRecord, passUnder, skyFolk, skyPlants, skyTrees, stretch } from '../src/drive-app/city/sky-parks.js';
import { LOWER, UPPER, benchesOf, gardenAt, gateAt, lampsOf } from '../src/drive-app/city/terrace.js';
import { buildSkyParks } from '../src/drive-app/city/sky-park-parts.js';

const entry = SKY_PARKS.find( park => park.id === 'brooklyn-promenade' ), R = 6371008.8, [ lat, lon ] = entry.from, cos = Math.cos( lat * Math.PI / 180 );
const project = ( la, lo ) => [ ( lo - lon ) * Math.PI / 180 * R * cos, ( la - lat ) * Math.PI / 180 * R ];
const park = layPark( entry, project ), { points, line, long } = park.lines[ 0 ], at = d => points.reduce( ( a, b ) => Math.abs( b.d - d ) < Math.abs( a.d - d ) ? b : a ), spot = ( d, s ) => { const p = at( d ); return [ p.e + p.un * s, p.n - p.ue * s ]; };

test( 'It runs six hundred metres, level enough to stroll, and comes in to the street at its end', () => {

	assert.ok( long > 640 && long < 690, `${ long } m` );
	for ( let i = 1; i < points.length; i ++ ) assert.ok( Math.abs( points[ i ].h - points[ i - 1 ].h ) < 0.16, `no steeper than a ramp at ${ points[ i ].d }` );
	assert.ok( line.terrace.gates.every( ( [ d, half ] ) => d - half > 0 && d + half < line.terrace.until ) );
	assert.ok( gateAt( line, 87 ) && ! gateAt( line, 120 ) );
	assert.ok( gardenAt( line, 300 ) > 15 && gardenAt( line, 610 ) < 0.1 );

} );

test( 'The highway passes under it: both its decks let down where they would not, and no more than they must be', () => {

	const deck = ( s, high ) => { const flat = [], heights = []; for ( let d = - 60; d < 560; d += 20 ) { const p = at( Math.max( 0, d ) ), [ e, n ] = spot( Math.max( 0, d ), s ), back = Math.min( 0, d ); flat.push( Math.round( ( e + p.ue * back ) * 10 ), Math.round( ( n + p.un * back ) * 10 ) ); heights.push( high * 10 ); } return [ flat, 14, 'major', heights ]; };
	const upper = deck( - 7.5, 17.3 ), lower = deck( - 14, 13 ), low = deck( - 14, 4 ), street = [ upper[ 0 ], 9, 'major' ], path = [ upper[ 0 ], 3, 'path', upper[ 3 ].slice() ];
	assert.equal( passUnder( park, [ upper, lower, low, street, path ] ), 2 );
	for ( let k = 3; k < 31; k ++ ) {

		const { h } = at( k * 20 - 60 );
		assert.ok( h - upper[ 3 ][ k ] / 10 >= UPPER - 0.06, `room over the upper deck at ${ k }` );
		assert.ok( upper[ 3 ][ k ] - lower[ 3 ][ k ] >= 43, `and over the lower one at ${ k }` );
		assert.ok( h - lower[ 3 ][ k ] / 10 >= LOWER - 0.06 );
		for ( const road of [ upper, lower ] ) assert.ok( Math.abs( road[ 3 ][ k ] - road[ 3 ][ k - 1 ] ) < 14, 'no steps in it' );

	}
	assert.ok( upper[ 3 ][ 0 ] > upper[ 3 ][ 3 ] + 20, 'up again past its end' );
	assert.ok( low[ 3 ].every( h => h === 40 ), 'one low enough stays as it was' );
	assert.equal( street[ 3 ], undefined );
	assert.ok( path[ 3 ].every( h => h === 173 ) );

} );

test( 'The hill is banked up behind it, not under it, and eased back to itself', () => {

	const { h } = at( 200 );
	assert.equal( banked( park, ...spot( 200, 0 ), 4 ), 4 );
	assert.equal( banked( park, ...spot( 200, - 20 ), 3 ), 3 );
	for ( const s of [ 10, 15, 24 ] ) assert.ok( Math.abs( banked( park, ...spot( 200, s ), 9 ) - h + 0.12 ) < 0.02, `level with it ${ s } m back` );
	assert.equal( banked( park, ...spot( 200, 80 ), 14 ), 14 );
	assert.ok( Math.abs( banked( park, ...spot( 200, 24 ), 21 ) - h + 0.12 ) < 0.02, 'and cut down where it stood higher' );
	assert.equal( banked( layPark( SKY_PARKS[ 0 ], project ), 0, 0, 7 ), 7, 'the ground under a viaduct is left alone' );

} );

const runs = parkRecord( park, 3000, ( e, n ) => n < 200, () => 5 ), [ run ] = runs, it = stretch( run );

test( 'Its benches, lamps and trees stand clear of its ways in', () => {

	assert.equal( runs.length, 1 );
	assert.deepEqual( JSON.parse( JSON.stringify( run ) ), run, 'plain numbers' );
	assert.equal( run.posts.length, 0 );
	const benches = benchesOf( line ), lamps = lampsOf( line );
	assert.ok( benches.length > 200 && benches.length < 420, `${ benches.length } benches` );
	assert.ok( lamps.length > 18 && lamps.length < 25, `${ lamps.length } lamps` );
	for ( const [ d, s ] of [ ...benches, ...lamps ] ) assert.ok( s < 0 || ! gateAt( line, d, 0.6 ), `in the way at ${ d }` );
	assert.ok( run.trees.length > 40 && run.trees.length < 110, `${ run.trees.length } trees` );
	for ( const [ d, s ] of run.trees ) assert.ok( ! gateAt( line, d ) && s > 6 && it.spot( d, s )[ 1 ] < 201, 'where there is room for one' );
	assert.equal( skyTrees( runs, 3000 ).length, run.trees.length );
	assert.equal( parkLamps( runs, 3000 ).length, lamps.length );
	assert.deepEqual( parkLamps( undefined, 3000 ), [] );
	for ( const { e, n, y, top } of parkLamps( runs, 3000 ) ) { const on = park.near( e, n ); assert.ok( on && Math.abs( on.h - y ) < 0.06 && top - y > 3 ); }
	const plants = skyPlants( runs, 3000 );
	assert.ok( plants.length > 500 && plants.length < 1400, `${ plants.length } plants` );
	assert.ok( skyPlants( runs, 3000, true ).length < plants.length * 0.7, 'fewer on a phone' );
	for ( const [ , e, , n ] of plants ) assert.ok( ! park.near( e, n, 0.2 ), 'none on its walk' );
	const folk = skyFolk( runs, 3000 );
	assert.ok( folk.length > 60 && folk.length < 140, `${ folk.length } people` );
	for ( const [ e, n, , high ] of folk ) { const on = park.near( e, n ); assert.ok( on && Math.abs( on.h - high ) < 0.1 && on.s < 3.4, 'on its walk, not in its benches' ); }

} );

test( 'It is drawn, in each square its own part, and nothing past what a phone can hold', () => {

	const weigh = ( list, half ) => { let bytes = 0, triangles = 0; buildSkyParks( list, { at: () => 5, half } ).traverse( ( { geometry: g, name } ) => { if ( ! g ) return; assert.ok( g.attributes.position.array.every( Number.isFinite ), name ); triangles += ( g.index?.count ?? g.attributes.position.count ) / 3; bytes += ( g.index?.array.byteLength ?? 0 ) + Object.values( g.attributes ).reduce( ( sum, a ) => sum + a.array.byteLength, 0 ); } ); return { bytes, triangles }; };
	const { bytes, triangles } = weigh( runs, 3000 );
	assert.ok( Number.isInteger( triangles ) && triangles > 9000 && triangles < 40000, `${ triangles } triangles` );
	assert.ok( bytes < 5e6, `${ bytes } bytes` );
	const part = parkRecord( park, 150, undefined, () => 5 );
	assert.ok( weigh( part, 150 ).triangles < triangles * 0.65 );

} );
