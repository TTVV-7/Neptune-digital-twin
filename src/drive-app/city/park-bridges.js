// The little bridges of Central Park, where the open map has only a path over water or over another path: Bow Bridge's long low
// arch of pale cast iron over the Lake, its smaller iron sisters over the bridle path, and Gapstow Bridge's hump of grey stone
// over the Pond. parkSpan() says where one runs and how high its walk is, from the map's line for it (place.js lays the path so);
// parkWorks() draws the rest (landmarks.js: it can be bumped into, and driven over).
//
// Plain JS, positions in metres (east, north), so it's tested in node (scripts/test-city-park-bridges.mjs).

// `name`: what the map calls it, or `at` where it has no name ( lat, lon ); `kind`; `span` its arch; `wide` from parapet to parapet;
// `high` its walk is over the water where the arch ends, and `crown` more at the middle (those over dry ground take both from the map's); `urns`: planted, on the posts over its arch's ends.
export const PARK_BRIDGES = [
	{ id: 'bow-bridge', name: /^bow bridge$/i, at: [ 40.77576, - 73.97177 ], kind: 'iron', span: 26.6, wide: 4.6, high: 1.85, crown: 0.75, urns: true, hex: 0xd8d2bd },
	{ id: 'gapstow-bridge', at: [ 40.76693, - 73.97383 ], kind: 'stone', span: 12.4, wide: 5, high: 1.5, crown: 0.75, hex: 0x8d8980 },
	{ id: 'pine-bank-arch', name: /^pine ?bank arch$/i, at: [ 40.76935, - 73.97862 ], kind: 'iron', wide: 3.6, hex: 0xe2ded0 },
	{ id: 'bridge-24', name: /^bridge no\.? ?24$/i, at: [ 40.78198, - 73.96268 ], kind: 'iron', wide: 3.6, hex: 0xb9b59f },
	{ id: 'bridge-27', name: /^bridge no\.? ?27$/i, at: [ 40.78448, - 73.96622 ], kind: 'iron', wide: 3.6, hex: 0xb9b59f },
	{ id: 'bridge-28', name: /^bridge no\.? ?28$/i, at: [ 40.78892, - 73.96209 ], kind: 'iron', wide: 3.6, hex: 0xaebfb4 },
];

const clamp = ( v, a, b ) => Math.min( b, Math.max( a, v ) );
const round = ( v, k = 100 ) => Math.round( v * k ) / k;

/**
 * Where one of them runs.
 * @param entry of PARK_BRIDGES
 * @param points the map's line for it, [ [ e, n ], ... ]
 * @param heights its deck's as the map has them (m), one for each
 * @returns { id, kind, at: its middle, dir, half (m from there to either end), span, wide, high, crown, ends: [ h, h ] }, or null where it's bent or too short to be one
 */
export function parkSpan( entry, points, heights ) {

	const a = points[ 0 ], b = points[ points.length - 1 ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
	if ( long < 9 || long > 70 ) return null;
	const dir = [ ( b[ 0 ] - a[ 0 ] ) / long, ( b[ 1 ] - a[ 1 ] ) / long ], at = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
	if ( points.some( p => Math.abs( ( p[ 0 ] - a[ 0 ] ) * dir[ 1 ] - ( p[ 1 ] - a[ 1 ] ) * dir[ 0 ] ) > 1.6 ) ) return null;
	const ends = [ heights[ 0 ], heights[ heights.length - 1 ] ], top = Math.max( ...heights ), wet = entry.high !== undefined;
	const span = Math.min( entry.span ?? clamp( long * 0.55, 7, 15 ), long - 3 ), crown = entry.crown ?? 0.35;
	return { id: entry.id, kind: entry.kind, at: at.map( v => round( v ) ), dir: dir.map( v => round( v, 1e5 ) ), half: round( long / 2 ), span: round( span ), wide: entry.wide, high: round( wet ? entry.high : top - crown ), crown, ends: ends.map( v => round( v ) ), wet, hex: entry.hex, ...entry.urns ? { urns: true } : {} };

}

// How high its walk is, s m along from its middle: a shallow bow over the arch, then evenly down to the path at either end.
export function walkHeight( b, s ) {

	const u = Math.abs( s ), arch = b.span / 2;
	if ( u <= arch ) return b.high + b.crown * ( 1 - ( u / arch ) ** 2 );
	return b.high + ( b.ends[ s < 0 ? 0 : 1 ] - b.high ) * Math.min( 1, ( u - arch ) / Math.max( 0.1, b.half - arch ) );

}

// The path over it, as place.js's roads have one: a point every couple of metres.
export function walkLine( b ) {

	const n = Math.max( 6, Math.ceil( b.half ) ), line = [], deck = [];
	for ( let i = 0; i <= n; i ++ ) { const s = - b.half + 2 * b.half * i / n; line.push( Math.round( ( b.at[ 0 ] + b.dir[ 0 ] * s ) * 10 ), Math.round( ( b.at[ 1 ] + b.dir[ 1 ] * s ) * 10 ) ); deck.push( Math.round( walkHeight( b, s ) * 10 ) ); }
	return { line, deck };

}

// How far under its walk the top of its arch is, and the arch's own height s m along (its underside).
const DEEP = { iron: 0.62, stone: 0.85 };
export function archHeight( b, s ) {

	const u = clamp( Math.abs( s ) / ( b.span / 2 ), 0, 1 ), top = b.high + b.crown - DEEP[ b.kind ], foot = b.wet ? 0.15 : Math.min( top - 0.6, top - Math.min( b.span * 0.32, 3.2 ) );
	return foot + ( top - foot ) * Math.sqrt( Math.max( 0, 1 - u * u ) );

}

/** Draws one: its arch and what's over it, its planks, its parapets and posts, the stone at its ends. ( solid: district.js's Solid; ground( e, n ): how high it is there. ) */
export function parkWorks( b, solid, ground = () => 0 ) {

	const { at, dir, half, span, wide, hex } = b, W = wide / 2, arch = span / 2, iron = b.kind === 'iron', walk = s => walkHeight( b, s );
	const P = ( s, y, z ) => [ - ( at[ 0 ] + dir[ 0 ] * s + dir[ 1 ] * z ), y, at[ 1 ] + dir[ 1 ] * s - dir[ 0 ] * z ];
	const N = ( s, y, z ) => [ - ( dir[ 0 ] * s + dir[ 1 ] * z ), y, dir[ 1 ] * s - dir[ 0 ] * z ];
	const box = ( s0, s1, y0, y1, a, c, colour, shade = 1 ) => {

		for ( const [ z, out ] of [ [ a, - 1 ], [ c, 1 ] ] ) solid.quad( P( s0, y0, z ), P( s1, y0, z ), P( s1, y1, z ), P( s0, y1, z ), N( 0, 0, out ), colour, shade );
		for ( const [ s, out ] of [ [ s0, - 1 ], [ s1, 1 ] ] ) solid.quad( P( s, y0, a ), P( s, y0, c ), P( s, y1, c ), P( s, y1, a ), N( out, 0, 0 ), colour, shade * 0.9 );
		solid.quad( P( s0, y1, a ), P( s1, y1, a ), P( s1, y1, c ), P( s0, y1, c ), [ 0, 1, 0 ], colour, shade );
		solid.quad( P( s0, y0, a ), P( s1, y0, a ), P( s1, y0, c ), P( s0, y0, c ), [ 0, - 1, 0 ], colour, shade * 0.65 );

	};
	// A bar that follows a line: from `y0( s )` to `y1( s )` high, `a` to `c` across, a piece every `step` m.
	const bar = ( s0, s1, y0, y1, a, c, colour, { step = 1.2, shade = 1, under = true, over = true } = {} ) => {

		const n = Math.max( 1, Math.ceil( ( s1 - s0 ) / step ) );
		for ( let i = 0; i < n; i ++ ) {

			const p = s0 + ( s1 - s0 ) * i / n, q = s0 + ( s1 - s0 ) * ( i + 1 ) / n, slope = ( y1( q ) - y1( p ) ) / ( q - p );
			for ( const [ z, out ] of [ [ a, - 1 ], [ c, 1 ] ] ) solid.quad( P( p, y0( p ), z ), P( q, y0( q ), z ), P( q, y1( q ), z ), P( p, y1( p ), z ), N( 0, 0, out ), colour, shade );
			if ( over ) solid.quad( P( p, y1( p ), a ), P( q, y1( q ), a ), P( q, y1( q ), c ), P( p, y1( p ), c ), N( - slope, 1, 0 ), colour, shade * 1.04 );
			if ( under ) solid.quad( P( p, y0( p ), a ), P( q, y0( q ), a ), P( q, y0( q ), c ), P( p, y0( p ), c ), [ 0, - 1, 0 ], colour, shade * 0.62 );

		}

	};
	// A flat iron ring standing along the bridge.
	const ring = ( s, y, z, r, w, n = 12, shade = 1 ) => {

		for ( let i = 0; i < n; i ++ ) {

			const a0 = i / n * Math.PI * 2, a1 = ( i + 1 ) / n * Math.PI * 2, spot = ( a, q, o ) => P( s + Math.cos( a ) * q, y + Math.sin( a ) * q, z + o );
			for ( const o of [ - 1, 1 ] ) solid.quad( spot( a0, r - w, o * 0.035 ), spot( a1, r - w, o * 0.035 ), spot( a1, r, o * 0.035 ), spot( a0, r, o * 0.035 ), N( 0, 0, o ), hex, shade );

		}

	};

	const reach = Math.min( half - 0.5, arch + ( iron ? 3.6 : 2.4 ) ), rows = side => ( [ z, w ] ) => side < 0 ? [ - z - w, - z ] : [ z, z + w ];
	const STONE = iron ? 0x8f7b68 : hex, floor = b.wet ? - 3 : null;
	// What the walk's laid with: planks across, or paving.
	for ( let s = - half, i = 0; s < half; s += iron ? 0.36 : 2.2, i ++ ) {

		const e = Math.min( half, s + ( iron ? 0.34 : 2.2 ) ), up = iron && Math.abs( s + 0.17 ) < reach ? 0.2 : 0.05;
		// (An iron one's planks lie over what the map's path is drawn with (build.js LIFT, on a deck rounded to 10 cm), as far as its parapets go.)
		solid.quad( P( s, walk( s ) + up, - W ), P( e, walk( e ) + up, - W ), P( e, walk( e ) + up, W ), P( s, walk( s ) + up, W ), [ 0, 1, 0 ], iron ? 0x9a8266 : 0x8f8b84, 0.86 + ( i * 7 % 5 ) * 0.05 );

	}
	solid.quad( P( - arch, walk( - arch ) - 0.12, - W ), P( arch, walk( arch ) - 0.12, - W ), P( arch, walk( arch ) - 0.12, W ), P( - arch, walk( - arch ) - 0.12, W ), [ 0, - 1, 0 ], 0x55504a );
	const cuts = Math.max( 14, Math.round( span / 0.95 ) ), bow = Array.from( { length: cuts + 1 }, ( _, i ) => - arch * Math.cos( Math.PI * i / cuts ) );
	for ( const side of [ - 1, 1 ] ) {

		const at2 = rows( side );
		for ( let i = 0; i < cuts; i ++ ) {

			const p = bow[ i ], q = bow[ i + 1 ], yp = archHeight( b, p ), yq = archHeight( b, q );
			// The arch's edge.
			const [ z0, z1 ] = at2( [ W - 0.28, 0.42 ] ), thick = iron ? 0.34 : 0.62, up = v => Math.min( archHeight( b, v ) + thick, walk( v ) - 0.2 );
			const slope = ( yq - yp ) / Math.max( 1e-3, q - p ), o = iron ? 0 : 0.05;
			for ( const [ z, out ] of [ [ z0 - ( side < 0 ? o : 0 ), - 1 ], [ z1 + ( side > 0 ? o : 0 ), 1 ] ] ) solid.quad( P( p, yp, z ), P( q, yq, z ), P( q, up( q ), z ), P( p, up( p ), z ), N( 0, 0, out ), hex, iron ? 1 : 1.12 );
			solid.quad( P( p, up( p ), z0 ), P( q, up( q ), z0 ), P( q, up( q ), z1 ), P( p, up( p ), z1 ), N( - slope, 1, 0 ), hex );
			// (A stone one's wall over it.)
			if ( ! iron ) solid.quad( P( p, yp, side * ( W + 0.12 ) ), P( q, yq, side * ( W + 0.12 ) ), P( q, walk( q ) + 0.1, side * ( W + 0.12 ) ), P( p, walk( p ) + 0.1, side * ( W + 0.12 ) ), N( 0, 0, side ), hex, 0.9 + ( i * 5 % 7 ) * 0.02 );

		}
		if ( iron ) {

			// Between the arch and the walk, scrolls in the corner: rings, smaller and smaller as the room for them closes.
			const mid = side * ( W + 0.02 ), low = s => archHeight( b, s ) + 0.34, high = s => walk( s ) - 0.42;
			for ( const end of [ - 1, 1 ] ) {

				let s = arch - 0.12;
				for ( let i = 0; i < 9; i ++ ) {

					let r = ( high( s ) - low( s ) ) / 2;
					for ( let k = 0; k < 5; k ++ ) r = Math.max( 0, ( high( s - r ) - low( s - r ) ) / 2 );
					if ( r < 0.09 || s < 0 ) break;
					ring( end * ( s - r ), ( high( s - r ) + low( s - r ) ) / 2, mid, r + 0.03, Math.min( 0.09, r * 0.4 ), r > 0.4 ? 16 : 10 );
					if ( r > 0.34 ) ring( end * ( s - r ), ( high( s - r ) + low( s - r ) ) / 2, mid, r * 0.5, 0.06, 8 );
					s -= r * 2;

				}
				const [ z0, z1 ] = at2( [ W - 0.22, 0.34 ] );
				box( ...[ end * arch - 0.12, end * arch + 0.12 ], b.wet ? 0 : archHeight( b, arch ) - 0.2, walk( arch ) - 0.2, z0, z1, hex );

			}
			// Under the walk's edge, a moulding of three steps.
			for ( const [ y0, y1, z, w, shade ] of [ [ - 0.42, - 0.26, W - 0.2, 0.28, 0.94 ], [ - 0.26, - 0.06, W - 0.2, 0.36, 1 ], [ - 0.06, 0.07, W - 0.2, 0.46, 1.04 ] ] ) { const [ z0, z1 ] = at2( [ z, w ] ); bar( - reach, reach, s => walk( s ) + y0, s => walk( s ) + y1, z0, z1, hex, { shade } ); }
			// Its parapet: a rail above and below, and rings side by side between them.
			for ( const [ y0, y1, w ] of [ [ 0.1, 0.22, 0.16 ], [ 0.96, 1.1, 0.24 ] ] ) bar( - reach, reach, s => walk( s ) + y0, s => walk( s ) + y1, side * W - w / 2, side * W + w / 2, hex );
			const n = Math.round( reach * 2 / 0.8 ), each = reach * 2 / n;
			for ( let i = 0; i < n; i ++ ) {

				const s = - reach + ( i + 0.5 ) * each, y = walk( s ) + 0.59;
				ring( s, y, side * W, 0.375, 0.085 );
				ring( s, y, side * W, 0.17, 0.07, 8 );
				// (Little ones in the corners between them.)
				if ( i ) for ( const up of [ - 1, 1 ] ) ring( s - each / 2, walk( s - each / 2 ) + 0.59 + up * 0.27, side * W, 0.11, 0.05, 6 );

			}

		} else {

			// A stone parapet with a coping, rising and falling with the walk.
			const [ z0, z1 ] = at2( [ W - 0.22, 0.34 ] ), [ c0, c1 ] = at2( [ W - 0.28, 0.46 ] );
			bar( - reach, reach, walk, s => walk( s ) + 0.82, z0, z1, hex, { shade: 0.97 } );
			bar( - reach, reach, s => walk( s ) + 0.82, s => walk( s ) + 0.98, c0, c1, 0xa5a198 );

		}
		// Posts over the arch's ends and where the parapet stops, those over the arch planted.
		for ( const s of [ - reach, - arch, arch, reach ] ) {

			const y = walk( s ), w = iron ? 0.42 : 0.4, z = side * W;
			box( s - w, s + w, y - 0.45, y + 1.14, z - w, z + w, iron ? hex : STONE );
			box( s - w - 0.09, s + w + 0.09, y + 1.14, y + 1.26, z - w - 0.09, z + w + 0.09, hex, 1.05 );
			if ( ! b.urns || Math.abs( s ) !== arch ) continue;
			const [ e, m ] = [ at[ 0 ] + dir[ 0 ] * s + dir[ 1 ] * z, at[ 1 ] + dir[ 1 ] * s - dir[ 0 ] * z ];
			for ( const [ y0, y1, r0, r1 ] of [ [ 1.26, 1.36, 0.3, 0.2 ], [ 1.36, 1.5, 0.13, 0.16 ], [ 1.5, 1.78, 0.2, 0.52 ], [ 1.78, 1.86, 0.58, 0.56 ] ] ) solid.shell( e, m, y + y0, y + y1, r0, r1, hex, 14 );
			for ( const [ y0, y1, r0, r1 ] of [ [ 1.84, 2.0, 0.5, 0.56 ], [ 2.0, 2.2, 0.56, 0.4 ], [ 2.2, 2.32, 0.4, 0.05 ] ] ) solid.shell( e, m, y + y0, y + y1, r0, r1, 0x5d7a3a, 11 );
			for ( let i = 0; i < 17; i ++ ) { const a = i * 2.4, u = Math.sqrt( ( i + 0.5 ) / 17 ), r = 0.54 * u, h = 1.98 + 0.34 * Math.sqrt( 1 - u * u ); for ( const [ y0, y1, r0, r1 ] of [ [ 0, 0.06, 0.05, 0.1 ], [ 0.06, 0.13, 0.1, 0.01 ] ] ) solid.shell( e + Math.cos( a ) * r, m + Math.sin( a ) * r, y + h + y0, y + h + y1, r0, r1, [ 0xd06a8c, 0xe9a3b7, 0xf0e6e4 ][ i % 3 ], 5 ); }

		}

	}

	// Under the arch: its ribs from end to end, or the stone of its vault.
	for ( let i = 0; i < cuts; i ++ ) {

		const p = bow[ i ], q = bow[ i + 1 ], yp = archHeight( b, p ), yq = archHeight( b, q ), lift = iron ? 0.3 : 0;
		if ( ! iron ) solid.quad( P( p, yp + lift, - W - 0.1 ), P( q, yq + lift, - W - 0.1 ), P( q, yq + lift, W + 0.1 ), P( p, yp + lift, W + 0.1 ), N( p < 0 ? 0.5 : - 0.5, - 0.8, 0 ), hex, 0.62 );
		else for ( const z of [ - W / 3, W / 3 ] ) {

			for ( const o of [ - 1, 1 ] ) solid.quad( P( p, yp + 0.05, z + o * 0.08 ), P( q, yq + 0.05, z + o * 0.08 ), P( q, Math.min( walk( q ) - 0.14, yq + 0.4 ), z + o * 0.08 ), P( p, Math.min( walk( p ) - 0.14, yp + 0.4 ), z + o * 0.08 ), N( 0, 0, o ), hex, 0.72 );
			solid.quad( P( p, yp + 0.05, z - 0.08 ), P( q, yq + 0.05, z - 0.08 ), P( q, yq + 0.05, z + 0.08 ), P( p, yp + 0.05, z + 0.08 ), [ 0, - 1, 0 ], hex, 0.6 );

		}

	}
	// The stone each end of the arch stands on, out to where the walk meets the ground.
	for ( const end of [ - 1, 1 ] ) {

		const s0 = arch + 0.05, n = Math.max( 2, Math.ceil( ( half - s0 ) / 1.6 ) ), Z = W + ( iron ? 0.08 : 0.12 );
		const foot = floor ?? Math.min( ...[ arch, ( arch + half ) / 2, half ].flatMap( s => [ - W, W ].map( z => ground( at[ 0 ] + dir[ 0 ] * s * end + dir[ 1 ] * z, at[ 1 ] + dir[ 1 ] * s * end - dir[ 0 ] * z ) ) ) ) - 1;
		solid.quad( P( end * s0, foot, - Z ), P( end * s0, foot, Z ), P( end * s0, walk( end * s0 ) - 0.12, Z ), P( end * s0, walk( end * s0 ) - 0.12, - Z ), N( - end, 0, 0 ), STONE, 0.85 );
		for ( let i = 0; i < n; i ++ ) {

			const p = end * ( s0 + ( half - s0 ) * i / n ), q = end * ( s0 + ( half - s0 ) * ( i + 1 ) / n );
			// (In courses, each a shade of its own.)
			for ( const z of [ - 1, 1 ] ) for ( let y = foot, j = 0; j < 14; j ++, y += 0.45 ) {

				const tp = Math.min( y + 0.45, walk( p ) + 0.03 ), tq = Math.min( y + 0.45, walk( q ) + 0.03 );
				if ( tp <= y && tq <= y ) break;
				solid.quad( P( p, Math.min( y, tp ), z * Z ), P( q, Math.min( y, tq ), z * Z ), P( q, tq, z * Z ), P( p, tp, z * Z ), N( 0, 0, z ), STONE, 0.86 + ( ( i * 3 + j * 5 ) % 7 ) * 0.035 );

			}

		}

	}

}
