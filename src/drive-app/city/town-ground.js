// The ground under a town where the free height map is a radar's from orbit (regions.js's `roofs`): its roofs and trees
// are in it, and streets that are level went up and down 5 to 20 m from block to block. In among the houses the
// ground is taken from the lower parts round each spot (place.js's `evened`); on a real hill, which goes on up for
// longer than a block of roofs does, and out of town, it's as it came.

// m round a spot its low parts are looked for in, how far up them from the lowest, times it's smoothed.
export const TOWN = { even: 160, lows: 0.18, smooth: 12 };
// m either side of a spot the lie of the land's told from; m round it its houses are counted in.
const LIE = 170, ROUND = 110;
// How steep that is where it begins to be a hill, and where it's all one.
const LEVEL = 0.045, HILL = 0.11;
// How much of the ground houses stand on where a town begins, and where it's all one.
const LOOSE = 0.05, CLOSE = 0.13;
// A rock that stands up in the middle of a town (Athens' Acropolis, Santiago's Santa Lucía): that much over the town's ground (m), and
// next to nothing built within KNOLL m.
const KNOLL = 70, STANDS = [ 9, 17 ], BARE = [ 0.12, 0.22 ];

const ease = ( from, to, v ) => { const t = Math.max( 0, Math.min( 1, ( v - from ) / ( to - from ) ) ); return t * t * ( 3 - 2 * t ); };
// How much further than the square the heights are read, m.
export const MARGIN = TOWN.even + TOWN.smooth * 10 + LIE;

/**
 * The square's heights with the town's roofs taken out.
 * @param heightAt ( column, row ) => m, also for spots outside of the square; evened: place.js's
 * @param built rings [ [ x, y ], … ] of the houses, m from the middle; known: [ x0, y0, x1, y1 ], where they're known
 * @param past if given, it's called with ( column, row ) => the height of a spot outside of the square, and how many cells past it that goes
 * @returns the new heights, or null for one with no town in it
 */
export function townGround( { columns, rows, spacing, half, heightAt, evened, built, known, wet, past } ) {

	const cells = m => Math.round( m / spacing ), pad = 2 * Math.ceil( cells( MARGIN ) / 2 ), across = columns + 2 * pad, down = rows + 2 * pad;
	const x0 = - half - pad * spacing, y0 = half + pad * spacing;
	// The houses' share of the ground round each spot. (By their boxes: turned ones count for a little more than they are.)
	const share = new Float32Array( across * down );
	let any = false;
	for ( const ring of built ) {

		let west = Infinity, east = - Infinity, south = Infinity, north = - Infinity, area = 0;
		for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

			const [ x, y ] = ring[ i ];
			west = Math.min( west, x ); east = Math.max( east, x ); south = Math.min( south, y ); north = Math.max( north, y );
			area += ring[ j ][ 0 ] * y - x * ring[ j ][ 1 ];

		}

		const c0 = Math.floor( ( west - x0 ) / spacing ), c1 = Math.floor( ( east - x0 ) / spacing ), r0 = Math.floor( ( y0 - north ) / spacing ), r1 = Math.floor( ( y0 - south ) / spacing );
		const each = Math.abs( area ) / 2 / ( ( c1 - c0 + 1 ) * ( r1 - r0 + 1 ) * spacing * spacing );
		for ( let r = Math.max( 0, r0 ); r <= Math.min( down - 1, r1 ); r ++ ) for ( let c = Math.max( 0, c0 ); c <= Math.min( across - 1, c1 ); c ++ ) { share[ r * across + c ] += each; any = true; }

	}

	if ( ! any ) return null;
	const round = cells( ROUND ), counted = new Float32Array( across * down );
	for ( let r = 0; r < down; r ++ ) for ( let c = 0; c < across; c ++ ) {

		const x = x0 + c * spacing, y = y0 - r * spacing;
		if ( x >= known[ 0 ] && x <= known[ 2 ] && y >= known[ 1 ] && y <= known[ 3 ] ) counted[ r * across + c ] = 1;

	}

	const houses = summed( share, across, down ), told = summed( counted, across, down );
	const townAt = ( c, r ) => { const box = [ c + pad - round, r + pad - round, c + pad + round, r + pad + round ], n = told( ...box ); return n ? ease( LOOSE, CLOSE, houses( ...box ) / n ) : 0; };
	const town = new Float32Array( columns * rows );
	let most = 0;
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) most = Math.max( most, town[ r * columns + c ] = townAt( c, r ) );

	if ( ! most ) return null;
	const inner = i => { const c = i % across - pad, r = Math.floor( i / across ) - pad; return c >= 0 && r >= 0 && c < columns && r < rows ? r * columns + c : - 1; };
	const around = new Float32Array( across * down );
	for ( let i = 0; i < around.length; i ++ ) { const h = heightAt( i % across - pad, Math.floor( i / across ) - pad ); around[ i ] = Number.isFinite( h ) ? h : 0; }
	// (Every other spot is enough for something so smooth, at a tenth of the time.)
	const wide = Math.ceil( across / 2 ), deep = Math.ceil( down / 2 ), some = new Float32Array( wide * deep ), from = i => ( Math.floor( i / wide ) * across + i % wide ) * 2;
	for ( let i = 0; i < some.length; i ++ ) some[ i ] = around[ from( i ) ];
	const low = evened( some, { columns: wide, rows: deep, reach: Math.round( cells( TOWN.even ) / 2 ), low: TOWN.lows, passes: Math.round( TOWN.smooth / 4 ), wet: i => { const k = inner( from( i ) ); return k >= 0 && wet( k ); } } );
	const level = new Float32Array( across * down );
	for ( let r = 0; r < down; r ++ ) for ( let c = 0; c < across; c ++ ) {

		const c0 = c >> 1, r0 = r >> 1, c1 = Math.min( wide - 1, c0 + c % 2 ), r1 = Math.min( deep - 1, r0 + r % 2 );
		level[ r * across + c ] = ( low[ r0 * wide + c0 ] + low[ r0 * wide + c1 ] + low[ r1 * wide + c0 ] + low[ r1 * wide + c1 ] ) / 4;

	}

	const out = new Float32Array( columns * rows ), lie = cells( LIE ), by = cells( KNOLL );
	const at = ( c, r, town ) => {

		const k = ( r + pad ) * across + c + pad;
		if ( ! town ) return around[ k ];
		const w = Math.max( 0, c + pad - lie ), e = Math.min( across - 1, c + pad + lie ), n = Math.max( 0, r + pad - lie ), s = Math.min( down - 1, r + pad + lie );
		const slope = Math.hypot( ( level[ ( r + pad ) * across + e ] - level[ ( r + pad ) * across + w ] ) / ( e - w ), ( level[ s * across + c + pad ] - level[ n * across + c + pad ] ) / ( s - n ) ) / spacing;
		const over = around[ k ] - level[ k ], box = [ c + pad - by, r + pad - by, c + pad + by, r + pad + by ];
		const rock = over > STANDS[ 0 ] ? ease( ...STANDS, over ) * ( 1 - ease( ...BARE, houses( ...box ) / ( told( ...box ) || 1 ) ) ) : 0;
		return around[ k ] - over * town * ( 1 - ease( LEVEL, HILL, slope ) ) * ( 1 - rock );

	};
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) { const i = r * columns + c; out[ i ] = wet( i ) ? around[ ( r + pad ) * across + c + pad ] : at( c, r, town[ i ] ); }
	// (Past the square's edge too, for the streets that go on there: the same as the next square has it. What's as low as the sea is.)
	past?.( ( c, r ) => around[ ( r + pad ) * across + c + pad ] < 0.6 ? around[ ( r + pad ) * across + c + pad ] : at( c, r, townAt( c, r ) ), pad );
	return out;

}

// ( c0, r0, c1, r1 ) => the sum over that box of cells (its edges in it, what's outside left out).
function summed( cells, across, down ) {

	const to = new Float64Array( ( across + 1 ) * ( down + 1 ) );
	for ( let r = 0; r < down; r ++ ) for ( let c = 0, line = 0; c < across; c ++ ) to[ ( r + 1 ) * ( across + 1 ) + c + 1 ] = to[ r * ( across + 1 ) + c + 1 ] + ( line += cells[ r * across + c ] );
	return ( c0, r0, c1, r1 ) => {

		c0 = Math.max( 0, c0 ); r0 = Math.max( 0, r0 ); c1 = Math.min( across, c1 + 1 ); r1 = Math.min( down, r1 + 1 );
		return to[ r1 * ( across + 1 ) + c1 ] - to[ r0 * ( across + 1 ) + c1 ] - to[ r1 * ( across + 1 ) + c0 ] + to[ r0 * ( across + 1 ) + c0 ];

	};

}
