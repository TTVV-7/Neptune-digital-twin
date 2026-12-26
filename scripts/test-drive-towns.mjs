// npm run test:drive-towns: what a spot where someone's driving is called (src/drive-app/towns.js), on the
// site's own file of towns.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { countryOf, isNameless, loadTowns, phraseOf, placeNear, titleOf, whereAt } from '../src/drive-app/towns.js';

// (friend-list.js brings its stylesheet, as the build has it.)
registerHooks( { load: ( url, context, next ) => url.endsWith( '.css' ) ? { format: 'module', source: '', shortCircuit: true } : next( url, context ) } );
const { spotOfFriend, whereIsFriend } = await import( '../src/drive-app/friend-list.js' );

const file = readFileSync( new URL( '../drive/public/places/towns.tsv', import.meta.url ) );
let asked = 0;

test( 'before the towns are here: a start spot by name, the rest unsaid, and told once they come', async () => {

	globalThis.fetch = async url => ( asked ++, assert.equal( url, '/places/towns.tsv' ), new Response( file ) );
	assert.equal( titleOf( placeNear( 48.8584, 2.2945 ) ), 'Near Arc de Triomphe' );
	assert.equal( asked, 0, 'no towns read for a start spot' );
	let told = 0;
	const then = () => told ++;
	assert.equal( placeNear( 45.76, 4.84, then ), null );
	assert.equal( titleOf( placeNear( 45.76, 4.84, then ) ), 'Somewhere on the Earth' );
	assert.equal( await loadTowns(), true );
	assert.deepEqual( [ asked, told ], [ 1, 1 ] );

} );

test( 'the nearest town with its country, else the country, else far from any', () => {

	const said = ( lat, lon ) => [ titleOf( placeNear( lat, lon ) ), phraseOf( placeNear( lat, lon ) ) ];
	assert.deepEqual( said( 45.76, 4.84 ), [ 'Near Lyon, France', 'near Lyon, France' ] );
	assert.deepEqual( said( 39.75, - 116.5 )[ 0 ], 'United States' );
	assert.deepEqual( said( 39.75, - 116.5 )[ 1 ], 'in the United States' );
	assert.deepEqual( said( - 48.9, - 123.4 ), [ 'Far from any town', 'far from any town' ] );
	assert.equal( countryOf( 'Southern Nations, Nationalities and Peoples, Ethiopia' ), 'Ethiopia' );

} );

test( 'a driver\'s place: its own name if it has one, never its coordinates', () => {

	for ( const name of [ '46.57° N, 8.42° E', '45.764, 4.836', '-33.9, -151.2', 'Somewhere', 'Dropped pin', '' ] ) assert.ok( isNameless( name ), name );
	for ( const name of [ 'Lyon', '5th Avenue, 59th Street', 'Area 51' ] ) assert.ok( ! isNameless( name ), name );
	assert.equal( whereAt( { name: '45.76° N, 4.84° E', lat: 45.76, lon: 4.84 } ), 'near Lyon, France' );
	assert.equal( whereAt( { name: 'Test Pad', lat: 45.76, lon: 4.84 } ), 'at Test Pad' );
	assert.equal( whereAt( { name: 'Moon, 1.00° N, 2.00° E', lat: 1, lon: 2, world: 'moon' } ), 'at Moon, 1.00° N, 2.00° E' );

} );

test( 'a friend: the town they\'re by, while the place built to go to them is still named by what\'s there', () => {

	const friend = { name: 'Zoe', room: 'party:ABCDEFG', at: { place: { name: 'Somewhere', lat: 45.76, lon: 4.84, height: 0, city: true } } };
	assert.equal( whereIsFriend( friend ), 'In a party, in City Drive, near Lyon, France' );
	assert.equal( spotOfFriend( friend ).name, '' );

} );
