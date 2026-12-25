import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from 'three';
import { SIGNS, STREETS, spansOf, strungNear, wallFrom } from '../src/drive-app/city/strung-plan.js';
import { buildStrung, signShapes } from '../src/drive-app/city/strung.js';

// Run with `npm run test:city-strung`: what hangs over Chinatown's and Little Italy's streets (strung-plan.js, strung.js).

const HOME = [ 40.717, - 73.998 ];
// A street north and south through the origin, its walls 7 m either side, open where another crosses it (n 40 to 60).
const built = ( e, n ) => Math.abs( e ) >= 7 && Math.abs( e ) < 30 && ! ( n > 40 && n < 60 );
const north = { along: [ [ HOME[ 0 ] - 0.001, HOME[ 1 ] ], [ HOME[ 0 ] + 0.001, HOME[ 1 ] ] ], every: 8, slant: 0, high: 6 };

test( 'a string goes from wall to wall, and there is none over a crossing', () => {

	assert.ok( Math.abs( wallFrom( 0, 0, 1, 0, built ) - 7 ) < 0.15 );
	assert.equal( wallFrom( 0, 50, 1, 0, built ), null );
	assert.equal( wallFrom( 10, 0, 1, 0, built ), null, 'not from inside a building' );
	const spans = spansOf( north, HOME, 1000, built );
	assert.ok( spans.length > 20 );
	for ( const { a, b } of spans ) {

		assert.ok( Math.abs( Math.abs( a[ 0 ] ) - 7 ) < 0.15 && Math.abs( Math.abs( b[ 0 ] ) - 7 ) < 0.15 );
		assert.ok( a[ 1 ] <= 40 || a[ 1 ] >= 60 );

	}

	// Slanting, one this way and the next that.
	const [ one, two ] = spansOf( { ...north, slant: 3 }, HOME, 1000, built ), over = ( { a, b } ) => a[ 1 ] - b[ 1 ];
	assert.ok( Math.abs( Math.abs( over( one ) ) - 3 ) < 0.01 && over( one ) * over( two ) < 0 );

} );

test( 'the streets are where they should be, and nothing hangs low enough for a truck to meet', () => {

	for ( const { id, along, every, high, tinsel, red } of STREETS ) {

		assert.ok( every > 3 && along.length > 1, id );
		for ( const [ lat, lon ] of along ) assert.ok( lat > ( id === 'stone-street-lights' ? 40.704 : 40.713 ) && lat < 40.721 && lon > ( id === 'stone-street-lights' ? - 74.0105 : - 74.001 ) && lon < - 73.996, id );
		// (The widest of them is 16 m from wall to wall.)
		const wide = { 'doyers-street': 10, 'stone-street-lights': 11.5 }[ id ] ?? 16, low = tinsel ? high - 0.6 : high - 0.35 - wide * 0.035 - ( red ? 1.1 : 0.66 );
		assert.ok( low > 4.4, `${ id }: ${ low }` );

	}

	assert.ok( strungNear( HOME, 1100 ) );
	assert.ok( ! strungNear( [ 51.5, - 0.12 ], 1100 ) );

} );

test( 'the sign reads from the way it faces, and clears a truck', () => {

	const { face, frame } = signShapes( ( s, y, d ) => [ s, y, d ] );
	const ys = face.at.filter( ( _, i ) => i % 3 === 1 ), xs = face.at.filter( ( _, i ) => i % 3 === 0 );
	assert.ok( Math.min( ...ys ) + SIGNS[ 0 ].high > 5, `its tail ${ Math.min( ...ys ) }` );
	assert.ok( Math.max( ...xs ) - Math.min( ...xs ) > 10 && Math.max( ...xs ) - Math.min( ...xs ) < 11.6 );
	assert.ok( [ ...face.at, ...face.colour, ...frame.at ].every( Number.isFinite ) );
	// (Its front looks at who reads it: nearly every triangle there goes round against the clock.)
	let toward = 0, away = 0;
	for ( let i = 0; i < face.at.length; i += 9 ) { const [ ax, ay, az, bx, by, bz, cx, cy, cz ] = face.at.slice( i, i + 9 ); if ( az > 0.04 && bz > 0.04 && cz > 0.04 ) { if ( ( bx - ax ) * ( cy - ay ) - ( by - ay ) * ( cx - ax ) > 0 ) toward ++; else away ++; } }
	assert.ok( toward > away * 20, `${ toward } and ${ away }` );

} );

test( 'a place has them drawn once near, in few pieces, and one elsewhere has none', () => {

	// Walls 7.5 m each side of every street's own line.
	const R = 111194.93, across = R * Math.cos( HOME[ 0 ] * Math.PI / 180 );
	const lines = STREETS.map( ( { along } ) => along.map( ( [ lat, lon ] ) => [ ( lon - HOME[ 1 ] ) * across, ( lat - HOME[ 0 ] ) * R ] ) );
	const off = ( e, n ) => Math.min( ...lines.flatMap( line => line.slice( 1 ).map( ( [ e1, n1 ], i ) => { const [ e0, n0 ] = line[ i ], l = ( e1 - e0 ) ** 2 + ( n1 - n0 ) ** 2, t = Math.max( 0, Math.min( 1, ( ( e - e0 ) * ( e1 - e0 ) + ( n - n0 ) * ( n1 - n0 ) ) / l ) ); return Math.hypot( e - e0 - ( e1 - e0 ) * t, n - n0 - ( n1 - n0 ) * t ); } ) ) );
	const walls = ( e, n ) => off( e, n ) > 7.5, group = new Group(), squares = [];
	const count = buildStrung( { origin: HOME, size: [ 2200, 2200 ] }, () => 5, group, squares, walls );
	assert.ok( count.strung > 90, `${ count.strung } strings` );
	assert.equal( count.signs, 2 );
	assert.ok( group.children.length < 90, `${ group.children.length } pieces` );
	let points = 0;
	const spot = new Vector3();
	for ( const { mesh, range, half } of squares ) {

		assert.ok( ! mesh.visible && range > 0 && half > 0 );
		const { position } = mesh.geometry.attributes;
		points += position.count;
		if ( mesh.isInstancedMesh ) continue;
		for ( let i = 0; i < position.count; i += 7 ) { spot.fromBufferAttribute( position, i ); assert.ok( spot.y > 5 + 4.4 && spot.y < 5 + 10, `${ mesh.name } at ${ spot.y - 5 } m` ); }

	}

	assert.ok( points < 160000, `${ points } points` );
	const none = buildStrung( { origin: [ 48.86, 2.35 ], size: [ 2200, 2200 ] }, () => 0, new Group(), [], walls );
	assert.deepEqual( none, { strung: 0, signs: 0 } );

} );
