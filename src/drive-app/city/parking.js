import { Group, MeshLambertMaterial, Vector2 } from 'three';
import { Solid } from './district.js';

// The ways into the car parks:
// - at each car park entrance OpenStreetMap has (make-extras.py's `entrances`), on the wall of the
//   building it leads into or under: a dark opening in a concrete frame, a striped height bar hung
//   across it, a blue P sign, an asphalt apron out from it, and one of three kinds by the
//   building: low walls either side of a ramp going down with a roller shutter half up; a barrier
//   arm and a ticket machine; or the plain opening;
// - up to the stores with cars on their roofs (build.js's `carRoof`): a ramp along the longest
//   wall with room beside it, from the ground to the roof, a parapet on its open side.
// One mesh. Not solid: a look, not a way in (the car parks under the buildings aren't built).

const CONCRETE = 0xb4b2ac, DARK = 0x0c0d0e, ASPHALT = 0x3a3b3e;
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

/**
 * @param extras make-extras.py's file (its `entrances`)
 * @param at the ground's height at (east, north)
 * @param footprints build.js's footprints
 * @param built district.js's buildingTest; roadsNear build.js's roadGrid; onWalk streets.js's walkTest
 */
export function buildParking( extras, at, footprints, { built = () => false, roadsNear = () => false, onWalk = null, skip = null } = {} ) {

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
		count.entrances ++;
		if ( index % 45 === 7 ) spots.push( [ 'in', Math.round( qx + ox * 14 ), Math.round( qy + oy * 14 ), Math.round( Math.atan2( - ox, - oy ) * 100 ) / 100 ] );
		const along = new Vector2( ux, uy ), out = new Vector2( ox, oy );
		const half = best.wide / 2, y = Math.min( at( qx - ux * half, qy - uy * half ), at( qx + ux * half, qy + uy * half ) ) + ( onWalk?.( qx + ox, qy + oy ) ? 0.36 : 0 );
		const high = 2.7;
		const spot = ( l, w ) => [ qx + ux * l + ox * w, qy + uy * l + oy * w ];
		const put = ( l, w, y0, y1, dir, hl, hw, hex ) => { const [ pe, pn ] = spot( l, w ); solid.box( pe, pn, y + y0, y + y1, dir, hl, hw, hex ); };
		// The opening, its frame, the floor running in.
		put( 0, 0.05, - 0.4, high, along, half, 0.05, DARK );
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
		const kind = storeys ? 1 : hash( index, 1 ) < 0.55 ? 0 : hash( index, 1 ) < 0.85 ? 1 : 2;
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
	for ( const f of footprints ?? [] ) {

		if ( ! f.carRoof || f.eave === undefined ) continue;
		let best = null;
		f.p.forEach( ( a, i ) => {

			const b = f.p[ ( i + 1 ) % f.p.length ], d = a.distanceTo( b );
			const ux = ( b.x - a.x ) / d, uy = ( b.y - a.y ) / d, side = f.ccw ? 1 : - 1, ox = uy * side, oy = - ux * side;
			const rise = f.eave + 0.17 - Math.min( at( a.x, a.y ), at( b.x, b.y ) );
			const run = rise / 0.15;
			if ( rise < 3 || d < run + 2 ) return;
			// (Room for it: nothing built, no road, for its width along its run.)
			for ( let t = 0; t <= run; t += 4 ) for ( const w of [ 1.2, 4.6 ] ) {

				const pe = a.x + ux * ( 1 + t ) + ox * w, pn = a.y + uy * ( 1 + t ) + oy * w;
				if ( built( pe, pn, f ) || roadsNear( pe, pn ) || skip?.( pe, pn ) ) return;

			}

			if ( ! best || d > best.d ) best = { a, ux, uy, ox, oy, run, d };

		} );
		if ( ! best ) continue;
		count.ramps ++;
		if ( spots.length < 16 ) spots.push( [ 'ramp', Math.round( best.a.x + best.ux * best.run / 2 + best.ox * 30 ), Math.round( best.a.y + best.uy * best.run / 2 + best.oy * 30 ), Math.round( Math.atan2( - best.ox, - best.oy ) * 100 ) / 100 ] );
		const { a, ux, uy, ox, oy, run } = best, wide = 4.6, topY = f.eave + 0.17, steps = Math.ceil( run / 5 );
		const P = ( t, w, y ) => [ - ( a.x + ux * ( 1 + t ) + ox * w ), y, a.y + uy * ( 1 + t ) + oy * w ];
		const ground = ( t, w ) => at( a.x + ux * ( 1 + t ) + ox * w, a.y + uy * ( 1 + t ) + oy * w );
		const g0 = ground( 0, wide / 2 );
		for ( let k = 0; k < steps; k ++ ) {

			const t0 = run * k / steps, t1 = run * ( k + 1 ) / steps;
			const y0 = g0 + ( topY - g0 ) * k / steps + 0.05, y1 = g0 + ( topY - g0 ) * ( k + 1 ) / steps + 0.05;
			// The deck, its open side's wall (down to the ground) and parapet.
			solid.quad( P( t0, 0, y0 ), P( t1, 0, y1 ), P( t1, wide, y1 ), P( t0, wide, y0 ), up, ASPHALT );
			const below = Math.min( ground( t0, wide ), ground( t1, wide ) ) - 0.3;
			for ( const face of [ 1, - 1 ] ) solid.quad( P( t0, wide, below ), P( t1, wide, below ), P( t1, wide, y1 + 1 ), P( t0, wide, y0 + 1 ), [ - ox * face, 0, oy * face ], CONCRETE, face > 0 ? 1 : 0.8 );
			solid.quad( P( t0, wide - 0.25, y0 + 1 ), P( t1, wide - 0.25, y1 + 1 ), P( t1, wide, y1 + 1 ), P( t0, wide, y0 + 1 ), up, CONCRETE );
			// (A line down its middle.)
			if ( k % 2 === 0 ) solid.quad( P( t0, wide / 2 - 0.06, y0 + 0.02 ), P( t1 - ( t1 - t0 ) * 0.4, wide / 2 - 0.06, y0 + ( y1 - y0 ) * 0.6 + 0.02 ), P( t1 - ( t1 - t0 ) * 0.4, wide / 2 + 0.06, y0 + ( y1 - y0 ) * 0.6 + 0.02 ), P( t0, wide / 2 + 0.06, y0 + 0.02 ), up, 0xe8c63a );

		}

		// The top end's wall, under the last of it.
		solid.quad( P( run, 0, ground( run, 0 ) - 0.3 ), P( run, wide, ground( run, wide ) - 0.3 ), P( run, wide, topY + 0.05 ), P( run, 0, topY + 0.05 ), [ - ux, 0, uy ], CONCRETE, 0.86 );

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

	return { group, count, spots };

}
