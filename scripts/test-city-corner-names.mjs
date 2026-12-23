// City Drive's street names on the corners' signs and the traffic lights' arms: how a name's written,
// which street's name goes on which board, and that the listed city's names match its roads.
//   npm run test:city-corner-names

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { crossingOf, nameWriter, shortName } from '../src/drive-app/city/corner-rules.js';
import { bladesFit, nameSpot } from '../src/drive-app/city/kerb-kit.js';
import { buildNet } from '../src/drive-app/city/roadnet.js';
import { buildCornerNames } from '../src/drive-app/city/corner-names.js';
import { letUnder } from '../src/drive-app/city/underground.js';

const read = file => JSON.parse( readFileSync( new URL( `../drive/public/cities/${ file }`, import.meta.url ) ) );

test( 'names are written as signs have them', () => {

	for ( const [ name, said ] of [ [ 'West Georgia Street', 'W Georgia St' ], [ 'Robson Street', 'Robson St' ], [ 'West Street', 'West St' ], [ 'East 2nd Avenue', 'E 2nd Ave' ], [ 'Broadway', 'Broadway' ], [ 'Pennsylvania Avenue Northwest', 'Pennsylvania Ave NW' ], [ 'Street', 'Street' ],
		[ 'Rua Augusta', 'Rua Augusta' ], [ 'شارع التحرير', 'شارع التحرير' ], [ '', '' ], [ undefined, '' ] ] ) assert.equal( shortName( name ), said );
	assert.ok( shortName( 'The Very Long and Winding Memorial Boulevard' ).length <= 30 );

} );

test( 'a corner names the street beside it and the one across it', () => {

	// First Street runs north, Oak Avenue east, and an unnamed lane joins further on.
	const roads = [ [ [ 0, - 1000, 0, 0 ], 10, 'major' ], [ [ 0, 0, 0, 1000 ], 10, 'major' ], [ [ - 1000, 0, 0, 0 ], 10, 'major' ], [ [ 0, 0, 1000, 0 ], 10, 'major' ], [ [ 0, 1000, 800, 1000 ], 8, 'minor' ], [ [ 0, 1000, 0, 2000 ], 10, 'major' ] ];
	const city = { origin: [ 45, - 100 ], roads, props: {}, names: { streets: [ 'First Street', 'Oak Avenue' ], of: [ 1, 1, 2, 2, 0, 1 ] } };
	const net = buildNet( city, [] ), written = nameWriter( city );
	const at = n => net.junctions.find( j => Math.hypot( j.e, j.n - n ) < 2 );
	assert.equal( at( 0 ).approaches.length, 4 );
	for ( const approach of at( 0 ).approaches ) {

		const north = Math.abs( Math.cos( approach.heading ) ) > 0.7;
		assert.equal( written( approach.edge.road ), north ? 'First St' : 'Oak Ave' );
		assert.equal( crossingOf( approach, written ), north ? 'Oak Ave' : 'First St' );

	}

	for ( const approach of at( 100 ).approaches ) assert.equal( crossingOf( approach, written ), Math.abs( Math.cos( approach.heading ) ) > 0.7 ? '' : 'First St' );
	const { at: spot, approach } = nameSpot( at( 0 ), () => true );
	assert.equal( spot.length, 3 );
	assert.equal( spot[ 2 ], approach.heading );
	// (Clear of a wall by its blades' length.)
	assert.ok( bladesFit( e => e > 1.2, 0, 0 ) && ! bladesFit( e => e > 0.8, 0, 0 ) );
	// (A city with no names: none, and nothing thrown.)
	assert.equal( nameWriter( {} )( 3 ), '' );
	assert.equal( buildCornerNames( city, { posts: [ { e: 0, n: 0, y: 0, heading: 0, own: '', cross: '', hex: 0 } ] } ), null );

} );

test( "Vancouver's names go with its roads", () => {

	const { roads } = read( 'vancouver.json' ), { streets, of } = read( 'vancouver.names.json' );
	assert.equal( of.length, roads.length );
	assert.ok( of.every( i => Number.isInteger( i ) && i >= 0 && i <= streets.length ) );
	const wide = roads.map( ( road, i ) => i ).filter( i => roads[ i ][ 2 ] === 'major' && roads[ i ][ 1 ] >= 7 );
	assert.ok( wide.filter( i => of[ i ] ).length > wide.length * 0.8 );
	for ( const name of [ 'Robson Street', 'Granville Street', 'Water Street' ] ) assert.ok( streets.includes( name ), name );

} );

test( "Vancouver's names stay with their streets once the tunnels' ramps are cut into them", () => {

	// (As main.js opens it: cutting a street in two moves every one after it along the list.)
	const { roads } = read( 'vancouver.json' ), names = read( 'vancouver.names.json' ), below = read( 'vancouver.under.json' );
	const key = ( [ line ] ) => line.slice( 0, 4 ).join(), said = new Map( roads.map( ( road, i ) => [ road, names.of[ i ] ] ) ), first = new Map( roads.map( ( road, i ) => [ key( road ), names.of[ i ] ] ) ), count = roads.length;
	letUnder( below, roads, [], {}, names );
	assert.ok( roads.length > count, 'nothing was cut' );
	assert.equal( names.of.length, roads.length );
	for ( const [ i, road ] of roads.entries() ) if ( said.has( road ) ) assert.equal( names.of[ i ], said.get( road ) ); else if ( first.has( key( road ) ) ) assert.equal( names.of[ i ], first.get( key( road ) ) );

} );
