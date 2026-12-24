// Where New York's holiday markets stand, and which weeks, and the United Nations' flags, all year (season-kit.js and flags-kit.js say what they look like; new-york-plan.js puts them there, a thing
// at a time, wherever a tree, a lamp or a wall isn't): plain sums, for the tests to ask.
import { upNow } from './icon-places.js';

// at: the middle [ lat, lon ] and heading the lines are measured from ( x along the heading, z to its right, m ).
// lines: [ x0, z0, x1, z1, which way their counters look ( 'x+', 'x-', 'z+', 'z-' ) ]; every: m from one stall to the next; gap: one place in so many is left open to walk through.
// keep: [ x, z, r ] of what stands there already. firs: little trees, one by one.
export const MARKETS = [
	{
		id: 'bryant', name: 'Bryant Park', at: [ 40.753597, - 73.983233 ], heading: 29, season: [ 1024, 110 ], kind: 'winterhut', every: 3.12, gap: 6,
		lines: [
			[ 40.6, - 80, 40.6, 14, 'x-' ], [ 55.4, - 96, 55.4, 6, 'x-' ], [ - 34.9, - 79, - 34.9, 12, 'x+' ], [ - 49.4, - 98, - 49.4, 14, 'x+' ],
			[ - 28, - 98.4, 30, - 98.4, 'z-' ], [ 15.6, - 95, 15.6, - 76, 'x-' ], [ - 10.6, - 95, - 10.6, - 76, 'x+' ],
		],
		keep: [ [ 2.9, - 84.2, 8.2 ], [ - 41.5, - 39, 5.4 ], [ 2.5, - 67.5, 5 ] ],
		firs: [ [ - 4.5, - 74.5 ], [ 10.5, - 74.5 ], [ - 14, - 104 ], [ 19.5, - 104 ], [ - 9, - 104 ], [ 14.5, - 104 ] ],
	},
	{
		id: 'union', name: 'Union Square', at: [ 40.7359, - 73.9906 ], heading: 29, season: [ 1112, 103 ], kind: 'winterbooth', every: 3.15, gap: 7,
		lines: [ [ - 77, - 34, - 77, 22, 'x+' ], [ - 83.4, - 34, - 83.4, 36, 'x-' ], [ - 90, - 30, - 90, 38, 'x+' ], [ - 96.4, - 28, - 96.4, 38, 'x-' ] ],
		keep: [ [ - 75, 32, 8 ] ],
		firs: [ [ - 101, - 14 ], [ - 101, 0 ], [ - 101, 14 ], [ - 72, - 12 ], [ - 72, 12 ] ],
	},
	{
		id: 'columbus', name: 'Columbus Circle', at: [ 40.768243, - 73.980991 ], heading: 255, season: [ 1125, 103 ], kind: 'winterbooth', every: 3.15, gap: 5,
		lines: [ [ - 13, - 30, - 13, - 13, 'x+' ], [ - 13, 13, - 13, 30, 'x+' ], [ - 19.5, - 34, - 19.5, 34, 'x-' ] ],
		keep: [ [ 0, 0, 12 ] ],
		firs: [ [ 9, - 13 ], [ 9, 13 ] ],
	},
];

// The line the flags stand in, from 48th Street down to 42nd: along the fence, drawn in a little before the assembly hall.
const UN = [ [ 40.751917, - 73.967346 ], [ 40.750853, - 73.968118 ], [ 40.750667, - 73.968213 ], [ 40.750429, - 73.968331 ], [ 40.750105, - 73.968539 ], [ 40.749798, - 73.968789 ], [ 40.749579, - 73.969002 ], [ 40.749435, - 73.969148 ], [ 40.748686, - 73.969691 ] ];

// Things one after another along a line, `along` [ lat, lon ] points, `every` so many metres: lit trees down the middle of a street; a row of flags ( kinds: how many
// sorts, one after the other; heading: which way they all fly, degrees; r: the room each needs ).
export const RUNS = [
	{ id: 'park-avenue', name: 'Park Avenue', season: [ 1201, 125 ], every: 9.5, along: [ [ 40.759572, - 73.972247 ], [ 40.771224, - 73.963734 ], [ 40.786722, - 73.952428 ] ] },
	{ id: 'united-nations', name: 'United Nations', every: 2.2, kind: 'nationflag', kinds: 50, heading: 128, r: 0.3, along: UN },
];

// Streets with tables out down both sides of them, all year: `rows` so many metres either side of the middle, a car's width left between
// them; `every` metres from one to the next, `gap` one place in so many left open for a door.
export const TERRACES = [
	{ id: 'stone-street', name: 'Stone Street', along: [ [ 40.704314, - 74.01037 ], [ 40.704355, - 74.010306 ], [ 40.704786, - 74.009742 ] ], every: 2.75, rows: [ 2.55, 4.4 ], gap: 6 },
];

const LOOKS = { 'x+': [ 1, 0 ], 'x-': [ - 1, 0 ], 'z+': [ 0, 1 ], 'z-': [ 0, - 1 ] };

/** Every place a market's things would stand, by the map ( metres east and north of `origin` ): { kind, e, n, heading, r }. now: the day. */
export function marketSpots( market, origin, now ) {

	if ( ! upNow( market, now ) ) return [];
	const across = 111195 * Math.cos( origin[ 0 ] * Math.PI / 180 ), E = ( market.at[ 1 ] - origin[ 1 ] ) * across, N = ( market.at[ 0 ] - origin[ 0 ] ) * 111195, a = market.heading * Math.PI / 180, s = Math.sin( a ), c = Math.cos( a );
	const to = ( x, z ) => [ E + x * s + z * c, N + x * c - z * s ], spots = [];
	const kept = ( x, z, r ) => market.keep.some( ( [ p, q, far ] ) => Math.hypot( x - p, z - q ) < far + r );
	let k = 0;
	for ( const [ x0, z0, x1, z1, look ] of market.lines ) {

		const long = Math.hypot( x1 - x0, z1 - z0 ), [ fx, fz ] = LOOKS[ look ], heading = Math.atan2( fx * s + fz * c, fx * c - fz * s );
		for ( let i = 0, d = market.every / 2; d <= long; d += market.every, i ++ ) {

			const x = x0 + ( x1 - x0 ) * d / long, z = z0 + ( z1 - z0 ) * d / long;
			if ( i % market.gap === market.gap - 1 || kept( x, z, 1.4 ) ) continue;
			const [ e, n ] = to( x, z );
			spots.push( { kind: `${ market.kind }${ k ++ * 5 % 8 }`, e, n, heading, r: 1.45 } );

		}

	}

	for ( const [ x, z ] of market.firs ) { const [ e, n ] = to( x, z ); spots.push( { kind: 'winterfir', e, n, heading: 0, r: 0.8 } ); }
	return spots;

}

/** A run's things within `reach` m of the origin, by the map: { kind, e, n, heading, r }. */
export function runSpots( run, origin, reach, now ) {

	if ( ! upNow( run, now ) ) return [];
	const across = 111195 * Math.cos( origin[ 0 ] * Math.PI / 180 ), at = run.along.map( ( [ lat, lon ] ) => [ ( lon - origin[ 1 ] ) * across, ( lat - origin[ 0 ] ) * 111195 ] ), spots = [];
	let left = 0, k = 0;
	for ( let i = 1; i < at.length; i ++ ) {

		const [ [ e0, n0 ], [ e1, n1 ] ] = [ at[ i - 1 ], at[ i ] ], long = Math.hypot( e1 - e0, n1 - n0 );
		let d = left;
		for ( ; d <= long; d += run.every, k ++ ) { const e = e0 + ( e1 - e0 ) * d / long, n = n0 + ( n1 - n0 ) * d / long; if ( Math.abs( e ) < reach && Math.abs( n ) < reach ) spots.push( { kind: `${ run.kind ?? 'winterfir' }${ run.kinds ? k % run.kinds : '' }`, e, n, heading: run.heading === undefined ? d : run.heading * Math.PI / 180, r: run.r ?? 0.8 } ); }
		left = d - long;

	}

	return spots;

}

/** The tables of a street within `reach` m of the origin, by the map: { kind, e, n, heading, r }. */
export function terraceSpots( { along, every, rows, gap }, origin, reach ) {

	const across = 111195 * Math.cos( origin[ 0 ] * Math.PI / 180 ), at = along.map( ( [ lat, lon ] ) => [ ( lon - origin[ 1 ] ) * across, ( lat - origin[ 0 ] ) * 111195 ] ), spots = [];
	let left = every, k = 0;
	for ( let i = 1; i < at.length; i ++ ) {

		const [ [ e0, n0 ], [ e1, n1 ] ] = [ at[ i - 1 ], at[ i ] ], long = Math.hypot( e1 - e0, n1 - n0 ), u = ( e1 - e0 ) / long, v = ( n1 - n0 ) / long;
		let d = left;
		for ( ; d <= long - ( i === at.length - 1 ? every : 0 ); d += every, k ++ ) for ( const [ row, off ] of rows.flatMap( ( r, j ) => [ [ j * 2, r ], [ j * 2 + 1, - r ] ] ) ) {

			if ( ( k + row * 2 ) % gap === gap - 1 ) continue;
			const e = e0 + u * d + v * off, n = n0 + v * d - u * off, which = ( k * 5 + row * 3 ) % 7;
			// (A kit thing's x is along the street when it's turned a quarter from the way that goes.)
			if ( Math.abs( e ) < reach && Math.abs( n ) < reach ) spots.push( { kind: which < 3 ? `tavernbrolly${ row % 2 ? 1 : which % 2 * 2 }` : 'taverntable', e, n, heading: Math.atan2( u, v ) + Math.PI / 2, r: 0.9 } );

		}

		left = d - long;

	}

	return spots;

}

/** All those in a place, as new-york-plan.js's `put` takes them: only on clear ground, none on another thing. */
export function planMarkets( { origin, half, now = new Date() }, { put, clear, taken, built = () => false } ) {

	const near = MARKETS.filter( market => Math.hypot( ( market.at[ 0 ] - origin[ 0 ] ) * 111195, ( market.at[ 1 ] - origin[ 1 ] ) * 84200 ) < half * 1.5 + 150 );
	let count = 0;
	for ( const { kind, e, n, heading, r } of [ ...near.flatMap( market => marketSpots( market, origin, now ) ), ...RUNS.flatMap( run => runSpots( run, origin, half, now ) ) ] ) {

		// (Side by side, the stalls of a row touch.)
		if ( Math.abs( e ) > half - 3 || Math.abs( n ) > half - 3 || ! clear( e, n, r ) || ! taken.free( e, n, r - 0.25 ) ) continue;
		put( kind, e, n, heading, r );
		count ++;

	}

	// (The tables stand in the road, wherever there's no wall.)
	for ( const { kind, e, n, heading, r } of TERRACES.flatMap( terrace => terraceSpots( terrace, origin, half - 3 ) ) ) {

		if ( built( e, n, null, 0 ) || [ - 1.15, 1.15 ].some( x => [ - 0.75, 0.75 ].some( z => built( e + Math.sin( heading + Math.PI / 2 ) * x + Math.sin( heading ) * z, n + Math.cos( heading + Math.PI / 2 ) * x + Math.cos( heading ) * z, null, 0 ) ) ) ) continue;
		put( kind, e, n, heading, r, { on: 'road' } );
		count ++;

	}

	return count;

}
