import { chance, ESCAPES_TO } from './front-walls.js';
import { FrontCopies, Shape } from './front-kit.js';

// The iron fire escapes down the fronts of old walk-ups: a landing with a railing under the windows of each
// floor from the second up, steep stairs slanting from one to the next, first one way and then the other, a
// ladder to let down at the bottom, and at the top one that goes up round the cornice to the roof. The
// landings' floors are slats, so from the street there's sky and wall between them.
// Which houses have one, and down which bay, is front-walls.js's (it leaves the walls' own painted ones out near by,
// where these are drawn, and puts them back further off).

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;

// --- the shape --------------------------------------------------------------------------------------
// One floor of it, as built for a floor UP high and a bay with two windows: y 0 is the landing's floor, z 0 the wall.
// Three sorts: the lowest, those between, and the top one.
const UP = 3.2, HALF = 1.68, DEEP = 0.98, RAIL = 0.92;
const FIRST = 0, MIDDLE = 1, TOP = 2;
// Where a stair stands on its landing and where it comes up through the next (turned about there: x the other way), and how wide it is.
const FROM = 0.95, LANE = [ 0.42, 0.9 ];
const PAINT = 0xffffff, SLAT = 0xb9b9b9, DARK = 0x8f8f8f;

// plain: as it's drawn far off, and on a phone.
function floorOf( plain ) {

	const s = new Shape(), z = DEEP - 0.01;
	// The floor: a frame, and slats along it, those over the stair's opening cut short.
	s.angle( [ - HALF, - 0.04, DEEP ], [ HALF, - 0.04, DEEP ], 0.05, 0.1, PAINT );
	for ( const k of [ - 1, 1 ] ) s.angle( [ k * HALF, - 0.04, 0 ], [ k * HALF, - 0.04, DEEP ], 0.05, 0.1, PAINT );
	const slat = ( x0, x1, z, wide ) => s.face( [ [ x0, 0, z + wide ], [ x1, 0, z + wide ], [ x1, 0, z ], [ x0, 0, z ] ], SLAT );
	const slats = plain ? 4 : 9, step = 0.936 / slats;
	for ( let i = 0; i < slats; i ++ ) {

		const z = 0.04 + i * step, wide = step * 0.53;
		if ( z < LANE[ 0 ] - 0.05 ) slat( - HALF, HALF, z, wide );
		else { slat( - HALF, - 0.2, z, wide ); slat( FROM, HALF, z, wide ); }

	}
	// What holds it up: two brackets back to the wall.
	for ( const x of [ - HALF + 0.12, HALF - 0.12 ] ) { if ( ! plain ) s.angle( [ x, - 0.07, 0.02 ], [ x, - 0.07, DEEP ], 0.04, 0.05, DARK ); s.angle( [ x, - 0.62, 0.02 ], [ x, - 0.08, DEEP - 0.1 ], 0.04, 0.05, DARK ); }
	// The railing: a rail at the top, one low down, and the bars between.
	for ( const y of plain ? [ RAIL ] : [ RAIL, 0.1 ] ) {

		s.angle( [ - HALF, y, z ], [ HALF, y, z ], 0.045, 0.045, PAINT );
		for ( const k of [ - 1, 1 ] ) s.angle( [ k * HALF, y, 0 ], [ k * HALF, y, z ], 0.045, 0.045, PAINT );

	}
	const bars = plain ? 9 : 20, thin = plain ? 0.017 : 0.011;
	for ( let i = 1; i < bars; i ++ ) { const x = - HALF + HALF * 2 * i / bars; s.face( [ [ x - thin, 0, z ], [ x + thin, 0, z ], [ x + thin, RAIL, z ], [ x - thin, RAIL, z ] ], PAINT ); }
	for ( const k of [ - 1, 1 ] ) {

		const x = k * HALF, across = plain ? 2 : 5;
		s.angle( [ x, - 0.08, z ], [ x, RAIL + 0.07, z ], 0.05, 0.05, PAINT );
		for ( let i = 1; i < across; i ++ ) { const at = z * i / across; s.face( [ [ x, 0, at + thin ], [ x, 0, at - thin ], [ x, RAIL, at - thin ], [ x, RAIL, at + thin ] ], PAINT ); }

	}
	// The stair up to the next: two strings, treads, and a handrail.
	s.only( FIRST, MIDDLE );
	const x0 = FROM, x1 = - FROM, [ z0, z1 ] = LANE, steps = plain ? 6 : 11, over = 0.78, up = t => [ x0 + ( x1 - x0 ) * t, UP * t ];
	for ( const z of [ z0, z1 ] ) s.angle( [ x0, 0, z ], [ x1, UP, z ], 0.03, 0.15, PAINT );
	for ( let i = 1; i < steps; i ++ ) { const [ x, y ] = up( i / steps ); s.face( [ [ x - 0.1, y, z1 ], [ x + 0.1, y, z1 ], [ x + 0.1, y, z0 ], [ x - 0.1, y, z0 ] ], SLAT ); }
	s.angle( [ x0, over, z1 ], [ x1, UP + over, z1 ], 0.035, 0.035, PAINT );
	if ( ! plain ) for ( const t of [ 0.02, 0.36, 0.7 ] ) { const [ x, y ] = up( t ); s.angle( [ x, y, z1 ], [ x, y + over, z1 ], 0.025, 0.025, PAINT ); }
	// The lowest: the ladder that's let down to the street, pulled up out of reach.
	s.only( FIRST );
	ladder( s, - 1.12, DEEP + 0.06, - 0.95, 1.5, plain ? 5 : 8 );
	// The top: a ladder out past the cornice, bent over it onto the roof.
	s.only( TOP );
	const x = - 1.05, stands = 0.78, high = UP + 0.42;
	ladder( s, x, stands, 0, high, plain ? 7 : 12 );
	const bend = plain ? [ [ 0, 0 ], [ - 0.4, 0.45 ], [ - 0.86, - 0.1 ] ] : [ [ 0, 0 ], [ - 0.12, 0.36 ], [ - 0.45, 0.5 ], [ - 0.8, 0.34 ], [ - 0.86, - 0.1 ] ];
	for ( const k of [ - 0.2, 0.2 ] ) for ( let i = 0; i + 1 < bend.length; i ++ ) s.angle( [ x + k, high + bend[ i ][ 1 ], stands + bend[ i ][ 0 ] ], [ x + k, high + bend[ i + 1 ][ 1 ], stands + bend[ i + 1 ][ 0 ] ], 0.035, 0.05, PAINT );
	return s.geometry();

}

// A ladder standing up.
function ladder( s, x, z, y0, y1, rungs, half = 0.2 ) {

	for ( const k of [ - 1, 1 ] ) s.angle( [ x + k * half, y0, z ], [ x + k * half, y1, z ], 0.035, 0.05, PAINT );
	for ( let i = 0; i < rungs; i ++ ) { const y = y0 + ( y1 - y0 ) * ( i + 0.5 ) / rungs; s.face( [ [ x - half, y - 0.018, z ], [ x + half, y - 0.018, z ], [ x + half, y + 0.018, z ], [ x - half, y + 0.018, z ] ], PAINT ); }

}

let kit = null;

// --- on a square's houses -----------------------------------------------------------------------------
// Black, mostly; some rust red, dark green or grey, some the colour of the house's cornice or its wall.
const IRON = [ 0x1c1d1f, 0x1c1d1f, 0x1c1d1f, 0x232527, 0x26282a, 0x3b2621, 0x26332b, 0x3f4245 ];

/** The fire escapes of a square's houses, a part at a time (slices.js); footprints as stoops.js's. */
export function* escapeParts( footprints, { group, cells } ) {

	kit ??= { fine: floorOf( TOUCH ), plain: TOUCH ? null : floorOf( true ) };
	const count = { escapes: 0, floors: 0 }, copies = new FrontCopies( kit.fine, { plain: kit.plain, near: 50 } );
	let k = 0;
	for ( const f of footprints ) {

		const front = f.front;
		if ( ! front?.escape ) continue;
		if ( ++ k % 100 === 0 ) yield;
		for ( const { wall, s0, s1 } of front.escape ) {

			const a = f.p[ wall ], b = f.p[ ( wall + 1 ) % f.p.length ], long = Math.hypot( b.x - a.x, b.y - a.y ), s = ( s0 + s1 ) / 2 / long;
			const e = a.x + ( b.x - a.x ) * s, n = a.y + ( b.y - a.y ) * s, ox = ( b.y - a.y ) / long, oy = - ( b.x - a.x ) / long;
			const luck = i => chance( a.x, a.y, 40 + i ), pick = luck( 1 );
			const hex = pick < 0.78 ? IRON[ Math.floor( luck( 2 ) * IRON.length ) ] : pick < 0.9 && front.trim ? front.trim : darker( front.hue, 0.7 );
			// (Two windows wide, but on a wide bay with one big one not wider than that.)
			const wide = Math.min( s1 - s0 - 0.12, front.style === 'loft' ? 4.5 : 4.1 ) / ( HALF * 2 ), tall = front.up / UP, way = luck( 3 ) < 0.5 ? 1 : - 1;
			const landings = front.floors - 1;
			for ( let i = 0; i < landings; i ++ ) {

				// (Just under its floor's window sills, as they are in the walls' pictures.)
				const y = front.base + front.first + ( i + 0.47 / 3.2 ) * front.up;
				copies.add( e, y, n, Math.atan2( ox, oy ), 0, wide * ( i % 2 ? - way : way ), tall, 1, hex, i === landings - 1 ? TOP : i ? MIDDLE : FIRST );
				count.floors ++;

			}
			count.escapes ++;

		}

	}

	// (A little past where the painted ones begin: never neither.)
	yield* copies.building( group, cells, ! TOUCH, ESCAPES_TO + 6 );
	return count;

}

const darker = ( hex, k ) => ( ( hex >> 16 ) * k << 16 ) | ( ( hex >> 8 & 255 ) * k << 8 ) | ( hex & 255 ) * k;

