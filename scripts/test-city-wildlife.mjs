// City Drive's animals by themselves (src/drive-app/city/wild-sim.js, wild-kinds.js), in a made-up
// place: a sea to the west, a lake, a wood, a meadow, town with a road and a building.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { KINDS, livesAt, NAMES } from '../src/drive-app/city/wild-kinds.js';
import { WILD_CITIES } from '../src/drive-app/city/wild-places.js';
import { createWild } from '../src/drive-app/city/wild-sim.js';
import { landOf } from '../src/drive-app/city/wildlife.js';

// The same numbers every run.
function dice( seed ) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul( seed ^ seed >>> 15, 1 | seed ); t = t + Math.imul( t ^ t >>> 7, 61 | t ) ^ t; return ( ( t ^ t >>> 14 ) >>> 0 ) / 4294967296; }; }

const land = {
	waterAt: ( e, n ) => e < 0 ? 'sea' : Math.hypot( e - 150, n - 150 ) < 45 ? 'lake' : null,
	kindAt( e, n ) { return land.waterAt( e, n ) ?? ( n < - 60 ? 'forest' : n < 60 ? 'land' : 'meadow' ); },
	heightAt: ( e, n ) => land.waterAt( e, n ) ? 0.8 : 2 + Math.sin( e / 40 ) + Math.cos( n / 50 ),
	blocked: ( e, n, room = 0 ) => Math.abs( e - 60 ) < 12 + room && Math.abs( n - 100 ) < 12 + room,
	roadAt: ( e, n, room = 0 ) => Math.abs( n ) < 5 + room,
};
const PLACES = { vancouver: [ 49.28, - 123.12 ], nairobi: [ - 1.29, 36.82 ], hawaii: [ 21.3, - 157.85 ], dubai: [ 25.2, 55.27, { dry: 0.8 } ], sydney: [ - 33.86, 151.2 ], lisbon: [ 38.7, - 9.13 ] };
const parked = ( east, north, more = {} ) => ( { east, north, heading: 0, speed: 0, long: 4.6, wide: 1.9, low: true, afloat: false, active: true, ...more } );

function run( wild, player, seconds, each = () => {} ) {

	const dt = 1 / 30;
	for ( let t = 0; t < seconds; t += dt ) {

		player.east += Math.sin( player.heading ) * player.speed * dt;
		player.north += Math.cos( player.heading ) * player.speed * dt;
		wild.update( dt, player );
		each( dt );

	}

}

const ids = wild => new Set( wild.groups.map( group => group.id ) );

test( 'every kind has its model, kept small, and its maker named', () => {

	const { models, ours } = JSON.parse( readFileSync( 'drive/public/cities/kit/wild/wild.json' ) );
	for ( const id of Object.keys( KINDS ) ) {

		const file = `drive/public/cities/kit/wild/${ id }.glb`;
		assert.ok( existsSync( file ), file );
		assert.ok( statSync( file ).size < 450_000, `${ id } is ${ statSync( file ).size } bytes` );
		assert.ok( ours.includes( id ) || models.some( model => model.id === id && model.author && model.url ), `${ id } has no credit` );

	}

} );

test( 'animals live where they would', () => {

	const at = ( [ lat, lon, more ] ) => { const lives = livesAt( lat, lon, more ); return new Set( [ ...lives.sea.shoals, ...lives.sea.pods, ...lives.land, ...lives.sky ].map( one => one.id ) ); };
	const all = Object.fromEntries( Object.entries( PLACES ).map( ( [ name, place ] ) => [ name, at( place ) ] ) );
	for ( const id of [ 'orca', 'seal', 'elk', 'bear', 'goose' ] ) assert.ok( all.vancouver.has( id ), id );
	for ( const id of [ 'giraffe', 'clownfish', 'camel' ] ) assert.ok( ! all.vancouver.has( id ), id );
	for ( const id of [ 'giraffe', 'zebra', 'elephant' ] ) assert.ok( all.nairobi.has( id ) && ! all.lisbon.has( id ), id );
	assert.ok( all.hawaii.has( 'clownfish' ) && all.hawaii.has( 'turtle' ) );
	assert.ok( all.dubai.has( 'camel' ) && ! all.sydney.has( 'elk' ) );
	// Everything in the count can be found somewhere.
	const found = new Set( WILD_CITIES.flatMap( ( [ , , , , land, sky ] ) => [ ...land, ...sky ] ).map( ( [ id ] ) => KINDS[ id ].name ) );
	for ( let lat = - 60; lat <= 70; lat += 5 ) for ( let lon = - 180; lon < 180; lon += 10 ) for ( const dry of [ 0, 0.8 ] ) { const lives = livesAt( lat, lon, { dry } ); for ( const one of [ ...lives.sea.shoals, ...lives.sea.pods, ...lives.lake.shoals, ...lives.land, ...lives.sky ] ) found.add( KINDS[ one.id ].name ); }
	assert.deepEqual( NAMES.filter( name => ! found.has( name ) ), [] );

} );

test( 'each city has its own animals, and none of another\'s', () => {

	const at = ( lat, lon, more ) => { const lives = livesAt( lat, lon, more ); return new Set( [ ...lives.land, ...lives.sky ].map( one => one.id ) ); };
	const has = ( name, spot, yes, no ) => { const here = at( ...spot ); for ( const id of yes ) assert.ok( here.has( id ), `${ name } has no ${ id }` ); for ( const id of no ) assert.ok( ! here.has( id ), `${ name } has a ${ id }` ); };
	has( 'delhi', [ 28.61, 77.21 ], [ 'zebu', 'dog', 'macaque', 'parakeet', 'kite', 'crow' ], [ 'raccoon', 'squirrel', 'cow', 'ibis', 'kangaroo' ] );
	has( 'sydney', [ - 33.87, 151.2 ], [ 'ibis', 'cockatoo', 'pelican', 'kangaroo' ], [ 'squirrel', 'fox', 'dog', 'whiteibis' ] );
	has( 'london', [ 51.5, - 0.12 ], [ 'fox', 'squirrel', 'parakeet', 'swan', 'heron' ], [ 'raccoon', 'dog', 'egret', 'macaque' ] );
	has( 'istanbul', [ 41.02, 28.98 ], [ 'cat', 'dog' ], [ 'squirrel', 'zebu' ] );
	has( 'miami', [ 25.79, - 80.2 ], [ 'iguana', 'whiteibis', 'brownpelican', 'egret' ], [ 'ibis', 'fox' ] );
	has( 'toronto', [ 43.66, - 79.39 ], [ 'raccoon', 'squirrel', 'goose' ], [ 'parakeet', 'dog' ] );
	has( 'cape town', [ - 33.98, 18.45 ], [ 'penguin' ], [ 'squirrel' ] );
	has( 'rio', [ - 22.95, - 43.25 ], [ 'capybara', 'macaw', 'dog' ], [ 'raccoon' ] );
	for ( const [ name, lat, lon, , land, sky ] of WILD_CITIES ) has( name, [ lat, lon ], [ ...land, ...sky ].map( ( [ id ] ) => id ), [] );
	// (Every kind another flies as, and every one with movements of its own for it, has its file.)
	for ( const [ id, { flies } ] of Object.entries( KINDS ) ) if ( flies ) assert.ok( KINDS[ flies ], id );

} );

test( 'waders keep to the shore, street animals to the sidewalks', () => {

	const lives = livesAt( 19.05, 72.88 );
	const wild = createWild( { lives: { ...lives, land: lives.land.filter( ( { id } ) => KINDS[ id ].town ) }, land, random: dice( 5 ) } ), player = parked( 30, 14 );
	let street = 0;
	run( wild, player, 90, () => {

		for ( const group of wild.groups ) if ( group.sort === 'town' ) for ( const one of group.folk ) street ++, assert.ok( one.scared > - 1 || ! land.roadAt( one.e, one.n ) || group.moved !== undefined, `${ group.id } on the road` );
		else if ( group.kind.wades && group.state === 'down' ) for ( const one of group.folk ) if ( ! one.off && land.waterAt( one.e, one.n ) ) assert.ok( one.y < 0 && one.y > - 0.5 );

	} );
	assert.ok( street > 1000, 'no street animals' );
	for ( const [ e, n, there ] of [ [ - 5, 0, true ], [ - 80, 0, false ] ] ) assert.equal( !! wild.put( 'flamingo', e, n ), there, `a flamingo at ${ e }` );

} );

for ( const small of [ false, true ] ) test( `swimmers stay in the water and the rest on dry land, everywhere${ small ? ', on a phone' : '' }`, () => {

	for ( const [ name, [ lat, lon, more ] ] of Object.entries( PLACES ) ) {

		const wild = createWild( { lives: livesAt( lat, lon, more ), land, small, random: dice( 7 ) } );
		const player = parked( 20, 30 );
		let most = 0, high = 0;
		run( wild, player, 150, () => {

			let count = 0;
			for ( const { does, folk, id } of wild.groups ) for ( const one of folk ) {

				count ++;
				for ( const key of [ 'e', 'n', 'y', 'heading', 'pitch', 'roll', 'phase' ] ) assert.ok( Number.isFinite( one[ key ] ), `${ name }: ${ id }'s ${ key } is ${ one[ key ] }` );
				assert.ok( one.phase >= 0 && one.phase < 1 );
				if ( does === 'shoal' || does === 'pod' ) assert.ok( land.waterAt( one.e, one.n ), `${ name }: ${ id } ashore at ${ one.e.toFixed( 1 ) }, ${ one.n.toFixed( 1 ) }` ), high = Math.max( high, one.y );
				if ( does === 'herd' ) assert.ok( ! land.waterAt( one.e, one.n ) && ! land.blocked( one.e, one.n ), `${ name }: ${ id } in the wrong place` );

			}

			most = Math.max( most, count );

		} );
		assert.ok( most > ( small ? 12 : 40 ) && most < ( small ? 130 : 320 ), `${ name }: ${ most } animals` );
		assert.ok( high > 0.3, `${ name }: nothing jumped (${ high })` );

	}

} );

test( 'nothing on land or taking off from it is ever hit, by a fast car driven right at it', () => {

	let near = 0;
	for ( const id of Object.keys( KINDS ).filter( id => KINDS[ id ].does === 'herd' || KINDS[ id ].does === 'flock' ) ) for ( const speed of [ 8, 20, 45 ] ) for ( let seed = 1; seed < 5; seed ++ ) {

		const empty = { sea: { shoals: [], pods: [] }, lake: { shoals: [], pods: [] }, land: [], sky: [] };
		const wild = createWild( { lives: empty, land: { ...land, waterAt: () => null, kindAt: () => 'meadow', blocked: () => false, roadAt: () => false, heightAt: () => 0 }, random: dice( seed ) } );
		const player = parked( 0, - speed * 4, { speed } ), group = wild.put( id, 0, 0, player );
		assert.ok( group, id );
		run( wild, player, 9, () => {

			// (Straight at whichever's nearest ahead.)
			const next = group.folk.filter( one => ( one.e - player.east ) * Math.sin( player.heading ) + ( one.n - player.north ) * Math.cos( player.heading ) > 0 ).sort( ( a, b ) => Math.hypot( a.e - player.east, a.n - player.north ) - Math.hypot( b.e - player.east, b.n - player.north ) )[ 0 ];
			if ( next ) { const turn = Math.atan2( next.e - player.east, next.n - player.north ) - player.heading; player.heading += Math.max( - 0.02, Math.min( 0.02, turn - Math.round( turn / 6.2832 ) * 6.2832 ) ); }
			for ( const one of group.folk ) {

				const s = Math.sin( player.heading ), c = Math.cos( player.heading ), de = one.e - player.east, dn = one.n - player.north;
				const along = Math.abs( de * s + dn * c ), across = Math.abs( de * c - dn * s );
				if ( along < 12 && across < 6 ) near ++;
				if ( ( one.lift ?? 0 ) > 2.2 ) continue;
				assert.ok( along > player.long / 2 || across > player.wide / 2, `${ id } hit at ${ speed } m/s (${ along.toFixed( 2 ) } along, ${ across.toFixed( 2 ) } across)` );

			}

		} );

	}

	assert.ok( near > 100, `the car hardly came near (${ near })` );

} );

test( 'pigeons go up when a car comes and settle again; dolphins come to a boat', () => {

	const lives = livesAt( ...PLACES.sydney ), wild = createWild( { lives, land, random: dice( 3 ) } );
	const player = parked( 60, 80, { low: false } ), flock = wild.put( 'pigeon', 60, 40, player );
	run( wild, player, 2 );
	assert.equal( flock.state, 'down' );
	Object.assign( player, { north: 48, low: true } );
	run( wild, player, 4 );
	assert.equal( flock.state, 'up' );
	assert.ok( flock.folk.every( bird => bird.lift > 1 ), 'one stayed down' );
	Object.assign( player, { north: 100, east: 100 } );
	run( wild, player, 60 );
	assert.equal( flock.state, 'down' );

	const boat = parked( - 200, 0, { afloat: true, speed: 6, heading: 0 } ), sea = createWild( { lives, land, random: dice( 3 ) } ), pod = sea.put( 'dolphin', - 170, 60, boat );
	assert.ok( pod );
	let close = 0, clear = Infinity;
	run( sea, boat, 25, dt => { const off = Math.min( ...pod.folk.map( one => Math.hypot( one.e - boat.east, one.n - boat.north ) ) ); if ( off < 14 ) close += dt; clear = Math.min( clear, off ); } );
	assert.ok( close > 8, `alongside for ${ close.toFixed( 1 ) } s` );
	assert.ok( clear > 1, `through the boat (${ clear.toFixed( 2 ) } m)` );

} );

test( 'a drive leaves animals behind and finds new ones, and the count stays down', () => {

	const wild = createWild( { lives: livesAt( ...PLACES.vancouver ), land: { ...land, blocked: () => false }, random: dice( 11 ) } );
	const player = parked( 8, - 1500, { speed: 25 } ), kinds = new Set();
	run( wild, player, 120, () => { for ( const id of ids( wild ) ) kinds.add( id ); for ( const group of wild.groups ) assert.ok( Math.hypot( group.e - player.east, group.n - player.north ) < 560 ); } );
	assert.ok( kinds.size >= 5, [ ...kinds ].join( ', ' ) );
	const start = performance.now();
	run( wild, player, 20 );
	const each = ( performance.now() - start ) / 600;
	console.log( `# ${ wild.groups.reduce( ( sum, group ) => sum + group.folk.length, 0 ) } animals, ${ each.toFixed( 3 ) } ms a frame` );
	assert.ok( each < 2 );

} );

test( 'a dog park has dogs in it anywhere, behind its wire, and no deer', () => {

	// (A made-up city: lawn all over, its dog park 60 by 40 m.)
	const ring = [ 400, - 200, 1000, - 200, 1000, 200, 400, 200 ], ground = { columns: 41, rows: 41, spacing: 10, west: - 200, north: 200, heights: new Array( 41 * 41 ).fill( 3 ), kinds: new Array( 41 * 41 ).fill( 1 ), kinds_names: [ 'land', 'green' ] };
	const own = landOf( { data: { ground, plots: { runs: [ ring ] } }, footprints: [], heightAt: () => 3, roadsNear: () => false } );
	assert.equal( own.kindAt( 70, 0 ), 'dogpark' );
	assert.equal( own.kindAt( 20, 0 ), 'green' );
	assert.deepEqual( own.pens( 0, 0, 130 ).map( q => q.map( Math.round ) ), [ [ 70, 0 ] ] );
	const wild = createWild( { lives: livesAt( ...PLACES.vancouver ), land: { ...own, waterAt: () => null, heightAt: () => 3, blocked: () => false }, random: dice( 4 ) } );
	let dogs = 0;
	run( wild, parked( 0, 0 ), 60, () => { for ( const { id, folk } of wild.groups ) for ( const one of folk ) {

		if ( id === 'dog' ) { dogs ++; assert.ok( one.e > 38 && one.e < 102 && Math.abs( one.n ) < 22, `${ one.e },${ one.n }` ); }

	} } );
	assert.ok( dogs > 100, `${ dogs }` );

} );
