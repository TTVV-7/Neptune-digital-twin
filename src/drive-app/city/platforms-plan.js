// Railway and tram platforms on the ground, from the outlines (or plain lines) the open map has of them: a strip along the track
// with its edge as far from the rails as a train needs, how high it stands in its part of the world, how much of it is under a
// roof, and the station's name for its signs. platforms.js draws them. Plain sums, tested in node (scripts/test-city-platforms.mjs).

const STEP = 5, REACH = 13;		// how far apart the strip's spots are; how far to its sides an outline is looked for (m)
export const GAP = { rail: 1.62, tram: 1.36 };		// from the middle of the track to the platform's edge

const tagsOf = p => { if ( ! p.source_tags ) return {}; try { return JSON.parse( p.source_tags ) ?? {}; } catch { return {}; } };
const area2 = ring => { let sum = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) sum += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return Math.abs( sum / 2 ); };
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const a = ring[ i ], b = ring[ j ]; if ( ( a[ 1 ] > y ) !== ( b[ 1 ] > y ) && x < ( b[ 0 ] - a[ 0 ] ) * ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) + a[ 0 ] ) hit = ! hit; } return hit; };
const clamp = ( v, lo, hi ) => Math.max( lo, Math.min( hi, v ) );

/** How platforms are there: how high over the rails (m), and what their roofs and signs look like. */
export function platformZone( lat, lon ) {

	if ( lat > 24 && lat < 46 && lon > 129.6 && lon < 146 ) return { rise: 1.1, style: 'japan' };
	if ( lat > 49.8 && lat < 61 && lon > - 11 && lon < 1.9 && ! ( lat < 51 && lon > 1.45 ) ) return { rise: 0.92, style: 'britain' };
	// (New York's and Boston's commuters step straight in; the rest of North America climbs up from the ground.)
	if ( lat > 15 && lon < - 52 ) return lat > 38.6 && lat < 42.6 && lon > - 75.6 && lon < - 70.8 ? { rise: 1.2, style: 'america' } : { rise: 0.4, style: 'america' };
	if ( lat > 34 && lon > - 12 && lon < 45 ) return { rise: 0.62, style: 'europe' };
	if ( lat < - 10 && lon > 110 ) return { rise: 1, style: 'britain' };
	return { rise: 0.85, style: 'europe' };

}

const lengthsOf = line => { const at = [ 0 ]; for ( let i = 1; i < line.length; i ++ ) at.push( at[ i - 1 ] + Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) ); return at; };
function spotsAlong( line, n ) {

	const at = lengthsOf( line ), all = at[ at.length - 1 ], out = [];
	for ( let k = 0, i = 1; k <= n; k ++ ) {

		const d = all * k / n;
		while ( i < line.length - 1 && at[ i ] < d ) i ++;
		const t = clamp( ( d - at[ i - 1 ] ) / ( at[ i ] - at[ i - 1 ] || 1 ), 0, 1 );
		out.push( [ line[ i - 1 ][ 0 ] + ( line[ i ][ 0 ] - line[ i - 1 ][ 0 ] ) * t, line[ i - 1 ][ 1 ] + ( line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) * t ] );

	}

	return out;

}

/** The line down the middle of a long thin outline. */
export function middleOf( outline ) {

	const ring = outline.length > 2 && Math.hypot( outline[ 0 ][ 0 ] - outline[ outline.length - 1 ][ 0 ], outline[ 0 ][ 1 ] - outline[ outline.length - 1 ][ 1 ] ) < 0.01 ? outline.slice( 0, - 1 ) : outline;
	let far = 0, a = 0, b = 0;
	for ( let i = 0; i < ring.length; i ++ ) for ( let j = i + 1; j < ring.length; j ++ ) { const d = Math.hypot( ring[ i ][ 0 ] - ring[ j ][ 0 ], ring[ i ][ 1 ] - ring[ j ][ 1 ] ); if ( d > far ) far = d, a = i, b = j; }
	if ( far < 12 ) return null;
	const n = Math.max( 4, Math.round( far / STEP ) ), one = spotsAlong( ring.slice( a, b + 1 ), n ), two = spotsAlong( [ ...ring.slice( b ), ...ring.slice( 0, a + 1 ) ], n ).reverse();
	const wide = area2( ring ) / far, skip = Math.min( n >> 1, Math.ceil( wide / ( far / n ) ) ), mid = one.map( ( p, i ) => [ ( p[ 0 ] + two[ i ][ 0 ] ) / 2, ( p[ 1 ] + two[ i ][ 1 ] ) / 2 ] );
	// (The very ends, where the two sides meet in a corner, run on the way it was going.)
	const line = mid.slice( skip, n + 1 - skip );
	if ( line.length < 3 ) return [ ring[ a ], ring[ b ] ];
	for ( const end of [ 0, 1 ] ) {

		if ( end ) line.reverse();
		const [ p, q ] = [ line[ 0 ], line[ Math.min( 3, line.length - 1 ) ] ], l = Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ), u = [ ( p[ 0 ] - q[ 0 ] ) / l, ( p[ 1 ] - q[ 1 ] ) / l ];
		let d = 0;
		while ( d < wide * 3 + STEP * 2 && inside( ring, p[ 0 ] + u[ 0 ] * ( d + 0.5 ), p[ 1 ] + u[ 1 ] * ( d + 0.5 ) ) ) d += 0.5;
		if ( d > 0.4 ) line.unshift( [ p[ 0 ] + u[ 0 ] * d, p[ 1 ] + u[ 1 ] * d ] );
		if ( end ) line.reverse();

	}

	return line;

}

// How far along a ray from ( x, y ) the nearest of some edges is, and which.
function cast( x, y, ux, uy, edges, far ) {

	let best = far, hit = null;
	for ( const edge of edges ) {

		const [ ax, ay, bx, by ] = edge, ex = bx - ax, ey = by - ay, det = ux * ey - uy * ex;
		if ( Math.abs( det ) < 1e-6 ) continue;
		const t = ( ( ax - x ) * ey - ( ay - y ) * ex ) / det, s = ( ( ax - x ) * uy - ( ay - y ) * ux ) / det;
		if ( t >= 0 && t < best && s >= - 0.02 && s <= 1.02 ) best = t, hit = edge;

	}

	return hit ? [ best, hit ] : null;

}

const edgesOf = ( line, closed, kind ) => line.flatMap( ( p, i ) => i || closed ? [ [ ...line[ i ? i - 1 : line.length - 1 ], ...p, kind ] ] : [] );

/**
 * @param shapes the map's platforms: [ { ring or line, p: its own properties } ]
 * @param tracks [ { line: [ [ x, y ] ... ], kind: rail or tram } ] on the ground; stations [ { x, y, name } ]
 * @param lie( x, y ) the ground's height; half the square's half side; covered( x, y ) whether a big building's there; onStreet( x, y ); under( x, y ) whether it's under a train shed's roof
 * @returns [ { spots: [ [ x, y, left, right, top, whether a track's to the left, to the right ] ... ], kind, style, name, roof: [ from, to ] spots or null, shelter: spot or - 1 } ]
 */
export function planPlatforms( shapes, { tracks, stations = [], lie, half, zone, covered = () => false, onStreet = () => false, under = () => false } ) {

	const out = [], rails = tracks.flatMap( ( { line, kind } ) => edgesOf( line, false, kind ) ), taken = [];
	const byRail = ( x, y ) => rails.filter( ( [ ax, ay, bx, by ] ) => Math.min( ax, bx ) - REACH < x && Math.max( ax, bx ) + REACH > x && Math.min( ay, by ) - REACH < y && Math.max( ay, by ) + REACH > y );
	const sorted = shapes.map( one => ( { ...one, tags: tagsOf( one.p ?? {} ) } ) ).sort( ( a, b ) => ( b.ring ? 1 : 0 ) - ( a.ring ? 1 : 0 ) );
	for ( const { ring, line, p = {}, tags } of sorted ) {

		if ( p.level < 0 || /^-/.test( tags.level ?? '' ) || /^-/.test( tags.layer ?? '' ) || tags.location === 'underground' || tags.tunnel === 'yes' || tags.bus === 'yes' && tags.train !== 'yes' && tags.tram !== 'yes' ) continue;
		if ( ring && ( ring.length < 4 || area2( ring ) > 16000 || area2( ring ) < 24 ) ) continue;
		const middle = ring ? middleOf( ring ) : line;
		if ( ! middle || middle.length < 2 ) continue;
		const all = lengthsOf( middle ).pop();
		if ( all < 14 || all > 900 ) continue;
		const n = Math.max( 3, Math.round( all / STEP ) ), dots = spotsAlong( middle, n ), edges = ring ? edgesOf( ring, true, '' ) : [];
		let run = [], told = null, gap = 0;
		const runs = [ run ];
		dots.forEach( ( [ x, y ], i ) => {

			const a = dots[ Math.max( 0, i - 2 ) ], b = dots[ Math.min( n, i + 2 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1, ux = ( b[ 0 ] - a[ 0 ] ) / l, uy = ( b[ 1 ] - a[ 1 ] ) / l;
			const near = byRail( x, y ), sides = [ [ - uy, ux ], [ uy, - ux ] ].map( ( [ sx, sy ] ) => {

				// (A hair in from the end, where the outline itself is.)
				const at = i ? i === n ? - 0.3 : 0 : 0.3, px = x + ux * at, py = y + uy * at, wall = edges.length ? cast( px, py, sx, sy, edges, REACH )?.[ 0 ] ?? 1.5 : null, rail = cast( px, py, sx, sy, near, REACH ), gap = rail ? GAP[ rail[ 1 ][ 4 ] ] ?? GAP.rail : 0;
				// (As far from the rails as a train needs, wherever the map has its edge.)
				if ( rail && rail[ 0 ] < ( wall ?? 4.4 ) + 2.6 ) return [ rail[ 0 ] - gap, rail[ 1 ][ 4 ] ];
				return [ wall ?? 1.6, null ];

			} );
			const wide = sides[ 0 ][ 0 ] + sides[ 1 ][ 0 ], out_ = Math.abs( x ) > half || Math.abs( y ) > half || wide < 1.3 || sides.some( s => s[ 0 ] < 0.2 ) || covered( x, y ) || onStreet( x, y ) || taken.some( t => inside( t, x, y ) );
			if ( out_ ) { gap ++; return; }
			// (A points' track cut across it at one spot: carried on through.)
			const last = run[ run.length - 1 ], mine = [ x, y, sides[ 0 ][ 0 ], sides[ 1 ][ 0 ], 0, !! sides[ 0 ][ 1 ], !! sides[ 1 ][ 1 ], ux, uy ];
			if ( last && gap > 2 || last && gap && ( covered( ...dots[ i - 1 ] ) || onStreet( ...dots[ i - 1 ] ) ) ) runs.push( run = [] );
			else if ( last && gap ) for ( let k = 1; k <= gap; k ++ ) { const t = k / ( gap + 1 ); run.push( mine.map( ( v, j ) => j < 4 ? last[ j ] + ( v - last[ j ] ) * t : v ) ); }
			gap = 0;
			told ??= sides[ 0 ][ 1 ] ?? sides[ 1 ][ 1 ];
			run.push( mine );

		} );
		for ( const spots of runs ) {

			const beside = spots.filter( s => s[ 5 ] || s[ 6 ] ).length;
			if ( spots.length < ( runs.length > 1 ? 5 : 3 ) || beside < spots.length * 0.4 ) continue;
			const kind = told ?? 'rail', long = ( spots.length - 1 ) * all / n, rise = riseOf( tags, kind, zone );
			// (One slab, as level as the track: the ground's own by its rails, evened out along it, and no lower than the ground behind.)
			const beyond = ( s, sign, more ) => { const d = sign * ( ( sign > 0 ? s[ 2 ] : s[ 3 ] ) + more ); return lie( s[ 0 ] - s[ 8 ] * d, s[ 1 ] + s[ 7 ] * d ); }, even = list => list.map( ( _, i ) => { const some = list.slice( Math.max( 0, i - 4 ), i + 5 ); return some.reduce( ( sum, v ) => sum + v, 0 ) / some.length; } );
			const byTrack = even( spots.map( s => Math.max( s[ 5 ] || ! s[ 6 ] ? beyond( s, 1, 1 ) : - Infinity, s[ 6 ] || ! s[ 5 ] ? beyond( s, - 1, 1 ) : - Infinity ) ) ), behind = even( spots.map( s => Math.max( lie( s[ 0 ], s[ 1 ] ), beyond( s, 1, 0 ), beyond( s, - 1, 0 ) ) ) );
			spots.forEach( ( s, i ) => { s[ 4 ] = Math.max( byTrack[ i ] + rise, behind[ i ] + 0.12 ); } );
			// Its roof: over the middle of a long one; a shelter on a short one, or on one the map says has only that.
			const wide = spots.reduce( ( sum, s ) => sum + s[ 2 ] + s[ 3 ], 0 ) / spots.length, bare = tags.shelter === 'no' && tags.covered !== 'yes';
			const shaded = spots.map( s => under( s[ 0 ], s[ 1 ] ) ), sheltered = shaded.some( Boolean );
			// (Past a train shed's end, it has a roof of its own only as far as that.)
			const roofed = ! sheltered && kind === 'rail' && ! bare && wide > 3 && ( tags.covered === 'yes' && long > 24 || long > 110 ), part = tags.covered === 'yes' ? 0.86 : clamp( 90 / long, 0.4, 0.62 ), from = Math.round( ( spots.length - 1 ) * ( 1 - part ) / 2 );
			const [ mx, my ] = spots[ spots.length >> 1 ], station = stations.map( s => [ Math.hypot( s.x - mx, s.y - my ), s.name ] ).filter( s => s[ 0 ] < ( kind === 'tram' ? 60 : 420 ) && s[ 1 ] ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] )[ 0 ]?.[ 1 ];
			const own = p[ '@name' ] && ! /platform|bahnsteig|gleis|quai|voie|track|spoor|andén|binario|^\W*\d/i.test( p[ '@name' ] ) ? p[ '@name' ] : null;
			taken.push( [ ...spots.map( s => [ s[ 0 ] - s[ 8 ] * s[ 2 ], s[ 1 ] + s[ 7 ] * s[ 2 ] ] ), ...spots.map( s => [ s[ 0 ] + s[ 8 ] * s[ 3 ], s[ 1 ] - s[ 7 ] * s[ 3 ] ] ).reverse() ] );
			out.push( { spots: spots.map( ( s, i ) => [ ...s.slice( 0, 7 ), ...shaded[ i ] ? [ true ] : [] ] ), kind, style: zone.style, rise, name: station ?? own ?? '', roof: roofed ? [ from, spots.length - 1 - from ] : null, shelter: ! roofed && ! sheltered && ! bare && wide > 2.1 && long > 18 ? spots.length >> 1 : - 1 } );

		}

	}

	return out;

}

function riseOf( tags, kind, zone ) {

	const said = /^(\d+(?:\.\d+)?)\s*(m|cm|')?/.exec( tags.height ?? '' ), high = said ? + said[ 1 ] * ( { "'": 0.3048, cm: 0.01 }[ said[ 2 ] ] ?? 1 ) : 0;
	return high > 0.1 && high < 1.5 ? high : kind === 'tram' ? 0.26 : zone.rise;

}

/** The outline of one, for whatever keeps off it. */
export function ringOf( { spots }, more = 0.6 ) {

	const way = i => { const a = spots[ Math.max( 0, i - 1 ) ], b = spots[ Math.min( spots.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return [ ( b[ 0 ] - a[ 0 ] ) / l, ( b[ 1 ] - a[ 1 ] ) / l ]; };
	const side = left => spots.map( ( s, i ) => { const [ ux, uy ] = way( i ), d = left ? s[ 2 ] + more : - s[ 3 ] - more, on = i ? i === spots.length - 1 ? more : 0 : - more; return [ s[ 0 ] - uy * d + ux * on, s[ 1 ] + ux * d + uy * on ]; } );
	return [ ...side( true ), ...side( false ).reverse() ];

}
