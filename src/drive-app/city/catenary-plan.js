// The wires over streetcar tracks and electric railways, and what holds them up: a mast with an arm where there's room beside the
// tracks, a wire across to two masts or to the walls of the houses where there isn't, a frame over a railway's many tracks.
// catenary.js draws them.

export const ARM = 0, SPAN = 1, FRAME = 2;
// How far apart they stand (m), and how far from the middle of the outermost track the nearest one can.
const EVERY = { tram: 33, rail: 55 }, OFF = { tram: 1.95, rail: 2.75 }, MOST = 900;

/** Whether an ordinary railway there has wires over it: most of Europe's, Japan's, Korea's, China's and India's, few elsewhere. */
export function electric( lat, lon ) {

	const within = ( s, n, w, e ) => lat > s && lat < n && lon > w && lon < e;
	// (The British Isles' and the Baltic states' mostly run without, or off a third rail; Greece's and Albania's too.)
	if ( within( 49.8, 61, - 11, 1.9 ) || within( 53.8, 59.8, 20.8, 28.5 ) || within( 34, 42.2, 19, 28 ) ) return false;
	return within( 36, 71, - 9.6, 30 ) || within( 31, 43, 126, 142 ) || within( 20, 42, 100, 124 ) || within( 8, 32, 69, 90 );

}

/**
 * @param lines { tram: [ [ x, y, ... ] (dm) ], rail: the same }: the tracks that have wires
 * @param free( x, y ) whether a mast can stand there: off the streets and the tracks, out of the water
 * @param housed( x, y ) whether a building's there
 * @param masts the map's own, [ x, y ] (m): where there's one by a support it stands there
 * @returns { supports: [ kind, x, y, turn (hundredths: along the track), left, right (dm, to its masts, below 0 for a wall), nearest, farthest track (dm, + to the right) and whether it's a railway, ... ] (dm), wires: { tram, rail: [ [ x, y, ... ] ] (dm) } }, or null
 */
export function planCatenary( { tram = [], rail = [] }, { half = Infinity, free = () => true, housed = () => false, masts = [] } = {} ) {

	const r = Math.round, supports = [], tracks = [ ...tram.map( line => [ line, 'tram' ] ), ...rail.map( line => [ line, 'rail' ] ) ].filter( ( [ line ] ) => line.length > 3 );
	if ( ! tracks.length ) return null;
	// Every track in short steps, to find the ones side by side.
	const C = 12, cells = new Map(), key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C ), STEP = 3;
	tracks.forEach( ( [ line ], id ) => { for ( let i = 0; i + 3 < line.length; i += 2 ) {

		const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, dx = line[ i + 2 ] / 10 - ax, dy = line[ i + 3 ] / 10 - ay, l = Math.hypot( dx, dy );
		if ( l < 0.05 ) continue;
		for ( let k = 0, n = Math.ceil( l / STEP ); k < n; k ++ ) { const x = ax + dx * k / n, y = ay + dy * k / n, at = key( x, y ), q = [ x, y, dx / l, dy / l, id ], list = cells.get( at ); if ( list ) list.push( q ); else cells.set( at, [ q ] ); }

	} } );
	const near = ( x, y, reach ) => { const out = [], R = Math.ceil( reach / C ); for ( let a = - R; a <= R; a ++ ) for ( let b = - R; b <= R; b ++ ) for ( const q of cells.get( key( x + a * C, y + b * C ) ) ?? [] ) if ( Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < reach ) out.push( q ); return out; };
	const offTrack = ( x, y, by ) => ! near( x, y, by + STEP / 2 ).some( ( [ a, b, ux, uy ] ) => { const dx = x - a, dy = y - b; return Math.abs( dx * uy - dy * ux ) < by && Math.abs( dx * ux + dy * uy ) <= STEP / 2 + 0.1; } );
	// (Where there's one already, for the track beside it.)
	const done = new Map(), held = ( x, y, by, reach ) => { const R = Math.ceil( reach / C ); for ( let a = - R; a <= R; a ++ ) for ( let b = - R; b <= R; b ++ ) for ( const q of done.get( key( x + a * C, y + b * C ) ) ?? [] ) if ( q[ 2 ] === by && Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < reach ) return true; return false; };
	const mark = ( x, y, by ) => { const k = key( x, y ), list = done.get( k ); if ( list ) list.push( [ x, y, by ] ); else done.set( k, [ [ x, y, by ] ] ); };
	tracks.forEach( ( [ line, kind ] ) => {

		const every = EVERY[ kind ], least = OFF[ kind ];
		let left = every * 0.3;
		for ( let i = 0; i + 3 < line.length; i += 2 ) {

			const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, dx = line[ i + 2 ] / 10 - ax, dy = line[ i + 3 ] / 10 - ay, l = Math.hypot( dx, dy );
			if ( l < 0.05 ) continue;
			const ux = dx / l, uy = dy / l;
			for ( ; left < l; left += every ) {

				const x = ax + ux * left, y = ay + uy * left;
				if ( supports.length >= MOST * 9 || Math.abs( x ) > half || Math.abs( y ) > half || held( x, y, kind, every * 0.45 ) ) continue;
				// The tracks beside it, by how far to the right each is; all a railway's, the pair of a street's.
				const wide = kind === 'rail' ? 14 : 4.6, sides = [ 0 ];
				for ( const [ a, b, vx, vy, id ] of near( x, y, wide + 2 ) ) { const ex = a - x, ey = b - y, along = ex * ux + ey * uy, side = ex * uy - ey * ux; if ( Math.abs( along ) < STEP * 0.7 && Math.abs( vx * uy - vy * ux ) < 0.2 && Math.abs( side ) < wide && tracks[ id ][ 1 ] === kind ) sides.push( side ); }
				const lo = Math.min( ...sides ), hi = Math.max( ...sides ), far = kind === 'rail' ? 7 : 11;
				// Out from the outermost track: the first spot a mast can stand, or a house's wall to tie to.
				const seek = ( from, sign ) => {

					for ( let d = least; d <= far; d += 0.4 ) {

						const s = from + sign * d, px = x + uy * s, py = y - ux * s;
						if ( housed( px, py ) ) return kind === 'tram' ? [ s, true ] : null;
						if ( free( px, py ) && offTrack( px, py, least - 0.1 ) ) return [ s, false ];

					}
					return null;

				};
				const a = seek( lo, - 1 ), b = seek( hi, 1 ), reach = q => q && ! q[ 1 ] ? Math.max( q[ 0 ] - lo, hi - q[ 0 ] ) : Infinity;
				const ra = reach( a ), rb = reach( b ), arm = Math.min( ra, rb ) < ( kind === 'rail' ? 7.4 : 7 );
				let own = null;
				if ( arm ) own = ra < rb ? [ ARM, a[ 0 ], a[ 0 ] ] : [ ARM, b[ 0 ], b[ 0 ] ];
				else if ( a && b ) own = [ kind === 'rail' ? FRAME : SPAN, a[ 0 ], b[ 0 ] ];
				if ( ! own ) { continue; }
				const spots = arm ? [ [ x + uy * own[ 1 ], y - ux * own[ 1 ] ] ] : [];
				// (The map's own mast, if it stands about there: this one's put level with it along the track.)
				const mapped = arm && masts.find( m => Math.hypot( m[ 0 ] - spots[ 0 ][ 0 ], m[ 1 ] - spots[ 0 ][ 1 ] ) < every * 0.4 && Math.abs( ( m[ 0 ] - x ) * uy - ( m[ 1 ] - y ) * ux - own[ 1 ] ) < 1.5 );
				const along = mapped ? ( mapped[ 0 ] - x ) * ux + ( mapped[ 1 ] - y ) * uy : 0, sx = x + ux * along, sy = y + uy * along;
				const ok = ! along || free( sx + uy * own[ 1 ], sy - ux * own[ 1 ] ), px = ok ? sx : x, py = ok ? sy : y;
				for ( const s of sides ) mark( x + uy * s, y - ux * s, kind );
				supports.push( own[ 0 ], r( px * 10 ), r( py * 10 ), r( Math.atan2( ux, uy ) * 100 ), r( own[ 1 ] * 10 ), r( own[ 2 ] * 10 ), r( lo * 10 ), r( hi * 10 ), ( kind === 'rail' ? 1 : 0 ) + ( ! arm && a[ 1 ] ? 2 : 0 ) + ( ! arm && b[ 1 ] ? 4 : 0 ) );

			}
			left -= l;

		}

	} );
	return { supports, wires: { ...tram.length && { tram }, ...rail.length && { rail } } };

}
