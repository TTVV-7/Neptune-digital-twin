// A school's court and its portable classrooms (schoolyard-plan.js says where). The court is tarmac with the games of a playground painted
// on it: hopscotch, four square, a hundred square, a snake, and a basketball key before each hoop; benches along its edge, and at some a
// roof to play under when it rains. The portables are boarded huts on skirts, with a ramp and steps up to each door.
import { HUT, STEP } from './schoolyard-plan.js';

const TAR = 0x4b4d50, LINE = 0xe9e7dc, STEEL = 0x9aa0a3, DARK = 0x2b2e31, GLASS = 0x3a4b55, WOOD = 0x9a7046, WHITE = 0xf0eee8;
const BRIGHT = [ 0xd8432f, 0xe9b52b, 0x2f74c0, 0x3c9a52, 0xe07b28, 0x7d4fa3 ];
const HUTS = [ [ 0xc9c0a8, 0x6b4a34 ], [ 0x9fb0b6, 0x2f4a5c ], [ 0xb9c0ae, 0x3d5a42 ], [ 0xd9d3c4, 0x7a2f2a ], [ 0xb5a284, 0x4a3a2c ] ];

/** One into `parts`. @returns what there is, counted */
export function layYard( parts, { kind, at: [ e, n ], out: [ ux, uy ], w, d, many = 0, ground, seed, older } ) {

	const columns = Math.round( w / STEP ) + 1, rows = Math.round( d / STEP ) + 1, here = parts.within( ( [ u, up, v ] ) => [ e - uy * u + ux * v, up, n + ux * u + uy * v ] );
	const lie = ( u, v ) => { const c = Math.min( columns - 1.001, Math.max( 0, ( u + w / 2 ) / STEP ) ), r = Math.min( rows - 1.001, Math.max( 0, ( v + d / 2 ) / STEP ) ), i = Math.floor( r ) * columns + Math.floor( c ), a = c % 1, b = r % 1; return ( ground[ i ] * ( 1 - a ) + ground[ i + 1 ] * a ) * ( 1 - b ) + ( ground[ i + columns ] * ( 1 - a ) + ground[ i + columns + 1 ] * a ) * b; };
	const flat = ( corners, hex, up ) => here.quad( ...corners.map( ( [ u, v ] ) => [ u, lie( u, v ) + up, v ] ), [ 0, 1, 0 ], hex );
	const patch = ( u0, u1, v0, v1, hex, up = 0.115 ) => flat( [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ], hex, up );
	const line = ( u0, v0, u1, v1, hex = LINE, wide = 0.1 ) => { const l = Math.hypot( u1 - u0, v1 - v0 ) || 1, a = - ( v1 - v0 ) / l * wide / 2, b = ( u1 - u0 ) / l * wide / 2, many_ = Math.ceil( l / STEP ); for ( let k = 0; k < many_; k ++ ) { const p = k / many_, q = ( k + 1 ) / many_, s = t => [ u0 + ( u1 - u0 ) * t, v0 + ( v1 - v0 ) * t ], [ x0, y0 ] = s( p ), [ x1, y1 ] = s( q ); flat( [ [ x0 - a, y0 - b ], [ x1 - a, y1 - b ], [ x1 + a, y1 + b ], [ x0 + a, y0 + b ] ], hex, 0.125 ); } };
	const round = ( u, v, r, from, to, N, hex = LINE, wide = 0.1 ) => { for ( let k = 0; k < N; k ++ ) { const a = from + ( to - from ) * k / N, b = from + ( to - from ) * ( k + 1 ) / N; line( u + Math.cos( a ) * r, v + Math.sin( a ) * r, u + Math.cos( b ) * r, v + Math.sin( b ) * r, hex, wide ); } };
	const square = ( u0, u1, v0, v1, hex = LINE ) => { line( u0, v0, u1, v0, hex ); line( u1, v0, u1, v1, hex ); line( u1, v1, u0, v1, hex ); line( u0, v1, u0, v0, hex ); };

	if ( kind === 'huts' ) {

		const [ wall, trim ] = HUTS[ seed % HUTS.length ], pitch = w / many;
		for ( let k = 0; k < many; k ++ ) {

			const u = ( k + 0.5 ) * pitch - w / 2, u0 = u - HUT.w / 2, u1 = u + HUT.w / 2, v0 = - d / 2, v1 = v0 + HUT.d, hs = [ lie( u0, v0 ), lie( u1, v0 ), lie( u0, v1 ), lie( u1, v1 ) ], low = Math.min( ...hs ) - 0.3, floor = Math.max( ...hs ) + 0.55, top = floor + 2.75;
			here.box( u0 + 0.06, u1 - 0.06, low, floor, v0 + 0.06, v1 - 0.06, trim );
			here.box( u0, u1, floor, top, v0, v1, wall );
			// (Its boards, upright, and a roof that falls to the back.)
			for ( let x = u0 + 0.61; x < u1 - 0.3; x += 1.22 ) for ( const [ v, s ] of [ [ v1, 1 ], [ v0, - 1 ] ] ) here.box( x - 0.025, x + 0.025, floor, top, Math.min( v, v + s * 0.02 ), Math.max( v, v + s * 0.02 ), trim, { under: false } );
			const a = top + 0.34, b = top + 0.08;
			here.quad( [ u0 - 0.3, a, v1 + 0.45 ], [ u1 + 0.3, a, v1 + 0.45 ], [ u1 + 0.3, b, v0 - 0.3 ], [ u0 - 0.3, b, v0 - 0.3 ], [ 0, 1, 0 ], 0x77797a );
			here.quad( [ u0 - 0.3, a - 0.28, v1 + 0.45 ], [ u1 + 0.3, a - 0.28, v1 + 0.45 ], [ u1 + 0.3, a, v1 + 0.45 ], [ u0 - 0.3, a, v1 + 0.45 ], [ 0, 0, 1 ], trim );
			here.quad( [ u0 - 0.3, b - 0.2, v0 - 0.3 ], [ u1 + 0.3, b - 0.2, v0 - 0.3 ], [ u1 + 0.3, b, v0 - 0.3 ], [ u0 - 0.3, b, v0 - 0.3 ], [ 0, 0, - 1 ], trim );
			for ( const s of [ - 1, 1 ] ) { const x = s > 0 ? u1 + 0.3 : u0 - 0.3; here.quad( [ x, a - 0.28, v1 + 0.45 ], [ x, b - 0.2, v0 - 0.3 ], [ x, b, v0 - 0.3 ], [ x, a, v1 + 0.45 ], [ s, 0, 0 ], trim ); }
			here.quad( [ u0 - 0.3, a - 0.28, v1 + 0.45 ], [ u1 + 0.3, a - 0.28, v1 + 0.45 ], [ u1 + 0.3, b - 0.2, v0 - 0.3 ], [ u0 - 0.3, b - 0.2, v0 - 0.3 ], [ 0, - 1, 0 ], WHITE );
			// Two windows and a door, a landing before it, steps one way and a ramp the other.
			for ( const x of [ u0 + 2, u0 + 4.6 ] ) for ( const [ v, s ] of [ [ v1, 1 ], [ v0, - 1 ] ] ) { const z = q => [ v + s * 0.0, v + s * q ].sort( ( p, q_ ) => p - q_ ); here.box( x - 0.85, x + 0.85, floor + 0.85, floor + 2.05, ...z( 0.06 ), WHITE ); here.box( x - 0.77, x - 0.03, floor + 0.93, floor + 1.97, ...z( 0.075 ), GLASS ); here.box( x + 0.03, x + 0.77, floor + 0.93, floor + 1.97, ...z( 0.075 ), GLASS ); }
			const door = u1 - 2.6;
			here.box( door - 0.55, door + 0.55, floor, floor + 2.15, v1, v1 + 0.06, WHITE ); here.box( door - 0.46, door + 0.46, floor, floor + 2.06, v1, v1 + 0.08, trim ); here.box( door + 0.1, door + 0.34, floor + 1.2, floor + 1.8, v1, v1 + 0.09, GLASS );
			here.box( door - 0.9, door + 0.9, floor - 0.12, floor - 0.02, v1, v1 + 1.5, WOOD );
			for ( const s of [ - 1, 1 ] ) here.box( door + s * 0.84 - 0.05, door + s * 0.84 + 0.05, low, floor + 0.95, v1 + 1.38, v1 + 1.48, WOOD );
			here.box( door - 0.89, door + 0.89, floor + 0.86, floor + 0.95, v1 + 1.38, v1 + 1.48, WOOD );
			const far = door - 0.9 - 5.4, foot = lie( far, v1 + 0.75 ) + 0.03;
			here.quad( [ far, foot, v1 + 0.15 ], [ door - 0.9, floor - 0.02, v1 + 0.15 ], [ door - 0.9, floor - 0.02, v1 + 1.45 ], [ far, foot, v1 + 1.45 ], [ 0, 1, 0 ], WOOD );
			here.quad( [ far, foot - 0.4, v1 + 1.45 ], [ door - 0.9, low, v1 + 1.45 ], [ door - 0.9, floor - 0.02, v1 + 1.45 ], [ far, foot, v1 + 1.45 ], [ 0, 0, 1 ], WOOD );
			for ( const up of [ 0.5, 0.92 ] ) here.beam( [ far, foot + up, v1 + 1.42 ], [ door - 0.9, floor + up, v1 + 1.42 ], 0.07, 0.07, WOOD );
			for ( let p = 0; p <= 3; p ++ ) { const x = far + p * 5.4 / 3, y = foot + ( floor - foot ) * p / 3; here.box( x - 0.04, x + 0.04, y - 0.2, y + 0.95, v1 + 1.38, v1 + 1.46, WOOD ); }
			for ( let p = 0; p < 3; p ++ ) here.box( door + 0.9 + p * 0.3, door + 1.2 + p * 0.3, low, floor - 0.05 - ( p + 0.6 ) * ( floor - lie( door + 1.8, v1 + 0.7 ) ) / 4, v1 + 0.2, v1 + 1.4, WOOD );
			here.box( u0 + 0.5, u0 + 1.3, floor + 0.3, floor + 1.2, v0 - 0.4, v0, STEEL );

		}
		return { portables: many };

	}

	// The court: tarmac in squares that lie on the ground, and a kerb round it.
	for ( let r = 0; r + 1 < rows; r ++ ) for ( let c = 0; c + 1 < columns; c ++ ) patch( c * STEP - w / 2, ( c + 1 ) * STEP - w / 2, r * STEP - d / 2, ( r + 1 ) * STEP - d / 2, TAR, 0.1 );
	for ( const s of [ - 1, 1 ] ) { for ( let c = 0; c + 1 < columns; c ++ ) { const a = c * STEP - w / 2, b = a + STEP, v = s * d / 2; here.quad( [ a, lie( a, v ) - 0.3, v ], [ b, lie( b, v ) - 0.3, v ], [ b, lie( b, v ) + 0.1, v ], [ a, lie( a, v ) + 0.1, v ], [ 0, 0, s ], 0x8f9090 ); } for ( let r = 0; r + 1 < rows; r ++ ) { const a = r * STEP - d / 2, b = a + STEP, u = s * w / 2; here.quad( [ u, lie( u, a ) - 0.3, a ], [ u, lie( u, b ) - 0.3, b ], [ u, lie( u, b ) + 0.1, b ], [ u, lie( u, a ) + 0.1, a ], [ s, 0, 0 ], 0x8f9090 ); } }
	const big = w > 20, pick = k => BRIGHT[ ( ( seed >>> k ) + k ) % BRIGHT.length ], hoop = ( u, s ) => {

		// A hoop on its bent post at the court's end, its board and net, looking along +u or -u.
		const g = lie( u, 0 ), x = q => u + s * q, box = ( a, b, ...rest ) => here.box( Math.min( x( a ), x( b ) ), Math.max( x( a ), x( b ) ), ...rest );
		box( - 0.08, 0.08, g - 0.4, g + 3.1, - 0.08, 0.08, STEEL ); here.beam( [ x( 0 ), g + 3.05, 0 ], [ x( 1.15 ), g + 3.3, 0 ], 0.1, 0.1, STEEL );
		box( 1.15, 1.2, g + 2.9, g + 3.97, - 0.91, 0.91, WHITE ); box( 1.2, 1.215, g + 3.12, g + 3.57, - 0.3, 0.3, 0xd8432f ); box( 1.215, 1.22, g + 3.17, g + 3.52, - 0.25, 0.25, WHITE );
		const N = 8, c = x( 1.5 ), ring = ( q, up ) => Array.from( { length: N }, ( _, k ) => [ c + Math.cos( k / N * Math.PI * 2 ) * q, g + up, Math.sin( k / N * Math.PI * 2 ) * q ] ), rim = ring( 0.24, 3.05 ), net = ring( 0.15, 2.62 );
		rim.forEach( ( p, k ) => { const q = rim[ ( k + 1 ) % N ]; here.beam( p, q, 0.035, 0.035, 0xd8522a ); here.beam( p, net[ k ], 0.012, 0.012, WHITE ); here.beam( p, net[ ( k + 1 ) % N ], 0.012, 0.012, WHITE ); } );
		// (Its key and the arc round it.)
		patch( Math.min( x( 0.9 ), x( 5.5 ) ), Math.max( x( 0.9 ), x( 5.5 ) ), - 1.8, 1.8, pick( 3 ), 0.112 );
		square( Math.min( x( 0.9 ), x( 5.5 ) ), Math.max( x( 0.9 ), x( 5.5 ) ), - 1.8, 1.8 );
		round( x( 5.5 ), 0, 1.8, s > 0 ? - Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5, 7 );
		round( x( 1.5 ), 0, 6.2, s > 0 ? - 1.3 : Math.PI - 1.3, s > 0 ? 1.3 : Math.PI + 1.3, 10 );

	};
	hoop( - w / 2 + 0.5, 1 );
	if ( older ) {

		// For bigger ones, a whole court and nothing else.
		if ( big ) { hoop( w / 2 - 0.5, - 1 ); line( 0, - d / 2 + 0.6, 0, d / 2 - 0.6 ); round( 0, 0, 1.8, 0, Math.PI * 2, 12 ); }
		square( - w / 2 + 0.6, w / 2 - 0.6, - d / 2 + 0.6, d / 2 - 0.6 );

	} else {

		// Two hopscotches, squares of bright paint; four square; a snake; a hundred square.
		const hop = ( u0, v, s, k ) => { let u = u0; [ 1, 1, 2, 1, 2, 1, 2 ].forEach( ( two, i ) => { for ( let j = 0; j < two; j ++ ) { const a = v + ( j - two / 2 ) * 0.5, hex = BRIGHT[ ( i + j + k ) % BRIGHT.length ]; patch( Math.min( u, u + s * 0.48 ), Math.max( u, u + s * 0.48 ), a, a + 0.48, hex ); square( Math.min( u, u + s * 0.48 ), Math.max( u, u + s * 0.48 ), a, a + 0.48 ); } u += s * 0.5; } ); };
		const x0 = big ? - 1 : 1.2, edge = d / 2;
		hop( x0, edge - 1.5, 1, seed % 6 ); if ( big ) hop( x0, edge - 3.4, 1, seed % 5 + 2 );
		const four = ( u, v, hex ) => { patch( u - 1.9, u, v - 1.9, v, hex ); patch( u, u + 1.9, v, v + 1.9, hex ); square( u - 1.9, u + 1.9, v - 1.9, v + 1.9 ); line( u - 1.9, v, u + 1.9, v ); line( u, v - 1.9, u, v + 1.9 ); };
		four( big ? 2 : 4.6, - edge + 3, pick( 1 ) ); if ( big ) four( 6.8, - edge + 3, pick( 6 ) );
		if ( big ) {

			for ( let i = 0; i < 6; i ++ ) for ( let j = 0; j < 6; j ++ ) if ( ( i + j ) % 2 ) patch( 8 + i * 0.55, 8.55 + i * 0.55, edge - 4.6 + j * 0.55, edge - 4.05 + j * 0.55, BRIGHT[ ( i * 2 + j ) % 6 ] );
			square( 8, 11.3, edge - 4.6, edge - 1.3 );
			// (The snake, its body in rings of colour.)
			for ( let k = 0; k < 22; k ++ ) { const a = k * 0.42, u = - 0.6 + k * 0.5, v = 0.35 + Math.sin( a ) * 0.75, wide = k > 20 ? 0.34 : 0.26; patch( u - 0.23, u + 0.23, v - wide, v + wide, BRIGHT[ k % 6 ] ); }

		}

	}
	// Benches along the front edge, and a bin.
	for ( const u of big ? [ - 9, - 6, 11.6 ] : [ - 4 ] ) { const g = lie( u, d / 2 - 0.5 ) + 0.1, v = d / 2 - 0.5; here.box( u - 0.9, u + 0.9, g + 0.4, g + 0.46, v - 0.22, v + 0.22, WOOD ); for ( const s of [ - 0.7, 0.7 ] ) here.box( u + s - 0.04, u + s + 0.04, g - 0.1, g + 0.4, v - 0.18, v + 0.18, DARK ); }
	// A roof to play under, on steel posts, over one end.
	const covered = big && ! older && ( seed >>> 7 ) % 3 === 0;
	if ( covered ) {

		const u0 = 5.2, u1 = w / 2 - 0.5, v0 = - d / 2 + 0.3, v1 = - d / 2 + 7.6, g = Math.max( lie( u0, v0 ), lie( u1, v0 ), lie( u0, v1 ), lie( u1, v1 ) ), tone = pick( 11 );
		for ( const u of [ u0 + 0.3, ( u0 + u1 ) / 2, u1 - 0.3 ] ) for ( const v of [ v0 + 0.3, v1 - 0.3 ] ) here.box( u - 0.08, u + 0.08, lie( u, v ) - 0.3, g + 3.3, v - 0.08, v + 0.08, tone );
		for ( const v of [ v0 + 0.3, v1 - 0.3 ] ) here.box( u0, u1, g + 3.2, g + 3.45, v - 0.08, v + 0.08, tone );
		const mid = ( v0 + v1 ) / 2;
		for ( const [ v, s ] of [ [ v0 - 0.3, - 1 ], [ v1 + 0.3, 1 ] ] ) for ( const [ up, turn ] of [ [ 0.06, 1 ], [ 0, - 1 ] ] ) here.quad( [ u0 - 0.3, g + 3.4 + up, v ], [ u1 + 0.3, g + 3.4 + up, v ], [ u1 + 0.3, g + 4.3 + up, mid ], [ u0 - 0.3, g + 4.3 + up, mid ], [ 0, turn, turn * s * 0.2 ], turn > 0 ? 0x8b9498 : WHITE );
		// (Its edges: a board along each eave, and a filled gable at either end.)
		for ( const v of [ v0 - 0.3, v1 + 0.3 ] ) here.box( u0 - 0.3, u1 + 0.3, g + 3.3, g + 3.46, v - 0.04, v + 0.04, tone );
		for ( const [ u, s ] of [ [ u0 - 0.28, - 1 ], [ u1 + 0.28, 1 ] ] ) here.quad( [ u, g + 3.4, v0 - 0.3 ], [ u, g + 3.4, v1 + 0.3 ], [ u, g + 4.3, mid ], [ u, g + 4.3, mid ], [ s, 0, 0 ], tone );

	}
	return { courts: 1, ...covered && { shelters: 1 } };

}
