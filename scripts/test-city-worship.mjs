import test from 'node:test';
import assert from 'node:assert/strict';
import { faithOf, planWorship, shapeOf, zoneOf } from '../src/drive-app/city/worship-plan.js';
import { modelOf, SHAPES } from '../src/drive-app/city/worship.js';

// Churches, mosques and temples (worship-plan.js, worship.js).

const oblong = ( l, w ) => [ [ - l / 2, - w / 2 ], [ l / 2, - w / 2 ], [ l / 2, w / 2 ], [ - l / 2, w / 2 ] ];
const plan = ( ring, p, lat, lon, more ) => planWorship( ring, { id: 'x', subtype: 'religious', ...p }, zoneOf( lat, lon ), more );

test( 'each part of the world has its own', () => {

	const style = ( faith, lat, lon ) => zoneOf( lat, lon )[ faith ];
	for ( const [ name, lat, lon, want ] of [ [ 'Kitchener', 43.45, - 80.49, 'steeple' ], [ 'Boston', 42.36, - 71.06, 'steeple' ], [ 'Houston', 29.76, - 95.37, 'steeple' ], [ 'Miami', 25.8, - 80.2, 'steeple' ], [ 'Quebec', 46.81, - 71.21, 'quebec' ], [ 'Oaxaca', 17.06, - 96.72, 'mission' ], [ 'Tijuana', 32.4, - 117.02, 'mission' ], [ 'Lima', - 12.05, - 77.03, 'mission' ], [ 'Manila', 14.6, 120.98, 'mission' ],
		[ 'York', 53.96, - 1.08, 'parish' ], [ 'Cork', 51.9, - 8.47, 'parish' ], [ 'Lyon', 45.76, 4.84, 'gothic' ], [ 'Avignon', 43.95, 4.81, 'midi' ], [ 'Regensburg', 49.02, 12.1, 'baroque' ], [ 'Gdansk', 54.35, 18.65, 'brickgothic' ], [ 'Utrecht', 52.09, 5.12, 'brickgothic' ], [ 'Bergen', 60.39, 5.32, 'nordic' ], [ 'Helsinki', 60.17, 24.94, 'nordic' ], [ 'Naples', 40.85, 14.27, 'italy' ], [ 'Split', 43.51, 16.44, 'italy' ],
		[ 'Seville', 37.39, - 5.99, 'iberia' ], [ 'Porto', 41.15, - 8.61, 'iberia' ], [ 'Athens', 37.98, 23.73, 'greek' ], [ 'Santorini', 36.42, 25.43, 'greek' ], [ 'Bucharest', 44.43, 26.1, 'balkan' ], [ 'Suzdal', 56.42, 40.45, 'orthodox' ], [ 'Lviv', 49.84, 24.03, 'orthodox' ], [ 'Vladivostok', 43.12, 131.9, 'orthodox' ], [ 'Tbilisi', 41.7, 44.8, 'caucasus' ], [ 'Seoul', 37.57, 126.98, 'redbrick' ], [ 'Auckland', - 36.85, 174.76, 'parish' ] ] ) assert.equal( style( 'church', lat, lon ), want, name );
	for ( const [ name, lat, lon, want ] of [ [ 'Istanbul', 41.01, 28.96, 'ottoman' ], [ 'Sarajevo', 43.86, 18.42, 'ottoman' ], [ 'Cairo', 30.05, 31.25, 'arab' ], [ 'Doha', 25.29, 51.53, 'arab' ], [ 'Kuwait', 29.37, 47.98, 'arab' ], [ 'Marrakesh', 31.63, - 7.99, 'moor' ], [ 'Algiers', 36.75, 3.06, 'moor' ], [ 'Lahore', 31.55, 74.34, 'mughal' ], [ 'Dhaka', 23.81, 90.41, 'mughal' ], [ 'Jakarta', - 6.2, 106.82, 'malay' ], [ 'Isfahan', 32.65, 51.67, 'persian' ], [ 'Bukhara', 39.77, 64.42, 'persian' ], [ 'Leeds', 53.8, - 1.55, 'plain' ] ] ) assert.equal( style( 'mosque', lat, lon ), want, name );
	for ( const [ name, lat, lon, want ] of [ [ 'Kyoto', 35, 135.76, 'japan' ], [ 'Fukuoka', 33.59, 130.4, 'japan' ], [ 'Busan', 35.18, 129.07, 'korea' ], [ 'Beijing', 39.9, 116.4, 'china' ], [ 'Taipei', 25.03, 121.56, 'china' ], [ 'Hanoi', 21.03, 105.85, 'china' ], [ 'Chiang Mai', 18.79, 98.98, 'thai' ], [ 'Phnom Penh', 11.56, 104.92, 'thai' ], [ 'Mandalay', 21.97, 96.08, 'burma' ], [ 'Chennai', 13.08, 80.27, 'dravida' ], [ 'Varanasi', 25.32, 83, 'nagara' ] ] ) assert.equal( style( 'temple', lat, lon ), want, name );

} );

test( 'only the house of worship itself', () => {

	const us = zoneOf( 43, - 80 ), bangkok = zoneOf( 13.75, 100.5 );
	assert.equal( faithOf( { subtype: 'religious', class: 'church', '@name': "St Peter's" }, us ), 'church' );
	assert.equal( faithOf( { subtype: 'religious', class: 'church', '@name': 'Parish Hall' }, us ), null );
	assert.equal( faithOf( { subtype: 'religious', class: 'monastery' }, us ), null );
	assert.equal( faithOf( { subtype: 'religious' }, us ), 'church' );
	assert.equal( faithOf( { subtype: 'religious', '@name': 'Masjid Al Noor' }, us ), 'mosque' );
	assert.equal( faithOf( { subtype: 'religious', class: 'temple' }, bangkok ), 'temple' );
	assert.equal( faithOf( { subtype: 'religious' }, bangkok ), null );
	assert.equal( faithOf( { subtype: 'religious', class: 'temple', '@name': 'Templo de San Agustín' }, zoneOf( 17, - 96.7 ) ), 'church' );
	assert.equal( faithOf( { class: 'house' }, us ), null );

} );

test( 'its nave, its crossing and its front', () => {

	const cross = [ [ - 20, - 5 ], [ 4, - 5 ], [ 4, - 11 ], [ 12, - 11 ], [ 12, - 5 ], [ 20, - 5 ], [ 20, 5 ], [ 12, 5 ], [ 12, 11 ], [ 4, 11 ], [ 4, 5 ], [ - 20, 5 ] ], s = shapeOf( cross, { west: true } );
	assert.ok( Math.abs( s.nave.w - 10 ) < 1 && Math.abs( s.nave.l - 40 ) < 1 && s.dir[ 0 ] > 0.99 );
	assert.ok( s.cross && Math.abs( s.cross.u0 - 24 ) < 1.2 && Math.abs( s.cross.u1 - 32 ) < 1.2 );
	// The tower on the front, and which way is front by the street.
	const towered = [ [ - 20, - 6 ], [ 14, - 6 ], [ 14, - 3 ], [ 20, - 3 ], [ 20, 3 ], [ 14, 3 ], [ 14, 6 ], [ - 20, 6 ] ], t = shapeOf( towered, { street: x => 50 - x } );
	assert.ok( t.dir[ 0 ] < - 0.99 && t.tower && Math.abs( t.tower.s - 6 ) < 1 && Math.abs( t.tower.v ) < 0.6 );
	assert.equal( shapeOf( oblong( 6, 2 ) ), null );

} );

test( 'every kind stands up: on its footprint, sound numbers, shapes there are', () => {

	const at = { steeple: [ 43, - 80 ], quebec: [ 46.8, - 71.2 ], parish: [ 53, - 1 ], gothic: [ 48, 2 ], midi: [ 43.9, 4.8 ], brickgothic: [ 53, 13 ], redbrick: [ 37.5, 127 ], baroque: [ 48, 12 ], swiss: [ 47, 8 ], nordic: [ 60, 10 ], italy: [ 42, 13 ], iberia: [ 38, - 5 ], mission: [ 19, - 99 ], greek: [ 38, 24 ], balkan: [ 44, 26 ], caucasus: [ 41.7, 44.8 ], orthodox: [ 56, 38 ], simple: [ 0, 37 ] }, used = new Set();
	const kinds = [ ...Object.entries( at ).map( e => [ 'church', ...e ] ), ...Object.entries( { ottoman: [ 40, 33 ], arab: [ 30, 31 ], moor: [ 32, - 7 ], mughal: [ 31.5, 74.3 ], malay: [ - 6, 107 ], persian: [ 33, 52 ], plain: [ 0, 37 ] } ).map( e => [ 'mosque', ...e ] ), ...Object.entries( { japan: [ 35, 136 ], china: [ 30, 114 ], korea: [ 37, 127 ], thai: [ 15, 100 ], burma: [ 21, 96 ], nagara: [ 25, 83 ], dravida: [ 12, 79 ] } ).map( e => [ 'temple', ...e ] ) ];
	for ( const [ faith, style, [ lat, lon ] ] of kinds ) for ( const [ l, w ] of [ [ 9, 6 ], [ 22, 10 ], [ 38, 15 ], [ 20, 20 ], [ 60, 34 ] ] ) for ( let k = 0; k < 12; k ++ ) {

		const made = plan( oblong( l, w ), { id: `${ style }${ k }`, class: faith === 'temple' && k & 1 ? 'shrine' : faith }, lat, lon );
		assert.equal( made?.style, style, `${ style } ${ l }` );
		assert.equal( made.masses[ 0 ][ 1 ], 0 );
		for ( const [ ring, floor, top, hex, roof ] of made.masses ) { assert.ok( top > floor && top < 90 && hex <= 0xffffff && ( ! roof || roof[ 1 ] < top - floor + 0.05 ), style ); for ( const [ x, y ] of ring ) assert.ok( Math.abs( x ) < l / 2 + 0.6 && Math.abs( y ) < w / 2 + 0.6, `${ style } ${ l }x${ w }: ${ x } ${ y }` ); }
		for ( const t of made.things ) { assert.ok( SHAPES.includes( t[ 0 ] ), t[ 0 ] ); assert.ok( t.slice( 1 ).every( Number.isFinite ) && t[ 5 ] > 0 && t[ 6 ] > 0 && t[ 7 ] > 0, `${ style } ${ t }` ); assert.ok( t[ 3 ] + t[ 6 ] < 130, `${ style } ${ t }` ); used.add( t[ 0 ] ); }
		assert.ok( made.things.length < 520, `${ style } ${ l }: ${ made.things.length }` );

	}
	assert.deepEqual( SHAPES.filter( s => ! used.has( s ) && s !== 'stupa' ), [] );

} );

test( 'the shapes are a metre each way, and light', () => {

	for ( const name of SHAPES ) { const g = modelOf( name ); g.computeBoundingBox(); const { min, max } = g.boundingBox; assert.ok( max.y < 1.2 && max.y > 0.85 && min.y > - 0.1 && max.x < 1.05, name ); assert.ok( g.attributes.position.count / 3 < 900, name ); }

} );

test( "another faith's house isn't made a church where most are churches", () => {

	const zone = zoneOf( 49.28, - 123.1 );
	for ( const [ name, kind ] of [ [ 'PTT Buddhist Temple' ], [ '', 'temple' ], [ 'Khalsa Diwan Gurdwara' ] ] ) assert.notEqual( faithOf( { subtype: 'religious', class: kind, '@name': name }, zone ), 'church', name || kind );
	assert.equal( faithOf( { subtype: 'religious', '@name': 'Strathcona Community' }, zone ), 'church' );

} );
