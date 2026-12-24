// New York's ballparks, museums, squares and the rest of scripts/blender/new_york_more.py and new_york_sites.py, without a browser:
// their files, where they stand, the ground they let open and the trees on their squares.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { Matrix4, PerspectiveCamera, Scene } from 'three';
import { ICON_PLACES, inPit, inYard, isleHeight, ownAxes, partOf, squareLights, standOf, throughShut, upNow } from '../src/drive-app/city/icon-places.js';
import looks from '../src/drive-app/city/looks/new-york.js';
import { ICONS } from '../src/drive-app/city/landmarks.js';
import { TREES } from '../src/drive-app/city/street-records.js';
import { buildTunnels, openingTest } from '../src/drive-app/city/tunnels.js';
import { bulbsFor, dropAt, newYearsBall } from '../src/drive-app/city/new-year.js';
import { skate, skatersOf } from '../src/drive-app/city/skaters.js';
import { turnThings } from '../src/drive-app/city/turning.js';

const IDS = [ 'yankee-stadium', 'citi-field', 'guggenheim', 'lincoln-center', 'grand-army-arch', 'saint-john', 'low-library', 'grants-tomb', 'natural-history', 'intrepid',
	'vessel', 'grand-central-hall', 'oculus-hall', 'moynihan-hall', 'garden-hall', 'dinosaur-hall', 'whale-hall', 'met-hall', 'dendur-hall', 'cooper-union', 'brooklyn-library', 'hall-of-science', 'newtown-creek-eggs', 'new-museum', 'st-nicholas-shrine', 'bridge-bus-station', 'cleopatras-needle', 'kingsbridge-armory', 'the-shed', 'oculus', 'world-trade-memorial', 'brooklyn-arena', 'brooklyn-museum', 'red-lighthouse', 'chevron-house', 'chrysler', 'empire-state', 'riverside-church', 'glass-cube', 'harlem-theater', 'plaza-hotel', 'helmsley', 'met-life-tower', 'post-office', 'carnegie-hall', 'firehouse', 'bedford-corner', 'restaurant-corner', 'liberty-terminal', 'herald-square-store', 'herald-square-lights', 'bennett-clock', 'whitehall-terminal', 'pier-17', 'meadowlands-stadium', 'hoboken-terminal', 'smallpox-hospital', 'court-house', 'kosciuszko-bridge', 'st-bartholomews-church', 'bryant-fountain', 'bryant-rink', 'bryant-tree', 'wollman-rink', 'wollman-ice', 'maine-monument', 'municipal-building', 'woolworth', 'cloisters', 'haupt-conservatory', 'greenwood-gate', 'castle-clinton', 'channel-gardens', 'music-hall', 'music-hall-tree', 'custom-house-new-york', 'flatiron', 'fifth-avenue-clock', 'jefferson-market', 'grace-church', 'federal-hall', 'rockefeller-tree', 'grand-central', 'new-york-city-hall', 'ny-public-library', 'st-patricks', 'stock-exchange', 'trinity-church', 'st-pauls-chapel', 'washington-square-arch', 'brooklyn-borough-hall', 'long-island-gantries', 'high-bridge-tower', 'seaport-ships', 'prospect-park-boathouse', 'soldiers-sailors-monument', 'sugar-refinery', 'ellis-island', 'little-island', 'tram-station', 'tram-station-uptown', 'carousel-house', 'flight-center', 'belvedere', 'state-pavilion', 'pavilion-towers', 'tennis-stadium', 'hell-gate' ];
const M = 6371008.8 * Math.PI / 180, from = ( icon, [ lat, lon ] ) => [ ( lon - icon.lon ) * M * Math.cos( icon.lat * Math.PI / 180 ), ( lat - icon.lat ) * M ];
const placeOf = id => ICON_PLACES.find( icon => icon.id === id );

test( 'the tree at Rockefeller Center stands from late November into January, and not in summer', () => {

	const tree = placeOf( 'rockefeller-tree' ), on = ( month, day ) => upNow( tree, new Date( 2026, month - 1, day ) );
	assert.ok( on( 11, 25 ) && on( 12, 24 ) && on( 12, 31 ) && on( 1, 1 ) && on( 1, 10 ) );
	assert.ok( ! on( 11, 24 ) && ! on( 1, 11 ) && ! on( 7, 4 ) );
	assert.ok( upNow( { season: [ 601, 831 ] }, new Date( 2026, 6, 4 ) ) && ! upNow( { season: [ 601, 831 ] }, new Date( 2026, 8, 1 ) ) && upNow( {} ) );

} );

test( 'each has a model, no bigger than it may be, and nothing else built where it stands', () => {

	for ( const id of IDS ) {

		const icon = placeOf( id ), file = new URL( `../drive/public/cities/kit/icons/${ id }.glb`, import.meta.url );
		assert.ok( icon, id );
		assert.ok( ICONS.includes( id ), `${ id }: landmarks.js` );
		assert.ok( existsSync( file ) && statSync( file ).size < 700e3, `${ id }: its file` );
		// (The game takes a model from its file by this very name: with another it stands empty, and says nothing.)
		const raw = readFileSync( file ), names = JSON.parse( raw.subarray( 20, 20 + raw.readUInt32LE( 12 ) ) ).nodes.map( node => node.name );
		assert.ok( names.includes( id ), `${ id }: its file holds ${ names }` );
		// (A shape made by hand before it had a model.)
		for ( const shape of looks.shapes ) { const [ e, n ] = from( icon, shape.at ); assert.ok( Math.hypot( e, n ) > 400 || ! partOf( icon, e, n ), `${ id }: a shape at ${ shape.at }` ); }

	}

} );

test( 'a drive to see one starts beside it, not on it, nor in a pool', () => {

	for ( const id of IDS ) {

		const icon = placeOf( id );
		if ( ! icon.stand ) continue;
		const { at, heading } = standOf( icon, 0, 0 );
		assert.ok( ! inPit( [ { ...icon, e: 0, n: 0 } ], ...at ), `${ id }: in a pit` );
		// (Or in its own court, as the glasshouse's round the pools.)
		assert.ok( ! partOf( icon, ...at ) || inYard( [ { yard: icon.yard, at: [ 0, 0 ], heading: icon.heading } ], ...at ), `${ id }: on it` );
		assert.ok( Number.isFinite( heading ) && Math.hypot( ...at ) < 420, `${ id }: ${ at }` );

	}

} );

test( 'a street mapped through the bus station by the bridge is no tunnel under the avenue, and one beside it still is', () => {

	const icon = { ...ICON_PLACES.find( p => p.id === 'bridge-bus-station' ), e: 100, n: - 50 }, h = icon.heading * Math.PI / 180;
	const along = ( x0, z0, x1, z1 ) => Array.from( { length: 21 }, ( _, i ) => { const x = x0 + ( x1 - x0 ) * i / 20, z = z0 + ( z1 - z0 ) * i / 20; return [ 100 + x * Math.sin( h ) + z * Math.cos( h ), - 50 + x * Math.cos( h ) - z * Math.sin( h ) ]; } );
	assert.ok( throughShut( along( - 75, 23, 50, 26 ), [ icon ] ), 'the lane through it' );
	assert.ok( ! throughShut( along( - 140, 44, 90, 44 ), [ icon ] ), 'the street past its wall' );
	assert.ok( ! throughShut( along( - 180, 0, 0, 0 ), [ icon ] ), 'the highway, most of it outside' );
	assert.ok( ! throughShut( along( - 75, 23, 50, 26 ), [ { ...icon, shut: undefined } ] ), 'a landmark that says nothing of it' );

} );

test( 'the memorial\'s two pools are open ground, where there are tunnels and where there are none', () => {

	const icon = placeOf( 'world-trade-memorial' ), city = { landmarks: [ { id: icon.id, at: [ 40, - 25 ], heading: icon.heading, pits: icon.pits }, { id: 'x', at: [ 0, 0 ], heading: 0 } ], roads: [] };
	const { openings } = buildTunnels( city, () => 5 );
	assert.equal( openings.length, 2 );
	const open = openingTest( openings ), a = icon.heading * Math.PI / 180, spot = ( x, z ) => [ 40 + x * Math.sin( a ) + z * Math.cos( a ), - 25 + x * Math.cos( a ) - z * Math.sin( a ) ];
	for ( const [ x0, z0, x1, z1, deep ] of icon.pits ) {

		assert.ok( open( ...spot( ( x0 + x1 ) / 2, ( z0 + z1 ) / 2 ) ), 'its middle is open' );
		assert.ok( ! open( ...spot( x0 - 2, z0 - 2 ) ) && ! open( ...spot( x1 + 2, z1 + 2 ) ), 'and nothing past its edge' );
		assert.ok( openings.some( o => Math.abs( o.top - 5 ) < 1e-6 && Math.abs( o.floor - ( 5 - deep ) ) < 1e-6 ) );

	}

} );

test( 'its trees are of a kind there is, and keep off the pools', () => {

	for ( const icon of ICON_PLACES ) for ( const [ kind, tall, x0, z0, x1, z1, step ] of icon.grove ?? [] ) {

		assert.ok( TREES.includes( kind ) && tall > 3 && tall < 30 && step > 3, icon.id );
		for ( let x = x0; x <= x1; x += step ) for ( let z = z0; z <= z1; z += step ) for ( const [ p0, q0, p1, q1 ] of icon.pits ?? [] ) assert.ok( x < p0 - 2 || x > p1 + 2 || z < q0 - 2 || z > q1 + 2, `${ icon.id }: a tree at ${ x },${ z }` );
		assert.ok( ( Math.floor( ( x1 - x0 ) / step ) + 1 ) * ( Math.floor( ( z1 - z0 ) / step ) + 1 ) < 160, `${ icon.id }: too many` );

	}

	assert.deepEqual( ownAxes( { heading: 0 }, 3, 4 ).map( Math.round ), [ 4, 3 ] );

} );

test( 'Little Island stands out of the river the same in the game as in its model', () => {

	const { isle, stand } = placeOf( 'little-island' ), source = readFileSync( new URL( './blender/new_york_sites.py', import.meta.url ), 'utf8' );
	const numbers = line => ( line.match( /-?\d+(\.\d+)?/g ) ?? [] ).map( Number );
	assert.deepEqual( numbers( source.match( /^ISLE = (.*)$/m )[ 1 ] ), isle.ring );
	assert.deepEqual( numbers( source.match( /^ISLE_HIGH, ISLE_HILLS = (.*)$/m )[ 1 ] ), [ isle.high, ...isle.hills.flat() ] );
	assert.ok( isleHeight( isle, 0, 0 ) >= isle.high && isleHeight( isle, - 22, - 70 ) > 15 );
	assert.equal( isleHeight( isle, 80, 60 ), null );
	assert.equal( isleHeight( isle, stand[ 0 ], stand[ 1 ] ), null );

} );

test( 'no tree grows through the glasshouse', () => {

	const icon = placeOf( 'haupt-conservatory' ), city = [ { id: icon.id, at: [ 40, - 25 ], heading: icon.heading, yard: icon.yard, bare: icon.bare } ], a = icon.heading * Math.PI / 180;
	const spot = ( x, z ) => [ 40 + x * Math.sin( a ) + z * Math.cos( a ), - 25 + x * Math.cos( a ) - z * Math.sin( a ) ];
	for ( const [ x, z ] of [ [ - 20, 0 ], [ 0, 0 ], [ 0, 63 ], [ 0, - 63 ], [ 10, 40 ] ] ) assert.ok( inYard( city, ...spot( x, z ) ), `${ x }, ${ z }` );
	assert.ok( ! inYard( city, ...spot( 25, 0 ) ) && ! inYard( city, ...spot( 0, 85 ) ), 'nor is the garden round it bare' );

} );

test( 'each rink has floodlights over it, on the ice, that only show by their light', () => {

	for ( const { id, heading, skaters, floods } of ICON_PLACES.filter( icon => icon.skaters ) ) {

		assert.ok( floods?.length, id );
		const [ lamp ] = squareLights( [ { id, at: [ 100, 200 ], heading } ], () => 7 ), a = heading * Math.PI / 180, e = lamp.e - 100, n = lamp.n - 200;
		const x = e * Math.sin( a ) + n * Math.cos( a ), z = e * Math.cos( a ) - n * Math.sin( a );
		assert.ok( Math.abs( x - skaters[ 0 ] ) < skaters[ 2 ] && Math.abs( z - skaters[ 1 ] ) < skaters[ 3 ], `${ id }: ${ x }, ${ z }` );
		assert.ok( lamp.unseen && lamp.flood && lamp.y === 7 && lamp.top > 15 && lamp.strength > 0 && lamp.strength < 1 );

	}
	assert.deepEqual( squareLights( [ { id: 'plaza-hotel', at: [ 0, 0 ], heading: 0 } ], () => 0 ), [] );
	assert.deepEqual( squareLights( undefined, () => 0 ), [] );

} );

test( 'whoever skates stays on the ice, all one way round, and looks where they go', () => {

	const rinks = ICON_PLACES.filter( icon => icon.skaters );
	assert.ok( rinks.length >= 3 );
	for ( const { id, skaters: [ , , a, b, , count ] } of rinks ) {

		let k = 0;
		const folk = skatersOf( count, () => ( k = ( k * 137 + 71 ) % 1009 ) / 1009 ), now = {};
		assert.equal( folk.length, count );
		for ( const who of folk ) {

			let round = 0;
			skate( who, 0, a, b, now );
			for ( let i = 0; i < 600; i ++ ) {

				const before = { ...now };
				skate( who, 1 / 30, a, b, now );
				const dx = now.x - before.x, dz = now.z - before.z;
				assert.ok( ( now.x / a ) ** 2 + ( now.z / b ) ** 2 <= 1, `${ id }: off the ice` );
				assert.ok( Math.hypot( dx, dz ) <= who.speed / 30 * 1.4 + 1e-9, `${ id }: ${ Math.hypot( dx, dz ) * 30 } m/s of ${ who.speed }` );
				if ( who.speed ) assert.ok( dx * before.dx + dz * before.dz > 0, 'goes the way it looks' );
				round += before.x * now.z - before.z * now.x;

			}

			assert.ok( who.speed ? round > 0 : round === 0, 'the same way round as everyone' );

		}

	}

} );

test( 'the New Year\'s ball comes down in the last minute of each hour of the last day, and the year turns', () => {

	const at = ( ...when ) => dropAt( new Date( ...when ) );
	assert.deepEqual( at( 2026, 6, 4, 23, 59, 30 ), { high: 1, left: 0, party: 0, said: '2026' } );
	assert.equal( at( 2026, 11, 25, 12, 0, 0 ).said, '2026' );
	assert.equal( at( 2026, 11, 26, 0, 0, 0 ).said, '2027', 'the new year\'s figures are up for its last week' );
	assert.deepEqual( at( 2026, 11, 31, 23, 58, 59 ), { high: 1, left: 0, party: 0, said: '2027' } );
	assert.equal( at( 2026, 11, 31, 23, 59, 0 ).said, '60' );
	assert.deepEqual( [ at( 2026, 11, 31, 23, 59, 30 ).high, at( 2026, 11, 31, 23, 59, 51 ).said ], [ 0.5, '9' ] );
	const now = at( 2027, 0, 1, 0, 0, 0 );
	assert.deepEqual( now, { high: 0, left: 0, party: 1, said: '2027' } );
	assert.equal( at( 2027, 0, 1, 0, 9, 0 ).party, 1 );
	assert.deepEqual( [ at( 2027, 0, 1, 0, 10, 30 ).high, at( 2027, 0, 1, 0, 10, 30 ).party ], [ 0.5, 0 ] );
	assert.deepEqual( at( 2027, 0, 1, 0, 11, 0 ), { high: 1, left: 0, party: 0, said: '2027' } );
	// (Midnight somewhere, but not a minute into the day itself: that was the 30th's.)
	assert.equal( at( 2026, 11, 31, 18, 1, 0 ).party, 1 );
	assert.equal( at( 2026, 11, 31, 0, 1, 0 ).party, 0 );
	// Never a jump: a fifth of a second is never more than that of its way.
	for ( let t = new Date( 2026, 11, 31, 22, 58 ).getTime(), was = 1; t < new Date( 2027, 0, 1, 0, 13 ).getTime(); t += 200 ) { const { high } = dropAt( new Date( t ) ); assert.ok( Math.abs( high - was ) < 0.0045, new Date( t ).toString() ); was = high; }

	const read = said => { const lit = bulbsFor( said ); return [ 0, 1, 2, 3 ].map( i => lit.slice( i * 35, i * 35 + 35 ).join( '' ) ); }, figures = [ ...'0123456789' ].map( c => read( `${ c }${ c }${ c }${ c }` )[ 0 ] );
	assert.equal( new Set( figures ).size, 10, 'ten figures, none like another' );
	assert.deepEqual( read( '2027' ), [ 2, 0, 2, 7 ].map( i => figures[ i ] ) );
	assert.deepEqual( read( '10' ).map( f => figures.indexOf( f ) ), [ - 1, 1, 0, - 1 ] );

} );

test( 'it hangs over the tower in Times Square, and its fireworks are made only when they\'re wanted', () => {

	const icon = placeOf( 'times-square-ball' ), tower = looks.shapes.find( s => Math.hypot( ...from( icon, s.at ) ) < 2 );
	assert.ok( icon.ball && tower );
	let now = new Date( 2026, 11, 24 );
	const scene = new Scene(), it = newYearsBall( { east: 10, north: 20, heading: icon.heading * Math.PI / 180, y: 15 }, { now: () => now } );
	scene.add( it );
	const ball = it.children.find( o => o.material?.customProgramCacheKey?.() === 'new-year-ball' );
	turnThings( 0.1, scene, new PerspectiveCamera() );
	assert.ok( ball.position.y > 130 && ! it.getObjectByName( 'fireworks' ) );
	now = new Date( 2026, 11, 31, 23, 59, 59, 900 );
	turnThings( 0.1, scene, new PerspectiveCamera() );
	assert.ok( ball.position.y > 118 && ball.position.y < 119.5 && ! it.getObjectByName( 'fireworks' ) );
	now = new Date( 2027, 0, 1, 0, 0, 5 );
	turnThings( 0.1, scene, new PerspectiveCamera() );
	assert.ok( it.getObjectByName( 'fireworks' ).visible && it.getObjectByName( 'confetti' ).visible );
	now = new Date( 2027, 0, 1, 0, 30 );
	turnThings( 0.1, scene, new PerspectiveCamera() );
	assert.ok( ! it.getObjectByName( 'fireworks' ).visible && ball.position.y > 130 );
	// (The bulbs read the right way round for whoever looks down the square at them: from +x, the first figure's to +z.)
	const bulbs = it.getObjectByName( 'bulbs' ), m = new Matrix4(), z = i => { bulbs.getMatrixAt( i, m ); return m.elements[ 14 ]; };
	assert.ok( z( 0 ) > z( 105 ) && z( 140 ) < z( 245 ) );

} );
