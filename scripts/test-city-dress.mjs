// The squares past a built place's first, dressed as it is (src/drive-app/city/dress.js): what's
// particular to them. Run: npm run test:city-dress
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';

// (Pictures and the like, which Vite serves: only their address is asked for here.)
registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
const { Group } = await import( 'three' );
const { rideIn } = await import( '../src/drive-app/city/dress.js' );
const { smashing, smashWith, startSmash } = await import( '../src/drive-app/city/smash.js' );
const { cityLights } = await import( '../src/drive-app/city/lighting.js' );
const { kerbKit } = await import( '../src/drive-app/city/kerb-kit.js' );
const { SMASH } = await import( '../src/drive-app/city/smash.js' );
const { furnish } = await import( '../src/drive-app/city/street-things.js' );
const { buildNet } = await import( '../src/drive-app/city/roadnet.js' );
const { roadGrid } = await import( '../src/drive-app/city/build.js' );
const NONE = Object.fromEntries( [ 'lots', 'parkades', 'rooftops', 'piers', 'pier_lines', 'industrial', 'cranes', 'silos', 'rails', 'boxes', 'sites', 'helipads', 'airgates', 'pitches', 'gardens', 'playgrounds', 'entrances' ].map( key => [ key, [] ] ) );

const thing = ( e, n, name = 'bin' ) => ( { e, n, y: 0, name, hide() {}, make: () => null } );

test( 'a square sees the ride in its own metres, and what it does to it is done to the ride', () => {

	const driver = { east: 1700, north: - 20, speed: 12, heading: 90, length: 4.6, active: true };
	const ride = rideIn( driver, 1500, - 100 );
	assert.deepEqual( [ ride.east, ride.north, ride.length ], [ 200, 80, 4.6 ] );
	ride.speed = 3;
	ride.east = 190;
	assert.deepEqual( [ driver.speed, driver.east ], [ 3, 1690 ] );
	// (What the Workshop's put on its front counts out there too.)
	driver.power = { loss: 0.1 };
	assert.equal( ride.power, driver.power );

} );

test( "a square's things to hit are its own, not the first square's", () => {

	const core = startSmash( new Group(), () => 0 );
	let outer;
	smashWith( null, () => { outer = startSmash( new Group(), () => 0 ); } );
	assert.equal( smashing(), core );
	smashWith( outer, () => smashing().add( thing( 5, 5 ) ) );
	assert.deepEqual( [ core.count, outer.count, smashing() === core ], [ 0, 1, true ] );
	assert.throws( () => smashWith( outer, () => { throw new Error( 'broken' ); } ) );
	assert.equal( smashing(), core );

} );

test( "what's put away again can't be hit, and what stays can", () => {

	const smash = startSmash( new Group(), () => 0 );
	smash.add( thing( 1, 1 ) );
	smash.kept = [];
	smash.add( thing( 2, 2, 'newsbox' ) );
	smash.add( thing( 40, 2, 'newsbox' ) );
	const near = smash.kept;
	smash.kept = null;
	smash.forget( near );
	assert.deepEqual( smash.near( 0, 0, 100 ).map( item => item.name ), [ 'bin' ] );
	assert.equal( smash.count, 1 );

} );

test( "a square's lamps join the city's lights and leave them", () => {

	const lamp = ( e, n ) => ( { e, n, heading: 0 } );
	const lights = cityLights( { lamps: [ lamp( 0, 0 ) ], shops: [], at: () => 0 } );
	const joined = lights.join( { lamps: [ lamp( 10, 0 ), lamp( 20, 0 ) ], at: () => 0, dx: 1500, dy: 0 } );
	assert.equal( lights.glowing.length, 2 );
	// (Its glows are in the square's own metres: they stand in its group.)
	assert.ok( Math.abs( joined.heads.geometry.attributes.position.getX( 0 ) ) < 20 );
	joined.leave();
	assert.deepEqual( lights.glowing, [ lights.heads ] );

} );

test( "each of the kerb's things stands on the ground, can be hit, and is light enough to have many of", () => {

	for ( const [ name, g ] of Object.entries( kerbKit() ) ) {

		assert.ok( g?.attributes.position && g.attributes.color && g.attributes.leaf, name );
		assert.ok( SMASH[ name ]?.[ 0 ], name );
		g.computeBoundingBox();
		const { min, max } = g.boundingBox;
		assert.ok( Math.abs( min.y ) < 0.03 && max.y < 4.2, `${ name } ${ min.y } to ${ max.y }` );
		assert.ok( g.attributes.position.count / 3 < 1300, `${ name }: ${ g.attributes.position.count / 3 } triangles` );
		for ( const v of g.attributes.position.array ) assert.ok( Number.isFinite( v ), name );

	}

} );

test( "a country's streets get its own things, off the road and out of the buildings", () => {

	// A small town of blocks 80 m apart, shops along every street.
	const roads = [];
	for ( let k = - 4; k <= 4; k ++ ) for ( let i = - 4; i < 4; i ++ ) roads.push( [ [ i * 800, k * 800, i * 800 + 800, k * 800 ], 10, 'major' ], [ [ k * 800, i * 800, k * 800, i * 800 + 800 ], 10, 'major' ] );
	const fronts = [];
	for ( let e = - 300; e <= 300; e += 10 ) for ( let n = - 300; n <= 300; n += 20 ) fronts.push( { at: [ e, n ], out: [ 0, 1 ], right: [ 1, 0 ], width: 6, room: 'goods', kind: 'shop', door: 3, shut: true } );
	const block = v => { const m = ( v % 80 + 80 ) % 80; return m > 11 && m < 69; };
	const built = ( e, n ) => block( e ) && block( n );
	const town = ( region, extra = {} ) => {

		const city = { roads, props: { lamp: [ 90, 400 ] }, origin: [ 45, 0 ], ...extra }, placed = {}, road = roadGrid( { roads } );
		furnish( { city, built, net: buildNet( city, [] ), coats: [ 0xffffff ], fronts: { region, fronts }, put: ( name, e, n ) => {

			assert.ok( ! road( e, n, 0.1 ) && ! built( e, n ), `${ region } ${ name } at ${ e }, ${ n }` );
			placed[ name ] = ( placed[ name ] ?? 0 ) + 1;
			return true;

		} } );
		return placed;

	};

	const us = town( 'us' ), york = town( 'us', { region: 'nyc' } ), uk = town( 'uk' ), south = town( 'uk', { origin: [ - 34, 151 ] } ), fr = town( 'fr' ), jp = town( 'jp' );
	assert.ok( us.nameblades > 40 && us.newsstand && us.bikehoops && ! us.phonebox && ! us.adcolumn, JSON.stringify( us ) );
	// (New York's own things are new-york-kerb.js's: none of the plain ones twice.)
	assert.ok( york.planterbox && ! york.nameblades && ! york.newsbox && ! york.bin && ! york.bikehoops && ! york.newsstand && ! york.usmail && ! york.firehydrant, JSON.stringify( york ) );
	assert.ok( uk.phonebox && ! uk.nameblades && ! uk.newsstand, JSON.stringify( uk ) );
	assert.ok( ! south.phonebox && south.bikehoops, JSON.stringify( south ) );
	assert.ok( fr.adcolumn && fr.newsstand && ! fr.phonebox, JSON.stringify( fr ) );
	assert.ok( jp.rail && jp.bikehoops && ! jp.phonebox && ! jp.newsstand, JSON.stringify( jp ) );

} );

test( "a bike share station stands along the kerb with all of it off the street, or not at all", async () => {

	const { kerbStand, buildModels } = await import( '../src/drive-app/city/models.js' );
	const { buildFeatures } = await import( '../src/drive-app/city/features.js' );
	const { roadIndex } = await import( '../src/drive-app/city/build.js' );
	const { BoxGeometry, Matrix4, Vector3 } = await import( 'three' );
	// A street running north, 10 m wide, and a wall 4 m from its kerb (or only 2).
	const station = { width: 9, length: 2.22 }, along = out => [ 5 + out, 50, 0 ];
	assert.deepEqual( kerbStand( station, along, e => e < 5 || e > 9 ), [ 5 + 1.11 + 0.35, 50 ] );
	assert.equal( kerbStand( station, along, e => e < 5 || e > 7 ), null );
	// (A street across its end.)
	assert.equal( kerbStand( station, along, ( e, n ) => e < 5 || n > 53 ), null );

	// Set out for real, down long streets every which way: every corner of every one.
	const at = () => 0, roads = [ 0, 0.4, 0.8, 1.6, 2.5 ].map( ( a, k ) => [ [ k * 6000, 0, k * 6000 + Math.sin( a ) * 5000, Math.cos( a ) * 5000 ].map( Math.round ), 12, 'major' ] );
	const city = { roads }, road = roadGrid( city ), sizes = { bikeshare: [ 9, 2.22 ], bikerack: [ 3.8, 0.93 ], scooters: [ 3, 1.5 ], planter: [ 2.5, 1.26 ], picnic: [ 3.5, 1.6 ], cart: [ 2.15, 1.5 ], transformer: [ 1.7, 2.2 ], meter: [ 0.35, 0.17 ] };
	const kinds = Object.fromEntries( Object.entries( sizes ).map( ( [ name, [ width, length ] ] ) => [ name, { geometry: new BoxGeometry( width, 1, length ), width, length, height: 1 } ] ) );
	const seen = {}, m = new Matrix4(), v = new Vector3();
	const check = ( group, names ) => group.traverse( o => {

		const name = o.isInstancedMesh && names( o );
		if ( ! name ) return;
		o.geometry.computeBoundingBox();
		const { min, max } = o.geometry.boundingBox;
		for ( let i = 0; i < o.count; i ++ ) {

			o.getMatrixAt( i, m );
			for ( const x of [ min.x, 0, max.x ] ) for ( const z of [ min.z, 0, max.z ] ) { v.set( x, 0, z ).applyMatrix4( m ); assert.ok( ! road( - v.x, v.z, 0 ), `${ name } on the road at ${ - v.x }, ${ v.z }` ); }
			seen[ name ] = ( seen[ name ] ?? 0 ) + 1;

		}

	} );
	const made = buildModels( { kinds, credits: [] }, NONE, at, [], { roadsNear: road, nearestRoad: roadIndex( city ), roads } );
	check( made.group, o => Object.keys( kinds ).find( name => kinds[ name ].geometry === o.geometry ) );
	for ( const name of Object.keys( kinds ) ) assert.ok( seen[ name ], `no ${ name }: ${ JSON.stringify( seen ) }` );
	// The mapped ones, at the very kerb.
	const points = []; for ( let n = 60; n < 460; n += 20 ) points.push( Math.round( 6.4 * 10 ), n * 10 );
	const mapped = buildFeatures( { points: { bikeshare: points, bikes: points } }, at, { built: () => false, walled: () => false, roadsNear: road, nearestRoad: roadIndex( city ), anyRoad: roadIndex( city ), kindAt: () => 'land' } );
	let many = 0;
	check( mapped.group, o => ( many += o.count, 'mapped' ) );
	assert.equal( seen.mapped, 40, `${ many }` );

} );

test( 'a bike share station is not stood where a tree or a lamp post comes up through it', async () => {

	const { kerbStand } = await import( '../src/drive-app/city/models.js' );
	const along = out => [ out, 0, 0 ], NOTHING = () => false;
	const by = posts => ( e, n, r ) => posts.filter( p => Math.hypot( p[ 0 ] - e, p[ 1 ] - n ) <= r );
	assert.ok( kerbStand( { width: 9, length: 2.2 }, along, NOTHING, by( [] ) ) );
	assert.equal( kerbStand( { width: 9, length: 2.2 }, along, NOTHING, by( [ [ 1.4, 3.3 ] ] ) ), null );
	assert.ok( kerbStand( { width: 9, length: 2.2 }, along, NOTHING, by( [ [ 1.4, 6 ], [ 4, 0 ] ] ) ) );

} );
