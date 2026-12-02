// The design of a manhole, catch basin, utility vault or handhole: its type and size (the library's
// precast structures), its levels (the rim, the invert of its channel or lowest pipe, the bottom of
// its base and the floor of the pit it's set in), the pit round it as an excavation's params, the
// trenches joined to it, and its flags. No scene, no DOM and no three.js, so the editor (manholes.js),
// the MCP server and the tests (scripts/test-manhole.mjs) all use the same numbers.
// docs/earthworks.md explains them for users.
//
// A planning aid, not engineering design: the levels are shown and checked, not designed, and the
// pit's sides follow the excavation's soil rules (excavation-design.js).
//
// Levels are metres above the project's site point (the editor's "up"); depths metres down from the
// rim. A structure's frame: u across it (its width), v along it (its length), as a pit's.

import { PANEL } from './box-run.js';
import { SAFE_DEPTH, SYSTEMS, WALER_DEPTH, normaliseExcavation } from './excavation-design.js';
import { BRACE, MANHOLE_BOX, SHEETING, SLIDE_RAIL } from './shoring-sizes.js';
import { BEDDING, SWELL } from './trench-design.js';

// Room round the structure to its pit's floor: what a crew needs to set and grout the sections.
export const PIT_CLEARANCE = 0.6;
// A trench end within this far of a structure's outside, on plan, snaps to it.
export const SNAP_REACH = 1;
// The fall to keep across a structure, from the lowest pipe in to the pipe out (m).
export const FALL = 0.03;
// A pipe coming in more than this above the invert needs a drop pipe (m).
export const DROP_PIPE = 0.6;

const INCH = 0.0254;

// The types, from the library's precast structures: inside size (m, across × along), wall and base
// thickness, the depth to the invert and the sump a new one has, the least depth its cone or frame
// fits in, and the library model it's drawn from (none for a handhole: the library's stands on
// dunnage, as delivered).
export const TYPES = {
	manhole: { label: '1200 mm manhole', prefix: 'MH', round: true, inside: [ 48 * INCH, 48 * INCH ], wall: 5 * INCH, base: 0.2, depth: 2.4, sump: 0, least: 1.5, model: 'manhole-precast-48', name: '1200 mm inside' },
	'catch-basin': { label: 'Catch basin', prefix: 'CB', round: false, inside: [ 24 * INCH, 36 * INCH ], wall: 6 * INCH, base: 0.15, depth: 1.2, sump: 0.3, least: 0.6, model: 'catch-basin-2x3', name: '0.61 × 0.91 m inside' },
	vault: { label: 'Utility vault', prefix: 'VLT', round: false, inside: [ 96 * INCH, 144 * INCH ], wall: 8 * INCH, base: 0.25, depth: 2.1, sump: 0, least: 1, model: 'utility-vault-8x12', name: '2.44 × 3.66 m inside' },
	handhole: { label: 'Handhole', prefix: 'HH', round: false, inside: [ 24 * INCH, 36 * INCH ], wall: 3 * INCH, base: 0.1, depth: 0.6, sump: 0, least: 0.3, model: null, name: '0.61 × 0.91 m inside' },
};
// Dropdown names -> values, for the P panel.
export const TYPE_OPTIONS = Object.fromEntries( Object.entries( TYPES ).map( ( [ type, t ] ) => [ t.label, type ] ) );
export const RIM_BY = { 'the ground (follows it)': 'ground', 'a fixed level': 'level' };
// The pit's sides: sloped or stepped as an excavation's, or shored with a manhole box (a four-sided
// trench shield), slide rail, sheet piles round a waler frame, or a hydraulic manhole brace
// (manhole-shoring.js lays them out).
export const PIT_METHODS = { 'sloped (0 = vertical)': 'slope', 'stepped (benched)': 'bench', 'manhole box': 'box', 'slide rail': 'slide-rail', 'sheet piles + waler frame': 'sheet-piles', 'hydraulic manhole brace': 'hydraulic' };
export const PIT_SHORED = [ 'box', 'slide-rail', 'sheet-piles', 'hydraulic' ];
// A slide rail pit's posts: corner posts where each side is one bay, else linear posts along the long
// sides with end panels across the short ones (manhole-shoring.js).
export const RAIL_POSTS = { 'as the size suits': 'auto', 'corner posts': 'corner', 'linear posts + end panels': 'linear' };

// Whether its pit is shored rather than sloped or stepped.
export function isShoredPit( params ) {

	return PIT_SHORED.includes( params.method );

}

// What each key means when it's missing, for a type: saveManhole() leaves out keys at these values.
export function defaultsFor( type ) {

	const t = TYPES[ type ] ?? TYPES.manhole;
	return {
		label: '',
		depth: t.depth,
		rimBy: 'ground',
		rimLevel: null,
		sump: t.sump,
		clearance: PIT_CLEARANCE,
		method: 'slope',
		soil: 'C',
		slopeBy: 'custom',
		slope: 1,
		benchHeight: 0,
		benchWidth: 0,
		railPosts: 'auto',
		// A brace's pit has four walls to sheet, so it comes sheeted.
		sheeting: 'plywood',
	};

}

// --- params ----------------------------------------------------------------------------------------

// The params the Manhole tool gives a new structure: its type and label, its pit's sides sloped for
// the soil.
export function newManholeParams( type = 'manhole', label = '' ) {

	return { type, label, slopeBy: 'soil' };

}

// Params with the type's defaults filled in and clamped. Cheap, and never throws.
export function normaliseManhole( p = {} ) {

	const type = Object.hasOwn( TYPES, p.type ) ? p.type : 'manhole';
	const d = defaultsFor( type );
	const soil = normaliseExcavation( { soil: p.soil, slopeBy: p.slopeBy, slope: p.slope ?? d.slope, benchHeight: p.benchHeight, benchWidth: p.benchWidth } );
	return {
		type,
		label: typeof p.label === 'string' ? p.label.trim().slice( 0, 12 ) : '',
		depth: round( clamp( p.depth, 0.3, 12, d.depth ), 3 ),
		rimBy: p.rimBy === 'level' ? 'level' : 'ground',
		rimLevel: level( p.rimLevel ),
		sump: round( clamp( p.sump, 0, 2, d.sump ), 3 ),
		clearance: round( clamp( p.clearance, 0, 3, PIT_CLEARANCE ), 2 ),
		method: Object.values( PIT_METHODS ).includes( p.method ) ? p.method : 'slope',
		soil: soil.soil,
		slopeBy: soil.slopeBy,
		slope: soil.slope,
		benchHeight: soil.benchHeight,
		benchWidth: soil.benchWidth,
		railPosts: Object.values( RAIL_POSTS ).includes( p.railPosts ) ? p.railPosts : d.railPosts,
		sheeting: Object.hasOwn( SHEETING, p.sheeting ) ? p.sheeting : d.sheeting,
	};

}

// The params as they're saved: the type always, every other key only where it differs from the
// type's default; the sheeting only with a hydraulic brace and the posts only with slide rail, the
// pits they go with.
export function saveManhole( params ) {

	const d = defaultsFor( params.type );
	const out = { type: params.type };
	for ( const [ key, value ] of Object.entries( params ) ) {

		if ( key === 'type' || ( Object.hasOwn( d, key ) && d[ key ] === value ) ) continue;
		if ( ( key === 'sheeting' && params.method !== 'hydraulic' ) || ( key === 'railPosts' && params.method !== 'slide-rail' ) ) continue;
		out[ key ] = value;

	}

	return out;

}

// The next label for a type: its prefix and one more than the highest number already taken by it
// ("MH1", "MH2"..., "CB1"...).
export function nextLabel( type, labels ) {

	const { prefix } = TYPES[ type ] ?? TYPES.manhole;
	const pattern = new RegExp( `^${ prefix }(\\d+)$`, 'i' );
	const taken = labels.map( label => pattern.exec( String( label ?? '' ).trim() ) ).filter( Boolean ).map( m => Number( m[ 1 ] ) );
	return `${ prefix }${ Math.max( 0, ...taken ) + 1 }`;

}

// --- size and levels ------------------------------------------------------------------------------

// { round, inside: [ w, l ], outside: [ w, l ], wall, base, height }: height from the rim to the
// bottom of its base.
export function structureSize( params ) {

	const t = TYPES[ params.type ] ?? TYPES.manhole;
	const outside = t.inside.map( v => v + 2 * t.wall );
	return { round: t.round, inside: t.inside, outside, wall: t.wall, base: t.base, height: params.depth + params.sump + t.base };

}

// { rim, invert, bottom, pitFloor }: the rim at its fixed level or the ground, the invert its depth
// below, the bottom of its base under the sump and the base, and its pit's floor the bedding under
// that.
export function manholeLevels( params, ground ) {

	const t = TYPES[ params.type ] ?? TYPES.manhole;
	const rim = params.rimBy === 'level' && params.rimLevel !== null ? params.rimLevel : ground;
	const invert = rim - params.depth;
	const bottom = invert - params.sump - t.base;
	return { rim, invert, bottom, pitFloor: bottom - BEDDING, ground };

}

// How far from its middle to its outside wall along a plan direction ([ east, north ], a unit
// vector on the site), for a structure facing `heading`: a round one's radius, a box's to its side.
export function structureReach( params, heading, dir ) {

	const { round: isRound, outside } = structureSize( params );
	if ( isRound ) return outside[ 0 ] / 2;
	const r = heading * Math.PI / 180;
	const u = Math.abs( dir[ 0 ] * Math.cos( r ) - dir[ 1 ] * Math.sin( r ) );
	const v = Math.abs( dir[ 0 ] * Math.sin( r ) + dir[ 1 ] * Math.cos( r ) );
	return Math.min( u > 1e-9 ? outside[ 0 ] / 2 / u : Infinity, v > 1e-9 ? outside[ 1 ] / 2 / v : Infinity );

}

// How much each side of a shored pit its shoring's wall takes up, m, from the pit's cut line in to the
// room round the structure: a manhole box's panel, a slide rail post, a sheet pile's inner flange and
// the waler frame inside it, a brace's waler and its sheeting. 0 for a sloped or stepped pit.
export function pitWall( params ) {

	if ( params.method === 'box' ) return PANEL;
	if ( params.method === 'slide-rail' ) return SLIDE_RAIL.post;
	if ( params.method === 'sheet-piles' ) return SYSTEMS[ 'sheet-piles' ].inner + WALER_DEPTH;
	if ( params.method === 'hydraulic' ) return BRACE.waler + ( SHEETING[ params.sheeting ] ?? 0 );
	return 0;

}

// The room inside its shoring, [ across, along ] (m): the structure's outside and the clearance each
// side (a round one's the square round it), a manhole box's rounded up to the sizes boxes come in
// (MANHOLE_BOX: 6 ft and up in 2 ft steps).
export function boxInside( params ) {

	const { outside } = structureSize( params );
	return outside.map( size => {

		const room = size + 2 * params.clearance;
		if ( params.method !== 'box' ) return round( room, 3 );
		const steps = Math.max( 0, Math.ceil( ( room - MANHOLE_BOX.least ) / MANHOLE_BOX.step - 1e-6 ) );
		return round( MANHOLE_BOX.least + steps * MANHOLE_BOX.step, 3 );

	} );

}

// The pit it's set in, as an excavation's params (planExcavation): its floor the outside of the
// structure and the clearance each side (a round one's the square round it), dug from the ground
// to the pit's floor, its sides as the manhole's params say. A shored pit is the room inside its
// shoring and the shoring's wall each side, dug straight down (manhole-shoring.js lines it).
export function manholePit( params, ground ) {

	const { outside } = structureSize( params );
	const { pitFloor } = manholeLevels( params, ground );
	const depth = round( Math.max( 0.1, ground - pitFloor ), 3 );
	if ( isShoredPit( params ) ) {

		const inside = boxInside( params );
		const wall = pitWall( params );
		return {
			width: round( inside[ 0 ] + 2 * wall, 3 ),
			length: round( inside[ 1 ] + 2 * wall, 3 ),
			depth,
			outline: 'floor',
			method: 'slope',
			soil: params.soil,
			slopeBy: 'custom',
			slope: 0,
			benchHeight: 0,
			benchWidth: 0,
			bracing: 'auto',
		};

	}

	return {
		width: round( outside[ 0 ] + 2 * params.clearance, 3 ),
		length: round( outside[ 1 ] + 2 * params.clearance, 3 ),
		depth,
		outline: 'floor',
		method: params.method,
		soil: params.soil,
		slopeBy: params.slopeBy,
		slope: params.slope,
		benchHeight: params.benchHeight,
		benchWidth: params.benchWidth,
		bracing: 'auto',
	};

}

// How far from its middle to its pit's floor edge along a plan direction ([ east, north ], a unit
// vector on the site), for a structure facing `heading`: for a shored pit, the outside face of its
// shoring, where a trench's shoring coming in stops (manhole-shoring.js junctionFace). A round
// structure's pit is square, so it's the square's.
export function pitReach( params, heading, dir ) {

	const { width, length } = manholePit( params, 0 );
	const r = heading * Math.PI / 180;
	const u = Math.abs( dir[ 0 ] * Math.cos( r ) - dir[ 1 ] * Math.sin( r ) );
	const v = Math.abs( dir[ 0 ] * Math.sin( r ) + dir[ 1 ] * Math.cos( r ) );
	return Math.min( u > 1e-9 ? width / 2 / u : Infinity, v > 1e-9 ? length / 2 / v : Infinity );

}

// A pipe's invert where it comes in: the structure's invert, raised by its drop.
export function connectionInvert( levels, drop = 0 ) {

	return levels.invert + Math.max( 0, Number( drop ) || 0 );

}

// The nearest structure ([ { id, east, north, reach } ], reach its outside half-size) to a point on
// the site ([ east, north ]) within its reach and SNAP_REACH on plan, or null.
export function snapEnd( point, manholes ) {

	let best = null;
	let bestDistance = Infinity;
	for ( const m of manholes ) {

		const distance = Math.hypot( point[ 0 ] - m.east, point[ 1 ] - m.north );
		if ( distance <= m.reach + SNAP_REACH && distance < bestDistance ) {

			best = m;
			bestDistance = distance;

		}

	}

	return best;

}

// What the tool's checks say about it, as excavationFlags gives them: [ { id, level, text, source } ].
// connections: [ { name, invert, crown, out } ], the pipes joined to it, out true for the ones that
// leave it (as their grade runs: trench-design.js leavesAt), the rest coming in. pitDepth: how deep
// its pit is dug, vertical: whether its sides are.
export function manholeFlags( params, levels, connections = [], { pitDepth = 0, vertical = false } = {} ) {

	const flags = [];
	const add = ( id, level, text, source ) => flags.push( { id, level, text, source } );
	const t = TYPES[ params.type ] ?? TYPES.manhole;
	const metres = value => `${ round( value, 2 ) } m`;
	if ( params.depth < t.least ) add( 'shallow', 'warn', `${ metres( params.depth ) } to the invert, under the ${ metres( t.least ) } a ${ t.label.toLowerCase() }'s ${ t.round ? 'cone and frame need' : 'top and frame need' }: a flat top slab, or a shallower type.`, 'Tool check: precast sizes' );
	for ( const c of connections ) {

		const how = c.out ? 'leaves' : 'comes in';
		if ( c.crown > levels.rim - 0.05 ) add( `above-${ c.name }`, 'stop', `${ c.name } ${ how } with its crown at ${ c.crown.toFixed( 2 ) }, at or above the rim (${ levels.rim.toFixed( 2 ) }): lower it, or raise the rim.`, 'Tool check: levels' );
		if ( c.invert < levels.invert - 0.005 ) add( `below-${ c.name }`, 'warn', `${ c.name } ${ how } at ${ c.invert.toFixed( 2 ) }, below the invert (${ levels.invert.toFixed( 2 ) }): deepen the structure.`, 'Tool check: levels' );

	}

	const ins = connections.filter( c => ! c.out );
	// A pipe falling in from high up lands on the bench: past DROP_PIPE it comes down a drop pipe.
	for ( const c of ins ) {

		const drop = c.invert - levels.invert;
		if ( drop > DROP_PIPE + 0.005 ) add( `drop-${ c.name }`, 'note', `${ c.name } comes in ${ metres( drop ) } above the invert: over ${ metres( DROP_PIPE ) }, it needs a drop pipe (inside or outside the structure) rather than falling onto the bench.`, 'Tool check: drops' );

	}

	// The pipe in that's lowest, and the one whose crown is lowest.
	const lowest = ins.reduce( ( a, c ) => ! a || c.invert < a.invert ? c : a, null );
	const lowCrown = ins.reduce( ( a, c ) => ! a || c.crown < a.crown ? c : a, null );
	for ( const c of connections.filter( c => c.out ) ) {

		// Leaving above the invert (a drop on the pipe out): what comes in stands in the structure
		// until it rises to it.
		if ( c.invert > levels.invert + 0.005 ) {

			add( `ponds-${ c.name }`, 'warn', `${ c.name } leaves at ${ c.invert.toFixed( 2 ) }, above the invert (${ levels.invert.toFixed( 2 ) }), so it ponds ${ metres( c.invert - levels.invert ) } deep before it drains. Take the drop off the pipe out, or raise the invert.`, 'Tool check: levels' );
			continue;

		}

		if ( ! lowest ) continue;
		// A bigger pipe out at the same invert has its crown above the one in, which then backs up:
		// match crowns, the pipe in that much higher.
		if ( c.crown > lowCrown.crown + 0.005 ) {

			const drop = lowCrown.invert - levels.invert + c.crown - lowCrown.crown;
			add( `crowns-${ c.name }`, 'note', `${ c.name } leaves with its crown at ${ c.crown.toFixed( 2 ) }, above ${ lowCrown.name }'s coming in (${ lowCrown.crown.toFixed( 2 ) }): match crowns, with a drop of ${ metres( drop ) } on ${ lowCrown.name }.`, 'Tool check: levels' );
			continue;

		}

		if ( c.invert > lowest.invert - FALL + 0.0005 ) add( `fall-${ c.name }`, 'note', `No fall across it: ${ c.name } leaves at ${ c.invert.toFixed( 2 ) }, and ${ lowest.name } comes in at ${ lowest.invert.toFixed( 2 ) }. Keep about ${ Math.round( FALL * 1000 ) } mm, with a drop of ${ metres( c.invert + FALL - levels.invert ) } on ${ lowest.name }.`, 'Tool check: levels' );

	}

	if ( pitDepth > SAFE_DEPTH && vertical && ! isShoredPit( params ) ) add( 'vertical', 'stop', `Its pit is ${ metres( pitDepth ) } deep with vertical sides: slope or bench them, or shore the pit, before anyone goes in (over 1.2 m).`, 'WorkSafeBC 20.81(1)' );
	return flags;

}

// What its pit holds once it's set, from the pit's cut (bank m³, as the terrain counts it): the
// structure below the ground (its outside, rim or ground down to the bottom of its base), the
// bedding under it (the pit's floor, BEDDING deep), the backfill round it (the cut less those two,
// never under 0) and the spoil they put out (swollen). { structure, bedding, backfill, surplus }.
export function manholeVolumes( params, levels, cut ) {

	const { round: isRound, outside } = structureSize( params );
	const footprint = isRound ? Math.PI / 4 * outside[ 0 ] ** 2 : outside[ 0 ] * outside[ 1 ];
	const structure = footprint * Math.max( 0, Math.min( levels.rim, levels.ground ) - levels.bottom );
	const pit = manholePit( params, levels.ground );
	const bedding = pit.width * pit.length * BEDDING;
	return { structure, bedding, backfill: Math.max( 0, cut - structure - bedding ), surplus: ( structure + bedding ) * SWELL };

}

// --- helpers ---------------------------------------------------------------------------------------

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
