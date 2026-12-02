// Concrete, formwork and falsework as they're sold and specified, and the tables behind their limits:
// units, the concrete (strength, exposure classes and their least strengths, unit weight, waste,
// ordering), plywood and lumber with their design values, form ties, aluminium and gang panels, pipe
// braces, footing boards and stakes, slab beams, shores and frames, column clamps and tubes, the
// spacing steps forms are laid out in, and the three-span checks every sheathing, stud and waler is
// sized by. No three.js and no DOM, and it imports nothing: the concrete designs (concrete-design.js,
// formwork-design.js), the MCP server and the tests all read the same figures. docs/concrete.md lists
// them with their sources.
//
// Sources, as the plan writes them:
//   [A23.1]  CSA A23.1-19, concrete materials and methods (exposure Table 1, durability Table 2)
//   [S269.1] CSA S269.1-16, falsework and formwork; [S269.3] CSA S269.3-M92 (R2013), concrete formwork
//   [ACI347] ACI 347R-14, Guide to Formwork for Concrete (pressure, loads, bracing)
//   [APA]    APA Concrete Forming (V345): Plyform's design values and method
//   [NDS]    the AWC NDS Supplement, Table 4A (visually graded dimension lumber)
//   [SP4]    ACI SP-4, Formwork for Concrete (the three-span method)
//   makers' data, from suppliers' catalogues; tool default, for every value no source sets.
// "(verify)" marks a figure taken from the plan that's still to be checked against the source's own
// table; docs/concrete.md lists them under "To check".

// --- units ---------------------------------------------------------------------------------------

export const INCH = 0.0254;
export const FT = 0.3048;
// A pound-force per square inch, in pascals; a pound-force, in newtons.
export const PSI = 6894.757;
export const LBF = 4.448222;
// A cubic yard (m³), a square foot (m²) and a pound (kg).
export const YD3 = 0.764555;
export const FT2 = 0.09290304;
export const LB = 0.45359237;
// Gravity (m/s²).
export const G = 9.81;

// --- the concrete ---------------------------------------------------------------------------------

// Specified strengths, f'c (MPa), with the psi a US crew knows them by (tool default: the usual
// ready-mix strengths).
export const FC = {
	'20 MPa (2900 psi)': 20,
	'25 MPa (3600 psi)': 25,
	'30 MPa (4350 psi)': 30,
	'32 MPa (4650 psi)': 32,
	'35 MPa (5100 psi)': 35,
	'40 MPa (5800 psi)': 40,
	'45 MPa (6500 psi)': 45,
	'50 MPa (7250 psi)': 50,
};

// Exposure classes [A23.1] Table 1, in plain words, and the least f'c each needs [A23.1] Table 2
// (verify): at 28 days unless `days` says 56. `group` is the cover's: N none, F freezing and
// thawing, S sulphates, C chlorides.
export const EXPOSURES = {
	N: { label: 'N: not exposed to chlorides, freezing or sulphates (interior, below frost)', fc: 0, group: 'N' },
	'F-2': { label: 'F-2: freezing and thawing, not saturated, no salts (exterior walls, columns)', fc: 25, group: 'F' },
	'F-1': { label: 'F-1: freezing and thawing while saturated, no salts (pool decks, patios)', fc: 30, group: 'F' },
	'S-3': { label: 'S-3: moderate sulphates in the soil or water', fc: 30, days: 56, group: 'S' },
	'S-2': { label: 'S-2: severe sulphates', fc: 32, days: 56, group: 'S' },
	'S-1': { label: 'S-1: very severe sulphates', fc: 35, days: 56, group: 'S' },
	'C-4': { label: 'C-4: plain concrete, chlorides, no freezing (underground parking slab on grade)', fc: 25, days: 56, group: 'C' },
	'C-3': { label: 'C-3: continuously submerged, chlorides (marine footings)', fc: 30, days: 56, group: 'C' },
	'C-2': { label: 'C-2: plain concrete, chlorides and freezing (sidewalks, curbs, garage floors)', fc: 32, group: 'C' },
	'C-1': { label: 'C-1: reinforced, chlorides with or without freezing (parking decks, ramps, bridge decks)', fc: 35, days: 56, group: 'C' },
	'C-XL': { label: 'C-XL: reinforced, chlorides, extremely severe (long-life marine, salted decks)', fc: 50, days: 56, group: 'C' },
};
// Dropdown names -> values.
export const EXPOSURE_OPTIONS = Object.fromEntries( Object.entries( EXPOSURES ).map( ( [ key, e ] ) => [ e.label, key ] ) );

// Normal-density concrete, kg/m³ (tool default; 1800 to 2500 takes in structural lightweight and
// heavy mixes). [ACI347] works in 150 pcf (2400 kg/m³).
export const DENSITY = 2400;
// Ordered over the neat volume, %: 5 for formed work, 10 cast against the earth (overbreak and an
// uneven bottom) (tool default).
export const WASTE = { formed: 5, earth: 10 };
// The largest aggregate, mm: 20 mm (3/4 in) (tool default).
export const AGGREGATE = 20;
// Ready-mix is batched to the quarter cubic metre (tool default).
const ORDER_STEP = 0.25;

// What to order for a volume (m³): up to the next 0.25 m³.
export function orderOf( m3 ) {

	return Math.ceil( m3 / ORDER_STEP - 1e-9 ) * ORDER_STEP;

}

// A slab's dead load, kPa, `t` m thick: reinforced concrete at 24 kN/m³ for 2400 kg/m³, in step with
// its density ([ACI347] 4.2.1 takes 150 pcf, 23.6 kN/m³; 24 rounds it up for the steel).
export function slabDeadLoad( t, density = DENSITY ) {

	return 24 * density / 2400 * t;

}

// --- sheathing --------------------------------------------------------------------------------------

// Plywood per metre of its width, worked out from the per-foot section and the psi of [APA] V345's
// tables, so those are the numbers written down: M (N·m per m), EI (N·m² per m) and V (N per m), with
// its strength axis (face grain) across the supports.
function plyOf( { Fb, E, Fs, S, I, IbQ } ) {

	return {
		M: Fb * S * LBF * INCH / FT,
		EI: E * I * LBF * INCH * INCH / FT,
		V: Fs * IbQ * LBF / FT,
	};

}

// 3/4 in Plyform Class I [APA] V345 (verify): Fb 1930 psi, E 1,650,000 psi, rolling shear 72 psi; per
// foot of width S 0.455 in³, I 0.199 in⁴, Ib/Q 7.187 in². Douglas fir form ply 18.5 mm (CSA O121)
// takes the same figures until its maker's are checked.
const PLYFORM = { Fb: 1930, E: 1.65e6, Fs: 72, S: 0.455, I: 0.199, IbQ: 7.187 };
export const PLY = {
	plyform: { label: '3/4 in Plyform Class I', thick: 0.019, ...plyOf( PLYFORM ) },
	formply: { label: '18.5 mm form ply (CSA O121)', thick: 0.0185, ...plyOf( PLYFORM ) },
};
export const PLY_OPTIONS = Object.fromEntries( Object.entries( PLY ).map( ( [ key, p ] ) => [ p.label, key ] ) );
// A sheet, 4 × 8 ft (1.22 × 2.44 m).
export const SHEET_SIZE = [ 4 * FT, 8 * FT ];

// --- lumber -----------------------------------------------------------------------------------------

// Dressed sizes (m) and the size factor CF on bending [NDS] Table 4A, S-P-F No.1/No.2.
export const LUMBER = {
	'2x4': { b: 0.038, d: 0.089, CF: 1.5 },
	'2x6': { b: 0.038, d: 0.14, CF: 1.3 },
	'2x8': { b: 0.038, d: 0.184, CF: 1.2 },
	'2x10': { b: 0.038, d: 0.235, CF: 1.1 },
	'2x12': { b: 0.038, d: 0.286, CF: 1.0 },
};
export const STUD_OPTIONS = { '2x4': '2x4', '2x6': '2x6' };
// S-P-F No.1/No.2 [NDS] Table 4A (verify), psi: bending Fb, shear Fv, E; CD 1.25 for formwork's
// seven-day load, Cr 1.15 for members side by side sharing it (studs, joists), not walers. No wet
// service factor CM, on purpose (tool default): form lumber is re-used and kept dry between pours,
// wet only at its face for the hours the concrete's green. [NDS] 4A's CM (Fb 0.85, Fv 0.97, E 0.9),
// which [SP4]'s tables allow for, would take about 10 to 15 % off the studs' and walers' spans;
// docs/concrete.md says so, for whoever checks the forms.
export const SPF = { Fb: 875, Fv: 135, E: 1.4e6, CD: 1.25, Cr: 1.15 };

// A lumber member on edge (bending about its depth d), `plies` side by side (a double waler 2):
// { M (N·m), EI (N·m²), V (N), d (m) }.
export function lumberMember( size, { plies = 1, repetitive = false } = {} ) {

	const { b, d, CF } = LUMBER[ size ] ?? LUMBER[ '2x4' ];
	const Fb = SPF.Fb * SPF.CD * CF * ( repetitive ? SPF.Cr : 1 ) * PSI;
	const Fv = SPF.Fv * SPF.CD * PSI;
	return {
		M: plies * Fb * b * d * d / 6,
		EI: plies * SPF.E * PSI * b * d ** 3 / 12,
		V: plies * 2 / 3 * Fv * b * d,
		d,
	};

}

// --- ties -------------------------------------------------------------------------------------------

// Form ties' safe working loads, kN, at [ACI347]'s factor of 2 on their ultimate (makers' data,
// verify each). `rod` is the drawn rod's diameter (m); `cone` whether it's set back in a cone (a coil
// tie or she-bolt leaves a hole to patch; a snap tie breaks back).
export const TIES = {
	snap: { label: 'standard snap tie', swl: 10.0, rod: 0.006, cone: false },
	'snap-heavy': { label: 'heavy snap tie', swl: 14.9, rod: 0.0075, cone: false },
	coil: { label: '1/2 in coil tie', swl: 26.7, rod: 0.0127, cone: true },
	'she-bolt': { label: '3/4 in she-bolt', swl: 40.0, rod: 0.019, cone: true },
	// Gang panels' through-rods.
	rod: { label: '15 mm tie rod', swl: 90, rod: 0.015, cone: true },
};
export const TIE_OPTIONS = { 'standard snap tie (10.0 kN)': 'snap', 'heavy snap tie (14.9 kN)': 'snap-heavy', '1/2 in coil tie (26.7 kN)': 'coil', '3/4 in she-bolt (40.0 kN)': 'she-bolt' };

// --- panels -----------------------------------------------------------------------------------------

// Modular wall panels (makers' data, verify): hand-set aluminium panels 0.61 m (2 ft) wide, 2.44 m
// (8 ft) tall with 4, 3 and 2 ft fillers to make up the height, rated 50 kPa (1,050 psf) with ties every 0.61 m along and up; crane-set steel-framed
// gang panels 2.4 m wide, 2.7 and 1.2 m tall, rated 80 kPa with 15 mm rods 0.9 m along and 1.2 m up.
// `depth` is the panel's frame out from the face, `tie` the tie it takes.
export const PANELS = {
	'hand-set': { label: 'hand-set aluminium panels', rating: 50, width: 2 * FT, heights: [ 8 * FT, 4 * FT, 3 * FT, 2 * FT ], ties: [ 2 * FT, 2 * FT ], depth: 0.076, tie: 'panel', swl: 22 },
	gang: { label: 'crane-set gang panels', rating: 80, width: 2.4, heights: [ 2.7, 1.2 ], ties: [ 0.9, 1.2 ], depth: 0.16, tie: 'rod', swl: TIES.rod.swl },
};
// Fillers at a run's ends are no narrower than this (m); a shorter run is one filler (tool default).
export const FILLER_LEAST = 0.05;

// --- bracing ----------------------------------------------------------------------------------------

// Pipe braces (push-pull props) [ACI347] 4.3, makers' data for the prop (verify): at 60° to the
// ground, fixed 2/3 of the way up; each carries 10 kN along it; the wall's lateral load the larger of
// 1.46 kN/m at the top (100 lb/ft) and a 0.72 kPa (15 psf) wind; at most 3 m apart, rounded down to
// 0.3 m; none on walls 1.2 m tall or less (kickers and stakes, tool default).
export const BRACE = { angle: 60, at: 2 / 3, swl: 10, most: 3, step: 0.3, top: 1.46, wind: 0.72, least: 1.2, pipe: 0.048, plate: 0.15 };

// --- footing forms ----------------------------------------------------------------------------------

// Side boards on edge [ depth (m), size ], the smallest that reaches the footing's depth; deeper, a
// 2x12 under the least board that makes up the rest, to 0.6 m (tool default after [SP4]). 2x4 stakes
// outside every 1.2 m (4 ft), driven 0.45 m; a 2x4 spreader across the top every 1.2 m.
export const BOARDS = [ [ 0.184, '2x8' ], [ 0.235, '2x10' ], [ 0.286, '2x12' ] ];
export const STAKE = { at: 4 * FT, driven: 0.45 };
export const SPREADER_AT = 4 * FT;
export const BOARD_MOST = 0.6;
// A stake gets a kicker to the ground outside it where the footing's deeper than this (tool default).
export const KICKED_OVER = 0.3;

// --- slab falsework (Section 2) -----------------------------------------------------------------

// Aluminium joists and stringers (makers' data, verify against the supplier's span charts), and H20
// engineered wood beams for both: depth (m), M (N·m), V (N), EI (N·m²), kg per m.
const H20 = { d: 0.2, M: 5000, V: 11000, EI: 450e3, kg: 5.2 };
export const BEAMS = {
	aluminium: { joist: { d: 0.165, M: 7000, V: 20000, EI: 600e3, kg: 3.3 }, stringer: { d: 0.225, M: 14000, V: 35000, EI: 1700e3, kg: 5.4 } },
	timber: { joist: H20, stringer: H20 },
};
// The deck's construction loads, kPa [ACI347] 4.2.1, [S269.1] (verify): forms, live (motorized
// buggies heavier), and the least total.
export const FORM_LOAD = 0.5;
export const LIVE = { normal: 2.4, buggies: 3.6 };
export const LEAST_LOAD = { normal: 4.8, buggies: 6.0 };
// Post shores (makers' data, verify): steel, 20 kN at any extension in three sizes (m); aluminium, 45 kN.
export const SHORES = { steel: { swl: 20, sizes: [ [ 1.8, 3.0 ], [ 2.2, 3.5 ], [ 2.6, 4.0 ] ] }, aluminium: { swl: 45, sizes: [ [ 1.5, 6.0 ] ] } };
// Frame towers (makers' data, verify): 1.22 m wide, 1.83 m tall, cross-braced 2.13 m apart (1.52 m
// where needed), 22 kN a leg, screw jacks and U-heads 0.05 to 0.45 m. Stacked from 1.83 m frames
// with 1.22 m (4 ft) and 0.91 m (3 ft) frames to make up the height, as the makers sell them; the
// legs 48 mm (1.9 in) tube. A U-head is set out this far where the stack leaves it the choice.
export const FRAMES = { width: 4 * FT, height: 6 * FT, heights: [ 6 * FT, 4 * FT, 3 * FT ], braces: [ 7 * FT, 5 * FT ], leg: 22, jack: [ 0.05, 0.45 ], tube: 0.048 };
// Frame rows stand this far apart (m, tool default), the joists spanning the gap.
export const FRAME_GAPS = [ 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4 ];
// Shore lines start this far in from the slab's edge, joists this far (tool default); sills are 2x10,
// laid flat under two shores each. The deck runs this far out past the slab's edge to carry the edge
// form and its brackets, which stand every EDGE_BRACKET along it (tool default).
export const EDGE_IN = 0.3;
export const JOIST_IN = 0.1;
export const SILL = '2x10';
export const DECK_OUT = 0.2;
export const EDGE_BRACKET = 0.6;
// An edge form stands this far over the slab's top (m, tool default).
export const EDGE_OVER = 0.05;

// --- column forms (Section 2) -------------------------------------------------------------------

// Steel column clamps (makers' data, verify): 22 kN a side bar, for columns to 0.9 m (36 in) across;
// at most 0.61 m apart, the first 0.15 m up.
export const CLAMP = { side: 22, most: 36 * INCH, first: 0.15, widest: 2 * FT };
// Modular steel column forms and two-piece round steel forms, rated 100 kPa (makers' data, verify).
export const COLUMN_FORMS = { steel: { rating: 100 }, 'steel-round': { rating: 100 } };
// Fibre tubes (Sonotube-type), inches across; taller or wider than TUBE_CHECK, a check of the maker's
// pour rate and bracing (makers' data, verify).
export const TUBES = [ 6, 8, 10, 12, 14, 16, 18, 20, 24, 30, 36, 42, 48 ];
export const TUBE_CHECK = { height: 3.6, across: 1.2 };

// --- spacing steps ------------------------------------------------------------------------------

// Each spacing is the largest of its steps within its limit, m (tool default: the steps crews lay
// out at; 12, 16 and 24 in divide a 4 × 8 sheet, and the studs' 10 in is there for high pressures,
// where dropping from 12 straight to 8 in would put in more studs than the ply needs).
const inches = list => list.map( n => n * INCH );
export const STEPS = {
	studs: inches( [ 8, 10, 12, 16, 24 ] ),
	walers: inches( [ 12, 18, 24, 30, 36 ] ),
	ties: inches( [ 12, 16, 24, 32, 36, 48 ] ),
	clamps: inches( [ 6, 8, 12, 16, 18, 24 ] ),
	joists: inches( [ 12, 16, 24 ] ),
	stringers: [ 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 3.0 ],
	shores: [ 0.9, 1.2, 1.5, 1.8, 2.1, 2.4 ],
};
// How far a form may deflect, as a fraction of its span, by the concrete surface it leaves [ACI347]
// 3.1 (surface classes), [APA]: L / 360 for a class A or B surface (exposed, architectural or
// finished work), L / 270 for class C (buried or covered: foundation walls below grade, footings).
export const DEFLECTION = { 'A-B': 360, C: 270 };
export const SURFACE_OPTIONS = { 'class A/B, exposed (deflection L/360)': 'A-B', 'class C, buried or covered (L/270)': 'C' };

// The bottom waler 0.15 m up, the top one within 0.3 m of the top (tool default).
export const WALER_ENDS = { bottom: 0.15, top: 0.3 };

// --- three spans --------------------------------------------------------------------------------

// The longest span (m) of a member over three or more equal spans under a uniform load `w` (N per m)
// that passes [SP4] / [APA]'s checks: bending M = w L² / 10, shear V = 0.6 w L on the clear span (the
// span less `support`: the ply's stud, 0.038, or for lumber 2 d, the load within d of each support
// left out) and deflection w L⁴ / ( 145 E I ) at most L / `limit` (360 for a class A or B surface,
// 270 for class C, DEFLECTION). `member` is { M, V, EI }: { span, bending, shear, deflection,
// governs }, each the span that check alone allows.
export function spanLimit( w, member, { support = 0, limit = 360 } = {} ) {

	const bending = Math.sqrt( 10 * member.M / w );
	const shear = member.V / ( 0.6 * w ) + support;
	const deflection = Math.cbrt( 145 * member.EI / ( limit * w ) );
	const span = Math.min( bending, shear, deflection );
	return { span, bending, shear, deflection, governs: span === bending ? 'bending' : span === shear ? 'shear' : 'deflection' };

}

// The largest step at or under `length`, or null where none is.
export function stepDown( length, steps ) {

	let best = null;
	for ( const step of steps ) if ( step <= length + 1e-9 ) best = step;
	return best;

}
