import { BufferAttribute, BufferGeometry, Mesh } from 'three';
import { drivesOn } from './driving-side.js';
import { FARMS } from './farm-plan.js';
import { inYard, ownAxes } from './icon-places.js';
import { Numbers, taken } from './lists.js';
import { middleOf, sectionOf } from './street-section.js';

// Sidewalks for a place built from the open map (place.js), which has only its streets' middle lines and
// widths: kerbs a hand high with a gutter, rounded at the corners, cut open wherever another street comes
// in, dipped at the crossings, and the ground beside them brought up to meet them; out of town a gravel
// shoulder instead. And what's painted where the streets meet: which junctions have crossings, where.
//
// It all comes from one question, asked of any spot: how far is it from the nearest street's edge
// (`edge`: less than 0, on it), with the corner between two streets rounded as a kerb is? Along a plain
// stretch the sidewalk is a strip beside the street; round junctions, dead ends and bends it's cut out of
// a grid of small squares along the line where that distance is nothing, which works however streets meet.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// How wide sidewalks are (m), how high over the ground (streets lie 0.18 and 0.21 over it), how far out
// the ground beside them takes to come down to itself, and the gutter's width.
export const WALK = 2.5;
export const TOP = 0.33;
const VERGE = 1.7, GUTTER = 0.34;
// How long a sidewalk's end takes to come down (m).
const RUN = 1.2;
// The grid's squares round junctions, and a corner's radius between two streets proper, and at an alley.
const CELL = TOUCH ? 1.5 : 1, ROUND = 4.2, ROUND_ALLEY = 1.6;
// (A slip road's lies just under the highway it leaves, so the two don't flicker where they're one.)
export const LIFTS = { minor: 0.18, major: 0.21, slip: 0.195 };
// Streets are draped over the ground at least this often (m).
export const DRAPE = 2.5;
// Two streets' surfaces less than this apart (m) are one, and any further are a wall between two.
export const LEDGE = 0.8;
const FOUR = [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ] ];	// a square's corners
// How far from its edge (m) a street has a say in how high the asphalt between streets is.
const FILL = 6;
const BIN = 16, REACH = 10;
// A streetcar's track beside a street, or half on its sidewalk, is paved as the street is: so far out from its middle, where that's no
// further than this from the kerb (m). Beyond that it runs on its own.
const BED = 1.45, BESIDE = 2.6;

// How each part of the world lays its sidewalks and paints its streets: laid (ground-materials.js's walk styles),
// yellow (the line between two directions), crossing (bars, or bars between two lines), bar and gap (m); studs: crossed as Britain's are.
export function regionOf( [ lat, lon ] = [ 49, - 123 ] ) {

	const americas = lon < - 30 && lon > - 172;
	if ( americas ) return { laid: 0, yellow: true, bar: 0.6, gap: 0.62, long: 3, plain: lat > 24 };
	if ( lat > 23 && lat < 46 && lon > 124 && lon < 147 ) return { laid: 2, yellow: lon < 129, bar: 0.45, gap: 0.45, long: 4 };
	if ( lat > - 12 && lat < 54 && lon > 73 && lon < 150 ) return { laid: 2, yellow: lat > 18 && lon > 97, bar: 0.45, gap: 0.6, long: 4 };
	if ( lat < - 10 && lon > 110 ) return { laid: 0, yellow: false, bar: 0.6, gap: 0.6, long: 3 };
	// (Britain and Ireland: yellow lines at the kerbs, two rows of studs across at the lights, zebras with zigzags where there are none.)
	if ( lat > 49 && drivesOn( [ lat, lon ] ) < 0 ) return { laid: 1, yellow: false, bar: 0.6, gap: 0.6, long: 3.6, studs: true };
	return { laid: 1, yellow: false, bar: 0.5, gap: 0.5, long: 3.6 };

}

/** How high a street's edge is at ( x, y ), its middle there at `line` and the ground at `spot`: level across, or as the ground is where that's higher, and by a junction of two steep ones wherever it is (road-profiles.js's meetingAt). */
// (Ground metres over its edge, or under it, is another street's on the other side of a wall: this one's level still, not pulled up or down that.)
export const acrossAt = ( at, street, x, y, line, spot ) => {

	const drop = line - spot;
	if ( drop <= 0 ) return drop > - 1.5 || drop > - WALL && at.meeting?.( x, y, street ) ? spot : line;
	return at.meeting && drop > 0.02 && drop < WALL ? line - drop * at.meeting( x, y, street ) : line;

};
const WALL = 2.5;

// (Where along the wear and the paving's joints a street starts, so no two are alike: m.)
const runFrom = road => ( ( road + 1 ) * 37.7 ) % 600;

/**
 * The streets as places to be near: near( e, n, ways ) and so on.
 * @param roads the city's; at the ground's height; trams its streetcars' tracks ([ east, north, ... ] in dm)
 */
export function streetField( roads, at, trams = [] ) {

	const cells = new Map(), segments = [], short = [];
	const key = ( cx, cy ) => ( cx + 32768 ) * 65536 + cy + 32768;
	const bin = s => {

		const pad = s.half + REACH, steps = Math.max( 1, Math.ceil( s.long / 8 ) ), seen = new Set();
		for ( let i = 0; i <= steps; i ++ ) {

			const x = s.ax + s.ux * s.long * i / steps, y = s.ay + s.uy * s.long * i / steps;
			for ( let cx = Math.floor( ( x - pad ) / BIN ); cx <= Math.floor( ( x + pad ) / BIN ); cx ++ ) for ( let cy = Math.floor( ( y - pad ) / BIN ); cy <= Math.floor( ( y + pad ) / BIN ); cy ++ ) {

				const c = key( cx, cy );
				if ( seen.has( c ) ) continue;
				seen.add( c );
				const list = cells.get( c );
				if ( list ) list.push( s ); else cells.set( c, [ s ] );

			}

		}

	};
	// A bridge counts only where it comes down to the ground (its first few metres), so that no kerb's
	// laid across the way onto it; it has no sidewalks of its own here.
	// (One short enough is walked beside all along, like any street: `short`.)
	const deck = ( line, width, heights, road, highway ) => {

		const last = line.length - 2;
		for ( const [ k, j ] of [ [ 0, 2 ], [ last, last - 2 ] ] ) {

			const ax = line[ k ] / 10, ay = line[ k + 1 ] / 10, dx = line[ j ] / 10 - ax, dy = line[ j + 1 ] / 10 - ay, whole = Math.hypot( dx, dy );
			if ( whole < 0.05 || Math.abs( heights[ k / 2 ] / 10 - at( ax, ay ) ) > 1.6 ) continue;
			bin( { ax, ay, ux: dx / whole, uy: dy / whole, long: Math.min( whole, 12 ), half: width / 2, road, run: 0, kind: 'minor', walks: width >= 6 && ! highway, highway, lift: LIFTS.minor, before: null, after: null, deck: true } );
			if ( whole < 24 && last === 2 ) short.push( [ ax, ay, dx, dy, width / 2 ] );

		}

	};
	const steep = s => Math.abs( at( s.ax + s.ux * s.long, s.ay + s.uy * s.long ) - at( s.ax, s.ay ) ) > 0.04 * s.long;
	roads.forEach( ( [ line, width, kind, heights, , , bored, highway ], road ) => {

		// (4: a famous road, drive-build.js: it has its own edges.)
		if ( kind === 'path' || bored === 4 ) return;
		if ( heights ) { deck( line, width, heights, road, highway ); return; }
		let run = runFrom( road ), last = null;
		for ( let k = 0; k + 3 < line.length; k += 2 ) {

			const ax = line[ k ] / 10, ay = line[ k + 1 ] / 10, bx = line[ k + 2 ] / 10, by = line[ k + 3 ] / 10, long = Math.hypot( bx - ax, by - ay );
			if ( long < 0.05 ) continue;
			const s = { ax, ay, ux: ( bx - ax ) / long, uy: ( by - ay ) / long, long, half: width / 2, road, run, kind, walks: width >= 6 && ! highway && ! ( kind === 'major' && width >= 13 ), highway, lift: highway === 2 ? LIFTS.slip : LIFTS[ kind ] ?? LIFTS.minor, before: null, after: null, deck: false };
			run += long;
			// (The stretch before it, where the street bends between them on a hill: height().)
			if ( last && Math.abs( last.ux * s.uy - last.uy * s.ux ) > 0.03 && ( steep( s ) || steep( last ) ) ) { s.before = last; last.after = s; }
			last = s;
			segments.push( s );
			bin( s );

		}

	} );
	const NONE = [];
	const listAt = ( x, y ) => cells.get( key( Math.floor( x / BIN ), Math.floor( y / BIN ) ) ) ?? NONE;
	const edgeOf = ( s, x, y ) => {

		const dx = x - s.ax, dy = y - s.ay, t = Math.min( s.long, Math.max( 0, dx * s.ux + dy * s.uy ) );
		const ox = dx - s.ux * t, oy = dy - s.uy * t;
		// (Not Math.hypot: this is asked millions of times, and that's ten times slower.)
		return Math.sqrt( ox * ox + oy * oy ) - s.half;

	};
	// The tracks beside the streets, as [ ax, ay, ux, uy, long ] by the bin.
	const beds = new Map();
	for ( const line of trams ) for ( let k = 0; k + 3 < line.length; k += 2 ) {

		const ax = line[ k ] / 10, ay = line[ k + 1 ] / 10, dx = line[ k + 2 ] / 10 - ax, dy = line[ k + 3 ] / 10 - ay, whole = Math.hypot( dx, dy ), steps = Math.ceil( whole / 4 );
		for ( let i = 0; i < steps; i ++ ) {

			const long = whole / steps, x = ax + dx * ( i + 0.5 ) / steps, y = ay + dy * ( i + 0.5 ) / steps;
			let edge = Infinity;
			for ( const s of listAt( x, y ) ) if ( ! s.deck && ! s.highway ) edge = Math.min( edge, edgeOf( s, x, y ) );
			if ( edge < - BED - 0.3 || edge > BESIDE ) continue;
			const bed = [ ax + dx * i / steps, ay + dy * i / steps, dx / whole, dy / whole, long ], pad = REACH + long / 2;
			for ( let cx = Math.floor( ( x - pad ) / BIN ); cx <= Math.floor( ( x + pad ) / BIN ); cx ++ ) for ( let cy = Math.floor( ( y - pad ) / BIN ); cy <= Math.floor( ( y + pad ) / BIN ); cy ++ ) {

				const c = key( cx, cy ), list = beds.get( c );
				if ( list ) list.push( bed ); else beds.set( c, [ bed ] );

			}

		}

	}

	// How far out from such a track's paving a spot is.
	const bedAt = ( x, y ) => {

		const list = beds.size && beds.get( key( Math.floor( x / BIN ), Math.floor( y / BIN ) ) );
		if ( ! list ) return Infinity;
		let best = Infinity;
		for ( const [ ax, ay, ux, uy, long ] of list ) {

			const dx = x - ax, dy = y - ay, t = Math.min( long, Math.max( 0, dx * ux + dy * uy ) ), ox = dx - ux * t, oy = dy - uy * t;
			best = Math.min( best, ox * ox + oy * oy );

		}

		return Math.sqrt( best ) - BED;

	};
	// How far such a track pushes the kerb out from a street's own, at the kerb's spot ( x, y ) with the street's side toward ( nx, ny ): 0 where
	// none does, NaN where one crosses it or ends there.
	const bedOut = ( x, y, nx, ny ) => {

		if ( bedAt( x, y ) > BESIDE - BED + 0.05 ) return 0;
		let most = NaN;
		for ( const [ ax, ay, ux, uy, long ] of beds.get( key( Math.floor( x / BIN ), Math.floor( y / BIN ) ) ) ) {

			const square = ux * ny - uy * nx;
			if ( Math.abs( square ) < 0.95 ) continue;
			// (Where the line out from the street meets it: o along the line, t along the track.)
			const o = ( ux * ( ay - y ) - uy * ( ax - x ) ) / square, t = ( nx * ( ay - y ) - ny * ( ax - x ) ) / square;
			if ( t < - 0.05 || t > long + 0.05 || o < - BED - 0.5 || o > BESIDE + 0.4 ) continue;
			if ( ! ( most > o + BED ) ) most = o + BED;

		}

		return most < 0 ? 0 : most;

	};
	// { edge: m out from the kerb (less than 0: on a street), walk: m out from a street that has
	// sidewalks, s: the nearest stretch } or null, nothing near.
	const out = { edge: 0, walk: 0, s: null };
	const near = ( x, y ) => {

		const list = listAt( x, y );
		let best = Infinity, s = null, walk = Infinity;
		for ( const o of list ) {

			const d = edgeOf( o, x, y );
			if ( d < best ) { best = d; s = o; }
			if ( o.walks && d < walk ) walk = d;

		}

		if ( ! s || best > REACH ) return null;
		// The corner between it and a street running another way: rounded.
		let edge = best;
		if ( best < ROUND && best > - 1.5 ) for ( const o of list ) {

			if ( o === s ) continue;
			const across = Math.abs( o.ux * s.uy - o.uy * s.ux );
			if ( across < 0.45 ) continue;
			const r = ( o.half < 2.95 || s.half < 2.95 ? ROUND_ALLEY : ROUND ) * Math.min( 1, ( across - 0.45 ) / 0.35 );
			const d = edgeOf( o, x, y );
			if ( d < r && best < r && d > - 1.5 ) edge = Math.min( edge, r - Math.sqrt( ( r - best ) * ( r - best ) + ( r - d ) * ( r - d ) ) );

		}

		if ( beds.size ) edge = Math.min( edge, bedAt( x, y ) );
		out.edge = edge; out.walk = walk; out.s = s;
		return out;

	};

	// How near another street's edge is to a spot of the stretch s: one crossing it (or, `beside`,
	// running along with it), not itself carrying on.
	const others = ( s, x, y ) => {

		let crossing = Infinity, beside = Infinity;
		for ( const o of listAt( x, y ) ) {

			if ( o === s ) continue;
			const along = o.ux * s.ux + o.uy * s.uy, across = Math.abs( o.ux * s.uy - o.uy * s.ux );
			if ( o.road === s.road && along > 0.8 ) continue;
			const d = edgeOf( o, x, y );
			if ( across > 0.3 ) crossing = Math.min( crossing, d ); else beside = Math.min( beside, d );

		}

		return [ crossing, beside ];

	};

	// (How much shorter a bend from a to b makes a spot 1 m to its left: the slope of the line that halves it.)
	const halfTurn = ( a, b ) => { const turn = a.ux * b.uy - a.uy * b.ux; return Math.max( - 1.7, Math.min( 1.7, turn / Math.max( 0.1, 1 + a.ux * b.ux + a.uy * b.uy ) ) ); };

	// How far along it a spot is as the road's laid (m). At a bend that's to the line that halves it, so its inside is
	// shorter than its middle and its outside longer: the kerb and the sidewalk climb as the road between them does, and
	// meet the next part's there.
	const reached = ( s, along, off ) => {

		if ( ! s.before && ! s.after ) return along;
		const end = along > s.long / 2, o = end ? s.after : s.before;
		if ( ! o ) return along;
		const less = off * ( end ? halfTurn( s, o ) : halfTurn( o, s ) ), from = Math.min( s.long / 2, Math.max( s.long / Math.ceil( s.long / DRAPE ), less * 1.4 ) ), back = end ? s.long - along : along;
		if ( back >= from ) return along;
		const now = from * ( 1 - ( from - back ) / Math.max( 0.05, from - less ) );
		return end ? s.long - now : now;

	};

	// The street's own height at a spot (level across, as build.js lays it).
	const height = ( s, x, y ) => {

		const dx = x - s.ax, dy = y - s.ay, t = Math.min( s.long, Math.max( 0, reached( s, dx * s.ux + dy * s.uy, dy * s.ux - dx * s.uy ) ) );
		return acrossAt( at, s.road, x, y, at( s.ax + s.ux * t, s.ay + s.uy * t ), at( x, y ) ) + s.lift;

	};

	// How high the road itself is there, to the triangle (build.js's strips): by a bend on a hill a piece of it is twisted,
	// and either half some way off what's between its corners.
	const laid = ( s, x, y ) => {

		if ( ! s.before && ! s.after ) return height( s, x, y );
		const dx = x - s.ax, dy = y - s.ay, along = dx * s.ux + dy * s.uy, off = dy * s.ux - dx * s.uy;
		const n = Math.ceil( s.long / DRAPE ), k = Math.max( 0, Math.min( n - 1, Math.floor( reached( s, along, off ) / s.long * n ) ) );
		// (Its corners: how far along and to the left, and how high.)
		const corner = ( k, o ) => {

			const d = s.long * k / n, t = k === 0 && s.before ? o * halfTurn( s.before, s ) : k === n && s.after ? s.long - o * halfTurn( s, s.after ) : d;
			const x = s.ax + s.ux * t - s.uy * o, y = s.ay + s.uy * t + s.ux * o;
			return [ t, o, acrossAt( at, s.road, x, y, at( s.ax + s.ux * d, s.ay + s.uy * d ), at( x, y ) ) ];

		};
		const a = corner( k, s.half ), c = corner( k + 1, - s.half );
		const b = ( c[ 0 ] - a[ 0 ] ) * ( off - a[ 1 ] ) - ( c[ 1 ] - a[ 1 ] ) * ( along - a[ 0 ] ) > 0 ? corner( k + 1, s.half ) : corner( k, - s.half );
		const px = b[ 0 ] - a[ 0 ], py = b[ 1 ] - a[ 1 ], qx = c[ 0 ] - a[ 0 ], qy = c[ 1 ] - a[ 1 ], whole = px * qy - py * qx, ex = along - a[ 0 ], ey = off - a[ 1 ];
		if ( Math.abs( whole ) < 0.05 ) return height( s, x, y );
		const v = ( ex * qy - ey * qx ) / whole, w = ( px * ey - py * ex ) / whole;
		return a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * v + ( c[ 2 ] - a[ 2 ] ) * w + s.lift;

	};

	// How high the asphalt between the streets' own strips is, `s` the nearest: from one street's height over to the next's, by how near each
	// is. (By the nearest's alone there was a step halfway, half a metre in the middle of a wide junction on a slope.)
	const filled = ( s, x, y ) => {

		const own = laid( s, x, y ), near = edgeOf( s, x, y );
		if ( near < 0.02 || near >= FILL ) return own;
		const nearest = new Map();
		for ( const o of listAt( x, y ) ) {

			if ( o.deck || o.road === s.road ) continue;
			const d = edgeOf( o, x, y );
			if ( d < FILL && ! ( nearest.get( o.road )?.d <= d ) ) nearest.set( o.road, { o, d } );

		}

		let share = ( 1 / near - 1 / FILL ) ** 2, sum = own * share;
		for ( const { o, d } of nearest.values() ) {

			const h = laid( o, x, y ), part = ( 1 / Math.max( near, d ) - 1 / FILL ) ** 2;
			// (Not from the foot of a wall to the street along its top.)
			if ( Math.abs( h - own ) < LEDGE ) { sum += h * part; share += part; }

		}

		return sum / share;

	};

	// Its surface there: straight across from one edge's height to the other's.
	const surface = ( s, x, y ) => {

		const dx = x - s.ax, dy = y - s.ay, t = Math.min( s.long, Math.max( 0, dx * s.ux + dy * s.uy ) ), off = Math.min( 1, Math.max( - 1, ( dy * s.ux - dx * s.uy ) / s.half ) );
		const mx = s.ax + s.ux * t, my = s.ay + s.uy * t;
		const left = height( s, mx - s.uy * s.half, my + s.ux * s.half ), right = height( s, mx + s.uy * s.half, my - s.ux * s.half );
		return ( left + right + ( left - right ) * off ) / 2;

	};

	// Between a highway or slip road and what runs close beside it: { h: the height there, straight across from one's
	// edge to the other's, so there's no step halfway; open: 0 where they all but touch, up to 1 where there's room for
	// two banks down to the ground }. Null anywhere else.
	const strip = ( x, y ) => {

		const list = listAt( x, y ), off = [];
		let a = null, b = null, highway = false;
		for ( const o of list ) {

			if ( o.deck ) continue;
			const dx = x - o.ax, dy = y - o.ay, t = Math.min( o.long, Math.max( 0, dx * o.ux + dy * o.uy ) ), ox = dx - o.ux * t, oy = dy - o.uy * t;
			const far = Math.sqrt( ox * ox + oy * oy ), e = far - o.half;
			if ( e > WALK * 2 || far < 0.01 ) continue;
			highway ||= !! o.highway;
			const it = { s: o, e: Math.max( 0, e ), x: ox / far, y: oy / far };
			off.push( it );
			if ( ! a || it.e < a.e ) a = it;

		}

		if ( ! highway ) return null;
		for ( const it of off ) if ( it.x * a.x + it.y * a.y < - 0.6 && ( ! b || it.e < b.e ) ) b = it;
		if ( ! b || ! a.s.highway && ! b.s.highway ) return null;
		const gap = a.e + b.e;
		if ( gap >= WALK * 2 ) return null;
		const ha = height( a.s, x, y ), hb = height( b.s, x, y );
		return { h: gap < 0.01 ? Math.max( ha, hb ) : ( ha * b.e + hb * a.e ) / gap, open: Math.max( 0, ( gap - 2 ) / ( WALK * 2 - 2 ) ) };

	};

	return { segments, short, near, bedAt, bedOut, others, height, laid, filled, surface, edgeOf, listAt, strip };

}

// How far (m) from its middle the ground's paved, by landmark (icon-places.js).
const PAVED_ROUND = {
	'osaka-castle': 45, tsutenkaku: 40, 'umeda-sky': 75, shitennoji: 75, 'tempozan-wheel': 60, kaiyukan: 80, 'osaka-public-hall': 45, 'kyocera-dome': 135, 'yasaka-lion': 25, 'kiyomizu-gate': 25, 'yasaka-pagoda': 14, 'toji-pagoda': 22, 'fushimi-inari': 50, 'heian-gate': 45, 'heian-hall': 80, 'nijo-gate': 40, 'chionin-gate': 35, 'nanzenji-gate': 35, 'higashi-honganji': 80, sanjusangendo: 80,
	'city-hall-cape-town': 60, 'clock-tower-cape-town': 45, 'cape-wheel': 45, 'zeitz-mocaa': 45, 'civic-centre-cape-town': 60, 'cape-town-stadium': 175, 'federation-square': 90, 'flinders-street-station': 60, 'southern-cross-station': 110, 'mcg': 185, 'hamer-hall': 40, 'arts-centre-melbourne': 60, 'masp': 48, 'catedral-da-se': 85, 'theatro-municipal-sp': 60, 'estacao-da-luz': 88, 'mercado-municipal-sp': 90, 'obelisco-ibirapuera': 40, 'monumento-bandeiras': 32,
	'yankee-stadium': 165, 'brooklyn-library': [ 46, 44, 4 ], 'meadowlands-stadium': 170, 'hoboken-terminal': [ 72, 6, - 82 ], 'liberty-terminal': [ 48, 14 ], 'whitehall-terminal': [ 44, 34, 4 ], 'pier-17': [ 98, 34, - 8 ], 'bryant-fountain': [ 34, 3, - 88 ], 'bryant-rink': [ 64, 2, - 36 ], 'george-washington': [ 48, - 3, 28 ], 'maine-monument': [ 26, - 12 ], 'citi-field': 215, 'lincoln-center': 130, 'grand-army-arch': 40, 'low-library': 90, 'grants-tomb': 34, 'vessel': 80, 'washington-square-arch': 34, 'new-york-city-hall': 52, 'oculus': 75, 'world-trade-memorial': 125, 'brooklyn-arena': 125, 'brooklyn-museum': 60, 'wonder-wheel': 24, 'parachute-jump': 26, 'arc-de-triomphe': 85, 'colosseum': 125, 'luxor-obelisk': 175, 'louvre-pyramid': 120, 'vendome-column': 80, 'july-column': 90, 'notre-dame': 110, 'opera-garnier': 110, 'madeleine': 90, 'paris-pantheon': 95, 'st-peters-square': 165, 'trevi-fountain': 45, 'rome-pantheon': 95, 'palais-de-chaillot': 125, 'centre-pompidou': 100, 'hotel-de-ville': 130, 'institut-de-france': 90, 'musee-dorsay': 110, 'saint-sulpice': 90, 'milan-duomo': 130, 'hagia-sophia': 80, 'monte-carlo-casino': 115, 'amsterdam-centraal': [ 85, - 75, 0 ], 'blue-mosque': 80, 'palacio-real': [ 75, - 75, 0 ], 'gateway-of-india': 95, 'sensoji': 95, 'hozomon': 70, 'tokyo-station': 175, 'tokyo-dome': 120, 'big-sight': 120, 'fuji-tv': 130, 'yoyogi-gym': 110, 'zojoji-gate': 45, 'lotte-world-tower': 95, '63-building': 80, 'trade-tower': 95, 'gwanghwamun': 75, 'geunjeongjeon': 85, 'sungnyemun': 55, 'heunginjimun': 60, 'ddp': 165, 'seoul-library': 75, 'seoul-city-hall': 85, 'old-seoul-station': 105, 'jongno-tower': 60, 'myeongdong-cathedral': 60, 'national-assembly': 115, 'king-sejong': 45, 'admiral-yi': 45, 'seattle-great-wheel': 50, 'boston-city-hall': 180, 'faneuil-hall': 60, 'burj-khalifa': 110, 'dubai-frame': 70, 'museum-of-the-future': 85, 'dubai-opera': 100, 'difc-gate': 60, 'quincy-market': 105, 'washington-union-station': 100, 'jumeirah-mosque': 38, 'emirates-towers': 95, 'bank-of-china': 45, 'hsbc-building': 60, 'old-supreme-court': 60, 'hk-wheel': 45, 'tst-clock-tower': 60, 'hk-cultural-centre': 90, 'hk-space-museum': 45, 'peak-tower': 50, 'artscience-museum': 60, 'merlion': 30, 'singapore-flyer': 80, 'supertree-grove': 95, 'flower-dome': 80, 'cloud-forest': 70, 'fullerton-hotel': 75, 'raffles-hotel': 70, 'sultan-mosque': 42,
	'arcos-da-lapa': 95, 'catedral-rio': 105, 'candelaria': 60, 'sambadromo': 60, 'sambadromo-praca': 90, 'sambadromo-setor': 50, 'sambadromo-setor-2': 50, 'sambadromo-setor-3': 50, 'sambadromo-setor-4': 50, 'sambadromo-setor-5': 50, 'sambadromo-setor-6': 50, 'sambadromo-setor-7': 50, 'sambadromo-setor-8': 50, 'theatro-municipal': 70, 'museu-do-amanha': 275, 'maracana': 190, 'central-do-brasil': 90, 'mac-niteroi': 40, 'toronto-city-hall': 120, 'union-station': 90, 'toronto-stadium': 140, 'toronto-arena': 90, 'princes-gates': 70, 'catedral-mexico': 310, 'palacio-nacional': 290, 'bellas-artes': 100, 'monumento-revolucion': 115, 'angel-independencia': 32, 'basilica-guadalupe': 190, 'museo-soumaya': 65, 'estela-de-luz': 45, 'caballito': 30, 'obelisco': 42, 'casa-rosada': 75, 'cabildo': 45, 'catedral-buenos-aires': 50, 'bombonera': 95, 'caminito': 45,
	'bund-dome': 110, 'bund-customs-house': 90, 'oriental-pearl': 110, 'shanghai-museum': 90, 'jingan-temple': 60, 'xujiahui-cathedral': 80, 'exhibition-centre': 150, 'yu-garden-bazaar': 90,
	'tiananmen': 190, 'peoples-heroes-monument': 230, 'mausoleum-of-mao-zedong': 130, 'great-hall-of-the-people': 150, 'national-museum-of-china': 150, 'zhengyangmen': 110, 'zhengyangmen-arrow-tower': 80,
	'meridian-gate': 170, 'hall-of-supreme-harmony': 190, 'gate-of-divine-might': 110, 'hall-of-prayer': 110, 'beijing-drum-tower': 60, 'beijing-bell-tower': 60, 'birds-nest': 240, 'water-cube': 150, 'beijing-railway-station': 170, 'cctv-headquarters': 120, 'beijing-egg': 60,
	'giant-swing': 70, 'wat-phra-kaew': 110, 'chakri-maha-prasat': 90, 'wat-arun': 70, 'loha-prasat': 70, 'marble-temple': 60, 'wat-suthat': 80, 'ananta-samakhom': 150, 'democracy-monument': 50, 'victory-monument': 60, 'golden-buddha-temple': 50,
	'egyptian-museum': 90, 'mogamma': 110, 'abdeen-palace': 170, 'ramses-station': 130, 'mosque-of-muhammad-ali': 110, 'mosque-of-al-nasir-muhammad': 70, 'mosque-of-sultan-hassan': 100, 'al-rifai-mosque': 80, 'al-hussein-mosque': 110, 'al-azhar-mosque': 90, 'al-hakim-mosque': 80, 'mosque-of-ibn-tulun': 90,
	'petronas-towers': 170, 'merdeka-118': 100, 'exchange-106': 80, 'menara-maybank': 70, 'menara-dayabumi': 100, 'sultan-abdul-samad-building': 100, 'masjid-jamek': 50, 'kl-railway-station': 100, 'ktm-headquarters': 80, 'central-market-kl': 90, 'masjid-negara': 110, 'masjid-wilayah': 120, 'istana-negara-kl': 190, 'thean-hou-temple': 50,
	'monas': 190, 'istiqlal-mosque': 150, 'jakarta-cathedral': 50, 'istana-merdeka': 50, 'fatahillah-museum': 110, 'museum-bank-indonesia': 70, 'jakarta-kota-station': 130, 'gelora-bung-karno': 200, 'jakarta-international-stadium': 190, 'wisma-46': 70, 'autograph-tower': 70, 'museum-nasional': 95, 'dpr-building': 110,
	'rizal-monument': 70, 'fort-santiago-gate': 40, 'manila-cathedral': 60, 'san-agustin-church': 45, 'quiapo-church': 75, 'binondo-church': 50, 'manila-city-hall': 110, 'manila-post-office': 80, 'cultural-center-philippines': 95, 'santo-tomas-main': 60, 'san-sebastian-church': 60, 'metropolitan-theater': 60, 'mall-of-asia-globe': 30,
	'custom-house': 95, 'elbphilharmonie': 80, 'st-basils': 95, 'setas': 85, 'belem-tower': 40, 'padrao': [ 62, - 40, 0 ], 'wien-rathaus': [ 95, 40, 0 ], 'stockholm-city-hall': 80, 'stockholm-palace': 120, 'winter-palace': [ 150, 60, 0 ] };

// What stands among gardens where a region has them (regions.js's `gardens`): houses, and blocks of flats set well apart.
const HOUSE = /^(house_|terrace|brownstone|dc_row|bos_row|decker|shotgun|bungalow|bay_gable|mtl_plex)/, FLATS = /^(tenement|prewar|white_brick|eggcrate)$/;

/**
 * How built up each of the ground's points is, by the buildings round it: { town, lived } from 0 to 1 each,
 * { paving } how much of a town's open ground there is paved, and sample( list, e, n ) between them.
 * gardens: the buildings' styles, where houses have gardens however close they stand; or null.
 * hard: rings (dm) of open ground that's paved whatever stands on it.
 */
export function builtUp( ground, buildings, landmarks = [], gardens = null, hard = [], roads = [], calm = false ) {

	const { columns, rows, spacing, west, north } = ground, n = columns * rows;
	// (Out in the country no street has a sidewalk, whatever stands by it.)
	if ( calm ) { const none = new Float32Array( n ); return { town: none, lived: none, paving: none, ...samplerOf( ground ) }; }
	const homes = gardens && new Float32Array( n ), flats = gardens && new Float32Array( n ), whole = gardens && new Float32Array( n );
	let cover = new Float32Array( n );
	const big = new Uint8Array( n );
	for ( const [ ring, base, top, , style ] of buildings ?? [] ) {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity, area = 0;
		for ( let i = 0; i + 1 < ring.length; i += 2 ) {

			const x = ring[ i ] / 10, y = ring[ i + 1 ] / 10, j = ( i + 2 ) % ring.length;
			x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y );
			area += x * ring[ j + 1 ] / 10 - ring[ j ] / 10 * y;

		}

		area = Math.abs( area / 2 );
		const c = Math.round( ( ( x0 + x1 ) / 2 - west ) / spacing ), r = Math.round( ( north - ( y0 + y1 ) / 2 ) / spacing );
		// (Its area, shared over the points of the box round it.)
		const c0 = Math.max( 0, Math.min( c, Math.ceil( ( x0 - west ) / spacing ) ) ), c1 = Math.min( columns - 1, Math.max( c, Math.floor( ( x1 - west ) / spacing ) ) );
		const r0 = Math.max( 0, Math.min( r, Math.ceil( ( north - y1 ) / spacing ) ) ), r1 = Math.min( rows - 1, Math.max( r, Math.floor( ( north - y0 ) / spacing ) ) );
		const share = area / spacing / spacing / Math.max( 1, ( c1 - c0 + 1 ) * ( r1 - r0 + 1 ) );
		const tall = ( top - base ) / 10 >= 11 || area >= 700;
		for ( let y = r0; y <= r1; y ++ ) for ( let x = c0; x <= c1; x ++ ) cover[ y * columns + x ] += share;
		if ( gardens ) {

			const of = HOUSE.test( gardens[ style ] ) ? homes : FLATS.test( gardens[ style ] ) ? flats : null;
			for ( let y = r0; y <= r1; y ++ ) for ( let x = c0; x <= c1; x ++ ) { whole[ y * columns + x ] += share; if ( of ) of[ y * columns + x ] += share; }

		}
		if ( tall ) for ( let y = Math.max( 0, r0 - 1 ); y <= Math.min( rows - 1, r1 + 1 ); y ++ ) for ( let x = Math.max( 0, c0 - 1 ); x <= Math.min( columns - 1, c1 + 1 ); x ++ ) big[ y * columns + x ] = 1;

	}

	for ( let i = 0; i < n; i ++ ) cover[ i ] = Math.min( 1, cover[ i ] );
	// (The average over a square, `across` m out each way: a running sum down it, then along.)
	const average = ( cover, across ) => {

		const reach = Math.max( 1, Math.round( across / spacing ) );
		for ( const [ step, lines, count, next ] of [ [ 1, rows, columns, columns ], [ columns, columns, rows, 1 ] ] ) {

			const from = cover;
			cover = new Float32Array( n );
			for ( let l = 0; l < lines; l ++ ) {

				const start = l * next;
				let sum = 0;
				for ( let i = 0; i < Math.min( reach, count ); i ++ ) sum += from[ start + i * step ];
				for ( let i = 0; i < count; i ++ ) {

					if ( i + reach < count ) sum += from[ start + ( i + reach ) * step ];
					if ( i - reach - 1 >= 0 ) sum -= from[ start + ( i - reach - 1 ) * step ];
					cover[ start + i * step ] = sum / ( Math.min( count - 1, i + reach ) - Math.max( 0, i - reach ) + 1 );

				}

			}

		}

		return cover;

	};
	cover = average( cover, 45 );
	const town = new Float32Array( n ), lived = new Float32Array( n );
	const ease = ( v, a, b ) => { const t = Math.min( 1, Math.max( 0, ( v - a ) / ( b - a ) ) ); return t * t * ( 3 - 2 * t ); };
	for ( let i = 0; i < n; i ++ ) {

		town[ i ] = Math.max( ease( cover[ i ], 0.21, 0.31 ), big[ i ] ? ease( cover[ i ], 0.09, 0.17 ) : 0 );
		lived[ i ] = ease( cover[ i ], 0.012, 0.035 );

	}

	// The open middle of a town (a great square, a wide junction) is the town's too.
	const round = average( town.slice(), 150 );
	for ( let i = 0; i < n; i ++ ) { const more = ease( round[ i ], 0.3, 0.5 ); town[ i ] = Math.max( town[ i ], more ); lived[ i ] = Math.max( lived[ i ], ease( round[ i ], 0.1, 0.25 ) ); }

	// (And the stone round the landmarks that stand in the middle of a square: the Arc de Triomphe's island.)
	const stone = new Uint8Array( n );
	for ( const { id, at: [ e, y ], heading = 0 } of landmarks ) if ( PAVED_ROUND[ id ] ) {

		const [ reach, x = 0, z = 0 ] = [ PAVED_ROUND[ id ] ].flat(), a = heading * Math.PI / 180, e0 = e + x * Math.sin( a ) + z * Math.cos( a ), n0 = y + x * Math.cos( a ) - z * Math.sin( a );
		for ( let i = 0; i < n; i ++ ) if ( Math.hypot( west + ( i % columns ) * spacing - e0, north - Math.floor( i / columns ) * spacing - n0 ) < reach ) town[ i ] = lived[ i ] = stone[ i ] = 1;

	}

	// (A port's own ground, in a city whose land use isn't in its file.)
	for ( const icon of landmarks ) if ( icon.works ) for ( let i = 0; i < n; i ++ ) {

		const [ x, z ] = ownAxes( icon, west + ( i % columns ) * spacing - icon.at[ 0 ], north - Math.floor( i / columns ) * spacing - icon.at[ 1 ] );
		if ( icon.works.some( ( [ x0, z0, x1, z1 ] ) => x > x0 && x < x1 && z > z0 && z < z1 ) ) town[ i ] = lived[ i ] = 1;

	}

	for ( const ring of hard ?? [] ) for ( let r = 0; r < rows; r ++ ) {

		const y = ( north - r * spacing ) * 10, cuts = [];
		for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ring[ i + 1 ] > y !== ring[ j + 1 ] > y ) cuts.push( ring[ j ] + ( y - ring[ j + 1 ] ) / ( ring[ i + 1 ] - ring[ j + 1 ] ) * ( ring[ i ] - ring[ j ] ) );
		cuts.sort( ( a, b ) => a - b );
		for ( let k = 0; k + 1 < cuts.length; k += 2 ) for ( let c = Math.max( 0, Math.ceil( ( cuts[ k ] / 10 - west ) / spacing ) ); c <= Math.min( columns - 1, Math.floor( ( cuts[ k + 1 ] / 10 - west ) / spacing ) ); c ++ ) town[ r * columns + c ] = lived[ r * columns + c ] = 1;

	}

	if ( ! gardens ) return { town, lived, stone, paving: verges( town, ground, roads, landmarks ), ...samplerOf( ground ) };
	// (Behind a row of houses, and round the flats of an estate, it's gardens and lawns; by shops, offices and works, paved. A landmark's square is stone whoever lives beside it.)
	const [ near, by, all ] = [ homes, flats, whole ].map( list => average( list, 25 ) ), paving = town.map( ( v, i ) => all[ i ] > 0 && ! stone[ i ] ? v * ( 1 - ease( ( near[ i ] + by[ i ] * ( 1 - ease( cover[ i ], 0.24, 0.36 ) ) ) / all[ i ], 0.5, 0.8 ) ) : v );
	return { town, lived, stone, paving: verges( paving, ground, roads, landmarks ), ...samplerOf( ground ) };

}

// Beside a highway it's grass, however built up the place it runs through: how much of the ground's paved, with its verges left out.
// (But not a landmark's own paved ground: the Seaport's pier, by the river's highway.)
function verges( paving, { columns, rows, spacing, west, north }, roads, landmarks ) {

	const yards = landmarks.filter( l => l.yard || l.works ).map( ( { yard, works, at, heading } ) => ( { yard, works, at, heading } ) );
	let out = null;
	for ( const [ line, width, , , , , bored, highway ] of roads ) {

		if ( ! highway || bored ) continue;
		out ??= paving.slice();
		const near = width / 2 + 9, far = near + 14;
		for ( let k = 0; k + 3 < line.length; k += 2 ) {

			const ax = line[ k ] / 10, ay = line[ k + 1 ] / 10, dx = line[ k + 2 ] / 10 - ax, dy = line[ k + 3 ] / 10 - ay, l2 = dx * dx + dy * dy || 1;
			const c0 = Math.max( 0, Math.floor( ( Math.min( ax, ax + dx ) - far - west ) / spacing ) ), c1 = Math.min( columns - 1, Math.ceil( ( Math.max( ax, ax + dx ) + far - west ) / spacing ) );
			const r0 = Math.max( 0, Math.floor( ( north - Math.max( ay, ay + dy ) - far ) / spacing ) ), r1 = Math.min( rows - 1, Math.ceil( ( north - Math.min( ay, ay + dy ) + far ) / spacing ) );
			for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) {

				const x = west + c * spacing - ax, y = north - r * spacing - ay, t = Math.min( 1, Math.max( 0, ( x * dx + y * dy ) / l2 ) ), d = Math.hypot( x - dx * t, y - dy * t ), i = r * columns + c;
				if ( d < far && ! ( yards.length && inYard( yards, x + ax, y + ay ) ) ) out[ i ] = Math.min( out[ i ], paving[ i ] * Math.max( 0, ( d - near ) / 14 ) );

			}

		}

	}

	return out ?? paving;

}

// What any of the ground's lists says at a spot, between its points.
function samplerOf( { columns, rows, spacing, west, north } ) {

	const sample = ( list, e, y, size = 1, k = 0 ) => {

		const c = Math.min( Math.max( ( e - west ) / spacing, 0 ), columns - 1.001 ), r = Math.min( Math.max( ( north - y ) / spacing, 0 ), rows - 1.001 );
		const c0 = Math.floor( c ), r0 = Math.floor( r ), fc = c - c0, fr = r - r0, i = r0 * columns + c0;
		const a = list[ i * size + k ], b = list[ ( i + 1 ) * size + k ], d = list[ ( i + columns ) * size + k ], g = list[ ( i + columns + 1 ) * size + k ];
		return fc + fr <= 1 ? a + ( b - a ) * fc + ( d - a ) * fr : g + ( d - g ) * ( 1 - fc ) + ( b - g ) * ( 1 - fr );

	};

	// The first `size` of a list's numbers a point there, into `into` from `first` on.
	const samples = ( list, e, y, size, into, first, only = size ) => {

		const c = Math.min( Math.max( ( e - west ) / spacing, 0 ), columns - 1.001 ), r = Math.min( Math.max( ( north - y ) / spacing, 0 ), rows - 1.001 );
		const c0 = Math.floor( c ), r0 = Math.floor( r ), fc = c - c0, fr = r - r0, i = ( r0 * columns + c0 ) * size, down = columns * size, near = fc + fr <= 1;
		for ( let k = 0; k < only; k ++ ) {

			const a = list[ i + k ], b = list[ i + size + k ], d = list[ i + down + k ], g = list[ i + down + size + k ];
			into[ first + k ] = near ? a + ( b - a ) * fc + ( d - a ) * fr : g + ( d - g ) * ( 1 - fc ) + ( b - g ) * ( 1 - fr );

		}

	};

	return { sample, samples };

}

// What each kind of ground is close up: how much grass, a wood's floor, rock and grit (0 to 1), and how
// wild its grass is.
const MADE = {
	land: [ 1, 0, 0, 0, 0 ], green: [ 1, 0, 0, 0, 0.1 ], meadow: [ 0.85, 0.15, 0, 0, 1 ], scrub: [ 0.55, 0.3, 0, 0.15, 1 ], marsh: [ 0.7, 0.3, 0, 0, 1 ], tundra: [ 0.6, 0.2, 0.1, 0.1, 1 ],
	crop: [ 0.6, 0.4, 0, 0, 0.7 ], forest: [ 0.18, 0.82, 0, 0, 1 ], rock: [ 0, 0, 1, 0, 1 ], sand: [ 0, 0, 0, 1, 0 ], bare: [ 0.05, 0.1, 0.1, 0.75, 1 ], snow: [ 0, 0, 0, 1, 1 ], frost: [ 0, 0, 0, 1, 1 ], sea: [ 0, 0, 0.2, 0.8, 0 ], lake: [ 0, 0, 0.2, 0.8, 0 ],
};

// The same where a region's open ground is bare gravel and not grass (`gravel` in its looks.js ground): yards, scrub and dry meadows.
const GRAVEL = { land: [ 0, 0, 0, 1, 0 ], meadow: [ 0.1, 0, 0, 0.9, 1 ], scrub: [ 0.12, 0.08, 0, 0.8, 1 ], forest: [ 0.1, 0.3, 0, 0.6, 1 ] };

// How steep a bank by a town's street is (up for each metre along) when it's a wall that holds it, and how far about (cells) it's judged.
const HELD = 1.05, BANK = 3;

/** Each of the ground's points' look, for ground-materials.js: { splat (4 a point), lay (3) }. */
export function groundLook( ground, names, roads, built, gravel = false ) {

	const { columns, rows, spacing, west, north, kinds } = ground, n = columns * rows;
	const splat = new Float32Array( n * 4 ), lay = new Float32Array( n * 3 ), least = new Float32Array( n ).fill( Infinity );
	const kindsMade = gravel ? { ...MADE, ...GRAVEL } : MADE, made = names.map( name => kindsMade[ name ] ?? kindsMade.land );
	for ( let i = 0; i < n; i ++ ) {

		const m = names[ kinds[ i ] ] === 'bare' && built.stone?.[ i ] ? kindsMade.land : made[ kinds[ i ] ] ?? kindsMade.land, name = names[ kinds[ i ] ];
		// (Paved: plain land in a town, the bits nobody's drawn a park or a garden on. And what a satellite took for bare earth in a landmark's square is its stone.)
		const open = name === 'land' || name === 'bare' && built.stone?.[ i ] ? 1 - built.paving[ i ] : 1;
		for ( let k = 0; k < 4; k ++ ) splat[ i * 4 + k ] = m[ k ] * open;
		lay[ i * 3 ] = 1;
		lay[ i * 3 + 2 ] = m[ 4 ];
		// (Under a standing crop: over 1, and 2 for corn's deep rows. From further off than farms.js sets it out, it's the crop's colour.)
		const farm = FARMS[ ground.farm?.[ i ] ?? 0 ];
		if ( farm?.closed ) lay[ i * 3 + 2 ] = farm.shape === 'corn' ? 2 : 1.5;

	}

	// Along a river's walls (shore.js) a town is paved to the edge: there's nothing built on the water to say it's one.
	if ( ground.walled || ground.quays ) {

		const sea = names.indexOf( 'sea' ), land = names.indexOf( 'land' ), paving = built.paving.slice();
		for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

			const i = r * columns + c;
			if ( kinds[ i ] !== sea && kinds[ i ] !== land ) continue;
			const far = kinds[ i ] === sea ? 1 : 3;
			let shore = false, town = 0;
			for ( let y = Math.max( 0, r - far ); y <= Math.min( rows - 1, r + far ); y ++ ) for ( let x = Math.max( 0, c - far ); x <= Math.min( columns - 1, c + far ); x ++ ) {

				const k = y * columns + x;
				if ( kinds[ k ] === sea ) shore = true; else if ( kinds[ k ] === land ) town = Math.max( town, built.paving[ k ] );

			}

			if ( ! shore || ! town ) continue;
			if ( kinds[ i ] === land ) paving[ i ] = Math.max( paving[ i ], Math.min( 1, town * 2.5 ) );
			for ( let k = 0; k < 4; k ++ ) splat[ i * 4 + k ] = kinds[ i ] === sea ? 0 : splat[ i * 4 + k ] * Math.min( 1, Math.max( 0, 1 - town * 2.5 ) );

		}

		// (And whoever plants the grass is told, or it'd come up through the stone.)
		built.paving = paving;

	}

	// The way the nearest street runs, within 60 m.
	for ( const [ line, width, kind, , , , bored ] of roads ) {

		if ( kind === 'path' || width < 5 || bored === 1 ) continue;
		for ( let k = 0; k + 3 < line.length; k += 2 ) {

			const ax = line[ k ] / 10, ay = line[ k + 1 ] / 10, dx = line[ k + 2 ] / 10 - ax, dy = line[ k + 3 ] / 10 - ay, l2 = dx * dx + dy * dy;
			if ( l2 < 1 ) continue;
			const long = Math.sqrt( l2 );
			const c0 = Math.max( 0, Math.floor( ( Math.min( ax, ax + dx ) - 60 - west ) / spacing ) ), c1 = Math.min( columns - 1, Math.ceil( ( Math.max( ax, ax + dx ) + 60 - west ) / spacing ) );
			const r0 = Math.max( 0, Math.floor( ( north - Math.max( ay, ay + dy ) - 60 ) / spacing ) ), r1 = Math.min( rows - 1, Math.ceil( ( north - Math.min( ay, ay + dy ) + 60 ) / spacing ) );
			for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) {

				const x = west + c * spacing - ax, y = north - r * spacing - ay, t = Math.min( 1, Math.max( 0, ( x * dx + y * dy ) / l2 ) ), d = Math.hypot( x - dx * t, y - dy * t ), i = r * columns + c;
				if ( d >= least[ i ] || d > 60 ) continue;
				least[ i ] = d;
				lay[ i * 3 ] = - dx / long;
				lay[ i * 3 + 1 ] = dy / long;

			}

		}

	}

	// By a town's streets a bank too steep for soil is held up with a wall: less than 0 (ground-materials.js). Not the rock the map has, nor a farm.
	const town = built.town ?? built.paving, AROUND = 5, near = new Uint8Array( n );
	if ( town ) for ( let r = 0; r < rows; r ++ ) for ( let c = 0, run = 0; c < columns; c ++ ) {

		// (Within 50 m of the town's buildings, each way.)
		if ( town[ r * columns + c ] > 0.35 ) run = AROUND * 2 + 1;
		if ( run && c >= AROUND ) near[ r * columns + c - AROUND ] = 1;
		if ( run ) run --;

	}
	// (Each bank all of one kind, a wall or grass, by how steep its steep parts are about there: face by face it was a row of teeth. -1 grass, -2 a wall: what's between a bank and level land is never one.)
	const { heights } = ground, slopeAt = ( c, r ) => { const i = r * columns + c; return Math.hypot( heights[ c + 1 < columns ? i + 1 : i ] - heights[ i ], heights[ r + 1 < rows ? i + columns : i ] - heights[ i ] ) / spacing; };
	const wall = ( c, r ) => {

		if ( ! heights ) return true;
		let sum = 0, many = 0;
		for ( let a = Math.max( 0, r - BANK ); a <= Math.min( rows - 1, r + BANK ); a ++ ) for ( let b = Math.max( 0, c - BANK ); b <= Math.min( columns - 1, c + BANK ); b ++ ) { const slope = slopeAt( b, a ); if ( slope > 0.5 ) { sum += slope; many ++; } }
		return sum > many * HELD;

	};
	const rock = names.indexOf( 'rock' ), sea = names.indexOf( 'sea' ), lake = names.indexOf( 'lake' );
	for ( let c = 0; c < columns; c ++ ) for ( let r = 0, last = - 99, next = 0; r < rows; r ++ ) {

		if ( near[ r * columns + c ] ) last = r;
		next = Math.max( next, r );
		while ( next < rows && next <= r + AROUND && ! near[ next * columns + c ] ) next ++;
		const i = r * columns + c, kind = kinds[ i ];
		if ( least[ i ] > 26 || kind === rock || kind === sea || kind === lake || lay[ i * 3 + 2 ] > 1 ) continue;
		if ( r - last <= AROUND || next <= r + AROUND && next < rows ) lay[ i * 3 + 2 ] = wall( c, r ) ? - 2 : - 1;

	}

	return { splat, lay };

}

/**
 * The painted crossings of a built place: where the map has a crosswalk's own line over a street, else on
 * the arms of the junctions with lights, and of a town's others: [ e, n (dm), heading (tenths of a degree),
 * width (dm), how far left of there its street's middle is (dm, where it goes on over others beside it: acrossAll), style, road, m along it ], as the traffic and the walkers take them (roadnet.js).
 * Style: 1 at lights, 0 at none; where they're Britain's (`studs`), 2 a zebra and 3 nothing painted, only the give way line.
 * clearOf( road, k ): how far short of the junction at that point of its line the street's paint stops,
 * [ before it, after it ] (0: as it was).
 */
export function planCrossings( city, field, built ) {

	const { roads } = city, crossings = [], clears = new Map(), arrows = [], hand = drivesOn( city.origin ), { studs = false } = regionOf( city.origin );
	const signals = city.props?.signal ?? [], lit = new Set();
	for ( let i = 0; i + 1 < signals.length; i += 2 ) for ( const dx of [ - 1, 0, 1 ] ) for ( const dy of [ - 1, 0, 1 ] ) lit.add( `${ Math.floor( signals[ i ] / 220 ) + dx },${ Math.floor( signals[ i + 1 ] / 220 ) + dy }` );
	const lines = roads.map( ( [ line ] ) => { const run = [ 0 ]; for ( let k = 2; k < line.length; k += 2 ) run.push( run[ run.length - 1 ] + Math.hypot( line[ k ] - line[ k - 2 ], line[ k + 1 ] - line[ k - 1 ] ) / 10 ); return run; } );
	const taken = new Map(), near = new Map();
	const add = ( road, d, busy, style = null ) => {

		const [ line, width ] = roads[ road ], run = lines[ road ], list = taken.get( road ) ?? [];
		if ( list.some( o => Math.abs( o - d ) < 9 ) ) return false;
		let k = 0;
		while ( k < run.length - 2 && run[ k + 1 ] < d ) k ++;
		const t = ( d - run[ k ] ) / Math.max( 0.01, run[ k + 1 ] - run[ k ] ), x = line[ k * 2 ] + ( line[ k * 2 + 2 ] - line[ k * 2 ] ) * t, y = line[ k * 2 + 1 ] + ( line[ k * 2 + 3 ] - line[ k * 2 + 1 ] ) * t;
		const h = Math.atan2( line[ k * 2 + 2 ] - line[ k * 2 ], line[ k * 2 + 3 ] - line[ k * 2 + 1 ] );
		list.push( d );
		taken.set( road, list );
		// (Two streets run together there, and the other's is painted already: one set of bars, not two through each other.)
		const cell = `${ Math.floor( x / 160 ) },${ Math.floor( y / 160 ) }`, ux = Math.sin( h ), uy = Math.cos( h );
		let twice = false;
		for ( const dx of [ - 1, 0, 1 ] ) for ( const dy of [ - 1, 0, 1 ] ) for ( const o of near.get( `${ Math.floor( x / 160 ) + dx },${ Math.floor( y / 160 ) + dy }` ) ?? [] ) {

			const ex = ( o.x - x ) / 10, ey = ( o.y - y ) / 10;
			if ( Math.abs( ux * o.ux + uy * o.uy ) > 0.8 && Math.abs( ex * ux + ey * uy ) < 4.5 && Math.abs( ex * uy - ey * ux ) < ( width + o.width ) * 0.3 ) twice = true;

		}

		if ( ! twice && style !== 3 ) { if ( ! near.has( cell ) ) near.set( cell, [] ); near.get( cell ).push( { x, y, ux, uy, width } ); }
		crossings.push( [ Math.round( x ), Math.round( y ), Math.round( h * 1800 / Math.PI ), Math.round( width * 10 ), 0, twice ? 3 : style ?? ( busy ? 1 : 0 ), road, d ] );
		return true;

	};

	// The map's own.
	for ( const line of city.crosswalks ?? [] ) for ( let k = 0; k + 3 < line.length; k += 2 ) {

		const ax = line[ k ] / 10, ay = line[ k + 1 ] / 10, bx = line[ k + 2 ] / 10, by = line[ k + 3 ] / 10, long = Math.hypot( bx - ax, by - ay );
		if ( long < 0.5 ) continue;
		const vx = ( bx - ax ) / long, vy = ( by - ay ) / long;
		for ( const s of new Set( [ ...field.listAt( ax, ay ), ...field.listAt( ( ax + bx ) / 2, ( ay + by ) / 2 ), ...field.listAt( bx, by ) ] ) ) {

			const cross = s.ux * vy - s.uy * vx;
			if ( Math.abs( cross ) < 0.7 || s.half < 2.9 || s.deck || s.highway === 1 ) continue;
			// Where the two lines meet.
			const wx = ax - s.ax, wy = ay - s.ay, t = ( wx * vy - wy * vx ) / cross, u = ( wx * s.uy - wy * s.ux ) / cross;
			if ( t < 0 || t > s.long || u < - 1 || u > long + 1 ) continue;
			const x = s.ax + s.ux * t, y = s.ay + s.uy * t;
			if ( field.others( s, x, y )[ 0 ] < 1.2 ) continue;
			let d = 0;
			for ( let i = 0; i < lines[ s.road ].length - 1; i ++ ) { const l = roads[ s.road ][ 0 ]; if ( Math.abs( l[ i * 2 ] / 10 - s.ax ) < 0.01 && Math.abs( l[ i * 2 + 1 ] / 10 - s.ay ) < 0.01 ) d = lines[ s.road ][ i ] + t; }
			const lights = lit.has( `${ Math.floor( x / 22 ) },${ Math.floor( y / 22 ) }` );
			add( s.road, d, lights, studs && ! lights ? 2 : null );

		}

	}

	// The junctions.
	const nodes = new Map();
	roads.forEach( ( [ line, width, kind, heights, , , bored ], road ) => {

		if ( bored === 4 ) return;
		if ( kind === 'path' || width < 6 || heights ) return;
		for ( let k = 0; k < line.length; k += 2 ) {

			const key = `${ line[ k ] },${ line[ k + 1 ] }`, node = nodes.get( key ) ?? { arms: 0, on: [], x: line[ k ] / 10, y: line[ k + 1 ] / 10, wide: 0 };
			node.arms += k === 0 || k === line.length - 2 ? 1 : 2;
			node.wide = Math.max( node.wide, width );
			node.on.push( [ road, k / 2 ] );
			if ( ! roads[ road ][ 7 ] ) node.street = true;
			nodes.set( key, node );

		}

	} );
	for ( const node of nodes.values() ) {

		// (Where slip roads leave a highway nobody walks across.)
		if ( node.arms < 3 || node.on.length < 2 || ! node.street ) continue;
		const signal = lit.has( `${ Math.floor( node.x / 22 ) },${ Math.floor( node.y / 22 ) }` );
		const town = built.sample( built.town, node.x, node.y );
		if ( ! signal && ! ( town > 0.4 && node.wide >= 8 ) ) continue;
		for ( const [ road, k ] of node.on ) for ( const way of [ - 1, 1 ] ) {

			const run = lines[ road ], [ line, width, kind ] = roads[ road ], total = run[ run.length - 1 ], from = run[ k ];
			if ( roads[ road ][ 7 ] === 1 ) continue;
			if ( way < 0 ? k === 0 : k === run.length - 1 ) continue;
			// (Out along it to where the other streets' corners have ended.)
			let d = 0, clear = false;
			for ( d = 3; d < 26; d += 0.5 ) {

				const m = from + way * d;
				if ( m < 2 || m > total - 2 ) break;
				let i = 0;
				while ( i < run.length - 2 && run[ i + 1 ] < m ) i ++;
				const t = ( m - run[ i ] ) / Math.max( 0.01, run[ i + 1 ] - run[ i ] ), x = ( line[ i * 2 ] + ( line[ i * 2 + 2 ] - line[ i * 2 ] ) * t ) / 10, y = ( line[ i * 2 + 1 ] + ( line[ i * 2 + 3 ] - line[ i * 2 + 1 ] ) * t ) / 10;
				const long = Math.hypot( line[ i * 2 + 2 ] - line[ i * 2 ], line[ i * 2 + 3 ] - line[ i * 2 + 1 ] ) || 1, ux = ( line[ i * 2 + 2 ] - line[ i * 2 ] ) / long, uy = ( line[ i * 2 + 3 ] - line[ i * 2 + 1 ] ) / long;
				if ( field.others( { ux, uy, road }, x, y )[ 0 ] > 1.1 ) { clear = true; break; }

			}

			if ( ! clear ) continue;
			const middle = d + 1.9;
			const mine = ( taken.get( road ) ?? [] ).filter( o => ( o - from ) * way > 2 && ( o - from ) * way < middle + 9 );
			// (A street too short past the junction to stop on has none.)
			let c = mine.length ? Math.max( ...mine.map( o => Math.abs( o - from ) ) ) : 0;
			if ( ! c && from + way * ( middle + 5 ) > 0 && from + way * ( middle + 5 ) < total && add( road, from + way * middle, signal && width >= 9, studs ? signal ? 1 : 3 : null ) ) c = middle;
			if ( ! c ) continue;
			const id = `${ road },${ k }`, sides = clears.get( id ) ?? [ 0, 0 ];
			sides[ way < 0 ? 0 : 1 ] = c + 3.1;
			clears.set( id, sides );
			// Turn arrows in the lanes of a wide street coming up to lights.
			const said = ( city.lanes ?? {} )[ line.slice( 0, 4 ).join() ], oneway = ( said?.[ 3 ] ?? 0 ) & 16, section = sectionOf( said );
			if ( section ) {

				// (`way` leads away from the junction: the lanes that come up to it go the other way.)
				const up = section.filter( strip => strip.kind === 'lane' && strip.way === - way ).map( middleOf ).sort( ( a, b ) => way * ( b - a ) );
				if ( signal && up.length > 1 && c + 20 < ( way < 0 ? from : total - from ) ) arrows.push( { road, at: from + way * ( c + 12 ), sign: - way, offs: up.map( x => - x ), lanes: up.map( ( _, i ) => i === 0 ? up.length > 2 ? 'l' : 'lt' : i === up.length - 1 ? 'tr' : 't' ) } );
				continue;

			}

			if ( signal && width >= 13 && ! oneway && c + 20 < ( way < 0 ? from : total - from ) ) {

				const lanes = width >= 21 ? 3 : 2;
				arrows.push( { road, at: from + way * ( c + 12 ), sign: - way, wide: ( width / 2 - ( kind !== 'major' ? 2.3 : 0.4 ) ) / lanes, lanes: lanes === 2 ? [ 'lt', 'tr' ] : hand > 0 ? [ 'l', 't', 'tr' ] : [ 'lt', 't', 'r' ] } );

			}

		}

	}

	// (The others' that go over a street's own middle too: { road: [ m along it ] }.)
	const over = acrossAll( crossings, field );
	crossings.painted = true;
	return { crossings, clearOf: ( road, k ) => clears.get( `${ road },${ k }` ) ?? [ 0, 0 ], on: road => [ ...taken.get( road ) ?? [], ...over.get( road ) ?? [] ], arrows, litAt: ( x, y ) => lit.has( `${ Math.floor( x / 22 ) },${ Math.floor( y / 22 ) }` ) };

}

// Where streets run side by side as one roadway (the halves of an avenue that come together, a slip road alongside), a
// crossing goes right over it from kerb to kerb, not to the end of its own street's part in the middle; the
// other part's own, a few metres on, isn't painted as well.
const SIDE_BY_SIDE = 12;	// m along, that far apart they're one crossing
function acrossAll( crossings, field ) {

	const over = new Map();
	const plain = crossings.map( ( [ x, y, turn, width ] ) => ( { x: x / 10, y: y / 10, ux: Math.sin( turn * Math.PI / 1800 ), uy: Math.cos( turn * Math.PI / 1800 ), half: width / 20 } ) );
	const bins = new Map(), bin = ( x, y ) => `${ Math.floor( x / 32 ) },${ Math.floor( y / 32 ) }`;
	plain.forEach( ( c, i ) => { const key = bin( c.x, c.y ); if ( ! bins.has( key ) ) bins.set( key, [] ); bins.get( key ).push( i ); } );
	// (Whether there's roadway going its way at a spot, and none across it.)
	const open = ( c, x, y ) => {

		let on = false;
		for ( const s of field.listAt( x, y ) ) {

			const d = field.edgeOf( s, x, y ), same = Math.abs( s.ux * c.ux + s.uy * c.uy ) > 0.85;
			if ( ! same && d < 0.5 ) return null;
			if ( same && d < 0.3 && s.half >= 2.9 && ! s.deck && s.highway !== 1 ) on = true;

		}

		return on;

	};
	const reach = ( c, side ) => {

		for ( let o = c.half + 0.5; o < c.half + 26; o += 0.5 ) for ( const a of [ - 1.6, 0, 1.6 ] ) {

			const on = open( c, c.x + c.uy * o * side + c.ux * a, c.y - c.ux * o * side + c.uy * a );
			if ( on === null ) return c.half;
			if ( ! on ) return o - 0.5 > c.half + 1 ? o - 0.5 : c.half;

		}

		return c.half;

	};
	crossings.forEach( ( made, i ) => {

		if ( made[ 5 ] === 3 ) return;
		const c = plain[ i ], right = reach( c, 1 ), left = reach( c, - 1 );
		if ( right === c.half && left === c.half ) return;
		const off = ( right - left ) / 2, half = ( right + left ) / 2, x = c.x + c.uy * off, y = c.y - c.ux * off;
		for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const j of bins.get( bin( x + dx * 32, y + dy * 32 ) ) ?? [] ) {

			const o = plain[ j ], ex = o.x - x, ey = o.y - y;
			if ( j !== i && Math.abs( o.ux * c.ux + o.uy * c.uy ) > 0.85 && Math.abs( ex * c.ux + ey * c.uy ) < SIDE_BY_SIDE && Math.abs( ex * c.uy - ey * c.ux ) < half - 1 ) crossings[ j ][ 5 ] = 3;

		}

		made[ 0 ] = Math.round( x * 10 ); made[ 1 ] = Math.round( y * 10 ); made[ 3 ] = Math.round( half * 20 );
		made[ 4 ] = Math.round( off * 10 );
		for ( let o = - half; o <= half; o += 0.5 ) {

			const px = x + c.uy * o, py = y - c.ux * o;
			for ( const s of field.listAt( px, py ) ) {

				const d = ( px - s.ax ) * s.ux + ( py - s.ay ) * s.uy;
				if ( s.road === made[ 6 ] || s.deck || d < 0 || d > s.long || Math.abs( ( px - s.ax ) * s.uy - ( py - s.ay ) * s.ux ) > 0.3 ) continue;
				const list = over.get( s.road ) ?? [], along = s.run - runFrom( s.road ) + d;
				if ( list.some( at => Math.abs( at - along ) < 2 ) ) continue;
				list.push( along );
				over.set( s.road, list );

			}

		}

	} );
	return over;

}

// Grows a geometry with the attributes named ([ name, size ]), a triangle at a time. Corners that meet are one
// point, lit by all the triangles round it: a place's kerbs and verges are millions of small triangles, and a
// point to each corner of each was 200 MB in the middle of a big city, which a phone hasn't got.
// (How near is the same: position, and everything else a point has.)
const SAME = 0.001;
export class Sheet {

	constructor( extra ) {

		this.position = new Numbers();
		// (Each point's triangles' directions, by their size, added up.)
		this.lean = new Numbers();
		// (Which way a point of a kerb's face looks, or 0 for one of the flat: the two aren't joined.)
		this.side = new Numbers( Int32Array );
		this.index = new Numbers( Uint32Array );
		this.extra = extra.map( ( [ name, size ] ) => ( { name, size, list: new Numbers() } ) );
		// The points by what they are: a table of each one's number + 1 and its hash, side by side (kept apart, each look
		// was a second trip to memory, a fifth of all the time the sidewalks took).
		this.table = new Int32Array( 8192 );

	}

	// Corners [ x, y, z, ...extras in order ]; `up` lights them as lying flat, else as they face, turned
	// toward ( tx, tz ).
	tri( a, b, c, face = null ) {

		const ux = b[ 0 ] - a[ 0 ], uy = b[ 1 ] - a[ 1 ], uz = b[ 2 ] - a[ 2 ], vx = c[ 0 ] - a[ 0 ], vy = c[ 1 ] - a[ 1 ], vz = c[ 2 ] - a[ 2 ];
		let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
		const long = Math.sqrt( nx * nx + ny * ny + nz * nz );
		if ( long < 1e-6 ) return;
		if ( face ? nx * face[ 0 ] + nz * face[ 1 ] < 0 : ny < 0 ) { const d = b; b = c; c = d; nx = - nx; ny = - ny; nz = - nz; }
		// (A kerb's face by eighths of a turn, so a round corner's is smooth and a square one's is not.)
		const side = face ? 1 + Math.round( ( Math.atan2( nz, nx ) / Math.PI + 1 ) * 4 ) % 8 : 0;
		const i = this.corner( a, side, nx, ny, nz ), j = this.corner( b, side, nx, ny, nz ), k = this.corner( c, side, nx, ny, nz );
		if ( i !== j && j !== k && i !== k ) this.index.three( i, j, k );

	}

	corner( p, side, nx, ny, nz ) {

		const { extra, position, lean, table } = this, last = table.length - 2;
		let hash = side;
		for ( let k = 0; k < p.length; k ++ ) hash = Math.imul( hash ^ Math.round( p[ k ] / SAME ), 0x9e3779b1 ) ^ ( hash >>> 15 );
		let at = ( ( hash ^ ( hash >>> 16 ) ) << 1 ) & last, i;
		for ( ; ( i = table[ at ] - 1 ) >= 0; at = ( at + 2 ) & last ) if ( table[ at + 1 ] === hash && this.side.list[ i ] === side && this.same( i, p ) ) break;
		if ( i < 0 ) {

			i = this.side.length;
			position.three( p[ 0 ], p[ 1 ], p[ 2 ] );
			lean.three( 0, 0, 0 );
			// (Room made first: `list` is another one once it's grown.)
			this.side.add( 1 );
			this.side.list[ i ] = side;
			for ( let e = 0, n = 3; e < extra.length; e ++ ) {

				const { size, list } = extra[ e ], to = list.add( size );
				for ( let k = 0; k < size; k ++ ) list.list[ to + k ] = p[ n ++ ];

			}

			table[ at ] = i + 1;
			table[ at + 1 ] = hash;
			if ( i * 4 > table.length ) this.grow();

		}

		lean.list[ i * 3 ] += nx; lean.list[ i * 3 + 1 ] += ny; lean.list[ i * 3 + 2 ] += nz;
		return i;

	}

	same( i, p ) {

		const { extra } = this, at = this.position.list;
		// (A little over: these are kept rounded.)
		for ( let k = 0; k < 3; k ++ ) if ( Math.abs( at[ i * 3 + k ] - p[ k ] ) > SAME * 1.5 ) return false;
		for ( let e = 0, n = 3; e < extra.length; e ++ ) {

			const { size, list } = extra[ e ];
			for ( let k = 0; k < size; k ++ ) if ( Math.abs( list.list[ i * size + k ] - p[ n ++ ] ) > SAME * 1.5 ) return false;

		}

		return true;

	}

	grow() {

		const old = this.table, table = new Int32Array( old.length * 2 ), last = table.length - 2;
		for ( let k = 0; k < old.length; k += 2 ) {

			if ( ! old[ k ] ) continue;
			const hash = old[ k + 1 ];
			let at = ( ( hash ^ ( hash >>> 16 ) ) << 1 ) & last;
			while ( table[ at ] ) at = ( at + 2 ) & last;
			table[ at ] = old[ k ];
			table[ at + 1 ] = hash;

		}

		this.table = table;

	}

	fan( ring, face = null ) {

		for ( let i = 1; i + 1 < ring.length; i ++ ) this.tri( ring[ 0 ], ring[ i ], ring[ i + 1 ], face );

	}

	mesh( material, name ) {

		if ( ! this.index.length ) return null;
		const geometry = new BufferGeometry(), points = this.side.length, lean = this.lean.list;
		// (Whole numbers of 1/127, four to a point, as tiles.js packs them.)
		const normal = new Int8Array( points * 4 );
		for ( let i = 0; i < points; i ++ ) {

			const long = Math.hypot( lean[ i * 3 ], lean[ i * 3 + 1 ], lean[ i * 3 + 2 ] ) || 1;
			for ( let k = 0; k < 3; k ++ ) normal[ i * 4 + k ] = Math.round( lean[ i * 3 + k ] / long * 127 );

		}

		this.table = new Int32Array( 8192 );
		for ( const list of [ this.lean, this.side ] ) list.empty();
		geometry.setAttribute( 'position', new BufferAttribute( taken( this, 'position' ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( normal, 4, true ) );
		for ( const extra of this.extra ) geometry.setAttribute( extra.name, new BufferAttribute( taken( extra, 'list' ), extra.size ) );
		geometry.setIndex( new BufferAttribute( taken( this, 'index' ), 1 ) );
		geometry.computeBoundingBox();
		geometry.computeBoundingSphere();
		return Object.assign( new Mesh( geometry, material ), { name } );

	}

}

/**
 * A piece of sidewalk with a street on either side, [ x, y, m out from the kerb, m along, … ] a corner, cut in two along the
 * line as far from the one as from the other, each half measured by its own street; null where it isn't one.
 * @param s the street it's measured by now; others those its square's corners are nearest to; edgeOf the field's
 */
export function islandHalves( ring, s, others, edgeOf ) {

	const o = others.find( o => o && o.road !== s.road && Math.abs( o.ux * s.uy - o.uy * s.ux ) < 0.5 );
	if ( ! o ) return null;
	const far = ring.map( ( [ x, y ] ) => [ edgeOf( s, x, y ), edgeOf( o, x, y ) ] );
	// (Not where a corner's cut round: that's neither's own edge.)
	if ( ring.some( ( p, i ) => Math.abs( Math.min( ...far[ i ] ) - p[ 2 ] ) > 0.12 ) ) return null;
	const both = ring.map( ( p, i ) => [ ...p, far[ i ][ 1 ] - far[ i ][ 0 ] ] ), last = ring[ 0 ].length;
	const by = ( half, t ) => half.map( p => { const [ x, y ] = p; return [ x, y, edgeOf( t, x, y ), t.run + ( x - t.ax ) * t.ux + ( y - t.ay ) * t.uy, ...p.slice( 4, last ) ]; } );
	return [ by( keep( both, p => p[ last ] ), s ), by( keep( both, p => - p[ last ] ), o ) ];

}

// The part of a ring whose value ( v ) is over 0, cut straight across where it passes it; `cut` takes the cut's ends.
export function keep( ring, value, cut = null ) {

	const out = [], count = ring.length;
	let first = null;
	for ( let i = 0, vb = count ? value( ring[ 0 ] ) : 0; i < count; i ++ ) {

		const a = ring[ i ], b = ring[ i + 1 === count ? 0 : i + 1 ], va = vb;
		vb = value( b );
		if ( va >= 0 ) out.push( a );
		if ( va >= 0 !== vb >= 0 ) {

			const t = va / ( va - vb ), p = a.map( ( v, k ) => v + ( b[ k ] - v ) * t );
			out.push( p );
			if ( cut ) if ( first ) cut.push( first, p ); else first = p;

		}

	}

	return out;

}

/**
 * The sidewalks, kerbs, gutters and verges.
 * @param land build.js's ground's own look: colour, splat, lay, as its points have them (for the verges)
 * @param fill( ring, street ) takes the bits of roadway a street's own strip leaves out (corners, dead ends): [ x, y, z, e, n ], and the stretch nearest: { road, ux, uy }
 * @param surfaceOf( road ) what a street's laid with: anything that's the same for two of one kind
 * @param onLot( e, n ) whether a spot's in a car park: a lane through one has its tarmac beside it, not a verge
 * @return { walks, verges, test( e, n ): whether a spot's on a sidewalk }
 */
export function buildPavement( { roads, size, crossings, field, built, land, at, walkMaterial, landMaterial, fill, surfaceOf = () => 0, onLot = null } ) {

	const walks = new Sheet( [ [ 'uv', 2 ] ] ), verges = new Sheet( [ [ 'color', 3 ], [ 'splat', 4 ], [ 'lay', 4 ] ] );
	const paved = pavedBy( built, field ), highways = field.segments.some( s => s.highway );
	const edge = size.map( v => v / 2 - 14 );

	// The dips at crossings, by 16 m squares; and by street.
	const dipKey = ( cx, cy ) => ( cx + 32768 ) * 65536 + cy + 32768;
	const dips = new Map(), across = new Map();
	for ( const c of crossings ) { if ( ! across.has( c[ 6 ] ) ) across.set( c[ 6 ], [] ); across.get( c[ 6 ] ).push( c ); }
	for ( const [ x, y, turn, width ] of crossings ) {

		const h = turn / 1800 * Math.PI, dip = { x: x / 10, y: y / 10, ux: Math.sin( h ), uy: Math.cos( h ), half: width / 20 }, far = Math.ceil( ( width / 20 + 3.2 ) / 16 );
		for ( let dx = - far; dx <= far; dx ++ ) for ( let dy = - far; dy <= far; dy ++ ) {

			const k = dipKey( Math.floor( x / 160 ) + dx, Math.floor( y / 160 ) + dy );
			if ( ! dips.has( k ) ) dips.set( k, [] );
			dips.get( k ).push( dip );

		}

	}

	const dipAt = ( x, y, out ) => {

		let most = 0;
		const list = dips.get( dipKey( Math.floor( x / 16 ), Math.floor( y / 16 ) ) );
		if ( list ) for ( const d of list ) {

			const dx = x - d.x, dy = y - d.y, along = Math.abs( dx * d.ux + dy * d.uy ), across = Math.abs( dx * d.uy - dy * d.ux );
			if ( along > 2.4 || across > d.half + 3.2 ) continue;
			most = Math.max( most, Math.min( 1, ( 2.4 - along ) / 0.9 ) * Math.max( 0, 1 - Math.max( 0, out ) / 1.7 ) );

		}

		return most;

	};
	const topAt = ( s, x, y, out, foot = field.height( s, x, y ) ) => {

		const top = Math.max( at( x, y ) + TOP, foot + 0.11 );
		const dip = dipAt( x, y, out );
		return dip ? top + ( foot + 0.025 - top ) * dip : top;

	};
	// A verge's corner: the ground's look there (gravel at the edge of a street with no sidewalk).
	const verge = ( x, y, h, s, gravel ) => {

		// (Its place, colour (3 on), splat (6 on), and which way the street runs.)
		const v = [ - x, h, y, 0, 0, 0, 0, 0, 0, 0, - s.ux, s.uy, 0, 0 ];
		built.samples( land.colour, x, y, 3, v, 3 );
		built.samples( land.splat, x, y, 4, v, 6 );
		// (In the middle of a town the paving comes right up to it.)
		if ( gravel ) gravel *= 1 - 0.9 * Math.max( 0, 1 - v[ 6 ] - v[ 7 ] - v[ 8 ] - v[ 9 ] );
		if ( gravel ) { const hold = 1 - gravel; for ( let k = 6; k < 10; k ++ ) v[ k ] *= hold; v[ 9 ] += gravel; v[ 3 ] += ( 0.36 - v[ 3 ] ) * gravel; v[ 4 ] += ( 0.33 - v[ 4 ] ) * gravel; v[ 5 ] += ( 0.28 - v[ 5 ] ) * gravel; }
		v[ 12 ] = built.sample( land.lay, x, y, 3, 2 );
		if ( land.snow ) v[ 13 ] = built.sample( land.snow, x, y, 1, 0 ) / 255;
		return v;

	};

	// (The grid's squares to fill in, each listed once: marked on a sheet the size of the place, as there
	// are hundreds of thousands. Past the sheet's edges there are none.)
	const over = Math.ceil( Math.max( ...size ) / 2 / CELL ) + 48, wide = over * 2 + 2;
	const marked = new Uint8Array( wide * wide ), squares = new Numbers( Int32Array );
	const add = ( cx, cy ) => {

		const at = ( cx + over ) * wide + cy + over;
		if ( cx < - over || cx > over || cy < - over || cy > over || marked[ at ] ) return;
		marked[ at ] = 1;
		squares.two( cx, cy );

	};
	const mark = ( pts, pad ) => {

		let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
		for ( const [ x, y ] of pts ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
		for ( let cx = Math.floor( ( x0 - pad ) / CELL ); cx <= Math.floor( ( x1 + pad ) / CELL ); cx ++ ) for ( let cy = Math.floor( ( y0 - pad ) / CELL ); cy <= Math.floor( ( y1 + pad ) / CELL ); cy ++ ) add( cx, cy );

	};

	// --- the plain stretches ---------------------------------------------------------------
	// A cross section: from the gutter's edge out to the ground: [ x, y, height ] each.
	// (off: how much further out a streetcar's track puts the kerb.)
	const section = ( s, x, y, nx, ny, along, walked, bend, off = 0 ) => {

		const p = out => [ x + nx * ( s.half + off + out ) * bend, y + ny * ( s.half + off + out ) * bend ];
		const own = off ? p( - off ) : null, bed = own && [ ...own, field.laid( s, ...own ) ];
		const k = p( 0 ), foot = field.laid( s, ...k );
		if ( ! walked ) {

			const a = p( 0.55 ), b = p( WALK );
			return { along, walked, off, bed, k, foot, a, b, ah: foot - 0.03, bh: at( ...b ) + 0.015, s };

		}

		const g = p( - GUTTER ), i = p( 0.02 ), m = p( 1.7 ), w = p( WALK ), v = p( WALK + VERGE );
		return { along, walked, off, bed, k, foot, g, low: field.laid( s, ...g ), i, w, v, m, ih: topAt( s, ...i, 0.02, foot ), mh: topAt( s, ...m, 1.7 ), wh: topAt( s, ...w, WALK ), vh: at( ...v ) + 0.01, s };

	};
	const join = ( a, b ) => {

		const { s } = a;
		// (The street's asphalt out to it, under the track.)
		if ( a.off || b.off ) {

			const ring = [ a, b ].flatMap( ( q, i ) => { const two = [ [ ...q.k, q.foot ], q.bed ?? [ ...q.k, q.foot ] ]; return i ? two.reverse() : two; } );
			fill( ring.filter( ( q, i ) => i === 0 || q !== ring[ i - 1 ] && ( q[ 0 ] !== ring[ i - 1 ][ 0 ] || q[ 1 ] !== ring[ i - 1 ][ 1 ] ) ).map( ( [ x, y, h ] ) => [ - x, h - 0.006, y, x, y ] ), s );

		}

		if ( ! a.walked ) {

			if ( onLot && onLot( ...a.a ) && onLot( ...b.a ) ) return;
			// Gravel at the asphalt's edge, then down to the ground.
			const A = verge( ...a.k, a.foot - 0.004, s, 0.95 ), B = verge( ...b.k, b.foot - 0.004, s, 0.95 ), C = verge( ...b.a, b.ah, s, 0.8 ), D = verge( ...a.a, a.ah, s, 0.8 );
			verges.tri( A, B, C ); verges.tri( A, C, D );
			const E = verge( ...a.b, a.bh, s, 0 ), F = verge( ...b.b, b.bh, s, 0 );
			verges.tri( D, C, F ); verges.tri( D, F, E );
			return;

		}

		const c = ( q, y, along, out ) => [ - q[ 0 ], y, q[ 1 ], along, out ];
		const strip = ( p0, h0, o0, p1, h1, o1, key0, key1 ) => {

			const A = c( a[ p0 ], a[ h0 ] + key0, a.along, o0 ), B = c( b[ p0 ], b[ h0 ] + key0, b.along, o0 ), C = c( b[ p1 ], b[ h1 ] + key1, b.along, o1 ), D = c( a[ p1 ], a[ h1 ] + key1, a.along, o1 );
			walks.tri( A, B, C ); walks.tri( A, C, D );

		};
		strip( 'g', 'low', - GUTTER, 'k', 'foot', - 0.003, 0.012, 0.022 );
		const face = [ a.k[ 0 ] - a.g[ 0 ], a.g[ 1 ] - a.k[ 1 ] ];
		const A = c( a.k, a.foot, a.along, 0 ), B = c( b.k, b.foot, b.along, 0 ), C = c( b.i, b.ih, b.along, 0.02 ), D = c( a.i, a.ih, a.along, 0.02 );
		walks.tri( A, B, C, face ); walks.tri( A, C, D, face );
		strip( 'i', 'ih', 0.02, 'm', 'mh', 1.7, 0, 0 );
		strip( 'm', 'mh', 1.7, 'w', 'wh', WALK, 0, 0 );
		const E = verge( ...a.w, a.wh - 0.006, s, 0 ), F = verge( ...b.w, b.wh - 0.006, s, 0 ), G = verge( ...b.v, b.vh, s, 0 ), H = verge( ...a.v, a.vh, s, 0 );
		verges.tri( E, F, G ); verges.tri( E, G, H );

	};
	// Runs of sections, the needless ones between left out.
	const lay = list => {

		let from = 0;
		while ( from < list.length - 1 ) {

			let to = from + 1;
			while ( to + 1 < list.length && list[ to + 1 ].along - list[ from ].along < 26 ) {

				const a = list[ from ], b = list[ to + 1 ], span = b.along - a.along;
				let fits = true;
				for ( let i = from + 1; i <= to && fits; i ++ ) {

					const m = list[ i ], t = ( m.along - a.along ) / span;
					for ( const key of a.walked ? [ 'k', 'w' ] : [ 'k', 'b' ] ) if ( Math.hypot( a[ key ][ 0 ] + ( b[ key ][ 0 ] - a[ key ][ 0 ] ) * t - m[ key ][ 0 ], a[ key ][ 1 ] + ( b[ key ][ 1 ] - a[ key ][ 1 ] ) * t - m[ key ][ 1 ] ) > 0.03 ) fits = false;
					if ( Math.abs( a.off + ( b.off - a.off ) * t - m.off ) > 0.03 ) fits = false;
					for ( const key of a.walked ? [ 'foot', 'low', 'ih', 'mh', 'wh', 'vh' ] : [ 'foot', 'ah', 'bh' ] ) if ( Math.abs( a[ key ] + ( b[ key ] - a[ key ] ) * t - m[ key ] ) > 0.015 ) fits = false;

				}

				if ( ! fits ) break;
				to ++;

			}

			join( list[ from ], list[ to ] );
			from = to;

		}

	};

	const bySegment = new Map();
	for ( const s of field.segments ) { if ( ! bySegment.has( s.road ) ) bySegment.set( s.road, [] ); bySegment.get( s.road ).push( s ); }
	for ( const list of bySegment.values() ) for ( const side of [ - 1, 1 ] ) {

		// Its stations: every 2.5 m, at its bends, and close together at a crossing's dip.
		const stations = [];
		list.forEach( ( s, i ) => {

			const next = list[ i + 1 ], before = list[ i - 1 ];
			const steps = Math.max( 1, Math.ceil( s.long / DRAPE ) ), at_ = [];
			for ( let k = i ? 1 : 0; k <= steps; k ++ ) at_.push( s.long * k / steps );
			for ( const [ x, y, , , off ] of across.get( s.road ) ?? [] ) {

				const d = ( x / 10 - s.ax ) * s.ux + ( y / 10 - s.ay ) * s.uy;
				if ( Math.abs( ( x / 10 - s.ax ) * s.uy - ( y / 10 - s.ay ) * s.ux ) < 0.5 + Math.abs( off ) / 10 ) for ( const o of [ - 2.4, - 1.5, 1.5, 2.4 ] ) if ( d + o > 0.05 && d + o < s.long - 0.05 ) at_.push( d + o );

			}

			at_.sort( ( a, b ) => a - b );
			for ( const d of at_ ) {

				// (Square to the way the street runs there: at a bend, halfway between its two parts.)
				const other = d < 0.01 ? before : d > s.long - 0.01 ? next : null;
				let ux = s.ux, uy = s.uy, bend = 1;
				if ( other ) {

					ux += other.ux; uy += other.uy;
					const long = Math.hypot( ux, uy ) || 1;
					ux /= long; uy /= long;
					bend = 1 / Math.max( 0.5, ux * s.ux + uy * s.uy );

				}

				stations.push( { s, d, x: s.ax + s.ux * d, y: s.ay + s.uy * d, nx: - uy * side, ny: ux * side, bend, along: s.run + d, turn: other ? Math.abs( other.ux * s.uy - other.uy * s.ux ) > 0.5 || other.ux * s.ux + other.uy * s.uy < 0 : false } );

			}

		} );

		let run = [];
		const flush = () => { if ( run.length > 1 ) lay( run ); run = []; };
		let last = null;
		const total = stations.length;
		stations.forEach( ( p, i ) => {

			const { s, x, y, nx, ny, bend } = p;
			const off = field.bedOut( x + nx * s.half, y + ny * s.half, nx, ny ), half = s.half + ( off || 0 );
			const kx = x + nx * half, ky = y + ny * half, wx = x + nx * ( half + WALK ) * bend, wy = y + ny * ( half + WALK ) * bend;
			const end = i === 0 || i === total - 1, inside = Math.abs( x ) < edge[ 0 ] && Math.abs( y ) < edge[ 1 ];
			const [ c0, b0 ] = field.others( s, kx, ky ), [ c1, b1 ] = field.others( s, wx, wy );
			let clean = ! p.turn && c0 > ROUND + 0.4 && c1 > ROUND + 0.4 && b1 > 0.4 && ( b0 > 0.4 || b1 > WALK - 0.4 );
			// (A dead end: its corners rounded by the grid.)
			if ( end && inside && clean && b0 > 1 ) clean = false;
			// (A track that comes in from the side, or goes off to it.)
			if ( off !== off || last && Math.abs( off - last.off ) > 0.15 * Math.max( 1, p.along - last.p.along ) ) clean = false;
			// (The narrow strip between a slip road and what runs beside it: the grid's, in one piece from edge to edge.)
			if ( clean && highways && field.strip( kx, ky ) ) clean = false;
			const now = { p, off: off || 0, clean, walked: paved( s, kx, ky ) };
			if ( last && ( ! last.clean || ! clean ) ) {

				flush();
				const pad = s.half + WALK + VERGE + ( off === 0 && last.off === 0 ? 0 : BESIDE + BED );
				if ( inside ) mark( [ [ last.p.x + last.p.nx * ( s.half - 0.6 ), last.p.y + last.p.ny * ( s.half - 0.6 ) ], [ x + nx * ( s.half - 0.6 ), y + ny * ( s.half - 0.6 ) ], [ last.p.x + last.p.nx * pad, last.p.y + last.p.ny * pad ], [ x + nx * pad, y + ny * pad ] ], ( end || i === 1 ) && ! ( last.clean && clean ) ? 1.2 : 0.2 );

			}

			if ( clean ) {

				// (Where the houses begin or end: the two kinds meet here.)
				if ( run.length && run[ 0 ].walked !== now.walked ) { run.push( section( s, x, y, nx, ny, p.along, run[ 0 ].walked, bend, off ) ); flush(); }
				run.push( section( s, x, y, nx, ny, p.along, now.walked, bend, off ) );

			}

			last = now;

		} );
		flush();
		// Past a dead end, all the way round it.
		for ( const [ s, far ] of [ [ list[ 0 ], false ], [ list[ list.length - 1 ], true ] ] ) {

			const x = s.ax + ( far ? s.ux * s.long : 0 ), y = s.ay + ( far ? s.uy * s.long : 0 );
			if ( Math.abs( x ) > edge[ 0 ] || Math.abs( y ) > edge[ 1 ] ) continue;
			const [ c, b ] = field.others( s, x, y );
			if ( c > 0.5 && b > 0.5 ) mark( [ [ x, y ] ], s.half + WALK + VERGE );

		}

	}

	// Over a stream, straight on along the bridge.
	for ( const [ x, y, dx, dy, half ] of field.short ) {

		const long = Math.hypot( dx, dy ), px = - dy / long, py = dx / long;
		for ( let d = 0; d <= long; d += CELL / 2 ) for ( const side of [ - 1, 1 ] ) for ( let o = half - 0.8; o < half + WALK + CELL / 2; o += CELL / 2 ) add( Math.floor( ( x + dx * d / long + px * o * side ) / CELL ), Math.floor( ( y + dy * d / long + py * o * side ) / CELL ) );

	}

	// --- round the junctions -----------------------------------------------------------------
	// Every corner of the grid's squares there, asked once.
	// (Which of the answers is each corner's, 0 not asked yet; how far from an edge, Infinity nothing near, and from which stretch.)
	const asked = new Uint32Array( wide * wide ), edges = new Numbers( Float64Array ), nearest = [];
	edges.push( Infinity );
	nearest.push( null );
	const corner = ( cx, cy ) => {

		const at = ( cx + over ) * wide + cy + over;
		if ( ! asked[ at ] ) {

			const q = field.near( cx * CELL, cy * CELL );
			asked[ at ] = nearest.push( q ? q.s : null ) - 1;
			edges.push( q ? q.edge : Infinity );

		}

		return asked[ at ];

	};
	const inStrip = ( x, y ) => {

		for ( const s of field.listAt( x, y ) ) {

			const dx = x - s.ax, dy = y - s.ay, t = dx * s.ux + dy * s.uy;
			if ( t > - 0.02 && t < s.long + 0.02 && Math.abs( dx * s.uy - dy * s.ux ) < s.half - 0.02 ) return true;

		}

		return false;

	};
	// Whether some of a piece whose corners all are in strips isn't in any: never if one strip has them all.
	const holed = ring => {

		const [ x0, y0 ] = ring[ 0 ];
		for ( const s of field.listAt( x0, y0 ) ) if ( ring.every( ( [ x, y ] ) => { const dx = x - s.ax, dy = y - s.ay, t = dx * s.ux + dy * s.uy; return t > - 0.02 && t < s.long + 0.02 && Math.abs( dx * s.uy - dy * s.ux ) < s.half - 0.02; } ) ) return false;
		// (Along each of its sides: how much of that each strip has, one after another.)
		for ( let i = 0; i < ring.length; i ++ ) {

			const [ x, y ] = ring[ i ], [ x1, y1 ] = ring[ ( i + 1 ) % ring.length ], spans = [];
			for ( const s of field.listAt( ( x + x1 ) / 2, ( y + y1 ) / 2 ) ) {

				let from = 0, to = 1;
				for ( const [ a, by, low, high ] of [ [ ( x - s.ax ) * s.ux + ( y - s.ay ) * s.uy, ( x1 - x ) * s.ux + ( y1 - y ) * s.uy, 0, s.long ], [ ( x - s.ax ) * s.uy - ( y - s.ay ) * s.ux, ( x1 - x ) * s.uy - ( y1 - y ) * s.ux, - s.half, s.half ] ] ) {

					if ( Math.abs( by ) < 1e-6 ) { if ( a < low || a > high ) to = - 1; continue; }
					const t0 = ( low - a ) / by, t1 = ( high - a ) / by;
					from = Math.max( from, Math.min( t0, t1 ) ); to = Math.min( to, Math.max( t0, t1 ) );

				}

				if ( to > from ) spans.push( [ from, to ] );

			}

			spans.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
			let on = 0.02;
			for ( const [ from, to ] of spans ) if ( from <= on ) on = Math.max( on, to );
			if ( on < 0.98 ) return true;

		}

		return false;

	};
	// Scraps of sidewalk with a street on every side, where several run together: roadway, as it's laid there.
	const scraps = scrapsOf( squares, corner, edges, over, wide );
	const worths = new Float32Array( edges.length ).fill( NaN );
	const worthAt = ( c, cx, cy ) => { let v = worths[ c ]; if ( v !== v ) worths[ c ] = v = paved.worth( cx * CELL, cy * CELL ); return v; };
	// How high the asphalt is at a spot by a stretch: where two streets' strips lie over each other, at a bend between them or a corner, the upper one's; but not from the foot of a wall to the street along its top.
	const footOf = ( s, x, y ) => {

		const own = field.laid( s, x, y );
		let high = own;
		for ( const o of field.listAt( x, y ) ) {

			if ( o === s || o.deck ) continue;
			const dx = x - o.ax, dy = y - o.ay, t = dx * o.ux + dy * o.uy;
			if ( t > - 0.02 && t < o.long + 0.02 && Math.abs( dx * o.uy - dy * o.ux ) < o.half + 0.01 ) { const h = field.laid( o, x, y ); if ( h > high && h < own + LEDGE ) high = h; }

		}

		return high;

	};
	const levels = new Float64Array( edges.length ).fill( NaN );
	const levelAt = ( c, cx, cy ) => { let v = levels[ c ]; if ( v !== v ) levels[ c ] = v = ! nearest[ c ] ? Infinity : edges.list[ c ] < 0 && ! nearest[ c ].deck && field.edgeOf( nearest[ c ], cx * CELL, cy * CELL ) > 0.02 ? field.filled( nearest[ c ], cx * CELL, cy * CELL ) : footOf( nearest[ c ], cx * CELL, cy * CELL ); return v; };
	for ( let n = 0; n < squares.length; n += 2 ) {

		const cx = squares.list[ n ], cy = squares.list[ n + 1 ];
		const c0 = corner( cx, cy ), c1 = corner( cx + 1, cy ), c2 = corner( cx + 1, cy + 1 ), c3 = corner( cx, cy + 1 );
		const e0 = edges.list[ c0 ], e1 = edges.list[ c1 ], e2 = edges.list[ c2 ], e3 = edges.list[ c3 ], far = Math.max( e0, e1, e2, e3 ), least = Math.min( e0, e1, e2, e3 );
		if ( far === Infinity || least > WALK + VERGE ) continue;
		if ( far < - 1.2 && FOUR.every( ( [ i, j ] ) => inStrip( ( cx + i ) * CELL, ( cy + j ) * CELL ) ) && ! holed( FOUR.map( ( [ i, j ] ) => [ ( cx + i ) * CELL, ( cy + j ) * CELL ] ) ) ) continue;
		// (One stretch's measure for all four, so the slabs' lines run straight through the square.)
		const s = nearest[ e0 === least ? c0 : e1 === least ? c1 : e2 === least ? c2 : c3 ];
		const mx = ( cx + 0.5 ) * CELL, my = ( cy + 0.5 ) * CELL;
		const spot = ( i, j, edge ) => { const x = ( cx + i ) * CELL, y = ( cy + j ) * CELL; return [ x, y, edge, s.run + ( x - s.ax ) * s.ux + ( y - s.ay ) * s.uy, 0 ]; };
		const ring = [ spot( 0, 0, e0 ), spot( 1, 0, e1 ), spot( 1, 1, e2 ), spot( 0, 1, e3 ) ];
		// (Where the sidewalk ends partway over a square, it's cut straight across there: by the whole square it ended in saw teeth.)
		let some = false, none = false;
		const four = [ c0, c1, c2, c3 ];
		FOUR.forEach( ( [ i, j ], k ) => { const v = ring[ k ][ 4 ] = worthAt( four[ k ], cx + i, cy + j ); if ( v >= 0 ) some = true; else if ( ring[ k ][ 2 ] < WALK + VERGE ) none = true; } );
		// (Each corner's own height, the same for every square it's in, and between them in the squares: by the square, two beside each other met
		// a few centimetres apart, and the grass showed in the crack. But where a square has a wall in it, by its own street.)
		const l0 = levelAt( c0, cx, cy ), l1 = levelAt( c1, cx + 1, cy ), l2 = levelAt( c2, cx + 1, cy + 1 ), l3 = levelAt( c3, cx, cy + 1 );
		const even = Math.max( l0, l1, l2, l3 ) - Math.min( l0, l1, l2, l3 ) < 0.5;
		const foot = ( x, y ) => {

			if ( ! even ) return footOf( s, x, y );
			const fx = x / CELL - cx, fy = y / CELL - cy;
			return ( l0 + ( l1 - l0 ) * fx ) * ( 1 - fy ) + ( l3 + ( l2 - l3 ) * fx ) * fy;

		};
		// (The sidewalk's top at a corner of a piece: where it ends beside a lane with none it comes down to the paving there, not off a step.)
		const topOf = ( [ x, y, , , worth ], out, low = foot( x, y ) ) => { const h = topAt( s, x, y, out, low ), t = worth / RUN; return t < 1 ? low + 0.02 + ( h - low - 0.02 ) * Math.max( 0, t ) : h; };
		// The roadway the streets' own strips leave out.
		const road = keep( ring, p => - p[ 2 ] );
		// (Between two strips there's a hole with all its corners on one or the other: a sliver of grass in the asphalt.)
		if ( road.length > 2 && ( road.some( p => ! inStrip( p[ 0 ], p[ 1 ] ) ) || holed( road ) ) ) {

			// (Between a street of asphalt and one of stone the line runs along the wider one's edge, and past that as far from the one as from the other: by the square it was saw teeth.)
			const own = surfaceOf( s.road ), k = four.find( c => nearest[ c ] && surfaceOf( nearest[ c ].road ) !== own ), o = k === undefined ? null : nearest[ k ];
			const [ wide, slim ] = o && ( o.half - s.half || o.road - s.road ) > 0 ? [ o, s ] : [ s, o ], last = ring[ 0 ].length;
			const off = o && road.map( p => { const e = field.edgeOf( wide, p[ 0 ], p[ 1 ] ); return [ ...p, Math.max( - e, field.edgeOf( slim, p[ 0 ], p[ 1 ] ) - e ) ]; } );
			for ( const [ part, by ] of o ? [ [ keep( off, p => p[ last ] ), wide ], [ keep( off, p => - p[ last ] ), slim ] ] : [ [ road, s ] ] ) if ( part.length > 2 ) fill( part.map( ( [ x, y ] ) => [ - x, foot( x, y ) - 0.006, y, x, y ] ), by );

		}
		if ( none && ! onLot?.( mx, my ) ) {

			const near = keep( some ? keep( ring, p => - p[ 4 ] ) : ring, p => p[ 2 ] ), out = keep( near, p => WALK - p[ 2 ] );
			if ( out.length > 2 ) verges.fan( out.map( ( [ x, y, e ] ) => {

				const between = highways ? field.strip( x, y ) : null, h = between ? between.h : foot( x, y );
				const t = Math.min( 1, Math.max( 0, ( e - 0.4 ) / ( WALK - 0.4 ) ) ) * ( between ? between.open : 1 );
				return verge( x, y, h - 0.004 + ( at( x, y ) + 0.015 - h ) * t, s, 0.95 * ( 1 - t ) );

			} ) );

		}

		if ( ! some ) continue;
		const ends = [], part = none ? keep( ring, p => p[ 4 ] ) : ring, cut = [], out = keep( part, p => p[ 2 ], cut );
		if ( out.length > 2 ) {

			const top = keep( out, p => WALK - p[ 2 ] ), beyond = keep( keep( out, p => p[ 2 ] - WALK ), p => WALK + VERGE - p[ 2 ] );
			if ( top.length > 2 ) {

				// (On a narrow island each half is laid from its own street's kerb, to a line down its middle: by the square, the slabs' lines ran crooked from one side's to the other's.)
				const laid = top.map( p => [ p[ 0 ], p[ 1 ], p[ 2 ], p[ 3 ], topOf( p, p[ 2 ] ) ] ), halves = islandHalves( laid, s, four.map( c => nearest[ c ] ), field.edgeOf );
				for ( const half of halves ?? [ laid ] ) if ( half.length > 2 ) walks.fan( half.map( ( [ x, y, e, along, h ] ) => [ - x, h, y, along, Math.max( e, 0.02 ) ] ) );

			}

			// (Its end, down to the grass.)
			if ( none ) keep( keep( keep( ring, p => p[ 2 ] ), p => WALK - p[ 2 ] ), p => p[ 4 ], ends );
			if ( ends.length === 2 ) {

				const [ a, b ] = ends, far = ring.reduce( ( p, q ) => q[ 4 ] < p[ 4 ] ? q : p ), low = p => foot( p[ 0 ], p[ 1 ] ) - 0.05, top = p => topOf( p, p[ 2 ] );
				walks.fan( [ [ - a[ 0 ], low( a ), a[ 1 ], a[ 3 ], 0 ], [ - b[ 0 ], low( b ), b[ 1 ], b[ 3 ], 0 ], [ - b[ 0 ], top( b ), b[ 1 ], b[ 3 ], 0.02 ], [ - a[ 0 ], top( a ), a[ 1 ], a[ 3 ], 0.02 ] ], [ ( a[ 0 ] + b[ 0 ] ) / 2 - far[ 0 ], far[ 1 ] - ( a[ 1 ] + b[ 1 ] ) / 2 ] );

			}

			if ( beyond.length > 2 ) verges.fan( beyond.map( p => { const [ x, y, e ] = p, t = ( e - WALK ) / VERGE, h = topOf( p, WALK, field.height( s, x, y ) ) - 0.006; return verge( x, y, h + ( at( x, y ) + 0.01 - h ) * t, s, 0 ); } ) );

		}

		if ( cut.length === 2 ) {

			// The kerb's face along the line, toward the street.
			const [ a, b ] = cut, low = ring.reduce( ( p, q ) => q[ 2 ] < p[ 2 ] ? q : p );
			const mid = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
			walks.fan( [ [ - a[ 0 ], foot( a[ 0 ], a[ 1 ] ), a[ 1 ], a[ 3 ], 0 ], [ - b[ 0 ], foot( b[ 0 ], b[ 1 ] ), b[ 1 ], b[ 3 ], 0 ], [ - b[ 0 ], topOf( b, 0 ), b[ 1 ], b[ 3 ], 0.02 ], [ - a[ 0 ], topOf( a, 0 ), a[ 1 ], a[ 3 ], 0.02 ] ], [ mid[ 0 ] - low[ 0 ], low[ 1 ] - mid[ 1 ] ] );

		}

		const gutter = keep( keep( part, p => - p[ 2 ] ), p => p[ 2 ] + GUTTER );
		if ( gutter.length > 2 ) walks.fan( gutter.map( ( [ x, y, e, along ] ) => [ - x, foot( x, y ) + 0.012 + 0.01 * ( e + GUTTER ) / GUTTER, y, along, Math.min( e, - 0.003 ) ] ) );

	}

	const tiles = [ walks, verges ].map( sheet => sheet.index.length / 3 );
	return {
		walks: walks.mesh( walkMaterial, 'sidewalks' ), verges: verges.mesh( landMaterial, 'land' ),
		test: onPavement( field, paved, scraps.size ? { cell: CELL, over, wide, spots: scraps } : null, at ),
		count: { squares: squares.length / 2, walks: tiles[ 0 ], verges: tiles[ 1 ] },
	};

}

/**
 * How high something laid over the ground lies where a sidewalk may run (a cycleway: build.js): on the sidewalk's top, and down the verge beyond it.
 * @param onWalk whether a spot's on a sidewalk
 * @returns ( e, n, y, over ) => y, or over m above the sidewalk
 */
export const overWalks = ( field, at, onWalk ) => ( e, n, y, over ) => {

	const q = field.near( e, n );
	if ( ! q || q.edge > WALK + VERGE ) return y;
	const { edge, s } = q, t = Math.min( s.long, Math.max( 0, ( e - s.ax ) * s.ux + ( n - s.ay ) * s.uy ) );
	// (Beyond it, whether there's one: just inside its edge.)
	const dx = e - s.ax - s.ux * t, dy = n - s.ay - s.uy * t, far = Math.hypot( dx, dy ) || 1, back = Math.max( 0, edge - WALK + 0.1 ) / far;
	if ( ! onWalk( e - dx * back, n - dy * back ) ) return y;
	const ground = at( e, n ), top = Math.max( ground + TOP, field.height( s, e, n ) + 0.11 );
	return Math.max( y, top + ( ground - top ) * Math.min( 1, Math.max( 0, ( edge - WALK ) / VERGE ) ) + over );

};

// Whether a stretch of street has a sidewalk at a spot. (A wide road has none, except right in a town.)
// (Never a highway's: gravel and grass, whatever's built beside it. Nor on a street's side to a slip road running
// along so near that there's no more than the sidewalk's width between them.)
const pavedBy = ( built, field ) => {

	const highways = field.segments.some( s => s.highway );
	const between = ( s, x, y ) => highways && field.listAt( x, y ).some( o => o.highway && Math.abs( o.ux * s.ux + o.uy * s.uy ) > 0.8 && Math.max( 0, field.edgeOf( o, x, y ) ) + Math.max( 0, field.edgeOf( s, x, y ) ) < WALK + 1.6 );
	const paved = ( s, x, y ) => ! s.highway && s.half >= 2.95 && ( s.walks ? built.sample( built.lived, x, y ) > 0.5 : built.sample( built.town, x, y ) > 0.6 ) && ! between( s, x, y );
	// The same of a spot by any street near it, as a number that passes 0 where its sidewalk ends (m, or near it), so the end can be laid straight.
	paved.worth = ( x, y ) => {

		const list = field.listAt( x, y ), lived = ( built.sample( built.lived, x, y ) - 0.5 ) * 12, town = ( built.sample( built.town, x, y ) - 0.6 ) * 12;
		let most = - 9;
		if ( lived < 0 && town < 0 ) return Math.max( most, lived, town );
		const bed = field.bedAt( x, y );
		for ( const s of list ) {

			if ( s.highway || s.half < 2.95 ) continue;
			const e = field.edgeOf( s, x, y );
			let v = Math.min( WALK + VERGE + 0.3 - Math.min( e, bed ), s.walks ? lived : town );
			if ( highways && v > most ) for ( const o of list ) if ( o.highway && Math.abs( o.ux * s.ux + o.uy * s.uy ) > 0.8 ) v = Math.min( v, Math.max( 0, field.edgeOf( o, x, y ) ) + Math.max( 0, e ) - WALK - 1.6 );
			if ( v > most ) most = v;

		}

		return most;

	};
	return paved;

};

// The grid's corners in scraps of sidewalk too small to stand on: closed in by streets, and nowhere more than SCRAP.wide from one. Their
// edges are set to the roadway's, with the gutter round them.
const SCRAP = { wide: 1.3, long: 16, sliver: 0.35 };
function scrapsOf( squares, corner, edges, over, wide ) {

	// (By corner: 1 a sidewalk's or a verge's, not seen to yet; 2 a street's; 3 seen to.)
	const inside = new Uint8Array( wide * wide ), scraps = new Set(), firsts = new Numbers( Int32Array );
	for ( let n = 0; n < squares.length; n += 2 ) for ( const [ i, j ] of FOUR ) {

		const cx = squares.list[ n ] + i, cy = squares.list[ n + 1 ] + j, k = ( cx + over ) * wide + cy + over;
		if ( inside[ k ] ) continue;
		const open = edges.list[ corner( cx, cy ) ] > 0;
		inside[ k ] = open ? 1 : 2;
		if ( open ) firsts.push( k );

	}

	for ( let f = 0; f < firsts.length; f ++ ) {

		const first = firsts.list[ f ];
		if ( inside[ first ] !== 1 ) continue;
		const group = [ first ];
		inside[ first ] = 3;
		let most = 0, x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
		for ( let g = 0; g < group.length; g ++ ) {

			const k = group[ g ], cx = Math.floor( k / wide ), cy = k % wide;
			most = Math.max( most, edges.list[ corner( cx - over, cy - over ) ] );
			x0 = Math.min( x0, cx ); x1 = Math.max( x1, cx ); y0 = Math.min( y0, cy ); y1 = Math.max( y1, cy );
			for ( const o of [ k - wide, k + wide, k - 1, k + 1 ] ) if ( inside[ o ] === 1 ) { inside[ o ] = 3; group.push( o ); }

		}

		if ( ! ( most < SCRAP.sliver || most < SCRAP.wide && Math.hypot( x1 - x0, y1 - y0 ) * CELL < SCRAP.long ) ) continue;
		// (One that runs on past the squares isn't closed in: the edge of a verge laid in strips, whose last corner was a loose piece of asphalt on the grass.)
		if ( group.some( k => [ k - wide, k + wide, k - 1, k + 1 ].some( o => ! inside[ o ] && edges.list[ corner( Math.floor( o / wide ) - over, o % wide - over ) ] > 0 ) ) ) continue;
		for ( const k of group ) scraps.add( k );

	}

	const set = ( k, edge ) => { const c = corner( Math.floor( k / wide ) - over, k % wide - over ); if ( edges.list[ c ] > edge ) edges.list[ c ] = edge; };
	const open = k => ! scraps.has( k ) && edges.list[ corner( Math.floor( k / wide ) - over, k % wide - over ) ] > 0;
	for ( const k of scraps ) {

		// (Its gutter, but for what's another sidewalk's too.)
		for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) {

			const o = k + i * wide + j;
			if ( scraps.has( o ) || open( o ) || ! inside[ o ] ) continue;
			let shared = false;
			for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) shared ||= open( o + a * wide + b );
			if ( ! shared ) set( o, - 0.6 );

		}

	}

	for ( const k of scraps ) set( k, - 0.6 );
	// (Nor a gutter where two streets' asphalt only just meets, with no kerb anywhere by it: pale patches down the middle of a wide junction.)
	for ( let n = 0; n < squares.length; n += 2 ) for ( const [ i, j ] of FOUR ) {

		const k = ( squares.list[ n ] + i + over ) * wide + squares.list[ n + 1 ] + j + over;
		if ( inside[ k ] !== 2 ) continue;
		inside[ k ] = 4;
		if ( edges.list[ corner( squares.list[ n ] + i, squares.list[ n + 1 ] + j ) ] < - GUTTER ) continue;
		let kerb = false;
		for ( let a = - 1; a <= 1 && ! kerb; a ++ ) for ( let b = - 1; b <= 1 && ! kerb; b ++ ) kerb = inside[ k + a * wide + b ] ? open( k + a * wide + b ) : true;
		if ( ! kerb ) set( k, - 0.6 );

	}

	return scraps;

}

/** How high the asphalt's top is at ( e, n ), to the triangle, or null off it: what's laid in a street (tram rails) neither sinks under it nor floats. */
export const asphaltTop = ( roads, at, trams ) => topOf( streetField( roads, at, trams ) );

export function topOf( field ) {

	return ( e, n ) => {

		let high = null;
		for ( const s of field.listAt( e, n ) ) {

			const dx = e - s.ax, dy = n - s.ay, t = dx * s.ux + dy * s.uy;
			if ( s.deck || t < 0 || t > s.long || Math.abs( dx * s.uy - dy * s.ux ) > s.half ) continue;
			const h = field.laid( s, e, n );
			if ( high === null || h > high ) high = h;

		}

		// (On a corner's own asphalt, between their strips.)
		if ( high !== null ) return high;
		const near = field.near( e, n );
		return near && near.edge < 0 && ! near.s.deck ? field.filled( near.s, e, n ) : null;

	};

}

/** That test for a square shaped in the background (square-shapes.js), made when it's first asked. */
export function pavementTest( roads, at, ground, { town, lived, scraps = null }, trams ) {

	let test = null;
	const made = () => {

		if ( ! test ) { const field = streetField( roads, at, trams ); test = onPavement( field, pavedBy( { town, lived, ...samplerOf( ground ) }, field ), scraps, at ); }
		return test;

	};
	return Object.assign( ( e, n ) => made()( e, n ), { scraps, bed: trams?.length ? ( e, n ) => made().bed( e, n ) : null, top: ( e, n ) => made().top( e, n ), lay: ( e, n ) => made().lay( e, n ) } );

}

// Whether a spot's on one of those scraps (scrapsOf's, by the grid's corners: within `by` cells of one).
const onScrap = ( { cell, over, wide, spots }, e, n, by ) => {

	const x = e / cell + over, y = n / cell + over;
	for ( let i = Math.ceil( x - by ); i <= x + by; i ++ ) for ( let j = Math.ceil( y - by ); j <= y + by; j ++ ) if ( spots.has( i * wide + j ) ) return true;
	return false;

};

/** Whether a spot's on a strip between streets that's laid as roadway, or a streetcar's track beside one: a tree or a light put there stood in the middle of the road. `onWalk` is a built square's. */
export const strandedTest = onWalk => onWalk?.scraps || onWalk?.bed ? ( e, n ) => !! onWalk.scraps && onScrap( onWalk.scraps, e, n, 1 ) || !! onWalk.bed && onWalk.bed( e, n ) < 0.25 : () => false;

/** Whether there's asphalt at a spot, a street's, a corner's or such a strip's. */
export const laidTest = onWalk => { const stranded = strandedTest( onWalk ); return onWalk?.top ? ( e, n ) => onWalk.top( e, n ) !== null || stranded( e, n ) : () => false; };

// How high what's laid at a spot is, or null where that's the ground: the asphalt, the sidewalk, and the slope beside it that comes down to the ground.
const layOf = ( field, at, paved, scraps, top ) => ( e, n ) => {

	const road = top( e, n );
	if ( road !== null ) return road;
	const q = field.near( e, n );
	if ( ! q || q.s.deck || q.edge > WALK + VERGE ) return null;
	if ( scraps && onScrap( scraps, e, n, 0.5 ) ) return field.filled( q.s, e, n );
	if ( ! paved( q.s, e, n ) ) return null;
	const land = at( e, n ), high = Math.max( land + TOP, field.height( q.s, e, n ) + 0.11 );
	return high + ( land - high ) * Math.max( 0, q.edge - WALK ) / VERGE;

};

// Whether a spot's on a sidewalk; `top` is asphaltTop()'s, `lay` layOf()'s. (Made out here because it's kept as long as the city is: made in
// buildPavement() it kept everything that was worked out there with it, 4 MB a square.)
const onPavement = ( field, paved, scraps, at, top = topOf( field ) ) => Object.assign( ( e, n ) => {

	const q = field.near( e, n );
	return !! q && q.edge > 0 && q.edge < WALK && paved( q.s, e, n ) && ! ( scraps && onScrap( scraps, e, n, 0.5 ) );

}, { scraps, bed: field.bedAt, top, lay: layOf( field, at, paved, scraps, top ) } );
