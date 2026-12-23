// Where a bridge's deck runs through a building (build.js): its own towers, which the map holds as
// buildings standing right across the lanes (Brooklyn's, Tower Bridge's), and a block built over a
// viaduct. Each gets a way through: its walls left open round the deck, and that opening lined. One
// that only reaches up through the deck (a low building under a viaduct, mapped a floor or two too
// high) is kept under it instead.
// Plain JS, positions in metres (east, north), so it's tested in node (scripts/test-city-bridges.mjs).

const SQUARE = 50;
// The room over the lanes, what's left open under them (the deck itself), and how much a bridge's own
// tower is opened: its arch, as a share of what stands over the deck.
const CLEAR = 5, UNDER = 1.05, ARCH = 0.6;
// A deck this near the ground is a street, and the buildings there were kept clear of it already.
const LIFTED = 1.5;

const inside = ( p, x, y ) => {

	let hit = false;
	for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) if ( ( p[ i ].y > y ) !== ( p[ j ].y > y ) && x < ( p[ j ].x - p[ i ].x ) * ( y - p[ i ].y ) / ( p[ j ].y - p[ i ].y ) + p[ i ].x ) hit = ! hit;
	return hit;

};

// The stretches of a line a→b inside a ring, as fractions of it.
function within( p, ax, ay, bx, by ) {

	const cuts = [ 0, 1 ], dx = bx - ax, dy = by - ay;
	for ( let i = 0; i < p.length; i ++ ) {

		const a = p[ i ], b = p[ ( i + 1 ) % p.length ], ex = b.x - a.x, ey = b.y - a.y, cross = dx * ey - dy * ex;
		if ( Math.abs( cross ) < 1e-9 ) continue;
		const t = ( ( a.x - ax ) * ey - ( a.y - ay ) * ex ) / cross, u = ( ( a.x - ax ) * dy - ( a.y - ay ) * dx ) / cross;
		if ( t > 0 && t < 1 && u >= 0 && u <= 1 ) cuts.push( t );

	}

	cuts.sort( ( x, y ) => x - y );
	const found = [];
	for ( let i = 0; i + 1 < cuts.length; i ++ ) {

		const t = ( cuts[ i ] + cuts[ i + 1 ] ) / 2;
		if ( cuts[ i + 1 ] - cuts[ i ] > 1e-6 && inside( p, ax + dx * t, ay + dy * t ) ) found.push( [ cuts[ i ], cuts[ i + 1 ] ] );

	}

	return found;

}

/**
 * @param roads the city's: [ line (dm), width, kind, deck heights (dm), , ramp, bored ]
 * @param at the ground's height at (east, north)
 * @returns ( p, base, top, tower ) => null or { top } (what it's to be cut down to) or { ways } to leave open, for a
 *   building with footprint `p` ({ x, y }s) between those heights; `tower`: it's a bridge's own
 */
export function deckGates( roads, at ) {

	const cells = new Map(), meets = new Map();
	const key = ( line, k ) => `${ line[ k ] },${ line[ k + 1 ] }`;
	for ( const [ line, , , , , , bored ] of roads ) if ( ! bored && line.length > 3 ) for ( const k of [ 0, line.length - 2 ] ) meets.set( key( line, k ), ( meets.get( key( line, k ) ) ?? 0 ) + 1 );
	for ( const [ line, width, kind, heights, , ramp, bored ] of roads ) if ( heights && ! ramp && ! bored ) for ( let k = 0; k + 3 < line.length; k += 2 ) {

		const [ ax, ay, bx, by ] = [ 0, 1, 2, 3 ].map( i => line[ k + i ] / 10 ), long = Math.hypot( bx - ax, by - ay );
		if ( long < 0.1 ) continue;
		const h0 = Math.max( heights[ k / 2 ] / 10, at( ax, ay ) ), h1 = Math.max( heights[ k / 2 + 1 ] / 10, at( bx, by ) );
		if ( Math.max( h0 - at( ax, ay ), h1 - at( bx, by ) ) < LIFTED ) continue;
		// (`ends`: the points where it stops for good: a ramp up into a car park goes no further.)
		const ends = [ [ k === 0, k, ax, ay ], [ k + 4 >= line.length, k + 2, bx, by ] ].filter( ( [ last, i ] ) => last && meets.get( key( line, i ) ) < 2 ).map( ( [ , , x, y ] ) => [ x, y ] );
		const way = { ax, ay, bx, by, long, h0, h1, half: width / 2 + 0.3, path: kind === 'path', ends };
		for ( let x = Math.floor( Math.min( ax, bx ) / SQUARE ); x <= Math.floor( Math.max( ax, bx ) / SQUARE ); x ++ ) for ( let y = Math.floor( Math.min( ay, by ) / SQUARE ); y <= Math.floor( Math.max( ay, by ) / SQUARE ); y ++ ) {

			if ( ! cells.has( `${ x },${ y }` ) ) cells.set( `${ x },${ y }`, new Set() );
			cells.get( `${ x },${ y }` ).add( way );

		}

	}

	return ( p, base, top, tower = false ) => {

		if ( ! cells.size ) return null;
		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const v of p ) { x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y ); }
		const near = new Set();
		for ( let x = Math.floor( x0 / SQUARE ); x <= Math.floor( x1 / SQUARE ); x ++ ) for ( let y = Math.floor( y0 / SQUARE ); y <= Math.floor( y1 / SQUARE ); y ++ ) for ( const way of cells.get( `${ x },${ y }` ) ?? [] ) near.add( way );
		const ways = [];
		let low = Infinity;
		for ( const way of near ) {

			if ( way.path && ! tower ) continue;
			const parts = within( p, way.ax, way.ay, way.bx, way.by );
			if ( ! parts.length || way.ends.some( ( [ x, y ] ) => inside( p, x, y ) ) ) continue;
			const mid = ( parts[ 0 ][ 0 ] + parts[ parts.length - 1 ][ 1 ] ) / 2, h = way.h0 + ( way.h1 - way.h0 ) * mid;
			if ( h + CLEAR < base || h - UNDER > top ) continue;
			low = Math.min( low, h );
			ways.push( { ...way, h, parts } );

		}

		if ( ! ways.length ) return null;
		const high = Math.max( ...ways.map( way => way.h ) );
		if ( top < high + CLEAR + 0.5 ) return { top: low - UNDER - 0.4 };
		for ( const way of ways ) way.clear = tower && ! way.path ? Math.max( CLEAR, ( top - way.h ) * ARCH ) : CLEAR;
		return { ways };

	};

}

/** The openings `ways` leave in the wall a→b ([ x, y ] each): [ from, to (fractions of it), bottom, top ] each. */
export function wallOpenings( a, b, ways ) {

	const rx = b[ 0 ] - a[ 0 ], ry = b[ 1 ] - a[ 1 ], length = Math.hypot( rx, ry ), found = [];
	if ( length < 0.01 ) return found;
	for ( const w of ways ) {

		const sx = w.bx - w.ax, sy = w.by - w.ay, cross = rx * sy - ry * sx, sin = Math.abs( cross ) / ( length * w.long );
		if ( sin < 0.2 ) continue;
		const t = ( ( w.ax - a[ 0 ] ) * sy - ( w.ay - a[ 1 ] ) * sx ) / cross, reach = w.half / sin / length;
		const from = Math.max( 0, t - reach ), to = Math.min( 1, t + reach );
		if ( to - from < 1e-4 ) continue;
		// (Where along the deck: a little past its ends too, as the next piece of it may be turned a bit.)
		const u = ( ( w.ax - a[ 0 ] ) * ry - ( w.ay - a[ 1 ] ) * rx ) / cross, past = 0.6 / w.long;
		if ( u < - past || u > 1 + past ) continue;
		const h = w.h0 + ( w.h1 - w.h0 ) * Math.max( 0, Math.min( 1, u ) );
		found.push( [ from, to, h - UNDER, h + w.clear ] );

	}

	return found;

}

/** What's left of a wall from y0 to y1 once those openings are cut in it: [ from, to, bottom, top ] each. */
export function wallAround( y0, y1, openings ) {

	let left = [ [ 0, 1, y0, y1 ] ];
	for ( const [ o0, o1, oy0, oy1 ] of openings ) left = left.flatMap( piece => {

		const [ t0, t1, b, t ] = piece;
		if ( o0 >= t1 || o1 <= t0 || oy0 >= t || oy1 <= b ) return [ piece ];
		const m0 = Math.max( t0, o0 ), m1 = Math.min( t1, o1 ), out = [];
		if ( m0 > t0 ) out.push( [ t0, m0, b, t ] );
		if ( m1 < t1 ) out.push( [ m1, t1, b, t ] );
		if ( oy0 > b ) out.push( [ m0, m1, b, oy0 ] );
		if ( oy1 < t ) out.push( [ m0, m1, oy1, t ] );
		return out;

	} );
	return left;

}

/**
 * The lining of the ways through a building, so its hollow inside doesn't show.
 * @returns [ four corners [ x, y, height ], wound to face into the opening ] each
 */
export function gateLining( p, ways ) {

	const faces = [];
	for ( const w of ways ) {

		const ux = ( w.bx - w.ax ) / w.long, uy = ( w.by - w.ay ) / w.long;
		const line = off => [ w.ax - uy * off, w.ay + ux * off, w.bx - uy * off, w.by + ux * off ];
		const spot = ( off, t, up ) => { const [ ax, ay, bx, by ] = line( off ); return [ ax + ( bx - ax ) * t, ay + ( by - ay ) * t, w.h0 + ( w.h1 - w.h0 ) * t + up ]; };
		const sides = [ - 1, 1 ].map( s => within( p, ...line( w.half * s ) ) );
		for ( const [ i, s ] of [ [ 0, - 1 ], [ 1, 1 ] ] ) for ( const [ t0, t1 ] of sides[ i ] ) {

			// (None down the middle of another deck beside it.)
			const [ x, y ] = spot( w.half * s, ( t0 + t1 ) / 2, 0 );
			if ( ways.some( o => o !== w && ( ( x - o.ax ) * ( o.bx - o.ax ) + ( y - o.ay ) * ( o.by - o.ay ) ) / o.long > 0 && ( ( x - o.ax ) * ( o.bx - o.ax ) + ( y - o.ay ) * ( o.by - o.ay ) ) / o.long < o.long && Math.abs( ( y - o.ay ) * ( o.bx - o.ax ) - ( x - o.ax ) * ( o.by - o.ay ) ) / o.long < o.half - 0.05 ) ) continue;
			const wall = [ spot( w.half * s, t0, - UNDER ), spot( w.half * s, t1, - UNDER ), spot( w.half * s, t1, w.clear ), spot( w.half * s, t0, w.clear ) ];
			faces.push( s < 0 ? wall : wall.reverse() );

		}

		const [ l, r ] = sides.map( side => side.length === 1 ? side : w.parts );
		for ( let i = 0; i < Math.min( l.length, r.length ); i ++ ) faces.push( [ spot( - w.half, l[ i ][ 0 ], w.clear ), spot( - w.half, l[ i ][ 1 ], w.clear ), spot( w.half, r[ i ][ 1 ], w.clear ), spot( w.half, r[ i ][ 0 ], w.clear ) ] );

	}

	return faces;

}
