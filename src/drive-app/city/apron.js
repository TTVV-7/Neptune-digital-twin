// The concrete of a port's yard, laid on the ground's own triangles and cut where they're cut at the
// water (shore.js), so it reaches the quay's edge with no strip of bare ground left along it.

import { seaDistance, toTheWall } from './shore.js';

const EDGE = 0.72;	// the ground's lowest at the shore, as shore.js draws it
const REACH = 12;	// how far past the port's outline the shore's still its quay (m)
const LIFT = 0.07;

function inside( ring, x, y ) {

	let yes = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

		const a = ring[ i ], b = ring[ j ];
		if ( ( a.y > y ) !== ( b.y > y ) && x < ( b.x - a.x ) * ( y - a.y ) / ( b.y - a.y ) + a.x ) yes = ! yes;

	}

	return yes;

}

const near = ( ring, x, y, reach ) => ring.some( ( a, i ) => {

	const b = ring[ ( i + 1 ) % ring.length ], dx = b.x - a.x, dy = b.y - a.y;
	const t = Math.min( 1, Math.max( 0, ( ( x - a.x ) * dx + ( y - a.y ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
	return Math.hypot( x - a.x - dx * t, y - a.y - dy * t ) < reach;

} );

// A triangle of points [ east, height, north, how far out to sea ] cut down to what's on land.
export function ashore( triangle ) {

	const out = [];
	for ( let i = 0; i < 3; i ++ ) {

		const a = triangle[ i ], b = triangle[ ( i + 1 ) % 3 ];
		if ( a[ 3 ] <= 0 ) out.push( a );
		if ( a[ 3 ] * b[ 3 ] < 0 ) {

			const t = a[ 3 ] / ( a[ 3 ] - b[ 3 ] );
			out.push( a.map( ( v, k ) => v + ( b[ k ] - v ) * t ) );

		}

	}

	return out;

}

/**
 * The pieces of one port's concrete: { corners: [ east, height, north ] x 3 or 4, x, y (its square) }.
 * @param ring its outline, [ { x: east, y: north } ]
 * @param ground the city's ground (build.js): points every `spacing` m from the north west corner
 * @param skip (east, north) => true where nothing should be put
 */
export function apronSlabs( ring, ground, skip = null ) {

	let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
	for ( const v of ring ) {

		x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y );

	}

	const slabs = [];
	if ( ( x1 - x0 ) * ( y1 - y0 ) > 4e6 ) return slabs;
	const { columns, rows, spacing, west, north, kinds, walled, quays } = ground;
	const heights = walled || quays ? toTheWall( ground ) : ground.heights, out = seaDistance( ground ), sea = ( ground.kinds_names ?? [ 'land', 'sea' ] ).indexOf( 'sea' );
	const c0 = Math.max( 0, Math.floor( ( x0 - REACH - west ) / spacing ) ), c1 = Math.min( columns - 2, Math.ceil( ( x1 + REACH - west ) / spacing ) );
	const r0 = Math.max( 0, Math.floor( ( north - y1 - REACH ) / spacing ) ), r1 = Math.min( rows - 2, Math.ceil( ( north - y0 + REACH ) / spacing ) );
	for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) {

		const x = west + c * spacing, y = north - r * spacing, cx = x + spacing / 2, cy = y - spacing / 2;
		const i = r * columns + c, ids = [ i, i + 1, i + columns, i + columns + 1 ];
		const wet = ids.filter( j => kinds[ j ] === sea ).length;
		if ( wet === 4 || skip?.( cx, cy ) || ! inside( ring, cx, cy ) && ! ( wet && near( ring, cx, cy, REACH ) ) ) continue;
		// (A square with no water in it is all land, however near the sea.)
		const [ A, B, D, E ] = ids.map( ( j, k ) => [ x + ( k % 2 ) * spacing, Math.max( heights[ j ], EDGE ), y - ( k >> 1 ) * spacing, wet ? out[ j ] || - 0.01 : - 1 ] );
		// (On the same two triangles as the ground.)
		for ( const triangle of [ [ A, D, B ], [ B, D, E ] ] ) {

			const land = ashore( triangle );
			for ( let k = 1; k + 1 < land.length; k += 2 ) slabs.push( { corners: [ land[ 0 ], land[ k ], land[ k + 1 ], ...( land[ k + 2 ] ? [ land[ k + 2 ] ] : [] ) ].map( p => [ p[ 0 ], p[ 1 ] + LIFT, p[ 2 ] ] ), x, y } );

		}

	}

	return slabs;

}
