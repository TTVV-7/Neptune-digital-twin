import {
	BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh,
	MeshLambertMaterial, Quaternion, RepeatWrapping, SRGBColorSpace, ShapeUtils, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { convexHull } from './build.js';
import { taken } from './lists.js';
import { carsIn } from './car-parks.js';
import { NEWEST } from '../fetch-again.js';

// City Drive's parking and piers (scripts/make-extras.py, <city>.extras.json, from OpenStreetMap):
// - surface car parks: asphalt marked out in stalls and aisles along the lot's longest side, with
//   cars parked in about half the stalls; the same on top of each multi-storey car park (whose walls
//   build.js draws as open decks);
// - piers and docks: plank decks on piles, and a deck under every building that stands over the
//   water (so a boathouse or a wharf shed isn't a house in the sea).
// The lots and decks are driven on (they go in the colliders); the parked cars are instanced, a
// mesh per 200 m square, shown only near.

const STALL = 2.6;       // a stall's width (m)
const DEEP = 5.2;        // and depth
const AISLE = 6.1;
const MODULE = DEEP * 2 + AISLE;
const CELL = 200;
// The parked cars' squares: small, so models.js swaps only the nearest for its models.
const LOT = 60;
const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CARS_TO = TOUCH ? 220 : 380;
// Over the ground: above the lawn and paving, under the streets (build.js's LIFT) that cross a lot.
const LOT_LIFT = 0.1;
// A pier's deck (m above sea level): just under what stands on it (build.js's SHORE, 0.8).
const DECK = 0.78;
export const PAINTS = [ 0xe9e9e6, 0xe9e9e6, 0x1c1d20, 0x1c1d20, 0x8c9198, 0x8c9198, 0x5c6066, 0xa3262a, 0x23467a, 0x2f5d49, 0xc9c2ae, 0x7a2f1f ];

export async function loadExtras( cityFile ) {

	try {

		const res = await fetch( cityFile.replace( /\.json$/, '.extras.json' ), NEWEST );
		if ( ! res.ok || ! /json/.test( res.headers.get( 'content-type' ) ?? 'json' ) ) return null;
		return await res.json();

	} catch {

		return null;

	}

}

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

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

// One stall (left half: asphalt with a white line down each side and across its head) and a bit of
// aisle (right half), as a texture.
function lotTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 256;
	canvas.height = 256;
	const ctx = canvas.getContext( '2d' );
	for ( let y = 0; y < 256; y += 2 ) for ( let x = 0; x < 256; x += 2 ) {

		const v = 62 + Math.floor( hash( x, y ) * 16 );
		ctx.fillStyle = `rgb(${ v },${ v },${ v + 2 })`;
		ctx.fillRect( x, y, 2, 2 );

	}

	ctx.fillStyle = '#d9d8d0';
	ctx.fillRect( 0, 0, 3, 256 );
	ctx.fillRect( 125, 0, 3, 256 );
	ctx.fillRect( 0, 0, 128, 4 );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	return texture;

}

function plankTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 128;
	const ctx = canvas.getContext( '2d' );
	for ( let i = 0; i < 8; i ++ ) {

		const v = 118 + Math.floor( hash( i, 3 ) * 34 );
		ctx.fillStyle = `rgb(${ v },${ Math.round( v * 0.88 ) },${ Math.round( v * 0.72 ) })`;
		ctx.fillRect( 0, i * 16, 128, 15 );
		ctx.fillStyle = '#4a4034';
		ctx.fillRect( 0, i * 16 + 15, 128, 1 );

	}

	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.anisotropy = 8;
	return texture;

}

class Faces {

	constructor() {

		this.position = [];
		this.uv = [];

	}

	quad( a, b, c, d, uvs ) {

		for ( const i of [ 0, 1, 2, 0, 2, 3 ] ) {

			this.position.push( ...[ a, b, c, d ][ i ] );
			this.uv.push( ...uvs[ i ] );

		}

	}

	mesh( material, name ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( taken( this, 'position' ), 3 ) );
		geometry.setAttribute( 'uv', new BufferAttribute( taken( this, 'uv' ), 2 ) );
		geometry.computeVertexNormals();
		const mesh = new Mesh( geometry, material );
		mesh.name = name;
		return mesh;

	}

}

// A parked car, plain: a body, a cabin and the dark under it (its paint is the instance's colour).
// (Made once: the squares past a built place's first, dress.js, use the same shapes.)
let carGeometryMade = null;
export const carGeometry = () => carGeometryMade ??= makeCarGeometry();
function makeCarGeometry() {

	const part = ( w, h, l, y, z, shade ) => {

		const g = new BoxGeometry( w, h, l ).translate( 0, y, z ).toNonIndexed();
		g.setAttribute( 'color', new BufferAttribute( new Float32Array( g.attributes.position.count * 3 ).fill( shade ), 3 ) );
		return g;

	};

	return mergeGeometries( [ part( 1.78, 0.62, 4.4, 0.66, 0, 1 ), part( 1.6, 0.52, 2.3, 1.22, - 0.2, 0.3 ), part( 1.7, 0.36, 4.0, 0.2, 0, 0.12 ) ] );

}

/**
 * @param extras make-extras.py's file (or null: then only the decks under buildings over water)
 * @param at the ground's height at (east, north)
 * @param footprints build.js's footprints (their `wet` ones get a deck; `decks`: parkades' tops)
 * @param skip (east, north) => true where nothing should be laid (the hand-made block)
 */
export function buildExtras( extras, at, footprints, { skip = null, bays = null, sale = null, few = false, shade = null, out = null } = {} ) {

	const colliders = new Group();
	colliders.name = 'extras';
	const group = new Group();
	group.name = 'parked';
	// --- car parks -----------------------------------------------------------------------
	const lots = new Faces();
	const parked = new Map();
	let lotIndex = 0;
	// Covers over a roof car park's stalls (a mall's, some of them): dark solar panels on posts.
	const covers = new Faces(), posts = new Faces(), coveredAt = [];
	const lay = ( p, heightAt, covered = false ) => {

		lotIndex ++;
		// Its frame: along its longest side.
		let dir = null, longest = 0;
		for ( let i = 0; i < p.length; i ++ ) {

			const d = p[ ( i + 1 ) % p.length ].clone().sub( p[ i ] );
			if ( d.length() > longest ) {

				longest = d.length();
				dir = d.normalize();

			}

		}

		if ( ! dir ) return;
		const across = new Vector2( - dir.y, dir.x );
		let u0 = Infinity, u1 = - Infinity, v0 = Infinity, v1 = - Infinity;
		for ( const q of p ) {

			u0 = Math.min( u0, q.dot( dir ) ); u1 = Math.max( u1, q.dot( dir ) );
			v0 = Math.min( v0, q.dot( across ) ); v1 = Math.max( v1, q.dot( across ) );

		}

		if ( ( u1 - u0 ) * ( v1 - v0 ) > 90000 ) return;
		const spot = ( u, v ) => {

			const q = dir.clone().multiplyScalar( u ).addScaledVector( across, v );
			return [ - q.x, heightAt( q.x, q.y ), q.y ];

		};

		// Rows across it: stalls, an aisle, stalls, and again.
		const rows = [];
		for ( let v = v0; v < v1; v += MODULE ) rows.push( [ v, DEEP, 1 ], [ v + DEEP, AISLE, 0 ], [ v + DEEP + AISLE, DEEP, - 1 ] );
		for ( const [ v, depth, stall ] of rows ) for ( let u = u0; u < u1; u += STALL ) {

			const mid = dir.clone().multiplyScalar( u + STALL / 2 ).addScaledVector( across, v + depth / 2 );
			if ( ! inside( p, mid.x, mid.y ) || skip?.( mid.x, mid.y ) ) continue;
			// (A stall's head, the line across it, is at the far side from its aisle.)
			const uvs = stall ? ( stall > 0 ? [ [ 0, 1 ], [ 0.5, 1 ], [ 0.5, 0 ], [ 0, 0 ] ] : [ [ 0, 0 ], [ 0.5, 0 ], [ 0.5, 1 ], [ 0, 1 ] ] ) : [ [ 0.55, 0 ], [ 0.95, 0 ], [ 0.95, 1 ], [ 0.55, 1 ] ];
			lots.quad( spot( u, v ), spot( u + STALL, v ), spot( u + STALL, v + depth ), spot( u, v + depth ), uvs );
			const n = Math.round( u / STALL ) * 7 + Math.round( v / DEEP ) * 131 + lotIndex * 17;
			// A cover over the stalls on one side of each aisle: tilted a little, low at the stalls' heads.
			if ( covered && stall > 0 && [ [ u, v ], [ u + STALL, v ], [ u + STALL, v + depth ], [ u, v + depth ] ].every( ( [ a, b ] ) => { const q = dir.clone().multiplyScalar( a ).addScaledVector( across, b ); return inside( p, q.x, q.y ); } ) ) {

				const up = ( [ x, y, z ], h ) => [ x, y + h, z ];
				const low = 2.45, high = 3.05, flat = [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ] ];
				// (Two panels a stall, a gap between: the seams show.)
				for ( const [ a, b ] of [ [ 0.04, STALL / 2 - 0.04 ], [ STALL / 2 + 0.04, STALL - 0.04 ] ] ) for ( const [ c, d ] of [ [ - 0.3, depth / 2 ], [ depth / 2 + 0.08, depth + 0.4 ] ] ) {

					const h = t => low + ( high - low ) * ( t + 0.3 ) / ( depth + 0.7 );
					covers.quad( up( spot( u + a, v + c ), h( c ) ), up( spot( u + b, v + c ), h( c ) ), up( spot( u + b, v + d ), h( d ) ), up( spot( u + a, v + d ), h( d ) ), flat );

				}
				if ( Math.round( u / STALL ) % 3 === 0 ) for ( const [ dv, h ] of [ [ 0.5, low + 0.05 ], [ depth - 0.3, high - 0.1 ] ] ) {

					posts.quad( spot( u - 0.07, v + dv ), spot( u + 0.07, v + dv ), up( spot( u + 0.07, v + dv ), h ), up( spot( u - 0.07, v + dv ), h ), flat );
					posts.quad( spot( u, v + dv - 0.07 ), spot( u, v + dv + 0.07 ), up( spot( u, v + dv + 0.07 ), h ), up( spot( u, v + dv - 0.07 ), h ), flat );

				}

			}

			// A car in about a third of the stalls, whose whole stall is in the lot.
			if ( ! stall || hash( n, 1 ) > 0.36 ) continue;
			const corners = [ [ u + 0.3, v + 0.4 ], [ u + STALL - 0.3, v + depth - 0.4 ], [ u + 0.3, v + depth - 0.4 ], [ u + STALL - 0.3, v + 0.4 ] ];
			if ( ! corners.every( ( [ a, b ] ) => {

				const q = dir.clone().multiplyScalar( a ).addScaledVector( across, b );
				return inside( p, q.x, q.y );

			} ) ) continue;
			const key = `${ Math.floor( mid.x / LOT ) },${ Math.floor( mid.y / LOT ) }`;
			if ( ! parked.has( key ) ) parked.set( key, [] );
			// Nose in or backed in, a little off square.
			const heading = Math.atan2( across.x, across.y ) + ( hash( n, 2 ) < 0.7 ? 0 : Math.PI ) + ( hash( n, 3 ) - 0.5 ) * 0.06;
			parked.get( key ).push( [ mid.x, heightAt( mid.x, mid.y ), mid.y, heading, Math.floor( hash( n, 4 ) * PAINTS.length ), 0.92 + hash( n, 5 ) * 0.16 ] );

		}

	};

	for ( const ring of extras?.lots ?? [] ) lay( points( ring ), ( e, n ) => at( e, n ) + LOT_LIFT );
	// (A built place's car parks, whose tarmac and lines are the ground's own: car-park-shapes.js.)
	// (A dealer's are for sale, and nobody else's stand among them: trade-plan.js.)
	const sold = new Set( ( sale ?? [] ).flatMap( ( [ e, n ] ) => [ - 1, 0, 1 ].flatMap( i => [ - 1, 0, 1 ].map( j => `${ Math.round( e / 2 ) + i },${ Math.round( n / 2 ) + j }` ) ) ) );
	// (Nor on what a business has standing out, or before its doors.)
	const blocked = ( [ e, n, turn ] ) => !! out && [ - 1.9, 0, 1.9 ].some( d => out( e + Math.sin( turn ) * d, n + Math.cos( turn ) * d ) );
	for ( const [ e, n, turn, k, still ] of [ ...carsIn( bays, few ? 70 : 150, shade ).filter( q => ! sold.has( `${ Math.round( q[ 0 ] / 2 ) },${ Math.round( q[ 1 ] / 2 ) }` ) && ! blocked( q ) ), ...( sale ?? [] ).map( q => [ ...q, true ] ) ] ) {

		const key = `${ Math.floor( e / LOT ) },${ Math.floor( n / LOT ) }`;
		if ( ! parked.has( key ) ) parked.set( key, [] );
		parked.get( key ).push( [ e, at( e, n ) + LOT_LIFT, n, turn + ( still || hash( k, 2 ) < 0.75 ? 0 : Math.PI ) + ( hash( k, 3 ) - 0.5 ) * 0.06, Math.floor( hash( k, 4 ) * PAINTS.length ), 0.92 + hash( k, 5 ) * 0.16 ] );

	}

	// (Only the roofs there's a way up to, parking.js's roofWays: a car park needs its ramp.)
	for ( const { p, y, index } of footprints?.decks ?? [] ) {

		const footprint = footprints.find( f => f.index === index );
		if ( footprint?.way === null ) continue;

		// A parkade's top deck: in from its parapet.
		const middle = p.reduce( ( m, v ) => m.add( v ), new Vector2() ).divideScalar( p.length );
		const covered = !! footprint?.carRoof && hash( index, 9 ) < 0.55;
		if ( covered ) coveredAt.push( [ Math.round( middle.x ), Math.round( middle.y ), Math.round( y ) ] );
		lay( p.map( v => v.clone().add( middle.clone().sub( v ).setLength( Math.min( 1.2, middle.distanceTo( v ) * 0.2 ) ) ) ), () => y, covered );

	}

	if ( covers.position.length ) {

		group.add( covers.mesh( new MeshLambertMaterial( { color: 0x22344e, side: DoubleSide } ), 'covers' ) );
		group.add( posts.mesh( new MeshLambertMaterial( { color: 0xb9bdc1, side: DoubleSide } ), 'cover-posts' ) );

	}

	if ( lots.position.length ) colliders.add( lots.mesh( new MeshLambertMaterial( { map: lotTexture(), side: DoubleSide } ), 'lots' ) );
	// The cars: a mesh per square.
	const cells = [];
	if ( parked.size ) {

		const geometry = carGeometry();
		const material = new MeshLambertMaterial( { vertexColors: true } );
		const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), v = new Vector3(), up = new Vector3( 0, 1, 0 ), colour = new Color();
		for ( const [ key, list ] of parked ) {

			const mesh = new InstancedMesh( geometry, material, list.length );
			list.forEach( ( [ e, y, n, heading, paint, size ], i ) => {

				// (The scene's x is west: a heading from north, clockwise, turns the other way.)
				q.setFromAxisAngle( up, - heading );
				mesh.setMatrixAt( i, m.compose( v.set( - e, y, n ), q, s.setScalar( size ) ) );
				mesh.setColorAt( i, colour.setHex( PAINTS[ paint ] ) );

			} );
			mesh.computeBoundingSphere();
			mesh.castShadow = true;
			mesh.visible = false;
			const [ cx, cy ] = key.split( ',' ).map( Number );
			cells.push( { mesh, x: - ( cx + 0.5 ) * LOT, z: ( cy + 0.5 ) * LOT, half: LOT * 0.7, list: list.map( ( [ e, y, n, heading, paint, size ] ) => [ e, y, n, heading, PAINTS[ paint ], size ] ) } );
			group.add( mesh );

		}

		group.updateMatrixWorld = () => {};
		group.isStill = true;

	}

	// --- piers ---------------------------------------------------------------------------
	const decks = new Faces();
	const piles = new Faces();
	const plank = ( x, z ) => [ x / 2.5, z / 2.5 ];
	const side = ( a, b ) => {

		// The deck's edge board, and a pile under it every 7 m or so.
		const A = [ - a.x, DECK, a.y ], B = [ - b.x, DECK, b.y ];
		const length = a.distanceTo( b );
		piles.quad( A, B, [ B[ 0 ], DECK - 0.45, B[ 2 ] ], [ A[ 0 ], DECK - 0.45, A[ 2 ] ], [ [ 0, 0 ], [ length / 2.5, 0 ], [ length / 2.5, 0.18 ], [ 0, 0.18 ] ] );
		for ( let d = 1.2; d < length; d += 7 ) {

			const c = a.clone().lerp( b, d / length );
			const r = 0.2;
			const ring = [ [ - r, - r ], [ r, - r ], [ r, r ], [ - r, r ] ].map( ( [ x, y ] ) => [ - ( c.x + x ), c.y + y ] );
			for ( let i = 0; i < 4; i ++ ) {

				const [ x0, z0 ] = ring[ i ], [ x1, z1 ] = ring[ ( i + 1 ) % 4 ];
				piles.quad( [ x0, DECK - 0.4, z0 ], [ x1, DECK - 0.4, z1 ], [ x1, - 3, z1 ], [ x0, - 3, z0 ], [ [ 0, 0 ], [ 0.1, 0 ], [ 0.1, 1 ], [ 0, 1 ] ] );

			}

		}

	};

	const deck = p => {

		if ( p.length < 3 ) return;
		for ( const [ i, j, k ] of ShapeUtils.triangulateShape( p, [] ) ) {

			for ( const v of [ p[ i ], p[ j ], p[ k ] ] ) {

				decks.position.push( - v.x, DECK, v.y );
				decks.uv.push( ...plank( v.x, v.y ) );

			}

		}

		p.forEach( ( a, i ) => side( a, p[ ( i + 1 ) % p.length ] ) );

	};

	for ( const ring of extras?.piers ?? [] ) deck( points( ring ) );
	for ( const [ line, width ] of extras?.pier_lines ?? [] ) {

		const p = points( line );
		for ( let i = 0; i < p.length - 1; i ++ ) {

			const a = p[ i ], b = p[ i + 1 ];
			const n = new Vector2( - ( b.y - a.y ), b.x - a.x ).setLength( width / 2 );
			// (Each piece a little long, so the bends have no gaps.)
			const along = b.clone().sub( a ).setLength( Math.min( width / 2, 1.5 ) );
			const a0 = a.clone().sub( along ), b0 = b.clone().add( along );
			deck( [ a0.clone().add( n ), b0.clone().add( n ), b0.clone().sub( n ), a0.clone().sub( n ) ] );

		}

	}

	// Under each building over the water: its outline's hull, a walkway's width wider.
	for ( const f of footprints ?? [] ) {

		if ( ! f.wet ) continue;
		const hull = convexHull( f.p );
		if ( hull.length < 3 ) continue;
		const middle = hull.reduce( ( m, v ) => m.add( v ), new Vector2() ).divideScalar( hull.length );
		deck( hull.map( v => v.clone().add( v.clone().sub( middle ).setLength( 2.6 ) ) ) );

	}

	if ( decks.position.length ) {

		const planks = plankTexture();
		colliders.add( decks.mesh( new MeshLambertMaterial( { map: planks, side: DoubleSide } ), 'piers' ) );
		colliders.add( piles.mesh( new MeshLambertMaterial( { map: planks, color: 0x8a7a66, side: DoubleSide } ), 'piles' ) );

	}

	return {
		colliders, group,
		carCells: cells.map( cell => ( { cell, x: cell.x, z: cell.z, half: cell.half, list: cell.list } ) ),
		covered: coveredAt,
		count: { covers: covers.position.length / 72, stalls: lots.position.length / 18, cars: [ ...parked.values() ].reduce( ( n, l ) => n + l.length, 0 ), decks: decks.position.length / 9 },
		// The parked cars near the camera only.
		update( camera ) {

			for ( const cell of cells ) cell.mesh.visible = ! cell.swapped && Math.hypot( cell.x - camera.x, cell.z - camera.z ) < CARS_TO + LOT * 0.7;

		},
	};

}
