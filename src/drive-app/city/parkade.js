import { Color, DoubleSide, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshLambertMaterial, Quaternion, Vector2, Vector3, Vector4 } from 'three';
import { addHitFilter } from '../../walk.js';
import { insideRing } from './build.js';
import { Solid } from './district.js';
import { carGeometry, PAINTS } from './extras.js';

// Car parks under buildings, driven into and out of: from a car park entrance on a building's wall
// (parking.js) a ramp goes down inside the building to a hall under it: a concrete floor with
// stalls either side of its aisles, pillars, parked cars, strip lights, a way out up the same ramp.
// The ground and the wall are opened where the ramp goes through them: not drawn there (holed(),
// a test in their shaders) and not driven on or run into there (a hit filter, walk.js). A deep
// enough hall has another one under it, down a second ramp among its stalls. The nearest entrances
// to the city's start that have the room get one, MOST of them; the shaders test only the MAX
// nearest the camera (openNear).

const MAX = 8;
export const MOST = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 ? 12 : 24;
const DEPTH = 3.3, SLOPE = 0.2, RUN = DEPTH / SLOPE, HEAD = 2.7;
const DEEP = 5.2, AISLE = 6.4, MODULE = DEEP * 2 + AISLE, STALL = 2.6, CROSS = 6.5;
const FLOOR = 0x5c5e60, WALL = 0xb9b7b0, CEILING = 0x7d7d79, LIGHT = 0xfffbe6, LINE = 0xe6e6e0, YELLOW = 0xe0b820;
const BANDS = [ 0x2f6fb5, 0xc4472d, 0x3f8f58, 0xd08a1c, 0x7a4fa8 ];
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

// What's open: the ramps' ways through the ground and the walls (`cut`, also not drawn) and the
// halls (only not driven on from above). Each is a box: a rectangle on plan, up to a height.
let holes = [];
addHitFilter( hit => {

	if ( holes.length === 0 || hit.object.userData.parkade ) return true;
	const { x, y, z } = hit.point;
	for ( const h of holes ) {

		if ( y > h.top ) continue;
		const dx = x - h.x, dz = z - h.z, l = dx * h.ux + dz * h.uz, w = dx * h.ix + dz * h.iz;
		if ( Math.abs( l ) < h.half && w > h.w0 && w < h.w1 ) return false;

	}

	return true;

} );

/**
 * The hall that fits under a building in from a way in on its wall, or null.
 * @param entry { qx, qy: the middle of the way in; ux, uy: along the wall; ox, oy: out from it;
 *   half: half its width; f: the building's footprint }
 */
export function fitParkade( { qx, qy, ux, uy, ox, oy, half, f } ) {

	if ( half < 2.2 || f.wet || f.house || f.parkade || f.carRoof || f.top - f.foot < 8 ) return null;
	// (All of a rectangle in the building, with a margin: l along the wall, w in from it.)
	const holds = ( l0, l1, w0, w1, margin ) => {

		for ( let l = l0 - margin; l <= l1 + margin + 0.01; l += Math.max( 1, ( l1 - l0 + margin * 2 ) / Math.ceil( ( l1 - l0 + margin * 2 ) / 3 ) ) ) for ( let w = w0; w <= w1 + margin + 0.01; w += Math.max( 1, ( w1 - w0 + margin ) / Math.ceil( ( w1 - w0 + margin ) / 3 ) ) ) {

			if ( ! insideRing( f.p, qx + ux * l - ox * w, qy + uy * l - oy * w ) ) return false;

		}

		return true;

	};

	if ( ! holds( - half, half, 0.6, RUN, 0.8 ) ) return null;
	for ( const deep of [ 38, 30, 22, 15 ] ) for ( const wide of [ MODULE * 2 + 1, MODULE + AISLE + 1, MODULE + 1 ] ) for ( const shift of [ 0, wide / 2 - MODULE / 2 - 0.5, - wide / 2 + MODULE / 2 + 0.5 ] ) {

		if ( holds( shift - wide / 2, shift + wide / 2, RUN, RUN + deep, 1.5 ) ) return { deep, wide, shift };

	}

	return null;

}

/**
 * @param list the ways in that have a hall: { qx, qy, ux, uy, ox, oy, half, y (the ground at the
 *   way in), hall: fitParkade's }
 * @returns { group, colliders, count, spots }
 */
export function buildParkades( list ) {

	const group = new Group();
	group.name = 'parkades';
	const colliders = new Group();
	const parks = [], spots = [];
	const up = [ 0, 1, 0 ], insides = [];
	const paint = new MeshBasicMaterial( { vertexColors: true, side: DoubleSide } ), unseen = new MeshBasicMaterial( { colorWrite: false, depthWrite: false } );
	holes = [];
	const cuts = [];

	list.slice( 0, MOST ).forEach( ( { qx, qy, ux, uy, ox, oy, half, y, hall }, index ) => {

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
		const well = hall.deep >= 30 ? wellOf( l0, l1, w0 ) : null, levels = well ? [ floor, floor - DEPTH ] : [ floor ];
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

		// What's open for it.
		const at = P( 0, 0, 0 ), axis = { x: at[ 0 ], z: at[ 2 ], ux: - ux, uz: uy, ix: - ix, iz: iy };
		const cut = { ...axis, half: half + 0.02, w0: - 0.25, w1: RUN + 0.05, top: y + HEAD + 0.05 };
		cuts.push( cut );
		holes.push( { ...cut, w0: - 0.6 }, { ...axis, x: P( hall.shift, 0, 0 )[ 0 ], z: P( hall.shift, 0, 0 )[ 2 ], half: hall.wide / 2, w0: RUN, w1: RUN + hall.deep, top: y + HEAD + 0.3 } );
		const [ me, mn ] = E( 0, RUN / 2 ), [ he, hn ] = E( hall.shift, RUN + hall.deep / 2 ), [ oe, on ] = E( 0, - 14 );
		if ( hard.position.length ) {

			const mesh = hard.mesh( paint, 'parkade' );
			mesh.userData.parkade = true;
			colliders.add( mesh );

		}

		if ( deco.position.length ) group.add( deco.mesh( paint, 'parkade-fittings' ) );
		if ( blocks.position.length ) {

			const mesh = blocks.mesh( unseen, 'parkade-cars-solid' );
			mesh.userData.parkade = true;
			colliders.add( mesh );

		}

		insides.push( { qx, qy, ux, uy, ix, iy, half, top, floor, l0, l1, w1, well, levels, reach: RUN + hall.deep + hall.wide } );
		spots.push( { levels, well: well && [ E( ( well.l0 + well.l1 ) / 2, well.w0 - 3 ), E( ( well.l0 + well.l1 ) / 2, well.w1 + 3 ) ], out: [ oe, on ], heading: Math.atan2( ix, iy ), ramp: [ me, mn ], hall: [ he, hn ], floor, ground: y, size: [ hall.wide, hall.deep ] } );

	} );

	// The parked cars, a mesh for each hall: plain ones, which models.js swaps for the library's
	// models when the camera's near (its carCells, as extras.js's car parks give).
	const carCells = [];
	let count = 0;
	const geometry = carGeometry(), material = new MeshLambertMaterial( { vertexColors: true } );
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
		count += cars.length;
		carCells.push( { cell: { mesh }, x: - e, z: n, half, list: cars } );

	}

	return { group, colliders, count: { parkades: spots.length, cars: count }, spots, cuts, carCells, zone };

	// Where in one a spot is, as tunnels.js's zone() says it, or null.
	function zone( e, n, h ) {

		for ( const p of insides ) {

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
const held = { a: Array.from( { length: MAX }, () => new Vector4() ), b: Array.from( { length: MAX }, () => new Vector4() ), c: Array.from( { length: MAX }, () => new Vector2() ) };
let looked = null;
export function openNear( cuts, x, z ) {

	if ( looked && looked.cuts === cuts && Math.hypot( looked.x - x, looked.z - z ) < 15 ) return;
	looked = { cuts, x, z };
	const near = cuts.length > MAX ? cuts.slice().sort( ( p, q ) => Math.hypot( p.x - x, p.z - z ) - Math.hypot( q.x - x, q.z - z ) ) : cuts;
	for ( let i = 0; i < MAX; i ++ ) {

		const h = near[ i ];
		if ( ! h ) { held.a[ i ].set( 0, 0, 0, 0 ); held.b[ i ].set( 0, 0, 0, 0 ); held.c[ i ].set( 0, 0 ); continue; }
		held.a[ i ].set( h.x, h.z, h.ux, h.uz );
		held.b[ i ].set( h.ix, h.iz, h.half, h.w1 );
		held.c[ i ].set( h.w0, h.top );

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
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nvarying vec3 vHoleAt;' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvHoleAt = ( modelMatrix * vec4( position, 1.0 ) ).xyz;' );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
varying vec3 vHoleAt;
uniform vec4 holeA[ ${ MAX } ];
uniform vec4 holeB[ ${ MAX } ];
uniform vec2 holeC[ ${ MAX } ];
` )
			.replace( '#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
for ( int i = 0; i < ${ MAX }; i ++ ) {
	vec2 holeD = vHoleAt.xz - holeA[ i ].xy;
	float holeL = dot( holeD, holeA[ i ].zw ), holeW = dot( holeD, holeB[ i ].xy );
	if ( abs( holeL ) < holeB[ i ].z && holeW > holeC[ i ].x && holeW < holeB[ i ].w && vHoleAt.y < holeC[ i ].y ) discard;
}
` );

	};
	// (Its own program: a material that names its program, as the walls' does, would keep the one
	// compiled without the holes.)
	const key = material.customProgramCacheKey;
	material.customProgramCacheKey = () => `${ key.call( material ) }:holed`;
	material.needsUpdate = true;

}
