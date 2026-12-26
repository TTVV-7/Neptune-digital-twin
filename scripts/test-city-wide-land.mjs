// The simple ground of a drive flown high up (wide-land.js): when it's drawn, its heights, and what it asks for.
// node --test scripts/test-city-wide-land.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openSea } from '../src/drive-app/city/far.js';
import { WET } from '../src/drive-app/city/land-cover.js';
import { createSoaring, createWideLand, easedFall, heightOn, PIECE, wideLand } from '../src/drive-app/city/wide-land.js';

const R = 6371008.8, RANGE = 2200;
// A world whose real height is heightAt( lat, lon ), as Terrarium pictures (made once each).
const world = heightAt => {

	const asked = [];
	const picture = async ( z, x, y ) => {

		asked.push( `${ z }/${ x }/${ y }` );
		const n = 2 ** z, data = new Uint8Array( 256 * 256 * 4 );
		for ( let py = 0; py < 256; py ++ ) for ( let px = 0; px < 256; px ++ ) {

			const lon = ( x + ( px + 0.5 ) / 256 ) / n * 360 - 180, lat = Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( y + ( py + 0.5 ) / 256 ) / n ) ) ) * 180 / Math.PI;
			const v = Math.round( ( heightAt( lat, lon ) + 32768 ) * 256 );
			data.set( [ v >> 16, v >> 8 & 255, v & 255, 255 ], ( py * 256 + px ) * 4 );

		}

		return { width: 256, height: 256, data };

	};
	return { asked, picture, decode: url => picture( ...url.match( /(\d+)\/(\d+)\/(\d+)\.png$/ ).slice( 1 ).map( Number ) ) };

};
const place = ( lat = 45.5, lon = - 122.68, moved = 0 ) => ( { origin: [ lat, lon ], size: [ 2200, 2200 ], ground: { columns: 221, rows: 221, spacing: 10, kinds_names: [ 'land', 'sea' ], heights: new Float32Array( 221 * 221 ).fill( 20 ), kinds: new Uint8Array( 221 * 221 ), moved: new Float32Array( 221 * 221 ).fill( moved ) } } );
const fly = ( soaring, height, more = {} ) => { let state; for ( let i = 0; i < 30; i ++ ) state = { ...soaring.update( { flying: true, height, speed: 100, range: RANGE, dt: 1 / 30, ...more } ) }; return state; };

test( 'on the ground and low down everything is built and drawn', () => {

	const soaring = createSoaring();
	assert.deepEqual( { ...soaring.update( { flying: false, height: 0, speed: 90, range: RANGE, dt: 0.03 } ) }, { high: false, asking: true } );
	assert.deepEqual( fly( soaring, 800 ), { high: false, asking: true } );

} );

test( 'high up nothing is asked for, and the switch doesn\'t flicker at its height', () => {

	const soaring = createSoaring();
	assert.deepEqual( fly( soaring, 1700 ), { high: true, asking: false } );
	assert.equal( fly( soaring, 1600 ).high, true );
	assert.equal( fly( soaring, 1450 ).high, false );
	assert.equal( fly( soaring, 1600 ).high, false );

} );

test( 'coming down, the ground is asked for before it\'s drawn', () => {

	const soaring = createSoaring();
	fly( soaring, 4000 );
	let first = null;
	for ( let height = 4000; height > 1000; height -= 2 ) {

		const { high, asking } = soaring.update( { flying: true, height, speed: 100, range: RANGE, dt: 1 / 30 } );
		if ( asking && first === null ) { first = height; assert.equal( high, true ); }

	}

	assert.ok( first > 3000 && first < 3300, `${ first }` );

} );

test( 'too fast for the streets to be built in time, none are asked for, but low and landed they are', () => {

	const soaring = createSoaring();
	assert.deepEqual( fly( soaring, 1000, { speed: 3000 } ), { high: false, asking: false } );
	assert.equal( fly( soaring, 1000, { speed: 230 } ).asking, false );
	assert.equal( fly( soaring, 1000, { speed: 200 } ).asking, true );
	assert.equal( fly( soaring, 200, { speed: 3000 } ).asking, true );
	fly( soaring, 9000 );
	assert.deepEqual( { ...soaring.update( { flying: false, height: 0, speed: 0, range: RANGE, dt: 0.03 } ) }, { high: false, asking: true } );

} );

test( 'a piece has the real heights, lowered as the town\'s ground was, and its neighbour meets it', async () => {

	const hills = ( lat, lon ) => 900 + 400 * Math.sin( lat * 20 ) + 300 * Math.cos( lon * 15 ), { picture } = world( hills );
	const data = place( 45.5, - 122.68, 500 ), lands = await Promise.all( [ 3, 4 ].map( i => wideLand( data, i, 2, { picture, space: false } ) ) );
	const spot = ( east, north ) => hills( 45.5 + north / R * 180 / Math.PI, - 122.68 + east / ( R * Math.cos( 45.5 * Math.PI / 180 ) ) * 180 / Math.PI ) - 501;
	for ( const [ east, north ] of [ [ 60000, 40000 ], [ 53000, 33000 ], [ 67500, 48500 ] ] ) assert.ok( Math.abs( heightOn( lands[ 0 ], east, north ) - spot( east, north ) ) < 8, `${ heightOn( lands[ 0 ], east, north ) } ${ spot( east, north ) }` );
	for ( let north = 31000; north < 50000; north += 1700 ) assert.ok( Math.abs( heightOn( lands[ 0 ], 3.5 * PIECE, north ) - heightOn( lands[ 1 ], 3.5 * PIECE, north ) ) < 0.5 );
	assert.equal( heightOn( lands[ 0 ], 100000, 40000 ), null );

} );

test( 'open sea is no land, a shore\'s sea lies under the water, and the poles have none', async () => {

	const data = place();
	assert.equal( await wideLand( data, 5, 0, { picture: world( () => - 2000 ).picture, space: false } ), null );
	const shore = await wideLand( data, 0, 3, { picture: world( lat => lat > 45.5 + 60000 / R * 180 / Math.PI ? 100 : - 50 ).picture, space: false } );
	assert.equal( heightOn( shore, 0, 55000 ), 0 );
	assert.ok( shore.heights.some( h => h === - 4 ) && heightOn( shore, 0, 66000 ) > 90 );
	assert.equal( await wideLand( place( 83.9 ), 0, 3, { picture: async () => assert.fail( 'asked' ), space: false } ), null );

} );

test( 'open water hardly over the sea is the sea, and a river\'s only coloured in', () => {

	// Nine points by five: a harbour at the left, a river one point wide out of it, a lake far up.
	const rows = [ 'wwww.....', 'wwww.....', 'wwwwwwwww', 'wwww.....', 'wwww.....' ].join( '' ), cover = Uint8Array.from( rows, k => k === 'w' ? WET : 0 );
	const open = openSea( { columns: 9, rows: 5, cover, real: new Float32Array( 45 ).fill( 2 ), seaUnder: 0.3 } );
	assert.equal( [ ...open.slice( 18, 27 ) ].join( '' ), '111000000' );
	assert.ok( ! openSea( { columns: 9, rows: 5, cover, real: new Float32Array( 45 ).fill( 30 ), seaUnder: 0.3 } ).some( Boolean ) );
	assert.ok( ! openSea( { columns: 9, rows: 5, cover: null, real: new Float32Array( 45 ).fill( 2 ), seaUnder: 0.3 } ).some( Boolean ) );

} );

test( 'over the date line the pictures asked for are the ones there are', async () => {

	const { asked, picture } = world( () => 50 );
	assert.ok( await wideLand( place( - 16.8, 179.9 ), 2, 0, { picture, space: false } ) );
	for ( const key of asked ) { const x = Number( key.split( '/' )[ 1 ] ); assert.ok( x >= 0 && x < 256, key ); }

} );

// The pieces, with a stand-in for the scene and for the drawing.
const laid = ( { decode, own = () => null, read = async () => null } ) => {

	const shown = new Set(), scene = { add: m => shown.add( m ), remove: m => shown.delete( m ) };
	const build = land => ( { land, geometry: { dispose() {} }, material: { dispose() {} } } );
	return { shown, wide: createWideLand( { data: place(), scene, decode, own, small: true, space: false, read, build } ) };

};
const settle = async ( wide, at, frames = 60 ) => { for ( let i = 0; i < frames; i ++ ) { wide.update( { wanted: true, ...at } ); await new Promise( r => setTimeout( r, 5 ) ); } };

test( 'pieces are laid round the ride, let go behind it, and 100 km costs a few pictures', async t => {

	let now = 0;
	t.mock.method( performance, 'now', () => now += 100 );
	const { asked, decode } = world( () => 300 ), { shown, wide } = laid( { decode, own: () => ( {} ) } );
	await settle( wide, { east: 0, north: 0, wanted: false } );
	assert.equal( shown.size, 0 );
	await settle( wide, { east: 0, north: 0 } );
	assert.ok( shown.size > 0 );
	assert.equal( wide.heightAt( 0, 0 ), null, 'the middle is the city\'s own country\'s' );
	await settle( wide, { east: 100000, north: 0 }, 90 );
	assert.ok( Math.abs( wide.heightAt( 100000, 0 ) - 299 ) < 1 );
	assert.equal( wide.heightAt( - 40000, 0 ), null, 'let go' );
	assert.equal( shown.size, [ ...wide.pieces.values() ].filter( p => p.mesh ).length );
	assert.ok( asked.length <= 9, `${ asked.length } pictures` );
	wide.dispose();
	assert.equal( shown.size, 0 );

} );

test( 'pictures that fail are asked for again, but not at once', async t => {

	let now = 0, tries = 0, broken = true;
	t.mock.method( performance, 'now', () => now );
	t.mock.method( console, 'warn', () => {} );
	const { decode } = world( () => 300 ), { shown, wide } = laid( { decode: async url => { tries ++; if ( broken ) throw new Error( 'offline' ); return decode( url ); } } );
	const step = async frames => { for ( let i = 0; i < frames; i ++ ) { now += 100; wide.update( { east: 0, north: 0, wanted: true } ); await new Promise( r => setTimeout( r, 2 ) ); } };
	await step( 60 );
	const first = tries;
	assert.equal( shown.size, 0 );
	await step( 60 );
	assert.equal( tries, first );
	broken = false; now += 30000;
	await step( 80 );
	assert.ok( shown.size > 5 );

} );

test( 'out of the plane, where it lands is asked for at once, and there\'s time for it to come', () => {

	assert.deepEqual( fly( createSoaring(), 9000, { speed: 700, falling: true } ), { high: true, asking: true } );
	assert.equal( easedFall( 9000 ), Infinity );
	let height = 9000, vy = 0, took = 0;
	for ( ; height > 0; took += 1 / 60 ) { vy = Math.min( vy + 100 / 60, 700, easedFall( height ) ); height -= vy / 60; }
	assert.ok( took > 15 && took < 30, `${ took }` );
	assert.ok( vy <= 40 );

} );
