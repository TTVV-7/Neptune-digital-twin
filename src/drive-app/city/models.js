import { Box3, BufferAttribute, BufferGeometry, Group, Matrix4, MeshLambertMaterial, Vector2, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Copies, buildingTest } from './district.js';
import { PAINTS, carGeometry } from './extras.js';

// The construction library's models about the city (scripts/make-city-models.mjs thins three dozen
// of World Drive Build's into kit/street.glb, each one mesh with its colours on its points):
// - parked cars: along the kerbs of the residential streets, and near the camera each plain box of
//   a car (these, extras.js's car parks, district.js's driveways) is swapped for a sedan, a
//   crossover or a pickup in the same paint, with a truck, a tow truck or a school bus now and then;
// - main streets: people on the sidewalks, parking meters, bike racks and a bike-share dock,
//   planters, a food cart; shelters at the bus stops and a bus standing at a few;
// - back lanes: bins;
// - the port: trucks with trailers, container handlers and forklifts in the terminals' lanes;
// - the railway: a locomotive and its cars standing on some of the tracks.
// All instanced, a mesh per square, shown only near (buses and trains from further off). None of it
// is solid.

const URL = 'cities/kit/street.glb';
const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CARS_TO = TOUCH ? 60 : 95;
const NEAR = TOUCH ? 170 : 300;
const FAR = TOUCH ? 600 : 1100;
const CARS = [ 'sedan', 'suv', 'sedan', 'suv', 'service', 'suv', 'sedan', 'suv' ];
const TRUCKS = [ 'boxtruck', 'flatbed', 'tow', 'boxtruck', 'ambulance' ];
// What's seen from far off.
const BIG = new Set( [ 'bus' ] );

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

let loading = null;

// { kinds: { name: { geometry, length, width, height } }, credits }: each model's one mesh, standing
// on y = 0 with its middle over the origin, its front along +z.
export function loadModels() {

	loading ??= Promise.all( [
		new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).loadAsync( URL ),
		fetch( URL.replace( /glb$/, 'json' ) ).then( res => ( res.ok ? res.json() : [] ) ).catch( () => [] ),
	] ).then( ( [ gltf, credits ] ) => {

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

		return { kinds, credits };

	} );
	return loading;

}

// The models' material: their own colours, but where a model is pure white (a car's paint) the
// copy's colour instead of white times it.
function paint() {

	const material = new MeshLambertMaterial( { vertexColors: true } );
	material.onBeforeCompile = shader => {

		shader.vertexShader = shader.vertexShader.replace( '#include <color_vertex>', /* glsl */`#include <color_vertex>
			#if defined( USE_INSTANCING_COLOR ) && defined( USE_COLOR )
				vColor.rgb = mix( color.rgb, instanceColor.rgb, step( 0.97, min( color.r, min( color.g, color.b ) ) ) );
			#endif` );

	};

	material.customProgramCacheKey = () => 'city-models';
	return material;

}

/**
 * @param models loadModels()'s
 * @param extras make-extras.py's file (its rails)
 * @param at the ground's height at (east, north)
 * @param footprints build.js's
 * @param carCells extras.js's and district.js's parked cars, a square at a time
 * @param lanes district.js's spots in the terminals' lanes
 */
export function buildModels( models, extras, at, footprints, { skip = null, roadsNear = () => false, nearestRoad = () => null, onWalk = null, roads = [], stops = null, carCells = [], lanes = [] } = {} ) {

	const { kinds } = models;
	const group = new Group();
	group.name = 'models';
	const material = paint();
	const built = buildingTest( footprints );
	const copies = {};
	const used = new Set();
	const put = ( name, e, n, heading, hex = 0xffffff, size = 1, lift = 0 ) => {

		if ( ! kinds[ name ] ) return;
		copies[ name ] ??= new Copies( kinds[ name ].geometry, material );
		copies[ name ].add( e, at( e, n ) + lift, n, heading, 0, size, size, size, hex );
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
	const walkLift = ( x, y ) => ( onWalk?.( x, y ) ? 0.36 : 0 );
	let parkedCount = 0, people = 0;
	for ( const [ id, road ] of roads.entries() ) {

		const [ , width, kind, decks ] = road;
		if ( kind === 'path' || decks ) continue;
		const p = lines[ id ];
		const lane = kind === 'minor' && width <= 5.5, street = kind === 'minor' && width >= 7 && width <= 15, main = width >= 10 && width <= 18;
		if ( ! lane && ! street && ! main ) continue;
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

		for ( const side of [ - 1, 1 ] ) {

			if ( street ) {

				// Cars parked along a residential street, in runs with gaps (driveways, hydrants).
				for ( let d = 14; d < total - 14; d += 6.3 ) {

					const n = id * 131 + Math.round( d / 6.3 ) * 7 + side;
					if ( hash( Math.floor( d / 44 ) + id, side + 2 ) < 0.3 || hash( n, 1 ) > ( width > 9.5 ? 0.38 : 0.52 ) ) continue;
					const spot = along( d, side * ( width / 2 - 1.15 ) );
					if ( ! spot || skip?.( spot[ 0 ], spot[ 1 ] ) || crossing( spot[ 0 ], spot[ 1 ], id, width / 2 + 7 ) ) continue;
					const [ x, y, heading ] = spot;
					const ahead = along( Math.min( total, d + 2 ), side * ( width / 2 - 1.15 ) ) ?? spot;
					const slope = Math.atan2( at( ahead[ 0 ], ahead[ 1 ] ) - at( x, y ), 2 );
					// (On the right of the road, facing along it.)
					const way = side > 0 ? heading : heading + Math.PI, pitch = side > 0 ? slope : - slope;
					const size = 0.92 + hash( n, 5 ) * 0.14;
					const hex = PAINTS[ Math.floor( hash( n, 4 ) * PAINTS.length ) ];
					kerbCars.add( x, at( x, y ) + 0.05, y, way, pitch, size, size, size, hex );
					const key = `${ Math.floor( x / 60 ) },${ Math.floor( y / 60 ) }`;
					if ( ! curbCells.has( key ) ) curbCells.set( key, [] );
					curbCells.get( key ).push( [ x, at( x, y ) + 0.05, y, way, hex, size, pitch, hash( n, 6 ) ] );
					parkedCount ++;

				}

			}

			if ( lane && side > 0 ) {

				// A back lane: bins against the fences.
				for ( let d = 12; d < total - 12; d += 19 ) {

					if ( hash( id * 17 + d, 3 ) > 0.3 ) continue;
					const spot = along( d, ( hash( id, d ) < 0.5 ? 1 : - 1 ) * ( width / 2 + 0.9 ) );
					if ( ! spot || skip?.( spot[ 0 ], spot[ 1 ] ) || built( spot[ 0 ], spot[ 1 ], null, 0.3 ) || crossing( spot[ 0 ], spot[ 1 ], id, 7 ) ) continue;
					put( 'dumpster', spot[ 0 ], spot[ 1 ], spot[ 2 ] + Math.PI / 2 + ( hash( id, d + 1 ) - 0.5 ) * 0.3 );

				}

			}

			if ( main ) {

				// A main street's sidewalk: people, and now and then a bike rack, planters, a meter,
				// a food cart, a parklet's tables.
				for ( let d = 10; d < total - 10; d += 7 ) {

					const n = id * 53 + Math.round( d / 7 ) * 11 + side * 3;
					const roll = hash( n, 1 );
					if ( roll > 0.5 ) continue;
					const out = width / 2 + 1.4 + hash( n, 2 ) * 1.6;
					const spot = along( d, side * out );
					if ( ! spot ) continue;
					const [ x, y, heading ] = spot;
					if ( skip?.( x, y ) || built( x, y, null, 0.5 ) || roadsNear( x, y ) && crossing( x, y, id, out + 2 ) ) continue;
					const lift = walkLift( x, y );
					if ( roll < 0.3 ) {

						put( `walker${ 1 + Math.floor( hash( n, 3 ) * 6 ) }`, x, y, heading + ( hash( n, 4 ) < 0.5 ? 0 : Math.PI ) + ( hash( n, 5 ) - 0.5 ) * 0.5, 0xffffff, 0.94 + hash( n, 6 ) * 0.1, lift );
						people ++;

					} else {

						const kerbside = along( d, side * ( width / 2 + 0.75 ) );
						const [ kx, ky ] = kerbside;
						if ( built( kx, ky, null, 0.3 ) ) continue;
						const thing = roll < 0.37 ? 'meter' : roll < 0.42 ? 'bikerack' : roll < 0.46 ? 'planter' : roll < 0.475 ? 'cart' : roll < 0.485 ? 'bikeshare' : roll < 0.493 ? 'picnic' : 'transformer';
						put( thing, kx, ky, heading + ( thing === 'meter' || thing === 'cart' ? ( side > 0 ? - Math.PI / 2 : Math.PI / 2 ) : 0 ), 0xffffff, 1, walkLift( kx, ky ) );

					}

				}

			}

		}

	}

	// Bus stops: a shelter at most, a bus standing at a few.
	for ( let i = 0; i + 1 < ( stops?.length ?? 0 ); i += 2 ) {

		const x = stops[ i ] / 10, y = stops[ i + 1 ] / 10;
		const road = nearestRoad( x, y, 25 );
		if ( ! road || skip?.( x, y ) ) continue;
		const [ rx, ry, width, ux, uy ] = road;
		const side = Math.sign( ( x - rx ) * uy - ( y - ry ) * ux ) || 1;
		const heading = Math.atan2( ux, uy );
		const place = ( out, back ) => [ rx + uy * side * out + ux * back, ry - ux * side * out + uy * back ];
		if ( hash( i, 1 ) < 0.6 ) {

			const [ sx, sy ] = place( width / 2 + 2.6, 4 );
			if ( ! built( sx, sy, null, 1 ) && ! roadsNear( sx, sy ) ) put( 'shelter', sx, sy, heading + ( side > 0 ? Math.PI : 0 ), 0xffffff, 1, walkLift( sx, sy ) );

		}

		if ( hash( i, 2 ) < 0.1 && width >= 7 ) {

			const [ bx, by ] = place( width / 2 - 1.7, - 3 );
			put( 'bus', bx, by, side > 0 ? heading : heading + Math.PI, 0xffffff, 1, 0.05 );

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

	// --- trains --------------------------------------------------------------------------
	let trains = 0;
	for ( const [ index, line ] of ( extras?.rails ?? [] ).entries() ) {

		if ( hash( index, 7 ) > 0.13 || ! kinds.locomotive ) continue;
		const p = points( line );
		let total = 0;
		for ( let i = 0; i < p.length - 1; i ++ ) total += p[ i ].distanceTo( p[ i + 1 ] );
		if ( total < 110 ) continue;
		// The point a distance along it, and its heading there.
		const along = d => {

			for ( let i = 0; i < p.length - 1; i ++ ) {

				const length = p[ i ].distanceTo( p[ i + 1 ] );
				if ( d <= length ) return [ p[ i ].x + ( p[ i + 1 ].x - p[ i ].x ) * d / length, p[ i ].y + ( p[ i + 1 ].y - p[ i ].y ) * d / length, Math.atan2( p[ i + 1 ].x - p[ i ].x, p[ i + 1 ].y - p[ i ].y ) ];
				d -= length;

			}

			return null;

		};

		const wagon = hash( index, 8 ) < 0.5 ? 'gondola' : 'centerbeam';
		const cars = Math.min( 9, Math.floor( ( total - 40 ) / ( ( kinds[ wagon ]?.length ?? 16 ) + 1 ) ) );
		let d = 12 + hash( index, 9 ) * Math.max( 0, total - 40 - cars * 17 );
		for ( let k = 0; k <= cars; k ++ ) {

			const name = k === 0 && hash( index, 10 ) < 0.7 ? 'locomotive' : wagon;
			const length = kinds[ name ]?.length ?? 16;
			const spot = along( d + length / 2 );
			d += length + 1;
			if ( ! spot || skip?.( spot[ 0 ], spot[ 1 ] ) || built( spot[ 0 ], spot[ 1 ] ) || roadsNear( spot[ 0 ], spot[ 1 ] ) ) continue;
			put( name, spot[ 0 ], spot[ 1 ], spot[ 2 ], 0xffffff, 1, 0.28 );

		}

		trains ++;

	}

	const cells = [];
	for ( const [ name, list ] of Object.entries( copies ) ) list.build( group, cells, true, BIG.has( name ) ? FAR : /^walker|meter|bikerack|planter|transformer|dumpster|picnic/.test( name ) ? NEAR * 0.5 : NEAR );
	// The kerb's cars, with the car parks' and the driveways'.
	const kerbCells = [];
	kerbCars.build( group, kerbCells, false, FAR * 0.3 );
	for ( const cell of kerbCells ) {

		cells.push( cell );
		const key = `${ Math.round( - cell.x / 60 - 0.5 ) },${ Math.round( cell.z / 60 - 0.5 ) }`;
		carCells.push( { cell, x: cell.x, z: cell.z, half: cell.half, list: curbCells.get( key ) ?? [] } );

	}

	group.updateMatrixWorld = () => {};

	// --- the parked cars -----------------------------------------------------------------
	// A square's cars as models, made the first time it's near.
	const swap = square => {

		const lists = {};
		for ( const [ e, y, n, heading, hex, size, pitch = 0, roll = 1 ] of square.list ) {

			// (At the kerb, a truck now and then.)
			const name = roll < 0.07 ? TRUCKS[ Math.floor( roll / 0.07 * TRUCKS.length ) ] : CARS[ Math.floor( hash( e, n ) * CARS.length ) ];
			used.add( name );
			if ( ! kinds[ name ] ) return null;
			lists[ name ] ??= new Copies( kinds[ name ].geometry, material );
			// (A van's a tight fit in a stall: a little smaller.)
			const fit = roll < 0.07 ? 1 : size * Math.min( 1, 4.9 / kinds[ name ].length );
			lists[ name ].add( 0, y, 0, heading, pitch, fit, fit, fit, hex );
			lists[ name ].spots ??= [];
			lists[ name ].spots.push( e, n );

		}

		const meshes = [];
		for ( const list of Object.values( lists ) ) {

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
			mesh.computeBoundingSphere();
			mesh.updateMatrixWorld( true );
			group.add( mesh );
			meshes.push( mesh );

		}

		return meshes;

	};

	return {
		group, used,
		count: { parked: parkedCount, people, trains, lanes: lanes.length, models: Object.fromEntries( Object.entries( copies ).map( ( [ name, list ] ) => [ name, list.count ] ) ) },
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

		},
	};

}
