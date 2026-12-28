// Guard rails nobody put on the map: along the side of a road out of town where the ground falls away or water lies right below it.
// Mountain passes, lake shores and canyon roads have them nearly everywhere, and the open map hardly ever says so. plots.js draws them.
import { ROADSIDE } from './plots-plan.js';

const STEP = 3, OUT = - 0.15, MOST = 3500;
// (The town's quieter streets and the lanes go without, unless it's a cliff.)
const NONE = /path|service|track|pedestrian/, QUIET = /minor/;

/**
 * @param roads place.js's: [ line (dm, flat), width, kind, how high its deck is or null, ... , what sort of highway ]
 * @param lie( x, y ) the ground's height; wet( x, y ) whether it's water; street( x, y ) whether any street's there
 * @param open( x, y, by ) whether no building's there; near( x, y ) whether a rail of the map's own is;
 *   town( x, y ) whether it's among houses, where a street has its sidewalks and garden walls
 * @returns pieces as planPlots()'s lines: [ kind, how far from the road's middle (cm), x, y (dm), turn (hundredths), how long (dm), ... ]
 */
export function planDropRails( roads, { half = Infinity, lie, wet = () => false, street = () => false, open = () => true, near = () => false, town = () => false } ) {

	const out = [], r = Math.round, seen = new Set(), here = ( x, y ) => Math.abs( x ) < half && Math.abs( y ) < half;
	for ( const road of roads ) {

		const [ line, width, kind, deck ] = road;
		if ( deck || road[ 7 ] || NONE.test( kind ) || width < 4 || line.length < 4 ) continue;
		const deep = QUIET.test( kind ) ? 4.5 : 3, stations = [];
		for ( let i = 0; i + 3 < line.length; i += 2 ) {

			const [ ax, ay, bx, by ] = [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10 ], d = Math.hypot( bx - ax, by - ay ), n = Math.max( 1, r( d / STEP ) );
			if ( d > 0.3 ) for ( let k = 0; k < n; k ++ ) stations.push( { x: ax + ( bx - ax ) * ( k + 0.5 ) / n, y: ay + ( by - ay ) * ( k + 0.5 ) / n, ux: ( bx - ax ) / d, uy: ( by - ay ) / d, long: d / n } );

		}
		for ( const side of [ - 1, 1 ] ) {

			// (Where it's wanted: the ground 4 and 8 m out against the road's own edge.)
			const spots = stations.map( s => {

				const at = m => [ s.x + s.uy * side * ( width / 2 + m ), s.y - s.ux * side * ( width / 2 + m ) ], [ x, y ] = at( OUT );
				if ( ! here( x, y ) || street( ...at( 0.9 ) ) || wet( x, y ) || ! open( x, y, 0.4 ) || near( x, y ) || town( x, y ) ) return null;
				const edge = lie( s.x, s.y ), fall = edge - Math.min( lie( ...at( 4 ) ), lie( ...at( 8 ) ) ), water = ( wet( ...at( 4 ) ) || wet( ...at( 7 ) ) ) && fall > 0.8;
				const wanted = ( fall > deep || water ) && ! street( ...at( 4 ) ) && ! street( ...at( 8 ) ) && open( ...at( 5 ), 2 );
				return { x, y, s, wanted };

			} );
			// (A rail doesn't stop for a few metres, and nobody puts up a short one.)
			for ( let i = 1; i < spots.length; i ++ ) if ( spots[ i ] && ! spots[ i ].wanted && spots[ i - 1 ]?.wanted ) { let j = i; while ( j < spots.length && spots[ j ] && ! spots[ j ].wanted && j - i < 6 ) j ++; if ( spots[ j ]?.wanted ) for ( let k = i; k < j; k ++ ) spots[ k ].wanted = true; }
			for ( let i = 0; i < spots.length; ) {

				let j = i;
				while ( spots[ j ]?.wanted ) j ++;
				if ( j - i >= 7 ) for ( let k = i; k < j && out.length / 6 < MOST; k ++ ) {

					// (On the outside of a bend the pieces stretch to meet, on the inside they shrink.)
					const { x, y, s } = spots[ k ], a = spots[ k - 1 ], b = spots[ k + 1 ], gap = [ k > i && a, k + 1 < j && b ].filter( Boolean ).map( q => Math.hypot( q.x - x, q.y - y ) ), long = Math.min( 4.4, gap.length ? Math.max( ...gap ) : s.long );
					const key = `${ r( x / 1.5 ) },${ r( y / 1.5 ) }`;
					if ( long < 0.6 || seen.has( key ) ) continue;
					seen.add( key );
					// Its beam on the road's side, as planPlots() turns one: along the road one way or the other.
					const turn = Math.atan2( s.ux, s.uy ) + ( side < 0 ? Math.PI : 0 ), road_ = Math.atan2( s.x - x, s.y - y ), faced = Math.sin( turn - road_ ) < 0 ? turn + Math.PI : turn;
					out.push( ROADSIDE, r( ( width / 2 + OUT ) * 100 ), r( x * 10 ), r( y * 10 ), r( faced * 100 ), r( long * 10 ) );

				}
				i = Math.max( j, i + 1 );

			}

		}

	}
	return out;

}
