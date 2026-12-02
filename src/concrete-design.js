// The design of a concrete pour, worked out from its params: footings (a strip along a path, open or
// round a loop, or a pad) and walls (along a path, on the ground, at a level or on the strip footing
// they're drawn over). Each kind's params (defaults, clamping, saving only what's set), its shape
// (the outline, volume and the form contact area), its levels, the concrete to order, the links (a
// wall standing on a footing), and the flags that aren't the forms'. No scene, no DOM and no
// three.js, so the editor (concrete.js), the MCP server and the tests (scripts/test-concrete.mjs) all
// use the same numbers. The forms are formwork-design.js's; docs/concrete.md explains both.
//
// A planning aid, not structural design: nothing here sizes a footing for bearing or a wall for its
// loads. The concrete's volume and areas are the drawn shape's, neat.
//
// Frames. A pour's points ([ [ u, v ], ... ], `params.points`) are metres from the item's origin as
// if it faced north: u east, v north, as a trench's are. A path's last point the same as its first
// makes a loop (a wall round a pit). A pad is centred on the origin, `width` across u and `length`
// along v. Levels are metres above the project's site point.

import { DENSITY, EXPOSURES, FC, WASTE, YD3, orderOf } from './concrete-sizes.js';
import { CEMENTS, PLACEMENTS } from './form-pressure.js';
import { MAX_POINTS, insidePolygon } from './polygon.js';
import { nearestOnPath, pathOf } from './trench-design.js';

export const FOOTING = 'footing';
export const WALL = 'concrete-wall';
// Labels: F1, W1... (and S1, C1 for slabs and columns, Section 2).
export const PREFIX = { footing: 'F', 'concrete-wall': 'W', slab: 'S', column: 'C' };

// A wall's path within this of its footing's edge still stands on it (m).
const ON_FOOTING = 0.05;
// A bend turning more than this (degrees) is drawn bevelled rather than mitred, and flagged.
const SHARPEST = 150;
// A wall thinner than this has no room for a curtain of bars and two covers (tool default).
const THINNEST = 0.15;

// --- dropdowns -----------------------------------------------------------------------------------

export const FOOTING_SHAPES = { 'strip, along a path': 'strip', 'pad': 'pad' };
export const FOOTING_FORMS = { 'lumber side boards on stakes': 'lumber', 'ply forms (studs, walers, ties)': 'ply', 'none: cast against the earth': 'earth' };
export const WALL_FORMS = { 'job-built ply (studs, walers, ties)': 'job-built', 'hand-set aluminium panels': 'hand-set', 'crane-set gang panels': 'gang' };
export const LEVEL_BY = { 'on the ground under it': 'ground', 'at a level': 'level' };
export const WALL_LEVEL_BY = { 'on the ground under it': 'ground', 'at a level': 'level', 'on the footing it\'s drawn over': 'footing' };
export const BRACE_SIDES = { 'right of the path (first to last)': 'right', 'left of the path': 'left', 'none (held another way)': 'none' };
export const CODES = { 'CSA (metric bars, A23.1 / A23.3)': 'csa', 'ACI 318 (# bars)': 'aci' };
export const STAGES = { 'bars only (no forms)': 'bars', 'formed, bars in': 'formed', 'poured, forms on': 'poured', 'stripped': 'stripped' };

const FC_VALUES = Object.values( FC );

// --- params --------------------------------------------------------------------------------------

// What each key means when it's missing, for a kind: the save leaves out keys at these values, so a
// pour placed by its tool saves only its points (or its shape), its label and what's been changed.
export function defaultsFor( kind ) {

	const shared = { label: '', fc: 25, exposure: 'N', code: 'csa', cover: 0, aggregate: 20, waste: null, stage: 'formed' };
	const pour = { rate: 1.5, temp: 10, density: DENSITY, cement: 'gu', placement: 'top' };
	if ( kind === WALL ) {

		return { ...shared, exposure: 'F-2', thickness: 0.2, height: 2.4, levelBy: 'ground', bottom: null, on: '', forms: 'job-built', ply: 'plyform', stud: '2x4', waler: '2x4', tie: 'snap', braces: 'right', ...pour };

	}

	return { ...shared, shape: 'strip', width: 0.6, length: 1.5, depth: 0.3, levelBy: 'ground', bottom: null, forms: 'lumber', ...pour };

}

// The params the tools give a new pour.
export function newFootingParams( points, label = '' ) {

	return { label, points };

}

export function newPadParams( label = '' ) {

	return { label, shape: 'pad' };

}

export function newWallParams( points, label = '' ) {

	return { label, points };

}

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
	};

}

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

// A footing's params with defaults filled in and clamped. Cheap, and never throws. A strip whose
// points are fewer than two keeps a stub; a pad keeps whatever points it had, unused, so switching
// back loses nothing.
export function normaliseFooting( p = {} ) {

	const d = defaultsFor( FOOTING );
	const shape = p.shape === 'pad' ? 'pad' : 'strip';
	const points = pathPoints( p.points ) ?? ( shape === 'strip' ? [ [ 0, - 1.5 ], [ 0, 1.5 ] ] : null );
	return {
		...sharedKeys( p, d ),
		shape,
		points,
		width: round( clamp( p.width, 0.2, 10, d.width ), 3 ),
		length: round( clamp( p.length, 0.2, 20, d.length ), 3 ),
		depth: round( clamp( p.depth, 0.1, 3, d.depth ), 3 ),
		levelBy: p.levelBy === 'level' ? 'level' : 'ground',
		bottom: level( p.bottom ),
		forms: Object.values( FOOTING_FORMS ).includes( p.forms ) ? p.forms : d.forms,
		...pourKeys( p, d ),
	};

}

// A wall's params, likewise.
export function normaliseWall( p = {} ) {

	const d = defaultsFor( WALL );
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
		...pourKeys( p, d ),
	};

}

// The params as they're saved: the points always (where it has them), every other key only where it
// differs from what its absence means.
function saveOf( kind, params ) {

	const d = defaultsFor( kind );
	const out = {};
	for ( const [ key, value ] of Object.entries( params ) ) {

		if ( key === 'points' ) {

			if ( value ) out.points = value;
			continue;

		}

		if ( Object.hasOwn( d, key ) && d[ key ] === value ) continue;
		out[ key ] = value;

	}

	return out;

}

export const saveFooting = params => saveOf( FOOTING, params );
export const saveWall = params => saveOf( WALL, params );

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

// What a pour is, on plan and in the air: { length (its centreline, m), area (on plan, m²), volume
// (neat, m³), contact (the form face against the concrete, m²), ends (formed ends: 0 for a loop or a
// pad), outline (rings, as stripOutline), legs (the path's), height (its top above its bottom) }.
// A strip or a wall's area is its width times its centreline's length (the mitres add and take away
// the same); a footing cast against the earth has no contact area.
export function pourShape( kind, params ) {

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
// on a footing on the footing's top (`footingTop`, null where it doesn't stand on one).
export function pourLevels( kind, params, ground, { footingTop = null } = {} ) {

	let bottom = ground;
	if ( params.levelBy === 'level' && params.bottom !== null ) bottom = params.bottom;
	else if ( params.levelBy === 'footing' && footingTop !== null ) bottom = footingTop;
	return { bottom, top: bottom + ( kind === WALL ? params.height : params.depth ), ground };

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

// --- flags ---------------------------------------------------------------------------------------

// What the checks that aren't the forms' say: [ { id, level, text, source } ]. levels as pourLevels
// gives them; `offFooting` for a wall set on a footing it no longer stands on (or that's gone), and
// `footingStage` the stage of the footing it does stand on.
export function pourFlags( kind, params, shape, levels, { offFooting = false, footingStage = null } = {} ) {

	const flags = [];
	const add = ( id, level, text, source ) => flags.push( { id, level, text, source } );
	const exposure = EXPOSURES[ params.exposure ];
	if ( exposure && params.fc < exposure.fc ) add( 'fc-low', 'warn', `${ params.fc } MPa is under the ${ exposure.fc } MPa${ exposure.days ? ' at 56 days' : '' } that exposure ${ params.exposure } needs: raise f'c, or check the exposure.`, 'CSA A23.1-19 Table 2' );
	if ( kind === WALL && offFooting ) add( 'wall-off-footing', 'warn', 'It\'s set on a footing, but its path isn\'t within that footing any more (or the footing\'s gone): it stands on the ground under it. Move it back over the footing, or set its level.', 'Tool check: levels' );
	if ( kind === WALL && ( footingStage === 'bars' || footingStage === 'formed' ) ) add( 'footing-unpoured', 'note', 'The footing it stands on is shown not yet poured: it\'s poured (and its side forms stripped) before this wall is formed on it, with its dowels and keyway in.', 'tool default' );
	if ( kind === WALL && params.thickness < THINNEST - 1e-9 ) add( 'wall-thin', 'note', `${ Math.round( params.thickness * 1000 ) } mm thick: under ${ THINNEST * 1000 } mm there's little room for a curtain of bars, two covers and a vibrator.`, 'tool default' );
	if ( levels && levels.top < levels.ground - 0.01 ) add( 'under-ground', 'note', `Its top (${ levels.top.toFixed( 2 ) }) is below the ground under it (${ levels.ground.toFixed( 2 ) }), so it's buried and hidden: dig for it first (an excavation or a trench), or set its level.`, 'Tool check: levels' );
	const sharp = params.points && ! ( kind === FOOTING && params.shape === 'pad' ) ? sharpBends( params.points ) : 0;
	if ( sharp ) add( 'sharp-bend', 'note', `${ sharp } bend${ sharp > 1 ? 's turn' : ' turns' } more than ${ SHARPEST }°: drawn bevelled, and hard to form; square it up or split the pour there.`, 'tool default' );
	return flags;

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
