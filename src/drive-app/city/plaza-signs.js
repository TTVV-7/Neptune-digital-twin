// The signs by the road at shopping plazas (plaza-signs-plan.js says where, and whose names): a tall one on two posts, a tall one with a
// coloured fin up its side, or a low stone one. Each in a bed of shrubs, its boards read from both ways along the road, and lit at night.
import { standing } from './trade.js';

const STEEL = 0x55595d, PALE = 0xe9e7e1, STONE = [ 0x8d8375, 0x7d6a58, 0x9a958b ], KERB = 0xb4b1aa, BARK = 0x4a3728, LEAF = [ 0x49673a, 0x5c7a42, 0x3f5c36, 0x6f8450 ];
const TRIM = [ 0x24435f, 0x7a2a2a, 0x2f5a48, 0x3b3f44, 0x8a5a2b ];
// A tenant's board: white with their colour for the letters, or the other way about.
const INKS = [ 0xb3202a, 0x14508f, 0x1f6b3d, 0x26282b, 0xb5521a, 0x5a2b6e, 0x0e6f78 ], WHITE = 0xfaf9f4;
const boardOf = name => { let h = 7; for ( const c of name ) h = h * 31 + c.codePointAt( 0 ) >>> 0; const ink = INKS[ h % INKS.length ]; return h % 5 < 3 ? { hex: WHITE, ink } : { hex: ink, ink: 0xffffff }; };

/** One into `parts`; at( e, n ) the ground's height. @returns its boards, as trade.js's signs */
export function layPlaza( parts, { at: [ e, n ], turn: [ tx, ty ], names, look, seed }, at ) {

	// Across the board, up from the lowest ground under it, out of its face along the road.
	const spot = ( x, z ) => [ e - ty * x + tx * z, n + tx * x + ty * z ], feet = [ - 2.5, - 1.2, 0, 1.2, 2.5 ].flatMap( x => [ - 1.2, 0, 1.2 ].map( z => at( ...spot( x, z ) ) ) ), y = Math.max( ...feet ) - 0.05, low = Math.min( ...feet ) - y - 0.7;
	const here = parts.within( ( [ x, up, z ] ) => { const [ a, b ] = spot( x, z ); return [ a, y + up, b ]; } ), signs = [], trim = TRIM[ seed % TRIM.length ], stone = STONE[ ( seed >>> 3 ) % STONE.length ];
	const board = ( name, x, up, wide, tall, deep ) => {

		const paint = boardOf( name );
		for ( const s of [ 1, - 1 ] ) { const [ a, b ] = spot( x, s * ( deep + 0.012 ) ); signs.push( { at: [ a, y + up, b ], out: [ tx * s, ty * s ], wide, tall, text: name, back: 0, ...paint } ); }

	};
	// The bed: a kerb, bark, and shrubs clipped round.
	const bed = ( w, d ) => {

		here.box( - w, w, low, 0.14, - d, d, KERB, { under: false } );
		here.quad( [ - w + 0.14, 0.145, - d + 0.14 ], [ w - 0.14, 0.145, - d + 0.14 ], [ w - 0.14, 0.145, d - 0.14 ], [ - w + 0.14, 0.145, d - 0.14 ], [ 0, 1, 0 ], BARK );
		// (Clumps that run into one another, along each side and round the ends.)
		const N = 6, spots = [ ...Array.from( { length: 14 }, ( _, k ) => [ ( Math.floor( k / 2 ) - 3 ) * ( w - 0.4 ) / 3, ( k % 2 ? 1 : - 1 ) * ( d - 0.38 ) ] ), [ w - 0.36, 0 ], [ 0.36 - w, 0 ] ];
		spots.forEach( ( [ x0, z0 ], k ) => {

			const roll = Math.imul( seed + k * 977, 2654435761 ) >>> 0, r = 0.21 + ( roll & 7 ) * 0.012, up = 0.24 + ( roll >>> 4 & 7 ) * 0.03, x = x0 + ( ( roll >>> 8 & 7 ) - 3.5 ) * 0.02, z = z0 + ( ( roll >>> 11 & 7 ) - 3.5 ) * 0.012, leaf = LEAF[ ( roll >>> 16 ) % LEAF.length ], turn = roll % 7;
			const ring = ( q, h ) => Array.from( { length: N }, ( _, i ) => { const a = i / N * Math.PI * 2 + turn, ragged = q * ( 0.86 + ( roll >>> i & 3 ) * 0.07 ); return [ x + Math.cos( a ) * ragged, 0.14 + h, z + Math.sin( a ) * ragged ]; } );
			const low = ring( r, 0 ), mid = ring( r * 1.05, up * 0.55 ), top = [ x, 0.14 + up, z ];
			for ( let i = 0; i < N; i ++ ) { const j = ( i + 1 ) % N, a = ( i + 0.5 ) / N * Math.PI * 2 + turn, out = [ Math.cos( a ), 0.2, Math.sin( a ) ]; here.quad( low[ i ], low[ j ], mid[ j ], mid[ i ], out, leaf ); here.quad( mid[ i ], mid[ j ], top, top, [ out[ 0 ], 1.5, out[ 2 ] ], leaf ); }

		} );

	};
	// Boards one above another down from `top`, the first twice as tall.
	const stack = ( list, x, top, wide, tall, deep, gap = 0.07 ) => { let up = top; list.forEach( ( name, k ) => { const t = k ? tall : tall * 1.7; board( name, x, up - t / 2, wide, t, deep ); up -= t + gap; } ); return up; };
	const many = names.length;

	if ( look === 0 ) {

		// On two posts, under a cap in the plaza's colour.
		const tall = 0.58, foot = 2.3, high = foot + 1.7 * tall + 0.07 + ( many - 1 ) * ( tall + 0.07 ) + 0.1;
		bed( 2.3, 1.15 );
		for ( const s of [ - 1, 1 ] ) { here.box( s * 1.55 - 0.17, s * 1.55 + 0.17, low, high + 0.05, - 0.2, 0.2, STEEL ); here.box( s * 1.55 - 0.32, s * 1.55 + 0.32, 0.1, 0.95, - 0.36, 0.36, stone ); here.box( s * 1.55 - 0.37, s * 1.55 + 0.37, 0.95, 1.04, - 0.41, 0.41, PALE ); }
		here.box( - 1.38, 1.38, foot - 0.06, high, - 0.15, 0.15, 0x2b2e31 );
		here.box( - 1.95, 1.95, high, high + 0.42, - 0.3, 0.3, trim ); here.box( - 2.05, 2.05, high + 0.42, high + 0.5, - 0.38, 0.38, PALE );
		stack( names, 0, high - 0.05, 2.62, tall, 0.15 );

	} else if ( look === 1 ) {

		// A slab with a fin up one side that stands over it.
		const tall = 0.56, foot = 1.5, high = foot + 1.7 * tall + 0.07 + ( many - 1 ) * ( tall + 0.07 ) + 0.12, side = seed & 16 ? 1 : - 1;
		bed( 2.3, 1.1 );
		here.box( - 1.5, 1.5, low, foot - 0.2, - 0.3, 0.3, stone ); here.box( - 1.56, 1.56, foot - 0.2, foot - 0.1, - 0.36, 0.36, PALE );
		here.box( - 1.42, 1.42, foot - 0.1, high, - 0.2, 0.2, PALE );
		here.box( side * 1.62 - 0.2, side * 1.62 + 0.2, low, high + 0.9, - 0.34, 0.34, trim );
		for ( const up of [ 0.3, 0.52 ] ) here.box( side * 1.62 - 0.22, side * 1.62 + 0.22, high + up, high + up + 0.09, - 0.36, 0.36, PALE );
		here.box( - 1.5, 1.5, high, high + 0.1, - 0.26, 0.26, STEEL );
		stack( names, 0, high - 0.06, 2.6, tall, 0.2 );

	} else {

		// Low, of stone, its boards two abreast under the biggest.
		const tall = 0.42, rows = Math.ceil( ( many - 1 ) / 2 ), foot = 0.62, high = foot + 0.1 + rows * ( tall + 0.06 ) + 0.68;
		bed( 2.5, 1.05 );
		here.box( - 1.78, 1.78, low, foot, - 0.34, 0.34, stone ); here.box( - 1.62, 1.62, foot, high, - 0.2, 0.2, PALE );
		for ( const s of [ - 1, 1 ] ) { here.box( s * 1.8 - 0.3, s * 1.8 + 0.3, low, high + 0.14, - 0.38, 0.38, stone ); here.box( s * 1.8 - 0.36, s * 1.8 + 0.36, high + 0.14, high + 0.26, - 0.44, 0.44, PALE ); }
		here.box( - 1.5, 1.5, high, high + 0.13, - 0.28, 0.28, trim );
		board( names[ 0 ], 0, high - 0.34, 2.9, 0.58, 0.2 );
		names.slice( 1 ).forEach( ( name, k, rest ) => { const alone = k === rest.length - 1 && k % 2 === 0; board( name, alone ? 0 : ( k % 2 ? 0.74 : - 0.74 ), high - 0.7 - Math.floor( k / 2 ) * ( tall + 0.06 ) - tall / 2, 1.42, tall, 0.2 ); } );

	}
	return signs;

}

/** @param list planPlazaSigns'; at( e, n ) the ground's height */
export const buildPlazaSigns = ( list, at ) => standing( 'plaza sign', parts => list.flatMap( one => layPlaza( parts, one, at ) ), { signs: list.length }, { small: true } );
