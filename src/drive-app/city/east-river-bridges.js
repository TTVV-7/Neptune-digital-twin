// The three hung bridges up the East River, in their own shapes over the roads own-bridges.js lays: the Triborough's two-legged towers,
// four slim posts and three bands of crossed steel between their legs, a stepped spire on each; the Whitestone's plain round arches
// and its thin deck in a silver fairing; the Throgs Neck's low ones over a deep truss. Measures (m) are from the map's outlines of
// their towers, their published lengths and heights, and photos (docs/world-drive.md).
import { GLOW, GRIT, anchorage, arched, cables, finish, hung, slab } from './bridge-frame.js';
import { Parts, barred, bars, railing, rails } from './bridge-parts.js';
import { roundLeg } from './own-bridges.js';

const CONCRETE = 0xb3ada0;

// What hangs its deck from its cables: every `gap` m a stanchion up from the deck at `s`, `tall` high, and a pair of ropes from its head;
// where the cable's lower than that, the stanchion stops at it. Lights along the cable, one to each.
function hangs( b, cable, sides, gap, { tall, wide, pair = 0, hex, clear = 9, lit = 1 } ) {

	const beads = new Parts( b.place );
	for ( const s of sides ) for ( const [ d, , i ] of b.panels( gap ) ) {

		if ( Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) ) < clear ) continue;
		const y = b.road( d ), high = cable( d ), head = Math.min( y + tall, high - 0.3 );
		if ( high < y + 0.9 ) continue;
		for ( const e of pair ? [ - pair, pair ] : [ 0 ] ) b.parts.box( d + e - wide / 2, d + e + wide / 2, y - 0.4, head, s - 0.3, s + 0.3, hex );
		if ( high > head + 0.6 ) for ( const e of [ - 0.28, 0.28 ] ) b.ropes.push( [ [ d + e, head, s ], [ d + e, high, s ] ] );
		if ( ! ( i % lit ) ) beads.box( d - 0.2, d + 0.2, high + 0.45, high + 0.85, s - 0.2, s + 0.2, 0xe9f3ff );

	}

	return beads;

}

// Lamps on posts along both sides, and a low wall of concrete either side of the road and down its middle.
function kerbs( b, half, lamps, hex ) {

	const wall = ( s, w, h ) => { for ( const [ a, c ] of b.panels( 16 ) ) {

		const y0 = b.road( a ), y1 = b.road( c );
		b.parts.quad( [ a, y0 + h, s - w ], [ c, y1 + h, s - w ], [ c, y1 + h, s + w ], [ a, y0 + h, s + w ], [ 0, 1, 0 ], CONCRETE );
		for ( const e of [ - 1, 1 ] ) b.parts.quad( [ a, y0, s + e * w ], [ c, y1, s + e * w ], [ c, y1 + h, s + e * w ], [ a, y0 + h, s + e * w ], [ 0, 0, e ], CONCRETE );

	} };
	wall( 0, 0.22, 0.85 );
	for ( const side of [ - 1, 1 ] ) wall( side * half, 0.2, 0.9 );
	for ( let i = 0; i * 48 < b.length; i ++ ) for ( const side of [ - 1, 1 ] ) {

		const d = ( i + ( side > 0 ? 0.5 : 0 ) ) * 48 + 10, s = side * ( half + 0.45 );
		if ( ! b.here( d ) || Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) ) < 10 ) continue;
		const y = b.road( d );
		b.parts.box( d - 0.1, d + 0.1, y, y + 8.8, s - 0.1, s + 0.1, hex );
		b.parts.beam( [ d, y + 8.7, s ], [ d, y + 9.3, s - side * 2.7 ], 0.12, 0.12, hex );
		lamps.box( d - 0.18, d + 0.18, y + 9.14, y + 9.32, Math.min( s - side * 2.2, s - side * 3.3 ), Math.max( s - side * 2.2, s - side * 3.3 ), 0xffe9c4 );

	}

}

// A tower's footing, and how high its top is: a block in the water or on the bank under each leg, joined.
function footing( b, d, half, long, high, hex = CONCRETE ) {

	const low = [ - half, 0, half ].flatMap( s => [ - long, long ].map( e => b.ground( d + e, s ) ) ), foot = Math.min( 0, ...low ) - 5, top = Math.max( high, Math.max( ...low ) + 1.4 );
	b.parts.box( d - long, d + long, foot, top - 0.9, - half, half, hex );
	b.parts.box( d - long + 0.5, d + long - 0.5, top - 0.9, top, - half + 0.5, half - 0.5, hex );
	return top;

}

// ---------------------------------------------------------------------------------------------------- Triborough

const SLATE = 0x7f9793, SLATESHADE = 0x6a817e;

function triborough( b ) {

	const { parts, road, t0, t1 } = b, S = 14.2, LOW = - 6.3, PANEL = 7.9;
	for ( const t of [ t0, t1 ] ) if ( b.here( t ) ) triboroughTower( b, t );
	const cable = hung( b, b.top - 9.2, road( ( t0 + t1 ) / 2 ) + 5.2, 1.6, 9 );
	cables( b, cable, [ - S, S ], 0.36, SLATE, { sides6: 8 } );
	const beads = hangs( b, cable, [ - S, S ], PANEL * 1.0, { tall: 4.4, wide: 0.75, hex: SLATE, clear: 5 } );
	slab( b, road, - 13.6, 13.6, { deep: 0.6 } );
	// Its trusses, a row of Vs between their chords with a short post down to the foot of each, and the floor beams between them.
	const n = Math.round( b.length / PANEL ), each = b.length / n;
	for ( const s of [ - S, S ] ) for ( const [ a, c ] of b.panels( each ) ) {

		const m = ( a + c ) / 2, y0 = road( a ) - 0.45, y1 = road( c ) - 0.45, ym = road( m ) + LOW;
		parts.beam( [ a, y0, s ], [ c, y1, s ], 0.8, 0.8, SLATE );
		parts.beam( [ a, road( a ) + LOW, s ], [ c, road( c ) + LOW, s ], 0.8, 0.75, SLATE );
		parts.beam( [ a, y0, s ], [ m, ym, s ], 0.62, 0.42, SLATE );
		parts.beam( [ c, y1, s ], [ m, ym, s ], 0.62, 0.42, SLATE );
		parts.beam( [ m, road( m ) - 0.6, s ], [ m, ym, s ], 0.34, 0.3, SLATESHADE );

	}

	for ( const [ a, c ] of b.panels( each ) ) {

		const y = road( a );
		parts.box( a - 0.22, a + 0.22, y - 2.3, y - 0.6, - S, S, SLATESHADE );
		parts.box( a - 0.18, a + 0.18, y + LOW - 0.3, y + LOW + 0.3, - S, S, SLATESHADE );
		for ( const s of [ - 9, - 3, 3, 9 ] ) parts.beam( [ a, y - 1.1, s ], [ c, road( c ) - 1.1, s ], 0.3, 0.8, SLATESHADE );

	}

	// A walk outside each truss, round the tower's leg, with a fence on both its sides.
	const out = d => roundLeg( d, b ), step = 4;
	for ( const side of [ - 1, 1 ] ) for ( const [ a, c ] of b.panels( step ) ) {

		const y0 = road( a ), y1 = road( c ), at = ( d, s ) => side * ( out( d ) + s );
		parts.quad( [ a, y0 + 0.02, at( a, - 1.25 ) ], [ c, y1 + 0.02, at( c, - 1.25 ) ], [ c, y1 + 0.02, at( c, 1.25 ) ], [ a, y0 + 0.02, at( a, 1.25 ) ], [ 0, 1, 0 ], 0x9a968d );
		parts.quad( [ a, y0 - 0.45, at( a, - 1.25 ) ], [ c, y1 - 0.45, at( c, - 1.25 ) ], [ c, y1 - 0.45, at( c, 1.25 ) ], [ a, y0 - 0.45, at( a, 1.25 ) ], [ 0, - 1, 0 ], SLATESHADE );
		parts.quad( [ a, y0 - 0.5, at( a, 1.27 ) ], [ c, y1 - 0.5, at( c, 1.27 ) ], [ c, y1 + 0.12, at( c, 1.27 ) ], [ a, y0 + 0.12, at( a, 1.27 ) ], [ 0, 0, side ], SLATE );
		parts.beam( [ a, y0 - 2, side * S ], [ a, y0 - 0.5, at( a, 1 ) ], 0.24, 0.24, SLATESHADE );

	}

	b.group.add( railing( b.place, road, [ - 1, 1 ].flatMap( side => [ - 1.2, 1.2 ].map( s => b.line( d => side * ( out( d ) + s ), road, { step } ) ) ), 1.9, barred( bars, SLATESHADE ), 'triborough-railing' ) );
	kerbs( b, 12.75, beads, SLATESHADE );
	b.group.add( ...beads.meshes( GLOW, 'triborough-lamps' ) );
	for ( const end of [ 0, 1 ] ) anchorage( b, end, 58, 19, CONCRETE, { over: 1.4, arches: 0 } );
	finish( b, { rope: 0x8b9c98 } );

}

// Two legs with bands of crossed steel between: one at the head, one over the road and one under it, an arch below each of the lower
// two; four slim posts from one to the next, tied across half way; and a spire in steps on each leg.
function triboroughTower( b, d ) {

	const { parts, road } = b, y = road( d ), top = b.top - 9, C = SLATE, D = SLATESHADE, IN = 12.1, OUT = 16.2;
	const from = footing( b, d, 19.5, 8, 7.5 ), span = top - from, deep = h => 3.4 - 0.9 * ( h - from ) / span, wide = h => 0.5 * Math.max( 0, 1 - ( h - from ) / 16 );
	const n = 8;
	for ( const side of [ - 1, 1 ] ) {

		for ( let i = 1; i <= n; i ++ ) {

			const h0 = from + span * ( i - 1 ) / n, h1 = from + span * i / n, a0 = deep( h0 ), a1 = deep( h1 ), o0 = side * ( OUT + wide( h0 ) ), o1 = side * ( OUT + wide( h1 ) ), i0 = side * ( IN - wide( h0 ) ), i1 = side * ( IN - wide( h1 ) );
			for ( const e of [ - 1, 1 ] ) {

				parts.quad( [ d + e * a0, h0, i0 ], [ d + e * a0, h0, o0 ], [ d + e * a1, h1, o1 ], [ d + e * a1, h1, i1 ], [ e, 0, 0 ], C );
				// (A rib up each edge of its faces, and a plate across where its lengths meet.)
				for ( const f of [ 0.06, 0.94 ] ) parts.beam( [ d + e * ( a0 + 0.1 ), h0, i0 + ( o0 - i0 ) * f ], [ d + e * ( a1 + 0.1 ), h1, i1 + ( o1 - i1 ) * f ], 0.4, 0.3, D );

			}

			parts.quad( [ d - a0, h0, o0 ], [ d + a0, h0, o0 ], [ d + a1, h1, o1 ], [ d - a1, h1, o1 ], [ 0, 0, side ], C );
			parts.quad( [ d - a0, h0, i0 ], [ d + a0, h0, i0 ], [ d + a1, h1, i1 ], [ d - a1, h1, i1 ], [ 0, 0, - side ], C );
			// (Its outer and inner faces are open lattice down their middles.)
			for ( const [ s, out ] of [ [ o1, side ], [ i1, - side ] ] ) for ( let k = 0; k < 5; k ++ ) { const h = h0 + ( h1 - h0 ) * ( k + 0.5 ) / 5; parts.quad( [ d - 0.55, h, s + out * 0.07 ], [ d, h - 0.72, s + out * 0.07 ], [ d + 0.55, h, s + out * 0.07 ], [ d, h + 0.72, s + out * 0.07 ], [ 0, 0, out ], 0x3f4d4c ); }

		}

		// The saddle its cable goes over, then the spire.
		const s = side * 14.15;
		parts.box( d - 3.1, d + 3.1, top, top + 0.7, s - 2.6, s + 2.6, D );
		for ( const [ h0, h1, r, w ] of [ [ 0.7, 3, 1.7, 1.75 ], [ 3, 5.4, 1.25, 1.35 ], [ 5.4, 7.6, 0.85, 0.95 ], [ 7.6, 9, 0.5, 0.55 ] ] ) parts.box( d - r, d + r, top + h0, top + h1, s - w, s + w, h0 === 3 ? D : C );
		parts.box( d - 0.3, d + 0.3, top + 9, top + 9.6, s - 0.3, s + 0.3, 0xc0483a );

	}

	const T = 1.5;
	// A band of crosses, `bays` of them from one leg to the other.
	const band = ( low, high, bays, thick ) => {

		for ( const h of [ low, high ] ) parts.box( d - T, d + T, h - 0.55, h + 0.55, - IN, IN, C );
		for ( let i = 0; i < bays; i ++ ) {

			const s0 = - IN + IN * 2 * i / bays, s1 = s0 + IN * 2 / bays;
			for ( const e of [ - 1, 1 ] ) {

				parts.beam( [ d + e * T * 0.8, low, s0 ], [ d + e * T * 0.8, high, s1 ], 0.5, thick, C );
				parts.beam( [ d + e * T * 0.8, high, s0 ], [ d + e * T * 0.8, low, s1 ], 0.5, thick, C );
				if ( i ) parts.box( d + e * T * 0.8 - 0.25, d + e * T * 0.8 + 0.25, low, high, s0 - 0.35, s0 + 0.35, C );

			}

		}

	};
	const above = y + 8.6, head = top - 1.4;
	band( head - 6, head, 5, 1.05 );
	band( above, above + 6, 5, 1.05 );
	arched( b, d, 0, IN, above, 2.6, T, C );
	const below = y - 7.6;
	band( below - 7.6, below, 3, 1.5 );
	arched( b, d, 0, IN, below - 7.6, 6.4, T, C );
	for ( let i = 1; i < 5; i ++ ) { const s = - IN + IN * 2 * i / 5; parts.box( d - 0.55, d + 0.55, above + 6, head - 6, s - 0.45, s + 0.45, C ); }
	const mid = ( above + head ) / 2, side = IN * 0.6;
	for ( const h of [ mid - 0.8, mid + 0.8 ] ) parts.box( d - 0.4, d + 0.4, h - 0.22, h + 0.22, - side, side, C );
	for ( let i = 0; i < 9; i ++ ) { const s0 = - side + side * 2 * i / 9, s1 = s0 + side * 2 / 9; parts.beam( [ d, mid - 0.7, s0 ], [ d, mid + 0.7, s1 ], 0.3, 0.25, D ); }

}

// ---------------------------------------------------------------------------------------------------- the two with arched towers

// A tower that's one great arch: two plain legs `inner` to `outer` out, joined at the head by a panel with an arch cut out of it, and
// again under the road. `spec`: { inner, outer, deep: half its legs' depth at the foot and the top, crown: how far under the top the
// arch comes to, rise, panes: how many small round-headed windows along the panel, ribs, strut: [ how far under the road, how deep ] }
function archedTower( b, d, spec, C, D ) {

	const { parts, road } = b, { inner: IN, outer: OUT, deep: [ D0, D1 ], crown, rise, panes = 0, ribs = 8, strut, block } = spec, top = b.top, y = road( d );
	const from = footing( b, d, ...block ), span = top - from, deep = h => D0 + ( D1 - D0 ) * ( h - from ) / span, wide = h => 0.9 * Math.max( 0, 1 - ( h - from ) / ( y - from ) ), n = 8;
	for ( const side of [ - 1, 1 ] ) for ( let i = 1; i <= n; i ++ ) {

		const h0 = from + span * ( i - 1 ) / n, h1 = from + span * i / n, a0 = deep( h0 ), a1 = deep( h1 ), o0 = side * ( OUT + wide( h0 ) ), o1 = side * ( OUT + wide( h1 ) ), i0 = side * IN, i1 = side * IN;
		for ( const e of [ - 1, 1 ] ) {

			parts.quad( [ d + e * a0, h0, i0 ], [ d + e * a0, h0, o0 ], [ d + e * a1, h1, o1 ], [ d + e * a1, h1, i1 ], [ e, 0, 0 ], C );
			for ( const f of [ 0.04, 0.5, 0.96 ] ) parts.beam( [ d + e * ( a0 + 0.07 ), h0, i0 + ( o0 - i0 ) * f ], [ d + e * ( a1 + 0.07 ), h1, i1 + ( o1 - i1 ) * f ], 0.26, 0.22, D );

		}

		parts.quad( [ d - a0, h0, o0 ], [ d + a0, h0, o0 ], [ d + a1, h1, o1 ], [ d - a1, h1, o1 ], [ 0, 0, side ], C );
		parts.quad( [ d - a0, h0, i0 ], [ d + a0, h0, i0 ], [ d + a1, h1, i1 ], [ d - a1, h1, i1 ], [ 0, 0, - side ], C );
		for ( const f of [ - 0.9, 0.9 ] ) parts.beam( [ d + a0 * f, h0, o0 + side * 0.06 ], [ d + a1 * f, h1, o1 + side * 0.06 ], 0.24, 0.26, D );

	}

	// Its head: the panel with the arch, ribs down it, and the small windows under the top.
	const thick = D1 * 0.86, arch = top - crown, rim = s => arch - rise + rise * 0.94 * Math.sqrt( Math.max( 0, 1 - ( s / IN ) ** 2 ) );
	arched( b, d, 0, IN, arch, rise, thick, C );
	parts.box( d - thick, d + thick, arch, top - 0.8, - IN, IN, C, { under: false } );
	for ( const e of [ - 1, 1 ] ) {

		for ( let i = 1; i < ribs; i ++ ) { const s = - IN + IN * 2 * i / ribs; parts.box( d + e * thick - 0.1, d + e * thick + 0.1, rim( s ) + 0.3, top - 0.8, s - 0.12, s + 0.12, D ); }
		for ( let i = 0; i < panes; i ++ ) { const s = - IN + IN * 2 * ( i + 0.5 ) / panes, f = d + e * ( thick + 0.03 ), h = top - 4.6; parts.quad( [ f, h, s - 0.42 ], [ f, h, s + 0.42 ], [ f, h + 1.7, s + 0.42 ], [ f, h + 1.7, s - 0.42 ], [ e, 0, 0 ], 0x23302f ); parts.quad( [ f, h + 1.7, s - 0.42 ], [ f, h + 1.7, s + 0.42 ], [ f, h + 2.12, s + 0.2 ], [ f, h + 2.12, s - 0.2 ], [ e, 0, 0 ], 0x23302f ); }

	}

	parts.box( d - D1 - 0.5, d + D1 + 0.5, top - 0.8, top, - OUT - 0.4, OUT + 0.4, D );
	for ( const e of [ - 1, 1 ] ) for ( const h of [ 0.6, 1.1 ] ) parts.beam( [ d + e * ( D1 + 0.3 ), top + h, - OUT ], [ d + e * ( D1 + 0.3 ), top + h, OUT ], 0.07, 0.07, D );
	parts.box( d - 0.15, d + 0.15, top, top + 3.4, - 0.15, 0.15, 0xb5483a );
	// Under the road: the same again, lower.
	const [ below, tall ] = strut, h1 = y - below, h0 = h1 - tall, under = Math.min( IN * 0.95, h0 - from - 4 );
	parts.box( d - thick, d + thick, h0, h1, - IN, IN, C );
	arched( b, d, 0, IN, h0, under, thick, C );

}

const TEAL = 0x7f9da0, TEALSHADE = 0x688689, FAIRING = 0xa9b0b0;

function whitestone( b ) {

	const { parts, road, t0, t1 } = b, S = 11.35;
	for ( const t of [ t0, t1 ] ) if ( b.here( t ) ) archedTower( b, t, { inner: 11.7, outer: 16.4, deep: [ 3.1, 2.5 ], crown: 12.6, rise: 11.4, panes: 7, ribs: 7, strut: [ 4.4, 7.4 ], block: [ 20, 8.5, 4.5 ] }, TEAL, TEALSHADE );
	const cable = hung( b, b.top - 4.6, road( ( t0 + t1 ) / 2 ) + 4.1, 1.8, 9 );
	cables( b, cable, [ - S, S ], 0.33, 0xb9c2c2, { sides6: 8 } );
	const beads = hangs( b, cable, [ - S, S ], 15.2, { tall: 4.6, wide: 0.42, pair: 0.36, hex: TEAL, clear: 6 } );
	// The stays from the towers down to the deck, crossing the ropes.
	for ( const t of [ t0, t1 ] ) for ( const way of [ - 1, 1 ] ) for ( const s of [ - S, S ] ) if ( b.here( t + way * 40 ) ) b.thin.push( [ [ t + way * 2.6, b.top - 9, s ], [ t + way * 74, road( t + way * 74 ), s ] ] );
	slab( b, road, - 11, 11, { deep: 0.5 } );
	// Its girders, a sharp-edged fairing outside each that the wind parts round, and crossed ties under the floor.
	for ( const side of [ - 1, 1 ] ) for ( const [ a, c ] of b.panels( 7.6 ) ) {

		const y0 = road( a ), y1 = road( c ), s = side * 11.05, tip = side * 12.7;
		parts.quad( [ a, y0 - 3.3, s ], [ c, y1 - 3.3, s ], [ c, y1 - 0.4, s ], [ a, y0 - 0.4, s ], [ 0, 0, - side ], TEALSHADE );
		parts.quad( [ a, y0 + 0.15, s ], [ c, y1 + 0.15, s ], [ c, y1 - 1.35, tip ], [ a, y0 - 1.35, tip ], [ 0, 1, side ], FAIRING );
		parts.quad( [ a, y0 - 1.35, tip ], [ c, y1 - 1.35, tip ], [ c, y1 - 3.3, s ], [ a, y0 - 3.3, s ], [ 0, - 1, side ], TEAL );
		parts.beam( [ a, y0 - 3.1, - side * 11 ], [ c, y1 - 3.1, 0 ], 0.26, 0.26, TEALSHADE );
		parts.beam( [ a, y0 - 3.1, 0 ], [ c, y1 - 3.1, side * 11 ], 0.26, 0.26, TEALSHADE );

	}

	for ( const [ a, c ] of b.panels( 7.6 ) ) {

		const y = road( a );
		parts.box( a - 0.18, a + 0.18, y - 2.9, y - 0.5, - 11, 11, TEALSHADE );
		for ( const s of [ - 5.5, 0, 5.5 ] ) parts.beam( [ a, y - 0.9, s ], [ c, road( c ) - 0.9, s ], 0.3, 0.7, TEALSHADE );

	}

	kerbs( b, 10.55, beads, TEALSHADE );
	b.group.add( ...beads.meshes( GLOW, 'whitestone-lamps' ) );
	for ( const end of [ 0, 1 ] ) { anchorage( b, end, 60, 13.4, CONCRETE, { over: 1.4, arches: 0 } ); batter( b, end, 60, 13.4 ); }
	finish( b, { rope: 0x9aa9aa } );

}

// The sloping flank of concrete down each side of an anchorage, from its cornice out to the ground: `long` m of it, `half` out at the top.
function batter( b, end, long, half ) {

	const from = end ? b.length : 0, way = end ? 1 : - 1;
	if ( ! b.here( end ? b.length - 0.1 : 0 ) ) return;
	const stone = new Parts( b.place ), high = b.road( from ) - 2.4, foot = Math.min( ...[ 0, long ].flatMap( d => [ - half, half ].map( s => b.ground( from + way * d, s ) ) ) ) - 1.5, out = ( high - foot ) * 0.13;
	for ( const side of [ - 1, 1 ] ) {

		const s = side * half, top = [ [ from - way * 1.4, high, s ], [ from + way * long * 0.72, high - 2, s ] ], low = [ [ from - way * ( 1.4 + out ), foot, s + side * out ], [ from + way * ( long * 0.72 + out ), foot, s + side * out ] ];
		stone.quad( low[ 0 ], low[ 1 ], top[ 1 ], top[ 0 ], [ 0, 0, side ], CONCRETE );
		for ( const i of [ 0, 1 ] ) stone.quad( low[ i ], [ low[ i ][ 0 ], foot, 0 ], [ top[ i ][ 0 ], top[ i ][ 1 ], 0 ], top[ i ], [ i ? way : - way, 0, 0 ], CONCRETE );

	}

	b.group.add( ...stone.meshes( GRIT, `${ b.name }-flank${ end }` ) );

}

const PALE = 0x9fb0ab, PALESHADE = 0x84958f;

function throgsNeck( b ) {

	const { parts, road, t0, t1 } = b, S = 14, LOW = - 8.4, PANEL = 8.45;
	for ( const t of [ t0, t1 ] ) if ( b.here( t ) ) archedTower( b, t, { inner: 14.7, outer: 19.6, deep: [ 3.4, 2.7 ], crown: 13.5, rise: 5.6, ribs: 9, strut: [ 9.6, 5.5 ], block: [ 23, 9, 5 ] }, PALE, PALESHADE );
	const cable = hung( b, b.top - 5.5, road( ( t0 + t1 ) / 2 ) + 3.4, 1.6, 7 );
	cables( b, cable, [ - S, S ], 0.36, PALE, { sides6: 8 } );
	const beads = hangs( b, cable, [ - S, S ], PANEL * 2, { tall: 1.6, wide: 0.7, hex: PALE, clear: 6 } );
	slab( b, road, - 13.6, 13.6, { deep: 0.5 } );
	for ( const s of [ - S, S ] ) for ( const [ a, c, i ] of b.panels( PANEL ) ) {

		const y0 = road( a ), y1 = road( c ), up = i % 2;
		parts.beam( [ a, y0 - 0.6, s ], [ c, y1 - 0.6, s ], 0.8, 0.8, PALE );
		parts.beam( [ a, y0 + LOW, s ], [ c, y1 + LOW, s ], 0.8, 0.8, PALE );
		parts.beam( [ a, y0 - 0.6, s ], [ a, y0 + LOW, s ], 0.36, 0.34, PALESHADE );
		parts.beam( [ a, y0 + ( up ? LOW : - 0.6 ), s ], [ c, y1 + ( up ? - 0.6 : LOW ), s ], 0.6, 0.42, PALE );

	}

	for ( const [ a, c ] of b.panels( PANEL ) ) {

		const y = road( a );
		parts.box( a - 0.2, a + 0.2, y - 2.2, y - 0.5, - S, S, PALESHADE );
		parts.box( a - 0.18, a + 0.18, y + LOW - 0.3, y + LOW + 0.3, - S, S, PALESHADE );
		for ( const s of [ - 7, 0, 7 ] ) parts.beam( [ a, y - 0.95, s ], [ c, road( c ) - 0.95, s ], 0.3, 0.8, PALESHADE );

	}

	kerbs( b, 13, beads, PALESHADE );
	b.group.add( railing( b.place, road, [ - 1, 1 ].map( side => b.line( side * 13.9 ) ), 1.5, barred( rails, PALESHADE ), 'throgs-neck-railing' ) );
	b.group.add( ...beads.meshes( GLOW, 'throgs-neck-lamps' ) );
	for ( const end of [ 0, 1 ] ) { anchorage( b, end, 46, 16.5, CONCRETE, { over: 1.4, arches: 0 } ); batter( b, end, 46, 16.5 ); }
	finish( b, { rope: 0x94a5a0 } );

}

export const EAST_RIVER = { triborough, whitestone, 'throgs-neck': throgsNeck };
