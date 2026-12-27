// City Drive's fire stations, schools and hospitals (services-plan.js, services.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { apronOf, planServices, serviceOf, serviceZone } from '../src/drive-app/city/services-plan.js';
import { buildServices } from '../src/drive-app/city/services.js';

const box = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ], built = ( ring, p, top = 8 ) => ( { ring, top, p: { id: p.class, ...p }, area: ( ring[ 1 ][ 0 ] - ring[ 0 ][ 0 ] ) * ( ring[ 2 ][ 1 ] - ring[ 1 ][ 1 ] ) } );
const zone = serviceZone( 49.19, - 122.85 ), street = [ - 200, - 30, 200, - 30, 5 ];

test( 'whose words and whose engines', () => {

	const said = ( lat, lon ) => { const z = serviceZone( lat, lon ); return `${ z.tongue } ${ z.style }`; };
	for ( const [ lat, lon, want ] of [ [ 49.19, - 122.85, 'en canada' ], [ 48.43, - 123.36, 'en canada' ], [ 47.6, - 122.33, 'en usa' ], [ 43.65, - 79.38, 'en canada' ], [ 42.33, - 83.05, 'en usa' ], [ 41.88, - 87.63, 'en usa' ], [ 45.5, - 73.57, 'fr canada' ], [ 45.42, - 75.7, 'en canada' ], [ 44.65, - 63.59, 'en canada' ], [ 42.36, - 71.06, 'en usa' ],
		[ 19.43, - 99.13, 'es other' ], [ - 23.55, - 46.63, 'pt other' ], [ - 33.05, - 71.62, 'es other' ], [ 51.45, - 2.58, 'gb britain' ], [ 48.86, 2.35, 'fr europe' ], [ 45.76, 4.86, 'fr europe' ], [ 40.42, - 3.7, 'es europe' ], [ 38.72, - 9.14, 'pt europe' ], [ 45.46, 9.19, 'it europe' ], [ 52.37, 4.9, 'nl europe' ],
		[ 51.34, 12.37, 'de europe' ], [ 48.2, 16.37, 'de europe' ], [ 50.08, 14.43, 'cs europe' ], [ 52.23, 21.01, 'pl europe' ], [ 55.68, 12.57, 'da europe' ], [ 60.39, 5.32, 'no europe' ], [ 59.33, 18.07, 'sv europe' ], [ 60.17, 24.94, 'fi europe' ], [ 34.69, 135.5, 'ja japan' ], [ 37.57, 126.98, 'ko other' ], [ - 33.87, 151.21, 'en other' ] ] ) assert.equal( said( lat, lon ), want, `${ lat }, ${ lon }` );

} );

test( 'its front is the wall to the street, and nothing is before it', () => {

	const [ one ] = planServices( [ built( box( - 15, 0, 15, 12 ), { class: 'fire_station' } ) ], { streets: [ street ], zone } );
	assert.deepEqual( [ one.at, one.out.map( Math.round ), one.word ], [ [ 0, 0 ], [ 0, - 1 ], 'FIRE STATION' ] );
	assert.ok( Math.abs( one.room - 17 ) < 9 );
	const [ other ] = planServices( [ built( box( - 15, 0, 15, 12 ), { class: 'fire_station' } ) ], { streets: [ street ], zone, free: ( x, y ) => y > 0 } );
	assert.ok( ! other || other.out[ 1 ] > - 0.5 );
	const apron = apronOf( one );
	assert.ok( apron.every( ( [ , y ] ) => y <= 1e-6 && y > - 26 ) );

} );

test( 'one sign for a campus, and none for its gym', () => {

	const list = planServices( [ built( box( 0, 0, 60, 20 ), { id: 'a', class: 'school', '@name': 'Hill Elementary' } ), built( box( 0, 30, 40, 50 ), { id: 'b', class: 'school' } ) ], { streets: [ street ], zone } );
	assert.deepEqual( list.map( one => one.name ), [ 'Hill Elementary' ] );
	assert.equal( serviceOf( { class: 'school', '@name': 'Gymnasium shed' }, 900 ), null );

} );

test( 'a tall flat hospital has a helipad, a low one none', () => {

	const at = top => planServices( [ built( box( 0, 0, 70, 40 ), { class: 'hospital' }, top ) ], { streets: [ street ], zone } )[ 0 ];
	assert.ok( at( 24 ).pad.r > 9 );
	assert.equal( at( 6 ).pad, undefined );
	// It goes on the roof that's really on top there, and nowhere where part of a taller block stands.
	const over = roof => planServices( [ built( box( 0, 0, 70, 40 ), { class: 'hospital' }, 24 ) ], { streets: [ street ], zone, roof } )[ 0 ];
	assert.equal( over( () => 40 ).pad.top, 40 );
	const { pad } = over( () => 24 );
	assert.equal( over( x => x > pad.x + 5 ? 40 : 24 ).pad, undefined );

} );

test( 'drawn everywhere, with an engine, a bus and an ambulance where there\'s room', () => {

	for ( const [ lat, lon ] of [ [ 49.19, - 122.85 ], [ 51.45, - 2.58 ], [ 48.86, 2.35 ], [ 34.69, 135.5 ], [ 30, 78 ] ] ) for ( const [ y, room ] of [ [ - 6, 0 ], [ - 40, 1 ] ] ) {

		const here = serviceZone( lat, lon ), list = planServices( [ built( box( - 15, 0, 15, 12 ), { class: 'fire_station', '@name': 'Hall 1' } ), built( box( 100, 0, 160, 20 ), { class: 'school', '@name': 'A School' } ), built( box( - 150, 0, - 90, 40 ), { class: 'hospital', '@name': 'General' }, 24 ) ], { streets: [ [ - 300, y, 300, y, 3 ] ], zone: here, lie: ( x, q ) => 10 + q * 0.03 } );
		assert.equal( list.length, 3 );
		const { solid, count } = buildServices( { list } );
		assert.ok( solid.children.length );
		if ( room ) { assert.equal( count.engines, 1 ); assert.equal( count.ambulances, 1 ); if ( here.style === 'canada' ) assert.equal( count.buses, 1 ); }
		for ( const { geometry } of solid.children ) for ( const v of geometry.attributes.position.array ) assert.ok( Number.isFinite( v ) );

	}

} );
