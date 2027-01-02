// A sewage works' tanks, where the open map has them (its waters of the class `wastewater`): the round ones the water settles in and the
// long ones it's stirred and bubbled in. Which a water is, how big and which way; settlers.js draws them. Plain sums.
import { boxOf } from './roofs-plan.js';

// How high a tank's rim stands off the ground, and how far under it the water is (m).
export const RIM = 1, DOWN = 0.38;
// A long tank's lanes and the bays along them, near enough (m).
const LANE = 7, BAY = 13;

const areaOf = ring => { let sum = 0; ring.forEach( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ]; sum += a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; } ); return Math.abs( sum / 2 ); };

/** A wastewater's tank off its outline (m): [ east, north, radius ] or [ east, north, half its length, half its width, heading of its length ], in dm (the heading in hundredths of a radian); or null for a pond or a lagoon. */
export function settlerOf( ring ) {

	if ( ring.length < 4 ) return null;
	const area = areaOf( ring ), xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), x = ( Math.min( ...xs ) + Math.max( ...xs ) ) / 2, y = ( Math.min( ...ys ) + Math.max( ...ys ) ) / 2;
	const r = Math.max( ...ring.map( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) ) ), dm = v => Math.round( v * 10 );
	// (One drawn with eight corners is smaller than the circle round it.)
	if ( ring.length > 6 && area > Math.PI * r * r * 0.82 ) return r > 2.5 && r < 36 ? [ dm( x ), dm( y ), dm( Math.sqrt( area / Math.PI ) ) ] : null;
	const box = boxOf( ring );
	return box.full > 0.78 && box.halfS > 1.5 && area < 12000 && box.halfL < 90 ? [ dm( box.at[ 0 ] ), dm( box.at[ 1 ] ), dm( box.halfL ), dm( box.halfS ), Math.round( Math.atan2( box.ux, box.uy ) * 100 ) ] : null;

}

/** Whether a spot's in a tank or close by one: ( e, n ) => bool, or null for a place with none. */
export function settlerTest( tanks, room = 1.5 ) {

	if ( ! tanks?.length ) return null;
	const all = tanks.map( ( [ x, y, long, wide, turn = 0 ] ) => ( { x: x / 10, y: y / 10, l: long / 10 + room, s: wide === undefined ? 0 : wide / 10 + room, ux: Math.sin( turn / 100 ), uy: Math.cos( turn / 100 ) } ) );
	return ( e, n ) => all.some( ( { x, y, l, s, ux, uy } ) => { const dx = e - x, dy = n - y; return s ? Math.abs( dx * ux + dy * uy ) < l && Math.abs( dx * uy - dy * ux ) < s : dx * dx + dy * dy < l * l; } );

}

/**
 * @param tanks settlerOf()'s
 * @param at( e, n ) the ground's height; clear( e, n ) whether a tank may stand there
 * @returns { round: [ { at, r, rim (its top's height), turn (the way its bridge runs out) } ], long: [ { at, heading, halfL, halfS, rim, stirred, cells: [ { at, wide, deep } ] } ] } (m)
 */
export function planSettlers( tanks, { at = () => 0, clear = () => true } = {} ) {

	const round = [], long = [];
	for ( const one of tanks ?? [] ) {

		const [ e, n ] = [ one[ 0 ] / 10, one[ 1 ] / 10 ];
		if ( ! clear( e, n ) ) continue;
		const heading = ( one[ 4 ] ?? 0 ) / 100, ux = Math.sin( heading ), uy = Math.cos( heading ), halfL = one[ 2 ] / 10, halfS = ( one[ 3 ] ?? one[ 2 ] ) / 10;
		const spot = ( l, s ) => [ e + ux * l - uy * s, n + uy * l + ux * s ], ground = [ [ 0, 0 ], [ 1, 1 ], [ 1, - 1 ], [ - 1, 1 ], [ - 1, - 1 ], [ 1, 0 ], [ - 1, 0 ] ].map( ( [ l, s ] ) => at( ...spot( l * halfL, s * halfS ) ) );
		// (A tank's level: its rim's a metre over the highest ground round it, and never on a hillside.)
		const rim = Math.max( ...ground ) + RIM;
		if ( rim - Math.min( ...ground ) > 5 ) continue;
		if ( one.length < 5 ) { round.push( { at: [ e, n ], r: halfL, rim, turn: ( Math.round( e * 3 + n * 7 ) % 628 ) / 100 } ); continue; }
		const lanes = Math.max( 1, Math.round( halfS * 2 / LANE ) ), bays = Math.max( 1, Math.round( halfL * 2 / BAY ) ), wide = halfS * 2 / lanes, deep = halfL * 2 / bays, cells = [];
		for ( let i = 0; i < lanes; i ++ ) for ( let k = 0; k < bays; k ++ ) cells.push( { at: spot( ( k + 0.5 ) * deep - halfL, ( i + 0.5 ) * wide - halfS ), wide, deep } );
		// (The big ones are where it's bubbled; the small ones are still.)
		long.push( { at: [ e, n ], heading, halfL, halfS, rim, stirred: halfL * halfS * 4 > 900, cells } );

	}
	return { round, long };

}
