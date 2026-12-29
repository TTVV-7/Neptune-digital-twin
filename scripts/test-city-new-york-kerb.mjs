// What stands on New York's sidewalks (src/drive-app/city/new-york-kerb.js, new-york-plan.js, new-york-kit.js):
// where it all goes, what it's made of, and that it's New York's alone.
// Run: npm run test:city-new-york-kerb
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group, InstancedMesh, Matrix4, Vector3 } from 'three';
import { openUp, roadGrid } from '../src/drive-app/city/build.js';
import { FLAGS } from '../src/drive-app/city/flags-kit.js';
import { buildingTest } from '../src/drive-app/city/district.js';
import { buildKerb, kerbKinds, lampsOf } from '../src/drive-app/city/new-york-kerb.js';
import { BAY, CORNER, DEPTHS, KIT, SIGNAL, WELL, shapeOf } from '../src/drive-app/city/new-york-kit.js';
import { KERBS, cornersOf, hasKerb, planKerb, signName, streetNames } from '../src/drive-app/city/new-york-plan.js';
import { streetField } from '../src/drive-app/city/pavement.js';
import { buildNet } from '../src/drive-app/city/roadnet.js';
import { kerbside, signalSpots, strandedTest } from '../src/drive-app/city/signals.js';
import { whole } from '../src/drive-app/city/slices.js';
import { MARKETS, RUNS, TERRACES, marketSpots, planMarkets, runSpots, terraceSpots } from '../src/drive-app/city/season-plan.js';
import { bulbsOf } from '../src/drive-app/city/yuletide.js';
import { LIT, THEMES, YARD, litHouses, yardThings } from '../src/drive-app/city/yuletide-plan.js';
import { SMASH, startSmash } from '../src/drive-app/city/smash.js';
import { createStrollers } from '../src/drive-app/city/strollers.js';
import { tileCity } from '../src/drive-app/city/tiles.js';

// A few blocks of a town laid out as Manhattan is, turned 29 degrees: avenues 16 m wide 120 m apart, streets 9 m wide
// 60 m apart, walls 4.5 m in from the kerbs. The city's lists as place.js writes them.
const TURN = 29 * Math.PI / 180, out = ( x, y ) => [ x * Math.cos( TURN ) + y * Math.sin( TURN ), - x * Math.sin( TURN ) + y * Math.cos( TURN ) ];
const dm = ( ...points ) => points.flatMap( p => out( ...p ).map( v => Math.round( v * 10 ) ) );
const AVENUES = [ - 120, 0, 120 ], STREETS = [ - 120, - 60, 0, 60, 120 ], WALL = 4.5;
function town( region = 'nyc' ) {

	const roads = [], names = { streets: [ '6th Avenue', '7th Avenue', 'Broadway', 'West 44th Street', 'West 45th Street', 'West 46th Street', 'West 47th Street', 'West 48th Street' ], of: [], subway: [ '49th Street' ] };
	const run = ( a, b, width, kind, name ) => { roads.push( [ dm( a, b ), width, kind ] ); names.of.push( name ); };
	AVENUES.forEach( ( x, i ) => { for ( let y = - 180; y < 180; y += 60 ) run( [ x, y ], [ x, y + 60 ], 16, 'major', i + 1 ); } );
	STREETS.forEach( ( y, i ) => { for ( let x = - 240; x < 240; x += 120 ) run( [ x, y ], [ x + 120, y ], 9, 'minor', i + 4 ); } );
	// (A footpath along a sidewalk, as the map has them: nothing keeps off it.)
	roads.push( [ dm( [ - 10, - 180 ], [ - 10, 180 ] ), 2, 'path' ] ); names.of.push( 0 );
	const footprints = [];
	for ( const x of [ - 180, - 60, 60, 180 ] ) for ( const y of [ - 150, - 90, - 30, 30, 90, 150 ] ) {

		const w = 60 - 8 - WALL, h = 30 - 4.5 - WALL;
		// (One block's two buildings, side by side.)
		for ( const [ from, to ] of x === - 60 && y === - 30 ? [ [ - w, 10 ], [ 10, w ] ] : [ [ - w, w ] ] ) footprints.push( { p: [ [ from, - h ], [ to, - h ], [ to, h ], [ from, h ] ].map( ( [ a, b ] ) => { const [ e, n ] = out( x + a, y + b ); return { x: e, y: n }; } ), foot: 0, top: 30 } );

	}

	// (The avenues all run one way.)
	const lanes = Object.fromEntries( roads.filter( road => road[ 1 ] === 16 ).map( ( [ line ] ) => [ line.slice( 0, 4 ).join(), [ 0, 0, 0, 16 ] ] ) );
	return { city: { region, origin: [ 40.758, - 73.98 ], size: [ 420, 420 ], roads, lanes, props: { stop: dm( [ 9, 20 ] ), signal: [], lamp: [] }, trees: [], under: { stairs: [] }, street: {
		sheds: dm( [ - 60, 30 ], [ 60, - 30 ], [ - 90, - 30 ] ), shelters: dm( [ 9.5, 35 ] ), links: dm( [ 9, 25 ], [ - 9.2, 75 ] ), stands: dm( [ 9, 95 ] ), racks: dm( [ 30, 5 ], [ 32, 5 ], [ 40, - 5.2 ] ),
		hydrants: dm( [ 9, 45 ] ), benches: dm( [ - 9, 100 ] ), subway: dm( [ 6, 66 ] ), names, plazas: [],
	} }, footprints };

}

function planned( region ) {

	const { city, footprints } = town( region ), net = buildNet( city, [] ), at = () => 0;
	const field = streetField( city.roads.map( r => r[ 2 ] === 'path' ? [ [], 0, 'path' ] : r ), at ), road = roadGrid( { roads: city.roads.filter( r => r[ 2 ] !== 'path' ) } ), built = buildingTest( footprints );
	const stood = []; for ( let i = 0; i < 2; i += 2 ) stood.push( [ city.street.hydrants[ i ] / 10, city.street.hydrants[ i + 1 ] / 10, 0.7 ] );
	return { city, footprints, net, field, road, built, stood, plan: whole( planKerb( city, { net, field, road, built, stood, sizes: { BAY, DEPTHS, CORNER, WELL }, rings: footprints.map( f => f.p.map( v => [ v.x, v.y ] ) ) } ) ) };

}

const sort = kind => kind.replace( /:.*|\d.*$/, '' );
// The four corners of what a thing covers, as it stands, a little in from its edges; and those of its middle line.
function covers( { kind, e, n, heading, wide = 1, deep = 1 }, slack = 0.08 ) {

	const shape = shapeOf( kind );
	if ( ! shape.boundingBox ) shape.computeBoundingBox();
	const { min, max } = shape.boundingBox, spots = [];
	for ( const x of [ min.x * wide + slack, 0, max.x * wide - slack ] ) for ( const z of [ min.z * deep + slack, ( min.z + max.z ) / 2 * deep, max.z * deep - slack ] ) spots.push( [ e - Math.cos( heading ) * x + Math.sin( heading ) * z, n + Math.sin( heading ) * x + Math.cos( heading ) * z ] );
	return spots;

}

test( 'everything stands on the sidewalk: not in the road, not through a wall', () => {

	const { plan, road, built } = planned( 'nyc' ), count = {};
	for ( const thing of plan.things ) {

		const name = sort( thing.kind );
		count[ name ] = ( count[ name ] ?? 0 ) + 1;
		if ( thing.on === 'road' ) { assert.ok( road( thing.e, thing.n, 0 ), 'a chimney\'s in the street' ); continue; }
		// (What hangs up high may lean out over the kerb, and a shed's parapet over the wall's foot.)
		if ( /^(blade|station|post)$/.test( name ) ) { assert.ok( ! road( thing.e, thing.n, 0 ) && ! built( thing.e, thing.n ), name ); continue; }
		for ( const [ e, n ] of covers( thing, name.startsWith( 'shed' ) ? 0.3 : 0.12 ) ) {

			assert.ok( ! road( e, n, 0 ), `${ thing.kind } in the road at ${ e.toFixed( 1 ) }, ${ n.toFixed( 1 ) }` );
			assert.ok( ! built( e, n ), `${ thing.kind } in a wall at ${ e.toFixed( 1 ) }, ${ n.toFixed( 1 ) }` );

		}

	}

	for ( const name of [ 'shed', 'shedend', 'shedcorner', 'iron', 'station', 'stand', 'stop', 'kiosk', 'rack', 'basket', 'muni' ] ) assert.ok( name === 'rack' ? count.rack || count.rackbike || count.rackbikes : name === 'iron' ? count.iron || count.steel : count[ name ], `${ name }: ${ JSON.stringify( count ) }` );

} );

test( 'the city\'s own lists are gone by, and nothing\'s put on anything else', () => {

	const { plan, stood } = planned( 'nyc' ), of = name => plan.things.filter( t => sort( t.kind ) === name );
	assert.equal( of( 'stand' ).length, 1 );
	assert.equal( of( 'stop' ).length, 1 );
	assert.equal( of( 'kiosk' ).length, 2 );
	assert.equal( of( 'citybench' ).length, 1 );
	assert.equal( plan.things.filter( t => /^rack/.test( t.kind ) ).length, 3 );
	const [ e, n ] = out( 9, 25 );
	assert.ok( of( 'kiosk' ).some( t => Math.hypot( t.e - e, t.n - n ) < 4.5 ) );
	const solid = plan.things.filter( t => t.r );
	for ( const [ i, a ] of solid.entries() ) {

		for ( const [ x, y, r ] of stood ) assert.ok( Math.hypot( a.e - x, a.n - y ) > r + a.r - 0.01, `${ a.kind } on a hydrant` );
		for ( const b of solid.slice( i + 1 ) ) assert.ok( Math.hypot( a.e - b.e, a.n - b.n ) > a.r + b.r - 0.01, `${ a.kind } on ${ b.kind }` );

	}

} );

test( 'a shed goes along every street its building has, whole round its corners, and closed off at its ends', () => {

	const { plan } = planned( 'nyc' ), bays = plan.things.filter( t => /^shed\d/.test( t.kind ) ), corners = plan.things.filter( t => t.kind === 'shedcorner' );
	// (Two of the buildings have a block each: four streets, four corners, no ends. The third's is the end of a row: three, two and two.)
	assert.equal( corners.length, 10 );
	assert.equal( plan.things.filter( t => t.kind.startsWith( 'shedend' ) ).length, 2 );
	const long = bays.reduce( ( sum, t ) => sum + t.wide * BAY, 0 );
	assert.ok( Math.abs( long - 2 * 2 * ( 95 + 42 ) - ( 57.5 * 2 + 42 ) ) < 2, `${ long } m of sheds` );
	// (None over a landmark's front.)
	const { city, footprints } = town( 'nyc' ), one = planKerb( { ...city, landmarks: [ { at: out( - 60, 42 ) } ] }, { net: buildNet( city, [] ), field: streetField( city.roads.map( r => ( r[ 2 ] === 'path' ? [ [], 0, 'path' ] : r ) ), () => 0 ), road: roadGrid( { roads: city.roads.filter( r => r[ 2 ] !== 'path' ) } ), built: buildingTest( footprints ), sizes: { BAY, DEPTHS, CORNER, WELL }, rings: footprints.map( f => f.p.map( v => [ v.x, v.y ] ) ) } );
	const left = whole( one ).things.filter( t => /^shed\d/.test( t.kind ) ).length;
	assert.ok( left > bays.length * 0.5 && left < bays.length * 0.8, `${ left } of ${ bays.length } bays` );

} );

test( 'subway stairs are at the corners by the station, with its name on, and open towards the crossing', () => {

	const { plan } = planned( 'nyc' ), [ e, n ] = out( 0, 60 );
	assert.ok( plan.wells.length >= 2 && plan.wells.length <= 6, `${ plan.wells.length } stairs` );
	for ( const well of plan.wells ) {

		const far = Math.hypot( well.e - e, well.n - n );
		assert.ok( far < 100, `${ far } m off` );
		assert.ok( plan.things.some( t => t.kind.startsWith( 'station:' ) && t.kind.endsWith( ':49 St' ) && t.e === well.e && t.n === well.n ) );

	}

} );

test( 'names are as the signs have them, and each street keeps its own', () => {

	for ( const [ long, short ] of [ [ 'West 46th Street', 'W 46 St' ], [ '7th Avenue', '7 Av' ], [ 'Avenue of the Americas', '6 Av' ], [ 'Saint Marks Place', 'St Marks Pl' ], [ 'Broadway', 'Broadway' ], [ '68th Street–Hunter College', '68 St-Hunter College' ], [ undefined, '' ] ] ) assert.equal( signName( long ), short );
	const { city, net } = planned( 'nyc' ), names = streetNames( city );
	for ( const junction of net.junctions ) for ( const { edge } of junction.approaches ) assert.equal( names( edge.road ).endsWith( 'St' ), edge.width < 12 );
	assert.equal( streetNames( { street: {} } )( 3 ), '' );
	const middle = net.junctions.find( j => Math.hypot( j.e, j.n ) < 2 );
	assert.equal( cornersOf( middle ).length, 4 );

} );

test( 'none of it anywhere else, and none where the lists are missing', () => {

	assert.equal( hasKerb( {} ), false );
	for ( const region of [ 'us', 'uk', 'jp', 'vancouver' ] ) {

		assert.equal( hasKerb( { region } ), false );
		assert.deepEqual( kerbKinds( { region } ), {} );
		const { city, net, footprints, road, built } = planned( region );
		assert.ok( buildKerb( city, () => 0, { footprints, net, built, roadsNear: road } ) === null );

	}

	const { city, net, footprints, field, road, built } = planned( 'nyc' );
	delete city.street;
	const plan = whole( planKerb( city, { net, field, road, built, rings: [], sizes: { BAY, DEPTHS, CORNER, WELL } } ) );
	assert.ok( plan.things.length && plan.things.every( t => ! /shed|iron|steel|kiosk|stop|stand\d|rack|citybench/.test( t.kind ) ) );
	assert.ok( buildKerb( city, () => 0, { footprints, net, built, roadsNear: road } ).group );
	assert.deepEqual( Object.keys( KERBS ).filter( region => KERBS[ region ].whole ), [ 'nyc', 'boroughs' ] );

} );

test( 'Paris has its own, among the plain ones', () => {

	const { city, net, footprints, field, road, built } = planned( 'paris' );
	assert.equal( hasKerb( city ), false );
	assert.deepEqual( kerbKinds( city ), {} );
	city.street = { subway: city.street.subway, fountains: dm( [ 9, 45 ], [ 40, 20 ] ), names: { subway: [ 'Châtelet – Les Halles' ] } };
	const { things, wells } = whole( planKerb( city, { net, field, road, built, stood: [ [ ...out( 9, 45 ), 0.7 ] ], sizes: { BAY, DEPTHS, CORNER, WELL }, rings: [] } ) ), count = {};
	for ( const { kind, e, n } of things ) {

		const name = sort( kind );
		count[ name ] = ( count[ name ] ?? 0 ) + 1;
		assert.ok( ! road( e, n, 0 ) && ! built( e, n, null, 0 ), `${ kind } on a road or in a wall` );
		assert.ok( shapeOf( kind ), kind );

	}

	assert.ok( ( count.guimard ?? 0 ) + ( count.dervaux ?? 0 ) === wells.length && wells.length > 1 && count.metro === wells.length, JSON.stringify( count ) );
	for ( const name of [ 'potelets', 'poubelle', 'davioud' ] ) assert.ok( count[ name ] > 3, `${ name }: ${ JSON.stringify( count ) }` );
	assert.ok( ! things.some( t => /shed|iron|steel|signal|walk|hand|basket|bags/.test( t.kind ) ) );
	assert.ok( buildKerb( city, () => 0, { footprints, net, built, roadsNear: road } ).group );

} );

test( 'each street tree grows out of its earth, along its kerb, clear of what stands by it, and some are planted and fenced', () => {

	const { city, footprints, net, field, road, built } = planned( 'nyc' );
	// (Both sides of an avenue, every 8 m, 0.9 m in from its kerb; one hard by a hydrant, one out in the road.)
	const trees = [ - 8.9, 8.9 ].flatMap( x => Array.from( { length: 40 }, ( _, i ) => out( x, i * 8 - 158 ) ) ), hydrant = out( 8.9, 2 + 0.85 );
	const { things } = whole( planKerb( city, { net, field, road, built, stood: [ [ ...hydrant, 0.35 ] ], trees: [ ...trees, out( 0, 10 ) ], sizes: { BAY, DEPTHS, CORNER, WELL }, rings: [] } ) );
	const beds = things.filter( thing => /^tree(bed|blocks|bloom)/.test( thing.kind ) ), fences = things.filter( thing => /^treefence/.test( thing.kind ) );
	assert.ok( beds.length > 40 && beds.length <= trees.length, `${ beds.length } beds` );
	assert.ok( beds.some( bed => /bloom/.test( bed.kind ) ) && beds.some( bed => ! /bloom/.test( bed.kind ) ) );
	for ( const { kind, e, n, heading } of beds ) {

		assert.ok( KIT[ kind ] && KIT[ `${ kind }-far` ], kind );
		const near = trees.find( tree => Math.hypot( tree[ 0 ] - e, tree[ 1 ] - n ) < 0.01 );
		assert.ok( near, 'round a tree' );
		// (Its front to the road: the avenue's middle is that way.)
		const west = trees.indexOf( near ) < 40, [ x, y ] = out( west ? 1 : - 1, 0 );
		assert.ok( Math.sin( heading ) * x + Math.cos( heading ) * y > 0.99 );

	}

	for ( const fence of fences ) assert.ok( KIT[ fence.kind ] && beds.some( bed => bed.e === fence.e && bed.n === fence.n && bed.wide === fence.wide ), 'round a bed' );
	assert.ok( fences.length && ! beds.some( ( { e, n } ) => Math.hypot( e - hydrant[ 0 ], n - hydrant[ 1 ] ) < 0.9 && beds.find( bed => bed.e === e && bed.n === n ).wide === 1 ) );
	assert.equal( whole( planKerb( town( 'paris' ).city, { net, field, road, built, trees, sizes: { BAY, DEPTHS, CORNER, WELL }, rings: [] } ) ).things.filter( thing => /^treeb/.test( thing.kind ) ).length, 0 );

} );

test( 'its shapes are sound and light', () => {

	let all = 0;
	for ( const name of [ ...Object.keys( KIT ), 'signalleft', 'station:0:Times Sq-42 St', 'station:1:Times Sq-42 St', 'blade:7 Av', 'metro:0:Châtelet', 'metro:1:Opéra' ] ) {

		const { position, normal, color, pic } = shapeOf( name ).attributes, triangles = position.count / 3;
		all += triangles;
		assert.ok( Number.isInteger( triangles ) && triangles > 0 && triangles < 1300, `${ name }: ${ triangles }` );
		for ( const a of [ normal, color, pic ] ) assert.equal( a.count, position.count, name );
		assert.ok( position.array.every( Number.isFinite ), name );
		// (A point with no way up is a black square on the screen once the glow's gone over it.)
		for ( let i = 0; i < normal.array.length; i += 4 ) assert.ok( Math.hypot( normal.array[ i ], normal.array[ i + 1 ], normal.array[ i + 2 ] ) > 60, `${ name }: a point with no way up` );
		if ( KIT[ `${ name }-far` ] ) assert.ok( shapeOf( `${ name }-far` ).attributes.position.count < position.count, `${ name }-far is no plainer` );

	}

	// (Every city's together, so it grows with each new one; a place draws only its own city's.)
	assert.ok( all < 155000, `${ all } triangles in all` );
	// (The lamps signals.js lights are where the model's are: in front of its heads, on its arm.)
	const box = shapeOf( 'signal' ); box.computeBoundingBox();
	for ( const along of SIGNAL.heads ) assert.ok( along < box.boundingBox.max.x && along > 2 );

} );

test( 'an avenue has lights both sides, their arms over it and their lamps where the shape has them', () => {

	const { net, road, built } = planned( 'nyc' );
	for ( const junction of net.junctions ) junction.control = 'signal';
	const posts = net.junctions.flatMap( junction => junction.approaches.map( approach => ( { e: approach.node.e, n: approach.node.n, ue: Math.sin( approach.heading ), un: Math.cos( approach.heading ), half: approach.edge.width / 2, cross: junction.width / 2, back: 8, approach } ) ) );
	const spots = signalSpots( { posts }, { roadsNear: road, built, twin: KERBS.nyc.twin } ), left = spots.filter( s => s.left );
	assert.ok( left.length > 8 && left.every( s => s.approach.edge.width === 16 ), `${ left.length } on the left` );
	assert.equal( signalSpots( { posts }, { roadsNear: road, built } ).filter( s => s.left ).length, 0 );
	for ( const { e, n, heading, left } of spots ) {

		const m = new Matrix4().makeRotationY( Math.PI + heading ).setPosition( - e, 0, n );
		assert.ok( ! road( e, n, 0 ) );
		for ( const along of SIGNAL.heads ) { const at = new Vector3( left ? - along : along, 5, SIGNAL.front ).applyMatrix4( m ); assert.ok( road( - at.x, at.z, 0 ), 'over the street' ); }

	}

} );

test( 'Europe has its lights on low posts at the kerb, where the traffic stops', () => {

	const paris = { region: 'paris', origin: [ 48.86, 2.34 ] };
	assert.deepEqual( [ paris, { origin: [ 41.39, 2.17 ] }, { origin: [ 49.28, - 123.12 ] }, { origin: [ 35.66, 139.7 ] }, {} ].map( kerbside ), [ true, true, false, false, false ] );
	assert.deepEqual( Object.keys( kerbKinds( paris ) ), [ 'signal', 'signalleft' ] );
	const shape = kerbKinds( paris ).signal[ 0 ].geometry; shape.computeBoundingBox();
	const { min, max } = shape.boundingBox;
	assert.ok( max.y < 3.7 && max.x < 0.4 && min.x > - 0.4, 'a post, no arm' );
	// (Its lamps, as signals.js lights them, just in front of its heads: two of them, one at a driver's eyes.)
	const { lamps } = lampsOf( paris, false );
	assert.equal( lamps.length, 2 );
	for ( const [ x, out, tall ] of lamps ) assert.ok( Math.abs( x ) < 0.1 && out < 0 && tall.red > tall.amber && tall.amber > tall.green && tall.red < max.y && tall.green > 1 );
	const { net, road, built } = planned( 'nyc' );
	for ( const junction of net.junctions ) junction.control = 'signal';
	const posts = net.junctions.flatMap( junction => junction.approaches.map( approach => ( { e: approach.node.e, n: approach.node.n, ue: Math.sin( approach.heading ), un: Math.cos( approach.heading ), half: approach.edge.width / 2, cross: 8, back: 10, approach } ) ) );
	const spots = signalSpots( { posts }, { roadsNear: road, built, low: true } );
	assert.ok( spots.length > 20 );
	let before = 0;
	for ( const { e, n, approach } of spots ) { const { node, heading } = approach; before += ( e - node.e ) * Math.sin( heading ) + ( n - node.n ) * Math.cos( heading ) < 0; assert.ok( ! road( e, n, 0 ) ); }
	assert.ok( before > spots.length * 0.9, `${ before } of ${ spots.length } before the junction` );

} );

test( 'nothing stands on a strip between two streets that\'s laid as roadway', () => {

	// (Two streets 8 m wide, 1 m apart: between them, beside them, and where the strip's wide enough for a sidewalk.)
	const road = ( e, n, margin = 0.3 ) => Math.abs( e ) < 4 + margin || Math.abs( e - ( n > 50 ? 12 : 9 ) ) < 4 + margin, walk = ( e, n ) => ! road( e, n, 0 ) && ( n > 50 || e < 0 || e > 9 );
	const stranded = strandedTest( road, walk );
	assert.ok( stranded( 4.5, 0 ) );
	for ( const [ e, n ] of [ [ - 5, 0 ], [ 14, 0 ], [ 6, 80 ], [ - 40, 0 ] ] ) assert.ok( ! stranded( e, n ), `${ e }, ${ n }` );
	assert.ok( ! strandedTest( road, null )( 4.5, 0 ) );

} );

test( 'people walk round what\'s in their way', () => {

	const { city, net, footprints, road, built } = planned( 'nyc' ), kerb = buildKerb( city, () => 0, { footprints, net, built, roadsNear: road } );
	const through = past => {

		let seed = 11, times = 0;
		const strollers = createStrollers( net, 120, 120, ( e, n ) => built( e, n ) || road( e, n ), () => ( seed = seed * 16807 % 2147483647 ) / 2147483647, 4, { past } );
		const solid = kerb.plan.things.filter( t => /^(kiosk|stand|stop|iron|steel|halal|hotdogs|sausages)/.test( t.kind ) );
		for ( let k = 0; k < 900; k ++ ) {

			strollers.update( 1 / 15, { east: 0, north: 0 }, [], k / 15, null );
			for ( const w of strollers.folk ) if ( w.on && w.mode === 'walk' ) for ( const t of solid ) {

				const { min, max } = shapeOf( t.kind ).boundingBox ?? ( shapeOf( t.kind ).computeBoundingBox(), shapeOf( t.kind ).boundingBox ), de = w.e - t.e, dn = w.n - t.n;
				const x = - Math.cos( t.heading ) * de + Math.sin( t.heading ) * dn, z = Math.sin( t.heading ) * de + Math.cos( t.heading ) * dn;
				if ( x > min.x && x < max.x && z > min.z && z < max.z ) times ++;

			}

		}

		return times;

	};

	const before = through( null ), after = through( kerb.past );
	assert.ok( before > 200, `${ before } through things without it` );
	assert.ok( after < before * 0.04, `${ after } of ${ before } still go through` );

} );

test( 'built, everything can be knocked over, shows only near, and the lights on the corners go by the traffic\'s', () => {

	const { city, net, footprints, road, built } = planned( 'nyc' ), at = ( e, n ) => e * 0.01;
	const group = new Group(), smash = startSmash( group, at );
	const spots = signalSpots( net, { roadsNear: road, built, twin: KERBS.nyc.twin } ), mesh = new InstancedMesh( shapeOf( 'signal' ), null, Math.max( 1, spots.length ) );
	const signals = spots.map( ( { e, n, heading, approach }, i ) => { const matrix = new Matrix4().makeRotationY( Math.PI + heading ).setPosition( - e, at( e, n ), n ); mesh.setMatrixAt( i, matrix ); return { matrix, mesh, i, approach }; } );
	const added = []; smash.kept = added;
	const kerb = buildKerb( city, at, { footprints, net, built, roadsNear: road, signals } );
	smash.kept = null;
	assert.ok( added.length > 100 );
	for ( const item of added ) assert.ok( SMASH[ item.name ], item.name );
	const batch = kerb.group.getObjectByName( 'new-york-kerb' ), seen = () => { let n = 0; for ( let i = 0; i < batch.instanceCount; i ++ ) if ( batch.getVisibleAt( i ) ) n ++; return n; };
	kerb.update( new Vector3( 0, 2, 0 ) );
	// (Once nothing of it was drawn: the city's big meshes are cut into squares, and this one was taken for one of them.)
	assert.ok( batch.geometry.attributes.position.count > 20000 );
	const whole = new Group(); whole.add( kerb.group ); tileCity( whole ); openUp( whole, [ { e: 0, n: 0 } ] );
	assert.equal( batch.parent === kerb.group && kerb.group.getObjectByName( 'new-york-kerb' ) === batch && ! batch.userData.opened, true, 'left whole' );
	const near = seen();
	assert.ok( near > 100, `${ near } shown of ${ batch.instanceCount }` );
	const one = added.find( item => item.name === 'ny-shed' && Math.hypot( item.e, item.n ) < 50 );
	one.hide( true ); assert.equal( seen(), near - 1 );
	one.hide( false ); assert.equal( seen(), near );
	const piece = one.make();
	assert.ok( piece.geometry.attributes.position && piece.matrix.isMatrix4 );
	kerb.update( new Vector3( 5000, 2, 5000 ) );
	assert.equal( seen(), 0 );
	assert.equal( kerb.group.children.length <= 3, true, 'three draws at the most' );
	kerb.dispose(); smash.dispose();

} );

test( 'the holiday markets are up in their weeks alone, every stall apart from the next and of a shape there is', () => {

	const eve = new Date( 2026, 11, 24 ), summer = new Date( 2026, 6, 4 );
	for ( const market of MARKETS ) {

		assert.equal( marketSpots( market, market.at, summer ).length, 0, `${ market.id } in July` );
		const spots = marketSpots( market, market.at, eve );
		assert.ok( spots.length >= 20 && spots.length <= 160, `${ market.id }: ${ spots.length }` );
		for ( const [ i, s ] of spots.entries() ) {

			assert.ok( KIT[ s.kind ] && KIT[ `${ s.kind }-far` ], s.kind );
			assert.ok( SMASH[ `ny-${ s.kind.replace( /\d+$/, '' ) }` ], `${ s.kind } can be knocked over` );
			for ( const t of spots.slice( i + 1 ) ) assert.ok( Math.hypot( s.e - t.e, s.n - t.n ) > s.r + t.r - 0.3, `${ market.id }: two on one spot` );

		}

		// (Laid out by the map wherever the place's own middle is, and only where there's room.)
		const away = marketSpots( market, [ market.at[ 0 ] - 0.001, market.at[ 1 ] ], eve )[ 0 ];
		assert.ok( Math.abs( away.n - spots[ 0 ].n - 111.2 ) < 0.1 && Math.abs( away.e - spots[ 0 ].e ) < 0.01 );
		const put = [], lay = clear => { put.length = 0; planMarkets( { origin: market.at, half: 400, now: eve }, { put: ( ...a ) => put.push( a ), clear, taken: { free: () => true } } ); return put.length; };
		assert.equal( lay( () => true ), spots.length );
		assert.equal( lay( () => false ), 0 );
		assert.equal( lay( e => e > 0 ), spots.filter( s => s.e > 0 ).length );

	}

} );

test( 'lit trees go right down the middle of the avenue at Christmas', () => {

	for ( const run of RUNS.filter( r => r.season ) ) {

		const eve = new Date( 2026, 11, 24 ), origin = run.along[ 1 ], spots = runSpots( run, origin, 480, eve );
		assert.equal( runSpots( run, origin, 480, new Date( 2026, 6, 4 ) ).length, 0 );
		assert.ok( spots.length > 60 && spots.length < 140, `${ spots.length }` );
		for ( let i = 1; i < spots.length; i ++ ) assert.ok( Math.abs( Math.hypot( spots[ i ].e - spots[ i - 1 ].e, spots[ i ].n - spots[ i - 1 ].n ) - run.every ) < 0.05 );
		// (The same trees whichever place they're seen from.)
		const [ lat, lon ] = [ origin[ 0 ] + 0.002, origin[ 1 ] ], other = runSpots( run, [ lat, lon ], 480, eve );
		assert.ok( other.filter( s => spots.some( t => Math.hypot( s.e - t.e, s.n + 0.002 * 111195 - t.n ) < 0.3 ) ).length > 50 );

	}

} );

test( 'the long tables stand in rows down both sides of their street, with room for a car between', () => {

	for ( const terrace of TERRACES ) {

		const origin = terrace.along[ 1 ], spots = terraceSpots( terrace, origin, 480 ), across = 111195 * Math.cos( origin[ 0 ] * Math.PI / 180 );
		const line = terrace.along.map( ( [ lat, lon ] ) => [ ( lon - origin[ 1 ] ) * across, ( lat - origin[ 0 ] ) * 111195 ] );
		const off = ( { e, n } ) => Math.min( ...line.slice( 1 ).map( ( [ e1, n1 ], i ) => { const [ e0, n0 ] = line[ i ], u = e1 - e0, v = n1 - n0, t = Math.min( 1, Math.max( 0, ( ( e - e0 ) * u + ( n - n0 ) * v ) / ( u * u + v * v ) ) ); return Math.hypot( e - e0 - u * t, n - n0 - v * t ); } ) );
		assert.ok( spots.length > 60 && spots.length < 120, `${ terrace.id }: ${ spots.length }` );
		assert.ok( spots.some( s => s.kind === 'taverntable' ) && spots.filter( s => /brolly/.test( s.kind ) ).length > spots.length / 4 );
		for ( const [ i, s ] of spots.entries() ) {

			assert.ok( KIT[ s.kind ] && KIT[ `${ s.kind }-far` ] && SMASH[ `ny-${ s.kind.replace( /\d+$/, '' ) }` ], s.kind );
			assert.ok( off( s ) > 2.4, `one ${ off( s ).toFixed( 2 ) } m from the middle` );
			for ( const t of spots.slice( i + 1 ) ) assert.ok( Math.hypot( s.e - t.e, s.n - t.n ) > 1.6, 'two on one spot' );

		}

		const put = [];
		planMarkets( { origin, half: 400 }, { put: ( ...a ) => put.push( a ), clear: () => false, taken: { free: () => true }, built: e => e > 0 } );
		assert.ok( put.length > 0 && put.length < spots.length && put.every( ( [ , e, , , , more ] ) => e < 0 && more.on === 'road' ), 'none in a wall' );

	}

} );

test( 'the United Nations\' flags stand in one long line, all year, every country\'s in its turn', () => {

	const run = RUNS.find( r => r.id === 'united-nations' ), origin = run.along[ 4 ], spots = runSpots( run, origin, 480, new Date( 2026, 6, 4 ) );
	assert.equal( run.kinds, FLAGS.length );
	assert.ok( spots.length > 170 && spots.length < 200, `${ spots.length }` );
	spots.forEach( ( { kind }, i ) => assert.equal( kind, `nationflag${ i % FLAGS.length }` ) );
	assert.equal( runSpots( run, origin, 480, new Date( 2026, 11, 24 ) ).length, spots.length );
	// (All the same way, as the wind has them; and by the alphabet.)
	assert.equal( new Set( spots.map( s => s.heading ) ).size, 1 );
	const names = FLAGS.map( ( [ name ] ) => name );
	assert.deepEqual( names, [ ...names ].sort( ( a, b ) => a.localeCompare( b, 'en' ) ) );
	for ( let i = 0; i < FLAGS.length; i ++ ) {

		const near = KIT[ `nationflag${ i }` ](), far = KIT[ `nationflag${ i }-far` ]();
		assert.ok( near.triangles < 260 && far.triangles < 80, `${ names[ i ] } ${ near.triangles } ${ far.triangles }` );

	}

} );

test( 'Dyker Heights has its houses lit at Christmas, and only then', () => {

	// Two rows of houses along 84th Street, 8 m wide and 12 deep, a garage behind one, a shed, and a tower.
	const origin = [ 40.6166, - 74.0149 ], across = 111194.93 * Math.cos( origin[ 0 ] * Math.PI / 180 ), [ [ la, lo ], [ lb, lp ] ] = LIT.streets[ 1 ];
	const a = [ ( lo - origin[ 1 ] ) * across, ( la - origin[ 0 ] ) * 111194.93 ], b = [ ( lp - origin[ 1 ] ) * across, ( lb - origin[ 0 ] ) * 111194.93 ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), u = [ ( b[ 0 ] - a[ 0 ] ) / long, ( b[ 1 ] - a[ 1 ] ) / long ], v = [ - u[ 1 ], u[ 0 ] ];
	const at = ( s, d ) => [ a[ 0 ] + u[ 0 ] * s + v[ 0 ] * d, a[ 1 ] + u[ 1 ] * s + v[ 1 ] * d ], house = ( s, side, top = 80, d0 = 17, d1 = 29, roof = [ 'gabled', 30 ] ) => [ [ [ s, d0 ], [ s + 8, d0 ], [ s + 8, d1 ], [ s, d1 ] ].flatMap( ( [ x, d ] ) => at( x, d * side ).map( q => Math.round( q * 10 ) ) ), 0, top, '#a4573f', 1, roof ];
	const buildings = [];
	for ( let s = 20; s < 430; s += 10 ) for ( const side of [ - 1, 1 ] ) buildings.push( house( s, side ) );
	buildings.push( house( 220, 1, 260 ), house( 300, 1, 30, 36, 41, 0 ) );
	const eve = new Date( 2026, 11, 24 ), city = { buildings, origin }, houses = litHouses( city, eve );
	assert.equal( litHouses( city, new Date( 2026, 6, 4 ) ).length, 0 );
	assert.equal( litHouses( { buildings, origin: [ 40.75, - 73.98 ] }, eve ).length, 0 );
	assert.ok( houses.length > 45 && houses.length < 80, `${ houses.length } of 82` );
	assert.ok( new Set( houses.map( h => h.theme ) ).size === THEMES.length );
	const kinds = new Set();
	for ( const house of houses ) {

		const { out, gap, fronts, eave, e, n } = house;
		assert.ok( Math.abs( gap - 17 ) < 0.2 && Math.abs( eave - 5 ) < 0.01 && fronts.length === 1 );
		// (Its front looks at the street, and runs left to right for who looks at it.)
		const [ ae, an, be, bn ] = fronts[ 0 ], mid = [ ( ae + be ) / 2, ( an + bn ) / 2 ];
		assert.ok( ( mid[ 0 ] - e ) * out[ 0 ] + ( mid[ 1 ] - n ) * out[ 1 ] > 5 );
		assert.ok( ( be - ae ) * - out[ 1 ] + ( bn - an ) * out[ 0 ] > 7, 'left to right' );
		for ( const { kind, e: x, n: y, heading, r } of yardThings( house ) ) {

			kinds.add( kind );
			const d = ( x - mid[ 0 ] ) * out[ 0 ] + ( y - mid[ 1 ] ) * out[ 1 ], s = ( ( x - mid[ 0 ] ) * ( be - ae ) + ( y - mid[ 1 ] ) * ( bn - an ) ) / 8;
			assert.ok( d - r >= 0 && d + r < gap - YARD + 0.6, `${ kind } ${ d }` );
			assert.ok( Math.abs( s ) < 4.1, `${ kind } ${ s }` );
			assert.ok( Math.sin( heading ) * out[ 0 ] + Math.cos( heading ) * out[ 1 ] > 0.7, `${ kind } looks at the street` );
			assert.ok( KIT[ kind ] && KIT[ `${ kind }-far` ], kind );

		}

		let count = 0;
		bulbsOf( house, ( x, y, up, hex, size ) => { count ++; assert.ok( Number.isFinite( x + y ) && up > 0.3 && up < eave + 0.6 && hex > 0 && size < 0.1 ); } );
		assert.ok( count > 60 && count < 420, `${ count } bulbs` );

	}

	assert.ok( kinds.size > 12, [ ...kinds ].join( ' ' ) );

} );
