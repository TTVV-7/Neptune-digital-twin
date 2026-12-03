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
import { BARS, softConvert } from './rebar-sizes.js';
import { clipLine } from './rebar-design.js';
import { footingForms } from './formwork-design.js';
import { againstOf, applyAgainst } from './against-design.js';
import { DEMO_DENSITY } from './concrete-design.js';
import { EXTRUDE, anticlockwise, chamferOf, cutTiers, insetBy, insetTerms, outlineOf, solidShape, solidVolume, stepsOf, tiersOf, tiersOverlap } from './extrude-shape.js';

export { EXTRUDE };
export const EXTRUDE_STATUSES = { 'new: to be poured': 'new', 'existing: in place': 'existing', 'demo: to be demolished': 'demo' };
export const EXTRUDE_LEVEL_BY = { 'on the ground under it': 'ground', 'at a level': 'level' };
export const EXTRUDE_FORMS = { 'job-built ply round its faces': 'ply', 'none: cast against the earth': 'earth' };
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
		label: '', status: 'new', height: HEIGHT.default, levelBy: 'ground', bottom: null,
		chamferTop: 0, chamferBottom: 0, chamferVertical: 0,
		fc: 25, exposure: 'N', code: 'csa', waste: null, against: [], forms: 'ply', surface: 'A-B',
		rate: 1.5, temp: 10, density: DENSITY, cement: 'gu', placement: 'top',
		barSize: bar( '15M' ), barAt: 0, topBarAt: 0,
		cutAt: null, condition: '', verify: false, adjacent: [],
		pour: '', grout: 0,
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
		levelBy: p.levelBy === 'level' ? 'level' : 'ground',
		bottom: level( p.bottom ),
		...chamferKeys( p ),
		fc: Object.values( FC ).includes( Number( p.fc ) ) ? Number( p.fc ) : d.fc,
		exposure: Object.hasOwn( EXPOSURES, p.exposure ) ? p.exposure : d.exposure,
		code,
		waste: p.waste === null || p.waste === undefined || p.waste === '' ? null : round( clamp( p.waste, 0, 25, 5 ), 1 ),
		against: againstOf( p.against ),
		forms: p.forms === 'earth' ? 'earth' : 'ply',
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
		else if ( ( key === 'against' || key === 'adjacent' ) && Array.isArray( value ) ) {

			if ( value.length ) out[ key ] = [ ...value ];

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

// { bottom, top, ground, cut }: its bottom on the ground under it or at its level; cut, its cutAt
// where that's between its bottom and its top (else null).
export function extrudeLevels( params, ground ) {

	const bottom = params.levelBy === 'level' && params.bottom !== null ? params.bottom : ground;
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

		flags.push( { id: 'earth', level: 'note', text: 'Cast against the earth: no forms, 75 mm cover to the bars, the excavation\'s sides firm and clean, the concrete ordered with 10 % over the neat volume.', source: 'CSA A23.1-19 Table 17; tool default' } );
		return { system: 'earth', label: 'cast against the earth', contact: 0, tiers: [], quantities: {}, chamfer: { strip: 0, sloped: 0 }, summary: 'None: cast neat against the excavation', flags, against: null };

	}

	const named = params.against === 'all' ? faces.map( f => f.n ) : params.against;
	const plans = [];
	let contact = 0, againstArea = 0;
	const q = { plySheets: 0, studs: 0, walerMetres: 0, kickers: 0, stakes: 0, braces: 0 };
	const sheet = 4 * 0.3048 * 8 * 0.3048;
	tiers.forEach( ( tier, k ) => {

		const height = tier.to - tier.from;
		const own = faces.filter( f => f.tier === k + 1 );
		const first = own[ 0 ]?.n ?? 1;
		// Its faces' numbers as the tier's own (1 on), and how far up each is covered from its bottom.
		const local = own.filter( f => named.includes( f.n ) ).map( f => f.n - first + 1 );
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
		contact += plan.contact;
		if ( plan.against ) againstArea += plan.against.area;
		const pq = plan.quantities ?? {};
		q.plySheets += plan.contact > 0 ? Math.ceil( plan.contact / sheet - 1e-9 ) : 0;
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
	const around = list => list.reduce( ( s, t ) => s + insetTerms( t.points ).perimeter, 0 );
	let strip = 0, sloped = 0;
	if ( chamfer.vertical > 0 ) strip += tiers.reduce( ( s, t ) => s + convexCorners( t.points ) * ( t.to - t.from ), 0 );
	for ( const [ c, list ] of [ [ chamfer.top, topTiers ], [ chamfer.bottom, bottomTiers ] ] ) {

		if ( ! ( c > 0 ) ) continue;
		if ( c <= STRIP_MOST + 1e-9 ) strip += around( list );
		else sloped += around( list ) * c * Math.SQRT2;

	}

	if ( sloped > 0 ) flags.push( { id: 'chamfer-sloped', level: 'note', text: `A ${ Math.round( Math.max( chamfer.top, chamfer.bottom ) * 1000 ) } mm chamfer is a sloped face, not a strip: about ${ sloped.toFixed( 2 ) } m² of it formed (a hinged or fixed top form, held down against uplift), or finished by hand if the concrete's stiff enough.`, source: 'tool default' } );
	const labels = plans.map( ( { tier, plan } ) => plans.length > 1 ? `tier ${ tier }: ${ plan.summary }` : plan.summary ).filter( Boolean );
	const strips = strip > 0 ? `; ${ strip.toFixed( 1 ) } m of chamfer strip` : '';
	const summary = contact > 0 ? `${ labels.join( '; ' ) }${ strips }` : 'none: cast against on every face';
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
	};

}

// How many convex corners an outline has.
function convexCorners( points ) {

	const ring = anticlockwise( points );
	const n = ring.length;
	let count = 0;
	for ( let i = 0; i < n; i ++ ) {

		const [ a, b, c ] = [ ring[ ( i + n - 1 ) % n ], ring[ i ], ring[ ( i + 1 ) % n ] ];
		if ( ( b[ 0 ] - a[ 0 ] ) * ( c[ 1 ] - b[ 1 ] ) - ( b[ 1 ] - a[ 1 ] ) * ( c[ 0 ] - b[ 0 ] ) > 1e-9 ) count ++;

	}

	return count;

}

// --- bars ----------------------------------------------------------------------------------------

// Its bars where they're given: a mat each way at barAt across its bottom tier (75 mm up, 50 mm in
// from its sides) and, with topBarAt, across its top tier (50 mm down), straight, clipped to the
// outline. { bars: [ { mark, size, count, length (each, m), layer } ], total (kg), mass: { size: kg },
// flags }.
export function extrudeRebar( params ) {

	const out = { bars: [], total: 0, mass: {}, flags: [] };
	if ( params.status !== 'new' ) return out;
	const tiers = tiersOf( params );
	const bottom = tiers.filter( t => t.from < 1e-6 ).sort( ( a, b ) => insetTerms( b.points ).area - insetTerms( a.points ).area )[ 0 ];
	const top = tiers.filter( t => Math.abs( t.to - params.height ) < 1e-6 ).sort( ( a, b ) => insetTerms( b.points ).area - insetTerms( a.points ).area )[ 0 ];
	const size = params.barSize;
	const kg = BARS[ size ]?.kg ?? 0;
	let mark = 1;
	const mat = ( tier, at, layer ) => {

		if ( ! tier || ! ( at > 0 ) ) return;
		const ring = insetBy( anticlockwise( tier.points ), COVER.side );
		for ( const axis of [ 0, 1 ] ) {

			const k = axis === 0 ? 1 : 0;
			const lo = Math.min( ...ring.map( p => p[ k ] ) ), hi = Math.max( ...ring.map( p => p[ k ] ) );
			if ( hi - lo < 1e-3 ) continue;
			const n = Math.max( 2, Math.ceil( ( hi - lo ) / at - 1e-9 ) + 1 );
			const runs = [];
			for ( let i = 0; i < n; i ++ ) for ( const [ a, b ] of clipLine( ring, axis, lo + ( hi - lo ) * i / ( n - 1 ) ) ) runs.push( b - a );
			if ( ! runs.length ) continue;
			// Bars of the same length (to the 10 mm) under one mark.
			const lengths = new Map();
			for ( const r of runs ) {

				const l = Math.round( r * 100 ) / 100;
				lengths.set( l, ( lengths.get( l ) ?? 0 ) + 1 );

			}

			for ( const [ length, count ] of [ ...lengths ].sort( ( p, q ) => q[ 0 ] - p[ 0 ] ) ) {

				out.bars.push( { mark: `X${ mark ++ }`, size, count, length, layer: `${ layer }, ${ axis === 0 ? 'along u (east-west as placed)' : 'along v' }` } );
				const mass = count * length * kg;
				out.mass[ size ] = ( out.mass[ size ] ?? 0 ) + mass;
				out.total += mass;

			}

		}

	};
	mat( bottom, params.barAt, 'bottom mat' );
	mat( top, params.topBarAt, 'top mat' );
	if ( out.bars.length ) out.flags.push( { id: 'bars-simple', level: 'note', text: `Bars laid out simply: ${ COVER.bottom * 1000 } mm up from its bottom, ${ COVER.side * 1000 } mm in from its sides, straight and clipped to its outline, no hooks or laps: the structural drawings' bars, bends and dowels are what's placed.`, source: 'tool default; CSA A23.1-19 Table 17' } );
	return out;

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

// --- helpers -------------------------------------------------------------------------------------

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
