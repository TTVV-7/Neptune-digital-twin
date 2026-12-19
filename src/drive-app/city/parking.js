import { DoubleSide, Group, MeshLambertMaterial, Vector2 } from 'three';
import { Solid } from './district.js';
import { buildParkades, fitParkade, MAX } from './parkade.js';

// The ways into the car parks:
// - at each car park entrance OpenStreetMap has (make-extras.py's `entrances`), on the wall of the
//   building it leads into or under: a dark opening in a concrete frame, a striped height bar hung
//   across it, a blue P sign, an asphalt apron out from it, and one of three kinds by the
//   building: low walls either side of a ramp going down with a roller shutter half up; a barrier
//   arm and a ticket machine; or the plain opening;
// - up to the stores with cars on their roofs (build.js's `carRoof`): a ramp along the longest
//   wall with room beside it, from the ground to the roof, a parapet on its open side.
// The ramps up are driven on; so are the first few ways in under the buildings that have the room
// (parkade.js: a ramp down to a hall of stalls), nearest `near` first. The rest are a look.

const CONCRETE = 0xb4b2ac, DARK = 0x0c0d0e, ASPHALT = 0x3a3b3e;
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

/**
 * @param extras make-extras.py's file (its `entrances`)
 * @param at the ground's height at (east, north)
 * @param footprints build.js's footprints
 * @param built district.js's buildingTest; roadsNear build.js's roadGrid; onWalk streets.js's walkTest
 */
export function buildParking( extras, at, footprints, { built = () => false, roadsNear = () => false, nearestRoad = () => null, onWalk = null, skip = null, near = [ 0, 0 ] } = {} ) {

	const group = new Group();
	group.name = 'parking';
	const solid = new Solid(), flat = new Solid();
	const count = { entrances: 0, ramps: 0 }, spots = [];
	const up = [ 0, 1, 0 ];

	// The buildings by 40 m square, to find the wall an entrance is on.
	const grid = new Map();
	for ( const f of footprints ?? [] ) {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const v of f.p ) { x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y ); }
		for ( let x = Math.floor( ( x0 - 14 ) / 40 ); x <= Math.floor( ( x1 + 14 ) / 40 ); x ++ ) for ( let y = Math.floor( ( y0 - 14 ) / 40 ); y <= Math.floor( ( y1 + 14 ) / 40 ); y ++ ) {

			const key = `${ x },${ y }`;
			if ( ! grid.has( key ) ) grid.set( key, [] );
			grid.get( key ).push( f );

		}

	}

	const found = [];
	for ( const [ index, [ e10, n10, storeys ] ] of ( extras?.entrances ?? [] ).entries() ) {

		const e = e10 / 10, n = n10 / 10;
		if ( skip?.( e, n ) ) continue;
		// The nearest wall long enough for a way in.
		let best = null;
		for ( const f of grid.get( `${ Math.floor( e / 40 ) },${ Math.floor( n / 40 ) }` ) ?? [] ) {

			if ( f.house || f.wet || f.top - f.foot < 3.2 ) continue;
			f.p.forEach( ( a, i ) => {

				const b = f.p[ ( i + 1 ) % f.p.length ], d = a.distanceTo( b );
				if ( d < 5 ) return;
				const ux = ( b.x - a.x ) / d, uy = ( b.y - a.y ) / d;
				const t = Math.min( d - 2.4, Math.max( 2.4, ( e - a.x ) * ux + ( n - a.y ) * uy ) );
				const qx = a.x + ux * t, qy = a.y + uy * t, gap = Math.hypot( e - qx, n - qy );
				if ( gap < 12 && ( ! best || gap < best.gap ) ) best = { gap, qx, qy, ux, uy, side: f.ccw ? 1 : - 1, wide: Math.min( 6, d - 0.8, t * 2 - 0.4, ( d - t ) * 2 - 0.4 ), f };

			} );

		}

		if ( ! best || best.wide < 3.2 ) continue;
		const { qx, qy, ux, uy, side, f } = best;
		const ox = uy * side, oy = - ux * side;
		if ( built( qx + ox * 2.5, qy + oy * 2.5, f ) ) continue;
		found.push( { index, storeys, best, ox, oy } );

	}

	// The halls under the nearest of them that have room for one.
	const under = [];
	for ( const entry of [ ...found ].sort( ( a, b ) => Math.hypot( a.best.qx - near[ 0 ], a.best.qy - near[ 1 ] ) - Math.hypot( b.best.qx - near[ 0 ], b.best.qy - near[ 1 ] ) ) ) {

		if ( under.length >= MAX ) break;
		const { best, ox, oy } = entry;
		// (Not two under one building, where their halls would cross.)
		if ( under.some( u => u.f === best.f ) ) continue;
		const hall = fitParkade( { ...best, ox, oy, half: best.wide / 2 } );
		if ( hall ) under.push( entry.under = { qx: best.qx, qy: best.qy, ux: best.ux, uy: best.uy, ox, oy, half: best.wide / 2, hall, f: best.f } );

	}

	for ( const { index, storeys, best, ox, oy, under: down } of found ) {

		const { qx, qy, ux, uy, f } = best;
		count.entrances ++;
		if ( index % 45 === 7 ) spots.push( [ 'in', Math.round( qx + ox * 14 ), Math.round( qy + oy * 14 ), Math.round( Math.atan2( - ox, - oy ) * 100 ) / 100 ] );
		const along = new Vector2( ux, uy ), out = new Vector2( ox, oy );
		const half = best.wide / 2, y = Math.min( at( qx - ux * half, qy - uy * half ), at( qx + ux * half, qy + uy * half ) ) + ( onWalk?.( qx + ox, qy + oy ) ? 0.36 : 0 );
		const high = 2.7;
		if ( down ) down.y = y;
		const spot = ( l, w ) => [ qx + ux * l + ox * w, qy + uy * l + oy * w ];
		const put = ( l, w, y0, y1, dir, hl, hw, hex ) => { const [ pe, pn ] = spot( l, w ); solid.box( pe, pn, y + y0, y + y1, dir, hl, hw, hex ); };
		// The opening, its frame, the floor running in.
		if ( ! down ) put( 0, 0.05, - 0.4, high, along, half, 0.05, DARK );
		put( 0, 0.12, high, high + 0.45, along, half + 0.35, 0.16, CONCRETE );
		for ( const s of [ - 1, 1 ] ) put( s * ( half + 0.18 ), 0.12, - 0.4, high, along, 0.18, 0.16, CONCRETE );
		// The height bar: yellow and black, hung on two chains.
		const bits = 8;
		for ( let k = 0; k < bits; k ++ ) put( ( ( k + 0.5 ) / bits - 0.5 ) * ( half * 2 - 0.5 ), 0.7, 2.18, 2.32, along, ( half * 2 - 0.5 ) / bits / 2, 0.04, k % 2 ? 0x18181a : 0xf0c020 );
		for ( const s of [ - 1, 1 ] ) put( s * ( half - 0.5 ), 0.7, 2.32, high, along, 0.012, 0.012, 0x55585c );
		// The P sign, out from the wall beside it.
		put( - half - 0.5, 0.45, high + 0.5, high + 1.3, out, 0.4, 0.04, 0x1f5fb8 );
		put( - half - 0.5, 0.45, high + 0.72, high + 1.08, out, 0.16, 0.05, 0xf4f4f0 );
		// The apron.
		const lift = 0.05, reach = 5.5;
		const corner = ( l, w ) => { const [ pe, pn ] = spot( l, w ); return [ - pe, Math.max( y, at( pe, pn ) + ( onWalk?.( pe, pn ) ? 0.36 : 0 ) ) + lift, pn ]; };
		if ( ! built( ...spot( 0, reach ), f ) ) flat.quad( corner( - half, 0 ), corner( half, 0 ), corner( half + 0.8, reach ), corner( - half - 0.8, reach ), up, ASPHALT );
		const kind = down ? 3 : storeys ? 1 : hash( index, 1 ) < 0.55 ? 0 : hash( index, 1 ) < 0.85 ? 1 : 2;
		if ( kind === 0 ) {

			// Down under the building: the ramp's side walls, a shutter half up.
			for ( const s of [ - 1, 1 ] ) put( s * ( half + 0.18 ), 2.4, - 0.4, 0.95, out, 2.3, 0.13, CONCRETE );
			put( 0, 0.1, 1.75, high, along, half, 0.04, 0x8c9094 );
			for ( let k = 0; k < 4; k ++ ) put( 0, 0.15, 1.8 + k * 0.22, 1.83 + k * 0.22, along, half, 0.02, 0x6f7377 );

		} else if ( kind === 1 ) {

			// A barrier arm and a ticket machine.
			put( - half + 0.1, 2.6, 0, 1.05, along, 0.14, 0.14, 0xf0c020 );
			const pieces = 6, arm = half * 2 - 0.9;
			for ( let k = 0; k < pieces; k ++ ) put( - half + 0.25 + ( k + 0.5 ) * arm / pieces, 2.6, 0.93, 1.03, along, arm / pieces / 2, 0.04, k % 2 ? 0xc0252b : 0xf4f4f0 );
			put( half + 0.1, 2.9, 0, 1.25, along, 0.17, 0.14, 0xf0c020 );
			put( half + 0.1, 2.75, 0.85, 1.1, along, 0.1, 0.02, 0x18181a );

		}

	}

	// --- ramps up to the roofs with cars on them -----------------------------------------------
	// (Driven on: the ramp, its landing at the top and the roof's own parapet, with a gap where the
	// landing meets the roof, are `hard`, which main.js adds to what's driven on and crashed into.)
	const hard = new Solid();
	const LAND = 7, WIDE = 5;
	for ( const f of footprints ?? [] ) {

		if ( ! f.carRoof || f.eave === undefined ) continue;
		const topY = f.eave + 0.17;
		let best = null;
		f.p.forEach( ( a, i ) => {

			const b = f.p[ ( i + 1 ) % f.p.length ], d = a.distanceTo( b );
			const ux = ( b.x - a.x ) / d, uy = ( b.y - a.y ) / d, side = f.ccw ? 1 : - 1, ox = uy * side, oy = - ux * side;
			const rise = topY - Math.min( at( a.x, a.y ), at( b.x, b.y ) );
			const run = rise / 0.16;
			if ( rise < 3 || d < run + LAND + 2 ) return;
			// (Room for it: nothing built, no road, for its width along its run, and to drive onto its foot.)
			for ( let t = - 8; t <= run + LAND; t += 4 ) for ( const w of [ 1.2, WIDE ] ) {

				const pe = a.x + ux * ( 1 + t ) + ox * w, pn = a.y + uy * ( 1 + t ) + oy * w;
				if ( built( pe, pn, f ) || ( t >= 0 && roadsNear( pe, pn ) ) || skip?.( pe, pn ) ) return;

			}

			if ( ! best || d > best.d ) best = { i, a, ux, uy, ox, oy, run, d };

		} );
		// The roof's parapet, but for the gap at the landing.
		f.p.forEach( ( a, i ) => {

			const b = f.p[ ( i + 1 ) % f.p.length ], d = a.distanceTo( b );
			const cuts = best?.i === i ? [ [ 0, 1 + best.run ], [ 1 + best.run + LAND, d ] ] : [ [ 0, d ] ];
			for ( const [ t0, t1 ] of cuts ) {

				if ( t1 - t0 < 0.05 ) continue;
				const P = ( t, y ) => [ - ( a.x + ( b.x - a.x ) * t / d ), y, a.y + ( b.y - a.y ) * t / d ];
				const nx = ( b.y - a.y ) / d, nz = ( b.x - a.x ) / d;
				for ( const face of [ 1, - 1 ] ) hard.quad( P( t0, f.eave ), P( t1, f.eave ), P( t1, f.eave + 1 ), P( t0, f.eave + 1 ), [ nx * face, 0, nz * face ], CONCRETE, face > 0 ? 1 : 0.85 );

			}

		} );
		if ( ! best ) continue;
		count.ramps ++;
		const { a, ux, uy, ox, oy, run } = best, steps = Math.ceil( run / 4 );
		if ( spots.length < 16 ) spots.push( [ 'ramp', Math.round( a.x + ux * run / 2 + ox * 30 ), Math.round( a.y + uy * run / 2 + oy * 30 ), Math.round( Math.atan2( - ox, - oy ) * 100 ) / 100, a.x + ux * ( 1 + run / 2 ) + ox * WIDE / 2, a.y + uy * ( 1 + run / 2 ) + oy * WIDE / 2, a.x + ux * ( 1 + run + LAND / 2 ) - ox * 3, a.y + uy * ( 1 + run + LAND / 2 ) - oy * 3, f.eave ] );
		const P = ( t, w, y ) => [ - ( a.x + ux * ( 1 + t ) + ox * w ), y, a.y + uy * ( 1 + t ) + oy * w ];
		const ground = ( t, w ) => at( a.x + ux * ( 1 + t ) + ox * w, a.y + uy * ( 1 + t ) + oy * w );
		const g0 = Math.min( ground( 0, 0 ), ground( 0, WIDE ) ) + 0.02;
		const piece = ( t0, t1, y0, y1, lined ) => {

			// The deck, its open side's wall (down to the ground) and parapet.
			hard.quad( P( t0, - 0.1, y0 ), P( t1, - 0.1, y1 ), P( t1, WIDE, y1 ), P( t0, WIDE, y0 ), up, ASPHALT );
			const below = Math.min( ground( t0, WIDE ), ground( t1, WIDE ) ) - 0.3;
			for ( const face of [ 1, - 1 ] ) hard.quad( P( t0, WIDE, below ), P( t1, WIDE, below ), P( t1, WIDE, y1 + 1 ), P( t0, WIDE, y0 + 1 ), [ - ox * face, 0, oy * face ], CONCRETE, face > 0 ? 1 : 0.8 );
			solid.quad( P( t0, WIDE - 0.25, y0 + 1 ), P( t1, WIDE - 0.25, y1 + 1 ), P( t1, WIDE + 0.02, y1 + 1 ), P( t0, WIDE + 0.02, y0 + 1 ), up, CONCRETE );
			if ( lined ) solid.quad( P( t0, WIDE / 2 - 0.06, y0 + 0.03 ), P( t0 + ( t1 - t0 ) * 0.6, WIDE / 2 - 0.06, y0 + ( y1 - y0 ) * 0.6 + 0.03 ), P( t0 + ( t1 - t0 ) * 0.6, WIDE / 2 + 0.06, y0 + ( y1 - y0 ) * 0.6 + 0.03 ), P( t0, WIDE / 2 + 0.06, y0 + 0.03 ), up, 0xe8c63a );

		};

		for ( let k = 0; k < steps; k ++ ) piece( run * k / steps, run * ( k + 1 ) / steps, g0 + ( topY - g0 ) * k / steps, g0 + ( topY - g0 ) * ( k + 1 ) / steps, k % 2 === 0 );
		// The landing, level with the roof, and the wall across its far end.
		piece( run, run + LAND, topY, topY, false );
		const far = run + LAND;
		for ( const face of [ 1, - 1 ] ) hard.quad( P( far, - 0.1, Math.min( ground( far, 0 ), ground( far, WIDE ) ) - 0.3 ), P( far, WIDE, Math.min( ground( far, 0 ), ground( far, WIDE ) ) - 0.3 ), P( far, WIDE, topY + 1 ), P( far, - 0.1, topY + 1 ), [ - ux * face, 0, uy * face ], CONCRETE, 0.86 );
		// A driveway from its foot to the nearest street, where the way's clear.
		const fe = a.x + ux * 1 + ox * WIDE / 2, fn = a.y + uy * 1 + oy * WIDE / 2;
		const road = nearestRoad( fe - ux * 6, fn - uy * 6, 70 );
		if ( road ) {

			const stops = [ [ fe, fn ], [ fe - ux * 7, fn - uy * 7 ], [ road[ 0 ], road[ 1 ] ] ];
			let clear = true;
			for ( let k = 0; k <= 10; k ++ ) if ( built( stops[ 1 ][ 0 ] + ( stops[ 2 ][ 0 ] - stops[ 1 ][ 0 ] ) * k / 10, stops[ 1 ][ 1 ] + ( stops[ 2 ][ 1 ] - stops[ 1 ][ 1 ] ) * k / 10 ) ) clear = false;
			if ( clear ) {

				count.driveways = ( count.driveways ?? 0 ) + 1;
				for ( let k = 0; k < 2; k ++ ) {

					const [ pe, pn ] = stops[ k ], [ qe, qn ] = stops[ k + 1 ], d = Math.hypot( qe - pe, qn - pn ) || 1, sx = ( qn - pn ) / d * WIDE / 2, sy = - ( qe - pe ) / d * WIDE / 2;
					const pieces = Math.max( 1, Math.ceil( d / 5 ) );
					for ( let j = 0; j < pieces; j ++ ) {

						const C = ( t, s ) => { const e = pe + ( qe - pe ) * t + sx * s, n = pn + ( qn - pn ) * t + sy * s; return [ - e, at( e, n ) + ( onWalk?.( e, n ) ? 0.4 : 0.06 ), n ]; };
						flat.quad( C( j / pieces, - 1 ), C( ( j + 1 ) / pieces, - 1 ), C( ( j + 1 ) / pieces, 1 ), C( j / pieces, 1 ), up, ASPHALT );

					}

				}

			}

		}

	}

	const colliders = new Group();
	const parkades = buildParkades( under );
	group.add( parkades.group );
	colliders.add( parkades.colliders );
	Object.assign( count, parkades.count );
	if ( hard.position.length ) {

		const mesh = hard.mesh( new MeshLambertMaterial( { vertexColors: true, side: DoubleSide } ), 'ramps' );
		mesh.receiveShadow = true;
		colliders.add( mesh );

	}

	if ( solid.position.length ) {

		const mesh = solid.mesh( new MeshLambertMaterial( { vertexColors: true } ), 'parking' );
		mesh.receiveShadow = true;
		group.add( mesh );

	}

	if ( flat.position.length ) {

		const mesh = flat.mesh( new MeshLambertMaterial( { vertexColors: true, polygonOffset: true, polygonOffsetFactor: - 3, polygonOffsetUnits: - 3 } ), 'aprons' );
		mesh.receiveShadow = true;
		group.add( mesh );

	}

	return { group, colliders, count, spots, parkades };

}
