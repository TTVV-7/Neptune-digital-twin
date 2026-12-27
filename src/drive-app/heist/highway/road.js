import { hash } from './chance.js';
import { DAY, PAT, PROPS, roofColour, roofsAt } from '../look.js';
import { Tris } from '../tris.js';

// Highway Heist's road: which way it bends, where its lanes are, and its ground and scenery, a hundred metres
// at a time, in the shape render.js draws Hometown Heist's town in. North (y) is the way to go, and a place
// on the road is ( off, y ): off is metres right of the road's middle. No three.js here.

export const LANE = 3.7, LONG = 100;
const SHOULDER = 2.2, FAR = 125;
const rgb = hex => [ hex >> 16, hex >> 8 & 255, hex & 255 ];
const LANDS = {
	desert: { ground: rgb( 0xf0c98a ), pat: PAT.sand, verge: 5, soft: rgb( 0xe6b974 ) },
	sea: { ground: DAY.water, pat: PAT.water, verge: 0 },
	forest: { ground: rgb( 0x7fb057 ), pat: PAT.grass, verge: 4, soft: rgb( 0xa9b86a ) },
	farm: { ground: rgb( 0xa9c765 ), pat: PAT.grass, verge: 6, soft: rgb( 0xc3cf78 ) },
	city: { ground: rgb( 0xe6c9a0 ), pat: PAT.walk, verge: 0 },
	snow: { ground: rgb( 0xf1f3f6 ), pat: PAT.sand, verge: 5, soft: rgb( 0xdbe3ec ) },
};
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * ( 3 - 2 * t );

export function createRoad( job, seed = 1 ) {

	const land = LANDS[ job.land ], side = job.left ? - 1 : 1, mid = job.split ? 1.2 : 0.2;	// (No room to sit between the barrier and the first lane.)
	const mine = mid + job.lanes * LANE, theirs = job.oncoming ? mid + job.oncoming * LANE : 0;
	const p = hash( `${ job.day ?? job.id }bend` ) % 628 / 100, q = hash( `${ job.day ?? job.id }wiggle` ) % 628 / 100;
	const swing = y => 0.62 * Math.sin( y / 230 + p ) + 0.38 * Math.sin( y / 97 + q );
	const start = swing( 0 );
	// Where the road's middle is at y, and which way it's heading there (as a slope).
	const xAt = y => job.bends * ( swing( y ) - start ) * ease( y / 260 );
	const slopeAt = y => ( xAt( y + 0.5 ) - xAt( y - 0.5 ) );
	// How far over you can go, from the middle, towards your own side: to the barrier or the fence.
	const lo = job.split ? 0.45 : - ( theirs + SHOULDER + land.verge ), hi = mine + SHOULDER + land.verge;
	const road = {
		job, side, mid, mine, theirs, xAt, slopeAt, long: job.long, verge: land.verge,
		lanes: Array.from( { length: job.lanes }, ( _, i ) => side * ( mid + ( i + 0.5 ) * LANE ) ),
		coming: Array.from( { length: job.oncoming }, ( _, i ) => - side * ( mid + ( i + 0.5 ) * LANE ) ),
		left: side > 0 ? lo : - hi, right: side > 0 ? hi : - lo,
		// Off the tarmac, in the dirt.
		soft: off => { const o = off * side; return o > mine + SHOULDER + 0.3 || o < ( job.split ? - 99 : - ( theirs + SHOULDER + 0.3 ) ); },
		// On the shoulder's rumble strip, or past it: no place to drive all day (run.js shakes the haul out).
		rough: off => { const o = off * side; return o > mine + 0.25 || ! job.split && o < - ( theirs + 0.25 ); },
		// In the lanes that come the other way, with nothing between.
		wrongWay: off => ! job.split && off * side < - 0.9 && off * side > - theirs - 1,
		chunk,
	};
	return road;

	// --- a hundred metres of it, n from the start ---

	function chunk( n ) {

		const y0 = n * LONG, T = new Tris(), W = new Tris(), O = new Tris(), S = new Tris(), trees = [], props = [], lamps = [];
		let turn = hash( `${ job.id }/${ seed }/${ n }` );
		const rand = ( a = 0, b = 1 ) => { turn = Math.imul( turn ^ turn >>> 15, 0x2c1b3c6d ) + 0x9e3779b9 | 0; const t = Math.imul( turn ^ turn >>> 13, 0x5bd1e995 ); return a + ( ( t ^ t >>> 16 ) >>> 0 ) / 4294967296 * ( b - a ); };
		const STEP = 5;
		// A band along the road, from off a to off b.
		const band = ( to, a, b, z, col, pat, from = y0, until = y0 + LONG ) => { for ( let y = from; y < until - 0.01; y += STEP ) { const e = Math.min( until, y + STEP ), x = xAt( y ), v = xAt( e ); to.quad( [ x + a, y ], [ x + b, y ], [ v + b, e ], [ v + a, e ], z, col, pat ); } };
		// (Flat land in one piece; it doesn't have to bend with the road.)
		const cx = xAt( y0 + LONG / 2 );
		T.quad( [ cx - 260, y0 ], [ cx + 260, y0 ], [ cx + 260, y0 + LONG ], [ cx - 260, y0 + LONG ], 0, land.ground, land.pat );
		const out = [ - ( side > 0 ? theirs : mine ) - SHOULDER, ( side > 0 ? mine : theirs ) + SHOULDER ];
		if ( ! job.oncoming ) out[ side > 0 ? 0 : 1 ] = - side * 0.6;
		if ( land.verge ) band( T, out[ 0 ] - land.verge, out[ 1 ] + land.verge, 0.06, land.soft, PAT.farm );
		if ( job.land === 'sea' ) { band( T, out[ 0 ] - 3, out[ 1 ] + 3, 0.05, DAY.shore, PAT.plain ); band( S, out[ 0 ] + 2, out[ 1 ] + 6, 0.07, DAY.ink, 0 ); band( T, out[ 0 ] - 1.2, out[ 1 ] + 1.2, 0.09, DAY.walk, PAT.walk ); }
		if ( job.land === 'city' ) band( T, out[ 0 ] - 5, out[ 1 ] + 5, 0.06, DAY.walk, PAT.walk );
		band( T, out[ 0 ] - 0.3, out[ 1 ] + 0.3, 0.12, DAY.kerb, PAT.plain );
		band( T, out[ 0 ], out[ 1 ], 0.13, DAY.road, PAT.road );
		// The paint: solid at the edges, dashes between lanes, double yellow down the middle of a two-way road.
		const solid = ( off, col = DAY.lane ) => band( T, off - 0.09, off + 0.09, 0.15, col, PAT.plain ), sun = rgb( 0xffc629 );
		solid( out[ 0 ] + SHOULDER - 0.1 ); solid( out[ 1 ] - SHOULDER + 0.1 );
		if ( job.split ) { if ( job.oncoming ) solid( - side * mid, sun ); solid( side * mid, sun ); } else { solid( - 0.2, sun ); solid( 0.2, sun ); }
		for ( const s of [ side, - side ] ) for ( let i = 1; i < ( s === side ? job.lanes : job.oncoming ); i ++ ) for ( let y = Math.ceil( y0 / 9 ) * 9; y < y0 + LONG; y += 9 ) { const x = s * ( mid + i * LANE ); T.quad( [ xAt( y ) + x - 0.11, y ], [ xAt( y ) + x + 0.11, y ], [ xAt( y + 3 ) + x + 0.11, y + 3 ], [ xAt( y + 3 ) + x - 0.11, y + 3 ], 0.15, DAY.lane, PAT.plain ); }

		// The rumble strip, along the inside of the shoulder.
		for ( const o of [ side * ( mine + 0.62 ), ...( job.oncoming ? [ - side * ( theirs + 0.62 ) ] : [] ) ] ) for ( let y = y0, k = 0; y < y0 + LONG; y += 1.6, k ++ ) { const x = xAt( y ) + o; T.quad( [ x - 0.34, y ], [ x + 0.34, y ], [ x + 0.34, y + 0.55 ], [ x - 0.34, y + 0.55 ], 0.148, k % 2 ? DAY.lane : rgb( 0xe8603c ), PAT.plain ); }

		// Low walls: down the middle, or along the edge where there's nothing past it.
		const wall = ( off, half = 0.3, top = rgb( 0xe9ddc8 ) ) => { band( S, off, off + half + 0.8, 0.16, DAY.ink, 0 ); band( W, off - half - 0.09, off + half + 0.09, 0.9, DAY.ink, PAT.plain ); band( W, off - half, off + half, 0.95, top, PAT.plain ); };
		if ( job.split ) wall( 0 );
		if ( ! land.verge ) for ( const o of out ) wall( o * 1 + Math.sign( o ) * 0.45, 0.25 );
		else for ( const o of [ out[ 0 ] - land.verge - 0.5, out[ 1 ] + land.verge + 0.5 ] ) { band( W, o - 0.1, o + 0.1, 0.8, job.land === 'snow' ? rgb( 0x8a6a55 ) : rgb( 0xa9835c ), PAT.plain ); for ( let y = y0 + 2; y < y0 + LONG; y += 5 ) { const x = xAt( y ) + o; W.quad( [ x - 0.22, y - 0.22 ], [ x + 0.22, y - 0.22 ], [ x + 0.22, y + 0.22 ], [ x - 0.22, y + 0.22 ], 0.95, DAY.ink, PAT.plain ); } }

		// --- what's beside it ---

		const clear = land.verge + ( job.land === 'city' ? 6 : 2.5 );
		// Somewhere past the fence on side s (-1 or 1), `near` to `far` metres out.
		const spot = ( s, near, far, y = rand( y0, y0 + LONG ) ) => [ xAt( y ) + ( s < 0 ? out[ 0 ] : out[ 1 ] ) + s * ( clear + rand( near, far ) ), y ];
		const taken = [];
		const room = ( x, y, r ) => { if ( taken.some( ( [ a, b, c ] ) => Math.hypot( a - x, b - y ) < c + r ) ) return false; taken.push( [ x, y, r ] ); return true; };
		const plant = ( x, y, r, kind ) => trees.push( x, y, r, kind );
		const scatter = ( n, near, far, r, kinds ) => { for ( let i = 0; i < n; i ++ ) { const [ x, y ] = spot( rand() < 0.5 ? - 1 : 1, near, far ), big = rand( ...r ); if ( ! taken.some( ( [ a, b, c ] ) => Math.hypot( a - x, b - y ) < c + big * 0.6 ) ) plant( x, y, big, kinds[ Math.floor( rand( 0, kinds.length ) ) ] ); } };
		const block = ( x, y, w, l, turn, high, col, { pitched = false } = {} ) => {

			const c = Math.cos( turn ), s = Math.sin( turn ), at = ( u, v ) => [ x + u * c - v * s, y + u * s + v * c ], ring = [ at( - w, - l ), at( w, - l ), at( w, l ), at( - w, l ) ], pale = [ col[ 0 ] * 0.35 + 158, col[ 1 ] * 0.35 + 140, col[ 2 ] * 0.35 + 118 ], f = Math.min( high, 30 ) * 0.42;
			ring.forEach( ( a, k ) => {

				const b = ring[ ( k + 1 ) % 4 ], dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], long = Math.hypot( dx, dy ), lit = 0.74 + 0.26 * ( dy / long * - 0.7 - dx / long * 0.7 );
				for ( const [ e, z, u, v ] of [ [ a, 0.14, 0, 0 ], [ b, 0.14, long, 0 ], [ b, high, long, high ], [ a, 0.14, 0, 0 ], [ b, high, long, high ], [ a, high, 0, high ] ] ) W.at( e[ 0 ], e[ 1 ], z, pale, high < 5 ? PAT.plain : PAT.wall, u, v, lit );
				W.ribbon( [ a, b ], 0.2, high + 0.03, DAY.ink, PAT.plain, false );
				S.quad( a, b, [ b[ 0 ] + f, b[ 1 ] - f ], [ a[ 0 ] + f, a[ 1 ] - f ], 0.16, DAY.ink, 0 );

			} );
			S.quad( ...ring.map( ( [ a, b ] ) => [ a + f, b - f ] ), 0.16, DAY.ink, 0 );
			if ( pitched ) { W.poly( [ [ at( - w, - l ), at( 0, - l ), at( 0, l ), at( - w, l ) ] ], high, col, PAT.tiles, - s, c, 1.05 ); W.poly( [ [ at( 0, - l ), at( w, - l ), at( w, l ), at( 0, l ) ] ], high, col, PAT.tiles, - s, c, 0.8 ); W.ribbon( [ at( 0, - l ), at( 0, l ) ], 0.16, high + 0.04, DAY.ink, PAT.plain, false ); return; }
			W.poly( [ ring ], high, col, PAT.flat, c, s );
			for ( let i = 0; i < Math.min( 4, w * l / 30 ); i ++ ) { const u = rand( - w + 2.4, w - 2.4 ), v = rand( - l + 2.4, l - 2.4 ), a = rand( 0.9, 1.8 ), b = rand( 0.9, 1.6 ), box = [ at( u - a, v - b ), at( u + a, v - b ), at( u + a, v + b ), at( u - a, v + b ) ]; W.quad( ...box.map( ( [ p, q ] ) => [ p + 0.9, q - 0.9 ] ), high + 0.05, col.map( k => k * 0.62 ), PAT.plain ); W.quad( ...box, high + 0.08, rand() < 0.6 ? [ 238, 226, 204 ] : [ 74, 163, 181 ], PAT.plain ); box.forEach( ( p, k ) => W.ribbon( [ p, box[ ( k + 1 ) % 4 ] ], 0.13, high + 0.1, DAY.ink, PAT.plain, false ) ); }

		};
		const lumpy = ( x, y, r, col, shade, high, tiers = 3 ) => { let of = 1; for ( let t = 0; t < tiers; t ++ ) { const ring = [], z = 0.1 + high * t / tiers, tilt = rand( 0, 6 ); for ( let i = 0; i < 11; i ++ ) { const a = i / 11 * Math.PI * 2, d = r * of * ( 0.82 + 0.18 * Math.sin( a * 3 + tilt ) ); ring.push( [ x + Math.cos( a ) * d, y + Math.sin( a ) * d * 0.9 ] ); } if ( ! t ) S.poly( [ ring.map( ( [ p, q ] ) => [ p + high * 0.5, q - high * 0.5 ] ) ], 0.16, DAY.ink, 0 ); W.poly( [ ring ], z + 0.1, t % 2 ? shade : col, PAT.sand ); ring.forEach( ( p, k ) => W.ribbon( [ p, ring[ ( k + 1 ) % 11 ] ], 0.2, z + 0.12, DAY.ink, PAT.plain, false ) ); of *= 0.66; } };

		if ( job.land === 'desert' ) {

			for ( const s of [ - 1, 1 ] ) if ( rand() < 0.55 ) { const r = rand( 9, 20 ), [ x, y ] = spot( s, r + 5, 75, rand( y0 + 20, y0 + 80 ) ); if ( room( x, y, r ) ) lumpy( x, y, r, rgb( 0xd98a58 ), rgb( 0xc4703f ), r * 0.55 ); }
			if ( rand() < 0.3 ) { const s = rand() < 0.5 ? - 1 : 1, [ x, y ] = spot( s, 9, 12, y0 + 50 ); if ( room( x, y, 14 ) ) { T.quad( [ x - 15, y - 14 ], [ x + 15, y - 14 ], [ x + 15, y + 14 ], [ x - 15, y + 14 ], 0.07, DAY.plaza, PAT.walk ); block( x + s * 5, y, 5, 8, 0, 5.5, rgb( [ 0xe8603c, 0x2ea7b3, 0xe9b44c ][ n % 3 ] ) ); } }
			scatter( 17, 0, 95, [ 0.9, 2 ], [ 12, 12, 16, 16, 12 ] );

		} else if ( job.land === 'sea' ) {

			for ( const s of [ - 1, 1 ] ) if ( rand() < 0.5 ) { const r = rand( 8, 20 ), [ x, y ] = spot( s, r + 4, 80, rand( y0 + 22, y0 + 78 ) ); if ( ! room( x, y, r ) ) continue; T.ribbon( [ [ x, y ] ], r + 2.5, 0.06, DAY.shore, PAT.plain ); T.ribbon( [ [ x, y ] ], r, 0.065, DAY.sand, PAT.sand ); T.ribbon( [ [ x, y ] ], r * 0.62, 0.07, DAY.grass, PAT.grass ); for ( let i = 0; i < r * 0.6; i ++ ) plant( x + rand( - r, r ) * 0.6, y + rand( - r, r ) * 0.6, rand( 1.8, 3 ), 10 ); if ( r > 13 && rand() < 0.6 ) block( x, y, 3, 4, rand( 0, 3 ), 4.5, rgb( 0xe57a8a ), { pitched: true } ); }
			scatter( 3, 4, 95, [ 2.6, 4.6 ], [ 15 ] );

		} else if ( job.land === 'forest' ) {

			// The sea down one side, the mountain up the other.
			const shore = y => 20 + 8 * Math.sin( y / 41 ) + 5 * Math.sin( y / 17 );
			for ( let y = y0; y < y0 + LONG; y += 5 ) { const a = [ xAt( y ) + out[ 0 ] - shore( y ), y ], b = [ xAt( y + 5 ) + out[ 0 ] - shore( y + 5 ), y + 5 ], far = p => [ p[ 0 ] - 230, p[ 1 ] ]; T.quad( far( a ), a, b, far( b ), 0.05, DAY.water, PAT.water ); T.ribbon( [ a, b ], 1.4, 0.07, DAY.shore, PAT.plain ); T.ribbon( [ a, b ], 0.3, 0.075, DAY.ink, PAT.plain, false ); }
			for ( let i = 0; i < 44; i ++ ) { const [ x, y ] = spot( 1, 0, 90 ); if ( i < 3 ) { const r = rand( 5, 9 ); if ( room( x + r, y, r ) ) lumpy( x + r + 4, y, r, rgb( 0xa59fb8 ), rgb( 0x8a849f ), r * 0.6 ); } else plant( x, y, rand( 1.9, 3.6 ), 11 ); }
			for ( let i = 0; i < 9; i ++ ) { const [ x, y ] = spot( - 1, 0, 1 ), w = shore( y ) - clear - 3; plant( x - rand( 0, Math.max( 1, w ) ), y, rand( 1.6, 2.8 ), rand() < 0.8 ? 11 : 18 ); }
			if ( rand() < 0.6 ) { const [ x, y ] = spot( - 1, 30, 80 ); plant( x, y, rand( 2.6, 4 ), 15 ); }

		} else if ( job.land === 'farm' ) {

			const crops = [ rgb( 0xa48ad0 ), rgb( 0xe9c25a ), rgb( 0x7fb657 ), rgb( 0xa48ad0 ), rgb( 0xd98a58 ) ];
			for ( const s of [ - 1, 1 ] ) for ( const [ a, b ] of [ [ 0, 48 ], [ 48, 100 ] ] ) {

				const from = ( s < 0 ? out[ 0 ] : out[ 1 ] ) + s * ( clear + 2 ), x = cx + from + s * 9, col = crops[ Math.floor( rand( 0, 5 ) ) ];
				if ( rand() < 0.22 ) { const h = x + s * 16, y = y0 + a + 24; block( h, y, 5, 8, rand( - 0.3, 0.3 ), 7, rgb( 0xe8603c ), { pitched: true } ); block( h + s * 15, y + 6, 4, 5, 0.2, 5, rgb( 0xc9472f ), { pitched: true } ); taken.push( [ h, y, 11 ], [ h + s * 15, y + 6, 8 ] ); for ( let i = 0; i < 7; i ++ ) plant( h - s * 11, y - 17 + i * 5.5, 1.5, 14 ); continue; }
				const box = [ [ x, y0 + a + 3 ], [ x + s * 86, y0 + a + 3 ], [ x + s * 86, y0 + b - 2 ], [ x, y0 + b - 2 ] ];
				T.quad( ...box, 0.05, col.map( v => v * 0.8 ), PAT.farm );
				for ( let y = y0 + a + 5; y < y0 + b - 3; y += 3 ) T.quad( [ x + s, y - 0.8 ], [ x + s * 85, y - 0.8 ], [ x + s * 85, y + 0.8 ], [ x + s, y + 0.8 ], 0.06, col, PAT.sand );
				taken.push( [ x + s * 43, y0 + ( a + b ) / 2, 45 ] );

			}
			for ( let i = 0; i < 8; i ++ ) { const [ x, y ] = spot( i % 2 ? - 1 : 1, 0, 2, y0 + 6 + i * 12 ); plant( x, y, rand( 1.7, 2.3 ), 14 ); }

		} else if ( job.land === 'snow' ) {

			scatter( 46, 0, 95, [ 1.8, 3.5 ], [ 13, 13, 13, 13, 17 ] );
			for ( const s of [ - 1, 1 ] ) { if ( rand() < 0.45 ) { const [ x, y ] = spot( s, 8, 34, rand( y0 + 12, y0 + 88 ) ); block( x, y, 4.5, 6, rand( - 0.5, 0.5 ), 6.5, rand() < 0.5 ? rgb( 0xf7f9fc ) : rgb( 0xb7553f ), { pitched: true } ); } if ( rand() < 0.4 ) { const r = rand( 9, 16 ), [ x, y ] = spot( s, 45, 85, rand( y0 + 20, y0 + 80 ) ); lumpy( x, y, r, rgb( 0xffffff ), rgb( 0xc3cede ), r * 0.6 ); } }

		} else {

			const roofs = roofsAt( 36, 139 );
			for ( const s of [ - 1, 1 ] ) for ( let row = 0; row < 3; row ++ ) for ( let y = y0 + 1; y < y0 + LONG - 14; ) {

				const l = rand( 8, 17 ), w = rand( 8, 13 ), high = row ? rand( 8, 40 ) : rand( 7, 22 ), h = Math.floor( rand( 0, 1e6 ) ), l2 = Math.min( l, ( y0 + LONG - y ) / 2 - 1.5 );
				if ( l2 < 5 ) break;
				const x = xAt( y + l2 ) + ( s < 0 ? out[ 0 ] : out[ 1 ] ) + s * ( clear + 4 + w + row * 31 );
				if ( rand() < 0.88 ) block( x, y + l2, w, l2, 0, high, roofColour( roofs, h, high ) ); else { T.quad( [ x - w, y ], [ x + w, y ], [ x + w, y + l2 * 2 ], [ x - w, y + l2 * 2 ], 0.07, DAY.grass, PAT.grass ); for ( let i = 0; i < 5; i ++ ) plant( x + rand( - w, w ) * 0.7, y + l2 + rand( - l2, l2 ) * 0.7, rand( 1.7, 2.8 ), Math.floor( rand( 0, 5 ) ) ); }
				y += l2 * 2 + rand( 3, 7 );

			}
			for ( let y = y0 + 9; y < y0 + LONG; y += 14 ) for ( const s of [ - 1, 1 ] ) if ( rand() < 0.6 ) plant( xAt( y ) + ( s < 0 ? out[ 0 ] : out[ 1 ] ) + s * 3.4, y, 1.7, Math.floor( rand( 0, 5 ) ) );

		}

		// Lamps, and a road over the top now and then, see-through so nothing hides under it.
		for ( let y = Math.ceil( y0 / 42 ) * 42; y < y0 + LONG; y += 42 ) for ( const s of [ - 1, 1 ] ) { const x = xAt( y ) + ( s < 0 ? out[ 0 ] : out[ 1 ] ) + s * ( land.verge ? land.verge + 1.3 : 1.6 ); props.push( PROPS.indexOf( 'lamp' ), x, y, s > 0 ? Math.PI : 0 ); lamps.push( [ x - s * 1.5, y ] ); }
		if ( n > 2 && n % 7 === 4 && job.land !== 'sea' && y0 < job.long - 300 ) {

			const y = y0 + 50, tilt = rand( - 9, 9 ), a = [ cx - FAR * 1.6, y - tilt ], b = [ cx + FAR * 1.6, y + tilt ];
			S.quad( [ a[ 0 ], a[ 1 ] - 8 ], [ b[ 0 ], b[ 1 ] - 8 ], [ b[ 0 ], b[ 1 ] + 3 ], [ a[ 0 ], a[ 1 ] + 3 ], 0.17, DAY.ink, 0 );
			O.ribbon( [ a, b ], 5.6, 7, DAY.ink, PAT.plain, false ); O.ribbon( [ a, b ], 5.3, 7.05, DAY.walk, PAT.plain, false ); O.ribbon( [ a, b ], 4.2, 7.1, DAY.road, PAT.road, false );
			for ( let t = 0.02; t < 1; t += 0.03 ) { const x = a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, v = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t; O.quad( [ x, v - 0.12 ], [ x + 3, v - 0.12 ], [ x + 3, v + 0.12 ], [ x, v + 0.12 ], 7.15, DAY.lane, PAT.plain ); }

		}

		// The two ends: a chequered line, and the lock-up you're heading for.
		if ( job.long >= y0 && job.long < y0 + LONG ) for ( let k = 0; k < 2; k ++ ) for ( let o = out[ 0 ], i = 0; o < out[ 1 ]; o += 1.5, i ++ ) { const y = job.long + k * 1.5, x = xAt( y ); T.quad( [ x + o, y ], [ x + Math.min( o + 1.5, out[ 1 ] ), y ], [ x + Math.min( o + 1.5, out[ 1 ] ), y + 1.5 ], [ x + o, y + 1.5 ], 0.155, ( i + k ) % 2 ? DAY.ink : DAY.lane, PAT.plain ); }

		return { n, y: y0, ground: T.done(), walls: W.done(), open: O.done(), shade: S.done().pos, trees: new Float32Array( trees ), props: new Float32Array( props ), lamps };

	}

}
