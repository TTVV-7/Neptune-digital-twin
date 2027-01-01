// Fire stations, schools and hospitals drawn (services-plan.js says where): what's put on a plain building's front so that it's known
// for what it is from the road. Red doors with an engine out before them; a porch, a sign and in North America a yellow bus; a canopy
// with an ambulance under it, a blue H, and a helipad on the roof.
import { CanvasTexture, Group, Mesh, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three';
import { Parts, steelPaint } from './bridge-parts.js';
import { layYard } from './schoolyard.js';

const FAR = 560;
const WHITE = 0xf1f1ec, DARK = 0x24272a, GLASS = 0x31424c, PALE = 0x9fb3bb, STEEL = 0xb9bec0, TYRE = 0x17181a, CONCRETE = 0xb4b0a6, RED = 0xb3201d, YELLOW = 0xe7b92a, ORANGE = 0xd9661f, BLUE = 0x1f58a5;
// The schools' own colours, on their porches and doors.
const COLOURS = [ 0x2456a0, 0x1e7a4c, 0xb12a2a, 0xe0a021, 0x1f8a94, 0x5b3f8f ];

const drawn = new Map();
let plane = null;
// Words on a board, one picture for each. `wide` and `tall` in m.
function lettered( text, { ground, ink, wide, tall, bold = 700 } ) {

	const key = [ text, ground, ink, ( wide / tall ).toFixed( 1 ) ].join( '|' );
	if ( drawn.has( key ) ) return drawn.get( key );
	const h = 96, w = Math.max( 64, Math.min( 1024, Math.round( h * wide / tall ) ) ), canvas = Object.assign( document.createElement( 'canvas' ), { width: w, height: h } ), c = canvas.getContext( '2d' );
	c.fillStyle = ground; c.fillRect( 0, 0, w, h );
	c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
	for ( let size = 66; size > 12; size -= 3 ) { c.font = `${ bold } ${ size }px "Helvetica Neue", Arial, sans-serif`; if ( c.measureText( text ).width < w - 24 ) break; }
	c.fillText( text, w / 2, h / 2 + 3, w - 16 );
	const map = new CanvasTexture( canvas );
	map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
	const material = new MeshLambertMaterial( { map } );
	drawn.set( key, material );
	return material;

}

// A wheel, its axle across: middle at ( x, r ), from z0 to z1.
export function wheel( parts, x, r, z0, z1 ) {

	const N = 12, at = ( k, q ) => [ x + Math.cos( k / N * Math.PI * 2 ) * q, r + Math.sin( k / N * Math.PI * 2 ) * q ];
	for ( let k = 0; k < N; k ++ ) {

		const [ ax, ay ] = at( k, r ), [ bx, by ] = at( k + 1, r ), [ hx, hy ] = at( k, r * 0.55 ), [ ix, iy ] = at( k + 1, r * 0.55 );
		parts.quad( [ ax, ay, z0 ], [ bx, by, z0 ], [ bx, by, z1 ], [ ax, ay, z1 ], [ ax - x, ay - r, 0 ], TYRE );
		for ( const [ z, s ] of [ [ z0, - 1 ], [ z1, 1 ] ] ) { parts.quad( [ ax, ay, z ], [ bx, by, z ], [ ix, iy, z ], [ hx, hy, z ], [ 0, 0, s ], TYRE ); parts.quad( [ hx, hy, z ], [ ix, iy, z ], [ x, r, z ], [ x, r, z ], [ 0, 0, s ], STEEL ); }

	}

}
// A body with its corners cut: its side view ( [ along, up ] ... ) pulled across from -w to w.
function hull( parts, side, w, hex ) {

	const mid = side.reduce( ( m, p ) => [ m[ 0 ] + p[ 0 ] / side.length, m[ 1 ] + p[ 1 ] / side.length ], [ 0, 0 ] );
	side.forEach( ( a, i ) => {

		const b = side[ ( i + 1 ) % side.length ], out = [ ( a[ 0 ] + b[ 0 ] ) / 2 - mid[ 0 ], ( a[ 1 ] + b[ 1 ] ) / 2 - mid[ 1 ], 0 ];
		parts.quad( [ ...a, - w ], [ ...b, - w ], [ ...b, w ], [ ...a, w ], out, hex );
		for ( const s of [ 1, - 1 ] ) parts.quad( [ ...a, s * w ], [ ...b, s * w ], [ ...mid, s * w ], [ ...mid, s * w ], [ 0, 0, s ], hex );

	} );

}
const strip = ( parts, x0, x1, y0, y1, w, hex ) => { for ( const s of [ 1, - 1 ] ) parts.quad( [ x0, y0, s * w ], [ x1, y0, s * w ], [ x1, y1, s * w ], [ x0, y1, s * w ], [ 0, 0, s ], hex ); };

/** A fire engine, its nose along +x, its middle at 0: 8.6 m long. */
export function fireEngine( parts, style ) {

	const w = 1.22, cab = [ [ 1.7, 0.55 ], [ 4.25, 0.55 ], [ 4.3, 1.35 ], [ 4.12, 2.75 ], [ 3.9, 2.9 ], [ 1.7, 2.9 ] ];
	for ( const [ x, z ] of [ [ 3.1, 1 ], [ 3.1, - 1 ], [ - 2.5, 1 ], [ - 2.5, - 1 ] ] ) wheel( parts, x, 0.52, Math.min( z * 0.86, z * 1.2 ), Math.max( z * 0.86, z * 1.2 ) );
	parts.box( - 4.2, 4.2, 0.45, 0.7, - 0.95, 0.95, DARK );
	hull( parts, cab, w, RED );
	parts.box( - 4.25, 1.6, 0.62, 2.75, - w, w, RED );
	// Its windows, the band along it, the roller shutters and the ladder.
	parts.quad( [ 4.318, 1.5, - 1.08 ], [ 4.318, 1.5, 1.08 ], [ 4.15, 2.6, 1.08 ], [ 4.15, 2.6, - 1.08 ], [ 1, 0.1, 0 ], GLASS );
	strip( parts, 3.0, 4.0, 1.55, 2.55, w + 0.012, GLASS ); strip( parts, 1.85, 2.8, 1.55, 2.55, w + 0.012, GLASS );
	strip( parts, - 4.25, 4.2, 1.02, 1.22, w + 0.014, style === 'britain' || style === 'europe' ? YELLOW : WHITE );
	for ( let k = 0; k < 4; k ++ ) strip( parts, - 4.05 + k * 1.4, - 2.8 + k * 1.4, 1.32, 2.5, w + 0.012, STEEL );
	parts.box( 4.2, 4.42, 0.5, 0.92, - 1.2, 1.2, WHITE );
	for ( const z of [ - 0.9, 0.9 ] ) parts.box( 4.3, 4.45, 0.98, 1.2, z - 0.2, z + 0.2, 0xfff6d8 );
	parts.box( 2.7, 3.2, 2.9, 3.08, - 1.0, 1.0, style === 'usa' || style === 'canada' || style === 'japan' ? 0xd22a22 : 0x2a62d8 );
	for ( const z of [ - 0.36, 0.36 ] ) parts.box( - 4.4, 2.3, 3.02, 3.14, z - 0.05, z + 0.05, STEEL );
	for ( let x = - 4.2; x < 2.3; x += 0.42 ) parts.box( x, x + 0.06, 3.04, 3.1, - 0.36, 0.36, STEEL );
	for ( const x of [ - 3.8, 1.2 ] ) parts.box( x - 0.06, x + 0.06, 2.75, 3.02, - 0.5, 0.5, DARK );

}

/** An ambulance: 6 m long, its nose along +x. */
export function ambulance( parts, style ) {

	const body = style === 'britain' || style === 'europe' ? 0xe9d02b : WHITE, band = style === 'japan' ? RED : style === 'britain' ? 0x1c7a45 : style === 'europe' ? 0xc8331f : ORANGE, w = 1.05;
	for ( const x of [ 1.95, - 1.85 ] ) for ( const s of [ 1, - 1 ] ) wheel( parts, x, 0.37, s > 0 ? 0.78 : - 1.02, s > 0 ? 1.02 : - 0.78 );
	parts.box( - 2.9, 2.7, 0.35, 0.55, - 0.85, 0.85, DARK );
	hull( parts, [ [ 0.8, 0.45 ], [ 2.95, 0.45 ], [ 3.0, 0.95 ], [ 2.3, 1.25 ], [ 1.55, 2.15 ], [ 0.8, 2.2 ] ], w - 0.06, body );
	parts.box( - 2.95, 0.95, 0.5, 2.65, - w, w, body );
	parts.quad( [ 2.31, 1.3, - 0.88 ], [ 2.31, 1.3, 0.88 ], [ 1.62, 2.1, 0.82 ], [ 1.62, 2.1, - 0.82 ], [ 0.8, 0.6, 0 ], GLASS );
	strip( parts, 1.0, 1.75, 1.3, 1.95, w - 0.045, GLASS );
	strip( parts, - 2.95, 0.94, 1.0, 1.3, w + 0.012, band ); strip( parts, 0.94, 2.9, 0.85, 1.0, w - 0.045, band );
	strip( parts, - 1.6, - 0.5, 1.6, 2.2, w + 0.012, PALE );
	parts.box( 0.5, 0.95, 2.65, 2.82, - 0.85, 0.85, style === 'usa' || style === 'canada' || style === 'japan' ? 0xd22a22 : 0x2a62d8 );
	for ( const y of [ - 0.7, 0.7 ] ) parts.box( 2.95, 3.04, 0.7, 0.88, y - 0.18, y + 0.18, 0xfff6d8 );

}

/** A North American school bus: 10.6 m long, its nose along +x. */
export function schoolBus( parts ) {

	const w = 1.2, body = 0xe8a81c;
	for ( const x of [ 3.75, - 2.8 ] ) for ( const s of [ 1, - 1 ] ) wheel( parts, x, 0.5, s > 0 ? 0.88 : - 1.18, s > 0 ? 1.18 : - 0.88 );
	parts.box( - 5.2, 5.1, 0.45, 0.7, - 0.95, 0.95, DARK );
	hull( parts, [ [ - 5.25, 0.65 ], [ 3.4, 0.65 ], [ 3.4, 2.85 ], [ 3.1, 3.08 ], [ - 5.0, 3.08 ], [ - 5.25, 2.85 ] ], w, body );
	hull( parts, [ [ 3.4, 0.6 ], [ 5.1, 0.6 ], [ 5.2, 1.35 ], [ 4.95, 1.6 ], [ 3.4, 1.75 ] ], 0.98, body );
	parts.quad( [ 3.415, 1.8, - 1.08 ], [ 3.415, 1.8, 1.08 ], [ 3.415, 2.7, 1.08 ], [ 3.415, 2.7, - 1.08 ], [ 1, 0, 0 ], GLASS );
	for ( let k = 0; k < 9; k ++ ) strip( parts, - 5.0 + k * 0.92, - 4.2 + k * 0.92, 1.85, 2.6, w + 0.012, GLASS );
	for ( const y of [ 0.95, 1.38, 1.68 ] ) strip( parts, - 5.25, 3.4, y, y + 0.09, w + 0.014, DARK );
	parts.quad( [ - 5.262, 1.6, - 0.9 ], [ - 5.262, 1.6, 0.9 ], [ - 5.262, 2.6, 0.9 ], [ - 5.262, 2.6, - 0.9 ], [ - 1, 0, 0 ], GLASS );
	parts.box( 5.1, 5.3, 0.45, 0.78, - 1.1, 1.1, DARK ); parts.box( - 5.4, - 5.25, 0.45, 0.78, - 1.15, 1.15, DARK );
	for ( const z of [ - 0.7, 0.7 ] ) parts.box( 5.12, 5.26, 0.95, 1.2, z - 0.17, z + 0.17, 0xfff6d8 );
	for ( const z of [ - 0.75, 0.75 ] ) for ( const x of [ 3.36, - 5.27 ] ) parts.box( x, x + 0.08, 2.75, 2.95, z - 0.14, z + 0.14, 0xc92b20 );

}

// A pole with the flag of the country, where that's one of the two whose schools and fire halls always have it out.
export function flag( here, x, z, style, tall = 8 ) {

	if ( style !== 'usa' && style !== 'canada' ) return;
	here.box( x - 0.05, x + 0.05, - 0.5, tall, z - 0.05, z + 0.05, STEEL );
	const l = 1.9, h = 1.1, y = tall - 0.1, both = ( a0, a1, y0, y1, hex, by = 0 ) => { for ( const s of [ 1, - 1 ] ) here.quad( [ x + a0, y0, z + s * ( 0.012 + by ) ], [ x + a1, y0, z + s * ( 0.012 + by ) ], [ x + a1, y1, z + s * ( 0.012 + by ) ], [ x + a0, y1, z + s * ( 0.012 + by ) ], [ 0, 0, s ], hex ); };
	if ( style === 'usa' ) { for ( let k = 0; k < 13; k ++ ) both( 0.05, l, y - h * ( k + 1 ) / 13, y - h * k / 13, k % 2 ? WHITE : 0xb22234 ); both( 0.05, l * 0.4, y - h * 7 / 13, y, 0x2f3a68, 0.006 ); return; }
	for ( const [ a, b, hex ] of [ [ 0.05, 0.5, 0xd52b1e ], [ 0.5, 1.45, WHITE ], [ 1.45, l, 0xd52b1e ] ] ) both( a, b, y - h, y, hex );
	const cx = 0.975, cy = y - h / 2;
	for ( const s of [ 1, - 1 ] ) here.quad( [ x + cx - 0.3, cy, z + s * 0.02 ], [ x + cx, cy - 0.38, z + s * 0.02 ], [ x + cx + 0.3, cy, z + s * 0.02 ], [ x + cx, cy + 0.4, z + s * 0.02 ], [ 0, 0, s ], 0xd52b1e );

}

/** One of them into `parts`. @returns { signs: [ { x, y, z (its own: along the front, up, out from it), wide, tall, text, ground, ink, two } ], count } */
export function layService( parts, one ) {

	const { at: [ e, n ], out: [ ox, oy ], long, high, room, ground, style, seed } = one, y = ground[ 0 ], here = parts.within( ( [ a, up, c ] ) => [ e - oy * a + ox * c, y + up, n + ox * a + oy * c ] );
	const signs = [], sign = ( x, up, z, wide, tall, text, ground_, ink, two = false ) => { if ( text ) signs.push( { x, y: up, z, wide, tall, text, ground: ground_, ink, two } ); };
	// How high the ground is `d` m out, from its height at the wall; and a frame turned to face out, or along, standing on it.
	const lie = d => { const k = Math.min( 3.999, Math.max( 0, d / 4 ) ), i = Math.floor( k ); return ground[ i ] + ( ground[ i + 1 ] - ground[ i ] ) * ( k - i ) - y; };
	const parked = ( x, d, turned ) => here.within( turned ? ( [ a, up, c ] ) => [ x + a, up + lie( d ) + 0.07, d + c ] : ( [ a, up, c ] ) => [ x + c, up + lie( d + a ) + 0.07, d + a ] );
	const slab = ( x0, x1, d0, d1, hex, up = 0.06 ) => { for ( let d = d0; d < d1 - 0.01; d += 4 ) { const to = Math.min( d1, d + 4 ); here.quad( [ x0, lie( d ) + up, d ], [ x1, lie( d ) + up, d ], [ x1, lie( to ) + up, to ], [ x0, lie( to ) + up, to ], [ 0, 1, 0 ], hex ); } };
	const named = one.name || one.word, count = { [ one.kind ]: 1 };

	if ( one.kind === 'fire' ) {

		const tall = Math.min( 4.1, Math.max( 2.9, high - 1 ) ), bays = Math.max( 1, Math.min( 4, Math.floor( ( long - 1.6 ) / 4.8 ) ) ), W = Math.min( 4.8, ( long - 1 ) / bays ), all = bays * W;
		// (To one side, where there's room beside them for the door to the offices.)
		const shift = long - all > 5 ? ( long - all ) / 2 * ( seed % 2 ? 1 : - 1 ) * 0.86 : 0, x0 = shift - all / 2, trim = [ 0xd8d3c6, 0xc9c4b8, 0xe6e4dc ][ seed % 3 ], top = Math.min( high - 0.1, tall + 1.25 );
		here.box( x0 - 0.3, x0 + all + 0.3, tall, top, 0, 0.3, trim );
		for ( let k = 0; k <= bays; k ++ ) here.box( x0 + k * W - 0.32, x0 + k * W + 0.32, - 0.6, tall, 0, 0.3, trim );
		// (One of them open, its engine half out.)
		const deep = Math.min( room - 0.6, 14 ), way = deep > 5.5 && tall > 3.3 ? ( seed >>> 3 ) % bays : - 1;
		for ( let k = 0; k < bays; k ++ ) {

			const a = x0 + k * W + 0.32, b = x0 + ( k + 1 ) * W - 0.32, rows = Math.round( tall / 0.66 );
			if ( k === way ) { here.box( a, b, 0, tall - 0.3, 0.01, 0.03, 0x15171a ); here.box( a, b, tall - 0.3, tall, 0.02, 0.16, RED ); continue; }
			for ( let r = 0; r < rows; r ++ ) {

				const lo = tall * r / rows, hi = tall * ( r + 1 ) / rows;
				here.box( a, b, lo + 0.025, hi, 0.02, 0.12, RED );
				here.box( a, b, lo, lo + 0.025, 0.02, 0.09, DARK );
				if ( r === 2 || r === 3 && rows > 5 ) for ( let q = 0; q < 4; q ++ ) { const l = ( b - a ) / 4; here.quad( [ a + q * l + 0.12, lo + 0.12, 0.13 ], [ a + ( q + 1 ) * l - 0.12, lo + 0.12, 0.13 ], [ a + ( q + 1 ) * l - 0.12, hi - 0.08, 0.13 ], [ a + q * l + 0.12, hi - 0.08, 0.13 ], [ 0, 0, 1 ], GLASS ); }

			}

		}
		const wide = Math.min( all, 9 );
		sign( shift, ( tall + top ) / 2, 0.32, wide, Math.min( 0.85, top - tall - 0.2 ), one.word || one.name, '#8f1a18', '#ffffff' );
		if ( deep > 2 ) {

			slab( x0 - 0.4, x0 + all + 0.4, 0.05, deep, CONCRETE );
			for ( let k = 0; k <= bays; k ++ ) slab( x0 + k * W - 0.06, x0 + k * W + 0.06, 0.4, deep, YELLOW, 0.075 );

		}
		if ( way >= 0 ) { fireEngine( parked( x0 + W * ( way + 0.5 ), Math.min( deep - 5.2, 5.4 ) ), style ); count.engines = 1; }
		if ( long - all > 5 ) { const x = shift - Math.sign( shift ) * ( all / 2 + 2.6 ); here.box( x - 0.9, x + 0.9, 0, 2.3, 0.02, 0.14, GLASS ); here.box( x - 1.4, x + 1.4, 2.5, 2.68, 0, 1.4, RED ); flag( here, x - Math.sign( shift ) * 0.2, Math.min( 4, deep ), style ); }
		else flag( here, x0 - 1.1, Math.min( 3, Math.max( 1.5, deep ) ), style );

	} else if ( one.kind === 'school' ) {

		const colour = COLOURS[ seed % COLOURS.length ], W = Math.min( 7, long * 0.5 ), D = Math.min( 3.2, room - 0.8 ), tall = Math.min( 3.1, high - 0.3 );
		// Its porch: posts, a deep roof in the school's colour, glass doors under it.
		if ( D > 1 ) {

			slab( - W / 2 - 0.4, W / 2 + 0.4, 0.03, D + 0.4, CONCRETE );
			here.box( - W / 2, W / 2, tall, tall + 0.42, 0, D, colour );
			here.box( - W / 2 + 0.1, W / 2 - 0.1, tall - 0.04, tall, 0, D - 0.1, WHITE );
			for ( const x of [ - W / 2 + 0.3, - W / 6, W / 6, W / 2 - 0.3 ] ) here.box( x - 0.09, x + 0.09, lie( D ), tall, D - 0.4, D - 0.22, WHITE );

		}
		here.box( - W * 0.42, W * 0.42, 0, tall - 0.1, 0.02, 0.1, WHITE );
		for ( let k = 0; k < 4; k ++ ) { const l = W * 0.8 / 4, a = - W * 0.4 + k * l; here.quad( [ a + 0.07, k === 1 || k === 2 ? 0.12 : 0.7, 0.112 ], [ a + l - 0.07, k === 1 || k === 2 ? 0.12 : 0.7, 0.112 ], [ a + l - 0.07, tall - 0.25, 0.112 ], [ a + 0.07, tall - 0.25, 0.112 ], [ 0, 0, 1 ], GLASS ); }
		const hex = `#${ colour.toString( 16 ).padStart( 6, '0' ) }`, wide = Math.min( long * 0.8, Math.max( 5, Math.min( 13, named.length * 0.42 ) ) ), up = tall + 0.42 + 0.62;
		if ( up + 0.5 < high ) { here.box( - wide / 2 - 0.06, wide / 2 + 0.06, up - 0.48, up + 0.48, 0, 0.1, colour ); sign( 0, up, 0.115, wide, 0.84, named, hex, colour === 0xe0a021 ? '#20242a' : '#ffffff' ); }
		else if ( D > 1 ) sign( 0, tall + 0.21, D + 0.012, Math.min( W - 0.3, wide ), 0.38, named, hex, '#ffffff' );
		// A board by the street, bicycles' racks, a flag, and the bus that brings them.
		if ( room > 6 && long > 12 ) {

			const x = - Math.min( long / 2 - 1.5, W / 2 + 4 ), d = Math.min( room - 1.6, 9 ), g = lie( d );
			here.box( x - 1.6, x + 1.6, g - 0.4, g + 0.55, d - 0.22, d + 0.22, 0x9a7560 );
			here.box( x - 1.5, x + 1.5, g + 0.55, g + 1.6, d - 0.08, d + 0.08, colour );
			sign( x, g + 1.08, d + 0.092, 2.8, 0.9, named, hex, colour === 0xe0a021 ? '#20242a' : '#ffffff', 0.184 );
			flag( here, W / 2 + 1.6, Math.min( 4.5, room - 1 ), style );
			for ( let k = 0; k < 5; k ++ ) { const a = W / 2 + 2.6 + k * 0.8; if ( a < long / 2 ) { here.box( a - 0.025, a + 0.025, lie( 1.6 ), lie( 1.6 ) + 0.8, 1.2, 1.25, STEEL ); here.box( a - 0.025, a + 0.025, lie( 1.6 ), lie( 1.6 ) + 0.8, 2, 2.05, STEEL ); here.box( a - 0.025, a + 0.025, lie( 1.6 ) + 0.78, lie( 1.6 ) + 0.83, 1.2, 2.05, STEEL ); } }

		}
		if ( ( style === 'usa' || style === 'canada' ) && room > 12 && long > 22 ) { slab( - 13, 13, 9.6, 12.6 > room ? room : 12.6, 0x4b4c4e, 0.05 ); schoolBus( parked( seed % 2 ? 3 : - 2, 11.1, true ) ); count.buses = 1; }

	} else {

		// A canopy to drive in under, its edge red for emergencies.
		const W = Math.min( 15, long - 2 ), D = Math.min( 8, room - 1 ), tall = Math.min( 3.9, high - 0.6 );
		if ( D > 3 ) {

			slab( - W / 2 - 0.5, W / 2 + 0.5, 0.03, D + 0.6, CONCRETE );
			here.box( - W / 2, W / 2, tall, tall + 0.85, 0, D, WHITE );
			const red = [ [ [ - W / 2, D + 0.012 ], [ W / 2, D + 0.012 ], [ 0, 0, 1 ] ], [ [ - W / 2 - 0.012, 0 ], [ - W / 2 - 0.012, D ], [ - 1, 0, 0 ] ], [ [ W / 2 + 0.012, 0 ], [ W / 2 + 0.012, D ], [ 1, 0, 0 ] ] ];
			for ( const [ [ xa, za ], [ xb, zb ], face ] of red ) here.quad( [ xa, tall + 0.1, za ], [ xb, tall + 0.1, zb ], [ xb, tall + 0.75, zb ], [ xa, tall + 0.75, za ], face, RED );
			for ( const x of [ - W / 2 + 0.6, 0, W / 2 - 0.6 ] ) if ( x || W > 12 ) here.box( x - 0.22, x + 0.22, lie( D ) - 0.3, tall, D - 0.9, D - 0.46, STEEL );
			sign( 0, tall + 0.425, D + 0.03, Math.min( W - 0.6, 8 ), 0.62, one.extra, '#b3201d', '#ffffff' );
			if ( D > 5.4 && W > 9 ) { ambulance( parked( W * 0.16 * ( seed % 2 ? 1 : - 1 ), D * 0.52, true ), style ); count.ambulances = 1; }

		}
		here.box( - 2.6, 2.6, 0, Math.min( 2.7, tall - 0.2 ), 0.02, 0.12, GLASS );
		for ( const x of [ - 2.6, - 1.3, 0, 1.3, 2.6 ] ) here.box( x - 0.05, x + 0.05, 0, Math.min( 2.7, tall - 0.2 ), 0.1, 0.18, STEEL );
		// Its name up on the wall, and the H.
		const size = high > 20 ? 1.8 : 1.5, wide = Math.min( long * 0.7, Math.max( 16, Math.min( 34, named.length * size * 0.55 ) ) ), up = Math.min( high - 1.3, 16 );
		if ( up > tall + 1.9 ) { here.box( - wide / 2 - 0.08, wide / 2 + 0.08, up - size / 2 - 0.08, up + size / 2 + 0.08, 0, 0.16, WHITE ); sign( 0, up, 0.175, wide, size, named, '#ffffff', '#1f58a5' ); }
		if ( room > 5 ) { const x = W / 2 + 2.4, d = Math.min( room - 1, 9 ), g = lie( d ); here.box( x - 0.09, x + 0.09, g - 0.4, g + 2.2, d - 0.09, d + 0.09, STEEL ); here.box( x - 0.75, x + 0.75, g + 2.2, g + 3.7, d - 0.07, d + 0.07, BLUE ); sign( x, g + 2.95, d + 0.082, 1.4, 1.4, 'H', '#1f58a5', '#ffffff', 0.164 ); }

	}
	if ( one.pad ) {

		// The helipad: a deck on legs, its ring and its H, a net round its edge, lights.
		const { pad: { x, y: py, r, top } } = one, floor = y + top + 1.7, up = parts.within( ( [ a, u, c ] ) => [ x + a, floor + u, py + c ] ), N = 16, ring = q => Array.from( { length: N }, ( _, k ) => [ Math.cos( ( k + 0.5 ) / N * Math.PI * 2 ) * q, Math.sin( ( k + 0.5 ) / N * Math.PI * 2 ) * q ] );
		up.upright( ring( r - 1 ), - 0.4, 0, 0x4f5f58 );
		for ( const [ a, b, hex, h ] of [ [ r - 1.5, r - 1.85, WHITE, 0.02 ], [ 4.3, 3.9, YELLOW, 0.02 ] ] ) { const A = ring( a ), B = ring( b ); A.forEach( ( p, k ) => { const m = ( k + 1 ) % N; up.quad( [ p[ 0 ], h, p[ 1 ] ], [ A[ m ][ 0 ], h, A[ m ][ 1 ] ], [ B[ m ][ 0 ], h, B[ m ][ 1 ] ], [ B[ k ][ 0 ], h, B[ k ][ 1 ] ], [ 0, 1, 0 ], hex ); } ); }
		for ( const [ a0, a1, c0, c1 ] of [ [ - 1.3, - 0.8, - 1.7, 1.7 ], [ 0.8, 1.3, - 1.7, 1.7 ], [ - 0.8, 0.8, - 0.25, 0.25 ] ] ) up.quad( [ a0, 0.03, c0 ], [ a1, 0.03, c0 ], [ a1, 0.03, c1 ], [ a0, 0.03, c1 ], [ 0, 1, 0 ], RED );
		const edge = ring( r - 1 ), net = ring( r );
		edge.forEach( ( p, k ) => { const m = ( k + 1 ) % N; for ( const s of [ 1, - 1 ] ) up.quad( [ p[ 0 ], - 0.15, p[ 1 ] ], [ edge[ m ][ 0 ], - 0.15, edge[ m ][ 1 ] ], [ net[ m ][ 0 ], 0, net[ m ][ 1 ] ], [ net[ k ][ 0 ], 0, net[ k ][ 1 ] ], [ 0, s, 0 ], 0x8f979a ); if ( k % 2 === 0 ) up.box( p[ 0 ] * 0.97 - 0.09, p[ 0 ] * 0.97 + 0.09, 0, 0.16, p[ 1 ] * 0.97 - 0.09, p[ 1 ] * 0.97 + 0.09, 0x59d07a ); } );
		for ( const [ a, c ] of ring( r * 0.62 ).filter( ( _, k ) => k % 4 === 0 ) ) up.box( a - 0.18, a + 0.18, - 1.7, - 0.4, c - 0.18, c + 0.18, STEEL );
		count.pads = 1;

	}
	return { signs: signs.map( s => { const p = [ e - oy * s.x + ox * s.z, y + s.y, n + ox * s.x + oy * s.z ]; return { ...s, at: p, out: [ ox, oy ] }; } ), count };

}

/** @param services what place.js keeps: { list: [ planServices' ], yards: [ planYards' ] } */
export function buildServices( services ) {

	const group = new Group(), solid = new Group(), cells = [], count = {}, parts = new Parts( ( [ e, y, n ] ) => new Vector3( - e, y, n ), 200 ), boards = [];
	group.name = 'services'; solid.name = 'services to run into';
	for ( const one of services?.list ?? [] ) { const made = layService( parts, one ); for ( const [ k, v ] of Object.entries( made.count ) ) count[ k ] = ( count[ k ] ?? 0 ) + v; boards.push( ...made.signs ); }
	// (And a school's court and portables, schoolyard.js.)
	for ( const yard of services?.yards ?? [] ) for ( const [ k, v ] of Object.entries( layYard( parts, yard ) ) ) count[ k ] = ( count[ k ] ?? 0 ) + v;
	const seen = mesh => { mesh.geometry.computeBoundingSphere(); const { center, radius } = mesh.geometry.boundingSphere; cells.push( { mesh, x: center.x + mesh.position.x, z: center.z + mesh.position.z, r: radius * Math.max( mesh.scale.x, mesh.scale.y ) } ); };
	for ( const mesh of parts.meshes( steelPaint(), 'service' ) ) {

		mesh.castShadow = mesh.receiveShadow = true;
		group.add( mesh ); seen( mesh );
		const hard = new Mesh( mesh.geometry, mesh.material );
		hard.name = 'service'; hard.visible = false;
		solid.add( hard );

	}
	if ( typeof document !== 'undefined' ) for ( const { at: [ e, y, n ], out: [ ox, oy ], wide, tall, text, ground, ink, two } of boards ) for ( const s of two ? [ 1, - 1 ] : [ 1 ] ) {

		plane ??= new PlaneGeometry( 1, 1 );
		const mesh = new Mesh( plane, lettered( text, { ground, ink, wide, tall } ) ), by = s > 0 ? 0 : two;
		mesh.position.set( - ( e - ox * by ), y, n - oy * by );
		mesh.rotation.y = Math.atan2( - ox * s, oy * s );
		mesh.scale.set( wide, tall, 1 );
		mesh.name = 'service-name';
		group.add( mesh ); seen( mesh );

	}
	return { group, solid: solid.children.length ? solid : null, count, update( camera ) { for ( const { mesh, x, z, r } of cells ) mesh.visible = Math.hypot( x - camera.x, z - camera.z ) < FAR + r; } };

}
