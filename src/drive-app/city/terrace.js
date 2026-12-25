// A walk laid out over a highway on the side of a hill: the Promenade of Brooklyn Heights, over the two decks of the expressway and
// the street beneath them (one of sky-parks.js's, with a `terrace`: how far along it stands on the highway's wall, and where
// streets come in to it). The ground's banked up behind it for the gardens, the highway's decks are let down to pass under it, and
// here's where its benches, lamps and trees stand. terrace-parts.js draws it. Plain JS, in metres, as sky-parks.js measures: d along
// it, s to its right (the hill's side: the river's on its left).
export const GARDEN = 16;			// how deep the gardens are behind it
export const UPPER = 5, LOWER = 10;	// how far under its walk the highway's two decks run
const ease = t => { const k = Math.min( 1, Math.max( 0, t ) ); return k * k * ( 3 - 2 * k ); };
const chance = ( a, b = 0 ) => ( ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;

// The spot on it nearest to one of the map's: { p: its point, d, s, past: how far beyond its ends }.
function nearest( points, e, n ) {

	let best = 0, least = Infinity;
	points.forEach( ( p, i ) => { const far = ( e - p.e ) ** 2 + ( n - p.n ) ** 2; if ( far < least ) { least = far; best = i; } } );
	const p = points[ best ], along = ( e - p.e ) * p.ue + ( n - p.n ) * p.un, s = ( e - p.e ) * p.un - ( n - p.n ) * p.ue;
	return { p, d: p.d + along, s, past: best === 0 ? Math.max( 0, - along ) : best === points.length - 1 ? Math.max( 0, along ) : 0 };

}

/**
 * The ground behind it as high as it is, eased back to the lie of the hill over the next 40 m. (The height map, seen from orbit, has
 * a slope where its wall is.)
 * @returns the ground's height at a spot that the map says is at `was`
 */
export function bankUp( { points }, e, n, was ) {

	const { p, s, past } = nearest( points, e, n ), behind = s - p.half - 3.5;
	if ( behind < 0 || behind > GARDEN + 41 || past > 45 ) return was;
	return was + ( p.h - 0.12 - was ) * ( 1 - ease( ( behind - GARDEN ) / 40 ) ) * ( 1 - ease( past / 45 ) );

}

/** The highway's decks let down where they'd not pass under it, and gently up again past its ends. roads: [ line (dm), width, kind, heights (dm) ... ]. => how many it moved */
export function sinkDecks( { points, line }, roads ) {

	let moved = 0;
	for ( const road of roads ) {

		const [ flat, , kind, deck ] = road;
		if ( ! deck || kind === 'path' || ! points.some( ( p, i ) => i % 8 === 0 && Math.abs( p.e - flat[ 0 ] / 10 ) < 220 && Math.abs( p.n - flat[ 1 ] / 10 ) < 220 ) ) continue;
		const at = deck.map( ( _, i ) => nearest( points, flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ) ), by = at.filter( q => q.d < line.terrace.until );
		if ( ! at.every( q => q.s > - 28 && q.s < 6 && q.past < 160 ) || ! by.length ) continue;
		const low = by.reduce( ( sum, q ) => sum + q.s, 0 ) / by.length < - 11;
		const most = at.map( ( { p, past, d } ) => low && d > line.terrace.until ? Infinity : ( p.h - ( low ? LOWER : UPPER ) + past * 0.05 ) * 10 );
		if ( deck.every( ( h, i ) => h <= most[ i ] ) ) continue;
		road[ 3 ] = deck.map( ( h, i ) => Math.round( Math.min( h, most[ i ] ) ) );
		moved ++;

	}

	return moved;

}

/** How deep its garden is so far along: nothing where the walk leaves the highway's wall and turns in to the street. */
export const gardenAt = ( line, d ) => GARDEN * ( 1 - ease( ( d - line.terrace.until + 26 ) / 30 ) );
/** Whether a street or a path comes in to it there (or within so many metres). */
export const gateAt = ( line, d, margin = 0 ) => line.terrace.gates.some( ( [ at, half ] ) => Math.abs( d - at ) < half + margin );

// Its benches, in rows of a few: [ d, s ], each two metres long and looking out over the river.
export function benchesOf( line ) {

	const out = [], { until } = line.terrace;
	for ( let d = 9, row = 0; d < until - 14; d += 13.4, row ++ ) if ( chance( row, 3 ) > 0.12 ) for ( let k = 0; k < 5; k ++ ) out.push( [ d + k * 2.06, - 2.6 ] );
	for ( let d = 6, row = 0; d < until - 24; d += 9.7, row ++ ) if ( chance( row, 4 ) > 0.25 ) for ( let k = 0; k < 3; k ++ ) if ( ! gateAt( line, d + k * 2.06, 1.6 ) ) out.push( [ d + k * 2.06, 4.55 ] );
	return out;

}

// Its lamps, by the garden's fence: [ d, s ].
export function lampsOf( line ) {

	const out = [];
	for ( let d = 13; d < line.terrace.until; d += 27 ) for ( const off of [ 0, 5, - 5, 9, - 9 ] ) if ( ! gateAt( line, d + off, 0.8 ) ) { out.push( [ d + off, 5.12 ] ); break; }
	return out;

}
export const LAMP = 3.55;	// how high its light is

/** The trees in its gardens: [ d, s, how tall, which kind ] of those that have room ( free( d, s ) ). */
export function treesOf( line, long, free ) {

	const out = [];
	for ( const [ first, every, s0, s1, tall ] of [ [ 5, 8.6, 6.9, 8.6, 10.5 ], [ 9, 11, 13, 19, 9 ] ] ) for ( let d = first, k = 0; d < long; d += every, k ++ ) {

		const at = d + ( chance( k, first ) - 0.5 ) * 3, s = s0 + ( s1 - s0 ) * chance( k, first + 1 );
		if ( gardenAt( line, at ) < s - 5 || gateAt( line, at, 1.2 ) || ! free( at, s ) ) continue;
		out.push( [ Math.round( at * 10 ) / 10, Math.round( s * 10 ) / 10, Math.round( ( tall + chance( k, first + 2 ) * 4 ) * 10 ) / 10, Math.floor( chance( k, first + 3 ) * 5 ) ] );

	}
	return out;

}
