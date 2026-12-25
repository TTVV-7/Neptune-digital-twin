import { MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { cables, finish, measured } from './bridge-frame.js';
import { Parts, barred, bars, railing, rails } from './bridge-parts.js';
import { lay } from './icon-art.js';
import { glows } from './lighting.js';
import { roundLions } from './own-bridges.js';

// The Lions Gate Bridge, from photographs and the city's lidar: two green towers whose legs lean in, an arched strut with a row of windows over
// the road and two crosses above that; three lanes between concrete barriers, a walk outside each cable; the truss under it; the long viaduct down to the
// North Shore on its steel legs, with the cables' far ends coming down through it to their block on the ground; the bell-shaped lamps, the lane signals,
// and the lions with their pylons at the Stanley Park end. own-bridges.js has its measures. All here is along it from there, up, and to the left (m).

const GREEN = 0x2d8772, SHADE = 0x24725f, DEEP = 0x1d5b4d, CABLE = 0xb4c2ba, ROPE = 0xd3dad5;
const CONCRETE = 0xa3a39b, CURB = 0x95958e, FLOOR = 0x86847e, UNDER = 0x4d5b55, STONE = 0x84867f, STONE_DARK = 0x6e716b;
const BLACK = 0x1d2022, GO = 0x3df07e, STOP = 0xff4a3c, LAMP = 0xf4ecd6;
const HANG = 6.15;		// from the middle to a cable, and to the truss under it
const TRUSS = 3.6;
const PANEL = 10;
const HALF = 6;		// from the middle to a tower's leg, at the road
const END = 187;		// a side span's length

// How far out a tower's leg stands at a height, how wide it is there across the bridge and how long along it.
const legs = ( road, top, foot ) => y => {

	const f = y < road ? ( y - foot ) / ( road - foot ) : ( y - road ) / ( top - road ), of = ( a, b ) => a + ( b - a ) * f;
	return y < road ? [ of( 8.7, HALF + 0.95 ), of( 2.3, 1.9 ), of( 3.7, 2.9 ) ] : [ of( HALF + 0.95, HANG ), of( 1.9, 1.4 ), of( 2.9, 2.1 ) ];

};

/** @param bridge the city's record of it ( place.js's ownBridges(), or a city on the list's own ); models: its lion; at: the ground's height */
export function lionsGate( bridge, models, { at } ) {

	const b = measured( bridge, at ), lights = [];
	b.group.name = bridge.id;
	b.out = d => roundLions( d, b ) + 1.35;
	b.end = b.t1 + END;
	b.cable = cableOf( b );
	for ( const t of [ b.t0, b.t1 ] ) if ( b.here( t ) ) tower( b, t, lights );
	hung( b, lights );
	deck( b );
	viaduct( b );
	lamps( b, lights );
	signals( b, lights );
	if ( b.first < 1 ) entrance( b, models.lions_gate_lion );
	finish( b, { rope: ROPE } );
	b.group.add( nightLights( lights, b.place ) );
	return b.group;

}

// Its cables: from the bluff over the towers to the end of the far side span, where they bend and go down to the ground.
const BLOCK = [ 921, 941 ];
function cableOf( b ) {

	const peak = b.top - 0.8, mid = ( b.t0 + b.t1 ) / 2, low = b.road( mid ) + 3.4, near = [ 0, b.road( 0 ) + 0.9 ], far = [ b.end, b.road( b.end ) + 4 ];
	const down = Math.max( b.ground( BLOCK[ 0 ], - HANG ), b.ground( BLOCK[ 0 ], HANG ) ) + 5;
	return d => {

		if ( d >= b.t0 && d <= b.t1 ) return low + ( peak - low ) * ( ( d - mid ) / ( b.t1 - mid ) ) ** 2;
		if ( d > b.end ) return far[ 1 ] + ( down - far[ 1 ] ) * ( d - b.end ) / ( BLOCK[ 0 ] - b.end );
		const [ [ foot, base ], head ] = d < b.t0 ? [ near, b.t0 ] : [ far, b.t1 ], f = ( d - foot ) / ( head - foot );
		return base + ( peak - base ) * f - 24 * f * ( 1 - f );

	};

}

// A slab standing across the bridge, `t` either side of `d`: from s0 to s1, its foot and head at each.
function plate( p, d, t, s0, s1, lo0, lo1, hi0, hi1, hex, { ends = false } = {} ) {

	for ( const e of [ - 1, 1 ] ) p.quad( [ d + e * t, lo0, s0 ], [ d + e * t, lo1, s1 ], [ d + e * t, hi1, s1 ], [ d + e * t, hi0, s0 ], [ e, 0, 0 ], hex );
	p.quad( [ d - t, lo0, s0 ], [ d + t, lo0, s0 ], [ d + t, lo1, s1 ], [ d - t, lo1, s1 ], [ 0, - 1, 0 ], hex );
	p.quad( [ d - t, hi0, s0 ], [ d + t, hi0, s0 ], [ d + t, hi1, s1 ], [ d - t, hi1, s1 ], [ 0, 1, 0 ], hex );
	if ( ends ) for ( const [ s, lo, hi, e ] of [ [ s0, lo0, hi0, - 1 ], [ s1, lo1, hi1, 1 ] ] ) p.quad( [ d - t, lo, s ], [ d + t, lo, s ], [ d + t, hi, s ], [ d - t, hi, s ], [ 0, 0, e ], hex );

}

// A bar across from one spot ( across, up ) to another, wider at its ends and where another crosses it.
function brace( p, d, t, [ s0, y0 ], [ s1, y1 ], size, hex ) {

	const l = Math.hypot( s1 - s0, y1 - y0 ), ns = - ( y1 - y0 ) / l, ny = ( s1 - s0 ) / l;
	const cuts = [ [ 0, 2.3 ], [ 0.07, 1.7 ], [ 0.17, 1 ], [ 0.42, 1 ], [ 0.5, 1.75 ], [ 0.58, 1 ], [ 0.83, 1 ], [ 0.93, 1.7 ], [ 1, 2.3 ] ];
	const spot = ( f, w, e, side ) => [ d + e * t, y0 + ( y1 - y0 ) * f + ny * side * w * size / 2, s0 + ( s1 - s0 ) * f + ns * side * w * size / 2 ];
	for ( let i = 1; i < cuts.length; i ++ ) {

		const [ f, v ] = cuts[ i - 1 ], [ g, w ] = cuts[ i ];
		for ( const e of [ - 1, 1 ] ) p.quad( spot( f, v, e, - 1 ), spot( g, w, e, - 1 ), spot( g, w, e, 1 ), spot( f, v, e, 1 ), [ e, 0, 0 ], hex );
		for ( const side of [ - 1, 1 ] ) p.quad( spot( f, v, - 1, side ), spot( g, w, - 1, side ), spot( g, w, 1, side ), spot( f, v, 1, side ), [ 0, ny * side, ns * side ], hex );

	}

}

// The strut between the legs that's an arch below, with a row of windows through it: `spring` where its arch starts, `crown` its middle.
function portal( p, d, t, half, spring, crown, head, windows, hex ) {

	const arch = s => spring + ( crown - spring ) * ( 1 - Math.min( 1, Math.abs( s ) / half ) ** 2.6 ) ** 0.62;
	const bay = 2 * half / windows, hole = bay * 0.31, rim = ( head - crown ) * 0.2;
	for ( let i = 0; i < windows; i ++ ) {

		const mid = - half + bay * ( i + 0.5 ), n = 5, at = k => mid - bay / 2 + bay * k / n;
		const low = Math.max( arch( mid - hole ), arch( mid + hole ), arch( mid ) ) + rim, high = head - rim * 1.15;
		// (Each window's sill and head, the bars between them, and its corners cut.)
		for ( const e of [ - 1, 1 ] ) { const a = mid + e * hole, c = mid + e * bay / 2; plate( p, d, t, Math.min( a, c ), Math.max( a, c ), arch( Math.min( a, c ) ), arch( Math.max( a, c ) ), head, head, hex, { ends: true } ); }
		for ( let k = 0; k < n; k ++ ) { const a = Math.max( mid - hole, at( k ) ), c = Math.min( mid + hole, at( k + 1 ) ); if ( c > a ) { plate( p, d, t, a, c, arch( a ), arch( c ), low, low, hex ); plate( p, d, t, a, c, high, high, head, head, hex ); } }
		const cut = Math.min( hole * 0.5, ( high - low ) * 0.3 );
		for ( const e of [ - 1, 1 ] ) {

			const s = mid + e * hole, q = s - e * cut;
			plate( p, d, t, Math.min( s, q ), Math.max( s, q ), low, low, e < 0 ? low + cut : low, e < 0 ? low : low + cut, hex );
			plate( p, d, t, Math.min( s, q ), Math.max( s, q ), e < 0 ? high - cut : high, e < 0 ? high : high - cut, high, high, hex );

		}

	}

	// Its flanges: along its head, and round the arch.
	p.box( d - t - 0.16, d + t + 0.16, head - 0.14, head + 0.08, - half, half, hex );
	for ( let k = 0; k < 24; k ++ ) { const s = - half + half * k / 12, q = s + half / 12; plate( p, d, t + 0.14, s, q, arch( s ) - 0.12, arch( q ) - 0.12, arch( s ) + 0.06, arch( q ) + 0.06, hex ); }

}

function tower( b, d, lights ) {

	const p = b.parts, road = b.road( d ), top = b.top - 1.6, land = Math.max( 2, b.ground( d, - 9 ), b.ground( d, 9 ) ), foot = land + 2.6, leg = legs( road, top, foot );
	// The piers: a long rounded one for the two, a stepped drum on it for each leg.
	const long = Array.from( { length: 32 }, ( _, i ) => { const t = i / 32 * Math.PI * 2, c = Math.cos( t ), s = Math.sin( t ); return [ d + c * 7.4, Math.sign( s ) * Math.min( 1, Math.abs( s ) * 1.25 ) ** 0.8 * 7.4 + Math.sign( s ) * 9.2 ]; } );
	p.upright( long, Math.min( - 5, b.ground( d, 0 ) - 5 ), land + 0.4, CONCRETE );
	for ( const side of [ - 1, 1 ] ) for ( const [ r, y0, y1 ] of [ [ 4.3, land + 0.4, land + 1.6 ], [ 3.3, land + 1.6, foot ] ] ) p.upright( Array.from( { length: 20 }, ( _, i ) => [ d + Math.cos( i / 10 * Math.PI ) * r, side * 8.7 + Math.sin( i / 10 * Math.PI ) * r ] ), y0, y1, CONCRETE );
	// The legs, of riveted plate: each side of them set back between its corners, with a joint every so often.
	const levels = [ foot, ( foot + road ) / 2, road, ( road + top ) / 2, top ], joints = [];
	for ( let y = foot + 0.5; y < top; y += 8.7 ) joints.push( y );
	for ( const side of [ - 1, 1 ] ) {

		const corner = ( y, i, j, grow = 0 ) => { const [ c, w, l ] = leg( y ); return [ d + i * ( l / 2 + grow ), y, side * c + j * ( w / 2 + grow ) ]; };
		for ( let k = 1; k < levels.length; k ++ ) {

			const y0 = levels[ k - 1 ], y1 = levels[ k ];
			for ( const [ i0, j0, i1, j1 ] of [ [ - 1, - 1, 1, - 1 ], [ 1, - 1, 1, 1 ], [ 1, 1, - 1, 1 ], [ - 1, 1, - 1, - 1 ] ] ) {

				const out = [ i0 + i1, 0, j0 + j1 ], face = ( u, v, grow, hex ) => { const of = ( y, t ) => { const m = corner( y, i0, j0, grow ), n = corner( y, i1, j1, grow ); return m.map( ( q, x ) => q + ( n[ x ] - q ) * t ); }; p.quad( of( y0, u ), of( y0, v ), of( y1, v ), of( y1, u ), out, hex ); };
				face( 0, 1, 0, SHADE );
				face( 0, 0.17, 0.07, GREEN );
				face( 0.83, 1, 0.07, GREEN );
				face( 0.42, 0.58, 0.05, GREEN );

			}

		}

		for ( const y of joints ) { const [ c, w, l ] = leg( y ); p.box( d - l / 2 - 0.1, d + l / 2 + 0.1, y, y + 0.42, side * c - w / 2 - 0.1, side * c + w / 2 + 0.1, GREEN ); }
		// (Its shoe, and the cable's saddle on its head.)
		const [ c0, w0, l0 ] = leg( foot ), [ c1, w1, l1 ] = leg( top );
		p.box( d - l0 / 2 - 0.5, d + l0 / 2 + 0.5, foot, foot + 0.9, side * c0 - w0 / 2 - 0.5, side * c0 + w0 / 2 + 0.5, GREEN );
		p.box( d - l1 / 2 - 0.45, d + l1 / 2 + 0.45, top, top + 0.35, side * c1 - w1 / 2 - 0.45, side * c1 + w1 / 2 + 0.45, GREEN );
		plate( p, d, 1.25, side * c1 - 0.5, side * c1 + 0.5, top + 0.35, top + 0.35, b.top - 0.1, b.top - 0.1, GREEN, { ends: true } );
		p.box( d - 0.5, d + 0.5, b.top - 0.1, b.top + 0.4, side * c1 - 0.28, side * c1 + 0.28, SHADE );
		p.box( d - 0.09, d + 0.09, b.top + 0.4, b.top + 1.9, side * c1 - 0.09, side * c1 + 0.09, GREEN );
		lights.push( [ d, b.top + 2, side * c1, [ 1, 0.16, 0.1 ], 2.4 ] );
		for ( let y = road + 9; y < top - 3; y += 9 ) lights.push( [ d, y, side * ( leg( y )[ 0 ] + 0.2 ), [ 0.16, 0.6, 0.5 ], 1 ] );

	}

	const inner = y => { const [ c, w ] = leg( y ); return c - w / 2 + 0.05; }, cross = ( y0, y1, size, t ) => { for ( const e of [ - 1, 1 ] ) brace( p, d, t * ( e > 0 ? 1 : 0.97 ), [ - e * inner( y0 ), y0 ], [ e * inner( y1 ), y1 ], size, GREEN ); };
	// Over the road: the strut with its windows and a rail on it, a cross, a smaller one, and the arch at the head.
	const beam = road + 12.1, peak = top - 0.4;
	portal( p, d, 0.85, inner( road + 9 ), road + 6.4, road + 9.7, beam, 7, GREEN );
	cross( beam + 0.5, road + 32.5, 0.72, 0.55 );
	cross( road + 34, peak - 4.4, 0.66, 0.5 );
	portal( p, d, 0.75, inner( peak - 2 ), peak - 4, peak - 2.1, peak, 7, GREEN );
	const rail = ( y, half ) => [ - 1, 1 ].map( e => [ [ d + e * 0.95, - half, y ], [ d + e * 0.95, half, y ] ] );
	b.group.add( railing( b.place, b.road, [ ...rail( beam + 0.05, inner( beam ) ), ...rail( top + 0.35, inner( top ) + 1.5 ) ], 1.05, barred( rails, GREEN ), 'lions-gate-railing' ) );
	// (The lantern in the middle of its head.)
	p.box( d - 0.55, d + 0.55, peak, peak + 1.1, - 0.55, 0.55, GREEN );
	p.box( d - 0.3, d + 0.3, peak + 1.1, peak + 2.3, - 0.3, 0.3, SHADE );
	p.box( d - 0.08, d + 0.08, peak + 2.3, peak + 3.8, - 0.08, 0.08, GREEN );
	// Under it: a strut the truss goes over, two more crosses, and an arched one just off the piers.
	const under = road - TRUSS - 0.6, waist = ( under + foot ) / 2 + 1;
	p.box( d - 1, d + 1, under - 1.6, under, - inner( under ), inner( under ), GREEN );
	cross( waist + 0.6, under - 1.7, 0.95, 0.6 );
	cross( foot + 3.2, waist - 0.6, 0.95, 0.6 );
	portal( p, d, 0.6, inner( foot + 2 ), foot + 0.4, foot + 1.4, foot + 2.7, 9, GREEN );

}

// The cables, their ropes in pairs with a clamp on each, and what holds them up and down at their ends.
function hung( b, lights ) {

	const p = b.parts;
	cables( b, b.cable, [ - HANG, HANG ], 0.24, CABLE, { step: 8, from: 0, to: b.end, sides6: 8 } );
	cables( b, b.cable, [ - HANG, HANG ], 0.24, CABLE, { step: 80, from: b.end, to: BLOCK[ 0 ] + 1, sides6: 8 } );
	for ( const side of [ - 1, 1 ] ) {

		const s = side * HANG;
		for ( let d = 28.5; d < b.end - 4; d += PANEL ) {

			if ( ! b.here( d ) || Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) ) < 5 ) continue;
			const y = b.cable( d ), road = b.road( d );
			for ( const x of [ - 0.24, 0.24 ] ) b.ropes.push( [ [ d + x, road - 0.4, s ], [ d + x, y, s ] ] );
			p.box( d - 0.42, d + 0.42, y - 0.36, y + 0.34, s - 0.31, s + 0.31, CABLE );

		}

		// (The string of white lights along each cable.)
		for ( let d = 6; d < b.end; d += 9 ) if ( b.here( d ) ) lights.push( [ d, b.cable( d ) + 0.5, s, [ 1, 0.93, 0.78 ], 2.2 ] );
		for ( const [ d, lean ] of [ [ 20, 1.1 ], [ b.end, 1.6 ] ] ) if ( b.here( d ) ) for ( const e of [ - 1, 1 ] ) p.beam( [ d + e * lean, b.road( d ) - 0.3, s ], [ d, b.cable( d ) - 0.2, s ], 0.34, 0.4, d < 100 ? CABLE : GREEN );
		// The concrete each goes into, at the road's edge.
		if ( b.first < 1 ) { const y = b.road( 0 ); p.box( - 1.5, 7, y - 2, y + 1.5, Math.min( s - 0.62, s + 0.62 ), Math.max( s - 0.62, s + 0.62 ), CONCRETE ); p.box( - 1.7, 7.2, y + 1.5, y + 1.75, s - 0.75, s + 0.75, CURB ); }

	}

	const [ a, c ] = BLOCK;
	if ( ! b.here( a ) ) return;
	const y = b.cable( a ), foot = Math.min( ...[ a, c ].flatMap( d => [ - 9, 9 ].map( s => b.ground( d, s ) ) ) ) - 1.5;
	p.box( a, c, foot, y + 1, - 9, 9, CONCRETE );
	p.box( a + 6, c - 1, y + 1, y + 2.4, - 8, 8, CONCRETE );
	for ( const s of [ - HANG, HANG ] ) p.box( a - 1.2, a, foot, y + 1.5, s - 1.1, s + 1.1, CONCRETE );

}

// The road's floor, the walks beside it, the barriers between them, the railings, and the steel under it all.
function deck( b ) {

	const p = b.parts, near = d => Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) ) < 18, from = Math.max( b.first, 0 ), to = b.last;
	const cuts = [];
	for ( let d = from; d < to; d += near( d ) ? 2 : near( d + 8 ) ? 4 : 8 ) cuts.push( d );
	cuts.push( to );
	const strip = ( a, c, s0, s1, t0, t1, up, down, hex ) => {

		const y0 = b.road( a ), y1 = b.road( c );
		p.quad( [ a, y0 + up, s0 ], [ c, y1 + up, t0 ], [ c, y1 + up, t1 ], [ a, y0 + up, s1 ], [ 0, 1, 0 ], hex );
		p.quad( [ a, y0 - down, s0 ], [ c, y1 - down, t0 ], [ c, y1 - down, t1 ], [ a, y0 - down, s1 ], [ 0, - 1, 0 ], UNDER );

	};
	for ( let i = 1; i < cuts.length; i ++ ) {

		const a = cuts[ i - 1 ], c = cuts[ i ], y0 = b.road( a ), y1 = b.road( c );
		if ( c - a < 0.01 ) continue;
		strip( a, c, - 5.9, 5.9, - 5.9, 5.9, 0.03, 0.45, FLOOR );
		for ( const side of [ - 1, 1 ] ) {

			if ( a >= 14 ) {

				const s0 = side * b.out( a ), s1 = side * b.out( c );
				strip( a, c, side * 5.8, s0, side * 5.8, s1, 0.15, 0.35, FLOOR );
				// Its green edge.
				p.quad( [ a, y0 - 0.55, s0 ], [ c, y1 - 0.55, s1 ], [ c, y1 + 0.24, s1 ], [ a, y0 + 0.24, s0 ], [ 0, 0, side ], GREEN );
				p.quad( [ a, y0 + 0.24, s0 ], [ c, y1 + 0.24, s1 ], [ c, y1 + 0.24, s1 - side * 0.16 ], [ a, y0 + 0.24, s0 - side * 0.16 ], [ 0, 1, 0 ], GREEN );
				p.quad( [ a, y0 + 0.1, s0 - side * 0.16 ], [ c, y1 + 0.1, s1 - side * 0.16 ], [ c, y1 + 0.24, s1 - side * 0.16 ], [ a, y0 + 0.24, s0 - side * 0.16 ], [ 0, 0, - side ], GREEN );

			}

			// The barrier: sloped on the road's side, on dark feet.
			if ( a < 7 || c > b.length - 6 ) continue;
			const face = ( s, h, t, k, out, hex ) => p.quad( [ a, y0 + h, side * s ], [ c, y1 + h, side * s ], [ c, y1 + k, side * t ], [ a, y0 + k, side * t ], out, hex );
			face( 5.5, 0, 5.5, 0.13, [ 0, 0, - side ], 0x3a3935 );
			face( 5.47, 0.13, 5.6, 0.86, [ 0, 0.2, - side ], CURB );
			face( 5.6, 0.86, 5.8, 0.86, [ 0, 1, 0 ], CURB );
			face( 5.8, 0.86, 5.84, 0, [ 0, 0, side ], CURB );

		}

	}

	const outer = [ - 1, 1 ].map( side => cuts.filter( d => d >= 26 && d < b.length - 3 ).map( d => [ d, side * ( b.out( d ) - 0.08 ), b.road( d ) + 0.2 ] ) ).filter( line => line.length > 1 );
	if ( outer.length ) b.group.add( railing( b.place, b.road, outer, 1.4, barred( bars, GREEN ), 'lions-gate-railing' ) );

	// Under the hung part: a truss below each cable, the beams across with an arm out under each walk, and the crosses between.
	for ( const [ a, c, i ] of b.panels( PANEL, 34, b.end ) ) {

		const y0 = b.road( a ), y1 = b.road( c ), m = ( a + c ) / 2, ym = b.road( m );
		for ( const s of [ - HANG, HANG ] ) {

			p.beam( [ a, y0 - 0.75, s ], [ c, y1 - 0.75, s ], 0.5, 0.6, GREEN );
			p.beam( [ a, y0 - TRUSS, s ], [ c, y1 - TRUSS, s ], 0.5, 0.5, GREEN );
			for ( const [ d, y ] of [ [ a, y0 ], [ m, ym ] ] ) p.beam( [ d, y - TRUSS, s ], [ d, y - 0.7, s ], 0.3, 0.3, SHADE );
			p.beam( [ a, y0 - 0.8, s ], [ m, ym - TRUSS, s ], 0.34, 0.28, GREEN );
			p.beam( [ m, ym - TRUSS, s ], [ c, y1 - 0.8, s ], 0.34, 0.28, GREEN );

		}

		for ( const [ d, y ] of [ [ a, y0 ], [ m, ym ] ] ) {

			p.box( d - 0.14, d + 0.14, y - 1.5, y - 0.45, - HANG, HANG, DEEP );
			for ( const side of [ - 1, 1 ] ) plate( p, d, 0.12, ...side < 0 ? [ - 8.9, - HANG, y - 0.75, y - 1.5 ] : [ HANG, 8.9, y - 1.5, y - 0.75 ], y - 0.35, y - 0.35, DEEP );

		}

		p.beam( [ a, y0 - TRUSS, - HANG ], [ a, y0 - TRUSS, HANG ], 0.34, 0.34, SHADE );
		p.beam( [ a, y0 - TRUSS, i % 2 ? - HANG : HANG ], [ c, y1 - TRUSS, i % 2 ? HANG : - HANG ], 0.28, 0.28, SHADE );
		for ( const s of [ - 3.6, 0, 3.6 ] ) p.beam( [ a, y0 - 0.7, s ], [ c, y1 - 0.7, s ], 0.24, 0.5, DEEP );

	}

}

// The viaduct: two girders of riveted plate from tower to tower, some of four legs and some of two, on concrete feet. ( None stands in Welch Street
// or Bridge Road, which go through under it at 1,250. )
const FOUR = [ 847, 962, 1068, 1176, 1290, 1398 ], TWO = [ 884, 1000, 1034, 1106, 1140, 1212, 1326, 1360, 1434, 1466, 1496, 1524 ], GIRDER = 4.7;
function viaduct( b ) {

	const p = b.parts, deep = 2.3;
	for ( const [ a, c ] of b.panels( 8, b.end, b.length ) ) {

		const y0 = b.road( a ), y1 = b.road( c ), lean = Math.min( 1, Math.max( 0, y0 - b.ground( a, 0 ) - 3 ) );
		for ( const side of [ - 1, 1 ] ) {

			const s = side * GIRDER;
			for ( const e of [ - 1, 1 ] ) p.quad( [ a, y0 - 0.4 - deep * lean, s + e * 0.05 ], [ c, y1 - 0.4 - deep * lean, s + e * 0.05 ], [ c, y1 - 0.4, s + e * 0.05 ], [ a, y0 - 0.4, s + e * 0.05 ], [ 0, 0, e ], SHADE );
			for ( const y of [ 0.55, 0.4 + deep * lean ] ) p.beam( [ a, y0 - y, s ], [ c, y1 - y, s ], 0.55, 0.14, GREEN );
			for ( const d of [ a, ( a + c ) / 2 ] ) p.box( d - 0.07, d + 0.07, b.road( d ) - 0.4 - deep * lean, b.road( d ) - 0.4, s - 0.26, s + 0.26, GREEN );
			plate( p, a, 0.12, ...side < 0 ? [ - 8.9, - GIRDER, y0 - 0.7, y0 - 1.7 ] : [ GIRDER, 8.9, y0 - 1.7, y0 - 0.7 ], y0 - 0.35, y0 - 0.35, DEEP );

		}

		p.box( a - 0.12, a + 0.12, y0 - 1.5, y0 - 0.4, - GIRDER, GIRDER, DEEP );
		p.beam( [ a, y0 - 0.4 - deep * lean, - GIRDER ], [ c, y1 - 0.4 - deep * lean, GIRDER ], 0.22, 0.22, SHADE );

	}

	const stand = ( d, wide ) => {

		if ( ! b.here( d ) ) return;
		const ends = wide ? [ - 1, 1 ] : [ 0 ], head = e => b.road( d + e * 5.6 ) - 0.5 - deep, foot = ( e, side ) => b.ground( d + e * 6.4, side * 6.9 ) + 0.5;
		if ( head( 0 ) - foot( 0, 1 ) < 2.5 ) return;
		// (A leg's middle, some way up it.)
		const spot = ( e, side, f ) => { const y = foot( e, side ) + ( head( e ) - foot( e, side ) ) * f; return [ d + e * ( 6.4 - 0.8 * f ), y, side * ( 6.9 - ( 6.9 - GIRDER ) * f ) ]; };
		const tiers = Math.max( 1, Math.round( ( head( 0 ) - foot( 0, 1 ) ) / 11 ) );
		for ( const e of ends ) for ( const side of [ - 1, 1 ] ) {

			const [ x, y, s ] = spot( e, side, 0 );
			p.box( x - 1.3, x + 1.3, y - 2.5, y, s - 1.3, s + 1.3, CONCRETE );
			p.beam( spot( e, side, 0 ), spot( e, side, 1 ), 0.75, 0.7, GREEN );

		}

		const lattice = ( at ) => {

			for ( let i = 0; i < tiers; i ++ ) {

				const f = i / tiers + ( i ? 0 : 0.03 ), g = ( i + 1 ) / tiers;
				p.beam( at( 0, f ), at( 1, g ), 0.32, 0.3, SHADE );
				p.beam( at( 1, f ), at( 0, g ), 0.32, 0.3, SHADE );
				p.beam( at( 0, g ), at( 1, g ), 0.42, 0.42, GREEN );

			}

		};
		for ( const e of ends ) { lattice( ( k, f ) => spot( e, k ? 1 : - 1, f ) ); p.box( d + e * 5.6 - 0.4, d + e * 5.6 + 0.4, head( e ) - 0.3, head( e ) + 0.6, - GIRDER - 0.5, GIRDER + 0.5, GREEN ); }
		if ( wide ) for ( const side of [ - 1, 1 ] ) lattice( ( k, f ) => spot( k ? 1 : - 1, side, f ) );

	};
	for ( const d of FOUR ) stand( d, true );
	for ( const d of TWO ) stand( d, false );

}

// Its lamps: green posts at the walks' edges, an arm with a scroll under it reaching in over the road, and a bell on its end.
function lamps( b, lights ) {

	const p = b.parts, glass = new Parts( b.place );
	for ( let d = 44; d < b.length - 8; d += 39.4 ) {

		if ( ! b.here( d ) ) continue;
		for ( const side of [ - 1, 1 ] ) {

			const y = b.road( d ) + 0.2, s = side * ( b.out( d ) - 0.2 ), at = ( out, up ) => [ d, y + up, s - side * out ];
			p.box( d - 0.16, d + 0.16, y, y + 0.9, s - 0.16, s + 0.16, GREEN );
			p.beam( at( 0, 0.9 ), at( 0, 7.9 ), 0.17, 0.17, GREEN );
			p.box( d - 0.12, d + 0.12, y + 7.9, y + 8.1, s - 0.12, s + 0.12, GREEN );
			const arm = [ [ 0, 6.9 ], [ 0.35, 7.55 ], [ 0.95, 8.05 ], [ 1.8, 8.4 ], [ 2.8, 8.55 ], [ 3.5, 8.5 ] ];
			for ( let i = 1; i < arm.length; i ++ ) p.beam( at( ...arm[ i - 1 ] ), at( ...arm[ i ] ), 0.11, 0.11, GREEN );
			const curl = Array.from( { length: 7 }, ( _, i ) => { const t = i / 6 * Math.PI * 1.6; return [ 0.42 - Math.cos( t ) * 0.3, 7.12 + Math.sin( t ) * 0.3 ]; } );
			for ( let i = 1; i < curl.length; i ++ ) p.beam( at( ...curl[ i - 1 ] ), at( ...curl[ i ] ), 0.07, 0.07, GREEN );
			// The bell.
			const c = s - side * 3.5, ring = ( r, h ) => Array.from( { length: 8 }, ( _, i ) => [ d + Math.cos( i / 4 * Math.PI ) * r, y + h, c + Math.sin( i / 4 * Math.PI ) * r ] );
			const rings = [ [ 0.07, 8.52 ], [ 0.13, 8.3 ], [ 0.24, 8.14 ], [ 0.31, 7.86 ], [ 0.46, 7.7 ] ].map( q => ring( ...q ) );
			for ( let k = 1; k < rings.length; k ++ ) for ( let i = 0; i < 8; i ++ ) { const j = ( i + 1 ) % 8, t = ( i + 0.5 ) / 4 * Math.PI; p.quad( rings[ k ][ i ], rings[ k ][ j ], rings[ k - 1 ][ j ], rings[ k - 1 ][ i ], [ Math.cos( t ), 0.3, Math.sin( t ) ], GREEN ); }
			for ( let i = 0; i < 4; i ++ ) glass.quad( rings[ 4 ][ 0 ], rings[ 4 ][ i * 2 ], rings[ 4 ][ ( i * 2 + 1 ) % 8 ], rings[ 4 ][ ( i * 2 + 2 ) % 8 ], [ 0, - 1, 0 ], LAMP );
			lights.push( [ d, y + 7.6, c, [ 1, 0.76, 0.46 ], 1.5 ] );

		}

	}

	b.group.add( ...glass.meshes( new MeshStandardMaterial( { vertexColors: true, roughness: 0.4, metalness: 0, emissive: LAMP, emissiveIntensity: 0.35 } ), 'lions-gate-lamps' ) );

}

// The lane signals: over each lane a green arrow for the cars that may use it and a red cross for those coming the other way. The one in the middle
// changes with the traffic: here it goes north, as the paint and the cars do ( own-bridges.js's `sections` ).
export const LANES = [ [ 3.6, - 1 ], [ 0, 1 ], [ - 3.6, 1 ] ];
const GANTRIES = [ 26, 214, 424, 634, 868, 1080, 1306, 1510 ];
function signals( b, lights ) {

	const p = b.parts, lit = new Parts( b.place );
	for ( const d of GANTRIES ) {

		if ( ! b.here( d ) ) continue;
		const y = b.road( d ), out = 6.05, arch = h => Array.from( { length: 11 }, ( _, i ) => { const f = i / 5 - 1; return [ d, y + h + 0.55 * ( 1 - f * f ), f * out ]; } );
		for ( const s of [ - out, out ] ) p.beam( [ d, y, s ], [ d, y + 6.5, s ], 0.2, 0.2, GREEN );
		const [ low, high ] = [ arch( 5.75 ), arch( 6.35 ) ];
		for ( let i = 1; i < low.length; i ++ ) { p.beam( low[ i - 1 ], low[ i ], 0.13, 0.13, DEEP ); p.beam( high[ i - 1 ], high[ i ], 0.13, 0.13, DEEP ); if ( i % 2 ) p.beam( low[ i ], high[ i ], 0.07, 0.07, DEEP ); }
		for ( const [ s, way ] of LANES ) {

			const m = y + 6.28 + 0.55 * ( 1 - ( s / out ) ** 2 );
			p.box( d - 0.24, d + 0.24, m - 0.42, m + 0.42, s - 0.62, s + 0.62, BLACK );
			for ( const face of [ - 1, 1 ] ) {

				const go = face * way < 0, x = d + face * 0.27, stroke = ( a, c ) => lit.beam( [ x, m + a[ 1 ], s + a[ 0 ] ], [ x, m + c[ 1 ], s + c[ 0 ] ], 0.03, 0.1, go ? GO : STOP );
				if ( go ) { stroke( [ 0, 0.28 ], [ 0, - 0.28 ] ); for ( const e of [ - 1, 1 ] ) stroke( [ 0, - 0.29 ], [ e * 0.23, - 0.04 ] ); }
				else for ( const e of [ - 1, 1 ] ) stroke( [ - 0.24, - 0.24 * e ], [ 0.24, 0.24 * e ] );
				lights.push( [ d + face * 0.45, m, s, go ? [ 0.15, 1, 0.4 ] : [ 1, 0.14, 0.08 ], 0.7 ] );

			}

		}

	}

	b.group.add( ...lit.meshes( new MeshBasicMaterial( { vertexColors: true } ), 'lions-gate-signals' ) );

}

// The way on to it from Stanley Park: either side of the road a lion on its plinth, looking down the road, before a tall fluted pylon with a
// lantern on its head.
const rough = new MeshStandardMaterial( { name: 'concrete', color: 0xffffff, vertexColors: true, roughness: 0.95, metalness: 0 } );
function entrance( b, lion ) {

	const p = new Parts( b.place ), road = b.road( 0 );
	for ( const side of [ - 1, 1 ] ) {

		const s = side * 9.6, foot = Math.min( ...[ - 9, 2 ].flatMap( d => [ - 1.9, 1.9 ].map( x => b.ground( d, s + x ) ) ) ) - 1, y = Math.max( road, b.ground( - 5, s ) );
		// (The pylon: two shoulders, its fluted middle, a step at its foot.)
		p.box( - 2.4, 2.4, foot, y + 0.7, s - 2, s + 2, STONE_DARK );
		p.box( - 1.6, 1.6, y + 0.7, y + 7.2, s - 1.8, s + 1.8, STONE );
		p.box( - 1.85, 1.85, y + 0.7, y + 8.1, s - 1.4, s + 1.4, STONE );
		p.box( - 1.95, 1.95, y + 0.7, y + 8.6, s - 1.02, s + 1.02, STONE_DARK );
		for ( let i = 0; i < 5; i ++ ) p.box( - 2.08, 2.08, y + 0.7, y + 8.6, s - 0.98 + i * 0.42, s - 0.98 + i * 0.42 + 0.27, STONE );
		p.box( - 1.7, 1.7, y + 8.6, y + 8.85, s - 0.9, s + 0.9, STONE_DARK );
		for ( const [ r, h0, h1 ] of [ [ 0.78, 8.85, 9.02 ], [ 0.6, 9.02, 9.5 ], [ 0.86, 9.5, 9.62 ], [ 0.5, 9.62, 9.8 ] ] ) b.parts.upright( Array.from( { length: 8 }, ( _, i ) => [ Math.cos( ( i + 0.5 ) / 4 * Math.PI ) * r, s + Math.sin( ( i + 0.5 ) / 4 * Math.PI ) * r ] ), y + h0, y + h1, GREEN );
		// Its lion's plinth, stepped.
		p.box( - 8.1, - 2.2, foot, y + 0.75, s - 1.5, s + 1.5, STONE_DARK );
		p.box( - 7.8, - 2.2, y + 0.75, y + 1.75, s - 1.28, s + 1.28, STONE );
		p.box( - 8, - 2.2, y + 1.75, y + 1.98, s - 1.42, s + 1.42, STONE );
		if ( lion ) {

			// (Looking at who comes, its claws over the plinth's edge.)
			const copy = lion.clone(), at = b.place( [ - 6.75, y + 2.04, s ] );
			copy.position.copy( at );
			const face = b.place( [ - 7.75, y + 2.04, s ] );
			copy.rotation.y = Math.atan2( face.x - at.x, face.z - at.z );
			copy.scale.setScalar( 1.2 );
			b.group.add( copy );

		}

	}

	b.group.add( ...p.meshes( lay( rough ), 'lions-gate-pylons' ) );

}

// The lamps that show after dark: [ along, up, across, colour, how big ].
function nightLights( list, place ) {

	const points = glows( list.length, 3.2 ), { position, tint, shine } = points.geometry.attributes;
	list.forEach( ( [ d, y, s, colour, big ], i ) => {

		const p = place( [ d, y, s ] );
		position.setXYZ( i, p.x, p.y, p.z );
		tint.setXYZ( i, colour[ 0 ] * big, colour[ 1 ] * big, colour[ 2 ] * big );
		shine.setX( i, 1 );

	} );
	points.name = 'lions-gate-lights';
	return points;

}
