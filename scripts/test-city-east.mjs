// Shanghai, Beijing, Bangkok and Cairo in City Drive: their landmarks' models and places (icon-places.js), their street things
// (east-plan.js, east-kit.js), what's driven there (fleet-east.js), their regions, their trees and their signs.
// node --test scripts/test-city-east.mjs
import { groundLook } from '../src/drive-app/city/pavement.js';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import '../src/drive-app/city/east-kit.js';
import { planEast } from '../src/drive-app/city/east-plan.js';
import { easternKinds, EAST_PARKED, EAST_TRAFFIC } from '../src/drive-app/city/fleet-east.js';
import { indianKinds } from '../src/drive-app/city/fleet-indian.js';
import { ICON_PLACES, partOf, standOf } from '../src/drive-app/city/icon-places.js';
import '../src/drive-app/city/india-kit.js';
import { ICONS } from '../src/drive-app/city/landmarks.js';
import { placeLook } from '../src/drive-app/city/looks.js';
import { shapeOf } from '../src/drive-app/city/new-york-kit.js';
import { KERBS } from '../src/drive-app/city/new-york-plan.js';
import { regionAt, REGIONS } from '../src/drive-app/city/regions.js';

const near = ( lat, lon ) => i => Math.hypot( i.lat - lat, i.lon - lon ) < 0.2;
const CITIES = { shanghai: [ 31.2304, 121.4737, 15 ], beijing: [ 39.9075, 116.3913, 41 ], bangkok: [ 13.7563, 100.5018, 19 ], cairo: [ 30.0444, 31.2357, 18 ] };
const THEIRS = Object.fromEntries( Object.entries( CITIES ).map( ( [ name, [ lat, lon ] ] ) => [ name, ICON_PLACES.filter( near( lat, lon ) ).filter( i => ! /^(great-pyramid|pyramid-|sphinx|giza)/.test( i.id ) ) ] ) ), ALL = Object.values( THEIRS ).flat();
const file = path => fileURLToPath( new URL( `../drive/public/cities/kit/${ path }`, import.meta.url ) );

test( 'each landmark has its model, light enough to load, and its own name', () => {

	for ( const [ name, list ] of Object.entries( THEIRS ) ) assert.ok( list.length >= CITIES[ name ][ 2 ], `${ name }: ${ list.length }` );
	assert.equal( new Set( ALL.map( i => i.id ) ).size, ALL.length );
	for ( const as of new Set( ALL.map( i => i.as ?? i.id ) ) ) {

		assert.ok( ICONS.includes( as ), as );
		assert.ok( existsSync( file( `icons/${ as }.glb` ) ), as );
		// (The Temple of the Emerald Buddha is a whole walled close of a dozen buildings, the Meridian Gate six in one.)
		const size = statSync( file( `icons/${ as }.glb` ) ).size;
		assert.ok( size < ( [ 'wat-phra-kaew', 'meridian-gate' ].includes( as ) ? 560_000 : 400_000 ), `${ as }: ${ size }` );

	}

	for ( const sheet of [ 'china-signs', 'thai-signs', 'cairo-signs' ] ) assert.ok( statSync( file( `${ sheet }.webp` ) ).size < 400_000 && statSync( file( `${ sheet }-small.webp` ) ).size < 200_000, sheet );

} );

test( 'a drive to see one begins facing it, and far enough off', () => {

	for ( const { id, heading, stand } of ALL.filter( i => i.stand ) ) {

		const { at: [ e, n ], heading: way } = standOf( { heading, stand }, 0, 0 ), [ , , tx = 0, tz = 0 ] = stand, a = heading * Math.PI / 180;
		const toward = Math.atan2( tx * Math.sin( a ) + tz * Math.cos( a ) - e, tx * Math.cos( a ) - tz * Math.sin( a ) - n ) * 180 / Math.PI;
		assert.ok( Math.abs( ( way - toward + 540 ) % 360 - 180 ) < 1, `${ id } looks ${ way }, it's at ${ toward }` );
		assert.ok( Math.hypot( e, n ) > 25 && Math.hypot( e, n ) < 1050, `${ id } from ${ Math.hypot( e, n ) } m` );

	}

	for ( const icon of ALL ) assert.ok( ! partOf( icon, 600, 600, 500 ), icon.id );
	// A length of the Forbidden City's wall is never what a drive is there to see (place.js's `sight`).
	for ( const icon of ALL.filter( i => i.id.startsWith( 'palace-wall' ) ) ) assert.ok( icon.reach <= 10 && ! icon.stand, icon.id );

} );

test( 'the wall round the Forbidden City meets its gates and corner towers', () => {

	const at = id => { const i = ICON_PLACES.find( p => p.id === id ); return { ...i, e: ( i.lon - 116.39 ) * 111_194.9 * Math.cos( 39.9167 * Math.PI / 180 ), n: ( i.lat - 39.9167 ) * 111_194.9 }; };
	const ends = id => { const { e, n, heading, size: [ , long ] } = at( id ), a = ( heading + 90 ) * Math.PI / 180; return [ - 1, 1 ].map( s => [ e + s * long / 2 * Math.sin( a ), n + s * long / 2 * Math.cos( a ) ] ); };
	const runs = [ 'n1', 'n2', 's1', 's2', 'w1', 'w2', 'w3', 'w4', 'w5', 'e1', 'e2', 'e3', 'e4', 'e5' ].map( k => ends( `palace-wall-${ k }` ) ), posts = [ 'palace-corner-tower', 'palace-corner-tower-sw', 'palace-corner-tower-se', 'palace-corner-tower-ne', 'gate-of-divine-might', 'meridian-gate', 'palace-west-gate', 'palace-east-gate' ].map( at );
	runs.forEach( ( run, k ) => run.forEach( ( [ e, n ] ) => {

		const post = Math.min( ...posts.map( p => { const a = p.heading * Math.PI / 180, dx = e - p.e, dy = n - p.n; return Math.hypot( Math.max( 0, Math.abs( dx * Math.sin( a ) + dy * Math.cos( a ) ) - p.size[ 0 ] / 2 ), Math.max( 0, Math.abs( dx * Math.cos( a ) - dy * Math.sin( a ) ) - p.size[ 1 ] / 2 ) ); } ) );
		const next = Math.min( ...runs.filter( ( _, j ) => j !== k ).map( ( [ a, b ] ) => { const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( e - a[ 0 ] ) * dx + ( n - a[ 1 ] ) * dy ) / ( dx * dx + dy * dy ) ) ); return Math.hypot( a[ 0 ] + dx * t - e, a[ 1 ] + dy * t - n ); } ) );
		assert.ok( Math.min( post, next ) < 2, `run ${ k } ends ${ Math.min( post, next ).toFixed( 1 ) } m short` );

	} ) );

} );

test( 'each city has its own region, with colours enough for its signs, and its own trees', () => {

	for ( const [ name, [ lat, lon ] ] of Object.entries( CITIES ) ) {

		assert.equal( regionAt( lat, lon ), name );
		assert.ok( REGIONS[ name ].accents.length >= 8, name );
		const look = placeLook( lat, lon );
		for ( const list of [ look.street, look.park, look.forest, ...( look.avenues ?? [] ).map( a => a.street ) ] ) {

			const sum = list.reduce( ( all, [ , share ] ) => all + share, 0 );
			assert.ok( Math.abs( sum - 1 ) < 0.12, `${ name }: ${ sum }` );

		}

	}

} );

test( 'the street things stand at the kerb, never in the road, and only where there is room', () => {

	for ( const name of Object.keys( CITIES ) ) {

		const run = ( wide, room ) => {

			const put = [], net = { edges: Array.from( { length: 8 }, ( _, id ) => ( { id, length: 200, width: wide, trim: [ 5, 5 ], middle: { p: [ 0, id * 90, 200, id * 90 ] } } ) ) };
			const steps = planEast( { net, corners: [], rules: { ...KERBS[ name ], poles: 0 }, put: ( kind, e, n ) => put.push( { kind, off: Math.abs( n - Math.round( n / 90 ) * 90 ) } ), stand: () => null, clear: () => true, taken: { free: () => true, add() {} }, roomFrom: () => room, road: () => false, small: false } );
			while ( ! steps.next().done );
			return put;

		};

		const broad = run( 12, 4 );
		assert.ok( broad.length > 25, `${ name }: ${ broad.length }` );
		assert.ok( broad.every( ( { off } ) => off > 6.1 && off < 8 ), name );
		assert.ok( run( 12, 0.5 ).every( ( { kind } ) => kind === 'hulan' ), name );

	}

} );

test( 'the street things are light, and plainer from far off', () => {

	for ( const name of [ 'sharebikes0', 'sharebikes1', 'escooters0', 'escooters1', 'jianbing', 'hulan', 'denglong', 'mendun', 'noodlecart', 'fruitcart', 'spirithouse', 'saofai0', 'saofai5', 'breadracks', 'coffeechairs', 'canejuice', 'waterjars' ] ) {

		const close = shapeOf( name ).attributes.position.count / 3, far = shapeOf( `${ name }-far` ).attributes.position.count / 3;
		assert.ok( far <= close && close < 1700, `${ name }: ${ close }, ${ far }` );

	}

} );

test( 'their taxis and tuk-tuks are drawn right, for these cities alone', () => {

	const car = indianKinds( 'delhi' ).kaalipeeli, plain = { sedan: car, compact: car, pickup: car };
	for ( const name of Object.keys( CITIES ) ) {

		assert.ok( EAST_TRAFFIC[ name ] && EAST_PARKED[ name ], name );
		const kinds = easternKinds( plain, name );
		for ( const [ kind ] of EAST_PARKED[ name ] ) assert.ok( kinds[ kind ] ?? plain[ kind ], `${ name }: ${ kind }` );
		for ( const [ id, kind ] of Object.entries( kinds ) ) for ( const shape of [ kind.geometry, kind.close ] ) {

			const { position, normal, uv, part, wheel } = shape.attributes;
			assert.ok( [ normal, uv, part, wheel ].every( a => a.count === position.count && a.array.every( Number.isFinite ) ), `${ name }: ${ id }` );

		}

	}

} );

test( 'no grass comes up through the stone along a walled river', () => {

	// A strip of land by the water, a town two points in from the edge.
	const names = [ 'land', 'sea' ], columns = 8, rows = 3, n = columns * rows, at = c => columns + c;
	const kinds = Uint8Array.from( { length: n }, ( _, i ) => i % columns < 2 ? 1 : 0 ), paving = Float32Array.from( { length: n }, ( _, i ) => i % columns >= 4 && i % columns < 6 ? 1 : 0 );
	const built = { paving: paving.slice() }, ground = { columns, rows, spacing: 10, west: 0, north: 0, kinds, walled: true };
	const { splat } = groundLook( ground, names, [], built );
	for ( const c of [ 2, 3, 4 ] ) { assert.equal( splat[ at( c ) * 4 ], 0, `${ c }: stone` ); assert.ok( built.paving[ at( c ) ] > 0.3, `${ c }: grass on the stone` ); }
	assert.equal( built.paving[ at( 7 ) ], 0, 'the lawn inland stays a lawn' );
	assert.equal( built.paving[ at( 0 ) ], 0, 'the water is left alone' );

} );
