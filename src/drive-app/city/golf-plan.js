// Golf courses, off the open map's fairways, greens, tees and bunkers: what each is laid as (car-park-shapes.js, over the ground) and
// where the flags stand.
import { boxOf } from './roofs-plan.js';

// What the ground's made of, after a car park's 0 to 3 (ground-materials.js's `lot`): in the order they lie over each other.
export const FAIRWAY = 4, TEE = 5, GREEN = 6, SAND = 7, LIP = 8, ROUGH = 9;
const MADE = { fairway: FAIRWAY, driving_range: FAIRWAY, tee: TEE, green: GREEN, bunker: SAND };
const LEAST = { [ FAIRWAY ]: 60, [ TEE ]: 8, [ GREEN ]: 30, [ SAND ]: 8 };
const areaOf = ring => Math.abs( ring.reduce( ( sum, [ x, y ], i ) => { const [ u, v ] = ring[ ( i + 1 ) % ring.length ]; return sum + ( x * v - u * y ) / 2; }, 0 ) );
const flat = ring => ring.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] );
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) hit = ! hit; } return hit; };

/** A ring's outline through its corners as a mower or a rake goes round them, not straight from one to the next. */
export function eased( ring, step = 2.2 ) {

	const out = [], n = ring.length;
	if ( n < 4 || n > 90 ) return ring;
	for ( let i = 0; i < n; i ++ ) {

		const p = ring[ ( i + n - 1 ) % n ], a = ring[ i ], b = ring[ ( i + 1 ) % n ], q = ring[ ( i + 2 ) % n ], pieces = Math.min( 6, Math.max( 1, Math.round( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / step ) ) );
		for ( let k = 0; k < pieces; k ++ ) {

			// (Through every corner: Catmull and Rom's, half as loose.)
			const t = k / pieces, h1 = 2 * t ** 3 - 3 * t * t + 1, h2 = - 2 * t ** 3 + 3 * t * t, h3 = t ** 3 - 2 * t * t + t, h4 = t ** 3 - t * t;
			out.push( [ 0, 1 ].map( d => h1 * a[ d ] + h2 * b[ d ] + 0.42 * ( h3 * ( b[ d ] - p[ d ] ) + h4 * ( q[ d ] - a[ d ] ) ) ) );

		}

	}

	return out;

}

/**
 * @param areas place.js's polygons: [ 3, ring (m), properties, holes ]
 * @param cut( ring ) the part of one inside the square; free( x, y ) whether a course may be there at all
 * @returns { laid: [ [ made, which way it's mown (hundredths of a radian), ring, ...holes ] ], pins: [ [ e, n ] ], rings: the courses' whole grounds, ranges: the driving ranges' }, dm, or null
 */
export function planGolf( areas, { cut = ring => ring, free = () => true, half = Infinity } = {} ) {

	const laid = [], pins = [], rings = [], ranges = [];
	for ( const [ , whole, p, holes ] of areas ) {

		const made = MADE[ p.class ], ring = cut( whole );
		if ( p.class === 'golf_course' && ring.length > 2 ) rings.push( flat( ring ) );
		if ( ! made ) continue;
		if ( ring.length < 3 || areaOf( ring ) < LEAST[ made ] || areaOf( ring ) > 4e5 ) continue;
		const box = boxOf( ring ), [ x, y ] = box.at;
		if ( ! free( x, y ) ) continue;
		// (Cut at the square's edge it stays as it is, so that it meets the rest of it in the next one.)
		const whole_ = ring.length === whole.length, soft = whole_ ? eased( ring, made === FAIRWAY ? 6 : 2 ) : ring;
		laid.push( [ made, Math.round( Math.atan2( box.ux, box.uy ) * 100 ), flat( soft ), ...( holes ?? [] ).map( cut ).filter( hole => hole.length > 2 && areaOf( hole ) > 4 ).map( flat ) ] );
		// (A driving range whole inside the square: its nets, bays and boards are driving-range.js's; greens to aim at are down its middle.)
		if ( p.class === 'driving_range' && whole_ && box.halfL > 35 && box.halfS > 14 ) {

			ranges.push( flat( ring ) );
			const r = Math.min( 7, box.halfS * 0.22 );
			for ( const t of box.halfL > 75 ? [ - 0.45, 0, 0.45 ] : [ 0 ] ) {

				const mid = [ x + box.ux * box.halfL * t - box.uy * box.halfS * t * 0.5, y + box.uy * box.halfL * t + box.ux * box.halfS * t * 0.5 ];
				if ( ! inside( ring, ...mid ) ) continue;
				laid.push( [ GREEN, 0, flat( Array.from( { length: 14 }, ( _, k ) => [ mid[ 0 ] + Math.cos( k / 7 * Math.PI ) * r, mid[ 1 ] + Math.sin( k / 7 * Math.PI ) * r ] ) ) ] );
				pins.push( mid.map( v => Math.round( v * 10 ) ) );

			}

		}
		if ( made !== GREEN || Math.abs( x ) > half || Math.abs( y ) > half ) continue;
		// (Its hole's off the middle, wherever it was cut this week.)
		const turn = ( Math.abs( Math.round( x * 7 + y * 13 ) ) % 628 ) / 100, off = Math.min( box.halfS * 0.4, 5 ), pin = [ x + Math.cos( turn ) * off, y + Math.sin( turn ) * off ];
		pins.push( ( inside( ring, ...pin ) ? pin : [ x, y ] ).map( v => Math.round( v * 10 ) ) );

	}

	if ( ! laid.length ) return null;
	laid.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
	return { laid, pins, ...rings.length && { rings }, ...ranges.length && { ranges } };

}

/** The rings as car-parks.js's lotTest takes them. */
export const mownRings = golf => ( golf?.laid ?? [] ).map( ( [ made, , ...rings ] ) => [ made, ...rings ] );
/** And its whole grounds: no bench, bin or flower bed is put out there. */
export const courseRings = golf => [ ...mownRings( golf ), ...( golf?.rings ?? [] ).map( ring => [ ROUGH, ring ] ) ];
