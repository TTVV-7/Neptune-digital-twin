import { buildTracks } from './tracks.js';
import {
	BoxGeometry, BufferAttribute, BufferGeometry, Color, Euler, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh,
	MeshLambertMaterial, Quaternion, Vector2, Vector3,
} from 'three';
import { PAINTS, carGeometry } from './extras.js';
import { register } from './smash.js';
import { FENCE_STYLES } from './fences.js';
import { STYLES } from './village-plan.js';
import { bush, paintedMaterial } from './bushes.js';
import { LEAVES } from './foliage.js';
import { taken } from './lists.js';
import { flowerbeds } from './flowerbeds.js';
import { whole } from './slices.js';
import { apronSlabs } from './apron.js';

// What makes a port a port and a street of houses a neighbourhood. None of it is mapped building by
// building: it's made up from what OpenStreetMap does say (scripts/make-extras.py), the same way
// for any city.
// - Ports: stacks of shipping containers in rows and lanes over a container terminal's ground,
//   ship-to-shore gantry cranes along the mapped crane rails, silos and tanks as round shells,
//   and railway tracks. All solid.
// - Houses: each one gets a front path from its door to the street, steps or a porch, a hedge,
//   fence or low wall along the front of its lot, shrubs under the windows, and some a driveway
//   with a car on it. These are instanced boxes, a mesh per 200 m square, shown only near, and
//   not solid (a hedge shouldn't wreck a car).

const CELL = 200;
const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const YARDS_TO = TOUCH ? 150 : 280;
// Within this (m, to a 100 m square's middle) the fences, walls and hedges are their real shapes
// (fences.js); further out, plain boxes.
const FENCE_CELL = 100;
const FENCES_NEAR = TOUCH ? 50 : 90;
const BOX_PAINT = [ 0x9c3b2e, 0x9c3b2e, 0x1f4e79, 0x1f4e79, 0x2f6b4f, 0xc9772b, 0x8a8d90, 0xd8d6cf, 0x6b2f2a, 0x2a6f8f, 0xb89a2c, 0x3b3f45 ];
const CRANE_PAINT = [ 0xc4472b, 0x2c5f9e, 0xd99a1e ];
const SHRUBS = [ 0x3f6d35, 0x355e2e, 0x4f7d3e, 0x6a8a3c, 0xb0577a, 0xc9b24a ];
const PATHS = [ 0xb9b6ad, 0xa7a49c, 0xc7c2b6, 0x9a7f6c ];

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const pick = ( list, a, b ) => list[ Math.floor( hash( a, b ) * list.length ) % list.length ];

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

// A shape's frame along its longest side: its direction, the one across, and its extent in both.
export function frame( p, way = null ) {

	// (`way`: the direction asked for, rad.)
	let dir = way === null ? null : new Vector2( Math.cos( way ), Math.sin( way ) ), longest = 0;
	if ( ! dir ) for ( let i = 0; i < p.length; i ++ ) {

		const d = p[ ( i + 1 ) % p.length ].clone().sub( p[ i ] );
		if ( d.length() > longest ) {

			longest = d.length();
			dir = d.normalize();

		}

	}

	if ( ! dir ) return null;
	const across = new Vector2( - dir.y, dir.x );
	let u0 = Infinity, u1 = - Infinity, v0 = Infinity, v1 = - Infinity;
	for ( const q of p ) {

		u0 = Math.min( u0, q.dot( dir ) ); u1 = Math.max( u1, q.dot( dir ) );
		v0 = Math.min( v0, q.dot( across ) ); v1 = Math.max( v1, q.dot( across ) );

	}

	return { dir, across, u0, u1, v0, v1 };

}

// Coloured faces with their own normals (flat walls, round shells), as one mesh.
export class Solid {

	constructor() {

		this.position = [];
		this.normal = [];
		this.color = [];
		this.c = new Color();

	}

	// Four corners in the scene's frame ([ x, y, z ]), the way it faces, its colour (and a shade).
	quad( a, b, c, d, n, hex, shade = 1 ) {

		const ux = b[ 0 ] - a[ 0 ], uy = b[ 1 ] - a[ 1 ], uz = b[ 2 ] - a[ 2 ], vx = c[ 0 ] - a[ 0 ], vy = c[ 1 ] - a[ 1 ], vz = c[ 2 ] - a[ 2 ];
		const facing = ( uy * vz - uz * vy ) * n[ 0 ] + ( uz * vx - ux * vz ) * n[ 1 ] + ( ux * vy - uy * vx ) * n[ 2 ];
		const corners = facing >= 0 ? [ a, b, c, a, c, d ] : [ a, c, b, a, d, c ];
		this.c.setHex( hex ).multiplyScalar( shade );
		for ( const q of corners ) {

			this.position.push( q[ 0 ], q[ 1 ], q[ 2 ] );
			this.normal.push( n[ 0 ], n[ 1 ], n[ 2 ] );
			this.color.push( this.c.r * 255, this.c.g * 255, this.c.b * 255 );

		}

	}

	// A box: its middle (east, north), bottom and top, its direction, half its length along that
	// and half its width across.
	box( e, n, y0, y1, dir, halfL, halfW, hex, top = hex ) {

		const ax = - dir.y, ay = dir.x;
		const at = ( l, w, y ) => [ - ( e + dir.x * l + ax * w ), y, n + dir.y * l + ay * w ];
		const sides = [
			[ [ halfL, - halfW ], [ halfL, halfW ], [ - dir.x, 0, dir.y ], 0.86 ],
			[ [ - halfL, halfW ], [ - halfL, - halfW ], [ dir.x, 0, - dir.y ], 0.86 ],
			[ [ halfL, halfW ], [ - halfL, halfW ], [ - ax, 0, ay ], 1 ],
			[ [ - halfL, - halfW ], [ halfL, - halfW ], [ ax, 0, - ay ], 1 ],
		];
		for ( const [ a, b, normal, shade ] of sides ) this.quad( at( a[ 0 ], a[ 1 ], y0 ), at( b[ 0 ], b[ 1 ], y0 ), at( b[ 0 ], b[ 1 ], y1 ), at( a[ 0 ], a[ 1 ], y1 ), normal, hex, shade );
		this.quad( at( - halfL, - halfW, y1 ), at( halfL, - halfW, y1 ), at( halfL, halfW, y1 ), at( - halfL, halfW, y1 ), [ 0, 1, 0 ], top );

	}

	// A round shell from one ring to another (a silo's wall, its cone of a roof).
	shell( e, n, y0, y1, r0, r1, hex, sides = 14 ) {

		const slope = ( r0 - r1 ) / Math.max( 0.01, y1 - y0 );
		for ( let i = 0; i < sides; i ++ ) {

			const a0 = i / sides * Math.PI * 2, a1 = ( i + 1 ) / sides * Math.PI * 2, am = ( a0 + a1 ) / 2;
			const spot = ( a, r, y ) => [ - ( e + Math.cos( a ) * r ), y, n + Math.sin( a ) * r ];
			const normal = new Vector3( - Math.cos( am ), slope, Math.sin( am ) ).normalize();
			this.quad( spot( a0, r0, y0 ), spot( a1, r0, y0 ), spot( a1, r1, y1 ), spot( a0, r1, y1 ), [ normal.x, normal.y, normal.z ], hex, 0.9 + 0.1 * Math.cos( am * 3 ) );

		}

	}

	get size() {

		return this.made ?? this.position.length / 9;

	}

	mesh( material, name ) {

		this.made = this.size;
		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( taken( this, 'position' ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( taken( this, 'normal' ), 3 ) );
		geometry.setAttribute( 'color', new BufferAttribute( taken( this, 'color', Uint8Array ), 3, true ) );
		const mesh = new Mesh( geometry, material );
		mesh.name = name;
		return mesh;

	}

}

// Many copies of one shape, a mesh per 200 m square.
// (The yards' shapes, each made once, however many squares have yards: dress.js.)
const shapes = new Map();
const shapeOf = ( name, make ) => { if ( ! shapes.has( name ) ) shapes.set( name, make() ); return shapes.get( name ); };

export class Copies {

	// (`upright`: on a slope the thing follows the ground along its foot but stands straight, as a gravestone or a fence post does.)
	constructor( geometry, material, size = CELL, upright = false ) {

		this.size = size;
		this.upright = upright;
		this.geometry = geometry;
		this.material = material;
		this.lists = new Map();
		this.count = 0;

	}

	// Its place, heading (from north, clockwise), pitch (nose up), size across, up and along, colour.
	add( e, y, n, heading, pitch, sx, sy, sz, hex ) {

		const key = `${ Math.floor( e / this.size ) },${ Math.floor( n / this.size ) }`;
		let list = this.lists.get( key );
		if ( ! list ) this.lists.set( key, list = [] );
		list.push( e, y, n, heading, pitch, sx, sy, sz, hex );
		this.count ++;

	}

	build( ...args ) { whole( this.building( ...args ) ); }

	// (A square at a time: slices.js.)
	* building( group, cells, shadow = false, range = undefined ) {

		const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), v = new Vector3(), euler = new Euler( 0, 0, 0, 'YXZ' ), colour = new Color();
		for ( const [ key, list ] of this.lists ) {

			const mesh = new InstancedMesh( this.geometry, this.material, list.length / 9 );
			for ( let i = 0; i < list.length; i += 9 ) {

				// (The scene's x is west: a heading from north, clockwise, turns the other way.)
				q.setFromEuler( euler.set( this.upright ? 0 : - list[ i + 4 ], - list[ i + 3 ], 0 ) );
				m.compose( v.set( - list[ i ], list[ i + 1 ], list[ i + 2 ] ), q, s.set( list[ i + 5 ], list[ i + 6 ], list[ i + 7 ] ) );
				if ( this.upright ) m.elements[ 9 ] = Math.tan( list[ i + 4 ] ) * list[ i + 7 ];
				mesh.setMatrixAt( i / 9, m );
				mesh.setColorAt( i / 9, colour.setHex( list[ i + 8 ] ) );

			}

			mesh.computeBoundingSphere();
			mesh.castShadow = shadow;
			mesh.receiveShadow = true;
			mesh.visible = false;
			const [ cx, cy ] = key.split( ',' ).map( Number );
			register( this, mesh, list );
			cells.push( { mesh, list, range, half: this.size * 0.7, x: - ( cx + 0.5 ) * this.size, z: ( cy + 0.5 ) * this.size } );
			group.add( mesh );
			yield;

		}

	}

}

// ( e, n ) => true out on one of a place's mapped paved squares ( its `hard` ): the houses round the Grand Place have no gardens on it.
export function squareTest( hard ) {

	const boxed = ( hard ?? [] ).map( ring => {

		const box = [ Infinity, Infinity, - Infinity, - Infinity ];
		for ( let i = 0; i < ring.length; i += 2 ) { box[ 0 ] = Math.min( box[ 0 ], ring[ i ] ); box[ 1 ] = Math.min( box[ 1 ], ring[ i + 1 ] ); box[ 2 ] = Math.max( box[ 2 ], ring[ i ] ); box[ 3 ] = Math.max( box[ 3 ], ring[ i + 1 ] ); }
		return [ ring, box ];

	} );
	return ( e, n ) => boxed.some( ( [ ring, box ] ) => {

		const x = e * 10, y = n * 10;
		if ( x < box[ 0 ] || y < box[ 1 ] || x > box[ 2 ] || y > box[ 3 ] ) return false;
		let on = false;
		for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ( ring[ i + 1 ] > y ) !== ( ring[ j + 1 ] > y ) && x < ( ring[ j ] - ring[ i ] ) * ( y - ring[ i + 1 ] ) / ( ring[ j + 1 ] - ring[ i + 1 ] ) + ring[ i ] ) on = ! on;
		return on;

	} );

}

// Whether a spot is in a building (or, with a margin, within that of its box), other than `but`:
// ( east, north, but, margin ) => boolean, from build.js's footprints.
// (Made once for a list of buildings, however many builders ask for it.)
const buildingTests = new WeakMap();
export function buildingTest( footprints ) {

	const kept = footprints && buildingTests.get( footprints );
	if ( kept?.count === footprints?.length && kept ) return kept.test;
	const test = makeBuildingTest( footprints );
	if ( footprints ) buildingTests.set( footprints, { count: footprints.length, test } );
	return test;

}

function makeBuildingTest( footprints ) {

	const grid = new Map();
	for ( const f of footprints ?? [] ) {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const v of f.p ) {

			x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y );

		}

		f.box = [ x0, y0, x1, y1 ];
		for ( let x = Math.floor( x0 / 40 ); x <= Math.floor( x1 / 40 ); x ++ ) for ( let y = Math.floor( y0 / 40 ); y <= Math.floor( y1 / 40 ); y ++ ) {

			const key = x * 65536 + y;
			if ( ! grid.has( key ) ) grid.set( key, [] );
			grid.get( key ).push( f );

		}

	}

	const test = ( x, y, but = null, margin = 0 ) => {

		const list = grid.get( Math.floor( x / 40 ) * 65536 + Math.floor( y / 40 ) );
		if ( ! list ) return false;
		for ( const f of list ) {

			const { box } = f;
			if ( x < box[ 0 ] - margin || x > box[ 2 ] + margin || y < box[ 1 ] - margin || y > box[ 3 ] + margin || f === but ) continue;
			if ( margin || inside( f.p, x, y ) ) return true;

		}

		return false;

	};

	// (All the buildings a spot's in.)
	test.of = ( x, y ) => ( grid.get( Math.floor( x / 40 ) * 65536 + Math.floor( y / 40 ) ) ?? [] ).filter( f => x >= f.box[ 0 ] && x <= f.box[ 2 ] && y >= f.box[ 1 ] && y <= f.box[ 3 ] && inside( f.p, x, y ) );
	return test;

}

/**
 * @param extras make-extras.py's file
 * @param at the ground's height at (east, north)
 * @param footprints build.js's footprints (`house` ones get a yard)
 * @param crooked place.js's (flowerbeds.js)
 * @param fences place.js's yardFences (village-plan.js): then no house has one of its own at the street
 * @param skip (east, north) => true where nothing should be put (the hand-made block)
 * @param laid the same for railway tracks, which run on through a port's own ground
 * @param roadsNear (east, north) => true on or by a road (build.js's roadGrid)
 * @param nearestRoad build.js's roadIndex
 * @param shop (east, north) => true right before a shop (shops.js's `before`)
 * @param ground the city's ground, for the port's concrete to be laid on
 */
export const buildDistrict = ( ...args ) => whole( districtParts( ...args ) );

// The same, a part at a time (slices.js).
export function* districtParts( extras, at, footprints, { crooked = null, fences = null, skip = null, laid = skip, roadsNear = () => false, nearestRoad = () => null, nearestStreet = nearestRoad, shop = null, ground = null, modelled = false, timber = false, onWalk = null } = {} ) {

	const colliders = new Group();
	colliders.name = 'district';
	const group = new Group();
	group.name = 'yards';
	const built = buildingTest( footprints );
	// Spots in the terminals' lanes ([ east, north, heading ]), for models.js's trucks and handlers.
	const lanes = [];

	// --- the port ------------------------------------------------------------------------
	const port = new Solid();
	// A crane's rails: along a quay (the sea within 50 m of one side) it's a ship-to-shore crane's,
	// and nothing is stacked there; inland it's a yard gantry's, which straddles the stacks.
	const cranes = ( extras?.cranes ?? [] ).map( ring => frame( points( ring ) ) ).filter( c => c && c.v1 - c.v0 < 42 && c.u1 - c.u0 > 60 );
	for ( const c of cranes ) {

		const um = ( c.u0 + c.u1 ) / 2, mid = ( c.v0 + c.v1 ) / 2;
		const wet = side => [ 0.2, 0.5, 0.8 ].some( t => {

			const u = c.u0 + ( c.u1 - c.u0 ) * t, v = mid + side * ( ( c.v1 - c.v0 ) / 2 + 45 );
			return at( c.dir.x * u + c.across.x * v, c.dir.y * u + c.across.y * v ) < 1;

		} );
		c.sea = wet( 1 ) ? 1 : wet( - 1 ) ? - 1 : 0;
		c.um = um;

	}

	const onCraneTrack = ( x, y ) => cranes.some( c => {

		if ( ! c.sea ) return false;

		const u = x * c.dir.x + y * c.dir.y, v = x * c.across.x + y * c.across.y;
		return u > c.u0 - 6 && u < c.u1 + 6 && v > c.v0 - 8 && v < c.v1 + 8;

	} );
	// Containers: rows of six, end to end, with a lane between the rows and a cross lane every
	// eight lengths; each stack one to four high (none here and there), the heights in drifts.
	const LONG = 12.2, WIDE = 2.44, HIGH = 2.6;
	let boxes = 0;
	for ( const [ ring, kind, way ] of extras?.industrial ?? [] ) {

		if ( kind !== 'containers' ) continue;
		const p = points( ring );
		const f = frame( p, way );
		if ( ! f ) continue;
		const { dir, across } = f;
		const pitchU = LONG + 0.5, pitchV = WIDE + 0.35, block = pitchV * 6 + 15, run = pitchU * 8 + 18;
		for ( let v = f.v0 + 6; v < f.v1 - 6; v += pitchV ) {

			const row = ( ( v - f.v0 ) % block ) / pitchV;
			if ( row >= 6 ) {

				// The lane between two blocks of rows: a spot down its middle every 45 m.
				if ( Math.floor( row ) === 8 ) for ( let u = f.u0 + 20; u < f.u1 - 20; u += 45 ) {

					const x = dir.x * u + across.x * v, y = dir.y * u + across.y * v;
					if ( inside( p, x, y ) && ! skip?.( x, y ) && ! onCraneTrack( x, y ) && ! roadsNear( x, y ) && ! built( x, y, null, 5 ) && at( x, y ) > 1 ) lanes.push( [ x, y, Math.atan2( dir.x, dir.y ) ] );

				}

				continue;

			}

			for ( let u = f.u0 + 8; u < f.u1 - 8; u += pitchU ) {

				if ( ( u - f.u0 ) % run > pitchU * 8 ) continue;
				const x = dir.x * u + across.x * v, y = dir.y * u + across.y * v;
				if ( ! inside( p, x, y ) || skip?.( x, y ) || onCraneTrack( x, y ) ) continue;
				const ends = [ - 1, 1 ].map( s => [ x + dir.x * s * LONG / 2, y + dir.y * s * LONG / 2 ] );
				if ( ends.some( ( [ a, b ] ) => ! inside( p, a, b ) || roadsNear( a, b ) || built( a, b, null, 3 ) ) || roadsNear( x, y ) || built( x, y, null, 3 ) ) continue;
				const ground = Math.max( at( x, y ), at( ends[ 0 ][ 0 ], ends[ 0 ][ 1 ] ), at( ends[ 1 ][ 0 ], ends[ 1 ][ 1 ] ) );
				if ( ground < 1 ) continue;
				// (The drifts: by the block and the bay, so neighbours are near the same height.)
				const drift = hash( Math.floor( ( u - f.u0 ) / ( pitchU * 4 ) ), Math.floor( ( v - f.v0 ) / block ) + ring.length );
				const n = Math.floor( drift * 4.4 + hash( u, v ) * 1.6 - 0.5 );
				for ( let k = 0; k < Math.min( 4, n ); k ++ ) {

					const hex = hash( u + k, v ) < 0.55 ? pick( BOX_PAINT, Math.floor( ( u - f.u0 ) / ( pitchU * 2 ) ), Math.floor( ( v - f.v0 ) / block ) + k ) : pick( BOX_PAINT, u + k * 7, v );
					port.box( x, y, ground + k * HIGH, ground + ( k + 1 ) * HIGH - 0.04, dir, LONG / 2, WIDE / 2, hex );
					boxes ++;

				}

			}

		}

	}

	// The yard's ground: concrete (apron.js).
	const apron = new Solid();
	for ( const [ ring, kind ] of extras?.industrial ?? [] ) {

		if ( ! ground || kind !== 'containers' && kind !== 'port' ) continue;
		for ( const { corners, x, y } of apronSlabs( points( ring ), ground, skip ) ) {

			// (A triangle is a quad with its last corner twice.)
			const [ a, b, c, d = c ] = corners.map( ( [ e, h, n ] ) => [ - e, h, n ] );
			apron.quad( a, b, c, d, [ 0, 1, 0 ], 0x9d9c97, 0.9 + hash( x, y ) * 0.14 );

		}

	}

	if ( apron.size ) group.add( apron.mesh( new MeshLambertMaterial( { vertexColors: true } ), 'apron' ) );
	// Cranes: a portal over the rails, a boom out over the ship, a machinery house behind.
	let craneCount = 0;
	// (`modelled`: Blender's own cranes stand there instead, docks-plan.js's.)
	for ( const [ index, c ] of modelled ? [] : cranes.entries() ) {

		const length = c.u1 - c.u0, gauge = Math.min( 34, Math.max( 16, c.v1 - c.v0 ) );
		const mid = ( c.v0 + c.v1 ) / 2;
		const spot = ( u, v ) => [ c.dir.x * u + c.across.x * v, c.dir.y * u + c.across.y * v ];
		const out = c.across.clone().multiplyScalar( c.sea || 1 );
		const paint = c.sea ? CRANE_PAINT[ 0 ] : CRANE_PAINT[ 1 + index % 2 ];
		const count = Math.max( 1, Math.round( length / ( c.sea ? 150 : 170 ) ) );
		for ( let i = 0; i < count; i ++ ) {

			const u = c.u0 + length * ( i + 0.5 ) / count + ( hash( index, i ) - 0.5 ) * 30;
			const [ x, y ] = spot( u, mid );
			if ( skip?.( x, y ) ) continue;
			const g = at( x, y );
			const put = ( along, off, y0, y1, halfAlong, halfOff, hex = paint ) => port.box( x + c.dir.x * along + out.x * off, y + c.dir.y * along + out.y * off, g + y0, g + y1, c.dir, halfAlong, halfOff, hex );
			if ( ! c.sea ) {

				// A yard gantry: two legs a side, a beam over the stacks, its cab under the beam.
				for ( const along of [ - 6, 6 ] ) for ( const off of [ - gauge / 2, gauge / 2 ] ) put( along, off, 0, 19, 0.5, 0.5 );
				for ( const off of [ - gauge / 2, gauge / 2 ] ) put( 0, off, 1.2, 2.2, 6.6, 0.45 );
				for ( const along of [ - 6, 6 ] ) put( along, 0, 19, 20.6, 0.6, gauge / 2 + 1.5 );
				put( 0, ( hash( index, i + 9 ) - 0.5 ) * gauge * 0.6, 16.4, 19, 2.2, 1.6, 0xe6e4dc );
				craneCount ++;
				continue;

			}

			for ( const along of [ - 9, 9 ] ) {

				for ( const off of [ - gauge / 2, gauge / 2 ] ) put( along, off, 0, 44, 0.8, 0.8 );
				// The portal's beams, low and high.
				put( along, 0, 13, 14.6, 0.7, gauge / 2 );
				put( along, 0, 42, 44, 0.8, gauge / 2 );

			}

			for ( const off of [ - gauge / 2, gauge / 2 ] ) put( 0, off, 4.6, 6.2, 9.8, 0.7 );
			// The boom and its back reach, two girders with the trolley between them.
			for ( const along of [ - 3.2, 3.2 ] ) put( along, 14, 44, 46.6, 0.75, gauge / 2 + 52 );
			put( 0, gauge / 2 + 20, 41.2, 44, 2.6, 3, 0xe6e4dc );
			put( 0, gauge / 2 + 20, 36.6, 37.4, 1.3, 6.2, 0xd8b23a );
			// The mast over the sea-side legs, and the house at the back.
			for ( const along of [ - 3.2, 3.2 ] ) put( along, gauge / 2, 46.6, 66, 0.6, 0.6 );
			put( 0, gauge / 2, 65, 66.4, 3.8, 0.7 );
			put( 0, - gauge / 2 - 14, 46.6, 53, 5, 7, 0xe6e4dc, 0xbfbdb5 );
			craneCount ++;

		}

	}

	// Silos and tanks.
	let silos = 0;
	for ( const [ x10, y10, r, h ] of extras?.silos ?? [] ) {

		const x = x10 / 10, y = y10 / 10;
		if ( skip?.( x, y ) || r < 1.5 ) continue;
		const g = Math.min( at( x, y ), at( x + r, y ), at( x - r, y ), at( x, y + r ), at( x, y - r ) ) - 0.5;
		const top = at( x, y ) + Math.max( 4, h );
		const tank = r > h * 0.7;
		const hex = tank ? pick( [ 0xe8e8e4, 0xdfe3e2, 0xcfd6cf, 0xe6dfcf ], x, y ) : pick( [ 0xd4d0c6, 0xc7c4bb, 0xdcd9d0, 0xb9bcbd ], Math.round( x / 60 ), Math.round( y / 60 ) );
		port.shell( x, y, g, top, r, r, hex );
		port.shell( x, y, top, top + r * ( tank ? 0.12 : 0.3 ), r, r * 0.12, hex );
		port.shell( x, y, top + r * ( tank ? 0.12 : 0.3 ), top + r * ( tank ? 0.12 : 0.3 ) + 0.01, r * 0.12, 0, hex, 6 );
		silos ++;

	}

	if ( port.size ) colliders.add( port.mesh( new MeshLambertMaterial( { vertexColors: true } ), 'port' ) );
	// Railway tracks: a bed of gravel, ties and two rails (tracks.js; drawn, not driven on).
	const tracks = extras?.rails?.length ? buildTracks( extras.rails, at, { timber, skip: ( e, n ) => !! laid?.( e, n ) || built( e, n ), street: roadsNear, walk: onWalk } ) : null;
	if ( tracks ) group.add( tracks.group );

	// --- the houses' yards ---------------------------------------------------------------
	const box = new Copies( shapeOf( 'box', () => new BoxGeometry( 1, 1, 1 ).translate( 0, 0.5, 0 ) ), new MeshLambertMaterial() );
	const shrub = LEAVES ? new Copies( shapeOf( 'shrub', () => bush( 1, 0xffffff, 0, 0.55, 0 ) ), paintedMaterial() )
		: new Copies( shapeOf( 'shrub', () => new IcosahedronGeometry( 1, 0 ).translate( 0, 0.55, 0 ) ), new MeshLambertMaterial( { flatShading: true } ) );
	const cars = new Copies( carGeometry(), new MeshLambertMaterial( { vertexColors: true } ) );
	// The fences, walls and hedges: their real shapes near (fences.js), plain boxes further out.
	const plain = new Copies( box.geometry, box.material, FENCE_CELL );
	const styled = {};
	const panel = ( style, x, y, z, heading, thick, tall, length, hex ) => {

		plain.add( x, y, z, heading, 0, thick, tall, length, hex );
		if ( ! styled[ style ] ) {

			const leafy = LEAVES && ( style === 'hedge' || style === 'bush' );
			styled[ style ] = new Copies( shapeOf( style, FENCE_STYLES[ style ].make ), leafy ? paintedMaterial() : new MeshLambertMaterial( { vertexColors: true } ), FENCE_CELL );
			styled[ style ].smash = FENCE_STYLES[ style ].smash;

		}

		// A fence's own shape is in metres across; a wall's and a hedge's, in its thickness.
		const across = style === 'wall' || style === 'hedge' || style === 'bush' ? thick : 1;
		styled[ style ].add( x, y, z, heading, 0, across, tall, length, hex );

	};

	let yards = 0;
	// The yards' trees, for props.js to plant with the others: [ kind, east, north, heading, height (m) ].
	const yardTrees = [];
	// What's laid on the yards' ground, for grass.js to keep off: [ east, north, heading, across, along ].
	const paving = [];
	// The beds a street winds between (flowerbeds.js).
	if ( crooked ) {

		const beds = flowerbeds( crooked, { roadsNear, built: ( x, y ) => built( x, y, null, 0.3 ), few: TOUCH } );
		for ( const [ x, y, heading, thick, tall, length ] of beds.hedges ) panel( 'hedge', x, at( x, y ) - 0.25, y, heading, thick, tall + 0.25, length, FENCE_STYLES.hedge.colours[ Math.abs( Math.round( x / 9 ) ) % 3 ] );
		for ( const [ x, y, r, tall, hex ] of beds.shrubs ) shrub.add( x, at( x, y ) - 0.12, y, x * 7, 0, r, tall, r, hex );
		yield;

	}

	// A village's fences, all along its streets.
	for ( let i = 0; i + 6 < ( fences?.length ?? 0 ); i += 7 ) {

		if ( i % 280 === 0 ) yield;
		const [ kind, high, e10, n10, turn100, long10, hex ] = fences.slice( i, i + 7 ), x = e10 / 10, y = n10 / 10, a = turn100 / 100, style = STYLES[ kind ];
		if ( skip?.( x, y ) || roadsNear( x, y ) ) continue;
		const de = Math.sin( a ) * long10 / 20, dn = Math.cos( a ) * long10 / 20, ga = at( x - de, y - dn ), gb = at( x + de, y + dn ), tall = high / 100;
		if ( Math.abs( gb - ga ) < 1.5 ) panel( style, x, Math.min( ga, gb ) - 0.15, y, a, style === 'wall' ? 0.28 : 0.07, tall + 0.15 + Math.abs( gb - ga ), long10 / 10, hex );

	}

	let turn = 0;
	for ( const f of footprints ?? [] ) {

		if ( ++ turn % 8 === 0 ) yield;
		if ( f.laid ) paving.push( ...f.laid );
		for ( const [ x, y, foot, heading, thick, tall, length ] of f.hedges ?? [] ) if ( ! shop?.( x, y ) && ! roadsNear( x, y ) && ! built( x, y, null, 0.2 ) ) panel( 'hedge', x, foot - 0.15, y, heading + Math.PI / 2, thick, tall + 0.15, length, pick( FENCE_STYLES.hedge.colours, f.index, 19 ) );
		if ( ! f.house || f.area < 45 || f.area > 420 ) continue;
		const c = f.p.reduce( ( m, v ) => m.add( v ), new Vector2() ).divideScalar( f.p.length );
		if ( skip?.( c.x, c.y ) ) continue;
		// (Its street, not the lane behind it, where there is one.)
		const road = nearestStreet( c.x, c.y, 42 ) ?? nearestRoad( c.x, c.y, 30 );
		if ( ! road ) continue;
		const to = new Vector2( road[ 0 ] - c.x, road[ 1 ] - c.y );
		const far = to.length();
		if ( far < 6 ) continue;
		// Square to the street (not to the nearest of its points).
		const along = new Vector2( road[ 3 ], road[ 4 ] );
		const fr = new Vector2( - along.y, along.x );
		if ( fr.dot( to ) < 0 ) fr.negate();
		const side = new Vector2( - fr.y, fr.x );
		const reach = to.dot( fr );
		let front = 0, half = 0;
		for ( const v of f.p ) {

			front = Math.max( front, ( v.x - c.x ) * fr.x + ( v.y - c.y ) * fr.y );
			half = Math.max( half, Math.abs( ( v.x - c.x ) * side.x + ( v.y - c.y ) * side.y ) );

		}

		// The front of the lot: the back of the sidewalk.
		const edge = reach - road[ 2 ] / 2 - 3.4;
		const depth = edge - front;
		if ( depth < 0.8 || depth > 30 ) continue;
		const id = f.index;
		const spot = ( d, s ) => [ c.x + fr.x * d + side.x * s, c.y + fr.y * d + side.y * s ];
		const heading = Math.atan2( fr.x, fr.y );
		const door = ( hash( id, 1 ) - 0.5 ) * half * 0.9;
		// A strip on the ground from one distance out to another (a path, a driveway), in pieces
		// that follow the slope.
		const strip = ( d0, d1, s, width, hex ) => {

			const pieces = Math.max( 1, Math.round( ( d1 - d0 ) / 4 ) );
			for ( let i = 0; i < pieces; i ++ ) {

				const a = d0 + ( d1 - d0 ) * i / pieces, b = d0 + ( d1 - d0 ) * ( i + 1 ) / pieces;
				const [ ax, ay ] = spot( a, s ), [ bx, by ] = spot( b, s );
				const ga = at( ax, ay ), gb = at( bx, by );
				const run = Math.hypot( b - a, gb - ga );
				box.add( ( ax + bx ) / 2, ( ga + gb ) / 2 - 0.07, ( ay + by ) / 2, heading, Math.atan2( gb - ga, b - a ), width, 0.12, run + 0.05, hex );
				paving.push( [ ( ax + bx ) / 2, ( ay + by ) / 2, heading, width, run ] );

			}

		};

		const [ dx, dy ] = spot( front, door );
		const g = at( dx, dy );
		// (A front built out from the wall has its own steps, drive and hedge: fronts.js. It keeps its back yard.)
		// (Nor has a house on a paved square a garden, a wall or a drive out on it.)
		const plainFront = ! f.laid && ! skip?.( ...spot( front + depth / 2, 0 ) );
		// Steps, and on some a porch over them.
		const stoop = 0.3 + hash( id, 2 ) * 0.45;
		const trim = pick( [ 0xe9e6dc, 0xd9d4c6, 0x8a6b4a, 0xb9b6ad ], id, 3 );
		const [ sx, sy ] = spot( front + 0.6, door );
		// (None before a shop on its ground floor.)
		const trade = !! shop?.( sx, sy );
		if ( ! trade && plainFront ) box.add( sx, g - 0.3, sy, heading, 0, 1.7, stoop + 0.3, 1.2, trim );
		const [ tx, ty ] = spot( front + 1.4, door );
		if ( depth > 2 && ! trade && plainFront ) box.add( tx, at( tx, ty ) - 0.3, ty, heading, 0, 1.3, stoop * 0.5 + 0.3, 0.5, trim );
		if ( hash( id, 4 ) < 0.38 && depth > 2.4 && ! trade && plainFront ) {

			const wide = 2.6 + hash( id, 5 ) * Math.min( 3, half );
			const [ px, py ] = spot( front + 0.8, door );
			box.add( px, g + stoop + 2.35, py, heading, 0, wide, 0.16, 1.7, 0xe9e6dc );
			for ( const s of [ - 1, 1 ] ) {

				const [ qx, qy ] = spot( front + 1.5, door + s * ( wide / 2 - 0.12 ) );
				box.add( qx, g - 0.2, qy, heading, 0, 0.13, stoop + 2.55, 0.13, 0xe9e6dc );

			}

		}

		// The front path.
		const lane = pick( PATHS, id, 6 );
		if ( plainFront && depth > 1.8 ) strip( front + 1.5, edge + 0.6, door, 1.1 + hash( id, 7 ) * 0.3, lane );
		// A driveway down one side, on some, with a car on most of those.
		let drive = null;
		if ( plainFront && hash( id, 8 ) < 0.55 && depth > 5.5 ) {

			const s = ( hash( id, 9 ) < 0.5 ? - 1 : 1 ) * ( half + 1.9 );
			const clear = [ front - 2, front + 2, edge - 1 ].every( d => {

				const [ x, y ] = spot( d, s );
				return ! built( x, y, f, 0.6 ) && ! roadsNear( x, y );

			} );
			if ( clear ) {

				drive = s;
				strip( front - 3, edge + 0.6, s, 2.9, pick( [ 0xa7a49c, 0x8f8c85, 0x77756f ], id, 10 ) );
				if ( hash( id, 11 ) < 0.7 ) {

					const [ x, y ] = spot( front + Math.min( depth - 3, 1 + hash( id, 12 ) * 3 ), s );
					const size = 0.92 + hash( id, 13 ) * 0.14;
					cars.add( x, at( x, y ) + 0.06, y, heading + ( hash( id, 14 ) < 0.6 ? Math.PI : 0 ), 0, size, size, size, pick( PAINTS, id, 15 ) );

				}

			}

		}

		// Along the front of the lot: a hedge, a fence or a low wall (or nothing), open at the path
		// and the driveway.
		const kind = hash( Math.floor( id / 3 ), 16 ) < 0.22 ? hash( Math.floor( id / 3 ), 17 ) : hash( id, 17 );
		if ( plainFront && ! fences && kind > 0.3 && depth > 2.5 ) {

			const width = Math.min( half + 2.6, 9.5 );
			const pieces = Math.max( 2, Math.round( width * 2 / 2.4 ) );
			// The street's style: neighbours often match (a third of a block shares one kind).
			const street = Math.floor( id / 3 );
			const style = kind < 0.56 ? ( hash( street, 150 ) < 0.6 ? 'hedge' : 'bush' )
				: kind < 0.84 ? [ 'picket', 'picket', 'iron', 'slat', 'board' ][ Math.floor( hash( street, 151 ) * 5 ) ]
					: 'wall';
			const [ thick, tall ] = kind < 0.56 ? [ 0.75, 0.8 + hash( id, 18 ) * 0.6 ]
				: kind < 0.84 ? [ 0.07, ( style === 'board' ? 1.0 : 0.85 ) + hash( id, 18 ) * 0.25 ]
					: [ 0.32, 0.45 + hash( id, 18 ) * 0.25 ];
			const hex = pick( FENCE_STYLES[ style ].colours, hash( street, 152 ) < 0.7 ? street : id, 19 );
			let gate = false;
			for ( let i = 0; i < pieces; i ++ ) {

				const s0 = - width + width * 2 * i / pieces, s1 = - width + width * 2 * ( i + 1 ) / pieces, s = ( s0 + s1 ) / 2;
				const atDoor = Math.abs( s - door ) < ( s1 - s0 ) / 2 + 0.2;
				if ( atDoor || ( drive !== null && Math.abs( s - drive ) < ( s1 - s0 ) / 2 + 1.2 ) ) {

					// Gate piers either side of the path, for a wall or a fence.
					if ( atDoor && ! gate && kind >= 0.56 ) {

						gate = true;
						for ( const g of [ - 1, 1 ] ) {

							const [ px, py ] = spot( edge, door + g * 0.85 );
							if ( roadsNear( px, py ) || built( px, py, null, 0.3 ) ) continue;
							const pier = style === 'wall' ? [ 0.48, tall + 0.35 ] : [ 0.16, tall + 0.18 ];
							box.add( px, at( px, py ) - 0.12, py, heading, 0, pier[ 0 ], pier[ 1 ] + 0.12, pier[ 0 ], style === 'iron' ? hex : style === 'wall' ? hex : FENCE_STYLES[ style ].colours[ 0 ] );

						}

					}

					continue;

				}

				const [ x, y ] = spot( edge, s );
				if ( roadsNear( x, y ) || built( x, y, null, 0.4 ) ) continue;
				const [ ax, ay ] = spot( edge, s0 ), [ bx, by ] = spot( edge, s1 );
				const ga = at( ax, ay ), gb = at( bx, by );
				panel( style, x, Math.min( ga, gb ) - 0.15, y, heading + Math.PI / 2, thick, tall + 0.15 + Math.abs( gb - ga ), s1 - s0 + 0.04, hex );

			}

		}

		// Shrubs under the windows.
		const bushes = plainFront ? Math.floor( hash( id, 20 ) * 4 ) : 0;
		for ( let i = 0; i < bushes; i ++ ) {

			const s = ( hash( id, 21 + i ) - 0.5 ) * half * 1.9;
			if ( Math.abs( s - door ) < 1.5 ) continue;
			const [ x, y ] = spot( front + 0.7 + hash( id, 31 + i ) * 0.5, s );
			if ( built( x, y, null, 0 ) || roadsNear( x, y ) ) continue;
			const r = 0.45 + hash( id, 41 + i ) * 0.5;
			const tall = r * ( 0.8 + hash( id, 61 + i ) * 0.5 );
			shrub.add( x, at( x, y ) - 0.1, y, hash( id, 51 + i ) * 6, 0, r, tall, r, pick( SHRUBS, id * 3 + i, hash( id, 71 + i ) < 0.8 ? 1 : 2 ) );

		}

		// --- the back yard: a tree or two, a bed of vegetables or flowers, a patio, a shed, bushes
		// and a fence or hedge along the back of the lot, each where there's open ground for it.
		{

			let back = 0;
			for ( const v of f.p ) back = Math.max( back, - ( ( v.x - c.x ) * fr.x + ( v.y - c.y ) * fr.y ) );
			const open = ( x, y, by = 0.8 ) => ! skip?.( x, y ) && ! built( x, y, null, by ) && ! roadsNear( x, y, by );
			const behind = ( d, s ) => spot( - back - d, s );
			const tree = ( x, y, n ) => {

				const tall = 3.2 + hash( id, 80 + n ) * 3.4, r = 1.5 + hash( id, 83 + n ) * 1.5, g = at( x, y );
				if ( LEAVES ) {

					yardTrees.push( [ pick( [ 'maple', 'maple', 'birch', 'oak', 'maple', 'cherry', 'cherry' ], id + n, 86 ), x, y, hash( id, 87 + n ) * 6, tall * 1.3 ] );
					return;

				}
				const leaf = pick( [ 0x4f8a3c, 0x3f7a35, 0x5d9a48, 0x2f6a3a, 0x7aa64a, 0xd98fb0 ], id + n, 86 );
				box.add( x, g - 0.2, y, hash( id, 87 + n ) * 6, 0, 0.26, tall * 0.62 + 0.2, 0.26, 0x5a4634 );
				shrub.add( x, g + tall * 0.5, y, hash( id, 88 + n ) * 6, 0, r, tall * 0.62, r, leaf );
				if ( hash( id, 89 + n ) < 0.5 ) shrub.add( x + 0.5, g + tall * 0.82, y - 0.3, hash( id, 90 + n ) * 6, 0, r * 0.62, tall * 0.34, r * 0.62, leaf );

			};
			// (A village garden's an orchard, and as long as it's wide.)
			const trees = fences ? 2 + Math.floor( hash( id, 91 ) * 4 ) : hash( id, 91 ) < 0.3 ? 0 : hash( id, 91 ) < 0.78 ? 1 : 2, deep = fences ? 22 : 5, across = half + ( fences ? 5 : 1 );
			for ( let n = 0; n < trees; n ++ ) {

				const [ x, y ] = behind( 3.5 + hash( id, 92 + n * ( fences ? 7 : 1 ) ) * deep, ( hash( id, 94 + n * ( fences ? 7 : 1 ) ) - 0.5 ) * 2 * across );
				if ( open( x, y, 1.6 ) ) tree( x, y, n * 11 );

			}

			// A tree in the front yard of some, where it's deep enough.
			if ( plainFront && depth > 6 && hash( id, 97 ) < 0.35 ) {

				const s = ( door > 0 ? - 1 : 1 ) * ( 1.5 + hash( id, 98 ) * half * 0.7 );
				const [ x, y ] = spot( front + depth * 0.55, s );
				if ( drive === null || Math.abs( s - drive ) > 3 ) if ( open( x, y, 1.6 ) ) tree( x, y, 40 );

			}

			// The patio at the back door.
			const patio = hash( id, 100 ) < 0.45;
			if ( patio ) {

				const [ x, y ] = behind( 1.7, - door * 0.5 );
				if ( open( x, y, 1.4 ) ) {

					box.add( x, at( x, y ) - 0.06, y, heading, 0, 3.4 + hash( id, 101 ) * 1.5, 0.11, 3, pick( PATHS, id, 102 ) );
					paving.push( [ x, y, heading, 3.4 + hash( id, 101 ) * 1.5, 3 ] );

				}

			}

			// A raised bed: soil in a timber frame, a row of plants in it.
			if ( hash( id, 103 ) < 0.4 ) {

				const s = ( hash( id, 104 ) < 0.5 ? - 1 : 1 ) * ( half * 0.5 + 0.5 ), long = 2.4 + hash( id, 105 ) * 1.8;
				const [ x, y ] = behind( 5.5 + hash( id, 106 ) * 2.5, s );
				if ( open( x, y, 1.6 ) ) {

					const g = at( x, y );
					box.add( x, g - 0.1, y, heading, 0, long, 0.38, 1.25, 0x7a5f44 );
					box.add( x, g + 0.2, y, heading, 0, long - 0.16, 0.1, 1.09, 0x3b2e24 );
					const blooms = hash( id, 107 ) < 0.45;
					for ( let k = 0; k < 4; k ++ ) {

						const [ bx, by ] = behind( 5.5 + hash( id, 106 ) * 2.5, s + ( k - 1.5 ) * ( long - 0.5 ) / 4 );
						shrub.add( bx, g + 0.24, by, k * 1.7, 0, 0.27, 0.3 + hash( id, 108 + k ) * 0.3, 0.27, blooms ? pick( [ 0xe0527a, 0xf0c93c, 0xf2f0e6, 0xb06ad8, 0xe8743c ], id + k, 112 ) : pick( [ 0x4f9a3c, 0x6fae45, 0x3f7f35 ], id + k, 112 ) );

					}

				}

			}

			// A shed in a back corner.
			if ( hash( id, 113 ) < 0.24 ) {

				const s = ( hash( id, 114 ) < 0.5 ? - 1 : 1 ) * ( half + 0.4 );
				const [ x, y ] = behind( 7.5 + hash( id, 115 ) * 2, s );
				if ( open( x, y, 2 ) ) {

					const g = at( x, y ), paint = pick( [ 0x8a6b4a, 0x6f7f6a, 0x9c5a4a, 0xb9b6ad, 0x5d6b74 ], id, 116 );
					box.add( x, g - 0.1, y, heading, 0, 2.6, 2.15, 2.1, paint );
					box.add( x, g + 2.05, y, heading, 0, 2.9, 0.14, 2.4, 0x4a4d52 );

				}

			}

			// One thing the household has out the back, of several: a trampoline, a swing set, a
			// paddling pool, a picnic table, a fire pit with chairs, a greenhouse, a washing line or a
			// barbecue. Each is boxes laid out along the yard (d m behind the house, s m to the side).
			if ( hash( id, 150 ) < 0.62 ) {

				const d0 = 3.6 + hash( id, 151 ) * 3.2, s0 = ( hash( id, 152 ) - 0.5 ) * half * 1.2;
				const [ cx, cy ] = behind( d0, s0 );
				if ( open( cx, cy, 2.2 ) ) {

					const g = at( cx, cy );
					// (along: its size across the yard; deep: front to back.)
					const piece = ( dd, ds, base, along, tall, deep, hex ) => { const [ x, y ] = behind( d0 + dd, s0 + ds ); box.add( x, g + base, y, heading, 0, along, tall, deep, hex ); };
					const kind = Math.floor( hash( id, 153 ) * 8 );
					if ( kind === 0 ) {

						for ( const [ a, b ] of [ [ - 1.3, - 1.3 ], [ 1.3, - 1.3 ], [ - 1.3, 1.3 ], [ 1.3, 1.3 ] ] ) piece( a, b, - 0.1, 0.07, 0.75, 0.07, 0x3a3d40 );
						piece( 0, 0, 0.6, 3.2, 0.07, 3.2, pick( [ 0x2f6fb5, 0x2f8f5a, 0x8a3fb0 ], id, 154 ) );
						piece( 0, 0, 0.64, 2.6, 0.05, 2.6, 0x1c1d1f );

					} else if ( kind === 1 ) {

						for ( const side of [ - 1.5, 1.5 ] ) for ( const lean of [ - 0.5, 0.5 ] ) piece( lean, side, - 0.1, 0.09, 2.2, 0.09, 0x4d7a9c );
						piece( 0, 0, 2.05, 3.1, 0.09, 0.09, 0x4d7a9c );
						for ( const seat of [ - 0.6, 0.6 ] ) {

							piece( 0, seat, 0.45, 0.45, 0.05, 0.2, pick( [ 0xd94f3c, 0xf0c93c ], id + seat, 155 ) );
							for ( const rope of [ - 0.2, 0.2 ] ) piece( 0, seat + rope, 0.48, 0.02, 1.6, 0.02, 0x8a8d90 );

						}

					} else if ( kind === 2 ) {

						piece( 0, 0, - 0.05, 2.3, 0.42, 2.3, pick( [ 0x3f8fd0, 0x4fb0a0, 0xe0527a ], id, 154 ) );
						piece( 0, 0, 0.3, 2.05, 0.08, 2.05, 0x8fd3ea );

					} else if ( kind === 3 ) {

						piece( 0, 0, 0.68, 1.8, 0.06, 0.8, 0x8a6a45 );
						for ( const side of [ - 0.65, 0.65 ] ) piece( side, 0, 0.4, 1.8, 0.05, 0.28, 0x8a6a45 );
						for ( const end of [ - 0.7, 0.7 ] ) piece( 0, end, - 0.1, 0.08, 0.8, 1.4, 0x6a5238 );

					} else if ( kind === 4 ) {

						piece( 0, 0, - 0.1, 1.1, 0.42, 1.1, 0x8f8b84 );
						piece( 0, 0, 0.3, 0.8, 0.04, 0.8, 0x2a2523 );
						for ( const [ a, b ] of [ [ - 1.5, 0 ], [ 1.1, 1.1 ], [ 1.1, - 1.1 ] ] ) {

							piece( a, b, 0.3, 0.55, 0.06, 0.55, pick( [ 0x4f7a5f, 0xb5523f, 0x3f5f8a ], id, 156 ) );
							piece( a * 1.15, b * 1.15, 0.3, 0.55, 0.5, 0.07, pick( [ 0x4f7a5f, 0xb5523f, 0x3f5f8a ], id, 156 ) );
							piece( a, b, - 0.1, 0.45, 0.4, 0.45, 0x5a5d60 );

						}

					} else if ( kind === 5 ) {

						piece( 0, 0, - 0.1, 2.4, 1.9, 3.1, 0xcfe6e0 );
						piece( 0, 0, 1.8, 2.6, 0.5, 0.12, 0xe8ebe6 );
						piece( 0, 0, 1.78, 2.5, 0.06, 3.2, 0xe8ebe6 );
						piece( 0, 0, - 0.1, 2.5, 0.3, 3.2, 0x8f8b84 );

					} else if ( kind === 6 ) {

						for ( const end of [ - 2, 2 ] ) {

							piece( 0, end, - 0.1, 0.08, 2, 0.08, 0x8a8d90 );
							piece( 0, end, 1.85, 0.07, 0.07, 1.2, 0x8a8d90 );

						}

						for ( const [ k, hex ] of [ 0xf2f0e6, 0x4f7fc0, 0xe0527a, 0xf0c93c ].entries() ) piece( ( k % 2 ? 0.3 : - 0.3 ), - 1.3 + k * 0.85, 1.0, 0.6, 0.8, 0.03, hex );

					} else {

						piece( 0, 0, 0.55, 1.1, 0.4, 0.55, 0x1f2123 );
						for ( const [ a, b ] of [ [ - 0.2, - 0.45 ], [ 0.2, - 0.45 ], [ - 0.2, 0.45 ], [ 0.2, 0.45 ] ] ) piece( a, b, - 0.1, 0.05, 0.7, 0.05, 0x3a3d40 );
						piece( 0, 0.85, 0.5, 0.5, 0.04, 0.5, 0x8a6a45 );

					}

				}

			}

			// Bushes about the yard.
			for ( let k = 0, n = Math.floor( hash( id, 117 ) * 4 ); k < n; k ++ ) {

				const [ x, y ] = behind( 1 + hash( id, 118 + k ) * 8.5, ( hash( id, 122 + k ) < 0.5 ? - 1 : 1 ) * ( half + 0.6 + hash( id, 126 + k ) * 1.2 ) );
				if ( ! open( x, y, 0.9 ) ) continue;
				const r = 0.5 + hash( id, 130 + k ) * 0.6;
				shrub.add( x, at( x, y ) - 0.1, y, k * 2.1, 0, r, r * ( 0.8 + hash( id, 134 + k ) * 0.6 ), r, pick( SHRUBS, id * 5 + k, hash( id, 138 + k ) < 0.8 ? 1 : 2 ) );

			}

			// Along the back of the lot: a fence or a hedge.
			const rear = hash( Math.floor( id / 2 ), 142 );
			if ( rear < 0.62 ) {

				const width = Math.min( half + 2.4, 9 ), pieces = Math.max( 2, Math.round( width * 2 / 2.4 ) );
				const style = rear < 0.24 ? 'bush' : hash( Math.floor( id / 4 ), 145 ) < 0.68 ? 'board' : 'slat';
				const [ thick, tall ] = rear < 0.24 ? [ 0.8, 1.3 + hash( id, 143 ) * 0.8 ] : [ 0.07, 1.5 + hash( id, 143 ) * 0.3 ];
				const hex = pick( FENCE_STYLES[ style ].colours, id, 144 );
				for ( let i = 0; i < pieces; i ++ ) {

					const s0 = - width + width * 2 * i / pieces, s1 = - width + width * 2 * ( i + 1 ) / pieces;
					const [ x, y ] = behind( 10.5, ( s0 + s1 ) / 2 );
					if ( ! open( x, y, 0.5 ) ) continue;
					const [ ax, ay ] = behind( 10.5, s0 ), [ bx, by ] = behind( 10.5, s1 );
					const ga = at( ax, ay ), gb = at( bx, by );
					panel( style, x, Math.min( ga, gb ) - 0.15, y, heading + Math.PI / 2, thick, tall + 0.15 + Math.abs( gb - ga ), s1 - s0 + 0.04, hex );

				}

			}

		}

		yards ++;

	}

	const cells = [];
	yield* box.building( group, cells );
	yield* shrub.building( group, cells );
	yield* cars.building( group, cells, true );
	for ( const copies of Object.values( styled ) ) yield* copies.building( group, cells, false, FENCES_NEAR );
	const before = cells.length;
	yield* plain.building( group, cells );
	for ( const cell of cells.slice( before ) ) cell.from = FENCES_NEAR + cell.half;
	// (Nothing here moves: no matrices to walk every frame.)
	group.updateMatrixWorld = () => {};
	group.isStill = true;

	return {
		colliders, group, lanes, yardTrees, paving,
		// The cars on the driveways, a square at a time, for models.js to swap for its models near.
		carCells: cells.filter( cell => cell.mesh.geometry === cars.geometry ).map( cell => {

			const list = [];
			for ( let i = 0; i < cell.list.length; i += 9 ) list.push( [ cell.list[ i ], cell.list[ i + 1 ], cell.list[ i + 2 ], cell.list[ i + 3 ], cell.list[ i + 8 ], cell.list[ i + 5 ] ] );
			return { cell, x: cell.x, z: cell.z, half: CELL * 0.7, list };

		} ),
		count: { containers: boxes, cranes: craneCount, silos, rails: tracks?.count ?? 0, yards, pieces: box.count + shrub.count + cars.count + plain.count, fences: Object.fromEntries( Object.entries( styled ).map( ( [ k, c ] ) => [ k, c.count ] ) ) },
		// The yards near the camera only.
		update( camera ) {

			for ( const cell of cells ) {

				const d = Math.hypot( cell.x - camera.x, cell.z - camera.z );
				cell.mesh.visible = ! cell.swapped && d < ( cell.range ?? YARDS_TO ) + cell.half && ! ( d < cell.from );

			}

		},
	};

}
