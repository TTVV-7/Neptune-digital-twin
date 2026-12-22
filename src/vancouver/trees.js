// A tile's trees, each where the lidar found one, as tall and as wide as it's there (scripts/
// vancouver/tiles.py). Close up a broadleaf is a lumpy crown on a trunk and a conifer tiers of
// branches; from further off each is a few triangles.

import { groundOf } from './tile-data.js';
import { MeshBuilder, chance, rgb, shade } from './mesh-builder.js';

// By what the tile says a tree is: unknown, broad street tree, conifer, cherry, maple, small.
const LEAVES = [ 0x66763f, 0x687a42, 0x3d5236, 0x7c7f4c, 0x6d7f3d, 0x75854f ].map( rgb );
const CONIFER = 2;
const BARK = rgb( 0x6a5a4a );

// A ball of 42 corners and 80 triangles (an icosahedron, each side split in four).
const ICO = ( () => {

	const t = ( 1 + Math.sqrt( 5 ) ) / 2;
	let v = [ [ - 1, t, 0 ], [ 1, t, 0 ], [ - 1, - t, 0 ], [ 1, - t, 0 ], [ 0, - 1, t ], [ 0, 1, t ], [ 0, - 1, - t ], [ 0, 1, - t ], [ t, 0, - 1 ], [ t, 0, 1 ], [ - t, 0, - 1 ], [ - t, 0, 1 ] ];
	const unit = p => p.map( n => n / Math.hypot( ...p ) );
	v = v.map( unit );
	const f = [ [ 0, 11, 5 ], [ 0, 5, 1 ], [ 0, 1, 7 ], [ 0, 7, 10 ], [ 0, 10, 11 ], [ 1, 5, 9 ], [ 5, 11, 4 ], [ 11, 10, 2 ], [ 10, 7, 6 ], [ 7, 1, 8 ], [ 3, 9, 4 ], [ 3, 4, 2 ], [ 3, 2, 6 ], [ 3, 6, 8 ], [ 3, 8, 9 ], [ 4, 9, 5 ], [ 2, 4, 11 ], [ 6, 2, 10 ], [ 8, 6, 7 ], [ 9, 8, 1 ] ];
	const made = new Map();
	const middle = ( a, b ) => {

		const key = Math.min( a, b ) * 100 + Math.max( a, b );
		if ( ! made.has( key ) ) made.set( key, v.push( unit( v[ a ].map( ( n, k ) => n + v[ b ][ k ] ) ) ) - 1 );
		return made.get( key );

	};
	const faces = f.flatMap( ( [ a, b, c ] ) => {

		const [ p, q, r ] = [ middle( a, b ), middle( b, c ), middle( c, a ) ];
		return [ [ a, p, r ], [ b, q, p ], [ c, r, q ], [ p, q, r ] ];

	} );
	return { small: { v: v.slice( 0, 12 ), f }, ball: { v, f: faces } };

} )();
const BALL = ICO.ball, SMALL = ICO.small;

// A lump of leaves: a ball `r` across the middle and `tall` up from it, knocked about, lighter above.
function lump( out, { v, f }, x, y, z, r, tall, colour, seed, up = 0 ) {

	const first = out.count;
	v.forEach( ( [ a, b, c ], k ) => {

		const n = 0.84 + 0.32 * chance( k * 7.3 + seed * 913, seed * 377 );
		out.corner( x + a * r * n, y + b * r * n, z + c * tall * n, a * 0.8, b * 0.8, c * 0.6 + 0.35, shade( colour, ( 0.6 + 0.24 * ( c + 1 ) + 0.1 * up ) * ( 0.9 + 0.22 * chance( k, seed * 100 ) ) ) );

	} );
	for ( const t of f ) out.index.push( first + t[ 0 ], first + t[ 1 ], first + t[ 2 ] );

}

function broadleaf( out, x, y, z, h, r, colour, seed, near ) {

	const foot = Math.min( h * 0.32, 3 );
	const half = ( h - foot ) / 2, middle = z + foot + half;
	if ( near ) {

		out.post( x, y, z - 0.3, z + foot + half * 0.5, Math.max( 0.09, h * 0.016 ), Math.max( 0.05, h * 0.009 ), 5, BARK, false );
		// A crown and the boughs standing out of it, each a lump of its own.
		lump( out, BALL, x, y, middle, r * 0.8, half * 0.92, colour, seed );
		const boughs = r > 2.2 ? 6 : r > 1.2 ? 4 : 2;
		for ( let k = 0; k < boughs; k ++ ) {

			const turn = ( k + 0.7 * chance( k, seed * 517 ) ) / boughs * 2 * Math.PI + seed * 6;
			const up = ( chance( seed * 811, k * 3.1 ) - 0.42 ) * half * 1.05;
			const out_ = r * Math.sqrt( Math.max( 0.15, 1 - ( up / half ) ** 2 ) ) * 0.62;
			const size = r * ( 0.4 + 0.16 * chance( k * 5, seed * 99 ) );
			lump( out, SMALL, x + Math.cos( turn ) * out_, y + Math.sin( turn ) * out_, middle + up, size, Math.min( size * 0.95, half * 0.6 ), shade( colour, 0.86 + 0.3 * chance( k, seed * 71 ) ), seed + k, up / half );

		}

		return;

	}

	const first = out.count;
	out.corner( x, y, z + h, 0, 0, 1, shade( colour, 1.08 ) );
	out.corner( x, y, z + foot * 0.7, 0, 0, - 1, shade( colour, 0.6 ) );
	for ( let k = 0; k < 6; k ++ ) {

		const a = k / 6 * 2 * Math.PI + seed * 6;
		const w = r * ( 0.88 + 0.2 * chance( k, seed * 100 ) );
		out.corner( x + Math.cos( a ) * w, y + Math.sin( a ) * w, middle + half * 0.1, Math.cos( a ) * 0.85, Math.sin( a ) * 0.85, 0.5, shade( colour, 0.88 ) );

	}

	for ( let k = 0; k < 6; k ++ ) {

		const a = first + 2 + k, b = first + 2 + ( k + 1 ) % 6;
		out.index.push( first, a, b, first + 1, b, a );

	}

}

function conifer( out, x, y, z, h, r, colour, seed, near ) {

	const tiers = near ? Math.min( 5, Math.max( 3, Math.round( h / 6 ) ) ) : 1;
	const sides = near ? 8 : 5;
	const foot = Math.min( h * 0.14, 2.5 );
	if ( near ) out.post( x, y, z - 0.3, z + h * 0.6, Math.max( 0.1, h * 0.014 ), 0.05, 5, BARK, false );
	for ( let t = 0; t < tiers; t ++ ) {

		const low = foot + ( h - foot ) * t / tiers * 0.9;
		const high = t === tiers - 1 ? h : foot + ( h - foot ) * Math.min( 1, ( t + 1.55 ) / tiers * 0.9 );
		const wide = r * ( 1 - t / tiers * 0.82 );
		const first = out.count;
		out.corner( x, y, z + high, 0, 0, 1, shade( colour, 1.12 ) );
		for ( let k = 0; k < sides; k ++ ) {

			const a = ( k + ( t % 2 ) / 2 ) / sides * 2 * Math.PI + seed * 6;
			const w = wide * ( near ? k % 2 ? 1.08 : 0.8 : 1 );
			out.corner( x + Math.cos( a ) * w, y + Math.sin( a ) * w, z + low - ( near && k % 2 ? h * 0.02 : 0 ), Math.cos( a ) * 0.85, Math.sin( a ) * 0.85, 0.45, shade( colour, 0.72 + 0.12 * chance( k + t, seed * 100 ) ) );

		}

		for ( let k = 0; k < sides; k ++ ) out.index.push( first, first + 1 + k, first + 1 + ( k + 1 ) % sides );
		// Its underside, dark.
		if ( near ) for ( let k = 1; k < sides - 1; k ++ ) out.index.push( first + 1, first + 2 + k, first + 1 + k );

	}

}

// near: whole trees; else from further off. In four meshes, as buildingsOf, each with
// `trees`: where each stands (at: x, y) and its first corner in the mesh (clear-trees.js).
export function treesOf( data, near ) {

	const ground = groundOf( data );
	const quarters = [ 0, 1, 2, 3 ].map( () => new MeshBuilder() );
	const stand = quarters.map( () => ( { at: [], starts: [] } ) );
	const t = data.trees;
	for ( let k = 0; k < t.length; k += 4 ) {

		const x = t[ k ] / 10, y = t[ k + 1 ] / 10, h = t[ k + 2 ] / 10, r = ( t[ k + 3 ] & 255 ) / 10;
		// The tallest that nothing names are firs, cedars and hemlocks.
		const kind = t[ k + 3 ] >> 8 || ( h > 20 ? CONIFER : 0 );
		if ( ! near && h < 3.6 ) continue;
		const seed = chance( t[ k ], t[ k + 1 ] );
		const colour = shade( LEAVES[ kind ] ?? LEAVES[ 0 ], 0.82 + 0.36 * chance( t[ k + 1 ], t[ k ] ) );
		const quarter = ( x > 250 ? 1 : 0 ) + ( y > 250 ? 2 : 0 );
		const out = quarters[ quarter ];
		stand[ quarter ].at.push( x, y );
		stand[ quarter ].starts.push( out.count );
		( kind === CONIFER ? conifer : broadleaf )( out, x, y, ground( x, y ), h, Math.max( kind === CONIFER ? Math.min( r, h * 0.17 ) : r, 0.6 ), colour, seed, near );

	}

	return quarters.map( ( q, k ) => {

		const mesh = q.done();
		return mesh && { ...mesh, trees: { at: new Float32Array( stand[ k ].at ), starts: new Uint32Array( stand[ k ].starts ) } };

	} );

}
