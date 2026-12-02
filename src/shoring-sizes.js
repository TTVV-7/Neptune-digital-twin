// Shoring members as they're sold, and the tables behind their limits, for pipe trenches and manhole
// pits: room for the pipe under a trench box's spreaders, aluminium hydraulic shores (rails,
// cylinders, how far apart along the trench and how wide and deep they go), the plywood or FinForm
// sheeting behind them, slide rail posts and panels, sheet pile struts, manhole boxes and braces,
// pipe laying lengths and rough weights. No three.js and no DOM: the trench and manhole designs, the
// shoring plans (trench-shoring.js), the MCP server and the tests all read the same figures.
// docs/shoring.md lists them with their sources.
//
// Sources, as excavation-design.js writes them: [P20] WorkSafeBC OHS Regulation Part 20, [G20] its
// guidelines; [OSHA-D] 29 CFR 1926 Subpart P Appendix D, aluminium hydraulic shoring, for comparison
// only where WorkSafeBC gives no number; makers' data, from suppliers' catalogues; tool default, for
// every value no source sets. Shores, boxes and slide rail are used to their maker's tabulated data
// ([P20] 20.81(1)(f), [G20] G20.81); these figures only lay them out.

import { FT, PANEL } from './box-run.js';
import { SYSTEMS } from './excavation-design.js';

// --- the pipe under the spreaders --------------------------------------------------------------------

// Room over the pipe, to lower it in and drag a box over it (tool default).
export const PIPE_ROOM = 0.15;
// A trench box's lower spreaders, 1.2 m up in a base box as shoring-models.js draws them (about
// 1.1 m clear under them); raised for a bigger pipe up to 2 m in a high-clearance box, as boxes are
// sold with 0.5 to 2 m under the spreaders (makers' data). The spreaders are 6 in pipe (168 mm
// outside, shoring-models.js SPREADER).
export const SPREADER_AT = 1.2;
export const HIGH_SPREADER = 2.0;
export const SPREADER_RADIUS = 0.084;

// --- aluminium hydraulic shores ----------------------------------------------------------------------

// Vertical shores as shoring.js draws them: rails 60 mm off the wall and 90 mm wide (makers' data),
// cylinders 45 mm in radius (the body hydraulicCylinder draws). [OSHA-D] Tables D-1.1 and D-1.2: 2 in
// cylinders up to 8 ft (2.44 m) across, 2 in with oversleeves over 8 up to 12 ft (3.66 m), 3 in
// over 12 up to 15 ft (4.57 m), and no figures wider or deeper than 20 ft (6.1 m). (The plan had
// 2 in to 8 ft and 3 in to 12 ft; the tables' own widths are used here.) The lowest row is raised
// for a big pipe up to 1.2 m above the floor, no more than the tables' 4 ft between rows (tool
// default after [OSHA-D]).
export const HYDRAULIC = { rail: 0.06, railWide: 0.09, span2: 8 * FT, sleeve: 12 * FT, span3: 15 * FT, maxDepth: 20 * FT, lowestMax: 1.2, cylinder: 0.045 };

// How far apart vertical shores stand along the trench, by soil and depth ([OSHA-D] Tables D-1.1,
// soil A: 8 ft to 15 ft deep, 7 ft to 20 ft; D-1.2, soil B: 8 ft to 10 ft deep, 6.5 ft to 15 ft,
// 5.5 ft to 20 ft), in m; deeper than the tables, their deepest row's. null in soil C or wet, where
// the tables have no vertical shores (D-1.3 and D-1.4 use hydraulic waler systems with sheeting).
export function shoreSpacing( soil, depth ) {

	const table = { A: [ [ 15, 8 ], [ Infinity, 7 ] ], B: [ [ 10, 8 ], [ 15, 6.5 ], [ Infinity, 5.5 ] ] }[ soil ];
	if ( ! table ) return null;
	const ft = depth / FT;
	return round( table.find( ( [ upTo ] ) => ft <= upTo + 1e-9 )[ 1 ] * FT, 2 );

}

// Cylinder rows, as depths below the rim: the top one 0.45 m under it, the rest at most 1.2 m (4 ft)
// apart and the lowest 0.75 m above the floor ([OSHA-D], 4 ft vertical spacing; moved from
// shoring.js, which exports it still).
export function cylinderRows( depth ) {

	const top = Math.min( 0.45, depth / 2 );
	if ( depth - top <= 1.2 ) return [ top ];
	const bottom = depth - 0.75;
	const n = Math.ceil( ( bottom - top ) / 1.2 - 0.01 ) + 1;
	return Array.from( { length: n }, ( _, i ) => top + i * ( bottom - top ) / ( n - 1 ) );

}

// --- sheeting behind the rails -----------------------------------------------------------------------

// Plywood 1 1/8 in (28.6 mm) softwood, or FinForm 3/4 in (19 mm) 14-ply birch, in 4 × 8 ft sheets
// ([OSHA-D], its sheeting materials: not structural, it keeps the face from ravelling between the
// shores).
export const SHEETING = { none: 0, plywood: 0.0286, finform: 0.019 };
export const SHEET_SIZE = [ 4 * FT, 8 * FT ];
// Dropdown names -> values.
export const SHEETINGS = { 'none': 'none', 'plywood (28.6 mm)': 'plywood', 'FinForm (19 mm)': 'finform' };

// --- slide rail --------------------------------------------------------------------------------------

// Posts 0.3 m along the wall and 0.25 m deep from it, panels 0.12 m thick standing 0.02 to 0.14 m in
// with a lip on top, stacked 2.4 m (8 ft) with 1.2 m (4 ft) on top as boxStack lays them, as
// shoring.js draws them (makers' data). Bays at most 4 m and at least 2 m, the shortest panel
// (excavation-design.js SLIDE_RAIL_BAY and SLIDE_RAIL_MIN; common catalogues, tool default). Roller
// struts (carriages between facing posts) 0.11 m in radius, the top one 0.9 m under the rim, a second
// over the pipe deeper than 4 m, spanning up to 6 m (tool default, as shoring.js). About 7.5 m deep at
// most (makers' data).
export const SLIDE_RAIL = { post: 0.25, postWide: 0.3, panel: 0.12, panelIn: 0.14, bay: 4, minBay: 2, strutSpan: 6, strutRadius: 0.11, topStrut: 0.9, maxDepth: 7.5, deepStruts: 4 };

// --- sheet piles in a trench -------------------------------------------------------------------------

// Room between the walers to lower the pipe past them (tool default), and the struts' 324 mm pipe
// (shoring.js draws them 0.16 in radius).
export const WALER_ROOM = 0.1;
export const STRUT_RADIUS = 0.162;

// --- manhole pits ------------------------------------------------------------------------------------

// Manhole boxes: four-sided steel shields 6 to 16 ft inside a side, in 2 ft steps (tool default,
// common rental fleets: check the supplier); a pipe cut-out in a base panel up to 1.5 m wide and
// 1.2 m high (tool default, makers' cut-out panels).
export const MANHOLE_BOX = { step: 2 * FT, least: 6 * FT, most: 16 * FT, cutWide: 1.5, cutHigh: 1.2 };
// A hydraulic manhole brace: aluminium walers 0.1 m deep, for pits up to 12 ft (3.66 m) a side, a
// cylinder across each corner of each frame (tool default after makers' manhole braces and [OSHA-D]:
// check the maker's tabulated data).
export const BRACE = { waler: 0.1, most: 12 * FT };

// --- pipe laying lengths -----------------------------------------------------------------------------

// The common laying lengths: PVC sewer 14 ft, HDPE 20 ft, RCP 8 ft (tool default); custom pipe and
// duct banks have none.
export const PIPE_LENGTHS = { pvc: 14 * FT, hdpe: 20 * FT, rcp: 8 * FT };

// --- weights -----------------------------------------------------------------------------------------

// Rough weights (kg): per metre of a Z-sheet 0.6 m wide, of a W360 waler and a W610 (W610x125), of strut pipe (324, 508 and
// 610 mm, by span), of a tieback's strand, and a tieback's head (shoring.js's own, moved here). Then
// per m² of slide rail panel, per metre of slide rail post, per metre of roller strut, per m² of
// trench box panel, per metre of hydraulic shore rail, per cylinder (shoring.js's inline figures,
// named), per sheet of plywood and FinForm, and per metre of brace waler (tool default).
export const KG = { sheet: 65, waler: 100, waler610: 125, strut: [ [ 12, 97 ], [ 20, 150 ], [ Infinity, 200 ] ], strand: 5, head: 30, railPanel: 120, railPost: 200, railStrut: 90, boxPanel: 105, shoreRail: 5, cylinder: 12, plywood: 20, finform: 15, braceWaler: 8 };

// --- room for the wall -------------------------------------------------------------------------------

// How much each side of a trench the system's wall takes up, m: a box's panel, a shore's rail and its
// sheeting, a slide rail post, a sheet pile's inner flange (the cut line runs down the sheets'
// middle). 0 for sloped or stepped sides.
export function wallRoom( method, sheeting = 'none' ) {

	if ( method === 'box' ) return PANEL;
	if ( method === 'hydraulic' ) return HYDRAULIC.rail + ( SHEETING[ sheeting ] ?? 0 );
	if ( method === 'slide-rail' ) return SLIDE_RAIL.post;
	if ( method === 'sheet-piles' ) return SYSTEMS[ 'sheet-piles' ].inner;
	return 0;

}

// How high over the floor the lowest spreader, cylinder or strut must clear: the bedding, the pipe or
// duct bank's outside height and PIPE_ROOM over it.
export function pipeNeed( { bedding, height } ) {

	return bedding + height + PIPE_ROOM;

}

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}
