// Train sheds: the big roofs over a station's tracks and platforms, which the open map has as one plain outline like any building's.
// Where tracks run on through such an outline it becomes a roof on columns, open at its ends, and what's left of it round the tracks
// (the ticket hall across their end, offices along their side) stays a building. sheds.js draws them. Plain sums, tested in node
// (scripts/test-city-sheds.mjs).

const BAY = 8, MARGIN = 8.5;		// from one row of columns to the next; how far past the outermost track the roof goes (m)

const area2 = ring => { let sum = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) sum += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return Math.abs( sum / 2 ); };
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const a = ring[ i ], b = ring[ j ]; if ( ( a[ 1 ] > y ) !== ( b[ 1 ] > y ) && x < ( b[ 0 ] - a[ 0 ] ) * ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) + a[ 0 ] ) hit = ! hit; } return hit; };
const share = ( list, at ) => { const s = [ ...list ].sort( ( a, b ) => a - b ); return s[ Math.max( 0, Math.min( s.length - 1, Math.round( ( s.length - 1 ) * at ) ) ) ]; };

// The part of an outline on one side of a line through ( x, y ), the side ( nx, ny ) points to.
export function cutOff( ring, x, y, nx, ny ) {

	const out = [], d = q => ( q[ 0 ] - x ) * nx + ( q[ 1 ] - y ) * ny;
	ring.forEach( ( q, i ) => {

		const p = ring[ ( i + ring.length - 1 ) % ring.length ], a = d( p ), b = d( q );
		if ( a >= 0 !== b >= 0 ) { const t = a / ( a - b ); out.push( [ p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * t, p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t ] ); }
		if ( b >= 0 ) out.push( q );

	} );
	return out;

}

function reach( ring, x, y, ux, uy ) {

	let best = Infinity;
	ring.forEach( ( a, i ) => {

		const b = ring[ ( i + 1 ) % ring.length ], ex = b[ 0 ] - a[ 0 ], ey = b[ 1 ] - a[ 1 ], det = ux * ey - uy * ex;
		if ( Math.abs( det ) < 1e-9 ) return;
		const t = ( ( a[ 0 ] - x ) * ey - ( a[ 1 ] - y ) * ex ) / det, s = ( ( a[ 0 ] - x ) * uy - ( a[ 1 ] - y ) * ux ) / det;
		if ( t > 0 && t < best && s >= 0 && s <= 1 ) best = t;

	} );
	return best;

}

/**
 * @param ring the building's outline (m), lines the tracks on the ground ([ [ x, y ] ... ]), shape the roof's by the map, if it says, high its height if it does
 * @returns null, or { spots: [ [ x, y, ux, uy ] ... ] down its middle, a bay apart, left, right: how far its edges are from there, lines: where its columns stand, from right to left,
 *   tracks: the tracks' offsets, vault: arched or flat, high, walls: [ left, right ] whether nothing's built against it there, solids: the outlines left of the building }
 */
export function planShed( ring, lines, { shape = '', high = null } = {} ) {

	const area = area2( ring );
	if ( area < 900 ) return null;
	const dots = [];
	for ( const line of lines ) for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], dx = line[ i ][ 0 ] - ax, dy = line[ i ][ 1 ] - ay, l = Math.hypot( dx, dy );
		for ( let d = 2; d < l; d += 4 ) { const x = ax + dx * d / l, y = ay + dy * d / l; if ( inside( ring, x, y ) ) dots.push( [ x, y, dx / l, dy / l ] ); }

	}

	if ( dots.length < 30 || dots.length * 4 * 4.6 < area * 0.1 ) return null;
	// The way they run, and how it bends: a straight line fitted to their direction from one end to the other.
	let c2 = 0, s2 = 0;
	for ( const [ , , dx, dy ] of dots ) { c2 += dx * dx - dy * dy; s2 += 2 * dx * dy; }
	const turn = Math.atan2( s2, c2 ) / 2, ux = Math.cos( turn ), uy = Math.sin( turn ), cx = dots.reduce( ( s, d ) => s + d[ 0 ], 0 ) / dots.length, cy = dots.reduce( ( s, d ) => s + d[ 1 ], 0 ) / dots.length;
	const own = dots.map( ( [ x, y, dx, dy ] ) => { const along = dx * ux + dy * uy; return [ ( x - cx ) * ux + ( y - cy ) * uy, - ( x - cx ) * uy + ( y - cy ) * ux, Math.abs( along ) > 0.88 ? ( - dx * uy + dy * ux ) / along : null ]; } ).filter( d => d[ 2 ] !== null );
	if ( own.length < dots.length * 0.7 ) return null;
	let n = own.length, su = 0, sm = 0, suu = 0, sum = 0;
	for ( const [ u, , m ] of own ) { su += u; sm += m; suu += u * u; sum += u * m; }
	const k = ( n * sum - su * sm ) / ( n * suu - su * su || 1 ), b = ( sm - k * su ) / n, guide = u => b * u + k * u * u / 2, slope = u => b + k * u;
	if ( Math.abs( k ) > 1 / 120 ) return null;
	const offs = own.map( ( [ u, v ] ) => ( v - guide( u ) ) / Math.hypot( 1, slope( u ) ) ), u0 = Math.min( ...own.map( d => d[ 0 ] ) ), u1 = Math.max( ...own.map( d => d[ 0 ] ) );
	// ( the outline's own middle strip, if the tracks lie to one side of where the fit has them: their own middle )
	const lo = share( offs, 0.02 ), hi = share( offs, 0.98 ), mid = ( lo + hi ) / 2;
	const at = u => { const m = slope( u ), l = Math.hypot( 1, m ), tx = ( ux - uy * m ) / l, ty = ( uy + ux * m ) / l, v = guide( u ); return [ cx + ux * u - uy * v - ty * mid, cy + uy * u + ux * v + tx * mid, tx, ty ]; };
	let run = [], best = [];
	for ( let u = u0 - 26; u <= u1 + 26; u += 2 ) {

		const spot = at( u ), near = u >= u0 - 10 && u <= u1 + 10;
		if ( near && inside( ring, spot[ 0 ], spot[ 1 ] ) ) { run.push( [ ...spot, reach( ring, spot[ 0 ], spot[ 1 ], - spot[ 3 ], spot[ 2 ] ), reach( ring, spot[ 0 ], spot[ 1 ], spot[ 3 ], - spot[ 2 ] ) ] ); if ( run.length > best.length ) best = run; }
		else run = [];

	}

	if ( best.length < 16 ) return null;
	const want = ( hi - lo ) / 2 + MARGIN, left = Math.min( want, share( best.map( s => s[ 4 ] ), 0.35 ) ), right = Math.min( want, share( best.map( s => s[ 5 ] ), 0.35 ) );
	// (Its ends, where the outline narrows to a point, left off.)
	while ( best.length && ( best[ 0 ][ 4 ] < left * 0.7 || best[ 0 ][ 5 ] < right * 0.7 ) ) best.shift();
	while ( best.length && ( best[ best.length - 1 ][ 4 ] < left * 0.7 || best[ best.length - 1 ][ 5 ] < right * 0.7 ) ) best.pop();
	const bays = Math.floor( ( best.length - 1 ) * 2 / BAY ), wide = left + right;
	if ( bays < 4 || wide < 9 ) return null;
	const spots = Array.from( { length: bays + 1 }, ( _, i ) => best[ Math.round( ( best.length - 1 ) * i / bays ) ] );
	// What's left of it: across each end, and along each side.
	const solids = [], keep = piece => { if ( piece.length > 2 && area2( piece ) > 140 ) solids.push( piece ); }, walls = [ true, true ], [ first, last ] = [ spots[ 0 ], spots[ bays ] ];
	keep( cutOff( ring, first[ 0 ] - first[ 2 ] * 0.4, first[ 1 ] - first[ 3 ] * 0.4, - first[ 2 ], - first[ 3 ] ) );
	keep( cutOff( ring, last[ 0 ] + last[ 2 ] * 0.4, last[ 1 ] + last[ 3 ] * 0.4, last[ 2 ], last[ 3 ] ) );
	for ( const [ side, sign, width ] of [ [ 4, 1, left ], [ 5, - 1, right ] ] ) {

		let some = [];
		const add = () => { if ( some.length > 3 ) { keep( [ ...some.map( s => [ s[ 0 ] - s[ 3 ] * sign * ( width + 0.4 ), s[ 1 ] + s[ 2 ] * sign * ( width + 0.4 ) ] ), ...some.map( s => [ s[ 0 ] - s[ 3 ] * sign * s[ side ], s[ 1 ] + s[ 2 ] * sign * s[ side ] ] ).reverse() ] ); if ( some.length > spots.length * 0.4 ) walls[ sign > 0 ? 0 : 1 ] = false; } some = []; };
		for ( const s of spots ) if ( s[ side ] - width > 6 ) some.push( s ); else add();
		add();

	}

	// Its columns stand on the platforms, in the widest gaps between the tracks.
	const tracks = [];
	for ( const o of offs.map( o => o - mid ).sort( ( p, q ) => p - q ) ) { const t = tracks[ tracks.length - 1 ]; if ( t && o - t[ 1 ] < 1.2 ) t[ 1 ] = o; else tracks.push( [ o, o ] ); }
	const gaps = tracks.slice( 1 ).map( ( t, i ) => [ tracks[ i ][ 1 ], t[ 0 ] ] ).filter( g => g[ 1 ] - g[ 0 ] > 5.2 ).map( g => ( g[ 0 ] + g[ 1 ] ) / 2 );
	let vault = /round|gabled|hipped|gambrel/.test( shape ) || shape !== 'flat' && wide > 17 && bays > 8;
	const round = /round|gabled|hipped|gambrel/.test( shape );
	// (Floors of shops and offices over the tracks, as in Japan's big stations, aren't a roof.)
	if ( high > 24 && ! vault || high > 36 && ! round ) return null;
	if ( high && high < 9 && wide < 40 && ! round ) vault = false;
	// (One as high as half its width is a single great arch.)
	const single = vault && high > wide * 0.36 && wide < 90, count = single ? 1 : Math.max( 1, Math.round( wide / ( vault ? 34 : 17 ) ) ), rows = [ - right ];
	for ( let i = 1; i < count; i ++ ) { const ideal = - right + wide * i / count, g = gaps.filter( v => Math.abs( v - ideal ) < wide / count * 0.6 && v - rows[ rows.length - 1 ] > 7 && left - v > 7 ).sort( ( p, q ) => Math.abs( p - ideal ) - Math.abs( q - ideal ) )[ 0 ]; if ( g !== undefined ) rows.push( g ); }
	rows.push( left );
	if ( vault && Math.max( ...rows.slice( 1 ).map( ( v, i ) => v - rows[ i ] ) ) > 85 ) vault = false;
	return { spots: spots.map( s => s.slice( 0, 4 ) ), left, right, lines: rows, tracks: tracks.map( t => [ t[ 0 ], t[ 1 ] ] ), vault, high, walls, solids };

}

/** The shed's own outline. */
export const outlineOf = ( { spots, left, right }, more = 0 ) => [ ...spots.map( s => [ s[ 0 ] - s[ 3 ] * ( left + more ), s[ 1 ] + s[ 2 ] * ( left + more ) ] ), ...spots.map( s => [ s[ 0 ] + s[ 3 ] * ( right + more ), s[ 1 ] - s[ 2 ] * ( right + more ) ] ).reverse() ];

/**
 * The ground under a station made level: height maps have its roofs in them, as humps. Halls side by side are on one level. Changes `heights`.
 * @returns how many levels there are
 */
export function levelSheds( outlines, { heights, columns, rows, spacing, half, wet = () => false } ) {

	const EASE = 45, groups = [];
	const boxes = outlines.map( ring => { const xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ); return [ Math.min( ...xs ), Math.min( ...ys ), Math.max( ...xs ), Math.max( ...ys ) ]; } );
	const touch = ( a, b ) => boxes[ a ][ 0 ] < boxes[ b ][ 2 ] + 8 && boxes[ b ][ 0 ] < boxes[ a ][ 2 ] + 8 && boxes[ a ][ 1 ] < boxes[ b ][ 3 ] + 8 && boxes[ b ][ 1 ] < boxes[ a ][ 3 ] + 8;
	outlines.forEach( ( _, i ) => { const near = groups.filter( g => g.some( j => touch( i, j ) ) ), one = [ i, ...near.flat() ]; for ( const g of near ) groups.splice( groups.indexOf( g ), 1 ); groups.push( one ); } );
	for ( const group of groups ) {

		const own = [], on = [], rings = group.map( i => outlines[ i ] ), x0 = Math.min( ...group.map( i => boxes[ i ][ 0 ] ) ), y0 = Math.min( ...group.map( i => boxes[ i ][ 1 ] ) ), x1 = Math.max( ...group.map( i => boxes[ i ][ 2 ] ) ), y1 = Math.max( ...group.map( i => boxes[ i ][ 3 ] ) );
		const c0 = Math.max( 0, Math.floor( ( x0 - EASE + half ) / spacing ) ), c1 = Math.min( columns - 1, Math.ceil( ( x1 + EASE + half ) / spacing ) ), r0 = Math.max( 0, Math.floor( ( half - y1 - EASE ) / spacing ) ), r1 = Math.min( rows - 1, Math.ceil( ( half - y0 + EASE ) / spacing ) );
		for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) {

			const i = r * columns + c, x = c * spacing - half, y = half - r * spacing;
			if ( wet( i ) ) continue;
			if ( rings.some( ring => inside( ring, x, y ) ) ) { on.push( i ); own.push( [ i, 1 ] ); continue; }
			let near = EASE * EASE;
			for ( const ring of rings ) for ( let k = 0, j = ring.length - 1; k < ring.length; j = k ++ ) { const [ ax, ay ] = ring[ j ], dx = ring[ k ][ 0 ] - ax, dy = ring[ k ][ 1 ] - ay, t = Math.min( 1, Math.max( 0, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); near = Math.min( near, ( ax + dx * t - x ) ** 2 + ( ay + dy * t - y ) ** 2 ); }
			near = Math.sqrt( near );
			// (A cell more on the level, so its edge doesn't cut the outermost track.)
			if ( near < EASE ) own.push( [ i, Math.min( 1, ( EASE - near ) / ( EASE - spacing ) ) ] );

		}

		if ( on.length < 3 ) continue;
		const level = share( on.map( i => heights[ i ] ), 0.3 );
		for ( const [ i, much ] of own ) { const s = much * much * ( 3 - 2 * much ); heights[ i ] += ( level - heights[ i ] ) * s; }

	}
	return groups.length;

}
