// The forms for footings, walls and columns, laid out from the fresh concrete's pressure: job-built
// ply forms (sheathing on studs, double walers, ties through, kickers along the foot and pipe braces
// one side), hand-set aluminium and crane-set gang panels with their ties, lumber side boards on
// stakes for footings, nothing where a footing's cast against the earth, and a column's job-built ply
// with stiffeners and steel clamps up it, modular steel forms, a fibre tube or a round steel form,
// braced two or four ways. Each plan lists the members where a
// crew would set them (formwork-runs.js draws them), what to order, a one-line summary and the flags.
// No scene, no DOM and no three.js: the editor (concrete.js), the MCP server and the tests
// (scripts/test-concrete.mjs) all read the same plan. docs/concrete.md explains it.
//
// A planning aid, not a formwork design: the spacing comes from published capacities and the standard
// three-span checks ([SP4], [APA]); forms actually built are to the supplier's data, and to a
// professional engineer's design where WorkSafeBC Part 20 and CSA S269.1 call for one.
//
// Members are in the pour's frame: plan points [ u, v ] as its params' points are, heights y up from
// the pour's bottom (the ground beside it is `ground`, the same frame, for brace feet and stakes).
// Every face is laid out leg by leg along its line, `out` the plan direction away from the concrete.

import { BOARDS, BOARD_MOST, BRACE, CLAMP, COLUMN_FORMS, DEFLECTION, DENSITY, FILLER_LEAST, G, INCH, KICKED_OVER, LUMBER, PANELS, PLY, SHEET_SIZE, SPREADER_AT, STAKE, STEPS, TIES, TUBES, TUBE_CHECK, WALER_ENDS, lumberMember, spanLimit, stepDown } from './concrete-sizes.js';
import { formPressure, maxRate } from './form-pressure.js';
import { columnLength, isLoop, padOutline } from './concrete-design.js';
import { sizeText } from './rebar-sizes.js';

// Job-built forms past this pressure get a note to check the details (tool default).
const HIGH_PRESSURE = 75;
// Walls taller than this get the note that an engineered design may be required (tool default
// after WorkSafeBC Part 20 and CSA S269.1: the builder hasn't read the clause's own figure).
const ENGINEER_OVER = 3;
// Ties at a wall's ends, braces and stakes stand this far in from a leg's ends (m, tool default).
const END_IN = 0.3;
// A double waler's two pieces stand this far apart for the ties to pass between (13 mm, 1/2 in).
const WALER_GAP = 0.013;
// A tie runs this far past the outside of the form for its wedge or nut (m).
const TIE_PAST = 0.04;
// A bend sharper than this (degrees of turn) is bevelled, as concrete-design.js offsetPath does it.
const SHARPEST = 150;
// A tie keeps this clear of a stud's side (m): it goes through the ply between them.
const TIE_CLEAR = 0.012;
// Each pipe brace bears on a strongback, a double 2x6 standing over the walers (tool default: a
// brace's bracket isn't bolted to a single waler).
const STRONGBACK = '2x6';
// A low wall's 2x4 kickers run from its top waler down to a stake this far out per metre of its
// height (tool default).
const KICK_OUT = 0.8;

const SOURCES = {
	pressure: 'ACI 347R-14 4.2.2',
	spans: 'ACI SP-4 and APA V345 three-span checks; NDS Supplement Table 4A',
	ties: 'ACI 347R-14 (factor of 2); makers\' data',
	panels: 'ACI 347R-14 4.2.2; makers\' data',
	braces: 'ACI 347R-14 4.3; makers\' data for the prop',
	engineer: 'WorkSafeBC Part 20 (formwork and falsework); CSA S269.1',
	strip: 'CSA A23.1-19; the engineer\'s specification',
	clamps: 'ACI SP-4 three-span checks; makers\' data for the clamps (verify)',
	tubes: 'makers\' data (verify)',
};
// A column's stiffeners are 2x4s on edge; a modular steel form's yokes stand every this far up (m,
// drawing only); a column with more than this many metres of height gets four braces, not two.
const STIFFENER = '2x4';
const YOKE_AT = 0.6;
const FOUR_BRACES_OVER = 4.5;
// A tube more than this over the column's diameter is noted (m).
const TUBE_OVER = 0.006;

// --- faces -----------------------------------------------------------------------------------------

// The legs of a path's line offset `d` to its right (negative: left), each with its ends mitred where
// it meets the next (perpendicular at an open path's ends and at a bend sharper than SHARPEST), its
// direction, its length, and whether each end is at an outside corner of this side (the face that
// runs round the outside of the bend). A loop's last leg runs back to its first point.
function faceLegs( points, d ) {

	const loop = isLoop( points );
	const list = loop ? points.slice( 0, - 1 ) : points;
	const n = list.length;
	const count = loop ? n : n - 1;
	const dirs = [];
	for ( let i = 0; i < count; i ++ ) {

		const [ a, b ] = [ list[ i ], list[ ( i + 1 ) % n ] ];
		const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
		dirs.push( [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ] );

	}

	const right = dir => [ dir[ 1 ], - dir[ 0 ] ];
	const limit = Math.cos( SHARPEST * Math.PI / 180 );
	// Leg i's end at vertex v: mitred with the leg on the other side of v, where there is one.
	const end = ( i, v, other ) => {

		const p = list[ v % n ];
		const n1 = right( dirs[ i ] );
		if ( other === null ) return [ p[ 0 ] + n1[ 0 ] * d, p[ 1 ] + n1[ 1 ] * d ];
		const n2 = right( dirs[ other ] );
		const dot = n1[ 0 ] * n2[ 0 ] + n1[ 1 ] * n2[ 1 ];
		if ( dot < limit ) return [ p[ 0 ] + n1[ 0 ] * d, p[ 1 ] + n1[ 1 ] * d ];
		const k = d / ( 1 + dot );
		return [ p[ 0 ] + ( n1[ 0 ] + n2[ 0 ] ) * k, p[ 1 ] + ( n1[ 1 ] + n2[ 1 ] ) * k ];

	};
	// Turning left (anticlockwise seen from above) puts the right side outside the bend.
	const turn = ( i, j ) => dirs[ i ][ 0 ] * dirs[ j ][ 1 ] - dirs[ i ][ 1 ] * dirs[ j ][ 0 ];
	const outside = ( i, j ) => Math.sign( d ) * turn( i, j ) > 1e-9;
	const legs = [];
	for ( let i = 0; i < count; i ++ ) {

		const before = loop || i > 0 ? ( i - 1 + count ) % count : null;
		const after = loop || i < count - 1 ? ( i + 1 ) % count : null;
		const a = end( i, i, before );
		const b = end( i, i + 1, after );
		const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		legs.push( {
			a,
			b,
			dir: dirs[ i ],
			out: d >= 0 ? right( dirs[ i ] ) : right( dirs[ i ] ).map( x => - x ),
			length,
			// Each end at a bend: 'outside', 'inside' or null at an open path's end.
			starts: before === null ? null : outside( before, i ) ? 'outside' : 'inside',
			ends: after === null ? null : outside( i, after ) ? 'outside' : 'inside',
		} );

	}

	return legs;

}

const along = ( leg, s ) => [ leg.a[ 0 ] + leg.dir[ 0 ] * s, leg.a[ 1 ] + leg.dir[ 1 ] * s ];
const outward = ( p, out, e ) => [ p[ 0 ] + out[ 0 ] * e, p[ 1 ] + out[ 1 ] * e ];

// Positions along a length: from one end at `spacing`, the last at the other end (studs, stakes).
function fromEnd( length, spacing, inset = 0 ) {

	const run = Math.max( 0, length - 2 * inset );
	const out = [];
	for ( let s = 0; s < run - 1e-6; s += spacing ) out.push( inset + s );
	out.push( inset + run );
	return out;

}

// n positions spread evenly over a length, `inset` from each end (n at least 1: the middle).
function spread( length, n, inset = 0 ) {

	const run = Math.max( 0, length - 2 * inset );
	if ( n <= 1 ) return [ length / 2 ];
	return Array.from( { length: n }, ( _, k ) => inset + run * k / ( n - 1 ) );

}

// How many at no more than `spacing` apart over a length, from end to end.
const countFor = ( length, spacing ) => Math.ceil( length / spacing - 1e-9 ) + 1;

// The rows of walers (and their ties) up a form `height` tall: the bottom one 0.15 m up, the top one
// within 0.3 m of the top, evenly at no more than `spacing`.
export function walerRows( height, spacing ) {

	const y0 = Math.min( WALER_ENDS.bottom, height / 2 );
	const y1 = Math.max( y0, height - WALER_ENDS.top );
	if ( y1 - y0 < 1e-6 ) return [ y0 ];
	const n = Math.ceil( ( y1 - y0 ) / spacing - 1e-9 ) + 1;
	return Array.from( { length: n }, ( _, k ) => y0 + ( y1 - y0 ) * k / ( n - 1 ) );

}

// --- spacing ---------------------------------------------------------------------------------------

// A job-built form's spacing at pressure p (kPa): the sheathing's span sets the studs, the studs'
// span (each carrying p × the stud spacing) the walers, and the smaller of the walers' span and a
// tie's safe load over p × the waler spacing the ties, each rounded down to its steps; each deflecting
// no more than the surface's class allows. { studs, walers, ties, tieLoad (kN), spans: { ply, stud,
// waler, tie }, fails: [ which had no step ] }.
export function jobBuiltSpacing( p, { ply = 'plyform', stud = '2x4', waler = '2x4', tie = 'snap', surface = 'A-B' } = {} ) {

	const w = p * 1000;
	const limit = DEFLECTION[ surface ] ?? DEFLECTION[ 'A-B' ];
	const fails = [];
	const pick = ( limit, steps, name ) => {

		const step = stepDown( limit, steps );
		if ( step === null ) fails.push( name );
		return step ?? steps[ 0 ];

	};
	const plySpan = spanLimit( w, PLY[ ply ] ?? PLY.plyform, { support: LUMBER[ stud ].b, limit } );
	const studs = pick( plySpan.span, STEPS.studs, 'studs' );
	const studMember = lumberMember( stud, { repetitive: true } );
	const studSpan = spanLimit( w * studs, studMember, { support: 2 * studMember.d, limit } );
	const walers = pick( studSpan.span, STEPS.walers, 'walers' );
	const walerMember = lumberMember( waler, { plies: 2 } );
	const walerSpan = spanLimit( w * walers, walerMember, { support: 2 * walerMember.d, limit } );
	const tieSpan = TIES[ tie ].swl * 1000 / ( w * walers );
	const ties = pick( Math.min( walerSpan.span, tieSpan ), STEPS.ties, 'ties' );
	return { studs, walers, ties, tieLoad: p * walers * ties, spans: { ply: plySpan, stud: studSpan, waler: walerSpan, tie: tieSpan }, fails };

}

// How far apart a wall `height` tall is braced (m): its lateral load the larger of 1.46 kN/m at the
// top and a 0.72 kPa wind on its face (its middle), each taken to the braces' heads 2/3 up by moments
// about its foot; each brace carrying swl cos 60° across; at most 3 m, rounded down to 0.3 m. And
// the load at a head, kN/m.
export function braceSpacing( height ) {

	const head = height * BRACE.at;
	const load = Math.max( BRACE.top * height / head, BRACE.wind * height * height / 2 / head );
	const across = BRACE.swl * Math.cos( BRACE.angle * Math.PI / 180 );
	const spacing = Math.max( BRACE.step, Math.min( BRACE.most, Math.floor( across / load / BRACE.step + 1e-9 ) * BRACE.step ) );
	return { spacing: Math.round( spacing * 100 ) / 100, load, across, head };

}

// --- walls -----------------------------------------------------------------------------------------

// A wall's forms: { system, label, pressure, spacing, members, quantities, contact, summary, flags }.
// shape as concrete-design.js pourShape gives it; `ground`: the ground beside it, m above (or, below
// zero, under) its bottom, where the braces and stakes land.
export function wallForms( params, shape, levels = null, { ground = 0 } = {} ) {

	const height = params.height;
	const pressure = formPressure( { element: 'wall', height, rate: params.rate, temp: params.temp, density: params.density, cement: params.cement, placement: params.placement } );
	const faces = [ 1, - 1 ];
	if ( params.forms === 'hand-set' || params.forms === 'gang' ) return panelForms( params, shape, pressure, { faces, ground } );
	return jobBuilt( params, shape, pressure, { faces, ground, braces: params.braces } );

}

// Job-built ply forms on both faces of a path (a wall, or a footing's sides), or round a pad's one
// outside face (`pad`: no ties through it). `thickness` the concrete's across.
function jobBuilt( params, shape, pressure, { faces, ground, braces, thickness = params.thickness, height = params.height, points = params.points, pad = false } ) {

	const p = pressure.design;
	const spacing = jobBuiltSpacing( p, params );
	const ply = PLY[ params.ply ] ?? PLY.plyform;
	const stud = LUMBER[ params.stud ];
	const waler = LUMBER[ params.waler ];
	const half = pad ? 0 : thickness / 2;
	const members = [];
	const rows = walerRows( height, spacing.walers );
	// The walers' depth out from the studs, and where each layer's line is out from the concrete.
	const [ toStud, toWaler ] = [ ply.thick, ply.thick + stud.d ];
	const outside = toWaler + waler.d;
	let studCount = 0, studMetres = 0, walerMetres = 0, kickerMetres = 0, stakes = 0, kickers = 0;
	const low = height <= BRACE.least + 1e-9;
	for ( const side of faces ) {

		const sign = pad ? 1 : side;
		const line = e => faceLegs( points, sign * ( half + e ) );
		const [ face, studs, walers ] = [ line( 0 ), line( toStud ), line( toWaler ) ];
		face.forEach( ( leg, i ) => {

			members.push( { type: 'ply', a: leg.a, b: leg.b, out: leg.out, dir: leg.dir, y0: 0, y1: height, thick: ply.thick } );
			const sl = studs[ i ];
			for ( const s of fromEnd( sl.length, spacing.studs, stud.b / 2 ) ) {

				members.push( { type: 'stud', at: along( sl, s ), out: sl.out, dir: sl.dir, y0: 0, y1: height, size: params.stud } );
				studCount ++;
				studMetres += height;

			}

			// The walers: round an outside corner each runs on past the next leg's, so the two lock;
			// at an inside corner each stops short of the other's.
			const wl = walers[ i ];
			const reach = { outside: stud.d + waler.d, inside: - waler.d };
			const [ s0, s1 ] = [ - ( reach[ wl.starts ] ?? 0 ), wl.length + ( reach[ wl.ends ] ?? 0 ) ];
			for ( const y of rows ) {

				members.push( { type: 'waler', a: along( wl, s0 ), b: along( wl, s1 ), out: wl.out, dir: wl.dir, y, size: params.waler } );
				walerMetres += s1 - s0;

			}

			// A 2x4 kicker cleat along the foot, outside the studs.
			members.push( { type: 'kicker', a: along( wl, 0 ), b: along( wl, wl.length ), out: wl.out, dir: wl.dir } );
			kickerMetres += wl.length;
			// Low forms on the ground: 2x4 stakes driven outside the kicker every 1.2 m (not where it
			// stands on a footing: it's held by its kicker nailed down there).
			const at = faceLegs( points, sign * ( half + outside ) )[ i ];
			if ( low && ground > - 0.01 ) {

				for ( const s of fromEnd( at.length, STAKE.at, LUMBER[ '2x4' ].b ) ) {

					members.push( { type: 'stake', at: along( at, s ), out: at.out, dir: at.dir, top: Math.min( height, 0.3 ), bottom: ground - STAKE.driven } );
					stakes ++;

				}

			}

			// And held plumb on the brace side by 2x4 kickers from the top waler down to stakes out on
			// the ground, every 1.2 m.
			if ( low && ! pad && braces !== 'none' && side === ( braces === 'left' ? - 1 : 1 ) ) {

				const top = rows[ rows.length - 1 ];
				const run = KICK_OUT * ( top - ground );
				for ( const s of spread( at.length, countFor( Math.max( 0, at.length - 2 * END_IN ), STAKE.at ), Math.min( END_IN, at.length / 2 ) ) ) {

					const head = along( at, s );
					const foot = outward( head, at.out, run );
					members.push( { type: 'kicker', from: [ ...head, top ], to: [ ...foot, ground + 0.1 ], out: at.out, dir: at.dir } );
					members.push( { type: 'stake', at: outward( foot, at.out, LUMBER[ '2x4' ].b ), out: at.out, dir: at.dir, top: ground + 0.2, bottom: ground - STAKE.driven } );
					kickers ++;
					stakes ++;

				}

			}

		} );

	}

	// Open ends: a ply bulkhead across each, held by two 2x4 cleats.
	let bulkheads = 0;
	if ( ! pad && ! isLoop( points ) ) {

		const legs = faceLegs( points, 0 );
		for ( const [ leg, s, way ] of [ [ legs[ 0 ], 0, - 1 ], [ legs[ legs.length - 1 ], legs[ legs.length - 1 ].length, 1 ] ] ) {

			const centre = along( leg, s );
			const out = leg.dir.map( x => x * way );
			const across = [ leg.dir[ 1 ], - leg.dir[ 0 ] ];
			const [ a, b ] = [ outward( centre, across, half ), outward( centre, across, - half ) ];
			members.push( { type: 'ply', a, b, out, dir: across, y0: 0, y1: height, thick: ply.thick, end: true } );
			for ( const k of [ - 1, 1 ] ) members.push( { type: 'cleat', at: outward( outward( centre, out, ply.thick ), across, k * half / 2 ), out, dir: across, y0: 0, y1: height } );
			bulkheads ++;

		}

	}

	// Ties through, in each waler row: evenly along the centreline at no more than their spacing,
	// each moved off any stud it would hit on either face to the side of it nearer, or the side that
	// keeps it within the spacing of the one before, through the ply in the bay beside it.
	let ties = 0;
	if ( ! pad ) {

		const studsOn = faces.map( side => faceLegs( points, side * ( half + toStud ) ) );
		faceLegs( points, 0 ).forEach( ( leg, i ) => {

			// The studs of both faces, as distances along this leg's centreline.
			const studsAt = studsOn.flatMap( legs => {

				const sl = legs[ i ];
				const from = ( sl.a[ 0 ] - leg.a[ 0 ] ) * leg.dir[ 0 ] + ( sl.a[ 1 ] - leg.a[ 1 ] ) * leg.dir[ 1 ];
				return fromEnd( sl.length, spacing.studs, stud.b / 2 ).map( s => from + s );

			} );
			const clear = stud.b / 2 + TIE_CLEAR;
			const free = s => s > 0 && s < leg.length && studsAt.every( t => Math.abs( s - t ) >= clear - 1e-9 );
			const n = Math.max( 1, Math.ceil( leg.length / spacing.ties - 1e-9 ) );
			const list = [];
			for ( let k = 0; k < n; k ++ ) {

				const before = list[ k - 1 ] ?? - Infinity;
				const s = Math.min( ( k + 0.5 ) * leg.length / n, k ? before + spacing.ties : Infinity );
				const sides = free( s ) ? [ s ] : studsAt.filter( t => Math.abs( s - t ) < clear ).flatMap( t => [ t - clear, t + clear ] ).filter( free );
				const within = sides.filter( x => x - before <= spacing.ties + 1e-9 );
				const pick = ( within.length ? within : sides ).reduce( ( best, x ) => Math.abs( x - s ) < Math.abs( best - s ) ? x : best, ( within.length ? within : sides )[ 0 ] ?? s );
				list.push( pick );

			}

			for ( const y of rows ) {

				for ( const s of list ) members.push( { type: 'tie', at: along( leg, s ), across: [ leg.dir[ 1 ], - leg.dir[ 0 ] ], y, kind: params.tie, face: half, reach: half + outside + TIE_PAST } );
				ties += list.length;

			}

		} );

	}

	const braced = bracesFor( members, { points, half: half + outside, height, side: braces, ground, low, pad, strongback: { y0: rows[ 0 ] - 0.1, y1: Math.min( height, rows[ rows.length - 1 ] + 0.1 ) } } );
	const contact = shape.contact;
	const sheets = Math.ceil( contact / ( SHEET_SIZE[ 0 ] * SHEET_SIZE[ 1 ] ) - 1e-9 );
	const quantities = {
		contact,
		plySheets: sheets,
		ply: params.ply,
		studs: { count: studCount, metres: studMetres, size: params.stud },
		walers: { rows: rows.length, metres: walerMetres, size: params.waler, lumber: 2 * walerMetres },
		ties: { count: ties, kind: params.tie, load: spacing.tieLoad, holes: TIES[ params.tie ].cone ? 2 * ties : 0 },
		kickers: { metres: kickerMetres, count: kickers },
		braces: { count: braced.count, at: braced.spacing, strongbacks: braced.strongbacks },
		stakes: { count: stakes },
		bulkheads: { count: bulkheads },
	};
	const flags = [];
	const add = ( id, level, text, source ) => flags.push( { id, level, text, source } );
	if ( spacing.fails.length ) add( 'no-spacing', 'stop', `No ${ spacing.fails.join( ' or ' ) } spacing works at ${ p.toFixed( 1 ) } kPa: a heavier ${ spacing.fails.includes( 'studs' ) ? 'sheathing or stud' : spacing.fails.includes( 'walers' ) ? 'stud' : 'waler or tie' }, or a slower pour. Laid out at the closest step for now.`, SOURCES.spans );
	if ( p > HIGH_PRESSURE ) add( 'pressure-high', 'note', `${ p.toFixed( 1 ) } kPa is a lot for job-built forms: have the ties, walers and details checked by the form designer.`, SOURCES.pressure );
	if ( ties ) add( 'tie-load', 'note', `Each ${ TIES[ params.tie ].label } carries ${ spacing.tieLoad.toFixed( 1 ) } kN of its ${ TIES[ params.tie ].swl.toFixed( 1 ) } kN safe working load: use ties rated for it, to the maker's data.`, SOURCES.ties );
	braceFlags( add, { height, braced, side: braces, low } );
	return {
		system: 'job-built',
		label: 'job-built ply forms',
		pressure: { ...pressure, maxRate: null },
		spacing: { studs: spacing.studs, walers: spacing.walers, ties: pad ? null : spacing.ties, braces: braced.spacing },
		members,
		quantities,
		contact,
		summary: jobBuiltSummary( params, spacing, quantities, pad ),
		flags,
	};

}

// "Plyform on 2x4 studs at 10 in, double 2x4 walers at 18 in, standard snap ties at 16 in (9.2 kN
// each): 82 studs, 120 m of double waler (240 m of 2x4), 150 ties, 17 sheets, 6 pipe braces at 2.1 m".
export function jobBuiltSummary( params, spacing, q, pad ) {

	const inches = m => `${ Math.round( m / INCH ) } in`;
	// Metres to the tenth under 10, so a short run doesn't read as none.
	const metres = m => m.toFixed( m < 10 ? 1 : 0 );
	const ply = params.ply === 'formply' ? '18.5 mm form ply' : 'Plyform';
	const tie = TIES[ params.tie ].label;
	const how = `${ ply } on ${ params.stud } studs at ${ inches( spacing.studs ) }, double ${ params.waler } walers at ${ inches( spacing.walers ) }${ pad ? '' : `, ${ tie }s at ${ inches( spacing.ties ) } (${ spacing.tieLoad.toFixed( 1 ) } kN each)` }`;
	const counts = [
		`${ q.studs.count } studs`,
		`${ metres( q.walers.metres ) } m of double waler (${ metres( q.walers.lumber ) } m of ${ params.waler })`,
		pad ? '' : `${ q.ties.count } ties`,
		`${ q.plySheets } sheet${ q.plySheets === 1 ? '' : 's' }`,
		q.braces.count ? `${ q.braces.count } pipe brace${ q.braces.count === 1 ? '' : 's' } at ${ q.braces.at.toFixed( 1 ) } m` : '',
		q.kickers.count ? `${ q.kickers.count } 2x4 kickers to stakes` : '',
		q.stakes.count ? `${ q.stakes.count } stakes` : '',
	].filter( Boolean );
	return `${ how }: ${ counts.join( ', ' ) }`;

}

// The panels stacked up a wall `height` tall, bottom first: tall panels with up to two shorter ones
// on top (fillers, a hand-set panel's 4, 3 or 2 ft), at least one tall panel where the wall's taller
// than the shorter ones, the stack that runs least over the top, then the one with fewest panels.
// `heights` tallest first.
export function panelStack( height, heights ) {

	const [ tall, ...shorts ] = heights;
	const tops = [ [] ];
	for ( let i = 0; i < shorts.length; i ++ ) {

		tops.push( [ shorts[ i ] ] );
		for ( let j = i; j < shorts.length; j ++ ) tops.push( [ shorts[ i ], shorts[ j ] ] );

	}

	let best = null;
	for ( const top of tops ) {

		const rest = height - top.reduce( ( sum, h ) => sum + h, 0 );
		const n = Math.max( height > shorts[ 0 ] + 1e-6 ? 1 : 0, Math.ceil( rest / tall - 1e-6 ) );
		const stack = [ ...Array( n ).fill( tall ), ...top ];
		if ( ! stack.length ) continue;
		const over = stack.reduce( ( sum, h ) => sum + h, 0 ) - height;
		if ( ! best || over < best.over - 1e-6 || ( over < best.over + 1e-6 && stack.length < best.stack.length ) ) best = { stack, over };

	}

	return best.stack;

}

// Hand-set or gang panels on both faces, with their ties and braces.
function panelForms( params, shape, pressure, { faces, ground } ) {

	const system = PANELS[ params.forms ];
	const height = params.height;
	const half = params.thickness / 2;
	const p = pressure.design;
	const fastest = maxRate( system.rating, { element: 'wall', height, temp: params.temp, density: params.density, cement: params.cement } );
	const members = [];
	const stack = panelStack( height, system.heights );

	let panels = 0, fillers = 0;
	const sizes = {};
	// The widest panels that fit along a length, a filler at each end for what's left.
	const panelWidths = length => {

		const full = Math.floor( length / system.width + 1e-9 );
		const rest = length - full * system.width;
		const widths = [];
		if ( rest >= 2 * FILLER_LEAST - 1e-9 ) widths.push( rest / 2 );
		else if ( rest >= FILLER_LEAST - 1e-9 || full === 0 ) widths.push( rest );
		for ( let k = 0; k < full; k ++ ) widths.push( system.width );
		if ( rest >= 2 * FILLER_LEAST - 1e-9 ) widths.push( rest / 2 );
		return widths;

	};
	for ( const side of faces ) {

		for ( const leg of faceLegs( params.points, side * half ) ) {

			const widths = panelWidths( leg.length );
			let s = 0;
			for ( const width of widths ) {

				let y = 0;
				for ( const h of stack ) {

					const filler = width < system.width - 1e-6;
					members.push( { type: 'panel', a: along( leg, s ), b: along( leg, s + width ), out: leg.out, dir: leg.dir, y0: y, y1: y + h, kind: params.forms, filler, depth: system.depth } );
					if ( filler ) fillers ++;
					else {

						panels ++;
						const name = `${ system.width.toFixed( 2 ) } × ${ h.toFixed( 2 ) } m`;
						sizes[ name ] = ( sizes[ name ] ?? 0 ) + 1;

					}

					y += h;

				}

				s += width;

			}

		}

	}

	// Ties at the system's pattern, up every `ties[ 1 ]` from half a spacing up: a hand-set panel's
	// at every joint between panels, where the ties' ends are pinned between the side rails; a gang
	// panel's rods every `ties[ 0 ]` along, half a spacing in from the ends.
	const [ tieAlong, tieUp ] = system.ties;
	const rows = [];
	for ( let y = tieUp / 2; y < height - 0.05; y += tieUp ) rows.push( y );
	if ( ! rows.length ) rows.push( height / 2 );
	let ties = 0;
	for ( const leg of faceLegs( params.points, 0 ) ) {

		let at;
		if ( params.forms === 'hand-set' ) {

			const widths = panelWidths( leg.length );
			at = [];
			for ( let s = 0, k = 0; k < widths.length - 1; k ++ ) at.push( s += widths[ k ] );
			if ( ! at.length ) at.push( leg.length / 2 );

		} else {

			const n = Math.max( 1, Math.ceil( leg.length / tieAlong - 1e-9 ) );
			at = Array.from( { length: n }, ( _, k ) => ( k + 0.5 ) * leg.length / n );

		}

		for ( const y of rows ) {

			for ( const s of at ) members.push( { type: 'tie', at: along( leg, s ), across: [ leg.dir[ 1 ], - leg.dir[ 0 ] ], y, kind: system.tie, face: half, reach: half + system.depth + TIE_PAST } );
			ties += at.length;

		}

	}

	const tieLoad = p * tieAlong * tieUp;
	const braced = bracesFor( members, { points: params.points, half: half + system.depth, height, side: params.braces, ground, low: height <= BRACE.least + 1e-9 } );
	const contact = shape.contact;
	const quantities = { contact, panels: { count: panels, sizes, stack }, fillers: { count: fillers }, ties: { count: ties, kind: system.tie, load: tieLoad, holes: 2 * ties }, braces: { count: braced.count, at: braced.spacing } };
	const flags = [];
	const add = ( id, level, text, source ) => flags.push( { id, level, text, source } );
	if ( p > system.rating + 1e-9 ) {

		// At the full liquid head the rate doesn't matter: only placing it from the top, vibrated,
		// brings the pressure down to the rate's.
		const fullHead = params.placement === 'full-head';
		const rate = fullHead ? 'the full liquid head' : `${ params.rate.toFixed( params.rate < 1 ? 2 : 1 ) } m/h`;
		const instead = fullHead ? 'or use forms rated for the full head' : params.forms === 'hand-set' ? 'or use gang forms' : 'or use forms engineered for it';
		const fits = fastest > 0 && Number.isFinite( fastest );
		const slower = fits ? `${ fullHead ? 'place it from the top, vibrated, ' : 'pour ' }no faster than ${ fastest.toFixed( 2 ).replace( /0$/, '' ) } m/h` : 'no pour rate brings it under (the least pressure is over the rating)';
		add( 'panel-rating', 'stop', `${ p.toFixed( 1 ) } kPa at ${ rate } is over the panels' ${ system.rating } kPa: ${ slower }, ${ instead }.`, SOURCES.panels );

	}

	add( 'tie-load', 'note', `Each tie carries ${ tieLoad.toFixed( 1 ) } kN at the panels' pattern (${ tieAlong.toFixed( 2 ) } m along, ${ tieUp.toFixed( 2 ) } m up): use the panel maker's ties and hardware.`, SOURCES.ties );
	braceFlags( add, { height, braced, side: params.braces, low: height <= BRACE.least + 1e-9 } );
	const sizeText = Object.entries( sizes ).map( ( [ name, count ] ) => `${ count } × ${ name }` ).join( ' + ' );
	const summary = `${ system.label.replace( /^./, c => c.toUpperCase() ) } ${ system.width.toFixed( 2 ) } m wide, stacked ${ stack.map( h => h.toFixed( 2 ) ).join( ' + ' ) } m, ties every ${ tieAlong.toFixed( 2 ) } m along and ${ tieUp.toFixed( 2 ) } m up (${ tieLoad.toFixed( 1 ) } kN each): ${ sizeText }${ fillers ? `, ${ fillers } filler${ fillers > 1 ? 's' : '' }` : '' }, ${ ties } ties${ braced.count ? `, ${ braced.count } pipe braces at ${ braced.spacing.toFixed( 1 ) } m` : '' }`;
	return {
		system: params.forms,
		label: system.label,
		pressure: { ...pressure, maxRate: fastest, rating: system.rating },
		spacing: { ties: tieAlong, rows: tieUp, braces: braced.spacing },
		members,
		quantities,
		contact,
		summary,
		flags,
	};

}

// Pipe braces on one side of a form whose outside is `half` from the centreline: each leg's at no
// more than braceSpacing apart, from END_IN in from its ends, their heads 2/3 up at the form, their
// feet out at 60° on the ground beside it. None on a low form (stakes instead), or with no side.
// A job-built form (`strongback` its height) has each brace's bracket on a double 2x6 strongback
// standing over its walers; a panel's goes on the panel's frame.
function bracesFor( members, { points, half, height, side, ground, low, pad = false, strongback = null } ) {

	if ( low || side === 'none' || pad ) return { count: 0, spacing: null, strongbacks: 0 };
	const { spacing } = braceSpacing( height );
	const head = height * BRACE.at;
	const back = strongback ? LUMBER[ STRONGBACK ].d : 0;
	const run = ( head - ground ) / Math.tan( BRACE.angle * Math.PI / 180 );
	let count = 0;
	for ( const leg of faceLegs( points, ( side === 'left' ? - 1 : 1 ) * half ) ) {

		const n = countFor( Math.max( 0, leg.length - 2 * END_IN ), spacing );
		for ( const s of spread( leg.length, n, Math.min( END_IN, leg.length / 2 ) ) ) {

			const at = along( leg, s );
			if ( strongback ) members.push( { type: 'strongback', at, out: leg.out, dir: leg.dir, y0: strongback.y0, y1: strongback.y1, size: STRONGBACK } );
			const bracket = outward( at, leg.out, back );
			members.push( { type: 'brace', head: [ ...bracket, head ], foot: [ ...outward( bracket, leg.out, run ), ground ], out: leg.out, dir: leg.dir } );
			count ++;

		}

	}

	return { count, spacing, strongbacks: strongback ? count : 0 };

}

function braceFlags( add, { height, braced, side, low } ) {

	if ( braced.count ) {

		const { load, across } = braceSpacing( height );
		add( 'braces', 'note', `Braced on the ${ side } against the larger of ${ BRACE.top } kN/m at the top and a ${ BRACE.wind } kPa wind: pipe braces at ${ BRACE.angle }°, fixed ${ Math.round( BRACE.at * 100 ) } % up, every ${ braced.spacing.toFixed( 1 ) } m (${ load.toFixed( 2 ) } kN/m at their heads, ${ across.toFixed( 1 ) } kN across each). Anchor the feet, and plumb it before the pour.`, SOURCES.braces );

	} else if ( ! low && side === 'none' ) add( 'braces', 'warn', 'No braces: something else must hold it plumb against 1.46 kN/m at the top and the wind (a slab, shores, or braces the other side).', SOURCES.braces );
	if ( height > ENGINEER_OVER + 1e-9 ) add( 'engineer', 'note', `${ height.toFixed( 2 ) } m tall: WorkSafeBC Part 20 (formwork and falsework) and CSA S269.1 may call for forms this tall to be designed by a professional engineer, with the drawings on site.`, SOURCES.engineer );
	add( 'strip-time', 'note', 'Forms stay on until the concrete can stand and carry what\'s on it: strip to the specification or the engineer (often the next day in warm weather, longer in the cold), and cure what\'s stripped.', SOURCES.strip );

}

// --- footings --------------------------------------------------------------------------------------

// The side boards for a footing `depth` deep, bottom to top: the smallest board that reaches it, or
// 2x12s topped with the least board that makes up the rest (tool default after [SP4]).
export function boardStack( depth ) {

	const one = BOARDS.find( ( [ d ] ) => d >= depth - 1e-9 );
	if ( one ) return [ one[ 1 ] ];
	const stack = [];
	let up = 0;
	const [ wide, wideSize ] = BOARDS[ BOARDS.length - 1 ];
	while ( depth - up > wide + 1e-9 ) {

		stack.push( wideSize );
		up += wide;

	}

	const rest = depth - up;
	const top = Object.entries( LUMBER ).find( ( [ , l ] ) => l.d >= rest - 1e-9 );
	stack.push( top ? top[ 0 ] : wideSize );
	return stack;

}

// A footing's forms, as wallForms' plan: lumber side boards on stakes with spreaders across the top
// (and a kicker at each stake past 0.3 m deep), ply forms (a short job-built wall form, no braces),
// or none where it's cast against the earth. Too deep for boards (over 0.6 m): ply, flagged.
// `outline`, a closed ring going anticlockwise, boards round it as round a pad (a slab on grade's
// edge forms, falsework-design.js).
export function footingForms( params, shape, levels = null, { ground: beside = 0, outline = null } = {} ) {

	let ground = beside;
	const pad = params.shape === 'pad' || !! outline;
	const flags = [];
	const add = ( id, level, text, source ) => flags.push( { id, level, text, source } );
	if ( params.forms === 'earth' ) {

		add( 'earth', 'note', `Cast against the earth: no forms, ${ sizeText( 0.075, params.code ) } cover to the bars, the bottom firm, level and clean, the concrete ordered with 10 % over the neat volume.`, 'CSA A23.1-19 Table 17; tool default' );
		return { system: 'earth', label: 'cast against the earth', pressure: null, spacing: {}, members: [], quantities: { contact: 0 }, contact: 0, summary: 'None: cast neat against the excavation', flags };

	}

	// Buried with no pit or trench dug for it (the ground beside it over its bottom): forms can't be set
	// there, so they're drawn within its depth as if it were dug to its bottom (no stakes or kickers up
	// through the ground), and it says to dig for it.
	if ( ground > BURIED + 1e-9 ) {

		add( 'no-pit', 'warn', `The ground beside it is ${ ground.toFixed( 2 ) } m over its bottom, with no pit or trench dug for it: its forms are drawn as if it were dug to its bottom. Dig for it (an excavation or a trench), or cast it against the earth.`, 'tool default' );
		ground = 0;

	}

	const ring = outline ?? ( pad ? padOutline( params )[ 0 ] : null );
	const points = ring ? [ ...ring, ring[ 0 ] ] : params.points;
	const thickness = pad ? 0 : params.width;
	if ( params.forms === 'ply' || params.depth > BOARD_MOST + 1e-9 ) {

		if ( params.forms !== 'ply' ) add( 'boards-deep', 'warn', `${ params.depth.toFixed( 2 ) } m is deeper than side boards go (${ BOARD_MOST } m): laid out as ply forms instead. Pick ply forms to say so.`, 'tool default after ACI SP-4' );
		const pressure = formPressure( { element: 'wall', height: params.depth, rate: params.rate, temp: params.temp, density: params.density, cement: params.cement, placement: 'full-head' } );
		const ply = { ...params, ply: 'plyform', stud: '2x4', waler: '2x4', tie: 'snap', thickness, height: params.depth };
		const plan = jobBuilt( ply, shape, pressure, { faces: pad ? [ 1 ] : [ 1, - 1 ], ground, braces: 'none', thickness, height: params.depth, points, pad } );
		plan.flags = [ ...flags, ...plan.flags.filter( f => f.id !== 'braces' ) ];
		plan.label = 'ply footing forms';
		return plan;

	}

	// Lumber: the boards on edge along each side, outside the concrete, stacked to the depth.
	const stack = boardStack( params.depth );
	const half = thickness / 2;
	const board = LUMBER[ '2x4' ].b;
	const top = stack.reduce( ( sum, size ) => sum + LUMBER[ size ].d, 0 );
	const members = [];
	let boards = 0, metres = 0, sides = 0, stakes = 0, kickers = 0;
	const faces = pad ? [ 1 ] : [ 1, - 1 ];
	const stakeLegs = [];
	for ( const side of faces ) {

		const sign = pad ? 1 : side;
		const legs = faceLegs( points, sign * half );
		// Each board runs on past the corner on the outside, to the outside of the next leg's.
		const reach = { outside: board, inside: 0 };
		legs.forEach( leg => {

			const [ s0, s1 ] = [ - ( reach[ leg.starts ] ?? 0 ), leg.length + ( reach[ leg.ends ] ?? 0 ) ];
			let y = 0;
			for ( const size of stack ) {

				const d = LUMBER[ size ].d;
				members.push( { type: 'board', a: along( leg, s0 ), b: along( leg, s1 ), out: leg.out, dir: leg.dir, y0: y, y1: y + d, size } );
				boards ++;
				metres += s1 - s0;
				y += d;

			}

			sides += leg.length;

		} );
		// Stakes outside the boards, every 1.2 m from end to end.
		for ( const leg of faceLegs( points, sign * ( half + board ) ) ) {

			stakeLegs.push( leg );
			for ( const s of spread( leg.length, countFor( leg.length, STAKE.at ), Math.min( board, leg.length / 2 ) ) ) {

				const at = along( leg, s );
				members.push( { type: 'stake', at, out: leg.out, dir: leg.dir, top, bottom: ground - STAKE.driven } );
				stakes ++;
				if ( params.depth > KICKED_OVER + 1e-9 ) {

					// A 2x4 from the stake's top down at 45° to a short stake driven out on the ground.
					const run = top - ground;
					const foot = outward( at, leg.out, run );
					members.push( { type: 'kicker', from: [ ...outward( at, leg.out, LUMBER[ '2x4' ].b ), top - 0.05 ], to: [ ...foot, ground + 0.08 ], out: leg.out, dir: leg.dir } );
					members.push( { type: 'stake', at: outward( foot, leg.out, LUMBER[ '2x4' ].b ), out: leg.out, dir: leg.dir, top: ground + 0.15, bottom: ground - STAKE.driven } );
					kickers ++;
					stakes ++;

				}

			}

		}

	}

	// An open strip's ends: boards across, between the side boards.
	if ( ! pad && ! isLoop( points ) ) {

		const legs = faceLegs( points, 0 );
		for ( const [ leg, s, way ] of [ [ legs[ 0 ], 0, - 1 ], [ legs[ legs.length - 1 ], legs[ legs.length - 1 ].length, 1 ] ] ) {

			const centre = along( leg, s );
			const out = leg.dir.map( x => x * way );
			const across = [ leg.dir[ 1 ], - leg.dir[ 0 ] ];
			let y = 0;
			for ( const size of stack ) {

				const d = LUMBER[ size ].d;
				members.push( { type: 'board', a: outward( centre, across, half + board ), b: outward( centre, across, - half - board ), out, dir: across.map( x => - x ), y0: y, y1: y + d, size, end: true } );
				boards ++;
				metres += 2 * half + 2 * board;
				y += d;

			}

		}

	}

	// Spreaders: a 2x4 across the top, stake to stake, every 1.2 m along a strip (the right side's
	// legs) or across a pad's width along its length.
	let spreaders = 0;
	const crossing = outline ? [] : pad ? [ { a: [ 0, - params.length / 2 ], dir: [ 0, 1 ], length: params.length, across: params.width } ] : faceLegs( points, 0 ).map( leg => ( { ...leg, across: thickness } ) );
	for ( const leg of crossing ) {

		const right = [ leg.dir[ 1 ], - leg.dir[ 0 ] ];
		const reach = leg.across / 2 + 2 * board;
		// Clear of the next leg's where it meets another at a bend.
		const [ s0, s1 ] = [ leg.starts ? leg.across / 2 + 0.1 : 0.1, leg.length - ( leg.ends ? leg.across / 2 + 0.1 : 0.1 ) ];
		if ( s1 < s0 ) continue;
		const n = countFor( s1 - s0, SPREADER_AT );
		for ( const s of Array.from( { length: n }, ( _, k ) => n > 1 ? s0 + ( s1 - s0 ) * k / ( n - 1 ) : ( s0 + s1 ) / 2 ) ) {

			const at = along( leg, s );
			members.push( { type: 'spreader', a: outward( at, right, reach ), b: outward( at, right, - reach ), y: top, dir: right } );
			spreaders ++;

		}

	}

	const contact = shape.contact;
	const quantities = { contact, boards: { count: boards, metres, sides, sizes: stack }, stakes: { count: stakes }, spreaders: { count: spreaders }, kickers: { count: kickers } };
	add( 'strip-time', 'note', 'Side forms come off once the concrete holds its edges (usually the next day): strip to the specification.', SOURCES.strip );
	const summary = lumberSummary( stack, quantities );
	return { system: 'lumber', label: 'lumber side boards on stakes', pressure: null, spacing: { stakes: STAKE.at, spreaders: SPREADER_AT }, members, quantities, contact, summary, flags };

}


// "2x12 side boards on edge, 20.0 m of side (40.8 m of board), 34 2x4 stakes at 4 ft driven 0.45 m, 16
// spreaders": a footing's lumber forms, from their quantities.
export function lumberSummary( stack, q ) {

	return `${ stack.join( ' under ' ) } side boards on edge, ${ q.boards.sides.toFixed( 1 ) } m of side (${ q.boards.metres.toFixed( 1 ) } m of board), ${ q.stakes.count } 2x4 stakes at ${ ( STAKE.at / INCH / 12 ).toFixed( 0 ) } ft driven ${ STAKE.driven } m, ${ q.spreaders.count } spreaders${ q.kickers.count ? `, ${ q.kickers.count } kickers` : '' }`;

}

// The ground beside a footing this far over its bottom (m) or more is ground it's buried in, with no
// pit dug for it (tool default).
const BURIED = 0.05;

// --- columns ---------------------------------------------------------------------------------------

// The pressure on a column's form `height` tall, `y` up from its foot: the design pressure, no more
// than the liquid head over that point.
function pressureAt( pressure, height, y, density = DENSITY ) {

	return Math.min( pressure.design, density * G * Math.max( 0, height - y ) / 1000 );

}

// The clamps up a job-built column form `height` tall: the first 0.15 m up, each next at the smaller
// of the stiffeners' span and what keeps a clamp within its safe load (the pressure over the spacing
// and the column's width, shared by the clamp's two side bars, each in tension with half), both at
// the pressure where the one below is (it eases up the column as the head falls), rounded down to
// the clamp steps and no more than 0.61 m; the last within 0.3 m of the top. { rows: [ { y, spacing, load (kN on a side bar), p } ], fails: [ the
// heights no step fits ] }.
export function clampRows( pressure, { height, width, stiffeners, density = DENSITY, limit = DEFLECTION[ 'A-B' ] } ) {

	const member = lumberMember( STIFFENER, { repetitive: true } );
	const rows = [];
	let y = CLAMP.first;
	const fails = [];
	for ( let guard = 0; guard < 200; guard ++ ) {

		const p = pressureAt( pressure, height, y, density );
		const span = spanLimit( Math.max( 1, p * 1000 * stiffeners ), member, { support: 2 * member.d, limit } ).span;
		const step = stepDown( Math.min( span, CLAMP.widest, CLAMP.side / Math.max( 1e-6, p * width / 2 ) ), STEPS.clamps );
		if ( step === null ) fails.push( y );
		const spacing = step ?? STEPS.clamps[ 0 ];
		rows.push( { y, spacing, load: p * spacing * width / 2, p } );
		if ( height - y <= WALER_ENDS.top + 1e-9 ) break;
		y = Math.min( y + spacing, height - 0.1 );

	}

	return { rows, fails };

}

// A column's forms: { system, label, pressure, spacing, members, quantities, contact, summary, flags },
// as wallForms'. shape as concrete-design.js pourShape gives it; `ground`: the ground beside it, m
// above (or, below zero, under) its bottom, where its braces land.
export function columnForms( params, shape, levels = null, { ground = 0 } = {} ) {

	const height = params.height;
	const width = params.width;
	const length = columnLength( params );
	const round = params.section === 'round';
	const pressure = formPressure( { element: 'column', height, rate: params.rate, temp: params.temp, density: params.density, cement: params.cement, placement: params.placement } );
	const p = pressure.design;
	const members = [];
	const flags = [];
	const add = ( id, level, text, source ) => flags.push( { id, level, text, source } );
	const ply = PLY.plyform;
	const stud = LUMBER[ STIFFENER ];
	let out = 0;
	let quantities, summary, label, spacing = {}, maxRateOf = null, rating = null;

	if ( params.forms === 'job-built' ) {

		// Ply on four faces, the two across u running past the others' edges; 2x4 stiffeners on edge
		// on each face, no further apart than the ply spans at the pressure, at least two a face.
		const limit = DEFLECTION[ params.surface ] ?? DEFLECTION[ 'A-B' ];
		const plySpan = spanLimit( p * 1000, ply, { support: stud.b, limit } ).span;
		const across = [ width, length ];
		const counts = across.map( w => Math.max( 2, Math.ceil( w / plySpan - 1e-9 ) + 1 ) );
		const faces = columnFaces( width, length );
		let stiffeners = 0;
		faces.forEach( ( face, i ) => {

			const run = i % 2 ? length : width;
			const lap = i % 2 ? 0 : ply.thick;
			members.push( { type: 'ply', a: along( face, - lap ), b: along( face, run + lap ), out: face.out, dir: face.dir, y0: 0, y1: height, thick: ply.thick } );
			const n = counts[ i % 2 ];
			// The face's stiffeners, outside the ply (and the side ply's edges, on the lapped faces).
			for ( const s of spreadAcross( run + 2 * ply.thick, n, stud.b / 2 ) ) members.push( { type: 'stud', at: outward( along( face, s - ply.thick ), face.out, ply.thick ), out: face.out, dir: face.dir, y0: 0, y1: height, size: STIFFENER } );
			stiffeners += n;

		} );
		// The stiffeners' spacing on the wider face sets the clamps.
		const gap = Math.max( ...across.map( ( w, i ) => ( w + 2 * ply.thick - stud.b ) / ( counts[ i ] - 1 ) ) );
		const { rows, fails } = clampRows( pressure, { height, width: Math.max( width, length ), stiffeners: gap, density: params.density, limit } );
		out = ply.thick + stud.d;
		for ( const row of rows ) members.push( { type: 'clamp', y: row.y, width: width + 2 * out, length: length + 2 * out, load: row.load } );
		const most = rows.reduce( ( m, r ) => Math.max( m, r.load ), 0 );
		const sheets = Math.ceil( shape.contact / ( SHEET_SIZE[ 0 ] * SHEET_SIZE[ 1 ] ) - 1e-9 );
		quantities = { contact: shape.contact, plySheets: sheets, stiffeners: { count: stiffeners, metres: stiffeners * height, size: STIFFENER, perFace: counts }, clamps: { count: rows.length, first: rows[ 0 ].spacing, most } };
		spacing = { stiffeners: gap, clamps: rows[ 0 ].spacing };
		label = 'job-built ply with column clamps';
		if ( fails.length ) add( 'no-spacing', 'stop', `No clamp spacing works at ${ p.toFixed( 1 ) } kPa: heavier stiffeners, or a slower pour. Laid out at the closest step for now.`, SOURCES.clamps );
		if ( most > CLAMP.side + 1e-9 ) add( 'clamp-load', 'stop', `The clamps carry up to ${ most.toFixed( 1 ) } kN a side bar, over their ${ CLAMP.side } kN: closer clamps, heavier ones, or a slower pour.`, SOURCES.clamps );
		if ( Math.max( width, length ) > CLAMP.most + 1e-9 ) add( 'clamp-size', 'warn', `${ sizeText( Math.max( width, length ), params.code ) } across is wider than column clamps go (${ params.code === 'aci' ? '36 in' : `${ Math.round( CLAMP.most * 1000 ) } mm, 36 in` }): heavier clamps, or form it as a wall with walers and ties through.`, SOURCES.clamps );
		const inches = m => `${ Math.round( m / INCH ) } in`;
		const perFace = counts[ 0 ] === counts[ 1 ] ? `${ counts[ 0 ] } stiffeners a face` : `${ counts[ 0 ] } and ${ counts[ 1 ] } stiffeners a face`;
		summary = `Plyform with ${ perFace } (2x4 on edge), ${ rows.length } column clamps from ${ inches( rows[ 0 ].spacing ) } apart at the foot (${ most.toFixed( 1 ) } kN a side at most, of ${ CLAMP.side }), ${ sheets } sheet${ sheets === 1 ? '' : 's' }`;

	} else if ( params.forms === 'steel' ) {

		// Modular steel panels round it, yoked every 0.6 m.
		const depth = 0.08;
		const faces = columnFaces( width, length );
		faces.forEach( ( face, i ) => {

			const run = i % 2 ? length : width;
			members.push( { type: 'panel', a: along( face, 0 ), b: along( face, run ), out: face.out, dir: face.dir, y0: 0, y1: height, kind: 'steel', depth } );

		} );
		let yokes = 0;
		for ( let y = CLAMP.first; y < height - 0.05; y += YOKE_AT ) {

			members.push( { type: 'clamp', y, width: width + 2 * depth, length: length + 2 * depth, yoke: true } );
			yokes ++;

		}

		out = depth;
		label = 'modular steel column forms';
		rating = COLUMN_FORMS.steel.rating;
		quantities = { contact: shape.contact, panels: { count: 4 }, yokes: { count: yokes } };
		spacing = { yokes: YOKE_AT };
		summary = `Modular steel panels on four faces, rated ${ rating } kPa, ${ yokes } yokes at ${ YOKE_AT } m`;

	} else {

		// Round: a fibre tube, the nearest size at or over the diameter, or a two-piece steel form.
		const steel = params.forms === 'steel-round';
		const tube = TUBES.find( n => n * INCH >= width - 1e-9 ) ?? null;
		const diameter = steel ? width : ( tube ?? TUBES[ TUBES.length - 1 ] ) * INCH;
		const wall = steel ? 0.006 : 0.01;
		members.push( { type: steel ? 'roundForm' : 'tube', y0: 0, y1: height, diameter, wall } );
		out = ( diameter - width ) / 2 + wall + ( steel ? 0.05 : 0 );
		if ( steel ) {

			rating = COLUMN_FORMS[ 'steel-round' ].rating;
			label = 'two-piece round steel form';
			quantities = { contact: shape.contact, forms: { count: 1 } };
			summary = `A two-piece round steel form ${ Math.round( width * 1000 ) } mm across, bolted at its flanges, rated ${ rating } kPa`;

		} else {

			label = 'fibre tube (Sonotube-type)';
			quantities = { contact: shape.contact, tube: { size: tube, count: 1, length: height } };
			summary = tube ? `A ${ tube } in (${ Math.round( tube * INCH * 1000 ) } mm) fibre tube, ${ height.toFixed( 2 ) } m, single use` : 'No fibre tube is that big';
			if ( ! tube ) add( 'tube-size', 'stop', `${ sizeText( width, params.code ) } is wider than fibre tubes come (${ TUBES[ TUBES.length - 1 ] } in): a round steel form.`, SOURCES.tubes );
			else if ( diameter - width > TUBE_OVER + 1e-9 ) add( 'tube-size', 'note', `The nearest tube is ${ tube } in${ params.code === 'aci' ? '' : ` (${ Math.round( diameter * 1000 ) } mm)` }, ${ sizeText( diameter - width, params.code ) } over the ${ sizeText( width, params.code ) } drawn: the column comes out that size, or order a metric tube.`, SOURCES.tubes );
			if ( height > TUBE_CHECK.height + 1e-9 || width > TUBE_CHECK.across + 1e-9 ) add( 'tube-check', 'warn', `${ height.toFixed( 1 ) } m tall and ${ sizeText( width, params.code ) } across: check the tube maker's pour rate for it, and brace it well.`, SOURCES.tubes );

		}

	}

	// Steel forms past their rating: the fastest pour they take.
	if ( rating !== null ) {

		maxRateOf = maxRate( rating, { element: 'column', height, temp: params.temp, density: params.density, cement: params.cement } );
		if ( p > rating + 1e-9 ) {

			const rate = params.placement === 'full-head' ? 'the full liquid head' : `${ params.rate.toFixed( params.rate < 1 ? 2 : 1 ) } m/h`;
			const slower = maxRateOf > 0 && Number.isFinite( maxRateOf ) ? `pour no faster than ${ maxRateOf.toFixed( 2 ).replace( /0$/, '' ) } m/h from the top` : 'no pour rate brings it under';
			add( 'panel-rating', 'stop', `${ p.toFixed( 1 ) } kPa (${ rate }) is over the forms' ${ rating } kPa: ${ slower }, or use forms rated for it.`, SOURCES.panels );

		}

	}

	// Braces: two at right angles on plan (four over 4.5 m), their heads 2/3 up on the form, their
	// feet out at 60° on the ground beside it.
	const four = height > FOUR_BRACES_OVER + 1e-9;
	const head = height * BRACE.at;
	const run = Math.max( 0.3, ( head - ground ) / Math.tan( BRACE.angle * Math.PI / 180 ) );
	const sides = four ? [ [ 0, - 1 ], [ 1, 0 ], [ 0, 1 ], [ - 1, 0 ] ] : [ [ 0, - 1 ], [ 1, 0 ] ];
	for ( const dir of sides ) {

		const reach = ( round ? width / 2 : Math.abs( dir[ 0 ] ) ? width / 2 : length / 2 ) + out;
		const at = [ dir[ 0 ] * reach, dir[ 1 ] * reach ];
		members.push( { type: 'brace', head: [ ...at, head ], foot: [ at[ 0 ] + dir[ 0 ] * run, at[ 1 ] + dir[ 1 ] * run, ground ], out: dir, dir: [ - dir[ 1 ], dir[ 0 ] ] } );

	}

	quantities.braces = { count: sides.length };
	summary += `, ${ sides.length } pipe braces`;
	add( 'braces', 'note', `Braced ${ sides.length === 4 ? 'four ways' : 'two ways at right angles' }, pipe braces at ${ BRACE.angle }° to ${ Math.round( BRACE.at * 100 ) } % up: plumb it both ways before the pour, and anchor the feet.`, SOURCES.braces );
	if ( height > ENGINEER_OVER + 1e-9 ) add( 'engineer', 'note', `${ height.toFixed( 2 ) } m tall: WorkSafeBC Part 20 (formwork and falsework) and CSA S269.1 may call for forms this tall to be designed by a professional engineer, with the drawings on site.`, SOURCES.engineer );
	add( 'strip-time', 'note', 'Column forms come off once the concrete holds its shape (often the next day): strip to the specification, and cure what\'s stripped.', SOURCES.strip );
	return {
		system: params.forms,
		label,
		pressure: { ...pressure, maxRate: maxRateOf, ...( rating !== null ? { rating } : {} ) },
		spacing,
		members,
		quantities,
		contact: shape.contact,
		summary,
		flags,
	};

}

// A rectangular column's four faces, anticlockwise from its south (−v) face: each { a (its start
// corner), dir (along it), out (away from the concrete), length }.
function columnFaces( width, length ) {

	const [ hw, hl ] = [ width / 2, length / 2 ];
	return [
		{ a: [ - hw, - hl ], dir: [ 1, 0 ], out: [ 0, - 1 ], length: width },
		{ a: [ hw, - hl ], dir: [ 0, 1 ], out: [ 1, 0 ], length },
		{ a: [ hw, hl ], dir: [ - 1, 0 ], out: [ 0, 1 ], length: width },
		{ a: [ - hw, hl ], dir: [ 0, - 1 ], out: [ - 1, 0 ], length },
	];

}

// n positions spread evenly over a length, `inset` from each end.
function spreadAcross( length, n, inset ) {

	const run = Math.max( 0, length - 2 * inset );
	return Array.from( { length: n }, ( _, k ) => inset + run * k / Math.max( 1, n - 1 ) );

}
