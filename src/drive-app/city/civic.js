// The fronts of a town's public buildings, drawn on the plain buildings they're in (trade-plan.js says which and where; trade.js draws them
// with the rest): a library's glass bay of bookshelves, a police station's blue lamps, a community centre's roof on leaning timber posts,
// an ice rink's curved canopy, a city hall's columns and clock, a museum's banners, a bowling alley's giant pin.
import { drawFlag, flagOf } from './flags.js';
import { flag } from './services.js';

const WHITE = 0xf1f1ec, CREAM = 0xf3ecd9, DARK = 0x1b1d20, STEEL = 0xb9bec0, PALE = 0x8699a1, TIMBER = 0xa5743f, DEEP = 0x7c5329, STONE = 0xd3ccbd, WARM = 0x9d927a, LOBBY = 0x6b5238, BULB = 0xffdf9a;
const BRIGHT = [ 0xd8492f, 0xe8a12c, 0x2f7fb8, 0x3f9a63, 0x8a4f9e, 0x1f9aa0 ], BOOKS = [ 0x8e2b27, 0x2d5a86, 0xd9a441, 0x3d6b4a, 0xe5dcc8, 0x6b3f6e, 0xc4622d, 0x24405c, 0xb9b09a ];
// How wide each front may be, and its own colours: deep enough for white letters.
export const CIVIC = {
	embassy: { wide: 5.2, paints: [ 0x27303a, 0x3a2b22, 0x22382f ] }, hall: { wide: 13, paints: [ 0x5b4a34, 0x2b3a4c, 0x4a3030 ] }, library: { wide: 13, paints: [ 0x1f4f6b, 0x7a2f2a, 0x2c5a45, 0x4a3a63 ] }, museum: { wide: 11, paints: [ 0x2b2d30, 0x6e2a2f, 0x27425e ] },
	police: { wide: 10, paints: [ 0x1a3a78 ] }, rec: { wide: 16, paints: [ 0x1d6a8a, 0x2d6a3e, 0xa8481f, 0x3b4a86 ] }, rink: { wide: 15, paints: [ 0x184f8c, 0x12365f, 0x9c2320 ] }, bowl: { wide: 12, paints: [ 0x4a1f5c, 0x7a1a3a, 0x1b2f63 ] },
};

/** One front. `at` its frame (trade.js's layTrade): x along the wall, up from the ground, z out. */
export function layCivic( one, { here, lamp, lie, sign, laid, letters, lobby, pane, colour, tallSign } ) {

	const { kind, seed, long, high, room, style = 'other' } = one, w = Math.min( CIVIC[ kind ].wide, long - 0.6 ), side = seed % 2 ? 1 : - 1;
	// Round things: [ [ radius, height ] ... ] up from y, about x, z.
	const turned = ( into, x, z, y, shape, hexOf, N = 12 ) => { for ( let i = 0; i + 1 < shape.length; i ++ ) for ( let k = 0; k < N; k ++ ) { const a = k / N * Math.PI * 2, b = ( k + 1 ) / N * Math.PI * 2, p = ( t, [ r, h ] ) => [ x + Math.cos( t ) * r, y + h, z + Math.sin( t ) * r ], m = ( a + b ) / 2; into.quad( p( a, shape[ i ] ), p( b, shape[ i ] ), p( b, shape[ i + 1 ] ), p( a, shape[ i + 1 ] ), [ Math.cos( m ), ( shape[ i ][ 0 ] - shape[ i + 1 ][ 0 ] ) / ( Math.abs( shape[ i + 1 ][ 1 ] - shape[ i ][ 1 ] ) + 0.01 ) * 0.5, Math.sin( m ) ], hexOf( i ) ); } };
	const disc = ( into, x, y, z, r, hex, N = 16 ) => { for ( let k = 0; k < N; k += 2 ) { const p = q => [ x + Math.cos( q / N * Math.PI * 2 ) * r, y + Math.sin( q / N * Math.PI * 2 ) * r, z ]; into.quad( [ x, y, z ], p( k ), p( k + 1 ), p( k + 2 ), [ 0, 0, 1 ], hex ); } };
	const stroke = ( into, x0, y0, x1, y1, z, t, hex ) => { const l = Math.hypot( x1 - x0, y1 - y0 ), a = - ( y1 - y0 ) / l * t / 2, b = ( x1 - x0 ) / l * t / 2; into.quad( [ x0 - a, y0 - b, z ], [ x1 - a, y1 - b, z ], [ x1 + a, y1 + b, z ], [ x0 + a, y0 + b, z ], [ 0, 0, 1 ], hex ); };
	// Hoops to lock a bicycle to, in a row out from the wall; a bench; a pot with a clipped bush.
	const racks = ( x, z, many ) => { for ( let k = 0; k < many; k ++ ) { const a = x + k * 0.85, g = lie( a, z ); for ( const s of [ - 0.36, 0.36 ] ) here.box( a - 0.025, a + 0.025, g - 0.2, g + 0.82, z + s - 0.025, z + s + 0.025, STEEL ); here.box( a - 0.025, a + 0.025, g + 0.8, g + 0.85, z - 0.385, z + 0.385, STEEL ); } };
	const bench = ( x, z ) => { const g = lie( x, z ); here.box( x - 0.8, x + 0.8, g + 0.4, g + 0.47, z - 0.22, z + 0.22, TIMBER ); for ( const s of [ - 0.6, 0.6 ] ) here.box( x + s - 0.06, x + s + 0.06, g - 0.2, g + 0.4, z - 0.18, z + 0.18, 0x8f9090 ); };
	const pot = ( x, z ) => { const g = lie( x, z ); turned( here, x, z, g, [ [ 0.24, - 0.2 ], [ 0.34, 0.5 ], [ 0.28, 0.5 ] ], () => DARK, 8 ); turned( here, x, z, g, [ [ 0.24, 0.45 ], [ 0.42, 0.75 ], [ 0.34, 1.1 ], [ 0.02, 1.25 ] ], i => [ 0x3f6b35, 0x4a7a3d, 0x568a48 ][ i ], 8 ); };
	const beyond = x => Math.abs( x ) < long / 2 + 2;
	// Glass doors in a dark frame, `many` leaves about x.
	const doors = ( x, z, many, tall = 2.35 ) => { const l = 1.02, a = x - many * l / 2; pane( lamp, a, a + many * l, 0.03, tall, z, WARM ); for ( let k = 0; k <= many; k ++ ) here.box( a + k * l - 0.04, a + k * l + 0.04, 0, tall, z - 0.03, z + 0.06, DARK ); here.box( a - 0.04, a + many * l + 0.04, tall, tall + 0.1, z - 0.03, z + 0.06, DARK ); for ( let k = 0; k < many; k ++ ) { const h = a + ( k + ( k % 2 ? 0.16 : 0.84 ) ) * l; here.box( h - 0.02, h + 0.02, 0.8, 1.45, z + 0.04, z + 0.1, STEEL ); } };
	const flags = ( x, z ) => { if ( room > 4 && beyond( x ) ) flag( here, x, Math.min( z, room - 1 ), style, 8 ); };

	// Shelves of books behind glass, between timber fins, under a deep white roof with the name along it.
	function library() {

		const t = Math.min( 3.5, high - 1.1 ), out = Math.min( 1.5, room - 1.2 ), n = Math.max( 4, Math.round( w / 1.5 ) ), b = w / n, open = Math.floor( n / 2 );
		here.box( - w / 2, w / 2, - 0.6, 0.32, 0, out, 0x8b8880 ); here.box( - w / 2 - 0.25, w / 2 + 0.25, t, t + 0.85, 0, out + 0.45, colour ); here.box( - w / 2 - 0.3, w / 2 + 0.3, t + 0.85, t + 0.95, 0, out + 0.5, WHITE );
		here.box( - w / 2 - 0.27, w / 2 + 0.27, t - 0.02, t + 0.06, 0, out + 0.47, TIMBER );
		for ( const s of [ - 1, 1 ] ) here.quad( [ s * w / 2, 0.32, 0 ], [ s * w / 2, 0.32, out ], [ s * w / 2, t, out ], [ s * w / 2, t, 0 ], [ s, 0, 0 ], PALE );
		for ( let k = 0; k <= n; k ++ ) { const x = - w / 2 + k * b; here.box( x - 0.06, x + 0.06, 0.2, t, out - 0.1, out + 0.22, TIMBER ); }
		for ( let k = 0; k < n; k ++ ) {

			const x0 = - w / 2 + k * b + 0.06, x1 = x0 + b - 0.12;
			if ( k === open ) { doors( ( x0 + x1 ) / 2, out + 0.01, 1, Math.min( 2.35, t - 0.2 ) ); continue; }
			pane( lamp, x0, x1, 0.32, t, out - 0.06, WARM );
			for ( let r = 0, rows = Math.floor( ( t - 0.7 ) / 0.56 ); r < rows; r ++ ) {

				const y = 0.44 + r * 0.56;
				here.box( x0, x1, y - 0.05, y, out - 0.06, out - 0.02, DEEP );
				for ( let x = x0 + 0.04, i = ( seed >>> ( k % 9 ) ) + k * 13 + r * 7; x < x1 - 0.12; i ++ ) { const wide = 0.07 + ( i * 7 % 5 ) * 0.018, tall = 0.3 + ( i * 11 % 4 ) * 0.04; if ( i % 11 > 1 ) pane( here, x, x + wide, y, y + tall, out - 0.035, BOOKS[ ( i * 5 + r ) % BOOKS.length ] ); x += wide + 0.008; }

			}

		}
		sign( 0, t + 0.45, out + 0.465, letters( w - 1, 0.62 ), 0.66 );
		laid( { here, lie }, - 1.3, 1.3, out, Math.max( out + 0.4, Math.min( room, out + 3.5 ) ), 0xa9a59b );
		// (An open book, high on the wall; and the box for bringing them back.)
		if ( high > t + 3 ) { const y = t + 2; here.box( - 1.15, 1.15, y - 0.95, y + 0.95, 0, 0.12, colour ); for ( const s of [ - 1, 1 ] ) { lamp.quad( [ 0, y - 0.62, 0.15 ], [ s * 0.85, y - 0.45, 0.15 ], [ s * 0.85, y + 0.5, 0.15 ], [ 0, y + 0.33, 0.15 ], [ 0, 0, 1 ], WHITE ); for ( let k = 0; k < 3; k ++ ) stroke( here, s * 0.14, y + 0.12 - k * 0.2, s * 0.7, y + 0.23 - k * 0.2, 0.16, 0.05, colour ); } }
		if ( room > out + 2 ) {

			const x = - side * ( w / 2 - 0.5 ), z = out + 0.9, g = lie( x, z );
			here.box( x - 0.36, x + 0.36, g - 0.1, g + 1.3, z - 0.36, z + 0.36, colour ); here.box( x - 0.28, x + 0.28, g + 0.98, g + 1.12, z + 0.36, z + 0.38, DARK );
			racks( side > 0 ? w / 2 - 2.6 : - w / 2 + 0.3, out + 1.1, 3 ); bench( side * 2.6, out + 0.8 );

		}

	}

	// A pale front with a broad blue band, the old blue lamp either side of the doors, posts before them and the flag.
	function police() {

		const t = Math.min( 3.1, high - 0.9 ), top = Math.min( high + 0.2, t + 1.2 ), out = Math.min( 2.2, room - 1.3 );
		here.box( - w / 2, w / 2, - 0.6, t, 0, 0.44, STONE ); here.box( - w / 2 - 0.1, w / 2 + 0.1, t, top, 0, Math.max( 0.5, out ), colour );
		here.box( - w / 2 - 0.12, w / 2 + 0.12, t + 0.06, t + 0.16, 0, Math.max( 0.5, out ) + 0.02, WHITE );
		doors( 0, 0.46, 4, Math.min( 2.35, t - 0.3 ) );
		for ( const s of [ - 1, 1 ] ) {

			for ( const x of [ s * ( w / 2 - 1.15 ) ] ) if ( w > 8 ) { pane( lamp, x - 0.75, x + 0.75, 1, t - 0.45, 0.46, PALE ); here.box( x - 0.03, x + 0.03, 1, t - 0.45, 0.44, 0.5, DARK ); here.box( x - 0.85, x + 0.85, 0.88, 1, 0.36, 0.56, WHITE ); }
			const x = s * 2.45; here.box( x - 0.05, x + 0.05, 2.05, 2.11, 0.44, 0.78, DARK ); turned( lamp, x, 0.78, 2.1, [ [ 0.1, 0 ], [ 0.17, 0.1 ], [ 0.2, 0.42 ], [ 0.05, 0.52 ] ], () => 0x3f86ff, 8 ); here.box( x - 0.13, x + 0.13, 2.6, 2.66, 0.65, 0.91, DARK );
			if ( out > 1.2 ) { const px = s * ( w / 2 - 0.25 ), g = lie( px, out - 0.25 ); here.box( px - 0.14, px + 0.14, g - 0.4, t, out - 0.39, out - 0.11, WHITE ); }

		}
		sign( 0, ( t + 0.16 + top ) / 2, Math.max( 0.5, out ) + 0.015, letters( w - 0.8, 0.66 ), Math.min( 0.72, top - t - 0.3 ) );
		for ( let x = - 3; x <= 3.01; x += 1.2 ) if ( room > out + 1.4 ) { const g = lie( x, out + 0.8 ); turned( here, x, out + 0.8, g, [ [ 0.1, - 0.2 ], [ 0.1, 0.85 ], [ 0.02, 0.95 ] ], i => i ? 0xe8c53a : DARK, 8 ); }
		flags( side * ( w / 2 + 1.4 ), 3.4 ); pot( - side * ( w / 2 - 0.4 ), 0.9 );

	}

	// A roof that tips up toward the street on leaning timber posts, tall glass under it with panels of colour, a wave for the pool.
	function rec() {

		const t = Math.min( 4.4, high - 0.5 ), out = Math.min( 4.2, room - 1 ), n = Math.round( w / 1.45 ), b = w / n, lift = Math.min( 1, out * 0.22 ), edge = t + lift;
		pane( lamp, - w / 2, w / 2, 0.1, t, 0.14, WARM ); here.box( - w / 2 - 0.1, w / 2 + 0.1, - 0.6, 0.18, 0, 0.3, 0x8b8880 );
		for ( let k = 0; k <= n; k ++ ) { const x = - w / 2 + k * b; here.box( x - 0.05, x + 0.05, 0.1, t, 0.1, 0.26, DEEP ); }
		here.box( - w / 2, w / 2, 2.5, 2.6, 0.12, 0.24, DEEP );
		for ( let k = 0; k < n; k ++ ) if ( ( seed >>> k ) % 3 === 0 || k === 0 ) { const x = - w / 2 + k * b; if ( Math.abs( x + b / 2 ) > 2.4 ) pane( here, x + 0.05, x + b - 0.05, 0.18, t, 0.17, BRIGHT[ ( seed + k ) % BRIGHT.length ] ); }
		doors( 0, 0.2, 4, 2.4 );
		// (The roof, its timber underside, and its edge.)
		const r0 = - w / 2 - 0.4, r1 = w / 2 + 0.4, slab = ( y, dir, hex ) => here.quad( [ r0, t + y, 0 ], [ r1, t + y, 0 ], [ r1, edge + y, out ], [ r0, edge + y, out ], [ 0, dir, 0 ], hex );
		slab( 0, - 1, TIMBER ); slab( 0.34, 1, 0x6f7679 ); here.quad( [ r0, edge, out ], [ r1, edge, out ], [ r1, edge + 0.34, out ], [ r0, edge + 0.34, out ], [ 0, 0, 1 ], colour );
		for ( const [ x, s ] of [ [ r0, - 1 ], [ r1, 1 ] ] ) here.quad( [ x, t, 0 ], [ x, edge, out ], [ x, edge + 0.34, out ], [ x, t + 0.34, 0 ], [ s, 0, 0 ], colour );
		for ( let x = r0 + 0.8; x < r1; x += 1.9 ) here.beam( [ x, t - 0.06, 0.2 ], [ x, edge - 0.06, out - 0.15 ], 0.12, 0.2, DEEP );
		if ( out > 2 ) for ( const s of [ - 1, 1 ] ) for ( const lean of [ - 1, 1 ] ) { const x = s * ( w / 2 - 1.7 ), g = lie( x, out - 0.9 ); here.beam( [ x, g - 0.1, out - 0.9 ], [ x + lean * 1.15, edge - 0.15, out - 0.45 ], 0.22, 0.22, TIMBER ); here.box( x - 0.3, x + 0.3, g - 0.4, g + 0.12, out - 1.2, out - 0.6, 0x8f9090 ); }
		// (The name on the edge's own board, standing on the roof.)
		const tall = 0.86; here.box( - w * 0.36, w * 0.36, edge + 0.34, edge + 0.44 + tall, out - 0.3, out - 0.12, colour ); sign( 0, edge + 0.39 + tall / 2, out - 0.1, letters( w * 0.7, tall * 0.9 ), tall * 0.9 );
		if ( high > t + 3.4 ) for ( let r = 0; r < 3; r ++ ) for ( let k = 0; k < 8; k ++ ) { const x = - 2.4 + k * 0.6, y = t + 2 + r * 0.42, q = i => y + Math.sin( i * 1.35 + r ) * 0.15; stroke( here, x, q( k ), x + 0.6, q( k + 1 ), 0.06, 0.16, BRIGHT[ r ? 2 : 5 ] ); }
		if ( room > out + 1.2 ) racks( side > 0 ? w / 2 - 3.4 : - w / 2 + 0.4, Math.min( out + 0.9, room - 0.6 ), 4 );
		bench( - side * ( w / 2 - 2.6 ), 1 );
		if ( room > 10 ) tallSign( side * Math.min( long / 2, 15 ), Math.min( room - 1.2, 15 ), 5.2, 3.2, 1.3 );

	}

	// A canopy in a low curve, ice-white over the doors with a rink's own lines on it: red at centre, blue either side; crossed sticks and a puck.
	function rink() {

		const t = Math.min( 3, high - 1.2 ), top = Math.min( high + 0.6, t + 3.4 ), out = Math.min( 3.2, room - 1.2 ), N = 10, a = w * 0.34, arc = k => { const v = k / N * 2 - 1; return [ v * a, t + ( 1 - v * v ) * 0.95 ]; };
		here.box( - w / 2, w / 2, t, top, 0, 0.3, WHITE ); here.box( - w / 2 - 0.08, w / 2 + 0.08, top, top + 0.14, 0, 0.4, colour ); here.box( - w / 2, w / 2, t - 0.12, t, 0, 0.34, 0xe8c53a );
		for ( const s of [ - 1, 1 ] ) { here.box( s * w * 0.33 - 0.14, s * w * 0.33 + 0.14, t, top, 0.3, 0.33, 0x2b62b0 ); here.box( s * ( w / 2 - 0.35 ) - 0.35, s * ( w / 2 - 0.35 ) + 0.35, - 0.6, t, 0, 0.3, colour ); }
		pane( lamp, - w / 2 + 0.7, w / 2 - 0.7, 0.4, t - 0.12, 0.14, PALE ); here.box( - w / 2 + 0.7, w / 2 - 0.7, - 0.6, 0.4, 0, 0.24, 0x8b8880 );
		for ( let x = - w / 2 + 2; x < w / 2 - 1.5; x += 1.6 ) here.box( x - 0.04, x + 0.04, 0.4, t - 0.12, 0.12, 0.22, DARK );
		doors( 0, 0.26, 4, Math.min( 2.35, t - 0.3 ) );
		for ( let k = 0; k < N; k ++ ) { const [ x0, y0 ] = arc( k ), [ x1, y1 ] = arc( k + 1 ), m = ( x0 + x1 ) / a * 0.3; for ( const [ up, dir, hex ] of [ [ 0, - 1, WHITE ], [ 0.2, 1, colour ] ] ) here.quad( [ x0, y0 + up, 0.3 ], [ x1, y1 + up, 0.3 ], [ x1, y1 + up, out ], [ x0, y0 + up, out ], [ m * dir, dir, 0 ], hex ); here.quad( [ x0, y0, out ], [ x1, y1, out ], [ x1, y1 + 0.2, out ], [ x0, y0 + 0.2, out ], [ 0, 0, 1 ], colour ); }
		for ( const s of [ - 1, 1 ] ) if ( out > 1.4 ) { const x = s * ( a - 0.3 ), g = lie( x, out - 0.3 ); turned( here, x, out - 0.3, g, [ [ 0.1, - 0.3 ], [ 0.1, t - g + 0.15 ] ], () => STEEL, 8 ); }
		const size = Math.min( 1, ( top - t ) * 0.34 ), y = top - size * 0.5 - 0.25; here.box( - w * 0.31, w * 0.31, y - size * 0.6, y + size * 0.6, 0.3, 0.33, colour ); sign( 0, y, 0.345, letters( w * 0.6, size ), size );
		if ( high > top + 2.6 ) { const c = top + 1.4; disc( here, 0, c, 0.1, 1.15, colour ); disc( here, 0, c, 0.12, 1.02, WHITE ); for ( const s of [ - 1, 1 ] ) { stroke( here, - s * 0.45, c + 0.72, s * 0.42, c - 0.5, 0.14, 0.1, TIMBER ); stroke( here, s * 0.38, c - 0.5, s * 0.78, c - 0.5, 0.15, 0.14, DARK ); } disc( here, 0, c - 0.72, 0.15, 0.13, DARK, 8 ); }
		bench( side * ( a + 0.6 ), 1 ); racks( - side * ( a + 1.2 ) - 0.8, 1.1, 3 );
		if ( room > 10 ) tallSign( side * Math.min( long / 2, 16 ), Math.min( room - 1.2, 16 ), 6.4, 3.4, 1.4 );

	}

	// Steps up to a porch of columns, the name over them, a clock in its gable, and the flag either side.
	function hall() {

		const tall = Math.max( 2.9, Math.min( 6.4, high - 1.6 ) ), out = Math.min( 3, room - 1.4 ), n = w > 10 ? 6 : 4, step = ( w - 1.2 ) / ( n - 1 ), base = 0.45, top = base + tall;
		for ( let k = 0; k < 3; k ++ ) here.box( - w / 2 - 0.2 * ( 3 - k ) + 0.2, w / 2 + 0.2 * ( 3 - k ) - 0.2, - 0.7, base * ( k + 1 ) / 3, 0, out + 0.36 * ( 2 - k ), STONE );
		here.box( - w / 2 + 0.1, w / 2 - 0.1, base, top, 0, 0.12, CREAM );
		for ( let k = 0; k < n; k ++ ) { const x = - w / 2 + 0.6 + k * step, z = out - 0.45; here.box( x - 0.36, x + 0.36, base, base + 0.2, z - 0.36, z + 0.36, STONE ); turned( here, x, z, base + 0.2, [ [ 0.31, 0 ], [ 0.29, ( tall - 0.5 ) * 0.4 ], [ 0.25, tall - 0.5 ] ], () => CREAM ); here.box( x - 0.34, x + 0.34, top - 0.3, top, z - 0.34, z + 0.34, STONE ); }
		here.box( - w / 2, w / 2, top, top + 0.95, 0, out, CREAM ); here.box( - w / 2 - 0.16, w / 2 + 0.16, top + 0.95, top + 1.12, 0, out + 0.18, STONE ); here.box( - w / 2 - 0.04, w / 2 + 0.04, top, top + 0.1, 0, out + 0.04, STONE );
		sign( 0, top + 0.53, out + 0.012, letters( w - 0.8, 0.6 ), 0.66, one.name, 0, CREAM, colour );
		// (Its gable, with the clock.)
		const y = top + 1.12, peak = Math.min( 2, w * 0.17 ), z = out + 0.02, x = w / 2 + 0.16;
		here.quad( [ - x, y, z ], [ x, y, z ], [ 0, y + peak, z ], [ 0, y + peak, z ], [ 0, 0, 1 ], CREAM );
		for ( const s of [ - 1, 1 ] ) { here.quad( [ s * x, y, 0 ], [ s * x, y, z + 0.14 ], [ 0, y + peak + 0.1, z + 0.14 ], [ 0, y + peak + 0.1, 0 ], [ s * peak, x, 0 ], 0x6f7679 ); here.beam( [ s * x, y + 0.05, z + 0.06 ], [ 0, y + peak + 0.08, z + 0.06 ], 0.16, 0.16, STONE ); }
		const r = Math.min( 0.62, peak * 0.36 ), c = y + peak * 0.4; disc( here, 0, c, z + 0.03, r * 1.15, colour ); disc( lamp, 0, c, z + 0.05, r, WHITE );
		for ( let k = 0; k < 12; k ++ ) { const q = k * Math.PI / 6; stroke( here, Math.sin( q ) * r * 0.76, c + Math.cos( q ) * r * 0.76, Math.sin( q ) * r * 0.93, c + Math.cos( q ) * r * 0.93, z + 0.06, 0.035, DARK ); }
		stroke( here, 0, c, - r * 0.42, c + r * 0.25, z + 0.065, 0.06, DARK ); stroke( here, 0, c, r * 0.5, c + r * 0.55, z + 0.07, 0.045, DARK );
		// (Doors of oak, tall windows, lanterns.)
		for ( const d of [ - 0.62, 0.62 ] ) { here.box( d - 0.58, d + 0.58, base, base + 2.3, 0.12, 0.2, DEEP ); for ( const v of [ 0.3, 1.2 ] ) here.box( d - 0.4, d + 0.4, base + v, base + v + 0.75, 0.2, 0.24, TIMBER ); here.box( d - Math.sign( d ) * 0.46 - 0.03, d - Math.sign( d ) * 0.46 + 0.03, base + 1, base + 1.35, 0.2, 0.28, 0xb08d4a ); }
		here.box( - 1.34, 1.34, base + 2.3, base + 2.46, 0.1, 0.3, STONE );
		for ( let d = 2.5; d < w / 2 - 0.6; d += 1.9 ) for ( const s of [ - 1, 1 ] ) { pane( lamp, s * d - 0.5, s * d + 0.5, base + 0.7, Math.min( top - 0.4, base + 3.6 ), 0.14, WARM ); here.box( s * d - 0.03, s * d + 0.03, base + 0.7, Math.min( top - 0.4, base + 3.6 ), 0.12, 0.18, WHITE ); here.box( s * d - 0.6, s * d + 0.6, base + 0.58, base + 0.7, 0.1, 0.24, STONE ); }
		for ( const s of [ - 1, 1 ] ) { lamp.box( s * 1.62 - 0.12, s * 1.62 + 0.12, base + 1.85, base + 2.25, 0.16, 0.4, BULB ); flags( s * ( w / 2 + 1.5 ), 3.6 ); if ( room > out + 1.6 ) pot( s * ( w / 2 - 0.2 ), out + 1.25 ); }

	}

	// Panelled doors in a stone surround under a small roof, a brass plate, lanterns, and the flag of the country it's for.
	function embassy() {

		const t = Math.min( 3.1, high - 0.8 ), out = Math.min( 1.3, room - 1.2 ), tall = Math.min( 2.35, t - 0.25 ), theirs = flagOf( one.name );
		for ( const s of [ - 1, 1 ] ) { here.box( s * 1.5 - 0.26, s * 1.5 + 0.26, - 0.5, t, 0, 0.3, CREAM ); here.box( s * 1.5 - 0.32, s * 1.5 + 0.32, - 0.5, 0.35, 0, 0.36, STONE ); here.box( s * 1.5 - 0.32, s * 1.5 + 0.32, t - 0.22, t, 0, 0.36, STONE ); }
		pane( lamp, - 1.24, 1.24, tall, t, 0.08, WARM ); for ( const s of [ - 1, 1 ] ) { here.box( s * 0.61 - 0.6, s * 0.61 + 0.6, 0.02, tall, 0, 0.12, colour ); for ( const [ a, b ] of [ [ 0.2, 0.85 ], [ 1.05, tall - 0.2 ] ] ) { here.box( s * 0.61 - 0.42, s * 0.61 + 0.42, a, b, 0.12, 0.15, 0x4b5057 ); here.box( s * 0.61 - 0.34, s * 0.61 + 0.34, a + 0.08, b - 0.08, 0.15, 0.165, colour ); } here.box( s * 0.12 - 0.03, s * 0.12 + 0.03, 0.95, 1.15, 0.15, 0.22, 0xc79a45 ); }
		here.box( - 1.95, 1.95, t, t + 0.66, 0, 0.42, CREAM ); here.box( - 2.1, 2.1, t + 0.66, t + 0.8, 0, Math.max( 0.55, out ), STONE ); sign( 0, t + 0.33, 0.435, 3.7, 0.56, one.name, 0, CREAM, colour );
		if ( out > 0.9 ) for ( const s of [ - 1, 1 ] ) here.beam( [ s * 1.8, t + 0.68, out - 0.1 ], [ s * 1.8, t + 1.5, 0.05 ], 0.04, 0.04, DARK );
		for ( const s of [ - 1, 1 ] ) { lamp.box( s * 1.5 - 0.11, s * 1.5 + 0.11, 1.9, 2.25, 0.36, 0.56, BULB ); here.box( s * 1.5 - 0.14, s * 1.5 + 0.14, 2.25, 2.31, 0.3, 0.6, DARK ); }
		if ( w > 4.6 ) { here.box( 2.02, 2.58, 1.15, 1.85, 0, 0.05, 0xc79a45 ); for ( let k = 0; k < 3; k ++ ) here.box( 2.1, 2.5, 1.34 + k * 0.14, 1.38 + k * 0.14, 0.05, 0.056, 0x5f4518 ); }
		// (A staff each side, leaning out over the walk: theirs, and the flag of the country it's in.)
		const staff = ( x, draw ) => { const y = t + 1.1, d = Math.min( 2.2, Math.max( 1.2, room - 1 ) ); here.beam( [ x, y, 0.05 ], [ x, y + 1.9, d ], 0.06, 0.06, WHITE ); here.box( x - 0.06, x + 0.06, y + 1.88, y + 2, d - 0.06, d + 0.06, 0xc79a45 ); draw( x, y + 1.85, d ); };
		if ( theirs && high > t + 1.4 ) staff( - 1.75, ( x, y, d ) => drawFlag( here, x, y, d, theirs, 1.2 ) ); else if ( theirs && room > 3.4 ) { here.box( - 2.55, - 2.47, - 0.4, 6, 1.9, 1.98, STEEL ); drawFlag( here, - 2.51, 5.95, 1.94, theirs, 1.2 ); }
		if ( room > 2.8 ) for ( const s of [ - 1, 1 ] ) pot( s * 2.15, 0.85 );

	}

	// A tall dark frame round glass doors, hung either side with banners, the name in big letters over it.
	function museum() {

		const t = Math.min( 3.9, high - 1.4 ), top = Math.min( high + 0.4, t + 1.6 ), out = Math.min( 1.8, room - 1.2 ), door = Math.min( 5.1, w - 4 );
		here.box( - w / 2, w / 2, t, top, 0, out, colour ); here.box( - door / 2 - 0.5, - door / 2, - 0.6, t, 0, out, colour ); here.box( door / 2, door / 2 + 0.5, - 0.6, t, 0, out, colour );
		pane( lamp, - door / 2, door / 2, 0.05, t, 0.12, LOBBY ); doors( 0, 0.2, Math.max( 2, Math.floor( door / 1.1 ) ), 2.4 ); for ( let x = - door / 2 + door / 4; x < door / 2 - 0.1; x += door / 4 ) here.box( x - 0.03, x + 0.03, 2.5, t, 0.1, 0.2, DARK );
		for ( let x = - door / 2 + 0.6; x < door / 2; x += 1.1 ) lamp.quad( [ x - 0.1, t - 0.02, out / 2 - 0.1 ], [ x + 0.1, t - 0.02, out / 2 - 0.1 ], [ x + 0.1, t - 0.02, out / 2 + 0.1 ], [ x - 0.1, t - 0.02, out / 2 + 0.1 ], [ 0, - 1, 0 ], BULB );
		sign( 0, ( t + top ) / 2, out + 0.012, letters( w - 0.8, 1 ), Math.min( 1, top - t - 0.25 ) );
		// (Each banner's own picture: a disc, a wedge and a bar, in two colours.)
		for ( const s of [ - 1, 1 ] ) { const x = s * ( door / 2 + 0.5 + ( w - door - 1 ) / 4 ), b = Math.min( 0.72, ( w - door - 1 ) / 4 - 0.12 ), k = seed % 5 + ( s > 0 ? 2 : 0 ), [ p, q ] = [ BRIGHT[ k % 6 ], BRIGHT[ ( k + 2 ) % 6 ] ]; if ( b < 0.3 ) continue; const lo = 0.75, hi = t - 0.15; here.box( x - b - 0.06, x + b + 0.06, hi, hi + 0.07, 0, 0.3, STEEL ); pane( here, x - b, x + b, lo, hi, 0.2, CREAM ); pane( here, x - b, x + b, lo, lo + ( hi - lo ) * 0.3, 0.21, p ); disc( here, x, lo + ( hi - lo ) * 0.68, 0.22, b * 0.7, q ); here.quad( [ x - b, lo + ( hi - lo ) * 0.3, 0.225 ], [ x + b, lo + ( hi - lo ) * 0.3, 0.225 ], [ x + b * 0.2, lo + ( hi - lo ) * 0.62, 0.225 ], [ x + b * 0.2, lo + ( hi - lo ) * 0.62, 0.225 ], [ 0, 0, 1 ], DARK ); }
		if ( room > out + 1.2 ) { bench( side * ( w / 2 - 1.2 ), out + 0.6 ); pot( - side * ( w / 2 - 0.8 ), out + 0.5 ); }

	}

	// A dark front edged with bulbs, a ball rolling at a pin twice a man's height on its roof.
	function bowl() {

		const t = Math.min( 2.9, high - 1 ), top = Math.min( high + 0.6, t + 1.7 ), out = Math.min( 2, room - 1.2 );
		lobby( Math.min( 4.2, w - 2 ), Math.min( 2.5, t - 0.3 ), colour, 0.45 );
		here.box( - w / 2, w / 2, t, top, 0, out, colour );
		for ( let x = - w / 2 + 0.15; x < w / 2; x += 0.42 ) for ( const y of [ t + 0.12, top - 0.12 ] ) pane( lamp, x - 0.07, x + 0.07, y - 0.07, y + 0.07, out + 0.02, BULB );
		for ( let k = 0; k < 7; k ++ ) { const x = - w / 2 + ( k + 0.5 ) * w / 7; lamp.quad( [ x - 0.12, t - 0.02, out / 2 - 0.12 ], [ x + 0.12, t - 0.02, out / 2 - 0.12 ], [ x + 0.12, t - 0.02, out / 2 + 0.12 ], [ x - 0.12, t - 0.02, out / 2 + 0.12 ], [ 0, - 1, 0 ], BULB ); }
		sign( 0, ( t + top ) / 2, out + 0.015, letters( w - 1, 1 ), Math.min( 1, top - t - 0.45 ) );
		const z = Math.max( 0.75, out - 0.8 ), px = side * ( w / 2 - 1 ), pin = [ [ 0.3, 0 ], [ 0.48, 0.5 ], [ 0.56, 1.05 ], [ 0.47, 1.6 ], [ 0.27, 2.15 ], [ 0.21, 2.45 ], [ 0.21, 2.6 ], [ 0.3, 2.95 ], [ 0.3, 3.2 ], [ 0.18, 3.45 ], [ 0.01, 3.52 ] ];
		turned( here, px, z, top, pin, i => i === 4 || i === 6 ? 0xc92b20 : WHITE ); here.box( px - 0.4, px + 0.4, top, top + 0.08, z - 0.4, z + 0.4, DARK );
		const bx = px - side * 2.1, R = 0.68, ball = Array.from( { length: 9 }, ( _, k ) => { const a = k / 8 * Math.PI; return [ Math.max( 0.01, Math.sin( a ) * R ), R - Math.cos( a ) * R ]; } );
		turned( here, bx, z, top, ball, () => BRIGHT[ seed % 3 ] ); for ( const [ a, b ] of [ [ - 0.12, 0.2 ], [ 0.12, 0.22 ], [ 0, - 0.04 ] ] ) disc( here, bx + a, top + R + b, z + R + 0.005, 0.07, DARK, 8 );
		// (Stars on the walls either side of the doors.)
		for ( const s of [ - 1, 1 ] ) for ( let k = 0; k < 3; k ++ ) { const x = s * ( w / 2 - 0.5 - ( k % 2 ) * 0.7 ), y = 0.8 + k * 0.7, q = 0.22; if ( Math.abs( x ) > Math.min( 4.2, w - 2 ) / 2 + 0.5 ) for ( const a of [ 0, Math.PI / 2 ] ) lamp.quad( [ x + Math.cos( a ) * q, y + Math.sin( a ) * q, 0.05 ], [ x - Math.sin( a ) * q * 0.25, y + Math.cos( a ) * q * 0.25, 0.05 ], [ x - Math.cos( a ) * q, y - Math.sin( a ) * q, 0.05 ], [ x + Math.sin( a ) * q * 0.25, y - Math.cos( a ) * q * 0.25, 0.05 ], [ 0, 0, 1 ], BRIGHT[ k + 1 ] ); }

	}

	( { embassy, library, police, rec, rink, hall, museum, bowl } )[ kind ]();

}
