// The design of an excavation, worked out from its params alone: how each side is cut (sloped,
// stepped or shored), the design surface the terrain digs to, the support levels and their
// members, the dig stages, quantities, a comparison of the methods and the WorkSafeBC flags.
// No scene, no DOM and no three.js, so the terrain (earthworks.js), the shoring (shoring.js), the
// section view (excavation-section.js) and the tests (scripts/test-excavation.mjs) all use the
// same numbers. docs/earthworks.md and docs/shoring.md explain them for users.
//
// A planning aid, not engineering design: every figure here is a rule of thumb for laying out a
// site and talking to suppliers and engineers. Sources are given next to each constant:
//   [P20]  WorkSafeBC OHS Regulation Part 20 (the law at Neptune), [G20] its Guidelines
//   [OSHA] 29 CFR 1926 Subpart P, [ONT] Ontario O. Reg. 213/91: comparisons only, where
//          WorkSafeBC gives no number
//   [GEC4] FHWA Geotechnical Engineering Circular 4 (ground anchors), [DM7] NAVFAC DM 7.02,
//   [CN]   CN's design criteria for shoring walls, [USACE] EM 1110-2-2504, [CT7] Caltrans T&S
//          Manual ch. 7, [LIND] Lindquist (secant piles), [AAR-C] [VE] (contiguous piles)
// and "tool default" marks a value no source sets.
//
// Frames. A pit's own frame is (u, v): u across its width, positive to its right; v along its
// length, positive to its front (its heading), exactly as insideRect() in terrain.js works them
// out. Its sides are numbered clockwise seen from above, starting at the front:
//   side 1 front (+v), side 2 right (+u), side 3 back (-v), side 4 left (-u)
// so side n faces the compass heading + (n - 1) * 90 degrees. Shoring members are given in the
// shoring group's frame (shoring.js buildPit): x = u, z = -v, y up from the rim (the floor is at
// y = -depth).
//
// Any shape. A pit with `points` ([ [ u, v ], ... ], as flatten areas save theirs: metres from the
// middle as if it faced north) is that polygon instead of a rectangle: the points are the top of
// the cut or the floor, as `outline` says, and one profile (sloped, vertical or stepped) goes all
// the way round, the other outline offset from them by its run. Its geometry has `polygon: true`
// and no sides, and each function below takes that path first; the rectangle's paths are as they
// were. A shaped pit can be shored too, edge by edge (edge i from point i to point i + 1): every
// edge with one system ('shore'), or each its own way ('sides', with `edges`). Its geometry then has
// `edges`, each built as a rectangle's side is, and its shoring follows the outline: walls along
// each edge, corner pieces where they turn, walers mitred at the corners and bracing where the
// shape allows it, with flags where a system can't follow the shape (polygonBracingPlan).

import { insidePolygon, perimeter, pointsOf, polygonArea, polygonBounds, polygonDistance, winding } from './polygon.js';
import { interiorAngle } from './polygon-edit.js';
import { BASE_BOX, FT, MAX_SPREAD, PANEL, boxRun, boxStack } from './box-run.js';
import { normalisePoly } from './poly-sheet.js';

// --- the grid and the old code this must match -----------------------------------------------------

// three.js MathUtils.DEG2RAD.
const DEG = Math.PI / 180;

// The terrain's grid spacing (terrain.js CELL): a vertical face is eased across one cell either
// side of its line, which keeps the volume and gives turned pits straight edges.
export const CELL = 0.5;
// Side slopes keep climbing past their top edge this far where the ground there is higher
// (earthworks.js SLOPE_REACH).
export const SLOPE_REACH = 3;

// --- WorkSafeBC rules ------------------------------------------------------------------------------

// Deeper than this, a worker may only go in once the sides are sloped, benched or supported
// [P20] 20.81(1).
export const SAFE_DEPTH = 1.2;
// A trench is narrower than this at the bottom [P20] 20.1; benching (Figure 20-2) and Table 20-1
// timber don't apply to wider excavations [G20] G20.81.
export const TRENCH_WIDTH = 3.7;
// The steepest sloped face, in hard and solid soil: 3 horizontal to 4 vertical [P20] Figure 20-1.
export const STEEPEST = 0.75;
// Deeper than this, the excavation is dug to a qualified registered professional's written
// instructions, a professional engineer's if it uses support [P20] 20.78(1)(a), (2); also the
// deepest Figures 20-1 and 20-2 go.
export const ENGINEERED_DEPTH = 6;
// Benches: each at most this high [P20] Figure 20-2 notes, and (Case 1, workers on the benches)
// 1.5 times as wide as the riser below it, read from the drawing.
export const BENCH_HEIGHT = 1.2;
export const BENCH_RATIO = 1.5;
// Shoring stands at least this far out of the ground [P20] 20.81(5).
export const ABOVE = 0.3;
// Spoil is kept back this far from a trench's edge, and from any other excavation's [P20] 20.90(1).
export const SPOIL_TRENCH = 0.6;
export const SPOIL_OTHER = 1.2;
// A ladder or ramp within this far of workers in a trench over 1.2 m deep [P20] 20.87(2).
export const EXIT_REACH = 8;

// Soil types, by WorkSafeBC's names [P20] 20.85(1). WorkSafeBC gives a slope only for hard and
// solid soil (3H:4V, Figure 20-1); B and C borrow OSHA's Table B-1 [OSHA] App. B, and wet or
// flowing ground Ontario's type 4, 3 : 1 [ONT] 234(2)(g), and also needs a QRP when water comes
// in [P20] 20.78(1)(c). Neptune is fill and sand by the water: type C [G20] G20.85, the tool's
// default. Benching is shown by WorkSafeBC against the hard-soil line only, and OSHA allows none in
// type C (App. B Figure B-1.3).
export const SOILS = {
	A: { label: 'A: hard and solid', slope: 0.75, benching: true, source: 'WorkSafeBC Figure 20-1' },
	B: { label: 'B: likely to crack or crumble', slope: 1, benching: true, source: 'OSHA Table B-1, for comparison' },
	C: { label: 'C: soft, sandy, filled or loose', slope: 1.5, benching: false, source: 'OSHA Table B-1, for comparison' },
	wet: { label: 'C, wet: water seeping or submerged', slope: 3, benching: false, source: 'Ontario type 4, for comparison' },
};
export const DEFAULT_SOIL = 'C';
// Groundwater below the rim, tool default for Neptune's waterfront until there's site data.
export const DEFAULT_GROUNDWATER = 2;

// --- support systems -------------------------------------------------------------------------------

export const NO_SUPPORT = 'none';
// Trench systems span between opposite walls, so they shore the whole excavation; wall systems
// stand on their own and can line any side. Wall figures, in metres from the outline (the line
// the cut is dug to): `inner` is the wall's face in the pit (positive: inside the outline), `back`
// the soil's face behind it (positive: outside; shoring.js plans' ground.back), `stickUp` how far it
// stands out of the ground. Sheet and soldier piles are drawn centred on the outline, as they
// always have been; secant and contiguous piles stand just outside it, their face on the outline.
export const SYSTEMS = {
	'trench-box': { label: 'Trench box', kind: 'trench' },
	'slide-rail': { label: 'Slide rail', kind: 'trench' },
	'hydraulic': { label: 'Hydraulic shores', kind: 'trench' },
	// Z-sheets 0.6 m wide, 0.38 m deep (shoring-models.js SHEET), 1 m out of the ground. "Can be
	// impervious" [DM7] Table 4, but interlocks leak.
	'sheet-piles': { label: 'Sheet piles', kind: 'wall', inner: 0.19, back: 0.21, stickUp: 1, pitch: 0.6, watertight: true },
	// HP310 piles about 2.4 m apart [GEC4] 2.3.2.2 (1.5 to 3 m), 0.5 m out of the ground, timber
	// lagging behind their inner flanges. Pervious [DM7] Table 4.
	'soldier-piles': { label: 'Soldier piles + lagging', kind: 'wall', inner: 0.15, back: - 0.055, stickUp: 0.5, spacing: 2.4, watertight: false },
	// 0.88 m piles at 0.73 m centres: 150 mm overlap [DB], in the 0.6 to 1.2 m range [AAR-S]; hard/firm,
	// so close to watertight. A capping beam stands 0.3 m out of the ground.
	'secant-piles': { label: 'Secant pile wall', kind: 'wall', inner: 0, back: 0.88, stickUp: ABOVE, diameter: 0.88, centres: 0.73, watertight: true },
	// 0.6 m piles with 100 mm gaps [AAR-C] (50 to 150 mm): not watertight [VE].
	'contiguous-piles': { label: 'Contiguous pile wall', kind: 'wall', inner: 0, back: 0.6, stickUp: ABOVE, diameter: 0.6, centres: 0.7, watertight: false },
};
export const DEFAULT_WALL = 'sheet-piles';
// Secant piles drift up to 1 in 200 each [LIND]; less overlap than this is flagged.
const SECANT_MIN_OVERLAP = 0.075;
const VERTICALITY = 0.005;

// --- support levels and bracing: practice ----------------------------------------------------------

// Walls deeper than this get support levels when the bracing is suggested (shoring.js
// BRACED_DEPTH); cantilevers taller than CANTILEVER_MAX are flagged harder [USACE] 2-4a(1), [CT7] 7-1.
export const BRACE_DEPTH = 4;
export const CANTILEVER_MAX = 5.5;
// Trenches and manholes (trench-shoring.js, manhole-shoring.js): the first level at most 1.5 m
// down, levels at most 3 m apart and the last at most 3 m above the floor ([CN] items 11 to 13);
// a level a quarter of the depth down in shallower cuts (tool default).
export const FIRST_LEVEL = 1.5;
export const LEVEL_SPACING = 3;
// Pits: the first level at most 2 m down, then levels and the last to the floor at most 4.5 m apart
// (tool default: the owner's practice, who found three rows in an 8 to 9 m pit "vast overkill";
// two rows of anchors in a wall that deep is the usual run of tied-back walls in [GEC4]'s examples,
// not checked here against its figures). By a railway, CN's criteria still ask for 1.5 m and 3 m
// ([CN] items 11 to 13): the checks say so.
export const PIT_FIRST_LEVEL = 2;
export const PIT_LEVEL_SPACING = 4.5;
// Each lift is dug at most this far below a level before the level goes in [GEC4] 9.5.3.
export const OVER_DIG = 0.6;
// Waler: a W360 on its side, 0.36 m deep from the wall's face (shoring.js); trenches, manholes and
// the first shoring's single waler use it.
export const WALER_DEPTH = 0.36;
// A pit's walers by the span between their supports: a W360 where they're 4.5 m apart or closer
// (tiebacks, 2.4 m), a W610 past that (struts and rakers 6 m apart): tool default, a waler being
// sized by the span it carries between its supports.
export const WALERS = { W360: 0.36, W610: 0.61 };
// Struts at most this far apart along the walls: 4.5 m in trenches and the first shoring
// (shoring.js), 6 m in pits on their heavier walers (tool default: practice puts struts 5 to 8 m
// apart on heavy walers; no figure checked in [DM7] or [GEC4]). Suggested struts go across a pit
// only up to 12 m clear between its walers (tool default, the owner: struts for narrow pits only,
// well inside [DM7] Table 5's ~20 m for cross-lot bracing), tiebacks for wider ones. King posts
// under struts asked for past 15 m (tool default, the owner: only past about 15 m); cross-lot struts
// up to about 20 m (65 ft) across, rakers or tiebacks for wider [DM7] Table 5.
export const STRUT_SPACING = 4.5;
export const PIT_STRUT_SPACING = 6;
export const STRUT_PIT_SPAN = 12;
export const KING_POST_SPAN = 15;
export const MAX_STRUT = 20;
// Room needed between two walers for struts to go in, besides the walers (tool default).
const NARROW_ROOM = 0.3;
// Corner braces in pits at least this wide, their legs up to this long along each wall (shoring.js).
export const CORNER_WIDTH = 6;
export const CORNER_LEG = 3.5;
// King posts go this far below the floor (tool default).
const KING_POST_TOE = 3;
// Rakers: 45 degrees by default (designers' usual [DXR]), to a kicker block on the floor.
export const RAKER_ANGLE = 45;
export const KICKER = { along: 1.2, across: 1, height: 0.6 };
// Tiebacks [GEC4]: 15 to 30 degrees below horizontal, 20 by default so the top row's bond zone is
// deep enough (5.3.6, the worked example in the research); unbonded at least 4.5 m (strand,
// 5.3.4), the bond starting max(1.5 m, 0.2 H) behind the active wedge, which rises from the foot
// of the wall at 45 + phi/2 (5.3.2, phi = 32 degrees for granular fill, tool default); bond 9 m
// (4.5 to 12 m, 5.3.6) under at least 4.5 m of soil at its centre (5.3.7); one per soldier pile
// spacing, at least 1.2 m apart (Fig. 37b).
export const ANCHOR_ANGLE = 20;
export const BOND_LENGTH = 9;
const MIN_FREE = 4.5;
const BOND_COVER = 4.5;
export const FRICTION_ANGLE = 32;
export const ANCHOR_SPACING = 2.4;
// A shaped pit's inside corner: tiebacks off the two walls meeting there that would come within this
// of each other, on plan, in the ground behind it are left out, and the corner flagged (tool default).
const INSIDE_CORNER_CLEAR = 1.5;
// Support spacing set by hand (the spacing param): no closer than tiebacks may be (1.2 m, Fig. 37b),
// and no further than a planning tool should pretend a waler spans (tool default).
export const MIN_SPACING = 1.2;
export const MAX_SPACING = 20;
// Embedment below the floor (tool defaults from the research: Illinois DOT and Enercalc for
// cantilevers in loose fill, GEC 4's example for braced walls), at least 1.5 m.
export const TOE_CANTILEVER = 1.5;
export const TOE_BRACED = 0.5;
export const MIN_TOE = 1.5;
// The single waler the first shoring drew 0.7 m down in sheet-piled pits (shoring.js WALER_Y),
// with struts across up to 12 m (shoring.js MAX_STRUT) in pits over 4 m deep.
const CLASSIC_LEVEL = 0.7;
const CLASSIC_MAX_STRUT = 12;

// --- shoring a shaped pit: practice ---------------------------------------------------------------

// Sheet piles turn a corner on a corner pile: a standard section for a right-angle turn, within this
// of 90 degrees (inside or outside the pit: the same section serves both), otherwise one fabricated
// (welded) to the angle. Interlocks swing about this much, so a turn under it needs none (tool
// default, from suppliers' corner and junction details).
export const CORNER_TOLERANCE = 5;
// No corner pile, corner post or waler mitre is made for a corner sharper than this inside angle
// (tool default).
export const SHARPEST_CORNER = 45;
// The shortest wall worth driving: two sheets (1.2 m), or a soldier pile bay of 0.6 m (tool default).
const SHEET_MIN = 1.2;
const SOLDIER_MIN = 0.6;
// Struts go across between walls facing within this many degrees of each other, along at least
// this much of them (tool default).
const STRUT_PARALLEL = 10;
const STRUT_OVERLAP = 2;
// Corner braces across corners sharper than this inside angle (tool default: flatter ones carry the
// walers round on their own).
const BRACE_CORNER = 150;
// Slide rail: posts at most 4 m apart (shoring.js SLIDE_RAIL_BAY); panels about 2 m long at the
// shortest (tool default, from common catalogues); a standard corner post turns 90 degrees, within
// 5, an adjustable one from 95 up to 175, and a line post takes a kink of 5 or less (tool default).
export const SLIDE_RAIL_BAY = 4;
export const SLIDE_RAIL_MIN = 2;
export const RAIL_CORNER = [ 85, 95 ];
export const RAIL_ADJUSTABLE = [ 95, 175 ];
export const RAIL_LINE = 5;

// --- params ----------------------------------------------------------------------------------------

const MAX_SIZE = 200;
const MAX_DEPTH = 30;
const MAX_LEVELS = 12;

// Dropdown names -> values, for the P panel.
export const METHODS = { 'sloped': 'slope', 'stepped (benched)': 'bench', 'shored': 'shore', 'per side': 'sides' };
// Capitalised like the walls' names they're listed with.
export const SIDE_METHODS = {
	'Sloped': 'slope',
	'Stepped (benched)': 'bench',
	...Object.fromEntries( Object.entries( SYSTEMS ).filter( ( [ , s ] ) => s.kind === 'wall' ).map( ( [ id, s ] ) => [ s.label, id ] ) ),
};
export const OUTLINES = { 'the floor of the pit': 'floor', 'the top of the cut': 'top' };
// 'usual': WorkSafeBC gives a slope for hard soil only; B and C are OSHA's, for comparison (SOILS).
export const SLOPE_FROM = { 'usual for the soil': 'soil', 'a ratio of my own': 'custom' };
export const ENDS = { 'open (vertical)': 'open', 'sloped': 'sloped' };
export const BRACINGS = {
	'suggested': 'auto',
	'none (cantilever)': 'none',
	'walers + struts': 'struts',
	'rakers to kicker blocks': 'rakers',
	'tiebacks': 'tiebacks',
	'one waler 0.7 m down (as first drawn)': 'classic',
};
export const SOIL_OPTIONS = Object.fromEntries( Object.entries( SOILS ).map( ( [ id, s ] ) => [ s.label, id ] ) );

const METHOD_VALUES = Object.values( METHODS );
const SIDE_VALUES = Object.values( SIDE_METHODS );
// An edge of a shaped pit cut edge by edge can be anything a rectangle's side can, or slide rail or
// trench boxes, which line the edges they can (polygonBracingPlan): a shaped pit has no "whole pit"
// for a trench system to shore.
export const EDGE_METHODS = { ...SIDE_METHODS, 'Slide rail': 'slide-rail', 'Trench box': 'trench-box' };
const EDGE_VALUES = Object.values( EDGE_METHODS );
const BRACING_VALUES = Object.values( BRACINGS );

// What each new key means when it's missing: the excavation as it was before these keys existed.
// saveExcavation() leaves out keys at these values, so a layout saved before is saved again
// byte for byte, and its cloud fingerprint doesn't change.
export const DEFAULTS = {
	outline: 'top',
	// method: worked out from support (none: sloped, else shored).
	side1: 'slope',
	side2: 'slope',
	side3: 'slope',
	side4: 'slope',
	soil: DEFAULT_SOIL,
	slopeBy: 'custom',
	benchHeight: 0,
	benchWidth: 0,
	ends: 'open',
	bracing: 'classic',
	levels: '',
	// The sides (a rectangle's 1 to 4, a shaped pit's edges) with no room behind them for tiebacks
	// ('2, 4', or 'all'): struts or rakers there instead.
	noTiebacks: '',
	// How many support levels (0: as suggested by the depth) and how far apart the supports stand
	// along each wall (0: PIT_STRUT_SPACING for struts and rakers, ANCHOR_SPACING for tiebacks), so a
	// big, deep pit needn't be a thicket of rakers.
	levelCount: 0,
	spacing: 0,
	toe: 0,
	rakerAngle: RAKER_ANGLE,
	anchorAngle: ANCHOR_ANGLE,
	bondLength: BOND_LENGTH,
	groundwater: DEFAULT_GROUNDWATER,
	stage: - 1,
	// A rectangle: no points.
	points: null,
	// A shaped pit cut edge by edge: each edge's way, as side1..side4 are a rectangle's.
	edges: null,
	// Lined with 6 mil poly: none, its floor, its walls or both, and the poly's colour, weights and
	// rolls (poly-sheet.js normalisePoly; written out here, which that module imports).
	poly: 'none',
	polyColour: 'white',
	polyWeights: 'sandbags',
	polyRoll: '20x100',
};

// The params the Excavation tool gives a new pit: the rectangle is the floor, the sides slope at
// the soil's usual slope (SOILS), and support levels are suggested from the depth.
export function newExcavationParams( { width, length } ) {

	return { width, length, outline: 'floor', slopeBy: 'soil', bracing: 'auto' };

}

export function normalizeSupport( value ) {

	return value === NO_SUPPORT || Object.hasOwn( SYSTEMS, value ) ? value : NO_SUPPORT;

}

// Params with defaults filled in and clamped. Cheap, and never throws: it runs on every handle
// move. The five keys the first excavations had come first, in the same order, with the same
// meaning: { width, length, depth, slope, support }. `slope` is the custom ratio (h : v) and is no
// longer snapped, but every value saved before was one of 0, 0.5, 1, 1.5 and 2, which stay as
// they are. `method` follows `support` unless it's 'bench' or 'sides' (see methodPatch).
export function normaliseExcavation( p = {} ) {

	const support = normalizeSupport( p.support );
	let method = METHOD_VALUES.includes( p.method ) ? p.method : null;
	if ( method === null || method === 'slope' || method === 'shore' ) method = support === NO_SUPPORT ? 'slope' : 'shore';
	const side = key => SIDE_VALUES.includes( p[ key ] ) ? p[ key ] : DEFAULTS[ key ];
	const out = {
		width: clamp( p.width, 1, MAX_SIZE, 10 ),
		length: clamp( p.length, 1, MAX_SIZE, 10 ),
		depth: clamp( p.depth, 0.1, MAX_DEPTH, 2 ),
		slope: round( clamp( p.slope, 0, 4, 1 ), 2 ),
		support,
		outline: p.outline === 'floor' ? 'floor' : 'top',
		method,
		side1: side( 'side1' ),
		side2: side( 'side2' ),
		side3: side( 'side3' ),
		side4: side( 'side4' ),
		soil: Object.hasOwn( SOILS, p.soil ) ? p.soil : DEFAULT_SOIL,
		slopeBy: p.slopeBy === 'soil' ? 'soil' : 'custom',
		benchHeight: optional( p.benchHeight, 0.5, 3 ),
		benchWidth: optional( p.benchWidth, 0.5, 10 ),
		ends: p.ends === 'sloped' ? 'sloped' : 'open',
		bracing: BRACING_VALUES.includes( p.bracing ) ? p.bracing : DEFAULTS.bracing,
		levels: levelsText( p.levels ),
		noTiebacks: sidesText( p.noTiebacks, p.points ? excavationPoints( p.points )?.length ?? 4 : 4 ),
		levelCount: Math.round( clamp( p.levelCount, 0, MAX_LEVELS, 0 ) ),
		spacing: optional( p.spacing, MIN_SPACING, MAX_SPACING ),
		toe: optional( p.toe, 0.5, 40 ),
		rakerAngle: round( clamp( p.rakerAngle, 30, 60, RAKER_ANGLE ), 1 ),
		anchorAngle: round( clamp( p.anchorAngle, 10, 45, ANCHOR_ANGLE ), 1 ),
		bondLength: round( clamp( p.bondLength, 4.5, 12, BOND_LENGTH ), 2 ),
		groundwater: round( clamp( p.groundwater, 0, 50, DEFAULT_GROUNDWATER ), 2 ),
		stage: Math.round( clamp( p.stage, - 1, 99, - 1 ) ),
		points: excavationPoints( p.points ),
		edges: null,
	};
	if ( out.points ) {

		// Cut edge by edge: one way for each edge, padded with sloped ones or cut short to the points.
		if ( out.method === 'sides' ) out.edges = out.points.map( ( _, i ) => EDGE_VALUES.includes( p.edges?.[ i ] ) ? p.edges[ i ] : 'slope' );

	}

	return { ...out, ...normalisePoly( p, 'pit' ) };

}

// The system a shaped pit shored all round is drawn with. Hydraulic shores are a rail pair across a
// trench: a shaped pit has no trench to put them across, so one given them (only by editing a saved
// layout, or a rectangle given points) is drawn with trench boxes, and the checks say so. Its
// `support` stays as it was saved, so it saves again the same.
function shapedSystem( support ) {

	return support === 'hydraulic' ? 'trench-box' : support;

}

// A pit's points: pointsOf's, [ u, v ] only, with any the same to the centimetre as the one before
// (round the loop) left out; null for fewer than three, or none with an area between them.
function excavationPoints( list ) {

	const points = pointsOf( list )?.map( ( [ u, v ] ) => [ u, v ] );
	if ( ! points ) return null;
	const kept = points.filter( ( p, i ) => {

		const q = points[ ( i + points.length - 1 ) % points.length ];
		return i === 0 ? true : p[ 0 ] !== q[ 0 ] || p[ 1 ] !== q[ 1 ];

	} );
	while ( kept.length > 1 && kept[ kept.length - 1 ][ 0 ] === kept[ 0 ][ 0 ] && kept[ kept.length - 1 ][ 1 ] === kept[ 0 ][ 1 ] ) kept.pop();
	return kept.length >= 3 && polygonArea( kept ) >= 1e-4 ? kept : null;

}

// The params as they're saved (models.toConfig through the kind's save hook): the five original
// keys always, the others only where they differ from what their absence means.
export function saveExcavation( params ) {

	const out = {};
	for ( const [ key, value ] of Object.entries( params ) ) {

		if ( key === 'method' && ( value === 'slope' || value === 'shore' ) ) continue;
		if ( Object.hasOwn( DEFAULTS, key ) && DEFAULTS[ key ] === value ) continue;
		out[ key ] = value;

	}

	return out;

}

// What picking a method in the P panel changes. Sloped and shored follow `support` (so code that
// sets support, as the first shoring did, still shores or unshores a pit): shored puts back the
// last system, or sheet piles. Per side starts each side as it's cut now.
export function methodPatch( method, params ) {

	if ( method === 'slope' ) return { method, support: NO_SUPPORT };
	if ( method === 'shore' ) return { method, support: params.support !== NO_SUPPORT && ! ( params.points && params.support === 'hydraulic' ) ? params.support : DEFAULT_WALL };
	if ( method !== 'sides' ) return { method };
	// A shaped pit: every edge as it's cut now.
	if ( params.points ) {

		const p = normaliseExcavation( params );
		const way = p.method === 'shore' ? shapedSystem( p.support ) : p.method === 'bench' ? 'bench' : 'slope';
		return { method, edges: p.points.map( () => way ) };

	}
	const geom = excavationGeometry( normaliseExcavation( params ) );
	const patch = { method };
	for ( const side of geom.sides ) {

		// A trench system's walls become sheet piles: it can't line one side on its own.
		patch[ `side${ side.n }` ] = side.method === 'wall' ? side.system : side.method === 'trench' ? DEFAULT_WALL : side.method === 'bench' ? 'bench' : 'slope';

	}

	return patch;

}

// The slope ratio (h : v) sloped sides are cut to.
export function slopeOf( params ) {

	return params.slopeBy === 'soil' ? SOILS[ params.soil ].slope : params.slope;

}

// Levels typed in as metres below the rim ('1.5, 4.5'), sorted, to 5 cm, at least 0.3 m apart.
// Ones below the floor are kept, in case the pit is made deeper again, and left out of the plan.
function levelsText( text ) {

	if ( typeof text !== 'string' && typeof text !== 'number' ) return '';
	// Rounded to 5 cm before they're filtered and spaced, so the text this gives comes back the
	// same when it's normalised again (on the next edit or reload): nothing kept now is dropped then.
	const values = String( text ).split( /[\s,;]+/ ).map( Number ).filter( Number.isFinite ).map( z => Math.round( z * 20 ) / 20 ).filter( z => z > 0.2 && z <= MAX_DEPTH ).sort( ( a, b ) => a - b );
	const kept = [];
	for ( const z of values ) if ( kept.length < MAX_LEVELS && ( kept.length === 0 || z - kept[ kept.length - 1 ] >= 0.3 - 1e-9 ) ) kept.push( z );
	return kept.map( z => String( z ) ).join( ', ' );

}

// Sides typed in by number ('4;2, 2, 9'): 1 to `count`, sorted, each once, as '2, 4'; or 'all'.
export function sidesText( text, count = 4 ) {

	if ( typeof text !== 'string' && typeof text !== 'number' ) return '';
	if ( String( text ).trim().toLowerCase() === 'all' ) return 'all';
	const values = String( text ).split( /[\s,;]+/ ).map( Number ).filter( n => Number.isInteger( n ) && n >= 1 && n <= count );
	return [ ...new Set( values ) ].sort( ( a, b ) => a - b ).join( ', ' );

}

// --- sides and labels ------------------------------------------------------------------------------

export const SIDE_NAMES = [ 'front', 'right', 'back', 'left' ];
const COMPASS = [ 'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW' ];

// Which way side n (1-4) faces, as a compass point, for a pit turned to `heading`.
export function sideCompass( heading, n ) {

	const bearing = ( ( heading + ( n - 1 ) * 90 ) % 360 + 360 ) % 360;
	return COMPASS[ Math.round( bearing / 45 ) % 8 ];

}

export function sideLabel( heading, n ) {

	return `side ${ n } (${ sideCompass( heading, n ) })`;

}

// The shoring.js wallsOf() index of side n: wallsOf goes right, back, left, front.
export const WALL_INDEX = { 1: 3, 2: 0, 3: 1, 4: 2 };

// --- the pit's geometry ----------------------------------------------------------------------------

// How each side of the pit is cut, from normalised params. Returns { depth, outline, hw, hl, sides,
// trench, system }: sides in the order 1-4, each
//   { n, name, axis (0: a v side, front or back; 1: a u side), sign (+1 front/right, -1 back/left),
//     half (the outline's half size across it), length (along its top edge),
//     method ('slope', 'bench', 'wall' or 'trench'), system (a SYSTEMS id or null),
//     profile ('slope', 'vertical', 'bench' or 'berm'), slope, rise, steps, benchWidth,
//     run (how far the top edge is out from the toe at full depth), top, toe (their distances from
//     the centre) }
// With outline 'top' the rectangle is the top of the cut and the floor is smaller by each side's
// run; with 'floor' it is the floor and the top is bigger.
export function excavationGeometry( params ) {

	if ( params.points ) return polygonGeometry( params );
	const { width, length, depth } = params;
	const hw = width / 2;
	const hl = length / 2;
	const slope = slopeOf( params );
	const bench = benchOf( params );
	const shoreSystem = params.method === 'shore' ? params.support : null;
	const trench = shoreSystem !== null && SYSTEMS[ shoreSystem ]?.kind === 'trench';
	// A trench's ends are its short sides: the trench plans run along the longer side.
	const along = width > length ? 1 : 0;
	const sides = SIDE_NAMES.map( ( name, i ) => {

		const n = i + 1;
		const axis = i % 2;
		let choice;
		if ( params.method === 'sides' ) choice = params[ `side${ n }` ];
		else if ( params.method === 'bench' ) choice = 'bench';
		else if ( params.method === 'slope' ) choice = 'slope';
		else choice = shoreSystem;
		const side = {
			n,
			name,
			axis,
			sign: i < 2 ? 1 : - 1,
			half: axis ? hw : hl,
			length: 0,
			method: 'slope',
			system: null,
			profile: 'slope',
			slope,
			rise: 0,
			steps: 0,
			benchWidth: 0,
			run: 0,
			top: 0,
			toe: 0,
		};
		if ( trench ) {

			const end = ( axis === 1 ) === ( along === 1 );
			const sloped = end && params.ends === 'sloped' && shoreSystem !== 'slide-rail';
			side.method = sloped ? 'slope' : 'trench';
			side.system = sloped ? null : shoreSystem;
			side.profile = sloped && slope > 0 ? 'slope' : 'vertical';

		} else if ( SYSTEMS[ choice ]?.kind === 'wall' ) {

			Object.assign( side, { method: 'wall', system: choice, profile: 'vertical' } );

		} else if ( choice === 'bench' ) {

			Object.assign( side, { method: 'bench', profile: bench.steps > 1 ? 'bench' : 'vertical', rise: bench.rise, steps: bench.steps, benchWidth: bench.width } );

		} else {

			// Sloped; a ratio of 0 is a vertical cut with nothing holding it.
			side.profile = slope > 0 ? 'slope' : 'vertical';

		}

		side.run = runAt( side, depth );
		if ( params.outline === 'floor' ) {

			side.toe = side.half;
			side.top = side.half + side.run;

		} else {

			side.top = side.half;
			side.toe = side.half - side.run;

		}

		return side;

	} );

	// Along a side's top edge, between the top edges of the sides either side of it.
	for ( const side of sides ) {

		const [ a, b ] = neighbours( sides, side );
		side.length = a.top + b.top;

	}

	return { depth, outline: params.outline, hw, hl, sides, trench, system: shoreSystem };

}

// A pit drawn by its points: { polygon: true, depth, outline, points, offset, top, floor, topLoops,
// floorLoops, profile, hw, hl, sides: [], trench: false, system: null }. `profile` is cut all round, built as a
// rectangle's side is ({ method, profile, slope, rise, steps, benchWidth, run }, so runAt works on
// it). The cut is worked out from the distance in from the points (polygonDistance) plus `offset`:
// 0 when they're the top of the cut, the run when they're the floor, as a rectangle's side.top is
// its half size plus its run. `top` and `floor` are polygons for drawing and handles: one the
// points, the other where that distance reaches the rim or the run (levelLoop), the floor null where
// the sides meet before it. Where the traced one comes in pieces (a floor split by a narrow neck, a
// top round a courtyard), topLoops and floorLoops have every piece, outer loops anticlockwise and
// holes clockwise, and top and floor are the largest outer loop. hw and hl are half the box round
// the top. `shift` moves the cut out from the points (compareMethods: the same floor, another run,
// where the floor isn't traced again: traceFloor false).
function polygonGeometry( params, shift = 0, traceFloor = true ) {

	const { depth, outline } = params;
	const points = params.points.map( ( [ u, v ] ) => [ u, v ] );
	// Shored, or cut edge by edge: each edge built as a rectangle's side is.
	const edges = params.method === 'shore' || params.method === 'sides' ? polygonEdges( params, points ) : null;
	// Every edge cut alike (shored all round, or each edge sloped the same): one profile all round, and
	// the same path as a pit cut one way.
	const alike = edges && edges.every( e => sameCut( e, edges[ 0 ] ) );
	const profile = ! edges ? polygonProfile( params ) : alike ? cutOf( edges[ 0 ] ) : cutOf( edges.reduce( ( most, e ) => e.run > most.run ? e : most ) );
	const offset = ( outline === 'floor' ? profile.run : 0 ) + shift;
	const mixed = edges && ! alike;
	const topLoops = mixed ? edgeLoops( edges, points, 0 ) : levelLoops( points, offset, 0 );
	const floorLoops = ! traceFloor ? [] : mixed ? edgeLoops( edges, points, 1 ) : levelLoops( points, offset, profile.run );
	const top = largest( topLoops ) ?? points;
	const floor = largest( floorLoops );
	const box = loopsBounds( [ top ] );
	const system = params.method === 'shore' ? shapedSystem( params.support ) : null;
	const geom = { polygon: true, depth, outline, points, offset, top, floor, topLoops, floorLoops, profile, hw: ( box.maxX - box.minX ) / 2, hl: ( box.maxY - box.minY ) / 2, sides: [], trench: system !== null && SYSTEMS[ system ]?.kind === 'trench', system };
	if ( edges ) Object.assign( geom, { edges, mixed } );
	return geom;

}

// A shaped pit's edges, shored or cut edge by edge: { n (1-based: E1 from point 1 to point 2), a, b
// ([ u, v ] ends), length, dir (unit, a to b), inward (unit, into the pit), angleA, angleB (the
// angles inside the outline at a and b, degrees), method ('slope', 'bench', 'wall' or 'trench'),
// system (a SYSTEMS id or null), profile, slope, rise, steps, benchWidth, run (as a rectangle's
// side), offset (how far the top of its cut is outside the points: its run when they're the floor) }.
function polygonEdges( params, points ) {

	const n = points.length;
	const turn = winding( points );
	const slope = slopeOf( params );
	const bench = benchOf( params );
	const edges = points.map( ( a, i ) => {

		const b = points[ ( i + 1 ) % n ];
		const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		const dir = [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ];
		// Anticlockwise, the inside is to the left of each edge.
		const inward = [ - turn * dir[ 1 ], turn * dir[ 0 ] ];
		const choice = params.method === 'shore' ? shapedSystem( params.support ) : params.edges[ i ];
		const edge = { n: i + 1, a, b, length, dir, inward, angleA: interiorAngle( points, i ), angleB: interiorAngle( points, i + 1 ), method: 'slope', system: null, profile: 'slope', slope, rise: 0, steps: 0, benchWidth: 0, run: 0, offset: 0 };
		const kind = SYSTEMS[ choice ]?.kind;
		if ( kind === 'wall' || kind === 'trench' ) Object.assign( edge, { method: kind, system: choice, profile: 'vertical' } );
		else if ( choice === 'bench' ) Object.assign( edge, { method: 'bench', profile: bench.steps > 1 ? 'bench' : 'vertical', rise: bench.rise, steps: bench.steps, benchWidth: bench.width } );
		else edge.profile = slope > 0 ? 'slope' : 'vertical';
		edge.run = runAt( edge, params.depth );
		edge.offset = params.outline === 'floor' ? edge.run : 0;
		return edge;

	} );
	// A vertical edge beside a slope or benches at a corner that points out runs on along its line
	// into their wing, as a rectangle's wall does: how far past each end (wings).
	edges.forEach( ( edge, i ) => {

		const [ before, after ] = [ edges[ ( i - 1 + n ) % n ], edges[ ( i + 1 ) % n ] ];
		const wing = ( other, angle ) => edge.profile === 'vertical' && other.profile !== 'vertical' && angle < 180 ? other.offset + SLOPE_REACH + CELL : 0;
		edge.wings = [ wing( before, edge.angleA ), wing( after, edge.angleB ) ];

	} );
	return edges;

}

// Whether two edges are dug alike (their shoring may differ: the ground is cut the same).
function sameCut( p, q ) {

	return p.profile === q.profile && p.slope === q.slope && p.rise === q.rise && p.steps === q.steps && p.benchWidth === q.benchWidth;

}

// An edge's cut as a polygon's profile is given.
function cutOf( edge ) {

	const { method, profile, slope, rise, steps, benchWidth, run } = edge;
	return { method: method === 'bench' ? 'bench' : 'slope', profile, slope, rise, steps, benchWidth, run };

}

// How far (u, v) is in from each edge of a pit cut edge by edge: the distance to the edge (to its
// segment, so round its ends), positive inside the points (`inside`: 1, else -1), plus the edge's
// offset. Into `out`. Inside the points the cut is the shallowest any edge makes it; outside them,
// it's the nearest edge's (the furthest in of these), as a pit cut one way has it (polygonDistance),
// but nothing is dug behind a vertical edge's line, along it or in the wing of a slope beside it
// past its end, where it runs on along its line as a rectangle's wall does: returns how far in from
// the nearest such line the point is (Infinity: none).
function edgeDistances( edges, points, u, v, out, inside = insidePolygon( points, u, v ) ? 1 : - 1 ) {

	let wing = Infinity;
	for ( let i = 0; i < edges.length; i ++ ) {

		const { a, dir, inward, length, wings } = edges[ i ];
		const along = ( u - a[ 0 ] ) * dir[ 0 ] + ( v - a[ 1 ] ) * dir[ 1 ];
		if ( inside < 0 && edges[ i ].profile === 'vertical' && along > - wings[ 0 ] && along < length + wings[ 1 ] ) wing = Math.min( wing, ( u - a[ 0 ] ) * inward[ 0 ] + ( v - a[ 1 ] ) * inward[ 1 ] );
		const t = Math.min( length, Math.max( 0, along ) );
		out[ i ] = inside * Math.hypot( u - a[ 0 ] - dir[ 0 ] * t, v - a[ 1 ] - dir[ 1 ] * t ) + edges[ i ].offset;

	}

	return wing;

}

// The top of the cut (level 0) or the floor (level 1) of a pit cut edge by edge: the loops where
// the least of the edges' distances in from their tops (less their runs, for the floor) is over 0,
// traced as levelLoops traces a pit cut one way.
function edgeLoops( edges, points, level ) {

	const d = new Float64Array( edges.length );
	const field = ( u, v ) => {

		const inside = insidePolygon( points, u, v ) ? 1 : - 1;
		const wing = edgeDistances( edges, points, u, v, d, inside );
		let pick = inside * Infinity;
		for ( let i = 0; i < edges.length; i ++ ) pick = inside > 0 ? Math.min( pick, d[ i ] - level * edges[ i ].run ) : Math.max( pick, d[ i ] - level * edges[ i ].run );
		return Math.min( pick, wing );

	};
	// The outline the points draw is theirs exactly, as levelLoops gives it.
	if ( edges.every( e => e.offset - level * e.run === 0 ) ) {

		const own = points.map( p => [ ...p ] );
		return [ winding( own ) > 0 ? own : own.reverse() ];

	}

	const out = Math.max( ...edges.map( e => e.offset ) );
	return traceLoops( polygonBounds( points ), out, field );

}

// The profile cut all round a polygon, as a rectangle's side is built, with its run at full depth.
// Exported as cutProfile for the trench (trench-design.js), cut alike along both sides.
export { polygonProfile as cutProfile };
function polygonProfile( params ) {

	const slope = slopeOf( params );
	const profile = { method: 'slope', profile: slope > 0 ? 'slope' : 'vertical', slope, rise: 0, steps: 0, benchWidth: 0, run: 0 };
	if ( params.method === 'bench' ) {

		const bench = benchOf( params );
		Object.assign( profile, { method: 'bench', profile: bench.steps > 1 ? 'bench' : 'vertical', rise: bench.rise, steps: bench.steps, benchWidth: bench.width } );

	}

	profile.run = runAt( profile, params.depth );
	return profile;

}

// The largest outer (anticlockwise) loop, or null.
function largest( loops ) {

	let best = null;
	for ( const loop of loops ) if ( winding( loop ) > 0 && ( ! best || polygonArea( loop ) > polygonArea( best ) ) ) best = loop;
	return best;

}

// The area inside loops: the outer ones' less the holes'.
function loopsArea( loops ) {

	return loops.reduce( ( sum, loop ) => sum + winding( loop ) * polygonArea( loop ), 0 );

}

// The box round loops.
function loopsBounds( loops ) {

	return polygonBounds( loops.flat() );

}

// The outline of where polygonDistance( points ) + offset is more than `level`, for drawing: the
// largest outer loop of levelLoops, or null.
function levelLoop( points, offset, level ) {

	return largest( levelLoops( points, offset, level ) );

}

// Every loop of that outline: traced on a grid about 200 cells across (no finer than 2 cm) by
// marching squares, outer loops anticlockwise and holes in them clockwise, with points in a
// straight line (to a millimetre) left out, and none under 1 cm². Round a convex corner going
// outwards, and an inside corner going in, it's rounded, as the surface is. [] where nowhere is that
// far in; the points themselves at their own level.
function levelLoops( points, offset, level ) {

	const t = level - offset;
	if ( t >= maxInside( points ) - 1e-9 ) return [];
	if ( t === 0 ) {

		const own = points.map( p => [ ...p ] );
		return [ winding( own ) > 0 ? own : own.reverse() ];

	}
	return traceLoops( polygonBounds( points ), Math.max( 0, - t ), ( u, v ) => quickDistance( points, u, v ) - t );

}

// The loops where field( u, v ) is over 0, in the box round the points `pad` m out, traced as
// levelLoops says.
function traceLoops( box, pad, field ) {

	const h = Math.max( 0.02, ( Math.max( box.maxX - box.minX, box.maxY - box.minY ) + 2 * pad ) / 200 );
	const u0 = box.minX - pad - 2 * h, v0 = box.minY - pad - 2 * h;
	const nx = Math.ceil( ( box.maxX + pad + 2 * h - u0 ) / h ), ny = Math.ceil( ( box.maxY + pad + 2 * h - v0 ) / h );
	const at = ( i, j ) => i * ( ny + 1 ) + j;
	const f = new Float64Array( ( nx + 1 ) * ( ny + 1 ) );
	for ( let i = 0; i <= nx; i ++ ) for ( let j = 0; j <= ny; j ++ ) f[ at( i, j ) ] = field( u0 + i * h, v0 + j * h );
	// Edges by key: 2 * node for the one along u from it, + 1 for the one along v.
	const crossing = key => {

		const node = key >> 1;
		const i = Math.floor( node / ( ny + 1 ) ), j = node % ( ny + 1 );
		const [ i2, j2 ] = key & 1 ? [ i, j + 1 ] : [ i + 1, j ];
		const a = f[ node ], b = f[ at( i2, j2 ) ];
		const s = a / ( a - b );
		return [ u0 + ( i + ( i2 - i ) * s ) * h, v0 + ( j + ( j2 - j ) * s ) * h ];

	};
	const segments = [];
	for ( let i = 0; i < nx; i ++ ) for ( let j = 0; j < ny; j ++ ) {

		const c = [ f[ at( i, j ) ], f[ at( i + 1, j ) ], f[ at( i + 1, j + 1 ) ], f[ at( i, j + 1 ) ] ];
		const inside = c.map( x => x > 0 );
		// Bottom, right, top, left; each between the corners either end of it.
		const edges = [ 2 * at( i, j ), 2 * at( i + 1, j ) + 1, 2 * at( i, j + 1 ), 2 * at( i, j ) + 1 ];
		const ends = [ [ 0, 1 ], [ 1, 2 ], [ 3, 2 ], [ 0, 3 ] ];
		const crossed = [ 0, 1, 2, 3 ].filter( k => inside[ ends[ k ][ 0 ] ] !== inside[ ends[ k ][ 1 ] ] );
		if ( crossed.length === 2 ) segments.push( [ edges[ crossed[ 0 ] ], edges[ crossed[ 1 ] ] ] );
		else if ( crossed.length === 4 ) {

			// A saddle: the middle decides which corners join up.
			const middle = ( c[ 0 ] + c[ 1 ] + c[ 2 ] + c[ 3 ] ) / 4 > 0;
			if ( middle === inside[ 0 ] ) segments.push( [ edges[ 0 ], edges[ 1 ] ], [ edges[ 2 ], edges[ 3 ] ] );
			else segments.push( [ edges[ 3 ], edges[ 0 ] ], [ edges[ 1 ], edges[ 2 ] ] );

		}

	}

	// Join the segments end to end into loops.
	const byEdge = new Map();
	segments.forEach( ( [ a, b ], k ) => {

		for ( const key of [ a, b ] ) {

			if ( ! byEdge.has( key ) ) byEdge.set( key, [] );
			byEdge.get( key ).push( k );

		}

	} );
	const used = new Uint8Array( segments.length );
	const loops = [];
	for ( let k = 0; k < segments.length; k ++ ) {

		if ( used[ k ] ) continue;
		used[ k ] = 1;
		const keys = [ segments[ k ][ 0 ] ];
		let key = segments[ k ][ 1 ];
		while ( key !== keys[ 0 ] ) {

			keys.push( key );
			const next = byEdge.get( key ).find( m => ! used[ m ] );
			if ( next === undefined ) break;
			used[ next ] = 1;
			key = segments[ next ][ 0 ] === key ? segments[ next ][ 1 ] : segments[ next ][ 0 ];

		}

		const loop = keys.map( crossing );
		if ( loop.length >= 3 && polygonArea( loop ) >= 1e-4 ) loops.push( simplify( loop, 1e-3 ) );

	}

	// Inside an even number of the others: an outer loop; an odd number: a hole.
	return loops.map( loop => {

		const [ x, y ] = loop[ 0 ];
		const depth = loops.filter( other => other !== loop && insidePolygon( other, x, y ) ).length;
		const turn = depth % 2 ? - 1 : 1;
		return winding( loop ) === turn ? loop : loop.reverse();

	} );

}

// Every loop of the outline `out` m outside a polygon pit's top of the cut (inside it where `out` is
// negative), traced as levelLoops traces them: outer loops anticlockwise, holes clockwise. For the
// fence round it (earthworks.js).
export function loopsOut( geom, out ) {

	return levelLoops( geom.points, geom.offset, - out );

}

// A closed outline with every point less than `tolerance` m off the line its neighbours left in
// would make taken out (Douglas and Peucker, from its first point, the one furthest from it, and
// those furthest each way, so the box round it stays the same).
export function simplify( loop, tolerance ) {

	const n = loop.length;
	if ( n <= 4 ) return loop;
	let far = 0;
	let reach = 0;
	for ( let i = 1; i < n; i ++ ) {

		const d = Math.hypot( loop[ i ][ 0 ] - loop[ 0 ][ 0 ], loop[ i ][ 1 ] - loop[ 0 ][ 1 ] );
		if ( d > reach ) {

			reach = d;
			far = i;

		}

	}

	const keep = new Uint8Array( n );
	keep[ 0 ] = keep[ far ] = 1;
	for ( const [ k, sign ] of [ [ 0, 1 ], [ 0, - 1 ], [ 1, 1 ], [ 1, - 1 ] ] ) {

		let most = 0;
		for ( let i = 1; i < n; i ++ ) if ( sign * loop[ i ][ k ] > sign * loop[ most ][ k ] ) most = i;
		keep[ most ] = 1;

	}

	const anchors = [ ...keep.keys() ].filter( i => keep[ i ] );
	const stack = anchors.map( ( a, i ) => [ a, anchors[ i + 1 ] ?? n ] );
	while ( stack.length ) {

		const [ a, b ] = stack.pop();
		const p = loop[ a ], q = loop[ b % n ];
		const dx = q[ 0 ] - p[ 0 ], dy = q[ 1 ] - p[ 1 ];
		const length = Math.hypot( dx, dy ) || 1;
		let worst = - 1;
		let off = tolerance;
		for ( let i = a + 1; i < b; i ++ ) {

			const d = Math.abs( ( loop[ i ][ 0 ] - p[ 0 ] ) * dy - ( loop[ i ][ 1 ] - p[ 1 ] ) * dx ) / length;
			if ( d > off ) {

				off = d;
				worst = i;

			}

		}

		if ( worst >= 0 ) {

			keep[ worst ] = 1;
			stack.push( [ a, worst ], [ worst, b ] );

		}

	}

	return loop.filter( ( _, i ) => keep[ i ] );

}

// Bench risers: equal, no taller than the bench height (1.2 m unless set), and benches 1.5 times
// as wide as a riser unless set.
function benchOf( params ) {

	const max = params.benchHeight > 0 ? params.benchHeight : BENCH_HEIGHT;
	const steps = Math.max( 1, Math.ceil( params.depth / max - 1e-9 ) );
	const rise = params.depth / steps;
	return { steps, rise, width: params.benchWidth > 0 ? params.benchWidth : BENCH_RATIO * rise };

}

// The two sides at either end of a side's top edge: for a v side (front, back) the left and the
// right, for a u side the back and the front.
function neighbours( sides, side ) {

	return side.axis === 0 ? [ sides[ 3 ], sides[ 1 ] ] : [ sides[ 2 ], sides[ 0 ] ];

}

// How far in from its top edge a side's face is, at z below the rim (sharp steps, no easing).
export function runAt( side, z ) {

	if ( side.profile === 'slope' ) return side.slope * z;
	if ( side.profile === 'bench' ) return side.benchWidth * Math.min( side.steps - 1, Math.max( 0, Math.floor( z / side.rise + 1e-9 ) ) );
	if ( side.profile === 'berm' ) return z <= side.bermTop ? 0 : ( z - side.bermTop ) * side.bermSlope;
	return 0;

}

// --- the design surface ----------------------------------------------------------------------------

// Where a point in the scene (x, z) is in a pit's frame ({ east, north, sin, cos }, as rectFrame
// in terrain.js gives): [ u, v ], worked out exactly as insideRect does, so heights match it to the
// bit.
export function toPit( frame, x, z ) {

	const de = - x - frame.east;
	const dn = z - frame.north;
	return [ de * frame.cos - dn * frame.sin, de * frame.sin + dn * frame.cos ];

}

// And back: a point [ u, v ] of the pit as { east, north } metres.
export function pitToEnu( frame, u, v ) {

	return { east: frame.east + u * frame.cos + v * frame.sin, north: frame.north - u * frame.sin + v * frame.cos };

}

// A pit's frame from its state, as rectFrame( east, north, heading ) in terrain.js makes it (the
// same rounding: heading times three.js's DEG2RAD).
export function pitFrame( { east, north, heading } ) {

	const rad = heading * DEG;
	return { east, north, sin: Math.sin( rad ), cos: Math.cos( rad ) };

}

// The depth below the rim the pit is cut to at (u, v), `cap` deep at most (the depth dug so far):
// the shallowest of the four sides' profiles at the point's distance inside each side's top edge.
// A slope's profile is that distance over the slope, rising on past the edge (the face climbs
// where the ground is higher, SLOPE_REACH out at most); a bench's is a staircase; a vertical
// side's is unlimited, the depth there eased across its edge. -Infinity means not cut at all.
// With all four sides alike this is exactly the first excavations' pitSurface (earthworks.js),
// bit for bit: the minimum of four distances is insideRect's, and division by a slope, like the
// easing of the nearest vertical side, keeps their order. Corners come out of the minimum: two
// slopes meet on a straight hip from the floor's corner to the rim's, and a slope runs on up to a
// wall, which stands in its wing.
export function depthAt( geom, u, v, cap ) {

	if ( geom.polygon ) return polygonDepth( geom, u, v, cap );
	let depth = cap;
	let vertical = Infinity;
	const sides = geom.sides;
	for ( let i = 0; i < 4; i ++ ) {

		const side = sides[ i ];
		const e = side.top - side.sign * ( side.axis ? u : v );
		const profile = side.profile;
		if ( profile === 'vertical' ) {

			if ( e < vertical ) vertical = e;

		} else if ( profile === 'slope' ) {

			if ( e < - SLOPE_REACH ) return - Infinity;
			depth = Math.min( depth, e / side.slope );

		} else if ( profile === 'bench' ) {

			if ( e <= - CELL ) return - Infinity;
			depth = Math.min( depth, benchDepth( side, e ) );

		} else {

			// A berm against a wall: sharp, then eased across the wall's line with whatever the other
			// sides leave there, as the finished wall is, so no stage digs deeper than the pit will be
			// where a slope or benches beside it are shallower.
			if ( e < vertical ) vertical = e;
			depth = Math.min( depth, side.bermTop + Math.max( 0, e ) / side.bermSlope );

		}

	}

	if ( vertical === Infinity ) return depth;
	if ( vertical <= - CELL ) return - Infinity;
	// A vertical side eases whatever depth the other sides leave there across its line: the full
	// cap in a pit with only vertical sides, as the first excavations had it, and beside a slope or
	// benches their depth, so the face holds the volume a sharp one would.
	return depth * ease( vertical );

}

// A polygon's depth at (u, v): its profile's, as a rectangle's side has it, at the distance in from
// the top of the cut: the distance in from the points (negative outside), plus the run when they're
// the floor. Inside the points, and square out from an edge, the nearest edge is the rectangle's
// nearest side, so a rectangle drawn by its points digs as the rectangle does there. Round a corner
// the distance is to the corner, so the slope goes round it, as a cone: at an inside corner of the
// top, and at an outside corner of the floor (where a rectangle's slopes meet on a hip). A notch in
// the floor narrower than twice the run is dug as a ridge, and a short edge is just a short edge.
function polygonDepth( geom, u, v, cap ) {

	if ( geom.mixed ) return edgesDepth( geom, u, v, cap );
	return profileDepth( geom.profile, polygonDistance( geom.points, u, v ) + geom.offset, cap );

}

// A pit cut edge by edge, at (u, v): as a rectangle's depthAt, over its edges. The shallowest of the
// sloped and stepped edges' profiles at the distance in from each, eased across the nearest vertical
// edge (a wall, a trench system's panels or a vertical cut). Each profile deepens the further in, so
// with every edge alike this is the profile at the least distance in: a pit cut one way.
const scratch = new Float64Array( 64 );
function edgesDepth( geom, u, v, cap ) {

	const { edges } = geom;
	const inside = insidePolygon( geom.points, u, v );
	const d = edges.length <= scratch.length ? scratch : new Float64Array( edges.length );
	const wing = edgeDistances( edges, geom.points, u, v, d, inside ? 1 : - 1 );
	if ( ! inside ) {

		// The nearest edge's cut, eased across the line of a wall running on into a slope's wing.
		if ( wing <= - CELL ) return - Infinity;
		let k = 0;
		for ( let i = 1; i < edges.length; i ++ ) if ( d[ i ] > d[ k ] ) k = i;
		const depth = profileDepth( edges[ k ], d[ k ], cap );
		return wing === Infinity || depth === - Infinity ? depth : depth * ease( wing );

	}

	let depth = cap;
	let vertical = Infinity;
	for ( let i = 0; i < edges.length; i ++ ) {

		const edge = edges[ i ];
		if ( edge.profile === 'vertical' ) {

			if ( d[ i ] < vertical ) vertical = d[ i ];
			continue;

		}

		const at = profileDepth( edge, d[ i ], cap );
		if ( at === - Infinity ) return - Infinity;
		depth = Math.min( depth, at );

	}

	if ( vertical === Infinity ) return depth;
	if ( vertical <= - CELL ) return - Infinity;
	return depth * ease( vertical );

}

// A polygon's profile's depth e m in from the top of the cut (negative outside it); a trench's
// too (trench-design.js).
export function profileDepth( side, e, cap ) {

	if ( side.profile === 'slope' ) return e < - SLOPE_REACH ? - Infinity : Math.min( cap, e / side.slope );
	if ( e <= - CELL ) return - Infinity;
	if ( side.profile === 'bench' ) return Math.min( cap, benchDepth( side, e ) );
	return cap * ease( e );

}

// How far inside the top edge of the cut (u, v) is, its sign changing right on that edge, where the
// ground is `lift` above the rim: what a map cut along the edge itself is cut by (terrain.js rims).
// Not a distance: it only climbs evenly across the edge. For a slope, the depth below the ground.
export function insideAt( geom, u, v, lift ) {

	const { sides, points } = geom;
	if ( ! geom.polygon ) return Math.min( ...sides.map( side => insideSide( side, side.top - side.sign * ( side.axis ? u : v ), lift ) ) );
	if ( ! geom.mixed ) return insideSide( geom.profile, polygonDistance( points, u, v ) + geom.offset, lift );
	const { edges } = geom;
	const inside = insidePolygon( points, u, v );
	const d = new Float64Array( edges.length );
	const wing = edgeDistances( edges, points, u, v, d, inside ? 1 : - 1 );
	if ( inside ) return Math.min( ...edges.map( ( edge, i ) => insideSide( edge, d[ i ], lift ) ) );
	let k = 0;
	for ( let i = 1; i < edges.length; i ++ ) if ( d[ i ] > d[ k ] ) k = i;
	return Math.min( insideSide( edges[ k ], d[ k ], lift ), 2 * wing );

}

// One side's part of that, e m in from its top; a trench's too.
export function insideSide( side, e, lift ) {

	return side.profile === 'slope' ? e / side.slope + lift : 2 * e;

}

// A staircase of risers `rise` high, the top one on the edge, each `benchWidth` further in, each
// eased across the grid like a vertical side: the same volume as sharp steps.
function benchDepth( side, e ) {

	let steps = 0;
	for ( let k = 0; k < side.steps; k ++ ) {

		const x = e - k * side.benchWidth;
		if ( x <= - CELL ) break;
		steps += ease( x );

	}

	return side.rise * steps;

}

// three.js MathUtils.smoothstep( x, -CELL, CELL ), written out the same way so the numbers match.
export function ease( x ) {

	const min = - CELL;
	const max = CELL;
	if ( x <= min ) return 0;
	if ( x >= max ) return 1;
	x = ( x - min ) / ( max - min );
	return x * x * ( 3 - 2 * x );

}

// What the terrain needs to dig round the pit: half sizes and a margin for rectBounds() in
// terrain.js (symmetric, so the larger of each pair of sides), the same as the first excavations
// gave for theirs.
export function cutBounds( geom ) {

	if ( geom.polygon ) {

		// Round the middle, so as far as the top reaches either way.
		const offset = geom.mixed ? Math.max( ...geom.edges.map( e => e.offset ) ) : geom.offset;
		const sloped = geom.mixed ? geom.edges.some( e => e.profile === 'slope' ) : geom.profile.profile === 'slope';
		return { hw: Math.max( ...geom.points.map( p => Math.abs( p[ 0 ] ) ) ) + offset, hl: Math.max( ...geom.points.map( p => Math.abs( p[ 1 ] ) ) ) + offset, margin: ( sloped ? SLOPE_REACH : 0 ) + CELL };

	}

	const [ front, right, back, left ] = geom.sides;
	const sloped = geom.sides.some( s => s.profile === 'slope' );
	return { hw: Math.max( right.top, left.top ), hl: Math.max( front.top, back.top ), margin: ( sloped ? SLOPE_REACH : 0 ) + CELL };

}

// The top of the cut, the floor and their sizes, in the pit's frame (u from left to right, v from
// back to front). A floor too small for its sides is null, and meets says how far down they meet.
export function outlines( geom ) {

	if ( geom.polygon ) {

		// Polygons ([ [ u, v ], ... ]): the largest pieces, and every loop (topLoops, floorLoops), with
		// the sizes of the boxes round all of them and the areas inside them (holes taken out).
		const size = loops => {

			const b = loopsBounds( loops );
			return { width: b.maxX - b.minX, length: b.maxY - b.minY };

		};
		// With no floor, meets is as deep as the cut goes, at the point furthest in.
		const { top, floor, topLoops, floorLoops } = geom;
		return {
			top,
			topSize: size( topLoops ),
			topLoops,
			topArea: loopsArea( topLoops ),
			floor,
			floorSize: floor ? size( floorLoops ) : null,
			floorLoops,
			floorArea: loopsArea( floorLoops ),
			meets: floor ? null : geom.mixed ? deepestCut( geom ) : profileDepth( geom.profile, maxInside( geom.points ) + geom.offset, geom.depth ),
		};

	}

	const [ front, right, back, left ] = geom.sides;
	const top = { u0: - left.top, u1: right.top, v0: - back.top, v1: front.top };
	const floorAt = cross( geom, geom.depth );
	const floor = floorAt.width > 1e-9 && floorAt.length > 1e-9 ? { u0: - left.toe, u1: right.toe, v0: - back.toe, v1: front.toe } : null;
	return {
		top,
		topSize: { width: top.u1 - top.u0, length: top.v1 - top.v0 },
		floor,
		floorSize: floor ? { width: floorAt.width, length: floorAt.length } : null,
		meets: floor ? null : meetDepth( geom ),
	};

}

// A polygon pit's top of the cut or floor ('top' or 'floor') in words, for the readouts and the
// section card: its area (holes taken out), how far round it is (every loop), and the points: how
// many, on the outline they draw, or how far the other is out or in from them (its run). A floor the
// sides meet above: "none: the sides meet 2.0 m down". In pieces, how many.
export function outlineText( geom, which ) {

	const shape = outlines( geom );
	if ( which === 'floor' && ! shape.floor ) return `none: the sides meet ${ ( Math.round( shape.meets * 1e6 ) / 1e6 ).toFixed( 1 ) } m down`;
	// The outline the points draw is theirs exactly; the other is traced (outlines).
	const drawn = ( geom.outline === 'floor' ) === ( which === 'floor' );
	const loops = drawn ? [ geom.points ] : which === 'floor' ? shape.floorLoops : shape.topLoops;
	const area = drawn ? polygonArea( geom.points ) : which === 'floor' ? shape.floorArea : shape.topArea;
	const length = loops.reduce( ( sum, loop ) => sum + perimeter( loop ), 0 );
	const pieces = drawn ? 1 : loops.filter( loop => winding( loop ) > 0 ).length;
	const points = drawn ? `${ geom.points.length } points` : geom.mixed ? `traced ${ which === 'floor' ? 'in' : 'out' } from the points edge by edge` : `${ geom.profile.run.toFixed( 1 ) } m ${ which === 'floor' ? 'in' : 'out' } from the points`;
	return `${ area >= 100 ? Math.round( area ).toLocaleString( 'en-CA' ) : area.toFixed( 1 ) } m², ${ length.toFixed( 1 ) } m round, ${ points }${ pieces > 1 ? `, in ${ pieces } pieces` : '' }`;

}

// The pit's cross-section at z below the rim: a rectangle, each side in from its top edge by its
// run at that depth.
export function cross( geom, z ) {

	// A polygon's: where the cut is the run at that depth in from the top (levelLoop), or null below
	// where the sides meet.
	if ( geom.polygon ) return levelLoop( geom.points, geom.offset, runAt( geom.profile, z ) );
	const [ front, right, back, left ] = geom.sides;
	return {
		width: Math.max( 0, right.top + left.top - runAt( right, z ) - runAt( left, z ) ),
		length: Math.max( 0, front.top + back.top - runAt( front, z ) - runAt( back, z ) ),
	};

}

function meetDepth( geom ) {

	let lo = 0;
	let hi = geom.depth;
	for ( let i = 0; i < 50; i ++ ) {

		const mid = ( lo + hi ) / 2;
		const c = cross( geom, mid );
		if ( c.width > 1e-9 && c.length > 1e-9 ) lo = mid;
		else hi = mid;

	}

	return lo;

}

// The volume cut from flat ground, m³: the cross-section integrated down to `depth` (the floor, or
// a stage's dig), exactly, piece by piece between the bench levels, where each side's run is
// linear in z.
export function cutVolume( geom, depth = geom.depth ) {

	if ( geom.polygon ) return polygonVolume( geom, depth );
	const [ front, right, back, left ] = geom.sides;
	const breaks = new Set( [ 0, depth ] );
	for ( const side of geom.sides ) {

		if ( side.profile === 'bench' ) for ( let k = 1; k < side.steps; k ++ ) if ( k * side.rise < depth ) breaks.add( k * side.rise );
		if ( side.profile === 'berm' && side.bermTop < depth ) breaks.add( side.bermTop );

	}

	const levels = [ ...breaks ].sort( ( a, b ) => a - b );
	let volume = 0;
	for ( let i = 0; i < levels.length - 1; i ++ ) {

		const a = levels[ i ];
		const b = levels[ i + 1 ];
		if ( b - a < 1e-12 ) continue;
		const width = linear( [ right, left ], right.top + left.top, a, b );
		const length = linear( [ front, back ], front.top + back.top, a, b );
		volume += productIntegral( width, length, a, b );

	}

	return volume;

}

// The distance in from a polygon pit's top of the cut (polygonDistance plus its offset) at the
// middle of every cell of a grid over it, about 250 cells across and no finer than 2 cm: { cell,
// values }. Worked out once for each geometry.
const fields = new WeakMap();
function fieldOf( geom ) {

	if ( fields.has( geom ) ) return fields.get( geom );
	const box = polygonBounds( geom.points );
	const pad = geom.offset + CELL;
	const cell = Math.max( 0.02, ( Math.max( box.maxX - box.minX, box.maxY - box.minY ) + 2 * pad ) / 250 );
	const values = [];
	for ( let u = box.minX - pad + cell / 2; u < box.maxX + pad; u += cell ) for ( let v = box.minY - pad + cell / 2; v < box.maxY + pad; v += cell ) values.push( quickDistance( geom.points, u, v ) + geom.offset );
	const field = { cell, values: Float64Array.from( values ) };
	fields.set( geom, field );
	return field;

}

// polygonDistance, to a rounding, with one square root: for the grids.
function quickDistance( points, x, y ) {

	let best = Infinity;
	let inside = false;
	for ( let i = 0, n = points.length, j = n - 1; i < n; j = i ++ ) {

		const ax = points[ j ][ 0 ], ay = points[ j ][ 1 ], bx = points[ i ][ 0 ], by = points[ i ][ 1 ];
		const dx = bx - ax, dy = by - ay;
		const square = dx * dx + dy * dy;
		const t = square > 0 ? Math.min( 1, Math.max( 0, ( ( x - ax ) * dx + ( y - ay ) * dy ) / square ) ) : 0;
		const px = x - ax - dx * t, py = y - ay - dy * t;
		const d = px * px + py * py;
		if ( d < best ) best = d;
		if ( ( by > y ) !== ( ay > y ) && x < ( ax - bx ) * ( y - by ) / ( ay - by ) + bx ) inside = ! inside;

	}

	return inside ? Math.sqrt( best ) : - Math.sqrt( best );

}

// A polygon's volume cut from flat ground down to `depth`, summed over the field's cells, with
// sharp steps and edges as a rectangle's cutVolume has them (runAt): e in from the top, a slope is
// e / slope deep, benches a riser for each bench width in and one at the edge, a vertical side the
// whole depth. A step in a cell counts for the part of the cell past it (the distance grows a metre
// a metre), so the steps' volumes don't hang on where the grid falls.
function polygonVolume( geom, depth ) {

	if ( geom.mixed ) return edgesVolume( geom, depth );
	const { cell, values } = fieldOf( geom );
	const side = geom.profile;
	const past = x => Math.min( 1, Math.max( 0, x / cell + 0.5 ) );
	let sum = 0;
	for ( const e of values ) {

		if ( e <= - cell ) continue;
		if ( side.profile === 'slope' ) sum += Math.max( 0, Math.min( depth, e / side.slope ) );
		else if ( side.profile === 'bench' ) for ( let k = 0; k < side.steps; k ++ ) sum += Math.min( side.rise, Math.max( 0, depth - k * side.rise ) ) * past( e - k * side.benchWidth );
		else sum += depth * past( e );

	}

	return sum * cell * cell;

}

// The same for a pit cut edge by edge: each cell the shallowest of its sloped and stepped edges' sharp
// depths there, times the part of it inside the nearest vertical edge.
function edgesVolume( geom, depth ) {

	const { cell, cells, inside, wings } = edgeField( geom );
	const { edges } = geom;
	const past = x => Math.min( 1, Math.max( 0, x / cell + 0.5 ) );
	const sharp = ( side, e ) => {

		if ( side.profile === 'slope' ) return Math.max( 0, Math.min( depth, e / side.slope ) );
		if ( side.profile === 'vertical' ) return depth;
		let steps = 0;
		for ( let k = 0; k < side.steps; k ++ ) steps += Math.min( side.rise, Math.max( 0, depth - k * side.rise ) ) * past( e - k * side.benchWidth );
		return steps;

	};
	const n = edges.length;
	let sum = 0;
	for ( let c = 0, cellIndex = 0; c < cells.length; c += n, cellIndex ++ ) {

		if ( ! inside[ cellIndex ] ) {

			// The nearest edge's.
			let k = 0;
			for ( let i = 1; i < n; i ++ ) if ( cells[ c + i ] > cells[ c + k ] ) k = i;
			const e = cells[ c + k ];
			const wing = wings[ cellIndex ];
			if ( e > - cell && wing > - cell ) sum += sharp( edges[ k ], e ) * ( edges[ k ].profile === 'vertical' ? past( e ) : 1 ) * ( wing === Infinity ? 1 : past( wing ) );
			continue;

		}

		let most = depth;
		let vertical = Infinity;
		for ( let i = 0; i < n; i ++ ) {

			const e = cells[ c + i ];
			if ( edges[ i ].profile === 'vertical' ) vertical = Math.min( vertical, e );
			else most = Math.min( most, sharp( edges[ i ], e ) );

		}

		sum += most * ( vertical === Infinity ? 1 : past( vertical ) );

	}

	return sum * cell * cell;

}

// How far in each cell's middle is from each edge of a pit cut edge by edge (edgeDistances), on a
// grid as fieldOf's: { cell, cells } with the edges' distances one after the other for each cell.
const edgeFields = new WeakMap();
function edgeField( geom ) {

	if ( edgeFields.has( geom ) ) return edgeFields.get( geom );
	const { edges, points } = geom;
	const box = polygonBounds( points );
	const pad = Math.max( ...edges.map( e => e.offset ) ) + CELL;
	const cell = Math.max( 0.02, ( Math.max( box.maxX - box.minX, box.maxY - box.minY ) + 2 * pad ) / 250 );
	const list = [];
	const inside = [];
	const wings = [];
	const d = new Float64Array( edges.length );
	for ( let u = box.minX - pad + cell / 2; u < box.maxX + pad; u += cell ) for ( let v = box.minY - pad + cell / 2; v < box.maxY + pad; v += cell ) {

		const within = insidePolygon( points, u, v );
		inside.push( within ? 1 : 0 );
		wings.push( edgeDistances( edges, points, u, v, d, within ? 1 : - 1 ) );
		list.push( ...d );

	}

	const field = { cell, cells: Float64Array.from( list ), inside: Uint8Array.from( inside ), wings: Float64Array.from( wings ) };
	edgeFields.set( geom, field );
	return field;

}

// How deep a pit cut edge by edge goes where it goes deepest (where its sides meet, when they do
// before the floor), on the grid.
function deepestCut( geom ) {

	const { cell } = edgeField( geom );
	const box = polygonBounds( geom.points );
	let most = 0;
	for ( let u = box.minX + cell / 2; u < box.maxX; u += cell ) for ( let v = box.minY + cell / 2; v < box.maxY; v += cell ) most = Math.max( most, edgesDepth( geom, u, v, geom.depth ) );
	return most;

}

// The length of a polygon pit's outline where the cut is `run` in from the top, from the field:
// the cells within half a cell of it, times a cell (the distance grows a metre a metre).
function levelLength( geom, run ) {

	const { cell, values } = fieldOf( geom );
	let count = 0;
	for ( const e of values ) if ( Math.abs( e - run ) < cell / 2 ) count ++;
	return count * cell;

}

// The size across between two sides, as top - k z over the piece a..b: [ value at 0, k ].
function linear( pair, top, a, b ) {

	const mid = ( a + b ) / 2;
	let at0 = top;
	let k = 0;
	for ( const side of pair ) {

		if ( side.profile === 'slope' ) k += side.slope;
		else if ( side.profile === 'berm' && mid > side.bermTop ) {

			k += side.bermSlope;
			at0 += side.bermTop * side.bermSlope;

		} else at0 -= runAt( side, mid );

	}

	return [ at0, k ];

}

// The integral from a to b of max( 0, p0 - p1 z ) * max( 0, q0 - q1 z ).
function productIntegral( [ p0, p1 ], [ q0, q1 ], a, b ) {

	let end = b;
	for ( const [ c0, c1 ] of [ [ p0, p1 ], [ q0, q1 ] ] ) {

		if ( c1 > 0 ) end = Math.min( end, c0 / c1 );
		else if ( c0 <= 0 ) return 0;

	}

	if ( end <= a ) return 0;
	const f = z => p0 * q0 * z - ( p0 * q1 + p1 * q0 ) * z * z / 2 + p1 * q1 * z * z * z / 3;
	return f( end ) - f( a );

}

// The area of wall a side's support holds, m²: along its top edge, less the runs of the sides
// either side at each depth (a wall between two slopes stands in the slopes' wings).
export function exposedArea( geom, side, depth = geom.depth ) {

	// An edge of a shaped pit: along its line, between where the faces of the edges either side of it
	// come down to each depth (a wall stands in the wings of slopes beside it, as a rectangle's does).
	if ( geom.polygon && side?.dir ) {

		const n = 48;
		const h = depth / n;
		let area = 0;
		for ( let k = 0; k < n; k ++ ) {

			const ends = edgeExtent( geom, side, 0, ( k + 0.5 ) * h );
			if ( ends ) area += ( ends[ 1 ] - ends[ 0 ] ) * h;

		}

		return area;

	}

	// A polygon has no walls: the face all the way round, seen square on, its perimeter at each
	// depth summed down (`side` isn't used).
	if ( geom.polygon ) {

		// Slices, split at the bench levels, each at its middle.
		const side = geom.profile;
		const breaks = new Set( [ 0, depth ] );
		if ( side.profile === 'bench' ) for ( let k = 1; k < side.steps; k ++ ) if ( k * side.rise < depth ) breaks.add( k * side.rise );
		const levels = [ ...breaks ].sort( ( a, b ) => a - b );
		let area = 0;
		for ( let i = 0; i < levels.length - 1; i ++ ) {

			const n = Math.max( 1, Math.ceil( 48 * ( levels[ i + 1 ] - levels[ i ] ) / depth ) );
			const h = ( levels[ i + 1 ] - levels[ i ] ) / n;
			for ( let k = 0; k < n; k ++ ) area += levelLength( geom, runAt( side, levels[ i ] + ( k + 0.5 ) * h ) ) * h;

		}

		return area;

	}
	const [ a, b ] = neighbours( geom.sides, side );
	const breaks = new Set( [ 0, depth ] );
	for ( const s of [ a, b ] ) if ( s.profile === 'bench' ) for ( let k = 1; k < s.steps; k ++ ) if ( k * s.rise < depth ) breaks.add( k * s.rise );
	const levels = [ ...breaks ].sort( ( x, y ) => x - y );
	let area = 0;
	for ( let i = 0; i < levels.length - 1; i ++ ) area += productIntegral( linear( [ a, b ], side.length, levels[ i ], levels[ i + 1 ] ), [ 1, 0 ], levels[ i ], levels[ i + 1 ] );
	return area;

}

// The pit's depth along a line through it, for the section view: across (along u, at v = at) or
// along (along v, at u = at), every `step` metres from one top edge (and 3 m past it) to the
// other. [ { s, depth } ], s from the centre; depth is null where it isn't cut.
export function profileAlong( geom, { along = false, at = 0, step = CELL / 2, cap = geom.depth } = {} ) {

	if ( geom.polygon ) {

		// From one side of the box round the top to the other, 3 m past each.
		const box = polygonBounds( geom.top ?? geom.points );
		const [ from, to ] = along ? [ box.minY - SLOPE_REACH, box.maxY + SLOPE_REACH ] : [ box.minX - SLOPE_REACH, box.maxX + SLOPE_REACH ];
		const points = [];
		for ( let s = from; s <= to + 1e-9; s += step ) {

			const d = along ? depthAt( geom, at, s, cap ) : depthAt( geom, s, at, cap );
			points.push( { s, depth: d === - Infinity ? null : d } );

		}

		return points;

	}

	const [ front, right, back, left ] = geom.sides;
	const [ from, to ] = along ? [ - back.top - SLOPE_REACH, front.top + SLOPE_REACH ] : [ - left.top - SLOPE_REACH, right.top + SLOPE_REACH ];
	const points = [];
	for ( let s = from; s <= to + 1e-9; s += step ) {

		const d = along ? depthAt( geom, at, s, cap ) : depthAt( geom, s, at, cap );
		points.push( { s, depth: d === - Infinity ? null : d } );

	}

	return points;

}

// --- a shaped pit's edges ---------------------------------------------------------------------------

// The edges before and after edge i, going round.
function edgeNeighbours( geom, edge ) {

	const n = geom.edges.length;
	return [ geom.edges[ ( edge.n - 2 + n ) % n ], geom.edges[ edge.n % n ] ];

}

// Where the line `d` in from an edge meets the line `e` in from another, as t along the first from
// its end a; null where they're parallel.
function meetAlong( edge, d, other, e ) {

	const cross = edge.dir[ 0 ] * other.dir[ 1 ] - edge.dir[ 1 ] * other.dir[ 0 ];
	if ( Math.abs( cross ) < 1e-9 ) return null;
	const px = edge.a[ 0 ] + edge.inward[ 0 ] * d, py = edge.a[ 1 ] + edge.inward[ 1 ] * d;
	const qx = other.a[ 0 ] + other.inward[ 0 ] * e, qy = other.a[ 1 ] + other.inward[ 1 ] * e;
	return ( ( qx - px ) * other.dir[ 1 ] - ( qy - py ) * other.dir[ 0 ] ) / cross;

}

// The stretch of the line `d` in from an edge, at z below the rim, between the edges either side of
// it: where it meets their faces at that depth (a slope's or benches' come in as they go down), or,
// for a wall beside it, the line wallLine( wall ) in from that wall. [ t0, t1 ] along the edge from
// its end a, or null where nothing's left.
function edgeExtent( geom, edge, d, z, wallLine = null ) {

	const [ before, after ] = edgeNeighbours( geom, edge );
	const line = other => other.method === 'wall' && wallLine ? wallLine( other ) : runAt( other, z ) - other.offset;
	const t0 = meetAlong( edge, d, before, line( before ) ) ?? 0;
	const t1 = meetAlong( edge, d, after, line( after ) ) ?? edge.length;
	return t1 - t0 > 1e-9 ? [ t0, t1 ] : null;

}

// A point t along an edge from its end a, d in from its line, at z below the rim, in the shoring
// frame [ x, y, z ] (x = u, z = -v).
function onEdge( edge, t, d, z ) {

	return [ edge.a[ 0 ] + edge.dir[ 0 ] * t + edge.inward[ 0 ] * d, - z, - ( edge.a[ 1 ] + edge.dir[ 1 ] * t + edge.inward[ 1 ] * d ) ];

}

// --- support levels and members --------------------------------------------------------------------

// The support levels and what's in them, for normalised params and their geometry. Returns
//   { walls: side numbers with walls, type (the bracing in use: 'none', 'struts', 'rakers',
//     'tiebacks', 'classic', or 'trench' for a trench system, which brings its own),
//     sideTypes: { [n]: 'none' | 'waler' | 'struts' | 'rakers' | 'tiebacks' } for walled sides,
//     levels: depths below the rim, suggested: whether they were, dropped: typed ones below the floor,
//     toe: embedment below the floor, pileLength: { [system]: m },
//     members: [ { type, side, level, a: [ x, y, z ], b: [ x, y, z ], length, ... } ] in the
//       shoring frame: 'waler' (along its middle), 'strut', 'corner', 'kingpost', 'raker' (waler
//       face to the floor), 'kicker' (a: the middle of its base, size), 'tieback' (head to the
//       end, with free and bond lengths and bondStart),
//     struts: { across (the side pair they span: [ n, n ]), span, positions } or null,
//     anchors: { [n]: { reach, behind (the same: how far the furthest tendon's end is behind the
//       outline, on plan), rows: [ { z, angle, free, bond, reach, bondCentre, count } ] } },
//     rakers: { [n]: { reach, rows: [ { z, angle, reach, count } ] } },
//     waler: { size: 'W360' | 'W610', depth } (the walers drawn),
//     fallback: { [n]: 'struts' | 'rakers' } (sides listed with no room for tiebacks) }
export function bracingPlan( params, geom = excavationGeometry( params ) ) {

	// A shaped pit cut one way all round: nothing to brace.
	if ( geom.polygon && ! geom.edges ) return { walls: [], type: 'none', sideTypes: {}, levels: [], suggested: false, dropped: [], toe: 0, pileLength: {}, members: [], struts: null, anchors: {}, rakers: {}, waler: walerOf( 'W360' ), fallback: {} };
	if ( geom.polygon ) return polygonBracingPlan( params, geom );
	const D = geom.depth;
	const walls = geom.sides.filter( s => s.method === 'wall' );
	const plan = { walls: walls.map( s => s.n ), type: 'none', sideTypes: {}, levels: [], suggested: false, dropped: [], toe: 0, pileLength: {}, members: [], struts: null, anchors: {}, rakers: {}, waler: walerOf( 'W360' ), fallback: {} };
	if ( geom.trench ) plan.type = 'trench';
	if ( walls.length === 0 ) return plan;

	const legacy = params.method === 'shore' && ( geom.system === 'sheet-piles' || geom.system === 'soldier-piles' );
	const asked = params.bracing === 'classic' && ! legacy ? 'auto' : params.bracing;
	let type = asked;
	// The pair struts span: the long walls when all four are walls, else the one pair there is.
	const pairs = [ [ 1, 3 ], [ 2, 4 ] ].filter( ( [ a, b ] ) => geom.sides[ a - 1 ].method === 'wall' && geom.sides[ b - 1 ].method === 'wall' );
	const strutPair = pairs.length === 2 ? ( geom.sides[ 0 ].length >= geom.sides[ 1 ].length ? pairs[ 0 ] : pairs[ 1 ] ) : pairs[ 0 ] ?? null;
	// The span between the walers struts would have.
	const strutWaler = walerOf( walerFor( supportSpacing( params, 'struts' ) ) );
	const span = strutPair ? spanBetween( geom, strutPair, strutWaler.depth ) : Infinity;
	// Walls closer than two walers and a little room apart: the struts bear on the walls' faces,
	// with no walers on those two walls.
	const clear = strutPair ? clearBetween( geom, strutPair ) : Infinity;
	const direct = clear < 2 * strutWaler.depth + NARROW_ROOM;
	// Suggested: cantilevers to 4 m, then struts across a pit narrow enough, tiebacks round a wider one.
	if ( type === 'auto' ) type = D <= BRACE_DEPTH ? 'none' : strutPair && span <= STRUT_PIT_SPAN ? 'struts' : 'tiebacks';
	plan.type = type;

	if ( type === 'classic' ) return classicPlan( params, geom, plan );

	for ( const side of walls ) {

		// A wall with none opposite takes rakers (tiebacks, suggested), unless it's an end between the
		// two strutted walls, held by the corner braces and walers.
		const [ a, b ] = neighbours( geom.sides, side );
		const strutted = strutPair && ( strutPair.includes( side.n ) || ( strutPair.includes( a.n ) && strutPair.includes( b.n ) ) );
		plan.sideTypes[ side.n ] = type === 'struts' && ! strutted ? ( asked === 'auto' ? 'tiebacks' : 'rakers' ) : type;

	}

	// Sides with no room behind them for tiebacks: struts across to the wall opposite where the pit's
	// narrow enough there (and that wall's strutted too), else rakers.
	const none = noTiebacksOf( params, walls.map( s => s.n ) );
	const tied = walls.filter( side => plan.sideTypes[ side.n ] === 'tiebacks' );
	for ( const side of tied ) {

		if ( ! none.has( side.n ) ) continue;
		const across = strutPair?.includes( side.n ) && span <= STRUT_PIT_SPAN;
		plan.fallback[ side.n ] = across ? 'struts' : 'rakers';
		if ( across ) for ( const n of strutPair ) plan.sideTypes[ n ] = 'struts';
		else plan.sideTypes[ side.n ] = 'rakers';

	}

	if ( type !== 'none' ) plan.levels = levelsFor( params, D, plan );
	const braced = plan.levels.length > 0;
	plan.toe = params.toe > 0 ? params.toe : Math.max( MIN_TOE, D * ( braced ? TOE_BRACED : TOE_CANTILEVER ) );
	for ( const side of walls ) plan.pileLength[ side.system ] = pileLength( SYSTEMS[ side.system ].stickUp, D, plan.toe );
	if ( ! braced ) {

		for ( const side of walls ) plan.sideTypes[ side.n ] = 'none';
		return plan;

	}

	const anyStruts = walls.some( s => plan.sideTypes[ s.n ] === 'struts' );
	plan.waler = planWaler( params, Object.values( plan.sideTypes ) );
	const strutDirect = side => direct && anyStruts && strutPair.includes( side.n ) && plan.sideTypes[ side.n ] === 'struts';
	plan.levels.forEach( ( z, level ) => {

		for ( const side of walls ) {

			if ( strutDirect( side ) ) continue;
			const extent = walerExtent( geom, side, z );
			if ( extent ) plan.members.push( walerMember( geom, side, level, z, extent, plan.waler.depth ) );

		}

	} );

	if ( anyStruts && strutPair ) addStruts( geom, plan, strutPair, direct ? clear : spanBetween( geom, strutPair, plan.waler.depth ), direct, supportSpacing( params, 'struts' ) );
	for ( const side of walls ) {

		if ( plan.sideTypes[ side.n ] === 'rakers' ) addRakers( params, geom, plan, side );
		if ( plan.sideTypes[ side.n ] === 'tiebacks' ) addTiebacks( params, geom, plan, side );

	}

	return plan;

}

// --- a shaped pit's shoring -------------------------------------------------------------------------

// The shoring plan of a pit drawn by its points, shored or cut edge by edge: bracingPlan's, with
// `walls` and the members' `side` the edge numbers (E1 is 1), plus
//   corners: [ { n (the point, 1-based), at: [ u, v ], angle (inside, degrees), system, kind:
//     'corner-pile' (sheet piles; standard or fabricated), 'corner-soldier', 'corner-bored',
//     'corner-post' (slide rail; standard or adjustable), 'line-post' or 'junction' (two systems) } ],
//   slideRail: { edges: [ { n, bays, posts (t along the edge of the posts in it) } ], stack } or null,
//   boxes: [ { edges: [ i, j ], t0, t1 (along edge i), width, lengths (ft), stack } ],
//   issues: flags where a system can't follow the shape, as excavationFlags gives them.
// Walls line their edges whatever the shape. Walers follow each wall at every level, mitred where two
// walls meet (their ends meet on the corner's bisector) and cut square where a slope or benches beside
// come down; struts go across between walls that face each other, corner braces across corners under
// 150 degrees, rakers on the rest. Suggested, struts go only across walls 12 m apart or less, and
// tiebacks hold the rest. A shape with an inside (reflex) corner is tied back, or not braced here:
// walers and struts round an inside corner push the corner off the wall, which an engineer designs
// for; tiebacks hold each wall on its own, less those that would cross behind the corner.
function polygonBracingPlan( params, geom ) {

	const D = geom.depth;
	const edges = geom.edges;
	const walls = edges.filter( e => e.method === 'wall' );
	const plan = { walls: walls.map( e => e.n ), type: geom.trench ? 'trench' : 'none', sideTypes: {}, levels: [], suggested: false, dropped: [], toe: 0, pileLength: {}, members: [], struts: null, anchors: {}, rakers: {}, corners: [], slideRail: null, boxes: [], issues: [], waler: walerOf( 'W360' ), fallback: {} };
	const issue = ( id, level, text, source = 'tool default' ) => plan.issues.push( { id, level, text, source } );
	trenchEdges( geom, plan, issue );
	wallCorners( geom, plan, issue );
	// Walls too short to drive: under two sheets, or a soldier pile bay.
	const short = walls.filter( e => e.length < ( e.system === 'sheet-piles' ? SHEET_MIN : e.system === 'soldier-piles' ? SOLDIER_MIN : 0 ) );
	if ( short.length ) issue( 'edge-too-short', 'warn', `${ edgesText( short ) } shorter than two sheets (${ SHEET_MIN } m) or a soldier pile bay (${ SOLDIER_MIN } m): the wall is drawn, but carry the walls either side through, or take the point out.` );

	if ( walls.length === 0 ) return plan;

	const convex = edges.every( e => e.angleA <= 180 + 1e-6 );
	const asked = params.bracing === 'classic' ? 'auto' : params.bracing;
	let type = asked;
	// Corner braces where two walls meet at under 150 degrees, in a pit at least 6 m across.
	const across = 2 * maxInside( geom.points );
	const braceAt = new Map();
	if ( convex && across >= CORNER_WIDTH ) {

		for ( const corner of plan.corners ) {

			const [ p, q ] = [ edges[ ( corner.n - 2 + edges.length ) % edges.length ], edges[ corner.n - 1 ] ];
			if ( corner.angle < BRACE_CORNER && corner.angle >= SHARPEST_CORNER ) braceAt.set( corner.n, Math.min( CORNER_LEG, Math.min( p.length, q.length ) / 4 ) );

		}

	}

	// Struts across up to 12 m suggested, 20 m asked for, between the walers they'd have.
	const strutWaler = walerOf( walerFor( supportSpacing( params, 'struts' ) ) ).depth;
	let pairs = convex ? strutPairs( geom, walls, braceAt, supportSpacing( params, 'struts' ), asked === 'auto' ? STRUT_PIT_SPAN : MAX_STRUT, strutWaler ) : [];
	if ( type === 'auto' ) type = D <= BRACE_DEPTH ? 'none' : pairs.length ? 'struts' : 'tiebacks';
	if ( type !== 'none' && type !== 'tiebacks' && ! convex ) {

		// Braced round an inside corner: left to the engineer.
		plan.type = 'design';
		plan.toe = params.toe > 0 ? params.toe : Math.max( MIN_TOE, D * TOE_BRACED );
		for ( const edge of walls ) {

			plan.sideTypes[ edge.n ] = 'design';
			plan.pileLength[ edge.system ] = pileLength( SYSTEMS[ edge.system ].stickUp, D, plan.toe );

		}

		const inside = edges.filter( e => e.angleA > 180 + 1e-6 ).map( e => e.n );
		issue( 'needs-bracing-design', 'warn', `Over 4 m deep with ${ inside.length > 1 ? 'inside corners' : 'an inside corner' } (point${ inside.length > 1 ? 's' : '' } ${ listOf( inside ) }): walers, struts or rakers for this shape need an engineer's bracing design; none are drawn.` );
		return plan;

	}

	plan.type = type;
	// Edges with no room behind them for tiebacks: struts across where they're one of a pair within
	// 12 m (the pairs worked out again to that span), else rakers.
	const none = noTiebacksOf( params, walls.map( e => e.n ) );
	if ( type === 'tiebacks' ) pairs = none.size && convex ? strutPairs( geom, walls, braceAt, supportSpacing( params, 'struts' ), STRUT_PIT_SPAN, strutWaler ).filter( pair => pair.edges.some( n => none.has( n ) ) ) : [];
	const strutted = new Set( pairs.flatMap( p => p.edges ) );
	for ( const edge of walls ) {

		// A wall with none opposite takes rakers (tiebacks, suggested), unless both its neighbours are
		// strutted and corner braces hold its ends.
		const [ before, after ] = edgeNeighbours( geom, edge );
		const held = strutted.has( before.n ) && strutted.has( after.n ) && braceAt.has( edge.n ) && braceAt.has( after.n );
		let side = type === 'struts' && ! strutted.has( edge.n ) && ! held ? ( asked === 'auto' ? 'tiebacks' : 'rakers' ) : type;
		if ( type === 'tiebacks' && strutted.has( edge.n ) ) side = 'struts';
		if ( side === 'tiebacks' && none.has( edge.n ) ) side = 'rakers';
		if ( type === 'tiebacks' && none.has( edge.n ) ) plan.fallback[ edge.n ] = side;
		plan.sideTypes[ edge.n ] = side;

	}

	if ( type !== 'none' ) plan.levels = levelsFor( params, D, plan );
	const braced = plan.levels.length > 0;
	plan.toe = params.toe > 0 ? params.toe : Math.max( MIN_TOE, D * ( braced ? TOE_BRACED : TOE_CANTILEVER ) );
	for ( const edge of walls ) plan.pileLength[ edge.system ] = pileLength( SYSTEMS[ edge.system ].stickUp, D, plan.toe );
	if ( ! braced ) {

		for ( const edge of walls ) plan.sideTypes[ edge.n ] = 'none';
		return plan;

	}

	// Walers: along the middle of the waler, mitred to the next wall's at a corner. Their length is the
	// long point's, along the wall's face, as a mitred waler is cut and ordered.
	plan.waler = planWaler( params, Object.values( plan.sideTypes ) );
	const waler = plan.waler.depth;
	const middle = edge => SYSTEMS[ edge.system ].inner + waler / 2;
	const inner = edge => SYSTEMS[ edge.system ].inner;
	plan.levels.forEach( ( z, level ) => {

		for ( const edge of walls ) {

			const centre = edgeExtent( geom, edge, middle( edge ), z, middle );
			if ( ! centre || centre[ 1 ] - centre[ 0 ] <= 0.5 ) continue;
			const face = edgeExtent( geom, edge, inner( edge ), z, inner ) ?? centre;
			const [ before, after ] = edgeNeighbours( geom, edge );
			const t0 = before.method === 'wall' ? face[ 0 ] : centre[ 0 ];
			const t1 = after.method === 'wall' ? face[ 1 ] : centre[ 1 ];
			plan.members.push( member( 'waler', edge.n, level, onEdge( edge, centre[ 0 ], middle( edge ), z ), onEdge( edge, centre[ 1 ], middle( edge ), z ), { length: t1 - t0, mitre: [ before.method === 'wall' ? edge.angleA : 180, after.method === 'wall' ? edge.angleB : 180 ] } ) );

		}

	} );

	// Corner braces in strutted pits and round rakers; tied-back walls are tied at the corners by
	// their walers.
	const anyStruts = walls.some( e => plan.sideTypes[ e.n ] === 'struts' );
	if ( type === 'struts' || type === 'rakers' || anyStruts ) addEdgeBraces( geom, plan, braceAt );
	if ( pairs.length && anyStruts ) addEdgeStruts( geom, plan, pairs );
	for ( const edge of walls ) {

		if ( plan.sideTypes[ edge.n ] === 'rakers' ) addEdgeRakers( params, geom, plan, edge, braceAt );
		if ( plan.sideTypes[ edge.n ] === 'tiebacks' ) addEdgeTiebacks( params, geom, plan, edge );

	}

	if ( ! convex ) insideCornerTiebacks( geom, plan, issue );

	// Walls with no room for rakers are left to an engineer's bracing design, and the plan says so
	// when no wall has rakers left: the walers and corner braces drawn don't hold them alone.
	for ( const n of plan.crowded ?? [] ) plan.sideTypes[ n ] = 'design';
	if ( plan.crowded && plan.type === 'rakers' && ! walls.some( e => plan.sideTypes[ e.n ] === 'rakers' ) ) plan.type = 'design';
	if ( plan.crowded ) issue( 'raker-room', 'warn', `No room on the floor for rakers off ${ listOf( plan.crowded.map( n => `E${ n }` ) ) }: they'd meet the rakers off the walls beside ${ plan.crowded.length > 1 ? 'them' : 'it' }. None are drawn there, so only the walers and corner braces hold ${ plan.crowded.length > 1 ? 'those walls' : 'that wall' }: struts, the walers as a ring in compression, or tiebacks, to an engineer's design.` );
	// Rakers off walls facing each other across a small pit meet on its floor: their kicker blocks
	// overlap. Drawn as planned, and said plainly.
	const kickers = plan.members.filter( m => m.type === 'kicker' );
	const clash = new Set();
	const reach = Math.hypot( KICKER.along, KICKER.across ) / 2;
	for ( let i = 0; i < kickers.length; i ++ ) for ( let j = i + 1; j < kickers.length; j ++ ) {

		const [ p, q ] = [ kickers[ i ], kickers[ j ] ];
		if ( p.side !== q.side && Math.hypot( p.a[ 0 ] - q.a[ 0 ], p.a[ 2 ] - q.a[ 2 ] ) < 2 * reach ) [ p.side, q.side ].forEach( n => clash.add( n ) );

	}

	if ( clash.size ) issue( 'raker-clash', 'warn', `Rakers off ${ listOf( [ ...clash ].sort( ( a, b ) => a - b ).map( n => `E${ n }` ) ) } meet on the floor: their kicker blocks overlap. The pit is too tight for rakers all round: struts, the walers as a ring in compression, or tiebacks, to an engineer's design.` );
	// And a king post where a kicker block goes.
	const posts = plan.members.filter( m => m.type === 'kingpost' );
	const onPost = [ ...new Set( kickers.filter( k => posts.some( p => Math.hypot( p.a[ 0 ] - k.a[ 0 ], p.a[ 2 ] - k.a[ 2 ] ) < reach + 0.3 ) ).map( k => k.side ) ) ];
	if ( onPost.length ) issue( 'kicker-post', 'warn', `A kicker block off ${ listOf( onPost.sort( ( a, b ) => a - b ).map( n => `E${ n }` ) ) } lands on a strut's king post: move the rakers along the wall, or the struts, on site.` );
	return plan;

}

// How far a waler's face is in from an edge's line.
function edgeFace( edge, waler = WALER_DEPTH ) {

	return SYSTEMS[ edge.system ].inner + waler;

}

// Tiebacks off the two walls at an inside corner run out into the same ground behind it: those that
// would come within 1.5 m of one off the other wall, on plan, at the same level, are left out, and
// the corner flagged.
function insideCornerTiebacks( geom, plan, issue ) {

	const edges = geom.edges;
	const onPlan = m => [ [ m.a[ 0 ], m.a[ 2 ] ], [ m.b[ 0 ], m.b[ 2 ] ] ];
	const out = new Set();
	for ( const q of edges ) {

		const p = edges[ ( q.n - 2 + edges.length ) % edges.length ];
		if ( q.angleA <= 180 + 1e-6 || plan.sideTypes[ p.n ] !== 'tiebacks' || plan.sideTypes[ q.n ] !== 'tiebacks' ) continue;
		const of = n => plan.members.filter( m => m.type === 'tieback' && m.side === n );
		let left = 0;
		for ( const a of of( p.n ) ) for ( const b of of( q.n ) ) {

			if ( a.level !== b.level || segmentGap( onPlan( a ), onPlan( b ) ) >= INSIDE_CORNER_CLEAR ) continue;
			for ( const m of [ a, b ] ) if ( ! out.has( m ) ) {

				out.add( m );
				left ++;

			}

		}

		if ( left ) issue( 'tieback-inside-corner', 'note', `Tiebacks from E${ p.n } and E${ q.n } would cross in the ground behind the inside corner at point ${ q.n }: ${ left } left out; stagger their levels or splay them (the engineer's call).` );

	}

	if ( out.size === 0 ) return;
	plan.members = plan.members.filter( m => ! out.has( m ) );
	for ( const [ n, anchors ] of Object.entries( plan.anchors ) ) anchors.rows.forEach( ( row, level ) => {

		row.count = plan.members.filter( m => m.type === 'tieback' && m.side === Number( n ) && m.level === level ).length;

	} );

}

// The least distance between two segments [ [ x, y ], [ x, y ] ].
function segmentGap( [ a, b ], [ c, d ] ) {

	if ( segmentsCross( a, b, c, d ) ) return 0;
	const toSegment = ( p, [ q, r ] ) => {

		const [ dx, dy ] = [ r[ 0 ] - q[ 0 ], r[ 1 ] - q[ 1 ] ];
		const t = Math.max( 0, Math.min( 1, ( ( p[ 0 ] - q[ 0 ] ) * dx + ( p[ 1 ] - q[ 1 ] ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
		return Math.hypot( p[ 0 ] - q[ 0 ] - t * dx, p[ 1 ] - q[ 1 ] - t * dy );

	};
	return Math.min( toSegment( a, [ c, d ] ), toSegment( b, [ c, d ] ), toSegment( c, [ a, b ] ), toSegment( d, [ a, b ] ) );

}

// Wall edges that face each other closely enough for struts across: within 10 degrees of facing,
// overlapping by 2 m or more, and under 20 m between their walers. Each wall takes one pair; the
// pairs that overlap most go first, and a pair whose struts would cross ones already placed is left
// out (a square's second pair: its other two walls are held by the corner braces). [ { edges: [ i, j ],
// t0, t1 (the overlap along i), span, positions } ].
function strutPairs( geom, walls, braceAt, spacing, longest = MAX_STRUT, waler = WALER_DEPTH ) {

	const parallel = Math.cos( STRUT_PARALLEL * DEG );
	const options = [];
	for ( let x = 0; x < walls.length; x ++ ) for ( let y = x + 1; y < walls.length; y ++ ) {

		const [ p, q ] = [ walls[ x ], walls[ y ] ];
		if ( p.dir[ 0 ] * q.dir[ 0 ] + p.dir[ 1 ] * q.dir[ 1 ] > - parallel ) continue;
		// q's ends along p, and in front of it.
		const along = c => ( c[ 0 ] - p.a[ 0 ] ) * p.dir[ 0 ] + ( c[ 1 ] - p.a[ 1 ] ) * p.dir[ 1 ];
		const ahead = c => ( c[ 0 ] - p.a[ 0 ] ) * p.inward[ 0 ] + ( c[ 1 ] - p.a[ 1 ] ) * p.inward[ 1 ];
		if ( ahead( q.a ) <= 0 || ahead( q.b ) <= 0 ) continue;
		const t0 = Math.max( 0, Math.min( along( q.a ), along( q.b ) ) );
		const t1 = Math.min( p.length, Math.max( along( q.a ), along( q.b ) ) );
		if ( t1 - t0 < STRUT_OVERLAP ) continue;
		const span = strutSpan( p, q, ( t0 + t1 ) / 2, waler );
		if ( span > longest ) continue;
		// Clear of the corner braces at a corner, as a rectangle's struts are.
		const clear = ( n, atCorner ) => atCorner && braceAt.has( n ) ? Math.max( 1.5, braceAt.get( n ) + 1 ) : 1.5;
		const c0 = clear( p.n, t0 < 0.01 );
		const c1 = clear( p.n % geom.edges.length + 1, p.length - t1 < 0.01 );
		options.push( { edges: [ p.n, q.n ], p, q, t0, t1, span, positions: spread( t0, t1, c0, c1, spacing ) } );

	}

	options.sort( ( a, b ) => ( b.t1 - b.t0 ) - ( a.t1 - a.t0 ) || a.span - b.span );
	const chosen = [];
	const used = new Set();
	const lines = [];
	for ( const option of options ) {

		if ( used.has( option.edges[ 0 ] ) || used.has( option.edges[ 1 ] ) || option.positions.length === 0 ) continue;
		const mine = option.positions.map( t => strutEnds( option.p, option.q, t, waler ) );
		if ( mine.some( ( [ a, b ] ) => lines.some( ( [ c, d ] ) => segmentsCross( a, b, c, d ) ) ) ) continue;
		chosen.push( option );
		lines.push( ...mine );
		option.edges.forEach( n => used.add( n ) );

	}

	return chosen;

}

// A strut from wall p's waler face, t along p, square off p to wall q's waler face: its ends [ u, v ].
function strutEnds( p, q, t, waler = WALER_DEPTH ) {

	const fp = edgeFace( p, waler ), fq = edgeFace( q, waler );
	const start = [ p.a[ 0 ] + p.dir[ 0 ] * t + p.inward[ 0 ] * fp, p.a[ 1 ] + p.dir[ 1 ] * t + p.inward[ 1 ] * fp ];
	// How far in from q's waler face the start is, and how fast that falls going along p's inward.
	const ahead = ( start[ 0 ] - q.a[ 0 ] ) * q.inward[ 0 ] + ( start[ 1 ] - q.a[ 1 ] ) * q.inward[ 1 ] - fq;
	const rate = - ( p.inward[ 0 ] * q.inward[ 0 ] + p.inward[ 1 ] * q.inward[ 1 ] );
	const length = ahead / rate;
	return [ start, [ start[ 0 ] + p.inward[ 0 ] * length, start[ 1 ] + p.inward[ 1 ] * length ] ];

}

function strutSpan( p, q, t, waler = WALER_DEPTH ) {

	const [ a, b ] = strutEnds( p, q, t, waler );
	return Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );

}

// Whether segments ab and cd cross (touching ends don't count).
function segmentsCross( a, b, c, d ) {

	const side = ( p, q, r ) => ( q[ 0 ] - p[ 0 ] ) * ( r[ 1 ] - p[ 1 ] ) - ( q[ 1 ] - p[ 1 ] ) * ( r[ 0 ] - p[ 0 ] );
	return side( a, b, c ) * side( a, b, d ) < - 1e-12 && side( c, d, a ) * side( c, d, b ) < - 1e-12;

}

// Struts across each pair at every level, with king posts under the long ones (past 12 m).
function addEdgeStruts( geom, plan, pairs ) {

	const D = geom.depth;
	const waler = plan.waler.depth;
	const longest = Math.max( ...pairs.map( pair => Math.max( ...pair.positions.map( t => strutSpan( pair.p, pair.q, t, waler ) ) ) ) );
	const posts = longest > KING_POST_SPAN ? Math.ceil( longest / KING_POST_SPAN - 1e-9 ) - 1 : 0;
	plan.struts = { across: pairs[ 0 ].edges, pairs: pairs.map( pair => pair.edges ), span: longest, positions: pairs.flatMap( pair => pair.positions ), kingPosts: posts, direct: false };
	const frame = ( [ u, v ], z ) => [ u, - z, - v ];
	plan.levels.forEach( ( z, level ) => {

		for ( const pair of pairs ) for ( const t of pair.positions ) {

			const [ a, b ] = strutEnds( pair.p, pair.q, t, waler );
			plan.members.push( member( 'strut', null, level, frame( a, z ), frame( b, z ) ) );

		}

	} );

	for ( const pair of pairs ) for ( const t of pair.positions ) {

		const [ a, b ] = strutEnds( pair.p, pair.q, t, waler );
		for ( let k = 1; k <= posts; k ++ ) {

			const f = k / ( posts + 1 );
			const [ u, v ] = [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * f, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * f ];
			plan.members.push( member( 'kingpost', null, null, [ u, - D - KING_POST_TOE, - v ], [ u, - plan.levels[ 0 ] + 0.3, - v ], { yaw: Math.atan2( pair.p.inward[ 1 ], pair.p.inward[ 0 ] ) } ) );

		}

	}

}

// Corner braces at every level across the corners braceAt holds, their legs along each wall's waler
// face from the corner (as a rectangle's: from where the corner's point is square off the face).
function addEdgeBraces( geom, plan, braceAt ) {

	const edges = geom.edges;
	plan.levels.forEach( ( z, level ) => {

		for ( const [ n, leg ] of braceAt ) {

			const [ p, q ] = [ edges[ ( n - 2 + edges.length ) % edges.length ], edges[ n - 1 ] ];
			const face = e => edgeFace( e, plan.waler.depth );
			plan.members.push( member( 'corner', null, level, onEdge( p, p.length - leg, face( p ), z ), onEdge( q, leg, face( q ), z ) ) );

		}

	} );

}

// Rakers off a wall's walers to kicker blocks on the floor, along the edge's floor, clear of corner
// braces at its ends.
function addEdgeRakers( params, geom, plan, edge, braceAt ) {

	const D = geom.depth;
	const angle = params.rakerAngle * DEG;
	const face = edgeFace( edge, plan.waler.depth );
	const floor = edgeExtent( geom, edge, face, D, e => edgeFace( e, plan.waler.depth ) );
	if ( ! floor ) return;
	const after = edge.n % geom.edges.length + 1;
	const [ before, next ] = edgeNeighbours( geom, edge );
	// Clear of the corner braces, and at a corner with rakers on the next wall too, of where that
	// wall's kicker blocks go: a kicker block x along from the corner and y in from the wall is
	// mirrored across the corner's bisector by the next wall's, so x stays out of the stretch where
	// the two would overlap at any level (rakers from both walls start alike from the corner).
	const half = Math.hypot( KICKER.along, KICKER.across ) / 2 + 0.1;
	// (`from`: how far the floor's end is from the corner along the wall.)
	const clear = ( n, other, angle, from ) => {

		let c = braceAt.has( n ) ? Math.max( 1.5, braceAt.get( n ) + 1 ) : 1.5;
		if ( plan.sideTypes[ other.n ] !== 'rakers' || angle >= 180 ) return c;
		const [ sin, cos ] = [ Math.sin( angle * DEG / 2 ), Math.cos( angle * DEG / 2 ) ];
		for ( let pass = 0; pass < 2; pass ++ ) for ( const z of plan.levels ) {

			const y = face + ( D - z ) / Math.tan( params.rakerAngle * DEG ) + KICKER.across / 2;
			const [ lo, hi ] = [ ( y * cos - half ) / sin - from, ( y * cos + half ) / sin - from ];
			if ( c > lo && c < hi ) c = hi;

		}

		return c;

	};
	const c0 = clear( edge.n, before, edge.angleA, floor[ 0 ] );
	const c1 = clear( after, next, edge.angleB, edge.length - floor[ 1 ] );
	const along = spread( floor[ 0 ], floor[ 1 ], c0, c1, supportSpacing( params, 'rakers' ) );
	if ( along.length === 0 ) {

		// No room: said so (polygonBracingPlan), not left looking held.
		plan.crowded = [ ...plan.crowded ?? [], edge.n ];
		return;

	}

	const yaw = Math.atan2( edge.inward[ 1 ], edge.inward[ 0 ] );
	const rows = [];
	plan.levels.forEach( ( z, level ) => {

		const reach = ( D - z ) / Math.tan( angle );
		rows.push( { z, angle: params.rakerAngle, reach, count: along.length } );
		for ( const t of along ) {

			plan.members.push( member( 'raker', edge.n, level, onEdge( edge, t, face, z ), onEdge( edge, t, face + reach, D ) ) );
			plan.members.push( { type: 'kicker', side: edge.n, level, a: onEdge( edge, t, face + reach + KICKER.across / 2, D ), size: KICKER, length: 0, yaw } );

		}

	} );

	plan.rakers[ edge.n ] = { reach: Math.max( ...rows.map( row => row.reach ) ) + face + KICKER.across, rows };

}

// Tiebacks off a wall's walers, as a rectangle's side has them (addTiebacks).
function addEdgeTiebacks( params, geom, plan, edge ) {

	const D = geom.depth;
	const theta = params.anchorAngle * DEG;
	const wedge = Math.tan( ( 45 + FRICTION_ANGLE / 2 ) * DEG );
	const bond = params.bondLength;
	const waler = plan.waler.depth;
	const face = edgeFace( edge, waler );
	const middle = e => SYSTEMS[ e.system ].inner + waler / 2;
	const rows = [];
	plan.levels.forEach( ( z, level ) => {

		const extent = edgeExtent( geom, edge, middle( edge ), z, middle );
		if ( ! extent || extent[ 1 ] - extent[ 0 ] <= 0.5 ) return;
		const crossing = ( D - z + waler * wedge ) / ( wedge + Math.tan( theta ) );
		const free = Math.max( MIN_FREE, crossing / Math.cos( theta ) + Math.max( 1.5, 0.2 * D ) );
		const total = free + bond;
		const reach = total * Math.cos( theta ) - face;
		const bondCentre = z + ( free + bond / 2 ) * Math.sin( theta );
		const count = Math.max( 1, Math.round( ( extent[ 1 ] - extent[ 0 ] ) / supportSpacing( params, 'tiebacks' ) ) );
		rows.push( { z, angle: params.anchorAngle, free, bond, reach, bondCentre, count } );
		for ( let i = 0; i < count; i ++ ) {

			const t = extent[ 0 ] + ( i + 0.5 ) * ( extent[ 1 ] - extent[ 0 ] ) / count;
			const out = l => onEdge( edge, t, face - l * Math.cos( theta ), z + l * Math.sin( theta ) );
			plan.members.push( member( 'tieback', edge.n, level, out( 0 ), out( total ), { free, bond, angle: params.anchorAngle, bondStart: out( free ) } ) );

		}

	} );

	const reach = rows.length ? Math.max( ...rows.map( row => row.reach ) ) : 0;
	plan.anchors[ edge.n ] = { reach, behind: reach, rows };

}

// How many sheets a sheet-piled edge of a shaped pit takes: its length over the sheets' width, less
// half a sheet's width at each end with a corner pile (plan.corners), which stands in for part of
// the sheet there. Two at least.
export function edgeSheets( edge, corners, count ) {

	const pitch = SYSTEMS[ 'sheet-piles' ].pitch;
	const ends = [ edge.n, edge.n % count + 1 ].filter( n => corners.some( c => c.n === n && c.kind === 'corner-pile' ) ).length;
	return Math.max( 2, Math.round( ( edge.length - ends * pitch / 2 ) / pitch ) );

}

// What stands at each point where two walls meet (plan.corners), and the corners a wall can't turn.
function wallCorners( geom, plan, issue ) {

	const edges = geom.edges;
	const sharp = [];
	edges.forEach( ( q, i ) => {

		const p = edges[ ( i - 1 + edges.length ) % edges.length ];
		if ( p.method !== 'wall' || q.method !== 'wall' ) return;
		const angle = q.angleA;
		const corner = { n: q.n, at: q.a, angle, system: q.system, kind: null };
		if ( p.system !== q.system ) {

			// Two systems: the one standing less far out runs on to the other's back (shoring.js).
			plan.corners.push( { ...corner, kind: 'junction', system: [ p.system, q.system ] } );
			return;

		}

		if ( angle < SHARPEST_CORNER ) {

			sharp.push( q.n );
			return;

		}

		const turn = Math.abs( 180 - angle );
		if ( q.system === 'sheet-piles' ) {

			// Interlocks swing a few degrees: no corner pile for a slight bend.
			if ( turn < CORNER_TOLERANCE ) return;
			plan.corners.push( { ...corner, kind: 'corner-pile', standard: Math.abs( turn - 90 ) <= CORNER_TOLERANCE } );

		} else plan.corners.push( { ...corner, kind: q.system === 'soldier-piles' ? 'corner-soldier' : 'corner-bored' } );

	} );

	if ( sharp.length ) issue( 'corner-too-sharp', 'warn', `${ sharp.length > 1 ? 'Points' : 'Point' } ${ listOf( sharp ) }: under ${ SHARPEST_CORNER }° inside, sharper than a corner pile or waler mitre is made. The walls are drawn to it with no corner piece: square the corner off with a short edge, or have the corner detailed.` );

}

// Slide rail and trench boxes on a shaped pit's edges (plan.slideRail, plan.boxes), with what they
// can't do: slide rail turns corners at posts, but not sharp or inside ones; trench boxes are two
// panels spread apart, so an edge needs one facing it across the pit.
function trenchEdges( geom, plan, issue ) {

	const D = geom.depth;
	const edges = geom.edges;
	const stack = boxStack( D );
	const rails = edges.filter( e => e.system === 'slide-rail' );
	if ( rails.length ) {

		const short = rails.filter( e => e.length < SLIDE_RAIL_MIN );
		if ( short.length ) issue( 'edge-too-short-rail', 'warn', `${ edgesText( short ) } shorter than a slide rail panel (about ${ SLIDE_RAIL_MIN } m): no panels drawn there. Make ${ short.length > 1 ? 'them' : 'it' } longer, or shore ${ short.length > 1 ? 'them' : 'it' } another way.` );
		const lined = rails.filter( e => e.length >= SLIDE_RAIL_MIN );
		plan.slideRail = { stack, edges: lined.map( e => {

			const bays = Math.max( 1, Math.ceil( e.length / SLIDE_RAIL_BAY - 0.01 ) );
			return { n: e.n, bays, posts: Array.from( { length: bays - 1 }, ( _, k ) => ( k + 1 ) * e.length / bays ) };

		} ) };
		const sharp = [];
		const inside = [];
		edges.forEach( ( q, i ) => {

			const p = edges[ ( i - 1 + edges.length ) % edges.length ];
			const railed = e => e.system === 'slide-rail' && e.length >= SLIDE_RAIL_MIN;
			if ( ! railed( p ) && ! railed( q ) ) return;
			const corner = { n: q.n, at: q.a, angle: q.angleA, system: 'slide-rail' };
			// A free end: the panels stop at an end post.
			if ( ! railed( p ) || ! railed( q ) ) return plan.corners.push( { ...corner, kind: 'end-post' } );
			const a = q.angleA;
			if ( Math.abs( a - 180 ) <= RAIL_LINE ) plan.corners.push( { ...corner, kind: 'line-post' } );
			else if ( a >= RAIL_CORNER[ 0 ] && a <= RAIL_CORNER[ 1 ] ) plan.corners.push( { ...corner, kind: 'corner-post', standard: true } );
			else if ( a > RAIL_ADJUSTABLE[ 0 ] && a <= RAIL_ADJUSTABLE[ 1 ] ) plan.corners.push( { ...corner, kind: 'corner-post', standard: false } );
			else if ( a > 180 ) inside.push( q.n );
			else sharp.push( q.n );

		} );
		if ( sharp.length ) issue( 'corner-too-sharp', 'warn', `Slide rail at point${ sharp.length > 1 ? 's' : '' } ${ listOf( sharp ) }: under ${ RAIL_CORNER[ 0 ] }° inside, sharper than its corner posts turn. No post drawn there: square the corner off, or sheet-pile it.` );
		if ( inside.length ) issue( 'corner-inside', 'warn', `Slide rail at point${ inside.length > 1 ? 's' : '' } ${ listOf( inside ) }: an inside corner, which its corner posts don't turn. No post drawn there: sheet-pile that corner, or have the supplier detail it.` );

	}

	const boxed = edges.filter( e => e.system === 'trench-box' );
	if ( boxed.length === 0 ) return;
	const least = BASE_BOX * FT;
	const short = boxed.filter( e => e.length < least );
	if ( short.length ) issue( 'edge-too-short-box', 'warn', `${ edgesText( short ) } shorter than the shortest trench box (2.4 m, 8 ft).` );
	// Pairs facing each other no further apart than spreaders reach, the most overlap first.
	const parallel = Math.cos( STRUT_PARALLEL * DEG );
	const options = [];
	for ( let x = 0; x < boxed.length; x ++ ) for ( let y = x + 1; y < boxed.length; y ++ ) {

		const [ p, q ] = [ boxed[ x ], boxed[ y ] ];
		if ( p.dir[ 0 ] * q.dir[ 0 ] + p.dir[ 1 ] * q.dir[ 1 ] > - parallel ) continue;
		const along = c => ( c[ 0 ] - p.a[ 0 ] ) * p.dir[ 0 ] + ( c[ 1 ] - p.a[ 1 ] ) * p.dir[ 1 ];
		const ahead = c => ( c[ 0 ] - p.a[ 0 ] ) * p.inward[ 0 ] + ( c[ 1 ] - p.a[ 1 ] ) * p.inward[ 1 ];
		const t0 = Math.max( 0, Math.min( along( q.a ), along( q.b ) ) );
		const t1 = Math.min( p.length, Math.max( along( q.a ), along( q.b ) ) );
		const width = Math.min( ahead( q.a ), ahead( q.b ) );
		if ( width <= 2 * PANEL || width - 2 * PANEL > MAX_SPREAD ) continue;
		const lengths = boxRun( t1 - t0 );
		if ( lengths.length === 0 ) continue;
		options.push( { edges: [ p.n, q.n ], t0, t1, width, lengths, stack } );

	}

	options.sort( ( a, b ) => ( b.t1 - b.t0 ) - ( a.t1 - a.t0 ) );
	const used = new Set();
	for ( const option of options ) {

		if ( used.has( option.edges[ 0 ] ) || used.has( option.edges[ 1 ] ) ) continue;
		plan.boxes.push( option );
		option.edges.forEach( n => used.add( n ) );

	}

	// What the boxes leave bare along the edges they line: past the run's ends, and where the edge
	// facing it stops short (the corner of an L, where the arms' boxes don't reach).
	const bare = [];
	for ( const box of plan.boxes ) {

		const [ p, q ] = box.edges.map( n => edges[ n - 1 ] );
		const run = box.lengths.reduce( ( sum, ft ) => sum + ft * FT, 0 );
		const middle = ( box.t0 + box.t1 ) / 2;
		const ends = [ middle - run / 2, middle + run / 2 ];
		const onQ = ends.map( t => ( p.a[ 0 ] + p.dir[ 0 ] * t - q.a[ 0 ] ) * q.dir[ 0 ] + ( p.a[ 1 ] + p.dir[ 1 ] * t - q.a[ 1 ] ) * q.dir[ 1 ] );
		for ( const [ edge, [ lo, hi ] ] of [ [ p, ends ], [ q, [ Math.min( ...onQ ), Math.max( ...onQ ) ] ] ] ) {

			const open = Math.max( 0, lo ) + Math.max( 0, edge.length - hi );
			if ( open > 0.3 ) bare.push( `E${ edge.n } (${ round( open, 1 ) } m)` );

		}

	}

	if ( bare.length ) issue( 'box-gap', 'warn', `Past the trench boxes, part of ${ listOf( bare ) } is bare: slope it back, or shore it another way, before anyone works there.`, 'WorkSafeBC 20.81(2)' );

	// An edge across the end of a run of boxes, between two boxed edges, is the trench's open end.
	const [ ends, alone ] = [ true, false ].map( end => boxed.filter( e => {

		if ( used.has( e.n ) || e.length < least ) return false;
		const [ before, after ] = edgeNeighbours( geom, e );
		return end === ( used.has( before.n ) && used.has( after.n ) && e.length <= MAX_SPREAD + 2 * PANEL );

	} ) );
	for ( const e of alone ) issue( `no-opposite-panel-E${ e.n }`, 'warn', `Edge E${ e.n }'s box has nothing to spread against (no edge facing it within ${ MAX_SPREAD } m): left unshored. Sheet piles there, or an engineer's design.` );
	const corners = edges.filter( ( q, i ) => q.system === 'trench-box' || edges[ ( i - 1 + edges.length ) % edges.length ].system === 'trench-box' ).map( e => e.n );
	if ( corners.length ) issue( 'open-corner', 'warn', `Trench boxes leave the corners open (point${ corners.length > 1 ? 's' : '' } ${ listOf( corners ) })${ ends.length ? `, and the end${ ends.length > 1 ? 's' : '' } across ${ listOf( ends.map( e => `E${ e.n }` ) ) }` : '' }: end plates or sheet piles there, or slope them back, before anyone works there.`, 'WorkSafeBC 20.81(2)' );

}

// 'Edge E2', 'Edges E2 and E5'.
function edgesText( list ) {

	return `Edge${ list.length > 1 ? 's' : '' } ${ listOf( list.map( e => `E${ e.n }` ) ) }`;

}

// '1', '1 and 4', '1, 4 and 6'.
function listOf( items ) {

	const words = items.map( String );
	return words.length < 2 ? words.join( '' ) : `${ words.slice( 0, - 1 ).join( ', ' ) } and ${ words[ words.length - 1 ] }`;

}

// Levels typed in, or suggested (pitLevels).
function levelsFor( params, D, plan ) {

	const typed = params.levels ? params.levels.split( ',' ).map( Number ) : [];
	if ( typed.length ) {

		plan.levels = typed.filter( z => z < D - 0.3 );
		plan.dropped = typed.filter( z => z >= D - 0.3 );
		if ( plan.levels.length ) return plan.levels;

	}

	if ( params.levelCount > 0 ) return pitLevels( D, params.levelCount );
	plan.suggested = true;
	// With tiebacks, the first level low enough that their bond zone is under enough soil.
	const tied = Object.values( plan.sideTypes ).includes( 'tiebacks' );
	return pitLevels( D, 0, tied ? coveredLevel( params, D ) : 0 );

}

// How far down a pit D deep a row of tiebacks has to be for the middle of its bond zone to have
// BOND_COVER of soil over it ([GEC4] 5.3.7), worked out as addTiebacks lays them out (with the
// lighter waler: a smaller free length, so the shallower bond), to the 5 cm; at most
// PIT_FIRST_LEVEL, past which the flags say so.
function coveredLevel( params, D ) {

	const theta = params.anchorAngle * DEG;
	const wedge = Math.tan( ( 45 + FRICTION_ANGLE / 2 ) * DEG );
	const centre = z => {

		const crossing = ( D - z + WALERS.W360 * wedge ) / ( wedge + Math.tan( theta ) );
		const free = Math.max( MIN_FREE, crossing / Math.cos( theta ) + Math.max( 1.5, 0.2 * D ) );
		return z + ( free + params.bondLength / 2 ) * Math.sin( theta );

	};
	for ( let i = 0; i * 0.05 < PIT_FIRST_LEVEL; i ++ ) if ( centre( i * 0.05 ) >= BOND_COVER + 1e-9 ) return i * 0.05;
	return PIT_FIRST_LEVEL;

}

// A pit's levels D deep: the first a quarter of the depth down, 2 m at most (or `low` if that's
// lower: tiebacks' cover), then the rest of the depth split evenly into as few gaps as keep each,
// and the last to the floor, at most 4.5 m; or `count` levels in all (at most as many as leave half
// a metre between them).
export function pitLevels( D, count = 0, low = 0 ) {

	const first = Math.max( low, Math.min( PIT_FIRST_LEVEL, D / 4 ) );
	const most = Math.max( 1, Math.floor( ( D - first ) / 0.5 ) );
	const n = count > 0 ? Math.min( count, most ) : Math.max( 1, Math.ceil( ( D - first ) / PIT_LEVEL_SPACING - 1e-9 ) );
	const spacing = ( D - first ) / n;
	return Array.from( { length: n }, ( _, i ) => Math.round( ( first + i * spacing ) * 20 ) / 20 );

}

// The levels for a trench or manhole D deep: the first a quarter of the depth down, 1.5 m at most,
// then the rest of the depth split evenly, into as many gaps as keep each under 3 m, or `count`
// levels in all (at most as many as leave half a metre between them).
export function suggestedLevels( D, count = 0 ) {

	const first = Math.min( FIRST_LEVEL, D / 4 );
	const most = Math.max( 1, Math.floor( ( D - first ) / 0.5 ) );
	const n = count > 0 ? Math.min( count, most ) : Math.max( 0, Math.ceil( ( D - first ) / LEVEL_SPACING - 1e-9 ) - 1 ) + 1;
	const spacing = ( D - first ) / n;
	return Array.from( { length: n }, ( _, i ) => Math.round( ( first + i * spacing ) * 20 ) / 20 );

}

// How far apart the supports stand along each wall: the spacing set, or the usual one for the
// pit's support type (tiebacks closer than struts and rakers).
export function supportSpacing( params, type ) {

	return params.spacing > 0 ? params.spacing : type === 'tiebacks' ? ANCHOR_SPACING : PIT_STRUT_SPACING;

}

// The waler for supports this far apart: a W360 up to 4.5 m, a W610 past that.
export function walerFor( spacing ) {

	return spacing <= STRUT_SPACING + 1e-9 ? 'W360' : 'W610';

}

function walerOf( size ) {

	return { size, depth: WALERS[ size ] };

}

// The walers a plan draws: the heaviest its sides' supports need, at the spacing they're set.
function planWaler( params, types ) {

	const sizes = types.filter( t => t === 'struts' || t === 'rakers' || t === 'tiebacks' ).map( t => walerFor( supportSpacing( params, t ) ) );
	return walerOf( sizes.includes( 'W610' ) ? 'W610' : 'W360' );

}

// The sides listed with no room for tiebacks, of those given.
function noTiebacksOf( params, sides ) {

	if ( params.noTiebacks === 'all' ) return new Set( sides );
	return new Set( String( params.noTiebacks ?? '' ).split( ',' ).map( Number ).filter( n => sides.includes( n ) ) );

}

// A pile or sheet's length: out of the ground, the depth and the toe, rounded up to 0.5 m.
export function pileLength( stickUp, depth, toe ) {

	return Math.ceil( ( stickUp + depth + toe ) * 2 ) / 2;

}

// How far a waler's face is in from the outline on a side: the wall's face plus the waler.
function faceOf( side, waler = WALER_DEPTH ) {

	return SYSTEMS[ side.system ].inner + waler;

}

// The clear span between the walers of two opposite walls.
function spanBetween( geom, [ a, b ], waler = WALER_DEPTH ) {

	const [ sa, sb ] = [ geom.sides[ a - 1 ], geom.sides[ b - 1 ] ];
	return sa.top + sb.top - faceOf( sa, waler ) - faceOf( sb, waler );

}

// And between their faces.
function clearBetween( geom, [ a, b ] ) {

	const [ sa, sb ] = [ geom.sides[ a - 1 ], geom.sides[ b - 1 ] ];
	return sa.top + sb.top - SYSTEMS[ sa.system ].inner - SYSTEMS[ sb.system ].inner;

}

// A point on a side, t along it (u for front and back, v for right and left) and d in from its
// top edge, at z below the rim, in the shoring frame [ x, y, z ].
function onSide( side, t, d, z ) {

	const c = side.sign * ( side.top - d );
	const [ u, v ] = side.axis ? [ c, t ] : [ t, c ];
	return [ u, - z, - v ];

}

// Where a waler runs along a side at z down: between the walls either side of it (their faces), or
// where the slope or benches of a side next to it come down to that depth. [ t0, t1 ] or null.
function walerExtent( geom, side, z ) {

	const [ a, b ] = neighbours( geom.sides, side );
	const inset = s => s.method === 'wall' ? SYSTEMS[ s.system ].inner : runAt( s, z );
	const t0 = - ( a.top - inset( a ) );
	const t1 = b.top - inset( b );
	return t1 - t0 > 0.5 ? [ t0, t1 ] : null;

}

function walerMember( geom, side, level, z, [ t0, t1 ], waler = WALER_DEPTH ) {

	const d = SYSTEMS[ side.system ].inner + waler / 2;
	return member( 'waler', side.n, level, onSide( side, t0, d, z ), onSide( side, t1, d, z ) );

}

function member( type, side, level, a, b, extra = {} ) {

	return { type, side, level, a, b, length: Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ), ...extra };

}

// Positions along a run from t0 to t1 for struts or rakers: from `clear` in at each end, at most
// `spacing` apart (STRUT_SPACING unless set: the first shoring's rule).
function positions( t0, t1, clear, spacing = STRUT_SPACING ) {

	return spread( t0, t1, clear, clear, spacing );

}

// The same with a clearance of its own at each end.
function spread( t0, t1, c0, c1, spacing ) {

	const from = t0 + c0;
	const to = t1 - c1;
	if ( to - from < 0.5 ) return Math.max( c0, c1 ) > 1.5 ? [] : [ ( t0 + t1 ) / 2 ];
	const n = Math.ceil( ( to - from ) / spacing - 0.01 ) + 1;
	return Array.from( { length: n }, ( _, i ) => from + i * ( to - from ) / ( n - 1 ) );

}

// Struts square across between the strutted walls at every level, corner braces where two walls
// meet in a pit at least 6 m across, and king posts under struts longer than 12 m. Direct: from
// wall face to wall face, where there's no room for walers.
function addStruts( geom, plan, [ a, b ], span, direct = false, spacing = STRUT_SPACING ) {

	const sa = geom.sides[ a - 1 ];
	const sb = geom.sides[ b - 1 ];
	// Along the strutted walls, over the floor between the other two sides.
	const [ l, r ] = neighbours( geom.sides, sa );
	const t0 = - l.toe;
	const t1 = r.toe;
	const across = sa.top + sb.top;
	// Corner braces only where two walls meet; without any, the struts may come closer to the ends.
	const corners = cornersOf( geom ).filter( ( [ p, q ] ) => p.method === 'wall' && q.method === 'wall' );
	const corner = corners.length && across >= CORNER_WIDTH ? Math.min( CORNER_LEG, across / 4 ) : 0;
	const at = positions( t0, t1, Math.max( corner + 1, 1.5 ), spacing );
	const posts = span > KING_POST_SPAN ? Math.ceil( span / KING_POST_SPAN - 1e-9 ) - 1 : 0;
	plan.struts = { across: [ a, b ], span, positions: at, kingPosts: posts, direct };
	const waler = plan.waler.depth;
	const fa = direct ? SYSTEMS[ sa.system ].inner : faceOf( sa, waler );
	const fb = direct ? SYSTEMS[ sb.system ].inner : faceOf( sb, waler );
	plan.levels.forEach( ( z, level ) => {

		for ( const t of at ) plan.members.push( member( 'strut', null, level, onSide( sa, t, fa, z ), onSide( sb, t, fb, z ) ) );
		if ( corner ) for ( const [ p, q ] of corners ) plan.members.push( cornerBrace( p, q, corner, z, level, waler ) );

	} );

	// King posts: piles from below the floor to just above the top struts, where the struts cross.
	const D = geom.depth;
	for ( const t of at ) {

		for ( let k = 1; k <= posts; k ++ ) {

			const f = k / ( posts + 1 );
			const [ x0, , z0 ] = onSide( sa, t, fa, 0 );
			const [ x1, , z1 ] = onSide( sb, t, fb, 0 );
			const x = x0 + ( x1 - x0 ) * f;
			const z = z0 + ( z1 - z0 ) * f;
			plan.members.push( member( 'kingpost', null, null, [ x, - D - KING_POST_TOE, z ], [ x, - plan.levels[ 0 ] + 0.3, z ] ) );

		}

	}

}

// The four corners, as [ side, next side ] going round 1, 2, 3, 4.
function cornersOf( geom ) {

	return geom.sides.map( ( side, i ) => [ side, geom.sides[ ( i + 1 ) % 4 ] ] );

}

// A brace across the inside of the corner where side p ends and side q begins, its legs `leg`
// along each wall from the corner.
function cornerBrace( p, q, leg, z, level, waler = WALER_DEPTH ) {

	// t of the corner along each side: front and back run with u, right and left with v.
	const cornerT = ( s, other ) => other.sign * other.top;
	const tp = cornerT( p, q );
	const tq = cornerT( q, p );
	const a = onSide( p, tp - Math.sign( tp ) * leg, faceOf( p, waler ), z );
	const b = onSide( q, tq - Math.sign( tq ) * leg, faceOf( q, waler ), z );
	return member( 'corner', null, level, a, b );

}

// Rakers from each level's waler down at the raker angle to a kicker block on the floor, spaced
// as struts along the side's floor edge.
function addRakers( params, geom, plan, side ) {

	const D = geom.depth;
	const angle = params.rakerAngle * DEG;
	const [ l, r ] = neighbours( geom.sides, side );
	const along = positions( - l.toe, r.toe, 1.5, supportSpacing( params, 'rakers' ) );
	const face = faceOf( side, plan.waler.depth );
	const rows = [];
	plan.levels.forEach( ( z, level ) => {

		const reach = ( D - z ) / Math.tan( angle );
		rows.push( { z, angle: params.rakerAngle, reach, count: along.length } );
		for ( const t of along ) {

			plan.members.push( member( 'raker', side.n, level, onSide( side, t, face, z ), onSide( side, t, face + reach, D ) ) );
			plan.members.push( { type: 'kicker', side: side.n, level, a: onSide( side, t, face + reach + KICKER.across / 2, D ), size: KICKER, length: 0 } );

		}

	} );

	plan.rakers[ side.n ] = { reach: Math.max( ...rows.map( row => row.reach ) ) + face + KICKER.across, rows };

}

// Tiebacks from each level's waler out through the wall and down at the anchor angle: free length
// past the active wedge and at least 4.5 m, then the bond. The zone they reach under behind the
// wall is kept clear of digging and other foundations.
function addTiebacks( params, geom, plan, side ) {

	const D = geom.depth;
	const theta = params.anchorAngle * DEG;
	const wedge = Math.tan( ( 45 + FRICTION_ANGLE / 2 ) * DEG );
	const bond = params.bondLength;
	const waler = plan.waler.depth;
	const face = faceOf( side, waler );
	const rows = [];
	plan.levels.forEach( ( z, level ) => {

		const extent = walerExtent( geom, side, z );
		if ( ! extent ) return;
		// How far out from the head (on the waler's face) the tendon crosses the wedge, which rises
		// from the foot of the wall's face, the waler's depth behind the head.
		const crossing = ( D - z + waler * wedge ) / ( wedge + Math.tan( theta ) );
		const free = Math.max( MIN_FREE, crossing / Math.cos( theta ) + Math.max( 1.5, 0.2 * D ) );
		const total = free + bond;
		const reach = total * Math.cos( theta ) - face;
		const bondCentre = z + ( free + bond / 2 ) * Math.sin( theta );
		// One every 2.4 m or so along the waler (or the spacing set), half a spacing in from its ends.
		const count = Math.max( 1, Math.round( ( extent[ 1 ] - extent[ 0 ] ) / supportSpacing( params, 'tiebacks' ) ) );
		rows.push( { z, angle: params.anchorAngle, free, bond, reach, bondCentre, count } );
		for ( let i = 0; i < count; i ++ ) {

			const t = extent[ 0 ] + ( i + 0.5 ) * ( extent[ 1 ] - extent[ 0 ] ) / count;
			// l along the tendon from the head: out behind the wall and down.
			const out = l => onSide( side, t, face - l * Math.cos( theta ), z + l * Math.sin( theta ) );
			plan.members.push( member( 'tieback', side.n, level, out( 0 ), out( total ), { free, bond, angle: params.anchorAngle, bondStart: out( free ) } ) );

		}

	} );

	const reach = rows.length ? Math.max( ...rows.map( row => row.reach ) ) : 0;
	plan.anchors[ side.n ] = { reach, behind: reach, rows };

}

// The first shoring's single level, so pits saved before look as they did: sheet piles with a
// waler 0.7 m down, struts across up to 12 m and corner braces in pits over 4 m deep; soldier
// piles with none. Toes as it worked them out.
function classicPlan( params, geom, plan ) {

	const D = geom.depth;
	const sheets = geom.system === 'sheet-piles';
	const braced = D > BRACE_DEPTH;
	plan.toe = sheets ? Math.max( 1.5, D * ( braced ? 0.6 : 1 ) ) : Math.max( 1.5, D * 0.75 );
	plan.pileLength[ geom.system ] = pileLength( SYSTEMS[ geom.system ].stickUp, D, plan.toe );
	for ( const side of geom.sides ) plan.sideTypes[ side.n ] = sheets ? ( braced ? 'struts' : 'waler' ) : 'none';
	if ( ! sheets ) return plan;
	plan.levels = [ CLASSIC_LEVEL ];
	const z = CLASSIC_LEVEL;
	for ( const side of geom.sides ) plan.members.push( walerMember( geom, side, 0, z, walerExtent( geom, side, z ) ) );
	if ( ! braced ) return plan;
	const { width, length } = params;
	const [ across, along ] = width > length ? [ length, width ] : [ width, length ];
	const { struts, corner } = classicBracing( across, along );
	// The long walls: front and back when the pit is wider than long.
	const pair = width > length ? [ 1, 3 ] : [ 2, 4 ];
	const [ sa, sb ] = [ geom.sides[ pair[ 0 ] - 1 ], geom.sides[ pair[ 1 ] - 1 ] ];
	const face = faceOf( sa );
	// The first shoring measured along the trench from its back or left end: t = -position for
	// struts across a pit wider than long (along u, its z running back), the position itself otherwise.
	const ts = struts.map( s => width > length ? s : - s );
	plan.struts = { across: pair, span: across - 2 * face, positions: ts, kingPosts: 0 };
	for ( const t of ts ) plan.members.push( member( 'strut', null, 0, onSide( sa, t, face, z ), onSide( sb, t, face, z ) ) );
	if ( corner ) for ( const [ p, q ] of cornersOf( geom ) ) plan.members.push( cornerBrace( p, q, corner, z, 0 ) );
	return plan;

}

// The first shoring's struts and corner braces (shoring.js bracing()): struts at most 4.5 m apart
// along a braced pit `across` wide, given as positions along it from its middle, and corner braces
// (their legs along the walls) in pits 6 m and wider.
export function classicBracing( across, along ) {

	const corner = across >= CORNER_WIDTH ? Math.min( CORNER_LEG, across / 4 ) : 0;
	if ( across > CLASSIC_MAX_STRUT ) return { struts: [], corner };
	const from = - along / 2 + Math.max( corner + 1, 1.5 );
	const to = - from;
	if ( to - from < 0.5 ) return { struts: corner ? [] : [ 0 ], corner };
	const n = Math.ceil( ( to - from ) / STRUT_SPACING - 0.01 ) + 1;
	return { struts: Array.from( { length: n }, ( _, i ) => from + i * ( to - from ) / ( n - 1 ) ), corner };

}

// --- dig stages ------------------------------------------------------------------------------------

// The steps the pit is dug in, for the stage slider: [ { label, dig (the depth dug to), installed
// (how many levels are in), berm (depth of the berm left at raker walls, or null), walls (whether
// the walls are in) } ]. The last is the finished pit. Walls go in first; then each lift is dug to
// 0.6 m below a level and the level goes in, top down [P20] 20.83(1), [GEC4] 9.5.3; rakers need
// the middle dug to the floor first, with a berm left against the wall until they're in [UCD].
export function excavationStages( params, geom = excavationGeometry( params ), plan = bracingPlan( params, geom ) ) {

	const D = geom.depth;
	const walls = plan.walls.length > 0;
	const metres = z => `${ round( z, 2 ) } m`;
	const what = { struts: 'walers and struts', rakers: 'rakers', tiebacks: 'tiebacks', classic: 'waler and struts', waler: 'waler' };
	const stages = [ { label: walls ? 'Walls in, nothing dug yet' : 'Before digging', dig: 0, installed: 0, berm: null, walls } ];
	if ( geom.trench ) {

		stages.push( { label: 'Dug, and shored as it goes', dig: D, installed: 0, berm: null, walls: true } );
		return stages;

	}

	const raking = Object.values( plan.sideTypes ).includes( 'rakers' );
	plan.levels.forEach( ( z, k ) => {

		const lift = Math.min( D, z + OVER_DIG, plan.levels[ k + 1 ] ?? D );
		const kind = plan.type === 'classic' ? what[ plan.sideTypes[ plan.walls[ 0 ] ] === 'struts' ? 'classic' : 'waler' ] : what[ plan.type ] ?? 'level';
		if ( raking ) {

			// Rakers: the first lift as a cantilever, then the middle to the floor with a berm.
			if ( k === 0 ) {

				stages.push( { label: `Dig to ${ metres( lift ) }`, dig: lift, installed: 0, berm: null, walls } );
				stages.push( { label: `Dig the middle to the floor, leaving a berm against the walls`, dig: D, installed: 0, berm: lift, walls } );

			} else stages.push( { label: `Dig the berm down to ${ metres( lift ) }`, dig: D, installed: k, berm: lift, walls } );
			stages.push( { label: `Kicker blocks and rakers at level ${ k + 1 } (${ metres( z ) })`, dig: D, installed: k + 1, berm: lift, walls } );
			return;

		}

		stages.push( { label: `Dig to ${ metres( lift ) }`, dig: lift, installed: k, berm: null, walls } );
		stages.push( { label: `Level ${ k + 1 } (${ metres( z ) }): ${ kind } in`, dig: lift, installed: k + 1, berm: null, walls } );

	} );

	stages.push( { label: raking ? 'Berm dug out: down to the floor' : 'Dug to the floor', dig: D, installed: plan.levels.length, berm: null, walls } );
	return stages;

}

// The stage the params show (stage -1, or past the last: finished).
export function currentStage( params, stages ) {

	const i = params.stage < 0 || params.stage >= stages.length ? stages.length - 1 : params.stage;
	return { index: i, ...stages[ i ] };

}

// The geometry the terrain digs to at a stage: the same, with raker walls' profiles as berms while
// one is left. Use with depthAt( geom, u, v, stage.dig ).
export function geometryAtStage( geom, plan, stage ) {

	// A shaped pit is dug flat to each stage's depth: no berm is left in front of its rakers.
	if ( stage.berm === null || stage.berm === undefined || geom.polygon ) return geom;
	return {
		...geom,
		sides: geom.sides.map( side => plan.sideTypes[ side.n ] !== 'rakers' ? side : {
			...side,
			profile: 'berm',
			bermTop: stage.berm,
			// The berm is cut parallel to the rakers, which lie just over it [DXR].
			bermSlope: 1 / Math.tan( ( plan.rakers[ side.n ]?.rows[ 0 ]?.angle ?? RAKER_ANGLE ) * DEG ),
		} ),
	};

}

// --- quantities ------------------------------------------------------------------------------------

// Quantities for the finished pit, on flat ground: volume, the top and floor, the walls and what's
// in them, and the zones round it at the surface (in the pit's frame, as [ [ u, v ] ... ]
// rectangles): the cut itself, the spoil set-back, the band WorkSafeBC calls adjacent (the depth
// out from the toe, [P20] 20.1, where a structure needs a QRP, 20.78(1)(b)), and tiebacks' zones.
export function excavationQuantities( params, geom = excavationGeometry( params ), plan = bracingPlan( params, geom ) ) {

	if ( geom.polygon ) return polygonQuantities( geom, plan );
	const D = geom.depth;
	const shape = outlines( geom );
	const walls = geom.sides.filter( s => s.method === 'wall' ).map( side => {

		const system = SYSTEMS[ side.system ];
		const [ a, b ] = neighbours( geom.sides, side );
		// Free ends: where the wall doesn't turn the corner onto another wall.
		const free = ( a.method === 'wall' ? 0 : 1 ) + ( b.method === 'wall' ? 0 : 1 );
		const length = side.length;
		const out = { side: side.n, system: side.system, length, area: exposedArea( geom, side ), free, pileLength: plan.pileLength[ side.system ] };
		if ( side.system === 'sheet-piles' ) out.sheets = Math.max( 2, Math.round( length / system.pitch ) );
		else if ( side.system === 'soldier-piles' ) {

			out.bays = Math.max( 1, Math.ceil( length / system.spacing - 0.01 ) );
			// Boards only where the face is dug: in a slope's or benches' wing the soil stands in
			// front of the piles below the face. Then up to 0.3 m out of the ground all along.
			out.lagging = out.area + ABOVE * length;

		} else out.bays = Math.max( 1, Math.ceil( length / system.centres - 0.01 ) );
		return out;

	} );

	const piles = {};
	for ( const wall of walls ) {

		const count = wall.sheets ?? wall.bays;
		// Piles at both ends of a bay: a closed ring shares its corners; each free end adds half.
		piles[ wall.system ] = ( piles[ wall.system ] ?? 0 ) + count + ( wall.sheets ? 0 : wall.free / 2 );

	}

	const count = type => plan.members.filter( m => m.type === type ).length;
	const metres = type => plan.members.filter( m => m.type === type ).reduce( ( sum, m ) => sum + m.length, 0 );
	const { top } = shape;
	const rect = ( u0, u1, v0, v1 ) => [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ];
	// A trench is under 3.7 m wide at the bottom and over 1.2 m deep [P20] 20.1; a V-cut whose sides
	// meet is as deep as where they meet.
	const deepest = shape.meets ?? D;
	const trench = deepest > SAFE_DEPTH && ( shape.floorSize ? Math.min( shape.floorSize.width, shape.floorSize.length ) : 0 ) < TRENCH_WIDTH;
	const setback = trench ? SPOIL_TRENCH : SPOIL_OTHER;
	const [ front, right, back, left ] = geom.sides;
	const toeOut = s => Math.max( 0, s.toe ) + D;
	const zones = {
		cut: rect( top.u0, top.u1, top.v0, top.v1 ),
		spoil: rect( top.u0 - setback, top.u1 + setback, top.v0 - setback, top.v1 + setback ),
		adjacent: rect( - Math.max( left.top, toeOut( left ) ), Math.max( right.top, toeOut( right ) ), - Math.max( back.top, toeOut( back ) ), Math.max( front.top, toeOut( front ) ) ),
		anchors: Object.entries( plan.anchors ).map( ( [ n, { reach } ] ) => ( { side: Number( n ), reach, polygon: anchorZone( geom, geom.sides[ n - 1 ], reach ) } ) ),
		// Behind a wall or a trench system, the band its load comes from: a pile there loads the
		// shoring [P20] 20.86.
		shored: geom.sides.filter( s => s.method === 'wall' || s.method === 'trench' ).map( s => ( { side: s.n, polygon: anchorZone( geom, s, Math.max( 0.5, toeOut( s ) - s.top ) ) } ) ),
	};
	return {
		volume: cutVolume( geom ),
		top: shape.topSize,
		floor: shape.floorSize,
		meets: shape.meets,
		area: shape.topSize.width * shape.topSize.length,
		trench,
		walls,
		wallArea: walls.reduce( ( sum, w ) => sum + w.area, 0 ),
		piles: Object.fromEntries( Object.entries( piles ).map( ( [ k, v ] ) => [ k, Math.round( v ) ] ) ),
		walers: metres( 'waler' ),
		struts: { count: count( 'strut' ), metres: metres( 'strut' ) },
		corners: count( 'corner' ),
		kingPosts: count( 'kingpost' ),
		rakers: { count: count( 'raker' ), metres: metres( 'raker' ) },
		kickers: count( 'kicker' ),
		tiebacks: { count: count( 'tieback' ), metres: metres( 'tieback' ) },
		zones,
	};

}

// A polygon's quantities, as a rectangle's with no walls or members: the zones are polygons, the
// top of the cut offset outwards (the adjacent band the depth out from the toe, which is the top
// unless the run is more than the depth), and the trench rule reads the narrowest width.
function polygonQuantities( geom, plan ) {

	const D = geom.depth;
	const shape = outlines( geom );
	const { top } = geom;
	const deepest = shape.meets ?? D;
	const trench = deepest > SAFE_DEPTH && polygonFloorWidth( geom ) < TRENCH_WIDTH;
	const setback = trench ? SPOIL_TRENCH : SPOIL_OTHER;
	const out = reach => reach > 0 ? levelLoop( geom.points, geom.offset, - reach ) : top.map( p => [ ...p ] );
	const quantities = {
		volume: cutVolume( geom ),
		top: shape.topSize,
		floor: shape.floorSize,
		meets: shape.meets,
		area: shape.topArea,
		trench,
		walls: [],
		wallArea: 0,
		piles: {},
		walers: 0,
		struts: { count: 0, metres: 0 },
		corners: 0,
		kingPosts: 0,
		rakers: { count: 0, metres: 0 },
		kickers: 0,
		tiebacks: { count: 0, metres: 0 },
		zones: { cut: out( 0 ), spoil: out( setback ), adjacent: out( Math.max( 0, D - geom.profile.run ) ), anchors: [], shored: [] },
	};
	if ( ! geom.edges ) return quantities;

	// Shored edge by edge: each wall along its edge, its piles counted round the whole outline (a pile
	// two walls of the same system share at a corner once), corner piles on their own.
	const edges = geom.edges;
	const walls = edges.filter( e => e.method === 'wall' ).map( edge => {

		const system = SYSTEMS[ edge.system ];
		const wall = { side: `E${ edge.n }`, n: edge.n, system: edge.system, length: edge.length, area: exposedArea( geom, edge ), pileLength: plan.pileLength[ edge.system ] };
		if ( edge.system === 'sheet-piles' ) wall.sheets = edgeSheets( edge, plan.corners, edges.length );
		else {

			wall.bays = Math.max( 1, Math.ceil( edge.length / ( system.spacing ?? system.centres ) - 0.01 ) );
			if ( edge.system === 'soldier-piles' ) wall.lagging = wall.area + ABOVE * edge.length;

		}

		return wall;

	} );
	const piles = {};
	for ( const wall of walls ) piles[ wall.system ] = ( piles[ wall.system ] ?? 0 ) + ( wall.sheets ?? wall.bays + 1 );
	// Shared at a corner: one pile for two bays' ends.
	for ( const corner of plan.corners ) if ( corner.kind === 'corner-soldier' || corner.kind === 'corner-bored' ) piles[ corner.system ] -= 1;
	const cornerPiles = plan.corners.filter( c => c.kind === 'corner-pile' );
	const count = type => plan.members.filter( m => m.type === type ).length;
	const metres = type => plan.members.filter( m => m.type === type ).reduce( ( sum, m ) => sum + m.length, 0 );
	const toeOut = D;
	Object.assign( quantities, {
		walls,
		wallArea: walls.reduce( ( sum, w ) => sum + w.area, 0 ),
		piles,
		cornerPiles: { standard: cornerPiles.filter( c => c.standard ).length, fabricated: cornerPiles.filter( c => ! c.standard ).length },
		walers: metres( 'waler' ),
		struts: { count: count( 'strut' ), metres: metres( 'strut' ) },
		corners: count( 'corner' ),
		kingPosts: count( 'kingpost' ),
		rakers: { count: count( 'raker' ), metres: metres( 'raker' ) },
		kickers: count( 'kicker' ),
		tiebacks: { count: count( 'tieback' ), metres: metres( 'tieback' ) },
	} );
	if ( plan.slideRail ) {

		const rails = plan.slideRail;
		const panels = rails.edges.reduce( ( sum, e ) => sum + e.bays, 0 ) * rails.stack.length;
		const posts = rails.edges.reduce( ( sum, e ) => sum + e.posts.length, 0 ) + plan.corners.filter( c => [ 'line-post', 'end-post', 'corner-post' ].includes( c.kind ) ).length;
		quantities.slideRail = { panels, posts, cornerPosts: plan.corners.filter( c => c.kind === 'corner-post' ).length };

	}

	if ( plan.boxes.length ) quantities.boxes = plan.boxes.reduce( ( sum, b ) => sum + b.lengths.length * b.stack.length, 0 );
	quantities.zones.anchors = Object.entries( plan.anchors ).map( ( [ n, { reach } ] ) => ( { side: Number( n ), reach, polygon: edgeZone( edges[ n - 1 ], reach ) } ) );
	// Behind each wall or trench system, the band its load comes from [P20] 20.86.
	quantities.zones.shored = edges.filter( e => e.method === 'wall' || e.method === 'trench' ).map( e => ( { side: e.n, polygon: edgeZone( e, Math.max( 0.5, toeOut ) ) } ) );
	return quantities;

}

// The strip behind an edge, `reach` out from it.
function edgeZone( edge, reach ) {

	const out = [ - edge.inward[ 0 ] * reach, - edge.inward[ 1 ] * reach ];
	return [ [ ...edge.a ], [ ...edge.b ], [ edge.b[ 0 ] + out[ 0 ], edge.b[ 1 ] + out[ 1 ] ], [ edge.a[ 0 ] + out[ 0 ], edge.a[ 1 ] + out[ 1 ] ] ];

}

// A polygon pit's floor at its narrowest (twice how far its middle is beyond the run in from the
// top), or with no floor, the top's: the cut's narrowest. Its middle is read along its ridge
// (ridgeInside), so an L of 3 m arms is 3 m wide, not the 3.6 m across where the arms meet.
function polygonFloorWidth( geom ) {

	const reach = ridgeInside( geom.points ) + geom.offset;
	return geom.floor ? 2 * ( reach - geom.profile.run ) : 2 * reach;

}

// How far the middle of a polygon is from its edges along most of its length (m), for the trench
// rules: a trench is long and narrow along most of its run, wherever its arms meet or it turns. On
// a grid about a sixth as fine as the polygon is wide, the ridge is the points further in than the
// points either side of them (across, along or diagonally), each found to a tenth of the grid
// round it (along an edge, where the points either side are as far in, isn't the ridge). The ends are left out: points no further from a corner that points outwards than
// twice how far in they are (within about one width of it), where the ridge runs out into the
// corners. The 10th percentile of what's left is the width, so a pinch at one point doesn't make
// a pit a trench but a narrow run a tenth or more of its length does (a dumbbell is read by its
// neck). With nothing left (a square, a circle: all ends), the furthest in (maxInside). Kept for
// each polygon worked out.
const ridges = new WeakMap();
function ridgeInside( points ) {

	if ( ridges.has( points ) ) return ridges.get( points );
	const most = maxInside( points );
	const box = polygonBounds( points );
	const cell = Math.max( Math.min( CELL, most / 3 ), Math.max( box.maxX - box.minX, box.maxY - box.minY ) / 200, 0.01 );
	const nu = Math.floor( ( box.maxX - box.minX ) / cell ) + 3;
	const nv = Math.floor( ( box.maxY - box.minY ) / cell ) + 3;
	const u0 = box.minX - cell, v0 = box.minY - cell;
	const d = new Float64Array( nu * nv );
	for ( let i = 0; i < nu; i ++ ) for ( let j = 0; j < nv; j ++ ) d[ i * nv + j ] = quickDistance( points, u0 + i * cell, v0 + j * cell );
	const n = points.length, turn = winding( points );
	const corners = points.filter( ( p, k ) => {

		const a = points[ ( k + n - 1 ) % n ], b = points[ ( k + 1 ) % n ];
		return ( ( p[ 0 ] - a[ 0 ] ) * ( b[ 1 ] - p[ 1 ] ) - ( p[ 1 ] - a[ 1 ] ) * ( b[ 0 ] - p[ 0 ] ) ) * turn > 0;

	} );
	const widths = [];
	const steps = [ [ 1, 0 ], [ 0, 1 ], [ 1, 1 ], [ 1, - 1 ] ];
	for ( let i = 1; i < nu - 1; i ++ ) for ( let j = 1; j < nv - 1; j ++ ) {

		const here = d[ i * nv + j ];
		if ( here <= 0 ) continue;
		if ( ! steps.some( ( [ di, dj ] ) => {

			const a = d[ ( i + di ) * nv + j + dj ], b = d[ ( i - di ) * nv + j - dj ];
			return here >= Math.max( a, b ) - 1e-9 && here > Math.min( a, b ) + cell / 20;

		} ) ) continue;
		const u = u0 + i * cell, v = v0 + j * cell;
		const end = reach => corners.some( ( [ x, y ] ) => Math.hypot( u - x, v - y ) <= 2 * reach );
		if ( end( here ) ) continue;
		let best = here;
		for ( let a = - 5; a <= 5; a ++ ) for ( let b = - 5; b <= 5; b ++ ) best = Math.max( best, quickDistance( points, u + a * cell / 10, v + b * cell / 10 ) );
		if ( end( best ) ) continue;
		widths.push( best );

	}

	widths.sort( ( a, b ) => a - b );
	const width = widths.length ? widths[ Math.floor( widths.length / 10 ) ] : most;
	ridges.set( points, width );
	return width;

}

// The furthest any point inside the polygon is from its edges (m): found on a 0.5 m grid (coarser
// for a shape over 75 m across, about 150 points along its longer side), then finer and finer round
// the best of it, to about 2.5 cm. Kept for each polygon worked out.
const insides = new WeakMap();
function maxInside( points ) {

	if ( insides.has( points ) ) return insides.get( points );
	const box = polygonBounds( points );
	let cell = Math.max( CELL, Math.max( box.maxX - box.minX, box.maxY - box.minY ) / 150 );
	let samples = [];
	for ( let u = Math.ceil( box.minX / cell ) * cell; u <= box.maxX; u += cell ) for ( let v = Math.ceil( box.minY / cell ) * cell; v <= box.maxY; v += cell ) samples.push( [ u, v, quickDistance( points, u, v ) ] );
	const furthest = ( list, from ) => list.reduce( ( most, sample ) => Math.max( most, sample[ 2 ] ), from );
	let best = furthest( samples, 0 );
	// The furthest point's nearest grid point is within half a cell each way of it, and at most that
	// much (diagonally) less far in: look round every grid point that close to the best, on a grid a
	// fifth as fine, and again until it's fine enough.
	while ( cell > 0.03 ) {

		const near = samples.filter( s => s[ 2 ] > 0 && s[ 2 ] >= best - cell * Math.SQRT1_2 );
		const fine = cell / 5;
		samples = [];
		for ( const [ u, v ] of near ) for ( let i = - 2; i <= 2; i ++ ) for ( let j = - 2; j <= 2; j ++ ) samples.push( [ u + i * fine, v + j * fine, quickDistance( points, u + i * fine, v + j * fine ) ] );
		best = furthest( samples, best );
		cell = fine;

	}

	insides.set( points, best );
	return best;

}

// The strip behind a side along its top edge, `reach` out from it: where its tiebacks reach under,
// or the band its shoring holds.
function anchorZone( geom, side, reach ) {

	const [ a, b ] = neighbours( geom.sides, side );
	const c0 = side.sign * side.top;
	const c1 = side.sign * ( side.top + reach );
	const corners = [ [ - a.top, c0 ], [ b.top, c0 ], [ b.top, c1 ], [ - a.top, c1 ] ];
	return corners.map( ( [ t, c ] ) => side.axis ? [ c, t ] : [ t, c ] );

}

// The same floor dug the other ways: all sloped at the soil's slope, all stepped, all shored.
// [ { method, label, volume, top: { width, length }, area, current } ], the current method's own
// first; [] when the pit has no floor to compare at.
export function compareMethods( params ) {

	const geom = excavationGeometry( params );
	if ( geom.polygon ) return comparePolygon( params, geom );
	const shape = outlines( geom );
	if ( ! shape.floorSize ) return [];
	const floor = { ...params, outline: 'floor', width: shape.floorSize.width, length: shape.floorSize.length, stage: - 1 };
	const options = [
		{ method: 'slope', label: `sloped (${ ratio( SOILS[ params.soil ].slope ) }, soil ${ params.soil === 'wet' ? 'C, wet' : params.soil })`, params: { ...floor, method: 'slope', support: NO_SUPPORT, slopeBy: 'soil' } },
		{ method: 'bench', label: steppedLabel( params, floor ), params: { ...floor, method: 'bench' } },
		{ method: 'shore', label: 'shored', params: { ...floor, method: 'shore', support: params.support !== NO_SUPPORT ? params.support : DEFAULT_WALL } },
	];
	const current = { method: params.method, label: 'as planned', volume: cutVolume( geom ), top: shape.topSize, area: shape.topSize.width * shape.topSize.length, current: true };
	// The way it's already dug isn't compared with itself (but sloped at a ratio of its own is
	// compared with the soil's).
	const same = method => method === params.method && ( method !== 'slope' || slopeOf( params ) === SOILS[ params.soil ].slope );
	return [ current, ...options.filter( o => ! same( o.method ) ).map( ( { method, label, params: p } ) => {

		const g = excavationGeometry( normaliseExcavation( p ) );
		const s = outlines( g );
		return { method, label, volume: cutVolume( g ), top: s.topSize, area: s.topSize.width * s.topSize.length, current: false };

	} ) ];

}

// A polygon's floor dug the other ways it can be: sloped at the soil's slope, or stepped. Worked
// out from the points themselves, the cut moved out by the difference in run when they're the top,
// so each way has the same floor, every piece of it.
function comparePolygon( params, geom ) {

	const shape = outlines( geom );
	// Cut edge by edge, the floor isn't one offset from the points: nothing to compare it fairly with.
	if ( ! shape.floor || geom.mixed ) return [];
	const options = [
		{ method: 'slope', label: `sloped (${ ratio( SOILS[ params.soil ].slope ) }, soil ${ params.soil === 'wet' ? 'C, wet' : params.soil })`, params: { ...params, method: 'slope', support: NO_SUPPORT, slopeBy: 'soil', stage: - 1 } },
		{ method: 'bench', label: steppedLabel( params, { width: polygonFloorWidth( geom ), length: Infinity } ), params: { ...params, method: 'bench', stage: - 1 } },
	];
	const current = { method: params.method, label: 'as planned', volume: cutVolume( geom ), top: shape.topSize, area: shape.topArea, current: true };
	const same = method => method === params.method && ( method !== 'slope' || slopeOf( params ) === SOILS[ params.soil ].slope );
	return [ current, ...options.filter( o => ! same( o.method ) ).map( ( { method, label, params: p } ) => {

		const g = polygonGeometry( p, params.outline === 'floor' ? 0 : polygonProfile( p ).run - geom.profile.run, false );
		const s = outlines( g );
		return { method, label, volume: cutVolume( g ), top: s.topSize, area: s.topArea, current: false };

	} ) ];

}

// Stepped, and why that may not be a fair comparison: WorkSafeBC shows benching only against the
// hard-soil line (OSHA allows none in type C), and not for pits over 3.7 m wide [G20] G20.81.
function steppedLabel( params, floor ) {

	const caveats = [];
	if ( ! SOILS[ params.soil ].benching ) caveats.push( `not for soil ${ params.soil === 'wet' ? 'C, wet' : params.soil }: benching shown for hard soil only` );
	if ( Math.min( floor.width, floor.length ) >= TRENCH_WIDTH ) caveats.push( 'over 3.7 m wide: a QRP\'s design' );
	return caveats.length ? `stepped (${ caveats.join( '; ' ) })` : 'stepped';

}

// Lines for the P panel: how each other way compares with the plan, e.g. "Shored instead: 912 m³
// less cut, top 10.0 × 20.0 m".
export function comparisonText( list ) {

	const [ current, ...others ] = list;
	if ( ! current ) return '';
	return others.map( o => {

		const d = o.volume - current.volume;
		const change = Math.abs( d ) < 0.5 ? 'the same cut' : `${ format( Math.abs( d ) ) } m³ ${ d < 0 ? 'less' : 'more' } cut`;
		return `${ capitalise( o.label ) } instead: ${ change }, top ${ o.top.width.toFixed( 1 ) } × ${ o.top.length.toFixed( 1 ) } m.`;

	} ).join( ' ' );

}

// --- flags -----------------------------------------------------------------------------------------

// What a planner should be told about this excavation: [ { id, level ('stop', 'warn' or 'note'),
// text, source } ]. From the params alone; what's placed round the pit (structures in the adjacent
// band, rail lines, items under the tieback zones) is the section module's to check. Ids the first
// shoring's notes (shoring.js planShoring) already cover are in COVERED, for a readout that shows
// both without saying it twice.
export function excavationFlags( params, geom = excavationGeometry( params ), plan = bracingPlan( params, geom ) ) {

	const flags = [];
	const add = ( id, level, text, source ) => flags.push( { id, level, text, source } );
	const D = geom.depth;
	const soil = SOILS[ params.soil ];
	const shape = outlines( geom );
	// A polygon cut one way is read as one side cut all round ("the sides" in the words), one cut edge
	// by edge by its edges (E1, E2...), and either by its narrowest width (polygonFloorWidth) for the
	// trench rules.
	const allRound = geom.polygon && ! geom.edges;
	const sides = allRound ? [ { ...geom.profile, n: 'all round', system: null } ] : geom.edges ? geom.edges.map( e => ( { ...e, n: `E${ e.n }` } ) ) : geom.sides;
	// 'side 2', 'sides 1 and 3'; 'edge E2', 'edges E1 and E3'.
	const which = list => `${ geom.edges ? 'edge' : 'side' }${ list.length > 1 ? 's' : '' } ${ names( list ) }`;
	const Which = list => capitalise( which( list ) );
	const floorWidth = geom.polygon ? polygonFloorWidth( geom ) : shape.floorSize ? Math.min( shape.floorSize.width, shape.floorSize.length ) : 0;
	const sloped = sides.filter( s => s.method === 'slope' );
	const benched = sides.filter( s => s.method === 'bench' );
	const unsupported = [ ...sloped, ...benched ];
	const names = list => list.map( s => s.n ).join( ', ' );
	const deep = D > SAFE_DEPTH;
	const slope = slopeOf( params );

	if ( deep && sloped.length && slope < STEEPEST ) add( 'too-steep', 'stop', `Over 1.2 m deep with ${ allRound ? 'the sides' : which( sloped ) } steeper than WorkSafeBC allows even in hard, solid soil (3 : 4): slope, bench or shore them before anyone goes in.`, 'WorkSafeBC 20.81(1), Figure 20-1' );
	else if ( deep && sloped.length && slope < soil.slope ) add( 'steeper-than-soil', 'warn', `Sloped at ${ ratio( slope ) }, steeper than the ${ ratio( soil.slope ) } suggested for soil ${ params.soil === 'wet' ? 'C (wet)' : params.soil }: WorkSafeBC asks for slopes that keep the faces stable in the soil there.`, `WorkSafeBC 20.81(1)(b); ${ soil.source }` );
	if ( D > ENGINEERED_DEPTH && unsupported.length ) {

		// Figure 20-1 stops at 6 m, so deeper slopes are a QRP's (20.78(1)(a), 20.81(1)(a)); Figure
		// 20-2's note makes deeper benches a professional engineer's.
		const how = [
			sloped.length ? `${ allRound ? 'the slopes all round' : `the slope${ sloped.length > 1 ? 's' : '' } on ${ which( sloped ) }` } to a QRP's written instructions (20.78(1)(a), 20.81(1)(a))` : '',
			benched.length ? `${ allRound ? 'the benches all round' : `the benches on ${ which( benched ) }` } a professional engineer's design (Figure 20-2)` : '',
		].filter( Boolean );
		add( 'deep-slope', 'warn', `Over 6 m deep, past Figures 20-1 and 20-2: ${ how.join( '; ' ) }.`, `WorkSafeBC 20.78(1)(a), ${ benched.length ? 'Figures 20-1, 20-2' : 'Figure 20-1' }` );

	}
	if ( geom.polygon && params.method === 'shore' && params.support === 'hydraulic' ) add( 'hydraulic-shaped', 'note', 'Hydraulic shores go across a trench, and a shaped pit has none: trench boxes are drawn instead. Pick a system for it.', 'planning default' );
	if ( D > ENGINEERED_DEPTH ) add( 'over-6m', 'warn', plan.walls.length || geom.trench ? 'Over 6 m deep: the shoring is to a professional engineer\'s written design.' : 'Over 6 m deep: dug to a qualified registered professional\'s written instructions.', 'WorkSafeBC 20.78' );

	if ( benched.length && deep ) {

		const side = benched[ 0 ];
		const [ h, w ] = [ round( side.rise, 2 ), round( side.benchWidth, 2 ) ];
		// A riser is an unsupported vertical face: over 1.2 m it fits none of 20.81(1)'s ways, as a
		// slope steeper than 3 : 4 doesn't.
		if ( side.rise > BENCH_HEIGHT + 1e-9 ) add( 'bench-height', 'stop', `Unsupported vertical risers ${ h } m high, over 1.2 m: slope, bench (1.2 m at most) or shore them before anyone goes in.`, 'WorkSafeBC 20.81(1), Figures 20-1, 20-2' );
		// Equal benches narrower than 1.5 risers put the second riser's top inside the 3H:4V line
		// from the toe, which no case of Figure 20-2 allows (Case 3 narrows only the benches above a
		// first one 1.5 times as wide).
		if ( side.steps > 1 && side.benchWidth < BENCH_RATIO * side.rise - 1e-9 ) add( 'bench-width', 'warn', `Benches ${ w } m wide on ${ h } m risers come inside Figure 20-2's 3H:4V line: make them 1.5 times the riser, ${ round( BENCH_RATIO * side.rise, 2 ) } m (Case 3 narrows only the benches above a first bench that wide, with workers at the bottom only).`, 'WorkSafeBC Figure 20-2' );
		if ( ! soil.benching ) add( 'bench-soil', 'warn', 'Benched in soft, sandy or filled ground: WorkSafeBC shows benching against the hard-soil line, and OSHA allows none in type C.', 'WorkSafeBC Figure 20-2; OSHA App. B, for comparison' );
		if ( floorWidth >= TRENCH_WIDTH ) add( 'bench-wide', 'warn', 'WorkSafeBC\'s benching (20.81(1)(c), Figure 20-2) doesn\'t apply over 3.7 m wide: slope or shore it, or have a QRP specify the benches in writing (20.81(1)(a)).', 'WorkSafeBC G20.81' );

	}

	// The tool's default groundwater is an assumption until there's site data: said so.
	const water = params.groundwater === DEFAULT_GROUNDWATER ? `assumed ${ round( params.groundwater, 2 ) } m down: set it from site data` : `${ round( params.groundwater, 2 ) } m down`;
	if ( D > params.groundwater && D > SAFE_DEPTH ) add( 'groundwater', 'warn', `Floor ${ round( D - params.groundwater, 2 ) } m below the groundwater (${ water }): a QRP's written instructions (a PE's with support), or effective dewatering.`, 'WorkSafeBC 20.78(1)(c), G20.78(1)(c)' );
	if ( params.soil === 'wet' && deep ) add( 'wet', 'warn', 'Water coming in: a QRP\'s written instructions (a PE\'s with support, 20.78(2)) unless it\'s dewatered.', 'WorkSafeBC 20.78(1)(c)' );

	if ( plan.walls.length ) add( 'engineered', 'note', 'A professional engineer designs the walls and their support: the sizes, lengths and levels here are rough.', 'WorkSafeBC 20.81(1)(d), G20.81' );
	const below = D > params.groundwater;
	for ( const side of sides ) {

		if ( side.method !== 'wall' ) continue;
		const system = SYSTEMS[ side.system ];
		if ( below && ! system.watertight ) add( `pervious-${ side.n }`, 'warn', `${ Which( [ side ] ) }: water comes through the ${ system.label.toLowerCase() } below the groundwater: dewater, grout, or use sheet or secant piles.`, 'NAVFAC DM 7.02 Table 4; FHWA GEC 4 Table 12' );

	}

	const secant = SYSTEMS[ 'secant-piles' ];
	if ( sides.some( s => s.system === 'secant-piles' ) ) {

		const overlap = secant.diameter - secant.centres;
		const atToe = overlap - 2 * VERTICALITY * ( plan.pileLength[ 'secant-piles' ] ?? D );
		if ( overlap < SECANT_MIN_OVERLAP ) add( 'secant-overlap', 'warn', 'Secant piles overlap less than 75 mm.', 'Lindquist, DFI 2011' );
		else if ( atToe <= 0 ) add( 'secant-toe', 'warn', 'Secant piles this long may drift apart at the toe (1 in 200 each): check drilling tolerance, or use bigger piles.', 'Lindquist, DFI 2011' );

	}

	// (A shaped pit left to an engineer's bracing design is flagged for that instead.)
	const cantilever = plan.walls.length && plan.levels.length === 0 && plan.type !== 'design';
	if ( cantilever && D > CANTILEVER_MAX ) add( 'cantilever', 'stop', `A ${ round( D, 1 ) } m cantilever wall, past the practice limit of about 5.5 m: add struts, rakers or tiebacks.`, 'USACE EM 1110-2-2504 2-4a; Caltrans T&S 7-1' );
	else if ( cantilever && D > BRACE_DEPTH ) add( 'cantilever', 'warn', `A ${ round( D, 1 ) } m cantilever wall: usually braced past about 4 m.`, 'USACE EM 1110-2-2504 2-4a' );

	if ( plan.levels.length && plan.type !== 'classic' ) {

		const levels = plan.levels;
		const gaps = levels.slice( 1 ).map( ( z, i ) => z - levels[ i ] );
		// The pit's own limits; by a railway, CN's tighter ones.
		const railway = '(by a railway, CN\'s criteria ask for 1.5 m and 3 m)';
		const source = 'tool default; CN shoring criteria items 11 to 13 by a railway';
		if ( levels[ 0 ] > PIT_FIRST_LEVEL + 0.05 ) add( 'first-level', 'note', `First level ${ round( levels[ 0 ], 2 ) } m down: usually within 2 m of the top ${ railway }.`, source );
		if ( gaps.some( g => g > PIT_LEVEL_SPACING + 0.05 ) ) add( 'level-gap', 'note', `Levels more than 4.5 m apart ${ railway }.`, source );
		if ( D - levels[ levels.length - 1 ] > PIT_LEVEL_SPACING + 0.05 ) add( 'last-level', 'note', `The last level is ${ round( D - levels[ levels.length - 1 ], 2 ) } m above the floor: usually 4.5 m at most ${ railway }.`, source );

	}

	if ( params.spacing > 0 && plan.levels.length && plan.type !== 'classic' ) {

		const usual = supportSpacing( { spacing: 0 }, plan.type );
		if ( params.spacing > usual + 0.05 ) add( 'spacing', 'note', `Supports ${ round( params.spacing, 2 ) } m apart along the walls (usually about ${ usual } m): the walers span that far between them, so they're bigger.`, 'planning default' );

	}

	if ( plan.dropped.length ) add( 'levels-below', 'note', `Level${ plan.dropped.length > 1 ? 's' : '' } at ${ plan.dropped.join( ', ' ) } m left out: at or below the floor.`, 'planning default' );

	for ( const side of sides ) {

		const n = geom.edges ? Number( String( side.n ).slice( 1 ) ) : side.n;
		if ( side.method === 'wall' && plan.sideTypes[ n ] === 'rakers' && params.bracing === 'struts' ) add( `no-strut-${ side.n }`, 'note', `${ Which( [ side ] ) } has no wall opposite to strut against: rakers instead.`, 'planning default' );

	}

	if ( plan.struts ) {

		if ( plan.struts.span > MAX_STRUT ) add( 'strut-span', 'warn', `Struts ${ round( plan.struts.span, 1 ) } m long: past about 20 m, rakers or tiebacks.`, 'NAVFAC DM 7.02 Table 5' );
		else if ( plan.struts.span > KING_POST_SPAN && plan.type !== 'classic' ) add( 'king-posts', 'note', `Struts ${ round( plan.struts.span, 1 ) } m long, with king posts under them.`, 'planning default' );
		// Walls too close for walers.
		if ( plan.struts.direct ) add( 'too-narrow', 'warn', `${ round( plan.struts.span, 2 ) } m between the walls: no room for walers, so the struts bear on the walls' faces; a trench system may suit better.`, 'planning default' );

	}

	for ( const [ n, { rows } ] of Object.entries( plan.anchors ) ) {

		if ( rows.some( r => r.bondCentre < BOND_COVER ) ) add( `anchor-cover-${ n }`, 'warn', `${ Which( [ { n: geom.edges ? `E${ n }` : n } ] ) }: the top tiebacks' bond zone is under less than 4.5 m of soil: steeper anchors or a lower first level.`, 'FHWA GEC 4 5.3.7' );

	}

	// How far the tiebacks reach under the ground behind the walls: often a neighbour's. One note for
	// the walls whose tiebacks reach about as far (to the metre), not one each.
	const reaching = new Map();
	for ( const [ n, { behind, rows } ] of Object.entries( plan.anchors ) ) {

		if ( ! rows.length ) continue;
		const metresBehind = Math.round( behind );
		reaching.set( metresBehind, [ ...reaching.get( metresBehind ) ?? [], { n: geom.edges ? `E${ n }` : n, id: n } ] );

	}

	// 'All four sides', 'Sides 1 and 3', 'Edges E1, E2 and E3'.
	const reachWhich = list => {

		if ( ! geom.edges && list.length === 4 ) return 'All four sides';
		if ( list.length === 1 ) return Which( list );
		const ns = list.map( s => s.n );
		return `${ geom.edges ? 'Edges' : 'Sides' } ${ ns.slice( 0, - 1 ).join( ', ' ) } and ${ ns.at( - 1 ) }`;

	};
	for ( const [ behind, list ] of reaching ) {

		add( `tieback-reach-${ list[ 0 ].id }`, 'note', `${ reachWhich( list ) }: tiebacks reach about ${ behind } m behind the wall${ list.length > 1 ? 's' : '' }. Under a neighbour's property, a street or utilities they need the owner's permission first (an encroachment agreement or easement; many cities also want them de-tensioned or cut at the end), and every utility located. No room? List ${ list.length > 1 ? 'any' : 'the' } ${ geom.edges ? 'edge' : 'side' } under 'no room for tiebacks': it's struts or rakers then.`, 'tool default (common practice: an anchor easement); WorkSafeBC 20.79 (underground utility services)' );

	}

	// Tiebacks in soft, sandy or filled ground (soil C), or bonded below the groundwater: anchors
	// grouted in soft clay or fill may not hold their load or may creep, so they're bonded in
	// competent ground beyond it, and each one proof- and creep-tested.
	const tied = Object.values( plan.anchors ).flatMap( a => a.rows );
	const soft = params.soil === 'C' || params.soil === 'wet';
	const underWater = tied.some( row => row.bondCentre > params.groundwater );
	if ( tied.length && ( soft || underWater ) ) add( 'tieback-ground', 'note', `Tiebacks ${ soft ? `in soil ${ params.soil === 'wet' ? 'C, wet' : 'C' } (soft, sandy, filled or loose)` : '' }${ soft && underWater ? ', ' : '' }${ underWater ? 'bonded below the groundwater' : '' }: their bond zones have to be in competent ground, past any fill or soft clay (a geotechnical engineer says where), and every anchor proof-tested and creep-tested (PTI). Where there's no competent ground in reach, rakers or struts.`, 'FHWA GEC 4 ch. 4 (ground suitable for anchors); PTI DC35.1 (testing)' );

	for ( const [ n, { reach } ] of Object.entries( plan.rakers ) ) {

		const side = sides[ n - 1 ];
		const across = geom.polygon ? floorWidth : side.axis ? shape.floorSize?.width : shape.floorSize?.length;
		if ( across && reach > across / 2 ) add( `raker-floor-${ n }`, 'note', `${ Which( [ side ] ) }: rakers and kickers take ${ round( reach, 1 ) } m of the floor, over half of it: struts or tiebacks?`, 'planning default; Deep Excavation LLC' );

	}

	if ( Object.keys( plan.rakers ).length ) {

		const bermSlope = 1 / Math.tan( params.rakerAngle * DEG );
		if ( bermSlope < soil.slope ) add( 'berm', 'note', `The berm left for the rakers is cut at ${ ratio( bermSlope ) }, steeper than ${ ratio( soil.slope ) } for the soil: check it stands (safety factor 1.5 while temporary).`, 'NAVFAC DM 7.02 Table 6' );

	}

	if ( geom.trench && ( geom.system === 'hydraulic' ) && ( params.soil === 'C' || params.soil === 'wet' || below ) ) add( 'hydraulic-soil', 'warn', 'Hydraulic shores in type C or wet ground: suppliers\' tables usually don\'t allow it.', 'NAXSA; OSHA App. D, for comparison' );

	// Where the shoring can't follow a shaped pit's outline.
	if ( plan.issues ) flags.push( ...plan.issues );

	if ( floorWidth > 0 && floorWidth < TRENCH_WIDTH && deep ) {

		const long = shape.floorSize ? Math.max( shape.floorSize.width, shape.floorSize.length ) : 0;
		add( 'access', 'note', `A trench: a ladder or ramp within 8 m of anyone in it, ${ Math.max( 1, Math.ceil( long / ( 2 * EXIT_REACH ) ) ) } along this one at least.`, 'WorkSafeBC 20.87(2)' );

	}

	return flags;

}

// Flag ids that shoring.js's own notes (planShoring) already give: its general notes for the first
// excavations' params, and the engineer's note every wall plan has.
export const COVERED = [ 'too-steep', 'over-6m', 'engineered' ];

// --- everything at once, cached --------------------------------------------------------------------

const cache = new Map();

// The whole design for an excavation's params, worked out once for each set of params (the
// readouts ask every frame while a pit digs): { params, geom, plan, stages, stage, quantities,
// flags }. params are normalised first.
export function planExcavation( raw ) {

	const params = normaliseExcavation( raw );
	const key = JSON.stringify( params );
	let design = cache.get( key );
	if ( ! design ) {

		if ( cache.size > 200 ) cache.clear();
		const geom = excavationGeometry( params );
		const plan = bracingPlan( params, geom );
		const stages = excavationStages( params, geom, plan );
		design = { params, geom, plan, stages, stage: currentStage( params, stages ), quantities: excavationQuantities( params, geom, plan ), flags: excavationFlags( params, geom, plan ) };
		cache.set( key, design );

	}

	return design;

}

// --- helpers ---------------------------------------------------------------------------------------

function clamp( value, min, max, fallback ) {

	const n = Number( value );
	return Number.isFinite( n ) ? Math.min( max, Math.max( min, n ) ) : fallback;

}

// 0 (or anything not above zero) for "worked out", else clamped.
function optional( value, min, max ) {

	const n = Number( value );
	return Number.isFinite( n ) && n > 0 ? round( Math.min( max, Math.max( min, n ) ), 2 ) : 0;

}

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}

export function ratio( slope ) {

	return slope === 0 ? 'vertical' : `${ round( slope, 2 ) } : 1`;

}

function format( value ) {

	if ( value >= 100 ) return Math.round( value ).toLocaleString( 'en-CA' );
	return value >= 10 ? value.toFixed( 0 ) : value.toFixed( 1 );

}

function capitalise( text ) {

	return text.charAt( 0 ).toUpperCase() + text.slice( 1 );

}
