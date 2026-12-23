// The railways up on their structure over the streets (src/drive-app/city/elevated.js): a made-up line of
// three tracks along a street with another crossing it, a station on it, and an end that comes down.
import assert from 'node:assert/strict';
import test from 'node:test';
import { columnsHold, buildElevated, elevatedRails, elevatedTrains, planElevated } from '../src/drive-app/city/elevated.js';
import { roadGrid, roadIndex } from '../src/drive-app/city/build.js';
import { metroLines } from '../src/drive-app/city/metro.js';
import { elevatedAt } from '../src/drive-app/city/regions.js';

const at = ( e, n ) => 10 + n * 0.01;
const line = ( x, n0, n1 ) => [ x, n0, x, n1 ].map( v => v * 10 );
const hall = ( x0, x1 ) => [ x0, - 60, x1, - 60, x1, 60, x0, 60 ].map( v => v * 10 );
const el = { style: 'newyork', tracks: [ [ line( - 4, - 400, 400 ), 2, 0 ], [ line( 0, - 400, 400 ), 2, 0 ], [ line( 4, - 400, 400 ), 2, 2 ] ], halls: [ hall( - 9.5, - 5.6 ), hall( 5.6, 9.5 ) ] };
const roads = [ [ line( 0, - 400, 400 ), 13, 'major' ], [ [ - 300, 100, 300, 100 ].map( v => v * 10 ), 14, 'major' ] ];
const city = { roads }, plan = planElevated( el, at ), roadsNear = roadGrid( city );
const made = buildElevated( plan, at, { roadsNear, nearestRoad: roadIndex( city ) } );

test( 'tracks side by side share one structure', () => {

	assert.equal( plan.runs[ 0 ][ 10 ].offs.size, 3 );
	assert.ok( plan.runs.length <= 2, `${ plan.runs.length } runs` );

} );

test( 'its rails are high enough over the street, and come down where they should', () => {

	for ( const { points } of plan.tracks.slice( 0, 2 ) ) for ( const p of points ) assert.ok( p.h - at( p.e, p.n ) > 7 && p.h - at( p.e, p.n ) < 8, `${ p.h - at( p.e, p.n ) }` );
	const last = plan.tracks[ 2 ].points.at( - 1 );
	assert.ok( last.h - at( last.e, last.n ) < 0.6 );

} );

test( 'its columns stand at the kerbs, clear of the street and of the one that crosses', () => {

	assert.ok( made.count.columns > 60 );
	for ( const { e, n, r } of made.posts ) if ( r > 0.3 && n < 150 ) assert.ok( ! roadsNear( e, n, 0.2 ), `a column on the road at ${ e.toFixed( 1 ) }, ${ n.toFixed( 1 ) }` );
	const columns = made.posts.filter( p => p.r === 0.42 );
	assert.ok( columns.every( p => Math.abs( Math.abs( p.e ) - 7.1 ) < 0.5 || p.n > 150 ), 'not at the kerbs' );

} );

test( 'a station: its platforms beside the outer tracks, stairs down, and the trains stop at it', () => {

	assert.equal( plan.platforms.length, 2 );
	assert.deepEqual( plan.platforms.map( p => p.island ), [ false, false ] );
	assert.ok( made.count.stairs >= 2 );
	const lines = metroLines( elevatedRails( plan ) );
	assert.equal( lines.length, 3 );
	assert.ok( lines.every( l => l.stops.length === 1 && Math.abs( l.stops[ 0 ] - 400 ) < 10 ), JSON.stringify( lines.map( l => l.stops ) ) );
	assert.equal( elevatedTrains( plan ).form.length, 6 );

} );

test( 'nothing tall goes under it', () => {

	assert.ok( plan.over( 0, 0 ) && plan.over( 6, 33 ) );
	assert.ok( ! plan.over( 20, 0 ) );

} );

test( 'a column stops a car head on, and turns one that clips it aside', () => {

	const hold = columnsHold( [ { e: 0, n: 0, y: 0, r: 0.4 } ] ), car = { active: true, east: 0, north: - 2.2, y: 0, heading: 0, speed: 20, width: 1.9, front: 2.2, rear: 2.2 };
	assert.equal( Math.round( hold( car ) ), 20 );
	assert.ok( car.speed < 0 && car.north <= - 2.59 );
	const by = { ...car, east: - 1.2, north: 0, speed: 20 };
	hold( by );
	assert.ok( by.east <= - 1.34 && by.speed > 17, JSON.stringify( by ) );

} );

test( 'only where the city has them', () => {

	assert.equal( elevatedAt( 40.697, - 73.935 ), 'newyork' );
	assert.equal( elevatedAt( 41.884, - 87.63 ), 'chicago' );
	assert.equal( elevatedAt( 48.86, 2.34 ), null );

} );
