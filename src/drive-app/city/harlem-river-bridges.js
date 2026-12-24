// The two old bridges over the Harlem River, one behind the other from the drive along it: the Washington Bridge of 1889, two arches
// of six steel ribs over the river and over the railway, between piers and smaller arches of granite; and the High Bridge of 1848,
// the city's oldest, which carried its water in from the hills: a Roman row of stone arches, five of which made way for one of steel
// in 1927, now a walk paved with brick. Measures (m) are from their published ones, the open map and photos (docs/world-drive.md).
import { GLOW, GRIT, finish, slab } from './bridge-frame.js';
import { lay } from './icon-art.js';
import { Parts, barred, bars, railing } from './bridge-parts.js';



// A row of arches in a wall of stone as wide as the bridge ( `half` either side of `b`'s middle ): `arches` [ from, to, how high they spring ], from `from`
// to `to`, up to `top` and down into the ground; a ring of paler stones round each, a band where it springs.
function arcade( b, stone, { from, to, arches, half, top, hex, trim, soffit = hex, ring = 0.85 } ) {

	const base = d => Math.min( b.ground( d, - half ), b.ground( d, half ), b.ground( d, 0 ) ) - 3;
	let last = from;
	for ( const [ a, c ] of [ ...arches, [ to ] ] ) {

		// The solid stretch before it.
		for ( const [ p, q ] of b.panels( 8, last, a ) ) for ( const e of [ - 1, 1 ] ) stone.quad( [ p, base( p ), e * half ], [ q, base( q ), e * half ], [ q, top( q ), e * half ], [ p, top( p ), e * half ], [ 0, 0, e ], hex );
		last = c;

	}

	for ( const [ d, out ] of [ [ from, - 1 ], [ to, 1 ] ] ) if ( b.here( d ) ) stone.quad( [ d, base( d ), - half ], [ d, base( d ), half ], [ d, top( d ), half ], [ d, top( d ), - half ], [ out, 0, 0 ], hex );
	for ( const [ a, c, spring ] of arches ) {

		if ( ! b.here( ( a + c ) / 2 ) ) continue;
		const m = ( a + c ) / 2, r = ( c - a ) / 2, n = r > 10 ? 18 : 14, at = ( k, q = r ) => { const t = Math.PI * k / n; return [ m - Math.cos( t ) * q, spring + Math.sin( t ) * q ]; };
		for ( const [ d, out ] of [ [ a, 1 ], [ c, - 1 ] ] ) {

			stone.quad( [ d, base( d ), - half ], [ d, base( d ), half ], [ d, spring, half ], [ d, spring, - half ], [ out, 0, 0 ], soffit );
			stone.box( Math.min( d, d + out * 0.28 ), Math.max( d, d + out * 0.28 ), spring - 0.55, spring, - half - 0.2, half + 0.2, trim );

		}

		for ( let k = 0; k < n; k ++ ) {

			const [ p, q, o, w ] = [ at( k ), at( k + 1 ), at( k + 1, r + ring ), at( k, r + ring ) ], t = Math.PI * ( k + 0.5 ) / n;
			stone.quad( [ ...p, - half ], [ ...q, - half ], [ ...q, half ], [ ...p, half ], [ Math.cos( t ), - Math.sin( t ), 0 ], soffit );
			for ( const e of [ - 1, 1 ] ) {

				stone.quad( [ ...p, e * half ], [ ...q, e * half ], [ q[ 0 ], top( q[ 0 ] ), e * half ], [ p[ 0 ], top( p[ 0 ] ), e * half ], [ 0, 0, e ], hex );
				const s = e * ( half + 0.14 );
				stone.quad( [ ...p, s ], [ ...q, s ], [ ...o, s ], [ ...w, s ], [ 0, 0, e ], trim );
				stone.quad( [ ...w, s ], [ ...o, s ], [ ...o, e * half ], [ ...w, e * half ], [ - Math.cos( t ), Math.sin( t ), 0 ], trim );

			}

		}

	}

}

// A post of two bars with a strip of iron zigzag between them.
function laced( parts, d, s, y0, y1, hex, { wide = 0.42, step = 1.15 } = {} ) {

	for ( const e of [ - wide, wide ] ) parts.beam( [ d + e, y0, s ], [ d + e, y1, s ], 0.34, 0.15, hex );
	const n = Math.max( 1, Math.round( ( y1 - y0 ) / step ) );
	for ( let k = 0; k < n; k ++ ) { const e = k % 2 ? - wide : wide; parts.beam( [ d - e, y0 + ( y1 - y0 ) * k / n, s ], [ d + e, y0 + ( y1 - y0 ) * ( k + 1 ) / n, s ], 0.1, 0.07, hex ); }

}

// ---- The Washington Bridge.
const PAINT = 0x8f9ca6, PALE = 0xa3b0b8, DIM = 0x6c7780, GRANITE = 0x9c9385, EDGE = 0xafa698, DARK = 0x857c70;
const SPRING = 13, RISE = 27.5, RIBS = [ - 10.75, - 6.45, - 2.15, 2.15, 6.45, 10.75 ], SIDE = 12.3;
// Its cast-iron sides: rings between two rails.
const rings = ( x, y ) => y > 27 || y < 4 || x % 64 < 7 || Math.abs( Math.hypot( x % 16 - 7.5, y - 15.5 ) - 6.6 ) < 1.5;
const wires = ( x, y ) => y > 29 || x % 64 < 3 || ( x + y ) % 16 === 0 || ( x - y + 64 ) % 16 === 0;

function washington( b ) {

	const { parts, road, t0, t1 } = b, stone = new Parts( b.place ), top = d => road( d ) - 0.5;
	for ( const [ p, q ] of [ [ t0, t0 + 154 ], [ t0 + 166, t1 ] ] ) {

		const m = ( p + q ) / 2, half = ( q - p ) / 2, low = d => SPRING + RISE * ( 1 - ( ( d - m ) / half ) ** 2 ), slope = d => 2 * RISE * ( d - m ) / half ** 2, high = d => low( d ) + 3.95 * Math.hypot( 1, slope( d ) );
		for ( const [ a, c, i ] of b.panels( 5.1, p, q ) ) {

			for ( const s of RIBS ) {

				const outer = Math.abs( s ) > 10, hex = outer ? PAINT : DIM;
				for ( const e of [ - 1, 1 ] ) parts.quad( [ a, low( a ), s + e * 0.2 ], [ c, low( c ), s + e * 0.2 ], [ c, high( c ), s + e * 0.2 ], [ a, high( a ), s + e * 0.2 ], [ 0, 0, e ], hex );
				parts.beam( [ a, low( a ), s ], [ c, low( c ), s ], 0.95, 0.22, hex );
				parts.beam( [ a, high( a ), s ], [ c, high( c ), s ], 0.95, 0.22, outer ? PALE : DIM );
				// (The ribs one sees have an iron strip up them every few feet.)
				if ( outer ) for ( const t of [ 0, 1 / 3, 2 / 3 ] ) { const d = a + ( c - a ) * t, lean = slope( d ) / Math.hypot( 1, slope( d ) ) * 1.95, mid = ( low( d ) + high( d ) ) / 2, tall = 1.95 / Math.hypot( 1, slope( d ) ); parts.beam( [ d - lean, mid - tall, s + Math.sign( s ) * 0.32 ], [ d + lean, mid + tall, s + Math.sign( s ) * 0.32 ], 0.18, 0.14, PALE ); }

			}

			// From rib to rib: struts, and a zigzag along under them.
			parts.box( a - 0.12, a + 0.12, low( a ) + 0.3, low( a ) + 0.7, RIBS[ 0 ], RIBS[ 5 ], DIM );
			for ( let k = 0; k < 5; k ++ ) { const [ u, v ] = ( i + k ) % 2 ? [ RIBS[ k ], RIBS[ k + 1 ] ] : [ RIBS[ k + 1 ], RIBS[ k ] ]; parts.beam( [ a, low( a ) + 0.3, u ], [ c, low( c ) + 0.3, v ], 0.28, 0.16, DIM ); }
			// What stands on them, up to the road: a post on each, tied to the next ones every few metres up.
			const under = road( a ) - 1.6, foot = high( a );
			if ( under - foot > 0.4 ) for ( const s of RIBS ) {

				if ( Math.abs( s ) > 10 && under - foot > 1.5 ) laced( parts, a, s, foot, under, PAINT, { wide: 0.36, step: 2.3 } );
				else parts.box( a - 0.2, a + 0.2, foot, under, s - 0.2, s + 0.2, DIM );

			}

			for ( let y = under - 4.4; y > foot + 0.5; y -= 4.6 ) parts.box( a - 0.1, a + 0.1, y - 0.12, y + 0.12, RIBS[ 0 ], RIBS[ 5 ], DIM );
			for ( let y = Math.min( road( a ), road( c ) ) - 6; y > Math.max( high( a ), high( c ) ) + 0.4; y -= 4.6 ) for ( const s of [ RIBS[ 0 ], RIBS[ 2 ], RIBS[ 3 ], RIBS[ 5 ] ] ) parts.beam( [ a, y, s ], [ c, y, s ], 0.2, 0.2, Math.abs( s ) > 10 ? PAINT : DIM );

		}

		// The stone each foot is set in.
		for ( const [ d, e ] of [ [ p, 1 ], [ q, - 1 ] ] ) if ( b.here( d ) ) { stone.box( Math.min( d, d + e * 2.4 ), Math.max( d, d + e * 2.4 ), SPRING - 4.5, SPRING - 0.2, - 12.6, 12.6, EDGE ); stone.box( Math.min( d, d + e * 1.2 ), Math.max( d, d + e * 1.2 ), SPRING - 0.2, SPRING + 2.4, - 12.6, 12.6, GRANITE ); }

	}

	// The floor over the steel: beams across and along, brackets out under the walks.
	for ( const [ from, to ] of [ [ t0, t0 + 154 ], [ t0 + 166, t1 ] ] ) for ( const [ a, c ] of b.panels( 5.1, from, to ) ) {

		const y0 = road( a ), y1 = road( c );
		parts.box( a - 0.18, a + 0.18, y0 - 1.6, y0 - 0.4, - 11.6, 11.6, DIM );
		for ( const s of RIBS ) parts.beam( [ a, y0 - 1.1, s ], [ c, y1 - 1.1, s ], 0.32, 1, Math.abs( s ) > 10 ? PAINT : DIM );
		for ( const t of [ 0, 0.5 ] ) for ( const e of [ - 1, 1 ] ) { const d = a + ( c - a ) * t; parts.beam( [ d, road( d ) - 1.5, e * 11 ], [ d, road( d ) - 0.55, e * 12.5 ], 0.2, 0.3, PALE ); }

	}

	// The stone at either end: arches, and the three great piers.
	const from = 0, to = b.length, crown = ( a, c ) => [ a, c, road( ( a + c ) / 2 ) - 4.8 - ( c - a ) / 2 ];
	arcade( b, stone, { from, to: t0 - 12, arches: [ crown( t0 - 53, t0 - 34.7 ), crown( t0 - 30.3, t0 - 12.1 ) ], half: 12.2, top, hex: GRANITE, trim: EDGE, soffit: DARK } );
	arcade( b, stone, { from: t1 + 12, to, arches: [ crown( t1 + 12.1, t1 + 30.4 ), crown( t1 + 35, t1 + 53.3 ), crown( t1 + 57.7, t1 + 76 ) ], half: 12.2, top, hex: GRANITE, trim: EDGE, soffit: DARK } );
	for ( const [ p, q ] of [ [ t0 - 12, t0 ], [ t0 + 154, t0 + 166 ], [ t1, t1 + 12 ] ] ) if ( b.here( ( p + q ) / 2 ) ) pier( b, stone, p, q );
	b.group.add( ...stone.meshes( lay( GRIT ), 'washington-stone' ) );

	slab( b, road, - SIDE, SIDE );
	const beads = new Parts( b.place );
	for ( const [ a, c ] of b.panels( 10 ) ) {

		const y0 = road( a ), y1 = road( c );
		for ( const e of [ - 1, 1 ] ) {

			// A walk each side, a step up from the road; the moulding along its edge.
			parts.quad( [ a, y0 + 0.16, e * 10.65 ], [ c, y1 + 0.16, e * 10.65 ], [ c, y1 + 0.16, e * SIDE ], [ a, y0 + 0.16, e * SIDE ], [ 0, 1, 0 ], 0xa9a69e );
			parts.quad( [ a, y0, e * 10.65 ], [ c, y1, e * 10.65 ], [ c, y1 + 0.16, e * 10.65 ], [ a, y0 + 0.16, e * 10.65 ], [ 0, 0, - e ], 0xb7b3aa );
			parts.beam( [ a, y0 - 0.15, e * 12.45 ], [ c, y1 - 0.15, e * 12.45 ], 0.55, 0.62, PAINT );
			parts.beam( [ a, y0 + 0.2, e * 12.55 ], [ c, y1 + 0.2, e * 12.55 ], 0.75, 0.16, PALE );

		}

		for ( const e of [ - 1, 1 ] ) parts.quad( [ a, y0, e * 0.2 ], [ c, y1, e * 0.2 ], [ c, y1 + 0.8, e * 0.1 ], [ a, y0 + 0.8, e * 0.1 ], [ 0, 0, e ], 0xb0aba0 );
		parts.quad( [ a, y0 + 0.8, - 0.1 ], [ c, y1 + 0.8, - 0.1 ], [ c, y1 + 0.8, 0.1 ], [ a, y0 + 0.8, 0.1 ], [ 0, 1, 0 ], 0xb0aba0 );

	}

	const sides = [ - 12.5, 12.5 ].map( s => b.line( s, d => road( d ) + 0.26 ) );
	b.group.add( railing( b.place, road, sides, 1.15, barred( rings, PALE ), 'washington-railing' ) );
	b.group.add( railing( b.place, road, sides.map( line => line.map( ( [ d, s, y ] ) => [ d, s, y + 1.15 ] ) ), 1.15, barred( wires, PAINT ), 'washington-fence' ) );
	for ( let i = 0; i * 46 < b.length; i ++ ) for ( const e of [ - 1, 1 ] ) {

		const d = ( i + ( e > 0 ? 0.5 : 0 ) ) * 46 + 8;
		if ( ! b.here( d ) || d > b.length ) continue;
		lamp( parts, beads, d, road( d ) + 0.16, e * 11.9, - e );

	}

	if ( beads.pieces.size ) b.group.add( ...beads.meshes( GLOW, 'washington-lamps' ) );
	finish( b );

}

function lamp( parts, beads, d, y, s, way ) {

	parts.box( d - 0.09, d + 0.09, y, y + 8.6, s - 0.09, s + 0.09, 0x7d858a );
	parts.beam( [ d, y + 8.5, s ], [ d, y + 9.1, s + way * 2.6 ], 0.1, 0.1, 0x7d858a );
	beads.box( d - 0.16, d + 0.16, y + 8.95, y + 9.1, Math.min( s + way * 2.2, s + way * 3.1 ), Math.max( s + way * 2.2, s + way * 3.1 ), 0xffe9c4 );

}

// One of its great piers: rough blocks, dressed ones up the corners, a cap at the road, and a parapet either side of it.
function pier( b, stone, p, q ) {

	const { road } = b, m = ( p + q ) / 2, y = road( m ), S = 13.5, base = Math.min( ...[ p, m, q ].flatMap( d => [ - S, 0, S ].map( s => b.ground( d, s ) ) ) ) - 5;
	stone.box( p, q, base, y - 0.55, - S, S, GRANITE, { under: false } );
	stone.box( p - 0.9, q + 0.9, base, SPRING - 3.2, - S - 0.9, S + 0.9, GRANITE, { under: false } );
	stone.box( p - 1.1, q + 1.1, SPRING - 3.2, SPRING - 2.5, - S - 1.1, S + 1.1, EDGE );
	for ( const e of [ - 1, 1 ] ) for ( const [ d0, d1 ] of [ [ p - 0.02, p + 2.3 ], [ q - 2.3, q + 0.02 ] ] ) for ( let k = 0, v = SPRING - 2.5; v < y - 3; v += 1.05, k ++ ) {

		const w = k % 2 ? 0.5 : 0, inner = [ d0 + ( d0 > m ? w : 0 ), d1 - ( d0 > m ? 0 : w ) ];
		stone.box( inner[ 0 ], inner[ 1 ], v, v + 0.9, Math.min( e * S, e * ( S + 0.35 ) ), Math.max( e * S, e * ( S + 0.35 ) ), EDGE );

	}

	stone.box( p - 0.5, q + 0.5, y - 2.4, y - 1.7, - S - 0.6, S + 0.6, EDGE );
	stone.box( p - 0.8, q + 0.8, y - 1.7, y - 0.6, - S - 0.95, S + 0.95, EDGE );
	for ( const e of [ - 1, 1 ] ) {

		const [ s0, s1 ] = [ 12.35, S + 0.5 ].map( s => s * e ).sort( ( u, v ) => u - v );
		stone.box( p - 0.3, q + 0.3, y - 0.6, y + 1.35, s0, s1, GRANITE );
		stone.box( p - 0.5, q + 0.5, y + 1.35, y + 1.7, s0 - 0.2, s1 + 0.2, EDGE );

	}

}

// ---- The High Bridge.
const BLUE = 0xb3c6c6, SHADE = 0x8ea3a5, STONE = 0xa99a83, BAND = 0xbdb09a, INNER = 0x8f8270, BRICK = 0x9d5a49, IRON = 0x25292b;
const H = 3.7, GREAT = 24.4, SMALL = 15.24, LAST = 14.2;
// The posts of its fence, a wire hung from each to the next.
const posts = ( x, y ) => x % 64 < 4 || Math.abs( y - ( 25 + 5 * ( ( x % 64 - 34 ) / 30 ) ** 2 ) ) < 1.2 || x % 64 > 61 && y > 26;

function highBridge( b ) {

	const { parts, road, t0, t1 } = b, stone = new Parts( b.place ), beads = new Parts( b.place ), top = d => road( d ) - 0.4;
	const m = ( t0 + t1 ) / 2, half = ( t1 - t0 ) / 2, FOOT = 8.4, low = d => FOOT + 23.6 * ( 1 - ( ( d - m ) / half ) ** 2 ), high = d => low( d ) + 1.75 * Math.hypot( 1, 47.2 * ( d - m ) / half ** 2 );
	const bulb = ( d, y, s ) => beads.box( d - 0.17, d + 0.17, y - 0.17, y + 0.17, s - 0.17, s + 0.17, 0xfff6e4 );
	for ( const [ a, c, i ] of b.panels( 5.44, t0, t1 ) ) {

		const y = road( a ) - 2.7, foot = high( a );
		for ( const e of [ - 1, 1 ] ) {

			const s = e * 3.05;
			// The rib: a box of plates, a strip up it here and there.
			for ( const o of [ - 0.35, 0.35 ] ) parts.quad( [ a, low( a ), s + o ], [ c, low( c ), s + o ], [ c, high( c ), s + o ], [ a, high( a ), s + o ], [ 0, 0, o ], BLUE );
			for ( const [ line, out ] of [ [ low, - 1 ], [ high, 1 ] ] ) { parts.quad( [ a, line( a ), s - 0.5 ], [ c, line( c ), s - 0.5 ], [ c, line( c ), s + 0.5 ], [ a, line( a ), s + 0.5 ], [ 0, out, 0 ], SHADE ); parts.beam( [ a, line( a ) - out * 0.12, s + e * 0.42 ], [ c, line( c ) - out * 0.12, s + e * 0.42 ], 0.2, 0.22, BLUE ); }
			parts.beam( [ a, low( a ) + 0.1, s + e * 0.42 ], [ a, high( a ) - 0.1, s + e * 0.42 ], 0.22, 0.14, BLUE );
			// What stands on it, and the brace from each to the next.
			if ( y - foot > 0.6 ) laced( parts, a, s, foot, y, BLUE );
			const next = road( c ) - 2.7 - 5.2;
			if ( i < 12 ? next > high( c ) + 0.4 : y - 5.2 > foot + 0.4 ) parts.beam( i < 12 ? [ a, y, s ] : [ a, y - 5.2, s ], i < 12 ? [ c, next, s ] : [ c, next + 5.2, s ], 0.24, 0.2, SHADE );
			// The deep plate along under the walk's edge.
			const w = e * H;
			parts.quad( [ a, y, w ], [ c, road( c ) - 2.7, w ], [ c, road( c ) + 0.12, w ], [ a, road( a ) + 0.12, w ], [ 0, 0, e ], BLUE );
			parts.quad( [ a, y, w - e * 0.3 ], [ c, road( c ) - 2.7, w - e * 0.3 ], [ c, road( c ) - 0.5, w - e * 0.3 ], [ a, road( a ) - 0.5, w - e * 0.3 ], [ 0, 0, - e ], SHADE );
			for ( const [ v, t ] of [ [ - 2.62, 0.2 ], [ - 0.75, 0.16 ], [ 0.1, 0.24 ] ] ) parts.beam( [ a, road( a ) + v, w + e * 0.08 ], [ c, road( c ) + v, w + e * 0.08 ], 0.34, t, BLUE );
			for ( const t of [ 0, 0.25, 0.5, 0.75 ] ) { const d = a + ( c - a ) * t; parts.box( d - 0.05, d + 0.05, road( d ) - 2.6, road( d ) - 0.8, Math.min( w, w + e * 0.12 ), Math.max( w, w + e * 0.12 ), BLUE ); }
			bulb( a, road( a ) - 0.45, w + e * 0.4 );
			bulb( a, ( low( a ) + high( a ) ) / 2, s + e * 0.75 );

		}

		// Between the two.
		parts.box( a - 0.15, a + 0.15, y - 0.2, y + 0.5, - H + 0.2, H - 0.2, SHADE );
		for ( const e of [ - 1, 1 ] ) { parts.beam( [ a, low( a ) + 0.2, - 3 * e ], [ c, low( c ) + 0.2, 3 * e ], 0.24, 0.16, SHADE ); if ( y - foot > 2 ) for ( let v = foot; v < y - 1; v += 6 ) parts.beam( [ a, v, - 3 * e ], [ a, Math.min( y, v + 6 ), 3 * e ], 0.16, 0.14, SHADE ); }
		parts.box( a - 0.14, a + 0.14, low( a ), low( a ) + 0.4, - 3, 3, SHADE );

	}

	// The stone: one arch of the first bridge at the Manhattan end, nine at the Bronx one, three as wide as those over the river were.
	const spring = r => road( m ) - 6.9 - r, east = [];
	// (The last three a little narrower than they are, so that no road on the map runs into a pier.)
	let at = t1 + 12.4;
	for ( let k = 0; k < 9; k ++ ) { const wide = k < 3 ? GREAT : k < 6 ? SMALL : LAST; east.push( [ at, at + wide, spring( wide / 2 ) ] ); at += wide + ( k < 3 ? 4.3 : 2.1 ); }
	const west = [ [ t0 - 7.6 - SMALL, t0 - 7.6, spring( SMALL / 2 ) ] ];
	arcade( b, stone, { from: 0, to: t0 - 0.1, arches: west, half: H, top, hex: STONE, trim: BAND, soffit: INNER, ring: 0.7 } );
	arcade( b, stone, { from: t1 + 0.1, to: b.length, arches: east, half: H, top, hex: STONE, trim: BAND, soffit: INNER, ring: 0.7 } );
	// (Each pier stands out from the wall, all the way up.)
	const between = [ [ west[ 0 ][ 0 ] - 3.4, west[ 0 ][ 0 ] - 0.3 ], ...east.slice( 1 ).map( ( [ a ], k ) => [ east[ k ][ 1 ] + 0.3, a - 0.3 ] ), [ east[ 8 ][ 1 ] + 0.3, east[ 8 ][ 1 ] + 3.6 ] ];
	for ( const [ p, q ] of between ) if ( b.here( ( p + q ) / 2 ) ) for ( const e of [ - 1, 1 ] ) {

		const d = ( p + q ) / 2, base = b.ground( d, e * H ) - 3, y = road( d ), out = o => [ e * H, e * ( H + o ) ].sort( ( u, v ) => u - v );
		stone.box( p, q, base, y - 0.5, ...out( 0.5 ), STONE, { under: false } );
		stone.box( p - 0.2, q + 0.2, y - 7.2, y - 6.6, ...out( 0.75 ), BAND );
		stone.box( p - 0.3, q + 0.3, base, base + 7, ...out( 1 ), STONE, { under: false } );

	}

	for ( const [ from, to ] of [ [ 0, t0 ], [ t1, b.length ] ] ) {

		// A band, small corbels, and the walk's edge on them.
		for ( const [ a, c ] of b.panels( 9, from, to ) ) for ( const e of [ - 1, 1 ] ) for ( const [ v, w, t ] of [ [ - 2.6, 0.45, 0.4 ], [ - 0.62, 0.75, 0.3 ], [ - 0.1, 1.1, 0.42 ] ] ) stone.beam( [ a, road( a ) + v, e * H ], [ c, road( c ) + v, e * H ], w, t, BAND );
		for ( const [ a ] of b.panels( 1.25, from, to ) ) for ( const e of [ - 1, 1 ] ) stone.box( a - 0.2, a + 0.2, road( a ) - 1.35, road( a ) - 0.7, ...[ e * H, e * ( H + 0.34 ) ].sort( ( u, v ) => u - v ), BAND );

	}

	// The two great piers the steel is between.
	for ( const [ p, q, e ] of [ [ t0 - 7.6, t0, 1 ], [ t1, t1 + 9, - 1 ] ] ) if ( b.here( ( p + q ) / 2 ) ) {

		const y = road( ( p + q ) / 2 ), base = Math.min( ...[ p, q ].flatMap( d => [ - 6, 6 ].map( s => b.ground( d, s ) ) ) ) - 5;
		stone.box( p, q, base, y - 9, - H - 2.6, H + 2.6, STONE, { under: false } );
		stone.box( p - 0.25, q + 0.25, y - 9, y - 8.4, - H - 2.9, H + 2.9, BAND );
		for ( const s of [ - 1, 1 ] ) {

			const [ s0, s1 ] = [ s * ( H - 0.1 ), s * ( H + 2 ) ].sort( ( u, v ) => u - v );
			stone.box( p + 0.6, q - 0.6, y - 8.4, y - 1.3, s0, s1, STONE );
			stone.box( p + 0.2, q - 0.2, y - 1.3, y - 0.6, s0 - 0.35, s1 + 0.35, BAND );
			stone.box( p + 0.5, q - 0.5, y - 0.6, y + 0.45, s0, s1, STONE );
			stone.box( p + 0.3, q - 0.3, y + 0.45, y + 0.75, s0 - 0.15, s1 + 0.15, BAND );

		}

		const d = e > 0 ? q : p;
		stone.box( Math.min( d, d + e * 2.6 ), Math.max( d, d + e * 2.6 ), base, FOOT + 0.3, - H - 1.6, H + 1.6, STONE, { under: false } );

	}

	// The terrace at the Manhattan end, against the hill, and the little house of stairs on it.
	if ( b.here( 20 ) ) {

		const y = road( 20 ), base = Math.min( ...[ 6, 42 ].flatMap( d => [ 0, 15 ].map( s => b.ground( d, s ) ) ) ) - 3;
		stone.box( 6, 42, base, y - 0.02, H - 0.2, 15, STONE, { under: false } );
		stone.box( 5.7, 42.3, y - 0.8, y - 0.1, H + 0.6, 15.3, BAND );
		parts.quad( [ 6, y + 0.02, H ], [ 42, y + 0.02, H ], [ 42, y + 0.02, 15 ], [ 6, y + 0.02, 15 ], [ 0, 1, 0 ], 0xa39c8f );
		stone.box( 1, 6, y - 1, y + 4, - 4.4, 4.4, STONE );
		stone.box( 0.6, 6.5, y + 4, y + 4.5, - 4.9, 4.9, BAND );
		parts.quad( [ 6.04, y, - 1.3 ], [ 6.04, y, 1.3 ], [ 6.04, y + 2.8, 1.3 ], [ 6.04, y + 2.8, - 1.3 ], [ 1, 0, 0 ], 0x2f2c28 );
		b.group.add( railing( b.place, road, [ [ [ 6, 14.8 ], [ 41.8, 14.8 ], [ 41.8, H + 0.2 ] ] ], 1.15, barred( bars, IRON ), 'high-bridge-terrace' ) );

	}

	b.group.add( ...stone.meshes( lay( GRIT ), 'high-bridge-stone' ) );
	// Its walk: brick, between a low fence of iron and a high one of wire.
	slab( b, road, - H, H );
	for ( const [ a, c ] of b.panels( 9 ) ) parts.quad( [ a, road( a ) + 0.06, - 3.1 ], [ c, road( c ) + 0.06, - 3.1 ], [ c, road( c ) + 0.06, 3.1 ], [ a, road( a ) + 0.06, 3.1 ], [ 0, 1, 0 ], BRICK );
	const right = b.line( - 3.35, d => road( d ) + 0.1, { from: 6 } ), left = b.line( 3.35, d => road( d ) + 0.1, { from: 42 } );
	b.group.add( railing( b.place, road, [ right, left ].filter( l => l.length > 1 ), 1.2, barred( bars, IRON ), 'high-bridge-railing' ) );
	b.group.add( railing( b.place, road, [ b.line( - 3.6, d => road( d ) + 0.1, { from: 6 } ), b.line( 3.6, d => road( d ) + 0.1, { from: 42 } ) ].filter( l => l.length > 1 ), 2.5, barred( posts, 0x4d5558 ), 'high-bridge-fence' ) );
	for ( let i = 0; i * 32 < b.length - 20; i ++ ) for ( const e of [ - 1, 1 ] ) {

		const d = ( i + ( e > 0 ? 0.5 : 0 ) ) * 32 + 14, s = e * 2.9;
		if ( ! b.here( d ) || d > b.length - 8 ) continue;
		const y = road( d );
		parts.box( d - 0.14, d + 0.14, y, y + 0.7, s - 0.14, s + 0.14, IRON );
		parts.box( d - 0.05, d + 0.05, y + 0.7, y + 3.5, s - 0.05, s + 0.05, IRON );
		beads.box( d - 0.17, d + 0.17, y + 3.55, y + 4.05, s - 0.17, s + 0.17, 0xffe9c4 );
		parts.box( d - 0.24, d + 0.24, y + 4.05, y + 4.2, s - 0.24, s + 0.24, IRON );
		parts.box( d - 0.1, d + 0.1, y + 4.2, y + 4.45, s - 0.1, s + 0.1, IRON );

	}

	if ( beads.pieces.size ) b.group.add( ...beads.meshes( GLOW, 'high-bridge-lamps' ) );
	finish( b );

}

export const HARLEM_RIVER = { washington, 'high-bridge': highBridge };
