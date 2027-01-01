// What a tug has behind it on its line (harbour.js sails the tugs): on the coast of British Columbia and its neighbours a boom of logs
// or a barge heaped with wood chips, elsewhere one of gravel. It's dragged, so it cuts the corners the tug goes round. Not solid.
import { Group, InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Parts, steelPaint } from './bridge-parts.js';

const LINE = 34;	// how long the line is (m)
// long, beam (m); high: how far up its line's made fast.
export const TOWS = { logs: { long: 84, beam: 19, high: 0.3 }, chips: { long: 62, beam: 16.5, high: 2.2 }, gravel: { long: 58, beam: 15.5, high: 1.8 } };
const RUST = 0x6d3b2c, BLACK = 0x24272a, CHIPS = 0xd6b27a, GRAVEL = 0x8f8c86, BARK = [ 0x6b4a33, 0x7c5a3f, 0x5b3e2b, 0x8a6a4c ], CUT = 0xd9b98a;

/** Which kind is towed by tug number `n` at a place. */
export const towAt = ( lat, lon, n = 0 ) => lat > 45 && lat < 60 && lon > - 140 && lon < - 121 ? n % 2 ? 'chips' : 'logs' : 'gravel';

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

/**
 * Where a dragged thing's front end goes when what pulls it moves: straight towards it, no farther off than its line and no nearer than it is.
 * @param from { e, n } its front end's spot, or null to begin with, straight behind; hook { e, n }; heading the tug's (radians from north)
 * @param tail { e, n } its back end's, from the last time
 * @returns { from, tail, heading }
 */
export function dragged( { from = null, tail = null } = {}, hook, heading, long, line = LINE ) {

	const back = ( p, h, d ) => ( { e: p.e - Math.sin( h ) * d, n: p.n - Math.cos( h ) * d } ), towards = ( p, q, keep ) => Math.hypot( q.e - p.e, q.n - p.n ) < 0.01 ? keep : Math.atan2( q.e - p.e, q.n - p.n );
	if ( ! from ) { from = back( hook, heading, line ); return { from, tail: back( from, heading, long ), heading }; }
	const gap = Math.hypot( hook.e - from.e, hook.n - from.n );
	const front = gap > line ? back( hook, towards( from, hook, heading ), line ) : from, way = towards( tail, front, heading );
	return { from: front, tail: back( front, way, long ), heading: way };

}

const made = {}, whole = p => { const all = p.meshes( null, '' ).map( mesh => mesh.geometry ); return all.length > 1 ? mergeGeometries( all ) : all[ 0 ]; };

// Its shape: its front end at z 0, the rest behind it (-z), the water at 0.
function shape( kind ) {

	return made[ kind ] ??= ( () => {

		const { long, beam } = TOWS[ kind ], p = new Parts( ( [ x, y, z ] ) => new Vector3( z, y, x - long / 2 ) ), w = beam / 2, h = long / 2;
		if ( kind === 'logs' ) {

			// The boom sticks round the edge, and rows of logs lying along it, no two alike.
			const log = ( x0, x1, z, r, hex ) => { const n = 5, ring = x => Array.from( { length: n }, ( _, k ) => [ x, Math.cos( ( k + 0.5 - n / 2 ) / n * Math.PI * 1.3 ) * r - r * 0.2, z + Math.sin( ( k + 0.5 - n / 2 ) / n * Math.PI * 1.3 ) * r ] ), a = ring( x0 ), b = ring( x1 ); for ( let k = 0; k + 1 < n; k ++ ) { const t = ( k + 1 - n / 2 ) / n * Math.PI * 1.3; p.quad( a[ k ], b[ k ], b[ k + 1 ], a[ k + 1 ], [ 0, Math.cos( t ), Math.sin( t ) ], hex ); } for ( const [ q, s ] of [ [ a, - 1 ], [ b, 1 ] ] ) p.quad( q[ 0 ], q[ 1 ], q[ 3 ], q[ 4 ], [ s, 0, 0 ], CUT ); };
			for ( const s of [ - 1, 1 ] ) for ( let x = - h; x < h - 1; x += 14 ) log( x + 0.3, x + 13.7, s * w, 0.46, BARK[ 2 ] );
			for ( const s of [ - 1, 1 ] ) for ( const z of [ - 0.5, 0.5 ] ) p.box( s * h - 0.4, s * h + 0.4, - 0.3, 0.36, z * w - w / 2 + 0.3, z * w + w / 2 - 0.3, BARK[ 2 ] );
			for ( let row = 0; row < 6; row ++ ) for ( let z = - w + 0.95, k = 0; z < w - 0.8; k ++ ) {

				const r = 0.28 + hash( row, k ) * 0.24, x = - h + 0.9 + row * 13.7;
				if ( hash( k, row + 7 ) > 0.06 ) log( x + hash( k, row ) * 1.6, x + 11.6 + hash( row + 3, k ) * 1.7, z, r, BARK[ Math.floor( hash( k + 5, row ) * 4 ) ] );
				z += r + 0.42;

			}

			return whole( p );

		}

		// A flat barge, raked at both ends, walls round its load and the load heaped up in it.
		const deck = kind === 'chips' ? 2 : 1.6, wall = kind === 'chips' ? 5.4 : 2.8, heap = kind === 'chips' ? CHIPS : GRAVEL;
		p.box( - h + 4, h - 4, - 0.6, deck, - w, w, BLACK );
		for ( const s of [ - 1, 1 ] ) {

			p.quad( [ s * ( h - 4 ), - 0.6, - w ], [ s * ( h - 4 ), - 0.6, w ], [ s * h, deck - 0.5, w ], [ s * h, deck - 0.5, - w ], [ s, - 0.7, 0 ], BLACK );
			p.quad( [ s * h, deck - 0.5, - w ], [ s * h, deck - 0.5, w ], [ s * h, deck, w ], [ s * h, deck, - w ], [ s, 0, 0 ], BLACK );
			p.quad( [ s * ( h - 4 ), deck, - w ], [ s * ( h - 4 ), deck, w ], [ s * h, deck, w ], [ s * h, deck, - w ], [ 0, 1, 0 ], RUST );
			for ( const z of [ - 1, 1 ] ) { p.quad( [ s * ( h - 4 ), - 0.6, z * w ], [ s * h, deck - 0.5, z * w ], [ s * h, deck, z * w ], [ s * ( h - 4 ), deck, z * w ], [ 0, 0, z ], BLACK ); p.box( s * ( h - 1.6 ) - 0.3, s * ( h - 1.6 ) + 0.3, deck, deck + 0.7, z * ( w - 2 ) - 0.3, z * ( w - 2 ) + 0.3, BLACK ); }

		}

		const e = h - 5, i = w - 0.7;
		for ( const s of [ - 1, 1 ] ) { p.box( - e, e, deck, wall, s * i - 0.15, s * i + 0.15, RUST ); p.box( s * e - 0.15, s * e + 0.15, deck, wall, - i, i, RUST ); for ( let x = - e; x <= e + 0.1; x += e / 6 ) p.box( x - 0.12, x + 0.12, deck, wall + 0.1, s * ( i + 0.28 ) - 0.16, s * ( i + 0.28 ) + 0.16, RUST ); }
		// (Its heap: a row of rounded hills.)
		const nx = 24, nz = 8, tall = ( u, v ) => wall - 0.6 + ( 1 - Math.abs( v ) ** 1.6 ) * ( kind === 'chips' ? 2.2 : 2.6 ) * Math.min( 1, ( 1 - Math.abs( u ) ) * 6 ) * ( 0.72 + 0.28 * Math.cos( u * Math.PI * 5 ) + ( hash( Math.round( u * 99 ), Math.round( v * 99 ) ) - 0.5 ) * 0.12 ), at = ( a, b ) => { const u = a / nx * 2 - 1, v = b / nz * 2 - 1; return [ u * ( e - 0.2 ), tall( u, v ), v * ( i - 0.2 ) ]; };
		for ( let a = 0; a < nx; a ++ ) for ( let b = 0; b < nz; b ++ ) { const q = [ at( a, b ), at( a + 1, b ), at( a + 1, b + 1 ), at( a, b + 1 ) ], slope = ( q[ 3 ][ 1 ] - q[ 0 ][ 1 ] ) / ( q[ 3 ][ 2 ] - q[ 0 ][ 2 ] ), along = ( q[ 1 ][ 1 ] - q[ 0 ][ 1 ] ) / ( q[ 1 ][ 0 ] - q[ 0 ][ 0 ] ); p.quad( ...q, [ - along, 1, - slope ], heap ); }
		return whole( p );

	} )();

}

/** A tow for a tug that's `long` m: { group, update( hook boat { e, n, heading, tide, clock, near } ) } */
export function buildTow( kind, tug ) {

	const { long, high } = TOWS[ kind ], group = new Group(), load = new Mesh( shape( kind ), steelPaint() ), rope = new Mesh( line(), steelPaint() );
	group.name = `tow-${ kind }`;
	load.castShadow = load.receiveShadow = true;
	group.add( load, rope );
	let state = {};
	return { kind, group, update( { e, n, heading, tide = 0, clock = 0, near = true } ) {

		const hook = { e: e - Math.sin( heading ) * tug * 0.36, n: n - Math.cos( heading ) * tug * 0.36 };
		state = dragged( state, hook, heading, long );
		group.visible = near;
		if ( ! near ) return;
		load.position.set( - state.from.e, tide + Math.sin( clock * 0.6 ) * 0.04, state.from.n );
		load.rotation.set( 0, - state.heading, Math.sin( clock * 0.5 ) * 0.006, 'YXZ' );
		// (The line from the tug's stern down to it.)
		const de = state.from.e - hook.e, dn = state.from.n - hook.n, flat = Math.hypot( de, dn ) || 1, drop = high - 2.6;
		rope.position.set( - hook.e, tide + 2.6, hook.n );
		rope.rotation.set( - Math.atan2( drop, flat ), - Math.atan2( de, dn ), 0, 'YXZ' );
		rope.scale.set( 1, 1, Math.hypot( flat, drop ) );
		group.updateMatrixWorld( true );

	} };

}

/** Booms and barges tied up (booms-plan.js's list): one mesh a kind, and the piles they're tied to. */
export function buildMoored( list ) {

	const group = new Group(), m = new Matrix4(), posts = new Parts( ( [ x, y, z ] ) => new Vector3( z, y, x ) );
	group.name = 'booms';
	for ( const kind of Object.keys( TOWS ) ) {

		const some = list.filter( one => one.kind === kind );
		if ( ! some.length ) continue;
		const mesh = new InstancedMesh( shape( kind ), steelPaint(), some.length ), { long } = TOWS[ kind ];
		some.forEach( ( { at: [ e, n ], heading }, i ) => { const a = heading * Math.PI / 180; mesh.setMatrixAt( i, m.makeRotationY( - a ).setPosition( - ( e + Math.sin( a ) * long / 2 ), 0.02, n + Math.cos( a ) * long / 2 ) ); } );
		mesh.castShadow = mesh.receiveShadow = true;
		mesh.computeBoundingSphere();
		group.add( mesh );

	}
	for ( const { piles } of list ) for ( const [ e, n ] of piles ) for ( let k = 0; k < 3; k ++ ) { const a = k * 2.1, x = Math.cos( a ) * 0.42, z = Math.sin( a ) * 0.42; posts.beam( [ n + x * 1.9, - 3, - e + z * 1.9 ], [ n + x * 0.5, 4.6, - e + z * 0.5 ], 0.42, 0.42, BARK[ k ] ); }
	for ( const mesh of posts.meshes( steelPaint(), 'boom piles' ) ) { mesh.castShadow = true; group.add( mesh ); }
	return group;

}

let cord = null;
function line() { return cord ??= ( () => { const p = new Parts( ( [ x, y, z ] ) => new Vector3( z, y, x ) ); p.box( 0, 1, - 0.05, 0.05, - 0.05, 0.05, 0x3a3d40 ); return whole( p ); } )(); }
