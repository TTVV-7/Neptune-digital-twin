// How high each ordinary street runs: a road is built smooth, but the open height map under it isn't.
// On a hillside its few metres' error either way reads as steps and humps along the middle of a road,
// worst where the road's drawn a little off its own shelf. So the streets are taken as one net (they
// share their points at junctions) and their heights are evened out along it, further the rougher they
// are: a flat town's streets hardly move, a mountain road loses its jolts and keeps its climb.
// place.js brings the ground to what comes out (grade). Where that, a height every 10 m, still can't follow
// a road, the road keeps its own heights (bedsOf, city.ground.beds) with the land drawn under it, and build.js's
// groundHeight answers with them, so what's laid, painted, stood or driven on the road is all at one height.

const STEP = 5;		// m between the points a height's worked out at
const PASSES = 90;	// each evens over about 3.5 m more: all of them, over some 35 m either way
const MOST = 12;		// m a road's moved from its ground at most
const TIE = 2.5;	// m: how near another street a dead end counts as on it
const EASY = 1.2, ROUGH = 5;	// m/s2 up and down at 20 m/s: smooth enough as it is, and wanting all of it

/**
 * @param roads [ { id, line: [ [ x, y ], ... ] (m), held (its ends stay where they are) } ]
 * @param ground( x, y ) the land's height
 * @param half half the square's side (m): what's by its edge keeps its height, so that the next square's road meets it
 * @returns Map of id -> how high it is, `d` m along
 */
export function roadProfiles( roads, ground, half ) {

	const nodes = new Map(), xs = [], ys = [], raw = [], fixed = [], links = [], runs = [];
	const add = ( x, y ) => { xs.push( x ); ys.push( y ); raw.push( ground( x, y ) ); fixed.push( Math.abs( x ) > half - 12 || Math.abs( y ) > half - 12 ); links.push( [] ); return xs.length - 1; };
	const shared = ( x, y ) => { const key = `${ Math.round( x * 10 ) },${ Math.round( y * 10 ) }`; if ( ! nodes.has( key ) ) nodes.set( key, add( x, y ) ); return nodes.get( key ); };
	// The points where streets meet or end; between them, points evenly spaced (the map's own corners come as they like,
	// and uneven ones even out unevenly).
	const uses = new Map(), keyOf = ( [ x, y ] ) => `${ Math.round( x * 10 ) },${ Math.round( y * 10 ) }`;
	for ( const { line } of roads ) line.forEach( ( p, i ) => uses.set( keyOf( p ), ( uses.get( keyOf( p ) ) ?? 0 ) + ( i && i < line.length - 1 ? 1 : 2 ) ) );
	for ( const { id, line } of roads ) {

		const at = [ shared( ...line[ 0 ] ) ], along = [ 0 ];
		let far = 0, from = 0;
		for ( let i = 1; i < line.length; i ++ ) {

			far += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] );
			if ( uses.get( keyOf( line[ i ] ) ) < 2 ) continue;
			const start = along[ along.length - 1 ], n = Math.max( 1, Math.round( ( far - start ) / STEP ) );
			let d = start, k = 1;
			for ( let j = from + 1; j <= i; j ++ ) {

				const [ ax, ay ] = line[ j - 1 ], [ bx, by ] = line[ j ], long = Math.hypot( bx - ax, by - ay );
				for ( ; k < n && start + ( far - start ) * k / n <= d + long; k ++ ) { const t = ( start + ( far - start ) * k / n - d ) / ( long || 1 ); at.push( add( ax + ( bx - ax ) * t, ay + ( by - ay ) * t ) ); along.push( start + ( far - start ) * k / n ); }
				d += long;

			}

			at.push( shared( ...line[ i ] ) );
			along.push( far );
			from = i;

		}

		for ( let i = 1; i < at.length; i ++ ) if ( at[ i ] !== at[ i - 1 ] ) { const gap = Math.max( 0.5, along[ i ] - along[ i - 1 ] ); links[ at[ i ] ].push( at[ i - 1 ], gap ); links[ at[ i - 1 ] ].push( at[ i ], gap ); }
		runs.push( { id, at, along } );

	}

	// A dead end stays as it is: it may be where a bridge or a tunnel begins. But one that stops on another street, where
	// the map has no shared point, is as high as that is there.
	const count = xs.length, tied = [], cells = new Map(), cellOf = ( x, y ) => Math.floor( x / 10 ) * 65536 + Math.floor( y / 10 );
	runs.forEach( ( { at }, run ) => { for ( let i = 1; i < at.length; i ++ ) { const key = cellOf( ( xs[ at[ i ] ] + xs[ at[ i - 1 ] ] ) / 2, ( ys[ at[ i ] ] + ys[ at[ i - 1 ] ] ) / 2 ); if ( ! cells.has( key ) ) cells.set( key, [] ); cells.get( key ).push( run, at[ i - 1 ], at[ i ] ); } } );
	runs.forEach( ( { at }, run ) => {

		for ( const i of [ at[ 0 ], at[ at.length - 1 ] ] ) {

			if ( links[ i ].length > 2 || fixed[ i ] ) continue;
			fixed[ i ] = true;
			let least = TIE, by = null;
			for ( let dx = - 10; dx <= 10; dx += 10 ) for ( let dy = - 10; dy <= 10; dy += 10 ) {

				const list = cells.get( cellOf( xs[ i ] + dx, ys[ i ] + dy ) ) ?? [];
				for ( let k = 0; k < list.length; k += 3 ) {

					const [ other, a, b ] = [ list[ k ], list[ k + 1 ], list[ k + 2 ] ];
					if ( other === run || a === i || b === i ) continue;
					const ex = xs[ b ] - xs[ a ], ey = ys[ b ] - ys[ a ], t = Math.max( 0, Math.min( 1, ( ( xs[ i ] - xs[ a ] ) * ex + ( ys[ i ] - ys[ a ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ), d = Math.hypot( xs[ a ] + ex * t - xs[ i ], ys[ a ] + ey * t - ys[ i ] );
					if ( d < least ) { least = d; by = [ i, a, b, t ]; }

				}

			}

			if ( by ) tied.push( by );

		}

	} );

	// How much each spot wants evening: how its height bends, the worst of what's near it along the road.
	const bend = new Float64Array( count );
	for ( const { at, along } of runs ) for ( let i = 1; i + 1 < at.length; i ++ ) {

		const p = along[ i ] - along[ i - 1 ] || 0.5, q = along[ i + 1 ] - along[ i ] || 0.5;
		bend[ at[ i ] ] = Math.max( bend[ at[ i ] ], Math.abs( ( raw[ at[ i + 1 ] ] - raw[ at[ i ] ] ) / q - ( raw[ at[ i ] ] - raw[ at[ i - 1 ] ] ) / p ) / Math.max( 5, ( p + q ) / 2 ) * 400 );

	}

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
			next[ i ] = Math.max( raw[ i ] - MOST, Math.min( raw[ i ] + MOST, level[ i ] + ( sum / weight - level[ i ] ) * share ) );

		}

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

// A spot's triangle in the land as it's drawn (build.js's landHeight): its three points and how much of each.
function cornersAt( { columns, rows, spacing, half }, x, y ) {

	const c = ( x + half ) / spacing, r = ( half - y ) / spacing;
	if ( c < 0 || r < 0 || c >= columns - 1 || r >= rows - 1 ) return null;
	const c0 = Math.floor( c ), r0 = Math.floor( r ), fc = c - c0, fr = r - r0, i = r0 * columns + c0;
	return fc + fr <= 1 ? [ i, i + 1, i + columns, 1 - fc - fr, fc, fr ] : [ i + columns + 1, i + columns, i + 1, fc + fr - 1, 1 - fc, 1 - fr ];

}

const SAMPLE = 2.5;		// m along a road between the spots looked at
const OFF = 0.1;		// m the land may be off a road before the road keeps heights of its own
export const BANK = 0.9;	// m down to the metre out: how such a road's side falls to the land
const SHOULDER = 0.3, REACH = 6;	// m past its edge that are level with it, where it has no sidewalk, and how far out its bank can go

/**
 * The land under the streets, a height every 10 m, brought to them as near as it goes (its points round each
 * moved little by little till the land drawn between them lies along the road and level across it), and the
 * streets it still can't follow, each a few stretches with their own heights, the land lowered under them.
 * @param streets [ { id, line (m), wide (half its width), shelf (m past its edge that's level with it: a sidewalk's), profile( d ) } ]
 * @param grid { heights (changed), columns, rows, spacing, half, still( i ) (a point not to be moved) }
 * @returns those, flat: [ street, x, y (dm), height (cm), x, y, height, half its width, its shelf (dm), ... ]
 */
export function bedsOf( streets, { heights, still, ...grid } ) {

	const { columns, rows } = grid, edge = i => i % columns === 0 || i % columns === columns - 1 || i < columns || i >= columns * ( rows - 1 );
	const spots = streets.map( ( { line, wide, shelf = SHOULDER, profile } ) => {

		// (Its middle, its edges and between, close enough that no point of the land comes up through it unseen.)
		const at = [], out = wide + shelf + 0.1, across = Math.ceil( out / 2.5 ) * 2, offs = Array.from( { length: across + 1 }, ( _, i ) => out * ( 2 * i / across - 1 ) );
		let far = 0;
		for ( let k = 1; k < line.length; k ++ ) {

			const [ ax, ay ] = line[ k - 1 ], [ bx, by ] = line[ k ], long = Math.hypot( bx - ax, by - ay ), n = Math.max( 1, Math.round( long / SAMPLE ) );
			if ( long < 0.05 ) continue;
			for ( let s = 0; s <= n; s ++ ) for ( const o of offs ) {

				const t = s / n, three = cornersAt( grid, ax + ( bx - ax ) * t - ( by - ay ) / long * o, ay + ( by - ay ) * t + ( bx - ax ) / long * o );
				if ( three ) at.push( [ ...three, profile( far + long * t ) ] );

			}

			far += long;

		}

		return at;

	} );
	const fixed = i => still( i ) || edge( i ), land = ( [ a, b, d, u, v, w ] ) => heights[ a ] * u + heights[ b ] * v + heights[ d ] * w;
	const move = ( [ a, b, d, u, v, w ], by ) => {

		const p = fixed( a ) ? 0 : u, q = fixed( b ) ? 0 : v, r = fixed( d ) ? 0 : w, all = p * p + q * q + r * r;
		if ( all < 0.02 ) return;
		heights[ a ] += by * p / all;
		heights[ b ] += by * q / all;
		heights[ d ] += by * r / all;

	};
	const all = spots.flat();
	// (Back and forth, so that neither end of a road has the last word.)
	for ( let pass = 0; pass < 16; pass ++ ) for ( let k = 0; k < all.length; k ++ ) { const one = all[ pass & 1 ? all.length - 1 - k : k ]; move( one, ( one[ 6 ] - land( one ) ) * 0.4 ); }
	// (Lowering the land under one may take it from under the next, which then needs heights of its own too.)
	const own = streets.map( () => false );
	for ( let round = 0; round < 6; round ++ ) {

		let more = false;
		spots.forEach( ( list, k ) => { if ( ! own[ k ] && list.some( one => Math.abs( one[ 6 ] - land( one ) ) > OFF ) ) own[ k ] = more = true; } );
		if ( ! more ) break;
		const under = spots.filter( ( _, k ) => own[ k ] ).flat();
		for ( let pass = 0; pass < 24; pass ++ ) {

			let left = 0;
			for ( const one of under ) { const over = land( one ) - one[ 6 ]; if ( over > 0.02 ) { move( one, - over ); left ++; } }
			if ( ! left ) break;

		}

	}

	const beds = [];
	streets.forEach( ( { id, line, wide, shelf = SHOULDER, profile }, k ) => {

		if ( ! own[ k ] ) return;
		let far = 0, last = null;
		const put = ( x, y, d ) => { const next = [ Math.round( x * 10 ), Math.round( y * 10 ), Math.round( profile( d ) * 100 ) ]; if ( last && ( last[ 0 ] !== next[ 0 ] || last[ 1 ] !== next[ 1 ] ) ) beds.push( id, ...last, ...next, Math.round( wide * 10 ), Math.round( shelf * 10 ) ); last = next; };
		line.forEach( ( [ x, y ], i ) => {

			if ( i ) {

				const [ ax, ay ] = line[ i - 1 ], long = Math.hypot( x - ax, y - ay ), n = Math.ceil( long / STEP );
				for ( let s = 1; s < n; s ++ ) put( ax + ( x - ax ) * s / n, ay + ( y - ay ) * s / n, far + long * s / n );
				far += long;

			}

			put( x, y, far );

		} );

	} );
	return beds;

}

const CELL = 16, SIZE = 9, indexes = new WeakMap(), ALONG = [];
// Which stretches are near each square of the place.
function indexOf( beds ) {

	let map = indexes.get( beds );
	if ( map ) return map;
	indexes.set( beds, map = new Map() );
	for ( let i = 0; i < beds.length; i += SIZE ) {

		const reach = ( beds[ i + 7 ] + beds[ i + 8 ] ) / 10 + REACH, x0 = Math.min( beds[ i + 1 ], beds[ i + 4 ] ) / 10 - reach, x1 = Math.max( beds[ i + 1 ], beds[ i + 4 ] ) / 10 + reach, y0 = Math.min( beds[ i + 2 ], beds[ i + 5 ] ) / 10 - reach, y1 = Math.max( beds[ i + 2 ], beds[ i + 5 ] ) / 10 + reach;
		for ( let c = Math.floor( x0 / CELL ); c <= Math.floor( x1 / CELL ); c ++ ) for ( let r = Math.floor( y0 / CELL ); r <= Math.floor( y1 / CELL ); r ++ ) { const key = c * 65536 + r; if ( ! map.has( key ) ) map.set( key, [] ); map.get( key ).push( i ); }

	}

	return map;

}

/** How high it is at ( x, y ) (m), where the land's at `land`: on a street with heights of its own, that; beside one, the bank it stands on. */
export function bedHeight( beds, x, y, land ) {

	const near = indexOf( beds ).get( Math.floor( x / CELL ) * 65536 + Math.floor( y / CELL ) );
	if ( ! near ) return land;
	let sum = 0, weight = 0, bank = land;
	for ( let k = 0; k < near.length; ) {

		// (Each street by the nearest of its stretches. Inside a bend two are as near as each other and not as high, so
		// there it goes over from one to the other little by little: the further out from the middle, the longer that takes.)
		const street = beds[ near[ k ] ], from = k;
		let least = Infinity;
		for ( ; k < near.length && beds[ near[ k ] ] === street; k ++ ) {

			const i = near[ k ], ax = beds[ i + 1 ] / 10, ay = beds[ i + 2 ] / 10, ex = beds[ i + 4 ] / 10 - ax, ey = beds[ i + 5 ] / 10 - ay, along = ( ( x - ax ) * ex + ( y - ay ) * ey ) / ( ex * ex + ey * ey ), t = Math.max( 0, Math.min( 1, along ) );
			const d = ALONG[ ( k - from ) * 2 + 1 ] = Math.sqrt( ( x - ax - ex * t ) ** 2 + ( y - ay - ey * t ) ** 2 );
			ALONG[ ( k - from ) * 2 ] = along;
			if ( d < least ) least = d;

		}

		const i0 = near[ from ], wide = ( beds[ i0 + 7 ] + beds[ i0 + 8 ] ) / 10, d = least;
		if ( d >= wide + REACH ) continue;
		let high = 0, whole = 0;
		for ( let n = from; n < k; n ++ ) {

			const w = 1 - ( ALONG[ ( n - from ) * 2 + 1 ] - least ) / ( 0.35 * least + 1e-3 );
			if ( w <= 0 ) continue;
			// (On past its ends as steep as it is, so that a straight road's stretches agree.)
			const i = near[ n ], past = least / Math.hypot( beds[ i + 4 ] - beds[ i + 1 ], beds[ i + 5 ] - beds[ i + 2 ] ) * 10, t = Math.max( - past, Math.min( 1 + past, ALONG[ ( n - from ) * 2 ] ) );
			high += ( beds[ i + 3 ] + ( beds[ i + 6 ] - beds[ i + 3 ] ) * t ) / 100 * w;
			whole += w;

		}

		high /= whole;
		if ( d < wide ) { const w = ( 1 - d / wide ) ** 4 + 1e-6; sum += high * w; weight += w; }
		else bank = Math.max( bank, high - ( d - wide ) * BANK );

	}

	return weight ? sum / weight : bank;

}

/** The streets with heights of their own: how far (m) past its edge each is level. */
export function shelvesOf( beds ) {

	const shelves = new Map();
	for ( let i = 0; i < beds.length; i += SIZE ) shelves.set( beds[ i ], beds[ i + 8 ] / 10 );
	return shelves;

}
