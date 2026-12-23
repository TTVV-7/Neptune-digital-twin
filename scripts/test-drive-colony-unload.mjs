// node --test scripts/test-drive-colony-unload.mjs: unloading the colony's ore truck (src/drive-app/
// colony.js's unload) with the button pressed again, or Enter held, before the Worker's answer is back.

import test from 'node:test';
import assert from 'node:assert/strict';

const NOW = Date.UTC( 2026, 11, 22, 12 );
const kept = new Map();
globalThis.localStorage = { getItem: k => kept.get( k ) ?? null, setItem: ( k, v ) => kept.set( k, String( v ) ), removeItem: k => kept.delete( k ) };
globalThis.location = new URL( 'https://worlddrive.app/' );

const { ROCKS, newColony, tidy, unload: unloadThere, yieldOf } = await import( '../src/drive-app/colony-rules.js' );
const { haulNow, refreshColony, smashed, unload } = await import( '../src/drive-app/colony.js' );
const player = { id: 'p', secret: 's' };

test( 'a second press while the first is on its way isn\'t asked, and what the store had no room for stays on the truck', async () => {

	// A Worker by the real rules, its answers held back a moment.
	let colony = newColony( NOW - 3600 * 1000 );
	let asks = 0;
	globalThis.fetch = async ( path, { body } ) => {

		await new Promise( resolve => setTimeout( resolve, 20 ) );
		const answer = ( status, said ) => new Response( JSON.stringify( { ...said, colony: tidy( colony, NOW ), now: NOW } ), { status, headers: { 'Content-Type': 'application/json' } } );
		if ( ! path.endsWith( '/unload' ) ) return answer( 200, {} );
		asks ++;
		const { rocks, smashedAt } = JSON.parse( body );
		const { ok, colony: next, reason, took, ore, credited } = unloadThere( colony, rocks, NOW, smashedAt );
		if ( ! ok ) return answer( 409, { reason } );
		colony = next;
		return answer( 200, { took, ore, credited } );

	};

	const two = ROCKS.slice( 0, 2 );
	// Room for the first rock's ore and no more.
	colony.stock.ore = 300 - yieldOf( two[ 0 ] ).ore;
	await refreshColony( player );
	for ( const rock of two ) assert.equal( smashed( rock.id ), true );

	const [ first, second ] = await Promise.all( [ unload( player ), unload( player ) ] );
	assert.deepEqual( [ first.ok, first.took ], [ true, [ two[ 0 ].id ] ] );
	assert.deepEqual( second, { ok: false, reason: 'empty' } );
	assert.equal( asks, 1 );
	assert.deepEqual( haulNow(), [ two[ 1 ].id ], 'the other still on the truck' );

	// And asked again once that's answered.
	assert.equal( ( await unload( player ) ).reason, 'full' );
	assert.equal( asks, 2 );
	assert.deepEqual( haulNow(), [ two[ 1 ].id ] );

} );
