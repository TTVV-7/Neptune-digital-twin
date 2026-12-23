// London in City Drive: its landmarks' models (icon-places.js), how its streets are crossed (pavement.js), its own street
// things and where they stand (london-plan.js), its buses and cabs (fleet-british.js), and what's parked along its kerbs.
// node --test scripts/test-city-london.mjs
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { roadGrid } from '../src/drive-app/city/build.js';
import { buildingTest } from '../src/drive-app/city/district.js';
import { drivesOn } from '../src/drive-app/city/driving-side.js';
import { britishKinds } from '../src/drive-app/city/fleet-british.js';
import { fleetFor } from '../src/drive-app/city/fleet.js';
import { ICON_PLACES } from '../src/drive-app/city/icon-places.js';
import { partOf } from '../src/drive-app/city/london-plan.js';
import { parkedAs } from '../src/drive-app/city/models.js';
import { buildKerb } from '../src/drive-app/city/new-york-kerb.js';
import { BAY, CORNER, DEPTHS, KIT, WELL, shapeOf } from '../src/drive-app/city/new-york-kit.js';
import { hasThings, ownStops, planKerb } from '../src/drive-app/city/new-york-plan.js';
import { planCrossings, regionOf, streetField } from '../src/drive-app/city/pavement.js';
import { evened } from '../src/drive-app/city/place.js';
import { REGIONS, european, regionAt } from '../src/drive-app/city/regions.js';
import { buildNet } from '../src/drive-app/city/roadnet.js';
import { whole } from '../src/drive-app/city/slices.js';

const LONDON = [ 'london-eye', 'big-ben', 'parliament', 'st-pauls', 'buckingham-palace', 'victoria-memorial', 'westminster-abbey', 'nelsons-column', 'national-gallery', 'st-martins', 'royal-exchange',
	'gherkin', 'shard', 'walkie-talkie', 'cheesegrater', 'bt-tower', 'albert-hall', 'battersea', 'white-tower', 'marble-arch', 'tower-bridge',
	'eros', 'monument', 'wellington-arch', 'horse-guards', 'tate-modern', 'st-pancras', 'natural-history-museum' ];
const HERE = [ 51.5120, - 0.1300 ];

test( 'each of London\'s landmarks has its model, light enough to load', () => {

	for ( const id of LONDON ) {

		const file = fileURLToPath( new URL( `../drive/public/cities/kit/icons/${ id }.glb`, import.meta.url ) ), place = ICON_PLACES.find( i => i.id === id );
		assert.ok( place, id );
		assert.equal( regionAt( place.lat, place.lon ), 'london', id );
		assert.ok( existsSync( file ), file );
		assert.ok( statSync( file ).size < 700_000, `${ id }: ${ statSync( file ).size }` );

	}

} );

// A few blocks of the West End: a wide street every 120 m, narrow ones every 60 m, walls 4.5 m in from the kerbs, as place.js writes them.
// (Built up all over: pavement.js's builtUp().)
const TOWN = { town: 1, sample: v => v };
const dm = ( ...points ) => points.flat().map( v => Math.round( v * 10 ) );
const WIDE = [ - 120, 0, 120 ], NARROW = [ - 120, - 60, 0, 60, 120 ], WALL = 4.5;
function town( more = {} ) {

	const roads = [], names = { streets: [ 'Regent Street', 'Shaftesbury Avenue', 'Kingsway', 'Old Compton Street', 'Frith Street', 'Dean Street', 'Greek Street', 'Wardour Street' ], of: [], subway: [ 'Piccadilly Circus' ] };
	const run = ( a, b, width, kind, name ) => { roads.push( [ dm( a, b ), width, kind ] ); names.of.push( name ); };
	WIDE.forEach( ( x, i ) => { for ( let y = - 180; y < 180; y += 60 ) run( [ x, y ], [ x, y + 60 ], 12, 'major', i + 1 ); } );
	NARROW.forEach( ( y, i ) => { for ( let x = - 240; x < 240; x += 120 ) run( [ x, y ], [ x + 120, y ], 7, 'minor', i + 4 ); } );
	const footprints = [];
	for ( const x of [ - 180, - 60, 60, 180 ] ) for ( const y of [ - 150, - 90, - 30, 30, 90, 150 ] ) {

		const w = 60 - 6 - WALL, h = 30 - 3.5 - WALL;
		footprints.push( { p: [ [ - w, - h ], [ w, - h ], [ w, h ], [ - w, h ] ].map( ( [ a, b ] ) => ( { x: x + a, y: y + b } ) ) } );

	}

	return { footprints, city: { region: 'london', origin: HERE, size: [ 420, 420 ], roads, lanes: {}, props: { stop: [], signal: [], lamp: [] }, trees: [], under: { stairs: [] }, street: { subway: dm( [ 6, 66 ] ), names, ...more } } };

}

function planned( more = {}, props = {} ) {

	const { city, footprints } = town( more );
	Object.assign( city.props, props );
	const at = () => 0, net = buildNet( city, [] ), field = streetField( city.roads, at ), road = roadGrid( { roads: city.roads } );
	const test = buildingTest( footprints ), built = ( e, n ) => test( e, n );
	net.crossings = planCrossings( city, field, TOWN ).crossings;
	return { city, footprints, net, field, road, built, things: whole( planKerb( city, { net, field, road, built, stood: [], sizes: { BAY, DEPTHS, CORNER, WELL }, rings: [] } ) ).things };

}

const sort = kind => kind.replace( /:.*|\d.*$/, '' ), tally = things => things.reduce( ( count, { kind } ) => ( { ...count, [ sort( kind ) ]: ( count[ sort( kind ) ] ?? 0 ) + 1 } ), {} );

test( 'they keep left, and cross between studs at the lights', () => {

	assert.equal( drivesOn( HERE ), - 1 );
	assert.ok( regionOf( HERE ).studs && ! regionOf( [ 48.86, 2.34 ] ).studs && ! regionOf( [ 40.7, - 74 ] ).studs );
	const { city, field } = planned(), styles = c => new Set( planCrossings( c, field, TOWN ).crossings.map( x => x[ 5 ] ) );
	// (No lights: only lines to give way at.)
	assert.deepEqual( [ ...styles( city ) ], [ 3 ] );
	assert.ok( styles( { ...city, props: { ...city.props, signal: dm( [ 7, 5 ], [ 7, - 5 ] ) } } ).has( 1 ) );

} );

test( 'its own things stand on its sidewalks', () => {

	const { city, footprints, net, road, built, things } = planned(), count = tally( things );
	assert.ok( hasThings( city ) && ownStops( city ) );
	for ( const { kind, e, n, fixed } of things ) {

		assert.ok( ! road( e, n, 0 ), `${ kind } on a road` );
		assert.ok( ! built( e, n ), `${ kind } in a wall` );
		assert.ok( shapeOf( kind ), kind );
		// A street's name is on a wall, right up by it.
		if ( fixed && kind.startsWith( 'plate' ) ) assert.ok( [ [ 0.4, 0 ], [ - 0.4, 0 ], [ 0, 0.4 ], [ 0, - 0.4 ] ].some( ( [ x, y ] ) => built( e + x, n + y ) ), `${ kind } hangs in the air` );

	}

	for ( const kind of [ 'plate', 'cannons', 'litter', 'tube' ] ) assert.ok( count[ kind ] > 0, `no ${ kind }: ${ JSON.stringify( count ) }` );
	assert.ok( things.some( t => t.kind === 'plate:Old Compton Street:W1' || t.kind.startsWith( 'plate:Old Compton' ) ), 'the streets have their own names' );
	assert.ok( ! things.some( t => /shed|iron$|steel|walk|hand|basket|mailbox|papers|muni/.test( t.kind ) ), 'nothing of New York\'s' );
	assert.ok( buildKerb( city, () => 0, { footprints, net, built, roadsNear: road } ).group );

} );

test( 'what the map has goes where the map has it, and none is made up beside it', () => {

	const spots = Array.from( { length: 8 }, ( _, i ) => [ i % 2 ? 7.2 : - 7.2, - 160 + i * 41 ] );
	const { things } = planned( { post: dm( ...spots ), hire: [], bins: [] }, { stop: dm( ...spots.map( ( [ e, n ] ) => [ e + Math.sign( e ), n + 6 ] ) ) } );
	const near = ( kind, [ e, n ] ) => things.some( t => sort( t.kind ) === kind && Math.hypot( t.e - e, t.n - n ) < 5 );
	assert.ok( spots.filter( q => near( 'postbox', q ) ).length >= 6, 'post boxes' );
	assert.ok( tally( things ).postbox <= spots.length );
	assert.ok( tally( things ).busflag >= 6 && tally( things ).busflag <= spots.length, `bus stops: ${ tally( things ).busflag }` );

} );

test( 'a zebra has its striped posts at both ends', () => {

	const { city, net, field, road, built } = planned();
	const at = [ 0, 300, 0, 120, 0, 2, 0, 30 ];
	const plan = whole( planKerb( city, { net: Object.assign( Object.create( Object.getPrototypeOf( net ) ), net, { crossings: [ at ] } ), field, road, built, stood: [], sizes: { BAY, DEPTHS, CORNER, WELL }, rings: [] } ) );
	const posts = plan.things.filter( t => t.kind === 'belisha' );
	assert.equal( posts.length, 2 );
	assert.ok( posts[ 0 ].e * posts[ 1 ].e < 0 && posts.every( p => Math.abs( p.e ) > 6 && Math.abs( p.e ) < 7.5 && Math.abs( p.n - 30 ) < 3 ), JSON.stringify( posts ) );

} );

test( 'its things\' shapes are sound and light', () => {

	const names = Object.keys( KIT ).filter( name => /belisha|redbox|postbox|litter|busflag|hirebikes|cannons|binsout|mapslab|fingerpost|tubest/.test( name ) );
	assert.ok( names.length > 10, names.join() );
	for ( const name of [ ...names, 'plate:Shaftesbury Avenue:W1', 'plate:Old Compton Street:W1' ] ) {

		const { position, normal, color } = shapeOf( name ).attributes;
		assert.ok( position.count % 3 === 0 && position.count > 0 && position.count / 3 < 2600, `${ name }: ${ position.count / 3 }` );
		assert.ok( normal.count === position.count && color.count === position.count && position.array.every( Number.isFinite ), name );
		if ( KIT[ `${ name }-far` ] ) assert.ok( shapeOf( `${ name }-far` ).attributes.position.count < position.count, `${ name }-far is no plainer` );

	}

	assert.equal( partOf( 51.5135, - 0.142 ), 'W1' );
	assert.equal( partOf( 51.499, - 0.134 ), 'SW1' );
	assert.equal( partOf( 48.86, 2.35 ), '' );

} );

test( 'its buses and cabs are drawn right, for London alone', () => {

	const kinds = britishKinds();
	assert.deepEqual( Object.keys( kinds ).sort(), [ 'blackcab', 'doubledecker' ] );
	for ( const [ name, kind ] of Object.entries( kinds ) ) {

		for ( const shape of [ kind.geometry, kind.close ] ) {

			const { position, normal, uv, part, wheel } = shape.attributes, most = shape.index ? shape.index.count : position.count;
			assert.ok( [ normal, uv, part, wheel ].every( a => a.count === position.count ), name );
			assert.ok( [ position, normal, uv, wheel ].every( a => a.array.every( Number.isFinite ) ), name );
			assert.ok( most / 3 < 2200, `${ name }: ${ most / 3 }` );
			assert.ok( [ 1, 3, 4 ].every( p => part.array.includes( p ) ), `${ name } has paint, glass and lamps` );
			shape.computeBoundingBox();
			const { min, max } = shape.boundingBox;
			assert.ok( Math.abs( min.y ) < 0.05 && Math.abs( max.y - kind.height ) < 0.35, `${ name }: from ${ min.y } to ${ max.y }, ${ kind.height } high` );
			assert.ok( Math.abs( max.z - min.z - kind.length ) < 0.4, `${ name }: ${ max.z - min.z } long, not ${ kind.length }` );

		}

		assert.ok( Number.isInteger( kind.hex ) );

	}

	assert.ok( kinds.doubledecker.height > 4 && kinds.doubledecker.height < 4.6 && kinds.doubledecker.length > 10 );
	const plain = { sedan: {} };
	assert.ok( fleetFor( plain, 'london' ).blackcab && fleetFor( plain, 'london' ).sedan );
	assert.equal( fleetFor( plain, 'paris' ), plain );
	assert.equal( fleetFor( null, 'london' ), null );

} );

test( 'no yellow cabs or American vans are parked in Europe', () => {

	const parked = region => { const count = {}; for ( let i = 0; i < 3000; i ++ ) { const kind = parkedAs( i * 7.3 % 900, i * 13.1 % 700, region ); count[ kind ] = ( count[ kind ] ?? 0 ) + 1; } return count; };
	for ( const region of [ 'london', 'paris', 'britain', 'med' ] ) {

		const count = parked( region );
		assert.ok( ! count.taxi && ! count.postvan && ! count.pickup, `${ region }: ${ JSON.stringify( count ) }` );
		assert.equal( !! count.blackcab, region === 'london' );

	}

	assert.ok( parked( 'london' ).blackcab > 200 && parked( 'london' ).blackcab < 420 );
	assert.ok( parked( 'nyc' ).taxi > 400 );
	assert.ok( [ 'london', 'paris', 'nordic', 'aegean' ].every( european ) && ! [ 'nyc', 'japan', 'us', undefined ].some( european ) );
	assert.ok( REGIONS.london.red.test( 'The Mall' ) && ! REGIONS.london.red.test( 'Pall Mall' ) );

} );

test( 'the ground is evened: a pit filled, a slope and the square\'s edge as they were', () => {

	const columns = 41, rows = 31, slope = ( c, r ) => c * 0.3 - r * 0.2, at = ( c, r ) => r * columns + c;
	const heights = Float32Array.from( { length: columns * rows }, ( _, i ) => slope( i % columns, Math.floor( i / columns ) ) );
	for ( let r = 14; r < 17; r ++ ) for ( let c = 19; c < 22; c ++ ) heights[ at( c, r ) ] -= 8;
	const out = evened( heights, { columns, rows, reach: 4 } );
	assert.ok( Math.abs( out[ at( 20, 15 ) ] - slope( 20, 15 ) ) < 0.5, `the pit is ${ slope( 20, 15 ) - out[ at( 20, 15 ) ] } m deep` );
	for ( const [ c, r ] of [ [ 9, 9 ], [ 30, 20 ], [ 32, 8 ] ] ) assert.ok( Math.abs( out[ at( c, r ) ] - slope( c, r ) ) < 0.05, `${ c }, ${ r }` );
	for ( let c = 0; c < columns; c ++ ) assert.equal( out[ at( c, 0 ) ], heights[ at( c, 0 ) ] );
	for ( let r = 0; r < rows; r ++ ) assert.equal( out[ at( columns - 1, r ) ], heights[ at( columns - 1, r ) ] );
	// (Water stays where it is.)
	const pond = i => i % columns > 25;
	const wet = evened( heights, { columns, rows, reach: 4, wet: pond } );
	for ( let i = 0; i < heights.length; i ++ ) if ( pond( i ) ) assert.equal( wet[ i ], heights[ i ] );

} );
