import { seaDistance } from './shore.js';

// The floor of the sea under City Drive's submarine (submarine.js): its height at any spot of a listed
// city's ground. The map has none: the ground under the sea is one flat step down. So it's shaped from the
// one thing that is known, how far the shore is: a shelf, a bank, then the open floor, with ridges, hollows and
// ripples of its own. Where there are real soundings (`depths`, a coarse grid of them) the open floor is
// theirs, and only what's between two of them is made up.
//
// No page and no three.js here: scripts/test-city-submarine.mjs runs it in Node.

const clamp = ( v, a, b ) => Math.min( b, Math.max( a, v ) );
const smooth = t => t * t * ( 3 - 2 * t );

// (0 to 1, the same for the same whole numbers.)
const corner = ( x, y, seed ) => {

	let h = Math.imul( x, 374761393 ) + Math.imul( y, 668265263 ) + Math.imul( seed, 1274126177 ) | 0;
	h = Math.imul( h ^ h >>> 13, 1274126177 );
	return ( ( h ^ h >>> 16 ) >>> 0 ) / 4294967296;

};
// Rolling, -1 to 1, over about a metre: scaled by whoever asks.
export function rolling( x, y, seed = 1 ) {

	const x0 = Math.floor( x ), y0 = Math.floor( y ), u = smooth( x - x0 ), v = smooth( y - y0 );
	const a = corner( x0, y0, seed ), b = corner( x0 + 1, y0, seed ), c = corner( x0, y0 + 1, seed ), d = corner( x0 + 1, y0 + 1, seed );
	return ( a + ( b - a ) * u + ( c - a + ( a - b - c + d ) * u ) * v ) * 2 - 1;

}

// How deep (m) the open floor gets where nobody's said, and how far out (m) most of that is reached.
const SEA = { deepest: 42, reach: 210, bumps: 1 }, LAKE = { deepest: 16, reach: 40, bumps: 0.35 };
// Past the shore's line the bank goes on up out of the water, so nothing swims inland.
const BANK = 0.7, BANK_TOP = 5;

/**
 * @param ground a listed city's ground: { columns, rows, spacing, west, north, kinds, kinds_names }
 * @param depths { columns, rows, spacing, west, north, metres: the floor's depth at each, 0 or less: not known }
 */
export function createSeabed( ground, depths = null, { kind = 'sea' } = {} ) {

	const { columns, rows, spacing, west, north } = ground, away = seaDistance( ground, kind );
	// (A lake or a pond is shallower, its bank steeper and its bed smoother. Its heights are under its own surface.)
	const { deepest, reach, bumps } = kind === 'lake' ? LAKE : SEA;
	const across = ( grid, wide, tall, e, n ) => {

		const x = clamp( e, 0, wide - 1.001 ), y = clamp( n, 0, tall - 1.001 ), c = Math.floor( x ), r = Math.floor( y ), u = x - c, v = y - r, i = r * wide + c;
		return ( grid[ i ] * ( 1 - u ) + grid[ i + 1 ] * u ) * ( 1 - v ) + ( grid[ i + wide ] * ( 1 - u ) + grid[ i + wide + 1 ] * u ) * v;

	};
	// How far (m) inside the water a spot is: below 0 on land.
	const inWater = ( e, n ) => across( away, columns, rows, ( e - west ) / spacing, ( north - n ) / spacing );
	const sounded = ( e, n ) => depths ? across( depths.metres, depths.columns, depths.rows, ( e - depths.west ) / depths.spacing, ( depths.north - n ) / depths.spacing ) : 0;

	return {
		inWater,
		// The box it's known in, less `room` (m) all round.
		holds: ( e, n, room = 0 ) => e > west + room && e < west + ( columns - 1 ) * spacing - room && n < north - room && n > north - ( rows - 1 ) * spacing + room,
		// The floor's height at a spot: below 0 under the sea.
		floor( e, n ) {

			const out = inWater( e, n );
			if ( out <= 0 ) return Math.min( BANK_TOP, - out * BANK ) - 0.4;
			const real = sounded( e, n ), open = real > 1 ? real : deepest * ( 0.8 + 0.28 * rolling( e / 620, n / 620, 3 ) );
			// (The bank at the shore goes down quickly, then ever more gently.)
			const deep = open * ( 1 - Math.exp( - out / ( real > 1 ? 90 : reach ) ) ) + Math.min( 3, out * 0.22 );
			const rough = clamp( deep / 14, 0, 1 ) * bumps;
			const ridge = 1 - Math.abs( rolling( e / 95, n / 70, 5 ) );
			return - 0.4 - deep + rough * ( 2.6 * rolling( e / 58, n / 58, 7 ) + 3.4 * ridge * ridge * ridge - 1 + 0.55 * rolling( e / 13, n / 13, 11 ) );

		},
	};

}
