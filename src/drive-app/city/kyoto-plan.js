import { planTokyo } from './tokyo-plan.js';
import { REACH, QUIET } from './kyoto-quiet.js';

// Fushimi Inari's tunnels of red gates, the way up and the way down beside it: the map's own paths called 千本鳥居.
const GATES = [
	[ [ 34.966979, 135.774752 ], [ 34.966665, 135.775005 ], [ 34.966557, 135.775137 ], [ 34.966512, 135.775268 ], [ 34.966512, 135.775422 ] ],
	[ [ 34.966737, 135.775093 ], [ 34.966629, 135.775169 ], [ 34.966539, 135.775246 ] ],
], STEP = 0.95;

// Kyoto's street things: Tokyo's (tokyo-plan.js), but where its old streets have had their wires put under the ground and
// their poles taken away, and nothing stands about.
export function* planKyoto( ctx ) {

	const [ lat, lon ] = ctx.city.origin, north = 111195, east = north * Math.cos( lat * Math.PI / 180 );
	const quiet = QUIET.map( points => points.map( ( [ la, lo ] ) => [ ( lo - lon ) * east, ( la - lat ) * north ] ) );
	const near = ( x, y ) => quiet.some( line => line.some( ( a, i ) => {

		const b = line[ i + 1 ];
		if ( ! b ) return false;
		const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * dx + ( y - a[ 1 ] ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
		return Math.hypot( x - a[ 0 ] - dx * t, y - a[ 1 ] - dy * t ) < REACH;

	} ) );
	for ( const points of GATES ) {

		const line = points.map( ( [ la, lo ] ) => [ ( lo - lon ) * east, ( la - lat ) * north ] );
		if ( Math.hypot( ...line[ 0 ] ) > 2500 ) continue;
		let left = 0;
		for ( let i = 1; i < line.length; i ++ ) {

			const [ a, b ] = [ line[ i - 1 ], line[ i ] ], dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], long = Math.hypot( dx, dy );
			for ( ; left < long; left += STEP ) ctx.put( 'senbon', a[ 0 ] + dx * left / long, a[ 1 ] + dy * left / long, Math.atan2( dx, dy ), 0 );
			left -= long;

		}

	}

	yield;
	const edges = ctx.net.edges.filter( edge => { const p = edge.middle.p, m = Math.floor( p.length / 4 ) * 2; return ! near( p[ m ], p[ m + 1 ] ); } );
	return yield* planTokyo( { ...ctx, net: { ...ctx.net, edges } } );

}
