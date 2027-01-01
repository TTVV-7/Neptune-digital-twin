// The walls that keep a motorway's noise from the houses behind it, which the open map hardly ever has: along the verge wherever homes
// stand close by, in one run past small gaps, stepping down at its ends, never over a slip road, a street or a bridge. Plain sums:
// sound-walls.js draws them.

const STEP = 4, VERGE = 4.6, CELL = 24, STRETCH = 340;
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

/** What a country builds them of: 'concrete', 'timber' or 'steel'. */
export const wallSort = ( lat, lon ) => lon < - 30 ? 'concrete' : lat > 30 && lon > 124 && lon < 146 ? 'steel' : lat > 54 || lon > 110 && lat < - 10 ? 'timber' : lon > - 12 && lon < 40 && lat > 35 ? lon > 4.5 ? 'steel' : 'timber' : 'concrete';

/**
 * @param roads place.js's: [ line (dm, flat), width, kind, how high its deck is or null, ... , [ 7 ] 1 for a motorway's carriageway ]
 * @param homes [ [ x, y ] ] the houses' and flats' middles (m); half how far the square goes (m)
 * @param share how much of it has them, a stretch here and there: there's a view to be had too
 * @param street( x, y, by ) whether any road's within so much; open( x, y ) whether no building's there; wet( x, y ); lie( x, y ) the ground's height
 * @returns [ { at: [ x, y ] (its middle), heading (radians from north, along it), long, high, sort: 0 whole, 1 stepping down, out: which side its road is (-1 left of it, 1 right) } ]
 */
export function planSoundWalls( roads, homes, { half = Infinity, share = 0.5, street = () => false, open = () => true, wet = () => false, lie = () => 0, most = 2400 } = {} ) {

	const list = [], seen = new Set(), cells = new Map(), key = ( x, y ) => `${ Math.floor( x / CELL ) },${ Math.floor( y / CELL ) }`;
	for ( const [ x, y ] of homes ) { const k = key( x, y ); cells.has( k ) ? cells.get( k ).push( [ x, y ] ) : cells.set( k, [ [ x, y ] ] ); }
	const lived = ( x, y, by ) => { const r = Math.ceil( by / CELL ); let n = 0; for ( let b = - r; b <= r; b ++ ) for ( let a = - r; a <= r; a ++ ) for ( const h of cells.get( key( x + a * CELL, y + b * CELL ) ) ?? [] ) if ( Math.hypot( h[ 0 ] - x, h[ 1 ] - y ) < by ) n ++; return n; };
	if ( ! homes.length ) return list;
	for ( const road of roads ) {

		const [ line, width, , deck ] = road;
		if ( road[ 7 ] !== 1 || road[ 6 ] ) continue;
		const stations = [];
		let left = STEP / 2;
		for ( let i = 0; i + 3 < line.length; i += 2 ) {

			const [ ax, ay, bx, by ] = [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10 ], d = Math.hypot( bx - ax, by - ay );
			if ( d < 0.05 ) continue;
			for ( ; left < d; left += STEP ) stations.push( { x: ax + ( bx - ax ) * left / d, y: ay + ( by - ay ) * left / d, ux: ( bx - ax ) / d, uy: ( by - ay ) / d, up: deck ? ( deck[ i / 2 ] + deck[ i / 2 + 1 ] ) / 20 : null } );
			left -= d;

		}
		for ( const side of [ - 1, 1 ] ) {

			// (null: nothing can stand there. A deck high over the ground has its parapet, and a road deep under it a bank.)
			const spots = stations.map( s => {

				const at = m => [ s.x + s.uy * side * ( width / 2 + m ), s.y - s.ux * side * ( width / 2 + m ) ], [ x, y ] = at( VERGE );
				if ( Math.max( Math.abs( x ), Math.abs( y ) ) > half - 6 || street( x, y, 1.6 ) || wet( x, y ) || ! open( x, y ) || ! open( ...at( VERGE + 2 ) ) ) return null;
				const ground = lie( x, y );
				if ( Math.abs( ground - ( s.up ?? lie( s.x, s.y ) ) ) > 2.4 ) return null;
				return { x, y, ground, wanted: hash( Math.floor( x / STRETCH ) + side * 0.37, Math.floor( y / STRETCH ) ) < share && ( lived( ...at( 26 ), 21 ) > 0 || lived( ...at( 44 ), 18 ) > 1 ) };

			} );
			for ( let i = 1; i < spots.length; i ++ ) if ( spots[ i ] && ! spots[ i ].wanted && spots[ i - 1 ]?.wanted ) { let j = i; while ( spots[ j ] && ! spots[ j ].wanted && j - i < 12 ) j ++; if ( spots[ j ]?.wanted ) for ( let k = i; k < j; k ++ ) spots[ k ].wanted = true; }
			for ( let i = 0; i < spots.length; ) {

				let j = i;
				while ( spots[ j ]?.wanted ) j ++;
				if ( j - i >= 12 ) for ( let k = i; k + 1 < j && list.length < most; k ++ ) {

					// (A panel from each spot to the next, so that they meet on a bend.)
					const a = spots[ k ], b = spots[ k + 1 ], long = Math.hypot( b.x - a.x, b.y - a.y ), x = ( a.x + b.x ) / 2, y = ( a.y + b.y ) / 2, mark = `${ Math.round( x / 3 ) },${ Math.round( y / 3 ) }`;
					if ( long < 1 || long > 7 || seen.has( mark ) ) continue;
					seen.add( mark );
					const end = Math.min( k - i, j - 2 - k );
					list.push( { at: [ x, y ], heading: Math.atan2( b.x - a.x, b.y - a.y ), long, high: [ 1.7, 2.5, 3.2 ][ end ] ?? 3.7, sort: end < 3 ? 1 : 0, out: - side } );

				}
				i = Math.max( j, i + 1 );

			}

		}

	}
	return list;

}
