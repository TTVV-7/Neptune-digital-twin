// City Drive's street names on the corners' signs and the traffic lights' arms: how a name's written,
// which street's name goes on which board, and that the listed city's names match its roads.
//   npm run test:city-corner-names

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BoxGeometry, Matrix4 } from 'three';
import { GROWS, PERCHES, crossingOf, grownBy, nameWriter, namesOf, shortName } from '../src/drive-app/city/corner-rules.js';
import { bladesFit, nameSpot } from '../src/drive-app/city/kerb-kit.js';
import { buildNet } from '../src/drive-app/city/roadnet.js';
import { buildCornerNames } from '../src/drive-app/city/corner-names.js';
import { lampsOf, perchOf } from '../src/drive-app/city/new-york-kerb.js';
import { mirrored } from '../src/drive-app/city/signals.js';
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

test( "every light with a street across it has its name on top, whichever way its arm goes", () => {

	const roads = [ [ [ 0, - 1000, 0, 0 ], 10, 'major' ], [ [ 0, 0, 0, 1000 ], 10, 'major' ], [ [ - 1000, 0, 0, 0 ], 10, 'major' ], [ [ 0, 0, 1000, 0 ], 10, 'major' ] ];
	const said = { streets: [ 'Unter den Linden', 'Friedrichstraße' ], of: [ 1, 1, 2, 2 ] };
	// (New York and London keep theirs with their streets' things.)
	const city = { origin: [ 52.5, 13.4 ], roads, props: {}, street: { names: { subway: [], ...said } } };
	assert.equal( namesOf( city ).streets, said.streets );
	assert.equal( namesOf( { street: { names: { subway: [ 'Mitte' ] } } } ), null );
	assert.equal( nameWriter( city )( 2 ), 'Friedrichstraße' );
	const net = buildNet( city, [] ), junction = net.junctions.find( j => Math.hypot( j.e, j.n ) < 2 ), mesh = { instanceMatrix: { array: new Float32Array( 16 ).fill( 1 ) } };
	const signals = junction.approaches.map( ( approach, i ) => ( { matrix: new Matrix4().makeRotationY( - approach.heading ).setPosition( i * 40, 0, 0 ), mesh, i: 0, approach, left: i % 2 === 1 } ) );
	for ( const perch of Object.keys( PERCHES ) ) assert.equal( buildCornerNames( city, { posts: [], signals, perch } ).count, 4 );
	// (An avenue's other half has its own light 9 m along, facing the same way: the name's said once there, and again 30 m on.)
	const twin = away => ( { ...signals[ 0 ], matrix: signals[ 0 ].matrix.clone().setPosition( away, 0, 0 ), approach: { ...signals[ 0 ].approach, edge: { ...signals[ 0 ].approach.edge, road: signals[ 0 ].approach.edge.road ? 0 : 1 } } } );
	assert.equal( buildCornerNames( city, { posts: [], signals: [ signals[ 0 ], twin( 9 ) ] } ).count, 1 );
	assert.equal( buildCornerNames( city, { posts: [], signals: [ signals[ 0 ], twin( 30 ) ] } ).count, 2 );
	// (A light with no way in, mid-street, has none.)
	assert.equal( buildCornerNames( city, { posts: [], signals: [ { matrix: new Matrix4(), mesh, i: 0, approach: null } ] } ), null );

} );

test( "where they drive on the left the lights' arms, faces and lamps are the other way round", () => {

	const shape = new BoxGeometry( 2, 1, 1 ).translate( 3, 0, 0 ), other = mirrored( shape );
	other.computeBoundingBox();
	assert.ok( other.boundingBox.min.x === - 4 && other.boundingBox.max.x === - 2 );
	assert.equal( shape.attributes.position.getX( 0 ), 4, 'the first is left as it was' );
	// (Each face still turned out: the way its points go round agrees with its normal.)
	const { position: p, normal } = other.attributes, i = other.index.array;
	for ( let k = 0; k < i.length; k += 3 ) {

		const [ a, b, c ] = [ 0, 1, 2 ].map( j => [ p.getX( i[ k + j ] ), p.getY( i[ k + j ] ), p.getZ( i[ k + j ] ) ] ), u = b.map( ( v, j ) => v - a[ j ] ), w = c.map( ( v, j ) => v - a[ j ] );
		assert.ok( ( u[ 1 ] * w[ 2 ] - u[ 2 ] * w[ 1 ] ) * normal.getX( i[ k ] ) + ( u[ 2 ] * w[ 0 ] - u[ 0 ] * w[ 2 ] ) * normal.getY( i[ k ] ) + ( u[ 0 ] * w[ 1 ] - u[ 1 ] * w[ 0 ] ) * normal.getZ( i[ k ] ) > 0 );

	}

	const melbourne = { origin: [ - 37.81, 144.96 ], region: 'melbourne' };
	assert.deepEqual( lampsOf( melbourne, false ), {} );
	assert.deepEqual( [ melbourne, { origin: [ 40.7, - 74 ], region: 'nyc' }, { origin: [ 34.69, 135.5 ], region: 'osaka' }, { origin: [ 48.86, 2.35 ], region: 'paris' } ].map( perchOf ), [ 'arm', 'york', 'tokyo', 'post' ] );
	assert.ok( lampsOf( melbourne, true ).heads.every( x => x < 0 ) );

} );

test( "a light's board looks the same size from the junction to well before it", () => {

	assert.equal( grownBy( 0 ), 1 );
	assert.equal( grownBy( GROWS.near ), 1 );
	assert.equal( grownBy( 26 ) / 26, grownBy( 32 ) / 32 );
	assert.equal( grownBy( 500 ), GROWS.most );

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
