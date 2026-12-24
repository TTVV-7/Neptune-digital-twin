// The Bayonne Bridge, from Staten Island over the Kill Van Kull to New Jersey: one arch of crossed steel half a kilometre long, whose
// foot is at the water and whose road goes up through it, hung from it in the middle and standing on it at the ends; a tower of lattice
// at each end of that on a block of concrete, and tall concrete piers beyond. Its road as it's been since it was lifted for bigger
// ships (2017). Measures (m) are from its published ones and from photos (docs/world-drive.md).
import { GLOW, GRIT, finish, slab } from './bridge-frame.js';
import { lay } from './icon-art.js';
import { Parts, barred, bars, railing } from './bridge-parts.js';

const STEEL = 0x93a1a8, SHADE = 0x7d8b93, DARK = 0x474d52, CONCRETE = 0xb5b0a4;
// How far out its two trusses are, where they stand (over the water), how many panels long, and its walk's middle: outside the eastern one.
const S = 11.4, PIN = 9, PANELS = 40;
export const WALK = - 14.1;

export function bayonne( b ) {

	const { parts, road, t0, t1 } = b, mid = ( t0 + t1 ) / 2, half = ( t1 - t0 ) / 2, out = d => Math.abs( d - mid ) / half;
	const low = d => PIN + ( 87 - PIN ) * ( 1 - out( d ) ** 2 ), high = d => low( d ) + 11.2 + 14 * out( d ) ** 4;
	// (Nothing across it where the cars go through.)
	const clear = ( y, d ) => y > road( d ) + 6.6 || y < road( d ) - 3;
	const across = ( d, y, w, t ) => clear( y, d ) && parts.box( d - w / 2, d + w / 2, y - t / 2, y + t / 2, - S, S, SHADE );
	const upright = ( d, s ) => {

		parts.beam( [ d, low( d ), s ], [ d, high( d ), s ], 0.85, 0.75, SHADE );
		const y = road( d );
		if ( high( d ) < y - 3 ) parts.beam( [ d, high( d ), s ], [ d, y - 2.6, s ], 0.95, 0.85, STEEL );
		if ( low( d ) > y + 1 ) {

			parts.box( d - 0.35, d + 0.35, y - 1, y + 2.4, s - 0.4, s + 0.4, DARK );
			for ( const e of [ - 0.28, 0.28 ] ) if ( low( d ) > y + 2.4 ) b.ropes.push( [ [ d + e, y + 2.4, s ], [ d + e, low( d ), s ] ] );

		}

	};
	for ( const [ a, c, i ] of b.panels( ( t1 - t0 ) / PANELS, t0, t1 ) ) {

		const [ p, q ] = i < PANELS / 2 ? [ a, c ] : [ c, a ];
		for ( const s of [ - S, S ] ) {

			parts.beam( [ a, low( a ), s ], [ c, low( c ), s ], 1.5, 1.5, STEEL );
			parts.beam( [ a, high( a ), s ], [ c, high( c ), s ], 1.3, 1.35, STEEL );
			upright( a, s );
			if ( i === PANELS - 1 ) upright( c, s );
			// (Down toward the middle, and a cross in the panel just short of it.)
			parts.beam( [ p, high( p ), s ], [ q, low( q ), s ], 0.8, 0.7, STEEL );
			if ( i === PANELS / 2 - 1 ) parts.beam( [ q, high( q ), s ], [ p, low( p ), s ], 0.8, 0.7, STEEL );
			// (A rail along its top, for who paints it.)
			if ( high( a ) > road( a ) + 4 ) parts.beam( [ a, high( a ) + 1.7, s ], [ c, high( c ) + 1.7, s ], 0.08, 0.08, SHADE );

		}

		// From one truss to the other: a strut at each upright, top and bottom, and crosses between them.
		for ( const line of [ low, high ] ) {

			across( a, line( a ), 0.8, 1 );
			if ( clear( line( a ), a ) && clear( line( c ), c ) ) { parts.beam( [ a, line( a ), - S ], [ c, line( c ), S ], 0.55, 0.5, SHADE ); parts.beam( [ a, line( a ), S ], [ c, line( c ), - S ], 0.55, 0.5, SHADE ); }

		}

		// (And in the frame of every other pair of uprights, under the road.)
		if ( high( a ) < road( a ) - 3 && ! ( i % 2 ) ) { parts.beam( [ a, low( a ), - S ], [ a, high( a ), S ], 0.6, 0.5, SHADE ); parts.beam( [ a, low( a ), S ], [ a, high( a ), - S ], 0.6, 0.5, SHADE ); }

	}

	for ( const end of [ t0, t1 ] ) if ( b.here( end ) ) foot( b, end, end === t0 ? - 1 : 1 );
	// Its floor over the arch: dark beams across and along, a deep one down each side.
	for ( const [ a, c ] of b.panels( 6.3, t0 - 24, t1 + 24 ) ) {

		const y0 = road( a ), y1 = road( c );
		parts.box( a - 0.22, a + 0.22, y0 - 2.5, y0 - 0.5, WALK - 1.6, S + 1.3, DARK );
		for ( const s of [ - 12.6, - 7.6, - 2.6, 2.6, 7.6, 12.6 ] ) parts.beam( [ a, y0 - 1.5, s ], [ c, y1 - 1.5, s ], 0.35, Math.abs( s ) > 12 ? 2 : 1.4, DARK );

	}

	slab( b, road, WALK - 1.7, 12.9 );
	// Past that: a deep box of concrete under each road, on pairs of tall piers.
	for ( const [ from, to ] of [ [ 0, t0 - 24 ], [ t1 + 24, b.length ] ] ) {

		for ( const [ a, c ] of b.panels( 12, from, to ) ) for ( const s of [ - 7.6, 6.2 ] ) {

			const y0 = road( a ) - 0.5, y1 = road( c ) - 0.5;
			for ( const e of [ - 1, 1 ] ) parts.quad( [ a, y0, s + e * 5.4 ], [ c, y1, s + e * 5.4 ], [ c, y1 - 3.4, s + e * 3 ], [ a, y0 - 3.4, s + e * 3 ], [ 0, - 0.5, e ], CONCRETE );
			parts.quad( [ a, y0 - 3.4, s - 3 ], [ c, y1 - 3.4, s - 3 ], [ c, y1 - 3.4, s + 3 ], [ a, y0 - 3.4, s + 3 ], [ 0, - 1, 0 ], CONCRETE );

		}

		const n = Math.max( 1, Math.round( ( to - from ) / 66 ) );
		for ( let k = 0; k <= n; k ++ ) {

			const d = from + ( to - from ) * k / n, near = Math.min( Math.abs( d - t0 ), Math.abs( d - t1 ) );
			if ( near < 40 || ! b.here( d ) ) continue;
			for ( const s of [ - 7.6, 6.2 ] ) {

				const y = road( d ) - 3.9, base = b.ground( d, s ) - 2;
				if ( y - base < 4 ) continue;
				parts.upright( [ [ - 1.7, - 2.1 ], [ - 1.1, - 2.7 ], [ 1.1, - 2.7 ], [ 1.7, - 2.1 ], [ 1.7, 2.1 ], [ 1.1, 2.7 ], [ - 1.1, 2.7 ], [ - 1.7, 2.1 ] ].map( ( [ e, o ] ) => [ d + e, s + o ] ), base, y - 2.4, CONCRETE, false );
				parts.box( d - 2, d + 2, y - 2.4, y, s - 3.4, s + 3.4, CONCRETE );
				parts.box( d - 3.2, d + 3.2, base, b.ground( d, s ) + 0.9, s - 4.2, s + 4.2, CONCRETE, { under: false } );

			}

		}

	}

	// Low walls either side of each road, the lamps, and the fences.
	const beads = new Parts( b.place );
	for ( const [ s, w ] of [ [ 0, 0.24 ], [ - 10.35, 0.2 ], [ 10.35, 0.2 ] ] ) for ( const [ a, c ] of b.panels( 16 ) ) {

		const y0 = road( a ), y1 = road( c );
		parts.quad( [ a, y0 + 0.9, s - w ], [ c, y1 + 0.9, s - w ], [ c, y1 + 0.9, s + w ], [ a, y0 + 0.9, s + w ], [ 0, 1, 0 ], CONCRETE );
		for ( const e of [ - 1, 1 ] ) parts.quad( [ a, y0, s + e * w ], [ c, y1, s + e * w ], [ c, y1 + 0.9, s + e * w ], [ a, y0 + 0.9, s + e * w ], [ 0, 0, e ], CONCRETE );

	}

	for ( let i = 0; i * 50.4 < b.length; i ++ ) for ( const side of [ - 1, 1 ] ) {

		const d = ( i + ( side > 0 ? 0.5 : 0 ) ) * 50.4 + 6.3, s = side * 12.7;
		if ( ! b.here( d ) ) continue;
		const y = road( d );
		parts.box( d - 0.1, d + 0.1, y, y + 8.8, s - 0.1, s + 0.1, SHADE );
		parts.beam( [ d, y + 8.7, s ], [ d, y + 9.3, s - side * 4.6 ], 0.12, 0.12, SHADE );
		beads.box( d - 0.18, d + 0.18, y + 9.14, y + 9.32, Math.min( s - side * 4, s - side * 5.1 ), Math.max( s - side * 4, s - side * 5.1 ), 0xffe9c4 );

	}

	b.group.add( railing( b.place, road, [ b.line( WALK - 1.6 ), b.line( - 12.4 ), b.line( 12.8 ) ], 1.9, barred( bars, SHADE ), 'bayonne-railing' ) );
	if ( beads.pieces.size ) b.group.add( ...beads.meshes( GLOW, 'bayonne-lamps' ) );
	finish( b, { rope: 0x8f9a9f } );

}

// Where the arch comes down: a tower of steel behind its last upright, crossed on every side, on a block of concrete at the water.
function foot( b, end, away ) {

	const { parts, road } = b, stone = new Parts( b.place ), DEEP = 23, far = end + away * DEEP, [ d0, d1 ] = [ end - away * 6, far + away * 5 ].sort( ( p, q ) => p - q );
	const base = Math.min( 0, ...[ d0, end, d1 ].flatMap( d => [ - 17, 17 ].map( s => b.ground( d, s ) ) ) ) - 6;
	stone.box( d0, d1, base, PIN - 1.6, - 17, 17, CONCRETE, { under: false } );
	stone.box( d0 - 0.4, d1 + 0.4, PIN - 1.6, PIN - 0.8, - 17.4, 17.4, CONCRETE );
	for ( const s of [ - S, S ] ) stone.box( end - 2.6, end + 2.6, PIN - 0.8, PIN + 0.4, s - 2.2, s + 2.2, CONCRETE );
	b.group.add( ...stone.meshes( lay( GRIT ), 'bayonne-blocks' ) );
	const legs = [ 0, 0.5, 1 ].map( t => end + away * DEEP * t ), LEVELS = 4, at = ( d, k ) => PIN - 1 + ( road( d ) - 2.6 - PIN + 1 ) * k / LEVELS;
	for ( const s of [ - S, S ] ) {

		for ( const d of legs ) parts.beam( [ d, PIN - 1, s ], [ d, road( d ) - 2.6, s ], 1, 0.95, STEEL );
		for ( let k = 0; k < LEVELS; k ++ ) for ( const [ p, q ] of [ [ legs[ 0 ], legs[ 1 ] ], [ legs[ 1 ], legs[ 2 ] ] ] ) {

			parts.beam( [ p, at( p, k ), s ], [ q, at( q, k + 1 ), s ], 0.5, 0.45, STEEL );
			parts.beam( [ p, at( p, k + 1 ), s ], [ q, at( q, k ), s ], 0.5, 0.45, STEEL );
			if ( k ) parts.beam( [ p, at( p, k ), s ], [ q, at( q, k ), s ], 0.5, 0.5, SHADE );

		}

	}

	for ( const d of legs ) for ( let k = 0; k < LEVELS; k ++ ) {

		if ( k ) parts.box( d - 0.3, d + 0.3, at( d, k ) - 0.35, at( d, k ) + 0.35, - S, S, SHADE );
		if ( d === legs[ 1 ] ) continue;
		// (Two crosses side by side, about a post in the middle.)
		for ( const s of [ - S, 0 ] ) { parts.beam( [ d, at( d, k ), s ], [ d, at( d, k + 1 ), s + S ], 0.5, 0.45, STEEL ); parts.beam( [ d, at( d, k + 1 ), s ], [ d, at( d, k ), s + S ], 0.5, 0.45, STEEL ); }

	}

	for ( const d of [ legs[ 0 ], legs[ 2 ] ] ) parts.beam( [ d, PIN - 1, 0 ], [ d, road( d ) - 2.6, 0 ], 0.8, 0.7, STEEL );
	for ( const d of legs ) parts.box( d - 0.9, d + 0.9, road( d ) - 4, road( d ) - 2.4, - S - 1.6, S + 1.6, STEEL );

}
