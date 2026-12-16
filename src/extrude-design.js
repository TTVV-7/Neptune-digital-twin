// An extruded pour: any plan outline (or a stack of them: steps) cast between a bottom and a top,
// with optional 45° chamfers (its top edges, its bottom edges, its vertical corners): a pedestal
// with a notch, an L-shaped block, a chamfered pile cap. Status new (to pour), existing (in place)
// or demo (to come out), as the other pours (concrete-design.js). A new one has its volume (exact,
// chamfers and all: extrude-shape.js), job-built ply forms round each tier's vertical faces (the
// footing forms' own design, formwork-design.js footingForms round an outline, no ties through),
// less the faces cast against existing work or the earth (against-design.js applyAgainst, tier by
// tier), its chamfer strips, and, only where bars are given, a mat each way at its bottom (and its
// top) as a pad's. An existing or demo one has none of those; demo, or existing cut at a level
// (cutAt: existing below, demo above), gives the concrete to break out and haul.
//
// Its faces are numbered round each tier's outline in the order its points were given, from its
// first edge (point 1 to point 2), tier by tier: the P panel and the MCP server's against number
// them so.
//
// No scene, no DOM and no three.js: the editor (extrude.js), the MCP server and the tests use it.

import { DEFLECTION, DENSITY, EXPOSURES, FC, WASTE, YD3, orderOf } from './concrete-sizes.js';
import { CEMENTS, PLACEMENTS, formPressure } from './form-pressure.js';
import { BARS, barOf, lapLength, sizeText, softConvert } from './rebar-sizes.js';
import { clipLine } from './rebar-design.js';
import { insidePolygon } from './polygon.js';
import polygonClipping from 'polygon-clipping';
import { footingForms } from './formwork-design.js';
import { againstOf, applyAgainst } from './against-design.js';
import { bulkheadPlan, bulkheadSummary, bulkheadsOf } from './bulkhead-design.js';
import { ADHESIVES, DEMO_DENSITY, STAGES } from './concrete-design.js';
import { EXTRUDE, anticlockwise, chamferOf, cutTiers, insetBy, insetTerms, outlineOf, signedArea, solidShape, solidVolume, stepsOf, tiersOf, tiersOverlap } from './extrude-shape.js';

export { EXTRUDE };
export const EXTRUDE_STATUSES = { 'new: to be poured': 'new', 'existing: in place': 'existing', 'demo: to be demolished': 'demo' };
export const EXTRUDE_LEVEL_BY = { 'on the ground under it': 'ground', 'at a level': 'level', 'on what it\'s set on (the top under it)': 'footing' };
export const EXTRUDE_FORMS = { 'job-built ply round its faces': 'ply', 'none: cast against the earth': 'earth' };
// The forms as any add_concrete element names them, to an extrude's: job-built (a wall's and a
// column's word), ply and lumber (a footing's) are its job-built ply; earth and none, cast against the
// earth.
export const EXTRUDE_FORM_WORDS = { ply: 'ply', 'job-built': 'ply', lumber: 'ply', earth: 'earth', none: 'earth' };
export const formsOf = value => EXTRUDE_FORM_WORDS[ String( value ?? '' ).trim().toLowerCase() ] ?? null;
export { STAGES };
export const CONDITIONS = [ 'sound', 'delaminated', 'unknown' ];
// A chamfer this small or less is a chamfer strip in the form's corner; bigger, a sloped face formed
// (tool default).
const STRIP_MOST = 0.05;
// Cover to a mat: the bottom cast on the ground, the sides and the top (m, tool default after CSA
// A23.1 Table 17).
const COVER = { bottom: 0.075, side: 0.05, top: 0.05 };
const HEIGHT = { least: 0.05, most: 30, default: 1 };
const SQUARE = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ];

// What each key means when it's missing: the save leaves out keys at these.
export function extrudeDefaults( p = {} ) {

	const bar = size => softConvert( size, p.code === 'aci' ? 'aci' : 'csa' );
	return {
		label: '', status: 'new', height: HEIGHT.default, levelBy: 'ground', bottom: null, on: '',
		chamferTop: 0, chamferBottom: 0, chamferVertical: 0,
		fc: 25, exposure: 'N', code: 'csa', waste: null, against: [], bulkheads: [], forms: 'ply', surface: 'A-B',
		rate: 1.5, temp: 10, density: DENSITY, cement: 'gu', placement: 'top',
		barSize: bar( '15M' ), barAt: 0, topBarAt: 0,
		cutAt: null, condition: '', verify: false, adjacent: [],
		pour: '', grout: 0, bars: null, dowels: [], stage: 'poured',
	};

}

// Its params with defaults filled in and clamped. Never throws. Steps (two or more tiers) set its
// points (the first tier's) and its height (the highest tier's top); one step is just its outline.
export function normaliseExtrude( p = {} ) {

	const d = extrudeDefaults( p );
	let steps = stepsOf( p.steps );
	let points = outlineOf( p.points ) ?? SQUARE.map( q => [ ...q ] );
	let height = round( clamp( p.height, HEIGHT.least, HEIGHT.most, d.height ), 3 );
	if ( steps.length === 1 ) {

		( { points } = steps[ 0 ] );
		height = round( steps[ 0 ].to - steps[ 0 ].from, 3 );
		steps = [];

	} else if ( steps.length ) {

		( { points } = steps[ 0 ] );
		height = Math.max( ...steps.map( s => s.to ) );

	}

	const code = p.code === 'aci' ? 'aci' : 'csa';
	return {
		label: typeof p.label === 'string' ? p.label.trim().slice( 0, 12 ) : '',
		status: Object.values( EXTRUDE_STATUSES ).includes( p.status ) ? p.status : 'new',
		points,
		height,
		levelBy: [ 'level', 'footing' ].includes( p.levelBy ) ? p.levelBy : 'ground',
		bottom: level( p.bottom ),
		on: idOf( p.on ),
		...chamferKeys( p ),
		fc: Object.values( FC ).includes( Number( p.fc ) ) ? Number( p.fc ) : d.fc,
		exposure: Object.hasOwn( EXPOSURES, p.exposure ) ? p.exposure : d.exposure,
		code,
		waste: p.waste === null || p.waste === undefined || p.waste === '' ? null : round( clamp( p.waste, 0, 25, 5 ), 1 ),
		against: againstOf( p.against ),
		// Faces formed by a bulkhead, a construction joint (bulkhead-design.js).
		bulkheads: bulkheadsOf( p.bulkheads ),
		forms: formsOf( p.forms ) ?? 'ply',
		surface: Object.hasOwn( DEFLECTION, p.surface ) ? p.surface : d.surface,
		rate: round( clamp( p.rate, 0.1, 10, d.rate ), 2 ),
		temp: round( clamp( p.temp, - 10, 40, d.temp ), 1 ),
		density: Math.round( clamp( p.density, 1800, 2500, d.density ) ),
		cement: Object.values( CEMENTS ).includes( p.cement ) ? p.cement : d.cement,
		placement: Object.values( PLACEMENTS ).includes( p.placement ) ? p.placement : d.placement,
		barSize: BARS[ p.barSize ] ? softConvert( p.barSize, code ) : d.barSize,
		barAt: spacing( p.barAt ),
		topBarAt: spacing( p.topBarAt ),
		...existingKeys( p ),
		// Its pour group (the takeoff's trucks) and grout on its top (m thick, 0 for none), as a pour's.
		pour: typeof p.pour === 'string' ? p.pour.trim().slice( 0, 24 ) : '',
		grout: round( clamp( p.grout, 0, 0.2, 0 ), 3 ),
		// Bars as the drawings give them (extrudeRebar), its dowels (pour-works.js extrudeDowels) and
		// what's shown (a pour's stage: bars only and formed show the bars, the concrete see-through).
		bars: barsOf( p.bars, code ),
		dowels: dowelsOf( p.dowels, code ),
		stage: Object.values( STAGES ).includes( p.stage ) ? p.stage : d.stage,
		...steps.length ? { steps } : {},
	};

}

// The chamfers, as kept: chamferTop, chamferBottom, chamferVertical (m; 0 for none).
export function chamferKeys( p ) {

	const c = chamferOf( p );
	return { chamferTop: c.top, chamferBottom: c.bottom, chamferVertical: c.vertical };

}

// What existing work keeps besides its shape: where it's cut for partial demo (cutAt, a level: demo
// above, existing below), its condition, verify (VERIFY ON SITE), and the items it adjoins (their ids).
export function existingKeys( p ) {

	return {
		cutAt: level( p.cutAt ),
		condition: CONDITIONS.includes( p.condition ) ? p.condition : '',
		verify: p.verify === true,
		adjacent: Array.isArray( p.adjacent ) ? [ ...new Set( p.adjacent.filter( id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test( id ) ) ) ].slice( 0, 20 ) : [],
	};

}

// As saved: its points always, its steps where it has them, every other key only where it isn't
// its default.
export function saveExtrude( params ) {

	const p = normaliseExtrude( params );
	const d = extrudeDefaults( p );
	const out = {};
	for ( const [ key, value ] of Object.entries( p ) ) {

		if ( key === 'points' ) out.points = value.map( q => [ ...q ] );
		else if ( key === 'steps' ) out.steps = value.map( s => ( { points: s.points.map( q => [ ...q ] ), from: s.from, to: s.to } ) );
		else if ( key === 'bars' ) {

			if ( value ) out.bars = JSON.parse( JSON.stringify( value ) );

		} else if ( key === 'dowels' ) {

			if ( value.length ) out.dowels = value.map( d => ( { ...d } ) );

		} else if ( ( key === 'against' || key === 'adjacent' ) && Array.isArray( value ) ) {

			if ( value.length ) out[ key ] = [ ...value ];

		} else if ( key === 'bulkheads' ) {

			if ( value.length ) out.bulkheads = value.map( b => ( { ...b } ) );

		} else if ( key === 'height' && p.steps ) continue;
		else if ( d[ key ] !== value ) out[ key ] = value;

	}

	return out;

}

// The next label: X1, X2...
export function nextExtrudeLabel( labels ) {

	const taken = labels.map( label => /^X(\d+)$/i.exec( String( label ?? '' ).trim() ) ).filter( Boolean ).map( m => Number( m[ 1 ] ) );
	return `X${ Math.max( 0, ...taken ) + 1 }`;

}

// --- shape and levels ------------------------------------------------------------------------------

// solidShape's (extrude-shape.js), and contact: its vertical faces' area, all formed.
export function extrudeShape( params ) {

	const shape = solidShape( params );
	const contact = tiersOf( params ).reduce( ( sum, t ) => sum + insetTerms( t.points ).perimeter * ( t.to - t.from ), 0 );
	return { ...shape, contact, length: shape.perimeter, legs: [], ends: 0 };

}

// { bottom, top, ground, cut }: its bottom on the ground under it, at its level, or on what it's set
// on (levelBy footing: onTop, the top of that under it, as pour-works.js and the editor find it; the
// ground where that's gone); cut, its cutAt where that's between its bottom and its top (else null).
export function extrudeLevels( params, ground, onTop = null ) {

	const bottom = params.levelBy === 'level' && params.bottom !== null ? params.bottom : params.levelBy === 'footing' && Number.isFinite( onTop ) ? onTop : ground;
	const top = bottom + params.height;
	const cut = params.cutAt !== null && params.cutAt !== undefined && params.cutAt > bottom + 1e-3 && params.cutAt < top - 1e-3 ? params.cutAt : null;
	return { bottom, top, ground, cut };

}

// Whether its tiers overlap each other (the same concrete counted twice): [ [ i, j ] ].
export function overlappingTiers( params ) {

	const tiers = tiersOf( params );
	const out = [];
	for ( let i = 0; i < tiers.length; i ++ ) for ( let j = i + 1; j < tiers.length; j ++ ) if ( tiersOverlap( tiers[ i ], tiers[ j ] ) ) out.push( [ i + 1, j + 1 ] );
	return out;

}

// The concrete to break out: { volume, tonnes, below (left in place) } for demo (all of it) or an
// existing element cut at a level (what's above it); null where nothing comes out. Its saw cut at
// the cut plane: { length (round it), area (its section there) }.
export function demoOf( params, shape, levels ) {

	if ( params.status === 'demo' ) return { volume: shape.volume, tonnes: shape.volume * DEMO_DENSITY, below: 0, cut: null };
	if ( params.status !== 'existing' || levels.cut === null ) return null;
	const at = levels.cut - levels.bottom;
	const above = solidVolume( shape.tiers, at, Infinity );
	const below = shape.volume - above;
	// The saw cut: round each tier's section at the cut, and its area.
	let length = 0, area = 0;
	for ( const tier of cutTiers( shape.tiers, at ) ) {

		const t = Math.max( 0, tier.from + tier.bottom - at ) + Math.max( 0, at - ( tier.to - tier.top ) );
		const ring = insetBy( tier.ring, t );
		const terms = insetTerms( ring );
		length += terms.perimeter;
		area += terms.area;

	}

	return { volume: above, tonnes: above * DEMO_DENSITY, below, cut: { level: levels.cut, length, area } };

}

// --- faces ---------------------------------------------------------------------------------------

// Its vertical faces, numbered round each tier's outline in its points' order, tier by tier, in its
// frame: [ { n, tier (1 on), a, b, dir, out (away from the concrete), length, height, from, to } ].
export function extrudeFaces( params ) {

	const faces = [];
	tiersOf( params ).forEach( ( tier, k ) => {

		const ring = tier.points;
		const ccw = anticlockwise( ring ) === ring;
		for ( let i = 0; i < ring.length; i ++ ) {

			const [ a, b ] = [ ring[ i ], ring[ ( i + 1 ) % ring.length ] ];
			const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			if ( length < 1e-6 ) continue;
			const dir = [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ];
			// Anticlockwise, the concrete's on the left: out is to the right.
			const out = ccw ? [ dir[ 1 ], - dir[ 0 ] ] : [ - dir[ 1 ], dir[ 0 ] ];
			faces.push( { n: faces.length + 1, tier: k + 1, a, b, dir, out, length, height: tier.to - tier.from, from: tier.from, to: tier.to } );

		}

	} );
	return faces;

}

// A tier as a pour of its own for the forms and against-design.js (concrete-design.js pourShape's
// EXTRUDE): its outline from 0 to its height.
export function tierPour( params, tier, against = [] ) {

	return { ...params, points: tier.points, height: tier.to - tier.from, steps: undefined, against };

}

// --- forms ---------------------------------------------------------------------------------------

// Its forms: footingForms' job-built ply round each tier's outline (the tier's own height), off the
// faces cast against (covered: { [ n ]: [ [ y0, y1 ] ] } up from the element's bottom, as
// applyAgainst takes them), with the chamfer strips or sloped chamfer faces it needs. { system,
// label, contact, tiers: [ plan ], quantities: { plySheets, studs, walerMetres, kickers, stakes },
// chamfer: { strip (m), sloped (m²) }, summary, flags, against: { faces, area } | null }.
export function extrudeForms( params, levels = null, { ground = 0, covered = null, what = 'existing work or the earth' } = {} ) {

	const flags = [];
	if ( params.status !== 'new' ) return { system: 'none', label: params.status === 'demo' ? 'to be demolished' : 'existing', contact: 0, tiers: [], quantities: {}, chamfer: { strip: 0, sloped: 0 }, summary: '', flags, against: null };
	const tiers = tiersOf( params );
	const faces = extrudeFaces( params );
	const chamfer = chamferOf( params );
	if ( params.forms === 'earth' ) {

		flags.push( { id: 'earth', level: 'note', text: `Cast against the earth: no forms, ${ sizeText( 0.075, params.code ) } cover to the bars, the excavation's sides firm and clean, the concrete ordered with 10 % over the neat volume.`, source: 'CSA A23.1-19 Table 17; tool default' } );
		return { system: 'earth', label: 'cast against the earth', contact: 0, tiers: [], quantities: {}, chamfer: { strip: 0, sloped: 0 }, summary: 'None: cast neat against the excavation', flags, against: null };

	}

	const named = params.against === 'all' ? faces.map( f => f.n ) : params.against;
	// Bulkhead faces: their usual forms off (as a face cast against), the bulkhead's ply counted back.
	const bulkheads = bulkheadPlan( params, faces, named );
	const stopped = bulkheads.list.map( b => b.n );
	const plans = [];
	let contact = 0, againstArea = 0;
	const q = { plySheets: 0, studs: 0, walerMetres: 0, kickers: 0, stakes: 0, braces: 0 };
	const sheet = 4 * 0.3048 * 8 * 0.3048;
	tiers.forEach( ( tier, k ) => {

		const height = tier.to - tier.from;
		const own = faces.filter( f => f.tier === k + 1 );
		const first = own[ 0 ]?.n ?? 1;
		// Its faces' numbers as the tier's own (1 on), and how far up each is covered from its bottom.
		const local = own.filter( f => named.includes( f.n ) || stopped.includes( f.n ) ).map( f => f.n - first + 1 );
		const localCovered = covered ? Object.fromEntries( own.filter( f => covered[ f.n ] ).map( f => [ f.n - first + 1, covered[ f.n ].map( ( [ a, b ] ) => [ a - tier.from, b - tier.from ] ) ] ) ) : null;
		const pour = tierPour( params, tier, local );
		const ring = anticlockwise( tier.points );
		const terms = insetTerms( ring );
		const shape = { contact: terms.perimeter * height, area: terms.area, volume: terms.area * height, height, outline: [ ring ] };
		const bottom = ( levels?.bottom ?? 0 ) + tier.from;
		const footing = { ...pour, shape: 'pad', forms: 'ply', depth: height, width: 1, length: 1 };
		let plan = footingForms( footing, shape, { bottom, top: bottom + height, ground }, { ground: ( ground ?? 0 ) - bottom, outline: ring } );
		plan = applyAgainst( plan, EXTRUDE, pour, { what, covered: localCovered && Object.keys( localCovered ).length ? localCovered : null } );
		plans.push( { tier: k + 1, faces: [ first, first + own.length - 1 ], plan } );
		const stopArea = bulkheads.list.filter( b => b.tier === k + 1 ).reduce( ( s, b ) => s + b.area, 0 );
		contact += plan.contact + stopArea;
		if ( plan.against ) againstArea += Math.max( 0, plan.against.area - stopArea );
		const pq = plan.quantities ?? {};
		q.plySheets += plan.contact > 0 ? Math.ceil( plan.contact / sheet - 1e-9 ) : 0;
		// Only bulkheads on this tier: nothing's cast against, so no notes of that.
		if ( stopped.length && ! own.some( f => named.includes( f.n ) ) ) plan = { ...plan, flags: plan.flags.filter( f => ! [ 'one-sided', 'ties-against' ].includes( f.id ) ) };
		q.studs += pq.studs?.count ?? 0;
		q.walerMetres += pq.walers?.metres ?? 0;
		q.kickers += pq.kickers?.count ?? 0;
		q.stakes += pq.stakes?.count ?? 0;
		q.braces += pq.braces?.count ?? 0;
		for ( const f of plan.flags ) if ( ! flags.some( g => g.id === f.id ) && f.id !== 'against' ) flags.push( f );

	} );

	// Chamfers: a strip in the form's corner where it's small, a sloped face formed where it isn't.
	const topTiers = tiers.filter( t => Math.abs( t.to - params.height ) < 1e-6 );
	const bottomTiers = tiers.filter( t => t.from < 1e-6 );
	let strip = 0, sloped = 0;
	// Only on formed edges: a face cast against existing work or the earth has no form there to fix a
	// strip to (or to form a sloped face on). Its height y from its bottom, against all the way up
	// unless it lies on work (covered: the spans it lies on it).
	const against = ( n, y ) => named.includes( n ) && ( ! covered?.[ n ] || covered[ n ].some( ( [ a, b ] ) => y >= a - 1e-6 && y <= b + 1e-6 ) );
	const formedAt = ( list, edge ) => faces.filter( f => list.includes( tiers[ f.tier - 1 ] ) && ! against( f.n, edge( f ) ) ).reduce( ( s, f ) => s + f.length, 0 );
	if ( chamfer.vertical > 0 ) {

		// A convex corner's strip where both faces meeting there are formed, for the height both are.
		tiers.forEach( ( tier, k ) => {

			const own = faces.filter( f => f.tier === k + 1 );
			own.forEach( ( f, i ) => {

				const next = own[ ( i + 1 ) % own.length ];
				const turn = f.dir[ 0 ] * next.dir[ 1 ] - f.dir[ 1 ] * next.dir[ 0 ];
				const ccw = anticlockwise( tier.points ) === tier.points;
				if ( ( ccw ? turn : - turn ) <= 1e-9 ) return;
				const steps = 20;
				let formed = 0;
				for ( let s = 0; s < steps; s ++ ) {

					const y = tier.from + ( tier.to - tier.from ) * ( s + 0.5 ) / steps;
					if ( ! against( f.n, y ) && ! against( next.n, y ) ) formed ++;

				}

				strip += ( tier.to - tier.from ) * formed / steps;

			} );

		} );

	}

	for ( const [ c, list, edge ] of [ [ chamfer.top, topTiers, f => f.to ], [ chamfer.bottom, bottomTiers, f => f.from ] ] ) {

		if ( ! ( c > 0 ) ) continue;
		if ( c <= STRIP_MOST + 1e-9 ) strip += formedAt( list, edge );
		else sloped += formedAt( list, edge ) * c * Math.SQRT2;

	}

	if ( sloped > 0 ) flags.push( { id: 'chamfer-sloped', level: 'note', text: `A ${ sizeText( Math.max( chamfer.top, chamfer.bottom ), params.code ) } chamfer is a sloped face, not a strip: about ${ sloped.toFixed( 2 ) } m² of it formed (a hinged or fixed top form, held down against uplift), or finished by hand if the concrete's stiff enough.`, source: 'tool default' } );
	const labels = plans.map( ( { tier, plan } ) => plans.length > 1 ? `tier ${ tier }: ${ plan.summary }` : plan.summary ).filter( Boolean );
	const strips = strip > 0 ? `; ${ strip.toFixed( 1 ) } m of chamfer strip` : '';
	const stops = bulkheadSummary( bulkheads );
	const summary = contact > 0 ? `${ labels.join( '; ' ) }${ strips }${ stops ? `; bulkheads ${ stops }` : '' }` : 'none: cast against on every face';
	q.plySheets += bulkheads.sheets;
	if ( bulkheads.list.length ) Object.assign( q, { bulkheads: bulkheads.list.length, bulkheadArea: bulkheads.area, keyway: bulkheads.keyway, bulkheadStuds: bulkheads.studs } );
	for ( const f of bulkheads.flags ) flags.push( f );
	return {
		system: contact > 0 ? 'job-built' : 'none',
		label: 'job-built ply forms',
		contact: contact + sloped,
		tiers: plans,
		quantities: { ...q, contact: contact + sloped },
		chamfer: { strip, sloped },
		summary,
		flags,
		against: againstArea > 0 || named.length ? { faces: named, area: againstArea } : null,
		bulkheads,
	};

}

// --- bars ----------------------------------------------------------------------------------------

// Its bars where they're given. As the drawings give them (params.bars: drawnBars), or, older, a
// mat each way at barAt across its bottom tier (75 mm up, 50 mm in from its sides) and, with
// topBarAt, across its top tier (50 mm down), straight, clipped to the outline. { bars: [ { mark,
// size, count, length (each, m), layer, runs (each bar's points in its frame, [ u, y, -v ]), shape } ],
// total (kg), mass: { size: kg }, count, flags }. The mass by size to 0.1 kg and the total their sum, as
// a pour's (rebar-design.js), so the readout, the reply and the takeoff agree.
export function extrudeRebar( params ) {

	return inTenths( withBulkheadDowels( placedBars( params ), params ) );

}

// The dowels through its bulkheads (bulkhead-design.js), a bar mark a face.
function withBulkheadDowels( rebar, params ) {

	if ( params.status !== 'new' || ! params.bulkheads?.length ) return rebar;
	const plan = bulkheadPlan( params, extrudeFaces( params ), params.against === 'all' ? extrudeFaces( params ).map( f => f.n ) : params.against ?? [] );
	const bars = [ ...rebar.bars ];
	const mass = { ...rebar.mass };
	let count = rebar.count ?? 0;
	for ( const b of plan.list ) {

		if ( ! b.dowels ) continue;
		bars.push( { mark: `BH${ b.n }`, size: b.dowels.size, count: b.dowels.count, length: Math.round( b.dowels.length * 1000 ) / 1000, layer: `dowels through the bulkhead, face ${ b.n }`, runs: b.dowels.runs, shape: 'straight' } );
		mass[ b.dowels.size ] = ( mass[ b.dowels.size ] ?? 0 ) + b.dowels.kg;
		count += b.dowels.count;

	}

	return { ...rebar, bars, mass, count };

}

// The mass by size to 0.1 kg, and the total the sum of those.
export function inTenths( rebar ) {

	const mass = Object.fromEntries( Object.entries( rebar.mass ).map( ( [ size, kg ] ) => [ size, Math.round( kg * 10 ) / 10 ] ) );
	return { ...rebar, mass, total: Math.round( Object.values( mass ).reduce( ( sum, kg ) => sum + kg, 0 ) * 10 ) / 10 };

}

function placedBars( params ) {

	const out = { bars: [], total: 0, mass: {}, count: 0, flags: [] };
	if ( params.status !== 'new' ) return out;
	if ( params.bars ) return drawnBars( params, out );
	const tiers = tiersOf( params );
	const bottom = tiers.filter( t => t.from < 1e-6 ).sort( ( a, b ) => insetTerms( b.points ).area - insetTerms( a.points ).area )[ 0 ];
	const top = tiers.filter( t => Math.abs( t.to - params.height ) < 1e-6 ).sort( ( a, b ) => insetTerms( b.points ).area - insetTerms( a.points ).area )[ 0 ];
	const size = params.barSize;
	const kg = BARS[ size ]?.kg ?? 0;
	const db = barOf( size ).db;
	let mark = 1;
	// y: the first layer's (the bars along u); the second a bar further in.
	const mat = ( tier, at, layer, y, down ) => {

		if ( ! tier || ! ( at > 0 ) ) return;
		const ring = insetBy( anticlockwise( tier.points ), COVER.side );
		for ( const axis of [ 0, 1 ] ) {

			const k = axis === 0 ? 1 : 0;
			const lo = Math.min( ...ring.map( p => p[ k ] ) ), hi = Math.max( ...ring.map( p => p[ k ] ) );
			if ( hi - lo < 1e-3 ) continue;
			const n = Math.max( 2, Math.ceil( ( hi - lo ) / at - 1e-9 ) + 1 );
			const yy = y + ( axis === 0 ? 0 : down ? - db : db );
			const runs = [];
			for ( let i = 0; i < n; i ++ ) {

				// Just inside the ring at each end (as a slab's): a line on its far edge crosses nothing.
				const c = lo + 1e-7 + ( hi - lo - 2e-7 ) * i / ( n - 1 );
				for ( const [ a, b ] of clipLine( ring, axis, c ) ) runs.push( { length: b - a, run: axis === 0 ? [ [ a, yy, - c ], [ b, yy, - c ] ] : [ [ c, yy, - a ], [ c, yy, - b ] ] } );

			}

			if ( ! runs.length ) continue;
			// Bars of the same length (to the 10 mm) under one mark.
			const lengths = new Map();
			for ( const r of runs ) {

				const l = Math.round( r.length * 100 ) / 100;
				if ( ! lengths.has( l ) ) lengths.set( l, [] );
				lengths.get( l ).push( r.run );

			}

			for ( const [ length, list ] of [ ...lengths ].sort( ( p, q ) => q[ 0 ] - p[ 0 ] ) ) {

				const count = list.length;
				out.bars.push( { mark: `X${ mark ++ }`, size, count, length, layer: `${ layer }, ${ axis === 0 ? 'along u (east-west as placed)' : 'along v' }`, runs: list, shape: 'straight' } );
				const mass = count * length * kg;
				out.mass[ size ] = ( out.mass[ size ] ?? 0 ) + mass;
				out.total += mass;
				out.count += count;

			}

		}

	};
	mat( bottom, params.barAt, 'bottom mat', COVER.bottom + db / 2, false );
	mat( top, params.topBarAt, 'top mat', params.height - COVER.top - db / 2, true );
	if ( out.bars.length ) out.flags.push( { id: 'bars-simple', level: 'note', text: `Bars laid out simply: ${ sizeText( COVER.bottom, params.code ) } up from its bottom, ${ sizeText( COVER.side, params.code ) } in from its sides, straight and clipped to its outline, no hooks or laps: the structural drawings' bars, bends and dowels are what's placed.`, source: 'tool default; CSA A23.1-19 Table 17' } );
	return out;

}

// Its bars as the drawings give them (params.bars, barsOf's): each face's verticals and horizontals
// (the cage's on every face, or those named), U-bars round its top and bottom edges (the cage's,
// lapped with the mats), its top and bottom mats each way and any mid-height mats, tier by tier,
// clipped to each tier's outline less its cover: 75 mm cast against the earth (its bottom on the
// ground; its sides with forms earth), 50 mm formed (and its bottom on concrete), or bars.cover. The
// layers go in from each face: U-bars, horizontals, verticals, then the mats inside them.
// Whether any of a tier's top (or bottom) is left open by the tiers on it (or under it): its outline
// less theirs has area. Where that can't be worked out, open unless one of them holds its middle.
function open( tier, others ) {

	if ( ! others.length ) return true;
	const ring = points => {

		const r = anticlockwise( points ).map( p => [ p[ 0 ], p[ 1 ] ] );
		return [ ...r, r[ 0 ] ];

	};
	try {

		const left = polygonClipping.difference( [ ring( tier.points ) ], ...others.map( o => [ ring( o.points ) ] ) );
		return left.some( polygon => polygon.reduce( ( sum, r, i ) => sum + ( i ? - 1 : 1 ) * Math.abs( signedArea( r.slice( 0, - 1 ) ) ), 0 ) > 1e-4 );

	} catch {

		const c = tier.points.reduce( ( s, p ) => [ s[ 0 ] + p[ 0 ] / tier.points.length, s[ 1 ] + p[ 1 ] / tier.points.length ], [ 0, 0 ] );
		return ! others.some( o => insidePolygon( o.points, c[ 0 ], c[ 1 ] ) );

	}

}

function drawnBars( params, out ) {

	const spec = params.bars;
	const code = params.code === 'aci' ? 'aci' : 'csa';
	const tiers = tiersOf( params );
	const faces = extrudeFaces( params );
	const db = size => barOf( size ).db;
	const side = spec.cover ?? ( params.forms === 'earth' ? COVER.bottom : COVER.side );
	const under = spec.cover ?? ( params.levelBy === 'footing' ? COVER.side : COVER.bottom );
	const over = spec.cover ?? COVER.top;
	// Each face's horizontals (h) and verticals (v): the cage's, then each entry of bars.faces in
	// turn, which sets only the directions it has, so one for the verticals and another for the
	// horizontals of the same faces both stand.
	const byFace = new Map();
	const cageFace = spec.cage ? { size: spec.cage.faceSize ?? spec.cage.size, spacing: spec.cage.faceSpacing ?? spec.cage.spacing } : null;
	for ( const f of faces ) byFace.set( f.n, { h: cageFace, v: cageFace } );
	for ( const f of spec.faces ?? [] ) for ( const face of faces ) {

		if ( f.face !== 'all' && f.face !== face.n ) continue;
		const was = byFace.get( face.n );
		const bar = { size: f.size, spacing: f.spacing };
		byFace.set( face.n, { h: f.horizontal ? bar : was.h, v: f.vertical ? bar : was.v } );

	}
	const u = spec.cage ? { size: spec.cage.size, spacing: spec.cage.spacing } : null;
	const cageMat = spec.cage ? { size: spec.cage.size, spacing: spec.cage.spacing } : null;
	const mats = { top: spec.top ?? cageMat, bottom: spec.bottom ?? cageMat };
	const groups = new Map();
	const put = ( size, layer, run, shape = 'straight' ) => {

		let length = 0;
		for ( let i = 1; i < run.length; i ++ ) length += Math.hypot( run[ i ][ 0 ] - run[ i - 1 ][ 0 ], run[ i ][ 1 ] - run[ i - 1 ][ 1 ], run[ i ][ 2 ] - run[ i - 1 ][ 2 ] );
		if ( length < 0.05 ) return;
		const key = `${ layer }|${ size }|${ Math.round( length * 100 ) }`;
		if ( ! groups.has( key ) ) groups.set( key, { size, length: Math.round( length * 100 ) / 100, layer, shape, runs: [] } );
		groups.get( key ).runs.push( run.map( p => p.map( x => Math.round( x * 10000 ) / 10000 ) ) );

	};
	const many = tiers.length > 1;
	const lengthOf = ( [ a, b ] ) => Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
	const along = ( [ a, b ], t ) => {

		const l = lengthOf( [ a, b ] ) || 1;
		return [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t / l, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t / l ];

	};
	tiers.forEach( ( tier, k ) => {

		const own = faces.filter( f => f.tier === k + 1 );
		const n = own.length;
		const tag = many ? `, tier ${ k + 1 }` : '';
		// The tiers on it and under it: where one covers a point the bars there run on into it (no
		// cover); its top or bottom is open wherever none does, and has its cover and its mat there.
		const onTop = tiers.filter( o => o !== tier && Math.abs( o.from - tier.to ) < 1e-6 );
		const beneath = tiers.filter( o => o !== tier && Math.abs( o.to - tier.from ) < 1e-6 );
		const below = open( tier, beneath );
		const above = open( tier, onTop );
		const coveredBy = ( list, [ x, y ] ) => list.some( o => insidePolygon( o.points, x, y ) );
		const ends = pt => [ tier.from + ( coveredBy( beneath, pt ) ? 0 : under ), tier.to - ( coveredBy( onTop, pt ) ? 0 : over ) ];
		const [ y0, y1 ] = [ tier.from + ( below ? under : 0 ), tier.to - ( above ? over : 0 ) ];
		if ( y1 - y0 < 0.05 || n < 3 ) return;
		// Its outline moved in by d, its points in the order given (face i its edge i).
		const ccw = signedArea( tier.points ) >= 0;
		const ringAt = d => {

			const r = insetBy( tier.points, d );
			return ccw ? r : r.slice().reverse();

		};
		const edge = ( ring, i ) => [ ring[ i ], ring[ ( i + 1 ) % ring.length ] ];
		const solid = anticlockwise( tier.points );
		let deepest = 0;
		own.forEach( ( f, i ) => {

			const s = byFace.get( f.n );
			const next = byFace.get( own[ ( i + 1 ) % n ].n );
			let d = side;
			// U-bars round its top and bottom edges: a leg into each mat (a lap, or as far as it goes),
			// down the face between them; a corner's once.
			if ( u && ( below || above ) ) {

				const dbu = db( u.size );
				const e = edge( ringAt( d + dbu / 2 ), i );
				const L = lengthOf( e );
				const inward = [ - f.out[ 0 ], - f.out[ 1 ] ];
				const mid = along( e, L / 2 );
				const across = runInside( solid, [ mid[ 0 ] + inward[ 0 ] * 0.001, mid[ 1 ] + inward[ 1 ] * 0.001 ], inward );
				const leg = Math.max( 0.15, Math.min( lapLength( u.size, { code, fc: params.fc } ), ( Number.isFinite( across ) ? across : 1 ) - 2 * side - dbu ) );
				const [ yt, yb ] = [ y1 - dbu / 2, y0 + dbu / 2 ];
				const ts = spread( 0, L, u.spacing );
				if ( ts.length > 1 ) ts.pop();
				for ( const t of ts ) {

					const p = along( e, t );
					const [ top, bottom ] = [ ! coveredBy( onTop, p ), ! coveredBy( beneath, p ) ];
					if ( ! top && ! bottom ) continue;
					const q = [ p[ 0 ] + inward[ 0 ] * leg, p[ 1 ] + inward[ 1 ] * leg ];
					const run = [ ...top ? [ [ q[ 0 ], yt, - q[ 1 ] ] ] : [], [ p[ 0 ], yt, - p[ 1 ] ], [ p[ 0 ], yb, - p[ 1 ] ], ...bottom ? [ [ q[ 0 ], yb, - q[ 1 ] ] ] : [] ];
					put( u.size, `U-bars round its edges${ tag }`, run, top && bottom ? 'U' : 'L' );

				}

				d += dbu;

			}

			if ( s?.h ) {

				const dbh = db( s.h.size );
				const e = edge( ringAt( d + dbh / 2 ), i );
				for ( const y of spread( y0 + dbh / 2, y1 - dbh / 2, s.h.spacing ) ) put( s.h.size, `face ${ f.n } horizontals${ tag }`, [ [ e[ 0 ][ 0 ], y, - e[ 0 ][ 1 ] ], [ e[ 1 ][ 0 ], y, - e[ 1 ][ 1 ] ] ] );
				d += dbh;

			}

			if ( s?.v ) {

				const dbv = db( s.v.size );
				const e = edge( ringAt( d + dbv / 2 ), i );
				const ts = spread( 0, lengthOf( e ), s.v.spacing );
				// A corner's bar once: the next face's first.
				if ( next?.v && ts.length > 1 ) ts.pop();
				for ( const t of ts ) {

					const p = along( e, t );
					const [ a, b ] = ends( p );
					put( s.v.size, `face ${ f.n } verticals${ tag }`, [ [ p[ 0 ], a, - p[ 1 ] ], [ p[ 0 ], b, - p[ 1 ] ] ] );

				}

				d += dbv;

			}

			deepest = Math.max( deepest, d - side );

		} );

		// The mats, each way inside the face bars: the bars along u outermost (lowest at its bottom,
		// highest at its top).
		const ring = insetBy( solid, side + deepest );
		const mat = ( m, y, what, down ) => {

			const dbm = db( m.size );
			for ( const axis of [ 0, 1 ] ) {

				const yy = y + ( down ? - 1 : 1 ) * ( axis === 0 ? dbm / 2 : dbm * 1.5 );
				const c = axis === 0 ? 1 : 0;
				const lo = Math.min( ...ring.map( p => p[ c ] ) ), hi = Math.max( ...ring.map( p => p[ c ] ) );
				if ( hi - lo < 1e-3 ) continue;
				// Just inside the ring at each end (as a slab's): a line on its far edge crosses nothing.
				for ( const at of spread( lo + 1e-7, hi - 1e-7, m.spacing ) ) for ( const [ a, b ] of clipLine( ring, axis, at ) ) put( m.size, `${ what }${ tag }, ${ axis === 0 ? 'along u' : 'along v' }`, axis === 0 ? [ [ a, yy, - at ], [ b, yy, - at ] ] : [ [ at, yy, - a ], [ at, yy, - b ] ] );

			}

		};
		const ud = u ? db( u.size ) : 0;
		if ( mats.bottom && below ) mat( mats.bottom, y0 + ud, 'bottom mat', false );
		if ( mats.top && above ) mat( mats.top, y1 - ud, 'top mat', true );
		for ( const m of spec.mid ?? [] ) if ( m.at > tier.from + 0.05 && m.at < tier.to - 0.05 ) mat( m, m.at - db( m.size ), `mat ${ m.at.toFixed( 2 ) } m up`, false );

	} );

	let mark = 1;
	for ( const g of groups.values() ) {

		const kg = barOf( g.size ).kg;
		out.bars.push( { mark: `X${ mark ++ }`, size: g.size, count: g.runs.length, length: g.length, layer: g.layer, runs: g.runs, shape: g.shape } );
		const mass = g.runs.length * g.length * kg;
		out.mass[ g.size ] = ( out.mass[ g.size ] ?? 0 ) + mass;
		out.total += mass;
		out.count += g.runs.length;

	}

	if ( out.bars.length ) out.flags.push( { id: 'bars-drawn', level: 'note', text: `Bars as given, clipped to each tier less ${ sizeText( side, params.code ) } cover at its sides (${ spec.cover ? 'as given' : params.forms === 'earth' ? 'cast against the earth' : 'formed' }), ${ sizeText( under, params.code ) } at its bottom (${ spec.cover ? 'as given' : params.levelBy === 'footing' ? 'on concrete' : 'on the ground' }) and ${ sizeText( over, params.code ) } at its top; ${ u ? 'U-bars outermost, then ' : '' }the face bars, the mats inside them. Straight runs (U-bar legs a lap, or as far as they go): add stock-length splices and corner bars as the drawings detail them.`, source: 'CSA A23.1-19 Table 17; tool default' } );
	return out;

}

// How far from p along way the ring's inside runs before it leaves it (m).
function runInside( ring, p, way ) {

	let best = Infinity;
	for ( let i = 0; i < ring.length; i ++ ) {

		const [ a, b ] = [ ring[ i ], ring[ ( i + 1 ) % ring.length ] ];
		const [ ex, ey ] = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ];
		const denom = way[ 0 ] * ey - way[ 1 ] * ex;
		if ( Math.abs( denom ) < 1e-12 ) continue;
		const [ wx, wy ] = [ a[ 0 ] - p[ 0 ], a[ 1 ] - p[ 1 ] ];
		const s = ( wx * ey - wy * ex ) / denom;
		const t = ( wx * way[ 1 ] - wy * way[ 0 ] ) / denom;
		if ( s > 0.002 && t >= 0 && t <= 1 ) best = Math.min( best, s );

	}

	return best;

}

// Positions from a to b no more than `at` apart, both ends (one in the middle where there's no room).
function spread( a, b, at ) {

	if ( b - a < 1e-6 ) return [ ( a + b ) / 2 ];
	const n = Math.max( 1, Math.ceil( ( b - a ) / at - 1e-9 ) );
	return Array.from( { length: n + 1 }, ( _, k ) => a + ( b - a ) * k / n );

}

// --- order and notes -------------------------------------------------------------------------------

// The concrete to order: { neat, waste (%), total, order (to the next 0.25 m³), yd3, orderYd3 }: 10 %
// over cast against the earth, else 5.
export function extrudeOrder( params, volume ) {

	const waste = params.waste ?? ( params.forms === 'earth' ? WASTE.earth : WASTE.formed );
	const total = volume * ( 1 + waste / 100 );
	const order = orderOf( round( total, 6 ) );
	return { neat: volume, waste, total, order, yd3: volume / YD3, orderYd3: order / YD3 };

}

// The form pressure on its tallest formed tier (ACI 347R's, as the walls'), kPa.
export function extrudePressure( params ) {

	const tallest = Math.max( ...tiersOf( params ).map( t => t.to - t.from ) );
	return formPressure( { element: 'wall', height: tallest, rate: params.rate, temp: params.temp, density: params.density, cement: params.cement, placement: params.placement } );

}

// What its Notes say: [ { id, level, text, source } ].
export function extrudeFlags( params, shape, levels ) {

	const flags = [];
	const add = ( id, level, text, source ) => flags.push( { id, level, text, source } );
	const exposure = EXPOSURES[ params.exposure ];
	const demo = demoOf( params, shape, levels );
	if ( params.status === 'new' && exposure && params.fc < exposure.fc ) add( 'fc-low', 'warn', `${ params.fc } MPa is under the ${ exposure.fc } MPa${ exposure.days ? ' at 56 days' : '' } that exposure ${ params.exposure } needs: raise f'c, or check the exposure.`, 'CSA A23.1-19 Table 2' );
	const overlaps = overlappingTiers( params );
	if ( overlaps.length ) add( 'tiers-overlap', 'warn', `Steps ${ overlaps.map( ( [ a, b ] ) => `${ a } and ${ b }` ).join( ', ' ) } overlap at the same height: that concrete is counted twice. Stack them, or give each its own part of the plan.`, 'Tool check: steps' );
	if ( params.status === 'demo' ) add( 'demo', 'note', `To be demolished: about ${ shape.volume.toFixed( 2 ) } m³ to break out and haul (about ${ demo.tonnes.toFixed( 1 ) } t at ${ DEMO_DENSITY } t/m³). Check it for bars, post-tensioning and services, and shore whatever it holds up, before it's cut.`, 'tool default; WorkSafeBC Part 20 (demolition, verify)' );
	else if ( demo ) add( 'cut', 'note', `Cut at ${ demo.cut.level.toFixed( 3 ) }: about ${ demo.volume.toFixed( 2 ) } m³ above it to break out and haul (about ${ demo.tonnes.toFixed( 1 ) } t at ${ DEMO_DENSITY } t/m³), ${ demo.below.toFixed( 2 ) } m³ left in place; a saw cut ${ demo.cut.length.toFixed( 2 ) } m round, ${ demo.cut.area.toFixed( 2 ) } m² of section. Scan it (GPR) for bars and services before cutting, and shore whatever it holds up.`, 'tool default; WorkSafeBC Part 20 (demolition, verify)' );
	else if ( params.status === 'existing' ) add( 'existing', 'note', 'Existing concrete, drawn as it is: nothing to form, place or order. Check its size, level and condition on site, and scan it (GPR) for bars before drilling into it.', 'tool default' );
	if ( params.status !== 'new' && params.condition === 'delaminated' ) add( 'delaminated', 'warn', 'Marked delaminated: sound it out and remove the loose concrete back to sound before anything is cast against or dowelled into it.', 'tool default; ICRI 310.1R (verify)' );
	if ( params.status !== 'new' && params.verify ) add( 'verify', 'note', 'VERIFY ON SITE: its size, level and position are to be checked on site before work that depends on them.', 'tool default' );
	if ( levels && params.status === 'new' && levels.top < levels.ground - 0.01 ) add( 'under-ground', 'note', `Its top (${ levels.top.toFixed( 2 ) }) is below the ground under it (${ levels.ground.toFixed( 2 ) }): dig for it first, or set its level.`, 'Tool check: levels' );
	return flags;

}

// --- the bars and dowels as kept ----------------------------------------------------------------

// A bar spec { size, spacing } as kept, or null: its size in the element's code, 50 mm to 1 m apart.
function barSpec( s, code, fallback = null ) {

	if ( ! s || typeof s !== 'object' ) return null;
	const size = BARS[ s.size ] ? softConvert( s.size, code ) : fallback;
	const at = spacing( s.spacing );
	return size && at > 0 ? { size, spacing: at } : null;

}

// Its bars as the drawings give them, or null: { cage?: { size, spacing, faceSize?, faceSpacing? },
// faces?: [ { face ('all' or its number), size, spacing, vertical, horizontal } ], top?, bottom?
// ({ size, spacing }: a mat each way), mid?: [ { at (m over its bottom), size, spacing } ], cover?
// (m, every face) }. Junk left out; nothing left, null.
export function barsOf( b, code = 'csa' ) {

	if ( ! b || typeof b !== 'object' || Array.isArray( b ) ) return null;
	const out = {};
	const cage = barSpec( b.cage, code );
	if ( cage ) {

		out.cage = cage;
		const faceSize = BARS[ b.cage.faceSize ] ? softConvert( b.cage.faceSize, code ) : null;
		const faceSpacing = spacing( b.cage.faceSpacing );
		if ( faceSize && faceSize !== cage.size ) out.cage.faceSize = faceSize;
		if ( faceSpacing > 0 && faceSpacing !== cage.spacing ) out.cage.faceSpacing = faceSpacing;

	}

	const faces = ( Array.isArray( b.faces ) ? b.faces : [] ).slice( 0, 60 ).map( f => {

		const spec = barSpec( f, code );
		const face = f?.face === 'all' || f?.face === undefined || f?.face === null ? 'all' : Number( f.face );
		if ( ! spec || ( face !== 'all' && ! ( Number.isInteger( face ) && face >= 1 && face <= 999 ) ) ) return null;
		return { face, ...spec, vertical: f.vertical !== false, horizontal: f.horizontal !== false };

	} ).filter( f => f && ( f.vertical || f.horizontal ) );
	if ( faces.length ) out.faces = faces;
	for ( const key of [ 'top', 'bottom' ] ) {

		const spec = barSpec( b[ key ], code );
		if ( spec ) out[ key ] = spec;

	}

	const mid = ( Array.isArray( b.mid ) ? b.mid : [] ).slice( 0, 8 ).map( m => {

		const spec = barSpec( m, code );
		const at = Number( m?.at );
		return spec && Number.isFinite( at ) && at > 0 && at < 100 ? { at: round( at, 3 ), ...spec } : null;

	} ).filter( Boolean );
	if ( mid.length ) out.mid = mid;
	const cover = Number( b.cover );
	if ( Object.keys( out ).length && Number.isFinite( cover ) && cover > 0 ) out.cover = round( Math.min( 0.15, Math.max( 0.02, cover ) ), 3 );
	return Object.keys( out ).length ? out : null;

}

// Its dowels as kept: [ { into (an item's id, or '' for what it stands on or touches), face
// ('bottom', 'against' or a face number), size, count (0: by spacing), spacing (m), embed (m, 0
// typical), projection (m, 0 a lap), adhesive } ], at most 12.
export function dowelsOf( list, code = 'csa' ) {

	const one = Array.isArray( list ) ? list : list && typeof list === 'object' ? [ list ] : [];
	return one.slice( 0, 12 ).map( d => {

		if ( ! d || typeof d !== 'object' ) return null;
		const face = d.face === 'bottom' || d.face === 'against' ? d.face : Number.isInteger( Number( d.face ) ) && Number( d.face ) >= 1 ? Number( d.face ) : 'bottom';
		const count = Number.isInteger( Number( d.count ) ) && Number( d.count ) > 0 ? Math.min( 500, Number( d.count ) ) : 0;
		const at = spacing( d.spacing );
		return {
			into: idOf( d.into ),
			face,
			size: BARS[ d.size ] ? softConvert( d.size, code ) : softConvert( '15M', code ),
			count,
			spacing: count ? 0 : at > 0 ? at : 0.3,
			embed: round( clamp( d.embed, 0, 3, 0 ), 3 ),
			projection: round( clamp( d.projection, 0, 3, 0 ), 3 ),
			adhesive: Object.hasOwn( ADHESIVES, d.adhesive ) ? d.adhesive : 'epoxy',
		};

	} ).filter( Boolean );

}

// --- helpers -------------------------------------------------------------------------------------

function idOf( value ) {

	return typeof value === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test( value ) ? value : '';

}

function spacing( value ) {

	const n = Number( value );
	if ( ! Number.isFinite( n ) || n <= 0 ) return 0;
	return round( Math.min( 1, Math.max( 0.05, n ) ), 3 );

}

export function level( value ) {

	if ( value === null || value === undefined || value === '' ) return null;
	const n = Number( value );
	return Number.isFinite( n ) ? round( Math.min( 9000, Math.max( - 1000, n ) ), 3 ) : null;

}

function clamp( value, min, max, fallback ) {

	if ( value === null || value === undefined || value === '' ) return fallback;
	const n = Number( value );
	return Number.isFinite( n ) ? Math.min( max, Math.max( min, n ) ) : fallback;

}

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}
