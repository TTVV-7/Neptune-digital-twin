import { upNow } from './icon-places.js';

// Dyker Heights in Brooklyn, where a few streets of houses put up more Christmas lights than anywhere else in the city:
// which houses, what colours, where their fronts and eaves are, and what stands in their front yards. The houses are the
// game's own (the city's records). No drawing here, for the tests: yuletide.js strings the lights, yuletide-kit.js has the
// snowmen and the rest, new-york-plan.js puts those on the lawns with the street's other things.

const R = 111194.93;
// 83rd to 86th Street, 11th to 13th Avenue: the streets the houses look at.
export const LIT = {
	name: 'Dyker Heights', season: [ 1127, 106 ], share: 0.78,
	streets: [
		[ [ 40.618448, - 74.016528 ], [ 40.615789, - 74.012124 ] ],
		[ [ 40.617898, - 74.017119 ], [ 40.615227, - 74.01271 ] ],
		[ [ 40.617338, - 74.017705 ], [ 40.614669, - 74.013289 ] ],
	],
};

// Warm white, every colour, red and green, blue and white, all green, red and white: the strings', and the bushes'.
export const THEMES = [
	{ id: 'warm', bulbs: [ 0xffdf9e ], wash: 0xffb866, tree: 0 },
	{ id: 'many', bulbs: [ 0xff3b2e, 0x2fdc55, 0x3f7dff, 0xffc52e, 0xff52b0 ], wash: 0xc77dff, tree: 1 },
	{ id: 'holly', bulbs: [ 0xff2e28, 0x25d84a ], wash: 0x49c45a, tree: 2 },
	{ id: 'ice', bulbs: [ 0x4a86ff, 0xeaf2ff ], wash: 0x4f7dff, tree: 3 },
	{ id: 'green', bulbs: [ 0x2be05a ], wash: 0x2ed65f, tree: 4 },
	{ id: 'cane', bulbs: [ 0xff2e28, 0xfff4e6 ], wash: 0xff5a48, tree: 2 },
];

const chance = ( a, b ) => { const v = Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453; return v - Math.floor( v ); };

/**
 * The houses with lights up in a place: { e, n, out: [ e, n ] (a unit, to the street), gap (m from its front wall to the
 * street's middle), fronts: [ [ e, n, e, n ] ] (its walls that look at the street, left to right for who looks at them),
 * wide, eave (how high, m), theme, seed }. buildings: the city's; origin: its middle.
 */
export function litHouses( { buildings, origin }, now ) {

	const across = R * Math.cos( origin[ 0 ] * Math.PI / 180 ), metres = ( [ lat, lon ] ) => [ ( lon - origin[ 1 ] ) * across, ( lat - origin[ 0 ] ) * R ];
	const lines = LIT.streets.map( ends => ends.map( metres ) );
	if ( ! upNow( LIT, now ) || Math.hypot( ...lines[ 1 ][ 0 ] ) > 6000 ) return [];
	const houses = [];
	for ( const [ ring, base, top10, , , roof ] of buildings ) {

		if ( base || top10 < 45 || top10 > 170 || ring.length < 6 ) continue;
		const p = [];
		for ( let i = 0; i + 1 < ring.length; i += 2 ) p.push( [ ring[ i ] / 10, ring[ i + 1 ] / 10 ] );
		const e = p.reduce( ( s, q ) => s + q[ 0 ], 0 ) / p.length, n = p.reduce( ( s, q ) => s + q[ 1 ], 0 ) / p.length;
		// The street it's on: the nearest, alongside it and not past its end.
		let best = null;
		for ( const [ [ ax, ay ], [ bx, by ] ] of lines ) {

			const long = Math.hypot( bx - ax, by - ay ), ux = ( bx - ax ) / long, uy = ( by - ay ) / long, t = ( e - ax ) * ux + ( n - ay ) * uy, side = ( e - ax ) * uy - ( n - ay ) * ux, d = Math.abs( side );
			if ( t > 8 && t < long - 8 && d < 34 && d > 10 && ( ! best || d < best.d ) ) best = { d, out: [ - uy * Math.sign( side ), ux * Math.sign( side ) ], ax, ay };

		}

		if ( ! best ) continue;
		let twice = 0;
		for ( let i = 0; i < p.length; i ++ ) { const q = p[ ( i + 1 ) % p.length ]; twice += p[ i ][ 0 ] * q[ 1 ] - q[ 0 ] * p[ i ][ 1 ]; }
		if ( Math.abs( twice ) / 2 < 48 || Math.abs( twice ) / 2 > 420 ) continue;
		const [ oe, on ] = best.out, off = ( x, y ) => - ( ( x - best.ax ) * oe + ( y - best.ay ) * on ), walls = [];
		for ( let i = 0; i < p.length; i ++ ) {

			let a = p[ i ], b = p[ ( i + 1 ) % p.length ];
			if ( twice < 0 ) [ a, b ] = [ b, a ];
			// (Counterclockwise now: outward is to the right of the way it runs, which is left to right from outside.)
			const long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			if ( long < 1.1 || ( ( b[ 1 ] - a[ 1 ] ) * oe - ( b[ 0 ] - a[ 0 ] ) * on ) / long < 0.86 ) continue;
			walls.push( { wall: [ ...a, ...b ], long, off: off( ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ) } );

		}

		if ( ! walls.length ) continue;
		const gap = Math.min( ...walls.map( w => w.off ) ), seen = walls.filter( w => w.off < gap + 4 ), seed = Math.round( Math.abs( e * 7.3 + origin[ 1 ] * 1e4 ) + Math.abs( n * 3.1 + origin[ 0 ] * 1e4 ) ) % 9973, wide = seen.reduce( ( s, w ) => s + w.long, 0 );
		if ( gap < 10 || gap > 24 || wide < 3.5 || chance( seed, 1 ) > LIT.share ) continue;
		const top = top10 / 10, eave = top - ( roof ? Math.min( roof[ 1 ] / 10, top * 0.6 ) : 0 );
		houses.push( { e, n, out: best.out, gap, fronts: seen.map( w => w.wall ), wide, eave: Math.max( 2.6, eave ), theme: Math.floor( chance( seed, 2 ) * THEMES.length ), seed } );

	}

	return houses;

}

// Where the front yards begin, from the street's middle: the road's half, and a sidewalk with its strip of grass.
export const YARD = 9.4;

/** What stands in a house's front yard: { kind, e, n, heading, r }. */
export function yardThings( { out: [ oe, on ], gap, fronts, theme, seed } ) {

	// (Along the front of its nearest wall and out from it; right: to the right of who looks at the house.)
	const near = fronts.reduce( ( best, w ) => { const d = - ( ( w[ 0 ] + w[ 2 ] ) / 2 * oe + ( w[ 1 ] + w[ 3 ] ) / 2 * on ); return ! best || d < best.d ? { d, w } : best; }, null ).w;
	const xs = fronts.flatMap( w => [ [ w[ 0 ], w[ 1 ] ], [ w[ 2 ], w[ 3 ] ] ] ).map( ( [ e, n ] ) => - ( e * on - n * oe ) ), low = Math.min( ...xs ), high = Math.max( ...xs ), front = near[ 0 ] * oe + near[ 1 ] * on, deep = gap - YARD, heading = Math.atan2( oe, on ), spots = [];
	const at = ( kind, s, d, r, turn = 0 ) => { const x = low + ( high - low ) * s, y = front + d; spots.push( { kind, e: - x * on + y * oe, n: x * oe + y * on, heading: heading + turn, r } ); };
	const tree = THEMES[ theme ].tree, pick = Math.floor( chance( seed, 3 ) * 6 ), flip = chance( seed, 4 ) < 0.5, side = s => flip ? 1 - s : s;
	if ( deep < 1.6 ) { at( `yulebush${ tree }`, side( 0.2 ), 0.8, 0.5 ); return spots; }
	const mid = Math.min( deep * 0.5, 3.2 ), edge = deep - 0.5;
	// (A tree of lights to one side, bushes along the wall, canes at the front by the walk; then what each has of its own.)
	at( `yuletree${ tree }`, side( 0.1 ), mid, 0.75 );
	for ( const s of [ 0.32, 0.9 ] ) at( `yulebush${ ( tree + ( s > 0.5 ? 1 : 0 ) ) % 5 }`, side( s ), 0.8, 0.5 );
	if ( pick === 0 ) at( 'yulesnowman', side( 0.76 ), mid, 0.7 );
	else if ( pick === 1 ) { at( 'yulesoldier', 0.36, mid + 0.4, 0.45 ); at( 'yulesoldier', 0.64, mid + 0.4, 0.45 ); }
	else if ( pick === 2 ) { at( 'yuledeer', side( 0.66 ), mid, 0.6, 0.6 ); at( 'yuledeer', side( 0.9 ), mid + 0.5, 0.6, - 0.5 ); }
	else if ( pick === 3 ) at( 'yulesleigh', side( 0.7 ), mid, 1.1 );
	else if ( pick === 4 ) { at( 'yulesanta', side( 0.74 ), mid, 0.6 ); at( 'yulegifts', side( 0.94 ), mid + 0.3, 0.5 ); }
	else { at( 'yulesnowman', side( 0.68 ), mid, 0.7 ); at( 'yuledeer', side( 0.94 ), mid, 0.6, 0.4 ); }
	if ( deep > 2.6 ) for ( const s of [ 0.42, 0.58 ] ) at( 'yulecane', s, edge, 0.2 );
	return spots;

}
