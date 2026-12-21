import { Color, DoubleSide, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshLambertMaterial, Quaternion, Vector2, Vector3, Vector4 } from 'three';
import { addHitFilter } from '../../walk.js';
import { insideRing } from './build.js';
import { Solid } from './district.js';
import { carGeometry, PAINTS } from './extras.js';

// Car parks under buildings, driven into and out of: from a car park entrance on a building's wall
// (parking.js) a ramp goes down inside the building to a hall under it: a concrete floor with
// stalls either side of its aisles, pillars, parked cars, strip lights, a way out up the same ramp.
// The ground and the wall are opened where the ramp goes through them: not drawn there (holed(),
// a test in their shaders) and not driven on or run into there (a hit filter, walk.js). Only the
// first few entrances that have the room get one (MAX: the shaders test every hole).

export const MAX = 8;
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
	const hard = new Solid(), deco = new Solid(), blocks = new Solid();
	const parks = [], spots = [];
	const up = [ 0, 1, 0 ];
	holes = [];
	const cuts = [];

	list.slice( 0, MAX ).forEach( ( { qx, qy, ux, uy, ox, oy, half, y, hall }, index ) => {

		const ix = - ox, iy = - oy, floor = y - DEPTH, roof = floor + HEAD;
		const cars = [];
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

		// The hall: floor, walls (the front one open at the ramp), ceiling.
		const l0 = hall.shift - hall.wide / 2, l1 = hall.shift + hall.wide / 2, w0 = RUN, w1 = RUN + hall.deep;
		hard.quad( P( l0, w0, floor ), P( l1, w0, floor ), P( l1, w1, floor ), P( l0, w1, floor ), up, FLOOR );
		deco.quad( P( l0, w0, roof ), P( l1, w0, roof ), P( l1, w1, roof ), P( l0, w1, roof ), up, CEILING, 0.86 );
		if ( - half - l0 > 0.05 ) wall( [ l0, w0 ], [ - half, w0 ], floor, roof, 0.9 );
		if ( l1 - half > 0.05 ) wall( [ half, w0 ], [ l1, w0 ], floor, roof, 0.9 );
		wall( [ l0, w1 ], [ l1, w1 ], floor, roof, 0.96 );
		wall( [ l0, w0 ], [ l0, w1 ], floor, roof, 0.84 );
		wall( [ l1, w0 ], [ l1, w1 ], floor, roof, 0.84 );
		// The way out, signed in green over the ramp's foot; a lift's doors on the back wall.
		deco.quad( P( - 0.8, w0 + 0.06, roof - 0.5 ), P( 0.8, w0 + 0.06, roof - 0.5 ), P( 0.8, w0 + 0.06, roof - 0.1 ), P( - 0.8, w0 + 0.06, roof - 0.1 ), up, 0x1f9d55 );
		deco.quad( P( - 0.45, w0 + 0.08, roof - 0.36 ), P( 0.45, w0 + 0.08, roof - 0.36 ), P( 0.45, w0 + 0.08, roof - 0.24 ), P( - 0.45, w0 + 0.08, roof - 0.24 ), up, 0xf4f4f0 );
		for ( const s of [ - 1, 1 ] ) deco.quad( P( s * 0.06, w1 - 0.06, floor ), P( s * 1.0, w1 - 0.06, floor ), P( s * 1.0, w1 - 0.06, floor + 2.1 ), P( s * 0.06, w1 - 0.06, floor + 2.1 ), up, 0x8f979e, 0.9 );
		deco.quad( P( - 1.25, w1 - 0.05, floor ), P( 1.25, w1 - 0.05, floor ), P( 1.25, w1 - 0.05, floor + 2.3 ), P( - 1.25, w1 - 0.05, floor + 2.3 ), up, 0x3b4046 );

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

					deco.quad( P( near, w - 0.05, lines ), P( far, w - 0.05, lines ), P( far, w + 0.05, lines ), P( near, w + 0.05, lines ), up, LINE );
					if ( w + STALL * 2 > w1 - back + 0.01 ) deco.quad( P( near, w + STALL - 0.05, lines ), P( far, w + STALL - 0.05, lines ), P( far, w + STALL + 0.05, lines ), P( near, w + STALL + 0.05, lines ), up, LINE );
					// A pillar at the head of every third line, a wheel stop's width in.
					if ( k % 3 === 0 ) {

						const [ e, n ] = E( far - side * 0.3, w );
						hard.box( e, n, floor, floor + 0.9, new Vector2( ux, uy ), 0.26, 0.26, YELLOW );
						hard.box( e, n, floor + 0.9, roof, new Vector2( ux, uy ), 0.25, 0.25, WALL );

					}

					const seed = index * 977 + m * 131 + side * 17 + k;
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

		// What's open for it.
		const at = P( 0, 0, 0 ), axis = { x: at[ 0 ], z: at[ 2 ], ux: - ux, uz: uy, ix: - ix, iz: iy };
		const cut = { ...axis, half: half + 0.02, w0: - 0.25, w1: RUN + 0.05, top: y + HEAD + 0.05 };
		cuts.push( cut );
		holes.push( { ...cut, w0: - 0.6 }, { ...axis, x: P( hall.shift, 0, 0 )[ 0 ], z: P( hall.shift, 0, 0 )[ 2 ], half: hall.wide / 2, w0: RUN, w1: RUN + hall.deep, top: y + HEAD + 0.3 } );
		const [ me, mn ] = E( 0, RUN / 2 ), [ he, hn ] = E( hall.shift, RUN + hall.deep / 2 ), [ oe, on ] = E( 0, - 14 );
		if ( cars.length ) parks.push( { cars, e: he, n: hn, half: Math.hypot( hall.wide, hall.deep ) / 2 } );
		spots.push( { out: [ oe, on ], heading: Math.atan2( ix, iy ), ramp: [ me, mn ], hall: [ he, hn ], floor, ground: y, size: [ hall.wide, hall.deep ] } );

	} );

	const paint = new MeshBasicMaterial( { vertexColors: true, side: DoubleSide } );
	if ( hard.position.length ) {

		const mesh = hard.mesh( paint, 'parkade' );
		mesh.userData.parkade = true;
		colliders.add( mesh );

	}

	if ( deco.position.length ) group.add( deco.mesh( paint, 'parkade-fittings' ) );
	if ( blocks.position.length ) {

		const mesh = blocks.mesh( new MeshBasicMaterial( { colorWrite: false, depthWrite: false } ), 'parkade-cars-solid' );
		mesh.userData.parkade = true;
		colliders.add( mesh );

	}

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

	return { group, colliders, count: { parkades: spots.length, cars: count }, spots, cuts, carCells };

}

// Leaves a material undrawn in the ramps' ways through (buildParkades' `cuts`): the ground's and
// the walls' materials, which the ramps go down through.
export function holed( material, cuts ) {

	const a = [], b = [], c = [];
	for ( let i = 0; i < MAX; i ++ ) {

		const h = cuts[ i ];
		a.push( h ? new Vector4( h.x, h.z, h.ux, h.uz ) : new Vector4() );
		b.push( h ? new Vector4( h.ix, h.iz, h.half, h.w1 ) : new Vector4() );
		c.push( h ? new Vector2( h.w0, h.top ) : new Vector2() );

	}

	if ( material.userData.holes ) {

		Object.assign( material.userData.holes, { a, b, c } );
		for ( const key of [ 'a', 'b', 'c' ] ) if ( material.userData.holeUniforms ) material.userData.holeUniforms[ key ].value = material.userData.holes[ key ];
		return;

	}

	material.userData.holes = { a, b, c };
	const before = material.onBeforeCompile;
	material.onBeforeCompile = ( shader, renderer ) => {

		before?.call( material, shader, renderer );
		const held = material.userData.holes;
		material.userData.holeUniforms = { a: shader.uniforms.holeA = { value: held.a }, b: shader.uniforms.holeB = { value: held.b }, c: shader.uniforms.holeC = { value: held.c } };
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
