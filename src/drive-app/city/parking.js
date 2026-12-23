import { DoubleSide, Group, MeshLambertMaterial, Vector2 } from 'three';
import { Solid } from './district.js';
import { buildParkades, fitParkade } from './parkade.js';

// The ways into the car parks:
// - at each car park entrance OpenStreetMap has (make-extras.py's `entrances`), on the wall of the
//   building it leads into or under: an opening in a concrete frame, a striped height bar hung
//   across it, a blue P sign, an asphalt apron out from it;
// - up to the stores with cars on their roofs (build.js's `carRoof`): a ramp along the longest
//   wall with room beside it, from the ground to the roof, a parapet on its open side.
// The ramps up are driven on, and so is every way in with room for a hall under it (parkade.js: a
// ramp down to a hall of stalls). One without (a subway's in the way, or another hall) has its
// shutter down: nothing looks open that isn't.

const CONCRETE = 0xb4b2ac, ASPHALT = 0x3a3b3e;

// The way up to each roof that cars park on (a store's `carRoof`, a parkade's top deck), set as its
// footprint's `way`: a straight ramp along a wall long enough with the room beside it; failing
// that a square spiral ramp against a wall, which goes up any height in SPIRAL m square; null where
// neither fits (extras.js then parks nothing up there). Called before extras.js and buildParking.
const LAND = 7, WIDE = 5, SPIRAL = 15, LEG = 1;
export function roofWays( footprints, at, { built = () => false, roadsNear = () => false, skip = null } = {} ) {

	const count = { ramp: 0, spiral: 0, none: 0 };
	for ( const f of footprints ?? [] ) {

		if ( ! ( f.carRoof || f.parkade ) || f.eave === undefined ) continue;
		const topY = f.eave + 0.17;
		let best = null, spiral = null;
		for ( const grade of [ 0.16, 0.2, 0.25 ] ) {

			f.p.forEach( ( a, i ) => {

				const b = f.p[ ( i + 1 ) % f.p.length ], d = a.distanceTo( b );
				if ( d < 8 ) return;
				const ux = ( b.x - a.x ) / d, uy = ( b.y - a.y ) / d, side = f.ccw ? 1 : - 1, ox = uy * side, oy = - ux * side;
				const rise = topY - Math.min( at( a.x, a.y ), at( b.x, b.y ) );
				const run = rise / grade;
				if ( rise < 3 || rise > 14 || d < run + LAND + 2 ) return;
				// (Room for it: nothing built, no road, for its width along its run, and to drive onto its foot.)
				for ( let t = - 8; t <= run + LAND; t += 4 ) for ( const w of [ 1.2, WIDE ] ) {

					const pe = a.x + ux * ( 1 + t ) + ox * w, pn = a.y + uy * ( 1 + t ) + oy * w;
					if ( built( pe, pn, f ) || ( t >= 0 && roadsNear( pe, pn ) ) || skip?.( pe, pn ) ) return;

				}

				if ( ! best || d > best.d ) best = { kind: 'ramp', i, a, ux, uy, ox, oy, run, d, cut: [ 1 + run, 1 + run + LAND ] };

			} );
			if ( best ) break;

		}

		if ( ! best ) f.p.forEach( ( a, i ) => {

			const b = f.p[ ( i + 1 ) % f.p.length ], d = a.distanceTo( b );
			if ( spiral || d < 7 ) return;
			const ux = ( b.x - a.x ) / d, uy = ( b.y - a.y ) / d, side = f.ccw ? 1 : - 1, ox = uy * side, oy = - ux * side;
			// Its top pad is at the wall, the first WIDE m of the square along it: tried along the wall.
			for ( let t0 = 1; t0 + WIDE + 1 <= d && ! spiral; t0 += 4 ) {

				let low = Infinity, high = - Infinity, clear = true;
				for ( let t = - 5; t <= SPIRAL + 5 && clear; t += 2.5 ) for ( let w = 1; w <= SPIRAL + 5; w += 2.5 ) {

					const pe = a.x + ux * ( t0 + t ) + ox * w, pn = a.y + uy * ( t0 + t ) + oy * w;
					const inside = t >= 0 && t <= SPIRAL && w <= SPIRAL;
					if ( built( pe, pn ) || skip?.( pe, pn ) || ( inside && roadsNear( pe, pn, 1 ) ) || at( pe, pn ) < 1.2 ) { clear = false; break; }
					if ( inside ) low = Math.min( low, at( pe, pn ) ), high = Math.max( high, at( pe, pn ) );

				}

				if ( ! clear || high - low > 1.4 || topY - high < 3 ) continue;
				spiral = { kind: 'spiral', i, a, ux, uy, ox, oy, t0, d, ground: high + 0.05, cut: [ t0, t0 + WIDE ] };

			}

		} );
		f.way = best ?? spiral;
		count[ f.way?.kind ?? 'none' ] ++;

	}

	return count;

}

/**
 * @param extras make-extras.py's file (its `entrances`)
 * @param at the ground's height at (east, north)
 * @param footprints build.js's footprints
 * @param built district.js's buildingTest; roadsNear build.js's roadGrid; onWalk streets.js's walkTest
 */
export function buildParking( extras, at, footprints, { built = () => false, roadsNear = () => false, nearestRoad = () => null, onWalk = null, skip = null, near = [ 0, 0 ], below = null } = {} ) {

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

	const found = [], under = [], taken = [];
	for ( const [ index, [ e10, n10 ] ] of ( extras?.entrances ?? [] ).entries() ) {

		const e = e10 / 10, n = n10 / 10;
		if ( skip?.( e, n ) ) continue;
		// The walls near it long enough for a way in, the likeliest first: near the spot, and with a
		// street to drive in from in front of it, not a courtyard or the next building's wall.
		const walls = [];
		for ( const f of grid.get( `${ Math.floor( e / 40 ) },${ Math.floor( n / 40 ) }` ) ?? [] ) {

			if ( f.house || f.wet || f.raised || f.top - f.foot < 3.2 ) continue;
			f.p.forEach( ( a, i ) => {

				const b = f.p[ ( i + 1 ) % f.p.length ], d = a.distanceTo( b );
				if ( d < 4.8 || f.way?.i === i ) return;
				const ux = ( b.x - a.x ) / d, uy = ( b.y - a.y ) / d, side = f.ccw ? 1 : - 1, ox = uy * side, oy = - ux * side, edge = Math.min( 3.4, d / 2 );
				const t = Math.min( d - edge, Math.max( edge, ( e - a.x ) * ux + ( n - a.y ) * uy ) );
				const qx = a.x + ux * t, qy = a.y + uy * t, gap = Math.hypot( e - qx, n - qy );
				if ( gap > 14 || built( qx + ox * 2.5, qy + oy * 2.5, f ) ) return;
				const road = nearestRoad( qx + ox * 4, qy + oy * 4, 40 ), far = road ? Math.hypot( road[ 0 ] - qx - ox * 4, road[ 1 ] - qy - oy * 4 ) : 40;
				let shut = 0;
				// (Nor a way down to a tunnel or a station, open in front of it.)
				for ( const w of [ 2, 5, 8 ] ) { const px = qx + ox * w, py = qy + oy * w; if ( w > 2 && built( px, py, f ) || below?.( px, py, at( px, py ) - 0.5 ) ) shut += 12; }
				walls.push( { cost: gap + far * 0.4 + shut, qx, qy, ux, uy, ox, oy, half: Math.min( 6, d - 0.8 ) / 2, f } );

			} );

		}

		if ( ! walls.length ) continue;
		walls.sort( ( a, b ) => a.cost - b.cost );
		// The first of them with room for a hall behind it.
		for ( const w of walls ) w.y = Math.min( at( w.qx - w.ux * w.half, w.qy - w.uy * w.half ), at( w.qx + w.ux * w.half, w.qy + w.uy * w.half ) ) + ( onWalk?.( w.qx + w.ox, w.qy + w.oy ) ? 0.36 : 0 );
		let down = null;
		for ( const w of walls.slice( 0, 4 ) ) {

			if ( w.cost > walls[ 0 ].cost + 15 ) break;
			const hall = fitParkade( w, { at, built, below, taken } );
			if ( hall ) { down = { ...w, hall }; taken.push( ...hall.boxes ); under.push( down ); break; }

		}

		// (Two of the map's at one door.)
		const best = down ?? walls[ 0 ];
		if ( ! down && found.some( o => Math.hypot( o.best.qx - best.qx, o.best.qy - best.qy ) < 9 ) ) continue;
		found.push( { index, best, down } );

	}

	for ( const { index, best, down } of found ) {

		const { qx, qy, ux, uy, ox, oy, half, y, f } = best;
		count.entrances ++;
		if ( index % 45 === 7 ) spots.push( [ 'in', Math.round( qx + ox * 14 ), Math.round( qy + oy * 14 ), Math.round( Math.atan2( - ox, - oy ) * 100 ) / 100 ] );
		const along = new Vector2( ux, uy ), out = new Vector2( ox, oy );
		const high = 2.7;
		const spot = ( l, w ) => [ qx + ux * l + ox * w, qy + uy * l + oy * w ];
		const put = ( l, w, y0, y1, dir, hl, hw, hex ) => { const [ pe, pn ] = spot( l, w ); solid.box( pe, pn, y + y0, y + y1, dir, hl, hw, hex ); };
		// The opening, its frame, the floor running in.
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
		if ( down ) continue;
		// Shut: a roller shutter right down.
		count.shut = ( count.shut ?? 0 ) + 1;
		put( 0, 0.05, - 0.4, high, along, half, 0.05, 0x8c9094 );
		for ( let k = 0; k < 11; k ++ ) put( 0, 0.11, 0.1 + k * 0.24, 0.13 + k * 0.24, along, half, 0.015, 0x6f7377 );

	}

	// --- ramps up to the roofs with cars on them -----------------------------------------------
	// (Driven on: the ramp, its landing at the top and the roof's own parapet, with a gap where the
	// landing meets the roof, are `hard`, which main.js adds to what's driven on and crashed into.)
	const hard = new Solid();
	const driveway = ( fe, fn, ux, uy ) => {

		// From (fe, fn), heading back along (-ux, -uy) first, to the nearest street, where the way's clear.
		const road = nearestRoad( fe - ux * 6, fn - uy * 6, 70 );
		if ( ! road ) return;
		const stops = [ [ fe, fn ], [ fe - ux * 7, fn - uy * 7 ], [ road[ 0 ], road[ 1 ] ] ];
		for ( let k = 0; k <= 10; k ++ ) if ( built( stops[ 1 ][ 0 ] + ( stops[ 2 ][ 0 ] - stops[ 1 ][ 0 ] ) * k / 10, stops[ 1 ][ 1 ] + ( stops[ 2 ][ 1 ] - stops[ 1 ][ 1 ] ) * k / 10 ) ) return;
		count.driveways = ( count.driveways ?? 0 ) + 1;
		for ( let k = 0; k < 2; k ++ ) {

			const [ pe, pn ] = stops[ k ], [ qe, qn ] = stops[ k + 1 ], d = Math.hypot( qe - pe, qn - pn ) || 1, sx = ( qn - pn ) / d * WIDE / 2, sy = - ( qe - pe ) / d * WIDE / 2;
			const pieces = Math.max( 1, Math.ceil( d / 5 ) );
			for ( let j = 0; j < pieces; j ++ ) {

				const C = ( t, s ) => { const e = pe + ( qe - pe ) * t + sx * s, n = pn + ( qn - pn ) * t + sy * s; return [ - e, at( e, n ) + ( onWalk?.( e, n ) ? 0.4 : 0.06 ), n ]; };
				flat.quad( C( j / pieces, - 1 ), C( ( j + 1 ) / pieces, - 1 ), C( ( j + 1 ) / pieces, 1 ), C( j / pieces, 1 ), up, ASPHALT );

			}

		}

	};

	for ( const f of footprints ?? [] ) {

		if ( ! ( f.carRoof || f.parkade ) || f.eave === undefined ) continue;
		if ( f.way === undefined ) roofWays( [ f ], at, { built, roadsNear, skip } );
		const topY = f.eave + 0.17;
		const best = f.way;
		// The roof's parapet, but for the gap at the landing.
		f.p.forEach( ( a, i ) => {

			const b = f.p[ ( i + 1 ) % f.p.length ], d = a.distanceTo( b );
			const cuts = best?.i === i ? [ [ 0, best.cut[ 0 ] ], [ best.cut[ 1 ], d ] ] : [ [ 0, d ] ];
			for ( const [ t0, t1 ] of cuts ) {

				if ( t1 - t0 < 0.05 ) continue;
				const P = ( t, y ) => [ - ( a.x + ( b.x - a.x ) * t / d ), y, a.y + ( b.y - a.y ) * t / d ];
				const nx = ( b.y - a.y ) / d, nz = ( b.x - a.x ) / d;
				for ( const face of [ 1, - 1 ] ) hard.quad( P( t0, f.eave ), P( t1, f.eave ), P( t1, f.eave + 1 ), P( t0, f.eave + 1 ), [ nx * face, 0, nz * face ], CONCRETE, face > 0 ? 1 : 0.85 );

			}

		} );
		if ( ! best ) continue;
		if ( best.kind === 'spiral' ) {

			// A square spiral: four flat pads at its corners and a sloping leg between each two, round
			// a core, down from the pad at the roof's edge to one on the ground, open to drive onto.
			const { a, ux, uy, ox, oy, t0, ground: g0 } = best;
			const P = ( t, w, y ) => [ - ( a.x + ux * ( t0 + t ) + ox * w ), y, a.y + uy * ( t0 + t ) + oy * w ];
			const legs = Math.max( 3, Math.ceil( ( topY - g0 ) / LEG ) ), drop = ( topY - g0 ) / legs;
			const S = SPIRAL, W = WIDE, I = S - W;
			// (Each pad's and leg's square, the way down it runs, and its outer sides: [ t, w, dt, dw ].)
			const pads = [ [ 0, 0 ], [ I, 0 ], [ I, I ], [ 0, I ] ];
			const runs = [ [ W, 0, 1, 0 ], [ I, W, 0, 1 ], [ W, I, - 1, 0 ], [ 0, W, 0, - 1 ] ];
			const wall = ( p0, p1, y0, y1, n ) => {

				for ( const face of [ 1, - 1 ] ) hard.quad( [ p0[ 0 ], y0, p0[ 2 ] ], [ p1[ 0 ], y1, p1[ 2 ] ], [ p1[ 0 ], y1 + 1, p1[ 2 ] ], [ p0[ 0 ], y0 + 1, p0[ 2 ] ], [ n[ 0 ] * face, 0, n[ 1 ] * face ], CONCRETE, face > 0 ? 1 : 0.82 );

			};
			const nt = [ - ux, uy ], nw = [ - ox, oy ];
			for ( let k = 0; k <= legs; k ++ ) {

				const y = topY - k * drop, [ t, w ] = pads[ k % 4 ], last = k === legs;
				hard.quad( P( t, w - ( k ? 0 : 0.1 ), y ), P( t + W, w - ( k ? 0 : 0.1 ), y ), P( t + W, w + W, y ), P( t, w + W, y ), up, ASPHALT );
				// (Its two outer sides walled, but on the ground, where it's driven onto.)
				if ( ! last ) {

					if ( k % 4 === 0 || k % 4 === 3 ) wall( P( 0, w, 0 ), P( 0, w + W, 0 ), y, y, nt );
					else wall( P( S, w, 0 ), P( S, w + W, 0 ), y, y, nt );
					if ( k % 4 >= 2 ) wall( P( t, S, 0 ), P( t + W, S, 0 ), y, y, nw );
					else if ( k ) wall( P( t, 0, 0 ), P( t + W, 0, 0 ), y, y, nw );

				}

				if ( last ) break;
				const [ lt, lw, dt, dw ] = runs[ k % 4 ], y1 = y - drop;
				// The leg: down along (dt, dw) from this pad to the next.
				const q = dt ? ( dt > 0 ? [ [ lt, lw, y ], [ lt + W, lw, y1 ], [ lt + W, lw + W, y1 ], [ lt, lw + W, y ] ] : [ [ lt + W, lw, y ], [ lt, lw, y1 ], [ lt, lw + W, y1 ], [ lt + W, lw + W, y ] ] )
					: ( dw > 0 ? [ [ lt, lw, y ], [ lt, lw + W, y1 ], [ lt + W, lw + W, y1 ], [ lt + W, lw, y ] ] : [ [ lt, lw + W, y ], [ lt, lw, y1 ], [ lt + W, lw, y1 ], [ lt + W, lw + W, y ] ] );
				hard.quad( ...q.map( v => P( ...v ) ), up, ASPHALT );
				// (Its outer side walled; along the building's wall the wall is the building's.)
				if ( k % 4 === 1 ) wall( P( S, lw, 0 ), P( S, lw + W, 0 ), y, y1, nt );
				if ( k % 4 === 2 ) wall( P( lt + W, S, 0 ), P( lt, S, 0 ), y, y1, nw );
				if ( k % 4 === 3 ) wall( P( 0, lw + W, 0 ), P( 0, lw, 0 ), y, y1, nt );
				if ( k % 4 === 0 && k ) wall( P( lt, 0, 0 ), P( lt + W, 0, 0 ), y, y1, nw );

			}

			// The core, from the ground to the top.
			const core = [ [ W, W ], [ I, W ], [ I, I ], [ W, I ] ];
			core.forEach( ( c, k ) => {

				const e = core[ ( k + 1 ) % 4 ], n = k % 2 ? nt : nw;
				for ( const face of [ 1, - 1 ] ) hard.quad( P( ...c, g0 - 0.5 ), P( ...e, g0 - 0.5 ), P( ...e, topY + 1 ), P( ...c, topY + 1 ), [ n[ 0 ] * face, 0, n[ 1 ] * face ], CONCRETE, k % 2 ? 0.9 : 0.78 );

			} );
			count.spirals = ( count.spirals ?? 0 ) + 1;
			const [ bt, bw ] = pads[ legs % 4 ];
			const be = a.x + ux * ( t0 + bt + W / 2 ) + ox * ( bw + W / 2 ), bn = a.y + uy * ( t0 + bt + W / 2 ) + oy * ( bw + W / 2 );
			// (Out from its ground pad, away from the middle of the square, to the street.)
			const away = [ bt ? 1 : - 1, bw ? 1 : - 1 ], oe = ux * away[ 0 ] + ox * away[ 1 ], on = uy * away[ 0 ] + oy * away[ 1 ], ol = Math.hypot( oe, on ) || 1;
			driveway( be, bn, - oe / ol, - on / ol );
			if ( spots.length < 24 ) spots.push( [ 'spiral', Math.round( a.x + ux * ( t0 + S / 2 ) + ox * ( S + 26 ) ), Math.round( a.y + uy * ( t0 + S / 2 ) + oy * ( S + 26 ) ), Math.round( Math.atan2( - ox, - oy ) * 100 ) / 100, be, bn, a.x + ux * ( t0 + W / 2 ) - ox * 3, a.y + uy * ( t0 + W / 2 ) - oy * 3, f.eave ] );
			continue;

		}

		count.ramps ++;
		const { a, ux, uy, ox, oy, run } = best, steps = Math.ceil( run / 4 );
		if ( spots.length < 24 ) spots.push( [ 'ramp', Math.round( a.x + ux * run / 2 + ox * 30 ), Math.round( a.y + uy * run / 2 + oy * 30 ), Math.round( Math.atan2( - ox, - oy ) * 100 ) / 100, a.x + ux * ( 1 + run / 2 ) + ox * WIDE / 2, a.y + uy * ( 1 + run / 2 ) + oy * WIDE / 2, a.x + ux * ( 1 + run + LAND / 2 ) - ox * 3, a.y + uy * ( 1 + run + LAND / 2 ) - oy * 3, f.eave ] );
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
		driveway( a.x + ux * 1 + ox * WIDE / 2, a.y + uy * 1 + oy * WIDE / 2, ux, uy );

	}

	const colliders = new Group();
	const off = ( { qx, qy } ) => Math.hypot( qx - near[ 0 ], qy - near[ 1 ] );
	const parkades = buildParkades( under.sort( ( a, b ) => off( a ) - off( b ) ), near );
	group.add( parkades.group );
	colliders.add( parkades.colliders );
	count.parkades = under.length;
	Object.defineProperty( count, 'cars', { enumerable: true, get: () => parkades.count.cars } );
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

	return { group, colliders, count, spots, parkades, ways: found.map( ( { best: { qx, qy, ox, oy, half }, down } ) => ( { at: [ qx, qy ], out: [ ox, oy ], half, open: !! down } ) ) };

}
