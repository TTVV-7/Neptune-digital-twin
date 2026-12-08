// An existing structure: whatever's already there, in concrete or otherwise, drawn as an outline on
// plan (a rectangle or any polygon) extruded between its bottom and its top, with a label, a colour
// and a status: existing (in place, hatched) or demo (to be demolished, red). New work stands on it
// (concrete-design.js's `on`), is cast against its faces (against-design.js) and is dowelled into it
// (dowel-design.js). No scene, no DOM and no three.js: the editor (existing.js), the MCP server
// (add_existing) and the tests (scripts/test-existing.mjs) use the same numbers.
//
// It may be stepped (steps: two or more tiers, each an outline between two heights over its bottom,
// extrude-shape.js) and chamfered (chamferTop, chamferBottom, chamferVertical), cut at a level for
// partial demo (cutAt: existing below, demo above), marked with its condition (sound, delaminated,
// unknown) and VERIFY ON SITE (verify), linked to the items it adjoins (adjacent: their ids), and
// joined with others into one solid (joined: the join's name, join-design.js).
// Those keys are kept, and saved, only where they're set: a structure without them is as it always
// was.
//
// Its points are metres from the item's origin as if it faced north (u east, v north), closed (the
// last joins the first without repeating it), as a slab's are. Levels are metres above the project's
// site point: its bottom on the ground under it, or at a level, and its top its height over that.

import { MAX_POINTS, MIN_POINTS, isSimple, perimeter, polygonArea } from './polygon.js';
import { DEMO_DENSITY } from './concrete-design.js';
import { chamferOf, cutTiers, solidShape, solidVolume, stepsOf } from './extrude-shape.js';
import { joinOf } from './join-design.js';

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
	// Steps set its outline (the first's) and its height (the highest top).
	const steps = stepsOf( p.steps );
	if ( steps.length > 1 ) {

		points = steps[ 0 ].points.map( q => [ ...q ] );
		p = { ...p, height: Math.max( ...steps.map( t => t.to ) ) };

	}
	return {
		label: typeof p.label === 'string' ? p.label.trim().slice( 0, 24 ) : '',
		status: p.status === 'demo' ? 'demo' : 'existing',
		colour: typeof p.colour === 'string' && /^#[0-9a-f]{6}$/i.test( p.colour ) ? p.colour.toLowerCase() : '',
		points,
		levelBy: p.levelBy === 'level' ? 'level' : 'ground',
		bottom: level( p.bottom ),
		height: round( clamp( p.height, HEIGHT.least, HEIGHT.most, d.height ), 3 ),
		...extrasOf( p ),
	};

}

export const CONDITIONS = [ 'sound', 'delaminated', 'unknown' ];

// The keys kept only where they're set: steps (two or more; they set its points and height),
// chamfers, cutAt, condition, verify, adjacent.
function extrasOf( p ) {

	const out = {};
	const steps = stepsOf( p.steps );
	if ( steps.length > 1 ) out.steps = steps;
	const c = chamferOf( p );
	if ( c.top ) out.chamferTop = c.top;
	if ( c.bottom ) out.chamferBottom = c.bottom;
	if ( c.vertical ) out.chamferVertical = c.vertical;
	const cut = level( p.cutAt );
	if ( cut !== null ) out.cutAt = cut;
	if ( CONDITIONS.includes( p.condition ) ) out.condition = p.condition;
	if ( p.verify === true ) out.verify = true;
	const adjacent = Array.isArray( p.adjacent ) ? [ ...new Set( p.adjacent.filter( id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test( id ) ) ) ].slice( 0, 20 ) : [];
	if ( adjacent.length ) out.adjacent = adjacent;
	// Joined with others into one solid (join-design.js): drawn as one, each kept as itself.
	const joined = joinOf( p.joined );
	if ( joined ) out.joined = joined;
	return out;

}

// As saved: its points always, every other key only where it isn't its default.
export function saveExisting( params ) {

	const p = normaliseExisting( params );
	const d = existingDefaults();
	const out = {};
	for ( const [ key, value ] of Object.entries( p ) ) {

		if ( key === 'points' ) out.points = value.map( q => [ ...q ] );
		else if ( key === 'steps' ) out.steps = value.map( s => ( { points: s.points.map( q => [ ...q ] ), from: s.from, to: s.to } ) );
		else if ( key === 'adjacent' ) out.adjacent = [ ...value ];
		else if ( key === 'height' && p.steps ) continue;
		else if ( d[ key ] !== value ) out[ key ] = value;

	}

	return out;

}

// A rectangle's corners, centred on its origin: width across (u), length along (v).
export function rectangleOutline( width, length ) {

	const [ hw, hl ] = [ width / 2, length / 2 ];
	return [ [ - hw, - hl ], [ hw, - hl ], [ hw, hl ], [ - hw, hl ] ];

}

// { outline: [ ring ], area, perimeter, volume, height }; stepped or chamfered, also tiers (as
// extrude-shape.js solidShape gives them) and its volume exact.
export function existingShape( params ) {

	if ( params.steps?.length || params.chamferTop || params.chamferBottom || params.chamferVertical ) {

		const solid = solidShape( params );
		return { ...solid, perimeter: perimeter( params.points ) };

	}

	const area = polygonArea( params.points );
	return { outline: [ params.points ], area, perimeter: perimeter( params.points ), volume: area * params.height, height: params.height };

}

// The tiers it's drawn and cut with (solidShape's), stepped or not.
export function existingTiers( params ) {

	return solidShape( params ).tiers;

}

// { bottom, top, ground, cut }: its bottom on the ground under it, or at its level; cut, its cutAt
// where that's between its bottom and its top (else left out).
export function existingLevels( params, ground ) {

	const bottom = params.levelBy === 'level' && params.bottom !== null ? params.bottom : ground;
	const top = bottom + params.height;
	const cut = Number.isFinite( params.cutAt ) && params.cutAt > bottom + 1e-3 && params.cutAt < top - 1e-3 ? params.cutAt : null;
	return cut === null ? { bottom, top, ground } : { bottom, top, ground, cut };

}

// What comes out of it: all of it to demolish, or what's over its cut. { volume, tonnes, below,
// cut: { level, length, area } (the saw cut round it there) } or null.
export function existingDemo( params, levels ) {

	const shape = existingShape( params );
	if ( params.status === 'demo' ) return { volume: shape.volume, tonnes: shape.volume * DEMO_DENSITY, below: 0, cut: null };
	if ( levels.cut === undefined || levels.cut === null ) return null;
	const solid = solidShape( params );
	const at = levels.cut - levels.bottom;
	const above = solidVolume( solid.tiers, at, Infinity );
	let length = 0, area = 0;
	for ( const tier of cutTiers( solid.tiers, at ) ) {

		const t = Math.max( 0, tier.from + tier.bottom - at ) + Math.max( 0, at - ( tier.to - tier.top ) );
		const a = tier.terms.area - tier.terms.perimeter * t + tier.terms.k * t * t;
		length += tier.terms.perimeter - 2 * tier.terms.k * t;
		area += a;

	}

	return { volume: above, tonnes: above * DEMO_DENSITY, below: shape.volume - above, cut: { level: levels.cut, length, area } };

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

// What its Notes say: [ { id, level, text, source } ]. levels (existingLevels) for its cut.
export function existingNotes( params, shape, levels = null ) {

	const extra = [];
	if ( params.condition === 'delaminated' ) extra.push( { id: 'delaminated', level: 'warn', text: 'Marked delaminated: sound it out and remove the loose concrete back to sound before anything is cast against or dowelled into it.', source: 'tool default; ICRI 310.1R (verify)' } );
	else if ( params.condition === 'unknown' ) extra.push( { id: 'condition-unknown', level: 'note', text: 'Its condition is unknown: inspect it (sound it, core it if need be) before it\'s relied on.', source: 'tool default' } );
	if ( params.verify ) extra.push( { id: 'verify', level: 'note', text: 'VERIFY ON SITE: its size, level and position are to be checked on site before work that depends on them.', source: 'tool default' } );
	const cut = params.status !== 'demo' && levels ? existingDemo( params, levels ) : null;
	if ( cut ) return [ { id: 'cut', level: 'note', text: `Cut at ${ cut.cut.level.toFixed( 3 ) }: about ${ cut.volume.toFixed( 2 ) } m³ above it to break out and haul (about ${ cut.tonnes.toFixed( 1 ) } t at ${ DEMO_DENSITY } t/m³ if it's concrete), ${ cut.below.toFixed( 2 ) } m³ left in place; a saw cut ${ cut.cut.length.toFixed( 2 ) } m round, ${ cut.cut.area.toFixed( 2 ) } m² of section. Scan it (GPR) for bars and services before cutting, and shore whatever it holds up.`, source: 'tool default; WorkSafeBC Part 20 (demolition, verify)' }, ...extra ];
	return [ ...existingNotesOf( params, shape ), ...extra ];

}

function existingNotesOf( params, shape ) {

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
