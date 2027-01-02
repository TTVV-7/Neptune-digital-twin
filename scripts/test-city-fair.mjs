// Fairgrounds (fair-plan.js, coasters.js, fair.js) and Coney Island's landmarks (coney-island.js). node --test scripts/test-city-fair.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Scene } from 'three';
import { Parts } from '../src/drive-app/city/bridge-parts.js';
import { coasterTrain, paceOf } from '../src/drive-app/city/coaster-trains.js';
import { coasterNamed, drawCoaster, drawStation, joinTracks, planCoaster } from '../src/drive-app/city/coasters.js';
import { parachuteJump, wonderWheel } from '../src/drive-app/city/coney-island.js';
import { RIDES, planFair } from '../src/drive-app/city/fair-plan.js';
import { buildFair } from '../src/drive-app/city/fair.js';
import { builtUp } from '../src/drive-app/city/pavement.js';
import { isPaved } from '../src/drive-app/city/place.js';
import { turnThings, turningCount, turns } from '../src/drive-app/city/turning.js';

// The Cyclone, in the two pieces the open map has it in (m).
const CYCLONE = [
	[ [ 198.2, 57.5 ], [ 195.5, 37.6 ], [ 181, 11.3 ], [ 181.9, 4.1 ], [ 188.3, - 0.4 ], [ 192.8, 0.5 ], [ 198.2, 7.7 ], [ 210, 104.7 ], [ 206.4, 112.8 ], [ 197.3, 114.6 ], [ 190.1, 109.2 ], [ 190.1, 105.6 ], [ 200.1, 59.4 ] ],
	[ [ 200.1, 59.4 ], [ 198.2, 38.5 ], [ 177.4, - 14 ], [ 180.1, - 21.3 ], [ 188.3, - 26.7 ], [ 196.4, - 22.2 ], [ 199.2, - 14 ], [ 197.3, 15 ], [ 208.2, 104.7 ], [ 206.4, 109.2 ], [ 201, 112.8 ], [ 196.4, 111.9 ], [ 192.8, 107.4 ], [ 191, 93.8 ], [ 198.2, 57.5 ] ],
].map( line => ( { name: 'Coney Island Cyclone', line } ) );
const dm = line => line.flatMap( p => p.map( v => Math.round( v * 10 ) ) );
const square = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ];
const [ track ] = joinTracks( CYCLONE );
const city = {
	size: [ 960, 960 ], landmarks: [], buildings: [ [ dm( square( 20, 20, 60, 50 ) ), 0, 80 ] ],
	roads: [ [ dm( [ [ - 200, 0 ], [ 300, 0 ] ] ), 10, 'minor' ], [ dm( [ [ 0, - 150 ], [ 0, 150 ] ] ), 3, 'path' ] ],
	fair: { rings: [ dm( square( - 100, - 120, 120, 120 ) ) ], coasters: [ [ track.name, 1, dm( track.line ) ] ] },
};

test( 'a track mapped in pieces is one ride, whichever way round each piece runs', () => {

	assert.equal( joinTracks( CYCLONE ).length, 1 );
	assert.ok( track.closed );
	const other = joinTracks( [ CYCLONE[ 0 ], { ...CYCLONE[ 1 ], line: CYCLONE[ 1 ].line.slice().reverse() } ] );
	assert.equal( other.length, 1 );
	assert.equal( joinTracks( [ ...CYCLONE, { name: 'Another', line: [ [ 200.1, 59.4 ], [ 230, 90 ] ] } ] ).length, 2, 'not one of another name' );

} );

test( 'a coaster climbs once to its top, then never goes higher than its last hill lets it', () => {

	const plan = planCoaster( track ), n = plan.points.length, [ from ] = plan.lift, h = Array.from( { length: n }, ( _, i ) => plan.points[ ( from + i ) % n ].h ), top = h.indexOf( Math.max( ...h ) );
	assert.ok( Math.abs( h[ top ] - 26 ) < 2.5, `${ h[ top ].toFixed( 1 ) } m high` );
	for ( let i = 1; i <= top; i ++ ) assert.ok( h[ i ] >= h[ i - 1 ] - 0.05, 'the lift only climbs' );
	for ( let i = 1; i < n; i ++ ) assert.ok( Math.abs( h[ i ] - h[ i - 1 ] ) < 3.2, `a step of ${ ( h[ i ] - h[ i - 1 ] ).toFixed( 1 ) } m` );
	// (Its hills shrink as it slows.)
	const hills = h.filter( ( v, i ) => i > top + 3 && i < n - 1 && v > h[ i - 1 ] && v >= h[ i + 1 ] );
	assert.ok( hills.length >= 3 && Math.max( ...hills ) < h[ top ] - 2 );
	assert.ok( plan.points.every( p => Number.isFinite( p.h + p.x + p.y + p.lean ) && p.h > 0 ) );

} );

test( 'every post of it stands under its own track, and none in a road', () => {

	const across = planCoaster( track, ( x, y ) => Math.abs( y - 40 ) < 6 ? 5.8 : 1.2 );
	for ( const p of across.points ) if ( Math.abs( p.y - 40 ) < 6 ) assert.ok( p.h >= 5.8 );
	for ( const name of [ 'Coney Island Cyclone', 'Steel One' ] ) {

		const parts = new Parts( ( [ e, y, n ] ) => ( { x: e, y, z: n } ) ), plan = planCoaster( { ...track, name }, ( x, y ) => Math.abs( y - 40 ) < 6 ? 5.8 : 1.2 );
		drawCoaster( parts, plan, () => 7, ( x, y ) => Math.abs( y - 40 ) > 6.5 );
		for ( const { geometry: { attributes: { position: p } } } of parts.meshes( null, 'track' ) ) for ( let i = 0; i < p.count; i ++ ) {

			const [ x, y, z ] = [ p.getX( i ), p.getY( i ), p.getZ( i ) ];
			assert.ok( plan.points.some( q => Math.hypot( q.x - x, q.y - z ) < 6.5 ), `a corner of ${ name } at ${ x.toFixed() }, ${ z.toFixed() }` );
			assert.ok( y > 6.7 && y < 7 + plan.tall + 3 );
			if ( Math.abs( z - 40 ) < 4 ) assert.ok( y > 7 + 4.6, `${ name } is ${ ( y - 7 ).toFixed( 1 ) } m over the road` );

		}

	}

} );

test( 'rides and stalls stand on open ground in the park, clear of each other', () => {

	const { rides, stalls, clear } = planFair( city );
	assert.ok( rides.length >= 8, `${ rides.length } rides` );
	assert.ok( new Set( rides.map( r => r.kind ) ).size >= 6 );
	assert.ok( rides.filter( r => r.kind === 'wheel' ).length <= 1 );
	assert.ok( stalls.length > 5 );
	for ( const { kind, e, n } of rides ) {

		const room = RIDES[ kind ];
		assert.ok( e - room > - 102 && e + room < 122 && n - room > - 122 && n + room < 122, `${ kind } hangs over the park's edge` );
		assert.ok( Math.abs( n ) > room + 4, `${ kind } is in the street` );
		assert.ok( ! ( e > 20 - room * 0.7 && e < 60 + room * 0.7 && n > 20 - room * 0.7 && n < 50 + room * 0.7 ), `${ kind } is in the building` );

	}

	for ( const [ i, a ] of rides.entries() ) for ( const b of rides.slice( i + 1 ) ) assert.ok( Math.hypot( a.e - b.e, a.n - b.n ) > RIDES[ a.kind ] + RIDES[ b.kind ] - 2.5, `${ a.kind } and ${ b.kind } overlap` );
	assert.equal( clear( 50, 1 ), false );
	assert.equal( clear( 40, 35 ), false );
	const again = planFair( city );
	assert.deepEqual( [ again.rides, again.stalls ], [ rides, stalls ], 'the same park every time' );
	// (Half of it under water: nothing stands in that.)
	const lake = planFair( { ...city, fair: { ...city.fair, wet: [ [ - 1500, - 1500, 100, - 1500, 100, 1500, - 1500, 1500 ] ] } } );
	assert.ok( lake.rides.length > 1 && lake.rides.every( r => r.e - RIDES[ r.kind ] > 10 - 2.5 ), 'a ride in the lake' );

} );

test( 'drawn, it has no corner nowhere, and no mesh too big to send at once', () => {

	const group = buildFair( city, { at: () => 3 } );
	let points = 0;
	group.traverse( o => { if ( ! o.isMesh ) return; const p = o.geometry.attributes.position; points += p.count; assert.ok( p.count < 60000 ); assert.ok( p.array.every( Number.isFinite ), o.name ); } );
	assert.ok( points > 30000 && points < 260000, `${ points } points` );

} );

test( 'the wheel and the jump are as high as they are', () => {

	for ( const [ build, low, high ] of [ [ wonderWheel, 44, 47 ], [ parachuteJump, 78, 83 ] ] ) {

		const group = build();
		let top = 0, triangles = 0;
		group.updateMatrixWorld( true );
		group.traverse( o => { if ( ! o.isMesh || o.isInstancedMesh ) return; const p = o.geometry.attributes.position; triangles += p.count / 3; for ( let i = 0; i < p.count; i ++ ) top = Math.max( top, p.getY( i ) + ( o.parent.position.y ?? 0 ) ); } );
		assert.ok( top > low && top < high, `${ group.name } is ${ top.toFixed( 1 ) } m` );
		assert.ok( triangles < 14000, `${ group.name }: ${ triangles } triangles` );

	}

} );

test( 'what turns goes round while it\'s in the city, its cars with it, and is let go after', () => {

	const scene = new Scene(), before = turningCount(), wheel = wonderWheel(), [ cars ] = wheel.children.filter( o => o.isInstancedMesh ), was = cars.instanceMatrix.array.slice();
	assert.equal( turningCount(), before + 1 );
	turnThings( 1, scene );
	assert.deepEqual( cars.instanceMatrix.array, was, 'not before it\'s there' );
	scene.add( wheel );
	turnThings( 1, scene );
	assert.notDeepEqual( cars.instanceMatrix.array, was );
	scene.remove( wheel );
	turnThings( 1, scene );
	assert.equal( turningCount(), before );
	turns( wheel, 1 );
	turnThings( 200, scene );
	turnThings( 1, scene );
	assert.equal( turningCount(), 0, 'nor kept for ever if it never comes' );

} );

test( 'a fairground\'s ground is paved, though few buildings stand on it', () => {

	const ground = { columns: 41, rows: 41, spacing: 10, west: - 200, north: 200 }, ring = dm( square( - 50, - 50, 50, 50 ) );
	const [ plain, made ] = [ builtUp( ground, [], [], null ), builtUp( ground, [], [], null, [ ring ] ) ], middle = 20 * 41 + 20;
	assert.equal( plain.town[ middle ], 0 );
	assert.equal( made.town[ middle ], 1 );
	assert.equal( made.town[ 0 ], 0 );

} );

test( 'a great square is paved wherever it is, and a park is not', () => {

	assert.ok( isPaved( { subtype: 'pedestrian', class: 'pedestrian' }, 'moscow' ), 'Red Square' );
	assert.ok( isPaved( { subtype: 'transportation', class: 'plaza' }, 'paris' ) );
	assert.ok( isPaved( { subtype: 'entertainment', class: 'theme_park' }, null ) );
	assert.ok( ! isPaved( { subtype: 'park', class: 'park' }, 'moscow' ) );
	assert.ok( isPaved( { subtype: 'developed', class: 'commercial' }, 'nyc' ) && ! isPaved( { subtype: 'developed', class: 'commercial' }, 'moscow' ), 'nor the ground round shops, but in New York' );

} );

// Playland's in Vancouver, as the map has it (m): four pieces, and no name.
const PLAYLAND = [
	[ [ 4526, - 2297 ], [ 4526, - 2301 ], [ 4522, - 2309 ], [ 4512, - 2312 ], [ 4505, - 2308 ], [ 4502, - 2304 ], [ 4501, - 2293 ] ], [ [ 4520, - 2275 ], [ 4526, - 2297 ] ],
	[ [ 4507, - 2182 ], [ 4508, - 2171 ], [ 4514, - 2167 ], [ 4520, - 2169 ], [ 4522, - 2174 ], [ 4522, - 2180 ], [ 4510, - 2221 ], [ 4520, - 2275 ] ],
	[ [ 4501, - 2293 ], [ 4501, - 2174 ], [ 4502, - 2169 ], [ 4509, - 2163 ], [ 4519, - 2163 ], [ 4526, - 2167 ], [ 4528, - 2174 ], [ 4529, - 2255 ], [ 4526, - 2267 ], [ 4521, - 2270 ], [ 4512, - 2270 ], [ 4507, - 2268 ], [ 4505, - 2263 ], [ 4505, - 2177 ], [ 4505, - 2170 ], [ 4514, - 2165 ], [ 4523, - 2169 ], [ 4526, - 2175 ], [ 4525, - 2181 ], [ 4516, - 2213 ], [ 4526, - 2258 ], [ 4523, - 2264 ], [ 4516, - 2269 ], [ 4512, - 2268 ], [ 4508, - 2264 ], [ 4507, - 2182 ] ],
].map( line => ( { line } ) );

test( "Playland's coaster is known by where it is, and has its measured hills whichever way the map runs", () => {

	assert.equal( coasterNamed( 49.2824, - 123.0353 ), 'Playland Wooden Coaster' );
	assert.equal( coasterNamed( 49.25, - 123.0353 ), '' );
	const [ one ] = joinTracks( PLAYLAND );
	for ( const line of [ one.line, one.line.slice().reverse() ] ) {

		const plan = planCoaster( { ...one, line, name: 'Playland Wooden Coaster' } ), high = ( x, y ) => { const p = plan.points.reduce( ( a, b ) => Math.hypot( b.x - x, b.y - y ) < Math.hypot( a.x - x, a.y - y ) ? b : a ); return p.h; };
		assert.ok( plan.wood );
		assert.ok( Math.abs( high( 4501, - 2242 ) - 22 ) < 1.5, String( high( 4501, - 2242 ) ) );
		assert.ok( high( 4501, - 2208 ) < 4 && high( 4514, - 2162.5 ) > 17 && high( 4529, - 2231 ) > 14 && high( 4529, - 2201 ) < 3.5 );

	}

} );

test( 'a train climbs slowly, falls fast, and is back where it started; people get on under a roof', () => {

	const plan = planCoaster( { ...joinTracks( PLAYLAND )[ 0 ], name: 'Playland Wooden Coaster' } ), { times, lap, order } = paceOf( plan );
	assert.equal( order[ 0 ], order.at( - 1 ) );
	assert.ok( lap > 50 && lap < 140, String( lap ) );
	const fastest = Math.min( ...times.slice( 1 ).map( ( t, k ) => t - times[ k ] ) );
	assert.ok( 2 / fastest > 14 && 2 / fastest < 30, String( 2 / fastest ) );
	assert.ok( times.every( ( t, k ) => ! k || t > times[ k - 1 ] ) );
	const scene = new Scene(), train = coasterTrain( plan, () => 30 );
	scene.add( train );
	for ( let i = 0; i < 400; i ++ ) turnThings( 0.25, scene );
	assert.ok( ! [ ...train.instanceMatrix.array ].some( Number.isNaN ) );
	const m = train.instanceMatrix.array, gap = Math.hypot( m[ 12 ] - m[ 28 ], m[ 13 ] - m[ 29 ], m[ 14 ] - m[ 30 ] );
	assert.ok( gap > 1.8 && gap < 4.5, String( gap ) );
	const parts = new Parts( ( [ e, y, n ] ) => ( { x: e, y, z: n } ) );
	assert.ok( drawStation( parts, plan, () => 30 ) );
	assert.equal( drawStation( parts, plan, () => 30, () => false ), false );

} );
