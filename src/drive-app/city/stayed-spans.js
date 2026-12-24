// The bridges held up by cables straight from their towers to the deck: where each one's towers stand, how high they and its
// road are, and what the cables hold. place.js lays the roads on them at their real heights and stayed-bridges.js draws them.
// Plain JS, tested in node (scripts/test-city-stayed-bridges.mjs). The places and heights are read off Natural Resources
// Canada's 1 m lidar (HRDEM, Open Government Licence - Canada), the shapes looked at in photos.
//
// `at`: its first and last tower (lat, lon), `between`: how many more stand evenly between them; `top`: how high they are (m over
// the sea), or `over`: over the road; `side`: how far its cables reach past the first and the last; `half`: from its middle to the edge of its deck;
// `gap`: half the width of the open slot down the middle, where it's two decks; `deck`: how high its road is every 50 m, from
// `from` m along it (0: the first tower); `aside`: how far to its left it has swung by so far along, where its approaches curve;
// `ease`: over how many metres, at its start and its end, its road comes to the map's own height (110 unless said; 0: it doesn't, and what that's out by goes on along the roads past it, less and less).
// `tower`: 'mast' (one, up through the slot) or 'legs' (two, [ how far out at the road, at the top ], joined by a beam `beam` of the
// way up); `fans`: how far out its rows of cables are held; `cables`: how many to a row, each way from each tower; `low`: how far
// up the tower the lowest is held, of the way from the road to the top. `rail`: carries a railway, whose name on the map this is.
export const STAYED = [
	{ id: 'port-mann', name: 'Port Mann Bridge', at: [ [ 49.219729, - 122.813143 ], [ 49.215645, - 122.811475 ] ], top: 163, side: 190, half: 32.5, gap: 4.6,
		from: - 800, deck: [ 23.7, 25.9, 27.8, 29.8, 31.8, 33.8, 35.4, 37.3, 39.2, 39.9, 41.2, 43.5, 45.5, 47.7, 49.6, 51.1, 52.2, 52.9, 53.4, 53.6, 53.1, 52.4, 51.6, 50.7, 49.7, 48.6, 47.2, 45.6, 43.8, 41.9, 40.5, 39.4, 39.8, 40.2, 41.3, 42.4, 44.3 ],
		aside: [ [ - 800, - 178 ], [ - 750, - 140 ], [ - 700, - 109 ], [ - 650, - 83 ], [ - 600, - 61 ], [ - 550, - 43 ], [ - 500, - 29 ], [ - 450, - 17 ], [ - 400, - 8 ], [ - 350, - 3 ], [ - 250, 0 ], [ 700, 0 ], [ 750, 4 ], [ 800, 8 ], [ 850, 17 ], [ 900, 30 ], [ 950, 50 ], [ 1000, 72 ] ],
		tower: 'mast', fans: [ - 31.6, - 5.6, 5.6, 31.6 ], cables: 18, low: 0.62, colour: 0xc9c5ba, cable: 0xe4e4de, thick: 0.24 },
	{ id: 'alex-fraser', name: 'Alex Fraser Bridge', at: [ [ 49.161819, - 122.943627 ], [ 49.157788, - 122.941964 ] ], top: 156, side: 183, half: 16.4,
		from: - 700, deck: [ 26.3, 29, 31.5, 34, 36.4, 38.9, 41.5, 43.9, 46.4, 48.9, 51.5, 54, 56.5, 58.7, 60.5, 61.8, 62.8, 63.5, 63.8, 63.8, 63.6, 63.1, 62.2, 61, 59.3, 57.2, 54.8, 52.3, 49.8, 47.2, 44.7, 42.2, 39.8, 37.3, 34.6, 32.2, 29.6, 27.1, 24.7, 22.4, 19.8, 17.6, 15, 12.4, 9.8 ],
		aside: [ [ - 700, - 46 ], [ - 650, - 30 ], [ - 600, - 18 ], [ - 550, - 9 ], [ - 500, - 4 ], [ - 450, 0 ] ],
		tower: 'legs', legs: [ 18.4, 13.9 ], beam: 0.42, fans: [ - 15.9, 15.9 ], cables: 24, low: 0.5, colour: 0xc2b698, cable: 0x3d4146, thick: 0.2 },
	{ id: 'skybridge', name: 'SkyBridge', rail: /expo/i, at: [ [ 49.205922, - 122.898383 ], [ 49.204868, - 122.894017 ] ], top: 122, side: 138, half: 6.4,
		from: - 350, deck: [ 28.9, 31.6, 34.9, 37.9, 41.3, 44.5, 46.9, 48.9, 50.3, 51.1, 51.4, 51.4, 51, 50, 48.5, 46.5, 43.8, 40.4, 36.9, 34.2, 31.3, 28.9, 27.1, 25.4, 24.2, 23.1, 21.7, 20.6, 19.2, 17.8, 16.4, 14.9, 14.1 ],
		aside: [ [ - 350, - 87 ], [ - 300, - 49 ], [ - 250, - 17 ], [ - 200, - 4 ], [ - 150, 0 ], [ 750, 0 ], [ 800, 6 ], [ 850, 14 ], [ 900, 27 ], [ 950, 41 ], [ 1000, 55 ], [ 1050, 76 ], [ 1100, 101 ], [ 1150, 127 ], [ 1200, 153 ], [ 1250, 183 ] ],
		tower: 'legs', legs: [ 9.6, 3.4 ], beam: 0.5, fans: [ - 6.2, 6.2 ], cables: 13, low: 0.55, colour: 0xc7c4bb, cable: 0xd9dadb, thick: 0.18 },
	{ id: 'golden-ears', name: 'Golden Ears Bridge', at: [ [ 49.198979, - 122.666342 ], [ 49.192571, - 122.66456 ] ], between: 2, over: 41, side: 121, half: 15.8,
		from: - 700, deck: [ 11.6, 13.6, 16, 18.9, 21.1, 23.2, 25.7, 28.2, 30.8, 33.2, 35.7, 38, 39.9, 41.5, 42.9, 43.9, 44.6, 45, 45, 44.7, 44.1, 43.3, 42.1, 40.6, 38.8, 36.6, 34.3, 31.7, 29.4, 27.4, 25.5, 24, 22.9, 21.8, 21, 20.2, 19.7, 19.2, 18.8, 18.4, 17.9, 17.4, 16.9, 16.6, 16.3, 16.2, 16.4, 17.4 ],
		aside: [ [ 750, 0 ], [ 850, - 4 ], [ 900, - 8 ], [ 950, - 16 ], [ 1000, - 24 ], [ 1050, - 34 ], [ 1100, - 43 ], [ 1150, - 52 ], [ 1200, - 61 ], [ 1250, - 71 ], [ 1300, - 80 ], [ 1350, - 90 ], [ 1400, - 101 ], [ 1450, - 114 ], [ 1500, - 134 ], [ 1550, - 163 ], [ 1600, - 200 ], [ 1650, - 248 ] ], ease: [ 250, 0 ],
		tower: 'legs', legs: [ 17.2, 14.2 ], fans: [ - 16.4, 16.4 ], cables: 9, low: 0.42, colour: 0xd3cdbb, cable: 0xd8d3c2, thick: 0.26 },
];

// Past the ends of what's known of its road's height it comes to the map's own over so many metres.
const EASE = 110;
// Over how far (m) a road that was moved so much (dm) comes back to the map's height: no steeper than 1 in 25, and 300 m at least.
export const fade = by => Math.max( 300, Math.abs( by ) * 2.5 );

/** One of them where it lies here: project( lat, lon ) => [ x, y ] m from the middle. `spot( x, y )`: how far along it from its first tower, and how far to its left. */
export function laySpan( entry, project ) {

	const { at, between = 0, side, from, deck, aside = [ [ 0, 0 ] ], ease = [ EASE, EASE ] } = entry, [ [ ax, ay ], [ bx, by ] ] = at.map( p => project( ...p ) ), apart = Math.hypot( bx - ax, by - ay ), ux = ( bx - ax ) / apart, uy = ( by - ay ) / apart;
	const last = from + ( deck.length - 1 ) * 50;
	return { ...entry, apart, towers: Array.from( { length: between + 2 }, ( _, i ) => apart * i / ( between + 1 ) ), start: - side, end: apart + side,
		spot: ( x, y ) => [ ( x - ax ) * ux + ( y - ay ) * uy, - ( x - ax ) * uy + ( y - ay ) * ux ],
		place: ( d, s ) => [ ax + ux * d - uy * s, ay + uy * d + ux * s ],
		road: d => { const i = Math.max( 0, Math.min( deck.length - 1.001, ( d - from ) / 50 ) ), k = Math.floor( i ); return deck[ k ] + ( deck[ k + 1 ] - deck[ k ] ) * ( i - k ); },
		// How far to its left its middle lies.
		middle: d => { let i = 1; while ( i < aside.length - 1 && aside[ i ][ 0 ] < d ) i ++; const a = aside[ i - 1 ], b = aside[ i ] ?? a; return a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * Math.max( 0, Math.min( 1, ( d - a[ 0 ] ) / ( b[ 0 ] - a[ 0 ] || 1 ) ) ); },
		// How much of its road's height is this, 0 to 1, `d` m along.
		sure: d => { const t = Math.max( 0, Math.min( 1, ( d - from ) / ( ease[ 0 ] || 1 ), ( last - d ) / ( ease[ 1 ] || 1 ) ) ); return t * t * ( 3 - 2 * t ); },
		// From and to, along its cables' part, in a square `half` m to a side of the middle.
		within: half => {

			let d0 = - side, d1 = apart + side;
			for ( const [ a, u ] of [ [ ax, ux ], [ ay, uy ] ] ) { const m = ( - half - a ) / ( u || 1e-9 ), n = ( half - a ) / ( u || 1e-9 ); d0 = Math.max( d0, Math.min( m, n ) ); d1 = Math.min( d1, Math.max( m, n ) ); }
			return [ d0, d1 ];

		} };

}

/**
 * A road's heights where it runs along one of them ( the same list, changed ), or null for one that doesn't: it passes under, or is a slip road off to a side.
 * @param line, heights the map's: [ east, north, ... ] and a height to each point, all in dm
 */
export function onSpan( span, line, heights ) {

	const n = heights.length, spots = Array.from( { length: n }, ( _, i ) => span.spot( line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10 ) );
	if ( ! spots.some( ( [ d ] ) => span.sure( d ) > 0 ) ) return null;
	let along = 0, whole = 0;
	for ( let i = 1; i < n; i ++ ) if ( span.sure( spots[ i ][ 0 ] ) > 0 || span.sure( spots[ i - 1 ][ 0 ] ) > 0 ) { along += Math.abs( spots[ i ][ 0 ] - spots[ i - 1 ][ 0 ] ); whole += Math.hypot( spots[ i ][ 0 ] - spots[ i - 1 ][ 0 ], spots[ i ][ 1 ] - spots[ i - 1 ][ 1 ] ); }
	if ( along < whole * 0.6 || ! spots.every( ( [ d, s ] ) => span.sure( d ) === 0 || Math.abs( s - span.middle( d ) ) < span.half + 5 ) ) return null;
	if ( ! spots.every( ( [ d ], i ) => span.sure( d ) === 0 || heights[ i ] / 10 > span.road( d ) * 0.45 ) ) return null;
	const laid = heights.map( ( h, i ) => { const [ d ] = spots[ i ], t = span.sure( d ); return Math.round( h + ( span.road( d ) * 10 - h ) * t ); } );
	// (Past an end where it doesn't come to the map's height, it's moved on along the line as it was there.)
	for ( const way of [ 1, - 1 ] ) for ( let i = way > 0 ? 1 : n - 2, by = 0, left = 0; i >= 0 && i < n; i += way ) {

		const k = i - way;
		if ( span.sure( spots[ i ][ 0 ] ) > 0 ) continue;
		if ( span.sure( spots[ k ][ 0 ] ) > 0.5 ) { by = laid[ k ] - heights[ k ]; left = fade( by ); }
		if ( ! by ) continue;
		left -= Math.hypot( line[ i * 2 ] - line[ k * 2 ], line[ i * 2 + 1 ] - line[ k * 2 + 1 ] ) / 10;
		laid[ i ] = Math.round( heights[ i ] + by * Math.max( 0, left / fade( by ) ) );

	}

	return laid;

}

/** A railway's, as rail-bridges.js's pinRails() has it: `pin( x, y )` its rails' height there, or null off it. */
export function pinSpan( span ) {

	const { apart, start, end, from, deck } = span, last = from + ( deck.length - 1 ) * 50;
	const pin = ( x, y ) => { const [ d, s ] = span.spot( x, y ); return Math.abs( s - span.middle( d ) ) < 16 && d >= from && d <= last ? span.road( d ) : null; };
	return { stayed: true, test: span.rail, own: span.id, across: [ ...span.place( start, 0 ), ...span.place( end, 0 ) ], pin,
		reaches: line => line.some( ( [ x, y ] ) => { const [ d, s ] = span.spot( x, y ); return Math.abs( s ) < 200 && d > start - 400 && d < apart - start + 400; } ) };

}
