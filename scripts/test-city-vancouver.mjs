// Vancouver as it really looks: its looks' file (scripts/make-looks.mjs from scripts/vancouver/), what the city's records
// and lidar say of each building (scripts/vancouver/facts.py's squares), and the listed city made from them (listed.mjs).
// Run: npm run test:city-vancouver
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { site } from './site-files.mjs';

process.env.CITY_LOOKS = 'vancouver';
const { compileLooks } = await import( './make-looks.mjs' );
const { lookOf, regionAt, regionStyles } = await import( '../src/drive-app/city/regions.js' );
const { matchLooks, realLooks, spotter } = await import( '../src/drive-app/city/real-looks.js' );
const { GLASSES } = await import( '../src/drive-app/city/walls-names.js' );
const { replacedBy } = await import( '../src/drive-app/city/hero.js' );
const made = ( await import( '../src/drive-app/city/looks/vancouver.js' ) ).default, STYLES = regionStyles( 'vancouver' );
const DOWNTOWN = { south: 49.274, north: 49.292, west: - 123.135, east: - 123.1 };

test( 'its file is what make-looks.mjs makes, with nothing left out', async () => {

	const left = [], fresh = await compileLooks( { warn: line => left.push( line ) } );
	assert.deepEqual( left, [] );
	assert.deepEqual( JSON.parse( JSON.stringify( fresh ) ), JSON.parse( JSON.stringify( made ) ), 'run CITY_LOOKS=vancouver node scripts/make-looks.mjs' );
	assert.ok( made.looks.length > 120 && made.shapes.length > 20 && made.hoods.length > 20 && made.kinds.length > 20 );

} );

test( 'no more kinds of wall than a phone has room for', () => {

	assert.ok( STYLES.length <= 28, `${ STYLES.length }` );
	for ( const { look } of [ ...made.hoods, ...made.kinds.filter( Boolean ).map( look => ( { look } ) ) ] ) for ( const key of [ 'offices', 'towers', 'mid', 'low', 'shop', 'house', 'brick', 'stone', 'glass' ] ) for ( const name of look[ key ] ?? [] ) assert.ok( STYLES.includes( name ), `${ name }, not one of the region's` );

} );

test( 'a tall building never looks like a low one, whatever the records say it is', () => {

	const low = /^(lowrise_wood|stucco|shopfront|house_|industrial|shed)/;
	for ( const [ n, look ] of made.kinds.entries() ) if ( look && ! look.homes ) for ( const material of [ null, 'glass', 'brick' ] ) for ( const subtype of [ 'residential', 'commercial' ] ) for ( let h = 0; h < 800; h += 41 ) {

		const { style } = lookOf( 'vancouver', { local: look, made: 'concrete_office', kind: '', subtype, material, top: 90, area: 700, h } );
		assert.doesNotMatch( style, low, `kind ${ n }, ${ subtype }, ${ material }` );

	}

} );

test( 'the records of a square: what each building is, how high, its roof and steps', async () => {

	const real = await realLooks( 'vancouver', DOWNTOWN, null, site );
	assert.ok( real.facts.length > 1500, `${ real.facts.length } buildings on record downtown` );
	for ( const [ lat, lon, kind, h, roof, steps ] of real.facts ) {

		assert.ok( lat > DOWNTOWN.south && lat < DOWNTOWN.north && lon > DOWNTOWN.west && lon < DOWNTOWN.east );
		assert.ok( kind >= 0 && kind < real.kinds.length && h >= 0 && h < 210 );
		assert.ok( roof === 0 || roof === 1 || roof.length === 3 );
		for ( const [ ring, from, to ] of steps ?? [] ) assert.ok( ring.length >= 6 && to > from );

	}

	assert.ok( real.facts.filter( f => f[ 3 ] > 40 ).length > 60 && real.facts.some( f => f[ 5 ] ) );
	// One of them, on the building its spot is in and no other.
	const fact = real.facts.find( f => f[ 2 ] && f[ 3 ] > 20 ), project = ( lat, lon ) => [ ( lon - fact[ 1 ] ) * 72600, ( lat - fact[ 0 ] ) * 111200 ];
	const box = x => [ [ x - 1, - 1 ], [ x + 1, - 1 ], [ x + 1, 1 ], [ x - 1, 1 ] ], known = matchLooks( real, spotter( [ [ box( 0 ), 'it' ], [ box( 4000 ), 'far' ] ] ), project );
	assert.equal( known.factOf( 'it' ).h, fact[ 3 ] );
	assert.equal( known.factOf( 'it' ).look, real.kinds[ fact[ 2 ] ] );
	assert.equal( known.factOf( 'far' ), null );
	// (Without them, the photos' looks alone.)
	const without = await realLooks( 'vancouver', DOWNTOWN, null, async () => { throw new Error( 'offline' ); } );
	assert.ok( without.facts.length === 0 && without.looks.length === real.looks.length );

} );

test( 'the listed city has the same looks: whole records, its own shapes, houses with a front', () => {

	const read = name => JSON.parse( readFileSync( new URL( `../drive/public/cities/${ name }`, import.meta.url ) ) );
	const city = read( 'vancouver.json' ), all = [ ...city.buildings, ...read( 'vancouver.more.json' ), ...read( 'vancouver.infill.json' ) ], glasses = Object.keys( GLASSES ).length;
	assert.equal( city.region, regionAt( ...city.origin ) );
	assert.match( city.credit, /Open Government Licence – Vancouver/ );
	assert.ok( all.length > 35000, `${ all.length } buildings` );
	assert.ok( city.styles.length <= 28 && city.styles.every( name => name === 'plain' || STYLES.includes( name ) ), city.styles.filter( name => ! STYLES.includes( name ) ).join() );
	const [ w, h ] = city.size.map( v => v * 5 + 3000 );
	let shapes = 0, houses = 0, fronts = 0;
	for ( const [ ring, base, top, colour, style, roof, front = - 1, own ] of all ) {

		assert.ok( ring.length >= 6 && ring.length % 2 === 0 && ring.every( ( v, i ) => Number.isInteger( v ) && Math.abs( v ) < ( i % 2 ? h : w ) ) );
		assert.ok( top > base && base >= 0 && top < 2200 && /^#[0-9a-f]{6}$/.test( colour ) && city.styles[ style ] );
		assert.ok( roof === 0 || Array.isArray( roof ) && roof[ 1 ] > 0 );
		assert.ok( front < ring.length / 2 && ( own?.g ?? 0 ) <= glasses );
		if ( own?.n ) shapes ++;
		if ( /^house_/.test( city.styles[ style ] ) ) { houses ++; if ( front >= 0 ) fronts ++; }

	}

	assert.ok( shapes > 200, `${ shapes } pieces of real shapes` );
	assert.ok( fronts > houses * 0.8, `${ fronts } of ${ houses } houses know their street` );

} );

test( 'the Gastown block takes the place of what the file has there, and nothing else', () => {

	// (By number it took sixteen buildings anywhere in the city once the file was remade.)
	const { buildings } = JSON.parse( readFileSync( new URL( '../drive/public/cities/vancouver.json', import.meta.url ) ) ), gone = replacedBy( buildings );
	assert.ok( gone.size >= 14 && gone.size <= 22, `${ gone.size } buildings` );
	for ( const index of gone ) {

		const [ ring, base ] = buildings[ index ];
		assert.ok( base <= 30 && ring[ 0 ] > - 8300 && ring[ 0 ] < - 6300 && ring[ 1 ] > - 21300 && ring[ 1 ] < - 19700, `building ${ index } at ${ ring.slice( 0, 2 ) }` );

	}

} );

test( 'no building stands across a street', () => {

	const read = name => JSON.parse( readFileSync( new URL( `../drive/public/cities/${ name }`, import.meta.url ) ) );
	const city = read( 'vancouver.json' ), cells = new Map(), C = 400;
	const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ( ring[ i + 1 ] > y ) !== ( ring[ j + 1 ] > y ) && x < ( ring[ j ] - ring[ i ] ) * ( y - ring[ i + 1 ] ) / ( ring[ j + 1 ] - ring[ i + 1 ] ) + ring[ i ] ) hit = ! hit; return hit; };
	for ( const [ ring, base ] of [ ...city.buildings, ...read( 'vancouver.more.json' ), ...read( 'vancouver.infill.json' ) ] ) {

		if ( base >= 30 ) continue;
		const xs = ring.filter( ( v, i ) => i % 2 === 0 ), ys = ring.filter( ( v, i ) => i % 2 );
		for ( let x = Math.floor( Math.min( ...xs ) / C ); x <= Math.floor( Math.max( ...xs ) / C ); x ++ ) for ( let y = Math.floor( Math.min( ...ys ) / C ); y <= Math.floor( Math.max( ...ys ) / C ); y ++ ) { const key = x * 65536 + y; if ( ! cells.has( key ) ) cells.set( key, [] ); cells.get( key ).push( ring ); }

	}

	const blocked = { major: 0, minor: 0 };
	for ( const [ line, , kind, heights ] of city.roads ) if ( kind !== 'path' && ! Array.isArray( heights ) ) for ( let i = 0; i + 1 < line.length; i += 2 ) if ( ( cells.get( Math.floor( line[ i ] / C ) * 65536 + Math.floor( line[ i + 1 ] / C ) ) ?? [] ).some( ring => inside( ring, line[ i ], line[ i + 1 ] ) ) ) blocked[ kind ] ++;
	assert.equal( blocked.major, 0 );
	// (What's left are the lanes in and under car parks, which the map draws through their roofs.)
	assert.ok( blocked.minor < 800, `${ blocked.minor } spots` );
	console.log( '     ', JSON.stringify( blocked ) );

} );
