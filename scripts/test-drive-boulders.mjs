// npm run test:drive-boulders: the boulders on World Drive's far worlds (src/drive-app/boulders.js),
// in node, no browser: placed the same every time, sized 0.5 to 3 m with more small than big,
// thicker where the ground is steep (crater walls and rims), different on each world, kept clear of
// start spots, hardware and boost pads; and built round the car only, each with a box the car hits.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BOULDERS, bouldersIn, createBoulders, keepBoulder } from '../src/drive-app/boulders.js';
import { WORLDS } from '../src/drive-app/worlds.js';

const flat = () => 0;
const steep = () => 1;
const RAD = Math.PI / 180;
// Metres between two { lat, lon } on a world of `radius` (small distances).
const apart = ( a, b, radius ) => Math.hypot( ( a.lat - b.lat ) * RAD * radius, ( a.lon - b.lon ) * RAD * radius * Math.cos( a.lat * RAD ) );

describe( 'placing boulders', () => {

	test( 'the same every time', () => {

		assert.deepEqual( bouldersIn( 'moon', 5, - 3, { freshness: flat } ), bouldersIn( 'moon', 5, - 3, { freshness: flat } ) );

	} );

	test( 'inside their cell', () => {

		const radius = WORLDS.moon.radius;
		const step = BOULDERS.cell / radius / RAD;
		for ( const b of bouldersIn( 'moon', 40, 7, { freshness: steep } ) ) {

			assert.ok( b.lat >= 40 * step && b.lat < 41 * step, `${ b.lat }` );

		}

	} );

	test( 'sizes 0.5 to 3 m, mostly small', () => {

		const sizes = [];
		for ( let i = 0; i < 500; i ++ ) for ( const b of bouldersIn( 'mars', i, i * 3, { freshness: steep } ) ) sizes.push( b.size );
		assert.ok( sizes.length > 500 );
		for ( const size of sizes ) assert.ok( size >= BOULDERS.size[ 0 ] && size <= BOULDERS.size[ 1 ], `${ size }` );
		sizes.sort( ( a, b ) => a - b );
		assert.ok( sizes[ sizes.length >> 1 ] < 1.5 );
		assert.deepEqual( BOULDERS.size, [ 0.5, 3 ] );

	} );

	test( 'steep ground is rockier', () => {

		let plain = 0, rim = 0;
		for ( let i = 0; i < 500; i ++ ) {

			plain += bouldersIn( 'moon', i, - i, { freshness: flat } ).length;
			rim += bouldersIn( 'moon', i, - i, { freshness: steep } ).length;

		}

		assert.ok( plain > 0 );
		assert.ok( rim >= plain * 2, JSON.stringify( { plain, rim } ) );

	} );

	test( 'each world its own', () => {

		const moon = JSON.stringify( bouldersIn( 'moon', 1, 1, { freshness: steep } ).map( b => b.size ) );
		const mars = JSON.stringify( bouldersIn( 'mars', 1, 1, { freshness: steep } ).map( b => b.size ) );
		assert.notEqual( moon, mars );

	} );

	test( 'blocked spots stay clear', () => {

		const radius = WORLDS.moon.radius;
		const spot = { lat: 0.01, lon: 0.01 };
		const blocked = ( lat, lon ) => apart( { lat, lon }, spot, radius ) < BOULDERS.clear;
		assert.equal( BOULDERS.clear, 30 );
		let kept = 0, dropped = 0;
		const step = BOULDERS.cell / radius / RAD;
		for ( let i = Math.floor( spot.lat / step ) - 1; i <= Math.floor( spot.lat / step ) + 1; i ++ ) {

			for ( let j = Math.floor( spot.lon / step ) - 1; j <= Math.floor( spot.lon / step ) + 1; j ++ ) {

				for ( const b of bouldersIn( 'moon', i, j, { freshness: steep } ) ) {

					if ( keepBoulder( b, blocked ) ) {

						kept ++;
						assert.ok( apart( b, spot, radius ) >= BOULDERS.clear );

					} else dropped ++;

				}

			}

		}

		assert.ok( kept > 0 && dropped > 0, JSON.stringify( { kept, dropped } ) );

	} );

} );

// A stand-in world body: a sphere of the Moon's radius with flat ground (what world-hardware.js
// asks of one: a group, heightAt and an ellipsoid turning lat, lon, height to a point).
async function moonBody() {

	const { Group, Vector3 } = await import( 'three' );
	const radius = WORLDS.moon.radius;
	return {
		group: new Group(),
		heightAt: () => 0,
		ellipsoid: {
			getCartographicToPosition( lat, lon, height, out = new Vector3() ) {

				const r = radius + height;
				return out.set( r * Math.cos( lat ) * Math.cos( lon ), r * Math.cos( lat ) * Math.sin( lon ), r * Math.sin( lat ) );

			},
		},
	};

}

describe( 'building boulders', () => {

	test( 'only round the car, each with a box; let go when it leaves', async () => {

		const body = await moonBody();
		const boulders = createBoulders( { bodyOf: id => id === 'moon' ? body : null, blocked: () => false, freshness: () => 1 } );
		boulders.setWorld( 'moon' );
		boulders.update( 1, { lat: 0, lon: 0 } );
		const near = boulders.count;
		assert.ok( near > 0 );
		assert.equal( boulders.colliders.children.length, near );
		assert.ok( boulders.colliders.parent === body.group );
		// Far off: what was built is let go, and what's round the car there built.
		const step = 5000 / WORLDS.moon.radius / RAD;
		boulders.update( 1, { lat: step, lon: 0 } );
		for ( const box of boulders.colliders.children ) {

			const lat = Math.asin( box.position.z / box.position.length() ) / RAD;
			assert.ok( Math.abs( lat - step ) * RAD * WORLDS.moon.radius < BOULDERS.far + BOULDERS.cell * 2 );

		}

	} );

	test( 'none on the earth; going there clears them', async () => {

		const body = await moonBody();
		const boulders = createBoulders( { bodyOf: id => id === 'moon' ? body : null, blocked: () => false, freshness: () => 1 } );
		boulders.setWorld( 'moon' );
		boulders.update( 1, { lat: 0, lon: 0 } );
		boulders.setWorld( null );
		assert.equal( boulders.count, 0 );
		assert.equal( boulders.colliders.children.length, 0 );
		boulders.update( 1, { lat: 0, lon: 0 } );
		assert.equal( boulders.count, 0 );

	} );

	test( 'fewer on a phone, boxes thinned with them', async () => {

		const body = await moonBody();
		const full = createBoulders( { bodyOf: () => body, blocked: () => false, freshness: () => 1 } );
		full.setWorld( 'moon' );
		full.update( 1, { lat: 0, lon: 0 } );
		const phoneBody = await moonBody();
		const phone = createBoulders( { bodyOf: () => phoneBody, blocked: () => false, freshness: () => 1, detail: () => 0.5 } );
		phone.setWorld( 'moon' );
		phone.update( 1, { lat: 0, lon: 0 } );
		assert.ok( phone.count < full.count * 0.75, JSON.stringify( { phone: phone.count, full: full.count } ) );
		assert.equal( phone.colliders.children.length, phone.count );

	} );

} );

describe( 'refreshing boulders', () => {

	test( 'cells already built are checked again against what\'s blocked (a new drop-in nearby)', async () => {

		const body = await moonBody();
		let blockAll = false;
		const boulders = createBoulders( { bodyOf: () => body, blocked: () => blockAll, freshness: () => 1 } );
		boulders.setWorld( 'moon' );
		boulders.update( 1, { lat: 0, lon: 0 } );
		assert.ok( boulders.count > 0 );
		blockAll = true;
		boulders.refresh();
		boulders.update( 1, { lat: 0, lon: 0 } );
		assert.equal( boulders.count, 0 );

	} );

} );
