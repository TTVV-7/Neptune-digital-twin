// npm run test:vancouver: our own Vancouver's data, read and looked up as the editor does, without a
// page: the tiles' files, the pipes in them, the street classes, what streets are built of, and
// the pavement cut out of a pit's sides.

import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { TILE, covers, frameOf, latLonOf, tileOf } from '../src/vancouver/frame.js';
import { groundOf, points, unpack } from '../src/vancouver/tile-data.js';
import { CITIES, mainsOf, utilitiesOf } from '../src/vancouver/utility-shapes.js';
import { hitsUtility, itemAt } from '../src/vancouver/utility-hits.js';
import { useFastRaycast } from '../src/raycast.js';
import { RoadIndex, rankOf } from '../src/vancouver/road-index.js';
import { specOf, thickness } from '../src/vancouver/road-specs.js';
import { insideAt, normaliseExcavation, planExcavation } from '../src/excavation-design.js';
import { noMapReason } from '../src/product.js';
import { dugOf, slice } from '../src/vancouver/pavement.js';
import { describe, describeRoad } from '../src/vancouver/describe.js';
import { normaliseTrench, trenchGeometry, trenchInside } from '../src/trench-design.js';

const FOLDER = new URL( '../drive/public/vancouver/', import.meta.url );
const read = name => {

	const raw = gunzipSync( readFileSync( new URL( name, FOLDER ) ) );
	return unpack( raw.buffer.slice( raw.byteOffset, raw.byteOffset + raw.byteLength ) );

};
const at = ( lat, lon ) => {

	const { x, y } = frameOf( lat, lon );
	return { x, y, key: tileOf( x, y ).join( '_' ) };

};

test( 'the frame: there and back, and what it covers', () => {

	const { x, y } = frameOf( 49.2827, - 123.1207 );
	const back = latLonOf( x, y );
	assert.ok( Math.abs( back.lat - 49.2827 ) < 1e-9 && Math.abs( back.lon + 123.1207 ) < 1e-9 );
	assert.ok( covers( { lat: 49.2827, lon: - 123.1207 } ) );
	assert.ok( ! covers( { lat: 51.05, lon: - 114.07 } ) );
	assert.ok( ! covers( { lat: 49.2827, lon: - 123.1207, blank: true } ) );
	assert.ok( ! covers( null ) );

} );

test( 'every tile the index names is there, and no file is one it does not', () => {

	const { tiles } = JSON.parse( readFileSync( new URL( 'index.json', FOLDER ) ) );
	const want = new Set( [ 'index.json', 'far.gz', 'roads.gz' ] );
	for ( const [ i, j, , , buried ] of tiles ) {

		want.add( `${ i }_${ j }.gz` );
		if ( buried ) want.add( `${ i }_${ j }.u.gz` );

	}

	const have = new Set( readdirSync( FOLDER ) );
	assert.deepEqual( [ ...want ].filter( name => ! have.has( name ) ), [] );
	assert.deepEqual( [ ...have ].filter( name => ! want.has( name ) ), [] );
	for ( const name of have ) assert.ok( statSync( new URL( name, FOLDER ) ).size < 25 * 1024 * 1024, `${ name } is under the host's 25 MB` );

} );

test( 'downtown\'s ground is where it is', () => {

	const { x, y, key } = at( 49.2827, - 123.1207 );
	const [ i, j ] = tileOf( x, y );
	const level = groundOf( read( `${ key }.gz` ) )( x - i * TILE, y - j * TILE );
	assert.ok( level > 15 && level < 50, `${ level } m` );

} );

test( 'pipes: Burnaby\'s sewers at published inverts, Vancouver\'s said to be assumed', () => {

	const { key } = at( 49.2230, - 123.0000 );
	const buried = read( `${ key }.u.gz` );
	const mains = mainsOf( buried );
	const sewers = mains.filter( m => m.up !== undefined );
	assert.ok( sewers.length > 20 );
	assert.ok( sewers.every( m => CITIES[ m.by ] === 'City of Burnaby' && m.mm > 0 ) );
	const made = utilitiesOf( read( `${ key }.gz` ), buried );
	const told = made.groups.sewer.items.filter( item => item.deep );
	assert.ok( told.length > 20 );
	assert.ok( told.every( item => item.cover === undefined ) );
	// Each run of triangles is found as its own item.
	const { items, starts } = made.groups.sewer;
	assert.equal( items.length, starts.length );
	assert.equal( itemAt( starts, starts[ 5 ] ), 5 );
	assert.equal( itemAt( starts, starts[ 6 ] - 1 ), 5 );

	const ours = mainsOf( read( `${ at( 49.2635, - 123.0795 ).key }.u.gz` ) );
	assert.ok( ours.length > 20 );
	assert.ok( ours.filter( m => m.by === 0 ).every( m => m.up === undefined ) );

} );

const roads = new RoadIndex( read( 'roads.gz' ) );
const roadAt = ( lat, lon, most = 25 ) => {

	const { x, y } = frameOf( lat, lon );
	return roads.near( x, y, most )?.road;

};

test( 'streets have their own cities\' classes', () => {

	const named = ( city, name, key ) => assert.ok( roads.roads.some( r => r.city === city && r.name.includes( name ) && r.key === key ), `${ name } is ${ key }` );
	named( 0, 'Granville St', 'arterial' );
	named( 1, 'Kingsway', 'major-arterial' );
	named( 3, 'Capilano Rd', 'arterial' );
	named( 4, 'Lonsdale Ave', 'arterial' );
	named( 5, 'Marine Dr', 'arterial' );
	assert.ok( roads.roads.filter( r => r.city === 2 ).length > 1500 );
	// Nothing far from a street is on one.
	assert.equal( roadAt( 49.2990, - 123.2300, 14 ), undefined );
	// What's said to be near is as near as going through them all finds.
	const road = roads.roads[ 1234 ], [ x, y ] = road.line;
	assert.ok( roads.near( x, y ).away < 1 );
	const [ i, j ] = tileOf( x, y );
	assert.ok( roads.inTile( i, j ).includes( road ) );

} );

test( 'what a street is built of is what the documents say', () => {

	const of = ( city, key ) => specOf( city, key ).layers.map( l => l[ 1 ] );
	assert.deepEqual( of( 1, 'major-arterial' ), [ 60, 100, 100, 300 ] );
	assert.deepEqual( of( 1, 'local' ), [ 40, 45, 100, 250 ] );
	assert.deepEqual( of( 1, 'major-collector' ), [ 50, 75, 100, 250 ] );
	assert.deepEqual( of( 2, 'arterial' ), [ 50, 75, 150, 400 ] );
	assert.deepEqual( of( 2, 'collector' ), [ 40, 60, 125, 300 ] );
	assert.deepEqual( of( 2, 'local' ), [ 40, 45, 100, 300 ] );
	assert.deepEqual( of( 3, 'arterial' ), [ 65, 85, 150, 300 ] );
	assert.deepEqual( of( 3, 'collector' ), [ 50, 80, 150, 300 ] );
	assert.deepEqual( of( 3, 'local' ), [ 40, 60, 150, 200 ] );
	assert.deepEqual( of( 4, 'arterial' ), [ 50, 75, 100, 200 ] );
	assert.deepEqual( of( 4, 'lane' ), [ 35, 40, 100, 100 ] );
	assert.equal( thickness( specOf( 3, 'arterial' ).layers, 'asphalt' ), 150 );
	// Where a city's own hasn't been read, it says whose is shown.
	assert.equal( specOf( 0, 'local' ).instead, 'Vancouver' );
	assert.equal( specOf( 5, 'local' ).instead, 'West Vancouver' );
	for ( const city of [ 1, 2, 3, 4 ] ) assert.equal( specOf( city, 'local' ).instead, null );
	assert.equal( specOf( 0, '' ), null );
	// Every class in the file with a key has a standard.
	for ( const road of roads.roads ) if ( road.key ) assert.ok( specOf( road.city, road.key ), `${ road.cityName } ${ road.key }` );
	assert.ok( rankOf( 'major-arterial' ) < rankOf( 'collector' ) && rankOf( 'collector' ) < rankOf( 'local' ) );

} );

test( 'pavement is cut out of a pit\'s face by depth', () => {

	const area = shape => {

		let sum = 0;
		for ( let k = 1; k + 1 < shape.length; k ++ ) sum += Math.abs( ( shape[ k ][ 0 ] - shape[ 0 ][ 0 ] ) * ( shape[ k + 1 ][ 1 ] - shape[ 0 ][ 1 ] ) - ( shape[ k + 1 ][ 0 ] - shape[ 0 ][ 0 ] ) * ( shape[ k ][ 1 ] - shape[ 0 ][ 1 ] ) ) / 2;
		return sum;

	};
	// A face 1 m wide and 2 m deep: a layer 0.1 m thick is 0.1 m2 of it, over its two triangles.
	const [ a, b, c, d ] = [ [ 0, 0, 0, 0 ], [ 1, 0, 0, 0 ], [ 0, - 2, 0, 2 ], [ 1, - 2, 0, 2 ] ];
	const band = ( from, to ) => area( slice( [ a, c, b ], from, to ) ) + area( slice( [ b, c, d ], from, to ) );
	assert.ok( Math.abs( band( 0.1, 0.2 ) - 0.1 ) < 1e-9 );
	assert.ok( Math.abs( band( 0, 2 ) - 2 ) < 1e-9 );
	assert.equal( slice( [ a, c, b ], 3, 4 ).length, 0 );
	const layers = specOf( 1, 'local' ).layers;
	const dug = dugOf( layers, 0.135 );
	assert.ok( Math.abs( dug.asphalt - 0.085 ) < 1e-9 && Math.abs( dug.base - 0.05 ) < 1e-9 && dug.subbase === 0 );
	assert.ok( Math.abs( dugOf( layers, 5 ).subbase - 0.25 ) < 1e-9 );

} );

test( 'a line is read from its differences', () => assert.deepEqual( points( [ 10, 20, 5, - 5 ] ), [ 1, 2, 1.5, 1.5 ] ) );

test( 'how far inside a pit\'s edge a place is changes sign on the edge, whichever way it is cut', () => {

	const box = params => planExcavation( normaliseExcavation( { width: 10, length: 6, depth: 3, support: 'none', ...params } ) ).geom;
	const wall = box( { slope: 0 } );
	assert.ok( insideAt( wall, 4.9, 0, 0 ) > 0 && insideAt( wall, 5.1, 0, 0 ) < 0 );
	assert.ok( Math.abs( insideAt( wall, 5, 0, 0 ) ) < 1e-9 );
	// A slope meets ground that's half a metre higher further out.
	const slope = box( { slope: 1 } );
	const edge = Math.max( ...slope.sides.filter( side => side.axis ).map( side => side.top ) );
	assert.ok( Math.abs( insideAt( slope, edge, 0, 0 ) ) < 1e-9 && Math.abs( insideAt( slope, edge + 0.5, 0, 0.5 ) ) < 1e-9 );
	const drawn = box( { slope: 0, points: [ [ - 5, - 3 ], [ 5, - 3 ], [ 5, 3 ], [ 0, 5 ], [ - 5, 3 ] ] } );
	assert.ok( insideAt( drawn, 0, 4.9, 0 ) > 0 && insideAt( drawn, 0, 5.2, 0 ) < 0 );

} );

test( 'what the panel says of a main is what its city says, and whose word it is', () => {

	const rows = item => Object.fromEntries( describe( { long: 10, cover: 1, ...item } ).rows.map( ( [ what, ...said ] ) => [ what, said ] ) );
	const water = rows( { system: 'water', mm: 200, mat: 'DI', year: 1990, by: 1 } );
	assert.equal( water.Operator, undefined );
	assert.equal( water.From[ 0 ], 'City of Burnaby' );
	assert.equal( rows( { system: 'duct', mat: 'PVC', by: 1 } ).Material[ 0 ], 'PVC' );
	assert.equal( rows( { system: 'duct', mat: '3-12', by: 0 } ).Wires[ 0 ], '3-12' );
	assert.equal( rows( { system: 'dead', duct: true, mat: '3-10', by: 0 } ).Wires[ 0 ], '3-10' );
	const gas = rows( { system: 'pipeline', substance: 'natural_gas', operator: 'FortisBC', assumedMm: 600 } );
	assert.deepEqual( [ gas.Carries[ 0 ], gas.Operator[ 0 ] ], [ 'natural gas', 'FortisBC' ] );
	assert.match( gas.From[ 0 ], /OpenStreetMap/ );
	assert.equal( rows( { system: 'power', voltage: '69000;13000', assumedMm: 200 } ).Voltage[ 0 ], '69 kV and 13 kV' );
	assert.equal( rows( { system: 'power', voltage: '600;600', assumedMm: 200 } ).Voltage[ 0 ], '0.6 kV' );
	for ( const mat of [ '<blank>', 'ZZZ', '' ] ) assert.equal( rows( { system: 'water', mm: 150, mat, by: 0 } ).Material, undefined );
	// What the District says it estimated isn't passed off as known.
	const storm = rows( { system: 'storm', mm: 300, mat: 'CONC', year: 1967, by: 3, guessed: 1 } );
	assert.match( storm.Material[ 1 ], /estimated/ );
	assert.equal( storm.Laid[ 1 ], false );
	assert.match( describeRoad( { city: 1, key: 'highway', class: 'Freeway', cityName: 'City of Burnaby' } ).builds[ 0 ].what, /^Typical/ );
	assert.ok( describeRoad( { city: 0, key: 'local', class: 'Residential', cityName: 'City of Vancouver' } ).notes.some( note => /Silt and clay/.test( note ) ) );

} );

test( 'no Metro Vancouver trunk is drawn a second time as a city sewer', () => {

	const { tiles } = JSON.parse( readFileSync( new URL( 'index.json', FOLDER ) ) );
	let trunks = 0, estimated = 0;
	for ( const [ i, j, , , buried ] of tiles ) {

		if ( ! buried ) continue;
		const { trunk = [], sewer = [] } = read( `${ i }_${ j }.u.gz` );
		trunks += trunk.length;
		estimated += sewer.filter( item => item[ 8 ] & 1 ).length;
		const lines = new Set( trunk.map( item => String( item[ 0 ] ) ) );
		assert.deepEqual( sewer.filter( item => ! item[ 7 ] && lines.has( String( item[ 0 ] ) ) ).length, 0, `${ i }_${ j }` );

	}

	assert.ok( trunks > 1500 && estimated > 5000, `${ trunks } trunks, ${ estimated } estimated materials` );

} );

test( 'a narrow trench opens on the half-metre grid without a break, whichever way it runs', () => {

	for ( const width of [ 0.3, 0.45, 0.6 ] ) for ( const degrees of [ 0, 20, 45, 77 ] ) for ( const off of [ 0, 0.1, 0.25 ] ) {

		const geom = trenchGeometry( normaliseTrench( { method: 'slope', slopeBy: 'custom', slope: 0, points: [ [ 0, 0 ], [ 12, 0 ] ], depth: 1.2, depthEnd: 1.2, width } ), { along: new Array( 14 ).fill( 0 ), step: 1 } );
		const c = Math.cos( degrees * Math.PI / 180 ), s = Math.sin( degrees * Math.PI / 180 );
		const node = ( i, j ) => { const x = i * 0.5, z = j * 0.5 + off; return trenchInside( geom, x * c + z * s + 6, - x * s + z * c, 0 ); };
		for ( let u = 1; u < 11; u += 0.1 ) {

			// The middle of the trench at u, on the grid, between the four nodes round it as the shader is.
			const x = ( ( u - 6 ) * c ) / 0.5, z = ( ( u - 6 ) * s - off ) / 0.5;
			const i = Math.floor( x ), j = Math.floor( z ), fx = x - i, fz = z - j;
			const inside = ( node( i, j ) * ( 1 - fx ) + node( i + 1, j ) * fx ) * ( 1 - fz ) + ( node( i, j + 1 ) * ( 1 - fx ) + node( i + 1, j + 1 ) * fx ) * fz;
			assert.ok( inside > 0, `${ width } m at ${ degrees }°, ${ off }: closed at ${ u.toFixed( 1 ) } m` );

		}

	}

} );

test( 'why Google\'s map isn\'t there says nothing of flat ground where our own map is', () => {

	for ( const reason of [ 'used-up', 'busy', 'owner-used-up', 'owner-free', 'unreachable', 'off', 'signed-out' ] ) {

		assert.match( noMapReason( reason, { views: { limit: 15 } } ), /flat ground|start again/, reason );
		assert.doesNotMatch( noMapReason( reason, { views: { limit: 15 } }, false, true ), /flat ground/, reason );

	}

} );

test( 'a click on a pipe finds that pipe, and leaves the list of them as it was', () => {

	const { key } = at( 49.2230, - 123.0000 );
	const { mesh, items, starts } = utilitiesOf( read( `${ key }.gz` ), read( `${ key }.u.gz` ) ).groups.water;
	const geometry = new BufferGeometry().setAttribute( 'position', new BufferAttribute( mesh.position, 3 ) ).setIndex( new BufferAttribute( mesh.index, 1 ) );
	const pipe = new Mesh( geometry, new MeshBasicMaterial() );
	Object.assign( pipe.userData, { items, starts, inOrder: true } );
	useFastRaycast( pipe );
	const before = mesh.index.slice();
	const { position } = geometry.attributes, raycaster = new Raycaster();
	const point = new Vector3(), other = new Vector3();
	let told = 0;
	items.forEach( ( item, k ) => {

		// Down onto the middle of its first length.
		const t = starts[ k ] * 3;
		point.set( 0, 0, 0 );
		for ( const a of [ before[ t ], before[ t ] + 4, before[ t + 4 ], before[ t + 4 ] + 4 ] ) point.addScaledVector( other.fromBufferAttribute( position, a ), 0.25 );
		raycaster.set( point.setY( point.y + 0.6 ), new Vector3( 0, - 1, 0 ) );
		raycaster.far = 1;
		if ( raycaster.intersectObject( pipe ).some( hit => hitsUtility( pipe, hit.faceIndex ).item === item ) ) told ++;

	} );
	assert.equal( told, items.length );
	assert.deepEqual( geometry.index.array, before );

} );
