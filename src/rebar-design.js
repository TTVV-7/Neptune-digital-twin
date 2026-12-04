// The bars in a pour, placed where a rodbuster would place them: a strip footing's bars along its
// bottom (on cross bars where there are any) with corner bars at its bends, a pad's mats each way, a
// wall's curtains of verticals and horizontals with corner bars, hairpins at its free ends and
// dowels hooked into the footing it stands on, a slab's mats clipped to its outline on chairs, and a
// column's cage: verticals inside ties (crossties where a bar would be too far from a held one),
// hoops or a spiral, and dowels from the pad under it. Bars longer than stock are lapped, the laps
// staggered. Then the bar list (marks, counts, lengths, shapes, mass) and the detailing checks (cover,
// spacing, least and most steel, curtains, dowel embedment, ties and laps). No scene, no DOM and no
// three.js: the editor (concrete.js, rebar-runs.js), the MCP server and the tests
// (scripts/test-rebar.mjs) all use the same bars. docs/concrete.md explains it.
//
// A planning aid, not structural design: the bars are what the person enters (or a typical default),
// checked only against how they're detailed. The reinforcement is the structural engineer's.
//
// Frames. Worked out in the pour's frame (u, v on plan as concrete-design.js has them, y up from its
// bottom: a slab's soffit), and each bar's `runs` given in the drawing's (x = u, y up, z = -v), as
// the forms are drawn, so drawing, counting and checking use the same bars.
//
// Sources: [A23.1] CSA A23.1-19 (cover Table 17, spacing 6.6.5); [A23.3] CSA A23.3-19 (development
// and splices clause 12, least steel 7.8, 10.9 and 14.1.8, ties 7.6); [ACI318] ACI 318-19; [CRSI] the
// CRSI Manual of Standard Practice and Placing Reinforcing Bars; [RSIC] the RSIC Manual of Standard
// Practice; [SP66] ACI SP-66 (ACI 315), the detailing manual; tool default for every value no source
// sets.

import { INCH, LB } from './concrete-sizes.js';
import { COLUMN, FOOTING, PREFIX, SLAB, WALL, columnLength, isExisting, isLoop, offsetPath } from './concrete-design.js';
import { polygonBounds, winding } from './polygon.js';
import { BAR_OPTIONS, STOCK, barOf, bendDiameter, clearSpacing, compressionDevelopment, compressionLap, coverFor, hookEmbedment, hookLeg, lapLength, roundUpSize, sizeText, steelText } from './rebar-sizes.js';

// Chairs (bottom mats) and high chairs (top mats) about this far apart both ways (m) (tool default
// after [CRSI] Placing Reinforcing Bars).
export const CHAIR_AT = 1.0;
// Over this many bars in a pour, each is drawn as a flat strip, the mats reading as hatched sheets
// (tool default).
export const DRAWN_MOST = 4000;
// An unheld column bar at most this far clear of a held one along the tie (m): 150 mm [A23.3]
// 7.6.5.5, 6 in [ACI318] 25.7.2.3.
const UNHELD = { csa: 0.15, aci: 6 * INCH };
// A wall thicker than this has two curtains (m): 210 mm [A23.3] 14.1.8.3 (verify); 10 in [ACI318]
// 11.7.2.3.
export const TWO_CURTAINS = { csa: 0.21, aci: 10 * INCH };
// A path's legs shorter than this (a bevel at a sharp bend) carry no bars of their own (m).
const SHORTEST_LEG = 0.1;
// A circular tie's ends overlap this much, past their hooks (m): 6 in [ACI318] 25.7.2.4 (CSA the
// same, verify).
const HOOP_OVERLAP = 0.15;
// A spiral's clear pitch, least and most (m): 25 to 75 mm [A23.3] 7.6.4; 1 to 3 in [ACI318] 25.7.3;
// and its extra turns at each end, 1.5.
export const SPIRAL = { least: { csa: 0.025, aci: INCH }, most: { csa: 0.075, aci: 3 * INCH }, ends: 1.5 };

// A bar is a top bar, its laps and development × 1.3 (k1 [A23.3] 12.2.4, ψt [ACI318] 25.4.2.5),
// where more than 300 mm (12 in) of fresh concrete is cast in the member below it: `below`, m.
const TOP_BAR = 0.3;
const isTopBar = below => below > TOP_BAR + 1e-9;

// Each code's sizes, smallest first.
const BAR_SIZES = { csa: Object.fromEntries( Object.values( BAR_OPTIONS( 'csa' ) ).map( size => [ size, true ] ) ), aci: Object.fromEntries( Object.values( BAR_OPTIONS( 'aci' ) ).map( size => [ size, true ] ) ) };

// Each shape's bending figure in the RSIC and ACI SP-66 schedules, for the bar list's code column.
// Blank until they're read off the manuals' own figures (docs/concrete.md, To check: the manuals
// weren't to hand when this was written, and a guessed type would be worse than none); the list
// still gives the shape and its legs.
export const SHAPE_CODES = {
	straight: { rsic: '', aci: '' },
	L: { rsic: '', aci: '' },
	U: { rsic: '', aci: '' },
	tie: { rsic: '', aci: '' },
	crosstie: { rsic: '', aci: '' },
	hoop: { rsic: '', aci: '' },
	spiral: { rsic: '', aci: '' },
};

// --- placing the bars ------------------------------------------------------------------------------

// The bars in a pour: { bars: [ { mark, size, shape, legs, length, count, where, wheres (how many
// where: { 'bottom, along': 4 }), runs } ], chairs:
// [ [ x, y0, z, y1 ] ] (a chair from y0 up to the bar it carries at y1), covers: { bottom, sides,
// top } (mm), laps: { size: m }, topLaps (a wall's horizontals, a slab's top mat), compression (a
// column's verticals), mass: { size: kg }, total (kg), count (bars), sheet (drawn as hatched sheets),
// flags (rebarFlags') }. `on` is the footing a wall or column stands on, { params,
// shape }, for its dowels; params are normalised.
export function pourRebar( kind, params, shape, levels = null, { on = null, capped = false } = {} ) {

	const ctx = context( kind, params );
	ctx.capped = capped;
	// Existing or demo concrete: nothing to place.
	if ( isExisting( params ) ) return finish( ctx, params );
	if ( kind === FOOTING ) {

		if ( params.shape === 'pad' ) padBars( ctx, params );
		else stripBars( ctx, params );

	} else if ( kind === WALL ) wallBars( ctx, params, on );
	else if ( kind === SLAB ) slabBars( ctx, params );
	else if ( kind === COLUMN ) columnBars( ctx, params, on );

	const plan = finish( ctx, params );
	plan.flags = rebarFlags( kind, params, shape, plan, { on, capped } );
	return plan;

}

// What placing needs: the code, the concrete, and the bars placed so far, one at a time.
function context( kind, params ) {

	const code = params.code === 'aci' ? 'aci' : 'csa';
	const lap = ( size, top = false ) => lapLength( size, { code, fc: params.fc, top } );
	return {
		kind,
		code,
		label: params.label || PREFIX[ kind ] || 'B',
		fc: params.fc,
		lap,
		stock: STOCK[ code ],
		// One bar: its size, shape, legs (m, out to out), where, and its centreline [ [ u, v, y ], ... ].
		list: [],
		chairs: [],
		covers: { bottom: 0, sides: 0, top: 0 },
		laps: {},
		topLaps: {},
		compression: {},
		add( size, shape, legs, where, run ) {

			this.list.push( { size, shape, legs, where, run } );

		},
	};

}

// The cover (m) on a face: the params' where it's set, else the table's for the exposure.
function coverOf( ctx, params, { member = 'slab-wall', face = 'formed', size } ) {

	if ( params.cover > 0 ) return params.cover / 1000;
	return coverFor( { code: ctx.code, exposure: params.exposure, member, face, size } ) / 1000;

}

const db = size => barOf( size ).db;

// Positions from a to b no more than `at` apart, spread evenly, both ends included: one in the middle
// where there's no room for two.
export function spread( a, b, at ) {

	if ( b - a < 1e-6 ) return [ ( a + b ) / 2 ];
	const spaces = Math.max( 1, Math.ceil( ( b - a ) / at - 1e-6 ) );
	return Array.from( { length: spaces + 1 }, ( _, k ) => a + ( b - a ) * k / spaces );

}

// A run `length` long cut into bars of stock length lapped `lap`: [ [ s0, s1 ], ... ] along it, the
// short bar last (or first, `flip`, so the laps of neighbouring lines are staggered).
export function stockPieces( length, lap, stock, flip = false ) {

	if ( length <= stock + 1e-9 ) return [ [ 0, length ] ];
	const count = Math.ceil( ( length - lap ) / ( stock - lap ) - 1e-9 );
	const lengths = Array.from( { length: count }, () => stock );
	lengths[ count - 1 ] = length - ( count - 1 ) * ( stock - lap );
	if ( flip ) lengths.reverse();
	const out = [];
	let s = 0;
	for ( const piece of lengths ) {

		out.push( [ s, s + piece ] );
		s += piece - lap;

	}

	return out;

}

// A line's legs: [ { a, b, dir, length } ], a loop's last back to its first.
function legsOf( points, loop ) {

	const legs = [];
	const n = points.length;
	for ( let i = 0; i < ( loop ? n : n - 1 ); i ++ ) {

		const a = points[ i ], b = points[ ( i + 1 ) % n ];
		const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		legs.push( { a, b, length, dir: length > 0 ? [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ] : [ 0, 1 ] } );

	}

	return legs;

}

const along = ( leg, s ) => [ leg.a[ 0 ] + leg.dir[ 0 ] * s, leg.a[ 1 ] + leg.dir[ 1 ] * s ];
// The right of a direction, on plan.
const rightOf = dir => [ dir[ 1 ], - dir[ 0 ] ];

// The point `s` along a line's legs, and the leg it's on.
function pointOn( legs, s ) {

	let rest = s;
	for ( const leg of legs ) {

		if ( rest <= leg.length + 1e-9 ) return { at: along( leg, Math.max( 0, rest ) ), leg };
		rest -= leg.length;

	}

	const leg = legs[ legs.length - 1 ];
	return { at: leg.b, leg };

}

// Straight bars along a line (a path offset across it, as concrete-design.js offsetPath gives it) at
// height y: each leg's bars from end to end (less `end` at a free end), lapped at stock, and an L
// corner bar lapping each way at every bend, lifted `lift` off them. Returns the bends' corner bars'
// legs, for the lap-room check.
function barsAlong( ctx, line, loop, { size, y, end, lap, where, flip = false, lift } ) {

	const legs = legsOf( line, loop ).filter( leg => leg.length >= SHORTEST_LEG );
	legs.forEach( ( leg, i ) => {

		const free0 = ! loop && i === 0;
		const free1 = ! loop && i === legs.length - 1;
		const s0 = free0 ? end : 0;
		const s1 = leg.length - ( free1 ? end : 0 );
		if ( s1 - s0 < SHORTEST_LEG ) return;
		for ( const [ a, b ] of stockPieces( s1 - s0, lap, ctx.stock, flip ) ) {

			// A lapped bar's neighbour sits on (or under) it, in contact.
			const dy = a > 0 ? lift : 0;
			ctx.add( size, 'straight', { A: b - a }, where, [ [ ...along( leg, s0 + a ), y + dy ], [ ...along( leg, s0 + b ), y + dy ] ] );

		}

	} );
	// Corner bars at the bends: an L, a lap along each leg from the bend, on the bars.
	const n = legs.length;
	for ( let i = loop ? 0 : 1; i < n; i ++ ) {

		const [ before, after ] = [ legs[ ( i - 1 + n ) % n ], legs[ i ] ];
		const [ l0, l1 ] = [ Math.min( lap, before.length ), Math.min( lap, after.length ) ];
		const corner = after.a;
		ctx.add( size, 'L', { A: l0, B: l1 }, `${ where }, corner bars`, [ [ corner[ 0 ] - before.dir[ 0 ] * l0, corner[ 1 ] - before.dir[ 1 ] * l0, y + lift ], [ corner[ 0 ], corner[ 1 ], y + lift ], [ ...along( after, l1 ), y + lift ] ] );

	}

}

// A strip footing: its bars along the bottom (on the cross bars), cross bars, bars along the top,
// corner bars at the bends; 75 mm cover all round (cast against the earth, or formed and backfilled:
// in the earth for good) [A23.1] Table 17.
function stripBars( ctx, p ) {

	const loop = isLoop( p.points );
	const cover = coverOf( ctx, p, { face: 'earth', size: p.longSize } );
	ctx.covers = { bottom: cover, sides: cover, top: cover };
	const half = p.width / 2;
	const crossDb = p.crossAt > 0 ? db( p.crossSize ) : 0;
	// `count` lines across it, the outer two at the side covers: offsets right of the path.
	const lines = ( count, size ) => {

		if ( ! count ) return [];
		if ( count === 1 ) return [ 0 ];
		const reach = half - cover - db( size ) / 2;
		return Array.from( { length: count }, ( _, k ) => - reach + 2 * reach * k / ( count - 1 ) );

	};
	// Cross bars, under the bars along: the width less the covers, `crossAt` apart along it.
	if ( p.crossAt > 0 ) {

		const centre = legsOf( loop ? p.points.slice( 0, - 1 ) : p.points, loop ).filter( leg => leg.length >= SHORTEST_LEG );
		const total = centre.reduce( ( sum, leg ) => sum + leg.length, 0 );
		const ends = loop ? 0 : cover + crossDb / 2;
		let at = spread( ends, total - ends, p.crossAt );
		if ( loop ) at = at.slice( 0, - 1 );
		const y = cover + crossDb / 2;
		for ( const s of at ) {

			const { at: mid, leg } = pointOn( centre, s );
			const r = rightOf( leg.dir );
			const reach = half - cover;
			ctx.add( p.crossSize, 'straight', { A: 2 * reach }, 'bottom, across', [ [ mid[ 0 ] - r[ 0 ] * reach, mid[ 1 ] - r[ 1 ] * reach, y ], [ mid[ 0 ] + r[ 0 ] * reach, mid[ 1 ] + r[ 1 ] * reach, y ] ] );

		}

	}

	const lap = ctx.lap( p.longSize );
	if ( p.longCount ) ctx.laps[ p.longSize ] = lap;
	const yBottom = cover + crossDb + db( p.longSize ) / 2;
	lines( p.longCount, p.longSize ).forEach( ( o, k ) => {

		barsAlong( ctx, offsetPath( p.points, o ), loop, { size: p.longSize, y: yBottom, end: cover, lap, where: 'bottom, along', flip: k % 2 === 1, lift: db( p.longSize ) } );
		for ( const s of chairsAlong( offsetPath( p.points, o ), loop ) ) ctx.chairs.push( [ s[ 0 ], s[ 1 ], 0, cover ] );

	} );
	const yTop = p.depth - cover - db( p.longSize ) / 2;
	// Top bars lap longer only with more than 300 mm of fresh concrete cast under them.
	const topLap = ctx.lap( p.longSize, isTopBar( p.depth - cover - db( p.longSize ) ) );
	if ( p.topCount && topLap > lap + 1e-9 ) ctx.topLaps[ p.longSize ] = topLap;
	lines( p.topCount, p.longSize ).forEach( ( o, k ) => barsAlong( ctx, offsetPath( p.points, o ), loop, { size: p.longSize, y: yTop, end: cover, lap: topLap, where: 'top, along', flip: k % 2 === 1, lift: - db( p.longSize ) } ) );

}

// Chairs (concrete blocks, in a footing) every CHAIR_AT along a line, from half that in.
function chairsAlong( line, loop ) {

	const legs = legsOf( line, loop );
	const total = legs.reduce( ( sum, leg ) => sum + leg.length, 0 );
	const out = [];
	for ( let s = CHAIR_AT / 2; s < total; s += CHAIR_AT ) out.push( pointOn( legs, s ).at );
	return out;

}

// A pad: the bottom mat both ways at `matAt` (the bars along the longer side below), and a top mat at
// `topMatAt`; 75 mm cover all round.
function padBars( ctx, p ) {

	const cover = coverOf( ctx, p, { face: 'earth', size: p.matSize } );
	ctx.covers = { bottom: cover, sides: cover, top: cover };
	const d = db( p.matSize );
	const [ hu, hv ] = [ p.width / 2, p.length / 2 ];
	// The long way first (lowest), then across it.
	const ways = p.width > p.length ? [ 0, 1 ] : [ 1, 0 ];
	const layer = ( axis, y, where, at ) => {

		const [ reach, other ] = axis === 0 ? [ hu - cover, hv ] : [ hv - cover, hu ];
		for ( const c of spread( - other + cover + d / 2, other - cover - d / 2, at ) ) {

			const [ a, b ] = axis === 0 ? [ [ - reach, c ], [ reach, c ] ] : [ [ c, - reach ], [ c, reach ] ];
			ctx.add( p.matSize, 'straight', { A: 2 * reach }, where, [ [ ...a, y ], [ ...b, y ] ] );

		}

	};
	const name = axis => ( axis === 0 ? 'across' : 'along' );
	if ( p.matAt > 0 ) {

		ways.forEach( ( axis, k ) => layer( axis, cover + d / 2 + k * d, `bottom mat, ${ name( axis ) }`, p.matAt ) );
		for ( const u of spread( - hu + CHAIR_AT / 2, hu - CHAIR_AT / 2, CHAIR_AT ) ) for ( const v of spread( - hv + CHAIR_AT / 2, hv - CHAIR_AT / 2, CHAIR_AT ) ) ctx.chairs.push( [ u, v, 0, cover ] );

	}

	if ( p.topMatAt > 0 ) ways.forEach( ( axis, k ) => layer( axis, p.depth - cover - d / 2 - k * d, `top mat, ${ name( axis ) }`, p.topMatAt ) );
	if ( p.matAt > 0 || p.topMatAt > 0 ) ctx.laps[ p.matSize ] = ctx.lap( p.matSize );

}

// The bars of a footing a wall or column stands on, at its bottom: { cover, layers (m, the bottom
// bars' depth), depth, fc, half (m, half its width) }.
function footingBottom( on ) {

	if ( ! on ) return null;
	const p = on.params;
	const cover = p.cover > 0 ? p.cover / 1000 : coverFor( { code: p.code, exposure: p.exposure, face: 'earth', size: p.shape === 'pad' ? p.matSize : p.longSize } ) / 1000;
	let layers = 0;
	if ( p.shape === 'pad' ) layers = p.matAt > 0 ? 2 * db( p.matSize ) : 0;
	else layers = ( p.longCount ? db( p.longSize ) : 0 ) + ( p.crossAt > 0 ? db( p.crossSize ) : 0 );
	// Half its width across what stands on it (a pad's lesser side).
	const half = ( p.shape === 'pad' ? Math.min( p.width, p.length ) : p.width ) / 2;
	return { cover, layers, depth: p.depth, fc: p.fc, half };

}

// A wall's curtains: one down the middle, or two (one at each face's cover); by its thickness where
// it isn't set.
export function curtainsOf( p ) {

	return p.curtains || ( p.thickness > TWO_CURTAINS[ p.code === 'aci' ? 'aci' : 'csa' ] + 1e-9 ? 2 : 1 );

}

// The out-to-out legs of a standard 90° hook (m): its extension, the bend and the bar.
const hookOut = size => hookLeg( size, 90 ) + bendDiameter( size ) / 2 + db( size );

// A wall: its curtains of verticals (from the bottom, or the footing's top lapping its dowels, to
// the top less the cover) and horizontals outside them (lapped as top bars, corner bars at the bends,
// hairpins at a two-curtain wall's free ends), and dowels into the footing it stands on.
function wallBars( ctx, p, on ) {

	const loop = isLoop( p.points );
	const [ vd, hd ] = [ db( p.vertSize ), db( p.horizSize ) ];
	const side = coverOf( ctx, p, { size: db( p.vertSize ) > db( p.horizSize ) ? p.vertSize : p.horizSize } );
	const footing = footingBottom( on );
	// On the ground, cast on it; on a footing, the joint; else the exposure's.
	const bottom = footing ? 0 : p.levelBy === 'ground' ? coverOf( ctx, p, { face: 'earth', size: p.vertSize } ) : side;
	ctx.covers = { bottom: footing ? side : bottom, sides: side, top: side };
	const curtains = curtainsOf( p );
	const half = p.thickness / 2;
	// Across, right of the path: each curtain's verticals and its horizontals (outside them).
	const sets = curtains === 2
		? [ { v: half - side - hd - vd / 2, h: half - side - hd / 2, name: 'right face' }, { v: - ( half - side - hd - vd / 2 ), h: - ( half - side - hd / 2 ), name: 'left face' } ]
		: [ { v: 0, h: vd / 2 + hd / 2, name: 'middle' } ];
	const top = p.height - side;
	const vLap = ctx.lap( p.vertSize );
	// Every horizontal laps as a top bar: true over the bottom 300 mm's, conservative under it, and
	// the one lap length a crew works to up the wall.
	const hLap = ctx.lap( p.horizSize, true );
	if ( p.vertAt > 0 ) ctx.laps[ p.vertSize ] = vLap;
	if ( p.horizAt > 0 ) {

		ctx.laps[ p.horizSize ] = ctx.lap( p.horizSize );
		ctx.topLaps[ p.horizSize ] = hLap;

	}

	const verticals = [];
	for ( const set of sets ) {

		if ( p.vertAt <= 0 ) break;
		const line = offsetPath( p.points, set.v );
		const legs = legsOf( line, loop ).filter( leg => leg.length >= SHORTEST_LEG );
		const total = legs.reduce( ( sum, leg ) => sum + leg.length, 0 );
		const ends = loop ? 0 : side + vd / 2;
		let at = spread( ends, total - ends, p.vertAt );
		if ( loop ) at = at.slice( 0, - 1 );
		const y0 = footing ? 0 : bottom;
		for ( const piece of stockPieces( top - y0, vLap, ctx.stock ) ) {

			for ( const s of at ) {

				const { at: spot, leg } = pointOn( legs, s );
				ctx.add( p.vertSize, 'straight', { A: piece[ 1 ] - piece[ 0 ] }, `verticals, ${ set.name }`, [ [ ...spot, y0 + piece[ 0 ] ], [ ...spot, y0 + piece[ 1 ] ] ] );
				if ( piece[ 0 ] === 0 ) verticals.push( { spot, dir: leg.dir, inward: - Math.sign( set.v ) || 1, across: Math.abs( set.v ), first: s < total / 2 } );

			}

		}

	}

	if ( p.horizAt > 0 ) {

		const y0 = ( footing ? side : bottom ) + hd / 2;
		const rows = spread( y0, top - hd / 2, p.horizAt );
		for ( const set of sets ) {

			const line = offsetPath( p.points, set.h );
			rows.forEach( ( y, k ) => barsAlong( ctx, line, loop, { size: p.horizSize, y, end: side, lap: hLap, where: `horizontals, ${ set.name }`, flip: k % 2 === 1, lift: k === rows.length - 1 ? - hd : hd } ) );

		}

		// Hairpins at a two-curtain wall's free ends: a U round the end, a lap along each face.
		if ( curtains === 2 && ! loop ) {

			const legs = legsOf( p.points, false );
			const ends = [ { leg: legs[ 0 ], s: side + hd / 2, into: 1 }, { leg: legs[ legs.length - 1 ], s: legs[ legs.length - 1 ].length - side - hd / 2, into: - 1 } ];
			const across = 2 * sets[ 0 ].h;
			for ( const end of ends ) {

				const reach = Math.min( hLap, end.leg.length - 2 * side );
				const r = rightOf( end.leg.dir );
				const at = along( end.leg, end.s );
				const corner = o => [ at[ 0 ] + r[ 0 ] * o, at[ 1 ] + r[ 1 ] * o ];
				const back = ( point, k ) => [ point[ 0 ] + end.leg.dir[ 0 ] * end.into * k, point[ 1 ] + end.leg.dir[ 1 ] * end.into * k ];
				for ( const [ k, y ] of rows.entries() ) {

					const lift = k === rows.length - 1 ? - hd : hd;
					const [ a, b ] = [ corner( sets[ 0 ].h ), corner( sets[ 1 ].h ) ];
					ctx.add( p.horizSize, 'U', { A: across + hd, B: reach, C: reach }, 'hairpins at the ends', [ [ ...back( a, reach ), y + lift ], [ ...a, y + lift ], [ ...b, y + lift ], [ ...back( b, reach ), y + lift ] ] );

				}

			}

		}

	}

	// Dowels: an L by each vertical, its foot a 90° hook resting on the footing's bottom bars, standing
	// a class B lap up past its top.
	if ( footing && p.dowels && ! dowelsGiven( p ) ) {

		const foot = footing.depth - footing.cover - footing.layers - vd / 2;
		const hook = hookOut( p.vertSize );
		for ( const { spot, dir, inward, across, first } of verticals ) {

			// Beside its vertical, along the wall; the hook pointing in across the footing (the wall taken
			// as standing in its middle), or where the footing's too narrow for that, turned along it
			// towards the wall's middle.
			const step = first ? vd : - vd;
			const at = [ spot[ 0 ] + dir[ 0 ] * step, spot[ 1 ] + dir[ 1 ] * step ];
			const fits = hook <= across + footing.half - footing.cover + 1e-6;
			const way = fits ? rightOf( dir ).map( x => x * inward ) : dir.map( x => x * ( first ? 1 : - 1 ) );
			const toe = [ at[ 0 ] + way[ 0 ] * ( hook - vd / 2 ), at[ 1 ] + way[ 1 ] * ( hook - vd / 2 ) ];
			ctx.add( p.vertSize, 'L', { A: foot + vd / 2 + vLap, B: hook }, 'dowels into the footing', [ [ ...at, vLap ], [ ...at, - foot ], [ ...toe, - foot ] ] );

		}

	}

}

// A ring shrunk `d` in from each edge (mitred), whichever way round it goes.
function insetRing( points, d ) {

	return offsetPath( [ ...points, points[ 0 ] ], winding( points ) > 0 ? - d : d );

}

// Where a line across a ring is inside it: [ [ a, b ], ... ] along it. Bars along u (`axis` 0) at v
// = c, or along v at u = c.
export function clipLine( ring, axis, c ) {

	const hits = [];
	const n = ring.length;
	for ( let i = 0; i < n; i ++ ) {

		const p = ring[ i ], q = ring[ ( i + 1 ) % n ];
		const [ pa, pc, qa, qc ] = axis === 0 ? [ p[ 0 ], p[ 1 ], q[ 0 ], q[ 1 ] ] : [ p[ 1 ], p[ 0 ], q[ 1 ], q[ 0 ] ];
		if ( ( pc > c ) === ( qc > c ) ) continue;
		hits.push( pa + ( qa - pa ) * ( c - pc ) / ( qc - pc ) );

	}

	hits.sort( ( a, b ) => a - b );
	const out = [];
	for ( let i = 0; i + 1 < hits.length; i += 2 ) if ( hits[ i + 1 ] - hits[ i ] > 1e-6 ) out.push( [ hits[ i ], hits[ i + 1 ] ] );
	return out;

}

// A slab: its bottom mat both ways at `botAt` (the bars along u lowest), each line across the outline
// clipped to it less the edge cover, on chairs every CHAIR_AT; its top mat at `topAt` where set, on
// high chairs. On grade: the mat at mid-depth unless the top's set.
function slabBars( ctx, p ) {

	const onGrade = p.support === 'on-grade';
	const bottom = coverOf( ctx, p, { face: onGrade ? 'earth' : 'formed', size: p.botSize } );
	const sides = coverOf( ctx, p, { size: p.botSize } );
	const top = coverOf( ctx, p, { size: p.topSize } );
	ctx.covers = { bottom, sides, top };
	const layer = ( size, at, axis, y, where, lift ) => {

		const d = db( size );
		const ring = insetRing( p.points, sides + d / 2 );
		const box = polygonBounds( ring );
		const [ lo, hi ] = axis === 0 ? [ box.minY, box.maxY ] : [ box.minX, box.maxX ];
		// A top-mat bar laps longer only with more than 300 mm of fresh concrete cast under it.
		const lap = ctx.lap( size, where.startsWith( 'top' ) && isTopBar( p.thickness - top - db( size ) ) );
		spread( lo + 1e-7, hi - 1e-7, at ).forEach( ( c, k ) => {

			for ( const [ a0, b0 ] of clipLine( ring, axis, c ) ) {

				// Out to the cover at its ends.
				const [ a, b ] = [ a0 - d / 2, b0 + d / 2 ];
				for ( const [ s0, s1 ] of stockPieces( b - a, lap, ctx.stock, k % 2 === 1 ) ) {

					const dy = s0 > 0 ? lift : 0;
					const run = axis === 0 ? [ [ a + s0, c, y + dy ], [ a + s1, c, y + dy ] ] : [ [ c, a + s0, y + dy ], [ c, a + s1, y + dy ] ];
					ctx.add( size, 'straight', { A: s1 - s0 }, where, run );

				}

			}

		} );

	};
	const [ bd, td ] = [ db( p.botSize ), db( p.topSize ) ];
	const mid = onGrade && ! ( p.topAt > 0 );
	if ( p.botAt > 0 ) {

		const y0 = mid ? p.thickness / 2 - bd : bottom;
		layer( p.botSize, p.botAt, 0, y0 + bd / 2, mid ? 'mat at mid-depth, along u' : 'bottom mat, along u', bd );
		layer( p.botSize, p.botAt, 1, y0 + 1.5 * bd, mid ? 'mat at mid-depth, along v' : 'bottom mat, along v', bd );
		ctx.laps[ p.botSize ] = ctx.lap( p.botSize );
		for ( const [ u, v ] of chairGrid( p.points, sides ) ) ctx.chairs.push( [ u, v, 0, y0 ] );

	}

	if ( p.topAt > 0 ) {

		layer( p.topSize, p.topAt, 0, p.thickness - top - td / 2, 'top mat, along u', - td );
		layer( p.topSize, p.topAt, 1, p.thickness - top - 1.5 * td, 'top mat, along v', - td );
		if ( isTopBar( p.thickness - top - td ) ) ctx.topLaps[ p.topSize ] = ctx.lap( p.topSize, true );
		ctx.laps[ p.topSize ] = ctx.laps[ p.topSize ] ?? ctx.lap( p.topSize );
		// High chairs from the bottom mat (or the deck) up to the top mat.
		const under = p.botAt > 0 ? ( mid ? p.thickness / 2 : bottom ) + 2 * bd : bottom;
		for ( const [ u, v ] of chairGrid( p.points, sides ) ) ctx.chairs.push( [ u, v, under, p.thickness - top - 2 * td ] );

	}

}

// Chairs every CHAIR_AT both ways from half that in, inside the outline less the cover.
function chairGrid( points, cover ) {

	const ring = insetRing( points, cover );
	const box = polygonBounds( points );
	const out = [];
	for ( let u = box.minX + CHAIR_AT / 2; u < box.maxX; u += CHAIR_AT ) {

		for ( let v = box.minY + CHAIR_AT / 2; v < box.maxY; v += CHAIR_AT ) if ( clipLine( ring, 0, v ).some( ( [ a, b ] ) => u >= a && u <= b ) ) out.push( [ u, v ] );

	}

	return out;

}

// The most a column's ties may be apart (m), to 25 mm (CSA) or an inch (ACI) under: 16 bar
// diameters, 48 tie diameters, the column's least side [A23.3] 7.6.5.2, [ACI318] 25.7.2.1.
export function tieSpacingMost( p ) {

	const step = p.code === 'aci' ? INCH : 0.025;
	const least = Math.min( p.width, columnLength( p ) );
	const most = Math.min( 16 * db( p.barSize ), 48 * db( p.tieSize ), least );
	return Math.floor( most / step + 1e-6 ) * step;

}

// A spiral's pitch (m), centre to centre: `tieAt`, or the most clear pitch and the bar, to 5 mm
// under.
export function spiralPitch( p ) {

	if ( p.tieAt > 0 ) return p.tieAt;
	const code = p.code === 'aci' ? 'aci' : 'csa';
	return Math.floor( ( SPIRAL.most[ code ] + db( p.tieSize ) ) / 0.005 + 1e-6 ) * 0.005;

}

// A rectangular column's verticals: the four corners, then the rest in pairs on opposite faces, to
// the faces where they're farthest apart. { corners, faces: [ { axis, at, bars: [ ... ] } ] }: faces
// along u (axis 0, at v = ±rv) and along v (axis 1, at u = ±ru), each's bars corner to corner.
export function cageBars( p, ru, rv ) {

	const extra = [ 0, 0 ];
	let rest = Math.max( 0, p.barCount - 4 );
	while ( rest > 0 ) {

		// Each pair of faces' spacing now; the wider gets the next pair (or the one left over).
		const gap = axis => ( axis === 0 ? 2 * ru : 2 * rv ) / ( extra[ axis ] / 2 + 1 );
		const axis = gap( 0 ) >= gap( 1 ) ? 0 : 1;
		extra[ axis ] += Math.min( 2, rest );
		rest -= 2;

	}

	const faces = [];
	for ( const axis of [ 0, 1 ] ) {

		for ( const sign of [ 1, - 1 ] ) {

			const count = Math.floor( extra[ axis ] / 2 ) + ( extra[ axis ] % 2 && sign === 1 ? 1 : 0 );
			const reach = axis === 0 ? ru : rv;
			const bars = Array.from( { length: count + 2 }, ( _, k ) => - reach + 2 * reach * k / ( count + 1 ) );
			faces.push( { axis, at: sign * ( axis === 0 ? rv : ru ), bars } );

		}

	}

	return faces;

}

// Which of a face's bars (corner to corner) a tie or crosstie holds: the corners, and any bar whose
// neighbour towards the first corner isn't held, or that's more than `unheld` clear of it [A23.3]
// 7.6.5.5, [ACI318] 25.7.2.3.
export function heldBars( bars, size, unheld ) {

	const held = bars.map( ( _, k ) => k === 0 || k === bars.length - 1 );
	for ( let k = 1; k < bars.length - 1; k ++ ) {

		if ( ! held[ k - 1 ] || bars[ k ] - bars[ k - 1 ] - db( size ) > unheld + 1e-9 ) held[ k ] = true;

	}

	return held;

}

// Whether a column's verticals go on up to lap the next lift's: lapAbove 'auto' (the default) laps
// them, but not through the grout and base plate on its top (grout, or anchor rods set in it:
// capped); true or false as set, true even then (rebarFlags warns that they'd hit the plate).
export function lapsAbove( p, capped = false ) {

	if ( p.lapAbove === true || p.lapAbove === false ) return p.lapAbove;
	return !! p.lapAbove && ! ( p.grout > 0 ) && ! capped;

}

// A column: its verticals inside its ties (or hoops, or a spiral) from the bottom (or the pad's top,
// lapping its dowels) to the top plus a compression lap for the next lift; ties the first half a
// spacing up, with crossties where a bar's too far from a held one; dowels from a pad under it.
function columnBars( ctx, p, on ) {

	const round = p.section === 'round';
	const [ bd, td ] = [ db( p.barSize ), db( p.tieSize ) ];
	const side = coverOf( ctx, p, { member: 'beam-column', size: p.barSize } );
	const footing = footingBottom( on );
	const bottom = footing ? 0 : p.levelBy === 'ground' ? coverOf( ctx, p, { member: 'beam-column', face: 'earth', size: p.barSize } ) : side;
	ctx.covers = { bottom: footing ? side : bottom, sides: side, top: side };
	const lap = compressionLap( p.barSize, { code: ctx.code } );
	if ( p.barCount ) ctx.compression[ p.barSize ] = lap;
	// Nothing is cast on a pedestal topped with grout or set with anchor rods (capped): its bars stop
	// under its top, not up through the base plate.
	const top = lapsAbove( p, ctx.capped ) ? p.height + lap : p.height - side;
	// The verticals' centres on plan.
	let spots = [];
	if ( round ) {

		const r = p.width / 2 - side - td - bd / 2;
		spots = Array.from( { length: p.barCount }, ( _, k ) => [ r * Math.cos( 2 * Math.PI * k / p.barCount + Math.PI / 2 ), r * Math.sin( 2 * Math.PI * k / p.barCount + Math.PI / 2 ) ] );

	} else if ( p.barCount ) {

		const [ ru, rv ] = [ p.width / 2 - side - td - bd / 2, columnLength( p ) / 2 - side - td - bd / 2 ];
		const seen = new Set();
		for ( const face of cageBars( p, ru, rv ) ) {

			for ( const b of face.bars ) {

				const spot = face.axis === 0 ? [ b, face.at ] : [ face.at, b ];
				const key = spot.map( x => x.toFixed( 4 ) ).join();
				if ( seen.has( key ) ) continue;
				seen.add( key );
				spots.push( spot );

			}

		}

		spots = spots.slice( 0, Math.max( p.barCount, 4 ) );

	}

	const y0 = footing ? 0 : bottom;
	for ( const spot of spots ) ctx.add( p.barSize, 'straight', { A: top - y0 }, 'verticals', [ [ ...spot, y0 ], [ ...spot, top ] ] );
	// The ties (or hoops), where they go up it.
	const tieTop = p.height - side;
	if ( round && p.tieType === 'spiral' ) {

		const pitch = spiralPitch( p );
		const r = p.width / 2 - side - td / 2;
		const turns = ( tieTop - y0 ) / pitch + 2 * SPIRAL.ends;
		const run = [];
		const steps = Math.ceil( turns * 24 );
		for ( let k = 0; k <= steps; k ++ ) {

			const t = turns * k / steps;
			// The end turns flat, at the bottom and the top.
			const y = Math.min( tieTop, Math.max( y0 + side / 2, y0 + side / 2 + ( t - SPIRAL.ends ) * pitch ) );
			run.push( [ r * Math.cos( 2 * Math.PI * t ), r * Math.sin( 2 * Math.PI * t ), y ] );

		}

		ctx.add( p.tieSize, 'spiral', { D: 2 * r + td, pitch, turns: Math.round( turns * 10 ) / 10 }, `spiral, ${ sizeText( pitch, p.code ) } pitch`, run );
		return dowels( ctx, p, footing, spots, lap );

	}

	const at = p.tieAt > 0 ? p.tieAt : tieSpacingMost( p );
	const rows = [];
	for ( let y = at / 2; y <= p.height - at / 2 + 1e-6; y += at ) rows.push( y );
	if ( ! rows.length || rows[ rows.length - 1 ] < p.height - at / 2 - 1e-6 ) rows.push( p.height - at / 2 );
	const hook135 = hookLeg( p.tieSize, 135 );
	if ( round ) {

		const r = p.width / 2 - side - td / 2;
		const ring = Array.from( { length: 41 }, ( _, k ) => [ r * Math.cos( 2 * Math.PI * k / 40 ), r * Math.sin( 2 * Math.PI * k / 40 ) ] );
		for ( const y of rows ) ctx.add( p.tieSize, 'hoop', { D: 2 * r + td }, 'hoops', ring.map( ( [ u, v ] ) => [ u, v, y ] ) );
		return dowels( ctx, p, footing, spots, lap );

	}

	// Ties: closed, their 135° hooks at a corner bent in round the bar there.
	const [ hu, hv ] = [ p.width / 2 - side - td / 2, columnLength( p ) / 2 - side - td / 2 ];
	const [ A, B ] = [ 2 * hu + td, 2 * hv + td ];
	const hookIn = hook135 / Math.SQRT2;
	for ( const y of rows ) {

		ctx.add( p.tieSize, 'tie', { A, B }, 'ties', [ [ - hu + hookIn, hv - hookIn, y ], [ - hu, hv, y ], [ hu, hv, y ], [ hu, - hv, y ], [ - hu, - hv, y ], [ - hu, hv, y + td ], [ - hu + hookIn, hv - hookIn, y + td ] ] );

	}

	// Crossties: one across the column at each held bar between corners (the faces opposite paired).
	const [ ru, rv ] = [ p.width / 2 - side - td - bd / 2, columnLength( p ) / 2 - side - td - bd / 2 ];
	const held = { 0: new Set(), 1: new Set() };
	if ( p.barCount ) {

		for ( const face of cageBars( p, ru, rv ) ) {

			const flags = heldBars( face.bars, p.barSize, UNHELD[ ctx.code ] );
			face.bars.forEach( ( b, k ) => {

				if ( flags[ k ] && k > 0 && k < face.bars.length - 1 ) held[ face.axis ].add( b.toFixed( 4 ) );

			} );

		}

	}

	// A crosstie's 90° end is a tie hook: 6 db on 10M to 15M (#3 to #5).
	const hook90 = hookLeg( p.tieSize, 90, { tie: true } );
	for ( const y of rows ) {

		for ( const axis of [ 0, 1 ] ) {

			for ( const b of held[ axis ] ) {

				const c = Number( b );
				// Across the column, square to the faces it holds: along v for the faces along u.
				const reach = axis === 0 ? hv : hu;
				const yy = y + td * ( axis + 1 );
				const ends = axis === 0 ? [ [ c, - reach ], [ c, reach ] ] : [ [ - reach, c ], [ reach, c ] ];
				ctx.add( p.tieSize, 'crosstie', { A: 2 * reach + td, B: hook135, C: hook90 }, 'crossties', [ [ ...ends[ 0 ], yy ], [ ...ends[ 1 ], yy ] ] );

			}

		}

	}

	return dowels( ctx, p, footing, spots, lap );

}

// A column's dowels from the pad under it: an L by each vertical, its foot hooked on the pad's bottom
// mat (pointing out from the column's middle), a compression lap up past the pad's top.
// Dowels given for its top (dowelFace 'top': add_concrete's dowels, the P panel) are the ones cast
// into the footing (dowel-design.js), in place of these.
export const dowelsGiven = p => p.dowelFace === 'top';

function dowels( ctx, p, footing, spots, lap ) {

	if ( ! footing || dowelsGiven( p ) ) return;
	const bd = db( p.barSize );
	const foot = footing.depth - footing.cover - footing.layers - bd / 2;
	const hook = hookOut( p.barSize );
	for ( const spot of spots ) {

		const out = Math.hypot( ...spot ) || 1;
		const dir = [ spot[ 0 ] / out, spot[ 1 ] / out ];
		// Beside its vertical, round the cage.
		const at = [ spot[ 0 ] - dir[ 1 ] * bd, spot[ 1 ] + dir[ 0 ] * bd ];
		ctx.add( p.barSize, 'L', { A: foot + bd / 2 + lap, B: hook }, 'dowels into the pad', [ [ ...at, lap ], [ ...at, - foot ], [ at[ 0 ] + dir[ 0 ] * ( hook - bd / 2 ), at[ 1 ] + dir[ 1 ] * ( hook - bd / 2 ), - foot ] ] );

	}

}

// Each bar's length out to out (m), as a detailer's list gives it: its legs, the hooks' extensions in
// them, no deductions for the bends. A tie's two hooks at 135°; a crosstie's one at 135° and one at
// 90°; a hoop's and a spiral's as worked out with them.
function lengthOf( size, shape, legs ) {

	if ( shape === 'tie' ) return 2 * ( legs.A + legs.B ) + 2 * hookLeg( size, 135 );
	// Round its centreline, the overlap and two 135° hooks; a spiral's turns up its pitch.
	if ( shape === 'hoop' ) return Math.PI * ( legs.D - db( size ) ) + HOOP_OVERLAP + 2 * hookLeg( size, 135 );
	if ( shape === 'spiral' ) return legs.turns * Math.hypot( Math.PI * ( legs.D - db( size ) ), legs.pitch );
	if ( shape === 'crosstie' ) return legs.A + legs.B + legs.C;
	if ( shape === 'U' ) return legs.A + legs.B + legs.C;
	if ( shape === 'L' ) return legs.A + legs.B;
	return legs.A;

}

// The bars grouped by size, shape and legs (to 5 mm), marked in turn (`F1-1`, `F1-2`...), with the
// mass by size, the laps and covers in mm, the run drawn for each bar.
function finish( ctx, params ) {

	const groups = new Map();
	const key5 = legs => Object.entries( legs ).map( ( [ k, x ] ) => `${ k }${ Math.round( x / 0.005 ) }` ).join();
	for ( const bar of ctx.list ) {

		const key = `${ bar.size }|${ bar.shape }|${ key5( bar.legs ) }`;
		if ( ! groups.has( key ) ) groups.set( key, { size: bar.size, shape: bar.shape, legs: bar.legs, wheres: {}, runs: [] } );
		const group = groups.get( key );
		group.wheres[ bar.where ] = ( group.wheres[ bar.where ] ?? 0 ) + 1;
		group.runs.push( bar.run.map( ( [ u, v, y ] ) => [ round( u, 4 ), round( y, 4 ), round( - v, 4 ) ] ) );

	}

	const mass = {};
	const bars = [ ...groups.values() ].map( ( group, k ) => {

		const legs = Object.fromEntries( Object.entries( group.legs ).map( ( [ name, x ] ) => [ name, name === 'turns' ? x : round( x, 3 ) ] ) );
		const length = round( lengthOf( group.size, group.shape, group.legs ), 3 );
		const count = group.runs.length;
		mass[ group.size ] = ( mass[ group.size ] ?? 0 ) + count * length * barOf( group.size ).kg;
		return { mark: `${ ctx.label }-${ k + 1 }`, size: group.size, shape: group.shape, legs, length, count, where: Object.keys( group.wheres ).join( '; ' ), wheres: group.wheres, runs: group.runs };

	} );
	for ( const size of Object.keys( mass ) ) mass[ size ] = round( mass[ size ], 1 );
	const total = round( Object.values( mass ).reduce( ( sum, kg ) => sum + kg, 0 ), 1 );
	const count = bars.reduce( ( sum, bar ) => sum + bar.count, 0 );
	// To the tenth of a millimetre: ACI's covers are whole inches and halves.
	const mm = x => Math.round( x * 10000 ) / 10;
	return {
		bars,
		chairs: ctx.chairs.map( ( [ u, v, y0, y1 ] ) => [ round( u, 4 ), round( y0, 4 ), round( - v, 4 ), round( y1, 4 ) ] ),
		covers: { bottom: mm( ctx.covers.bottom ), sides: mm( ctx.covers.sides ), top: mm( ctx.covers.top ) },
		laps: roundAll( ctx.laps ),
		topLaps: roundAll( ctx.topLaps ),
		compression: roundAll( ctx.compression ),
		mass,
		total,
		count,
		sheet: count > DRAWN_MOST,
		code: ctx.code,
		flags: [],
	};

}

// --- the checks ------------------------------------------------------------------------------------

// Each code's sources, for the flags.
const SOURCE = {
	csa: { cover: 'CSA A23.1-19 Table 17', clear: 'CSA A23.1-19 6.6.5.2', most: 'CSA A23.3-19 7.4.1.2, 14.1.8 (verify)', least: 'CSA A23.3-19 7.8.1, 14.1.8 (verify)', column: 'CSA A23.3-19 10.9', curtains: 'CSA A23.3-19 14.1.8 (verify)', hook: 'CSA A23.3-19 12.5', compression: 'CSA A23.3-19 12.3', ties: 'CSA A23.3-19 7.6.5', spiral: 'CSA A23.3-19 7.6.4', lap: 'CSA A23.3-19 12.15' },
	aci: { cover: 'ACI 318-19 Table 20.5.1.3.1', clear: 'ACI 318-19 25.2', most: 'ACI 318-19 7.7.2.3, 11.7.2.1', least: 'ACI 318-19 7.6.1, 11.6.1', column: 'ACI 318-19 10.6.1, 10.7.3.1', curtains: 'ACI 318-19 11.7.2.3', hook: 'ACI 318-19 25.4.3 (318-14 form, verify)', compression: 'ACI 318-19 25.4.9', ties: 'ACI 318-19 25.7.2', spiral: 'ACI 318-19 25.7.3', lap: 'ACI 318-19 25.5.2' },
};
// The least steel, as a share of the concrete: slabs and footings each way, a wall's verticals and
// horizontals (ACI's for #5 and smaller; 0.0015 and 0.0025 larger), a column's [A23.3] 7.8.1, 14.1.8,
// 10.9 (verify); [ACI318] 7.6.1, 11.6.1, 10.6.1.
const LEAST_STEEL = { csa: { slab: 0.002, vertical: 0.0015, horizontal: 0.002 }, aci: { slab: 0.0018, vertical: 0.0012, horizontal: 0.002, verticalLarge: 0.0015, horizontalLarge: 0.0025 } };
// A column's steel, least and most, and the most where its bars are lapped (a note).
const COLUMN_STEEL = { least: 0.01, most: 0.08, lapped: 0.04 };
// The most spacing in slabs, footings and walls: three times the thickness, and 500 mm (CSA) or 18
// in (ACI).
const MOST_APART = { csa: 0.5, aci: 18 * INCH };

// What the bars' detailing checks say: [ { id, level ('stop' | 'warn' | 'note'), text, source } ].
// `on` is the footing a wall or column stands on ({ params }), for its dowels. Nothing here checks
// the bars for their loads: that's the structural engineer's.
export function rebarFlags( kind, params, shape, plan, { on = null, capped = false } = {} ) {

	const flags = [];
	const code = params.code === 'aci' ? 'aci' : 'csa';
	const src = SOURCE[ code ];
	const add = ( id, level, text, source ) => flags.push( { id, level, text, source } );
	// Sizes as the pour's code writes them: mm by CSA, inches by ACI.
	const mm = m => sizeText( m, code );
	// A least clear spacing, up to the next mm by CSA.
	const leastText = m => code === 'aci' ? mm( m ) : `${ Math.ceil( m * 1000 - 1e-6 ) } mm`;
	const pct = x => `${ ( x * 100 ).toFixed( 2 ).replace( /0$/, '' ) } %`;
	if ( ! plan.bars.length ) {

		add( 'no-bars', 'note', 'No bars in it: plain concrete. Whether it needs any is the structural engineer\'s call.', 'tool default' );
		return flags;

	}

	// A cover set under the table's, on the faces it's set for.
	if ( params.cover > 0 ) {

		const member = kind === COLUMN ? 'beam-column' : 'slab-wall';
		const face = kind === FOOTING ? 'earth' : 'formed';
		const size = plan.bars.reduce( ( big, bar ) => db( bar.size ) > db( big ) ? bar.size : big, plan.bars[ 0 ].size );
		const least = coverFor( { code, exposure: params.exposure, member, face, size } );
		if ( params.cover < least - 1e-6 ) add( 'cover-low', 'warn', `${ mm( params.cover / 1000 ) } cover is under the ${ mm( least / 1000 ) } ${ face === 'earth' ? 'cast against and exposed to the earth' : `exposure ${ params.exposure } needs ${ kind === COLUMN ? 'in a column' : kind === SLAB ? 'in a slab' : 'in a wall' }` }: the bars would rust out sooner, or the concrete spall.`, src.cover );

	}

	// Clear spacing between parallel bars, least and most.
	const tight = [];
	const wide = [];
	const least = ( size, column = false ) => clearSpacing( size, { code, aggregate: params.aggregate, column } );
	const most = h => Math.min( 3 * h, MOST_APART[ code ] );
	const spaced = ( name, size, at, h ) => {

		if ( ! ( at > 0 ) ) return;
		if ( at - db( size ) < least( size ) - 1e-6 ) tight.push( `${ name } ${ size } at ${ mm( at ) } (${ mm( at - db( size ) ) } clear, ${ leastText( least( size ) ) } the least)` );
		if ( h && at > most( h ) + 1e-6 ) wide.push( `${ name } at ${ mm( at ) } (${ mm( most( h ) ) } the most)` );

	};
	const steel = [];
	const share = ( name, size, at, h, wanted ) => {

		if ( ! ( at > 0 ) ) return;
		const ratio = barOf( size ).area / 1e6 / at / h;
		if ( ratio < wanted - 1e-9 ) steel.push( `${ name } ${ size } at ${ mm( at ) }: ${ steelText( barOf( size ).area / at, code ) }, ${ pct( ratio ) } of the concrete, under ${ pct( wanted ) } (${ steelText( wanted * h * 1e6, code ) })` );

	};
	if ( kind === FOOTING && params.shape === 'pad' ) {

		spaced( 'the mat', params.matSize, params.matAt, params.depth );
		spaced( 'the top mat', params.matSize, params.topMatAt, params.depth );
		share( 'the mat, each way:', params.matSize, params.matAt, params.depth, LEAST_STEEL[ code ].slab );

	} else if ( kind === FOOTING ) {

		const cover = plan.covers.sides / 1000;
		if ( params.longCount > 1 ) {

			const apart = ( params.width - 2 * cover - db( params.longSize ) ) / ( params.longCount - 1 );
			spaced( 'the bars along', params.longSize, apart, null );

		}

		spaced( 'the cross bars', params.crossSize, params.crossAt, params.depth );
		const ratio = params.longCount * barOf( params.longSize ).area / 1e6 / ( params.width * params.depth );
		if ( params.longCount && ratio < LEAST_STEEL[ code ].slab - 1e-9 ) steel.push( `the bars along, ${ params.longCount }-${ params.longSize }: ${ pct( ratio ) } of its ${ mm( params.width ) } × ${ mm( params.depth ) } section, under ${ pct( LEAST_STEEL[ code ].slab ) }` );

	} else if ( kind === WALL ) {

		const curtains = curtainsOf( params );
		spaced( 'verticals', params.vertSize, params.vertAt, params.thickness );
		spaced( 'horizontals', params.horizSize, params.horizAt, params.thickness );
		const large = size => db( size ) > 0.017;
		const rule = LEAST_STEEL[ code ];
		const v = code === 'aci' && large( params.vertSize ) ? rule.verticalLarge : rule.vertical;
		const h = code === 'aci' && large( params.horizSize ) ? rule.horizontalLarge : rule.horizontal;
		share( 'verticals', params.vertSize, params.vertAt / curtains, params.thickness, v );
		share( 'horizontals', params.horizSize, params.horizAt / curtains, params.thickness, h );
		const two = TWO_CURTAINS[ code ];
		if ( curtains === 1 && params.thickness > two + 1e-9 ) add( 'curtains', 'warn', `One curtain of bars in a ${ mm( params.thickness ) } wall: over ${ mm( two ) } a wall wants a curtain at each face.`, src.curtains );
		if ( curtains === 2 ) {

			const room = 2 * ( plan.covers.sides / 1000 + db( params.horizSize ) + db( params.vertSize ) ) + least( params.vertSize );
			if ( room > params.thickness + 1e-6 ) add( 'wall-fit', 'stop', `Two curtains don't fit ${ mm( params.thickness ) }: two covers, two layers of bars each and the space between take ${ mm( room ) }. Thicken it, or one curtain, or smaller bars.`, src.clear );

		}

	} else if ( kind === SLAB ) {

		spaced( 'the bottom mat', params.botSize, params.botAt, params.thickness );
		spaced( 'the top mat', params.topSize, params.topAt, params.thickness );
		// Each way, the mats together.
		const area = ( params.botAt > 0 ? barOf( params.botSize ).area / params.botAt : 0 ) + ( params.topAt > 0 ? barOf( params.topSize ).area / params.topAt : 0 );
		const wanted = LEAST_STEEL[ code ].slab;
		if ( area / 1e6 / params.thickness < wanted - 1e-9 ) steel.push( `each way: ${ steelText( area, code ) }, ${ pct( area / 1e6 / params.thickness ) } of the concrete, under ${ pct( wanted ) } (${ steelText( wanted * params.thickness * 1e6, code ) })` );

	} else if ( kind === COLUMN ) {

		const round = params.section === 'round';
		const fewest = round ? 6 : 4;
		if ( params.barCount < fewest ) add( 'column-bars', 'stop', `${ params.barCount } bar${ params.barCount === 1 ? '' : 's' }: a ${ round ? 'round' : 'tied' } column wants ${ fewest } at least.`, src.column );
		const area = params.barCount * barOf( params.barSize ).area / 1e6;
		const ratio = area / shape.area;
		if ( params.barCount && ratio < COLUMN_STEEL.least - 1e-9 ) add( 'steel-low', 'stop', `${ params.barCount }-${ params.barSize } is ${ pct( ratio ) } of its section: a column wants ${ pct( COLUMN_STEEL.least ) } at least.`, src.column );
		if ( ratio > COLUMN_STEEL.most + 1e-9 ) add( 'steel-high', 'stop', `${ params.barCount }-${ params.barSize } is ${ pct( ratio ) } of its section: over the ${ pct( COLUMN_STEEL.most ) } most. Fewer or smaller bars, or a bigger column.`, src.column );
		else if ( lapsAbove( params, capped ) && ratio > COLUMN_STEEL.lapped + 1e-9 ) add( 'steel-high', 'note', `${ pct( ratio ) } of its section, lapped for the next lift: ${ pct( 2 * ratio ) } at the laps. Over ${ pct( COLUMN_STEEL.lapped ) } the laps crowd it; mechanical splices, or lap them staggered.`, src.column );
		if ( params.lapAbove === true && params.barCount && ( params.grout > 0 || capped ) ) add( 'lap-above-plate', 'warn', `Its verticals are lapped above as set, up through the ${ params.grout > 0 ? 'grout' : 'anchor rods\' base plate' } on its top: they'd hit the plate. Set them to stop under its top (verticals lapped above: auto or no), or have the plate detailed round them.`, src.column );
		if ( params.lapAbove === 'auto' && params.barCount && ! lapsAbove( params, capped ) ) add( 'no-lap-above', 'note', `Its verticals stop ${ mm( coverOf( { code }, params, { member: 'beam-column', size: params.barSize } ) ) } under its top, not lapped above: ${ params.grout > 0 ? 'grout' : 'anchor rods' } on it, so no lift is cast on it. Hooked or headed tops if the engineer wants them developed there.`, src.column );
		// The verticals' clear spacing round the cage.
		const verticals = plan.bars.find( bar => bar.where.startsWith( 'verticals' ) );
		if ( verticals && verticals.runs.length > 1 ) {

			const spots = verticals.runs.map( run => [ run[ 0 ][ 0 ], run[ 0 ][ 2 ] ] );
			let closest = Infinity;
			for ( let i = 0; i < spots.length; i ++ ) for ( let j = i + 1; j < spots.length; j ++ ) closest = Math.min( closest, Math.hypot( spots[ i ][ 0 ] - spots[ j ][ 0 ], spots[ i ][ 1 ] - spots[ j ][ 1 ] ) );
			const clear = closest - db( params.barSize );
			if ( clear < least( params.barSize, true ) - 1e-6 ) tight.push( `the verticals ${ mm( clear ) } clear (${ leastText( least( params.barSize, true ) ) } the least)` );

		}

		// Ties: their size, spacing, or a spiral's pitch.
		// ACI: #3 round #10 and smaller, #4 round #11 and larger [ACI318] 25.7.2.2; CSA: at least 30 %
		// of the largest vertical's diameter [A23.3] 7.6.5.1, so 10M round up to 35M, 15M round 45M,
		// 20M round 55M.
		const needs = code === 'aci' ? ( db( params.barSize ) > 0.0355 ? '#4' : '#3' ) : Object.keys( BAR_SIZES.csa ).find( size => db( size ) >= 0.3 * db( params.barSize ) - 1e-9 );
		if ( db( params.tieSize ) < db( needs ) - 1e-6 ) add( 'tie-size', 'warn', `${ params.tieSize } ties round ${ params.barSize } bars: ${ needs } at least.`, src.ties );
		if ( round && params.tieType === 'spiral' ) {

			const clear = spiralPitch( params ) - db( params.tieSize );
			if ( clear < SPIRAL.least[ code ] - 1e-6 || clear > SPIRAL.most[ code ] + 1e-6 ) add( 'spiral-pitch', 'warn', `The spiral's clear pitch is ${ mm( clear ) }: it wants ${ mm( SPIRAL.least[ code ] ) } to ${ mm( SPIRAL.most[ code ] ) }.`, src.spiral );

		} else if ( params.tieAt > 0 && params.tieAt > tieSpacingMost( params ) + 1e-6 ) add( 'tie-spacing', 'warn', `Ties ${ mm( params.tieAt ) } apart: ${ mm( tieSpacingMost( params ) ) } the most (16 bar diameters, 48 tie diameters, its least side).`, src.ties );

	}

	if ( tight.length ) add( 'spacing-tight', 'warn', `Too close for the concrete to get between: ${ tight.join( '; ' ) }.`, src.clear );
	if ( wide.length ) add( 'spacing-wide', 'warn', `Too far apart: ${ wide.join( '; ' ) }.`, src.most );
	if ( steel.length ) add( 'steel-low', 'warn', `Less steel than the least: ${ steel.join( '; ' ) }.`, src.least );

	// Dowels: a wall's hooked into its footing, a column's developed in compression in its pad.
	const footing = footingBottom( on );
	if ( footing && kind === WALL && params.dowels && params.vertAt > 0 && ! dowelsGiven( params ) ) {

		const room = footing.depth - footing.cover - footing.layers;
		const hook = hookEmbedment( params.vertSize, { code, fc: footing.fc, confined: true } );
		if ( hook > room + 1e-6 ) {

			const depth = roundUpSize( hook + footing.cover + footing.layers, code );
			const fits = Object.keys( BAR_SIZES[ code ] ).filter( size => hookEmbedment( size, { code, fc: footing.fc, confined: true } ) <= room + 1e-6 ).pop();
			add( 'dowel-hook', 'warn', `The dowels' hooks need ${ mm( hook ) } in the footing and it gives ${ mm( room ) } (its ${ mm( footing.depth ) } less its cover and bottom bars): deepen it to ${ mm( depth ) }${ fits ? `, or ${ fits } dowels` : '' }.`, src.hook );

		}

	}

	if ( footing && kind === COLUMN && params.barCount && ! dowelsGiven( params ) ) {

		const room = footing.depth - footing.cover - footing.layers;
		const needed = compressionDevelopment( params.barSize, { code, fc: footing.fc } );
		if ( needed > room + 1e-6 ) add( 'dowel-compression', 'warn', `The dowels need ${ mm( needed ) } in the pad to develop in compression and it gives ${ mm( room ) } (its ${ mm( footing.depth ) } less its cover and mat): deepen it to ${ mm( roundUpSize( needed + footing.cover + footing.layers, code ) ) }, or smaller bars.`, src.compression );

	}

	// A corner bar's lap longer than the leg it's in.
	if ( ( kind === WALL || ( kind === FOOTING && params.shape !== 'pad' ) ) && params.points?.length > 2 ) {

		const size = kind === WALL ? params.horizSize : params.longSize;
		const lap = kind === WALL ? plan.topLaps[ size ] : plan.laps[ size ];
		const loop = isLoop( params.points );
		const legs = legsOf( loop ? params.points.slice( 0, - 1 ) : params.points, loop ).filter( leg => leg.length >= SHORTEST_LEG );
		const short = legs.filter( leg => lap && leg.length < lap - 1e-6 );
		if ( short.length ) add( 'lap-room', 'warn', `${ short.length === 1 ? 'A leg is' : `${ short.length } legs are` } shorter than the ${ mm( lap ) } lap the corner bars need: bend the bars round the corners there instead.`, src.lap );

	}

	return flags;

}

// --- the bar list --------------------------------------------------------------------------------

// A pour's bar list: [ { mark, size, count, length (m), shape, code (RSIC, or ACI SP-66 by ACI), legs,
// mass (kg), where } ], a row a mark (one size, shape and set of legs), the largest bars first, then
// by mark. Marked with `label` where it's given (the pour's label, a dash, a number in turn).
export function barList( plan, label = null ) {

	const number = mark => Number( mark.split( '-' ).pop() );
	const rows = plan.bars.map( bar => ( {
		mark: label ? `${ label }-${ number( bar.mark ) }` : bar.mark,
		size: bar.size,
		count: bar.count,
		length: bar.length,
		shape: bar.shape,
		code: SHAPE_CODES[ bar.shape ]?.[ plan.code === 'aci' ? 'aci' : 'rsic' ] ?? '',
		legs: bar.legs,
		mass: round( bar.count * bar.length * barOf( bar.size ).kg, 1 ),
		where: bar.where,
	} ) );
	return rows.sort( ( a, b ) => barOf( b.size ).db - barOf( a.size ).db || number( a.mark ) - number( b.mark ) );

}

// The list's totals: { bySize: { size: { count, metres, kg } }, kg, lb }, the sizes largest first.
export function barTotals( rows ) {

	const bySize = {};
	for ( const row of [ ...rows ].sort( ( a, b ) => barOf( b.size ).db - barOf( a.size ).db ) ) {

		const t = bySize[ row.size ] ?? ( bySize[ row.size ] = { count: 0, metres: 0, kg: 0 } );
		t.count += row.count;
		t.metres += row.count * row.length;
		t.kg += row.count * row.length * barOf( row.size ).kg;

	}

	for ( const t of Object.values( bySize ) ) Object.assign( t, { metres: round( t.metres, 2 ), kg: round( t.kg, 1 ) } );
	const kg = round( Object.values( bySize ).reduce( ( sum, t ) => sum + t.kg, 0 ), 1 );
	return { bySize, kg, lb: Math.round( kg / LB ) };

}

// Every pour's rows together, with their totals by size: [ { label, plan } ] -> { rows, totals }.
// Pours sharing a label (two unlabelled walls both W, or a label typed twice) get a letter each in
// turn, W1a and W1b, so no two marks in the list are the same.
export function projectBarList( pours ) {

	const counts = {};
	for ( const { label, plan } of pours ) {

		const name = label || plan.bars[ 0 ]?.mark.replace( /-\d+$/, '' ) || '';
		counts[ name ] = ( counts[ name ] ?? 0 ) + 1;

	}

	const seen = {};
	const rows = pours.flatMap( ( { label, plan } ) => {

		const name = label || plan.bars[ 0 ]?.mark.replace( /-\d+$/, '' ) || '';
		if ( counts[ name ] < 2 ) return barList( plan, label );
		const k = seen[ name ] = ( seen[ name ] ?? 0 ) + 1;
		return barList( plan, `${ name }${ letters( k - 1 ) }` );

	} );
	return { rows, totals: barTotals( rows ) };

}

// 0 -> a, 25 -> z, 26 -> aa.
const letters = i => i < 26 ? String.fromCharCode( 97 + i ) : letters( Math.floor( i / 26 ) - 1 ) + letters( i % 26 );

// A length in feet and inches to the inch: 9.85 -> 32'-4".
export function feetInches( m ) {

	let inches = Math.round( m / INCH );
	const feet = Math.floor( inches / 12 );
	inches -= feet * 12;
	return `${ feet }'-${ inches }"`;

}

// "9.85 m (32'-4")"; by ACI, the feet first.
export function lengthText( m, code = 'csa' ) {

	return code === 'aci' ? `${ feetInches( m ) } (${ m.toFixed( 2 ) } m)` : `${ m.toFixed( 2 ) } m (${ feetInches( m ) })`;

}

// The list as CSV, a header row first: Mark, Size, Count, Length (m), Length (ft-in), Shape, Code
// (only where a row has one: SHAPE_CODES are blank until they're checked, and an empty column would
// read as an oversight), the legs A to D (m; a spiral's pitch and turns in Where), Mass (kg), Where.
// Then the totals by size.
export function barListCsv( rows ) {

	const cell = value => {

		const text = String( value ?? '' );
		return /[",\n]/.test( text ) ? `"${ text.replace( /"/g, '""' ) }"` : text;

	};
	const coded = rows.some( row => row.code );
	const code = value => coded ? [ value ] : [];
	const lines = [ [ 'Mark', 'Size', 'Count', 'Length (m)', 'Length (ft-in)', 'Shape', ...code( 'Code' ), 'A', 'B', 'C', 'D', 'Mass (kg)', 'Where' ] ];
	for ( const row of rows ) {

		const legs = [ 'A', 'B', 'C', 'D' ].map( k => row.legs[ k ] === undefined ? '' : row.legs[ k ].toFixed( 3 ) );
		const where = row.shape === 'spiral' ? `${ row.where } (${ row.legs.turns } turns)` : row.where;
		lines.push( [ row.mark, row.size, row.count, row.length.toFixed( 3 ), feetInches( row.length ), row.shape, ...code( row.code ), ...legs, row.mass.toFixed( 1 ), where ] );

	}

	const totals = barTotals( rows );
	for ( const [ size, t ] of Object.entries( totals.bySize ) ) lines.push( [ 'Total', size, t.count, t.metres.toFixed( 2 ), '', '', ...code( '' ), '', '', '', '', t.kg.toFixed( 1 ), '' ] );
	lines.push( [ 'Total', 'all', '', '', '', '', ...code( '' ), '', '', '', '', totals.kg.toFixed( 1 ), `${ totals.lb } lb` ] );
	return lines.map( line => line.map( cell ).join( ',' ) ).join( '\n' ) + '\n';

}

// { size: m } to the millimetre.
const roundAll = lengths => Object.fromEntries( Object.entries( lengths ).map( ( [ size, m ] ) => [ size, round( m, 3 ) ] ) );

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}
