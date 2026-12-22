// A tile's ground as a mesh: its heights on a grid, as fine as asked for, with a skirt down round its
// edge so no gap shows beside a coarser neighbour, and the water over what's under it.

import { NODES, STEP, groundOf } from './tile-data.js';
import { TILE } from './frame.js';
import { MeshBuilder } from './mesh-builder.js';
import { pointsOf } from './paint.js';

const SKIRT = 12;

// The square from (x0, y0), `span` a side, a height every `step` m (a multiple of STEP): the arrays of
// a mesh, its uv from the south-west corner of its picture's top-left origin (paint.js).
export function groundMesh( data, { x0, y0, span, step } ) {

	groundOf( data );
	const { heights } = data;
	const n = span / step + 1;
	const size = n * n + 4 * n;
	const position = new Float32Array( size * 3 ), normal = new Int8Array( size * 4 ), uv = new Float32Array( size * 2 );
	const at = ( c, r ) => heights[ Math.min( Math.max( r, 0 ), NODES - 1 ) * NODES + Math.min( Math.max( c, 0 ), NODES - 1 ) ];
	const k = step / STEP;
	let v = 0;
	const put = ( i, j, drop = 0 ) => {

		const c = x0 / STEP + i * k, r = NODES - 1 - y0 / STEP - j * k;
		position.set( [ - ( x0 + i * step ), at( c, r ) - drop, y0 + j * step ], v * 3 );
		// From the heights either side, as far apart as the mesh's own points.
		const [ w, e, s, t ] = [ Math.max( c - k, 0 ), Math.min( c + k, NODES - 1 ), Math.min( r + k, NODES - 1 ), Math.max( r - k, 0 ) ];
		const dx = ( at( e, r ) - at( w, r ) ) / ( ( e - w ) * STEP ), dy = ( at( c, t ) - at( c, s ) ) / ( ( s - t ) * STEP );
		const l = 127 / Math.hypot( dx, dy, 1 );
		normal.set( [ dx * l, l, - dy * l, 0 ], v * 4 );
		uv.set( [ i / ( n - 1 ), 1 - j / ( n - 1 ) ], v * 2 );
		return v ++;

	};
	for ( let j = 0; j < n; j ++ ) for ( let i = 0; i < n; i ++ ) put( i, j );
	const index = [];
	for ( let j = 0; j < n - 1; j ++ ) for ( let i = 0; i < n - 1; i ++ ) {

		const a = j * n + i;
		// Split the way that follows the ground better.
		const y = p => position[ p * 3 + 1 ];
		if ( Math.abs( y( a ) - y( a + n + 1 ) ) <= Math.abs( y( a + 1 ) - y( a + n ) ) ) index.push( a, a + 1, a + n + 1, a, a + n + 1, a + n );
		else index.push( a, a + 1, a + n, a + 1, a + n + 1, a + n );

	}

	const edge = ( f, flip ) => {

		const first = v;
		for ( let i = 0; i < n; i ++ ) put( ...f( i ), SKIRT );
		for ( let i = 0; i < n - 1; i ++ ) {

			const [ p, q ] = [ f( i ), f( i + 1 ) ].map( ( [ a, b ] ) => b * n + a );
			if ( flip ) index.push( q, p, first + i, q, first + i, first + i + 1 );
			else index.push( p, q, first + i + 1, p, first + i + 1, first + i );

		}

	};
	edge( i => [ i, 0 ], true );
	edge( i => [ i, n - 1 ], false );
	edge( i => [ 0, i ], false );
	edge( i => [ n - 1, i ], true );
	return { position, normal, uv, index: size > 65535 ? new Uint32Array( index ) : new Uint16Array( index ) };

}

// The sea and the lakes: flat, at their own levels.
export function waterMesh( data ) {

	const out = new MeshBuilder();
	const lay = ( rings, level ) => out.polygon( rings.map( r => clipToTile( pointsOf( r ) ) ).filter( r => r.length > 5 ), () => level, [ 0, 0, 1 ], [ 255, 255, 255 ] );
	for ( const rings of data.sea ) lay( rings, 0 );
	// (KIND.water is 15 in tile-data.js's GROUND, and a pool 14.)
	for ( const [ kind, rings, level ] of data.areas ) if ( kind === 15 && level !== 0 ) lay( rings, level / 10 );
	return out.done();

}

// A ring kept to its tile (Sutherland and Hodgman's way).
function clipToTile( ring ) {

	for ( const [ a, b, c ] of [ [ 1, 0, 0 ], [ - 1, 0, TILE ], [ 0, 1, 0 ], [ 0, - 1, TILE ] ] ) {

		const out = [];
		const n = ring.length;
		for ( let k = 0; k < n; k += 2 ) {

			const [ x0, y0, x1, y1 ] = [ ring[ k ], ring[ k + 1 ], ring[ ( k + 2 ) % n ], ring[ ( k + 3 ) % n ] ];
			const d0 = a * x0 + b * y0 + c, d1 = a * x1 + b * y1 + c;
			if ( d0 >= 0 ) out.push( x0, y0 );
			if ( d0 >= 0 !== d1 >= 0 ) out.push( x0 + ( x1 - x0 ) * d0 / ( d0 - d1 ), y0 + ( y1 - y0 ) * d0 / ( d0 - d1 ) );

		}

		ring = out;

	}

	return ring;

}
