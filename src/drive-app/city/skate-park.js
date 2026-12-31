// A skate park on its slab, and a BMX track's dirt: what sports.js puts on a pitch of either kind. All of it is worked out from the
// pitch's size: quarter pipes at the ends, a raised bowl where there's room for one, a fun box in the middle, stairs, ledges, rails.
// Everything's in the pitch's own metres ( u along it, v across, y up from the slab ); nothing here knows about the map.

const CONCRETE = 0xb9b6ad, PALE = 0xc6c3ba, DULL = 0x9c9a93, STEEL = 0x8b9299, TILE = 0x5fa3b8, DIRT = 0x8f6f4d, PACKED = 0xa58560;
const PAINT = [ 0xb26a48, 0x46808a, 0xb99c5c, 0x6e5d82, 0x5f8a68, 0xa9626e ];

/** A quarter pipe's curve, from the floor ( 0, 0 ) to its lip, `high` up: [ along, height ]s. */
export function curve( high, round, steps = 7 ) {

	const last = Math.acos( 1 - high / round );
	return Array.from( { length: steps + 1 }, ( _, i ) => { const a = last * i / steps; return [ round * Math.sin( a ), round * ( 1 - Math.cos( a ) ) ]; } );

}

/** Where everything goes on a slab of that size ( half its length and width ): for the drawing, whoever skates there, and the tests. */
export function planSkatePark( halfL, halfW, seed = 0 ) {

	const high = Math.min( 1.9, 0.7 + halfL * 0.045 ), round = high * 1.35, run = curve( high, round ).at( - 1 )[ 0 ], deck = 1.3;
	const plan = { high, round, run, deck, pipes: [], paint: Array.from( { length: 3 }, ( _, i ) => PAINT[ ( seed + i * 2 ) % PAINT.length ] ) };
	const edge = 0.5, wide = halfW - edge;
	// ( A pipe: which end, how far across from and to. )
	plan.pipes.push( { end: - 1, from: - wide, to: wide } );
	const bowl = halfL > 14 && halfW > 6.5 ? Math.min( halfW - 0.4, halfL * 0.42, 9.5 ) : 0;
	if ( bowl ) plan.bowl = { u: halfL - bowl - 0.3, v: 0, r: bowl, high: Math.min( 1.7, bowl * 0.22 ) };
	else if ( halfL > 5.5 ) plan.pipes.push( { end: 1, from: - wide, to: wide > 4 ? 0 : wide }, ...wide > 4 ? [ { end: 1, from: 0.6, to: wide, bank: true } ] : [] );
	// What's left between them for the street things.
	const u0 = - halfL + run + deck + 2.2, u1 = bowl ? plan.bowl.u - bowl - 1.4 : halfL > 5.5 ? halfL - run - deck - 2.2 : halfL - 1;
	plan.street = [ u0, u1 ];
	const room = u1 - u0, middle = ( u0 + u1 ) / 2;
	if ( room > 5 && halfW > 3 ) plan.box = { u: middle, v: 0, long: Math.min( 4.2, room * 0.36 ), wide: Math.min( 2.6, halfW * 0.34 ), high: 0.65 };
	if ( room > 3 && halfW > 4 ) {

		plan.ledge = { u: middle - room * 0.12, v: - halfW * 0.7, long: Math.min( 2.6, room * 0.3 ), wide: 0.35, high: 0.42 };
		if ( halfW > 11 ) plan.stairs = { u: middle, v: halfW * 0.66, wide: Math.min( 2.6, halfW * 0.17 ), steps: 5 };
		else plan.rail = { u: middle + room * 0.08, v: halfW * 0.7, long: Math.min( 2.4, room * 0.3 ), high: 0.48 };
		if ( halfW > 9 ) plan.pad = { u: middle + room * 0.3, v: - halfW * 0.42, long: Math.min( 1.8, room * 0.16 ), wide: 0.9, high: 0.22 };

	}

	// The lines people ride, from one end to the other, clear of all that.
	const things = [ plan.box, plan.ledge, plan.rail && { ...plan.rail, wide: 0.1 }, plan.pad, plan.stairs ].filter( Boolean ), out = ( plan.box?.wide ?? 0 ) + 0.9;
	plan.lanes = ( room > 3 ? [ out, - out, wide * 0.93, - wide * 0.93 ] : [] ).filter( ( v, i, all ) => Math.abs( v ) < wide - 0.25 && things.every( t => Math.abs( v - t.v ) > t.wide + 0.55 ) && all.slice( 0, i ).every( w => Math.abs( v - w ) > 1.2 ) );
	return plan;

}

/** How high the slab's own slopes are at u, on the line v across it, and how steep ( up per metre of u ): the pipes and banks, not the things between them. */
export function riseAt( plan, halfL, u, v ) {

	const end = Math.sign( u ) || 1, pipe = plan.pipes.find( p => p.end === end && v >= p.from && v <= p.to );
	if ( ! pipe ) return [ 0, 0 ];
	const far = pipe.bank ? plan.run * 1.25 : plan.run, x = Math.abs( u ) - ( halfL - 0.4 - plan.deck - far );
	if ( x <= 0 ) return [ 0, 0 ];
	if ( x >= far ) return [ plan.high, 0 ];
	return pipe.bank ? [ plan.high * x / far, end * plan.high / far ] : [ plan.round - Math.sqrt( plan.round ** 2 - x * x ), end * x / Math.sqrt( plan.round ** 2 - x * x ) ];

}

const kidney = a => 1 - 0.09 * ( 1 - Math.cos( 2 * a ) ) - 0.05 * Math.cos( 3 * a + 1 );
const inBowl = ( { r, high } ) => { const lip = r - 1.7, turn = curve( high, high * 1.15, 5 ), reach = turn.at( - 1 )[ 0 ], floor = Math.max( 0.6, lip - reach ); return { lip, turn, reach, floor }; };

/** A spot part of the way ( 0 to 1 ) up a bowl's side, at the angle a round it: [ u, v, y, how steep the side is there ]. */
export function sideOf( bowl, a, part ) {

	const { lip, reach, floor } = inBowl( bowl ), y = bowl.high * part, round = bowl.high * 1.15, x = Math.sqrt( round ** 2 - ( round - y ) ** 2 ), d = ( floor + x * ( lip - floor ) / reach ) * kidney( a );
	return [ bowl.u + Math.cos( a ) * d, bowl.v + Math.sin( a ) * d, y + 0.02, x / Math.max( 0.05, round - y ) ];

}

/**
 * @param face( corners [ u, v, y ] x 4, which way it looks [ u, v, y ], colour ) draws one flat piece
 * @param box( u, v, y0, y1, half its length, half its width, colour ) an upright box along the pitch
 */
export function drawSkatePark( plan, halfL, halfW, { face, box } ) {

	const { high, round, run, deck, paint } = plan, back = halfL - 0.4;

	for ( const { end, from, to, bank } of plan.pipes ) {

		// ( x runs in from the back of the deck, towards the middle. )
		const at = ( x, v, y ) => [ end * ( back - x ), v, y ], line = bank ? [ [ 0, 0 ], [ run * 1.25, high ] ] : curve( high, round ), far = line.at( - 1 )[ 0 ];
		line.slice( 1 ).forEach( ( [ b, yb ], i ) => {

			const [ a, ya ] = line[ i ], x0 = deck + far - a, x1 = deck + far - b;
			face( [ at( x0, from, ya ), at( x0, to, ya ), at( x1, to, yb ), at( x1, from, yb ) ], [ - end * ( yb - ya ), 0, b - a ], PALE );
			// The cheeks under it, either side.
			for ( const [ v, way ] of [ [ from, - 1 ], [ to, 1 ] ] ) face( [ at( x0, v, 0 ), at( x1, v, 0 ), at( x1, v, yb ), at( x0, v, ya ) ], [ 0, way, 0 ], i < 4 ? DULL : paint[ 0 ] );

		} );
		face( [ at( 0, from, high ), at( 0, to, high ), at( deck, to, high ), at( deck, from, high ) ], [ 0, 0, 1 ], PALE );
		for ( const [ v, way ] of [ [ from, - 1 ], [ to, 1 ] ] ) face( [ at( 0, v, 0 ), at( deck, v, 0 ), at( deck, v, high ), at( 0, v, high ) ], [ 0, way, 0 ], paint[ 0 ] );
		// Its back is a painted wall, in long blocks of colour.
		const n = Math.max( 2, Math.round( ( to - from ) / 3 ) );
		for ( let i = 0; i < n; i ++ ) {

			const a = from + ( to - from ) * i / n, b = from + ( to - from ) * ( i + 1 ) / n, m = high * ( 0.35 + 0.3 * ( i % 3 ) / 2 );
			face( [ at( 0, a, 0 ), at( 0, b, 0 ), at( 0, b, m ), at( 0, a, m ) ], [ end, 0, 0 ], paint[ i % 3 ] );
			face( [ at( 0, a, m ), at( 0, b, m ), at( 0, b, high ), at( 0, a, high ) ], [ end, 0, 0 ], paint[ ( i + 1 ) % 3 ] );

		}

		const mid = ( from + to ) / 2, half = ( to - from ) / 2;
		if ( ! bank ) box( end * ( back - deck + 0.02 ), mid, high - 0.05, high + 0.035, 0.05, half, STEEL );
		// The railing along the back of the deck, and a ladder's worth of posts.
		for ( const y of [ 0.55, 1.05 ] ) box( end * ( back - 0.06 ), mid, high + y, high + y + 0.05, 0.025, half, STEEL );
		for ( let i = 0; i <= n; i ++ ) box( end * ( back - 0.06 ), from + 0.03 + ( to - from - 0.06 ) * i / n, high, high + 1.05, 0.03, 0.03, STEEL );

	}

	if ( plan.bowl ) {

		// A bowl stood on the slab: a floor, its sides curving up to a lip with tiles under it, a deck round that, and a sloping outside.
		const { u, v, r, high: up } = plan.bowl, around = 26, { lip, turn, reach, floor } = inBowl( plan.bowl ), shape = kidney;
		const spot = ( a, d, y ) => [ u + Math.cos( a ) * d * shape( a ), v + Math.sin( a ) * d * shape( a ), y ];
		const rings = [ [ 0, 0.02 ], ...turn.map( ( [ x, y ] ) => [ floor + x * ( lip - floor ) / reach, y + 0.02 ] ) ];
		for ( let i = 0; i < around; i ++ ) {

			const a = i / around * Math.PI * 2, b = ( i + 1 ) / around * Math.PI * 2, m = ( a + b ) / 2, cos = Math.cos( m ), sin = Math.sin( m );
			rings.slice( 1 ).forEach( ( [ d1, y1 ], k ) => {

				const [ d0, y0 ] = rings[ k ];
				face( [ spot( a, d0, y0 ), spot( b, d0, y0 ), spot( b, d1, y1 ), spot( a, d1, y1 ) ], [ - cos * ( y1 - y0 ), - sin * ( y1 - y0 ), d1 - d0 ], k === rings.length - 2 ? TILE : PALE );

			} );
			face( [ spot( a, lip, up + 0.05 ), spot( b, lip, up + 0.05 ), spot( b, lip + 0.12, up + 0.05 ), spot( a, lip + 0.12, up + 0.05 ) ], [ 0, 0, 1 ], STEEL );
			face( [ spot( a, lip, up - 0.03 ), spot( b, lip, up - 0.03 ), spot( b, lip, up + 0.05 ), spot( a, lip, up + 0.05 ) ], [ - cos, - sin, 0 ], STEEL );
			face( [ spot( a, lip + 0.12, up + 0.03 ), spot( b, lip + 0.12, up + 0.03 ), spot( b, r - 0.45, up + 0.03 ), spot( a, r - 0.45, up + 0.03 ) ], [ 0, 0, 1 ], PALE );
			face( [ spot( a, r - 0.45, up + 0.03 ), spot( b, r - 0.45, up + 0.03 ), spot( b, r, 0 ), spot( a, r, 0 ) ], [ cos, sin, 0.3 ], paint[ Math.floor( i / 3 ) % 3 ] );

		}

		// Steps up to the deck, on the side towards the street things.
		const foot = spot( Math.PI, r, 0 )[ 0 ];
		for ( let k = 0; k < 4; k ++ ) box( foot + 0.15 - 0.3 * ( 3 - k ) / 1 + 0.45, v, 0, ( up + 0.03 ) * ( k + 1 ) / 4, 0.16, 0.7, DULL );

	}

	if ( plan.box ) {

		// The fun box: a flat top with a slope up each way, and a rail down one side of it.
		const { u, v, long, wide, high: up } = plan.box, tl = long * 0.32, tw = wide * 0.62;
		const base = [ [ - long, - wide ], [ long, - wide ], [ long, wide ], [ - long, wide ] ], top = [ [ - tl, - tw ], [ tl, - tw ], [ tl, tw ], [ - tl, tw ] ], out = [ [ 0, - 1 ], [ 1, 0 ], [ 0, 1 ], [ - 1, 0 ] ];
		for ( let i = 0; i < 4; i ++ ) {

			const j = ( i + 1 ) % 4, to = ( [ x, y ], h ) => [ u + x, v + y, h ];
			face( [ to( base[ i ], 0 ), to( base[ j ], 0 ), to( top[ j ], up ), to( top[ i ], up ) ], [ out[ i ][ 0 ], out[ i ][ 1 ], 1 ], i % 2 ? PALE : paint[ 1 ] );

		}

		face( top.map( ( [ x, y ] ) => [ u + x, v + y, up ] ), [ 0, 0, 1 ], CONCRETE );
		box( u, v + tw * 0.55, up, up + 0.24, tl * 0.95, 0.16, DULL );
		box( u, v + tw * 0.55, up + 0.24, up + 0.27, tl * 0.95, 0.18, STEEL );

	}

	if ( plan.ledge ) {

		const { u, v, long, wide, high: up } = plan.ledge;
		box( u, v, 0, up, long, wide, CONCRETE );
		for ( const side of [ - 1, 1 ] ) box( u, v + side * wide, up - 0.06, up + 0.012, long, 0.03, STEEL );
		for ( const x of [ - 0.5, 0.5 ] ) box( u + x * long, v, 0.06, up - 0.08, long * 0.22, wide + 0.012, paint[ 2 ] );

	}

	if ( plan.rail ) {

		const { u, v, long, high: up } = plan.rail;
		box( u, v, up - 0.05, up, long, 0.03, STEEL );
		for ( const x of [ - 0.92, 0, 0.92 ] ) { box( u + x * long, v, 0, up - 0.05, 0.03, 0.03, STEEL ); box( u + x * long, v, 0, 0.02, 0.12, 0.12, STEEL ); }

	}

	if ( plan.pad ) {

		const { u, v, long, wide, high: up } = plan.pad;
		box( u, v, 0, up, long, wide, PALE );
		for ( const side of [ - 1, 1 ] ) box( u, v + side * wide, up - 0.05, up + 0.01, long, 0.025, STEEL );

	}

	if ( plan.stairs ) {

		// A platform with a slope up its one end and stairs down the other, a sloping wall either side of them and a handrail down the middle.
		const { u, v, wide, steps } = plan.stairs, up = steps * 0.17, tread = 0.38, down = steps * tread, long = 1.7;
		box( u - down / 2, v, 0, up, long, wide, CONCRETE );
		const a = u - down / 2 - long, b = u - down / 2 + long;
		face( [ [ a, v - wide, up ], [ a, v + wide, up ], [ a - 2.4, v + wide, 0 ], [ a - 2.4, v - wide, 0 ] ], [ - up, 0, 2.4 ], PALE );
		for ( const side of [ - 1, 1 ] ) face( [ [ a, v + side * wide, 0 ], [ a, v + side * wide, up ], [ a - 2.4, v + side * wide, 0 ], [ a - 2.4, v + side * wide, 0 ] ], [ 0, side, 0 ], paint[ 1 ] );
		for ( let k = 0; k < steps - 1; k ++ ) box( b + tread * ( k + 0.5 ), v, 0, up - 0.17 * ( k + 1 ), tread / 2, wide - 0.36, k % 2 ? DULL : CONCRETE );
		for ( const side of [ - 1, 1 ] ) {

			const v0 = v + side * ( wide - 0.36 ), v1 = v + side * wide, h = 0.36;
			face( [ [ b, v0, up + h ], [ b, v1, up + h ], [ b + down, v1, h ], [ b + down, v0, h ] ], [ up, 0, down ], CONCRETE );
			for ( const [ x, way ] of [ [ v0, - side ], [ v1, side ] ] ) face( [ [ b, x, 0 ], [ b, x, up + h ], [ b + down, x, h ], [ b + down, x, 0 ] ], [ 0, way, 0 ], paint[ 0 ] );
			face( [ [ b + down, v0, 0 ], [ b + down, v1, 0 ], [ b + down, v1, h ], [ b + down, v0, h ] ], [ 1, 0, 0 ], CONCRETE );
			face( [ [ b, v0, up ], [ b, v1, up ], [ b, v1, up + h ], [ b, v0, up + h ] ], [ - 1, 0, 0 ], CONCRETE );

		}

		for ( const [ x, y ] of [ [ b - 0.1, up ], [ b + down / 2, up / 2 ], [ b + down, 0 ] ] ) box( x, v, y, y + 0.72, 0.03, 0.03, STEEL );
		for ( const [ y, n ] of [ [ 0.72, [ up, 0, down ] ], [ 0.66, [ - up, 0, - down ] ] ] ) face( [ [ b - 0.1, v - 0.03, up + y ], [ b - 0.1, v + 0.03, up + y ], [ b + down, v + 0.03, y ], [ b + down, v - 0.03, y ] ], n, STEEL );
		for ( const side of [ - 1, 1 ] ) face( [ [ b - 0.1, v + side * 0.03, up + 0.66 ], [ b - 0.1, v + side * 0.03, up + 0.72 ], [ b + down, v + side * 0.03, 0.72 ], [ b + down, v + side * 0.03, 0.66 ] ], [ 0, side, 0 ], STEEL );

	}

}

/** A BMX track's way round: a loop with rollers down its sides and its ends banked. [ u, v, how high, how much higher outside, which way is out ( u, v ) ]s; one straight run where it's narrow. */
export function dirtTrack( halfL, halfW ) {

	const loop = halfW > 4.6, wide = loop ? Math.min( 1.6, halfW * 0.22 ) : Math.min( 1.8, halfW * 0.4 ), slope = 1.1;
	if ( ! loop ) {

		const n = Math.max( 12, Math.round( halfL * 2 ) );
		return { wide, slope, closed: false, line: Array.from( { length: n + 1 }, ( _, i ) => { const u = ( i / n * 2 - 1 ) * ( halfL - 1.4 ); return [ u, 0, 0.12 + 0.42 * ( 1 - Math.cos( ( u + halfL ) * Math.PI / 3 ) ) / 2 + ( i === 0 || i === n ? 0.6 : 0 ), 0, 0, 1 ]; } ) };

	}

	const r = halfW - wide - slope - 0.3, straight = halfL - halfW, line = [], every = 0.9, along = Math.max( 2, Math.round( straight * 2 / every ) ), round = 14;
	for ( const side of [ 1, - 1 ] ) {

		for ( let i = 0; i < along; i ++ ) { const s = i / along; line.push( [ side * ( 1 - 2 * s ) * straight * - 1, - side * r, 0.12 + 0.55 * ( 1 - Math.cos( s * Math.PI * 2 * Math.max( 1, Math.round( straight * 2 / 5.5 ) ) ) ) / 2, 0, 0, - side ] ); }
		for ( let i = 0; i < round; i ++ ) { const a = ( i / round - 0.5 ) * Math.PI; line.push( [ side * ( straight + Math.cos( a ) * r ), side * Math.sin( a ) * r, 0.12, 0.95 * Math.cos( a ), side * Math.cos( a ), side * Math.sin( a ) ] ); }

	}

	return { wide, slope, closed: true, line };

}

export function drawDirtTrack( halfL, halfW, { face } ) {

	const { wide, slope, closed, line } = dirtTrack( halfL, halfW );
	for ( let i = 0; i < line.length - ( closed ? 0 : 1 ); i ++ ) {

		const p = line[ i ], q = line[ ( i + 1 ) % line.length ];
		// ( Across it, from inside to out: the ground, the edge, the other edge, the ground. )
		const cut = ( [ u, v, y, more, ou, ov ] ) => [ [ - wide - slope * 0.7, 0 ], [ - wide, y ], [ wide, y + more ], [ wide + slope, 0 ] ].map( ( [ d, h ] ) => [ u + ou * d, v + ov * d, h ] );
		const a = cut( p ), b = cut( q );
		for ( let k = 0; k < 3; k ++ ) face( [ a[ k ], b[ k ], b[ k + 1 ], a[ k + 1 ] ], [ ( k - 1 ) * p[ 4 ], ( k - 1 ) * p[ 5 ], k === 1 ? 1 : 0.6 ], k === 1 ? PACKED : DIRT );

	}

}
