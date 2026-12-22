// The design of a trench for a pipe or a duct bank, worked out from its params and the ground along
// it: what goes in it and its size, the path, the levels (an invert at each end, or the start and a
// grade), the width, the cut surface the terrain digs to, the cover over the pipe, volumes, trench
// boxes leg by leg and the WorkSafeBC flags. No scene, no DOM and no three.js, so the editor
// (trenches.js), the MCP server and the tests (scripts/test-trench.mjs) all use the same numbers.
// docs/earthworks.md explains them for users.
//
// A planning aid, not engineering design: the levels and cover are shown and checked against the
// ground, not designed, and the sides follow the excavation's soil rules (excavation-design.js).
//
// Frames. A trench's points ([ [ u, v ], ... ], `params.points`) are metres from the item's origin as
// if it faced north: u east, v north, as a flatten area's or a row's are. Its path runs from the
// first point to the last; s is the distance along it on plan, from the first point. Levels are
// metres above the project's site point (the editor's "up"); depths are metres down from the ground.
// A grade is in %, positive falling from the first point to the last.

import { MAX_POINTS } from './polygon.js';
import { BOX_LENGTHS, FT, MAX_SPREAD, PANEL, boxRun, boxStack } from './box-run.js';
import { CELL, ENGINEERED_DEPTH, RAIL_LINE, SAFE_DEPTH, SLOPE_REACH, SOILS, STEEPEST, SYSTEMS, WALER_DEPTH, cutProfile, normaliseExcavation, insideSide, profileDepth, ratio, runAt, slopeOf } from './excavation-design.js';
import { HIGH_SPREADER, PIPE_LENGTHS, SHEETING, SPREADER_AT, SPREADER_RADIUS, WALER_ROOM, pipeNeed, wallRoom } from './shoring-sizes.js';

// --- the tool's defaults ---------------------------------------------------------------------------

// Room each side of the pipe or duct bank (300 mm, the common North American standard drawing's).
export const CLEARANCE = 0.3;
// Bedding under the pipe (150 mm, likewise).
export const BEDDING = 0.15;
// Cover over the crown less than this is a warning, not a rule: the usual least for a gravity
// sewer outside the frost zone. A setting, since local standards differ (frost, roads).
export const MIN_COVER = 0.9;
// A new trench is dug this far to the invert below the ground at each end.
export const DEFAULT_DEPTH = 1.8;
// A path has at least this many points, and at most MAX_POINTS (polygon.js), and is no longer than
// MAX_LENGTH m on plan.
export const MIN_PATH = 2;
export const MAX_LENGTH = 1000;
// The terrain digs a trench in pieces this long along its path, so the chunks it needs follow the
// path instead of filling the box round it.
export const PIECE = 50;
// The ground is read along the centreline this far apart.
export const GROUND_STEP = 1;
// Dug soil takes up about this much more room loose than in the ground (terrain.js SWELL).
export const SWELL = 1.25;
export { MAX_POINTS, PANEL };

const INCH = 0.0254;
const MM = 0.001;
// Widths set by hand are rounded up to this (and the worked-out one).
const WIDTH_STEP = 0.05;
// Volumes are summed across sections this far apart along the path.
const SECTION_STEP = 0.25;

// --- what goes in it -------------------------------------------------------------------------------

// Pipe sizes by material: nominal size (in), outside and inside diameter (m). The inside diameter is
// for flow (later); the outside sets the trench.
//   pvc: SDR 35 sewer, ASTM D3034 (4 to 15 in) and F679 (18 to 24 in): the standards' ODs, walls
//        OD / 35.
//   hdpe: dual-wall corrugated, AASHTO M294: the makers' ODs, inside the nominal size.
//   rcp: reinforced concrete, ASTM C76, B wall: wall = ID / 12 + 1 in.
const pvc = ( size, od ) => ( { size, od: od * MM, id: round( od * MM * ( 1 - 2 / 35 ), 4 ) } );
const hdpe = ( size, od ) => ( { size, od: od * MM, id: round( size * INCH, 4 ) } );
const rcp = size => ( { size, od: round( ( size + 2 * ( size / 12 + 1 ) ) * INCH, 4 ), id: round( size * INCH, 4 ) } );
export const PIPES = {
	pvc: [ [ 4, 107.1 ], [ 6, 159.4 ], [ 8, 213.4 ], [ 10, 266.7 ], [ 12, 317.5 ], [ 15, 388.6 ], [ 18, 475 ], [ 21, 560 ], [ 24, 630 ] ].map( ( [ s, od ] ) => pvc( s, od ) ),
	hdpe: [ [ 12, 368 ], [ 15, 457 ], [ 18, 533 ], [ 24, 711 ], [ 30, 914 ], [ 36, 1067 ] ].map( ( [ s, od ] ) => hdpe( s, od ) ),
	rcp: [ 12, 15, 18, 24, 30, 36 ].map( rcp ),
};
// Short names, as labels say them.
export const MATERIAL_NAMES = { pvc: 'PVC', hdpe: 'HDPE', rcp: 'RCP', custom: 'pipe' };
// Dropdown names -> values, for the P panel.
export const MATERIALS = {
	'PVC sewer (SDR 35)': 'pvc',
	'HDPE, dual-wall corrugated': 'hdpe',
	'concrete (RCP)': 'rcp',
	'other (an OD of my own)': 'custom',
};
export const CARRIES = { 'a pipe': 'pipe', 'a duct bank': 'duct' };
export const INVERTS_BY = { 'depth below the ground': 'depth', 'fixed levels': 'level' };
export const TRENCH_METHODS = {
	'sloped (0 = vertical)': 'slope',
	'stepped (benched)': 'bench',
	'trench box': 'box',
	'aluminium hydraulic shores': 'hydraulic',
	'slide rail': 'slide-rail',
	'sheet piles, walers and struts': 'sheet-piles',
};
// The methods that shore the sides (trench-shoring.js plans them): dug vertical, the width with the
// system's wall.
export const SHORED = [ 'box', 'hydraulic', 'slide-rail', 'sheet-piles' ];
export const SPOIL_SIDES = { 'right of the path (first to last)': 'right', 'left of the path': 'left' };

const METHOD_VALUES = Object.values( TRENCH_METHODS );
const MATERIAL_VALUES = Object.values( MATERIALS );

// What each key means when it's missing. saveTrench() leaves out keys at these values; a new trench
// saves only its points and slopeBy: 'soil' (newTrenchParams).
export const DEFAULTS = {
	carries: 'pipe',
	material: 'pvc',
	size: 8,
	od: 0.2134,
	ductWidth: 0.5,
	ductHeight: 0.4,
	invertBy: 'depth',
	depthStart: DEFAULT_DEPTH,
	depthEnd: DEFAULT_DEPTH,
	invertStart: null,
	invertEnd: null,
	bedding: BEDDING,
	clearance: CLEARANCE,
	width: 0,
	minCover: MIN_COVER,
	method: 'slope',
	sheeting: 'none',
	soil: 'C',
	slopeBy: 'custom',
	slope: 1,
	benchHeight: 0,
	benchWidth: 0,
	startManhole: '',
	endManhole: '',
	startDrop: 0,
	endDrop: 0,
	spoil: 'right',
};

// --- params ----------------------------------------------------------------------------------------

// The params the Trench tool gives a new trench: 8 in PVC, 1.8 m to the invert at each end, its sides
// sloped for the soil.
export function newTrenchParams( points ) {

	return { points, slopeBy: 'soil' };

}

// Params with defaults filled in and clamped, or null for a path of fewer than two points. Cheap, and
// never throws: it runs on every handle move. The path is rounded to the centimetre, a point the same
// as the one before is left out, and only the first MAX_POINTS are kept.
export function normaliseTrench( p = {} ) {

	const points = pathPoints( p.points );
	if ( ! points ) return null;
	const material = MATERIAL_VALUES.includes( p.material ) ? p.material : DEFAULTS.material;
	// The soil's keys as an excavation has them.
	const soil = normaliseExcavation( { soil: p.soil, slopeBy: p.slopeBy, slope: p.slope ?? DEFAULTS.slope, benchHeight: p.benchHeight, benchWidth: p.benchWidth } );
	return {
		points,
		carries: p.carries === 'duct' ? 'duct' : 'pipe',
		material,
		size: nearestSize( material, p.size ),
		od: round( clamp( p.od, 0.05, 3, DEFAULTS.od ), 4 ),
		ductWidth: round( clamp( p.ductWidth, 0.1, 3, DEFAULTS.ductWidth ), 3 ),
		ductHeight: round( clamp( p.ductHeight, 0.1, 3, DEFAULTS.ductHeight ), 3 ),
		invertBy: p.invertBy === 'level' ? 'level' : 'depth',
		depthStart: round( clamp( p.depthStart, 0.3, 20, DEFAULT_DEPTH ), 3 ),
		depthEnd: round( clamp( p.depthEnd, 0.3, 20, DEFAULT_DEPTH ), 3 ),
		invertStart: level( p.invertStart ),
		invertEnd: level( p.invertEnd ),
		bedding: round( clamp( p.bedding, 0, 0.6, BEDDING ), 3 ),
		clearance: round( clamp( p.clearance, 0, 1.5, CLEARANCE ), 3 ),
		width: Number( p.width ) > 0 ? round( clamp( p.width, 0.3, 20, 0 ), 2 ) : 0,
		minCover: round( clamp( p.minCover, 0, 5, MIN_COVER ), 2 ),
		method: METHOD_VALUES.includes( p.method ) ? p.method : 'slope',
		// Read only with hydraulic shores; kept as it is when the method changes, so switching back
		// loses nothing, and saved only when it isn't 'none'.
		sheeting: Object.hasOwn( SHEETING, p.sheeting ) ? p.sheeting : 'none',
		soil: soil.soil,
		slopeBy: soil.slopeBy,
		slope: soil.slope,
		benchHeight: soil.benchHeight,
		benchWidth: soil.benchWidth,
		startManhole: linkId( p.startManhole ),
		endManhole: linkId( p.endManhole ),
		startDrop: round( clamp( p.startDrop, 0, 5, 0 ), 3 ),
		endDrop: round( clamp( p.endDrop, 0, 5, 0 ), 3 ),
		spoil: p.spoil === 'left' ? 'left' : 'right',
	};

}

// The params as they're saved: the points always, every other key only where it differs from what
// its absence means; the sheeting only with hydraulic shores, the sides it goes with.
export function saveTrench( params ) {

	const out = {};
	for ( const [ key, value ] of Object.entries( params ) ) {

		if ( key !== 'points' && Object.hasOwn( DEFAULTS, key ) && DEFAULTS[ key ] === value ) continue;
		if ( key === 'sheeting' && params.method !== 'hydraulic' ) continue;
		out[ key ] = value;

	}

	return out;

}

// [ [ u, v ], ... ] to the centimetre, without repeats, at most MAX_POINTS; null under MIN_PATH.
function pathPoints( list ) {

	if ( ! Array.isArray( list ) ) return null;
	const out = [];
	for ( const p of list ) {

		if ( out.length >= MAX_POINTS ) break;
		if ( ! Array.isArray( p ) ) continue;
		const [ u, v ] = [ Number( p[ 0 ] ), Number( p[ 1 ] ) ];
		if ( ! Number.isFinite( u ) || ! Number.isFinite( v ) ) continue;
		const point = [ round( u, 2 ), round( v, 2 ) ];
		const last = out[ out.length - 1 ];
		if ( last && last[ 0 ] === point[ 0 ] && last[ 1 ] === point[ 1 ] ) continue;
		out.push( point );

	}

	return out.length >= MIN_PATH ? out : null;

}

// The size in the material's table nearest the one given (the larger of two as near).
function nearestSize( material, size ) {

	const table = PIPES[ material ] ?? PIPES.pvc;
	const wanted = Number( size );
	if ( ! Number.isFinite( wanted ) ) return table.some( p => p.size === DEFAULTS.size ) ? DEFAULTS.size : table[ 0 ].size;
	return table.reduce( ( best, p ) => Math.abs( p.size - wanted ) <= Math.abs( best - wanted ) ? p.size : best, table[ 0 ].size );

}

// A level, or null where none is set.
function level( value ) {

	if ( value === null || value === undefined || value === '' ) return null;
	const n = Number( value );
	return Number.isFinite( n ) ? round( Math.min( 9000, Math.max( - 1000, n ) ), 3 ) : null;

}

// A manhole's id (models.js idOf), or '' for none.
function linkId( value ) {

	return typeof value === 'string' && /^[a-z0-9]{1,20}$/i.test( value ) ? value : '';

}

// --- sizes -----------------------------------------------------------------------------------------

// What's in the trench: { od, id, label }. A duct bank has no diameters (null).
export function pipeOf( params ) {

	if ( params.carries === 'duct' ) return { od: null, id: null, label: `duct bank ${ params.ductWidth.toFixed( 2 ) } × ${ params.ductHeight.toFixed( 2 ) } m` };
	if ( params.material === 'custom' ) return { od: params.od, id: null, label: `${ Math.round( params.od / MM ) } mm OD pipe` };
	const pipe = ( PIPES[ params.material ] ?? PIPES.pvc ).find( p => p.size === params.size ) ?? PIPES.pvc[ 2 ];
	return { od: pipe.od, id: pipe.id, label: `${ pipe.size } in ${ MATERIAL_NAMES[ params.material ] } (${ Math.round( pipe.od / MM ) } mm OD)` };

}

// How tall and how wide what's in the trench is: the pipe's OD, or the duct bank's height and width.
export function outsideHeight( params ) {

	return params.carries === 'duct' ? params.ductHeight : pipeOf( params ).od;

}

export function outsideWidth( params ) {

	return params.carries === 'duct' ? params.ductWidth : pipeOf( params ).od;

}

// Whether the trench's sides are shored (a trench box, hydraulic shores, slide rail or sheet piles).
export function isShored( params ) {

	return SHORED.includes( params.method );

}

// The width at the floor: as set, or what goes in it plus the clearance each side and the shoring's
// wall each side (wallRoom: a trench box's panel, a shore's rail and sheeting, a slide rail post, a
// sheet pile's inner flange), rounded up to 5 cm. Between sheet piles, at least room for the pipe and
// WALER_ROOM between the walers too.
export function trenchWidth( params ) {

	if ( params.width > 0 ) return params.width;
	let wide = outsideWidth( params ) + 2 * params.clearance + 2 * wallRoom( params.method, params.sheeting );
	if ( params.method === 'sheet-piles' ) wide = Math.max( wide, outsideWidth( params ) + WALER_ROOM + 2 * ( SYSTEMS[ 'sheet-piles' ].inner + WALER_DEPTH ) );
	return round( Math.ceil( wide / WIDTH_STEP - 1e-9 ) * WIDTH_STEP, 2 );

}

// --- the path --------------------------------------------------------------------------------------

// { points, legs: [ { a, b, s0, s1, dir: [ du, dv ], length } ], length }: each leg from one point to
// the next, s0 and s1 how far along the path it starts and ends.
export function pathOf( points ) {

	const legs = [];
	let s = 0;
	for ( let i = 1; i < points.length; i ++ ) {

		const a = points[ i - 1 ], b = points[ i ];
		const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		const dir = length > 0 ? [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ] : [ 0, 1 ];
		legs.push( { a, b, s0: s, s1: s + length, dir, length } );
		s += length;

	}

	return { points, legs, length: s };

}

// The nearest point of the path to (u, v): { s, d, side, past }. s is how far along it (0 to its
// length), d how far across it, side +1 to the right going first to last and -1 to the left, past how
// far beyond an end, along its leg (0 inside). Beyond an end, d is square across that leg, so a
// trench's ends are square; round a bend it's the distance to the bend, so the outside rounds.
export function nearestOnPath( path, u, v ) {

	const { legs } = path;
	let best = null;
	let bestDistance = Infinity;
	for ( let i = 0; i < legs.length; i ++ ) {

		const leg = legs[ i ];
		const du = u - leg.a[ 0 ], dv = v - leg.a[ 1 ];
		const t = du * leg.dir[ 0 ] + dv * leg.dir[ 1 ];
		const across = du * leg.dir[ 1 ] - dv * leg.dir[ 0 ];
		const at = Math.min( leg.length, Math.max( 0, t ) );
		const along = t - at;
		const distance = Math.hypot( along, across );
		if ( distance < bestDistance ) {

			bestDistance = distance;
			best = { i, t, at, across, along };

		}

	}

	const { i, at, across, along } = best;
	const leg = legs[ i ];
	const side = across >= 0 ? 1 : - 1;
	// Before the first point or after the last: past that end.
	const past = ( i === 0 && along < 0 ) ? - along : ( i === legs.length - 1 && along > 0 ) ? along : 0;
	return { s: leg.s0 + at, d: past > 0 ? Math.abs( across ) : bestDistance, side, past };

}

// As nearestOnPath, but with the outside of each bend square instead of round: each leg is a
// rectangle `half` wide each side, run on past a bend by `reach` ( reach[ i ] past the start of leg
// i, the end of leg i - 1 ), so the walls of slide rail or sheet piles meet at their corner post or
// pile in ground that's dug. d past a rectangle's end is half and how far from its corner or end.
// Used for those systems' cut.
export function nearestSquare( path, u, v, reach, half ) {

	const { legs } = path;
	let best = null;
	for ( let i = 0; i < legs.length; i ++ ) {

		const leg = legs[ i ];
		const du = u - leg.a[ 0 ], dv = v - leg.a[ 1 ];
		const t = du * leg.dir[ 0 ] + dv * leg.dir[ 1 ];
		const across = du * leg.dir[ 1 ] - dv * leg.dir[ 0 ];
		const from = i > 0 ? - reach[ i ] : - Infinity, to = i < legs.length - 1 ? leg.length + reach[ i + 1 ] : Infinity;
		const over = Math.max( 0, t - to, from - t );
		const distance = over > 0 ? half + Math.hypot( over, Math.max( 0, Math.abs( across ) - half ) ) : Math.abs( across );
		if ( ! best || distance < best.distance ) best = { i, t, across, distance };

	}

	const { i, t, across } = best;
	const leg = legs[ i ];
	const past = ( i === 0 && t < 0 ) ? - t : ( i === legs.length - 1 && t > leg.length ) ? t - leg.length : 0;
	const at = Math.min( leg.length, Math.max( 0, t ) );
	return { s: leg.s0 + at, d: past > 0 ? Math.abs( across ) : best.distance, side: across >= 0 ? 1 : - 1, past };

}

// The point s along the path, [ u, v ].
export function pointAt( path, s ) {

	const { legs } = path;
	let k = 0;
	while ( k < legs.length - 1 && legs[ k ].s1 < s ) k ++;
	const leg = legs[ k ];
	const t = Math.min( leg.length, Math.max( 0, s - leg.s0 ) );
	return [ leg.a[ 0 ] + leg.dir[ 0 ] * t, leg.a[ 1 ] + leg.dir[ 1 ] * t ];

}

// The leg s along the path is on.
export function legAt( path, s ) {

	const { legs } = path;
	let k = 0;
	while ( k < legs.length - 1 && legs[ k ].s1 < s ) k ++;
	return legs[ k ];

}

// Where a trench through these points ([ [ east, north ], ... ] on the site) goes: { east, north,
// points }, its origin the middle of the box round them as handles.js keeps it, and each point from
// there as if the trench faced `heading`, to the centimetre.
export function pathPlacement( world, heading = 0 ) {

	const rad = heading * Math.PI / 180;
	const cos = Math.cos( rad ), sin = Math.sin( rad );
	const local = world.map( ( [ e, n ] ) => [ e * cos - n * sin, e * sin + n * cos ] );
	const middle = [ 0, 1 ].map( k => ( Math.min( ...local.map( p => p[ k ] ) ) + Math.max( ...local.map( p => p[ k ] ) ) ) / 2 );
	const east = round( middle[ 0 ] * cos + middle[ 1 ] * sin, 2 );
	const north = round( - middle[ 0 ] * sin + middle[ 1 ] * cos, 2 );
	const origin = [ east * cos - north * sin, east * sin + north * cos ];
	return { east, north, points: local.map( ( [ u, v ] ) => [ round( u - origin[ 0 ], 2 ), round( v - origin[ 1 ], 2 ) ] ) };

}

// A chainage, as profiles write it: 20 m along is 0+020.
export function chainage( s ) {

	const m = Math.round( s );
	return `${ Math.floor( m / 1000 ) }+${ String( m % 1000 ).padStart( 3, '0' ) }`;

}

// --- levels ----------------------------------------------------------------------------------------

// The inverts at each end: { invertStart, invertEnd, grade, length, from: { start, end } }. `start`
// and `end` are { invert } from a linked manhole (its invert plus the drop), or null. Otherwise an
// end's invert is the ground there less its depth ('depth'), or its saved level ('level'; while
// none is saved, as just switched, from the depth). from says which: 'depth', 'level' or 'manhole'.
export function trenchLevels( params, { groundStart, groundEnd, start = null, end = null, length = pathOf( params.points ).length } ) {

	const one = ( linked, ground, depth, saved ) => {

		if ( linked && Number.isFinite( linked.invert ) ) return [ linked.invert, 'manhole' ];
		if ( params.invertBy === 'level' && saved !== null ) return [ saved, 'level' ];
		return [ ground - depth, params.invertBy ];

	};
	const [ invertStart, fromStart ] = one( start, groundStart, params.depthStart, params.invertStart );
	const [ invertEnd, fromEnd ] = one( end, groundEnd, params.depthEnd, params.invertEnd );
	return { invertStart, invertEnd, grade: length > 0 ? ( invertStart - invertEnd ) / length * 100 : 0, length, from: { start: fromStart, end: fromEnd }, groundStart, groundEnd };

}

// Whether the pipe leaves the manhole joined at an end ('start' or 'end'), going by its grade (%,
// falling to the end): the start's when it falls away from it (or is flat), the end's when it rises
// to the end. Otherwise it comes in there.
export function leavesAt( end, grade ) {

	return ( end === 'start' ) === ( ( Number( grade ) || 0 ) >= 0 );

}

// The invert s along the path: straight between the ends, by plan length.
export function invertAt( levels, s ) {

	return levels.length > 0 ? levels.invertStart + ( levels.invertEnd - levels.invertStart ) * Math.min( 1, Math.max( 0, s / levels.length ) ) : levels.invertStart;

}

// The trench's floor: the invert less the bedding.
export function floorAt( levels, params, s ) {

	return invertAt( levels, s ) - params.bedding;

}

// The top of the pipe or duct bank.
export function crownAt( levels, params, s ) {

	return invertAt( levels, s ) + outsideHeight( params );

}

// The params a grade typed in sets (%, falling from first to last): with one end linked to a manhole
// the other end moves; with neither, the end follows the start; with both, nothing ({}).
export function gradePatch( grade, params, levels ) {

	const { from, length } = levels;
	const linkedStart = from.start === 'manhole', linkedEnd = from.end === 'manhole';
	if ( linkedStart && linkedEnd ) return {};
	const fall = Number( grade ) * length / 100;
	if ( ! Number.isFinite( fall ) ) return {};
	// The start moves only when the end is held by its manhole.
	const [ end, invert, old, ground ] = linkedEnd ? [ 'Start', levels.invertEnd + fall, levels.invertStart, levels.groundStart ] : [ 'End', levels.invertStart - fall, levels.invertEnd, levels.groundEnd ];
	if ( params.invertBy === 'level' ) return { [ `invert${ end }` ]: round( invert, 3 ) };
	const depth = Number.isFinite( ground ) ? ground - invert : params[ `depth${ end }` ] + old - invert;
	return { [ `depth${ end }` ]: round( clamp( depth, 0.3, 20, DEFAULT_DEPTH ), 3 ) };

}

// --- the cut ---------------------------------------------------------------------------------------

// The trench's design along its path, from its params and the ground under its centreline ({ along:
// heights every `step` m from the first point, step }), and the linked manholes' inverts ({ start,
// end }, as trenchLevels takes them). { path, levels, width, ground, profileAt( D ), depthAt( s ),
// maxDepth, pieces: [ { s0, s1 } ], boxed, shored }. depthAt is how deep the floor is below the ground
// there; boxed is a trench box's, shored any shoring's.
export function trenchGeometry( params, ground, links = {} ) {

	const path = pathOf( params.points );
	const geom = { params, path, width: trenchWidth( params ), ground, boxed: params.method === 'box', shored: isShored( params ) };
	geom.levels = trenchLevels( params, { groundStart: groundAlong( geom, 0 ), groundEnd: groundAlong( geom, path.length ), start: links.start ?? null, end: links.end ?? null, length: path.length } );
	geom.depthAt = s => Math.max( 0, groundAlong( geom, s ) - floorAt( geom.levels, params, s ) );
	let maxDepth = 0;
	for ( let s = 0; s < path.length + GROUND_STEP; s += GROUND_STEP ) maxDepth = Math.max( maxDepth, geom.depthAt( Math.min( s, path.length ) ) );
	geom.maxDepth = maxDepth;
	// The profile cut along both sides, for a depth D: the excavation's, as a pit by its points is cut
	// (vertical when shored), its benches counted to that depth. Kept by D to the centimetre.
	const profiles = new Map();
	const sides = geom.shored ? { method: 'slope', slopeBy: 'custom', slope: 0, soil: params.soil, benchHeight: 0, benchWidth: 0 } : params;
	geom.profileAt = D => {

		const key = Math.round( D * 100 );
		let profile = profiles.get( key );
		if ( ! profile ) {

			profile = cutProfile( { ...sides, method: sides.method === 'bench' ? 'bench' : 'slope', depth: Math.max( 0.01, key / 100 ) } );
			profiles.set( key, profile );

		}

		return profile;

	};
	// Slide rail and sheet piles turn a bend on a corner post or pile: the outside of the bend is dug
	// square to it, each leg's line run on past the bend by its setback (bendsOf).
	if ( params.method === 'slide-rail' || params.method === 'sheet-piles' ) geom.square = [ 0, ...bendsOf( path, geom.width ).map( bend => bend.setback ) ];
	geom.pieces = [];
	for ( let s0 = 0; s0 < path.length - 1e-9; s0 += PIECE ) geom.pieces.push( { s0, s1: Math.min( path.length, s0 + PIECE ) } );
	if ( geom.pieces.length === 0 ) geom.pieces.push( { s0: 0, s1: path.length } );
	return geom;

}

// The ground under the centreline s along the path, read straight between its samples.
export function groundAlong( geom, s ) {

	const { along, step } = geom.ground;
	if ( ! along || along.length === 0 ) return 0;
	const f = Math.min( along.length - 1, Math.max( 0, s / step ) );
	const i = Math.min( along.length - 2, Math.floor( f ) );
	if ( i < 0 ) return along[ 0 ];
	return along[ i ] + ( along[ i + 1 ] - along[ i ] ) * ( f - i );

}

// The depth below the ground at the centreline the trench is cut to at (u, v), `cap` deep at most
// (the depth dug so far), or -Infinity where it isn't cut. Each side is the profile for the floor's
// depth at the nearest point of the path, as a pit's side is: its face half the width out from the
// centreline at the floor and the profile's run further out at the top. The ends are square, cut to
// the same profile out from the end points: sloped ends where the sides slope, vertical ones where
// they're vertical or boxed (averaged over a cell, as the terrain's grid draws them).
export function trenchDepthAt( geom, u, v, cap = Infinity ) {

	return cutAt( geom, u, v, cap ).depth;

}

// The level the trench is cut to at (u, v): the ground at the centreline there less the depth, or
// Infinity where it isn't cut. What the terrain digs to.
export function trenchSurfaceAt( geom, u, v, cap = Infinity ) {

	const { depth, s } = cutAt( geom, u, v, cap );
	return depth === - Infinity ? Infinity : groundAlong( geom, s ) - depth;

}

const NARROWEST = 0.72; // m: a little over a cell's diagonal

// How far inside the top of the trench's sides (u, v) is, where the ground is at `ground`
// (excavation-design.js insideAt).
export function trenchInside( geom, u, v, ground ) {

	const { s, d, past } = geom.square ? nearestSquare( geom.path, u, v, geom.square, geom.width / 2 ) : nearestOnPath( geom.path, u, v );
	const full = geom.depthAt( s );
	const profile = geom.profileAt( full );
	const lift = ground - groundAlong( geom, s );
	const run = profile.profile === 'vertical' ? 0 : runAt( profile, full );
	// (Never opened narrower than the ground's half-metre grid can show without a break, NARROWEST:
	// what's dug, and its volume, are still the width asked for.)
	const side = insideSide( profile, Math.max( geom.width / 2 + run, NARROWEST / 2 ) - d, lift );
	const along = past > 0 ? - past : Math.min( s, geom.path.length - s );
	return Math.min( side, insideSide( profile, run + along, lift ) );

}

function cutAt( geom, u, v, cap ) {

	const { s, d, past } = geom.square ? nearestSquare( geom.path, u, v, geom.square, geom.width / 2 ) : nearestOnPath( geom.path, u, v );
	const full = geom.depthAt( s );
	const D = Math.min( full, cap );
	const profile = geom.profileAt( full );
	if ( profile.profile === 'vertical' ) {

		// Vertical sides (and a trench box's) closer together than a pit's easing reaches, two cells:
		// the sharp section averaged over a cell round the point instead, across and past the ends, so
		// a narrow trench keeps its floor on the centreline and the grid's sum is its volume.
		const half = geom.width / 2;
		const across = Math.min( d + CELL / 2, half ) - Math.max( d - CELL / 2, - half );
		const along = past > 0 ? - past : Math.min( s, geom.path.length - s );
		const f = Math.min( 1, Math.max( 0, across / CELL ) ) * Math.min( 1, Math.max( 0, ( along + CELL / 2 ) / CELL ) );
		return { depth: f > 0 ? D * f : - Infinity, s };

	}

	const run = runAt( profile, full );
	const side = profileDepth( profile, geom.width / 2 + run - d, D );
	if ( side === - Infinity || past <= 0 ) return { depth: side, s };
	return { depth: Math.min( side, profileDepth( profile, run - past, D ) ), s };

}

// The box round the piece of the path from s0 to s1, in the trench's frame ({ minU, maxU, minV,
// maxV }), out as far as the top of the cut can reach: half the width, the run at the deepest, and
// the slopes climbing on (SLOPE_REACH), plus a cell for the easing.
export function trenchBounds( geom, { s0, s1 } ) {

	const points = [ pointAt( geom.path, s0 ), ...geom.path.points.filter( ( _, i ) => {

		const at = i === 0 ? 0 : geom.path.legs[ i - 1 ].s1;
		return at > s0 && at < s1;

	} ), pointAt( geom.path, s1 ) ];
	const out = geom.width / 2 + runAt( geom.profileAt( geom.maxDepth ), geom.maxDepth ) + SLOPE_REACH + CELL;
	const us = points.map( p => p[ 0 ] ), vs = points.map( p => p[ 1 ] );
	return { minU: Math.min( ...us ) - out, maxU: Math.max( ...us ) + out, minV: Math.min( ...vs ) - out, maxV: Math.max( ...vs ) + out };

}

// The cover over the pipe (the ground less its crown) along the path: { least, at, most, mostAt,
// under: [ [ s0, s1 ], ... ] }, under listing the stretches with less than params.minCover.
export function coverAlong( geom, params ) {

	const { length } = geom.path;
	const n = Math.max( 1, Math.ceil( length / GROUND_STEP - 1e-9 ) );
	const cover = s => groundAlong( geom, s ) - crownAt( geom.levels, params, s );
	let least = Infinity;
	let at = 0;
	let most = - Infinity;
	let mostAt = 0;
	const under = [];
	let open = null;
	let last = null;
	for ( let k = 0; k <= n; k ++ ) {

		const s = Math.min( length, k * length / n );
		const c = cover( s );
		if ( c < least ) {

			least = c;
			at = s;

		}

		if ( c > most ) {

			most = c;
			mostAt = s;

		}

		const below = c < params.minCover;
		// Where it crosses the minimum, between the samples.
		const cross = () => last.s + ( s - last.s ) * ( params.minCover - last.c ) / ( c - last.c );
		if ( below && open === null ) open = last ? cross() : s;
		if ( ! below && open !== null ) {

			under.push( [ open, cross() ] );
			open = null;

		}

		last = { s, c };

	}

	if ( open !== null ) under.push( [ open, length ] );
	return { least, at, most, mostAt, under };

}

// The area of the trench's cross-section with its floor D deep: the floor's width times D, plus what
// the sides add (a slope's slope × D², benches their steps).
function sectionArea( geom, D ) {

	if ( D <= 0 ) return 0;
	const profile = geom.profileAt( D );
	return geom.width * D + sideArea( profile, D );

}

// What both sides add to a section D deep: twice the area between the face and a vertical cut at the
// floor's edge.
function sideArea( profile, D ) {

	if ( profile.profile === 'slope' ) return profile.slope * D * D;
	if ( profile.profile === 'bench' ) return profile.rise * profile.benchWidth * profile.steps * ( profile.steps - 1 );
	return 0;

}

// The volumes (m³) for the tests and the MCP server's summary, worked out from the sections: { cut,
// bedding, pipe, backfill, loose, surplus }. cut sums the cross-sections every 0.25 m along the path,
// plus the wedges the sloped or stepped ends add; bedding is width × bedding × the length laid, pipe
// what the pipe or duct bank takes up over it; backfill the cut less those two; loose the cut
// swollen; surplus the spoil the backfill doesn't take, swollen. The length laid is the path's less
// geom.trim ({ start, end }, set by the editor), where an end joined to a manhole stops at its wall.
// (The editor shows the terrain's own cut.)
export function trenchVolumes( geom, params ) {

	const { length } = geom.path;
	const n = Math.max( 1, Math.ceil( length / SECTION_STEP ) );
	const ds = length / n;
	let cut = 0;
	for ( let k = 0; k < n; k ++ ) cut += sectionArea( geom, geom.depthAt( ( k + 0.5 ) * ds ) ) * ds;
	for ( const s of [ 0, length ] ) {

		const D = geom.depthAt( s );
		if ( D <= 0 ) continue;
		// Out from the end at an even slope, the run over the depth: slope × w × D² / 2 + 2/3 × slope² ×
		// D³ (round the corners), which with the sides makes a sloped pit's volume.
		const slope = runAt( geom.profileAt( D ), D ) / D;
		cut += slope * geom.width * D * D / 2 + 2 / 3 * slope * slope * D ** 3;

	}

	const laid = Math.max( 0, length - ( geom.trim?.start ?? 0 ) - ( geom.trim?.end ?? 0 ) );
	const bedding = geom.width * params.bedding * laid;
	const pipe = params.carries === 'duct' ? params.ductWidth * params.ductHeight * laid : Math.PI / 4 * outsideHeight( params ) ** 2 * laid;
	const backfill = cut - bedding - pipe;
	return { cut, bedding, pipe, backfill, loose: cut * SWELL, surplus: ( bedding + pipe ) * SWELL };

}

// The bends along a path for shoring `width` wide (the cut's): [ { point, s, deflection, turn,
// outside, setback, open, overlap } ] for each inner point. point is the bend's point, counted from 1;
// s how far along the path; deflection how far the path turns there (degrees, 0 straight); turn +1
// to the left going first to last, -1 to the right; outside the side the outside of the bend is on
// (+1 right, -1 left, as nearestOnPath's side). Straight runs of shoring (boxes, bays) stop setback
// short of the point on each leg, ( width / 2 ) × tan( deflection / 2 ), so their inside corners just
// meet; that leaves open, twice the setback, of the outside wall bare between them, and is what the
// inside walls would overlap by if the runs went to the point (overlap). A kink of RAIL_LINE (5
// degrees) or less needs no setback: the runs carry on.
export function bendsOf( path, width ) {

	const bends = [];
	for ( let i = 1; i < path.legs.length; i ++ ) {

		const [ a, b ] = [ path.legs[ i - 1 ].dir, path.legs[ i ].dir ];
		const cross = a[ 0 ] * b[ 1 ] - a[ 1 ] * b[ 0 ];
		const deflection = Math.atan2( Math.abs( cross ), a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] ) * 180 / Math.PI;
		const setback = deflection <= RAIL_LINE ? 0 : width / 2 * Math.tan( deflection * Math.PI / 360 );
		const turn = cross >= 0 ? 1 : - 1;
		bends.push( { point: i + 1, s: path.legs[ i ].s0, deflection, turn, outside: turn, setback, open: 2 * setback, overlap: 2 * setback } );

	}

	return bends;

}

// Where a leg's straight shoring can go: { s0, s1 }, its length less the setbacks at its bends and,
// at an end joined to a manhole, `trim` ({ start, end }: how far in from that end of the path).
export function legStretch( geom, index, trim = {}, bends = bendsOf( geom.path, geom.width ) ) {

	const leg = geom.path.legs[ index ];
	const last = geom.path.legs.length - 1;
	const s0 = leg.s0 + ( index > 0 ? bends[ index - 1 ].setback : 0 ) + ( index === 0 ? trim.start ?? 0 : 0 );
	const s1 = leg.s1 - ( index < last ? bends[ index ].setback : 0 ) - ( index === last ? trim.end ?? 0 : 0 );
	return { s0, s1: Math.max( s0, s1 ) };

}

// The highest ground over the centreline from s0 to s1, read every GROUND_STEP.
export function highestGround( geom, s0, s1 ) {

	let most = Math.max( groundAlong( geom, s0 ), groundAlong( geom, s1 ) );
	for ( let s = Math.ceil( s0 / GROUND_STEP ) * GROUND_STEP; s < s1; s += GROUND_STEP ) most = Math.max( most, groundAlong( geom, s ) );
	return most;

}

// The deepest the floor is below the ground from s0 to s1, read every GROUND_STEP.
export function deepestAlong( geom, s0, s1 ) {

	let most = Math.max( geom.depthAt( s0 ), geom.depthAt( s1 ) );
	for ( let s = Math.ceil( s0 / GROUND_STEP ) * GROUND_STEP; s < s1; s += GROUND_STEP ) most = Math.max( most, geom.depthAt( s ) );
	return most;

}

// What the pipe or duct bank needs over the floor to go under the shoring's lowest member: the
// bedding, its outside height and room over it (shoring-sizes.js pipeNeed).
export function pipeRoom( params ) {

	return pipeNeed( { bedding: params.bedding, height: outsideHeight( params ) } );

}

// How high a trench box's lower spreaders go: 1.2 m up as boxes come, raised to clear the pipe up to
// a high-clearance box's 2 m (makers' data). { at, need, enough }: enough false when even 2 m won't
// clear it.
export function boxSpreaders( params ) {

	const need = pipeRoom( params );
	const wanted = Math.max( SPREADER_AT, need + SPREADER_RADIUS );
	return { at: round( Math.min( HIGH_SPREADER, wanted ), 3 ), need, enough: wanted <= HIGH_SPREADER + 1e-9 };

}

// Trench boxes, for a trench in boxes (geom.faces, set by the editor, is where a joined manhole's
// shoring stops them): each leg lined on its own, [ { leg, index, lengths, stack,
// across, run, open, ends, depth, boxes, spreaderAt } ]: box lengths along the leg (ft, boxRun), panel
// heights for the leg's deepest point (ft, boxStack), the width outside the panels, the run's length,
// what it leaves open at each end (m; ends: [ at its start, at its end ]) and that depth. The run is
// laid in the leg's length less its setbacks at bends (bendsOf) and `trim` at an end joined to a
// manhole ({ start, end }, m in from that end of the path): centred, or from the joined end, leaving
// the odd length at the other. boxes: [ { s0, s1, ft, stack, depth, floor } ], each box along the path,
// its own stack for the highest ground over it less the floor at its middle, where it stands (so the
// stack steps down where the ground falls). spreaderAt: how high the lower spreaders go
// (boxSpreaders). [] for any other sides.
export function trenchBoxes( geom, trim = { start: 0, end: 0 } ) {

	if ( ! geom.boxed ) return [];
	const { params } = geom;
	const bends = bendsOf( geom.path, geom.width );
	const last = geom.path.legs.length - 1;
	const spreaderAt = boxSpreaders( params ).at;
	return geom.path.legs.map( ( leg, index ) => {

		let depth = 0;
		for ( let s = leg.s0; s < leg.s1 + GROUND_STEP; s += GROUND_STEP ) depth = Math.max( depth, geom.depthAt( Math.min( s, leg.s1 ) ) );
		const stretch = legStretch( geom, index, trim, bends );
		const along = stretch.s1 - stretch.s0;
		const lengths = boxRun( along );
		const run = lengths.reduce( ( sum, ft ) => sum + ft * FT, 0 );
		const fromStart = index === 0 && ( trim.start ?? 0 ) > 0;
		const fromEnd = ! fromStart && index === last && ( trim.end ?? 0 ) > 0;
		const spare = Math.max( 0, along - run );
		const ends = fromStart ? [ 0, spare ] : fromEnd ? [ spare, 0 ] : [ spare / 2, spare / 2 ];
		let s = fromStart ? stretch.s0 : fromEnd ? stretch.s1 - run : stretch.s0 + ( along - run ) / 2;
		const boxes = lengths.map( ft => {

			const s0 = s, s1 = s + ft * FT;
			s = s1;
			const floor = floorAt( geom.levels, params, ( s0 + s1 ) / 2 );
			const deep = Math.max( 0, highestGround( geom, s0, s1 ) - floor );
			return { s0, s1, ft, stack: boxStack( deep ), depth: deep, floor };

		} );
		return { leg, index, lengths, stack: boxStack( depth ), across: geom.width, run, open: Math.max( ...ends ), ends, depth, boxes, spreaderAt };

	} );

}

// The height over the floor of a box's lowest spreaders, as shoring-models.js trenchBox draws them:
// spreaderAt in a base box, half way up a box under 2 m.
export function lowestSpreader( stack, spreaderAt ) {

	const height = stack[ 0 ] * FT;
	return height < 2 ? height / 2 : spreaderAt;

}

// What WorkSafeBC and the tool's own checks say about the trench, as excavationFlags gives them:
// [ { id, level ('stop', 'warn' or 'note'), text, source } ].
export function trenchFlags( params, geom ) {

	const flags = [];
	const add = ( id, level, text, source ) => flags.push( { id, level, text, source } );
	const D = geom.maxDepth;
	const deep = D > SAFE_DEPTH;
	const metres = value => `${ round( value, 2 ) } m`;
	const profile = geom.profileAt( D );
	const slope = slopeOf( params );
	const soil = SOILS[ params.soil ];
	// A width set by hand that leaves no room, or less than the clearance each side, for what goes in
	// it (between the shoring's walls, when shored).
	const wall = geom.shored ? 2 * wallRoom( params.method, params.sheeting ) : 0;
	const room = geom.width - wall - outsideWidth( params );
	const what = params.carries === 'duct' ? 'duct bank' : 'pipe';
	const between = geom.shored ? ` between the ${ { box: 'panels', hydraulic: 'rails', 'slide-rail': 'posts', 'sheet-piles': 'sheets' }[ params.method ] }` : '';
	if ( room < - 1e-9 ) add( 'too-narrow', 'stop', `Too narrow: ${ metres( geom.width - wall ) }${ between }, and the ${ what } is ${ metres( outsideWidth( params ) ) } across: widen it (0 works it out).`, 'Tool check: width' );
	else if ( room < 2 * params.clearance - 1e-9 ) add( 'too-narrow', 'warn', `Narrow: ${ metres( room / 2 ) } each side of the ${ what }${ between }, under the ${ metres( params.clearance ) } clearance: room to lay it and compact round it.`, 'Tool check: width' );
	if ( geom.boxed ) {

		const inside = geom.width - 2 * PANEL;
		if ( inside > MAX_SPREAD ) add( 'box-wide', 'warn', `Too wide for a trench box: ${ metres( inside ) } between the panels, and spreaders reach about ${ MAX_SPREAD } m. Narrow it, or slope or shore it.`, 'Trench box makers\' data' );
		const runs = trenchBoxes( geom, geom.faces );
		for ( const box of runs ) {

			const name = geom.path.legs.length > 1 ? `Leg ${ box.index + 1 }` : 'The trench';
			if ( box.lengths.length === 0 ) add( `box-short-${ box.index }`, 'warn', `${ name } is ${ metres( box.leg.length ) } long, too short for the shortest trench box (${ metres( BOX_LENGTHS[ BOX_LENGTHS.length - 1 ] * FT ) }): slope or shore it.`, 'Trench box makers\' data' );
			else {

				// What's left open at an end joined to a manhole is the junction's gap
				// (trench-shoring.js reports it), not this.
				const left = box.ends.map( ( open, k ) => ( k === 0 ? box.index === 0 && geom.faces?.start > 0 : box.index === geom.path.legs.length - 1 && geom.faces?.end > 0 ) ? 0 : open );
				const open = Math.max( ...left );
				if ( open > 0.05 && box.depth > SAFE_DEPTH ) add( `box-ends-${ box.index }`, 'note', left[ 0 ] === left[ 1 ] ? `${ name }: the boxes leave ${ metres( open ) } open at each end: slope those ends or fit end plates before anyone works there.` : `${ name }: the boxes leave ${ metres( open ) } open at the ${ left[ 0 ] > left[ 1 ] ? 'start' : 'end' }: slope it or fit end plates before anyone works there.`, 'WorkSafeBC 20.81(2)' );

			}
			// Where the stack changes along the leg: each change, as it steps down or up.
			const steps = [];
			box.boxes.forEach( ( one, k ) => {

				const before = box.boxes[ k - 1 ]?.stack;
				const height = stack => stack.reduce( ( sum, ft ) => sum + ft, 0 );
				if ( before && stackText( one.stack ) !== stackText( before ) ) steps.push( `${ height( one.stack ) > height( before ) ? 'down' : 'up' } from ${ stackText( before ) } to ${ stackText( one.stack ) } at ${ chainage( one.s0 ) }` );

			} );
			if ( steps.length ) add( `box-step-${ box.index }`, 'note', `${ name } steps ${ steps.join( ', then ' ) }: each box stacked for the ground over it.`, 'Tool default' );

		}

		for ( const bend of bendsOf( geom.path, geom.width ) ) {

			const D = geom.depthAt( bend.s );
			if ( D > SAFE_DEPTH && bend.open > 0.3 ) add( `box-bend-${ bend.point }`, 'warn', `Bend at point ${ bend.point } (${ Math.round( bend.deflection ) }°): the boxes stop ${ metres( bend.setback ) } short each side, leaving ${ metres( bend.open ) } of the outside wall bare: a short box across the corner, end plates, or slope the corner back.`, 'WorkSafeBC 20.81(2)' );

		}

		// The spreaders over the pipe: raised in a high-clearance box, or no box clears it.
		const spreaders = boxSpreaders( params );
		const pipe = pipeOf( params ).label.replace( / \(.*\)$/, '' );
		if ( ! spreaders.enough ) add( 'box-spreaders', 'stop', `No box's spreaders clear ${ params.carries === 'duct' ? `a ${ metres( outsideHeight( params ) ) } high duct bank` : `a ${ metres( outsideHeight( params ) ) } pipe` }: it needs ${ metres( spreaders.need ) } under them and a high-clearance box gives ${ HIGH_SPREADER } m: slide rail, or sheet piles with the struts above it.`, 'Trench box makers\' data' );
		else if ( spreaders.at > SPREADER_AT + 1e-9 ) add( 'box-spreaders', 'note', `Spreaders ${ metres( spreaders.at ) } up, to clear the ${ pipe }: a high-clearance box.`, 'Trench box makers\' data' );
		else if ( runs.some( box => box.boxes.some( one => lowestSpreader( one.stack, spreaders.at ) - SPREADER_RADIUS < spreaders.need - 1e-9 ) ) ) add( 'box-spreaders', 'warn', `A 1.2 m box's spreaders, ${ metres( lowestSpreader( [ 4 ], spreaders.at ) ) } up, don't clear the ${ pipe }: an 8 ft box, or slope it (it's no deeper than 1.2 m).`, 'Trench box makers\' data' );
		// Pipe lengths longer than the room between a box's spreader pairs.
		const laying = params.carries === 'pipe' ? PIPE_LENGTHS[ params.material ] : undefined;
		const shortest = Math.min( ...runs.flatMap( box => box.lengths ) );
		if ( laying && Number.isFinite( shortest ) ) {

			const clear = shortest * FT - 2 * Math.min( 0.6, shortest * FT / 4 );
			if ( laying > clear + 1e-9 ) add( 'pipe-length', 'note', `${ metres( laying ) } ${ MATERIAL_NAMES[ params.material ] } lengths are longer than the ${ metres( clear ) } between the spreaders of a ${ shortest } ft box: lower them at an angle, or use ${ BOX_LENGTHS[ 0 ] } ft boxes.`, 'Tool default' );

		}

		if ( deep ) add( 'box-data', 'note', 'Used to the maker\'s tabulated data for the soil and depth, with a copy on site.', 'WorkSafeBC 20.81(1)(f), G20.81' );

	} else if ( deep && profile.profile === 'vertical' && ! geom.shored ) {

		add( 'vertical', 'stop', `${ metres( D ) } deep with vertical sides and no shoring: slope or bench the sides, or shore them (a trench box, hydraulic shores, slide rail or sheet piles), before anyone goes in (over 1.2 m).`, 'WorkSafeBC 20.81(1)' );

	} else if ( deep && params.method === 'slope' && slope < STEEPEST ) {

		add( 'too-steep', 'stop', `${ metres( D ) } deep with the sides at ${ ratio( slope ) }, steeper than WorkSafeBC allows even in hard, solid soil (3 : 4): slope them back, bench them or use a trench box.`, 'WorkSafeBC 20.81(1), Figure 20-1' );

	} else if ( deep && params.method === 'slope' && slope < soil.slope ) {

		add( 'steeper-than-soil', 'warn', `Sloped at ${ ratio( slope ) }, steeper than the ${ ratio( soil.slope ) } suggested for soil ${ params.soil === 'wet' ? 'C (wet)' : params.soil }.`, `WorkSafeBC 20.81(1)(b); ${ soil.source }` );

	} else if ( deep && params.method === 'bench' && profile.rise > 1.2 + 1e-9 ) {

		add( 'bench-height', 'stop', `Benched with risers ${ metres( profile.rise ) } high, over 1.2 m.`, 'WorkSafeBC Figure 20-2' );

	}

	if ( deep && params.method === 'bench' && ! soil.benching ) add( 'bench-soil', 'warn', 'Benched in soft, sandy or filled ground: WorkSafeBC shows benching against the hard-soil line, and OSHA allows none in type C.', 'WorkSafeBC Figure 20-2; OSHA App. B, for comparison' );
	if ( D > ENGINEERED_DEPTH ) add( 'over-6m', 'warn', `${ metres( D ) } deep, over 6 m: dug to a qualified registered professional's written instructions (an engineer's with a trench box or shoring).`, 'WorkSafeBC 20.78' );
	const cover = coverAlong( geom, params );
	if ( cover.under.length && Number.isFinite( cover.least ) ) {

		const where = cover.under.map( ( [ a, b ] ) => `${ chainage( a ) } to ${ chainage( b ) }` ).join( ', ' );
		add( 'cover', 'warn', `Cover under ${ metres( params.minCover ) }: ${ metres( Math.max( 0, cover.least ) ) } over the ${ params.carries === 'duct' ? 'duct bank' : 'pipe' } at its least (${ chainage( cover.at ) }), from ${ where }. Lower it, or protect it where it's thin.`, 'Tool check: least cover' );

	}

	return flags;

}

// --- helpers ---------------------------------------------------------------------------------------

// A stack of panels, as boxes are called: "8 + 4 ft", "2 × 8 ft".
export function stackText( stack ) {

	return stack.length > 1 && stack.every( ft => ft === stack[ 0 ] ) ? `${ stack.length } × ${ stack[ 0 ] } ft` : `${ stack.join( ' + ' ) } ft`;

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
