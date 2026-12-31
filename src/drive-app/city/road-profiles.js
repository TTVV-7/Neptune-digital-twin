// How high each ordinary street runs: a road is built smooth, but the open height map under it isn't.
// On a hillside its few metres' error either way reads as steps and humps along the middle of a road,
// worst where the road's drawn a little off its own shelf. So the streets are taken as one net (they
// share their points at junctions) and their heights are evened out along it, further the rougher they
// are: a flat town's streets hardly move, a mountain road loses its jolts and keeps its climb.
// place.js brings the ground to what comes out (grade). Where that, a height every 10 m, still can't follow
// a road, the road keeps its own heights (bedsOf, city.ground.beds) with the land drawn under it, and build.js's
// groundHeight answers with them, so what's laid, painted, stood or driven on the road is all at one height.

import { smallLoops } from './rings.js';

const STEP = 5;		// m between the points a height's worked out at
const CUTS = 300;	// passes at most over the streets that are too steep
const PASSES = 90;	// each evens over about 3.5 m more: all of them, over some 35 m either way
const MOST = 12;		// m a road's moved from its ground at most
const TIE = 2.5;	// m: how near another street a dead end counts as on it
const LANE = 2.95;	// m: half the width of the narrowest street that isn't a lane or a driveway
const HALVES = 6, STRIP = 15, TERRACE = 2.5, SPLIT = 4;	// m between the edges of two streets that run side by side, less than which they're one road's halves, or with one name (a strip of trees or tram tracks between); and m up or down between two that are not, or with one name
const MOUTH = 5;	// m past a street's sidewalk over which a driveway goes over from its slope to its own
const NARROW = 2.6;	// m between two streets' edges, less than which there's no room for a sidewalk to climb from one to the other
const OVERLAP = 3.5;	// m one street's asphalt can be over another's that it lies across, and still be brought to it
const FORK = 0.75;	// two streets whose directions are closer than this (a cosine: some 40 degrees) leave a junction side by side
const STEEPEST = 0.3;	// how steep a street gets: San Francisco's and Pittsburgh's worst are about that, and past it it's a cliff the height map has, or a tower on one
const LEVEL = 0.03, TILT = 0.07;	// how steep a roundabout gets, and any other small loop of streets (rings.js)
const BORE = 40;	// m before a tunnel's mouth that a street is no steeper than that either
const EASY = 1.2, ROUGH = 5;	// m/s2 up and down at 20 m/s: smooth enough as it is, and wanting all of it

/**
 * @param roads [ { id, line: [ [ x, y ], ... ] (m), wide (half its width, if known), was( d ) (how high it is so far, `d` m along: a highway, cut into the land), name (what it's called, or anything a road's two halves share), land( x, y ) (if it goes by other than `ground`) } ]
 * @param ground( x, y ) the land's height
 * @param half half the square's side (m): what's by its edge keeps its height, so that the next square's road meets it
 * (Or by another edge, `edge( x, y )`; and no street moved more than `most` m.)
 * `bores`: [ x, y ] of each end of a tunnel for cars; `held`: of each road that isn't in here, a bridge's or its ramp's.
 * @returns Map of id -> how high it is, `d` m along
 */
export function roadProfiles( roads, ground, half, { most = MOST, steepest = STEEPEST, bores = [], held = [], edge = ( x, y ) => Math.abs( x ) > half - 12 || Math.abs( y ) > half - 12 } = {} ) {

	const nodes = new Map(), xs = [], ys = [], raw = [], fixed = [], links = [], runs = [];
	let land = ground;
	const add = ( x, y, high ) => { xs.push( x ); ys.push( y ); raw.push( high ?? land( x, y ) ); fixed.push( edge( x, y ) ); links.push( [] ); return xs.length - 1; };
	const shared = ( [ x, y ], high ) => { const key = `${ Math.round( x * 10 ) },${ Math.round( y * 10 ) }`; if ( ! nodes.has( key ) ) nodes.set( key, add( x, y, high ) ); return nodes.get( key ); };
	// The points where streets meet or end; between them, points evenly spaced (the map's own corners come as they like,
	// and uneven ones even out unevenly).
	const uses = new Map(), keyOf = ( [ x, y ] ) => `${ Math.round( x * 10 ) },${ Math.round( y * 10 ) }`;
	for ( const { line } of roads ) line.forEach( ( p, i ) => uses.set( keyOf( p ), ( uses.get( keyOf( p ) ) ?? 0 ) + ( i && i < line.length - 1 ? 1 : 2 ) ) );
	// (The highways first: a street that meets one is as high as it is. The lanes, which go by a `land` of their own, last.)
	for ( const { id, line, wide = 0, was, name, land: own } of [ ...roads.filter( r => r.was ), ...roads.filter( r => ! r.was && ! r.land ), ...roads.filter( r => ! r.was && r.land ) ] ) {

		land = own ?? ground;
		const at = [ shared( line[ 0 ], was?.( 0 ) ) ], along = [ 0 ];
		let far = 0, from = 0;
		for ( let i = 1; i < line.length; i ++ ) {

			far += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] );
			if ( uses.get( keyOf( line[ i ] ) ) < 2 ) continue;
			const start = along[ along.length - 1 ], n = Math.max( 1, Math.round( ( far - start ) / STEP ) );
			let d = start, k = 1;
			for ( let j = from + 1; j <= i; j ++ ) {

				const [ ax, ay ] = line[ j - 1 ], [ bx, by ] = line[ j ], long = Math.hypot( bx - ax, by - ay );
				for ( ; k < n && start + ( far - start ) * k / n <= d + long; k ++ ) { const t = ( start + ( far - start ) * k / n - d ) / ( long || 1 ); const on = start + ( far - start ) * k / n; at.push( add( ax + ( bx - ax ) * t, ay + ( by - ay ) * t, was?.( on ) ) ); along.push( on ); }
				d += long;

			}

			at.push( shared( line[ i ], was?.( far ) ) );
			along.push( far );
			from = i;

		}

		for ( let i = 1; i < at.length; i ++ ) if ( at[ i ] !== at[ i - 1 ] ) { const gap = Math.max( 0.5, along[ i ] - along[ i - 1 ] ); links[ at[ i ] ].push( at[ i - 1 ], gap ); links[ at[ i - 1 ] ].push( at[ i ], gap ); }
		runs.push( { id, at, along, wide, name, was, strip: name && ! was ? STRIP : HALVES } );

	}

	// A roundabout is all but level, and a small loop of town streets isn't steep.
	const easy = new Map(), proper = new Set();
	for ( const { at, wide } of runs ) if ( wide >= LANE ) for ( let i = 1; i < at.length; i ++ ) { proper.add( at[ i ] * xs.length + at[ i - 1 ] ); proper.add( at[ i - 1 ] * xs.length + at[ i ] ); }
	const wideOnly = links.map( ( by, i ) => { const list = []; for ( let k = 0; k < by.length; k += 2 ) if ( proper.has( i * xs.length + by[ k ] ) ) list.push( by[ k ], by[ k + 1 ] ); return list; } );
	for ( const { round, points } of smallLoops( xs, ys, wideOnly ) ) points.forEach( ( a, k ) => {

		const b = points[ ( k + 1 ) % points.length ], key = Math.min( a, b ) * xs.length + Math.max( a, b );
		easy.set( key, Math.min( easy.get( key ) ?? Infinity, round ? LEVEL : TILT ) );

	} );

	// A street comes up to a tunnel's mouth all but level, with the hill over it, where the height map has it climbing onto the hill.
	const mouthed = new Set( bores.map( keyOf ).map( key => nodes.get( key ) ) ), bored = new Set();
	for ( const { at, along } of runs ) for ( const [ from, by ] of [ [ 0, 1 ], [ at.length - 1, - 1 ] ] ) if ( mouthed.has( at[ from ] ) && ! fixed[ at[ from ] ] ) {

		const near = [];
		for ( let k = from; at[ k + by ] !== undefined && Math.abs( along[ k + by ] - along[ from ] ) < BORE; k += by ) near.push( [ k, k + by ] );
		if ( ! near.some( ( [ , k ] ) => raw[ at[ from ] ] - raw[ at[ k ] ] > 1.5 + TILT * Math.abs( along[ k ] - along[ from ] ) ) ) continue;
		bored.add( at[ from ] );
		for ( const [ a, b ] of near ) {

			const key = Math.min( at[ a ], at[ b ] ) * xs.length + Math.max( at[ a ], at[ b ] );
			easy.set( key, Math.min( easy.get( key ) ?? Infinity, TILT ) );

		}

	}

	// A dead end stays as it is: it may be where a bridge or a tunnel begins. But one that stops on another street, where
	// the map has no shared point, is as high as that is there.
	const bridged = new Set( held.map( keyOf ).map( key => nodes.get( key ) ) );
	const count = xs.length, ends = new Set(), tied = [], on = new Map(), cells = new Map(), cellOf = ( x, y ) => Math.floor( x / 10 ) * 65536 + Math.floor( y / 10 );
	runs.forEach( ( { at }, run ) => { for ( let i = 1; i < at.length; i ++ ) { const key = cellOf( ( xs[ at[ i ] ] + xs[ at[ i - 1 ] ] ) / 2, ( ys[ at[ i ] ] + ys[ at[ i - 1 ] ] ) / 2 ); if ( ! cells.has( key ) ) cells.set( key, [] ); cells.get( key ).push( run, at[ i - 1 ], at[ i ] ); } } );
	runs.forEach( ( { at }, run ) => {

		for ( const i of [ at[ 0 ], at[ at.length - 1 ] ] ) {

			if ( links[ i ].length > 2 || fixed[ i ] || bored.has( i ) ) continue;
			fixed[ i ] = true;
			ends.add( i );
			let least = Infinity, by = null;
			for ( let dx = - 10; dx <= 10; dx += 10 ) for ( let dy = - 10; dy <= 10; dy += 10 ) {

				const list = cells.get( cellOf( xs[ i ] + dx, ys[ i ] + dy ) ) ?? [];
				for ( let k = 0; k < list.length; k += 3 ) {

					const [ other, a, b ] = [ list[ k ], list[ k + 1 ], list[ k + 2 ] ];
					if ( other === run || a === i || b === i ) continue;
					const ex = xs[ b ] - xs[ a ], ey = ys[ b ] - ys[ a ], t = Math.max( 0, Math.min( 1, ( ( xs[ i ] - xs[ a ] ) * ex + ( ys[ i ] - ys[ a ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ), d = Math.hypot( xs[ a ] + ex * t - xs[ i ], ys[ a ] + ey * t - ys[ i ] );
					// (Anywhere on its asphalt, but where a bridge carries on from here.)
					if ( d < least && d < Math.max( TIE, bridged.has( i ) ? 0 : runs[ other ].wide ) ) { least = d; by = [ i, a, b, t ]; on.set( i, other ); }

				}

			}

			if ( by ) { tied.push( by ); ends.delete( i ); }

		}

	} );

	// Where a narrower street or a driveway comes out of a wider one, its first few metres are as high as that is beside
	// them: climbing from its middle, it stood up out of a street along a hillside like a wedge. (Not a street proper:
	// it's driven fast enough to feel the edge of that.)
	const through = new Map(), mouths = [], joins = links.map( by => by.length );
	runs.forEach( ( { at }, run ) => at.forEach( ( i, k ) => { if ( links[ i ].length > 2 ) { if ( ! through.has( i ) ) through.set( i, [] ); through.get( i ).push( run, k ); } } ) );
	runs.forEach( ( { at, wide }, run ) => {

		for ( const [ end, i ] of [ [ at[ 0 ], at[ 1 ] ], [ at[ at.length - 1 ], at[ at.length - 2 ] ] ] ) {

			if ( at.length < 3 || wide >= LANE || fixed[ i ] ) continue;
			const by = through.get( end ) ?? ( on.has( end ) ? runs[ on.get( end ) ].at.flatMap( ( _, k ) => [ on.get( end ), k ] ) : [] );
			let least = Infinity, tie = null;
			for ( let n = 0; n < by.length; n += 2 ) {

				const other = runs[ by[ n ] ], k = by[ n + 1 ];
				if ( by[ n ] === run || other.wide < wide + 0.2 ) continue;
				for ( const [ a, b ] of [ [ other.at[ k - 1 ], other.at[ k ] ], [ other.at[ k ], other.at[ k + 1 ] ] ] ) {

					if ( a === undefined || b === undefined || a === i || b === i ) continue;
					const ex = xs[ b ] - xs[ a ], ey = ys[ b ] - ys[ a ], t = ( ( xs[ i ] - xs[ a ] ) * ex + ( ys[ i ] - ys[ a ] ) * ey ) / ( ex * ex + ey * ey || 1 ), d = Math.hypot( xs[ a ] + ex * t - xs[ i ], ys[ a ] + ey * t - ys[ i ] );
					// (Beside it, not where it carries on past that one's end.)
					if ( t >= 0 && t <= 1 && d < least && d < other.wide + wide ) { least = d; tie = [ i, a, b, t ]; }

				}

			}

			if ( ! tie ) continue;
			tied.push( tie );
			fixed[ i ] = true;
			mouths.push( i );
			// (And it doesn't pull at the wider one's own height.)
			const from = links[ end ], k = from.indexOf( i );
			if ( from.length > 2 && k >= 0 && ! ( k & 1 ) ) from.splice( k, 2 );

		}

	} );

	// No street climbs a cliff: where the height map has one, it's cut into it above and stands out from it below. (By little and little, so
	// that both share it, and a bit past it each time, which gets there sooner. The highways are done already, and what's fixed stays; what's
	// tied to another street goes with that.)
	const still = fixed.slice(), over = [];
	for ( const { at, was } of runs ) if ( was ) for ( const i of at ) still[ i ] = true;
	for ( const { at, along, was } of runs ) if ( ! was ) for ( let k = 1, from = 0; k < at.length; k ++ ) {

		// (From one junction to a next close by, as between an avenue's two halves, it's less steep: the streets it crosses are level across,
		// and all of its climb came in the few metres between them.)
		if ( joins[ at[ k ] ] <= 4 && k < at.length - 1 ) continue;
		const short = joins[ at[ from ] ] > 4 && joins[ at[ k ] ] > 4 ? Math.max( 0.35, Math.min( 1, ( along[ k ] - along[ from ] - 8 ) / 24 ) ) : 1;
		for ( let n = from + 1; n <= k; n ++ ) if ( ! ( still[ at[ n - 1 ] ] && still[ at[ n ] ] ) && at[ n ] !== at[ n - 1 ] ) over.push( at[ n - 1 ], at[ n ], Math.max( 0.5, along[ n ] - along[ n - 1 ] ) * Math.min( steepest * short, easy.get( Math.min( at[ n ], at[ n - 1 ] ) * count + Math.max( at[ n ], at[ n - 1 ] ) ) ?? Infinity ) );
		from = k;

	}

	const cut = ( high, pass, hard ) => {

		let off = 0;
		for ( let n = 0; n < over.length; n += 3 ) {

			// (There and back in turn: it spreads along a street both ways at once.)
			const k = pass & 1 ? over.length - 3 - n : n, a = over[ k ], b = over[ k + 1 ], climb = high[ b ] - high[ a ], much = Math.abs( climb ) - over[ k + 2 ];
			if ( much <= 0 ) continue;
			const by = Math.sign( climb ) * much * hard;
			high[ a ] += still[ a ] ? 0 : still[ b ] ? by : by / 2;
			high[ b ] -= still[ b ] ? 0 : still[ a ] ? by : by / 2;
			off = Math.max( off, much );

		}

		return off;

	};
	for ( let pass = 0, off = 1; pass < CUTS && off > 0.05; pass ++ ) {

		for ( const [ i, a, b, t ] of tied ) raw[ i ] = raw[ a ] + ( raw[ b ] - raw[ a ] ) * t;
		off = cut( raw, pass, 1.7 );

	}

	// Whether two streets share a point of the map near there.
	const points = runs.map( ( { at } ) => new Set( at ) );
	const meet = ( one, other, x, y ) => runs[ one ].at.some( i => points[ other ].has( i ) && Math.hypot( xs[ i ] - x, ys[ i ] - y ) < 30 );

	// The two halves of one wide road, the map's two lines, are as high as each other beside each other: the height map has
	// them up to a metre and more apart, and where they all but touch that was a wall between them.
	const halves = [];
	runs.forEach( ( { at, along, wide, name, strip }, run ) => {

		if ( wide < 3.4 ) return;
		const mine = at.map( () => null );
		for ( let k = 0; k < at.length; k ++ ) {

			const i = at[ k ], p = at[ Math.max( 0, k - 1 ) ], q = at[ Math.min( at.length - 1, k + 1 ) ], ux = xs[ q ] - xs[ p ], uy = ys[ q ] - ys[ p ], long = Math.hypot( ux, uy ) || 1;
			if ( fixed[ i ] && ! ends.has( i ) ) continue;
			let least = Infinity, by = null, same = false;
			for ( let dx = - 20; dx <= 20; dx += 10 ) for ( let dy = - 20; dy <= 20; dy += 10 ) {

				const list = cells.get( cellOf( xs[ i ] + dx, ys[ i ] + dy ) );
				if ( list ) for ( let n = 0; n < list.length; n += 3 ) {

					const other = runs[ list[ n ] ].wide, a = list[ n + 1 ], b = list[ n + 2 ];
					if ( list[ n ] === run || other < 3.4 || a === i || b === i ) continue;
					const ex = xs[ b ] - xs[ a ], ey = ys[ b ] - ys[ a ], l2 = ex * ex + ey * ey || 1, t = ( ( xs[ i ] - xs[ a ] ) * ex + ( ys[ i ] - ys[ a ] ) * ey ) / l2;
					if ( t < - 0.05 || t > 1.05 ) continue;
					const d = Math.abs( ( xs[ i ] - xs[ a ] ) * ey - ( ys[ i ] - ys[ a ] ) * ex ) / Math.sqrt( l2 ), gap = d - wide - other;
					const one = !! name && name === runs[ list[ n ] ].name, room = one ? Math.min( strip, runs[ list[ n ] ].strip ) : HALVES;
					if ( gap < room && gap < least && Math.abs( ux * ex + uy * ey ) > 0.94 * long * Math.sqrt( l2 ) ) { least = gap; same = one; by = [ i, a, b, Math.max( 0, Math.min( 1, t ) ), Math.min( 1, ( room - gap ) / 3 ) ]; }

				}

			}

			if ( by ) { by[ 5 ] = Math.abs( raw[ i ] - raw[ by[ 1 ] ] - ( raw[ by[ 2 ] ] - raw[ by[ 1 ] ] ) * by[ 3 ] ); by[ 4 ] *= Math.min( 1, Math.max( 0, ( same ? SPLIT : TERRACE ) - by[ 5 ] ) ); }
			// (A slip road that stops short of the highway it runs into goes with that; any other end stays, as where both halves
			// come to a bridge.)
			if ( fixed[ i ] ) { if ( least > 1 || ends.has( by[ 1 ] ) || ends.has( by[ 2 ] ) ) continue; fixed[ i ] = false; }
			mine[ k ] = by;

		}

		// (It comes and goes little by little, the further they are apart the longer; but where the two meet they're one already.)
		const much = mine.map( ( by, k ) => by ? by[ 4 ] : ( k === 0 || k === at.length - 1 ) && links[ at[ k ] ].length > 2 ? 1 : 0 ), over = k => 20 + 50 * ( mine[ k ]?.[ 5 ] ?? 0 );
		// (Between a slip road above it and the other half below it, say, a road lets go of the one before it takes to the other.)
		for ( let k = 1; k < at.length; k ++ ) if ( mine[ k ] && mine[ k - 1 ] && Math.abs( raw[ mine[ k ][ 1 ] ] - raw[ mine[ k - 1 ][ 1 ] ] ) > 1 ) much[ k ] = much[ k - 1 ] = 0;
		for ( let k = 1; k < at.length; k ++ ) much[ k ] = Math.min( much[ k ], much[ k - 1 ] + ( along[ k ] - along[ k - 1 ] ) / over( k ) );
		for ( let k = at.length - 2; k >= 0; k -- ) much[ k ] = Math.min( much[ k ], much[ k + 1 ] + ( along[ k + 1 ] - along[ k ] ) / over( k ) );
		mine.forEach( ( by, k ) => { if ( by && much[ k ] > 0 ) halves.push( [ by[ 0 ], by[ 1 ], by[ 2 ], by[ 3 ], much[ k ] ] ); } );

	} );

	// Where the map has one street's edge over another's, or all but, with no point the two share (one that turns round beside a street it
	// doesn't meet, say), the narrower is as high as the wider there: it was a ragged step across the road.
	// So are two that leave a junction side by side, until there's room between them: one of them climbed off at once, out of the other. (Not one that carries on where the other ends.)
	const lapped = [];
	runs.forEach( ( { at, wide, was }, run ) => at.forEach( ( i, k ) => {

		if ( ! wide || fixed[ i ] || links[ i ].length > 4 ) return;
		const p = at[ Math.max( 0, k - 1 ) ], q = at[ Math.min( at.length - 1, k + 1 ) ], ux = xs[ q ] - xs[ p ], uy = ys[ q ] - ys[ p ], long = Math.hypot( ux, uy ) || 1;
		let least = NARROW, by = null;
		for ( let dx = - 10; dx <= 10; dx += 10 ) for ( let dy = - 10; dy <= 10; dy += 10 ) {

			const list = cells.get( cellOf( xs[ i ] + dx, ys[ i ] + dy ) ) ?? [];
			for ( let n = 0; n < list.length; n += 3 ) {

				const other = runs[ list[ n ] ].wide, a = list[ n + 1 ], b = list[ n + 2 ];
				if ( list[ n ] === run || other < wide || other === wide && list[ n ] > run || other < LANE || a === i || b === i ) continue;
				const ex = xs[ b ] - xs[ a ], ey = ys[ b ] - ys[ a ], t = Math.max( 0, Math.min( 1, ( ( xs[ i ] - xs[ a ] ) * ex + ( ys[ i ] - ys[ a ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) );
				const gap = Math.hypot( xs[ a ] + ex * t - xs[ i ], ys[ a ] + ey * t - ys[ i ] ) - wide - other;
				if ( gap >= least || ( meet( run, list[ n ], xs[ i ], ys[ i ] ) ? was || ! ( t > 0 && t < 1 ) || Math.abs( ux * ex + uy * ey ) < FORK * long * Math.hypot( ex, ey ) : Math.abs( raw[ i ] - raw[ a ] - ( raw[ b ] - raw[ a ] ) * t ) > ( gap < - 0.5 ? OVERLAP : TERRACE ) ) ) continue;
				least = gap;
				by = [ i, a, b, t, Math.min( 1, ( NARROW - gap ) / 1.5 ) ];

			}

		}

		if ( by ) lapped.push( by );

	} ) );
	halves.push( ...lapped );

	// How much each spot wants evening: how its height bends, the worst of what's near it along the road.
	const bend = new Float64Array( count );
	for ( const { at, along } of runs ) for ( let i = 1; i + 1 < at.length; i ++ ) {

		const p = along[ i ] - along[ i - 1 ] || 0.5, q = along[ i + 1 ] - along[ i ] || 0.5;
		bend[ at[ i ] ] = Math.max( bend[ at[ i ] ], Math.abs( ( raw[ at[ i + 1 ] ] - raw[ at[ i ] ] ) / q - ( raw[ at[ i ] ] - raw[ at[ i - 1 ] ] ) / p ) / Math.max( 5, ( p + q ) / 2 ) * 400 );

	}

	for ( const i of mouths ) bend[ i ] = ROUGH;
	for ( const [ i ] of lapped ) bend[ i ] = ROUGH;
	let want = Float64Array.from( bend, b => Math.min( 1, Math.max( 0, ( b - EASY ) / ( ROUGH - EASY ) ) ) );
	for ( let pass = 0; pass < 12; pass ++ ) {

		const next = want.slice();
		for ( let i = 0; i < count; i ++ ) for ( let k = 0; k < links[ i ].length; k += 2 ) next[ i ] = Math.max( next[ i ], want[ links[ i ][ k ] ] - links[ i ][ k + 1 ] / 60 );
		want = next;

	}

	let level = Float64Array.from( raw );
	for ( let pass = 0; pass < PASSES; pass ++ ) {

		const next = level.slice();
		for ( let i = 0; i < count; i ++ ) {

			if ( fixed[ i ] ) continue;
			const by = links[ i ];
			let sum = 0, weight = 0;
			for ( let k = 0; k < by.length; k += 2 ) { sum += level[ by[ k ] ] / by[ k + 1 ]; weight += 1 / by[ k + 1 ]; }
			// (Next to points close together, less of it a pass, so that these even out no further than the rest.)
			const near = by.length / 2 / weight, share = ( 0.15 + 0.85 * want[ i ] ) * 0.5 * Math.min( 1, near * near / ( STEP * STEP ) );
			next[ i ] = Math.max( raw[ i ] - most, Math.min( raw[ i ] + most, level[ i ] + ( sum / weight - level[ i ] ) * share ) );

		}

		for ( const [ i, a, b, t, much ] of halves ) next[ i ] += ( level[ a ] + ( level[ b ] - level[ a ] ) * t - next[ i ] ) * 0.4 * much;
		cut( next, pass, 1 );
		for ( const [ i, a, b, t ] of tied ) next[ i ] = next[ a ] + ( next[ b ] - next[ a ] ) * t;
		level = next;

	}

	const profiles = new Map();
	for ( const { id, at, along } of runs ) {

		let from = 0;
		profiles.set( id, d => {

			if ( d < along[ from ] ) from = 0;
			while ( from < along.length - 2 && along[ from + 1 ] < d ) from ++;
			const long = along[ from + 1 ] - along[ from ] || 1, t = Math.max( 0, Math.min( 1, ( d - along[ from ] ) / long ) );
			return level[ at[ from ] ] + ( level[ at[ from + 1 ] ] - level[ at[ from ] ] ) * t;

		} );

	}

	return profiles;

}

const SAMPLE = 2.5;		// m along a road between the spots looked at
const OFF = 0.18;		// m the land may be off a road before the road keeps heights of its own
export const BANK = 0.9;	// m down to the metre out: how such a road's side falls to the land
const SHOULDER = 0.3, REACH = 6;	// m past its edge that are level with it, where it has no sidewalk, and how far out its bank can go

/**
 * The land under the streets, a height every 10 m, brought to them as near as it goes (its points round each
 * moved little by little till the land drawn between them lies along the road and level across it), and the
 * streets it still can't follow, each a few stretches with their own heights, the land lowered under them.
 * @param streets [ { id, line (m), wide (half its width), shelf (m past its edge that's level with it: a sidewalk's), profile( d ) } ]
 * @param grid { heights (changed), columns, rows, spacing, half, still( i ) (a point not to be moved) }
 * (And how far off, `off` m, before a street has its own; and how far the land's moved at most, `lift`.)
 * @returns those, flat: [ street, x, y (dm), height (cm), x, y, height, half its width, its shelf (dm), ... ]
 */
export function bedsOf( streets, { heights, still, off = OFF, lift = Infinity, ...grid } ) {

	const { columns, rows, spacing, half, west = - half, north = half } = grid;
	const fixed = Uint8Array.from( heights, ( _, i ) => still( i ) || i % columns === 0 || i % columns === columns - 1 || i < columns || i >= columns * ( rows - 1 ) ? 1 : 0 );
	// The spots looked at along the roads, all in a row (there are hundreds of thousands): the land's triangle each is in
	// (its three points and how much of each), the height wanted, and how far the three have to go between them for that.
	let most = 0, count = 0;
	const acrossOf = ( wide, shelf ) => Math.ceil( ( wide + shelf + 0.1 ) / 2.5 ) * 2, stepsOf = long => Math.max( 1, Math.round( long / SAMPLE ) );
	for ( const { line, wide, shelf = SHOULDER } of streets ) for ( let k = 1; k < line.length; k ++ ) most += ( stepsOf( Math.hypot( line[ k ][ 0 ] - line[ k - 1 ][ 0 ], line[ k ][ 1 ] - line[ k - 1 ][ 1 ] ) ) + 1 ) * ( acrossOf( wide, shelf ) + 1 );
	const points = new Int32Array( most * 3 ), parts = new Float32Array( most * 3 ), wanted = new Float32Array( most ), shares = new Float32Array( most ), fars = new Float32Array( most ), starts = [ 0 ];
	for ( const { line, wide, shelf = SHOULDER, profile } of streets ) {

		// (Its middle, its edges and between, close enough that no point of the land comes up through it unseen.)
		const out = wide + shelf + 0.1, across = acrossOf( wide, shelf );
		let far = 0;
		for ( let k = 1; k < line.length; k ++ ) {

			const [ ax, ay ] = line[ k - 1 ], [ bx, by ] = line[ k ], long = Math.hypot( bx - ax, by - ay ), n = stepsOf( long );
			if ( long < 0.05 ) continue;
			for ( let s = 0; s <= n; s ++ ) {

				const t = s / n, high = profile( far + long * t );
				for ( let q = 0; q <= across; q ++ ) {

					const o = out * ( 2 * q / across - 1 ), c = ( ax + ( bx - ax ) * t - ( by - ay ) / long * o - west ) / spacing, r = ( north - ay - ( by - ay ) * t - ( bx - ax ) / long * o ) / spacing;
					if ( c < 0 || r < 0 || c >= columns - 1 || r >= rows - 1 ) continue;
					// (The triangles build.js's landHeight has.)
					const c0 = Math.floor( c ), r0 = Math.floor( r ), fc = c - c0, fr = r - r0, i = r0 * columns + c0, first = fc + fr <= 1, m = count * 3;
					points[ m ] = first ? i : i + columns + 1; points[ m + 1 ] = first ? i + 1 : i + columns; points[ m + 2 ] = first ? i + columns : i + 1;
					parts[ m ] = first ? 1 - fc - fr : fc + fr - 1; parts[ m + 1 ] = first ? fc : 1 - fc; parts[ m + 2 ] = first ? fr : 1 - fr;
					let all = 0;
					for ( let e = m; e < m + 3; e ++ ) if ( ! fixed[ points[ e ] ] ) all += parts[ e ] * parts[ e ];
					shares[ count ] = all < 0.02 ? 0 : 1 / all;
					fars[ count ] = far + long * t;
					wanted[ count ++ ] = high;

				}

			}

			far += long;

		}

		starts.push( count );

	}

	const was = lift < Infinity ? heights.slice() : null;
	const land = k => heights[ points[ k * 3 ] ] * parts[ k * 3 ] + heights[ points[ k * 3 + 1 ] ] * parts[ k * 3 + 1 ] + heights[ points[ k * 3 + 2 ] ] * parts[ k * 3 + 2 ];
	const move = ( k, by ) => {

		by *= shares[ k ];
		if ( by ) for ( let e = k * 3; e < k * 3 + 3; e ++ ) if ( ! fixed[ points[ e ] ] ) heights[ points[ e ] ] += by * parts[ e ];

	};
	// (Back and forth, so that neither end of a road has the last word.)
	for ( let pass = 0; pass < 16; pass ++ ) for ( let n = 0; n < count; n ++ ) { const k = pass & 1 ? count - 1 - n : n; move( k, ( wanted[ k ] - land( k ) ) * 0.4 ); }
	// (No further than `lift` from where it was, if there is one.)
	const hold = () => { if ( was ) for ( let i = 0; i < heights.length; i ++ ) heights[ i ] = Math.max( was[ i ] - lift, Math.min( was[ i ] + lift, heights[ i ] ) ); };
	hold();
	// (Lowering the land under one may take it from under the next, which then needs heights of its own too.)
	const own = streets.map( () => false );
	for ( let round = 0; round < 6; round ++ ) {

		let more = false;
		own.forEach( ( had, s ) => { if ( ! had ) for ( let k = starts[ s ]; k < starts[ s + 1 ]; k ++ ) if ( Math.abs( wanted[ k ] - land( k ) ) > off ) { own[ s ] = more = true; break; } } );
		if ( ! more ) break;
		for ( let pass = 0; pass < 24; pass ++ ) {

			let left = 0;
			own.forEach( ( mine, s ) => { if ( mine ) for ( let k = starts[ s ]; k < starts[ s + 1 ]; k ++ ) { const over = land( k ) - wanted[ k ]; if ( over > 0.02 ) { move( k, - over ); left ++; } } } );
			if ( ! left ) break;

		}

		hold();

	}

	// (And a steep street that a lane with heights of its own comes out on: the lane's mouth lies on that one's slope, bedHeight.)
	const at = new Map(), keyOf = ( [ x, y ] ) => Math.round( x * 10 ) * 1048576 + Math.round( y * 10 );
	streets.forEach( ( { line, shelf = SHOULDER }, s ) => { if ( own[ s ] && shelf < 0.5 ) for ( const p of [ line[ 0 ], line[ line.length - 1 ] ] ) at.set( keyOf( p ), s ); } );
	if ( at.size ) streets.forEach( ( { line, shelf = SHOULDER, profile }, s ) => {

		if ( own[ s ] || shelf < 0.5 ) return;
		let far = 0;
		for ( let i = 0; i < line.length; i ++ ) {

			if ( i ) far += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] );
			if ( at.has( keyOf( line[ i ] ) ) && Math.max( Math.abs( profile( far + 6 ) - profile( far ) ), Math.abs( profile( far ) - profile( Math.max( 0, far - 6 ) ) ) ) > 0.3 ) { own[ s ] = true; break; }

		}

	} );
	const beds = [];
	streets.forEach( ( { id, line, wide, shelf = SHOULDER, profile: even }, k ) => {

		if ( ! own[ k ] ) return;
		// (Where the land couldn't be got under it, by water say, it goes up over that and down again, 1 in 20.)
		const over = [];
		for ( let i = starts[ k ]; i < starts[ k + 1 ]; i ++ ) if ( land( i ) - wanted[ i ] > 0.04 ) over.push( fars[ i ], land( i ) - wanted[ i ] );
		const profile = ! over.length ? even : d => { let up = 0; for ( let i = 0; i < over.length; i += 2 ) up = Math.max( up, over[ i + 1 ] - Math.abs( d - over[ i ] ) * 0.05 ); return even( d ) + up; };
		let far = 0;
		const pts = [], put = ( x, y, d ) => { const next = [ Math.round( x * 10 ), Math.round( y * 10 ), Math.round( profile( d ) * 100 ) ], last = pts[ pts.length - 1 ]; if ( ! last || last[ 0 ] !== next[ 0 ] || last[ 1 ] !== next[ 1 ] ) pts.push( next ); };
		line.forEach( ( [ x, y ], i ) => {

			if ( i ) {

				const [ ax, ay ] = line[ i - 1 ], long = Math.hypot( x - ax, y - ay ), n = Math.ceil( long / STEP );
				for ( let s = 1; s < n; s ++ ) put( ax + ( x - ax ) * s / n, ay + ( y - ay ) * s / n, far + long * s / n );
				far += long;

			}

			put( x, y, far );

		} );
		// (As long as each can be: straight on, and climbing evenly.)
		for ( let from = 0; from < pts.length - 1; ) {

			let to = from + 1;
			while ( to + 1 < pts.length && to - from < 12 ) {

				const [ ax, ay, ah ] = pts[ from ], [ bx, by, bh ] = pts[ to + 1 ], ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1;
				let fits = true;
				for ( let i = from + 1; i <= to && fits; i ++ ) { const [ x, y, h ] = pts[ i ], t = ( ( x - ax ) * ex + ( y - ay ) * ey ) / l2; fits = Math.abs( ah + ( bh - ah ) * t - h ) < 1.6 && Math.abs( ( x - ax ) * ey - ( y - ay ) * ex ) < 1.6 * Math.sqrt( l2 ); }
				if ( ! fits ) break;
				to ++;

			}

			beds.push( id, ...pts[ from ], ...pts[ to ], Math.round( wide * 10 ), Math.round( shelf * 10 ) );
			from = to;

		}

	} );
	return beds;

}

const CELL = 10, SIZE = 9, FACTS = 10, indexes = new WeakMap(), ALONG = new Float64Array( 512 ), NEAR = 16, SEEN = new Float64Array( 5 * 64 ), OUT = new Float64Array( 64 );
// Which stretches are near each square of the place: the squares' lists one after another, and each stretch's
// facts in m (its start, which way and how far, its height and climb, its shelf's width, one over its length and that squared, half its own width).
function indexOf( beds ) {

	let index = indexes.get( beds );
	if ( index ) return index;
	const count = beds.length / SIZE, facts = new Float64Array( count * FACTS ), street = new Int32Array( count ), box = new Int32Array( count * 4 );
	let c0 = Infinity, r0 = Infinity, c1 = - Infinity, r1 = - Infinity;
	for ( let n = 0; n < count; n ++ ) {

		const i = n * SIZE, ax = beds[ i + 1 ] / 10, ay = beds[ i + 2 ] / 10, bx = beds[ i + 4 ] / 10, by = beds[ i + 5 ] / 10, wide = ( beds[ i + 7 ] + beds[ i + 8 ] ) / 10, reach = wide + REACH, l2 = ( bx - ax ) ** 2 + ( by - ay ) ** 2;
		street[ n ] = beds[ i ];
		facts.set( [ ax, ay, bx - ax, by - ay, beds[ i + 3 ] / 100, ( beds[ i + 6 ] - beds[ i + 3 ] ) / 100, wide, 1 / Math.sqrt( l2 ), 1 / l2, beds[ i + 7 ] / 10 ], n * FACTS );
		box.set( [ Math.floor( ( Math.min( ax, bx ) - reach ) / CELL ), Math.floor( ( Math.max( ax, bx ) + reach ) / CELL ), Math.floor( ( Math.min( ay, by ) - reach ) / CELL ), Math.floor( ( Math.max( ay, by ) + reach ) / CELL ) ], n * 4 );
		c0 = Math.min( c0, box[ n * 4 ] ); c1 = Math.max( c1, box[ n * 4 + 1 ] ); r0 = Math.min( r0, box[ n * 4 + 2 ] ); r1 = Math.max( r1, box[ n * 4 + 3 ] );

	}

	const columns = count ? c1 - c0 + 1 : 0, rows = count ? r1 - r0 + 1 : 0, starts = new Int32Array( columns * rows + 1 );
	// (Only the squares it does come near: a long one across them leaves out most of its box.)
	const each = ( n, visit ) => {

		const f = n * FACTS, reach = facts[ f + 6 ] + REACH + CELL * 0.7072;
		for ( let r = box[ n * 4 + 2 ]; r <= box[ n * 4 + 3 ]; r ++ ) for ( let c = box[ n * 4 ]; c <= box[ n * 4 + 1 ]; c ++ ) {

			const x = ( c + 0.5 ) * CELL - facts[ f ], y = ( r + 0.5 ) * CELL - facts[ f + 1 ], t = Math.max( 0, Math.min( 1, ( x * facts[ f + 2 ] + y * facts[ f + 3 ] ) * facts[ f + 8 ] ) );
			if ( ( x - facts[ f + 2 ] * t ) ** 2 + ( y - facts[ f + 3 ] * t ) ** 2 < reach * reach ) visit( ( r - r0 ) * columns + c - c0 );

		}

	};
	for ( let n = 0; n < count; n ++ ) each( n, k => { starts[ k + 1 ] ++; } );
	for ( let k = 0; k < columns * rows; k ++ ) starts[ k + 1 ] += starts[ k ];
	const list = new Int32Array( starts[ columns * rows ] ), at = starts.slice();
	for ( let n = 0; n < count; n ++ ) each( n, k => { list[ at[ k ] ++ ] = n; } );
	// Where one street ends on another: the stretches of both within a junction's reach, each with up to two such spots (1 and up).
	const meets = new Int32Array( count * 2 ), spots = [], ofSpot = [];
	const joinAt = ( x, y, own ) => {

		const k = ( Math.floor( y / CELL ) - r0 ) * columns + Math.floor( x / CELL ) - c0;
		const off = n => { const f = n * FACTS, dx = x - facts[ f ], dy = y - facts[ f + 1 ], t = Math.max( 0, Math.min( 1, ( dx * facts[ f + 2 ] + dy * facts[ f + 3 ] ) * facts[ f + 8 ] ) ); return Math.hypot( dx - facts[ f + 2 ] * t, dy - facts[ f + 3 ] * t ); };
		const with_ = new Set();
		for ( let i = starts[ k ]; i < starts[ k + 1 ]; i ++ ) if ( street[ list[ i ] ] !== own && off( list[ i ] ) < 0.3 ) with_.add( street[ list[ i ] ] );
		if ( ! with_.size || spots.some( ( v, i ) => i % 2 === 0 && Math.hypot( v - x, spots[ i + 1 ] - y ) < 0.3 ) ) return;
		with_.add( own );
		spots.push( x, y );
		ofSpot.push( with_ );
		const id = spots.length / 2, seen = new Set();
		for ( let dr = - 2; dr <= 2; dr ++ ) for ( let dc = - 2; dc <= 2; dc ++ ) {

			const c = Math.floor( x / CELL ) - c0 + dc, r = Math.floor( y / CELL ) - r0 + dr;
			if ( c < 0 || r < 0 || c >= columns || r >= rows ) continue;
			for ( let i = starts[ r * columns + c ]; i < starts[ r * columns + c + 1 ]; i ++ ) {

				const n = list[ i ];
				if ( seen.has( n ) || ! with_.has( street[ n ] ) || off( n ) > NEAR + 6 ) continue;
				seen.add( n );
				if ( ! meets[ n * 2 ] ) meets[ n * 2 ] = id; else if ( ! meets[ n * 2 + 1 ] ) meets[ n * 2 + 1 ] = id;

			}

		}

	};
	for ( let n = 0; n < count; n ++ ) {

		const f = n * FACTS;
		if ( street[ n - 1 ] !== street[ n ] ) joinAt( facts[ f ], facts[ f + 1 ], street[ n ] );
		if ( street[ n + 1 ] !== street[ n ] ) joinAt( facts[ f ] + facts[ f + 2 ], facts[ f + 1 ] + facts[ f + 3 ], street[ n ] );

	}

	indexes.set( beds, index = { facts, street, starts, list, c0, r0, columns, rows, meets, spots, ofSpot } );
	return index;

}

/** How high it is at ( x, y ) (m), where the land's at `land`: on a street with heights of its own, that; beside one, the bank it stands on. */
export function bedHeight( beds, x, y, land ) {

	const { facts, street, starts, list, c0, r0, columns, rows, meets, spots } = indexOf( beds );
	const c = Math.floor( x / CELL ) - c0, r = Math.floor( y / CELL ) - r0;
	if ( c < 0 || r < 0 || c >= columns || r >= rows ) return land;
	const end = starts[ r * columns + c + 1 ];
	let past = Infinity, seen = 0, first = 0, under = 0;
	for ( let k = starts[ r * columns + c ]; k < end; ) {

		// (Each street by the nearest of its stretches. Inside a bend two are as near as each other and not as high, so
		// there it goes over from one to the other little by little: the further out from the middle, the longer that takes.)
		const from = k, id = street[ list[ k ] ], wide = facts[ list[ k ] * FACTS + 6 ];
		let least = Infinity, best = 0, by = 0;
		for ( ; k < end && street[ list[ k ] ] === id && k - from < 256; k ++ ) {

			const f = list[ k ] * FACTS, dx = x - facts[ f ], dy = y - facts[ f + 1 ], ex = facts[ f + 2 ], ey = facts[ f + 3 ], along = ( dx * ex + dy * ey ) * facts[ f + 8 ], t = along < 0 ? 0 : along > 1 ? 1 : along;
			const ox = dx - ex * t, oy = dy - ey * t, d = ox * ox + oy * oy;
			ALONG[ ( k - from ) * 2 ] = along;
			ALONG[ ( k - from ) * 2 + 1 ] = d;
			if ( d < least ) { least = d; best = list[ k ]; by = along; }

		}

		if ( seen === 64 || least >= ( wide + REACH ) * ( wide + REACH ) ) continue;
		least = Math.sqrt( least );
		const over = 0.35 * least + 1e-3, most = ( least + over ) * ( least + over );
		let high = 0, whole = 0;
		for ( let n = from; n < k; n ++ ) {

			const d = ALONG[ ( n - from ) * 2 + 1 ];
			if ( d >= most ) continue;
			// (On past its ends as steep as it is, so that a straight road's stretches agree.)
			const f = list[ n ] * FACTS, w = 1 - ( Math.sqrt( d ) - least ) / over, on = least * facts[ f + 7 ], t = Math.max( - on, Math.min( 1 + on, ALONG[ ( n - from ) * 2 ] ) );
			high += ( facts[ f + 4 ] + facts[ f + 5 ] * t ) * w;
			whole += w;

		}

		high /= whole;
		const half = facts[ list[ from ] * FACTS + 9 ], m = seen ++ * 5;
		SEEN[ m ] = high;
		SEEN[ m + 1 ] = least;
		SEEN[ m + 2 ] = half;
		SEEN[ m + 3 ] = wide;
		SEEN[ m + 4 ] = best;
		if ( least - half < SEEN[ first * 5 + 1 ] - SEEN[ first * 5 + 2 ] ) first = seen - 1;
		if ( least - wide < past ) past = least - wide;
		// (How far off it is, its sidewalk half its own and its roadway all; and on past its end is off it: a street that ends at
		// a bridge doesn't go on under that.)
		const own = 0.6 * ( wide - half ) + 3 * Math.max( 0, Math.min( 1, 2 * ( half - least ) + 1 ) );
		OUT[ seen - 1 ] = Math.max( least - half - own, ( by < 0 && street[ best - 1 ] !== id ? - by : by > 1 && street[ best + 1 ] !== id ? by - 1 : - Infinity ) / facts[ best * FACTS + 7 ] );
		if ( OUT[ seen - 1 ] < OUT[ under ] ) under = seen - 1;

	}

	if ( ! seen ) return land;
	if ( seen === 1 ) return past < 0 ? SEEN[ 0 ] : Math.max( land, SEEN[ 0 ] - past * BANK );
	// (A lane or a driveway that meets a street with a sidewalk crosses that as it lies, uphill or down, and is level across
	// only from a few metres on: up a steep street its mouth stood out over the sidewalk on one side, and was dug into it on the other.)
	for ( let m = 0; m < seen * 5; m += 5 ) {

		const a = meets[ SEEN[ m + 4 ] * 2 ], b = meets[ SEEN[ m + 4 ] * 2 + 1 ];
		if ( ! a || SEEN[ m + 3 ] - SEEN[ m + 2 ] > 0.5 ) continue;
		let theirs = 0, share = 0, most = 0;
		for ( let n = 0; n < seen * 5; n += 5 ) {

			const shelf = SEEN[ n + 3 ] - SEEN[ n + 2 ], c = meets[ SEEN[ n + 4 ] * 2 ], d = meets[ SEEN[ n + 4 ] * 2 + 1 ];
			if ( shelf < 0.5 || ! c || ! ( c === a || c === b || d === a || d && d === b ) ) continue;
			const t = Math.max( 0, Math.min( 1, ( SEEN[ n + 1 ] - SEEN[ n + 3 ] ) / MOUTH ) );
			const by = 1 - t * t * ( 3 - 2 * t );
			theirs += SEEN[ n ] * by;
			share += by;
			if ( by > most ) most = by;

		}

		if ( share ) SEEN[ m ] += ( theirs / share - SEEN[ m ] ) * most;

	}

	// (Where streets meet, a corner's as high as each at that one's edge, and between them by how near each is: ended at its
	// own shelf's edge, one uphill had a step there of a metre and more. On a street, the others by it hardly count,
	// least of all a narrow one with no sidewalk: along the top of a wall, it would lift the edge of the street below.
	// But by the junction where the two do meet they go over into each other little by little: across a corner of two steep
	// ones it was a step of a metre in the roadway.)
	// (Between two with a wall between them it stands a metre nearer the upper one's: clear of the edge of the lower.)
	const top = under;
	if ( OUT[ top ] > - 2.5 ) for ( let m = 0; m < seen; m ++ ) if ( SEEN[ m * 5 ] < SEEN[ top * 5 ] - 3 && OUT[ m ] < OUT[ top ] + 1 && ( under === top || OUT[ m ] < OUT[ under ] ) ) under = m;
	if ( Math.abs( SEEN[ first * 5 ] - SEEN[ under * 5 ] ) > 3 ) first = under;
	const on = SEEN[ first * 5 + 4 ] * 2, spotA = meets[ on ], spotB = meets[ on + 1 ];
	const sharpBy = spot => {

		const dx = spots[ spot * 2 - 2 ] - x, dy = spots[ spot * 2 - 1 ] - y;
		return 10 - 9.6 * Math.max( 0, Math.min( 1, 2 - 2 * Math.sqrt( dx * dx + dy * dy ) / NEAR ) );

	};
	const sharpA = spotA ? sharpBy( spotA ) : 10, sharpB = spotB ? sharpBy( spotB ) : 10, soft = sharpA < 10 || sharpB < 10;
	const beyond = Math.max( 0, OUT[ under ] - ( under === top ? 0 : 1 ) );
	let sum = 0, weight = 0;
	for ( let m = 0; m < seen * 5; m += 5 ) {

		const least = SEEN[ m + 1 ], half = SEEN[ m + 2 ], wide = SEEN[ m + 3 ], e = least - half, q = Math.max( 0, 1 - least / wide ), edge = 1 - half / wide, fade = 1 - e / ( wide - half + REACH );
		let sharp = 10;
		if ( soft && e > 0 ) {

			const a = meets[ SEEN[ m + 4 ] * 2 ], b = meets[ SEEN[ m + 4 ] * 2 + 1 ];
			if ( spotA && ( a === spotA || b === spotA ) ) sharp = sharpA;
			if ( spotB && ( a === spotB || b === spotB ) && sharpB < sharp ) sharp = sharpB;

		}

		let w = Math.max( q * q * q * q, e > 0 ? ( edge * edge * edge * edge + 1e-6 ) * fade * fade / ( ( 1 + sharp * e ) * ( 1 + sharp * e ) ) : 1e-6 );
		// (One it doesn't meet, metres over it or under it, stands on a wall: the wall's between them, a metre clear of either.)
		const off = OUT[ m / 5 ];
		if ( m !== under * 5 && sharp === 10 ) w *= 1 - ( 1 - ( off > 0 && beyond ? Math.min( 1, Math.max( 0, beyond - Math.min( 1, off / 2 ) ) / off ) : 0 ) ) * Math.max( 0, Math.min( 1, ( Math.abs( SEEN[ m ] - SEEN[ under * 5 ] ) - 1 ) / 2 ) );
		sum += SEEN[ m ] * w;
		weight += w;

	}

	const high = sum / weight;
	return past < 0 ? high : Math.max( land, high - past * BANK );

}

/** How near ( x, y ) is to where a street and another, both with heights of their own, meet: 1 by it, 0 from NEAR m off. There a street isn't level across: it's as high as bedHeight has it, on its way into the other's slope. */
export function meetingAt( beds, x, y, street ) {

	const index = indexOf( beds );
	if ( ! index.about ) {

		index.about = new Map();
		for ( let i = 0; i < index.spots.length; i += 2 ) for ( let c = - 1; c <= 1; c ++ ) for ( let r = - 1; r <= 1; r ++ ) {

			const key = ( Math.floor( index.spots[ i ] / NEAR ) + c ) * 65536 + Math.floor( index.spots[ i + 1 ] / NEAR ) + r;
			if ( ! index.about.has( key ) ) index.about.set( key, [] );
			index.about.get( key ).push( i );

		}

	}

	const list = index.about.get( Math.floor( x / NEAR ) * 65536 + Math.floor( y / NEAR ) );
	let most = 0;
	if ( list ) for ( const i of list ) if ( index.ofSpot[ i / 2 ].has( street ) ) most = Math.max( most, Math.min( 1, 2 - 2 * Math.hypot( index.spots[ i ] - x, index.spots[ i + 1 ] - y ) / NEAR ) );
	return most;

}

/** The streets with heights of their own: how far (m) past its edge each is level. */
export function shelvesOf( beds ) {

	const shelves = new Map();
	for ( let i = 0; i < beds.length; i += SIZE ) shelves.set( beds[ i ], beds[ i + 8 ] / 10 );
	return shelves;

}
