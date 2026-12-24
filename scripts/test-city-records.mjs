// What New York's own records say of its ordinary buildings (src/drive-app/city/records.js, made by
// scripts/new-york/records.mjs with kinds.mjs).
// Run: npm run test:city-records
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { RECORDS_CREDIT, cityRecords, packRecords, unpackRecords } from '../src/drive-app/city/records.js';
import { builtUp } from '../src/drive-app/city/pavement.js';
import { lookOf, regionAt, regionStyles, standIn } from '../src/drive-app/city/regions.js';
import tiles from '../src/drive-app/city/looks/new-york-records.js';
import tokyo from '../src/drive-app/city/looks/tokyo-records.js';
import osaka from '../src/drive-app/city/looks/osaka-records.js';
import kyoto from '../src/drive-app/city/looks/kyoto-records.js';
import { kindOf } from './new-york/kinds.mjs';
import { site } from './site-files.mjs';

const every = Object.entries( tiles ).flatMap( ( [ x, ys ] ) => ys.map( y => [ 14, + x, y ] ) );

test( 'a file says what was put in it', () => {

	const records = [ { x: 0.25, y: 0.1, style: 'terrace', colour: '#a4573f', roof: 1, floor: 3.1, height: 0 }, { x: 0.999, y: 0.5, style: 'house_siding', colour: '#e6e3da', roof: 2, floor: 0, height: 41.3 }, { x: 0.5, y: 0.7, height: 12 },
		{ x: 0.6, y: 0.9, style: 'terrace', colour: '#e6e3da', roof: 0, floor: 2.8, height: 20, ring: [ [ 0.5, 0.8 ], [ 0.7, 0.8 ], [ 0.6, 1.01 ] ] } ];
	const back = unpackRecords( packRecords( records.map( r => ( { ...r } ) ) ), 100, 200 );
	assert.equal( back.length, 4 );
	records.forEach( ( r, i ) => {

		const b = back[ i ];
		assert.ok( Math.abs( b.x - 100 - r.x ) < 1 / 4096 && Math.abs( b.y - 200 - r.y ) < 1 / 4096 );
		assert.deepEqual( [ b.style, b.colour, b.roof % 3, b.floor, b.height ], [ r.style ?? null, r.colour ?? null, ( r.roof ?? 0 ) % 3, Math.round( ( r.floor ?? 0 ) * 10 ), r.height ] );
		assert.equal( !! b.ring, !! r.ring );

	} );
	assert.ok( Math.abs( back[ 3 ].ring[ 2 ][ 1 ] - 201.01 ) < 1e-4, 'an outline may run over its tile\'s edge' );
	// Past 256 colours, the rest take the nearest.
	const many = Array.from( { length: 400 }, ( _, i ) => ( { x: i / 400, y: 0.5, style: 'loft', colour: `#${ ( 0x101010 + i * 0x000100 ).toString( 16 ) }` } ) ), same = unpackRecords( packRecords( many ) );
	for ( const [ i, r ] of same.entries() ) assert.ok( /^#[0-9a-f]{6}$/.test( r.colour ), `${ i }: ${ r.colour }` );

} );

test( 'what a building was built as is what it looks like', () => {

	const of = b => kindOf( { bin: '1', lot: '1000010001', run: 'a', borough: 'BK', height: 9, floors: 2, alone: 3, many: 1, homes: 2, wood: 0.5, ...b } );
	assert.equal( of( { cls: 'B2', year: 1910, alone: 1 } ).style, 'house_siding', 'a two-family house of wood' );
	assert.equal( of( { cls: 'B1', year: 1925 } ).style, 'terrace', 'one of brick, in a row' );
	assert.equal( of( { cls: 'B1', year: 1925 } ).roof, 1 );
	assert.equal( of( { cls: 'A4', year: 1890, borough: 'MN' } ).style, 'brownstone' );
	assert.equal( of( { cls: 'E1', year: 1965, floors: 1, height: 6 } ).style, 'industrial' );
	assert.equal( of( { cls: 'D4', year: 1963, floors: 14, height: 40, many: 8 } ).style, 'white_brick', 'the estates' );
	assert.equal( of( { cls: 'K4', year: 1870, floors: 5, height: 22, said: 'Cast Iron', borough: 'MN' } ).style, 'cast_iron', 'in the city\'s own words' );
	assert.ok( [ 'tenement', 'prewar' ].includes( of( { cls: 'C1', year: 1912, floors: 5, height: 16 } ).style ) );
	assert.equal( of( { cls: 'V0', year: 0 } ), null, 'an empty lot tells nothing' );
	assert.equal( of( { cls: 'B1', year: 0 } ), null );
	// (One builder's row: most of it the same brick.)
	const row = Array.from( { length: 40 }, ( _, i ) => of( { cls: 'B1', year: 1925, bin: String( i ), lot: String( 3012340001 + i ) } ).colour ), most = Math.max( ...[ ...new Set( row ) ].map( c => row.filter( d => d === c ).length ) );
	assert.ok( most > 24 && most < 40, `${ most } of 40 alike` );

} );

test( 'every file the game asks for is there, and every look in it is one its part of the city can show', async () => {

	assert.ok( every.length > 280 );
	assert.deepEqual( readdirSync( new URL( '../drive/public/cities/records/new-york/', import.meta.url ) ).sort(), every.map( ( [ , x, y ] ) => `${ x }-${ y }.bin` ).sort() );
	const shown = { nyc: new Set( regionStyles( 'nyc' ) ), boroughs: new Set( regionStyles( 'boroughs' ) ) }, seen = new Set();
	let all = 0, dressed = 0;
	for ( const r of await cityRecords( 'boroughs', every, site ) ) {

		all ++;
		if ( r.style ) { dressed ++; seen.add( r.style ); }
		assert.ok( r.floor === 0 || r.floor >= 25 && r.floor <= 60 );
		assert.ok( r.height < 560 );

	}

	assert.ok( all > 830000 && dressed / all > 0.95, `${ dressed } of ${ all }` );
	for ( const style of seen ) for ( const region in shown ) assert.ok( shown[ region ].has( standIn( region, style ) ), `${ style } in ${ region }` );

} );

test( 'nothing is asked for where nobody keeps any, and a place is built without them if they don\'t come', async () => {

	const asked = [], read = async path => ( asked.push( path ), null );
	assert.equal( await cityRecords( 'paris', every.slice( 0, 2 ), read ), null );
	assert.deepEqual( await cityRecords( 'nyc', [ [ 14, 1, 1 ], every[ 5 ] ], read ), [] );
	assert.deepEqual( asked, [ `/cities/records/new-york/${ every[ 5 ][ 1 ] }-${ every[ 5 ][ 2 ] }.bin` ] );
	const { warn } = console;
	console.warn = () => {};
	assert.equal( await cityRecords( 'nyc', [ every[ 5 ] ], async () => { throw new Error( 'offline' ); } ), null );
	console.warn = warn;

} );

test( 'the five boroughs are New York, and what is round them is not', () => {

	for ( const [ where, lat, lon, region ] of [ [ 'Times Square', 40.758, - 73.9855, 'nyc' ], [ 'Wall Street', 40.7066, - 74.009, 'nyc' ], [ 'Harlem', 40.8116, - 73.9465, 'nyc' ], [ 'Inwood', 40.8677, - 73.9212, 'nyc' ], [ 'Park Slope', 40.6681, - 73.9806, 'boroughs' ], [ 'Coney Island', 40.5755, - 73.9707, 'boroughs' ],
		[ 'Forest Hills', 40.7185, - 73.8448, 'boroughs' ], [ 'Fordham', 40.861, - 73.8905, 'boroughs' ], [ 'St George', 40.6437, - 74.0765, 'boroughs' ], [ 'Tottenville', 40.5083, - 74.2355, 'boroughs' ] ] ) assert.equal( regionAt( lat, lon ), region, where );
	for ( const [ where, lat, lon ] of [ [ 'Yonkers', 40.9345, - 73.8995 ], [ 'Newark', 40.7357, - 74.1724 ], [ 'Hempstead', 40.7062, - 73.6187 ], [ 'Elizabeth', 40.6639, - 74.2107 ] ] ) assert.ok( ! /nyc|boroughs/.test( regionAt( lat, lon ) ), where );

} );

test( 'a building on record looks as its record says, in its colour in a photo if there is one', () => {

	const some = { made: 'house', kind: 'house', top: 8, area: 90, h: 12345 }, record = { style: 'house_brick', colour: '#96503c', roof: 2, floor: 31 };
	const look = lookOf( 'boroughs', { ...some, record } );
	assert.deepEqual( [ look.style, look.colour, look.house, look.pitched[ 0 ] ], [ 'house_brick', '#96503c', true, 'gabled' ] );
	assert.equal( lookOf( 'boroughs', { ...some, record: { ...record, roof: 1 } } ).pitched, null );
	assert.equal( lookOf( 'boroughs', { ...some, record, seen: '#c9ab84' } ).colour, '#c9ab84' );
	assert.ok( lookOf( 'boroughs', { ...some, record: { style: null, floor: 0 } } ).style, 'one the records only give a height' );

} );

test( 'behind a row of houses, and round an estate\'s flats, are gardens; by shops and offices it\'s paved', () => {

	const ground = { columns: 41, rows: 41, spacing: 10, west: - 200, north: 200 }, box = ( x, y, w, h ) => [ x, y, x + w, y, x + w, y + h, x, y + h ].map( v => v * 10 );
	// Rows of houses 6 m by 14, back to back with 18 m between them.
	const rows = Array.from( { length: 60 * 12 }, ( _, i ) => box( - 180 + ( i % 60 ) * 6, - 190 + Math.floor( i / 60 ) * 32, 6, 14 ) ), middle = 20 * 41 + 20;
	const paved = ( list, styles ) => builtUp( ground, list, [], styles );
	const houses = rows.map( ring => [ ring, 0, 90, '#a4573f', 0 ] );
	assert.ok( paved( houses, null ).paving[ middle ] > 0.9, 'as anywhere else' );
	assert.ok( paved( houses, [ 'terrace' ] ).paving[ middle ] < 0.1 );
	assert.ok( paved( houses, [ 'terrace' ] ).town[ middle ] > 0.9, 'a town all the same: its streets keep their sidewalks' );
	assert.ok( paved( houses, [ 'loft' ] ).paving[ middle ] > 0.9 );
	assert.ok( paved( houses, [ 'tenement' ] ).paving[ middle ] > 0.9, 'flats as close as that' );
	const estate = [ - 110, - 55, 0, 55, 110 ].flatMap( x => [ - 110, - 55, 0, 55, 110 ].map( y => [ box( x - 15, y - 14, 30, 28 ), 0, 400, '#a4573f', 0 ] ) );
	assert.ok( paved( estate, null ).paving[ middle ] > 0.5 );
	assert.ok( paved( estate, [ 'white_brick' ] ).paving[ middle ] < 0.2 );

} );

test( 'Tokyo\'s say how high each building is and what it\'s for, and every file of them is there', async () => {

	const some = [ { x: 0.25, y: 0.1, use: 'flats', floor: 2.9, height: 41.3 }, { x: 0.9, y: 0.4, height: 634 }, { x: 0.5, y: 0.7, use: 'shop_home', floor: 0, height: 0 } ], back = unpackRecords( packRecords( some.map( r => ( { ...r } ) ) ), 7, 9 );
	some.forEach( ( r, i ) => assert.deepEqual( [ back[ i ].use, back[ i ].floor, back[ i ].height ], [ r.use ?? null, Math.round( ( r.floor ?? 0 ) * 10 ), r.height ] ) );
	const own = Object.entries( tokyo ).flatMap( ( [ x, ys ] ) => ys.map( y => [ 14, + x, y ] ) ), all = await cityRecords( 'tokyo', own, site );
	assert.deepEqual( readdirSync( new URL( '../drive/public/cities/records/tokyo/', import.meta.url ) ).sort(), own.map( ( [ , x, y ] ) => `${ x }-${ y }.bin` ).sort() );
	assert.ok( all.length > 1.4e6 && all.filter( r => r.height ).length / all.length > 0.9 );
	assert.ok( all.every( r => r.height < 330 && ( r.floor === 0 || r.floor >= 26 && r.floor <= 46 ) ) );
	const uses = new Set( all.map( r => r.use ) );
	for ( const use of [ 'home', 'flats', 'office', 'shop', 'civic', 'works', 'hotel', 'shop_home' ] ) assert.ok( uses.has( use ), use );
	assert.ok( RECORDS_CREDIT.tokyo.includes( 'PLATEAU' ) && RECORDS_CREDIT.tokyo.includes( 'reworked' ), 'its licence asks for both' );

} );

for ( const [ city, list, most ] of [ [ 'osaka', osaka, 450_000 ], [ 'kyoto', kyoto, 370_000 ] ] ) test( `${ city } has the same, every file there and named in its credit`, async () => {

	const own = Object.entries( list ).flatMap( ( [ x, ys ] ) => ys.map( y => [ 14, + x, y ] ) ), all = await cityRecords( city, own, site );
	assert.deepEqual( readdirSync( new URL( `../drive/public/cities/records/${ city }/`, import.meta.url ) ).sort(), own.map( ( [ , x, y ] ) => `${ x }-${ y }.bin` ).sort() );
	assert.ok( all.length > most, `${ all.length }` );
	assert.ok( all.filter( r => r.height ).length / all.length > 0.9 && all.every( r => r.height < 330 ) );
	assert.ok( RECORDS_CREDIT[ city ].includes( 'PLATEAU' ) && RECORDS_CREDIT[ city ].includes( 'reworked' ) );

} );

test( 'in Tokyo flats look like flats, offices don\'t, and a house is one whatever its street', () => {

	const styles = ( use, b, local = null ) => [ ...new Set( Array.from( { length: 60 }, ( _, i ) => lookOf( 'tokyo', { made: 'plain', kind: '', subtype: '', material: '', h: i * 7919 * 131, area: 150, top: 25, local, record: { use }, ...b } ).style ) ) ];
	const lit = { homes: false, mid: [ 'tokyo_office', 'concrete_office' ], low: [ 'tokyo_office' ], shop: [ 'tokyo_office' ] };
	for ( const top of [ 6, 25, 70 ] ) for ( const local of [ null, lit ] ) {

		assert.deepEqual( styles( 'flats', { top }, local ), [ 'japan_flats' ] );
		for ( const use of [ 'office', 'shop', 'hotel', 'civic' ] ) assert.ok( styles( use, { top }, local ).every( name => ! /flats|house/.test( name ) ), `${ use } ${ top }` );

	}

	const old = { low: [ 'tokyo_office', 'house_japan', 'house_japan' ], roof: { low: [ 10, 'hipped', 0.55, [ '#4d5257' ] ] } }, four = { made: 'plain', kind: '', area: 90, h: 5, local: old, record: { use: 'shop_home' } };
	assert.deepEqual( styles( 'shop_home', { top: 17 }, old ), [ 'tokyo_office' ], 'no wooden house of five floors' );
	assert.equal( lookOf( 'tokyo', { ...four, top: 17 } ).pitched, null );
	assert.ok( lookOf( 'tokyo', { ...four, top: 9 } ).pitched );
	assert.deepEqual( styles( 'home', { top: 8, area: 80 }, lit ), [ 'house_japan' ] );
	assert.deepEqual( styles( 'works', { top: 9, area: 900 } ), [ 'industrial' ] );
	assert.ok( ! styles( 'works', { top: 9, area: 900 }, { ...lit, homes: false } ).includes( 'industrial' ), 'a station in the middle of town is no tin shed' );

} );
