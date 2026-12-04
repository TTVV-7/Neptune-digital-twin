// Reinforcing bars in both systems and the detailing rules that place them: metric bars 10M to 55M
// (CSA G30.18) and US bars #3 to #18 (ASTM A615), their soft conversions, hooks and bends, stock
// lengths, cover by exposure, and development, lap, hook and compression lengths by CSA A23.3 or ACI
// 318. No three.js and no DOM: the rebar design (rebar-design.js, Section 3), the MCP server and the
// tests read the same figures. docs/concrete.md lists them with their sources.
//
// Sources: [G30.18] CSA G30.18 (sizes, areas, masses; 400R / 400W); ASTM A615 (US bars, Grade 60);
// [A23.1] CSA A23.1-19 (cover Table 17, hooks and bends Table 16, bar spacing 6.6.5); [A23.3] CSA
// A23.3-19 clause 12 (development and splices); [ACI318] ACI 318-19 (cover 20.5.1.3, development
// 25.4, splices 25.5, hooks 25.3); tool default for every value no source sets. "(verify)" marks a
// figure still to be checked against the source's own table.
//
// Lengths are returned in metres; cover in millimetres, as it's specified. Strengths f'c are MPa
// for both codes (the ACI formulas convert to psi).

import { FT, INCH } from './concrete-sizes.js';

// A megapascal in psi.
const MPA_PSI = 145.038;

// Bars: diameter (m), area (mm²), mass (kg/m) and the code they're sized in [G30.18], ASTM A615. US
// bars' diameters are their nominal inches (#3 to #8 an eighth of an inch per number), exactly, as
// the ACI formulas take them; their areas are the nominal in² the tables round them to.
const bar = ( db, area, kg, code ) => ( { db: db / 1000, area, kg, code } );
const us = ( inches, area, kg ) => bar( inches * 25.4, area, kg, 'aci' );
export const BARS = {
	'10M': bar( 11.3, 100, 0.785, 'csa' ),
	'15M': bar( 16.0, 200, 1.570, 'csa' ),
	'20M': bar( 19.5, 300, 2.355, 'csa' ),
	'25M': bar( 25.2, 500, 3.925, 'csa' ),
	'30M': bar( 29.9, 700, 5.495, 'csa' ),
	'35M': bar( 35.7, 1000, 7.850, 'csa' ),
	'45M': bar( 43.7, 1500, 11.775, 'csa' ),
	'55M': bar( 56.4, 2500, 19.625, 'csa' ),
	'#3': us( 0.375, 71, 0.560 ),
	'#4': us( 0.5, 129, 0.994 ),
	'#5': us( 0.625, 199, 1.552 ),
	'#6': us( 0.75, 284, 2.235 ),
	'#7': us( 0.875, 387, 3.042 ),
	'#8': us( 1.0, 510, 3.973 ),
	'#9': us( 1.128, 645, 5.060 ),
	'#10': us( 1.27, 819, 6.404 ),
	'#11': us( 1.41, 1006, 7.907 ),
	'#14': us( 1.693, 1452, 11.38 ),
	'#18': us( 2.257, 2581, 20.24 ),
};

// Dropdown names -> sizes for a code: '15M' or '#5 (16 mm)'.
export function BAR_OPTIONS( code = 'csa' ) {

	return Object.fromEntries( Object.entries( BARS ).filter( ( [ , b ] ) => b.code === code ).map( ( [ size, b ] ) => [ code === 'aci' ? `${ size } (${ Math.round( b.db * 1000 ) } mm)` : size, size ] ) );

}

// A size's bar, or the code's 15M / #5 where it isn't one.
export function barOf( size ) {

	return BARS[ size ] ?? BARS[ '15M' ];

}

// The usual soft conversions between the systems (tool default).
const TO_ACI = { '10M': '#3', '15M': '#5', '20M': '#6', '25M': '#8', '30M': '#9', '35M': '#11', '45M': '#14', '55M': '#18' };
const TO_CSA = { '#3': '10M', '#4': '10M', '#5': '15M', '#6': '20M', '#7': '20M', '#8': '25M', '#9': '30M', '#10': '30M', '#11': '35M', '#14': '45M', '#18': '55M' };

// The size in `code`'s system nearest `size`.
export function softConvert( size, code ) {

	if ( ! BARS[ size ] ) return code === 'aci' ? '#5' : '15M';
	if ( BARS[ size ].code === code ) return size;
	return code === 'aci' ? TO_ACI[ size ] : TO_CSA[ size ];

}

// Yield strength, MPa: 400R / 400W [G30.18]; US Grade 60 (420 MPa, worked in psi as 60,000).
export const FY = { csa: 400, aci: 420 };
const FY_PSI = 60000;
// Stock lengths (m): 12 m metric, 40 ft US; longer runs are lapped (tool default).
export const STOCK = { csa: 12, aci: 40 * FT };

// --- hooks and bends ----------------------------------------------------------------------------

// A standard hook's straight extension past the bend (m) [A23.1] Table 16 (verify), [ACI318] 25.3:
// 90°: 12 db, a tie's or stirrup's (`tie`) 6 db on 10M to 15M (#3 to #5), at least 75 mm (3 in)
// [ACI318] 25.3.2; 180°: 4 db, at least 60 mm (2.5 in); a tie or stirrup's 135°: 6 db, at least 75 mm
// (3 in).
export function hookLeg( size, angle = 90, { tie = false } = {} ) {

	const { db, code } = barOf( size );
	if ( angle === 180 ) return Math.max( 4 * db, code === 'aci' ? 2.5 * INCH : 0.06 );
	if ( angle === 135 ) return Math.max( 6 * db, code === 'aci' ? 3 * INCH : 0.075 );
	// A tie's or stirrup's 90° hook on 10M to 15M (#3 to #5): 6 db, at least 75 mm (3 in).
	if ( tie && db * 1000 <= 16.5 ) return Math.max( 6 * db, code === 'aci' ? 3 * INCH : 0.075 );
	return 12 * db;

}

// The least inside bend diameter (m), for drawing [ACI318] 25.3: #3-#8 6 db, #9-#11 8 db, #14 and
// #18 10 db, ties #3-#5 4 db; metric bars by the same multiples by size ([A23.1] Table 16's mm
// figures to check).
export function bendDiameter( size, { tie = false } = {} ) {

	const { db } = barOf( size );
	const mm = db * 1000;
	if ( tie && mm <= 16.5 ) return 4 * db;
	if ( mm <= 26 ) return 6 * db;
	if ( mm <= 36 ) return 8 * db;
	return 10 * db;

}

// --- cover --------------------------------------------------------------------------------------

// The least cover (mm). CSA [A23.1] Table 17 (verify): cast against and permanently exposed to earth
// 75; else slabs and walls N 20, F and S 40, C 60, beams and columns N 30, F and S 40, C 60; and at
// least the bar's diameter (1.5 db for F and S, 2 db for C), up to the next mm. ACI [ACI318] Table
// 20.5.1.3.1: cast against earth 3 in; exposed to weather or earth #6 and up 2 in, #5 and smaller
// 1.5 in; not exposed, slabs and walls 0.75 in (#11 and smaller, 1.5 in #14 and #18), beams and
// columns 1.5 in. `exposure` is an [A23.1] class (concrete-sizes.js EXPOSURES): for ACI, any class
// but N is weather or earth.
export function coverFor( { code = 'csa', exposure = 'N', member = 'slab-wall', face = 'formed', size = '15M' } ) {

	const { db } = barOf( size );
	const group = exposure === 'N' ? 'N' : exposure.charAt( 0 );
	if ( code === 'aci' ) {

		const mm = inches => Math.round( inches * 25.4 * 10 ) / 10;
		if ( face === 'earth' ) return mm( 3 );
		if ( group !== 'N' ) return mm( db * 1000 > 17 ? 2 : 1.5 );
		if ( member === 'beam-column' ) return mm( 1.5 );
		return mm( db * 1000 > 40 ? 1.5 : 0.75 );

	}

	if ( face === 'earth' ) return 75;
	const table = member === 'beam-column' ? { N: 30, F: 40, S: 40, C: 60 } : { N: 20, F: 40, S: 40, C: 60 };
	const times = { N: 1, F: 1.5, S: 1.5, C: 2 }[ group ] ?? 1;
	return Math.max( table[ group ] ?? table.N, Math.ceil( times * db * 1000 - 1e-6 ) );

}

// --- development and splices --------------------------------------------------------------------

// √f'c in MPa as the codes cap it: 8 MPa [A23.3] 12.1.2; 100 psi [ACI318] 25.4.1.4 (√(psi)).
const rootCsa = fc => Math.min( 8, Math.sqrt( fc ) );
const rootAci = fc => Math.min( 100, Math.sqrt( fc * MPA_PSI ) );
const up = ( length, step ) => Math.ceil( length / step - 1e-6 ) * step;

// The tension development length (m), uncoated bars in normal-density concrete. CSA [A23.3] 12.2.3:
// 0.45 k1 k2 k3 k4 ( fy / √f'c ) db, k1 1.3 for top bars, k4 0.8 for 20M and smaller, at least 300
// mm. ACI [ACI318] 25.4.2.3: fy ψt db / ( 25 λ √f'c ) for #6 and smaller, / 20 for #7 and larger (the
// table's 25 already takes in the smaller bars' 0.8), ψt 1.3 for top bars, at least 12 in.
export function developmentLength( size, { code = barOf( size ).code, fc = 25, top = false } = {} ) {

	const { db } = barOf( size );
	if ( code === 'aci' ) {

		const k = db * 1000 <= 20 ? 25 : 20;
		return Math.max( 12 * INCH, FY_PSI * ( top ? 1.3 : 1 ) * db / ( k * rootAci( fc ) ) );

	}

	const k4 = db * 1000 <= 20 ? 0.8 : 1;
	return Math.max( 0.3, 0.45 * ( top ? 1.3 : 1 ) * k4 * FY.csa / rootCsa( fc ) * db );

}

// A class B tension lap (m): 1.3 ld [A23.3] 12.15, [ACI318] 25.5.2, up to the next 25 mm (CSA) or
// inch (ACI).
export function lapLength( size, opts = {} ) {

	const code = opts.code ?? barOf( size ).code;
	return up( 1.3 * developmentLength( size, { ...opts, code } ), code === 'aci' ? INCH : 0.025 );

}

// A compression lap (m), a column's verticals: CSA 0.073 fy db, at least 300 mm [A23.3] 12.16; ACI
// 0.0005 fy db (fy in psi), at least 12 in [ACI318] 25.5.5; rounded up as laps are.
export function compressionLap( size, { code = barOf( size ).code } = {} ) {

	const { db } = barOf( size );
	if ( code === 'aci' ) return up( Math.max( 12 * INCH, 0.0005 * FY_PSI * db ), INCH );
	return up( Math.max( 0.3, 0.073 * FY.csa * db ), 0.025 );

}

// A standard hook's embedment (m), from the critical section to the hook's outside. CSA [A23.3]
// 12.5: 100 db / √f'c × fy / 400, × 0.7 where the side cover is 60 mm and the cover past the hook 50
// mm (`confined`: in a footing it is), at least 8 db and 150 mm. ACI [ACI318] 25.4.3 in 318-14's form
// (verify against 318-19's): 0.02 fy db / √f'c, × 0.7 likewise, at least 8 db and 6 in.
export function hookEmbedment( size, { code = barOf( size ).code, fc = 25, confined = true } = {} ) {

	const { db } = barOf( size );
	const k = confined ? 0.7 : 1;
	if ( code === 'aci' ) return Math.max( 8 * db, 6 * INCH, k * 0.02 * FY_PSI * db / rootAci( fc ) );
	return Math.max( 8 * db, 0.15, k * 100 * db / rootCsa( fc ) * FY.csa / 400 );

}

// The compression development length (m), a column's dowels. CSA [A23.3] 12.3: 0.24 fy db / √f'c,
// at least 0.044 fy db and 200 mm. ACI [ACI318] 25.4.9: 0.02 fy db / √f'c, at least 0.0003 fy db and
// 8 in.
export function compressionDevelopment( size, { code = barOf( size ).code, fc = 25 } = {} ) {

	const { db } = barOf( size );
	if ( code === 'aci' ) return Math.max( 8 * INCH, 0.02 * FY_PSI * db / rootAci( fc ), 0.0003 * FY_PSI * db );
	return Math.max( 0.2, 0.24 * FY.csa * db / rootCsa( fc ), 0.044 * FY.csa * db );

}

// --- spacing ------------------------------------------------------------------------------------

// The least clear spacing between parallel bars (m). CSA [A23.1] 6.6.5.2: 1.4 db, 1.4 × the largest
// aggregate, 30 mm. ACI [ACI318] 25.2: 1 in, db, 4/3 × the aggregate; a column's verticals 1.5 in and
// 1.5 db. `aggregate` in mm.
export function clearSpacing( size, { code = barOf( size ).code, aggregate = 20, column = false } = {} ) {

	const { db } = barOf( size );
	const agg = aggregate / 1000;
	if ( code === 'aci' ) return column ? Math.max( 1.5 * INCH, 1.5 * db, 4 / 3 * agg ) : Math.max( INCH, db, 4 / 3 * agg );
	return Math.max( 1.4 * db, 1.4 * agg, 0.03 );

}

// --- sizes in words -----------------------------------------------------------------------------

// A size (m) as a pour's code writes it, for its checks, notes and replies: whole millimetres by
// CSA ("625 mm"); by ACI inches to the eighth under 3 ft ("24-5/8 in", "1-1/2 in", "3/4 in") and
// feet and inches from 3 ft ("4'-2""). `code` is 'aci', or anything else for CSA.
export function sizeText( m, code = 'csa' ) {

	if ( code !== 'aci' ) return `${ Math.round( m * 1000 ) } mm`;
	const eighths = Math.round( m / INCH * 8 );
	if ( eighths >= 36 * 8 ) {

		let inches = Math.round( eighths / 8 );
		const feet = Math.floor( inches / 12 );
		inches -= feet * 12;
		return `${ feet }'-${ inches }"`;

	}

	const whole = Math.floor( eighths / 8 );
	let n = eighths - whole * 8;
	let d = 8;
	while ( n && n % 2 === 0 ) {

		n /= 2;
		d /= 2;

	}

	const fraction = n ? `${ n }/${ d }` : '';
	return `${ whole && fraction ? `${ whole }-${ fraction }` : whole || fraction || 0 } in`;

}

// A size rounded up to the step a depth or length is given in: 25 mm by CSA, an inch by ACI.
export function roundUpSize( m, code = 'csa' ) {

	return up( m, code === 'aci' ? INCH : 0.025 );

}

// Steel for a width (mm² a metre) as the code writes it: "667 mm²/m"; by ACI in² a foot, "0.32 in²/ft".
export function steelText( mm2PerM, code = 'csa' ) {

	return code === 'aci' ? `${ ( mm2PerM / 645.16 * FT ).toFixed( 2 ) } in²/ft` : `${ Math.round( mm2PerM ) } mm²/m`;

}
