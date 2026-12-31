// A water park's slides: a tower of decks and stairs, and off its top a racer of three lanes, an open flume that winds and a closed tube that
// goes once round, all into one long pool. What sports.js puts on a pitch of that kind (sports-plan.js finds the room for each in the park's
// ground), in the pitch's own metres ( u along it, v across, y up ). It's always one size: 46 m by 28.
import { waterSheets } from './splash-pad.js';

const TAU = Math.PI * 2;
const SLIDES = [ [ 0x2f7fc4, 0xe6c23a, 0xd4523c ], [ 0x2f9f8f, 0xe08a34, 0x7a59b0 ], [ 0xd4523c, 0x3a8fd0, 0xe6c23a ] ], STEEL = 0x9aa3a8, WOOD = 0x9a7a58, DECK = 0xc9c4b8, POOL = 0x6fb4c6, RIM = 0xe4e2da;

const even = ( line, step ) => {

	const out = [ line[ 0 ] ];
	let left = step;
	for ( let i = 1; i < line.length; i ++ ) {

		let a = line[ i - 1 ];
		const b = line[ i ];
		for ( let d = Math.hypot( ...b.map( ( c, k ) => c - a[ k ] ) ); d >= left; d = Math.hypot( ...b.map( ( c, k ) => c - a[ k ] ) ) ) { const at = a, t = left / d; a = b.map( ( c, k ) => at[ k ] + ( c - at[ k ] ) * t ); out.push( a ); left = step; }
		left -= Math.hypot( ...b.map( ( c, k ) => c - a[ k ] ) );

	}

	return out;

};

// A way down along a flat line, from one height to another: steeper to begin with, level at the last.
const down = ( flat, top, foot ) => {

	const gone = [ 0 ];
	for ( let i = 1; i < flat.length; i ++ ) gone.push( gone[ i - 1 ] + Math.hypot( flat[ i ][ 0 ] - flat[ i - 1 ][ 0 ], flat[ i ][ 1 ] - flat[ i - 1 ][ 1 ] ) );
	return flat.map( ( [ u, v ], i ) => { const s = gone[ i ] / gone.at( - 1 ); return [ u, v, foot + ( top - foot ) * ( 1 - s ) ** 1.12 ]; } );

};

/** Where everything goes: the tower, each slide's middle line [ u, v, y ]s, the pool. */
export function planWaterSlides( seed = 0 ) {

	const high = 9.6, tower = { u: - 18.5, v: 0, half: 2.6, high }, start = tower.u + tower.half, end = 13.5;
	const arc = ( n, at ) => Array.from( { length: n + 1 }, ( _, i ) => at( i / n ) );
	// ( The racer: straight, over two humps. It starts from the lower deck, out to one side. )
	const racer = arc( 40, s => [ start + ( end - start ) * s, - 9.2, 6.4 * ( 1 - s ) ** 1.25 + 0.55 + 0.55 * Math.sin( s * Math.PI ) * Math.max( 0, Math.sin( s * TAU * 2 - 0.8 ) ) ] );
	const flume = down( arc( 60, s => [ start + ( end - start ) * s, - 1.6 + 3 * Math.sin( s * TAU * 1.5 ) * Math.min( 1, s * 5, ( 1 - s ) * 6 ) ] ), high, 0.75 );
	// ( The tube: along, once round to the left, and on. )
	const r = 4, cu = 0.5, cv = 8.4;
	const tube = down( [ ...arc( 14, s => [ start + ( cu - start ) * s, 1.4 + ( cv - r - 1.4 ) * s * s * ( 3 - 2 * s ) ] ), ...arc( 36, s => [ cu + Math.sin( s * TAU ) * r, cv - Math.cos( s * TAU ) * r ] ).slice( 1 ), ...arc( 12, s => [ cu + ( end - cu ) * s, cv - r + 2.2 * s * s * ( 3 - 2 * s ) ] ).slice( 1 ) ], high, 0.85 );
	return { high, tower, racer, flume, tube, pool: { u0: 12.6, u1: 21.5, v0: - 12.6, v1: 9.6 }, colours: SLIDES[ seed % SLIDES.length ],
		folk: [ [ 11, - 13, 0 ], [ 9.4, 1.8, 0 ], [ 10.8, 10.6, 0 ], [ 22.4, - 6, 0 ], [ 22.5, 4, 0 ], [ tower.u + 0.6, - 0.8, high ], [ tower.u - 0.7, 0.9, high ] ].map( ( [ u, v, y ], id ) => ( { id, u, v, y, yaw: id * 2.1 + seed, speed: 0, phase: 0 } ) ) };

}

/** @param face( corners, way, colour ), box( u, v, y0, y1, half length, half width, colour ), to: as splash-pad.js has them; @return the water */
export function drawWaterSlides( plan, { face, box, to } ) {

	const { high, tower, pool, colours } = plan, water = waterSheets( to );
	// A shape ( [ aside, up ]s ) drawn along a line, both its sides.
	const frames = line => line.map( ( p, i ) => { const a = line[ Math.max( 0, i - 1 ) ], b = line[ Math.min( line.length - 1, i + 1 ) ], du = b[ 0 ] - a[ 0 ], dv = b[ 1 ] - a[ 1 ], long = Math.hypot( du, dv ) || 1; return { p, s: [ - dv / long, du / long ] }; } );
	const spot = ( { p, s }, [ x, y ] ) => [ p[ 0 ] + s[ 0 ] * x, p[ 1 ] + s[ 1 ] * x, p[ 2 ] + y ];
	const along = ( line, shape, hex, both = true ) => {

		const at = frames( line );
		for ( let i = 1; i < at.length; i ++ ) for ( let k = 1; k < shape.length; k ++ ) {

			// ( Outward is to the right of the way the shape goes round. )
			const a = shape[ k - 1 ], b = shape[ k ], x = b[ 1 ] - a[ 1 ], y = a[ 0 ] - b[ 0 ], { s } = at[ i ], way = [ s[ 0 ] * x, s[ 1 ] * x, y ], ring = [ spot( at[ i - 1 ], a ), spot( at[ i - 1 ], b ), spot( at[ i ], b ), spot( at[ i ], a ) ];
			face( ring, way, hex );
			if ( both ) face( ring, way.map( c => - c ), hex );

		}

	};
	const flow = ( line, half, lift, thick ) => water.sheet( frames( line ).map( f => [ spot( f, [ - half, lift ] ), spot( f, [ 0, lift ] ), spot( f, [ half, lift ] ) ] ), line.map( () => thick ) );
	// Posts under a line, where it's high enough to want them.
	const posts = ( line, from, wide = 0 ) => { for ( const [ u, v, y ] of even( line, 4.6 ).slice( 1 ) ) if ( y - from > 0.9 ) { for ( const side of wide ? [ - wide, wide ] : [ 0 ] ) box( u, v + side, 0, y - from, 0.09, 0.09, STEEL ); if ( wide ) box( u, v, y - from - 0.12, y - from, 0.07, wide, STEEL ); } };

	const trough = Array.from( { length: 7 }, ( _, i ) => { const a = Math.PI * ( 1 + i / 6 ); return [ Math.cos( a ) * 0.62, 0.55 + Math.sin( a ) * 0.62 ]; } );
	along( plan.flume, [ [ - 0.72, 0.56 ], ...trough, [ 0.72, 0.56 ] ], colours[ 1 ] );
	flow( plan.flume, 0.34, 0.06, 0.8 );
	posts( plan.flume, 0.1 );
	along( plan.tube, Array.from( { length: 9 }, ( _, i ) => { const a = i / 8 * TAU; return [ Math.cos( a ) * 0.6, 0.55 + Math.sin( a ) * 0.6 ]; } ), colours[ 2 ] );
	posts( plan.tube, 0.08 );
	// ( Three lanes, a ridge between each. )
	along( plan.racer, [ [ - 2.15, 0.42 ], [ - 2.05, 0 ], [ - 0.72, 0 ], [ - 0.66, 0.24 ], [ - 0.6, 0 ], [ 0.6, 0 ], [ 0.66, 0.24 ], [ 0.72, 0 ], [ 2.05, 0 ], [ 2.15, 0.42 ] ], colours[ 0 ] );
	for ( const x of [ - 1.38, 0, 1.38 ] ) flow( plan.racer.map( ( [ u, v, y ] ) => [ u, v + x, y ] ), 0.42, 0.04, 0.7 );
	posts( plan.racer, 0.1, 1.7 );

	// The tower: four posts, a deck half way that runs out to the racer, one at the top, a roof, stairs up the back.
	const { u, v, half } = tower, mid = plan.racer[ 0 ][ 2 ];
	for ( const x of [ - half, half ] ) for ( const y of [ - half, half ] ) box( u + x, v + y, 0, high + 2.7, 0.14, 0.14, STEEL );
	box( u, v, high - 0.2, high, half + 0.15, half + 0.15, WOOD );
	box( u, v, mid - 0.2, mid, half + 0.15, half + 0.15, WOOD );
	box( u + half - 1.2, ( v - half - 11.4 ) / 2, mid - 0.2, mid, 1.2, ( 11.4 - half ) / 2, WOOD );
	for ( const y of [ - 11.2, - 7 ] ) for ( const x of [ - 2.2, - 0.2 ] ) box( u + half + x, y, 0, mid, 0.1, 0.1, STEEL );
	for ( const level of [ high, mid ] ) for ( const y of [ 0.55, 1.05 ] ) {

		box( u, v + half, level + y, level + y + 0.05, half, 0.03, STEEL );
		if ( level === high ) box( u, v - half, level + y, level + y + 0.05, half, 0.03, STEEL );
		else { box( u + half - 2.4, ( v - half - 11.4 ) / 2, level + y, level + y + 0.05, 0.03, ( 11.4 - half ) / 2, STEEL ); box( u + half - 1.2, - 11.4, level + y, level + y + 0.05, 1.2, 0.03, STEEL ); }

	}

	const eave = high + 2.6, top = high + 4;
	for ( const [ a, b ] of [ [ [ - 1, - 1 ], [ 1, - 1 ] ], [ [ 1, - 1 ], [ 1, 1 ] ], [ [ 1, 1 ], [ - 1, 1 ] ], [ [ - 1, 1 ], [ - 1, - 1 ] ] ] ) {

		const w = half + 0.7, corner = ( [ x, y ] ) => [ u + x * w, v + y * w, eave ], tip = [ u, v, top ], way = [ a[ 0 ] + b[ 0 ], a[ 1 ] + b[ 1 ], 3 ];
		face( [ corner( a ), corner( b ), tip, tip.map( ( c, k ) => k === 2 ? c : c + 0.01 ) ], way, colours[ 0 ] );
		face( [ corner( a ), corner( b ), tip, tip.map( ( c, k ) => k === 2 ? c : c + 0.01 ) ], way.map( c => - c ), DECK );

	}

	// ( Four flights to and fro beside the tower, each a run of steps. )
	const flights = 4, rise = high / flights, back = v + half + 0.9;
	for ( let f = 0; f < flights; f ++ ) {

		const side = f % 2 ? 1 : - 1, lane = back + ( f % 2 ) * 1.5, steps = 9;
		for ( let i = 0; i < steps; i ++ ) box( u + side * ( - 1 + ( i + 0.5 ) / steps * 2 ) * - ( half - 0.5 ) * - 1, lane, f * rise + ( i + 0.6 ) / steps * rise, f * rise + ( i + 1 ) / steps * rise, ( half - 0.5 ) / steps + 0.02, 0.62, WOOD );
		box( u + side * ( half + 0.2 ), back + 0.75, ( f + 1 ) * rise - 0.15, ( f + 1 ) * rise, 0.7, 1.45, WOOD );
		if ( f >= flights - 2 ) box( u + side * ( half + 0.8 ), back + 2.1, 0, ( f + 1 ) * rise + 1, 0.07, 0.07, STEEL );

	}

	// The pool they all come down into.
	const { u0, u1, v0, v1 } = pool, mu = ( u0 + u1 ) / 2, mv = ( v0 + v1 ) / 2, hu = ( u1 - u0 ) / 2, hv = ( v1 - v0 ) / 2;
	for ( const [ a, b, l, w ] of [ [ u0, mv, 0.25, hv + 0.25 ], [ u1, mv, 0.25, hv + 0.25 ], [ mu, v0, hu - 0.25, 0.25 ], [ mu, v1, hu - 0.25, 0.25 ] ] ) box( a, b, 0, 0.42, l, w, RIM );
	face( [ [ u0, v0, 0.3 ], [ u1, v0, 0.3 ], [ u1, v1, 0.3 ], [ u0, v1, 0.3 ] ], [ 0, 0, 1 ], POOL );
	for ( const [ line, wide ] of [ [ plan.racer, 2 ], [ plan.flume, 0.7 ], [ plan.tube, 0.7 ] ] ) { const [ a, b, y ] = line.at( - 1 ); water.sheet( [ [ a, y ], [ a + 0.4, 0.42 ], [ a + 2, 0.36 ], [ a + 4.2, 0.33 ] ].map( ( [ x, h ], i ) => [ - 1, 0, 1 ].map( k => [ x, b + k * wide * ( 0.8 + i * 0.2 ), h ] ) ), [ 0.9, 1, 0.7, 0 ] ); }
	return water.mesh( 'slides water' );

}
