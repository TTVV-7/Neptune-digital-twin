import { Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, RepeatWrapping, RGBAFormat } from 'three';

// Ironwork on the fronts of buildings, thin enough to see through: balcony rails with their scrolls, plain bars,
// a fire escape's landings and ladders. Flat pieces cut out of one small picture drawn here, all in one mesh a
// square (build.js's `iron`), each its own colour. balcony() and fireEscape() hang them on a wall for fronts.js.
//
// The picture: bands one over another, each 2 m of its pattern along.
export const RAIL = 0, BARS = 1, GRATE = 2, LADDER = 3, LACE = 4, FRIEZE = 5;
const BANDS = 6, BAND = 128, WIDE = 512, TALL = BAND * BANDS, LONG = 2;
// (A band's foot and head, just inside it so its neighbour doesn't show at the edge.)
const v0 = band => ( band + 0.02 ) / BANDS, v1 = band => ( band + 0.98 ) / BANDS;

// How much of a spot is iron, 0 to 1. x: metres along (0 to 2), y: 0 at a band's foot to 1 at its head; `soft` half a texel (m).
const near = ( d, half, soft ) => Math.min( 1, Math.max( 0, ( half + soft - d ) / ( 2 * soft ) ) );
const ring = ( x, y, cx, cy, r ) => Math.abs( Math.hypot( x - cx, y - cy ) - r );
const DRAWN = [
	// A Paris balcony's: two bars at the head and one at the foot, posts, and between them ovals crossed by scrolls.
	( x, y, s ) => {

		const cell = 0.5, u = ( ( x % cell ) + cell ) % cell, h = y, m = Math.abs( u - cell / 2 );
		let c = Math.max( near( Math.abs( h - 0.965 ), 0.03, s ), near( Math.abs( h - 0.83 ), 0.012, s ), near( Math.abs( h - 0.07 ), 0.02, s ), near( Math.min( u, cell - u ), 0.013, s ) );
		if ( h > 0.07 && h < 0.83 ) {

			const oval = Math.abs( Math.hypot( m / 0.115, ( h - 0.45 ) / 0.36 ) - 1 ) * 0.115;
			c = Math.max( c, near( oval, 0.013, s ), near( m, 0.01, s ) );
			for ( const [ cy, k ] of [ [ 0.22, 1 ], [ 0.68, - 1 ] ] ) c = Math.max( c, near( ring( m, h, 0.178, cy, 0.05 ), 0.011, s ), near( Math.abs( ( h - 0.45 ) * k + 0.18 - ( m - 0.128 ) * 0.9 ) , 0.009, s ) * ( m > 0.115 && m < 0.235 ? 1 : 0 ) );
			c = Math.max( c, near( Math.hypot( m, h - 0.45 ), 0.04, s ), near( ring( m, h, 0.06, 0.45, 0.035 ), 0.01, s ) );

		} else if ( h >= 0.83 ) c = Math.max( c, near( Math.abs( ( ( x % 0.125 ) + 0.125 ) % 0.125 - 0.0625 ), 0.01, s ) );
		return c;

	},
	// Plain bars every 12.5 cm between two rails.
	( x, y, s ) => Math.max( near( Math.abs( y - 0.965 ), 0.03, s ), near( Math.abs( y - 0.06 ), 0.022, s ), near( Math.abs( y - 0.52 ), 0.012, s ), near( Math.abs( ( ( x % 0.125 ) + 0.125 ) % 0.125 - 0.0625 ), 0.011, s ) ),
	// A landing's slats, along it, with a bar across every half metre.
	( x, y, s ) => Math.max( near( Math.abs( ( y * 9 ) % 1 - 0.5 ) / 9, 0.034, s ), near( Math.abs( ( ( x % 0.5 ) + 0.5 ) % 0.5 - 0.25 ), 0.02, s ), near( Math.min( y, 1 - y ), 0.05, s ) ),
	// A ladder lying along: its two sides, and a rung every 25 cm.
	( x, y, s ) => Math.max( near( Math.min( y, 1 - y ), 0.11, s ), near( Math.abs( ( ( x % 0.25 ) + 0.25 ) % 0.25 - 0.125 ), 0.024, s ) ),
	// The lace round a Sydney balcony: panels half a metre wide of scrolls and leaves, a row of rings under the handrail.
	( x, y, s ) => {

		const u = ( ( x % 0.5 ) + 0.5 ) % 0.5, m = Math.abs( u - 0.25 ), up = Math.abs( y - 0.45 );
		let c = Math.max( near( Math.abs( y - 0.97 ), 0.026, s ), near( Math.abs( y - 0.845 ), 0.013, s ), near( Math.abs( y - 0.055 ), 0.018, s ), near( 0.25 - m, 0.012, s ) );
		if ( y > 0.845 ) return Math.max( c, near( ring( ( u + 0.03125 ) % 0.0625, y, 0.03125, 0.907, 0.026 ), 0.01, s ) );
		if ( y < 0.055 ) return c;
		// (A quarter of a panel drawn, the rest its mirror images.)
		c = Math.max( c, near( ring( m, up, 0, 0, 0.085 ), 0.013, s ), near( Math.hypot( m, up ), 0.034, s ), near( ring( m, up, 0.162, 0.1, 0.056 ), 0.013, s ), near( ring( m, up, 0.085, 0.215, 0.062 ), 0.013, s ) );
		c = Math.max( c, near( ring( m, up, 0.19, 0.29, 0.046 ), 0.012, s ), near( Math.hypot( m - 0.085, up - 0.215 ), 0.022, s ), near( Math.hypot( m - 0.162, up - 0.1 ), 0.02, s ) );
		// (Leaves, up the middle and out to the corners.)
		return Math.max( c, near( Math.hypot( m * 2.6, up - 0.33 ), 0.06, s ), near( Math.hypot( ( m - 0.19 + ( up - 0.2 ) * 0.4 ) * 2.4, up - 0.2 ), 0.045, s ), m > 0.085 ? near( Math.abs( up - 0.012 ), 0.011, s ) : 0 );

	},
	// And what hangs under the balcony and the edge of its roof, 38 cm of it: rings in a row, then scallops with drops between.
	( x, y, s ) => {

		const h = y * 0.38, u = ( ( x % 0.25 ) + 0.25 ) % 0.25, m = Math.abs( u - 0.125 );
		let c = Math.max( near( 0.38 - h, 0.026, s ), near( Math.abs( h - 0.285 ), 0.01, s ) );
		if ( h > 0.285 ) return Math.max( c, near( ring( ( u + 0.03125 ) % 0.0625, h, 0.03125, 0.318, 0.024 ), 0.009, s ) );
		c = Math.max( c, near( ring( m, h, 0, 0.285, 0.108 ), 0.013, s ), near( ring( m, h, 0, 0.25, 0.042 ), 0.012, s ), near( ring( m, h, 0.073, 0.258, 0.023 ), 0.009, s ) );
		return Math.max( c, near( Math.hypot( m, ( h - 0.145 ) * 0.7 ), 0.02, s ), h > 0.05 ? near( 0.125 - m, 0.011 + 0.012 * Math.max( 0, Math.sin( h * 46 ) ), s ) : near( Math.hypot( 0.125 - m, h - 0.05 ), 0.018, s ) );

	},
];

// The picture, and smaller ones of it made to keep as much iron as it has: shrunk plainly, thin bars fade
// to less than half everywhere and vanish a street away.
function drawn() {

	const full = new Uint8Array( WIDE * TALL * 4 ).fill( 255 ), s = LONG / WIDE / 2 * 1.4;
	for ( let j = 0; j < TALL; j ++ ) {

		const band = Math.floor( j / BAND ), y = ( ( j + 0.5 ) / BAND - band );
		for ( let i = 0; i < WIDE; i ++ ) full[ ( j * WIDE + i ) * 4 + 3 ] = Math.round( 255 * DRAWN[ band ]( ( i + 0.5 ) / WIDE * LONG, y, band === GRATE || band === LADDER ? s * 1.2 : s ) );

	}
	const share = ( data, w, h, band, cut ) => { let n = 0; const from = band * h / BANDS * w, to = ( band + 1 ) * h / BANDS * w; for ( let k = from; k < to; k ++ ) if ( data[ k * 4 + 3 ] >= cut ) n ++; return n / ( to - from ); };
	const whole = DRAWN.map( ( _, band ) => share( full, WIDE, TALL, band, 128 ) ), mipmaps = [ { data: full, width: WIDE, height: TALL } ];
	let last = full, w = WIDE, h = TALL;
	while ( w > 1 || h > 1 ) {

		const W = Math.max( 1, w >> 1 ), H = Math.max( 1, h >> 1 ), next = new Uint8Array( W * H * 4 ).fill( 255 );
		for ( let j = 0; j < H; j ++ ) for ( let i = 0; i < W; i ++ ) {

			let sum = 0;
			for ( const [ di, dj ] of [ [ 0, 0 ], [ 1, 0 ], [ 0, 1 ], [ 1, 1 ] ] ) sum += last[ ( Math.min( h - 1, j * 2 + dj ) * w + Math.min( w - 1, i * 2 + di ) ) * 4 + 3 ];
			next[ ( j * W + i ) * 4 + 3 ] = sum / 4;

		}
		last = next.slice();
		if ( H >= BANDS && H % BANDS === 0 ) for ( let band = 0; band < BANDS; band ++ ) {

			// (The cut that keeps the band's share, then every value moved so that the cut's at a half.)
			let low = 1, high = 255;
			while ( low < high ) { const mid = ( low + high ) >> 1; if ( share( next, W, H, band, mid ) > whole[ band ] ) low = mid + 1; else high = mid; }
			const by = 128 / low;
			for ( let k = band * H / BANDS * W; k < ( band + 1 ) * H / BANDS * W; k ++ ) next[ k * 4 + 3 ] = Math.min( 255, next[ k * 4 + 3 ] * by );

		}
		mipmaps.push( { data: next, width: W, height: H } );
		w = W; h = H;

	}
	const texture = new DataTexture( full, WIDE, TALL, RGBAFormat );
	Object.assign( texture, { mipmaps, wrapS: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 4, generateMipmaps: false, needsUpdate: true } );
	return texture;

}

let material = null;
// (In the worker that shapes a square there's nothing to draw: only the material's name goes to the page.)
export const ironMaterial = () => material ??= new MeshLambertMaterial( { vertexColors: true, side: DoubleSide, alphaTest: 0.5, ...typeof document !== 'undefined' && { map: drawn() } } );

const BLACK = new Color( 0x1b1d1f );

// A strip of it from one spot to another, `high` m up: p, q [ x, y, z ] at its foot; along: how far it is.
export function strip( iron, p, q, high, along, band = RAIL, colour = BLACK, start = 0 ) {

	const u0 = start / LONG, u1 = ( start + along ) / LONG, up = r => [ r[ 0 ], r[ 1 ] + high, r[ 2 ] ];
	iron.quad( p, q, up( q ), up( p ), [ [ u0, v0( band ) ], [ u1, v0( band ) ], [ u1, v1( band ) ], [ u0, v1( band ) ] ], colour );

}

// A balcony on a wall: its stone slab ( `plain` a Walls ) and its rail round three sides. spot( along, out, up ), as fronts.js has it.
export function balcony( { iron, plain, spot }, u0, u1, y, { out = 0.62, high = 0.95, thick = 0.2, stone, colour = BLACK, band = RAIL, ends = true } ) {

	plain.slab( spot( u0, out, y - thick ), spot( u1, out, y - thick ), spot( u1, out, y ), spot( u0, out, y ), stone );
	plain.slab( spot( u0, out, y ), spot( u1, out, y ), spot( u1, 0, y ), spot( u0, 0, y ), stone );
	// (What holds it up: its underside slopes in to the wall.)
	plain.slab( spot( u0, 0.02, y - thick - 0.22 ), spot( u1, 0.02, y - thick - 0.22 ), spot( u1, out, y - thick ), spot( u0, out, y - thick ), stone );
	const o = out - 0.05, a = u0 + ( ends ? 0.04 : 0 ), b = u1 - ( ends ? 0.04 : 0 );
	strip( iron, spot( a, o, y ), spot( b, o, y ), high, b - a, band, colour );
	if ( ! ends ) return;
	for ( const u of [ a, b ] ) strip( iron, spot( u, 0, y ), spot( u, o, y ), high, o, band, colour );
	for ( const u of [ u0, u1 ] ) plain.slab( spot( u, 0, y - thick - 0.2 ), spot( u, out, y - thick ), spot( u, out, y ), spot( u, 0, y ), stone );

}

// A fire escape from the first floor over the street to the top: a slatted landing at each, ladders between
// them, and the last one hung up over the sidewalk. levels: each landing's height.
export function fireEscape( { iron, spot }, u0, u1, levels, colour = BLACK ) {

	const out = 0.95, high = 0.95, grate = ( a, b, o0, o1, y ) => iron.quad( spot( a, o0, y ), spot( b, o0, y ), spot( b, o1, y ), spot( a, o1, y ), [ [ 0, v0( GRATE ) ], [ ( b - a ) / LONG, v0( GRATE ) ], [ ( b - a ) / LONG, v1( GRATE ) ], [ 0, v1( GRATE ) ] ], colour );
	const ladder = ( a, b, o, y0, y1 ) => {

		const long = Math.hypot( b - a, y1 - y0 ) / LONG, half = 0.24;
		iron.quad( spot( a, o - half, y0 ), spot( b, o - half, y1 ), spot( b, o + half, y1 ), spot( a, o + half, y0 ), [ [ 0, v0( LADDER ) ], [ long, v0( LADDER ) ], [ long, v1( LADDER ) ], [ 0, v1( LADDER ) ] ], colour );

	};
	levels.forEach( ( y, i ) => {

		grate( u0, u1, 0.02, out, y );
		strip( iron, spot( u0, out, y - 0.06 ), spot( u1, out, y - 0.06 ), high, u1 - u0, BARS, colour );
		for ( const u of [ u0, u1 ] ) strip( iron, spot( u, 0, y - 0.06 ), spot( u, out, y - 0.06 ), high, out, BARS, colour );
		// (Leaning one way and then the other.)
		const above = levels[ i + 1 ], turn = i % 2 ? - 1 : 1, mid = ( u0 + u1 ) / 2, run = Math.min( ( u1 - u0 ) / 2 - 0.3, 0.8 );
		if ( above ) ladder( mid - turn * run, mid + turn * run, 0.5, y, above );
		else if ( ! above ) ladder( mid + run, mid + run, 0.35, y, y + 2.6 );

	} );
	// The drop ladder, hung on the lowest landing's rail.
	const y = levels[ 0 ], u = u0 + 0.5, half = 0.22;
	iron.quad( spot( u - half, out + 0.05, y - 0.9 ), spot( u - half, out + 0.05, y + 1.6 ), spot( u + half, out + 0.05, y + 1.6 ), spot( u + half, out + 0.05, y - 0.9 ), [ [ 0, v0( LADDER ) ], [ 2.5 / LONG, v0( LADDER ) ], [ 2.5 / LONG, v1( LADDER ) ], [ 0, v1( LADDER ) ] ], colour );

}
