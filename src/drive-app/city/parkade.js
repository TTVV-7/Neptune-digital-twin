import { Color, DoubleSide, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshLambertMaterial, Quaternion, Vector2, Vector3, Vector4 } from 'three';
import { useFastRaycast } from '../../raycast.js';
import { addHitFilter } from '../../walk.js';
import { insideRing } from './build.js';
import { Solid } from './district.js';
import { carGeometry, PAINTS } from './extras.js';

// Car parks under buildings, driven into and out of: from a car park entrance on a building's wall
// (parking.js) a ramp goes down inside the building to a hall under it: a concrete floor with
// stalls either side of its aisles, pillars, parked cars, strip lights, a way out up the same ramp.
// The ground and the wall are opened where the ramp goes through them: not drawn there (holed(),
// a test in their shaders) and not driven on or run into there (a hit filter, walk.js). A deep
// enough hall has another one under it, down a second ramp among its stalls. A hall reaches as far
// as it needs to under the street and the buildings beside its own, as real ones do. Every entrance
// with the room has one, made as it's come near (update): MOST of them stand at a time, and the
// shaders test only the MAX nearest the camera (openNear).

const MAX = 8;
export const MOST = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 ? 8 : 16;
const NEAR = 240, FAR = 320;	// m off: made, and put away again
const DEPTH = 3.3, SLOPE = 0.2, RUN = DEPTH / SLOPE, HEAD = 2.7;
const DEEP = 5.2, AISLE = 6.4, MODULE = DEEP * 2 + AISLE, STALL = 2.6, CROSS = 6.5;
const FLOOR = 0x5c5e60, WALL = 0xb9b7b0, CEILING = 0x7d7d79, LIGHT = 0xfffbe6, LINE = 0xe6e6e0, YELLOW = 0xe0b820;
const COVER = 0.15;	// the least ground over a hall's ceiling
const BANDS = [ 0x2f6fb5, 0xc4472d, 0x3f8f58, 0xd08a1c, 0x7a4fa8 ];
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

// What's open: each ramp's way through the ground and the walls, up to its ceiling (which goes down
// with it), and its hall, up to its own: nothing of the ground's or a building's is drawn in either,
// nor driven on or run into.
let holes = [];
const inHole = ( h, x, y, z ) => {

	if ( y > h.top ) return false;
	const dx = x - h.x, dz = z - h.z, l = dx * h.ux + dz * h.uz, w = dx * h.ix + dz * h.iz;
	if ( w > h.w0 - 0.35 && w < h.w1 && Math.abs( l ) < h.half ) return y < h.top - SLOPE * Math.max( 0, w );
	return w >= h.w1 && w < h.w2 && l > h.l0 && l < h.l1 && y < h.roof;

};
// (A tunnel's own floor stays: a subway deep under a hall is still there to stand on.)
addHitFilter( hit => holes.length === 0 || hit.object.userData.parkade || hit.object.name.startsWith( 'tunnel' ) || ! holes.some( h => inHole( h, hit.point.x, hit.point.y, hit.point.z ) ) );

/**
 * The hall that fits under a building in from a way in on its wall, or null.
 * @param entry { qx, qy: the middle of the way in; ux, uy: along the wall; ox, oy: out from it;
 *   half: half its width; f: the building's footprint; y: the ground's height at it }
 * @param around what's round it: { at: the ground's height at ( e, n ); built: is ( e, n ) in a
 *   building; below: is there a tunnel or a station at ( e, n, height ); taken: the halls there are }
 */
export function fitParkade( { qx, qy, ux, uy, ox, oy, half, f, y = 0 }, { at = null, built = null, below = null, taken = [] } = {} ) {

	if ( half < 1.9 || f.wet || f.house || f.top - f.foot < 3.6 ) return null;
	// (Spots over a rectangle, no more than 3 m apart: l along the wall, w in from it.)
	const every = ( l0, l1, w0, w1, test ) => {

		const a = Math.max( 1, Math.ceil( ( l1 - l0 ) / 3 ) ), b = Math.max( 1, Math.ceil( ( w1 - w0 ) / 3 ) );
		for ( let j = 0; j <= b; j ++ ) for ( let i = 0; i <= a; i ++ ) { const l = l0 + ( l1 - l0 ) * i / a, w = w0 + ( w1 - w0 ) * j / b; if ( ! test( qx + ux * l - ox * w, qy + uy * l - oy * w, w ) ) return false; }
		return true;

	};
	const inOwn = ( e, n ) => insideRing( f.p, e, n );
	// The ramp's ceiling is over the ground for its first 13 m or so: it's indoors that far.
	const under = ( e, n, w ) => at ? at( e, n ) > y + 0.07 + HEAD - SLOPE * w + COVER : w > HEAD / SLOPE + 1;
	if ( ! every( - half - 0.3, half + 0.3, 0.6, 4, inOwn ) || ! every( - half - 0.3, half + 0.3, 4, RUN, ( e, n, w ) => inOwn( e, n ) || built?.( e, n ) || under( e, n, w ) ) ) return null;
	const clear = ( e, n, w ) => ! below || [ - 0.5, - 2, - 3.5 ].every( h => ! below( e, n, y - DEPTH * Math.min( 1, w / RUN ) + HEAD + h ) );
	if ( ! every( - half, half, 1, RUN, clear ) ) return null;
	const box = ( l0, l1, w0, w1 ) => ( { c: [ qx + ux * ( l0 + l1 ) / 2 - ox * ( w0 + w1 ) / 2, qy + uy * ( l0 + l1 ) / 2 - oy * ( w0 + w1 ) / 2 ], a: [ ux, uy ], b: [ - ox, - oy ], l: ( l1 - l0 ) / 2, w: ( w1 - w0 ) / 2 } );
	const ramp = box( - half, half, 0, RUN );
	if ( taken.some( t => crosses( ramp, t, 0.4 ) ) ) return null;
	// (How deep down it's clear of what's under it: two levels, or one.)
	for ( const deep of [ 38, 30, 22, 15 ] ) for ( const wide of [ MODULE * 2 + 1, MODULE + AISLE + 1, MODULE + 1 ] ) for ( const shift of [ 0, wide / 2 - MODULE / 2 - 0.5, - wide / 2 + MODULE / 2 + 0.5 ] ) {

		const l0 = shift - wide / 2, l1 = shift + wide / 2, w0 = RUN, w1 = RUN + deep, hall = box( l0, l1, w0, w1 );
		if ( taken.some( t => crosses( hall, t, 0.4 ) ) ) continue;
		if ( ! at && ! every( l0 - 1.5, l1 + 1.5, w0, w1 + 1.5, inOwn ) ) continue;
		if ( at && ! every( l0, l1, w0, w1, ( e, n ) => at( e, n ) > y - DEPTH + HEAD + COVER ) ) continue;
		if ( ! every( l0, l1, w0, w1, clear ) ) continue;
		const two = deep >= 30 && ( ! below || every( l0, l1, w0, w1, ( e, n ) => ! below( e, n, y - DEPTH * 2 + 0.2 ) && ! below( e, n, y - DEPTH * 2 + 1.6 ) ) );
		return { deep, wide, shift, two, boxes: [ ramp, hall ] };

	}

	return null;

}

// Whether two rectangles cross, or come within `gap` m of it: { c: middle, a, b: its two ways, l, w: half its size each way }.
function crosses( p, q, gap ) {

	const dx = q.c[ 0 ] - p.c[ 0 ], dy = q.c[ 1 ] - p.c[ 1 ];
	return [ p.a, p.b, q.a, q.b ].every( ( [ x, y ] ) => {

		const reach = r => r.l * Math.abs( r.a[ 0 ] * x + r.a[ 1 ] * y ) + r.w * Math.abs( r.b[ 0 ] * x + r.b[ 1 ] * y );
		return Math.abs( dx * x + dy * y ) < reach( p ) + reach( q ) + gap;

	} );

}

/**
 * @param list the ways in that have a hall: { qx, qy, ux, uy, ox, oy, half, y (the ground at the
 *   way in), hall: fitParkade's }
 * @param near where to begin ( east, north ): the ones round it are made at once
 * @returns { group, colliders, count, spots, cuts, zone, update( east, north ): called as it's driven,
 *   cars( add, drop ): who's told of each hall's parked cars as it's made and put away }
 */
export function buildParkades( list, near = [ 0, 0 ] ) {

	const group = new Group();
	group.name = 'parkades';
	const colliders = new Group();
	colliders.name = 'parkades';
	const spots = [], parks = [];
	const paint = new MeshBasicMaterial( { vertexColors: true, side: DoubleSide } ), unseen = new MeshBasicMaterial( { colorWrite: false, depthWrite: false } );
	holes = [];
	const cuts = [], up = [ 0, 1, 0 ];
	const geometry = carGeometry(), material = new MeshLambertMaterial( { vertexColors: true } );
	let count = 0, told = null, asked = null;
	list.forEach( ( entry, index ) => parks.push( plan( entry, index ) ) );
	if ( parks.length ) { update( ...near, 3 ); }

	return { group, colliders, count: { parkades: spots.length, get cars() { return count; } }, spots, cuts, zone, update, cars };

	// What's known of one before it's made: where it is, for the ones who ask.
	function plan( { qx, qy, ux, uy, ox, oy, half, y, hall }, index ) {

		const ix = - ox, iy = - oy, floor = y - DEPTH, top = y + 0.07;
		const E = ( l, w ) => [ qx + ux * l + ix * w, qy + uy * l + iy * w ];
		const l0 = hall.shift - hall.wide / 2, l1 = hall.shift + hall.wide / 2, w1 = RUN + hall.deep;
		const well = hall.two ?? hall.deep >= 30 ? wellOf( l0, l1, RUN ) : null, levels = well ? [ floor, floor - DEPTH ] : [ floor ];
		spots.push( { levels, well: well && [ E( ( well.l0 + well.l1 ) / 2, well.w0 - 3 ), E( ( well.l0 + well.l1 ) / 2, well.w1 + 3 ) ], out: E( 0, - 14 ), heading: Math.atan2( ix, iy ), ramp: E( 0, RUN / 2 ), hall: E( hall.shift, RUN + hall.deep / 2 ), floor, ground: y, size: [ hall.wide, hall.deep ] } );
		return {
			entry: list[ index ], index, qx, qy, ux, uy, ix, iy, half, top, floor, l0, l1, w1, well, levels, reach: RUN + hall.deep + hall.wide, made: null,
			hole: { x: - qx, z: qy, ux: - ux, uz: uy, ix: - ix, iz: iy, half: half + 0.02, w0: - 0.25, w1: RUN + 0.02, top: y + HEAD + 0.05, l0, l1, w2: w1, roof: floor + HEAD + 0.05 },
		};

	}

	// The ones near ( e, n ) made, `most` of them now, and the ones far off put away.
	function update( e, n, most = 1 ) {

		if ( asked && ! asked.more && Math.hypot( asked.e - e, asked.n - n ) < 12 ) return;
		const away = p => Math.hypot( p.qx + p.ix * 20 - e, p.qy + p.iy * 20 - n );
		const order = parks.map( p => [ away( p ), p ] ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] ).slice( 0, MOST );
		// (One's made at the start however far off it is, so what it's drawn with is ready before the drive.)
		const wanted = order.filter( ( [ d, p ], i ) => d < NEAR || ! asked && i === 0 || p.made && d < FAR ), keep = new Set( wanted.map( w => w[ 1 ] ) );
		for ( const p of parks ) if ( p.made && ! keep.has( p ) ) putAway( p );
		let left = most;
		for ( const [ , p ] of wanted ) if ( ! p.made && left -- > 0 ) p.made = make( p );
		asked = { e, n, more: left < 0 };

	}

	function putAway( p ) {

		for ( const mesh of p.made.meshes ) { mesh.removeFromParent(); mesh.geometry !== geometry && mesh.geometry.dispose(); mesh.dispose?.(); }
		for ( const cell of p.made.cells ) { count -= cell.list.length; told?.drop( cell ); }
		cuts.splice( cuts.indexOf( p.hole ), 1 );
		holes = holes.filter( h => h !== p.hole );
		p.made = looked = null;

	}

	// Who swaps the parked cars for the library's models when the camera's near (models.js).
	function cars( add, drop ) {

		told = { add, drop };
		for ( const p of parks ) for ( const cell of p.made?.cells ?? [] ) add( cell );

	}

	function make( { entry: { qx, qy, ux, uy, ox, oy, half, y, hall }, index, well, levels, hole } ) {

		const parks = [], meshes = [];

		const ix = - ox, iy = - oy, floor = y - DEPTH;
		const hard = new Solid(), deco = new Solid(), blocks = new Solid();
		const E = ( l, w ) => [ qx + ux * l + ix * w, qy + uy * l + iy * w ];
		const P = ( l, w, h ) => { const [ e, n ] = E( l, w ); return [ - e, h, n ]; };
		const band = BANDS[ index % BANDS.length ];
		// (A wall from the floor at h0 to h1, between two spots; its band of colour at waist height.)
		const wall = ( a, b, h0, h1, shade, banded = true ) => {

			const steps = banded && h1 - h0 > 1.6 ? [ [ h0, h0 + 1, WALL ], [ h0 + 1, h0 + 1.35, band ], [ h0 + 1.35, h1, WALL ] ] : [ [ h0, h1, WALL ] ];
			for ( const [ y0, y1, hex ] of steps ) hard.quad( P( ...a, y0 ), P( ...b, y0 ), P( ...b, y1 ), P( ...a, y1 ), up, hex, shade );

		};

		// The ramp: a sill at the way in, then down, its walls and its ceiling going down with it.
		const top = y + 0.07;
		hard.quad( P( - half, - 0.7, top ), P( half, - 0.7, top ), P( half, 0, top ), P( - half, 0, top ), up, FLOOR );
		const steps = 5;
		for ( let k = 0; k < steps; k ++ ) {

			const w0 = RUN * k / steps, w1 = RUN * ( k + 1 ) / steps, y0 = top + ( floor - top ) * k / steps, y1 = top + ( floor - top ) * ( k + 1 ) / steps;
			hard.quad( P( - half, w0, y0 ), P( half, w0, y0 ), P( half, w1, y1 ), P( - half, w1, y1 ), up, FLOOR, 0.92 + 0.06 * ( k % 2 ) );
			for ( const s of [ - 1, 1 ] ) hard.quad( P( s * half, w0, y0 ), P( s * half, w1, y1 ), P( s * half, w1, y1 + HEAD ), P( s * half, w0, y0 + HEAD ), up, WALL, 0.8 );
			deco.quad( P( - half, w0, y0 + HEAD ), P( half, w0, y0 + HEAD ), P( half, w1, y1 + HEAD ), P( - half, w1, y1 + HEAD ), up, CEILING, 0.8 );
			// A strip light over each piece, and the line down its middle.
			const wm = ( w0 + w1 ) / 2, ym = ( y0 + y1 ) / 2 + HEAD - 0.04;
			deco.quad( P( - 0.9, wm - 0.12, ym ), P( 0.9, wm - 0.12, ym ), P( 0.9, wm + 0.12, ym ), P( - 0.9, wm + 0.12, ym ), up, LIGHT );
			deco.quad( P( - 0.07, w0 + 0.4, y0 + ( y1 - y0 ) * 0.12 + 0.03 ), P( 0.07, w0 + 0.4, y0 + ( y1 - y0 ) * 0.12 + 0.03 ), P( 0.07, w1 - 0.4, y1 - ( y1 - y0 ) * 0.12 + 0.03 ), P( - 0.07, w1 - 0.4, y1 - ( y1 - y0 ) * 0.12 + 0.03 ), up, YELLOW );

		}

		// The ramp on down to a second level, in place of a row of stalls.
		const l0 = hall.shift - hall.wide / 2, l1 = hall.shift + hall.wide / 2, w0 = RUN, w1 = RUN + hall.deep;
				levels.forEach( storey );
		if ( well ) {

			const low = floor - DEPTH, { l0: a, l1: b, w0: c, w1: d } = well, bits = 5;
			for ( let k = 0; k < bits; k ++ ) {

				const wa = c + ( d - c ) * k / bits, wb = c + ( d - c ) * ( k + 1 ) / bits, ya = floor - DEPTH * k / bits, yb = floor - DEPTH * ( k + 1 ) / bits;
				hard.quad( P( a, wa, ya ), P( b, wa, ya ), P( b, wb, yb ), P( a, wb, yb ), up, FLOOR, 0.92 + 0.06 * ( k % 2 ) );
				for ( const l of [ a, b ] ) hard.quad( P( l, wa, low ), P( l, wb, low ), P( l, wb, floor + 0.95 ), P( l, wa, floor + 0.95 ), up, WALL, 0.84 );
				deco.quad( P( ( a + b ) / 2 - 0.07, wa + 0.4, ya - ( ya - yb ) * 0.12 + 0.03 ), P( ( a + b ) / 2 + 0.07, wa + 0.4, ya - ( ya - yb ) * 0.12 + 0.03 ), P( ( a + b ) / 2 + 0.07, wb - 0.4, yb + ( ya - yb ) * 0.12 + 0.03 ), P( ( a + b ) / 2 - 0.07, wb - 0.4, yb + ( ya - yb ) * 0.12 + 0.03 ), up, YELLOW );

			}

			// (The rail over its far end, and the edge of the floor it goes under.)
			hard.quad( P( a, d, low + HEAD ), P( b, d, low + HEAD ), P( b, d, floor + 0.95 ), P( a, d, floor + 0.95 ), up, YELLOW, 0.9 );
			hard.quad( P( a, c + 0.02, low ), P( b, c + 0.02, low ), P( b, c + 0.02, floor - 0.02 ), P( a, c + 0.02, floor - 0.02 ), up, WALL, 0.8 );

		}

		function storey( floor, level ) {

			const roof = floor + HEAD, lower = level > 0, cars = [];
			// The hall: floor, walls (the front one open at the ramp), ceiling.
			// (All of a level but the second ramp's way through it.)
			const sheet = ( into, h, hex, shade, open ) => { for ( const [ a, b, c, d ] of open ? [ [ l0, l1, w0, well.w0 ], [ l0, well.l0, well.w0, well.w1 ], [ well.l1, l1, well.w0, well.w1 ], [ l0, l1, well.w1, w1 ] ] : [ [ l0, l1, w0, w1 ] ] ) if ( b - a > 0.01 && d - c > 0.01 ) into.quad( P( a, c, h ), P( b, c, h ), P( b, d, h ), P( a, d, h ), up, hex, shade ); };
			sheet( hard, floor, FLOOR, 1, well && ! lower );
			sheet( deco, roof, CEILING, 0.86, well && lower );
			if ( lower ) wall( [ l0, w0 ], [ l1, w0 ], floor, roof, 0.9 );
			else {

				if ( - half - l0 > 0.05 ) wall( [ l0, w0 ], [ - half, w0 ], floor, roof, 0.9 );
				if ( l1 - half > 0.05 ) wall( [ half, w0 ], [ l1, w0 ], floor, roof, 0.9 );

			}

			wall( [ l0, w1 ], [ l1, w1 ], floor, roof, 0.96 );
			wall( [ l0, w0 ], [ l0, w1 ], floor, roof, 0.84 );
			wall( [ l1, w0 ], [ l1, w1 ], floor, roof, 0.84 );
			// The way out, signed in green over the ramp's foot; a lift's doors on the back wall.
			if ( ! lower ) deco.quad( P( - 0.8, w0 + 0.06, roof - 0.5 ), P( 0.8, w0 + 0.06, roof - 0.5 ), P( 0.8, w0 + 0.06, roof - 0.1 ), P( - 0.8, w0 + 0.06, roof - 0.1 ), up, 0x1f9d55 );
			// (Its back plain, as it's driven in under; EXIT on its front, read from in the hall.)
			if ( ! lower ) deco.quad( P( - 0.82, w0 + 0.03, roof - 0.52 ), P( 0.82, w0 + 0.03, roof - 0.52 ), P( 0.82, w0 + 0.03, roof ), P( - 0.82, w0 + 0.03, roof ), up, 0x8d8b85 );
			if ( ! lower ) [ [ 7, 4, 7, 4, 7 ], [ 5, 5, 2, 5, 5 ], [ 7, 2, 2, 2, 7 ], [ 7, 2, 2, 2, 2 ] ].forEach( ( rows, g ) => rows.forEach( ( bits, r ) => { for ( let c = 0; c < 3; c ++ ) if ( bits >> 2 - c & 1 ) { const l = ( ux * iy - uy * ix > 0 ? - 1 : 1 ) * ( ( g * 4 + c ) * 0.07 - 0.525 ), n = ux * iy - uy * ix > 0 ? - 0.07 : 0.07, h = roof - 0.19 - r * 0.055; deco.quad( P( l, w0 + 0.08, h ), P( l + n, w0 + 0.08, h ), P( l + n, w0 + 0.08, h + 0.055 ), P( l, w0 + 0.08, h + 0.055 ), up, 0xf4f4f0 ); } } ) );
			for ( const s of [ - 1, 1 ] ) deco.quad( P( s * 0.06, w1 - 0.06, floor ), P( s * 1.0, w1 - 0.06, floor ), P( s * 1.0, w1 - 0.06, floor + 2.1 ), P( s * 0.06, w1 - 0.06, floor + 2.1 ), up, 0x8f979e, 0.9 );
			deco.quad( P( - 1.25, w1 - 0.05, floor ), P( 1.25, w1 - 0.05, floor ), P( 1.25, w1 - 0.05, floor + 2.3 ), P( - 1.25, w1 - 0.05, floor + 2.3 ), up, 0x3b4046 );
			// Which level it is, in big figures beside the lift.
			[ [ 7, 5, 7, 4, 4 ], lower ? [ 7, 1, 7, 4, 7 ] : [ 2, 6, 2, 2, 7 ] ].forEach( ( rows, g ) => rows.forEach( ( bits, r ) => { for ( let c = 0; c < 3; c ++ ) if ( bits >> 2 - c & 1 ) { const l = ( ux * iy - uy * ix > 0 ? 1 : - 1 ) * ( ( g * 4 + c ) * 0.17 - 3.1 ), h = floor + 2 - r * 0.2; deco.quad( P( l, w1 - 0.04, h ), P( l + 0.17, w1 - 0.04, h ), P( l + 0.17, w1 - 0.04, h + 0.2 ), P( l, w1 - 0.04, h + 0.2 ), up, band ); } } ) );

			// Aisles running in from the ramp's line, stalls either side, a cross aisle at the front
			// (and at the back of the deeper halls); pillars between the rows of stalls.
			const back = hall.deep >= 22 ? CROSS : 0.4;
			const lines = floor + 0.02;
			for ( let m = Math.floor( l0 / MODULE ) - 1; m <= Math.ceil( l1 / MODULE ) + 1; m ++ ) {

				const mid = m * MODULE;
				// (The aisle's arrows: in on the right, as it's driven.)
				for ( let w = w0 + CROSS + 3; w < w1 - back - 3; w += 9 ) for ( const s of [ - 1, 1 ] ) {

					const a = mid + s * AISLE / 4;
					if ( a < l0 + 1 || a > l1 - 1 ) continue;
					deco.quad( P( a - 0.09, w - 1.1, lines ), P( a + 0.09, w - 1.1, lines ), P( a + 0.09, w + 0.5, lines ), P( a - 0.09, w + 0.5, lines ), up, LINE );
					const tip = s > 0 ? w - 1.1 : w + 0.5, base = s > 0 ? w - 0.4 : w - 0.2;
					deco.quad( P( a, tip + ( s > 0 ? - 0.5 : 0.5 ), lines ), P( a + 0.42, base, lines ), P( a, base + ( s > 0 ? - 0.15 : 0.15 ), lines ), P( a - 0.42, base, lines ), up, LINE );

				}

				for ( const side of [ - 1, 1 ] ) {

					const near = mid + side * AISLE / 2, far = near + side * DEEP;
					if ( Math.min( near, far ) < l0 + 0.2 || Math.max( near, far ) > l1 - 0.2 ) continue;
					for ( let w = w0 + CROSS, k = 0; w + STALL <= w1 - back + 0.01; w += STALL, k ++ ) {

						// (Not where the ramp between the levels is.)
						if ( well && Math.min( near, far ) < well.l1 - 0.1 && Math.max( near, far ) > well.l0 + 0.1 && w < well.w1 + ( lower ? 6 : 0.4 ) ) continue;

						deco.quad( P( near, w - 0.05, lines ), P( far, w - 0.05, lines ), P( far, w + 0.05, lines ), P( near, w + 0.05, lines ), up, LINE );
						if ( w + STALL * 2 > w1 - back + 0.01 ) deco.quad( P( near, w + STALL - 0.05, lines ), P( far, w + STALL - 0.05, lines ), P( far, w + STALL + 0.05, lines ), P( near, w + STALL + 0.05, lines ), up, LINE );
						// A pillar at the head of every third line, a wheel stop's width in.
						if ( k % 3 === 0 ) {

							const [ e, n ] = E( far - side * 0.3, w );
							hard.box( e, n, floor, floor + 0.9, new Vector2( ux, uy ), 0.26, 0.26, YELLOW );
							hard.box( e, n, floor + 0.9, roof, new Vector2( ux, uy ), 0.25, 0.25, WALL );

						}

						const seed = index * 977 + ( lower ? 5003 : 0 ) + m * 131 + side * 17 + k;
						if ( hash( seed, 1 ) < 0.6 ) {

							const [ e, n ] = E( ( near + far ) / 2 + side * 0.15, w + STALL / 2 );
							cars.push( [ e, floor + 0.01, n, Math.atan2( ux, uy ) + ( hash( seed, 2 ) < 0.65 ? 0 : Math.PI ) + ( side > 0 ? 0 : Math.PI ) + ( hash( seed, 3 ) - 0.5 ) * 0.05, PAINTS[ Math.floor( hash( seed, 4 ) * PAINTS.length ) ], 0.92 + hash( seed, 5 ) * 0.14 ] );
							// (Solid: a box where it stands, run into, not drawn.)
							blocks.box( e, n, floor, floor + 1.35, new Vector2( ux, uy ), 2.15, 0.9, FLOOR );

						}

					}

				}

				// Strip lights along the aisle, a brighter floor under each.
				if ( mid > l0 + 1 && mid < l1 - 1 ) for ( let w = w0 + 3; w < w1 - 1.5; w += 6.5 ) {

					deco.quad( P( mid - 0.14, w - 1.1, roof - 0.04 ), P( mid + 0.14, w - 1.1, roof - 0.04 ), P( mid + 0.14, w + 1.1, roof - 0.04 ), P( mid - 0.14, w + 1.1, roof - 0.04 ), up, LIGHT );
					deco.quad( P( mid - 2.2, w - 2.4, floor + 0.01 ), P( mid + 2.2, w - 2.4, floor + 0.01 ), P( mid + 2.2, w + 2.4, floor + 0.01 ), P( mid - 2.2, w + 2.4, floor + 0.01 ), up, FLOOR, 1.16 );

				}

			}

			const [ he, hn ] = E( hall.shift, RUN + hall.deep / 2 );
			if ( cars.length ) parks.push( { cars, e: he, n: hn, half: Math.hypot( hall.wide, hall.deep ) / 2 } );

		}

		const add = ( into, solid, material, name ) => {

			if ( ! solid.position.length ) return;
			const mesh = solid.mesh( material, name );
			if ( into === colliders ) { mesh.userData.parkade = true; useFastRaycast( mesh ); }
			into.add( mesh );
			mesh.updateWorldMatrix( false, false );
			meshes.push( mesh );

		};
		add( colliders, hard, paint, 'parkade' );
		add( group, deco, paint, 'parkade-fittings' );
		add( colliders, blocks, unseen, 'parkade-cars-solid' );
		// What's open for it.
		cuts.push( hole );
		holes.push( hole );
		looked = null;

		// The parked cars, a mesh for each level: plain ones, swapped for the library's models near by.
		const cells = [];
		const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), v = new Vector3(), axis = new Vector3( 0, 1, 0 ), colour = new Color();
		for ( const { cars, e, n, half } of parks ) {

			const mesh = new InstancedMesh( geometry, material, cars.length );
			cars.forEach( ( [ ce, y, cn, heading, hex, size ], i ) => {

				q.setFromAxisAngle( axis, - heading );
				mesh.setMatrixAt( i, m.compose( v.set( - ce, y, cn ), q, s.setScalar( size ) ) );
				mesh.setColorAt( i, colour.setHex( hex ) );

			} );
			mesh.computeBoundingSphere();
			mesh.name = 'parkade-cars';
			group.add( mesh );
			mesh.updateWorldMatrix( false, false );
			meshes.push( mesh );
			count += cars.length;
			cells.push( { cell: { mesh }, x: - e, z: n, half, list: cars } );
			told?.add( cells[ cells.length - 1 ] );

		}

		return { meshes, cells };

	}

	// Where in one a spot is, as tunnels.js's zone() says it, or null.
	function zone( e, n, h ) {

		for ( const p of parks ) {

			if ( ! p.made ) continue;
			const de = e - p.qx, dn = n - p.qy;
			if ( Math.abs( de ) > p.reach || Math.abs( dn ) > p.reach || h > p.top + HEAD + 0.5 || h < p.floor - DEPTH - 1 ) continue;
			const l = de * p.ux + dn * p.uy, w = de * p.ix + dn * p.iy, tell = ( floor, ceiling ) => ( { kind: 'parkade', name: '', floor, ceiling, roofed: true, out: w, half: 3 } );
			if ( w < 0.2 || w > p.w1 ) continue;
			if ( w < RUN ) { const floor = p.top + ( p.floor - p.top ) * w / RUN; if ( Math.abs( l ) < p.half && h > floor - 1 && h < floor + HEAD + 0.3 ) return tell( floor, floor + HEAD ); continue; }
			if ( l < p.l0 || l > p.l1 ) continue;
			const { well } = p;
			if ( well && l > well.l0 && l < well.l1 && w > well.w0 && w < well.w1 ) return tell( p.floor - DEPTH * ( w - well.w0 ) / ( well.w1 - well.w0 ), p.floor + HEAD );
			const floor = p.levels.length > 1 && h < p.floor - 0.6 ? p.levels[ 1 ] : p.floor;
			if ( h > floor - 1 && h < floor + HEAD + 0.3 ) return tell( floor, floor + HEAD );

		}

		return null;

	}

}

// The row of stalls the ramp between the levels takes: the farthest from the way in.
function wellOf( l0, l1, w0 ) {

	let best = null;
	for ( let m = Math.floor( l0 / MODULE ) - 1; m <= Math.ceil( l1 / MODULE ) + 1; m ++ ) for ( const side of [ - 1, 1 ] ) {

		const near = m * MODULE + side * AISLE / 2, far = near + side * DEEP, a = Math.min( near, far ), b = Math.max( near, far );
		if ( a < l0 + 0.2 || b > l1 - 0.2 || best && Math.abs( a + b ) <= Math.abs( best.l0 + best.l1 ) + 0.1 ) continue;
		best = { l0: a + 0.3, l1: b - 0.3, w0: w0 + CROSS, w1: w0 + CROSS + RUN };

	}

	return best;

}

// The ways through the shaders look at: the MAX nearest the camera.
const held = { a: Array.from( { length: MAX }, () => new Vector4() ), b: Array.from( { length: MAX }, () => new Vector4() ), c: Array.from( { length: MAX }, () => new Vector2() ), d: Array.from( { length: MAX }, () => new Vector4() ) };
let looked = null;
export function openNear( cuts, x, z ) {

	if ( looked && looked.cuts === cuts && Math.hypot( looked.x - x, looked.z - z ) < 15 ) return;
	looked = { cuts, x, z };
	const near = cuts.length > MAX ? cuts.slice().sort( ( p, q ) => Math.hypot( p.x - x, p.z - z ) - Math.hypot( q.x - x, q.z - z ) ) : cuts;
	for ( let i = 0; i < MAX; i ++ ) {

		const h = near[ i ];
		if ( ! h ) { held.a[ i ].set( 0, 0, 0, 0 ); held.b[ i ].set( 0, 0, 0, 0 ); held.c[ i ].set( 0, 0 ); held.d[ i ].set( 0, 0, 0, 0 ); continue; }
		held.a[ i ].set( h.x, h.z, h.ux, h.uz );
		held.b[ i ].set( h.ix, h.iz, h.half, h.w1 );
		held.c[ i ].set( h.w0, h.top );
		held.d[ i ].set( h.l0, h.l1, h.w2, h.roof );

	}

}

// Leaves a material undrawn in the ramps' ways through (openNear's): the ground's and the walls'
// materials, which the ramps go down through.
export function holed( material ) {

	if ( material.userData.holed ) return;
	material.userData.holed = true;
	const before = material.onBeforeCompile;
	material.onBeforeCompile = ( shader, renderer ) => {

		before?.call( material, shader, renderer );
		shader.uniforms.holeA = { value: held.a };
		shader.uniforms.holeB = { value: held.b };
		shader.uniforms.holeC = { value: held.c };
		shader.uniforms.holeD = { value: held.d };
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nvarying vec3 vHoleAt;' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvHoleAt = ( modelMatrix * vec4( position, 1.0 ) ).xyz;' );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
varying vec3 vHoleAt;
uniform vec4 holeA[ ${ MAX } ];
uniform vec4 holeB[ ${ MAX } ];
uniform vec2 holeC[ ${ MAX } ];
uniform vec4 holeD[ ${ MAX } ];
` )
			.replace( '#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
for ( int i = 0; i < ${ MAX }; i ++ ) {
	if ( vHoleAt.y > holeC[ i ].y ) continue;
	vec2 holeV = vHoleAt.xz - holeA[ i ].xy;
	float holeL = dot( holeV, holeA[ i ].zw ), holeW = dot( holeV, holeB[ i ].xy );
	if ( abs( holeL ) < holeB[ i ].z && holeW > holeC[ i ].x && holeW < holeB[ i ].w && vHoleAt.y < holeC[ i ].y - ${ SLOPE.toFixed( 2 ) } * max( 0.0, holeW ) ) discard;
	if ( holeW >= holeB[ i ].w && holeW < holeD[ i ].z && holeL > holeD[ i ].x && holeL < holeD[ i ].y && vHoleAt.y < holeD[ i ].w ) discard;
}
` );

	};
	// (Its own program: a material that names its program, as the walls' does, would keep the one
	// compiled without the holes.)
	const key = material.customProgramCacheKey;
	material.customProgramCacheKey = () => `${ key.call( material ) }:holed`;
	material.needsUpdate = true;

}
