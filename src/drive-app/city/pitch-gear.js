// What stands round the other pitches (sports.js has their grass and lines): a soccer field's corner flags, team shelters and a small stand,
// and the boarded box that ball hockey, roller hockey and box lacrosse are played in. Spots and tools as ballpark.js's.

const STEEL = 0x8d9497, BENCH = 0xb5babb, PALE = 0xf1f1ec, PAD = 0x6b7a74;

/** A small stand of plank seats, `rows` deep: `at( along, back )` a spot along it from its middle and back from its front; `turn` the way it runs. */
export function plankSeats( at, turn, rows, width, block ) {

	for ( let r = 0; r < rows; r ++ ) {

		const y = 0.45 + r * 0.28, d = r * 0.7;
		block( ...at( 0, d ), turn, y - 0.05, y, width, 0.13, 0xc3c8ca );
		if ( r ) block( ...at( 0, d - 0.3 ), turn, y - 0.32, y - 0.28, width, 0.14, 0xa8aeb0 );
		if ( r === 0 || r === rows - 1 ) for ( const s of [ - 0.9, 0, 0.9 ] ) block( ...at( s * width, d ), turn, 0, y - 0.05, 0.03, 0.03, STEEL );

	}

	if ( rows < 4 ) return;
	const top = ( rows - 1 ) * 0.7 + 0.25, h = 0.45 + ( rows - 1 ) * 0.28;
	for ( const y of [ h + 0.5, h + 1 ] ) block( ...at( 0, top ), turn, y - 0.04, y, width, 0.02, STEEL );
	for ( const s of [ - 1, 0, 1 ] ) block( ...at( s * width, top ), turn, 0, h + 1, 0.025, 0.025, STEEL );

}

/**
 * A soccer field's. @param field { halfL, halfW, seated: whether it has a stand, seed }
 * @return { shelters, seats, flags }
 */
export function drawFieldGear( { halfL, halfW, seated = false, seed = 0 }, { block, slab, free } ) {

	const L = halfL - 2, W = halfW - 2, made = { shelters: 0, seats: 0, flags: 0 };
	for ( const a of [ - 1, 1 ] ) for ( const b of [ - 1, 1 ] ) {

		made.flags ++;
		block( a * L, b * W, 0, 0, 1.5, 0.018, 0.018, PALE );
		slab( [ [ a * L, b * W, 1.5 ], [ a * L, b * W, 1.16 ], [ a * L - a * 0.02, b * ( W - 0.44 ), 1.2 ], [ a * L - a * 0.02, b * ( W - 0.44 ), 1.46 ] ], [ - a, 0, 0 ], ( a * b > 0 ) ^ ( seed & 1 ) ? 0xf0d13a : 0xe2632c );

	}

	// (The sides' shelters by the halfway line: a bench, a back and ends of grey sheet, a roof leaning out.)
	const side = seed % 2 ? 1 : - 1, big = L > 38, long = big ? 2.9 : 2, away = halfW + 1.6;
	for ( const s of [ - 1, 1 ] ) {

		const mid = s * ( big ? 9 : 5.5 ), at = ( x, d ) => [ mid + x, side * ( away + d ) ];
		if ( ! [ - long, 0, long ].every( x => [ 0, 1.4 ].every( d => free( ...at( x, d ), 0.5 ) ) ) ) continue;
		made.shelters ++;
		block( ...at( 0, 0.85 ), 0, 0.42, 0.47, long - 0.15, 0.17, BENCH );
		for ( const x of [ - 0.8, 0.8 ] ) block( ...at( x * long, 0.85 ), 0, 0, 0.42, 0.04, 0.14, STEEL );
		if ( ! big ) continue;
		block( ...at( 0, 1.2 ), 0, 0.1, 1.8, long, 0.02, 0x9fb0b4 );
		for ( const x of [ - 1, 1 ] ) { const [ u ] = at( x * long, 0 ); slab( [ [ u, side * ( away + 1.2 ), 0.1 ], [ u, side * ( away + 0.35 ), 0.1 ], [ u, side * ( away + 0.15 ), 1.95 ], [ u, side * ( away + 1.2 ), 1.8 ] ], [ x, 0, 0 ], 0x94a5a9 ); slab( [ [ u, side * ( away + 1.2 ), 0.1 ], [ u, side * ( away + 0.35 ), 0.1 ], [ u, side * ( away + 0.15 ), 1.95 ], [ u, side * ( away + 1.2 ), 1.8 ] ], [ - x, 0, 0 ], 0x94a5a9 ); }
		const roof = [ ...[ - long, long ].map( x => [ mid + x, side * ( away - 0.05 ), 1.99 ] ), ...[ long, - long ].map( x => [ mid + x, side * ( away + 1.25 ), 1.8 ] ) ];
		slab( roof, [ 0, 0, 1 ], seed % 3 ? 0x35506b : 0x4b5a50 );
		slab( roof.map( ( [ u, v, y ] ) => [ u, v, y - 0.04 ] ), [ 0, 0, - 1 ], 0x6d7779 );
		block( ...at( 0, - 0.03 ), 0, 1.93, 2, long, 0.02, PALE );

	}

	if ( seated || ! big ) return made;
	for ( const u of [ 0, L * 0.5, - L * 0.5 ] ) {

		const at = ( x, d ) => [ u + x, - side * ( away + 1 + d ) ];
		if ( ! [ - 4.6, 0, 4.6 ].every( x => [ 0, 3 ].every( d => free( ...at( x, d ), 1 ) ) ) ) continue;
		made.seats ++;
		plankSeats( at, 0, 4, 4.6, block );
		break;

	}

	return made;

}

/**
 * A box for ball hockey or lacrosse. @param box { halfL, halfW, seed }, tools' too: paint( [ u, v ], [ u, v ], colour, wide ) a line, floor( colour )
 * @return how many lengths of board it has
 */
export function drawHockeyBox( { halfL, halfW, seed = 0 }, { block, wire, paint, free, goal } ) {

	const r = Math.min( 6, halfW * 0.5 ), ring = [], steps = 4;
	for ( const [ a, b, from ] of [ [ 1, 1, 0 ], [ - 1, 1, 1 ], [ - 1, - 1, 2 ], [ 1, - 1, 3 ] ] ) for ( let s = 0; s <= steps; s ++ ) { const t = ( from + s / steps ) * Math.PI / 2; ring.push( [ a * ( halfL - r ) + Math.cos( t ) * r, b * ( halfW - r ) + Math.sin( t ) * r ] ); }
	let boards = 0;
	const cap = [ 0x2f5fa5, 0xb23a35, 0x2e6b4f ][ seed % 3 ];
	ring.forEach( ( p, i ) => {

		const q = ring[ ( i + 1 ) % ring.length ], long = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] );
		if ( long < 0.2 ) return;
		const turn = Math.atan2( q[ 1 ] - p[ 1 ], q[ 0 ] - p[ 0 ] ), n = Math.max( 1, Math.round( long / 4 ) ), straight = Math.abs( p[ 1 ] - q[ 1 ] ) < 0.01, end = ! straight;
		// (A way in, in the middle of one long side: no boards there.)
		const spot = t => [ p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * t, p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t ], gate = straight && p[ 1 ] > 0;
		const stretches = gate ? [ [ 0, 0.5 - 1.1 / long ], [ 0.5 + 1.1 / long, 1 ] ] : [ [ 0, 1 ] ];
		for ( const [ a, b ] of stretches ) {

			const m = spot( ( a + b ) / 2 ), half = long * ( b - a ) / 2;
			boards ++;
			block( ...m, turn, - 0.3, 1.1, half, 0.05, PALE, true );
			block( ...m, turn, 0.02, 0.22, half, 0.065, 0xd9b53a );
			block( ...m, turn, 1.1, 1.16, half, 0.07, cap );

		}

		for ( let k = 0; k < n; k ++ ) block( ...spot( k / n ), turn, 0, end ? 3 : 1.1, 0.045, 0.045, STEEL );
		if ( end ) { wire( p, q, 1.14, 3 ); block( ...spot( 0.5 ), turn, 2.95, 3, long / 2, 0.02, STEEL ); }

	} );

	// Its lines, circles and two red nets.
	const x = halfL - Math.min( 4, halfL * 0.15 );
	paint( [ 0, - halfW + 0.1 ], [ 0, halfW - 0.1 ], 0xb5393a, 0.3 );
	for ( const s of [ - 1, 1 ] ) { paint( [ s * halfL * 0.3, - halfW + 0.1 ], [ s * halfL * 0.3, halfW - 0.1 ], 0x3560a8, 0.3 ); const v = Math.sqrt( Math.max( 0, r * r - Math.max( 0, x - halfL + r ) ** 2 ) ) + halfW - r; paint( [ s * x, - v ], [ s * x, v ], 0xb5393a, 0.06 ); goal( s * x, s ); }
	for ( const [ u, v, c ] of [ [ 0, 0, 0x3560a8 ], ...[ - 1, 1 ].flatMap( a => [ - 1, 1 ].map( b => [ a * halfL * 0.62, b * halfW * 0.48, 0xb5393a ] ) ) ] ) for ( let k = 0, R = Math.min( 3.2, halfW * 0.34 ); k < 16; k ++ ) paint( [ u + Math.cos( k / 8 * Math.PI ) * R, v + Math.sin( k / 8 * Math.PI ) * R ], [ u + Math.cos( ( k + 1 ) / 8 * Math.PI ) * R, v + Math.sin( ( k + 1 ) / 8 * Math.PI ) * R ], c, 0.07 );
	// (A bench for each side along the far boards.)
	for ( const s of [ - 1, 1 ] ) {

		const at = [ s * 4.5, - halfW - 1.1 ];
		if ( ! free( ...at, 1 ) ) continue;
		block( ...at, 0, 0.42, 0.47, 2.4, 0.17, BENCH );
		for ( const k of [ - 2, 2 ] ) block( at[ 0 ] + k, at[ 1 ], 0, 0, 0.42, 0.04, 0.14, STEEL );

	}

	return boards;

}

/**
 * A riding ring's jumps, its letters and its step for getting on. @param ring { halfL, halfW, seed }
 * @return { jumps, letters }
 */
export function drawRidingRing( { halfL, halfW, seed = 0 }, { block, free } ) {

	const made = { jumps: 0, letters: 0 }, hues = [ 0xc23a34, 0x2f5fa5, 0xe0b233, 0x2e7d53 ];
	// (A long narrow ring with a plain floor is for dressage: white boards with letters, nothing to jump.)
	if ( halfL > 18 && halfL < 33 && halfW < 11.5 && halfW > 8 && seed % 3 === 0 ) {

		for ( const side of [ - 1, 1 ] ) for ( const u of [ - 0.7, - 0.35, 0, 0.35, 0.7 ] ) { made.letters ++; block( u * halfL, side * ( halfW + 0.45 ), 0, 0, 0.75, 0.2, 0.16, PALE ); block( u * halfL, side * ( halfW + 0.28 ), 0, 0.3, 0.6, 0.06, 0.012, 0x23262a ); }
		return made;

	}

	const jump = ( u, v, turn, kind, hue ) => {

		if ( Math.abs( u ) > halfL - 3.2 || Math.abs( v ) > halfW - 3 ) return;
		made.jumps ++;
		const c = Math.cos( turn ), s = Math.sin( turn ), at = ( x, y ) => [ u + x * c - y * s, v + x * s + y * c ], half = 1.75;
		for ( const d of kind === 2 ? [ - 0.55, 0.55 ] : [ 0 ] ) {

			// Its two wings, then poles striped in four, higher at the back of a wide one.
			for ( const e of [ - 1, 1 ] ) {

				block( ...at( e * ( half + 0.05 ), d ), turn, 0, 1.45, 0.05, 0.05, PALE );
				block( ...at( e * ( half + 0.6 ), d ), turn, 0, 1.05, 0.05, 0.05, PALE );
				for ( const y of [ 0.25, 0.7 ] ) block( ...at( e * ( half + 0.32 ), d ), turn, y, y + 0.22, 0.3, 0.025, y === 0.7 ? hue : PALE );

			}

			for ( const y of kind === 0 ? [ 0.3, 0.62, 0.95 ] : d > 0 ? [ 0.98 ] : [ 0.45, 0.78 ] ) for ( let k = 0; k < 3; k ++ ) block( ...at( ( k - 1 ) * half * 2 / 3, d ), turn, y, y + 0.1, half / 3, 0.05, k % 2 ? PALE : hue );

		}

		// (A wall of painted planks, or a box of flowers, at the foot of some.)
		if ( kind === 1 ) { block( ...at( 0, 0 ), turn, 0, 0.42, half - 0.1, 0.13, hue ); block( ...at( 0, 0 ), turn, 0.42, 0.47, half - 0.1, 0.17, PALE ); }
		else if ( kind === 0 && seed % 2 ) { block( ...at( 0, - 0.5 ), turn, 0, 0.18, half - 0.3, 0.14, PALE ); block( ...at( 0, - 0.5 ), turn, 0.18, 0.34, half - 0.4, 0.1, 0x4d7a3c ); }

	};
	const spots = [ [ 0, 0, 0.5 ], [ - 0.5, 0.42, 1.57 ], [ 0.5, - 0.42, 1.57 ], [ - 0.52, - 0.4, 2.3 ], [ 0.52, 0.4, 2.2 ], [ 0, 0.55, 1.57 ], [ 0.02, - 0.58, 1.57 ] ];
	for ( let k = 0, many = Math.min( 5, Math.floor( halfL * halfW / 62 ) ); k < many; k ++ ) { const [ a, b, turn ] = spots[ k ]; jump( a * halfL, b * halfW, turn, ( k + seed ) % 3, hues[ ( k + seed ) % 4 ] ); }
	// The step for getting on, outside by the gate.
	if ( free( - halfL + 2.4, halfW + 1.2, 0.8 ) ) for ( let k = 0; k < 3; k ++ ) block( - halfL + 2.1 + k * 0.3, halfW + 1.2, 0, 0, 0.22 * ( k + 1 ), 0.15, 0.3, [ 0x3a6ea5, 0x3b7a55 ][ seed % 2 ] );
	return made;

}

/** What stands by a tennis court: a bench by each end of the net, its post's winder, and mesh against the wind on the fence behind each end. */
export function drawTennisGear( { u, v, along, seed = 0 }, { block, slab }, screens = [] ) {

	const P = ( x, y ) => along ? [ u + x, v + y ] : [ u + y, v + x ], turn = along ? 0 : Math.PI / 2, side = seed % 2 ? 1 : - 1;
	for ( const x of [ - 2.1, 2.1 ] ) {

		block( ...P( x, side * 7.35 ), turn, 0.4, 0.45, 0.8, 0.18, BENCH );
		for ( const k of [ - 0.6, 0.6 ] ) block( ...P( x + k, side * 7.35 ), turn, 0, 0.4, 0.03, 0.15, STEEL );

	}

	for ( const [ [ a, b ], [ c, d ], out ] of screens ) for ( const s of [ - 1, 1 ] ) slab( [ [ a, b, 0.25 ], [ c, d, 0.25 ], [ c, d, 2.05 ], [ a, b, 2.05 ] ].map( ( [ x, y, h ] ) => [ x - s * out[ 0 ] * 0.05, y - s * out[ 1 ] * 0.05, h ] ), [ - s * out[ 0 ], - s * out[ 1 ], 0 ], 0x24473a );

}

export { PAD as BOX_FLOOR };
