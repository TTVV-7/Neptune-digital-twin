// A pipe trench's shoring, laid out along its path leg by leg: trench boxes, aluminium hydraulic
// shores (with or without plywood or FinForm sheeting), slide rail in bays, or sheet piles with
// walers and struts. For each it works out where every member goes (the editor draws them,
// shoring-runs.js), how the shoring turns the path's bends, where it steps down for the depth, what
// it does at the trench's ends, how much room the pipe has under its lowest spreader, cylinder or
// strut, the quantities, a one-line summary and the flags. No three.js and no DOM: the editor
// (trenches.js), the MCP server and the tests (scripts/test-trench-shoring.mjs) use the same plan.
// docs/shoring.md explains it for users.
//
// A planning aid, not a shoring design: the members are typical sizes laid out by typical rules
// (shoring-sizes.js has them, with their sources); real boxes, shores and slide rail are used to
// their maker's tabulated data ([P20] 20.81(1)(f), [G20] G20.81), and sheet piles are designed by a
// professional engineer ([P20] 20.78).
//
// Frames, as trench-design.js has them: (u, v) in the trench's frame, s along the path, levels in
// metres above the site point. A member's `a`, `b` and `at` are [ u, v ]; its y, y0 and y1 are
// levels. A wall's `side` is +1 right of the path going first to last and -1 left; `inward` points
// from that wall into the trench.

import { FT, STACKER, boxStack as boxStackOf } from './box-run.js';
import { BRACE_DEPTH, CANTILEVER_MAX, CORNER_TOLERANCE, LEVEL_SPACING, MIN_TOE, RAIL_LINE, SAFE_DEPTH, SHARPEST_CORNER, STRUT_SPACING, SYSTEMS, TOE_BRACED, TOE_CANTILEVER, WALER_DEPTH, pileLength, suggestedLevels } from './excavation-design.js';
import { HYDRAULIC, KG, PIPE_LENGTHS, SHEETING, SHEET_SIZE, SLIDE_RAIL, SPREADER_RADIUS, STRUT_RADIUS, cylinderRows, shoreSpacing, wallRoom } from './shoring-sizes.js';
import { GROUND_STEP, MATERIAL_NAMES, bendsOf, boxSpreaders, chainage, deepestAlong, floorAt, groundAlong, highestGround, legStretch, lowestSpreader, pipeOf, pipeRoom, stackText, trenchBoxes } from './trench-design.js';

// What each method is called, as the P panel says it.
export const SYSTEM_LABELS = { box: 'trench boxes', hydraulic: 'aluminium hydraulic shores', 'slide-rail': 'slide rail', 'sheet-piles': 'sheet piles, walers and struts' };

// The first and last shore stand this far in from where the shoring starts and stops along a leg
// (shoring.js has them 0.6 m in from a pit's ends).
const SHORE_END = 0.6;
// Struts between sheet piles start and end this far in along a leg (tool default).
const STRUT_END = 1;
// Slide rail posts stand this far out of the ground at least, and this far over the panels (as
// shoring.js draws them).
const POST_ABOVE = 0.6;
const POST_OVER_PANELS = 0.2;
// Hydraulic shores stand from this far off the floor to this far out of the ground (shoring.js).
const RAIL_OFF = 0.3;
// A roller strut's carriage set no higher on the posts than this under the rim, where the usual
// 0.9 m doesn't clear the pipe (tool default: room for the carriage under the panels' top lips).
const TOP_STRUT_LEAST = 0.45;
// A strut level under the pipe's room is left out where the trench is shallower; levels no closer to
// the ground than this (tool default).
const LEAST_LEVEL = 0.3;
// Sheets along a run sized stretch by stretch: next pieces whose lengths are within this of each
// other are ordered as one length, the longer (tool default: lengths go in 0.5 m steps).
const SHEET_STEP = 1.5;
// A gap between the trench's shoring and a manhole's up to this is a note; more, deeper than
// SAFE_DEPTH, a warning ([P20] 20.81(2)). Hydraulic shores: up to SHORE_END, their last shore's
// place (tool default).
const GAP_NOTE = 0.3;

const MAKERS_DATA = 'Used to the maker\'s tabulated data for the soil and depth, with a copy on site.';
const MAKERS_SOURCE = 'WorkSafeBC 20.81(1)(f), G20.81';

// The trench's shoring plan (see the top of this file), from its geometry (trench-design.js
// trenchGeometry), its params and the manholes its ends are joined to: links { start, end }, each
// { face, label, system }, face how far in from that end of the path the manhole's shoring's outside
// face is (its shoring stops there). system is null, and nothing else is set, for sloped or stepped
// sides.
export function trenchShoring( geom, params, links = {} ) {

	const system = geom.shored ? params.method : null;
	const plan = { system, label: SYSTEM_LABELS[ system ] ?? '', legs: [], bends: [], ends: {}, lowest: null, levels: [], members: [], quantities: {}, summary: '', flags: [] };
	if ( ! system ) return plan;
	const trim = { start: links.start?.face ?? 0, end: links.end?.face ?? 0 };
	const ctx = context( geom, params, trim );
	plan.bends = ctx.bends.map( bend => ( { ...bend, kind: 'continue' } ) );
	const planner = { box: planBoxes, hydraulic: planShores, 'slide-rail': planSlideRail, 'sheet-piles': planSheetPiles }[ system ];
	Object.assign( plan, planner( ctx, plan ) );
	ends( ctx, plan, links );
	common( ctx, plan );
	return plan;

}

// What every planner reads: the geometry and params, the bends, the pipe's need over the floor, and
// helpers along the path.
function context( geom, params, trim ) {

	const { path } = geom;
	const bends = bendsOf( path, geom.width );
	const legOf = s => {

		let k = 0;
		while ( k < path.legs.length - 1 && path.legs[ k ].s1 < s ) k ++;
		return path.legs[ k ];

	};
	// The point s along leg (or past its ends, along its line), `out` to the right (+) or left (-).
	const at = ( leg, s, out = 0 ) => {

		const t = s - leg.s0;
		return [ leg.a[ 0 ] + leg.dir[ 0 ] * t + leg.dir[ 1 ] * out, leg.a[ 1 ] + leg.dir[ 1 ] * t - leg.dir[ 0 ] * out ];

	};
	// Into the trench from the wall on `side`.
	const inward = ( leg, side ) => [ - side * leg.dir[ 1 ], side * leg.dir[ 0 ] ];
	const yaw = leg => Math.atan2( leg.dir[ 0 ], leg.dir[ 1 ] );
	return {
		geom, params, path, trim, bends, legOf, at, inward, yaw,
		width: geom.width,
		need: pipeRoom( params ),
		ground: s => groundAlong( geom, s ),
		floor: s => floorAt( geom.levels, params, s ),
		depth: s => geom.depthAt( s ),
		stretch: index => legStretch( geom, index, trim, bends ),
	};

}

// A wall's line `out` from the centreline on `side`, along the path from s0 to s1, turning at each
// bend where the two legs' lines meet: [ [ u, v ], ... ], and the bends it turns at ({ bend, point }).
function wallLine( ctx, side, out, s0, s1 ) {

	const { path, at, bends } = ctx;
	const first = ctx.legOf( s0 ), last = ctx.legOf( s1 );
	const line = [ at( first, s0, side * out ) ];
	const corners = [];
	for ( let i = path.legs.indexOf( first ) + 1; i <= path.legs.indexOf( last ); i ++ ) {

		const bend = bends[ i - 1 ];
		// Along the leg before it: past the point on the outside, short of it on the inside.
		const reach = out * Math.tan( bend.deflection * Math.PI / 360 ) * ( side === bend.outside ? 1 : - 1 );
		const point = at( path.legs[ i - 1 ], bend.s + reach, side * out );
		line.push( point );
		corners.push( { bend, point } );

	}

	line.push( at( last, s1, side * out ) );
	return { line, corners };

}

const length = line => line.slice( 1 ).reduce( ( sum, p, i ) => sum + Math.hypot( p[ 0 ] - line[ i ][ 0 ], p[ 1 ] - line[ i ][ 1 ] ), 0 );
const sum = ( list, f ) => list.reduce( ( total, x ) => total + f( x ), 0 );
const metres = ( value, digits = 2 ) => `${ round( value, digits ) } m`;

// --- trench boxes -------------------------------------------------------------------------------------

// The boxes, as trench-design.js lays them (trenchBoxes): each a member with its own stack, the lower
// spreaders of the bottom box at spreaderAt.
function planBoxes( ctx ) {

	const { geom, params, at, yaw } = ctx;
	const runs = trenchBoxes( geom, ctx.trim );
	const members = [];
	let kg = 0;
	const units = { boxes: 0, stackers: 0 };
	const byLength = new Map();
	let lowest = Infinity;
	for ( const run of runs ) {

		for ( const box of run.boxes ) {

			const height = sum( box.stack, ft => ft * FT );
			members.push( { type: 'box', at: at( run.leg, ( box.s0 + box.s1 ) / 2 ), yaw: yaw( run.leg ), s0: box.s0, s1: box.s1, length: box.ft * FT, height, stack: box.stack, width: run.across, y0: box.floor, floor: box.floor, spreaderAt: run.spreaderAt } );
			lowest = Math.min( lowest, lowestSpreader( box.stack, run.spreaderAt ) );
			for ( const ft of box.stack ) {

				const panel = ft * FT;
				kg += 2 * box.ft * FT * panel * KG.boxPanel + ( panel < 2 ? 2 : 4 ) * ( 30 * ( run.across - 2 * wallRoom( 'box' ) ) + 50 );
				if ( ft === STACKER && box.stack.length > 1 ) units.stackers ++;
				else units.boxes ++;

			}

			byLength.set( box.ft, ( byLength.get( box.ft ) ?? 0 ) + 1 );

		}

	}

	const legs = runs.map( run => ( { index: run.index, s0: run.boxes[ 0 ]?.s0 ?? 0, s1: run.boxes[ run.boxes.length - 1 ]?.s1 ?? 0, bays: run.boxes.map( box => ( { s0: box.s0, s1: box.s1, depth: box.depth, stack: box.stack, floor: box.floor } ) ) } ) );
	const spreaders = runs[ 0 ]?.spreaderAt ?? boxSpreaders( params ).at;
	const count = members.length;
	const sizes = [ ...byLength.keys() ].sort( ( a, b ) => b - a ).map( ft => `${ byLength.get( ft ) } × ${ ft } ft` ).join( ' + ' );
	// "each 8 + 4 ft", or "stacked 8 + 4 ft to 2 × 8 ft" where they step down.
	const stacks = [ ...new Set( members.map( m => stackText( m.stack ) ) ) ];
	const heights = members.map( m => m.height );
	const lowStack = members[ heights.indexOf( Math.min( ...heights ) ) ]?.stack, highStack = members[ heights.indexOf( Math.max( ...heights ) ) ]?.stack;
	const stacked = stacks.length === 1 ? `each ${ stacks[ 0 ] } high` : `stacked ${ stackText( lowStack ) } to ${ stackText( highStack ) }`;
	const summary = count === 0 ? 'No box fits' : `${ count } box${ count === 1 ? '' : 'es' } (${ sizes }), ${ stacked }: ${ units.boxes } box${ units.boxes === 1 ? '' : 'es' }${ units.stackers ? ` + ${ units.stackers } stacker${ units.stackers === 1 ? '' : 's' }` : '' }, ${ metres( ctx.width - 2 * wallRoom( 'box' ) ) } between panels, spreaders ${ spreaders.toFixed( 2 ) } m up; about ${ tonnes( kg ) } of steel`;
	return {
		legs, members,
		lowest: { height: Number.isFinite( lowest ) ? lowest : spreaders, radius: SPREADER_RADIUS },
		quantities: { boxes: count, units: units.boxes, stackers: units.stackers, byLength: Object.fromEntries( byLength ), wall: shoredWall( ctx, legs ), kg },
		summary,
		flags: [],
	};

}

// --- hydraulic shores ---------------------------------------------------------------------------------

// Shores along each leg at the spacing for the soil and depth, the first and last SHORE_END in; each
// two rails against the walls (or the sheeting), from 0.3 m off the floor to 0.3 m out of the ground,
// with a cylinder across at each row (cylinderRows), the lowest raised for the pipe up to 1.2 m.
// Sheeting behind the rails, both walls, in 4 × 8 ft sheets.
function planShores( ctx, plan ) {

	const { params, path, at, yaw, need, width } = ctx;
	const thick = SHEETING[ params.sheeting ] ?? 0;
	const across = width - 2 * thick;
	const span = width - 2 * wallRoom( 'hydraulic', params.sheeting );
	const members = [];
	const legs = [];
	const flags = [];
	let lowest = Infinity;
	let raisedTo = 0;
	let cantClear = false;
	const spacings = [];
	for ( const [ index, leg ] of path.legs.entries() ) {

		const { s0, s1 } = ctx.stretch( index );
		if ( s1 - s0 < 0.01 ) continue;
		const D = deepestAlong( ctx.geom, s0, s1 );
		const spacing = shoreSpacing( params.soil, D ) ?? SHEET_SIZE[ 1 ];
		const first = s0 + Math.min( SHORE_END, ( s1 - s0 ) / 2 ), last = s1 - Math.min( SHORE_END, ( s1 - s0 ) / 2 );
		const count = last - first > 0.01 ? Math.ceil( ( last - first ) / spacing - 0.01 ) + 1 : 1;
		const apart = count > 1 ? ( last - first ) / ( count - 1 ) : 0;
		spacings.push( apart );
		const bays = [];
		for ( let k = 0; k < count; k ++ ) {

			const s = count > 1 ? first + k * apart : ( first + last ) / 2;
			const floor = ctx.floor( s ), ground = ctx.ground( s );
			const depth = Math.max( 0, ground - floor );
			// Heights over the floor, lowest first, the lowest raised for the pipe where it's lower than
			// the pipe needs (up to HYDRAULIC.lowestMax); a row it comes within 0.3 m of goes.
			const rows = cylinderRows( depth ).map( r => depth - r ).sort( ( a, b ) => a - b );
			const wanted = need + HYDRAULIC.cylinder;
			if ( rows[ 0 ] < wanted ) {

				if ( wanted > HYDRAULIC.lowestMax + 1e-9 ) cantClear = true;
				rows[ 0 ] = Math.min( wanted, HYDRAULIC.lowestMax, Math.max( rows[ 0 ], depth - 0.3 ) );
				raisedTo = Math.max( raisedTo, rows[ 0 ] );
				if ( rows.length > 1 && rows[ 1 ] - rows[ 0 ] < 0.3 ) rows.shift();

			}

			lowest = Math.min( lowest, rows[ 0 ] );
			members.push( { type: 'shore', s, at: at( leg, s ), yaw: yaw( leg ), across, y0: floor + RAIL_OFF, y1: ground + RAIL_OFF, rows: rows.map( h => floor + h ), floor } );
			bays.push( { s0: s, s1: s, depth, stack: [], floor } );

		}

		legs.push( { index, s0, s1, bays } );
		// Sheeting: sheets 1.22 m wide end to end along each wall, each from the floor to the ground
		// at its middle.
		if ( thick > 0 ) {

			const n = Math.max( 1, Math.ceil( ( s1 - s0 ) / SHEET_SIZE[ 0 ] - 0.01 ) );
			for ( const side of [ - 1, 1 ] ) {

				for ( let k = 0; k < n; k ++ ) {

					const a = s0 + ( s1 - s0 ) * k / n, b = s0 + ( s1 - s0 ) * ( k + 1 ) / n;
					const middle = ( a + b ) / 2;
					members.push( { type: 'sheeting', a: at( leg, a, side * width / 2 ), b: at( leg, b, side * width / 2 ), side, inward: ctx.inward( leg, side ), y0: ctx.floor( middle ), y1: ctx.ground( middle ), thick } );

				}

			}

		}

	}

	const shores = members.filter( m => m.type === 'shore' );
	const wall = shoredWall( ctx, legs.map( leg => ( { ...leg, bays: [ { s0: leg.s0, s1: leg.s1 } ] } ) ) );
	const sheets = thick > 0 ? Math.ceil( wall / ( SHEET_SIZE[ 0 ] * SHEET_SIZE[ 1 ] ) - 1e-9 ) : 0;
	const size = span <= HYDRAULIC.span2 + 1e-9 ? '2 in' : span <= HYDRAULIC.sleeve + 1e-9 ? '2 in sleeved' : '3 in';
	const cylinders = sum( shores, m => m.rows.length );
	const railMetres = sum( shores, m => 2 * ( m.y1 - m.y0 ) );
	const kg = sum( shores, m => 2 * ( m.y1 - m.y0 ) * KG.shoreRail + m.rows.length * KG.cylinder );
	const sheetKg = sheets * ( KG[ params.sheeting ] ?? 0 );
	const D = ctx.geom.maxDepth;

	// Its limits ([OSHA-D] for comparison, where WorkSafeBC gives no number).
	if ( span > HYDRAULIC.span3 + 1e-9 ) flags.push( flag( 'shore-wide', 'stop', `${ metres( span ) } between the rails: wider than hydraulic shores are tabulated for (15 ft, ${ metres( HYDRAULIC.span3 ) }): narrow it, or use slide rail or sheet piles.`, 'OSHA 1926 Subpart P App. D, for comparison' ) );
	else if ( span > HYDRAULIC.sleeve + 1e-9 ) flags.push( flag( 'shore-wide', 'note', `${ metres( span ) } between the rails, over 12 ft (${ metres( HYDRAULIC.sleeve ) }): 3 in cylinders.`, 'OSHA 1926 Subpart P App. D, for comparison' ) );
	else if ( span > HYDRAULIC.span2 + 1e-9 ) flags.push( flag( 'shore-wide', 'note', `${ metres( span ) } between the rails, over 8 ft (${ metres( HYDRAULIC.span2 ) }): 2 in cylinders with oversleeves, or 3 in.`, 'OSHA 1926 Subpart P App. D, for comparison' ) );
	if ( D > HYDRAULIC.maxDepth + 1e-9 ) flags.push( flag( 'shore-deep', 'stop', `${ metres( D ) } deep: hydraulic shore tables stop at 20 ft (${ metres( HYDRAULIC.maxDepth ) }): slide rail or sheet piles, or an engineer's design.`, 'OSHA 1926 Subpart P App. D, for comparison' ) );
	if ( params.soil === 'C' || params.soil === 'wet' ) flags.push( flag( 'shore-soil', 'warn', `Vertical shores aren't tabulated in soil ${ params.soil === 'wet' ? 'C (wet)' : 'C' }: there it takes hydraulic waler systems with sheeting, a trench box or slide rail. Drawn ${ metres( SHEET_SIZE[ 1 ] ) } apart (tool default).`, 'OSHA 1926 Subpart P App. D Tables D-1.3, D-1.4, for comparison' ) );
	else if ( params.soil === 'B' && thick === 0 && D > SAFE_DEPTH ) flags.push( flag( 'shore-sheeting', 'note', 'In soil B the faces between the shores can ravel: plywood or FinForm behind the rails.', 'OSHA 1926 Subpart P App. D, for comparison; tool default' ) );
	if ( cantClear ) flags.push( flag( 'pipe-clear', 'stop', `The ${ pipeName( params ) } needs ${ metres( need ) } under the lowest cylinder, and hydraulic shores put it no more than ${ metres( HYDRAULIC.lowestMax ) } above the floor: a trench box or slide rail.`, 'Tool default after OSHA 1926 Subpart P App. D' ) );
	else if ( raisedTo > 0 && raisedTo > 0.75 + 1e-9 ) flags.push( flag( 'pipe-clear', 'note', `The lowest cylinders are raised to ${ metres( raisedTo ) } over the floor, to clear the ${ pipeName( params ) }.`, 'Tool default after OSHA 1926 Subpart P App. D' ) );
	for ( const bend of ctx.bends ) {

		if ( bend.deflection > RAIL_LINE && ctx.depth( bend.s ) > SAFE_DEPTH ) flags.push( flag( `bend-open-${ bend.point }`, 'warn', `Bend at point ${ bend.point } (${ Math.round( bend.deflection ) }°): the walls round it between the last shores (${ metres( bend.open + 2 * SHORE_END ) } on the outside) aren't shored: a shore across the corner, sheeting round it, or slope the corner back.`, 'WorkSafeBC 20.81(2)' ) );

	}

	flags.push( flag( 'shore-data', 'note', MAKERS_DATA, MAKERS_SOURCE ) );
	const apart = spacings.length ? Math.max( ...spacings ) : 0;
	const rails = 2 * shores.length;
	const longest = shores.length ? Math.max( ...shores.map( m => m.y1 - m.y0 ) ) : 0;
	const summary = `${ shores.length } shore${ shores.length === 1 ? '' : 's' }${ apart > 0 ? ` ${ apart.toFixed( 2 ) } m apart` : '' }, ${ cylinders } × ${ size } cylinder${ cylinders === 1 ? '' : 's' } on ${ rails } rails (${ longest.toFixed( 1 ) } m)${ sheets ? `, ${ sheets } ${ params.sheeting === 'finform' ? 'FinForm' : 'plywood' } sheets` : '' }; about ${ tonnes( kg ) } of aluminium${ sheetKg ? ` and ${ tonnes( sheetKg ) } of sheeting` : '' }`;
	plan.bends.forEach( bend => {

		bend.kind = bend.deflection > RAIL_LINE ? 'setback' : 'continue';

	} );
	return {
		legs, members, flags, summary,
		lowest: Number.isFinite( lowest ) ? { height: lowest, radius: HYDRAULIC.cylinder } : null,
		quantities: { shores: shores.length, spacing: apart, cylinders: { [ size ]: cylinders }, rails: { count: rails, metres: railMetres }, sheets, wall, kg: kg + sheetKg },
	};

}

// --- slide rail -----------------------------------------------------------------------------------------

// Bays at most 4 m along each leg (at least 2 m), each a stack of panels between two pairs of posts
// facing across the trench, stacked for the deepest under it; roller struts between facing posts,
// 0.9 m under the rim and, deeper than 4 m, a second set over the pipe. Round a bend: a line post for
// a kink of 5° or less, an adjustable corner post (a standard one near 90°) on the outside with
// filler panels to it, the inside walls' panels stopping against each other; sharper, flagged. An end
// not joined to a manhole is closed: a corner post each side and an end panel stack across.
function planSlideRail( ctx, plan ) {

	const { params, path, at, yaw, need, width, bends } = ctx;
	const members = [];
	const legs = [];
	const flags = [];
	const posts = { line: 0, corner: 0, adjustable: 0 };
	const panels = { '2.4 m': 0, '1.2 m': 0 };
	let endPanels = 0, fillers = 0, struts = 0, strutMetres = 0, panelArea = 0, postMetres = 0;
	let lowest = Infinity, cantClear = false, raised = Infinity;
	const steps = [];
	const half = width / 2;
	const postIn = half - SLIDE_RAIL.post / 2;
	const face = half - SLIDE_RAIL.post;
	const last = path.legs.length - 1;
	const closed = { start: ! ( ctx.trim.start > 0 ), end: ! ( ctx.trim.end > 0 ) };
	const stackHeight = stack => sum( stack, ft => ft * FT );
	const addPost = ( leg, s, side, kind, y0, y1 ) => {

		members.push( { type: 'post', at: at( leg, s, side * postIn ), yaw: yaw( leg ), y0, y1, kind, side } );
		posts[ kind === 'end' ? 'corner' : kind ] ++;
		postMetres += y1 - y0;

	};
	for ( const [ index, leg ] of path.legs.entries() ) {

		const { s0, s1 } = ctx.stretch( index );
		const along = s1 - s0;
		if ( along < SLIDE_RAIL.minBay - 1e-9 ) {

			flags.push( flag( `rail-short-${ index }`, 'warn', `${ path.legs.length > 1 ? `Leg ${ index + 1 }` : 'The trench' } has ${ metres( along ) } for slide rail, under the shortest panel (${ SLIDE_RAIL.minBay } m): slope or box that stretch.`, 'Tool default (common catalogues)' ) );
			continue;

		}

		const n = Math.max( 1, Math.ceil( along / SLIDE_RAIL.bay - 0.01 ) );
		const bay = along / n;
		const bays = [];
		for ( let k = 0; k < n; k ++ ) {

			const a = s0 + k * bay, b = a + bay;
			const floor = Math.min( ctx.floor( a ), ctx.floor( b ) );
			const depth = Math.max( 0, highestGround( ctx.geom, a, b ) - floor );
			const stack = boxStackOf( depth );
			bays.push( { s0: a, s1: b, depth, stack, floor } );
			if ( k > 0 && stackText( stack ) !== stackText( bays[ k - 1 ].stack ) ) steps.push( `${ stackHeight( stack ) > stackHeight( bays[ k - 1 ].stack ) ? 'down' : 'up' } from ${ stackText( bays[ k - 1 ].stack ) } to ${ stackText( stack ) } at ${ chainage( a ) }` );
			for ( const side of [ - 1, 1 ] ) {

				let y = floor;
				for ( const ft of stack ) {

					members.push( { type: 'panel', a: at( leg, a, side * half ), b: at( leg, b, side * half ), side, inward: ctx.inward( leg, side ), y0: y, y1: y + ft * FT } );
					panels[ ft === STACKER ? '1.2 m' : '2.4 m' ] ++;
					panelArea += bay * ft * FT;
					y += ft * FT;

				}

			}

		}

		// The posts at each bay's ends, both walls: as tall as the deeper bay beside them, and their
		// kind by where they stand.
		const bendBefore = index > 0 ? bends[ index - 1 ] : null;
		const bendAfter = index < last ? bends[ index ] : null;
		for ( let k = 0; k <= n; k ++ ) {

			const s = s0 + k * bay;
			const beside = [ bays[ k - 1 ], bays[ k ] ].filter( Boolean );
			const y0 = Math.min( ...beside.map( b => b.floor ) );
			const y1 = Math.max( ctx.ground( s ) + POST_ABOVE, ...beside.map( b => b.floor + stackHeight( b.stack ) + POST_OVER_PANELS ) );
			const bend = k === 0 ? bendBefore : k === n ? bendAfter : null;
			// A kink of 5° or less: the leg before drew the post at the point.
			if ( k === 0 && bend && bend.deflection <= RAIL_LINE ) continue;
			const pathEnd = ( k === 0 && index === 0 && closed.start ) || ( k === n && index === last && closed.end );
			const kind = pathEnd ? 'end' : 'line';
			// A corner post at a closed end stands in the corner, inside the cut.
			const inset = pathEnd ? ( k === 0 ? 1 : - 1 ) * SLIDE_RAIL.postWide / 2 : 0;
			for ( const side of [ - 1, 1 ] ) addPost( leg, s + inset, side, kind, y0, y1 );
			if ( pathEnd ) {

				// An end panel stack across, between the corner posts, against the end's face.
				const stack = beside[ 0 ].stack;
				let y = y0;
				const s1End = s;
				for ( const ft of stack ) {

					members.push( { type: 'panel', a: at( leg, s1End, - half + SLIDE_RAIL.post ), b: at( leg, s1End, half - SLIDE_RAIL.post ), side: 0, inward: k === 0 ? leg.dir : [ - leg.dir[ 0 ], - leg.dir[ 1 ] ], y0: y, y1: y + ft * FT, end: true } );
					panelArea += ( width - 2 * SLIDE_RAIL.post ) * ft * FT;
					y += ft * FT;

				}

				endPanels ++;
				continue;

			}

			// Roller struts between the facing posts: 0.9 m under the rim, and deeper than 4 m a second
			// set just over the pipe. Where one strut doesn't clear the pipe, its carriage set higher on
			// the posts, up to TOP_STRUT_LEAST under the rim.
			const floor = ctx.floor( s ), ground = ctx.ground( s );
			const depth = ground - floor;
			const low = floor + need + SLIDE_RAIL.strutRadius;
			const rows = [ ground - SLIDE_RAIL.topStrut ];
			if ( depth > SLIDE_RAIL.deepStruts ) {

				if ( low < rows[ 0 ] - 0.3 ) rows.push( low );
				else cantClear = true;

			} else if ( rows[ 0 ] < low - 1e-9 ) {

				rows[ 0 ] = Math.min( low, ground - TOP_STRUT_LEAST );
				raised = Math.min( raised, ground - rows[ 0 ] );
				if ( rows[ 0 ] < low - 1e-9 ) cantClear = true;

			}

			for ( const y of rows ) {

				members.push( { type: 'strut', s, a: at( leg, s, - face ), b: at( leg, s, face ), y, radius: SLIDE_RAIL.strutRadius, floor, kind: 'roller' } );
				struts ++;
				strutMetres += 2 * face;
				lowest = Math.min( lowest, y - floor );

			}

		}

		legs.push( { index, s0, s1, bays } );

	}

	// Round the bends: a corner post at the outside corner, filler panels to it from each leg's last
	// posts, or flagged where it's too sharp for a corner post.
	for ( const [ i, bend ] of bends.entries() ) {

		if ( bend.deflection <= RAIL_LINE ) {

			plan.bends[ i ].kind = 'line-post';
			continue;

		}

		const inside = 180 - bend.deflection;
		if ( inside < 85 - 1e-9 ) {

			plan.bends[ i ].kind = 'too-sharp';
			flags.push( flag( `rail-bend-${ bend.point }`, 'warn', `Bend at point ${ bend.point } (${ Math.round( bend.deflection ) }°): sharper than a slide rail corner post turns (90°): two runs with the corner sheeted or boxed, or ease the bend.`, 'Tool default (common catalogues)' ) );
			continue;

		}

		const standard = inside <= 95 + 1e-9;
		plan.bends[ i ].kind = 'corner-post';
		const before = path.legs[ i ], after = path.legs[ i + 1 ];
		const side = bend.outside;
		const { corners } = wallLine( ctx, side, postIn, before.s1 - 1, after.s0 + 1 );
		const corner = corners[ 0 ].point;
		const depth = ctx.depth( bend.s );
		const floor = ctx.floor( bend.s );
		const stack = boxStackOf( depth );
		// A standard corner post square to the first leg; an adjustable one turned half way, on its hinge.
		const turned = ( yaw( before ) + yaw( after ) ) / 2 + ( Math.abs( yaw( before ) - yaw( after ) ) > Math.PI ? Math.PI : 0 );
		members.push( { type: 'post', at: corner, yaw: standard ? yaw( before ) : turned, y0: floor, y1: Math.max( ctx.ground( bend.s ) + POST_ABOVE, floor + stackHeight( stack ) + POST_OVER_PANELS ), kind: standard ? 'corner' : 'adjustable', side } );
		posts[ standard ? 'corner' : 'adjustable' ] ++;
		// Filler panels on the outside wall from each leg's last post to the corner post.
		const wall = wallLine( ctx, side, half, before.s1 - bend.setback, after.s0 + bend.setback );
		for ( const [ p, q ] of [ [ wall.line[ 0 ], wall.line[ 1 ] ], [ wall.line[ 1 ], wall.line[ 2 ] ] ] ) {

			let y = floor;
			const leg = p === wall.line[ 0 ] ? before : after;
			for ( const ft of stack ) {

				members.push( { type: 'panel', a: p, b: q, side, inward: ctx.inward( leg, side ), y0: y, y1: y + ft * FT, filler: true } );
				panelArea += Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) * ft * FT;
				y += ft * FT;

			}

			fillers ++;

		}

	}

	const D = ctx.geom.maxDepth;
	if ( D > SLIDE_RAIL.maxDepth + 1e-9 ) flags.push( flag( 'rail-deep', 'warn', `${ metres( D ) } deep: deeper than most slide rail goes (about ${ SLIDE_RAIL.maxDepth } m): check with the supplier, or use sheet piles.`, 'Slide rail makers\' data' ) );
	if ( width - 2 * SLIDE_RAIL.post > SLIDE_RAIL.strutSpan + 1e-9 ) flags.push( flag( 'rail-wide', 'stop', `${ metres( width - 2 * SLIDE_RAIL.post ) } between the posts: roller struts span about ${ SLIDE_RAIL.strutSpan } m: narrow it, or sheet piles with struts.`, 'Slide rail makers\' data' ) );
	if ( steps.length ) flags.push( flag( 'rail-step', 'note', `The panels step ${ steps.join( ', then ' ) }: each bay stacked for the ground over it.`, 'Tool default' ) );
	if ( cantClear || ( Number.isFinite( lowest ) && lowest - SLIDE_RAIL.strutRadius < need - 1e-9 ) ) flags.push( flag( 'pipe-clear', 'stop', `The ${ pipeName( params ) } needs ${ metres( need ) } under the struts, and the lowest is ${ metres( Math.max( 0, lowest - SLIDE_RAIL.strutRadius ) ) } over the floor with its carriage as high on the posts as it goes (${ metres( TOP_STRUT_LEAST ) } under the rim): a deeper trench, or sheet piles with the struts set above it.`, 'Tool default' ) );
	else if ( Number.isFinite( raised ) ) flags.push( flag( 'pipe-clear', 'note', `Roller struts set up to ${ metres( raised ) } under the rim, higher than the usual ${ metres( SLIDE_RAIL.topStrut ) }, to clear the ${ pipeName( params ) }: the carriages set to suit on the posts.`, 'Tool default' ) );
	flags.push( flag( 'rail-data', 'note', MAKERS_DATA, MAKERS_SOURCE ) );
	const kg = panelArea * KG.railPanel + postMetres * KG.railPost + strutMetres * KG.railStrut;
	const bays = sum( legs, leg => leg.bays.length );
	const postsText = [ posts.line ? `${ posts.line } line posts` : '', posts.corner ? `${ posts.corner } corner posts` : '', posts.adjustable ? `${ posts.adjustable } adjustable corner post${ posts.adjustable === 1 ? '' : 's' }` : '' ].filter( Boolean ).join( ', ' );
	const panelsText = [ panels[ '2.4 m' ] ? `${ panels[ '2.4 m' ] } panels 2.4 m` : '', panels[ '1.2 m' ] ? `${ panels[ '1.2 m' ] } × 1.2 m` : '' ].filter( Boolean ).join( ' + ' );
	const summary = bays === 0 ? 'No slide rail fits' : `${ bays } bay${ bays === 1 ? '' : 's' }: ${ postsText }, ${ panelsText }${ endPanels ? `, ${ endPanels } end panel stack${ endPanels === 1 ? '' : 's' }` : '' }${ fillers ? `, ${ fillers } corner filler stack${ fillers === 1 ? '' : 's' }` : '' }${ struts ? `, ${ struts } roller strut${ struts === 1 ? '' : 's' }` : '' }; about ${ tonnes( kg ) } of steel`;
	return {
		legs, members, flags, summary,
		lowest: Number.isFinite( lowest ) ? { height: lowest, radius: SLIDE_RAIL.strutRadius } : null,
		quantities: { bays, posts, panels, endPanels, fillers, struts, wall: shoredWall( ctx, legs ), kg },
	};

}

// --- sheet piles ----------------------------------------------------------------------------------------

// Z-sheets centred on both cut edges, driven to a toe below the floor, turning each bend on corner
// piles (standard near a right angle, fabricated otherwise; the interlocks take 5° or less); an end
// not joined to a manhole closed with sheets across. Levels as the excavation suggests them for the
// deepest point (at least one, spread again so the last clears the pipe), each with W360 walers both
// walls, mitred at the bends with a strut on the bisector, and 324 mm struts across at most 4.5 m
// apart; a level's walers and struts only where the trench is deep enough for them over the pipe.
// Where no level clears the pipe, or none fits, the sheets stand as a cantilever with the deeper toe
// a cantilever takes, up to CANTILEVER_MAX (warned past BRACE_DEPTH, as the excavation's are). The
// sheets are sized stretch by stretch along the run for the depth and toe there.
function planSheetPiles( ctx, plan ) {

	const { params, path, at, need, width, bends } = ctx;
	const { inner, pitch, stickUp } = SYSTEMS[ 'sheet-piles' ];
	const members = [];
	const flags = [];
	const half = width / 2;
	const walerFace = half - inner;
	const strutFace = walerFace - WALER_DEPTH;
	const full = { s0: ctx.trim.start, s1: path.length - ctx.trim.end };
	const D = deepestAlong( ctx.geom, full.s0, full.s1 );

	// Levels, below the ground: suggested for the deepest, the last moved up to clear the pipe; none
	// (a cantilever) where no level clears it and the wall is short enough to stand alone.
	const clearance = need + WALER_DEPTH;
	let levels = suggestedLevels( D );
	if ( levels.length === 0 ) levels = [ Math.min( 1.5, D / 4 ) ];
	let cantClear = false;
	if ( D - levels[ levels.length - 1 ] < clearance - 1e-9 ) {

		const lastLevel = D - clearance;
		if ( lastLevel < LEAST_LEVEL && D <= CANTILEVER_MAX + 1e-9 ) levels = [];
		else if ( lastLevel < LEAST_LEVEL ) {

			cantClear = true;
			levels = [ Math.max( LEAST_LEVEL, Math.min( levels[ 0 ], lastLevel ) ) ];

		} else if ( levels.length === 1 || lastLevel <= levels[ 0 ] ) {

			levels = [ round( Math.min( levels[ 0 ], lastLevel ), 2 ) ];

		} else {

			const first = levels[ 0 ];
			const n = levels.length;
			levels = Array.from( { length: n }, ( _, i ) => round( first + i * ( lastLevel - first ) / ( n - 1 ), 2 ) );

		}

	}

	// Whether a level's waler and struts go in at s: deep enough there to have the pipe's room under
	// them (or, past saving, wherever the pipe can't clear anyway).
	const holds = ( level, s ) => cantClear || ctx.ground( s ) - level - WALER_DEPTH - ctx.floor( s ) >= need - 1e-9;
	if ( levels.length ) {

		const span = D - levels[ levels.length - 1 ];
		if ( span > LEVEL_SPACING + 1e-9 ) flags.push( flag( 'sheets-span', 'note', `${ metres( span ) } of wall under the last level, over ${ LEVEL_SPACING } m: the engineer's call.`, 'Tool default after the excavation\'s levels' ) );

	}

	if ( cantClear ) flags.push( flag( 'pipe-clear', 'stop', `The ${ pipeName( params ) } needs ${ metres( need ) } under the struts, and ${ metres( D ) } deep leaves no room for a level over it, too deep to stand as a cantilever (${ CANTILEVER_MAX } m): deepen it, or an engineer's design with the struts above the pipe.`, 'Tool default; USACE EM 1110-2-2504 2-4a' ) );

	// The sheets stretch by stretch along the run (every pitch along the centreline): each long
	// enough for the ground and floor over it and its toe, braced (TOE_BRACED) where a level holds
	// there and a cantilever (TOE_CANTILEVER) where none does; next pieces kept in one stretch while
	// their lengths are within SHEET_STEP of each other, the stretch's the longest.
	const pieces = [];
	const n = Math.max( 1, Math.ceil( ( full.s1 - full.s0 ) / pitch - 1e-9 ) );
	for ( let k = 0; k < n; k ++ ) {

		const a = full.s0 + ( full.s1 - full.s0 ) * k / n, b = full.s0 + ( full.s1 - full.s0 ) * ( k + 1 ) / n;
		const high = highestGround( ctx.geom, a, b );
		const low = Math.min( ctx.floor( a ), ctx.floor( b ) );
		const braced = levels.some( level => holds( level, a ) || holds( level, b ) );
		const toe = Math.max( MIN_TOE, ( braced ? TOE_BRACED : TOE_CANTILEVER ) * ( high - low ) );
		pieces.push( { s0: a, s1: b, high, low, braced, depth: high - low, length: pileLength( stickUp, high - low, toe ) } );

	}

	const stretches = [];
	for ( const piece of pieces ) {

		const last = stretches[ stretches.length - 1 ];
		if ( last && Math.abs( piece.length - last.length ) < SHEET_STEP - 1e-9 ) Object.assign( last, { s1: piece.s1, length: Math.max( last.length, piece.length ), high: Math.max( last.high, piece.high ) } );
		else stretches.push( { s0: piece.s0, s1: piece.s1, length: piece.length, high: piece.high } );

	}

	// Each stretch's sheets from their top, stickUp over the highest ground along it, down their length.
	for ( const stretch of stretches ) Object.assign( stretch, { y1: stretch.high + stickUp, y0: stretch.high + stickUp - stretch.length } );
	const stretchAt = s => stretches.find( stretch => s <= stretch.s1 + 1e-9 ) ?? stretches[ stretches.length - 1 ];
	const unbraced = pieces.filter( piece => ! piece.braced );
	const tallest = unbraced.length ? Math.max( ...unbraced.map( piece => piece.depth ) ) : 0;
	if ( unbraced.length && tallest > SAFE_DEPTH ) {

		const all = unbraced.length === pieces.length;
		const where = all ? 'The sheets stand' : `For ${ metres( sum( unbraced, piece => piece.s1 - piece.s0 ), 1 ) } of the run, where no level clears the pipe, the sheets stand`;
		const level = tallest > CANTILEVER_MAX + 1e-9 ? 'stop' : tallest > BRACE_DEPTH + 1e-9 ? 'warn' : 'note';
		const said = level === 'note' ? 'no walers or struts across, their toe deeper for it' : level === 'warn' ? 'usually braced past about 4 m' : `past the practice limit of about ${ CANTILEVER_MAX } m: deepen it, or an engineer's design with the struts above the pipe`;
		flags.push( flag( 'sheets-cantilever', level, `${ where } as a cantilever up to ${ metres( tallest, 1 ) } high: ${ said }.`, level === 'note' ? 'Tool default after the excavation\'s cantilevers' : 'USACE EM 1110-2-2504 2-4a; Caltrans T&S 7-1' ) );

	}

	// The walls: each side's line along the cut edge, round the bends, stretch by stretch, the sheets'
	// count by length.
	const corners = { standard: 0, fabricated: 0 };
	let sheets = 0, sheetMetres = 0;
	const byLength = new Map();
	const count = ( number, long ) => {

		sheets += number;
		sheetMetres += number * long;
		byLength.set( long, ( byLength.get( long ) ?? 0 ) + number );

	};
	const across = Math.max( 1, Math.ceil( width / pitch - 1e-9 ) );
	const wallSheets = [];
	for ( const side of [ - 1, 1 ] ) {

		let onWall = 0;
		for ( const stretch of stretches ) {

			const { line } = wallLine( ctx, side, half, stretch.s0, stretch.s1 );
			const number = Math.max( 1, Math.ceil( length( line ) / pitch - 1e-9 ) );
			onWall += number;
			count( number, stretch.length );
			members.push( { type: 'sheets', line, side, out: side, grounds: line.map( p => groundNear( ctx, p ) ), y0: stretch.y0, y1: stretch.y1, length: stretch.length } );

		}

		wallSheets.push( onWall );
		for ( const { bend, point } of wallLine( ctx, side, half, full.s0, full.s1 ).corners ) {

			if ( bend.deflection <= CORNER_TOLERANCE ) continue;
			const standard = Math.abs( bend.deflection - 90 ) <= CORNER_TOLERANCE;
			const stretch = stretchAt( bend.s );
			corners[ standard ? 'standard' : 'fabricated' ] ++;
			count( 1, stretch.length );
			members.push( { type: 'corner-pile', at: point, y0: stretch.y0, y1: stretch.y1, kind: standard ? 'standard' : 'fabricated' } );

		}

	}

	for ( const [ i, bend ] of bends.entries() ) {

		plan.bends[ i ].kind = bend.deflection <= CORNER_TOLERANCE ? 'continue' : Math.abs( bend.deflection - 90 ) <= CORNER_TOLERANCE ? 'corner-pile' : 'fabricated';
		if ( 180 - bend.deflection < SHARPEST_CORNER - 1e-9 ) {

			plan.bends[ i ].kind = 'too-sharp';
			flags.push( flag( `sheets-bend-${ bend.point }`, 'warn', `Bend at point ${ bend.point } (${ Math.round( bend.deflection ) }°): sharper inside than a corner pile or waler mitre is made for (${ SHARPEST_CORNER }°): ease the bend, or two walls with a fabricated closure.`, 'Tool default (suppliers\' corner details)' ) );

		}

	}

	// Closed ends: sheets across, square to the last leg, on a corner pile each side.
	const endsClosed = [];
	for ( const [ end, s, leg ] of [ [ 'start', full.s0, path.legs[ 0 ] ], [ 'end', full.s1, path.legs[ path.legs.length - 1 ] ] ] ) {

		if ( ctx.trim[ end ] > 0 ) continue;
		endsClosed.push( end );
		const stretch = stretchAt( s );
		members.push( { type: 'sheets', line: [ at( leg, s, - half ), at( leg, s, half ) ], side: 0, out: end === 'start' ? 1 : - 1, grounds: [ ctx.ground( s ), ctx.ground( s ) ], y0: stretch.y0, y1: stretch.y1, length: stretch.length, end } );
		count( across, stretch.length );
		for ( const side of [ - 1, 1 ] ) members.push( { type: 'corner-pile', at: at( leg, s, side * half ), y0: stretch.y0, y1: stretch.y1, kind: 'standard' } );
		corners.standard += 2;
		count( 2, stretch.length );

	}

	// Walers at each level, both walls, mitred round the bends, only along the stretches where the
	// level holds (read every GROUND_STEP); across a closed end, between the side walers, where it
	// holds at that end. Each end at its own level below the ground there.
	let walerMetres = 0;
	const walerFrom = full.s0 + ( ctx.trim.start > 0 ? 0 : inner ), walerTo = full.s1 - ( ctx.trim.end > 0 ? 0 : inner );
	for ( const level of levels ) {

		for ( const [ sa, sb ] of heldAlong( level, walerFrom, walerTo, holds ) ) {

			for ( const side of [ - 1, 1 ] ) {

				const { line } = wallLine( ctx, side, walerFace, sa, sb );
				const firstLeg = path.legs.indexOf( ctx.legOf( sa ) );
				for ( let k = 1; k < line.length; k ++ ) {

					const [ a, b ] = [ line[ k - 1 ], line[ k ] ];
					const leg = path.legs[ Math.min( path.legs.length - 1, k - 1 + firstLeg ) ];
					members.push( { type: 'waler', a, b, side, inward: ctx.inward( leg, side ), ya: groundNear( ctx, a ) - level, yb: groundNear( ctx, b ) - level, level } );
					walerMetres += Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );

				}

			}

		}

		for ( const end of endsClosed ) {

			const [ s, leg, dir ] = end === 'start' ? [ walerFrom, path.legs[ 0 ], 1 ] : [ walerTo, path.legs[ path.legs.length - 1 ], - 1 ];
			if ( ! holds( level, s ) ) continue;
			const y = ctx.ground( s ) - level;
			members.push( { type: 'waler', a: at( leg, s, - walerFace ), b: at( leg, s, walerFace ), side: 0, inward: [ dir * leg.dir[ 0 ], dir * leg.dir[ 1 ] ], ya: y, yb: y, level, end } );
			walerMetres += 2 * walerFace;

		}

	}

	// Struts across between the walers, along each leg, and on each bend's bisector, where their level
	// holds.
	let lowest = Infinity;
	let struts = 0;
	const strutLength = 2 * strutFace;
	const addStrut = ( a, b, s, level ) => {

		if ( ! holds( level, s ) ) return;
		const floor = ctx.floor( s );
		const y = ctx.ground( s ) - level;
		members.push( { type: 'strut', s, a, b, y, radius: STRUT_RADIUS, floor, level } );
		lowest = Math.min( lowest, y - floor );
		struts ++;

	};
	let spacing = 0;
	const legs = [];
	for ( const [ index, leg ] of path.legs.entries() ) {

		const { s0, s1 } = ctx.stretch( index );
		if ( s1 - s0 < 0.01 ) continue;
		const first = s0 + Math.min( STRUT_END, ( s1 - s0 ) / 2 ), last = s1 - Math.min( STRUT_END, ( s1 - s0 ) / 2 );
		const n = last - first > 0.01 ? Math.ceil( ( last - first ) / STRUT_SPACING - 0.01 ) + 1 : 1;
		const apart = n > 1 ? ( last - first ) / ( n - 1 ) : 0;
		if ( levels.length ) spacing = Math.max( spacing, apart );
		const bays = [];
		for ( let k = 0; k < n; k ++ ) {

			const s = n > 1 ? first + k * apart : ( first + last ) / 2;
			for ( const level of levels ) addStrut( at( leg, s, - strutFace ), at( leg, s, strutFace ), s, level );
			bays.push( { s0: s, s1: s, depth: ctx.depth( s ), stack: [], floor: ctx.floor( s ) } );

		}

		legs.push( { index, s0, s1, bays } );

	}

	for ( const bend of bends ) {

		if ( bend.deflection <= CORNER_TOLERANCE ) continue;
		const inside = wallLine( ctx, - bend.outside, strutFace, bend.s - 1, bend.s + 1 ).corners[ 0 ].point;
		const outside = wallLine( ctx, bend.outside, strutFace, bend.s - 1, bend.s + 1 ).corners[ 0 ].point;
		for ( const level of levels ) addStrut( inside, outside, bend.s, level );

	}

	const laying = params.carries === 'pipe' ? PIPE_LENGTHS[ params.material ] : undefined;
	if ( laying && struts && spacing > 0 && laying > spacing - 2 * STRUT_RADIUS + 1e-9 ) flags.push( flag( 'pipe-length', 'note', `${ metres( laying ) } ${ MATERIAL_NAMES[ params.material ] } lengths are longer than the ${ metres( spacing - 2 * STRUT_RADIUS ) } between the struts: lower them at an angle, or space the struts for them.`, 'Tool default' ) );
	flags.push( flag( 'sheets-engineer', 'note', 'A professional engineer designs sheet piling: the sheet lengths, levels and struts here are a layout, not a design.', 'WorkSafeBC 20.78' ) );
	flags.push( flag( 'sheets-water', 'note', 'Sheet piles hold back much of the water, but the interlocks leak: plan to pump.', 'Tool default' ) );
	const strutKg = KG.strut.find( ( [ upTo ] ) => strutLength <= upTo )[ 1 ];
	const cornerCount = corners.standard + corners.fabricated;
	const kg = sheetMetres * KG.sheet + walerMetres * KG.waler + struts * strutLength * strutKg;
	const lengths = [ ...byLength.keys() ].sort( ( a, b ) => b - a );
	const sheetLength = lengths[ 0 ] ?? 0;
	const longText = lengths.length > 1 ? `${ lengths[ lengths.length - 1 ].toFixed( 1 ) } to ${ sheetLength.toFixed( 1 ) } m long` : `${ sheetLength.toFixed( 1 ) } m long`;
	const wallsText = wallSheets[ 0 ] === wallSheets[ 1 ] ? `${ wallSheets[ 0 ] } a wall` : `${ wallSheets.join( ' and ' ) } on the walls`;
	const wallText = endsClosed.length ? `${ wallsText }, ${ across } across ${ endsClosed.length === 2 ? 'each end' : 'the closed end' }` : wallsText;
	const cornerText = cornerCount ? `, ${ cornerCount } corner pile${ cornerCount === 1 ? '' : 's' }${ corners.fabricated ? ` (${ corners.fabricated } fabricated)` : '' }` : '';
	const bracing = levels.length ? `${ levels.length } level${ levels.length === 1 ? '' : 's' }: ${ Math.round( walerMetres ) } m of W360 waler, ${ struts } strut${ struts === 1 ? '' : 's' }` : 'a cantilever: no walers or struts';
	// The sheets, the corner piles counted in, as they're ordered: how many of each length.
	const sheetsByLength = Object.fromEntries( lengths.map( long => [ long.toFixed( 1 ), byLength.get( long ) ] ) );
	const summary = `${ sheets - cornerCount } sheets ${ longText } (${ wallText })${ cornerText }, ${ bracing }; about ${ tonnes( kg ) } of steel`;
	return {
		legs, members, flags, summary, levels,
		lowest: Number.isFinite( lowest ) ? { height: lowest, radius: WALER_DEPTH } : null,
		quantities: { sheets: sheets - cornerCount, cornerPiles: corners, sheetLength, sheetsByLength, walers: walerMetres, struts, levels: levels.length, spacing, wall: shoredWall( ctx, legs.map( leg => ( { ...leg, bays: [ { s0: leg.s0, s1: leg.s1 } ] } ) ) ), kg },
	};

}

// The stretches [ [ s0, s1 ], ... ] from `from` to `to` where `holds( level, s )`, read every
// GROUND_STEP and at both ends.
function heldAlong( level, from, to, holds ) {

	const out = [];
	let start = null;
	const n = Math.max( 1, Math.ceil( ( to - from ) / GROUND_STEP - 1e-9 ) );
	for ( let k = 0; k <= n; k ++ ) {

		const s = from + ( to - from ) * k / n;
		if ( holds( level, s ) ) {

			if ( start === null ) start = s;

		} else if ( start !== null ) {

			if ( s - start > 0.05 ) out.push( [ start, from + ( to - from ) * ( k - 1 ) / n ] );
			start = null;

		}

	}

	if ( start !== null && to - start > 0.05 ) out.push( [ start, to ] );
	return out.filter( ( [ a, b ] ) => b - a > 0.05 );

}

// The ground at the centreline nearest a point of the trench's frame.
function groundNear( ctx, [ u, v ] ) {

	let best = 0, distance = Infinity;
	for ( const leg of ctx.path.legs ) {

		const t = Math.min( leg.length, Math.max( 0, ( u - leg.a[ 0 ] ) * leg.dir[ 0 ] + ( v - leg.a[ 1 ] ) * leg.dir[ 1 ] ) );
		const [ pu, pv ] = ctx.at( leg, leg.s0 + t );
		const d = Math.hypot( u - pu, v - pv );
		if ( d < distance ) {

			distance = d;
			best = leg.s0 + t;

		}

	}

	return ctx.ground( best );

}

// --- the ends, and what every system says ----------------------------------------------------------

// Each end: joined to a manhole (where the shoring stops at its face, and the gap left to it), or the
// trench's own end, open or closed by the system.
function ends( ctx, plan, links ) {

	const closes = plan.system === 'slide-rail' || plan.system === 'sheet-piles';
	const first = plan.legs[ 0 ], last = plan.legs[ plan.legs.length - 1 ];
	const span = leg => leg ? [ leg.bays[ 0 ]?.s0 ?? leg.s0, leg.bays[ leg.bays.length - 1 ]?.s1 ?? leg.s1 ] : [ 0, ctx.path.length ];
	// Where the shoring starts and stops: the first box, bay or shore (and its rails' or bay's width).
	const reach = plan.system === 'hydraulic' ? HYDRAULIC.railWide / 2 : 0;
	const [ start ] = span( first ), [ , stop ] = span( last );
	for ( const [ end, s, face, gap ] of [ [ 'start', 0, ctx.trim.start, start - reach - ctx.trim.start ], [ 'end', ctx.path.length, ctx.trim.end, ctx.path.length - ctx.trim.end - stop - reach ] ] ) {

		if ( links[ end ] ) {

			plan.ends[ end ] = { kind: 'manhole', s: end === 'start' ? face : ctx.path.length - face, gap: Math.max( 0, round( gap, 3 ) ), name: links[ end ].label ?? 'the manhole', pit: links[ end ].system ?? null, sides: links[ end ].sides ?? 'sloped' };
			continue;

		}

		plan.ends[ end ] = { kind: closes ? 'closed' : 'open', s, gap: 0 };

	}

}

// The flags every system shares: the ends, the gaps at a joined manhole, and the spoil beside it.
function common( ctx, plan ) {

	const add = ( ...args ) => plan.flags.push( flag( ...args ) );
	const open = [ 'start', 'end' ].filter( end => plan.ends[ end ]?.kind === 'open' && ctx.depth( plan.ends[ end ].s ) > SAFE_DEPTH );
	if ( open.length ) add( 'ends-open', 'note', `The trench's ${ open.length === 2 ? 'ends are' : `${ open[ 0 ] } is` } open past the ${ plan.system === 'box' ? 'boxes' : 'shores' }: slope ${ open.length === 2 ? 'them' : 'it' } back, or fit end plates, before anyone works there.`, 'WorkSafeBC 20.81(2)' );
	for ( const end of [ 'start', 'end' ] ) {

		const e = plan.ends[ end ];
		if ( e?.kind !== 'manhole' || e.gap <= 0.005 ) continue;
		const what = { box: 'trench box', hydraulic: 'shore', 'slide-rail': 'bay', 'sheet-piles': 'sheets' }[ plan.system ];
		// Hydraulic shores leave the end open against the pit's face, the last shore SHORE_END from it.
		const limit = plan.system === 'hydraulic' ? SHORE_END : GAP_NOTE;
		// A sloped or stepped pit has no shoring: the gap is to the foot of its slope.
		const there = e.pit ? `${ e.name }'s shoring` : `the foot of ${ e.name }'s pit (${ e.sides })`;
		if ( e.gap > limit + 1e-9 && ctx.depth( e.s ) > SAFE_DEPTH ) add( `junction-gap-${ end }`, 'warn', `${ metres( e.gap ) } between the last ${ what } and ${ there } is bare: a short box, end plates, or sheet it.`, 'WorkSafeBC 20.81(2)' );
		else add( `junction-gap-${ end }`, 'note', `${ metres( e.gap ) } between the last ${ what } and ${ there }.`, 'Tool default' );

	}

	add( 'spoil-surcharge', 'note', 'Spoil beside shored sides is a load on them: keep it back, or choose the shoring for it.', 'WorkSafeBC 20.86' );

}

// --- helpers --------------------------------------------------------------------------------------------

// The shored wall's area, both walls, over each leg's bays (or its stretch): the depth along it.
function shoredWall( ctx, legs ) {

	let area = 0;
	for ( const leg of legs ) {

		for ( const bay of leg.bays ) {

			const n = Math.max( 1, Math.ceil( ( bay.s1 - bay.s0 ) / 0.25 ) );
			const ds = ( bay.s1 - bay.s0 ) / n;
			for ( let k = 0; k < n; k ++ ) area += 2 * ctx.depth( bay.s0 + ( k + 0.5 ) * ds ) * ds;

		}

	}

	return area;

}

function flag( id, level, text, source ) {

	return { id, level, text, source };

}

// "36 in RCP", "600 mm OD pipe", "duct bank 0.50 × 0.40 m".
function pipeName( params ) {

	return pipeOf( params ).label.replace( / \(.*\)$/, '' );

}

function tonnes( kg ) {

	return kg >= 950 ? `${ round( kg / 1000, kg >= 9500 ? 0 : 1 ) } t` : `${ Math.max( 10, Math.round( kg / 10 ) * 10 ) } kg`;

}

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}
