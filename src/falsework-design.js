// A suspended slab's falsework, laid out from what it carries: a ply deck on joists, the joists on
// stringers, the stringers in the heads of post shores (steel or aluminium) or on frame towers, each
// shore or frame leg standing on a mudsill on the ground under it (dug or not), edge forms round the
// outline and the drops' sides, and reshores for the levels below. Or, for a slab on grade, edge
// boards on stakes only. Each plan lists the members where a crew would set them
// (formwork-runs.js draws them), what to order, a one-line summary and the flags. No scene, no DOM
// and no three.js: the editor (concrete.js), the MCP server and the tests (scripts/test-concrete.mjs)
// all read the same plan. docs/concrete.md explains it.
//
// A planning aid, not a falsework design: the grid comes from published capacities and the standard
// three-span checks ([SP4], [APA]); falsework actually built is to the supplier's data and a
// professional engineer's design, as WorkSafeBC Part 20 and CSA S269.1 call for.
//
// Members are in the slab's frame: plan points [ u, v ] as its outline's are, heights y up from its
// soffit (the deck's top), so the shores reach down to the ground below zero.

import { BEAMS, DECK_OUT, EDGE_BRACKET, EDGE_IN, EDGE_OVER, FORM_LOAD, FRAMES, FRAME_GAPS, INCH, JOIST_IN, LEAST_LOAD, LIVE, LUMBER, PLY, SHEET_SIZE, SHORES, SILL, STEPS, slabDeadLoad, spanLimit, stepDown } from './concrete-sizes.js';
import { dropOutline } from './concrete-design.js';
import { footingForms } from './formwork-design.js';
import { insetPolygon, insidePolygon, winding } from './polygon.js';

// The slab's edge 3 m or more over the ground wants guardrails or other fall protection [P11] (verify
// the section).
const GUARDRAIL_FROM = 3;
// Lateral load on falsework [ACI347] 4.3: the larger of 1.46 kN/m of slab edge and 2 % of the dead load.
const LATERAL = { edge: 1.46, dead: 0.02 };
// A stringer runs out to this far in from the slab's edge, under the end joists (m, tool default).
const STRINGER_IN = 0.05;
// Pieces of joist or stringer shorter than this aren't drawn (m).
const SHORTEST = 0.1;
// A sill runs this far past the shores at its ends; one under two shores takes a fall of no more than
// SILL_STEP between them, else each has a short one SILL_SHORT long (m, tool default).
const SILL_PAST = 0.2;
const SILL_STEP = 0.15;
const SILL_SHORT = 0.6;
// Shores and frame legs are left out within this of a column's side (m, tool default: room for its
// forms and clamps).
const COLUMN_CLEAR = 0.3;

const SOURCES = {
	loads: 'ACI 347R-14 4.2.1; CSA S269.1 (verify)',
	spans: 'ACI SP-4 and APA V345 three-span checks; makers\' data for the beams (verify)',
	shores: 'makers\' data (verify)',
	sills: 'CSA S269.1; WorkSafeBC Part 20 (formwork and falsework) (verify)',
	lateral: 'ACI 347R-14 4.3',
	guardrail: 'WorkSafeBC Part 11 (fall protection, from 3 m: verify the section)',
	engineer: 'WorkSafeBC Part 20 (formwork and falsework); CSA S269.1',
	reshores: 'ACI 347.2R-17',
};

// --- loads and the grid --------------------------------------------------------------------------

// The vertical load on the deck, kPa [ACI347] 4.2.1: the slab's dead load (24 kN/m³ at 2400 kg/m³)
// `t` m thick, the forms' 0.5 and the live load (2.4, or 3.6 with motorized buggies), at least 4.8
// (6.0 with buggies). { dead, forms, live, total }.
export function slabLoad( t, { buggies = false, density = 2400 } = {} ) {

	const dead = slabDeadLoad( t, density );
	const live = buggies ? LIVE.buggies : LIVE.normal;
	const total = Math.max( dead + FORM_LOAD + live, buggies ? LEAST_LOAD.buggies : LEAST_LOAD.normal );
	return { dead, forms: FORM_LOAD, live, total };

}

// The shores' safe working load (kN) and sizes for a support.
export function shoresOf( support ) {

	return support === 'alu-shores' ? { kind: 'aluminium', ...SHORES.aluminium } : { kind: 'steel', ...SHORES.steel };

}

// The grid for post shores at w kPa: the deck's span sets the joists; the joists' span limits the
// stringers' spacing; for each stringer step within it, the shores' spacing is the smaller of the
// stringer's span (carrying w × its spacing) and the shore's safe load over w × the stringer
// spacing, rounded down; the pick is the one with the most area per shore (on a tie, the wider
// stringer spacing). { joists, stringers, shores, load (kN a shore), spans, fails }.
export function slabGrid( w, { beams = 'aluminium', support = 'post-shores' } = {} ) {

	const N = w * 1000;
	const beam = BEAMS[ beams ] ?? BEAMS.aluminium;
	const fails = [];
	const deck = spanLimit( N, PLY.plyform );
	let joists = stepDown( deck.span, STEPS.joists );
	if ( joists === null ) {

		fails.push( 'joists' );
		joists = STEPS.joists[ 0 ];

	}

	const joist = spanLimit( N * joists, beam.joist );
	const { swl } = shoresOf( support );
	let best = null;
	for ( const stringers of STEPS.stringers ) {

		if ( stringers > joist.span + 1e-9 ) continue;
		const stringer = spanLimit( N * stringers, beam.stringer );
		const shores = stepDown( Math.min( stringer.span, swl * 1000 / ( N * stringers ) ), STEPS.shores );
		if ( shores === null ) continue;
		const area = stringers * shores;
		if ( ! best || area > best.area + 1e-9 || ( Math.abs( area - best.area ) <= 1e-9 && stringers > best.stringers ) ) best = { stringers, shores, area, stringer };

	}

	if ( ! best ) {

		fails.push( 'shores' );
		best = { stringers: STEPS.stringers[ 0 ], shores: STEPS.shores[ 0 ], area: STEPS.stringers[ 0 ] * STEPS.shores[ 0 ], stringer: spanLimit( N * STEPS.stringers[ 0 ], beam.stringer ) };

	}

	return { joists, stringers: best.stringers, shores: best.shores, load: w * best.area, spans: { deck, joist, stringer: best.stringer }, fails };

}

// The grid for frame towers at w kPa: rows of frames 1.22 m wide (two leg lines, a stringer on each),
// the gap between rows the joists span; the frames along each row cross-braced 2.13 m apart, or
// 1.52 m where a leg's load or the stringer's span needs it. The widest gap that works at 2.13 m, else
// at 1.52. Each leg carries w × ( 1.22 + gap ) / 2 × the brace spacing. { joists, gap, brace, load (kN
// a leg), fails }.
export function frameGrid( w, { beams = 'aluminium' } = {} ) {

	const N = w * 1000;
	const beam = BEAMS[ beams ] ?? BEAMS.aluminium;
	const fails = [];
	const deck = spanLimit( N, PLY.plyform );
	const joists = stepDown( deck.span, STEPS.joists ) ?? STEPS.joists[ 0 ];
	if ( joists !== stepDown( deck.span, STEPS.joists ) ) fails.push( 'joists' );
	const joist = spanLimit( N * joists, beam.joist );
	for ( const brace of FRAMES.braces ) {

		for ( const gap of [ ...FRAME_GAPS ].reverse() ) {

			if ( gap > joist.span + 1e-9 ) continue;
			const tributary = ( FRAMES.width + gap ) / 2;
			const load = w * tributary * brace;
			const stringer = spanLimit( N * tributary, beam.stringer );
			if ( load <= FRAMES.leg + 1e-9 && stringer.span >= brace - 1e-9 ) return { joists, gap, brace, load, fails };

		}

	}

	fails.push( 'frames' );
	const [ gap, brace ] = [ FRAME_GAPS[ 0 ], FRAMES.braces[ FRAMES.braces.length - 1 ] ];
	return { joists, gap, brace, load: w * ( FRAMES.width + gap ) / 2 * brace, fails };

}

// The frames stacked to a height (m, from the sills to the stringers' underside): the fewest 1.83,
// 1.22 and 0.91 m frames that leave the base jacks and U-heads between their least and most
// together, the tallest such stack on a tie (the most 1.83s). [ heights, bottom to top, the tallest
// first ] or null where nothing fits.
export function frameStack( height ) {

	const [ least, most ] = FRAMES.jack;
	const [ tall, mid, short ] = FRAMES.heights;
	let best = null;
	for ( let a = 0; a <= 12; a ++ ) for ( let b = 0; b <= 2; b ++ ) for ( let c = 0; c <= 2; c ++ ) {

		const stack = a * tall + b * mid + c * short;
		const slack = height - stack;
		if ( a + b + c === 0 || slack < 2 * least - 1e-9 || slack > 2 * most + 1e-9 ) continue;
		if ( ! best || a + b + c < best.count || ( a + b + c === best.count && stack > best.stack + 1e-9 ) ) best = { stack, count: a + b + c, list: [ ...Array( a ).fill( tall ), ...Array( b ).fill( mid ), ...Array( c ).fill( short ) ] };

	}

	return best?.list ?? null;

}

// --- layout ----------------------------------------------------------------------------------------

// The slab's grid frame: s along its longest edge (where the stringers run), t across it.
function gridFrame( points ) {

	let best = 0, dir = [ 0, 1 ];
	for ( let i = 0, n = points.length; i < n; i ++ ) {

		const [ a, b ] = [ points[ i ], points[ ( i + 1 ) % n ] ];
		const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( length > best + 1e-6 ) {

			best = length;
			dir = [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ];

		}

	}

	// Pointing north or east, so a slab drawn either way round is laid out alike.
	if ( dir[ 1 ] < - 1e-9 || ( Math.abs( dir[ 1 ] ) <= 1e-9 && dir[ 0 ] < 0 ) ) dir = [ - dir[ 0 ], - dir[ 1 ] ];
	const [ dx, dy ] = dir;
	return {
		dir,
		across: [ dy, - dx ],
		toGrid: ( [ u, v ] ) => [ u * dx + v * dy, u * dy - v * dx ],
		toPlan: ( s, t ) => [ s * dx + t * dy, s * dy - t * dx ],
	};

}

// Where a line at t (along s) is inside a ring given in grid coordinates: [ [ s0, s1 ], ... ], in order.
function lineInside( ring, t ) {

	const crossings = [];
	for ( let i = 0, n = ring.length; i < n; i ++ ) {

		const [ a, b ] = [ ring[ i ], ring[ ( i + 1 ) % n ] ];
		if ( ( a[ 1 ] > t ) === ( b[ 1 ] > t ) ) continue;
		crossings.push( a[ 0 ] + ( t - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) * ( b[ 0 ] - a[ 0 ] ) );

	}

	crossings.sort( ( x, y ) => x - y );
	const out = [];
	for ( let k = 0; k + 1 < crossings.length; k += 2 ) if ( crossings[ k + 1 ] - crossings[ k ] > 1e-6 ) out.push( [ crossings[ k ], crossings[ k + 1 ] ] );
	return out;

}

// Where a line at t is inside the ring with `margin` either side of it inside too: a line along a
// notch's edge stops where the slab does on its other side.
function lineWithin( ring, t, margin ) {

	let list = lineInside( ring, t );
	for ( const t2 of [ t - margin, t + margin ] ) {

		const other = lineInside( ring, t2 );
		list = list.flatMap( ( [ a, b ] ) => other.map( ( [ c, d ] ) => [ Math.max( a, c ), Math.min( b, d ) ] ) ).filter( ( [ a, b ] ) => b - a > 1e-6 );

	}

	return list;

}

// The parts of the intervals `list` not in `minus`.
function subtract( list, minus ) {

	let out = list.map( piece => [ ...piece ] );
	for ( const [ c, d ] of minus ) out = out.flatMap( ( [ a, b ] ) => [ [ a, Math.min( b, c ) ], [ Math.max( a, d ), b ] ] ).filter( ( [ a, b ] ) => b - a > 1e-6 );
	return out;

}

// n positions spread evenly from a to b (one: the middle).
function spread( a, b, n ) {

	if ( n <= 1 || b - a < 1e-9 ) return [ ( a + b ) / 2 ];
	return Array.from( { length: n }, ( _, k ) => a + ( b - a ) * k / ( n - 1 ) );

}

// How many at no more than `spacing` apart from a to b, end to end.
const countFor = ( length, spacing ) => Math.max( 1, Math.ceil( Math.max( 0, length ) / spacing - 1e-9 ) + 1 );

// Lines across a range at no more than `spacing`, `inset` in from each end.
function linesAcross( lo, hi, inset, spacing ) {

	const [ a, b ] = hi - lo > 2 * inset ? [ lo + inset, hi - inset ] : [ ( lo + hi ) / 2, ( lo + hi ) / 2 ];
	return spread( a, b, countFor( b - a, spacing ) );

}

// A piece of a line [ s0, s1 ] cut where it runs under drops (each [ s0, s1, depth ] along it):
// [ [ s0, s1, depth ] ], depth 0 outside them.
function cutByDrops( s0, s1, under ) {

	const marks = new Set( [ s0, s1 ] );
	for ( const [ a, b ] of under ) for ( const x of [ a, b ] ) if ( x > s0 && x < s1 ) marks.add( x );
	const list = [ ...marks ].sort( ( x, y ) => x - y );
	const out = [];
	for ( let k = 0; k + 1 < list.length; k ++ ) {

		const [ a, b ] = [ list[ k ], list[ k + 1 ] ];
		if ( b - a < SHORTEST ) continue;
		const middle = ( a + b ) / 2;
		const depth = under.filter( ( [ x0, x1 ] ) => middle > x0 && middle < x1 ).reduce( ( most, d ) => Math.max( most, d[ 2 ] ), 0 );
		const last = out[ out.length - 1 ];
		if ( last && last[ 2 ] === depth && Math.abs( last[ 1 ] - a ) < 1e-9 ) last[ 1 ] = b;
		else out.push( [ a, b, depth ] );

	}

	return out;

}

// --- the plan ----------------------------------------------------------------------------------------

// A slab's falsework: { system, label, pressure: null, load, grid, spacing, members, quantities,
// contact, summary, flags }. shape as concrete-design.js pourShape gives it, levels its pourLevels
// (bottom: the soffit), groundAt( u, v ) the ground's level under a point of its frame (m above the
// site point; the editor reads the terrain, dug or not; the tests pass a flat or sloping one).
// `columns`: the columns standing under it, [ { at: [ u, v ], half: [ across u, along v ] } ] (half
// sizes, m): no shore or frame stands where one does.
export function slabFalsework( params, shape, levels, groundAt = () => levels.ground, { columns = [] } = {} ) {

	if ( params.support === 'on-grade' ) return onGrade( params, shape, levels );
	const soffit = levels.bottom;
	const ground = ( u, v ) => ( groundAt( u, v ) ?? levels.ground ) - soffit;
	const t = params.thickness;
	const load = slabLoad( t, { buggies: params.buggies } );
	const frames = params.support === 'frames';
	const grid = frames ? frameGrid( load.total, params ) : slabGrid( load.total, params );
	const beam = BEAMS[ params.beams ] ?? BEAMS.aluminium;
	const ply = PLY.plyform;
	const sill = LUMBER[ SILL ];
	// The members' levels under the deck's top (the soffit), outside a drop.
	const joistTop = - ply.thick;
	const stringerTop = joistTop - beam.joist.d;
	const headAt = stringerTop - beam.stringer.d;
	const g = gridFrame( params.points );
	const ring = params.points.map( g.toGrid );
	const drops = params.drops.map( drop => ( { drop, plan: dropOutline( drop ), grid: dropOutline( drop ).map( g.toGrid ), depth: drop[ 4 ] } ) );
	const dropAt = ( u, v ) => drops.find( d => insidePolygon( d.plan, u, v ) ) ?? null;
	const underDrops = t0 => drops.flatMap( d => lineInside( d.grid, t0 ).map( ( [ a, b ] ) => [ a, b, d.depth ] ) );
	const members = [];
	const add = member => members.push( member );
	const flags = [];
	const flag = ( id, level, text, source ) => flags.push( { id, level, text, source } );
	const ts = ring.map( p => p[ 1 ] );
	const ss = ring.map( p => p[ 0 ] );
	const [ tMin, tMax, sMin, sMax ] = [ Math.min( ...ts ), Math.max( ...ts ), Math.min( ...ss ), Math.max( ...ss ) ];

	// The deck: ply over the outline (with the drops' holes), run out past the edge for the edge form;
	// each drop's bottom ply down at its depth.
	add( { type: 'deck', outline: insetPolygon( params.points, - DECK_OUT ), holes: drops.map( d => d.plan ), y: 0, thick: ply.thick } );
	for ( const d of drops ) add( { type: 'deck', outline: d.plan, holes: [], y: - d.depth, thick: ply.thick } );

	// The joists across the stringers (along t), from JOIST_IN in from the ends of the slab along s.
	let joistCount = 0, joistMetres = 0;
	const joistLines = linesAcross( sMin, sMax, JOIST_IN, grid.joists );
	for ( const s of joistLines ) {

		// A line along t: the same as one along s in the swapped ring.
		const swapped = ring.map( ( [ a, b ] ) => [ b, a ] );
		const swappedDrops = drops.flatMap( d => lineInside( d.grid.map( ( [ a, b ] ) => [ b, a ] ), s ).map( ( [ a, b ] ) => [ a, b, d.depth ] ) );
		for ( const [ a, b ] of lineWithin( swapped, s, JOIST_IN / 2 ) ) {

			if ( b - a < 2 * JOIST_IN + SHORTEST ) continue;
			joistCount ++;
			joistMetres += b - a - 2 * JOIST_IN;
			for ( const [ t0, t1, depth ] of cutByDrops( a + JOIST_IN, b - JOIST_IN, swappedDrops ) ) add( { type: 'joist', a: g.toPlan( s, t0 ), b: g.toPlan( s, t1 ), y: joistTop - depth, kind: params.beams, depth: beam.joist.d } );

		}

	}

	// The stringer lines along s, and the shores or frames under them.
	let stringerCount = 0, stringerMetres = 0;
	const shores = [];
	const legs = [];
	let frameCount = 0, frameTiers = 0, braces = 0, jackOut = 0, frameShort = 0;
	const lines = [];
	if ( frames ) {

		// Rows of frames: two leg lines 1.22 m apart, the rows the gap apart.
		const pitch = FRAMES.width + grid.gap;
		const [ lo, hi ] = [ tMin + EDGE_IN, tMax - EDGE_IN - FRAMES.width ];
		const rows = hi > lo ? spread( lo, hi, Math.max( 1, Math.ceil( ( hi - lo ) / pitch - 1e-9 ) + 1 ) ) : [ ( tMin + tMax - FRAMES.width ) / 2 ];
		for ( const t0 of rows ) {

			const [ near, far ] = [ lineWithin( ring, t0, EDGE_IN / 2 ), lineWithin( ring, t0 + FRAMES.width, EDGE_IN / 2 ) ];
			// Where both leg lines are inside.
			for ( const [ a0, b0 ] of near ) for ( const [ a1, b1 ] of far ) {

				const [ a, b ] = [ Math.max( a0, a1 ), Math.min( b0, b1 ) ];
				if ( b - a < 2 * EDGE_IN ) continue;
				lines.push( { t: t0, a, b, posts: spread( a + EDGE_IN, b - EDGE_IN, countFor( b - a - 2 * EDGE_IN, grid.brace ) ) }, { t: t0 + FRAMES.width, a, b, posts: null, pair: true } );

			}

		}

	} else {

		const regular = linesAcross( tMin, tMax, EDGE_IN, grid.stringers );
		const lineAt = ( t0, a, b ) => {

			if ( b - a < 2 * SHORTEST ) return;
			const posts = b - a > 2 * EDGE_IN ? spread( a + EDGE_IN, b - EDGE_IN, countFor( b - a - 2 * EDGE_IN, grid.shores ) ) : [ ( a + b ) / 2 ];
			lines.push( { t: t0, a, b, posts } );

		};
		for ( const t0 of regular ) for ( const [ a, b ] of lineWithin( ring, t0, EDGE_IN / 2 ) ) lineAt( t0, a, b );
		// Where the slab stops part way across (a notch's edge, an L's inside corner), a line EDGE_IN
		// in from that edge too, unless one's near it already: so no joist runs on far past its last
		// stringer.
		const marks = [ ...new Set( ring.map( p => Math.round( p[ 1 ] * 1000 ) / 1000 ) ) ].filter( m => m > tMin + 1e-6 && m < tMax - 1e-6 );
		for ( const mark of marks ) {

			for ( const side of [ - 1, 1 ] ) {

				const t0 = mark + side * EDGE_IN;
				const ends = subtract( lineInside( ring, mark + side * 0.05 ), lineInside( ring, mark - side * 0.05 ) );
				const covered = regular.some( t1 => ( t1 - mark ) * side > 0 && Math.abs( t1 - mark ) <= EDGE_IN + 2 * JOIST_IN );
				if ( covered ) continue;
				// Run on EDGE_IN past where the slab stops, to carry the joists at the corner.
				for ( const [ a, b ] of ends ) for ( const [ c, d ] of lineWithin( ring, t0, EDGE_IN / 2 ) ) lineAt( t0, Math.max( a - EDGE_IN, c ), Math.min( b + EDGE_IN, d ) );

			}

		}

	}

	// Each line's stringer, cut where it runs under a drop (lowered there), out under the end joists.
	lines.forEach( ( line, k ) => {

		const posts = line.posts ?? lines[ k - 1 ].posts;
		line.posts = posts;
		const [ s0, s1 ] = [ line.a + STRINGER_IN, line.b - STRINGER_IN ];
		if ( s1 - s0 < SHORTEST ) return;
		stringerCount ++;
		stringerMetres += s1 - s0;
		for ( const [ a, b, depth ] of cutByDrops( s0, s1, underDrops( line.t ) ) ) add( { type: 'stringer', a: g.toPlan( a, line.t ), b: g.toPlan( b, line.t ), y: stringerTop - depth, kind: params.beams, depth: beam.stringer.d, joist: beam.joist.d } );

	} );

	// The shores (or frame legs), each from the sill on the ground under it to the stringer's
	// underside, lowered under a drop.
	const support = shoresOf( params.support );
	let skipped = 0;
	for ( const line of lines ) {

		for ( const s of line.posts ) {

			const at = g.toPlan( s, line.t );
			const drop = dropAt( ...at );
			const depth = drop?.depth ?? 0;
			const foot = ground( ...at );
			const clash = columns.some( c => Math.abs( at[ 0 ] - c.at[ 0 ] ) < c.half[ 0 ] + COLUMN_CLEAR && Math.abs( at[ 1 ] - c.at[ 1 ] ) < c.half[ 1 ] + COLUMN_CLEAR );
			const post = { at, s, t: line.t, foot, top: headAt - depth, depth, line, clash };
			if ( clash ) skipped ++;
			if ( frames || ! clash ) ( frames ? legs : shores ).push( post );

		}

	}

	// Sills: a 2x10 flat under two shores (or frame legs) at a time along each line, where the ground
	// under the two is within SILL_STEP of level; else (one at a pit's edge, one in it) a short one
	// under each. Each shore stands on its sill.
	let sillCount = 0;
	const sillUnder = list => {

		for ( let k = 0; k < list.length; ) {

			const next = list[ k + 1 ];
			const pair = next && Math.abs( next.foot - list[ k ].foot ) <= SILL_STEP ? [ list[ k ], next ] : [ list[ k ] ];
			const [ first, last ] = [ pair[ 0 ], pair[ pair.length - 1 ] ];
			const along = first === last ? g.dir : unitOf( first.at, last.at );
			const past = first === last ? SILL_SHORT / 2 : SILL_PAST;
			const a = [ first.at[ 0 ] - along[ 0 ] * past, first.at[ 1 ] - along[ 1 ] * past, first.foot ];
			const b = [ last.at[ 0 ] + along[ 0 ] * past, last.at[ 1 ] + along[ 1 ] * past, last.foot ];
			add( { type: 'sill', a, b, size: SILL } );
			sillCount ++;
			k += pair.length;

		}

	};

	let shoreCount = 0;
	const bySize = {};
	let tooLong = null, tooShort = 0, overloaded = 0;
	const dropShores = new Map();
	if ( ! frames ) {

		const byLine = new Map();
		for ( const post of shores ) byLine.set( post.line, [ ...byLine.get( post.line ) ?? [], post ] );
		for ( const list of byLine.values() ) sillUnder( list );
		for ( const post of shores ) {

			const y0 = post.foot + sill.b;
			const length = post.top - y0;
			const size = support.sizes.find( ( [ lo, hi ] ) => length >= lo - 1e-9 && length <= hi + 1e-9 );
			const most = support.sizes[ support.sizes.length - 1 ][ 1 ];
			const least = support.sizes[ 0 ][ 0 ];
			const name = size ? `${ size[ 0 ].toFixed( 1 ) }-${ size[ 1 ].toFixed( 1 ) } m` : length > most ? `over ${ most.toFixed( 1 ) } m` : `under ${ least.toFixed( 1 ) } m`;
			if ( ! size && length > most && ( ! tooLong || length > tooLong.length ) ) tooLong = { length, at: post.at };
			if ( ! size && length < least ) tooShort ++;
			bySize[ name ] = ( bySize[ name ] ?? 0 ) + 1;
			// Its load: the slab over its share of the grid, thicker in a drop.
			const w = post.depth ? slabLoad( t + post.depth, { buggies: params.buggies } ).total : load.total;
			const carries = w * grid.stringers * grid.shores;
			if ( carries > support.swl + 1e-9 ) {

				if ( post.depth ) {

					const drop = dropAt( ...post.at );
					const was = dropShores.get( drop ) ?? { count: 0, load: carries };
					dropShores.set( drop, { count: was.count + 1, load: carries } );

				} else overloaded ++;

			}

			add( { type: 'shore', at: post.at, y0, y1: post.top, kind: support.kind, size: name, load: carries } );
			shoreCount ++;

		}

	} else {

		// Frames: each frame's two legs (a post on the near line and its partner on the far line),
		// stacked to its height on base jacks, U-heads up to the stringers, cross-braced to the next
		// frame along the row on both lines.
		for ( let k = 0; k < lines.length; k += 2 ) {

			const [ nearLine, farLine ] = [ lines[ k ], lines[ k + 1 ] ];
			// A frame where either leg would stand on a column is left out, and the braces skip it.
			const far = legs.filter( p => p.line === farLine );
			const all = legs.filter( p => p.line === nearLine ).map( ( a, i ) => [ a, far[ i ], i ] );
			// A frame left out takes both its legs with it.
			for ( const [ a, b ] of all ) if ( a.clash || b.clash ) a.clash = b.clash = true;
			const pairs = all.filter( ( [ a ] ) => ! a.clash );
			sillUnder( pairs.map( p => p[ 0 ] ) );
			sillUnder( pairs.map( p => p[ 1 ] ) );
			let before = null;
			pairs.forEach( ( [ a, b, i ] ) => {

				// Braced only to the frame next to it.
				if ( before && before.i !== i - 1 ) before = null;
				const [ footA, footB ] = [ a.foot + sill.b, b.foot + sill.b ];
				const top = Math.min( a.top, b.top );
				const high = Math.max( footA, footB );
				const stack = frameStack( top - high );
				const list = stack ?? [ FRAMES.heights[ FRAMES.heights.length - 1 ] ];
				if ( ! stack ) frameShort ++;
				const height = list.reduce( ( sum, h ) => sum + h, 0 );
				const slack = top - high - height;
				const head = Math.min( FRAMES.jack[ 1 ], Math.max( FRAMES.jack[ 0 ], slack / 2 ) );
				const frameTop = top - head;
				const frameBottom = frameTop - height;
				for ( const [ post, foot ] of [ [ a, footA ], [ b, footB ] ] ) {

					const base = frameBottom - foot;
					const uHead = post.top - frameTop;
					if ( base > FRAMES.jack[ 1 ] + 1e-9 || base < FRAMES.jack[ 0 ] - 1e-9 || uHead > FRAMES.jack[ 1 ] + 1e-9 ) jackOut ++;
					add( { type: 'jack', at: post.at, y0: foot, y1: frameBottom, head: false } );
					add( { type: 'jack', at: post.at, y0: frameTop, y1: post.top, head: true } );

				}

				let y = frameBottom;
				for ( const h of list ) {

					add( { type: 'frame', a: a.at, b: b.at, y0: y, y1: y + h } );
					frameTiers ++;
					y += h;

				}

				frameCount ++;
				// Cross braces to the frame before it along the row, an X on each leg line every tier.
				if ( before ) {

					for ( const [ p, q ] of [ [ before.a, a ], [ before.b, b ] ] ) {

						let yb = Math.max( before.bottom, frameBottom );
						for ( const h of list ) {

							const y1 = Math.min( yb + h, before.top, frameTop );
							if ( y1 - yb < 0.3 ) break;
							add( { type: 'crossbrace', a: [ ...p.at, yb + 0.1 ], b: [ ...q.at, y1 - 0.1 ] } );
							add( { type: 'crossbrace', a: [ ...p.at, y1 - 0.1 ], b: [ ...q.at, yb + 0.1 ] } );
							braces += 2;
							yb += h;

						}

					}

				}

				before = { a, b, i, bottom: frameBottom, top: frameTop };

			} );

		}

	}

	// Edge forms round the outline, on the deck run out past it; and round each drop's sides.
	let edgeMetres = 0, brackets = 0;
	const outward = winding( params.points );
	for ( let i = 0, n = params.points.length; i < n; i ++ ) {

		const [ a, b ] = [ params.points[ i ], params.points[ ( i + 1 ) % n ] ];
		const dir = unitOf( a, b );
		const out = outward > 0 ? [ dir[ 1 ], - dir[ 0 ] ] : [ - dir[ 1 ], dir[ 0 ] ];
		const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		add( { type: 'edge', a, b, out, dir, y0: 0, y1: t + EDGE_OVER, thick: ply.thick } );
		edgeMetres += length;
		const n2 = countFor( length - EDGE_BRACKET, EDGE_BRACKET );
		for ( const s of spread( Math.min( EDGE_BRACKET / 2, length / 2 ), Math.max( length / 2, length - EDGE_BRACKET / 2 ), n2 ) ) {

			add( { type: 'bracket', at: [ a[ 0 ] + dir[ 0 ] * s, a[ 1 ] + dir[ 1 ] * s ], out, dir, y0: 0, y1: t + EDGE_OVER, off: ply.thick } );
			brackets ++;

		}

	}

	for ( const d of drops ) {

		const plan = d.plan;
		for ( let i = 0; i < 4; i ++ ) {

			const [ a, b ] = [ plan[ i ], plan[ ( i + 1 ) % 4 ] ];
			const dir = unitOf( a, b );
			// The drop's corners go anticlockwise, so its outside is to the right.
			add( { type: 'edge', a, b, out: [ dir[ 1 ], - dir[ 0 ] ], dir, y0: - d.depth, y1: 0, thick: ply.thick, drop: true } );
			edgeMetres += Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );

		}

	}

	// Reshores for the levels below, at the shores' grid: drawn (at the stripped stage) on the ground
	// under it, as the levels below aren't modelled. The count is the most it could take: the
	// engineer's reshore layout, sized for the share of the load each floor carries, is often wider.
	const posts = frames ? legs.filter( p => ! p.clash ) : shores;
	if ( frames ) skipped = legs.length - posts.length;
	if ( params.reshores > 0 ) for ( const post of posts ) add( { type: 'reshore', at: post.at, y0: post.foot + sill.b, y1: - post.depth } );
	const reshoreCount = params.reshores * ( frames ? posts.length : shoreCount );

	// --- quantities, flags and the summary ---
	const sheet = SHEET_SIZE[ 0 ] * SHEET_SIZE[ 1 ];
	const deckSheets = Math.ceil( shape.deckArea / sheet - 1e-9 );
	const quantities = {
		contact: shape.contact,
		deckArea: shape.deckArea,
		deckSheets,
		joists: { count: joistCount, metres: joistMetres, kind: params.beams },
		stringers: { count: stringerCount, metres: stringerMetres, kind: params.beams },
		shores: { count: shoreCount, bySize, kind: frames ? null : support.kind },
		frames: { count: frameCount, tiers: frameTiers, braces },
		legs: frames ? posts.length : 0,
		jacks: frames ? 2 * posts.length : 0,
		sills: { count: sillCount, size: SILL },
		edges: { metres: edgeMetres, brackets },
		reshores: reshoreCount,
		load,
	};
	const where = at => `( ${ at[ 0 ].toFixed( 1 ) }, ${ at[ 1 ].toFixed( 1 ) } ) m from its middle`;
	if ( grid.fails.length ) flag( 'shore-load', 'stop', `No ${ grid.fails.join( ' or ' ) } spacing carries ${ load.total.toFixed( 1 ) } kPa: a heavier beam or shore, or a thinner pour. Laid out at the closest step for now.`, SOURCES.spans );
	if ( overloaded ) flag( 'shore-load', 'stop', `${ overloaded } shore${ overloaded > 1 ? 's carry' : ' carries' } more than ${ support.swl } kN: closer shores or heavier ones.`, SOURCES.shores );
	if ( tooLong ) flag( 'shore-long', 'stop', `${ tooLong.length.toFixed( 1 ) } m from the sill to the stringer at ${ where( tooLong.at ) }: longer than ${ support.kind } post shores go (${ support.sizes[ support.sizes.length - 1 ][ 1 ].toFixed( 1 ) } m). Frames, or aluminium shores.`, SOURCES.shores );
	if ( tooShort ) flag( 'shore-short', 'warn', `${ tooShort } shore${ tooShort > 1 ? 's are' : ' is' } shorter than the least size (${ support.sizes[ 0 ][ 0 ].toFixed( 1 ) } m): cribbing or a shorter shore there.`, SOURCES.shores );
	if ( frameShort ) flag( 'shore-short', 'warn', `${ frameShort } frame${ frameShort > 1 ? 's don\'t' : ' doesn\'t' } fit under the stringers on its jacks: too low for frames there, use post shores.`, SOURCES.shores );
	if ( jackOut ) flag( 'jack-travel', 'warn', `${ jackOut } frame leg${ jackOut > 1 ? 's\' jacks are' : '\'s jack is' } past their 0.05 to 0.45 m: the ground falls too much under a frame there; crib it level, or set the frames at different heights.`, SOURCES.shores );
	for ( const [ , d ] of dropShores ) {

		const more = Math.ceil( d.count * d.load / support.swl - 1e-9 ) - d.count;
		flag( 'drop-load', 'warn', `Under a drop panel ${ d.count } shore${ d.count > 1 ? 's carry' : ' carries' } ${ d.load.toFixed( 1 ) } kN of ${ support.swl }: the drop's thicker. About ${ more } more shore${ more > 1 ? 's' : '' } there.`, SOURCES.shores );

	}

	if ( skipped ) flag( 'columns', 'note', `${ skipped } ${ frames ? 'frame leg' : 'shore' }${ skipped > 1 ? 's' : '' } left out where columns stand under it: the columns, poured and stripped first, carry the slab there; shore close beside them where the engineer wants it.`, 'tool default' );
	flag( 'mudsills', 'note', `Every ${ frames ? 'frame leg' : 'shore' } stands on a ${ SILL } mudsill on firm, level, compacted ground, checked for bearing (no frozen ground, no fresh fill). Over a dug pit, the floor's.`, SOURCES.sills );
	const lateral = Math.max( LATERAL.edge, LATERAL.dead * load.dead );
	flag( 'lateral', 'note', `Brace the ${ frames ? 'towers' : 'shores' } both ways against ${ lateral.toFixed( 2 ) } kN/m of slab edge (the larger of ${ LATERAL.edge } kN/m and ${ Math.round( LATERAL.dead * 100 ) } % of the dead load).`, SOURCES.lateral );
	if ( levels.bottom - levels.ground >= GUARDRAIL_FROM - 1e-9 ) flag( 'edge-guardrail', 'note', `The deck's ${ ( levels.bottom - levels.ground ).toFixed( 1 ) } m over the ground: guardrails round its open edges, or other fall protection, before it's worked on.`, SOURCES.guardrail );
	flag( 'falsework-engineer', 'note', 'Falsework under a suspended slab is designed by a professional engineer, with the drawings on site and the shoring inspected before the pour.', SOURCES.engineer );
	if ( params.reshores > 0 ) flag( 'reshore', 'note', `Reshored ${ params.reshores } level${ params.reshores > 1 ? 's' : '' } below: up to ${ reshoreCount }, a reshore at every shore's place on each level. That's the most it takes; the engineer sizes the reshores for the share of the load each floor carries, often at a wider spacing than the shores, so order to their layout. Drawn on the ground under it, as the levels below aren't drawn.`, SOURCES.reshores );

	const inches = m => `${ Math.round( m / INCH ) } in`;
	const beams = params.beams === 'timber' ? 'H20 timber' : 'aluminium';
	const sizes = Object.keys( bySize ).length > 1 ? Object.entries( bySize ).map( ( [ name, count ] ) => `${ count } ${ name }` ).join( ', ' ) : Object.keys( bySize )[ 0 ];
	const summary = frames
		? `${ capitalise( beams ) } joists at ${ inches( grid.joists ) } on ${ beams } stringers on ${ frameCount } frames in rows ${ grid.gap.toFixed( 1 ) } m apart, braced at ${ grid.brace.toFixed( 2 ) } m (${ posts.length } legs, ${ grid.load.toFixed( 1 ) } kN each of ${ FRAMES.leg }); ${ deckSheets } sheets`
		: `${ capitalise( beams ) } joists at ${ inches( grid.joists ) } on ${ beams } stringers at ${ grid.stringers.toFixed( 1 ) } m, ${ shoreCount } ${ support.kind } post shores at ${ grid.shores.toFixed( 1 ) } m (${ sizes }), ${ grid.load.toFixed( 1 ) } kN each of ${ support.swl }; ${ deckSheets } sheets`;
	return {
		system: params.support,
		label: frames ? 'frame towers' : `${ support.kind } post shores`,
		pressure: null,
		load,
		grid,
		spacing: frames ? { joists: grid.joists, gap: grid.gap, braces: grid.brace } : { joists: grid.joists, stringers: grid.stringers, shores: grid.shores },
		members,
		quantities,
		contact: shape.contact,
		summary,
		flags,
	};

}

// A slab on grade: 2x side boards on stakes round its outline, as a footing's (formwork-design.js).
function onGrade( params, shape, levels ) {

	const ring = winding( params.points ) > 0 ? params.points : [ ...params.points ].reverse();
	const plan = footingForms( { shape: 'pad', depth: params.thickness, forms: 'lumber', width: 0, length: 0, rate: 1.5, temp: 10, density: 2400, cement: 'gu' }, shape, levels, { ground: 0, outline: ring } );
	return {
		...plan,
		system: 'on-grade',
		label: 'edge forms on grade',
		load: null,
		grid: null,
		quantities: { ...plan.quantities, contact: shape.contact, deckArea: 0, deckSheets: 0, shores: { count: 0, bySize: {} }, reshores: 0 },
		contact: shape.contact,
		summary: plan.summary.replace( 'side boards on edge', 'edge boards' ),
	};

}

function unitOf( a, b ) {

	const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
	return [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ];

}

function capitalise( text ) {

	return text.charAt( 0 ).toUpperCase() + text.slice( 1 );

}
