import { BufferGeometry, Float32BufferAttribute, Mesh } from 'three';
import { whiteWater } from './weirs.js';

// A splash pad: the round of wet concrete children run about on in summer, with hoops that rain, a mushroom, a tipping bucket and jets out of the
// ground. What sports.js puts on a pitch of that kind, all of it worked out from its size, in the pitch's own metres ( u along it, v across, y up ).

const TAU = Math.PI * 2;
const COLOURS = [ 0xc9362c, 0xe0b02a, 0x2b6cb8, 0x3c9a5b, 0xd9702c ], STEEL = 0xa9b0b5, SLAB = 0xb7b2a6, WET = 0x97a09d, LINE = 0x2f6fa8;

/** Where everything goes on a pad of that size ( half its length and width ): for the drawing, the children, and the tests. */
export function planSplashPad( halfL, halfW, seed = 0 ) {

	const plan = { halfL, halfW, hoops: [], jets: [], colours: COLOURS.map( ( _, i ) => COLOURS[ ( i + seed ) % COLOURS.length ] ) }, small = Math.min( halfL, halfW );
	// ( A row of hoops at one end, to run through; closer on a small pad. )
	const span = Math.min( 1.35, small * 0.3 ), apart = Math.min( 1.7, halfL * 0.2 );
	for ( let i = 0; i < ( halfL > 5 ? 3 : 2 ); i ++ ) plan.hoops.push( { u: - halfL * 0.62 + i * apart, v: 0, span, high: 2.3 } );
	// A ring of jets at the other, and what stands beside.
	const r = Math.min( 2.2, small * 0.42 ), u = halfL * 0.5;
	for ( let i = 0; i < 7; i ++ ) plan.jets.push( { u: u + Math.cos( i / 7 * TAU ) * r, v: Math.sin( i / 7 * TAU ) * r, a: i / 7 * TAU, high: 0.9 + 0.35 * ( i % 3 ) } );
	if ( small > 4 ) plan.mushroom = { u: halfL * 0.08, v: halfW * 0.55, r: 1, high: 2.5 };
	if ( small > 5 ) plan.bucket = { u: halfL * 0.1, v: - halfW * 0.55, high: 3.6 };
	return plan;

}

/** The children on it, `who` as crowds have them: each runs round it on a wavy way of its own; one stands by the jets. */
export function childrenOf( plan, few = false ) {

	const many = Math.min( few ? 3 : 6, 2 + Math.floor( plan.halfL * plan.halfW / 14 ) );
	return Array.from( { length: many }, ( _, id ) => ( { id, a: id / many * TAU, way: id % 2 ? 1 : - 1, out: 0.58 + 0.13 * ( id % 3 ), speed: id % 4 === 3 ? 0 : 1.5 + 0.35 * ( id % 3 ), phase: id * 0.37 % 1 } ) );

}

/** One on by dt: where on the pad and which way it's going ( an angle from +u towards +v ). */
export function play( who, dt, { halfL, halfW }, out = {} ) {

	if ( who.y !== undefined ) return Object.assign( out, who );
	const L = halfL * who.out, W = halfW * who.out;
	who.a = ( who.a + who.way * who.speed * dt / Math.max( 0.5, Math.hypot( Math.sin( who.a ) * L, Math.cos( who.a ) * W ) ) + TAU ) % TAU;
	who.phase = ( who.phase + dt * who.speed * 0.95 ) % 1;
	out.u = Math.cos( who.a ) * L; out.v = Math.sin( who.a ) * W;
	out.yaw = who.speed ? Math.atan2( Math.cos( who.a ) * W * who.way, - Math.sin( who.a ) * L * who.way ) : who.a + Math.PI;
	return out;

}

/** Running water as sheets, each a strip from where it comes out to where it lands: sheet( rows of [ u, v, y ]s, how thick each row is ), and at last the mesh of them all, which runs ( weirs.js ). */
export function waterSheets( to ) {

	const at = [], uv = [], colour = [], index = [];
	const sheet = ( rows, thick ) => {

		let gone = 0;
		rows.forEach( ( row, i ) => {

			if ( i ) gone += Math.hypot( ...row[ 0 ].map( ( c, k ) => c - rows[ i - 1 ][ 0 ][ k ] ) );
			row.forEach( ( p, k ) => {

				at.push( ...to( p ) );
				uv.push( k * 0.045 * row.length / ( row.length - 1 ), gone / 3.2 );
				colour.push( 1, 1, 1, thick[ i ] );
				if ( i && k ) { const n = at.length / 3 - 1, w = row.length; index.push( n - w - 1, n - 1, n - w, n - w, n - 1, n ); }

			} );

		} );

	};
	const mesh = name => {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new Float32BufferAttribute( at, 3 ) );
		geometry.setAttribute( 'uv', new Float32BufferAttribute( uv, 2 ) );
		geometry.setAttribute( 'color', new Float32BufferAttribute( colour, 4 ) );
		geometry.setIndex( index );
		geometry.computeVertexNormals();
		return Object.assign( new Mesh( geometry, whiteWater() ), { name } );

	};
	return { sheet, mesh };

}

/**
 * @param face( corners [ u, v, y ] x 4, which way it looks [ u, v, y ], colour ) draws one flat piece
 * @param to( [ u, v, y ] ) a spot in the city's own frame
 * @return the water, a mesh of its own: it runs ( weirs.js )
 */
export function drawSplashPad( plan, { face, to } ) {

	const { halfL, halfW, colours } = plan;
	// The pad: rings of concrete, the wet middle, and a blue line round it.
	const rings = [ [ 0, WET ], [ 0.4, WET ], [ 0.78, WET ], [ 0.81, LINE ], [ 1, SLAB ] ], around = 32;
	for ( let i = 0; i < around; i ++ ) {

		const a = i / around * TAU, b = ( i + 1 ) / around * TAU, at = ( t, k ) => [ Math.cos( t ) * halfL * k, Math.sin( t ) * halfW * k, 0 ];
		for ( let k = 1; k < rings.length; k ++ ) face( [ at( a, rings[ k - 1 ][ 0 ] ), at( b, rings[ k - 1 ][ 0 ] ), at( b, rings[ k ][ 0 ] ), at( a, rings[ k ][ 0 ] ) ], [ 0, 0, 1 ], rings[ k ][ 1 ] );

	}

	// A pipe along a line of points, six sides to it.
	const pipe = ( line, r, hex ) => {

		const frames = line.map( ( p, i ) => {

			const a = line[ Math.max( 0, i - 1 ) ], b = line[ Math.min( line.length - 1, i + 1 ) ], d = b.map( ( x, k ) => x - a[ k ] ), long = Math.hypot( ...d ) || 1, w = d.map( x => x / long );
			// ( Two ways square to it: one along u, as every pipe here bends in v and y or stands up; the other square to both. )
			const x = Math.abs( w[ 0 ] ) > 0.9 ? [ 0, 1, 0 ] : [ 1, 0, 0 ], y = [ w[ 1 ] * x[ 2 ] - w[ 2 ] * x[ 1 ], w[ 2 ] * x[ 0 ] - w[ 0 ] * x[ 2 ], w[ 0 ] * x[ 1 ] - w[ 1 ] * x[ 0 ] ];
			return { p, x, y };

		} );
		const spot = ( { p, x, y }, t ) => p.map( ( c, k ) => c + ( x[ k ] * Math.cos( t ) + y[ k ] * Math.sin( t ) ) * r );
		for ( let i = 1; i < line.length; i ++ ) for ( let k = 0; k < 6; k ++ ) {

			const a = k / 6 * TAU, b = ( k + 1 ) / 6 * TAU, m = ( a + b ) / 2, f = frames[ i ];
			face( [ spot( frames[ i - 1 ], a ), spot( frames[ i - 1 ], b ), spot( f, b ), spot( f, a ) ], f.x.map( ( c, j ) => c * Math.cos( m ) + f.y[ j ] * Math.sin( m ) ), hex );

		}

	};
	// A round shape stood on the pad: [ out, up ]s from the bottom.
	const turned = ( u, v, shape, hex, sides = 12 ) => {

		for ( let i = 0; i < sides; i ++ ) for ( let k = 1; k < shape.length; k ++ ) {

			const a = i / sides * TAU, b = ( i + 1 ) / sides * TAU, m = ( a + b ) / 2, at = ( t, [ r, y ] ) => [ u + Math.cos( t ) * r, v + Math.sin( t ) * r, y ], rise = shape[ k ][ 1 ] - shape[ k - 1 ][ 1 ], out = shape[ k ][ 0 ] - shape[ k - 1 ][ 0 ];
			face( [ at( a, shape[ k - 1 ] ), at( b, shape[ k - 1 ] ), at( b, shape[ k ] ), at( a, shape[ k ] ) ], [ Math.cos( m ) * rise, Math.sin( m ) * rise, - out ], hex );

		}

	};

	const water = waterSheets( to ), { sheet } = water;
	const bell = ( u, v, shape, thick, sides = 12 ) => sheet( shape.map( ( [ r, y ] ) => Array.from( { length: sides + 1 }, ( _, i ) => [ u + Math.cos( i / sides * TAU ) * r, v + Math.sin( i / sides * TAU ) * r, y ] ) ), thick );

	plan.hoops.forEach( ( { u, v, span, high }, i ) => {

		const leg = high - span;
		pipe( [ [ u, v - span, 0 ], ...Array.from( { length: 11 }, ( _, k ) => { const t = Math.PI * ( 1 - k / 10 ); return [ u, v + Math.cos( t ) * span, leg + Math.sin( t ) * span ]; } ), [ u, v + span, 0 ] ], 0.07, colours[ i ] );
		// ( Rain from three spouts under its top. )
		for ( const x of [ - 0.45, 0, 0.45 ] ) { const top = leg + Math.sqrt( 1 - x * x ) * span - 0.08; bell( u, v + x * span, [ [ 0.02, top ], [ 0.13, top - 0.4 ], [ 0.24, 0.02 ] ], [ 0.9, 0.5, 0.25 ], 7 ); }

	} );
	for ( const { u, v, a, high } of plan.jets ) {

		// An arc over towards the next but one, two strips crossed so that it shows from every side.
		const du = - Math.cos( a + 0.6 ), dv = - Math.sin( a + 0.6 ), reach = high * 1.1, row = k => { const s = k / 8; return [ u + du * reach * s, v + dv * reach * s, 4 * high * s * ( 1 - s ) + 0.02 ]; };
		for ( const flat of [ true, false ] ) sheet( Array.from( { length: 9 }, ( _, k ) => { const p = row( k ), w = 0.025 + 0.011 * k; return flat ? [ [ p[ 0 ] - dv * w, p[ 1 ] + du * w, p[ 2 ] ], [ p[ 0 ] + dv * w, p[ 1 ] - du * w, p[ 2 ] ] ] : [ [ p[ 0 ], p[ 1 ], p[ 2 ] + w ], [ p[ 0 ], p[ 1 ], Math.max( 0.01, p[ 2 ] - w ) ] ]; } ), [ 1, 1, 1, 0.95, 0.9, 0.85, 0.75, 0.65, 0.5 ] );
		turned( u, v, [ [ 0.09, 0 ], [ 0.09, 0.02 ], [ 0, 0.021 ] ], STEEL, 6 );

	}

	if ( plan.mushroom ) {

		const { u, v, r, high } = plan.mushroom;
		pipe( [ [ u, v, 0 ], [ u, v, high ] ], 0.1, colours[ 2 ] );
		turned( u, v, [ [ 0.1, high - 0.12 ], [ r, high ], [ r * 0.86, high + 0.24 ], [ r * 0.5, high + 0.42 ], [ 0, high + 0.48 ] ], colours[ 0 ], 14 );
		bell( u, v, [ [ r + 0.02, high ], [ r + 0.13, high - 0.7 ], [ r + 0.18, high - 1.5 ], [ r + 0.21, 0.02 ] ], [ 0.95, 0.75, 0.5, 0.35 ], 20 );

	}

	if ( plan.bucket ) {

		const { u, v, high } = plan.bucket;
		for ( const y of [ - 0.75, 0.75 ] ) pipe( [ [ u, v + y, 0 ], [ u, v + y, high ] ], 0.075, colours[ 3 ] );
		pipe( [ [ u, v - 0.75, high ], [ u, v, high + 0.02 ], [ u, v + 0.75, high ] ], 0.06, colours[ 3 ] );
		turned( u, v, [ [ 0, high - 1 ], [ 0.33, high - 1 ], [ 0.5, high - 0.18 ], [ 0.44, high - 0.18 ], [ 0.3, high - 0.8 ], [ 0, high - 0.8 ] ], colours[ 1 ], 12 );
		// ( It spills a little over its lip as it fills. )
		sheet( [ [ 0.51, high - 0.18, 0.1 ], [ 0.66, high - 1, 0.13 ], [ 0.76, high - 2.1, 0.17 ], [ 0.82, 0.02, 0.24 ] ].map( ( [ d, y, w ] ) => [ [ u + d, v - w, y ], [ u + d, v + w, y ] ] ), [ 0.9, 0.7, 0.55, 0.35 ] );

	}

	return water.mesh( 'splash' );

}
