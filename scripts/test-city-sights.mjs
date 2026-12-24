// npm run test:city-sights: City Drive's sights (src/drive-app/city/sight-rules.js), in node: which
// articles are places to go, what's said of them, the stamps, and the way there by the streets.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ICON_PLACES } from '../src/drive-app/city/icon-places.js';
import { isHall } from '../src/drive-app/city/halls.js';
import { DRIVE_IN, along, aroundUrl, awayText, createStamps, createWays, driveIn, factOf, factsUrl, heightOver, pick, placeName, readAround, readFacts, shortName, stretch, worth } from '../src/drive-app/city/sight-rules.js';

const page = ( pageid, title, description, langlinkscount, lat, lon ) => ( { pageid, title, description, langlinkscount, coordinates: [ { lat, lon, primary: true, globe: 'earth' } ] } );
const R = 6371008.8, spotOf = ( lat, lon ) => [ ( lon + 73.985 ) * Math.PI / 180 * R * Math.cos( 40.758 * Math.PI / 180 ), ( lat - 40.758 ) * Math.PI / 180 * R ];

test( 'places to see are kept; companies, events, media and districts are not', () => {

	const yes = [ [ 'Empire State Building', 'Office skyscraper in Manhattan, New York' ], [ 'Times Square', 'Commercial intersection and neighborhood in Manhattan, New York' ], [ 'Museum of Modern Art', 'Art museum in Manhattan, New York' ], [ 'Arc de Triomphe', 'Triumphal arch in Paris, France' ], [ 'Stanley Park', 'Urban park in Vancouver, Canada' ], [ 'New York Stock Exchange Building', 'Building in Manhattan, New York' ], [ 'Grand Central Terminal', 'Railway terminal in Manhattan, New York' ], [ 'Sydney Opera House', 'Performing arts centre in Australia' ], [ 'Circuit de Monaco', 'Temporary race track in Monte Carlo, Monaco' ] ];
	const no = [ [ 'Nasdaq', 'American stock exchange' ], [ 'Pfizer', 'American multinational pharmaceutical corporation' ], [ 'Liberation of Paris', 'Military battle during World War II' ], [ '8th arrondissement of Paris', 'Municipal arrondissement in Île-de-France, France' ], [ 'Manhattan', 'Borough of New York City' ], [ 'NBC', 'American television network' ], [ '2010 Times Square car bombing attempt', 'Failed attack in New York' ], [ 'Hell\'s Kitchen', 'Neighborhood in Manhattan, New York' ], [ 'Roxy Theatre', 'Former movie theater in Manhattan' ], [ 'Monaco', 'Microstate in Western Europe' ], [ 'Tuileries Palace', 'Royal and imperial palace in Paris (1564–1883)' ], [ 'National Assembly (France)', 'Lower house of the French Parliament' ], [ 'Don Quijote (store)', 'Japanese discount chain store' ], [ 'February 26 incident', '1936 coup d\'état attempt in Japan' ], [ 'New York Knicks', 'National Basketball Association team in New York City' ] ];
	for ( const [ title, about ] of yes ) assert.ok( worth( { title, about } ) >= 0.5, title );
	for ( const [ title, about ] of no ) assert.equal( worth( { title, about } ), 0, title );
	assert.ok( worth( { title: '49th Street station', about: 'New York City Subway station in Manhattan' } ) < 0.2 );

} );

test( 'the best known first, apart from each other, within reach', () => {

	const found = readAround( { query: { pages: [
		page( 1, 'Small Theatre (Manhattan)', 'Theatre in Manhattan, New York', 2, 40.7600, - 73.985 ),
		page( 2, 'Times Square', 'Commercial intersection in Manhattan, New York', 90, 40.7580, - 73.9855 ),
		page( 3, 'One Times Square', 'Skyscraper in Manhattan, New York', 20, 40.7585, - 73.9855 ),
		page( 4, 'Empire State Building', 'Office skyscraper in Manhattan, New York', 117, 40.7484, - 73.9857 ),
		page( 5, 'Statue of Liberty', 'Colossal statue in New York Harbor', 180, 40.6892, - 74.0445 ),
		{ pageid: 6, title: 'No place' }, page( 7, 'Nasdaq', 'American stock exchange', 60, 40.757, - 73.986 ),
	] } } );
	assert.equal( found.length, 6 );
	const sights = pick( found, spotOf, { east: 0, north: 0 } );
	assert.deepEqual( sights.map( s => s.name ), [ 'Times Square', 'Empire State Building', 'Small Theatre' ] );
	assert.ok( Math.abs( sights[ 1 ].away - 1070 ) < 20 );
	assert.equal( placeName( found ), 'Manhattan, New York' );
	assert.equal( placeName( found.slice( 0, 1 ) ), null );
	assert.deepEqual( readAround( { error: {} } ), [] );
	assert.deepEqual( readAround( null ), [] );

} );

test( 'one to drive into says so, comes before one to drive past, and its way ends at the door', () => {

	const found = readAround( { query: { pages: [
		page( 1, 'Pennsylvania Station (New York City)', 'Railroad station in New York City', 45, 40.7506, - 73.9936 ),
		page( 2, 'Madison Square Garden', 'Multi-purpose arena in New York City', 60, 40.7505, - 73.9934 ),
		page( 3, 'Empire State Building', 'Office skyscraper in Manhattan, New York', 80, 40.7484, - 73.9857 ),
		// (One of the same name before it, long gone, on another corner.)
		page( 4, 'Madison Square Garden (1890)', 'Former arena in New York City', 5, 40.7428, - 73.9858 ),
	] } } );
	const [ garden, tower, ...rest ] = pick( found, spotOf, { east: 0, north: 0 } );
	assert.deepEqual( [ garden.name, tower.name, rest.length ], [ 'Madison Square Garden', 'Empire State Building', 0 ] );
	assert.ok( ! tower.door && ! tower.beside );
	const off = Math.hypot( garden.beside.east - garden.east, garden.beside.north - garden.north );
	assert.ok( off > 60 && off < 130, `${ off } m from its middle to the street before its door` );
	assert.deepEqual( spotOf( garden.door.lat, garden.door.lon ), [ garden.beside.east, garden.beside.north ] );
	assert.equal( driveIn( { title: 'Madison Square Garden', lat: 40.7428, lon: - 73.9858 } ), null, 'by its name and where it is, both' );
	// (Each is one of the halls on the map, and its door's in the street outside it.)
	for ( const { title, lat, lon, door } of DRIVE_IN ) {

		const metres = ( a, b ) => Math.hypot( ( a[ 0 ] - b[ 0 ] ) * 111195, ( a[ 1 ] - b[ 1 ] ) * 84200 ), halls = ICON_PLACES.filter( place => isHall( place.id ) && metres( [ lat, lon ], [ place.lat, place.lon ] ) < 5 );
		assert.ok( halls.length, String( title ) );
		assert.ok( metres( [ lat, lon ], door ) > 50 && metres( [ lat, lon ], door ) < 140, String( title ) );

	}

} );

test( 'a fact fits the card, in whole sentences', () => {

	assert.equal( factOf( 'The Eiffel Tower ( EYE-fəl; French: Tour Eiffel [tuʁ ɛfɛl] ) is a lattice tower.' ), 'The Eiffel Tower is a lattice tower.' );
	const long = `St. Paul's is a church in the U.S. It was built in 1766 and is the oldest one there by a long way. ${ 'It has a great many other things about it. '.repeat( 9 ) }`;
	const fact = factOf( long );
	assert.ok( fact.length <= 230 && fact.endsWith( '.' ), fact );
	const run = factOf( 'word '.repeat( 100 ) );
	assert.ok( run.length <= 231 && run.endsWith( '…' ) );
	assert.equal( readFacts( { query: { pages: [ { pageid: 4, extract: 'A tower.' }, { pageid: 5 } ] } } ).get( 4 ), 'A tower.' );
	assert.equal( shortName( 'Flatiron Building (Manhattan)' ), 'Flatiron Building' );
	assert.deepEqual( [ awayText( 4 ), awayText( 996 ), awayText( 1240 ), awayText( 12400 ) ], [ '10 m', '1.0 km', '1.2 km', '12 km' ] );

} );

test( 'asked of Wikipedia: round the spot, to a tenth of a street, and nothing about who asks', () => {

	const url = new URL( aroundUrl( 48.873777, 2.295037, 99999 ) );
	assert.equal( url.host, 'en.wikipedia.org' );
	assert.equal( url.searchParams.get( 'ggscoord' ), '48.8738|2.2950' );
	assert.equal( url.searchParams.get( 'ggsradius' ), '10000' );
	assert.equal( url.searchParams.get( 'origin' ), '*' );
	assert.equal( new URL( factsUrl( [ 3, 4 ] ) ).searchParams.get( 'pageids' ), '3|4' );

} );

test( 'a stamp counts once and is kept', () => {

	let text = null;
	const store = { get: () => text, set: t => { text = t; } };
	const stamps = createStamps( store );
	assert.equal( stamps.add( 4, 'Empire State Building' ), true );
	assert.equal( stamps.add( 4, 'Empire State Building' ), false );
	const again = createStamps( store );
	assert.ok( again.has( 4 ) && again.size === 1 );
	text = '{ broken';
	assert.equal( createStamps( store ).size, 0 );

} );

test( 'the way there: by the streets, over the square\'s edge, never down a footpath', () => {

	const ways = createWays( [
		{ roads: [ [ [ 0, 0, 0, 1000 ], 10, 'major' ], [ [ 0, 1000, 5000, 1000 ], 8, 'minor' ], [ [ 0, 0, 5000, 1000 ], 3, 'path' ] ] },
		{ dx: 1000, dy: 0, roads: [ [ [ - 4960, 1010, 0, 1000 ], 8, 'minor', [ 50, 90 ] ] ] },
	] );
	const way = ways.route( { east: 3, north: - 5 }, { east: 1000, north: 130 } );
	assert.deepEqual( way.map( p => [ p.east, p.north ] ), [ [ 0, 0 ], [ 0, 100 ], [ 500, 100 ], [ 504, 101 ], [ 1000, 100 ] ] );
	assert.deepEqual( way.map( p => p.h ), [ null, null, null, 5, 9 ] );
	const here = along( way, 4, 50 );
	assert.ok( here.k === 0 && Math.abs( here.off - 4 ) < 1e-6 && Math.abs( here.left - ( 50 + 500 + Math.hypot( 4, 1 ) + Math.hypot( 496, 1 ) ) ) < 1e-6 );
	const ahead = stretch( way, here, 100, 10 );
	assert.equal( ahead.length, 11 );
	assert.deepEqual( [ ahead[ 0 ].north, ahead[ 5 ].north, Math.round( ahead[ 10 ].east ) ], [ 50, 100, 50 ] );
	assert.equal( ways.route( { east: 9000, north: 0 }, { east: 0, north: 0 } ), null );

} );

test( 'a corner right at a square\'s edge still goes on in the next square', () => {

	// (Three streets meet 4 m short of the edge: the stub past it was too short to be kept.)
	const here = [ [ [ - 5000, 0, 4960, 0 ], 10, 'major' ], [ [ 4960, 0, 4960, 3000 ], 8, 'minor' ], [ [ 4960, - 3000, 4960, 0 ], 8, 'minor' ], [ [ - 5000, - 5000, 5000, - 5000 ], 8, 'minor' ] ];
	const next = [ [ [ - 5000, 0, 5000, 0 ], 10, 'major' ] ];
	const way = createWays( [ { roads: here }, { roads: next, dx: 1000, dy: 0 } ] ).route( { east: - 400, north: 0 }, { east: 1400, north: 0 } );
	assert.ok( way.at( - 1 ).east > 1390, JSON.stringify( way.at( - 1 ) ) );

} );

test( 'two pieces of a street that end 10 cm apart are one street', () => {

	const way = createWays( [ { roads: [ [ [ 0, 0, 0, 1000 ], 18.5, 'major' ], [ [ 1, 1000, 1, 3000 ], 18.5, 'major' ] ] } ] ).route( { east: 0, north: 5 }, { east: 0, north: 300 } );
	assert.ok( way.at( - 1 ).north > 290, JSON.stringify( way.at( - 1 ) ) );

} );

test( 'Vancouver: from Gastown to Stanley Park, quickly', () => {

	const city = JSON.parse( readFileSync( new URL( '../drive/public/cities/vancouver.json', import.meta.url ) ) );
	const spot = name => { const { at } = city.starts.find( s => s.name === name ); return { east: at[ 0 ], north: at[ 1 ] }; };
	let from = performance.now();
	const ways = createWays( [ { roads: city.roads } ] );
	const made = performance.now() - from;
	from = performance.now();
	const to = spot( 'Stanley Park' ), start = spot( 'Gastown' ), way = ways.route( start, to );
	const found = performance.now() - from;
	const end = way.at( - 1 ), { left } = along( way, start.east, start.north, 0, 1e9 ), straight = Math.hypot( to.east - start.east, to.north - start.north );
	console.log( `${ ways.size } spots in ${ made.toFixed() } ms, a way of ${ way.length } in ${ found.toFixed() } ms, ${ left.toFixed() } m for ${ straight.toFixed() } m straight` );
	assert.ok( Math.hypot( end.east - to.east, end.north - to.north ) < 40 );
	assert.ok( left > straight * 0.95 && left < straight * 1.8 );
	assert.ok( made < 1500 && found < 500 );

} );

test( 'the look round goes up over what stands in the way, and only that way', () => {

	const block = ( x, y, top ) => ( { p: [ [ - 20, - 20 ], [ 20, - 20 ], [ 20, 20 ], [ - 20, 20 ] ].map( ( [ a, b ] ) => ( { x: x + a, y: y + b } ) ), top } ), here = { east: 0, north: 0 };
	const squares = [ { footprints: [ block( 0, 60, 120 ), block( 70, 0, 20 ) ] }, { footprints: [ block( 0, 0, 400 ) ], dx: - 80, dy: 0 } ];
	assert.equal( heightOver( squares, here, 0, 42, 190 ), 128, 'over the tower to the north' );
	assert.equal( heightOver( squares, here, 90, 42, 190 ), 42, 'a low one is seen over already' );
	assert.equal( heightOver( squares, here, 180, 42, 190 ), 42, 'nothing to the south' );
	assert.equal( heightOver( squares, here, 270, 42, 190 ), 190, 'the next square\'s is too tall: as high as it goes' );

} );
