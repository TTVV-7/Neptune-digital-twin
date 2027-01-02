import assert from 'node:assert/strict';
import test from 'node:test';
import { crossingsOf, limitOf, planRoadSigns, signsOf } from '../src/drive-app/city/road-signs-plan.js';
import { roadSignParts, roadSignShapes } from '../src/drive-app/city/road-signs.js';
import { buildNet } from '../src/drive-app/city/roadnet.js';
import { SMASH } from '../src/drive-app/city/smash.js';

const run = steps => { let r; while ( ! ( r = steps.next() ).done ); return r.value; };
const key = line => line.slice( 0, 4 ).join();
// A street going north, and another across it, one way to the east.
const north = [ 0, - 3000, 0, 0, 0, 3000 ], east = [ - 2000, 0, 0, 0, 2000, 0 ];
const city = { origin: [ 49.1, - 122.7 ], roads: [ [ north, 9, 'minor', null ], [ east, 8, 'minor', null ] ], limits: { [ key( north ) ]: 50 }, lanes: { [ key( east ) ]: [ 0, 0, 0, 16 ] } };
const street = ( x, y, by = 0 ) => Math.abs( x ) < 4.5 + by || Math.abs( y ) < 4 + by && Math.abs( x ) < 200 + by;

test( 'a limit is what the map says, in km/h or miles', () => {

	assert.equal( limitOf( { speed_limits: '[{"max_speed":{"unit":"km/h","value":50}}]' } ), 50 );
	assert.equal( limitOf( { speed_limits: '[{"max_speed":{"unit":"mph","value":35}}]' } ), - 35 );
	assert.equal( limitOf( { speed_limits: '[{"max_speed":{"unit":"km/h","value":60},"between":[0,0.3]},{"max_speed":{"unit":"km/h","value":80},"between":[0.3,1]}]' } ), 80 );
	assert.equal( limitOf( { speed_limits: '[{"max_speed":{"unit":"km/h","value":30},"when":{"during":"Mo-Fr"}}]' } ), 0 );
	for ( const said of [ undefined, 'nonsense', '[]', '[{"max_speed":{"unit":"km/h","value":47}}]' ] ) assert.equal( limitOf( { speed_limits: said } ), 0 );

} );

test( 'whose signs they are', () => {

	assert.equal( signsOf( 49.1, - 122.7 ), 'canada' ); assert.equal( signsOf( 43.65, - 79.38 ), 'canada' ); assert.equal( signsOf( 47.6, - 122.3 ), 'usa' ); assert.equal( signsOf( 34.05, - 118.2 ), 'usa' ); assert.equal( signsOf( 25.77, - 80.2 ), 'usa' );
	for ( const at of [ [ 51.5, - 0.1 ], [ 19.4, - 99.1 ], [ - 33.9, 151.2 ], [ 35.7, 139.7 ] ] ) assert.equal( signsOf( ...at ), 'world', at.join() );

} );

test( 'limits stand on the side you drive on, facing you, now and then', () => {

	const list = planRoadSigns( city, buildNet( city ), { street } ).filter( one => one.kind === 'limit' );
	assert.ok( list.length >= 4 && list.length <= 6, String( list.length ) );
	for ( const { at: [ x, y ], heading, value } of list ) { assert.equal( value, 50 ); assert.ok( ! street( x, y ) && Math.abs( x ) < 7 ); assert.ok( Math.cos( heading ) * x < 0, `${ x } looks ${ heading }` ); }

} );

test( 'no entry only where a one-way street comes out', () => {

	const list = planRoadSigns( city, buildNet( city ), { street } ).filter( one => one.kind === 'noentry' );
	assert.equal( list.length, 1 );
	// On the west arm by the corner, looking east at whoever would turn in.
	assert.ok( list[ 0 ].at[ 0 ] < - 5 && list[ 0 ].at[ 0 ] > - 20 && Math.sin( list[ 0 ].heading ) > 0.9 );

} );

test( 'a school has its signs on the streets round it, and arrows go round a bend with no houses', () => {

	const list = planRoadSigns( { ...city, services: { list: [ { kind: 'school', at: [ 20, 150 ] } ] } }, buildNet( city ), { street } ).filter( one => one.kind === 'school' );
	assert.equal( list.length, 2 );
	for ( const { at: [ , y ], heading } of list ) assert.ok( Math.cos( heading ) * ( y - 150 ) > 0 );
	const bend = Array.from( { length: 13 }, ( _, k ) => [ Math.round( Math.cos( k / 12 * Math.PI ) * 250 ), Math.round( Math.sin( k / 12 * Math.PI ) * 250 ) ] ).flat(), road = { origin: [ 46.5, 10.4 ], roads: [ [ [ 250, - 900, ...bend, - 250, - 900 ], 7, 'minor', null ] ] };
	const arrows = planRoadSigns( road, buildNet( road ), { lived: () => false } ).filter( one => one.kind === 'bend' );
	assert.ok( arrows.length >= 4, String( arrows.length ) );
	for ( const { at: [ x, y ], heading, value } of arrows ) {

		assert.ok( Math.hypot( x, y ) > 27 );
		// It points the way the road goes on past it: in towards the bend's middle, across whoever looks at it.
		const rx = - Math.cos( heading ), ry = Math.sin( heading ), px = rx * value, py = ry * value;
		assert.ok( px * - x + py * - y > - 8, `${ [ x, y, heading, value ] }` );

	}
	assert.equal( planRoadSigns( road, buildNet( road ), {} ).length, 0 );

} );

test( 'people crossing have a sign each way, but not at lights or a stop', () => {

	const net = buildNet( city, [ [ 0, 1500, 0, 30 ], [ 0, 60, 0, 30 ] ] ), crossings = crossingsOf( net );
	assert.ok( crossings.some( c => Math.abs( c.y - 150 ) < 0.1 ) );
	assert.equal( planRoadSigns( city, net, { street, crossings: crossings.filter( c => c.y > 100 ) } ).filter( one => one.kind === 'walkers' ).length, 2 );

} );

test( 'they are light, and fall over when hit', () => {

	for ( const [ name, { triangles } ] of Object.entries( roadSignShapes() ) ) assert.ok( triangles[ 0 ] < 420 && triangles[ 1 ] < 190, `${ name } ${ triangles }` );
	const made = run( roadSignParts( planRoadSigns( city, buildNet( city ), { street } ), () => 0, 'canada' ) );
	assert.ok( made.count.limit >= 4 && made.count.noentry === 1 && made.group.children.length <= 4 && SMASH[ 'road-sign' ] );
	assert.equal( run( roadSignParts( [], () => 0, 'usa' ) ), null );

} );

test( 'a way in gives way where the map has the sign, unless a stop sign is nearer', async () => {

	const { yieldsAt } = await import( '../src/drive-app/city/streetlife.js' );
	assert.equal( yieldsAt( {}, 0, 0, 12 ), false );
	assert.equal( yieldsAt( { yields: [ 50, 0 ] }, 0, 0, 12 ), true );
	assert.equal( yieldsAt( { yields: [ 500, 0 ] }, 0, 0, 12 ), false );
	assert.equal( yieldsAt( { yields: [ 50, 0 ], halts: [ 0, 20 ] }, 0, 0, 12 ), false );

} );
