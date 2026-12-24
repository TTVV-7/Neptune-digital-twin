// The parks up on an old railway's viaduct: where each runs, how wide and how high it is, and what's planted where on it.
// place.js takes the map's own few footways and low blocks of it away and puts this in the city's record; sky-park-parts.js draws
// it, and it's driven and walked on like any bridge. Plain JS, in metres (d along it, s to its right), tested in node
// (scripts/test-city-sky-parks.mjs).
//
// `from`: a spot ( lat, lon ); each line's `spine`: from its start, how far east and north of that, half its width, and how far to the
// right of its middle the walk runs, all in dm (from the map's outline of the park, © OpenStreetMap contributors); `level`: how high
// its walk is over the sea at some places along it ( d, m ); `zones`: what it's like as far as so many metres along; `stairs`: where
// one goes down, which side of it and which way; `slots`: where a building it runs through stands either side with nothing over it; `stop`: nobody stands about past there.
// `terrace`: one that's no viaduct but a walk over a highway, with gardens behind it (terrace.js).
import { bankUp, gardenAt, gateAt, lampsOf, LAMP, sinkDecks, treesOf } from './terrace.js';

const R = 6371008.8, DEGREE = Math.PI / 180;
export const STEP = 3;	// m between its points

export const SKY_PARKS = [ {
	id: 'high-line', name: /^(the )?high line$|^spur$/i, from: [ 40.7468, - 74.0052 ],
	lines: [ {
		// From Gansevoort Street up to 34th, through the Standard's legs and Chelsea Market, over 10th Avenue at 17th Street, round the
		// rail yards and down to the street: photos of each stretch.
		spine: [ - 2560, - 8148, 75, 35, - 2553, - 8046, 75, 17, - 2544, - 7895, 75, - 45, - 2541, - 7845, 75, - 46, - 2535, - 7745, 75, - 21, - 2519, - 7492, 75, - 24, - 2511, - 7340, 75, 8, - 2501, - 7240, 76, 19, - 2485, - 7142, 84, 15, - 2443, - 6947, 91, - 20, - 2417, - 6801, 91, - 21, - 2350, - 6409, 90, 8, - 2272, - 5968, 89, 10, - 2247, - 5822, 89, 38, - 2230, - 5725, 88, 47, - 2214, - 5629, 88, 45, - 2205, - 5580, 88, 39, - 2193, - 5484, 85, 10, - 2187, - 5435, 85, 12, - 2176, - 5337, 82, 41, - 2171, - 5288, 80, 40, - 2165, - 5240, 80, 27, - 2145, - 5094, 80, - 23, - 2109, - 4903, 84, - 22, - 2054, - 4768, 76, - 16, - 1891, - 4469, 76, - 17, - 1873, - 4424, 76, - 12, - 1860, - 4375, 101, - 7, - 1841, - 4330, 101, - 5, - 1812, - 4289, 101, - 9, - 1779, - 4252, 79, - 15, - 1750, - 4211, 79, - 21, - 1651, - 4039, 78, - 30, - 1626, - 3996, 78, - 25, - 1579, - 3908, 78, 15, - 1558, - 3864, 119, 35, - 1516, - 3770, 122, 57, - 1492, - 3724, 119, 57, - 1465, - 3678, 74, 48, - 1451, - 3628, 74, 35, - 1432, - 3469, 72, 13, - 1435, - 3418, 72, 8, - 1461, - 3264, 82, - 19, - 1456, - 3212, 82, - 26, - 1459, - 3160, 82, - 26, - 1473, - 3110, 45, - 19, - 1483, - 3060, 45, - 11, - 1511, - 2807, 58, 28, - 1525, - 2706, 60, 29, - 1525, - 2654, 60, 23, - 1525, - 2603, 69, 18, - 1522, - 2553, 64, 14, - 1508, - 2452, 64, 6, - 1481, - 2356, 60, 3, - 1450, - 2261, 52, 14, - 1406, - 2172, 52, 11, - 1359, - 2084, 52, - 10, - 1311, - 1994, 51, - 19, - 1118, - 1631, 50, 15, - 1059, - 1488, 52, 16, - 1004, - 1347, 52, - 12, - 939, - 1213, 45, - 15, - 363, - 169, 48, - 16, - 240, 47, 52, 14, - 168, 179, 52, 18, - 72, 355, 52, 5, - 13, 494, 70, - 5, 58, 628, 72, - 24, 106, 716, 72, - 26, 130, 760, 72, - 21, 202, 893, 75, 31, 225, 937, 75, 37, 370, 1202, 75, 40, 443, 1335, 78, 32, 472, 1375, 76, 24, 505, 1414, 55, 16, 535, 1455, 55, 13, 632, 1631, 55, 21, 705, 1763, 55, 18, 826, 1985, 55, - 24, 875, 2073, 55, - 18, 947, 2205, 55, 14, 1020, 2338, 56, 20, 1214, 2689, 58, 20, 1285, 2822, 58, 5, 1357, 2952, 58, - 20, 1477, 3169, 59, - 36, 1524, 3257, 60, - 30, 1572, 3344, 60, - 3, 1595, 3389, 59, - 1, 1635, 3479, 49, - 22, 1656, 3524, 46, - 22, 1703, 3612, 46, - 13, 1797, 3787, 45, - 23, 2058, 4266, 45, - 23, 2575, 5222, 48, - 11, 2641, 5357, 51, - 4, 2711, 5546, 58, 3, 2724, 5596, 58, 3, 2738, 5698, 54, 6, 2741, 5802, 52, 10, 2737, 5906, 51, 10, 2727, 6009, 50, 7, 2716, 6061, 50, 5, 2649, 6264, 55, - 4, 2576, 6408, 62, - 11, 2566, 6462, 66, - 22, 2567, 6521, 112, - 32, 2549, 6569, 112, - 34, 2508, 6607, 112, - 26, 2381, 6708, 75, 2, 2157, 6836, 75, 9, 2117, 6866, 75, 15, 2079, 6901, 50, 19, 2038, 6931, 50, 20, 1951, 6980, 50, 15, 1775, 7078, 50, - 22, 1687, 7126, 52, - 29, 1291, 7346, 52, - 3, 1072, 7468, 52, - 3, 852, 7590, 52, - 30, 632, 7712, 52, - 20, - 70, 8101, 51, - 27, - 285, 8237, 66, - 18, - 326, 8268, 66, - 18, - 358, 8306, 66, - 20, - 382, 8351, 50, - 24, - 462, 8479, 52, - 30, - 528, 8613, 54, - 31, - 561, 8707, 55, - 31, - 591, 8860, 52, - 33, - 600, 8966, 50, - 31, - 576, 9178, 50, - 30, - 565, 9230, 51, - 31, - 533, 9331, 51, - 29, - 497, 9430, 50, - 23, - 450, 9522, 50, - 19, - 16, 10309, 45, - 19, 40, 10394, 41, - 15, 113, 10461, 38, - 15, 229, 10553, 36, - 16, 358, 10625, 32, - 13, 452, 10664, 35, - 14, 604, 10700, 35, - 14, 708, 10712, 36, - 15, 865, 10707, 38, - 13, 971, 10698, 38, - 11 ],
		level: [ [ 0, 11.8 ], [ 1100, 12 ], [ 1500, 12.7 ], [ 1755, 13.8 ], [ 1960, 12 ], [ 2070, 11.4 ], [ 2274, null ] ],
		stop: 2060,
		zones: [ [ 12, 'plaza' ], [ 100, 'wood' ], [ 228, 'grass' ], [ 264, 'plaza' ], [ 284, 'grass' ], [ 370, 'sun' ], [ 446, 'hall' ], [ 480, 'plaza' ], [ 500, 'grass' ], [ 530, 'steps' ], [ 770, 'grass' ], [ 924, 'wood' ], [ 1014, 'lawn' ], [ 1175, 'wood' ], [ 1250, 'fly' ], [ 1262, 'plaza' ], [ 1490, 'flowers' ], [ 1584, 'long' ], [ 1660, 'plaza' ], [ 1748, 'grove' ], [ 1800, 'plaza' ], [ 2400, 'wild' ] ],
		stairs: [ [ 34, 1, 1 ], [ 268, 1, 1 ], [ 455, 1, 1 ], [ 616, 1, 1 ], [ 762, 1, - 1 ], [ 1022, 1, 1 ], [ 1258, - 1, 1 ], [ 1402, - 1, 1 ], [ 1552, 1, - 1 ], [ 1775, - 1, 1 ] ],
		slots: [ [ 720, 765 ] ],
	}, {
		// The Spur, over 10th Avenue at 30th Street.
		spine: [ 2356, 6726, 75, - 3, 2399, 6697, 89, - 1, 2439, 6664, 89, 4, 2513, 6586, 120, 17, 2554, 6551, 120, 9, 2604, 6543, 120, - 10, 2663, 6557, 50, - 25, 2716, 6551, 50, - 30, 2801, 6488, 50, - 36, 2846, 6461, 78, - 39, 2889, 6431, 78, - 39, 2935, 6406, 50, - 35, 2987, 6394, 48, - 30, 3036, 6375, 48, - 28, 3173, 6297, 49, - 30, 3216, 6267, 49, - 35, 3255, 6233, 68, - 41, 3341, 6174, 80, - 47, 3378, 6138, 81, - 47, 3434, 6054, 106, - 47, 3456, 6008, 106, - 47, 3512, 5926, 115, - 47, 3537, 5884, 132, - 47, 3565, 5847, 132, - 47, 3608, 5825, 132, - 47, 3667, 5828, 132, - 47 ],
		level: [ [ 0, 13.1 ], [ 170, 13.1 ] ],
		zones: [ [ 34, 'plaza' ], [ 128, 'wood' ], [ 170, 'plaza' ] ],
	} ],
}, {
	id: 'brooklyn-promenade', name: /^(the )?(brooklyn heights )?(promenade|esplanade)$/i, from: [ 40.6965, - 73.9976 ],
	lines: [ {
		// From Remsen Street to Cranberry Street, over the expressway, and round to the street at its end: photos all along it. Its
		// height is what's left over the street and the highway's two decks beneath it.
		spine: [ - 940, - 2288, 55, 0, - 893, - 2156, 55, 0, - 785, - 1844, 55, 0, - 653, - 1466, 55, 0, - 521, - 1088, 55, 0, - 400, - 739, 55, 0, - 253, - 335, 55, 0, - 117, 41, 55, 0, 83, 607, 55, 0, 286, 1172, 55, 0,
			554, 1925, 55, 0, 792, 2584, 55, 0, 994, 3149, 55, 0, 1071, 3355, 55, 0, 1137, 3480, 55, 0, 1230, 3564, 52, 0, 1348, 3596, 48, 0, 1458, 3579, 45, 0, 1581, 3535, 42, 0 ],
		level: [ [ 0, 17.6 ], [ 87, 18.1 ], [ 247, 18.7 ], [ 367, 21.2 ], [ 599, 21.3 ], [ 640, 21.15 ], [ 662, 21.05 ] ],
		zones: [ [ 700, 'terrace' ] ], stop: 640,
		terrace: { until: 599, gates: [ [ 14, 5 ], [ 87, 8 ], [ 164, 4 ], [ 243, 4.5 ], [ 479, 4 ], [ 556, 4 ] ] },
	} ],
} ];

const ease = t => { const k = Math.min( 1, Math.max( 0, t ) ); return k * k * ( 3 - 2 * k ); };
const GIRDER = 1.75;	// from its walk down to the underside of its girders
export const HEADROOM = 5.2;	// how much room a building over it leaves, at least

/** What a line's like `d` m along it. */
export const zoneAt = ( line, d ) => line.zones.find( ( [ to ] ) => d < to )?.[ 1 ] ?? line.zones[ line.zones.length - 1 ][ 1 ];

/**
 * One of them laid on a map.
 * @param project ( lat, lon ) => its metres east and north
 * @param ground ( east, north ) => the ground's height, for the end that comes down to the street
 * @returns { entry, lines: [ { line, long, points: [ { d, e, n, ue, un, half, walk, h } ] } ], near( e, n, margin ), rise( e, n ) }
 */
export function layPark( entry, project, ground = () => 2.5 ) {

	const [ lat0, lon0 ] = entry.from, cos = Math.cos( lat0 * DEGREE );
	const lines = entry.lines.map( line => {

		const { spine } = line, given = [];
		for ( let i = 0, d = 0; i < spine.length; i += 4 ) {

			const [ e, n ] = project( lat0 + spine[ i + 1 ] / 10 / R / DEGREE, lon0 + spine[ i ] / 10 / ( R * cos ) / DEGREE ), last = given[ given.length - 1 ];
			if ( last ) d += Math.hypot( e - last.e, n - last.n );
			given.push( { d, e, n, half: spine[ i + 2 ] / 10, walk: spine[ i + 3 ] / 10 } );

		}

		// A point every STEP m, its bends and its widths eased.
		const long = given[ given.length - 1 ].d, count = Math.round( long / STEP ), level = line.level.map( ( [ d, h ], i, all ) => [ i === all.length - 1 ? long : d, h ] );
		let points = [];
		for ( let k = 0, i = 1; k <= count; k ++ ) {

			const d = long * k / count;
			while ( i < given.length - 1 && given[ i ].d < d ) i ++;
			const a = given[ i - 1 ], b = given[ i ], t = Math.min( 1, ( d - a.d ) / ( b.d - a.d || 1 ) );
			points.push( Object.fromEntries( [ 'd', 'e', 'n', 'half', 'walk' ].map( key => [ key, key === 'd' ? d : a[ key ] + ( b[ key ] - a[ key ] ) * t ] ) ) );

		}

		for ( let pass = 0; pass < 3; pass ++ ) points = points.map( ( p, i ) => { const a = points[ i - 1 ], b = points[ i + 1 ]; return a && b ? { d: p.d, ...Object.fromEntries( [ 'e', 'n', 'half', 'walk' ].map( key => [ key, ( a[ key ] + 2 * p[ key ] + b[ key ] ) / 4 ] ) ) } : p; } );
		const foot = level.map( ( [ , h ] ) => h ?? ground( points[ count ].e, points[ count ].n ) + 0.12 );
		points.forEach( ( p, i ) => {

			const a = points[ Math.max( 0, i - 1 ) ], b = points[ Math.min( count, i + 1 ) ], l = Math.hypot( b.e - a.e, b.n - a.n ) || 1;
			p.ue = ( b.e - a.e ) / l;
			p.un = ( b.n - a.n ) / l;
			let k = 1;
			while ( k < level.length - 1 && level[ k ][ 0 ] < p.d ) k ++;
			const t = ( p.d - level[ k - 1 ][ 0 ] ) / ( level[ k ][ 0 ] - level[ k - 1 ][ 0 ] );
			// (Down to the street at one steady slope, eased at its top.)
			p.h = foot[ k - 1 ] + ( foot[ k ] - foot[ k - 1 ] ) * ( level[ k ][ 1 ] === null ? Math.min( 1, Math.max( 0, t ) ) : ease( t ) );

		} );
		return { line, long, points };

	} );

	const CELL = 24, grid = new Map();
	lines.forEach( ( { points }, of ) => points.forEach( ( p, i ) => { const key = `${ Math.floor( p.e / CELL ) },${ Math.floor( p.n / CELL ) }`; if ( ! grid.has( key ) ) grid.set( key, [] ); grid.get( key ).push( [ of, i ] ); } ) );
	// Where on it a spot is (or within `margin` m of its edge), or null: { of: which line, d, s, h, half }.
	const near = ( e, n, margin = 0, but = - 1 ) => {

		let best = null, least = Infinity;
		for ( let x = - 1; x <= 1; x ++ ) for ( let y = - 1; y <= 1; y ++ ) for ( const [ of, i ] of grid.get( `${ Math.floor( e / CELL ) + x },${ Math.floor( n / CELL ) + y }` ) ?? [] ) {

			if ( of === but ) continue;
			const { points } = lines[ of ], p = points[ i ], along = ( e - p.e ) * p.ue + ( n - p.n ) * p.un, s = ( e - p.e ) * p.un - ( n - p.n ) * p.ue;
			if ( Math.abs( along ) > STEP * 0.75 + Math.abs( s ) * 0.15 || Math.abs( s ) > p.half + margin || Math.abs( along ) + Math.abs( s ) * 0.2 > least ) continue;
			least = Math.abs( along ) + Math.abs( s ) * 0.2;
			const q = points[ Math.min( points.length - 1, Math.max( 0, i + Math.sign( along ) ) ) ];
			best = { of, d: p.d + along, s, half: p.half, h: p.h + ( q.h - p.h ) * Math.min( 1, Math.abs( along ) / STEP ) };

		}

		return best;

	};
	// (One that leaves another starts out as high as that is, a finger's breadth under its planks.)
	lines.slice( 1 ).forEach( ( { points }, k ) => { const from = near( points[ 0 ].e, points[ 0 ].n, 3, k + 1 ); if ( from ) for ( const p of points ) p.h = from.h - 0.02 + ( p.h - from.h ) * ease( p.d / 30 ); } );
	return { entry, lines, near, rise: ( e, n ) => near( e, n, 4 )?.h ?? null };

}

/** Whether one of the map's lines is up on it: so much of it, within so many metres of its edges. */
export function onPark( park, way, share = 0.6, margin = 0.8 ) {

	let on = 0, all = 0;
	for ( let i = 1; i < way.length; i ++ ) {

		const [ ax, ay ] = way[ i - 1 ], [ bx, by ] = way[ i ], n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 2 ) );
		for ( let k = 0; k < n; k ++ ) { all ++; if ( park.near( ax + ( bx - ax ) * ( k + 0.5 ) / n, ay + ( by - ay ) * ( k + 0.5 ) / n, margin ) ) on ++; }

	}

	return on > all * share;

}

const inside = ( ring, x, y ) => { let is = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ][ 1 ] > y ) !== ( ring[ j ][ 1 ] > y ) && x < ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( y - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) + ring[ i ][ 0 ] ) is = ! is; return is; };
const area = ring => Math.abs( ring.reduce( ( sum, p, i ) => { const q = ring[ ( i + 1 ) % ring.length ]; return sum + p[ 0 ] * q[ 1 ] - q[ 0 ] * p[ 1 ]; }, 0 ) / 2 );
// What of a shape is on the side of a line where `side( p )` is over 0.
const cut = ( ring, side ) => ring.flatMap( ( p, i ) => { const q = ring[ ( i + 1 ) % ring.length ], a = side( p ), b = side( q ), out = a >= 0 ? [ p ] : []; if ( a * b < 0 ) out.push( [ p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * a / ( a - b ), p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * a / ( a - b ) ] ); return out; } );

/**
 * Room made for it among the buildings: the low ones the map has all along under it are its own viaduct; one it goes through is
 * let open round it, and what's higher up stands over it.
 * @param buildings [ ring (dm), from, to (how high, dm), ... ]
 * @returns { gone: those not there any more, made: what's left of those it goes through }
 */
export function clearWay( park, buildings, ground ) {

	const gone = [], made = [];
	const boxes = park.lines.map( ( { points } ) => points.reduce( ( [ x0, y0, x1, y1 ], p ) => [ Math.min( x0, p.e - 20 ), Math.min( y0, p.n - 20 ), Math.max( x1, p.e + 20 ), Math.max( y1, p.n + 20 ) ], [ Infinity, Infinity, - Infinity, - Infinity ] ) );
	for ( const building of buildings ) {

		const [ flat, from, to ] = building, ring = [];
		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( let i = 0; i + 1 < flat.length; i += 2 ) { const x = flat[ i ] / 10, y = flat[ i + 1 ] / 10; ring.push( [ x, y ] ); x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
		if ( ! boxes.some( ( [ a, b, c, d ] ) => x1 > a && x0 < c && y1 > b && y0 < d ) ) continue;
		// How much of it is in the way, and from where to where along.
		const spans = park.lines.map( () => [ Infinity, - Infinity, 0 ] );
		let all = 0, on = 0;
		const step = Math.max( 1, Math.sqrt( ( x1 - x0 ) * ( y1 - y0 ) ) / 40 );
		for ( let x = x0 + step / 2; x < x1; x += step ) for ( let y = y0 + step / 2; y < y1; y += step ) {

			if ( ! inside( ring, x, y ) ) continue;
			all ++;
			const at = park.near( x, y );
			if ( ! at ) continue;
			on ++;
			const span = spans[ at.of ];
			span[ 0 ] = Math.min( span[ 0 ], at.d ); span[ 1 ] = Math.max( span[ 1 ], at.d ); span[ 2 ] ++;

		}

		if ( ! on || on * step * step < 25 ) continue;
		const of = spans.findIndex( span => span[ 2 ] === Math.max( ...spans.map( q => q[ 2 ] ) ) ), [ d0, d1 ] = spans[ of ], { points, line } = park.lines[ of ];
		const mid = points[ Math.round( ( d0 + d1 ) / 2 / STEP ) ] ?? points[ points.length - 1 ], base = Math.max( 0, ground( ( x0 + x1 ) / 2, ( y0 + y1 ) / 2 ) ), deck = mid.h - base;
		// (Over it, with room to walk under; or all of it under its girders.)
		if ( from / 10 > deck + 2.4 ) continue;
		const share = on / all;
		if ( to / 10 < deck + 1.5 && share > 0.38 ) { gone.push( building ); continue; }
		if ( to / 10 < deck - GIRDER ) continue;
		// Open round it, as wide as it is there, as far as it's straight.
		let half = 0;
		for ( const p of points ) if ( p.d > d0 - STEP && p.d < d1 + STEP ) half = Math.max( half, p.half + Math.abs( ( p.e - mid.e ) * mid.un - ( p.n - mid.n ) * mid.ue ) );
		half += 0.5;
		const across = ( [ x, y ] ) => ( x - mid.e ) * mid.un - ( y - mid.n ) * mid.ue, dm = part => part.flatMap( p => p.map( v => Math.round( v * 10 ) ) );
		const sides = [ cut( ring, p => across( p ) - half ), cut( ring, p => - half - across( p ) ) ].filter( part => part.length > 2 && area( part ) > 12 );
		// (What it's made of stays; which of its walls was its front doesn't.)
		const { g, f, b } = building[ 7 ] ?? {}, rest = [ ...building.slice( 3, 6 ), ...building[ 7 ] ? [ - 1, { ...g !== undefined && { g }, ...f !== undefined && { f }, ...b !== undefined && { b } } ] : [] ];
		gone.push( building );
		for ( const part of sides ) made.push( [ dm( part ), from, to, ...rest ] );
		const over = Math.round( ( deck + HEADROOM + 1 ) * 10 ), slot = line.slots?.some( ( [ a, b ] ) => d0 < b && d1 > a );
		const middle = cut( cut( ring, p => half - across( p ) ), p => half + across( p ) );
		if ( ! slot && to > over + 30 && middle.length > 2 && area( middle ) > 12 ) made.push( [ dm( middle ), Math.max( from, over ), to, ...rest ] );
		// (And under its girders, the ground floors go on: not worth their while.)

	}

	return { gone, made };

}

// Where a column or a stair can stand: ( east, north, margin ) => not in a street ( [ line (dm), width, kind, deck ] ), nor in a building.
export function openGround( park, roads, buildings ) {

	const CELL = 20, streets = new Map(), blocks = [], file = ( x, y, it ) => { const key = `${ Math.floor( x / CELL ) },${ Math.floor( y / CELL ) }`; if ( ! streets.has( key ) ) streets.set( key, new Set() ); streets.get( key ).add( it ); };
	const by = ( x, y, r ) => park.lines.some( ( { points } ) => points.some( ( p, i ) => i % 6 === 0 && Math.abs( p.e - x ) < r && Math.abs( p.n - y ) < r ) );
	for ( const [ line, width, kind, deck ] of roads ) if ( kind !== 'path' && ! deck ) for ( let i = 2; i + 1 < line.length; i += 2 ) {

		const a = [ line[ i - 2 ] / 10, line[ i - 1 ] / 10 ], b = [ line[ i ] / 10, line[ i + 1 ] / 10 ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( ! by( ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2, long / 2 + 45 ) ) continue;
		const it = [ ...a, ...b, width / 2 ];
		for ( let d = 0, n = Math.ceil( long / 10 ); d <= n; d ++ ) for ( let x = - 1; x <= 1; x ++ ) for ( let y = - 1; y <= 1; y ++ ) file( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * d / n + x * 16, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * d / n + y * 16, it );

	}

	for ( const [ flat, from, to ] of buildings ) {

		if ( from > 60 || to < 15 || ! by( flat[ 0 ] / 10, flat[ 1 ] / 10, 130 ) ) continue;
		const ring = [];
		for ( let i = 0; i + 1 < flat.length; i += 2 ) ring.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
		blocks.push( [ ring, Math.min( ...ring.map( p => p[ 0 ] ) ), Math.max( ...ring.map( p => p[ 0 ] ) ), Math.min( ...ring.map( p => p[ 1 ] ) ), Math.max( ...ring.map( p => p[ 1 ] ) ) ] );

	}

	return ( e, n, margin = 0.6 ) => {

		for ( const [ ax, ay, bx, by, half ] of streets.get( `${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }` ) ?? [] ) {

			const dx = bx - ax, dy = by - ay, t = Math.min( 1, Math.max( 0, ( ( e - ax ) * dx + ( n - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
			if ( Math.hypot( e - ax - dx * t, n - ay - dy * t ) < half + margin ) return false;

		}

		return ! blocks.some( ( [ ring, x0, x1, y0, y1 ] ) => e > x0 && e < x1 && n > y0 && n < y1 && inside( ring, e, n ) );

	};

}

const KEPT = [ 'e', 'n', 'h', 'half', 'walk' ];
/** One stretch of the record: what's `d` m along its line, and where a spot `s` m to the right of its middle is. */
export function stretch( run ) {

	const { from, step, points } = run, count = points.length / 5, long = ( count - 1 ) * step;
	const at = d => {

		const i = Math.min( count - 2, Math.max( 0, Math.floor( ( d - from ) / step ) ) ), t = ( d - from ) / step - i, p = {};
		KEPT.forEach( ( key, k ) => { const a = points[ i * 5 + k ], b = points[ i * 5 + 5 + k ]; p[ key ] = ( a + ( b - a ) * t ) / 100; } );
		// (Which way it runs, eased from one point to the next.)
		const way = j => { const a = Math.max( 0, j - 1 ), b = Math.min( count - 1, j + 1 ), x = points[ b * 5 ] - points[ a * 5 ], y = points[ b * 5 + 1 ] - points[ a * 5 + 1 ], l = Math.hypot( x, y ) || 1; return [ x / l, y / l ]; };
		const u = way( i ), v = way( i + 1 ), k = Math.min( 1, Math.max( 0, t ) );
		p.ue = u[ 0 ] + ( v[ 0 ] - u[ 0 ] ) * k;
		p.un = u[ 1 ] + ( v[ 1 ] - u[ 1 ] ) * k;
		return p;

	};
	return { ...run, count, long, to: from + long, line: SKY_PARKS.find( entry => entry.id === run.id ).lines[ run.of ], at, spot: ( d, s ) => { const p = at( d ); return [ p.e + p.un * s, p.n - p.ue * s ]; } };

}

const hash = ( a, b = 0 ) => ( ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 ) % 1 + 1 ) % 1;
const wave = ( d, seed ) => { const i = Math.floor( d / 9 ), t = ease( d / 9 - i ); return hash( i, seed ) * ( 1 - t ) + hash( i + 1, seed ) * t; };
export { hash as chance };

// How wide its walk is each side of its middle and how that wanders (m; `fill`: to the edge but for so much), its trees ( every so
// many metres, on each side ), and what's planted.
export const PLANK = 0.3;
export const ZONES = {
	terrace: { fill: [ 0.3, 0.3 ], trees: 0, green: [ 0x5f6d40, 0x6f7a45 ], plants: 0 },
	plaza: { fill: [ 1.3, 1.3 ], trees: 0, green: [ 0x6f7a45, 0x7d8450 ], plants: 2 },
	hall: { fill: [ 0.75, 0.75 ], trees: 0, green: [ 0x6d6a62, 0x6d6a62 ], plants: 0 },
	steps: { fill: [ 1.6, 0.9 ], trees: 0, green: [ 0x6f7a45, 0x7d8450 ], plants: 2 },
	sun: { wide: [ 0, 2.1 ], fill: [ 0.75, null ], wob: 0.6, trees: 24, green: [ 0x86894c, 0x7a8046 ], plants: 7 },
	wood: { wide: [ 1.3, 1.3 ], wob: 0.7, trees: 4.4, green: [ 0x55643a, 0x495a33 ], plants: 7 },
	grass: { wide: [ 1.6, 1.6 ], wob: 1.5, trees: 26, green: [ 0x8f8d50, 0x7f8447, 0x9c9558 ], plants: 10 },
	lawn: { wide: [ 1.8, 1.8 ], wob: 0, trees: 0, green: [ 0x6f9c43, 0x75a248 ], plants: 0 },
	fly: { wide: [ 1.3, 1.3 ], wob: 0, trees: 3.2, green: [ 0x4c5c33, 0x41512d ], plants: 6 },
	flowers: { wide: [ 1.6, 1.6 ], wob: 0.3, trees: 60, green: [ 0x7c8748, 0x8b8f4e, 0x6f7f43 ], plants: 12 },
	long: { wide: [ 2, 2 ], wob: 0.3, trees: 14, green: [ 0x73804a, 0x84894d ], plants: 8 },
	grove: { wide: [ 1.8, 1.8 ], wob: 1, trees: 7, green: [ 0x5f6d40, 0x6f7a45 ], plants: 7 },
	wild: { wide: [ 1.3, 1.3 ], wob: 0, trees: 46, green: [ 0x8c8a52, 0x9a9159, 0x767c48 ], plants: 9 },
};

/** What's across it at a spot along: its zone, its walk's edges ( in planks from the walk's middle ) and how high over the beds that is. */
export function across( line, d, half, walk ) {

	const zone = zoneAt( line, d ), { wide = [ 0, 0 ], wob = 0, fill = [] } = ZONES[ zone ];
	const [ lo, hi ] = [ - 1, 1 ].map( ( side, k ) => {

		const room = half - side * walk, most = Math.max( 2, Math.floor( ( room - 0.75 ) / PLANK ) );
		return Math.min( most, Math.max( 2, Math.round( ( fill[ k ] ? room - fill[ k ] : wide[ k ] + wob * ( wave( d, k + 1 ) - 0.35 ) ) / PLANK ) ) );

	} );
	return { zone, lo: - lo, hi, lift: liftAt( line, d ) };

}

// The flyover's: up among the trees' tops.
const FLY = 2.5;
function liftAt( line, d ) {

	const i = line.zones.findIndex( ( [ , zone ] ) => zone === 'fly' );
	if ( i < 0 ) return 0;
	const from = line.zones[ i - 1 ][ 0 ], to = line.zones[ i ][ 0 ];
	return d <= from || d >= to ? 0 : FLY * ease( Math.min( d - from, to - d ) / 17 );

}

/**
 * What of it is in a square `half` m to a side of the middle, for the city's record: plain numbers.
 * @param free( e, n, margin ) whether a column can stand there (openGround)
 * @param ground( e, n ) the ground's height
 * @returns [ { id, of: which line, from: how far along it begins, step, points: [ e, n, h, half its width, its walk's ( cm ) ... ],
 * posts: [ [ d, where its two columns are across it ] ], stairs: [ [ d, side, way ] ], open: [ [ side, from, to ] ] with no parapet, ends: [ at its start, at its end ] } ]
 */
export function parkRecord( park, half, free = () => true, ground = () => 0 ) {

	const runs = [];
	park.lines.forEach( ( { points, line, long }, of ) => {

		const step = points[ 1 ].d, last = points.length - 1, others = park.lines.filter( ( _, k ) => k !== of );
		// (One that leaves another begins at that one's edge.)
		let first = 0;
		if ( of ) while ( first < last && park.near( points[ first + 1 ].e, points[ first + 1 ].n, - 0.4 )?.of === 0 ) first ++;
		const spot = ( p, s ) => [ p.e + p.un * s, p.n - p.ue * s ], mine = [];
		let run = null;
		points.forEach( ( p, i ) => {

			if ( i < first || Math.abs( p.e ) > half + 24 || Math.abs( p.n ) > half + 24 ) { run = null; return; }
			if ( ! run ) mine.push( run = { id: park.entry.id, of, from: Math.round( p.d * 1000 ) / 1000, step: Math.round( step * 10000 ) / 10000, points: [], posts: [], stairs: [], open: [], ends: [ i === first && ! of, false ] } );
			run.points.push( ...KEPT.map( key => Math.round( p[ key ] * 100 ) + 0 ) );
			run.ends[ 1 ] = i === last;

		} );
		for ( let i = mine.length - 1; i >= 0; i -- ) if ( mine[ i ].points.length < 10 ) mine.splice( i, 1 );
		if ( ! mine.length ) return;
		const at = d => { const i = Math.min( last - 1, Math.max( 0, Math.floor( d / step ) ) ), t = d / step - i, a = points[ i ], b = points[ i + 1 ]; return Object.fromEntries( [ 'e', 'n', 'ue', 'un', 'half', 'h' ].map( key => [ key, a[ key ] + ( b[ key ] - a[ key ] ) * t ] ) ); };
		const own = d => mine.find( r => d >= r.from && d < r.from + ( r.points.length / 5 - 1 ) * step );
		// (One on a highway's wall has no columns, but gardens: the trees that have room in them.)
		if ( line.terrace ) for ( const run of mine ) run.trees = treesOf( line, long, ( d, s ) => own( d ) === run && free( ...spot( at( d ), s ), 1.6 ) );
		const EVERY = line.terrace ? Infinity : 12;
		// Its columns, in pairs about 12 m apart: each as near to its turn as both can stand, one of them in under it if it must be.
		let before = - 9;
		for ( let k = 0; EVERY < long && k * EVERY < long; k ++ ) for ( const off of [ 0, 1, - 1, 2, - 2, 3, - 3, 4, - 4, 5, - 5, 6 ] ) {

			const d = k * EVERY + 3 + off;
			if ( d < first * step + 1 || d > long - 2 || d - before < 5 || ! own( d ) ) continue;
			const p = at( d ), feet = [ - 1, 1 ].map( side => [ 1, 0.72, 0.45 ].map( share => side * ( p.half - 0.55 ) * share ).find( s => free( ...spot( p, s ), 0.7 ) ) );
			if ( feet.includes( undefined ) || p.h - Math.max( ...feet.map( s => ground( ...spot( p, s ) ) ) ) < 3.6 ) continue;
			own( d ).posts.push( [ d, ...feet.map( s => Math.round( s * 100 ) / 100 ) ] );
			before = d;
			break;

		}

		// Its stairs, where there's room for one: a little way along if it must be, or on its other side, or the other way down.
		for ( const [ near, side, way ] of line.stairs ?? [] ) {

			let found = null;
			for ( const off of [ 0, 4, - 4, 8, - 8, 12, - 12, 16, - 16 ] ) for ( const s of [ side, - side ] ) for ( const go of [ way, - way ] ) if ( ! found && Array.from( { length: 13 }, ( _, k ) => at( near + off + go * k * 1.5 ) ).every( p => [ 0.6, 2.2 ].every( out => free( ...spot( p, s * ( p.half + out ) ), 0.2 ) ) ) ) found = [ near + off, s, go ];
			if ( ! found ) continue;
			const [ d, s, go ] = found;
			own( d )?.stairs.push( found );
			own( d )?.open.push( [ s, Math.min( d, d - go * 1.8 ), Math.max( d, d - go * 1.8 ) ] );

		}

		// (No parapet where another line comes in.)
		if ( others.length ) for ( const side of [ - 1, 1 ] ) {

			let start = null;
			for ( let i = first; i <= last; i ++ ) {

				const p = points[ i ], on = i < last && park.near( ...spot( p, side * ( p.half + ( of ? 0 : 0.8 ) ) ), 0.2, of );
				if ( on && start === null ) start = p.d;
				else if ( ! on && start !== null ) { for ( const r of mine ) r.open.push( [ side, start - step * 0.6, p.d + step * 0.1 ] ); start = null; }

			}

		}

		runs.push( ...mine );

	} );
	return runs.length ? runs : null;

}

/** Whether a spot is under one of them ( and so many metres round it ): nothing tall is planted there. */
export function underPark( runs ) {

	if ( ! runs?.length ) return () => false;
	const CELL = 24, cells = new Map(), key = ( x, y ) => `${ Math.floor( x / CELL ) },${ Math.floor( y / CELL ) }`;
	for ( const run of runs ) for ( let i = 0; i < run.points.length; i += 5 ) { const p = [ run.points[ i ] / 100, run.points[ i + 1 ] / 100, run.points[ i + 3 ] / 100 ], k = key( p[ 0 ], p[ 1 ] ); if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( p ); }
	return ( e, n, margin = 1.5 ) => {

		for ( let x = - 1; x <= 1; x ++ ) for ( let y = - 1; y <= 1; y ++ ) for ( const p of cells.get( key( e + x * CELL, n + y * CELL ) ) ?? [] ) if ( Math.hypot( p[ 0 ] - e, p[ 1 ] - n ) < p[ 2 ] + margin ) return true;
		return false;

	};

}

// Which side of the walk there's bed, and from where to where across it: [ from, to ], from the walk's edge out, or null.
export const bedOf = ( { lo, hi }, half, walk, side ) => { const inner = walk + ( side < 0 ? lo : hi ) * PLANK, room = half - 0.62 - inner * side; return room > 0.35 ? [ inner, side * ( half - 0.62 ) ] : null; };
// The ground of a bed so far from the walk: flat beside it, then up a little to the parapet.
export const moundAt = ( out, room ) => - 0.04 + ( room > 1.6 && out > 1.1 ? 0.2 * Math.min( 1, ( out - 1.1 ) / ( room - 1.1 ) ) : 0 );

/** Its trees: [ kind, e, y, n, how tall (m) ] of those in the square. */
export function skyTrees( runs, half ) {

	const out = [];
	for ( const run of runs ?? [] ) {

		const it = stretch( run );
		for ( const [ d, s, tall, kind ] of run.trees ?? [] ) { const [ e, n ] = it.spot( d, s ); if ( Math.abs( e ) < half && Math.abs( n ) < half ) out.push( [ [ 'zelkova', 'linden', 'oak', 'zelkova', 'plane' ][ kind ], e, it.at( d ).h - 0.1, n, tall ] ); }
		for ( const side of [ - 1, 1 ] ) for ( let slot = Math.ceil( it.from / 2.2 ); slot * 2.2 < it.to; slot ++ ) {

			const d = slot * 2.2, seed = slot * 2 + ( side > 0 ? 1 : 0 ) + run.of * 7000, { trees } = ZONES[ zoneAt( it.line, d ) ];
			if ( ! trees || hash( seed, 41 ) > 2.2 / trees ) continue;
			const p = it.at( d ), plan = across( it.line, d, p.half, p.walk ), bed = bedOf( plan, p.half, p.walk, side );
			if ( ! bed || Math.abs( bed[ 1 ] - bed[ 0 ] ) < 0.8 || seated( it, d, side ) ) continue;
			const s = bed[ 0 ] + ( bed[ 1 ] - bed[ 0 ] ) * ( 0.3 + 0.55 * hash( seed, 42 ) ), e = p.e + p.un * s, n = p.n - p.ue * s;
			if ( Math.abs( e ) >= half || Math.abs( n ) >= half ) continue;
			const kind = plan.zone === 'fly' || plan.zone === 'wood' ? [ 'birch', 'aspen', 'birch', 'aspen', 'birch', 'aspen', 'birch', 'cherry' ] : plan.zone === 'wild' ? [ 'shrub', 'aspen' ] : plan.zone === 'grove' ? [ 'aspen', 'birch', 'aspen', 'cherry' ] : [ 'birch', 'shrub', 'aspen', 'shrub', 'cherry' ], one = kind[ Math.floor( hash( seed, 43 ) * kind.length ) ];
			out.push( [ one, e, p.h + moundAt( Math.abs( s - bed[ 0 ] ), Math.abs( bed[ 1 ] - bed[ 0 ] ) ) - 0.05, n, one === 'shrub' ? 1.3 + hash( seed, 44 ) : ( plan.zone === 'fly' ? 6 : 3.8 ) + hash( seed, 44 ) * 2.6 ] );

		}

	}

	return out;

}

// Where its seats and steps are, and its stairs come up: nothing's planted there.
const seated = ( it, d, side ) => it.stairs.some( ( [ at, s ] ) => s === side && Math.abs( d - at ) < 3 ) || it.open.some( ( [ s, from, to ] ) => s === side && d > from - 0.5 && d < to + 0.5 ) || side > 0 && !! stepsAt( it.line, d );
/** The seats stepping down to a window over the avenue ( zone `steps` ) or up over the lawn: { from, to } along it, or undefined. */
export const stepsAt = ( line, d ) => stepsOf( line ).find( it => d > it.from - 0.6 && d < it.to + 0.6 );
export function stepsOf( line ) {

	const out = [];
	line.zones.forEach( ( [ to, zone ], i ) => {

		if ( zone === 'steps' ) out.push( { down: true, from: line.zones[ i - 1 ][ 0 ] + 5, to: to - 5 } );
		if ( zone === 'lawn' ) out.push( { from: to - 10, to: to - 5 } );

	} );
	return out;

}

const GRASSES = [ 0xa3b95a, 0xbdb274, 0x8cab4c, 0xcdbb82, 0x98b157 ], BLOOMS = [ 0xc45f95, 0xdba0bd, 0x8d74c0, 0xe0c65a, 0xf1ede2, 0xb3455f, 0xd98d52 ], LEAVES = [ 0x5f7f3a, 0x74924a, 0x4c6d35 ];
/** What's planted in its beds: [ 'tuft', 'clump' or 'shrub', e, y, n, heading, colour, how wide, how tall ] of those in the square; `few`: half of it. */
export function skyPlants( runs, half, few = false ) {

	const out = [];
	for ( const run of runs ?? [] ) {

		const it = stretch( run );
		if ( it.line.terrace ) { hedge( it, half, few, out ); continue; }
		for ( let slot = Math.ceil( it.from / 3 ); slot * 3 < it.to; slot ++ ) for ( const side of [ - 1, 1 ] ) {

			const d0 = slot * 3, zone = zoneAt( it.line, d0 ), seed = slot * 2 + ( side > 0 ? 1 : 0 ) + run.of * 7000;
			let many = ZONES[ zone ].plants;
			if ( ! many ) continue;
			const mid = it.at( d0 ), here = bedOf( across( it.line, d0, mid.half, mid.walk ), mid.half, mid.walk, side );
			if ( ! here ) continue;
			many = Math.ceil( many * Math.min( 1.7, Math.abs( here[ 1 ] - here[ 0 ] ) / 2.6 ) * ( few ? 0.55 : 1 ) );
			// (A drift of one kind of flower, a few metres long.)
			const drift = Math.floor( hash( Math.floor( slot / 4 ) * 3 + side, 51 ) * BLOOMS.length );
			for ( let k = 0; k < many; k ++ ) {

				const d = d0 + 3 * hash( seed, 60 + k ), p = it.at( d ), bed = bedOf( across( it.line, d, p.half, p.walk ), p.half, p.walk, side );
				if ( ! bed || seated( it, d, side ) ) continue;
				const room = Math.abs( bed[ 1 ] - bed[ 0 ] ), t = 0.25 / room + ( 1 - 0.45 / room ) * hash( seed, 80 + k ), s = bed[ 0 ] + ( bed[ 1 ] - bed[ 0 ] ) * t, e = p.e + p.un * s, n = p.n - p.ue * s;
				if ( Math.abs( e ) >= half || Math.abs( n ) >= half ) continue;
				const roll = hash( seed, 100 + k ), flowers = zone === 'flowers' ? 0.4 : zone === 'wood' || zone === 'fly' ? 0.12 : 0.2, bushes = zone === 'wood' || zone === 'fly' || zone === 'grove' ? 0.4 : 0.1;
				const kind = roll < flowers ? 'bloom' : roll < flowers + bushes ? 'shrub' : 'tuft', tone = kind === 'bloom' ? BLOOMS[ hash( seed, 120 + k ) < 0.75 ? drift : Math.floor( hash( seed, 121 + k ) * BLOOMS.length ) ] : ( kind === 'shrub' ? LEAVES : GRASSES )[ Math.floor( hash( seed, 140 + k ) * ( kind === 'shrub' ? 3 : 5 ) ) ];
				const size = 0.75 + 0.6 * hash( seed, 160 + k );
				out.push( [ kind, e, p.h + moundAt( Math.abs( s - bed[ 0 ] ), room ), n, hash( seed, 180 + k ) * 6.28, tone, kind === 'shrub' ? size * 0.8 : size, kind === 'tuft' ? size * ( 0.7 + 0.5 * t ) : size * 0.9 ] );

			}

		}

	}

	return out;

}

// What grows behind a terrace's fence: a hedge of all sorts, with flowers before it here and there.
function hedge( it, half, few, out ) {

	const { line } = it;
	for ( let slot = Math.ceil( it.from / 1.1 ); slot * 1.1 < it.to; slot ++ ) for ( const [ s0, deep ] of few ? [ [ 6.3, 1 ] ] : [ [ 6.2, 0.7 ], [ 7.4, 1.6 ] ] ) {

		const seed = slot * 2 + s0, d = ( slot + hash( seed, 61 ) * 0.8 ) * 1.1, s = s0 + deep * hash( seed, 62 );
		if ( hash( seed, 63 ) < 0.18 || gardenAt( line, d ) < s - 5 || gateAt( line, d, 0.5 ) || d >= it.to ) continue;
		const [ e, n ] = it.spot( d, s ), roll = hash( seed, 64 ), bloom = roll < 0.16 && s0 < 7, kind = bloom ? 'bloom' : roll < 0.3 ? 'tuft' : 'shrub', tones = bloom ? BLOOMS : kind === 'tuft' ? GRASSES : LEAVES, size = 0.8 + 0.7 * hash( seed, 65 );
		if ( Math.abs( e ) < half && Math.abs( n ) < half ) out.push( [ kind, e, it.at( d ).h - 0.06, n, hash( seed, 66 ) * 6.28, tones[ Math.floor( hash( seed, 67 ) * tones.length ) ], size, size * ( kind === 'shrub' ? 1.05 : 0.8 ) ] );

	}

}

/** Its lamps, for after dark: [ { e, n, y: the walk there, top: their light } ]. */
export function parkLamps( runs, half ) {

	return ( runs ?? [] ).flatMap( run => {

		const it = stretch( run );
		return ( it.line.terrace ? lampsOf( it.line ) : [] ).filter( ( [ d ] ) => d >= it.from && d < it.to ).map( ( [ d, s ] ) => { const [ e, n ] = it.spot( d, s ), y = it.at( d ).h; return { e, n, y, top: y + LAMP, heading: 0, strength: 0.9 }; } ).filter( ( { e, n } ) => Math.abs( e ) < half && Math.abs( n ) < half );

	} );

}

/** The hill behind a terrace banked up to it, and the highway's decks let down under it. */
export const banked = ( park, e, n, was ) => park.lines.reduce( ( h, line ) => line.line.terrace ? bankUp( line, e, n, h ) : h, was );
export const passUnder = ( park, roads ) => park.lines.reduce( ( sum, line ) => sum + ( line.line.terrace ? sinkDecks( line, roads ) : 0 ), 0 );

/** Where people stand about on it: [ e, n, heading (rad), how high ], in ones and twos along its walk. */
export function skyFolk( runs, half ) {

	const out = [];
	for ( const run of runs ?? [] ) {

		const it = stretch( run );
		for ( let slot = Math.ceil( it.from / 8 ); slot * 8 < it.to - 2; slot ++ ) {

			const seed = slot + run.of * 7000, d = slot * 8 + 6 * hash( seed, 201 ), p = it.at( d ), { zone, lo, hi, lift } = across( it.line, d, p.half, p.walk );
			// (Few out among the rail yards' wild flowers, and none on the way down to the street.)
			if ( hash( seed, 202 ) < ( zone === 'wild' ? 0.7 : 0.2 ) || d > it.line.stop ) continue;
			// (On a terrace they stand at its railing over the river, or about in the middle of the walk.)
			const side = hash( seed, 203 ) < 0.5 ? - 1 : 1, s = zone === 'terrace' && side > 0 ? 0.4 + 2.4 * hash( seed, 204 ) : p.walk + ( side < 0 ? lo : hi ) * PLANK - side * ( 0.45 + hash( seed, 204 ) * ( zone === 'terrace' ? 0.2 : 0.5 ) ), way = Math.atan2( p.ue, p.un ), pair = hash( seed, 205 ) < 0.45;
			for ( const k of pair ? [ - 0.42, 0.42 ] : [ 0 ] ) {

				const e = p.e + p.ue * k + p.un * s, n = p.n + p.un * k - p.ue * s;
				// (Two face each other a little; one looks out over the side, or along.)
				if ( Math.abs( e ) < half && Math.abs( n ) < half ) out.push( [ e, n, way + ( pair ? ( k < 0 ? 0.5 : Math.PI - 0.5 ) * side : hash( seed, 206 ) < 0.6 ? side * Math.PI / 2 : hash( seed, 207 ) < 0.5 ? 0 : Math.PI ), p.h + lift ] );

			}

		}

	}

	return out;

}
