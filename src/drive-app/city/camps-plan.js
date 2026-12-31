// Campgrounds and RV parks, off the open map's camp sites: a pitch every few metres along the lanes inside, nose to the lane, with a motorhome or a
// trailer on it, or a tent; where only paths go in, tents alone. (The ready-made cities' RV parks are make-features.py's.)
export const RV = 0, TENT = 1, BARE = 2;
const WHEELS = /\brv\b|trailer|caravan|motor ?home|camping-?car|stellplatz|wohnmobil/i, hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ a, b ] = ring[ i ], [ c, d ] = ring[ j ]; if ( b > y !== d > y && x < ( c - a ) * ( y - b ) / ( d - b ) + a ) hit = ! hit; } return hit; };

/**
 * @param camps [ { ring: [ [ x, y ] ] (m), name, wheels: whether the map says it's for motorhomes } ]
 * @param roads the record's: [ line (dm), width (m), class ]
 * @param free( x, y ) whether a spot's off the streets, the houses and the water
 * @returns [ [ x, y (dm), the way its lane is (hundredths of a radian, clockwise from north), what stands on it ] ]
 */
export function planCamps( camps, roads, { free = () => true, half = Infinity, most = 420 } = {} ) {

	const out = [], cells = new Map(), key = ( x, y ) => Math.floor( x / 12 ) * 65536 + Math.floor( y / 12 );
	const crowded = ( x, y, r ) => { for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const q of cells.get( key( x + a * 12, y + b * 12 ) ) ?? [] ) if ( Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < r ) return true; return false; };
	for ( const { ring, name = '', wheels = WHEELS.test( name ) } of camps ) {

		const xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), box = [ Math.min( ...xs ), Math.min( ...ys ), Math.max( ...xs ), Math.max( ...ys ) ], gap = wheels ? 6.8 : 10.5;
		for ( const lanes of [ true, false ] ) {

			const before = out.length;
			for ( const [ line, width, cls ] of roads ) {

				if ( ( cls === 'path' ) === lanes || cls === 'major' || width > 9 ) continue;
				let left = 4 + gap / 2;
				for ( let i = 0; i + 3 < line.length; i += 2 ) {

					const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, bx = line[ i + 2 ] / 10, by = line[ i + 3 ] / 10, long = Math.hypot( bx - ax, by - ay );
					if ( long < 0.1 ) continue;
					if ( Math.max( ax, bx ) < box[ 0 ] - 8 || Math.min( ax, bx ) > box[ 2 ] + 8 || Math.max( ay, by ) < box[ 1 ] - 8 || Math.min( ay, by ) > box[ 3 ] + 8 ) { left = Math.max( 0, left - long ) || gap / 2; continue; }
					const ux = ( bx - ax ) / long, uy = ( by - ay ) / long;
					for ( ; left <= long; left += gap ) for ( const side of [ 1, - 1 ] ) {

						if ( out.length >= most ) return out;
						// (A tent stands a little back from its lane, and none quite as far as the next.)
						const nx = uy * side, ny = - ux * side, mx = ax + ux * left, my = ay + uy * left, roll = hash( mx, my + side ), what = roll < ( wheels ? 0.88 : lanes ? 0.38 : 0 ) ? RV : roll < 0.9 ? TENT : BARE;
						const back = width / 2 + ( what === RV ? 6 : 5 + 3 * hash( my, mx + side ) ), x = mx + nx * back, y = my + ny * back;
						if ( Math.abs( x ) > half || Math.abs( y ) > half || crowded( x, y, gap * 0.92 ) ) continue;
						if ( ! [ [ - 5, - 2.6 ], [ - 5, 2.6 ], [ 0, - 3.6 ], [ 0, 3.6 ], [ 4.6, - 2.6 ], [ 4.6, 2.6 ], [ 0, 0 ] ].every( ( [ f, s ] ) => { const px = x - nx * f + ux * s, py = y - ny * f + uy * s; return inside( ring, px, py ) && free( px, py ) && ! landed( px, py, roads, line ) } ) ) continue;
						out.push( [ Math.round( x * 10 ), Math.round( y * 10 ), Math.round( Math.atan2( - nx, - ny ) * 100 ), what ] );
						const k = key( x, y ); if ( cells.has( k ) ) cells.get( k ).push( [ x, y ] ); else cells.set( k, [ [ x, y ] ] );

					}

					left -= long;

				}

			}

			// (Its paths only where no lane had room for one.)
			if ( out.length > before ) break;

		}

	}

	return out;

}

/** Whether a spot's on some other path or lane than its own. */
function landed( x, y, roads, own ) {

	for ( const [ line, width, cls ] of roads ) if ( line !== own && cls === 'path' ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

		const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, bx = line[ i + 2 ] / 10, by = line[ i + 3 ] / 10;
		if ( Math.min( ax, bx ) > x + 3 || Math.max( ax, bx ) < x - 3 || Math.min( ay, by ) > y + 3 || Math.max( ay, by ) < y - 3 ) continue;
		const dx = bx - ax, dy = by - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
		if ( Math.hypot( ax + dx * t - x, ay + dy * t - y ) < width / 2 + 0.3 ) return true;

	}

	return false;

}
