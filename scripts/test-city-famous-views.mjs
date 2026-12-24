// A district asked for by name begins on the street it's known for (famous-views.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAMOUS_VIEWS, famousView } from '../src/drive-app/city/famous-views.js';
import { ICON_PLACES } from '../src/drive-app/city/icon-places.js';

const metres = ( [ a, b ], [ c, d ] ) => Math.hypot( ( c - a ) * 111195, ( d - b ) * 111195 * Math.cos( a * Math.PI / 180 ) );

test( 'every one has a name of its own, and a street to look down or a landmark to begin at', () => {

	const names = new Map();
	for ( const { id, names: own, round, start, toward } of FAMOUS_VIEWS ) {

		assert.ok( round.length );
		for ( const name of own ) {

			assert.equal( name, name.toLowerCase() );
			// (The same name in two cities is fine, well apart.)
			for ( const other of names.get( name ) ?? [] ) assert.ok( metres( other, round[ 0 ] ) > 5000, name );
			names.set( name, [ ...names.get( name ) ?? [], round[ 0 ] ] );

		}

		if ( toward ) { const far = metres( start, toward ); assert.ok( far > 40 && far < 400, `${ id }: ${ far }` ); }
		else if ( id !== 'manhattan' ) assert.ok( ICON_PLACES.some( icon => metres( start, [ icon.lat, icon.lon ] ) < 20 ), `${ id } has no landmark at its start` );

	}

} );

test( 'only by its name, and only where searches put it', () => {

	const dumbo = famousView( 'Dumbo, Brooklyn', [ 40.7033, - 73.9881 ] );
	assert.ok( Math.abs( dumbo.heading - 3 ) <= 1, `${ dumbo.heading }` );
	assert.deepEqual( famousView( 'BROOKLYN', [ 40.67818, - 73.94416 ] ), dumbo );
	assert.ok( Math.abs( famousView( 'Little Italy', [ 40.7191, - 73.9973 ] ).heading - 25 ) <= 1 );
	assert.equal( famousView( 'The Bronx', [ 40.8448, - 73.8648 ] ).heading, null );
	// (A pin somewhere of one's own, a street with a like name, the other Brooklyns and Manhattans.)
	assert.equal( famousView( '', [ 40.6782, - 73.9442 ] ), null );
	assert.equal( famousView( null, [ 40.6782, - 73.9442 ] ), null );
	assert.equal( famousView( 'Brooklyn Museum', [ 40.6712, - 73.9636 ] ), null );
	assert.equal( famousView( 'Brooklyn', [ 41.4398, - 81.7354 ] ), null );
	assert.equal( famousView( 'Manhattan', [ 39.1836, - 96.5717 ] ), null );
	// (What's handed out is one's own to change.)
	dumbo.at[ 0 ] = 0;
	assert.ok( famousView( 'dumbo', [ 40.7033, - 73.9881 ] ).at[ 0 ] > 40 );

} );
