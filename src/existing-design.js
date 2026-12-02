// An existing structure: whatever's already there, in concrete or otherwise, drawn as an outline on
// plan (a rectangle or any polygon) extruded between its bottom and its top, with a label, a colour
// and a status: existing (in place, hatched) or demo (to be demolished, red). New work stands on it
// (concrete-design.js's `on`), is cast against its faces (against-design.js) and is dowelled into it
// (dowel-design.js). No scene, no DOM and no three.js: the editor (existing.js), the MCP server
// (add_existing) and the tests (scripts/test-existing.mjs) use the same numbers.
//
// Its points are metres from the item's origin as if it faced north (u east, v north), closed (the
// last joins the first without repeating it), as a slab's are. Levels are metres above the project's
// site point: its bottom on the ground under it, or at a level, and its top its height over that.

import { MAX_POINTS, MIN_POINTS, isSimple, perimeter, polygonArea } from './polygon.js';
import { DEMO_DENSITY } from './concrete-design.js';

export const EXISTING = 'existing-structure';
export const EXISTING_STATUSES = { 'existing: in place': 'existing', 'demo: to be demolished': 'demo' };
export const EXISTING_LEVEL_BY = { 'on the ground under it': 'ground', 'at a level': 'level' };
// Drawn this grey unless it's given a colour of its own; demo is always red.
export const EXISTING_COLOUR = '#9a9c9e';
export const DEMO_COLOUR = '#d9412e';
// A 2 m square, 1 m tall, until it's drawn.
const SQUARE = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ];
const HEIGHT = { least: 0.05, most: 100, default: 1 };

// What each key means when it's missing: the save leaves out keys at these.
export function existingDefaults() {

	return { label: '', status: 'existing', colour: '', levelBy: 'ground', bottom: null, height: HEIGHT.default };

}

// Its params with defaults filled in and clamped. Never throws. An outline that crosses itself, or
// has fewer than three corners, is the 2 m square.
export function normaliseExisting( p = {} ) {

	const d = existingDefaults();
	let points = polygonPoints( p.points );
	if ( ! points || points.length < MIN_POINTS || ! isSimple( points ) ) points = SQUARE.map( q => [ ...q ] );
	return {
		label: typeof p.label === 'string' ? p.label.trim().slice( 0, 24 ) : '',
		status: p.status === 'demo' ? 'demo' : 'existing',
		colour: typeof p.colour === 'string' && /^#[0-9a-f]{6}$/i.test( p.colour ) ? p.colour.toLowerCase() : '',
		points,
		levelBy: p.levelBy === 'level' ? 'level' : 'ground',
		bottom: level( p.bottom ),
		height: round( clamp( p.height, HEIGHT.least, HEIGHT.most, d.height ), 3 ),
	};

}

// As saved: its points always, every other key only where it isn't its default.
export function saveExisting( params ) {

	const p = normaliseExisting( params );
	const d = existingDefaults();
	const out = {};
	for ( const [ key, value ] of Object.entries( p ) ) {

		if ( key === 'points' ) out.points = value.map( q => [ ...q ] );
		else if ( d[ key ] !== value ) out[ key ] = value;

	}

	return out;

}

// A rectangle's corners, centred on its origin: width across (u), length along (v).
export function rectangleOutline( width, length ) {

	const [ hw, hl ] = [ width / 2, length / 2 ];
	return [ [ - hw, - hl ], [ hw, - hl ], [ hw, hl ], [ - hw, hl ] ];

}

// { outline: [ ring ], area, perimeter, volume, height }.
export function existingShape( params ) {

	const area = polygonArea( params.points );
	return { outline: [ params.points ], area, perimeter: perimeter( params.points ), volume: area * params.height, height: params.height };

}

// { bottom, top, ground }: its bottom on the ground under it, or at its level.
export function existingLevels( params, ground ) {

	const bottom = params.levelBy === 'level' && params.bottom !== null ? params.bottom : ground;
	return { bottom, top: bottom + params.height, ground };

}

// The next label: E1, E2...
export function nextExistingLabel( labels ) {

	const taken = labels.map( label => /^E(\d+)$/i.exec( String( label ?? '' ).trim() ) ).filter( Boolean ).map( m => Number( m[ 1 ] ) );
	return `E${ Math.max( 0, ...taken ) + 1 }`;

}

// The colour it's drawn in: red to come out, else its own or the grey.
export function existingColour( params ) {

	return params.status === 'demo' ? DEMO_COLOUR : params.colour || EXISTING_COLOUR;

}

// What its Notes say: [ { id, level, text, source } ].
export function existingNotes( params, shape ) {

	if ( params.status === 'demo' ) return [ { id: 'demo', level: 'note', text: `To be demolished: about ${ shape.volume.toFixed( 2 ) } m³ to break out and haul (about ${ ( shape.volume * DEMO_DENSITY ).toFixed( 1 ) } t at ${ DEMO_DENSITY } t/m³ if it's concrete). Check it for bars, post-tensioning and services, and shore whatever it holds up, before it's cut.`, source: 'tool default; WorkSafeBC Part 20 (demolition, verify)' } ];
	return [ { id: 'existing', level: 'note', text: 'Existing, drawn as surveyed or as the record drawings have it: check its size, level and condition on site, and scan it (GPR) for bars before drilling into it.', source: 'tool default' } ];

}

// --- helpers -------------------------------------------------------------------------------------

// [ [ u, v ], ... ] to the centimetre, without repeats or a closing repeat, at most MAX_POINTS.
function polygonPoints( list ) {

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

	if ( out.length > 3 && out[ 0 ][ 0 ] === out[ out.length - 1 ][ 0 ] && out[ 0 ][ 1 ] === out[ out.length - 1 ][ 1 ] ) out.pop();
	return out;

}

function level( value ) {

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
