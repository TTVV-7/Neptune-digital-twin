// The design of a concrete pour, worked out from its params: footings (a strip along a path, open or
// round a loop, or a pad), walls (along a path, on the ground, at a level or on the strip footing
// they're drawn over), suspended slabs (an outline at a soffit level, with drop panels) and columns
// (square, rectangular or round, on the ground, at a level or on a pad footing). Each kind's params (defaults, clamping, saving only what's set), its shape
// (the outline, volume and the form contact area), its levels, the concrete to order, the links (a
// wall standing on a footing), and the flags that aren't the forms'. No scene, no DOM and no
// three.js, so the editor (concrete.js), the MCP server and the tests (scripts/test-concrete.mjs) all
// use the same numbers. The forms are formwork-design.js's; docs/concrete.md explains both.
//
// A planning aid, not structural design: nothing here sizes a footing for bearing, a wall or slab for
// its loads or a column for its axial load. The concrete's volume and areas are the drawn shape's, neat.
//
// Frames. A pour's points ([ [ u, v ], ... ], `params.points`) are metres from the item's origin as
// if it faced north: u east, v north, as a trench's are. A path's last point the same as its first
// makes a loop (a wall round a pit). A slab's points are its outline, closed (the last joins the
// first without repeating it). A pad or a column is centred on the origin, `width` across u and
// `length` along v. Levels are metres above the project's site point.

import { DEFLECTION, DENSITY, EXPOSURES, FC, WASTE, YD3, orderOf } from './concrete-sizes.js';
import { CEMENTS, PLACEMENTS } from './form-pressure.js';
import { MAX_POINTS, MIN_POINTS, insidePolygon, isSimple, perimeter, polygonArea, polygonBounds } from './polygon.js';
import { nearestOnPath, pathOf } from './trench-design.js';
import { BARS, sizeText, softConvert } from './rebar-sizes.js';
import { EXTRUDE, extrudePourShape } from './extrude-shape.js';

export const FOOTING = 'footing';
export const WALL = 'concrete-wall';
export const SLAB = 'slab';
export const COLUMN = 'column';
// Labels: F1, W1, S1, C1...
export const PREFIX = { footing: 'F', 'concrete-wall': 'W', slab: 'S', column: 'C' };

// A wall's path within this of its footing's edge still stands on it (m).
const ON_FOOTING = 0.05;
// A bend turning more than this (degrees) is drawn bevelled rather than mitred, and flagged.
const SHARPEST = 150;
// A wall thinner than this has no room for a curtain of bars and two covers (tool default).
const THINNEST = 0.15;
// A suspended slab thinner than this is flagged (tool default: under 100 mm there's little room for
// two mats and their cover).
const SLAB_THINNEST = 0.1;
// A column taller than this many times its least side gets a note that it's slender (tool default).
const SLENDER = 10;
// A round column's outline is drawn with this many sides.
const ROUND_SIDES = 48;
// Drops (drop panels): each side 0.3 to 10 m, 0.05 to 1 m deep, at most 50 a slab; a drop at a
// column reaches a sixth of the span each way and projects a quarter of the slab's thickness under
// it, at least 0.1 m ([ACI318] 8.2.4, verify; CSA A23.3 13.2.5's equivalent).
const DROP = { least: 0.3, most: 10, shallowest: 0.05, deepest: 1, count: 50, reach: 1 / 6, project: 1 / 4, depth: 0.1 };
// Bars: at most this many in a line (a strip's along it) and round a column, and spaced this far
// apart at the least and the most (m) (tool default).
const BAR_COUNT = 20;
const COLUMN_BARS = 64;
const BAR_SPACING = { least: 0.05, most: 1 };

// --- dropdowns -----------------------------------------------------------------------------------

export const FOOTING_SHAPES = { 'strip, along a path': 'strip', 'pad': 'pad' };
export const FOOTING_FORMS = { 'lumber side boards on stakes': 'lumber', 'ply forms (studs, walers, ties)': 'ply', 'none: cast against the earth': 'earth' };
export const WALL_FORMS = { 'job-built ply (studs, walers, ties)': 'job-built', 'hand-set aluminium panels': 'hand-set', 'crane-set gang panels': 'gang' };
export const LEVEL_BY = { 'on the ground under it': 'ground', 'at a level': 'level', 'on the existing work it\'s drawn over': 'footing' };
export const WALL_LEVEL_BY = { 'on the ground under it': 'ground', 'at a level': 'level', 'on the footing or existing work it\'s drawn over': 'footing' };
export const BRACE_SIDES = { 'right of the path (first to last)': 'right', 'left of the path': 'left', 'none (held another way)': 'none' };
export const CODES = { 'CSA (metric bars, A23.1 / A23.3)': 'csa', 'ACI 318 (# bars)': 'aci' };
// A pour's status: new (to be poured: the default, formed, barred and ordered), existing (in place:
// drawn for reference, hatched grey) or demo (to be demolished: drawn red). Existing and demo pours
// have no forms, bars, order or form pressure.
export const STATUSES = { 'new: to be poured': 'new', 'existing: in place': 'existing', 'demo: to be demolished': 'demo' };
export const isExisting = params => params?.status === 'existing' || params?.status === 'demo';
export const STAGES = { 'bars only (no forms)': 'bars', 'formed, bars in': 'formed', 'poured, forms on': 'poured', 'stripped': 'stripped' };
export const SLAB_LEVEL_BY = { 'its soffit a height over the ground': 'height', 'its soffit at a level': 'level' };
export const SLAB_SUPPORTS = { 'steel post shores (20 kN)': 'post-shores', 'aluminium post shores (45 kN)': 'alu-shores', 'frame towers (22 kN a leg)': 'frames', 'on grade (edge forms only)': 'on-grade' };
export const BEAM_OPTIONS = { 'aluminium joists and stringers': 'aluminium', 'timber H20 beams': 'timber' };
export const COLUMN_SECTIONS = { 'square': 'square', 'rectangular': 'rect', 'round': 'round' };
export const COLUMN_LEVEL_BY = { 'on the ground under it': 'ground', 'at a level': 'level', 'on the pad footing or existing work it\'s on': 'footing' };
// A column's forms, for its section.
export function COLUMN_FORMS( section ) {

	return section === 'round'
		? { 'fibre tube (Sonotube-type)': 'tube', 'two-piece round steel form': 'steel-round' }
		: { 'job-built ply with column clamps': 'job-built', 'modular steel forms': 'steel' };

}

const FC_VALUES = Object.values( FC );

// --- params --------------------------------------------------------------------------------------

// What each key means when it's missing, for a kind (and, where one key's default hangs on another,
// its params: a round column's forms): the save leaves out keys at these values, so a pour placed by
// its tool saves only its points (or its shape), its label and what's been changed.
export function defaultsFor( kind, params = {} ) {

	// Dowels drilled and epoxied into existing work (dowel-design.js): their size and spacing.
	// Given (add_concrete's dowels, the P panel): how many (0: by their spacing), how deep and how far
	// out (0: typical), the adhesive, where (dowelFace: '' as worked out, 'top', or faces by number)
	// and into what (dowelInto: its id, '' for what it stands on or is cast against). Its pour (a
	// group: takeoff's), and grout on its top (m thick, 0 for none).
	const shared = { label: '', fc: 25, exposure: 'N', code: 'csa', cover: 0, aggregate: 20, waste: null, stage: 'formed', status: 'new', against: [], dowelSize: softConvert( '15M', params.code === 'aci' ? 'aci' : 'csa' ), dowelAt: 0.4, dowelCount: 0, dowelEmbed: 0, dowelProjection: 0, adhesive: 'epoxy', dowelFace: '', dowelInto: '', pour: '', grout: 0 };
	const pour = { rate: 1.5, temp: 10, density: DENSITY, cement: 'gu', placement: 'top' };
	// The bars' sizes are the code's: 15M, or #5 by ACI 318 (rebar-sizes.js softConvert).
	const bar = size => softConvert( size, params.code === 'aci' ? 'aci' : 'csa' );
	if ( kind === SLAB ) {

		return { ...shared, fc: 30, thickness: 0.2, levelBy: 'height', height: 3, soffit: null, support: 'post-shores', beams: 'aluminium', buggies: false, reshores: 0, drops: [], botSize: bar( '15M' ), botAt: 0.3, topSize: bar( '15M' ), topAt: 0 };

	}

	if ( kind === COLUMN ) {

		return { ...shared, fc: 30, section: 'square', width: 0.4, length: 0.4, height: 3, levelBy: 'ground', bottom: null, on: '', forms: params.section === 'round' ? 'tube' : 'job-built', surface: 'A-B', ...pour, placement: 'full-head', barCount: 8, barSize: bar( '25M' ), tieSize: bar( '10M' ), tieAt: 0, tieType: 'ties', lapAbove: 'auto' };

	}

	if ( kind === WALL ) {

		return { ...shared, exposure: 'F-2', thickness: 0.2, height: 2.4, levelBy: 'ground', bottom: null, on: '', forms: 'job-built', ply: 'plyform', stud: '2x4', waler: '2x4', tie: 'snap', braces: 'right', surface: 'A-B', ...pour, vertSize: bar( '15M' ), vertAt: 0.4, horizSize: bar( '15M' ), horizAt: 0.4, curtains: 0, dowels: true };

	}

	return { ...shared, shape: 'strip', width: 0.6, length: 1.5, depth: 0.3, levelBy: 'ground', bottom: null, on: '', forms: 'lumber', surface: 'C', ...pour, longSize: bar( '15M' ), longCount: 2, crossSize: bar( '10M' ), crossAt: 0, topCount: 0, matSize: bar( '15M' ), matAt: 0.3, topMatAt: 0, dowelGrid: false };

}

// The params the tools give a new pour: shown poured, its forms on (the concrete in them, as an
// extruded pour's), a stage of its own; one saved without a stage shows formed, as it did.
export function newFootingParams( points, label = '' ) {

	return { label, points, stage: NEW_STAGE };

}

export function newPadParams( label = '' ) {

	return { label, shape: 'pad', stage: NEW_STAGE };

}

export function newWallParams( points, label = '' ) {

	return { label, points, stage: NEW_STAGE };

}

export function newSlabParams( points, label = '' ) {

	return { label, points, stage: NEW_STAGE };

}

export function newColumnParams( label = '' ) {

	return { label, stage: NEW_STAGE };

}

// What a new pour is shown as (add_concrete's too).
export const NEW_STAGE = 'poured';

// Shown formed or before (bars only, formed, or poured with its forms on): a footing is poured and
// stripped before a wall or column is formed on it, and shown so when one's put on it.
export const unstripped = stage => stage === 'bars' || stage === 'formed' || stage === 'poured';

// Whether a path ends where it starts: a loop.
export function isLoop( points ) {

	if ( ! Array.isArray( points ) || points.length < 4 ) return false;
	const [ a, b ] = [ points[ 0 ], points[ points.length - 1 ] ];
	return a[ 0 ] === b[ 0 ] && a[ 1 ] === b[ 1 ];

}

// The keys every kind shares, clamped.
function sharedKeys( p, d ) {

	return {
		label: typeof p.label === 'string' ? p.label.trim().slice( 0, 12 ) : '',
		fc: FC_VALUES.includes( Number( p.fc ) ) ? Number( p.fc ) : d.fc,
		exposure: Object.hasOwn( EXPOSURES, p.exposure ) ? p.exposure : d.exposure,
		code: p.code === 'aci' ? 'aci' : 'csa',
		cover: Math.round( clamp( p.cover, 0, 150, 0 ) ),
		aggregate: Math.round( clamp( p.aggregate, 10, 40, d.aggregate ) ),
		waste: p.waste === null || p.waste === undefined || p.waste === '' ? null : round( clamp( p.waste, 0, 25, 5 ), 1 ),
		stage: Object.values( STAGES ).includes( p.stage ) ? p.stage : d.stage,
		status: Object.values( STATUSES ).includes( p.status ) ? p.status : 'new',
		// Faces cast against existing work or the earth (against-design.js): 'all', or their numbers.
		against: againstOf( p.against ),
		...barKeys( p, d, { dowelSize: 'size', dowelAt: 'spacing' } ),
		dowelCount: Math.round( clamp( p.dowelCount, 0, 500, 0 ) ),
		dowelEmbed: round( clamp( p.dowelEmbed, 0, 3, 0 ), 3 ),
		dowelProjection: round( clamp( p.dowelProjection, 0, 3, 0 ), 3 ),
		adhesive: Object.hasOwn( ADHESIVES, p.adhesive ) ? p.adhesive : 'epoxy',
		dowelFace: dowelFaceOf( p.dowelFace ),
		dowelInto: linkId( p.dowelInto ),
		pour: typeof p.pour === 'string' ? p.pour.trim().slice( 0, 24 ) : '',
		grout: round( clamp( p.grout, 0, 0.2, 0 ), 3 ),
	};

}

// The surface the forms leave, its class setting how far they may deflect: A-B (exposed) or C.
const surfaceOf = ( p, d ) => Object.hasOwn( DEFLECTION, p.surface ) ? p.surface : d.surface;

// The pour's keys (how fast, how warm, how heavy, what cement, how placed), clamped.
function pourKeys( p, d ) {

	return {
		rate: round( clamp( p.rate, 0.1, 10, d.rate ), 2 ),
		temp: round( clamp( p.temp, - 10, 40, d.temp ), 1 ),
		density: Math.round( clamp( p.density, 1800, 2500, d.density ) ),
		cement: Object.values( CEMENTS ).includes( p.cement ) ? p.cement : d.cement,
		placement: Object.values( PLACEMENTS ).includes( p.placement ) ? p.placement : d.placement,
	};

}

// The bars' keys, clamped: `keys` maps each to what it is. A size is one of the code's, a size in the
// other system soft-converted to it (so switching the code converts every size in the pour); a count
// 0 to BAR_COUNT; a spacing 0 (none, or a column's ties at the most the code allows) or BAR_SPACING's
// range, to the millimetre.
function barKeys( p, d, keys ) {

	const code = p.code === 'aci' ? 'aci' : 'csa';
	const out = {};
	for ( const [ key, what ] of Object.entries( keys ) ) {

		if ( what === 'size' ) out[ key ] = BARS[ p[ key ] ] ? softConvert( p[ key ], code ) : d[ key ];
		else if ( what === 'count' ) out[ key ] = Math.round( clamp( p[ key ], 0, BAR_COUNT, d[ key ] ) );
		else out[ key ] = Number( p[ key ] ) === 0 && p[ key ] !== null && p[ key ] !== '' ? 0 : round( clamp( p[ key ], BAR_SPACING.least, BAR_SPACING.most, d[ key ] ), 3 );

	}

	return out;

}

// A footing's params with defaults filled in and clamped. Cheap, and never throws. A strip whose
// points are fewer than two keeps a stub; a pad keeps whatever points it had, unused, so switching
// back loses nothing.
export function normaliseFooting( p = {} ) {

	const d = defaultsFor( FOOTING, p );
	const shape = p.shape === 'pad' ? 'pad' : 'strip';
	const points = pathPoints( p.points ) ?? ( shape === 'strip' ? [ [ 0, - 1.5 ], [ 0, 1.5 ] ] : null );
	return {
		...sharedKeys( p, d ),
		shape,
		points,
		width: round( clamp( p.width, 0.2, 10, d.width ), 3 ),
		length: round( clamp( p.length, 0.2, 20, d.length ), 3 ),
		depth: round( clamp( p.depth, 0.1, 3, d.depth ), 3 ),
		levelBy: Object.values( LEVEL_BY ).includes( p.levelBy ) ? p.levelBy : 'ground',
		bottom: level( p.bottom ),
		// The existing work it stands on (levelBy 'footing'): its id.
		on: linkId( p.on ),
		forms: Object.values( FOOTING_FORMS ).includes( p.forms ) ? p.forms : d.forms,
		surface: surfaceOf( p, d ),
		...pourKeys( p, d ),
		...barKeys( p, d, { longSize: 'size', longCount: 'count', crossSize: 'size', crossAt: 'spacing', topCount: 'count', matSize: 'size', matAt: 'spacing', topMatAt: 'spacing' } ),
		// Its epoxied dowels into existing work it stands on as a grid over its plan, not round its edge.
		dowelGrid: p.dowelGrid === true,
		...( shape === 'pad' ? { faceOrder: faceOrderOf( p ) } : {} ),
	};

}

// A wall's params, likewise.
export function normaliseWall( p = {} ) {

	const d = defaultsFor( WALL, p );
	return {
		...sharedKeys( p, d ),
		points: pathPoints( p.points ) ?? [ [ 0, - 1.5 ], [ 0, 1.5 ] ],
		thickness: round( clamp( p.thickness, 0.1, 1.5, d.thickness ), 3 ),
		height: round( clamp( p.height, 0.3, 12, d.height ), 3 ),
		levelBy: Object.values( WALL_LEVEL_BY ).includes( p.levelBy ) ? p.levelBy : 'ground',
		bottom: level( p.bottom ),
		on: linkId( p.on ),
		forms: Object.values( WALL_FORMS ).includes( p.forms ) ? p.forms : d.forms,
		ply: p.ply === 'formply' ? 'formply' : 'plyform',
		stud: p.stud === '2x6' ? '2x6' : '2x4',
		waler: p.waler === '2x6' ? '2x6' : '2x4',
		tie: [ 'snap', 'snap-heavy', 'coil', 'she-bolt' ].includes( p.tie ) ? p.tie : d.tie,
		braces: Object.values( BRACE_SIDES ).includes( p.braces ) ? p.braces : d.braces,
		surface: surfaceOf( p, d ),
		...pourKeys( p, d ),
		...barKeys( p, d, { vertSize: 'size', vertAt: 'spacing', horizSize: 'size', horizAt: 'spacing' } ),
		curtains: [ 1, 2 ].includes( Number( p.curtains ) ) ? Number( p.curtains ) : 0,
		dowels: p.dowels !== false,
	};

}

// A slab's params, likewise. Its outline keeps 3 to 50 points that make a simple polygon (else a
// 10 m square: the handles never let it get there, resize.valid); its drops are clamped, and one
// whose middle isn't inside the outline goes.
export function normaliseSlab( p = {} ) {

	const d = defaultsFor( SLAB, p );
	let points = pathPoints( p.points );
	if ( points && points.length > 3 && points[ 0 ][ 0 ] === points[ points.length - 1 ][ 0 ] && points[ 0 ][ 1 ] === points[ points.length - 1 ][ 1 ] ) points = points.slice( 0, - 1 );
	if ( ! points || points.length < MIN_POINTS || ! isSimple( points ) ) points = [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ] ];
	return {
		...sharedKeys( p, d ),
		points,
		thickness: round( clamp( p.thickness, 0.075, 1.5, d.thickness ), 3 ),
		levelBy: p.levelBy === 'level' ? 'level' : 'height',
		height: round( clamp( p.height, 0.5, 30, d.height ), 3 ),
		soffit: level( p.soffit ),
		support: Object.values( SLAB_SUPPORTS ).includes( p.support ) ? p.support : d.support,
		beams: p.beams === 'timber' ? 'timber' : 'aluminium',
		buggies: p.buggies === true,
		reshores: Math.round( clamp( p.reshores, 0, 3, 0 ) ),
		drops: dropsOf( p.drops, points ),
		...barKeys( p, d, { botSize: 'size', botAt: 'spacing', topSize: 'size', topAt: 'spacing' } ),
	};

}

// A column's params, likewise. Its forms follow its section: a square one's forms on a round column
// turn to a tube, and back.
export function normaliseColumn( p = {} ) {

	const section = Object.values( COLUMN_SECTIONS ).includes( p.section ) ? p.section : 'square';
	const d = defaultsFor( COLUMN, { section, code: p.code } );
	const width = round( clamp( p.width, 0.15, 3, d.width ), 3 );
	return {
		...sharedKeys( p, d ),
		section,
		width,
		// A square or round column's other side is its width.
		length: section === 'rect' ? round( clamp( p.length, 0.15, 3, d.length ), 3 ) : width,
		height: round( clamp( p.height, 0.3, 15, d.height ), 3 ),
		levelBy: Object.values( COLUMN_LEVEL_BY ).includes( p.levelBy ) ? p.levelBy : 'ground',
		bottom: level( p.bottom ),
		on: linkId( p.on ),
		forms: Object.values( COLUMN_FORMS( section ) ).includes( p.forms ) ? p.forms : d.forms,
		surface: surfaceOf( p, d ),
		...pourKeys( p, d ),
		barCount: Math.round( clamp( p.barCount, 0, COLUMN_BARS, d.barCount ) ),
		...barKeys( p, d, { barSize: 'size', tieSize: 'size', tieAt: 'spacing' } ),
		tieType: section === 'round' && p.tieType === 'spiral' ? 'spiral' : 'ties',
		// 'auto': lapped above unless grout or anchor rods are on its top (rebar-design.js lapsAbove);
		// true or false as set.
		lapAbove: p.lapAbove === false || p.lapAbove === true ? p.lapAbove : 'auto',
		...( section !== 'round' ? { faceOrder: faceOrderOf( p ) } : {} ),
	};

}

// The params as they're saved: the points always (where it has them), every other key only where it
// differs from what its absence means (a slab's drops only where it has some).
function saveOf( kind, params ) {

	const d = defaultsFor( kind, params );
	const out = {};
	for ( const [ key, value ] of Object.entries( params ) ) {

		if ( key === 'points' ) {

			if ( value ) out.points = value;
			continue;

		}

		if ( ( key === 'drops' || key === 'against' || key === 'dowelFace' ) && Array.isArray( value ) && ! value.length ) continue;
		// A pad's or column's face order: saved only as 'front' with faces named (none: the old order).
		if ( key === 'faceOrder' ) {

			if ( value === 'front' && Array.isArray( params.against ) && params.against.length ) out.faceOrder = value;
			continue;

		}
		// A square or round column's length is its width: not saved.
		if ( kind === COLUMN && key === 'length' && params.section !== 'rect' ) continue;
		if ( Object.hasOwn( d, key ) && d[ key ] === value ) continue;
		out[ key ] = value;

	}

	return out;

}

export const saveFooting = params => saveOf( FOOTING, params );
export const saveWall = params => saveOf( WALL, params );
export const saveSlab = params => saveOf( SLAB, params );
export const saveColumn = params => saveOf( COLUMN, params );

// The next label for a kind: its prefix and one more than the highest number already taken by it
// ("F1", "F2"..., "W1"...).
export function nextLabel( kind, labels ) {

	const prefix = PREFIX[ kind ] ?? 'F';
	const pattern = new RegExp( `^${ prefix }(\\d+)$`, 'i' );
	const taken = labels.map( label => pattern.exec( String( label ?? '' ).trim() ) ).filter( Boolean ).map( m => Number( m[ 1 ] ) );
	return `${ prefix }${ Math.max( 0, ...taken ) + 1 }`;

}

// --- shape ---------------------------------------------------------------------------------------

// A path offset `d` to its right (going first to last; negative to the left), mitred at the bends:
// [ [ u, v ], ... ], two points at a bend sharper than SHARPEST (bevelled). A loop's (its last point
// its first) wraps round, without repeating its first point.
export function offsetPath( points, d ) {

	const loop = isLoop( points );
	const list = loop ? points.slice( 0, - 1 ) : points;
	const n = list.length;
	const right = ( a, b ) => {

		const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
		return [ ( b[ 1 ] - a[ 1 ] ) / length, - ( b[ 0 ] - a[ 0 ] ) / length ];

	};
	const out = [];
	const limit = Math.cos( SHARPEST * Math.PI / 180 );
	for ( let i = 0; i < n; i ++ ) {

		const p = list[ i ];
		const before = loop || i > 0 ? right( list[ ( i - 1 + n ) % n ], p ) : null;
		const after = loop || i < n - 1 ? right( p, list[ ( i + 1 ) % n ] ) : null;
		const [ n1, n2 ] = [ before ?? after, after ?? before ];
		const dot = n1[ 0 ] * n2[ 0 ] + n1[ 1 ] * n2[ 1 ];
		if ( dot < limit ) {

			out.push( [ p[ 0 ] + n1[ 0 ] * d, p[ 1 ] + n1[ 1 ] * d ], [ p[ 0 ] + n2[ 0 ] * d, p[ 1 ] + n2[ 1 ] * d ] );
			continue;

		}

		const k = d / ( 1 + dot );
		out.push( [ p[ 0 ] + ( n1[ 0 ] + n2[ 0 ] ) * k, p[ 1 ] + ( n1[ 1 ] + n2[ 1 ] ) * k ] );

	}

	return out;

}

// How many of a path's bends turn more than SHARPEST degrees.
export function sharpBends( points ) {

	const loop = isLoop( points );
	const list = loop ? points.slice( 0, - 1 ) : points;
	const n = list.length;
	let count = 0;
	for ( let i = loop ? 0 : 1; i < ( loop ? n : n - 1 ); i ++ ) {

		const [ a, p, b ] = [ list[ ( i - 1 + n ) % n ], list[ i ], list[ ( i + 1 ) % n ] ];
		const [ ux, uy ] = [ p[ 0 ] - a[ 0 ], p[ 1 ] - a[ 1 ] ];
		const [ vx, vy ] = [ b[ 0 ] - p[ 0 ], b[ 1 ] - p[ 1 ] ];
		const turn = Math.abs( Math.atan2( ux * vy - uy * vx, ux * vx + uy * vy ) ) * 180 / Math.PI;
		if ( turn > SHARPEST ) count ++;

	}

	return count;

}

// A strip's outline, `width` across its path, mitred at the bends: [ ring ] for an open path (its
// right side first to last, then its left side back), [ outer, inner ] for a loop (the right side's
// ring and the left side's: which is outside depends on which way round it was drawn).
export function stripOutline( points, width ) {

	const right = offsetPath( points, width / 2 );
	const left = offsetPath( points, - width / 2 );
	if ( isLoop( points ) ) return [ right, left ];
	return [ [ ...right, ...left.reverse() ] ];

}

// A pad's outline, centred on its origin: [ ring ].
export function padOutline( params ) {

	const [ hw, hl ] = [ params.width / 2, params.length / 2 ];
	return [ [ [ - hw, - hl ], [ hw, - hl ], [ hw, hl ], [ - hw, hl ] ] ];

}

// A column's outline, centred on its origin: [ ring ]: a square or rectangle, or a round one's circle
// of ROUND_SIDES sides.
export function columnOutline( params ) {

	if ( params.section === 'round' ) {

		const r = params.width / 2;
		return [ Array.from( { length: ROUND_SIDES }, ( _, k ) => [ r * Math.cos( 2 * Math.PI * k / ROUND_SIDES ), r * Math.sin( 2 * Math.PI * k / ROUND_SIDES ) ] ) ];

	}

	return padOutline( { width: params.width, length: columnLength( params ) } );

}

// A column's side along v: a square one's is its width.
export function columnLength( params ) {

	return params.section === 'rect' ? params.length : params.width;

}

// A drop's outline [ u, v, width, length, depth ] as a ring.
export function dropOutline( [ u, v, w, l ] ) {

	return [ [ u - w / 2, v - l / 2 ], [ u + w / 2, v - l / 2 ], [ u + w / 2, v + l / 2 ], [ u - w / 2, v + l / 2 ] ];

}

// What a pour is, on plan and in the air: { length (its centreline, m), area (on plan, m²), volume
// (neat, m³), contact (the form face against the concrete, m²), ends (formed ends: 0 for a loop or a
// pad), outline (rings, as stripOutline), legs (the path's), height (its top above its bottom) }.
// A strip or a wall's area is its width times its centreline's length (the mitres add and take away
// the same); a footing cast against the earth has no contact area.
export function pourShape( kind, params ) {

	// An extruded pour's tier (extrude-design.js), for against-design.js.
	if ( kind === EXTRUDE ) return extrudePourShape( params );

	// A slab: its deck, its edges (thickness all round) and its drops' sides; on grade, its edges only.
	// { ..., deckArea, perimeter, edges, drops (their contact) }.
	if ( kind === SLAB ) {

		const area = polygonArea( params.points );
		const around = perimeter( params.points );
		const t = params.thickness;
		const drops = params.drops.reduce( ( sum, [ , , w, l, depth ] ) => sum + 2 * ( w + l ) * depth, 0 );
		const dropVolume = params.drops.reduce( ( sum, [ , , w, l, depth ] ) => sum + w * l * depth, 0 );
		const onGrade = params.support === 'on-grade';
		const edges = around * t;
		return {
			length: around,
			area,
			volume: area * t + dropVolume,
			contact: onGrade ? edges : area + edges + drops,
			deckArea: onGrade ? 0 : area,
			perimeter: around,
			edges,
			drops: onGrade ? 0 : drops,
			ends: 0,
			outline: [ params.points ],
			legs: [],
			height: t,
		};

	}

	// A column: its section times its height, its contact its perimeter times its height.
	if ( kind === COLUMN ) {

		const { width, height } = params;
		const circle = params.section === 'round';
		const length = columnLength( params );
		const area = circle ? Math.PI * width * width / 4 : width * length;
		const around = circle ? Math.PI * width : 2 * ( width + length );
		return { length: 0, area, volume: area * height, contact: around * height, perimeter: around, ends: 0, outline: columnOutline( params ), legs: [], height };

	}

	if ( kind === FOOTING && params.shape === 'pad' ) {

		const { width, length, depth } = params;
		return { length: 0, area: width * length, volume: width * length * depth, contact: params.forms === 'earth' ? 0 : 2 * ( width + length ) * depth, ends: 0, outline: padOutline( params ), legs: [], height: depth };

	}

	const path = pathOf( params.points );
	const loop = isLoop( params.points );
	const ends = loop ? 0 : 2;
	const [ across, height ] = kind === WALL ? [ params.thickness, params.height ] : [ params.width, params.depth ];
	const area = across * path.length;
	const formed = kind === WALL || params.forms !== 'earth';
	return {
		length: path.length,
		area,
		volume: area * height,
		contact: formed ? 2 * path.length * height + ends * across * height : 0,
		ends,
		outline: stripOutline( params.points, across ),
		legs: path.legs,
		height,
	};

}

// { bottom, top, ground }: the bottom on the ground under it (`ground`), at its level, or for a wall
// or column on a footing on the footing's top (`footingTop`, null where it doesn't stand on one). A
// slab's bottom is its soffit: `height` over the ground, or at its level; on grade, the ground.
export function pourLevels( kind, params, ground, { footingTop = null } = {} ) {

	if ( kind === SLAB ) {

		let soffit = ground + params.height;
		if ( params.support === 'on-grade' ) soffit = ground;
		else if ( params.levelBy === 'level' && params.soffit !== null ) soffit = params.soffit;
		return { bottom: soffit, top: soffit + params.thickness, ground };

	}

	let bottom = ground;
	if ( params.levelBy === 'level' && params.bottom !== null ) bottom = params.bottom;
	else if ( params.levelBy === 'footing' && footingTop !== null ) bottom = footingTop;
	return { bottom, top: bottom + ( kind === WALL || kind === COLUMN ? params.height : params.depth ), ground };

}

// The concrete to order: { neat, waste (%), total (with the waste), order (to the next 0.25 m³), yd3
// (the neat volume), orderYd3 }. The waste is the params' or the kind's: 10 % cast against the earth,
// else 5.
export function concreteOrder( kind, params, volume ) {

	const waste = params.waste ?? ( kind === FOOTING && params.forms === 'earth' ? WASTE.earth : WASTE.formed );
	const total = volume * ( 1 + waste / 100 );
	const order = orderOf( round( total, 6 ) );
	return { neat: volume, waste, total, order, yd3: volume / YD3, orderYd3: order / YD3 };

}

// --- links ---------------------------------------------------------------------------------------

// Whether a wall's path (site points [ [ east, north ], ... ]) is within a footing: every point and
// the middle of every leg within its half width less ON_FOOTING of a strip's centreline (and not past
// its ends), or inside a pad's outline. footing: { shape, path (a strip's centreline, site points),
// width, outline (a pad's ring, site points) }.
export function standsOn( path, footing ) {

	if ( ! footing || ! path?.length ) return false;
	const spots = [ ...path ];
	for ( let i = 1; i < path.length; i ++ ) spots.push( [ ( path[ i - 1 ][ 0 ] + path[ i ][ 0 ] ) / 2, ( path[ i - 1 ][ 1 ] + path[ i ][ 1 ] ) / 2 ] );
	if ( footing.shape === 'pad' ) return spots.every( ( [ e, n ] ) => insidePolygon( footing.outline, e, n ) );
	const centre = pathOf( footing.path );
	const reach = footing.width / 2 - ON_FOOTING;
	return spots.every( ( [ e, n ] ) => {

		const near = nearestOnPath( centre, e, n );
		return near.d <= reach + 1e-9 && near.past <= 0.01;

	} );

}

// The footing (of [ { id, ...as standsOn takes } ]) a wall's path stands on, or null.
export function footingUnder( path, footings ) {

	return footings.find( footing => standsOn( path, footing ) ) ?? null;

}

// The pad footing (of [ { id, shape, outline } ]) a column at site point [ east, north ] stands on:
// its middle inside the pad's outline. Null where it isn't on one.
export function padUnder( at, footings ) {

	return footings.find( footing => footing.shape === 'pad' && insidePolygon( footing.outline, at[ 0 ], at[ 1 ] ) ) ?? null;

}

// The columns (points [ u, v ] in the slab's frame) under a slab: those inside its outline.
export function columnsUnder( slab, columns ) {

	return columns.filter( ( [ u, v ] ) => insidePolygon( slab.points, u, v ) );

}

// A drop panel under each column inside the slab: a sixth of the span each way from the column's
// middle (the span the larger of the distances to the next column across and along; with no column
// to go by, a third of the slab's shorter side across), a quarter of the slab's thickness deep, at
// least 0.1 m ([ACI318] 8.2.4, verify; A23.3 13.2.5's equivalent). Each kept within the outline's
// box. [ [ u, v, width, length, depth ] ], m.
export function dropsAtColumns( slab, columns ) {

	const under = columnsUnder( slab, columns );
	const box = polygonBounds( slab.points );
	const shorter = Math.min( box.maxX - box.minX, box.maxY - box.minY );
	const depth = round( Math.min( DROP.deepest, Math.max( DROP.depth, slab.thickness * DROP.project ) ), 3 );
	// The nearest other column across (u) and along (v): one counts along an axis when it's more
	// that way than the other.
	const spanTo = ( [ u, v ], axis ) => {

		let best = Infinity;
		for ( const [ u2, v2 ] of under ) {

			const [ a, b ] = axis === 0 ? [ Math.abs( u2 - u ), Math.abs( v2 - v ) ] : [ Math.abs( v2 - v ), Math.abs( u2 - u ) ];
			if ( a > 1e-6 && b < a / 2 ) best = Math.min( best, a );

		}

		return best;

	};
	return under.map( column => {

		const spans = [ spanTo( column, 0 ), spanTo( column, 1 ) ].filter( Number.isFinite );
		const span = spans.length ? Math.max( ...spans ) : shorter;
		const reach = span * DROP.reach;
		// Within the outline's box, a side at least the least.
		const [ u0, u1 ] = [ Math.max( box.minX, column[ 0 ] - reach ), Math.min( box.maxX, column[ 0 ] + reach ) ];
		const [ v0, v1 ] = [ Math.max( box.minY, column[ 1 ] - reach ), Math.min( box.maxY, column[ 1 ] + reach ) ];
		const size = x => round( Math.min( DROP.most, Math.max( DROP.least, x ) ), 2 );
		return [ round( ( u0 + u1 ) / 2, 2 ), round( ( v0 + v1 ) / 2, 2 ), size( u1 - u0 ), size( v1 - v0 ), depth ];

	} );

}

// --- flags ---------------------------------------------------------------------------------------

// What the checks that aren't the forms' say: [ { id, level, text, source } ]. levels as pourLevels
// gives them; `offFooting` for a wall set on a footing it no longer stands on (or that's gone), and
// `footingStage` the stage of the footing it does stand on.
export function pourFlags( kind, params, shape, levels, { offFooting = false, footingStage = null } = {} ) {

	const flags = [];
	const add = ( id, level, text, source ) => flags.push( { id, level, text, source } );
	// Sizes and strengths as the pour's code writes them: mm and MPa by CSA, inches and psi by ACI.
	const aci = params.code === 'aci';
	const size = m => sizeText( m, params.code );
	const strength = fc => aci ? `${ ( Math.round( fc * 145.038 / 10 ) * 10 ).toLocaleString( 'en-US' ) } psi` : `${ fc } MPa`;
	const exposure = EXPOSURES[ params.exposure ];
	if ( exposure && params.fc < exposure.fc ) add( 'fc-low', 'warn', `${ strength( params.fc ) } is under the ${ strength( exposure.fc ) }${ exposure.days ? ' at 56 days' : '' } that exposure ${ params.exposure } needs: raise f'c, or check the exposure.`, 'CSA A23.1-19 Table 2' );
	if ( kind === WALL && offFooting ) add( 'wall-off-footing', 'warn', 'It\'s set on a footing, but its path isn\'t within that footing any more (or the footing\'s gone): it stands on the ground under it. Move it back over the footing, or set its level.', 'Tool check: levels' );
	if ( kind === COLUMN && offFooting ) add( 'column-off-footing', 'warn', 'It\'s set on a pad footing, but it isn\'t over that pad any more (or the pad\'s gone): it stands on the ground under it. Move it back over the pad, or set its level.', 'Tool check: levels' );
	if ( ( kind === WALL || kind === COLUMN ) && ( footingStage === 'bars' || footingStage === 'formed' ) ) add( 'footing-unpoured', 'note', `The footing it stands on is shown not yet poured: it's poured (and its side forms stripped) before this ${ kind === WALL ? 'wall' : 'column' } is formed on it, with its dowels${ kind === WALL ? ' and keyway' : '' } in.`, 'tool default' );
	if ( kind === WALL && params.thickness < THINNEST - 1e-9 ) add( 'wall-thin', 'note', `${ size( params.thickness ) } thick: under ${ size( THINNEST ) } there's little room for a curtain of bars, two covers and a vibrator.`, 'tool default' );
	if ( levels && levels.top < levels.ground - 0.01 ) add( 'under-ground', 'note', `Its top (${ levels.top.toFixed( 2 ) }) is below the ground under it (${ levels.ground.toFixed( 2 ) }), so it's buried and hidden: dig for it first (an excavation or a trench), or set its level.`, 'Tool check: levels' );
	const suspended = kind === SLAB && params.support !== 'on-grade';
	if ( suspended && params.thickness < SLAB_THINNEST - 1e-9 ) add( 'slab-thin', 'warn', `${ size( params.thickness ) } is thin for a suspended slab: under ${ size( SLAB_THINNEST ) } there's little room for two mats of bars and their cover. The structural engineer's to say.`, 'tool default' );
	if ( suspended && params.drops.some( drop => drop[ 4 ] < params.thickness * DROP.project - 1e-9 ) ) add( 'drop-small', 'note', `A drop panel projects less than a quarter of the slab's thickness (${ size( params.thickness * DROP.project ) }) under it: too shallow to count as a drop panel. The structural engineer's to say.`, 'ACI 318-19 8.2.4 (verify); CSA A23.3-19 13.2.5' );
	if ( kind === COLUMN ) {

		const least = Math.min( params.width, columnLength( params ) );
		if ( params.height > SLENDER * least + 1e-9 ) add( 'column-slender', 'note', `${ aci ? size( params.height ) : `${ params.height.toFixed( 2 ) } m` } tall is over ${ SLENDER } times its least side (${ size( least ) }): a slender column, the structural engineer's to check. Brace its forms well.`, 'tool default' );

	}

	const sharp = params.points && ( kind === WALL || ( kind === FOOTING && params.shape !== 'pad' ) ) ? sharpBends( params.points ) : 0;
	if ( sharp ) add( 'sharp-bend', 'note', `${ sharp } bend${ sharp > 1 ? 's turn' : ' turns' } more than ${ SHARPEST }°: drawn bevelled, and hard to form; square it up or split the pour there.`, 'tool default' );
	return flags;

}

// --- against -------------------------------------------------------------------------------------

// At most this many faces by number (against-design.js numbers them).
const MOST_FACES = 200;

// A pour's against as kept: 'all', or the faces' numbers, each once, in order ([] for none).
export function againstOf( value ) {

	if ( value === 'all' ) return 'all';
	if ( typeof value === 'string' ) return againstOf( parseFaces( value ) );
	if ( ! Array.isArray( value ) ) return [];
	const out = [ ...new Set( value.map( Number ).filter( n => Number.isInteger( n ) && n >= 1 && n <= MOST_FACES ) ) ].sort( ( a, b ) => a - b );
	return out;

}

// "1, 3" or "all" typed in: [ 1, 3 ] or 'all' ('' or junk: none).
export function parseFaces( text ) {

	const words = String( text ?? '' ).trim().toLowerCase();
	if ( words === 'all' ) return 'all';
	return words.split( /[\s,;]+/ ).filter( Boolean ).map( Number ).filter( Number.isInteger );

}

// A pad's or a rectangular column's faces, numbered: 'front' (1 its front, the way it faces, then
// clockwise seen from above: 2 right, 3 back, 4 left), as everything placed since is saved
// (faceOrder: 'front' beside its against); or 'south', the order before (1 back, 2 right, 3 front,
// 4 left: south, east, north, west as placed facing north), which a pour saved then with faces named
// and no faceOrder keeps, so it loads and saves as it was.
export const FACE_ORDERS = [ 'front', 'south' ];
export function faceOrderOf( p ) {

	if ( FACE_ORDERS.includes( p.faceOrder ) ) return p.faceOrder;
	const against = againstOf( p.against );
	return Array.isArray( against ) && against.length ? 'south' : 'front';

}

// --- dowels and grout ------------------------------------------------------------------------------

// Adhesives for dowels drilled into existing concrete (dowel-design.js), each with the cartridge it's
// counted in: typical, to verify with the maker's calculator.
export const ADHESIVES = {
	'HIT-RE500': { name: 'Hilti HIT-RE 500 V3 epoxy', cartridge: 500 },
	'HIT-HY200': { name: 'Hilti HIT-HY 200 hybrid', cartridge: 330 },
	epoxy: { name: 'epoxy anchoring adhesive', cartridge: 600 },
};
// The grout under base plates and on top of pours (non-shrink: the one kind), with a bag's yield (m³ a 25 kg bag mixed to a
// flowable consistency: typical, to verify on the bag).
export const GROUTS = { 'non-shrink': { name: 'non-shrink cementitious grout', bag: 25, yield: 0.0125 } };

// Where explicit dowels go: '' (worked out), 'top', or faces by number.
export function dowelFaceOf( value ) {

	if ( value === 'top' ) return 'top';
	if ( value === '' || value === null || value === undefined ) return '';
	const faces = againstOf( value );
	return faces === 'all' || ! faces.length ? '' : faces;

}

// --- existing and demo -----------------------------------------------------------------------------

// An existing or demo pour's forms plan: none (nothing to form), as wallForms' plan is shaped.
export function existingPlan( params ) {

	return { system: 'none', label: params.status === 'demo' ? 'to be demolished' : 'existing', pressure: null, spacing: {}, members: [], quantities: { contact: 0 }, contact: 0, summary: '', flags: [] };

}

// Demo concrete's weight to haul (t/m³, tool default: reinforced concrete at about 2.4).
export const DEMO_DENSITY = 2.4;

// What an existing or demo pour's Notes say: [ { id, level, text, source } ].
export function existingFlags( params, shape ) {

	if ( params.status === 'demo' ) return [ { id: 'demo', level: 'note', text: `To be demolished: about ${ shape.volume.toFixed( 2 ) } m³ to break out and haul (about ${ ( shape.volume * DEMO_DENSITY ).toFixed( 1 ) } t at ${ DEMO_DENSITY } t/m³). Check it for bars, post-tensioning and services, and shore whatever it holds up, before it's cut.`, source: 'tool default; WorkSafeBC Part 20 (demolition, verify)' } ];
	return [ { id: 'existing', level: 'note', text: 'Existing concrete, drawn as it is: nothing to form, place or order. Check its size, level and condition on site, and scan it (GPR) for bars before drilling into it.', source: 'tool default' } ];

}

// --- helpers -------------------------------------------------------------------------------------

// [ [ u, v ], ... ] to the centimetre, without repeats, at most MAX_POINTS; null under two.
function pathPoints( list ) {

	if ( ! Array.isArray( list ) ) return null;
	const out = [];
	for ( const p of list ) {

		if ( out.length >= MAX_POINTS ) break;
		if ( ! Array.isArray( p ) ) continue;
		const [ u, v ] = [ Number( p[ 0 ] ), Number( p[ 1 ] ) ];
		if ( ! Number.isFinite( u ) || ! Number.isFinite( v ) ) continue;
		const point = [ round( Math.min( 1000, Math.max( - 1000, u ) ), 2 ), round( Math.min( 1000, Math.max( - 1000, v ) ), 2 ) ];
		const last = out[ out.length - 1 ];
		if ( last && last[ 0 ] === point[ 0 ] && last[ 1 ] === point[ 1 ] ) continue;
		out.push( point );

	}

	// A loop of fewer than three different points isn't one: its repeat goes.
	if ( out.length === 3 && out[ 0 ][ 0 ] === out[ 2 ][ 0 ] && out[ 0 ][ 1 ] === out[ 2 ][ 1 ] ) out.pop();
	return out.length >= 2 ? out : null;

}

// A slab's drops, clamped: [ [ u, v, width, length, depth ] ], at most DROP.count, each whose middle
// is inside the outline `points`.
function dropsOf( list, points ) {

	if ( ! Array.isArray( list ) ) return [];
	const out = [];
	for ( const drop of list ) {

		if ( out.length >= DROP.count ) break;
		if ( ! Array.isArray( drop ) || drop.length < 5 ) continue;
		const [ u, v, w, l, depth ] = drop.map( Number );
		if ( ! [ u, v, w, l, depth ].every( Number.isFinite ) || ! insidePolygon( points, u, v ) ) continue;
		out.push( [ round( u, 2 ), round( v, 2 ), round( clamp( w, DROP.least, DROP.most, 1 ), 2 ), round( clamp( l, DROP.least, DROP.most, 1 ), 2 ), round( clamp( depth, DROP.shallowest, DROP.deepest, DROP.depth ), 3 ) ] );

	}

	return out;

}

// A level, or null where none is set.
function level( value ) {

	if ( value === null || value === undefined || value === '' ) return null;
	const n = Number( value );
	return Number.isFinite( n ) ? round( Math.min( 9000, Math.max( - 1000, n ) ), 3 ) : null;

}

// A footing's id (models.js idOf), or '' for none.
function linkId( value ) {

	return typeof value === 'string' && /^[a-z0-9]{1,20}$/i.test( value ) ? value : '';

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
