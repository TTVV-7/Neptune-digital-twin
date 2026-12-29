// A rider for the tests and pictures: the shortest way along the course's streets to each drop, over a 2 m grid.
import { createStreets } from '../src/drive-app/courier/sim.js';

export function route( course, spec ) {

	const keep = createStreets( course.streets ), step = 2;
	const free = ( i, j ) => keep( i * step, j * step )?.off === 0;
	const leg = ( from, to ) => {

		const cell = p => [ Math.round( p[ 0 ] / step ), Math.round( p[ 1 ] / step ) ];
		const [ si, sj ] = cell( from ), [ ti, tj ] = cell( to ), came = new Map( [ [ si + ',' + sj, null ] ] ), queue = [ [ si, sj ] ];
		for ( let head = 0; head < queue.length; head ++ ) {

			const [ i, j ] = queue[ head ];
			if ( Math.hypot( i - ti, j - tj ) <= 2 ) {

				const out = [];
				for ( let at = [ i, j ]; at; at = came.get( at[ 0 ] + ',' + at[ 1 ] ) ) out.push( [ at[ 0 ] * step, at[ 1 ] * step ] );
				return out.reverse();

			}
			for ( const [ a, b ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ], [ 1, 1 ], [ 1, - 1 ], [ - 1, 1 ], [ - 1, - 1 ] ] ) {

				const key = ( i + a ) + ',' + ( j + b );
				if ( came.has( key ) || Math.abs( i + a ) > 200 || Math.abs( j + b ) > 200 || ! free( i + a, j + b ) || [ 0.25, 0.5, 0.75 ].some( f => ! free( i + a * f, j + b * f ) ) ) continue;
				came.set( key, [ i, j ] ); queue.push( [ i + a, j + b ] );

			}

		}
		return null;

	};

	const legs = [];
	let from = spec.start;
	for ( const drop of spec.drops ) { const path = leg( from, drop ); if ( ! path ) return null; legs.push( [ ...path, drop ] ); from = drop; }
	return legs;

}

// ride.step's input, from where the bike is: toward the furthest spot a little way on that's in a straight line
// along the street.
export function pilot( course, legs ) {

	const keep = createStreets( course.streets );
	const clear = ( x, y, [ tx, ty ] ) => { const n = Math.ceil( Math.hypot( tx - x, ty - y ) ); for ( let i = 1; i <= n; i ++ ) { const p = keep( x + ( tx - x ) * i / n, y + ( ty - y ) * i / n ); if ( ! p || p.off > 0 ) return false; } return true; };
	let at = 0, leg = 0;
	return ( bike, next ) => {

		if ( next !== leg ) { leg = next; at = 0; }
		const path = legs[ Math.min( leg, legs.length - 1 ) ];

		const far = k => Math.hypot( path[ k ][ 0 ] - bike.x, path[ k ][ 1 ] - bike.y );
		for ( let k = at + 2; k < Math.min( path.length, at + 10 ); k ++ ) if ( far( k ) < far( at ) ) at = k;
		let aim = path[ Math.min( path.length - 1, at + 1 ) ];
		for ( let k = at + 2; k < Math.min( path.length, at + 8 ) && clear( bike.x, bike.y, path[ k ] ); k ++ ) aim = path[ k ];
		const off = Math.atan2( aim[ 0 ] - bike.x, aim[ 1 ] - bike.y ) - bike.heading, turn = Math.atan2( Math.sin( off ), Math.cos( off ) );
		return { turn: Math.max( - 1, Math.min( 1, turn * 3 ) ), brake: Math.abs( turn ) > 1 && bike.speed > 3 };

	};

}
