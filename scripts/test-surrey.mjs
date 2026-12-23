// npm run test:surrey: our own Surrey's data, streets and rules, read and looked up as the editor does,
// without a browser. (Made by scripts/vancouver/ with MAP_CITY=surrey, docs/surrey.md.)

import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { MAPS, frameOf, latLonOf, mapAt, tileOf } from '../src/vancouver/frame.js';
import { groundOf, unpack } from '../src/vancouver/tile-data.js';
import { CITIES, GROUPS, SERVICES, SYSTEMS, mainsOf, utilitiesOf } from '../src/vancouver/utility-shapes.js';
import { RoadIndex } from '../src/vancouver/road-index.js';
import { WATER_COVER, specOf, thickness } from '../src/vancouver/road-specs.js';
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { useFastRaycast } from '../src/raycast.js';
import { rulesOf, speedOf } from '../src/vancouver/road-rules.js';

const FOLDER = new URL( '../drive/public/surrey/', import.meta.url );
const read = name => {

	const b = gunzipSync( readFileSync( new URL( name, FOLDER ) ) );
	return unpack( b.buffer.slice( b.byteOffset, b.byteOffset + b.length ) );

};
const map = MAPS.surrey;
const index = JSON.parse( readFileSync( new URL( 'index.json', FOLDER ) ) );
const roads = new RoadIndex( read( 'roads.gz' ) );
const HALL = { lat: 49.1896, lon: - 122.8479 }; // Surrey City Hall

test( 'which city a site opens on', () => {

	assert.equal( mapAt( HALL ), map );
	assert.equal( mapAt( { lat: 49.0466, lon: - 122.79 } ), map ); // South Surrey
	assert.equal( mapAt( { lat: 49.2045, lon: - 122.8815 } ), map ); // Bridgeview, in Vancouver's box too
	assert.equal( mapAt( { lat: 49.2009, lon: - 122.9126 } ), MAPS.vancouver ); // New Westminster, over the river
	assert.equal( mapAt( { lat: 49.2606, lon: - 123.1140 } ), MAPS.vancouver );
	for ( const [ lat, lon ] of [ [ 49.0206, - 122.8020 ], [ 49.1044, - 122.6603 ], [ 49.0847, - 123.0587 ], [ 48.99, - 122.75 ], [ 49.2838, - 122.7932 ] ] ) assert.equal( mapAt( { lat, lon } ), null, `${ lat }, ${ lon }` );
	assert.equal( mapAt( { ...HALL, blank: true } ), null );
	assert.equal( mapAt( null ), null );

} );

test( 'the browser\'s frame is the scripts\'', () => {

	assert.deepEqual( [ index.lat, index.lon ], [ map.lat0, map.lon0 ] );
	assert.ok( Math.abs( index.mx - map.mx ) < 1e-6 && Math.abs( index.my - map.my ) < 1e-6 );
	const { x, y } = frameOf( HALL.lat, HALL.lon, map );
	const back = latLonOf( x, y, map );
	assert.ok( Math.abs( back.lat - HALL.lat ) < 1e-9 && Math.abs( back.lon - HALL.lon ) < 1e-9 );
	const said = JSON.parse( execFileSync( 'python3', [ '-c', 'import frame, json; print( json.dumps( [ *frame.BOUNDS, *frame.xy( -122.8479, 49.1896 ) ] ) )' ], { cwd: new URL( './vancouver/', import.meta.url ), env: { ...process.env, MAP_CITY: 'surrey', PYTHONDONTWRITEBYTECODE: '1' } } ) );
	assert.deepEqual( said.slice( 0, 4 ), map.bounds );
	assert.ok( Math.abs( said[ 4 ] - x ) < 1e-6 && Math.abs( said[ 5 ] - y ) < 1e-6 );

} );

test( 'every tile listed is there, none over the host\'s 25 MB, and every place in the city has one', () => {

	const files = new Set( readdirSync( FOLDER ) );
	for ( const [ i, j, , , buried ] of index.tiles ) assert.ok( files.has( `${ i }_${ j }.gz` ) && files.has( `${ i }_${ j }.u.gz` ) === !! buried, `${ i }_${ j }` );
	assert.equal( files.size, index.tiles.reduce( ( n, t ) => n + 1 + t[ 4 ], 0 ) + 3 );
	for ( const name of files ) assert.ok( statSync( new URL( name, FOLDER ) ).size < 25e6, name );
	const known = new Set( index.tiles.map( ( [ i, j ] ) => `${ i }_${ j }` ) );
	const [ s, w, n, e ] = map.bounds;
	for ( let lat = s; lat < n; lat += 0.002 ) for ( let lon = w; lon < e; lon += 0.003 ) {

		if ( mapAt( { lat, lon } ) !== map ) continue;
		const { x, y } = frameOf( lat, lon, map );
		assert.ok( known.has( tileOf( x, y ).join( '_' ) ), `${ lat }, ${ lon }` );

	}

} );

test( 'City Hall\'s own tile: ground, buildings and pipes at the levels published', () => {

	const { x, y } = frameOf( HALL.lat, HALL.lon, map );
	const [ i, j ] = tileOf( x, y );
	const data = read( `${ i }_${ j }.gz` ), buried = read( `${ i }_${ j }.u.gz` );
	const level = groundOf( data )( x - i * 500, y - j * 500 );
	assert.ok( level > 70 && level < 95, String( level ) );
	assert.ok( data.buildings.some( ( [ , ground, parts ] ) => parts.some( p => p[ 2 ] - ground > 900 ) ), 'a tower over 90 m' );
	const mains = mainsOf( buried );
	assert.ok( mains.every( m => ! m.by || m.by === 4 || typeof m.by === 'string' ) );
	assert.equal( CITIES[ 4 ], 'City of Surrey' );
	const sewers = mains.filter( m => m.system === 'sanitary' || m.system === 'storm' );
	assert.ok( sewers.filter( m => m.up !== undefined ).length > sewers.length * 0.8 );
	// Downhill, near enough all of them, and under the ground.
	const told = sewers.filter( m => m.up !== undefined );
	assert.ok( told.filter( m => m.up >= m.down ).length > told.length * 0.95 );
	const made = utilitiesOf( data, buried );
	assert.ok( made.groups.service.items.length > 100 );
	// (null past the tile's edge, where its ground isn't known.)
	const deep = made.groups.sewer.items.filter( item => item.deep?.length );
	assert.ok( deep.filter( item => item.deep.every( d => d !== null ) ).length > deep.length * 0.7 );
	for ( const item of deep ) assert.ok( item.deep.every( d => d === null || d > 0 && d < 20.5 ), JSON.stringify( item ) );

} );

test( 'levels that can\'t be true aren\'t told, over the whole city', () => {

	let told = 0, all = 0;
	const types = new Set(), services = new Set(), found = new Set(), owned = new Set();
	let boxes = 0;
	for ( const [ i, j, , , buried ] of index.tiles ) {

		if ( ! buried ) continue;
		const data = read( `${ i }_${ j }.u.gz` );
		for ( const { system, also, shape, owner } of mainsOf( data ) ) {

			found.add( system );
			if ( owner ) owned.add( owner );
			if ( also ) assert.match( shape, /^(box|arch|ellipse)$/, String( also ) );
			if ( also ) boxes ++;

		}

		for ( const [ , type, , mm, year, up, down, by ] of [ ...data.sewer ?? [], ...data.trunk ?? [] ] ) {

			all ++;
			types.add( type );
			assert.equal( by, 4 );
			assert.ok( mm <= 6000 && ( ! year || year > 1880 && year <= 2030 ) );
			assert.equal( up === null, down === null );
			if ( up === null ) continue;
			told ++;
			assert.ok( up > - 1500 && up < 14000 && down > - 1500 && down < 14000, `${ up } ${ down }` );

		}

		for ( const [ , type ] of data.service ?? [] ) services.add( type );

	}

	assert.ok( all > 70000 && told > all * 0.85, `${ told } of ${ all }` );
	for ( const type of services ) assert.ok( SERVICES[ type ], type );
	// Each kind of main is one that's drawn by its own name.
	for ( const type of types ) assert.notEqual( mainsOf( { sewer: [ [ [ 0, 0, 1, 1 ], type, '', 0, 0, null, null, 4 ] ] } )[ 0 ].system === 'sanitary', type !== 'Sanitary' && type !== 'Siphon', type );
	for ( const { group } of Object.values( SYSTEMS ) ) assert.ok( GROUPS[ group ], group );
	// Boxes and arches have both their sizes, and private mains say so.
	assert.ok( boxes > 400 && owned.has( 'Private' ) && ! owned.has( 'Surrey' ), `${ boxes }` );
	// The panel leaves out just the kinds there are none of.
	assert.deepEqual( Object.keys( SYSTEMS ).filter( system => ! found.has( system ) ).sort(), [ ...map.without ].sort() );

} );

const street = key => roads.roads.find( r => r.key === key );
const text = road => rulesOf( road ).flatMap( s => s.rules.map( r => r[ 0 ] ) ).join( '\n' );

test( 'streets: each class, its limit, allowance and trucks', () => {

	const count = key => roads.roads.filter( r => r.key === key ).length;
	assert.ok( count( 'arterial' ) > 1400 && count( 'collector' ) > 1300 && count( 'local' ) > 8000 && count( 'lane' ) > 1500 && count( 'highway' ) > 100 );
	assert.ok( roads.roads.every( r => r.cityName === 'City of Surrey' ) );
	for ( const road of roads.roads ) assert.ok( road.speed >= 0 && road.speed <= 110 && road.truck <= 4 && road.disaster <= 2 && ( road.score === null || road.score >= 0 && road.score <= 100 && road.scored > 2000 ), JSON.stringify( road ).slice( 0, 200 ) );
	const george = roads.roads.find( r => r.name.startsWith( 'King George' ) && r.key === 'arterial' );
	assert.ok( george.allowance >= 30 && george.truck );
	for ( const road of roads.roads ) if ( road.key ) assert.ok( specOf( road.city, road.key ), road.key );

} );

test( 'a lane\'s limit is the by-law\'s 20, whatever the data has; a street with none published has none', () => {

	assert.equal( speedOf( { key: 'lane', city: 6, speed: 50 } ).kmh, 20 );
	assert.equal( speedOf( { key: 'local', city: 6, speed: 0 } ), null );
	assert.equal( speedOf( { key: 'arterial', city: 6, speed: 60 } ).kmh, 60 );
	assert.equal( speedOf( { key: 'lane', city: 0, speed: 0 } ), null );

} );

test( 'pavement is what drawing SSD-G.5 says', () => {

	const of = key => specOf( 6, key ).layers.map( l => l[ 1 ] );
	assert.deepEqual( of( 'arterial' ), [ 50, 75, 150, 250 ] );
	assert.deepEqual( of( 'collector' ), [ 40, 60, 100, 200 ] );
	assert.deepEqual( of( 'local' ), [ 35, 50, 100, 200 ] );
	assert.deepEqual( of( 'lane' ), [ 35, 40, 100, 100 ] );
	assert.equal( thickness( specOf( 6, 'arterial' ).layers, 'asphalt' ), 125 );
	assert.equal( specOf( 6, 'local' ).instead, null );
	assert.equal( WATER_COVER[ 4 ][ 0 ], 1 );

} );

test( 'rules by class, each with where it\'s from', () => {

	for ( const key of [ 'arterial', 'collector', 'local', 'lane', 'highway' ] ) for ( const { rules } of rulesOf( street( key ) ) ) for ( const [ says, from ] of rules ) {

		assert.ok( says.length > 5 );
		if ( from ) assert.match( from[ 1 ], /^https:\/\/([a-z]+\.)?surrey\.ca\// );
		else assert.match( says, /isn't (published|in here)/ );

	}

	assert.match( text( street( 'arterial' ) ), /3\.3 m at the curb, 3\.2 m inside/ );
	assert.match( text( street( 'arterial' ) ), /within 72 hours/ );
	assert.match( text( street( 'collector' ) ), /within 72 hours/ );
	assert.match( text( street( 'local' ) ), /within 5 calendar days/ );
	// What a second reading put right: what the trench is filled with, and when a whole quarter's paved.
	assert.match( text( street( 'arterial' ) ), /fill with 75 mm crushed granular subbase, packed to 95%/ );
	for ( const key of [ 'arterial', 'collector', 'local', 'lane' ] ) assert.match( text( street( key ) ), /25% or more of it.*72 hours|72 hours[^]*25% or more of it/ );
	assert.match( text( street( 'local' ) ), /24 hours for anything but a passenger vehicle/ );
	assert.match( text( street( 'arterial' ) ), /for 14 days at most/ );
	assert.match( text( street( 'lane' ) ), /WorkSafeBC/ );
	assert.match( text( street( 'local' ) ), /No permit lets you over a limit signed/ );
	assert.match( text( street( 'lane' ) ), /20 km\/h in any lane/ );
	assert.doesNotMatch( text( street( 'lane' ) ), /50 km\/h/ );
	// A truck route isn't told to keep trucks off it at night.
	assert.doesNotMatch( text( { ...street( 'arterial' ), truck: 1 } ), /can't be on it/ );
	assert.match( text( { ...street( 'local' ), truck: 0 } ), /can't be on it/ );
	// Neither a highway nor a private road is told the city's.
	assert.doesNotMatch( text( street( 'highway' ) ), /\$/ );
	assert.equal( rulesOf( { cityName: 'City of Surrey', key: '', truck: 0 } ).length, 1 );
	// Nobody else's streets are told Surrey's.
	for ( const cityName of [ 'City of Vancouver', 'City of Burnaby', 'City of New Westminster' ] ) assert.equal( rulesOf( { cityName, key: 'local', truck: 0 } ), null );

} );

test( 'a ray to a pipe finds that pipe, however many have been cast', () => {

	const { x, y } = frameOf( HALL.lat, HALL.lon, map );
	const [ i, j ] = tileOf( x, y );
	const { mesh, items, starts } = utilitiesOf( read( `${ i }_${ j }.gz` ), read( `${ i }_${ j }.u.gz` ) ).groups.water;
	const array = name => mesh[ name ];
	const geometry = new BufferGeometry().setAttribute( 'position', new BufferAttribute( array( 'position' ), 3 ) ).setIndex( new BufferAttribute( array( 'index' ), 1 ) );
	const order = geometry.index.array.slice();
	const pipe = new Mesh( geometry, new MeshBasicMaterial( { side: DoubleSide } ) );
	pipe.userData.keepOrder = true;
	useFastRaycast( pipe );
	const ray = new Raycaster(), a = new Vector3(), b = new Vector3(), c = new Vector3();
	items.forEach( ( item, k ) => {

		// Straight at the middle of one of its own triangles, from a hair in front.
		[ a, b, c ].forEach( ( v, n ) => v.fromBufferAttribute( geometry.attributes.position, order[ starts[ k ] * 3 + n ] ) );
		const middle = a.clone().add( b ).add( c ).divideScalar( 3 );
		const out = b.clone().sub( a ).cross( c.clone().sub( a ) ).normalize();
		ray.set( middle.clone().addScaledVector( out, 0.001 ), out.negate() );
		const [ hit ] = ray.intersectObject( pipe );
		assert.ok( hit && hit.faceIndex >= starts[ k ] && hit.faceIndex < ( starts[ k + 1 ] ?? order.length / 3 ), `${ k }: ${ hit?.faceIndex }` );

	} );
	assert.deepEqual( geometry.index.array, order );

} );
