import { Box3, BufferAttribute, BufferGeometry, Color, Euler, Group, InstancedMesh, Matrix4, MeshDepthMaterial, MeshLambertMaterial, Quaternion, RGBADepthPacking, Vector2, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { packed } from './packed.js';
import { Copies, Solid, buildingTest } from './district.js';
import { besideRoads, roadGrid } from './build.js';
import { Flats } from './features.js';

// Road works took a kerb lane of a street: off, since nothing's to stand in a road.
const ROAD_WORKS = false;
import { PAINTS, carGeometry } from './extras.js';
import { smashing } from './smash.js';
import { fleetFor, fleetPaint, HIRED, loadFleet } from './fleet.js';
import { worksSpots } from './works-yards.js';
import { asian, carless, eastern, european, indian, japanese } from './regions.js';
import { EAST_PARKED } from './fleet-east.js';
import { SOUTHEAST_PARKED } from './fleet-southeast.js';
import { hasKerb } from './new-york-plan.js';
import { drivesOn } from './driving-side.js';
import { PARKED_IN, parkingSides } from './kerbside.js';
import { middleOf, sectionOf } from './street-section.js';

// The construction library's models about the city (scripts/make-city-models.mjs packs sixty of
// World Drive Build's into kit/street.glb, each thinned to one mesh with its colours on its points,
// and again into kit/street-near.glb, far less thinned and in their own materials and pictures):
// - parked cars: a few along the kerbs of the residential streets, and near the camera each plain
//   box of a car (these, extras.js's car parks, district.js's driveways) is swapped for one of
//   fleet.js's cars in the same paint, with a taxi or a van now and then;
// - main streets: parking meters, bike racks, a bike-share dock, scooters, planters, a food cart;
//   shelters at the bus stops (the people walking there are walkers.js's, the buses traffic.js's);
// - road works on a few streets: a coned-off stretch of kerb with a machine, a truck and a crew;
// - building sites, where OpenStreetMap has them: a hoarding, a tower crane, cabins, machines,
//   trucks, heaps and stacks, a crew, and a concrete frame going up;
// - back lanes: bins;
// - the port: trucks with trailers, container handlers and forklifts in the terminals' lanes;
// (The trains on the railway are trains.js's.)
// All instanced, a mesh per square, shown only near, and the ones
// right by the camera as their close-up models. None of it is solid.

const URL = '/cities/kit/street.glb';
const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CARS_TO = TOUCH ? 60 : 130;
const NEAR = TOUCH ? 170 : 300;
const FAR = TOUCH ? 600 : 1100;
// What's parked: mostly everyday cars.
const PARKED = [ 'sedan', 'hatchback', 'suv', 'compact', 'wagon', 'sedan', 'minivan', 'pickup', 'hatchback', 'coupe', 'suv', 'compact', 'sedan', 'offroad', 'wagon', 'hatchback', 'minivan', 'pickup', 'sedan', 'compact', 'suv', 'coupe', 'hatchback', 'sport' ];
// (How many of them are cabs, where they're a good part of what's on the street.)
const CABS = { nyc: 0.2, boroughs: 0.03, london: 0.1 };
// (Smaller ones in Europe, and nothing out of America: its yellow cabs, its post vans, its pickups.)
const PARKED_EUROPE = [ 'hatchback', 'compact', 'sedan', 'hatchback', 'wagon', 'suv', 'hatchback', 'compact', 'minivan', 'sedan', 'compact', 'hatchback', 'coupe', 'suv', 'wagon', 'hatchback', 'compact', 'sedan', 'hatchback', 'suv' ];
export const parkedAs = ( e, n, region ) => {

	const roll = hash( e * 1.7, n ), cabs = CABS[ region ] ?? 0.012;
	if ( european( region ) ) return region === 'london' && roll < cabs ? 'blackcab' : PARKED_EUROPE[ Math.floor( hash( e, n ) * PARKED_EUROPE.length ) ];
	// (India's: autos waiting along the kerb, and Mumbai's taxis.)
	if ( indian( region ) ) return roll < 0.17 ? 'auto' : roll < ( region === 'mumbai' ? 0.3 : 0.2 ) ? 'kaalipeeli' : PARKED_EUROPE[ Math.floor( hash( e, n ) * PARKED_EUROPE.length ) ];
	if ( HIRED[ region ] ) return roll < 0.09 ? 'hired' : region === 'toronto' ? PARKED[ Math.floor( hash( e, n ) * PARKED.length ) ] : PARKED_EUROPE[ Math.floor( hash( e, n ) * PARKED_EUROPE.length ) ];
	// (Hong Kong's, Singapore's, Seoul's and Dubai's: no American vans, a taxi of their own now and then.)
	if ( asian( region ) ) return roll < ( region === 'hongkong' ? 0.06 : 0.03 ) ? 'taxi' : region === 'dubai' ? PARKED[ Math.floor( hash( e, n ) * PARKED.length ) ] : PARKED_EUROPE[ Math.floor( hash( e, n ) * PARKED_EUROPE.length ) ];
	if ( eastern( region ) ) return ( EAST_PARKED[ region ] ?? SOUTHEAST_PARKED[ region ] ).find( ( [ , upTo ] ) => roll < upTo )?.[ 0 ] ?? PARKED_EUROPE[ Math.floor( hash( e, n ) * PARKED_EUROPE.length ) ];
	return roll < cabs ? 'taxi' : roll < cabs + 0.012 ? 'postvan' : PARKED[ Math.floor( hash( e, n ) * PARKED.length ) ];

};
// The buses standing at their stops, where a city has buses of its own: one stop in so many has one in.
const BUSES = { london: [ 'doubledecker', 0.3 ], mumbai: [ 'doubledecker', 0.2 ], hongkong: [ 'doubledecker', 0.3 ], singapore: [ 'doubledecker', 0.2 ] };

// Within this of the camera (m) a model is its close-up one (kit/street-near.glb: far more of its
// shape, in its own materials and pictures), on a computer; a phone keeps the plain ones.
const CLOSE = 21;
const HOARDING = [ 0x2f5d8a, 0x3a7a55, 0xe8e4d8, 0xc9772b, 0x8a8d90 ];
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

const points = ring => {

	const p = [];
	for ( let i = 0; i < ring.length; i += 2 ) p.push( new Vector2( ring[ i ] / 10, ring[ i + 1 ] / 10 ) );
	return p;

};

const inside = ( p, x, y ) => {

	let hit = false;
	for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) {

		if ( ( p[ i ].y > y ) !== ( p[ j ].y > y ) && x < ( p[ j ].x - p[ i ].x ) * ( y - p[ i ].y ) / ( p[ j ].y - p[ i ].y ) + p[ i ].x ) hit = ! hit;

	}

	return hit;

};

const loading = {};

// { kinds: { name: { geometry, length, width, height } }, credits, fleet (loadFleet()'s) }: each model's one mesh, standing
// on y = 0 with its middle over the origin, its front along +z.
export function loadModels( { place = false } = {} ) {

	// (On a phone a built place's come without the ports' and building sites' machines: it has neither.)
	const small = TOUCH && place;
	loading[ small ] ??= Promise.all( [
		packed( new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ), { small } ).loadAsync( URL ),
		fetch( URL.replace( /glb$/, 'json' ) ).then( res => ( res.ok ? res.json() : [] ) ).catch( () => [] ),
		loadFleet().catch( err => {

			console.warn( 'City Drive: no cars', err );
			return null;

		} ),
	] ).then( ( [ gltf, credits, fleet ] ) => {

		const kinds = {};
		gltf.scene.updateMatrixWorld( true );
		const v = new Vector3(), n = new Vector3(), normalMatrix = new Matrix4();
		for ( const node of gltf.scene.children ) {

			const position = [], normal = [], color = [];
			node.traverse( o => {

				if ( ! o.isMesh ) return;
				const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
				normalMatrix.copy( o.matrixWorld ).invert().transpose();
				for ( let i = 0; i < g.attributes.position.count; i ++ ) {

					v.fromBufferAttribute( g.attributes.position, i ).applyMatrix4( o.matrixWorld );
					position.push( v.x, v.y, v.z );
					if ( g.attributes.normal ) n.fromBufferAttribute( g.attributes.normal, i ).transformDirection( normalMatrix );
					else n.set( 0, 1, 0 );
					normal.push( n.x, n.y, n.z );
					if ( g.attributes.color ) color.push( g.attributes.color.getX( i ) * 255, g.attributes.color.getY( i ) * 255, g.attributes.color.getZ( i ) * 255 );
					else color.push( 150, 150, 150 );

				}

			} );
			if ( ! position.length ) continue;
			const geometry = new BufferGeometry();
			geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
			geometry.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
			geometry.setAttribute( 'color', new BufferAttribute( new Uint8Array( color ), 3, true ) );
			const box = new Box3().setFromBufferAttribute( geometry.attributes.position );
			geometry.translate( - ( box.min.x + box.max.x ) / 2, - box.min.y, - ( box.min.z + box.max.z ) / 2 );
			kinds[ node.name ] = { geometry, width: box.max.x - box.min.x, height: box.max.y - box.min.y, length: box.max.z - box.min.z };

		}

		return { kinds, credits: [ ...credits, ...( fleet?.credits ?? [] ) ], fleet };

	} );
	return loading[ small ];

}

let loadingNear = null;

// { name: [ { geometry, material, body } ] }: each model's close-up parts, a mesh per material,
// standing as loadModels()'s do. A car's paint is the part marked body.
export function loadNearModels() {

	loadingNear ??= new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).loadAsync( URL.replace( /\.glb$/, '-near.glb' ) ).then( gltf => {

		const kinds = {};
		const v = new Vector3();
		gltf.scene.updateMatrixWorld( true );
		for ( const node of gltf.scene.children ) {

			const parts = [], box = new Box3();
			node.traverse( o => {

				if ( ! o.isMesh ) return;
				// (The file's points are packed as whole numbers that its nodes scale back: unpacked
				// here, into the model's own frame.)
				const from = o.geometry, geometry = new BufferGeometry(), count = from.attributes.position.count;
				const position = new Float32Array( count * 3 ), normal = new Float32Array( count * 3 );
				const turn = new Matrix4().copy( o.matrixWorld ).invert().transpose();
				for ( let i = 0; i < count; i ++ ) {

					v.fromBufferAttribute( from.attributes.position, i ).applyMatrix4( o.matrixWorld ).toArray( position, i * 3 );
					if ( from.attributes.normal ) v.fromBufferAttribute( from.attributes.normal, i ).transformDirection( turn ).toArray( normal, i * 3 );
					else normal[ i * 3 + 1 ] = 1;

				}

				geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
				geometry.setAttribute( 'normal', new BufferAttribute( normal, 3 ) );
				if ( from.attributes.uv ) geometry.setAttribute( 'uv', from.attributes.uv );
				geometry.setIndex( from.index );
				geometry.computeBoundingBox();
				box.union( geometry.boundingBox );
				const material = o.material;
				material.side = 0;
				if ( material.map ) material.map.anisotropy = 4;
				parts.push( { geometry, material, body: material.name === 'BODY' } );

			} );
			for ( const part of parts ) part.geometry.translate( - ( box.min.x + box.max.x ) / 2, - box.min.y, - ( box.min.z + box.max.z ) / 2 );
			if ( parts.length ) kinds[ node.name ] = parts;

		}

		return kinds;

	} );
	return loadingNear;

}

// The models' material: their own colours, but where a model is pure white (a car's paint) the
// copy's colour instead of white times it.
// A copy within `close.z` m of (close.x, close.y) (the scene's x and z) isn't drawn: its close-up
// model stands there instead. (Its shadow's left out the same way, by `depth`.)
export function paint( close ) {

	const hide = shader => {

		shader.uniforms.closeTo = close;
		shader.vertexShader = 'uniform vec3 closeTo;\n' + shader.vertexShader.replace( '#include <project_vertex>', /* glsl */`#include <project_vertex>
			#ifdef USE_INSTANCING
				vec4 standsAt = modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
				if ( distance( standsAt.xz, closeTo.xy ) < closeTo.z ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
			#endif` );

	};

	const material = new MeshLambertMaterial( { vertexColors: true } );
	material.onBeforeCompile = shader => {

		hide( shader );
		shader.vertexShader = shader.vertexShader.replace( '#include <color_vertex>', /* glsl */`#include <color_vertex>
			#if defined( USE_INSTANCING_COLOR ) && defined( USE_COLOR )
				vColor.rgb = mix( color.rgb, instanceColor.rgb, step( 0.97, min( color.r, min( color.g, color.b ) ) ) );
			#endif` );

	};

	material.customProgramCacheKey = () => 'city-models';
	const depth = new MeshDepthMaterial( { depthPacking: RGBADepthPacking } );
	depth.onBeforeCompile = hide;
	depth.customProgramCacheKey = () => 'city-models-depth';
	return { material, depth };

}

// Whether a spot's within `margin` m of a thing stood at [ east, north, its long side's heading, width, length ].
const onStand = ( [ e, n, heading, width, length ], x, y, margin ) => {

	const a = x - e, b = y - n, s = Math.sin( heading ), c = Math.cos( heading );
	return Math.abs( a * s + b * c ) < width / 2 + margin && Math.abs( a * c - b * s ) < length / 2 + margin;

};

// Where one of the street's things stands on the sidewalk: its long side (every one of these models' is
// its width) along the kerb and all of it off the street, or null where it won't fit. A bike share
// station's 9 m long: set across the sidewalk, it's most of the way over the road.
//   along( out ): [ east, north, the street's heading ], `out` m in from the kerb
//   taken( e, n ): whether a spot's on a road or in a building
//   postsBy( e, n, r ): the trees and posts [ east, north ] within r m, none of which may come up through it
export function kerbStand( { width, length }, along, taken, postsBy = null ) {

	const spot = along( length / 2 + 0.35 );
	if ( ! spot ) return null;
	const [ e, n, heading ] = spot, ux = Math.sin( heading ), uy = Math.cos( heading );
	for ( const a of [ - 0.5, - 0.25, 0, 0.25, 0.5 ] ) for ( const b of [ - 0.5, 0.5 ] ) {

		const x = a * width, y = b * length;
		if ( taken( e + ux * x + uy * y, n + uy * x - ux * y ) ) return null;

	}

	for ( const [ x, y ] of postsBy?.( e, n, Math.hypot( width, length ) / 2 + 0.3 ) ?? [] ) if ( onStand( [ e, n, heading, width, length ], x, y, 0.25 ) ) return null;

	return [ e, n ];

}

/**
 * @param models loadModels()'s
 * @param extras make-extras.py's file (its rails)
 * @param at the ground's height at (east, north)
 * @param footprints build.js's
 * @param carCells extras.js's and district.js's parked cars, a square at a time
 * @param lanes district.js's spots in the terminals' lanes
 * @param dx, dy how far east and north the places given are of the scene's own (dress.js's squares)
 * @param packed whether cars fill the kerbs of streets with buildings right along them (a built place)
 */
export function buildModels( models, extras, at, footprints, { skip = null, roadsNear = () => false, nearestRoad = () => null, onWalk = null, postsBy = null, roads = [], stops = null, carCells = [], lanes = [], claimed = () => false, packed = false, city = null, beforeDoor = null, dx = 0, dy = 0 } = {} ) {

	const { kinds } = models, hand = drivesOn( city?.origin );
	const parkedAt = ( e, n ) => parkedAs( e, n, city?.region ), nobody = carless( city?.region );
	// (Where a drive begins: no car stands parked there.)
	const begins = ( city?.starts ?? [] ).map( start => start.at ).filter( Array.isArray );
	// (Nor on a streetcar's track.)
	const onTrack = city?.trams?.length ? roadGrid( { roads: [], trams: city.trams } ) : () => false;
	const group = new Group();
	group.name = 'models';
	const close = { value: new Vector3( 0, 0, 0 ) };
	const { material, depth } = paint( close );
	const fleet = fleetFor( models.fleet?.kinds ?? {}, models.fleet ? city?.region : null );
	const carPaint = models.fleet ? fleetPaint( models.fleet.map, close ) : null;
	const built = buildingTest( footprints );
	// The long things stood along the kerbs, by 16 m squares: a sign or a parked bike isn't put in one (streetlife.js).
	const stood16 = new Map(), square16 = ( e, n ) => `${ Math.floor( e / 16 ) },${ Math.floor( n / 16 ) }`;
	const keepStand = stand => { const key = square16( stand[ 0 ], stand[ 1 ] ); if ( stood16.has( key ) ) stood16.get( key ).push( stand ); else stood16.set( key, [ stand ] ); };
	const stands = ( e, n ) => {

		for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) if ( stood16.get( square16( e + i * 16, n + j * 16 ) )?.some( stand => onStand( stand, e, n, 0.5 ) ) ) return true;
		return false;

	};
	const beside = besideRoads( roadsNear );
	const BESIDE = /^(meter|bikerack|planter|cart|bikeshare|picnic|scooters|transformer|dumpster|shelter)$/;
	const copies = {};
	const used = new Set();
	// Every model's copies by where they stand, in 24 m squares, for the close-up ones:
	// [ name, east, height, north, heading, pitch, size, colour ] each.
	const standing = new Map();
	const stand = ( name, e, y, n, heading, pitch, size, hex ) => {

		const key = `${ Math.floor( e / 24 ) },${ Math.floor( n / 24 ) }`;
		let list = standing.get( key );
		if ( ! list ) standing.set( key, list = [] );
		list.push( [ name, e, y, n, heading, pitch, size, hex ] );

	};

	const put = ( name, e, n, heading, hex = 0xffffff, size = 1, lift = 0 ) => {

		if ( ! kinds[ name ] ) return;
		// (The street's small things stand beside a road, never on one.)
		if ( BESIDE.test( name ) ) {

			const spot = beside( e, n, 0.3, 2.5 );
			if ( ! spot || built( spot[ 0 ], spot[ 1 ] ) ) return;
			[ e, n ] = spot;

		}

		copies[ name ] ??= Object.assign( new Copies( kinds[ name ].geometry, material ), { smash: name } );
		copies[ name ].add( e, at( e, n ) + lift, n, heading, 0, size, size, size, hex );
		stand( name, e, at( e, n ) + lift, n, heading, 0, size, hex );
		used.add( name );

	};

	// --- along the streets ---------------------------------------------------------------
	// Every road's points every 4 m, by road, in 12 m squares: whether another road comes within
	// `reach` m of a spot (a junction: nothing's parked across it).
	const crossGrid = new Map();
	const lines = roads.map( road => points( road[ 0 ] ) );
	for ( const [ id, p ] of lines.entries() ) for ( let i = 0; i < p.length - 1; i ++ ) {

		const steps = Math.max( 1, Math.ceil( p[ i ].distanceTo( p[ i + 1 ] ) / 4 ) );
		for ( let k = 0; k <= steps; k ++ ) {

			const x = p[ i ].x + ( p[ i + 1 ].x - p[ i ].x ) * k / steps, y = p[ i ].y + ( p[ i + 1 ].y - p[ i ].y ) * k / steps;
			const key = `${ Math.floor( x / 12 ) },${ Math.floor( y / 12 ) }`;
			let list = crossGrid.get( key );
			if ( ! list ) crossGrid.set( key, list = [] );
			list.push( x, y, id );

		}

	}

	const crossing = ( x, y, own, reach ) => {

		const cx = Math.floor( x / 12 ), cy = Math.floor( y / 12 ), r = Math.ceil( reach / 12 );
		for ( let dx = - r; dx <= r; dx ++ ) for ( let dy = - r; dy <= r; dy ++ ) {

			const list = crossGrid.get( `${ cx + dx },${ cy + dy }` );
			if ( ! list ) continue;
			for ( let i = 0; i < list.length; i += 3 ) if ( list[ i + 2 ] !== own && Math.hypot( list[ i ] - x, list[ i + 1 ] - y ) < reach ) return true;

		}

		return false;

	};

	// The cars at the kerb: plain boxes from far off (as the car parks' are), in 60 m squares that
	// swap for models near.
	const kerbCars = new Copies( carGeometry(), new MeshLambertMaterial( { vertexColors: true } ), 60 );
	const curbCells = new Map();
	// (`own`: the kind it is, if it isn't one of the everyday ones.)
	const atCurb = ( x, y, way, pitch, size, hex, own = null ) => {

		const far = own ? [ fleet[ own ].width / 1.8, fleet[ own ].height / 1.5, fleet[ own ].length / 4.6 ] : [ size, size, size ], up = at( x, y ) + 0.05;
		kerbCars.add( x, up, y, way, pitch, ...far, hex );
		const key = `${ Math.floor( x / 60 ) },${ Math.floor( y / 60 ) }`;
		if ( ! curbCells.has( key ) ) curbCells.set( key, [] );
		curbCells.get( key ).push( [ x, up, y, way, hex, size, pitch, own ] );
		parkedCount ++;

	};

	const walkLift = ( x, y ) => ( onWalk?.( x, y ) ? 0.36 : 0 );
	let parkedCount = 0, roadworks = 0;
	// The buses in at their stops: { e, n, heading, length, width }, each with its door by the stop's sign, out of the way of the
	// crossings. (Where the traffic has to get past them: drivers.js.)
	// (At a bus station most bays have one in, whatever the city, on lanes too narrow for a street's.)
	const buses = [], [ busKind = 'citybus', busesIn = 0 ] = BUSES[ city?.region ] ?? [], bays = new Set();
	for ( let i = 0; i + 1 < ( city?.busbays?.length ?? 0 ); i += 2 ) bays.add( `${ city.busbays[ i ] },${ city.busbays[ i + 1 ] }` );
	if ( fleet[ busKind ] ) for ( let i = 0; i + 1 < ( stops?.length ?? 0 ); i += 2 ) {

		const bay = bays.has( `${ stops[ i ] },${ stops[ i + 1 ] }` );
		if ( hash( stops[ i ], stops[ i + 1 ] ) > ( bay ? 0.7 : busesIn ) ) continue;
		const x = stops[ i ] / 10, y = stops[ i + 1 ] / 10, { length, width: wide, hex } = fleet[ busKind ];
		let best = null, least = 12;
		for ( const [ id, p ] of lines.entries() ) {

			const [ , width, kind, decks ] = roads[ id ];
			if ( kind === 'path' || decks || width < ( bay ? 3.4 : 8.5 ) ) continue;
			for ( let k = 0; k + 1 < p.length; k ++ ) {

				const dx = p[ k + 1 ].x - p[ k ].x, dy = p[ k + 1 ].y - p[ k ].y, long = Math.hypot( dx, dy );
				if ( long < 0.5 ) continue;
				const t = Math.min( long, Math.max( 0, ( ( x - p[ k ].x ) * dx + ( y - p[ k ].y ) * dy ) / long ) ), ux = dx / long, uy = dy / long, e = p[ k ].x + ux * t, n = p[ k ].y + uy * t;
				const far = Math.hypot( x - e, y - n ) - width / 2;
				if ( far < least ) least = far, best = { id, width, e, n, ux, uy, side: Math.sign( ( x - e ) * uy - ( y - n ) * ux ) || 1 };

			}

		}

		if ( ! best ) continue;
		// (On the side they drive on it goes the way the line does; on the other, back along it.)
		const { id, width, side } = best, way = side * hand > 0 ? 1 : - 1, out = side * Math.max( 0, width / 2 - wide / 2 - 0.22 ), back = - way * ( length / 2 - 1.3 );
		const spot = ( d, o ) => [ best.e + best.ux * d + best.uy * o, best.n + best.uy * d - best.ux * o ], [ e, n ] = spot( back, out ), heading = Math.atan2( best.ux * way, best.uy * way );
		if ( skip?.( e, n ) || [ - 5, 0, 5 ].some( d => crossing( ...spot( back + d, out ), id, bay ? 3.4 : width / 2 + 6 ) || ! roadsNear( ...spot( back + d, out ) ) ) || buses.some( bus => Math.hypot( bus.e - e, bus.n - n ) < 14 ) ) continue;
		buses.push( { e, n, heading, length, width: wide } );
		atCurb( e, n, heading, Math.atan2( at( ...spot( back + way * 3, out ) ) - at( ...spot( back - way * 3, out ) ), 6 ), 1, hex, busKind );

	}

	// (Bins as big as a car stand down the back lanes of America and Australia; elsewhere a street that narrow is just a street.)
	const [ south = 0, east = - 100 ] = city?.origin ?? [], alleys = east < - 50 || south < - 25 && east > 110;
	// The road works' digging: trenches, their shoring and spoil.
	const digs = new Solid();
	for ( const [ id, road ] of roads.entries() ) {

		const [ , width, kind, decks ] = road;
		if ( kind === 'path' || decks || road[ 7 ] ) continue;
		const p = lines[ id ];
		const lane = kind === 'minor' && width <= 5.5, street = kind === 'minor' && width >= 7 && width <= 15, main = width >= 10 && width <= 18;
		const kerbs = sectionOf( city?.lanes?.[ road[ 0 ].slice( 0, 4 ).join() ] )?.filter( strip => strip.kind === 'park' ) ?? null;
		if ( ! lane && ! street && ! main && ! kerbs?.length ) continue;
		let total = 0;
		for ( let i = 0; i < p.length - 1; i ++ ) total += p[ i ].distanceTo( p[ i + 1 ] );
		if ( total < 30 ) continue;
		// The point a distance along it, pushed out to one side, and the heading there.
		const along = ( d, off ) => {

			for ( let i = 0; i < p.length - 1; i ++ ) {

				const length = p[ i ].distanceTo( p[ i + 1 ] );
				if ( d <= length && length > 0 ) {

					const ux = ( p[ i + 1 ].x - p[ i ].x ) / length, uy = ( p[ i + 1 ].y - p[ i ].y ) / length;
					return [ p[ i ].x + ux * d + uy * off, p[ i ].y + uy * d - ux * off, Math.atan2( ux, uy ) ];

				}

				d -= length;

			}

			return null;

		};

		// Road works on a few streets: a stretch of one kerb's parking coned off, a machine and a crew
		// in it.
		let works = null;
		if ( ROAD_WORKS && street && total > 90 && hash( id, 91 ) < 0.04 ) {

			works = { side: hash( id, 92 ) < 0.5 ? - 1 : 1, from: 22 + hash( id, 93 ) * ( total - 74 ), length: 24 };
			const lane = works.side * ( width / 2 - 1.3 ), line = works.side * ( width / 2 - 2.7 );
			const ends = [ along( works.from, lane ), along( works.from + works.length, lane ) ];
			if ( ends.some( spot => ! spot || skip?.( spot[ 0 ], spot[ 1 ] ) || crossing( spot[ 0 ], spot[ 1 ], id, width / 2 + 9 ) ) ) works = null;
			else {

				const set = ( name, d, off, turn = 0, size = 1 ) => {

					const spot = along( d, off );
					if ( spot ) put( name, spot[ 0 ], spot[ 1 ], spot[ 2 ] + turn, 0xffffff, size, 0.05 );

				};

				for ( let d = 0; d <= works.length; d += 3 ) set( 'cone', works.from + d, line );
				for ( const [ d, k ] of [ [ - 1.5, 0.5 ], [ - 3, 0 ], [ works.length + 1.5, 0.5 ], [ works.length + 3, 0 ] ] ) set( 'cone', works.from + d, works.side * ( width / 2 - 0.5 - 2.2 * k ) );
				set( 'barricade', works.from - 0.5, lane, 0 );
				set( 'barricade', works.from + works.length + 0.5, lane, Math.PI );
				set( 'worksign', works.from - 9, works.side * ( width / 2 - 0.4 ), works.side > 0 ? Math.PI : 0 );
				set( 'worksign', works.from + works.length + 9, works.side * ( width / 2 - 0.4 ), works.side > 0 ? 0 : Math.PI );
				set( hash( id, 94 ) < 0.5 ? 'miniex' : 'roller', works.from + 6, lane, hash( id, 95 ) < 0.5 ? 0 : Math.PI );
				if ( hash( id, 96 ) < 0.6 ) set( 'grabtruck', works.from + 17, lane, works.side > 0 ? 0 : Math.PI );
				else set( 'gravel', works.from + 17, lane, hash( id, 97 ) * 6 );
				set( 'drum', works.from + 11.5, line + works.side * 0.5 );
				const kerbside = works.side * ( width / 2 - 0.65 );
				set( `worker${ 1 + Math.floor( hash( id, 98 ) * 4 ) }`, works.from + 10.5, kerbside, hash( id, 99 ) * 6 );
				set( `worker${ 1 + Math.floor( hash( id, 100 ) * 4 ) }`, works.from + 12.5, kerbside, hash( id, 101 ) * 6 );
				// A trench cut along the lane: dark down inside, one wall catching the light, timber
				// along its edges, and what came out of it heaped at the end.
				{

					const mid = works.side * ( width / 2 - 1.95 ), t0 = works.from + 8.5, t1 = works.from + 14.5;
					const pt = ( d, off, y ) => {

						const spot = along( d, off );
						return spot ? [ - spot[ 0 ], at( spot[ 0 ], spot[ 1 ] ) + y, spot[ 1 ] ] : null;

					};

					const up = [ 0, 1, 0 ];
					const strip = ( d0, d1, o0, o1, y, hex ) => {

						const c = [ pt( d0, o0, y ), pt( d0, o1, y ), pt( d1, o1, y ), pt( d1, o0, y ) ];
						if ( c.every( Boolean ) ) digs.quad( ...c, up, hex );

					};

					for ( let d = t0; d < t1 - 0.01; d += 2 ) {

						strip( d, d + 2, mid - 0.5, mid + 0.5, 0.075, 0x14110e );
						strip( d, d + 2, mid + 0.22, mid + 0.5, 0.08, 0x4a3a2a );
						strip( d, d + 2, mid + 0.05, mid + 0.22, 0.08, 0x2a211a );
						for ( const edge of [ - 0.56, 0.56 ] ) strip( d, d + 2, mid + edge - 0.06, mid + edge + 0.06, 0.15, 0xa58454 );

					}

					for ( const d of [ t0, t1 ] ) strip( d - 0.06, d + 0.06, mid - 0.62, mid + 0.62, 0.15, 0xa58454 );
					const heap = along( t1 + 1.3, mid );
					if ( heap ) {

						const y = at( heap[ 0 ], heap[ 1 ] );
						digs.shell( heap[ 0 ], heap[ 1 ], y, y + 0.75, 1.15, 0.1, 0x6b5338, 9 );
						digs.shell( heap[ 0 ] + 0.9, heap[ 1 ] + 0.5, y, y + 0.45, 0.7, 0.08, 0x5f4c36, 8 );

					}

				}
				roadworks ++;

			}

		}

		const parks = parkingSides( id, width, kind );
		for ( const side of [ - 1, 1 ] ) {

			// (Where the city says what runs along it, in the strips kept for them: street-section.js.)
			const strip = kerbs?.find( one => Math.sign( middleOf( one ) ) === side ), out = strip ? middleOf( strip ) : side * ( width / 2 - PARKED_IN );
			if ( kerbs ? strip : street && parks.includes( side ) && ! nobody ) {

				// A few cars parked along a residential street, in ones and twos with long gaps, tight to
				// the kerb: the lanes are for driving.
				for ( let d = 14; d < total - 14; d += 6.3 ) {

					const n = id * 131 + Math.round( d / 6.3 ) * 7 + side;
					if ( hash( Math.floor( d / 44 ) + id, side + 2 ) < 0.45 && ! packed || hash( n, 1 ) > ( packed ? kind === 'minor' ? 0.62 : 0.45 : 0.25 ) ) continue;
					if ( works && side === works.side && d > works.from - 7 && d < works.from + works.length + 7 ) continue;
					const spot = along( d, out );
					if ( ! spot || skip?.( spot[ 0 ], spot[ 1 ] ) || onTrack( spot[ 0 ], spot[ 1 ], 0.8 ) || crossing( spot[ 0 ], spot[ 1 ], id, width / 2 + 7 ) ) continue;
					if ( packed && ( hash( Math.floor( d / 44 ) + id, side + 2 ) < 0.45 || hash( n, 1 ) > 0.25 ) ) {

						// (Where a wall's near the kerb, as in the middle of a town.)
						const wall = along( d, side * ( width / 2 + 7 ) );
						if ( ! wall || ! built( wall[ 0 ], wall[ 1 ], null, 1 ) ) continue;

					}

					const [ x, y, heading ] = spot;
					const ahead = along( Math.min( total, d + 2 ), out ) ?? spot;
					const slope = Math.atan2( at( ahead[ 0 ], ahead[ 1 ] ) - at( x, y ), 2 );
					// (On the side they drive on, facing along it.)
					const on = strip ? strip.way > 0 : side * hand > 0, way = on ? heading : heading + Math.PI, pitch = on ? slope : - slope;
					const size = 0.97 + hash( n, 5 ) * 0.06;
					const hex = PAINTS[ Math.floor( hash( n, 4 ) * PAINTS.length ) ];
					if ( buses.some( bus => Math.hypot( bus.e - x, bus.n - y ) < 9.5 ) || begins.some( spot => Math.hypot( spot[ 0 ] - x, spot[ 1 ] - y ) < 9.5 ) ) continue;
					atCurb( x, y, way, pitch, size, hex );

				}

			}

			if ( lane && side > 0 ) {

				// A back lane: bins against the fences.
				for ( let d = 12; alleys && d < total - 12; d += 19 ) {

					if ( hash( id * 17 + d, 3 ) > 0.3 ) continue;
					const spot = along( d, ( hash( id, d ) < 0.5 ? 1 : - 1 ) * ( width / 2 + 0.9 ) );
					if ( ! spot || skip?.( spot[ 0 ], spot[ 1 ] ) || built( spot[ 0 ], spot[ 1 ], null, 0.3 ) || crossing( spot[ 0 ], spot[ 1 ], id, 7 ) ) continue;
					if ( ! indian( city?.region ) && ! asian( city?.region ) && ! eastern( city?.region ) ) put( 'dumpster', spot[ 0 ], spot[ 1 ], spot[ 2 ] + Math.PI / 2 + ( hash( id, d + 1 ) - 0.5 ) * 0.3 );

				}

			}

			if ( main ) {

				// A main street's sidewalk: now and then a bike rack, planters, a meter,
				// a food cart, a parklet's tables. (Not where the city's own lists say what stands where, nor in a village.)
				if ( ! city?.street && ! city?.calm && ! city?.yardFences ) for ( let d = 10; d < total - 10; d += 7 ) {

					const n = id * 53 + Math.round( d / 7 ) * 11 + side * 3;
					const roll = hash( n, 1 );
					if ( roll < 0.3 || roll > 0.5 ) continue;
					const out = width / 2 + 1.4 + hash( n, 2 ) * 1.6;
					const spot = along( d, side * out );
					if ( ! spot ) continue;
					const [ x, y, heading ] = spot;
					if ( skip?.( x, y ) || built( x, y, null, 0.5 ) || roadsNear( x, y ) && crossing( x, y, id, out + 2 ) ) continue;
					// (Europe's streets have no meters, hot dog carts or transformers in green boxes: bicycles, planters and scooters.)
					const thing = european( city?.region ) ? roll < 0.4 ? 'bikerack' : roll < 0.45 ? 'planter' : roll < 0.46 ? 'bikeshare' : roll < 0.47 ? 'scooters' : null : roll < 0.37 ? 'meter' : roll < 0.42 ? 'bikerack' : roll < 0.46 ? 'planter' : roll < 0.475 ? 'cart' : roll < 0.485 ? 'bikeshare' : roll < 0.491 ? 'picnic' : roll < 0.496 ? 'scooters' : 'transformer';
					// (Tokyo's and India's kerbs have their own things: no meters, no hot dogs, no tables.)
					if ( ! kinds[ thing ] || japanese( city?.region ) && /^(meter|cart|picnic|scooters)$/.test( thing ) || indian( city?.region ) || eastern( city?.region ) || asian( city?.region ) && thing !== 'planter' ) continue;
					const stood = kerbStand( kinds[ thing ], out => along( d, side * ( width / 2 + out ) ), ( e, n ) => roadsNear( e, n, 0.1 ) || built( e, n ), postsBy );
					if ( ! stood ) continue;
					if ( kinds[ thing ].width > 1 ) keepStand( [ ...stood, heading, kinds[ thing ].width, kinds[ thing ].length ] );
					// (A meter and a cart face the street, a bike dock and the rest the sidewalk.)
					const front = ( side > 0 ? 1 : - 1 ) * ( thing === 'meter' || thing === 'cart' ? - 1 : 1 ) * Math.PI / 2;
					put( thing, stood[ 0 ], stood[ 1 ], heading + front, 0xffffff, 1, walkLift( stood[ 0 ], stood[ 1 ] ) );

				}

			}

		}

	}

	// Bus stops: a shelter at most.
	for ( let i = 0; i + 1 < ( stops?.length ?? 0 ); i += 2 ) {

		const x = stops[ i ] / 10, y = stops[ i + 1 ] / 10;
		const road = nearestRoad( x, y, 25 );
		if ( ! road || skip?.( x, y ) ) continue;
		const [ rx, ry, width, ux, uy ] = road;
		const side = Math.sign( ( x - rx ) * uy - ( y - ry ) * ux ) || 1;
		const heading = Math.atan2( ux, uy );
		const place = ( out, back ) => [ rx + uy * side * out + ux * back, ry - ux * side * out + uy * back ];
		// (New York's are its own, where the city lists them: new-york-kerb.js.)
		if ( ! hasKerb( city ) && hash( i, 1 ) < 0.6 ) {

			const [ sx, sy ] = place( width / 2 + 2.6, 4 );
			if ( ! built( sx, sy, null, 1 ) && ! roadsNear( sx, sy ) ) put( 'shelter', sx, sy, heading + ( side > 0 ? - 1 : 1 ) * Math.PI / 2, 0xffffff, 1, walkLift( sx, sy ) );

		}

	}

	// --- the port's machines -------------------------------------------------------------
	for ( const [ i, [ x, y, heading ] ] of lanes.entries() ) {

		const roll = hash( i, 3 );
		const way = heading + ( hash( i, 4 ) < 0.5 ? Math.PI : 0 );
		if ( roll < 0.16 && kinds.semi && kinds.trailer ) {

			// A tractor with its trailer behind.
			const back = ( kinds.semi.length + kinds.trailer.length ) / 2 - 2.2;
			put( 'semi', x + Math.sin( way ) * back / 2, y + Math.cos( way ) * back / 2, way, 0xffffff, 1 );
			put( 'trailer', x - Math.sin( way ) * back / 2, y - Math.cos( way ) * back / 2, way, 0xffffff, 1 );

		} else if ( roll < 0.22 ) put( 'handler', x, y, way + ( hash( i, 5 ) - 0.5 ) );
		else if ( roll < 0.27 ) put( 'forklift', x, y, way + hash( i, 5 ) * 6 );

	}

	// --- warehouse yards ----------------------------------------------------------------
	// Trailers at the loading bays, goods along the walls (works-yards.js); a port's stacks have their own.
	const stacks = ( extras?.industrial ?? [] ).filter( ( [ , kind ] ) => kind === 'containers' ).map( ( [ ring ] ) => points( ring ) );
	const taken = ( e, n, by ) => built( e, n, null, by ) || roadsNear( e, n, by ) || !! skip?.( e, n ) || claimed( e, n ) || stacks.some( p => inside( p, e, n ) ) || stands( e, n ) || !! postsBy?.( e, n, by + 0.6 )?.length;
	const yard = worksSpots( footprints, { at, taken, before: beforeDoor, has: name => !! kinds[ name ] } );
	for ( const [ name, e, n, heading ] of yard ) {

		put( name, e, n, heading );
		// (So no garden or café table is laid out under it.)
		keepStand( [ e, n, heading, kinds[ name ].width, kinds[ name ].length ] );

	}

	// --- building sites -----------------------------------------------------------------
	// Where OpenStreetMap has a building site: a painted hoarding round it, a tower crane, cabins,
	// machines, trucks, heaps and stacks, and a crew; a concrete frame going up where there's room.
	const hoarding = new Solid();
	// (A site's ground is gravel, hoarding to hoarding.)
	const gravel = new Flats( at );
	let sites = 0;
	const SITE = [ 'towercrane', 'cabins', 'excavator', 'potty', 'gravel', 'worker1', 'mixer', 'bricks', 'worker2', 'rolloff', 'loader', 'lumber', 'box20', 'worker3', 'telehandler', 'pipes', 'scissor', 'sand', 'plywood', 'skidsteer', 'worker4', 'lighttower', 'pump', 'grabtruck', 'boomlift', 'barrier', 'miniex', 'crawler', 'worker1', 'bricks', 'lumber', 'worker2' ];
	for ( const [ index, ring ] of ( extras?.sites ?? [] ).entries() ) {

		const p = points( ring );
		if ( p.length < 3 ) continue;
		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const v of p ) {

			x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y );

		}

		if ( skip?.( ( x0 + x1 ) / 2, ( y0 + y1 ) / 2 ) ) continue;
		try { gravel.ring( p, [ 0x9a917f, 0x8f8878, 0xa39a86 ][ index % 3 ], 0.05 ); } catch { /* a ring that won't triangulate keeps the ground it has */ }
		const clear = ( e, n, by ) => [ [ 0, 0 ], [ by, 0 ], [ - by, 0 ], [ 0, by ], [ 0, - by ] ].every( ( [ dx, dy ] ) => inside( p, e + dx, n + dy ) ) && ! built( e, n, null, by ) && ! roadsNear( e, n );
		let spots = [];
		for ( let x = x0 + 3; x < x1; x += 7 ) for ( let y = y0 + 3; y < y1; y += 7 ) {

			const e = x + ( hash( x, y ) - 0.5 ) * 2.5, n = y + ( hash( y, x ) - 0.5 ) * 2.5;
			if ( clear( e, n, 4 ) ) spots.push( [ e, n, hash( e + index, n ) ] );

		}

		if ( spots.length < 2 ) continue;
		spots.sort( ( a, b ) => a[ 2 ] - b[ 2 ] );
		// The frame, where there's a clear 10 m all round.
		const room = spots.length > 9 && kinds.frame ? spots.find( ( [ e, n ] ) => clear( e, n, 10 ) ) : null;
		if ( room ) {

			put( 'frame', room[ 0 ], room[ 1 ], Math.round( room[ 2 ] * 4 ) * Math.PI / 2 );
			const reach = Math.max( kinds.frame.length, kinds.frame.width ) * 0.72 + 3;
			spots = spots.filter( ( [ e, n ] ) => Math.hypot( e - room[ 0 ], n - room[ 1 ] ) > reach );

		}

		spots.slice( 0, SITE.length ).forEach( ( [ e, n, r ], k ) => put( SITE[ k ], e, n, /^(cabins|box20|rolloff|barrier|lumber|plywood|bricks|pipes)$/.test( SITE[ k ] ) ? Math.round( r * 4 ) * Math.PI / 2 : r * 6.283 ) );
		// The hoarding: plywood panels 2.4 m high along its edge (not through a building).
		const hex = HOARDING[ Math.floor( hash( index, 1 ) * HOARDING.length ) ];
		for ( let i = 0; i < p.length; i ++ ) {

			const a = p[ i ], b = p[ ( i + 1 ) % p.length ];
			const length = a.distanceTo( b );
			if ( length < 0.5 ) continue;
			const steps = Math.ceil( length / 5 ), nx = ( b.y - a.y ) / length, nz = ( b.x - a.x ) / length;
			for ( let k = 0; k < steps; k ++ ) {

				const q0 = a.clone().lerp( b, k / steps ), q1 = a.clone().lerp( b, ( k + 1 ) / steps );
				const mx = ( q0.x + q1.x ) / 2, my = ( q0.y + q1.y ) / 2, road = nearestRoad( mx, my, 20 );
				if ( built( mx, my, null, 0.4 ) || road && Math.hypot( mx - road[ 0 ], my - road[ 1 ] ) < road[ 2 ] / 2 + 0.4 ) continue;
				const g0 = at( q0.x, q0.y ), g1 = at( q1.x, q1.y );
				const corners = [ [ - q0.x, g0 - 0.2, q0.y ], [ - q1.x, g1 - 0.2, q1.y ], [ - q1.x, g1 + 2.4, q1.y ], [ - q0.x, g0 + 2.4, q0.y ] ];
				const shade = 0.92 + 0.08 * hash( index + k, i );
				hoarding.quad( ...corners, [ nx, 0, nz ], hex, shade );
				hoarding.quad( ...corners, [ - nx, 0, - nz ], hex, shade * 0.9 );

			}

		}

		sites ++;

	}

	if ( digs.position.length ) {

		const dug = digs.mesh( new MeshLambertMaterial( { vertexColors: true, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } ), 'digs' );
		dug.receiveShadow = true;
		group.add( dug );

	}

	if ( gravel.position.length ) group.add( gravel.mesh( new MeshLambertMaterial( { vertexColors: true, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } ), 'site-gravel' ) );
	if ( hoarding.size ) {

		const fence = hoarding.mesh( new MeshLambertMaterial( { vertexColors: true } ), 'hoardings' );
		fence.castShadow = true;
		fence.receiveShadow = true;
		group.add( fence );

	}

	const cells = [];
	for ( const [ name, list ] of Object.entries( copies ) ) list.build( group, cells, true, /^meter|bikerack|planter|transformer|dumpster|picnic/.test( name ) ? NEAR * 0.5 : NEAR );
	for ( const cell of cells ) cell.mesh.customDepthMaterial = depth;
	// The kerb's cars, with the car parks' and the driveways'.
	const kerbCells = [];
	kerbCars.build( group, kerbCells, false, FAR * 0.3 );
	for ( const cell of kerbCells ) {

		cells.push( cell );
		const key = `${ Math.round( - cell.x / 60 - 0.5 ) },${ Math.round( cell.z / 60 - 0.5 ) }`;
		carCells.push( { cell, x: cell.x, z: cell.z, half: cell.half, list: curbCells.get( key ) ?? [] } );

	}

	group.updateMatrixWorld = () => {};
	group.isStill = true;

	// --- the parked cars -----------------------------------------------------------------
	// A square's cars as models, made the first time it's near.
	const fitting = ( kind, size ) => Math.min( 1.03, Math.max( 0.97, size ), 5.2 / kind.length );
	const swap = square => {

		const lists = {}, where = [];
		if ( ! carPaint ) return null;
		for ( const [ e, y, n, heading, paint, size, pitch = 0, own = null ] of square.list ) {

			const name = own ?? parkedAt( e, n ), kind = fleet[ name ], hex = kind.hex ?? ( kind.painted ? paint : 0xffffff );
			used.add( name );
			lists[ name ] ??= new Copies( kind.geometry, carPaint.material );
			// (A van's a tight fit in a stall: a little smaller.)
			const fit = own ? size : fitting( kind, size );
			where.push( [ name, lists[ name ].count ] );
			lists[ name ].add( 0, y, 0, heading, pitch, fit, fit, fit, hex );
			lists[ name ].spots ??= [];
			lists[ name ].spots.push( e, n );
			stand( `car-${ name }`, e, y, n, heading, pitch, fit, hex );

		}

		const meshes = [], byName = {};
		for ( const [ name, list ] of Object.entries( lists ) ) {

			// (One mesh for the square: Copies keys its meshes by where they are, so they're put at
			// the origin and moved after.)
			const made = [];
			const holder = new Group();
			list.build( holder, made, true );
			const mesh = made[ 0 ].mesh;
			const m = new Matrix4();
			for ( let i = 0; i < mesh.count; i ++ ) {

				mesh.getMatrixAt( i, m );
				m.elements[ 12 ] = - list.spots[ i * 2 ];
				m.elements[ 14 ] = list.spots[ i * 2 + 1 ];
				mesh.setMatrixAt( i, m );

			}

			mesh.instanceMatrix.needsUpdate = true;
			mesh.customDepthMaterial = carPaint.depth;
			mesh.computeBoundingSphere();
			group.add( mesh );
			mesh.updateWorldMatrix( false, false );
			meshes.push( mesh );
			byName[ name ] = mesh;

		}

		// (Which copy is which car, for knocking one away: smash.js. One that's away already goes.)
		square.slots = where.map( ( [ name, i ] ) => [ byName[ name ], i ] );
		square.gone?.forEach( ( state, i ) => { if ( state?.down ) lift( square.slots[ i ], state, 'model', true ); } );
		moved = null;
		return meshes;

	};

	// --- knocked away (smash.js) ---------------------------------------------------------
	// A parked car driven into goes flying: its plain copy, its model and its close-up all go, and
	// come back with it.
	const smash = smashing();
	const none = new Matrix4().makeScale( 0, 0, 0 );
	const lift = ( slot, state, which, gone ) => {

		if ( ! slot || ! slot[ 0 ] ) return;
		const [ mesh, i ] = slot;
		if ( gone ) {

			state[ which ] = new Matrix4();
			mesh.getMatrixAt( i, state[ which ] );
			mesh.setMatrixAt( i, none );

		} else if ( state[ which ] ) mesh.setMatrixAt( i, state[ which ] ), state[ which ] = null;
		mesh.instanceMatrix.needsUpdate = true;

	};

	const plainCar = carGeometry();
	if ( smash ) for ( const square of carCells ) {

		const mesh = square.cell.mesh;
		if ( ! mesh?.isInstancedMesh || mesh.count !== square.list.length ) continue;
		square.gone = [];
		const probe = new Matrix4();
		square.list.forEach( ( [ e, y, n, heading, hex, size, pitch = 0, own = null ], i ) => {

			mesh.getMatrixAt( i, probe );
			if ( Math.abs( probe.elements[ 12 ] + e ) > 0.5 || Math.abs( probe.elements[ 14 ] - n ) > 0.5 ) return;
			const state = square.gone[ i ] = { down: false, plain: null, model: null };
			smash.add( {
				e, n, y, name: 'car', heading, long: own ? fleet[ own ].length / 2 - 0.9 : 1.4,
				hide( gone ) {

					state.down = gone;
					lift( [ mesh, i ], state, 'plain', gone );
					lift( square.slots?.[ i ], state, 'model', gone );

				},
				make() {

					const kit = fleet[ own ?? parkedAt( e, n ) ];
					const fit = kit && ! own ? fitting( kit, size ) : size;
					const matrix = new Matrix4().compose( new Vector3( - e, y, n ), new Quaternion().setFromEuler( new Euler( - pitch, - heading, 0, 'YXZ' ) ), new Vector3( fit, fit, fit ) );
					return { geometry: kit?.geometry ?? plainCar, material: null, own: kit ? fleetPaint( models.fleet.map, null, kit.hex ?? ( kit.painted ? hex : 0xffffff ) ).material : null, hex, matrix };

				},
			} );

		} );

	}

	// --- close up ------------------------------------------------------------------------
	// The copies within CLOSE m of the camera as their close-up models: a mesh per material per
	// model, filled again whenever the camera's moved a metre (the plain copies there aren't drawn:
	// see paint()).
	const nearCars = models.fleet ? fleetPaint( models.fleet.map ).material : null;
	let nearKinds = TOUCH ? null : Object.fromEntries( Object.entries( fleet ).map( ( [ name, kind ] ) => [ `car-${ name }`, [ { geometry: kind.close, material: nearCars, body: true } ] ] ) );
	let moved = null, seen = 0;
	const closeUps = {};
	const closeGroup = new Group();
	group.add( closeGroup );
	if ( ! TOUCH ) loadNearModels().then( loaded => {

		nearKinds = { ...loaded, ...nearKinds };
		moved = null;
		// (Made now, not as each kind's first come close to: what they need is readied with the rest, arrivals.js.)
		for ( const name of new Set( [ ...standing.values() ].flat().map( one => one[ 0 ] ) ) ) if ( nearKinds[ name ] ) closeOf( name );

	} ).catch( err => console.warn( 'City Drive: no close-up models', err ) );
	const CAP = 96;
	const m = new Matrix4(), q = new Quaternion(), v = new Vector3(), scale = new Vector3(), euler = new Euler( 0, 0, 0, 'YXZ' ), colour = new Color();
	const closeOf = name => closeUps[ name ] ??= { count: 0, meshes: nearKinds[ name ].map( part => {

		const mesh = new InstancedMesh( part.geometry, part.material, CAP );
		mesh.body = part.body;
		if ( mesh.body ) mesh.setColorAt( 0, colour );
		mesh.count = 0;
		mesh.visible = false;
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		mesh.frustumCulled = false;
		closeGroup.add( mesh );
		mesh.updateWorldMatrix( false, false );
		return mesh;

	} ) };
	const closeUp = ( cx, cz ) => {

		// (Asked of a copy by where it is in the scene.)
		close.value.set( cx - dx, cz + dy, CLOSE );
		for ( const entry of Object.values( closeUps ) ) entry.count = 0;
		const ce = Math.floor( - cx / 24 ), cn = Math.floor( cz / 24 ), reach = Math.ceil( CLOSE / 24 );
		for ( let dx = - reach; dx <= reach; dx ++ ) for ( let dy = - reach; dy <= reach; dy ++ ) {

			for ( const [ name, e, y, n, heading, pitch, size, hex ] of standing.get( `${ ce + dx },${ cn + dy }` ) ?? [] ) {

				if ( Math.hypot( - e - cx, n - cz ) >= CLOSE || ! nearKinds[ name ] || smash?.isDown( e, n ) ) continue;
				const entry = closeOf( name );
				if ( entry.count >= CAP ) continue;
				q.setFromEuler( euler.set( - pitch, - heading, 0 ) );
				m.compose( v.set( - e, y, n ), q, scale.setScalar( size ) );
				for ( const mesh of entry.meshes ) {

					mesh.setMatrixAt( entry.count, m );
					if ( mesh.body ) mesh.setColorAt( entry.count, colour.setHex( hex ) );

				}

				entry.count ++;

			}

		}

		for ( const entry of Object.values( closeUps ) ) for ( const mesh of entry.meshes ) {

			mesh.count = entry.count;
			mesh.visible = entry.count > 0;
			mesh.instanceMatrix.needsUpdate = true;
			if ( mesh.instanceColor ) mesh.instanceColor.needsUpdate = true;

		}

	};

	return {
		group, used, stands, yard, parked: carCells,
		// More parked cars to swap for models close up (parkade.js's, built after these).
		addCars( square ) {

			carCells.push( square );

		},
		// (And ones put away again, with the models that stood for them.)
		dropCars( square ) {

			const i = carCells.indexOf( square );
			if ( i >= 0 ) carCells.splice( i, 1 );
			for ( const mesh of square.models ?? [] ) { mesh.removeFromParent(); mesh.dispose(); }

		},
		buses,
		count: { parked: parkedCount, sites, roadworks, lanes: lanes.length, models: Object.fromEntries( Object.entries( copies ).map( ( [ name, list ] ) => [ name, list.count ] ) ) },
		update( camera ) {

			for ( const cell of cells ) cell.mesh.visible = ! cell.swapped && Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half;
			for ( const square of carCells ) {

				const near = Math.hypot( square.x - camera.x, square.z - camera.z ) < CARS_TO + square.half;
				if ( near && square.models === undefined ) square.models = swap( square );
				if ( ! square.models ) continue;
				square.cell.swapped = near;
				if ( near ) square.cell.mesh.visible = false;
				for ( const mesh of square.models ) mesh.visible = near;

			}

			if ( smash && smash.version !== seen ) seen = smash.version, moved = null;
			if ( nearKinds && ( ! moved || Math.hypot( camera.x - moved.x, camera.z - moved.z ) > 1 ) ) {

				moved = { x: camera.x, z: camera.z };
				closeUp( camera.x, camera.z );

			}

		},
	};

}
