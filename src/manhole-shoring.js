// A manhole's pit shored instead of sloped or stepped: a manhole box (a four-sided steel shield), a
// four-sided slide rail pit on corner posts or linear posts with end panels, sheet piles round the
// pit on a waler frame, or a hydraulic manhole brace for a small pit. For each it works out where
// every member goes (the editor draws them, shoring-runs.js), how high the boxes or panels stack for
// the rim and invert, where each linked trench comes in (a pipe cut-out, or an opening its own
// shoring runs into), the quantities, a one-line summary and the flags; and where a trench's shoring
// stops against it (junctionFace). No three.js and no DOM: the editor (manholes.js, trenches.js),
// the MCP server and the tests (scripts/test-trench-shoring.mjs) use the same plan. docs/shoring.md
// explains it for users.
//
// A planning aid, not a shoring design: the members are typical sizes laid out by typical rules
// (shoring-sizes.js has them, with their sources); real boxes, braces and slide rail are used to
// their maker's tabulated data ([P20] 20.81(1)(f), [G20] G20.81), and sheet piles are designed by a
// professional engineer ([P20] 20.78).
//
// The frame is the structure's (manhole-design.js): u across it, v along it, levels in metres above
// the site point. The pit's sides are numbered as an excavation's: 1 the front (+v), 2 the right
// (+u), 3 the back (-v) and 4 the left (-u). A member's points are [ u, v ]; its y, y0 and y1 are
// levels; `inward` points from the wall into the pit. Members are the trench's kinds
// (trench-shoring.js), and a manhole box's panels and corner pins, and a brace's walers and
// cylinders.

import { FT, PANEL, STACKER, boxStack } from './box-run.js';
import { BENCH_HEIGHT, BENCH_RATIO, CORNER_LEG, CORNER_WIDTH, ENGINEERED_DEPTH, MIN_TOE, SAFE_DEPTH, SYSTEMS, TOE_BRACED, WALER_DEPTH, pileLength, slopeOf, suggestedLevels } from './excavation-design.js';
import { BRACE, HYDRAULIC, KG, MANHOLE_BOX, PIPE_ROOM, SHEETING, SHEET_SIZE, SLIDE_RAIL, cylinderRows } from './shoring-sizes.js';
import { TYPES, boxInside, isShoredPit, manholeLevels, manholePit, pitReach, pitWall, structureSize } from './manhole-design.js';
import { outsideHeight, outsideWidth, stackText } from './trench-design.js';

// What each method is called, as the P panel says it.
export const PIT_LABELS = { box: 'manhole box', 'slide-rail': 'slide rail', 'sheet-piles': 'sheet piles and waler frame', hydraulic: 'hydraulic manhole brace' };

// A manhole box's corner pins: 0.15 m square posts through the stack's corners, and the weight of
// each corner's pins and collars per panel high (tool default).
const BOX_PIN = 0.15;
const PIN_KG = 50;
// A cut-out for the pipe is its outside width and this much more (0.15 m each side), and up to its
// outside height and PIPE_ROOM over it (tool default, makers' cut-out panels).
const CUT_ROOM = 0.3;
// Slide rail posts stand this far out of the ground at least, and this far over the panels (as
// shoring.js draws them); a corner post is 0.3 m square.
const POST_ABOVE = 0.6;
const POST_OVER_PANELS = 0.2;
const CORNER_POST = 0.3;
// An opening's post that would leave less panel than this beside the side's end post is left out,
// the opening run out to that post instead of a stub of panel with nothing at its end.
const LEAST_PANEL = 0.3;
// A hydraulic brace's cylinders cross each corner this far along its walers (shoring-sizes.js BRACE)
// from it, the middle left open for the structure to go down; its rails stand 0.3 m off the floor
// (tool default after makers' manhole braces).
const BRACE_CORNER = 0.6;
// A header waler (a W360 on its side, 0.36 m from the posts' face) is about this much over and under
// its level: it goes in clear of the pipe's crown through the opening under it (tool default).
const HEADER_HALF = 0.1;
// A trench meeting a side more than this far off square: noted, the opening wider by 1 / cos.
const SKEW = 30;
// A toe panel under an opening taller than this is noted (tool default).
const TOE_NOTE = 1.2;

const MAKERS_DATA = 'Used to the maker\'s tabulated data for the soil and depth, with a copy on site.';
const MAKERS_SOURCE = 'WorkSafeBC 20.81(1)(f), G20.81';

// The pit's shoring plan (see the top of this file): params (manhole-design.js, normalised), its
// levels (manholeLevels), the highest ground round the pit's top (groundHigh: the stack stands 0.3 m
// out of it, or out of the rim if that's higher) and the trenches joined to it (connections: see
// trenchConnection). system is null, and nothing else is set, for a sloped or stepped pit.
export function manholeShoring( params, { levels, groundHigh = levels?.ground ?? 0, connections = [] } = {} ) {

	const system = isShoredPit( params ) ? params.method : null;
	const plan = { system, label: PIT_LABELS[ system ] ?? '', inside: [ 0, 0 ], outline: [ 0, 0 ], depth: 0, stack: [], sides: [], frames: [], members: [], quantities: {}, summary: '', flags: [] };
	if ( ! system ) return plan;
	levels ??= manholeLevels( params, 0 );
	const inside = boxInside( params );
	const wall = pitWall( params );
	const outline = inside.map( size => round( size + 2 * wall, 3 ) );
	const top = Math.max( levels.rim, groundHigh, levels.ground );
	const depth = top - levels.pitFloor;
	const ctx = { params, levels, inside, outline, wall, top, depth, floor: levels.pitFloor, half: outline.map( size => size / 2 ), flags: plan.flags, connections };
	ctx.sides = [ 1, 2, 3, 4 ].map( n => sideOf( ctx, n ) );
	Object.assign( plan, { inside, outline, depth, stack: boxStack( depth ), sides: ctx.sides } );
	// Where each trench comes in.
	for ( const c of connections ) opening( ctx, c );
	const planner = { box: planBox, 'slide-rail': planSlideRail, 'sheet-piles': planSheetPiles, hydraulic: planBrace }[ system ];
	Object.assign( plan, planner( ctx, plan ) );
	// Over 6 m: to an engineer's design, as a trench is (trench-design.js trenchFlags); a box also
	// within the depth its maker tabulates it for.
	if ( depth > ENGINEERED_DEPTH ) plan.flags.push( flag( 'over-6m', 'warn', `${ metres( depth ) } deep, over 6 m: dug to a qualified registered professional's written instructions (an engineer's with a ${ system === 'box' ? 'manhole box, which is also used only as deep as its maker tabulates it for' : 'shoring system' }).`, system === 'box' ? 'WorkSafeBC 20.78, 20.81(1)(f)' : 'WorkSafeBC 20.78' ) );
	plan.flags.push( flag( 'spoil-surcharge', 'note', 'Spoil beside the shored pit is a load on its walls: keep it back, or choose the shoring for it.', 'WorkSafeBC 20.86' ) );
	return plan;

}

// A side: its number, its length along the cut line, the way along it (t runs along +u on sides 1
// and 3, along +v on 2 and 4), the point at t `d` in from the cut line, and inward.
function sideOf( ctx, n ) {

	const [ hw, hl ] = ctx.half;
	const across = n % 2 === 0;
	const half = across ? hl : hw;
	const out = across ? hw : hl;
	const sign = n === 1 || n === 2 ? 1 : - 1;
	const inward = across ? [ - sign, 0 ] : [ 0, - sign ];
	const at = ( t, d = 0 ) => across ? [ sign * ( out - d ), t ] : [ t, sign * ( out - d ) ];
	return { n, length: 2 * half, half, inward, at, posts: [], panels: [], openings: [] };

}

// Where a trench comes in: the side its centreline leaves through, the stretch of that side it takes
// (its cut width, or the pipe's cut-out, wider by 1 / cos of the skew) and the levels: an opening
// from the trench's floor down to the pit's (the toe panel under it), or a cut-out from the panel's
// foot up over the pipe.
function opening( ctx, c ) {

	const [ du, dv ] = c.dir;
	const [ hw, hl ] = ctx.half;
	const across = Math.abs( du ) * hl >= Math.abs( dv ) * hw;
	const n = across ? ( du >= 0 ? 2 : 4 ) : ( dv >= 0 ? 1 : 3 );
	const side = ctx.sides[ n - 1 ];
	const cos = Math.max( 0.2, across ? Math.abs( du ) : Math.abs( dv ) );
	const skew = Math.acos( Math.min( 1, cos ) ) * 180 / Math.PI;
	const t = across ? dv / Math.abs( du ) * hw : du / Math.abs( dv ) * hl;
	const kind = ctx.params.method === 'slide-rail' ? 'opening' : 'cut-out';
	const width = ( kind === 'opening' ? c.width : c.od + CUT_ROOM ) / cos;
	const t0 = Math.max( - side.half, t - width / 2 ), t1 = Math.min( side.half, t + width / 2 );
	const crown = c.invert + c.height + PIPE_ROOM;
	const o = { t0, t1, t, kind, name: c.name, method: c.method, skew, width: t1 - t0, bottom: kind === 'opening' ? c.floor : ctx.params.method === 'box' ? ctx.floor : c.floor, top: kind === 'opening' ? ctx.top + POST_ABOVE : crown, floor: c.floor, crown };
	if ( kind === 'opening' ) o.toePanel = Math.max( 0, c.floor - ctx.floor );
	side.openings.push( o );
	if ( skew > SKEW + 1e-9 ) ctx.flags.push( flag( `skew-${ c.name }`, 'note', `${ c.name } meets side ${ n } ${ Math.round( skew ) }° off square: its ${ kind === 'opening' ? 'opening' : 'cut-out' } is ${ metres( width ) } along the wall.`, 'Tool default' ) );
	if ( kind === 'opening' && o.toePanel > TOE_NOTE + 1e-9 ) ctx.flags.push( flag( `toe-panel-${ c.name }`, 'note', `The pit's floor is ${ metres( o.toePanel ) } below ${ c.name }'s: a toe panel that tall under its opening, and the trench's shoring stops on it.`, 'Tool default' ) );

}

// The stretches of a side from a to b clear of its openings, as [ [ t0, t1 ], ... ]; pieces shorter
// than `least` are left out.
function between( side, a, b, least = 0 ) {

	const out = [];
	let from = a;
	for ( const o of [ ...side.openings ].sort( ( p, q ) => p.t0 - q.t0 ) ) {

		if ( o.t0 > from ) out.push( [ from, Math.min( b, o.t0 ) ] );
		from = Math.max( from, o.t1 );

	}

	if ( b > from ) out.push( [ from, b ] );
	return out.filter( ( [ p, q ] ) => q - p >= least - 1e-9 );

}

// --- a manhole box -----------------------------------------------------------------------------------

// Four panels, each the box's inside size and one panel thick more, laid round the pit pinwheel
// fashion so each corner is one panel's end against the next one's face, stacked 2.4 m boxes with a
// 1.2 m stacker on top as the depth needs (boxStack), pinned at the corners. No spreaders across:
// the structure goes in from above. A panel a trench comes in through has a cut-out for the pipe.
function planBox( ctx, plan ) {

	const { inside, sides, floor } = ctx;
	const stack = plan.stack;
	const members = [];
	const flags = [];
	let kg = 0, cutOuts = 0;
	const count = { '2.4 m': 0, '1.2 m': 0 };
	for ( const side of sides ) {

		// Pinwheel: sides 1 and 4 from their first corner to one panel short of the far one, 2 and 3
		// from one panel in to the far corner, so each corner is taken by one panel.
		const [ t0, t1 ] = side.n === 1 || side.n === 4 ? [ - side.half, side.half - PANEL ] : [ - side.half + PANEL, side.half ];
		const a = side.at( t0, PANEL / 2 ), b = side.at( t1, PANEL / 2 );
		let y = floor;
		for ( const [ k, ft ] of stack.entries() ) {

			const height = ft * FT;
			// Cut-outs reach into the bottom panel only: from its foot up over the pipe, along a to b.
			const cuts = k === 0 ? side.openings.map( o => ( { from: Math.max( 0, o.t0 - t0 ), to: Math.min( t1 - t0, o.t1 - t0 ), top: Math.min( height - 0.2, o.top - floor ) } ) ) : [];
			members.push( { type: 'box-panel', side: side.n, a, b, inward: side.inward, y0: y, height, cuts } );
			side.panels.push( { t0, t1, stack: [ ft ] } );
			count[ ft === STACKER && stack.length > 1 ? '1.2 m' : '2.4 m' ] ++;
			kg += ( t1 - t0 ) * height * KG.boxPanel + PIN_KG;
			y += height;

		}

		cutOuts += side.openings.length;
		for ( const o of side.openings ) {

			const high = o.top - floor;
			if ( o.width > MANHOLE_BOX.cutWide + 1e-9 || high > MANHOLE_BOX.cutHigh + 1e-9 ) flags.push( flag( `cutout-big-${ o.name }`, 'warn', `${ o.name }'s cut-out in side ${ side.n } is ${ metres( o.width ) } wide and ${ metres( high ) } high, over the ${ MANHOLE_BOX.cutWide } × ${ MANHOLE_BOX.cutHigh } m a box panel takes: a panel made for it, or slide rail with an opening.`, 'Tool default (makers\' cut-out panels)' ) );

		}

	}

	// The corner pins, through the stack inside each corner.
	const pin = ( su, sv ) => [ su * ( ctx.half[ 0 ] - PANEL - BOX_PIN / 2 ), sv * ( ctx.half[ 1 ] - PANEL - BOX_PIN / 2 ) ];
	const height = sum( stack, ft => ft * FT );
	for ( const [ su, sv ] of [ [ 1, 1 ], [ 1, - 1 ], [ - 1, - 1 ], [ - 1, 1 ] ] ) members.push( { type: 'box-pin', at: pin( su, sv ), y0: floor, y1: floor + height } );
	const ft = inside.map( size => Math.round( size / FT ) );
	const size = `${ ft[ 0 ] } × ${ ft[ 1 ] } ft`;
	if ( Math.max( ...inside ) > MANHOLE_BOX.most + 1e-6 ) flags.push( flag( 'mbox-big', 'warn', `${ size } inside: bigger than common manhole boxes (${ Math.round( MANHOLE_BOX.most / FT ) } ft a side): slide rail or sheet piles, or check the supplier.`, 'Tool default (common rental fleets)' ) );
	flags.push( flag( 'mbox-data', 'note', MAKERS_DATA, MAKERS_SOURCE ) );
	const panels = count[ '2.4 m' ] + count[ '1.2 m' ];
	const summary = `${ size } inside, ${ stackText( stack ) } high: ${ panels } panels (${ [ count[ '2.4 m' ] ? `${ count[ '2.4 m' ] } × 2.4 m` : '', count[ '1.2 m' ] ? `${ count[ '1.2 m' ] } × 1.2 m` : '' ].filter( Boolean ).join( ', ' ) }), 4 corner pins${ cutOuts ? `, ${ cutOuts } pipe cut-out${ cutOuts === 1 ? '' : 's' }` : '' }; about ${ tonnes( kg ) } of steel`;
	return { members, flags: [ ...plan.flags, ...flags ], summary, quantities: { size, panels: count, cutOuts, kg } };

}

// --- slide rail --------------------------------------------------------------------------------------

// Corner posts where every side is one bay (4 m or less between the posts), each side a stack of
// panels between them; else linear posts along the two long sides at most 4 m apart with roller
// struts across between them, and end panels across the short sides in the end posts. railPosts
// can force either. An opening where a trench comes in: a post either side of its cut, the panels
// stopping at them, and a toe panel under it down to the pit's floor; a post that would leave a stub
// of panel next to the side's end post is left out and the opening run out to that post. The
// opening's posts are held: on a long side of a linear pit by roller struts to posts set opposite
// them; elsewhere (a corner-post pit's side, a linear pit's end) by a header waler along the side
// from end post to end post, over the pipe, which carries them to the corners and keeps the middle
// clear for the structure.
function planSlideRail( ctx, plan ) {

	const { params, inside, sides, floor, top, depth } = ctx;
	const stack = plan.stack;
	const height = sum( stack, ft => ft * FT );
	const members = [];
	const flags = [];
	const posts = { line: 0, corner: 0 };
	const panels = { '2.4 m': 0, '1.2 m': 0 };
	let struts = 0, strutMetres = 0, panelArea = 0, postMetres = 0, endPanels = 0, toePanels = 0, headers = 0, headerMetres = 0;
	const fits = Math.max( ...inside ) <= SLIDE_RAIL.bay + 1e-9;
	const kind = params.railPosts === 'auto' ? ( fits ? 'corner' : 'linear' ) : params.railPosts;
	const postTop = Math.max( top + POST_ABOVE, floor + height + POST_OVER_PANELS );
	const addPost = ( at, yaw, what ) => {

		members.push( { type: 'post', at, yaw, y0: floor, y1: postTop, kind: what, square: what === 'corner' } );
		posts[ what === 'line' ? 'line' : 'corner' ] ++;
		postMetres += postTop - floor;

	};
	// A stack of panels along a side from t0 to t1 (at the cut line), from y0 up `stack`; or a single
	// toe panel `high`.
	const addPanels = ( side, t0, t1, list, y0 = floor, end = false ) => {

		let y = y0;
		for ( const ft of list ) {

			const h = typeof ft === 'number' && ft > 1 ? ft * FT : ft;
			members.push( { type: 'panel', a: side.at( t0 ), b: side.at( t1 ), side: side.n, inward: side.inward, y0: y, y1: y + h, end } );
			if ( ft === STACKER && list.length > 1 ) panels[ '1.2 m' ] ++;
			else if ( ft === STACKER || ft > 1 ) panels[ ft === STACKER ? '1.2 m' : '2.4 m' ] ++;
			panelArea += ( t1 - t0 ) * h;
			y += h;

		}

		side.panels.push( { t0, t1, stack: list } );

	};
	const yawOf = side => side.n % 2 === 0 ? 0 : Math.PI / 2;
	const opposite = side => sides[ ( side.n + 1 ) % 4 ];
	const corner = CORNER_POST / 2;
	// The two long sides carry a linear pit's posts; the short ones its end panels.
	const long = ctx.outline[ 1 ] >= ctx.outline[ 0 ] ? [ 2, 4 ] : [ 1, 3 ];
	const isLong = side => kind === 'linear' && long.includes( side.n );
	// Where a side's panels stop at each end: at its corner or end posts' middles, or (a linear pit's
	// end) in the end posts.
	const range = side => kind === 'corner' || isLong( side ) ? [ - side.half + corner, side.half - corner ] : [ - side.half + SLIDE_RAIL.post, side.half - SLIDE_RAIL.post ];
	// Each opening's posts, their middles half a post out from its cut, the panels running on to them;
	// one less than LEAST_PANEL from the side's end post is left out, the opening run out to that post.
	for ( const side of sides ) {

		const [ a, b ] = range( side );
		for ( const o of side.openings ) {

			const [ p0, p1 ] = [ o.t0 - SLIDE_RAIL.postWide / 2, o.t1 + SLIDE_RAIL.postWide / 2 ];
			o.cut = o.width;
			o.posts = [];
			o.edges = [ p0, p1 ];
			o.toCorner = false;
			if ( p0 <= a + LEAST_PANEL ) Object.assign( o, { t0: Math.min( o.t0, a ), toCorner: true } ).edges[ 0 ] = a;
			else o.posts.push( p0 );
			if ( p1 >= b - LEAST_PANEL ) Object.assign( o, { t1: Math.max( o.t1, b ), toCorner: true } ).edges[ 1 ] = b;
			else o.posts.push( p1 );
			o.width = o.t1 - o.t0;

		}

	}

	// On a linear pit's long sides, a post set opposite each opening post for a strut across, unless
	// one stands there already or the other side's open there too.
	const extra = new Map( sides.map( side => [ side.n, [] ] ) );
	if ( kind === 'linear' ) {

		for ( const n of long ) {

			const side = sides[ n - 1 ], other = opposite( side );
			const [ a, b ] = range( other );
			const own = other.openings.flatMap( o => o.posts );
			for ( const t of side.openings.flatMap( o => o.posts ) ) {

				if ( own.some( s => Math.abs( s - t ) < 0.1 ) || t <= a + 0.1 || t >= b - 0.1 ) continue;
				if ( other.openings.some( o => t > o.edges[ 0 ] - 1e-9 && t < o.edges[ 1 ] + 1e-9 ) ) continue;
				extra.get( other.n ).push( t );

			}

		}

	}

	// Bays shorter than the shortest stock panel, and the line posts (side, t), to check each is held.
	const short = [];
	const linePosts = [];
	// The posts and panels for one side, between its ends a and b: the openings' posts, any set
	// opposite another side's, and line posts at most a bay apart where `bays`.
	const lineSide = ( side, a, b, bays, extras ) => {

		const cuts = [ ...side.openings.map( o => ( { t0: o.edges[ 0 ], t1: o.edges[ 1 ] } ) ), ...extras.map( t => ( { t0: t, t1: t } ) ) ];
		const stretches = between( { openings: cuts }, a, b ).filter( ( [ p, q ] ) => q - p > 1e-6 );
		for ( const [ p, q ] of stretches ) if ( q - p < SLIDE_RAIL.minBay - 1e-9 ) short.push( q - p );
		const add = t => {

			addPost( side.at( t, SLIDE_RAIL.post / 2 ), yawOf( side ), 'line' );
			side.posts.push( t );
			linePosts.push( { side, t } );

		};
		for ( const t of [ ...side.openings.flatMap( o => o.posts ), ...extras ] ) add( t );
		// The toe panel under each opening, down to the pit's floor.
		for ( const o of side.openings ) {

			if ( o.toePanel > 0.05 ) {

				addPanels( side, o.t0, o.t1, [ o.toePanel ] );
				toePanels ++;

			}

		}

		for ( const [ p, q ] of stretches ) {

			const n = bays ? Math.max( 1, Math.ceil( ( q - p ) / SLIDE_RAIL.bay - 0.01 ) ) : 1;
			for ( let k = 0; k < n; k ++ ) {

				const t0 = p + ( q - p ) * k / n, t1 = p + ( q - p ) * ( k + 1 ) / n;
				if ( k > 0 ) add( t0 );
				addPanels( side, t0, t1, stack );

			}

		}

	};
	if ( kind === 'corner' ) {

		const [ hw, hl ] = ctx.half;
		for ( const [ su, sv ] of [ [ 1, 1 ], [ 1, - 1 ], [ - 1, - 1 ], [ - 1, 1 ] ] ) addPost( [ su * ( hw - corner ), sv * ( hl - corner ) ], 0, 'corner' );
		for ( const side of sides ) {

			const [ a, b ] = range( side );
			lineSide( side, a, b, false, [] );

		}

		if ( params.railPosts === 'corner' && ! fits ) flags.push( flag( 'rail-corner-long', 'warn', `Corner posts with ${ metres( Math.max( ...inside ) ) } between them: longer than a slide rail panel spans (${ SLIDE_RAIL.bay } m): linear posts, or a smaller pit.`, 'Slide rail makers\' data' ) );

	} else {

		for ( const n of long ) {

			const side = sides[ n - 1 ];
			const [ a, b ] = range( side );
			for ( const t of [ a, b ] ) {

				addPost( side.at( t, corner ), yawOf( side ), 'end' );
				side.posts.push( t );

			}

			lineSide( side, a, b, true, extra.get( n ) );

		}

		for ( const n of [ 1, 2, 3, 4 ].filter( n => ! long.includes( n ) ) ) {

			const side = sides[ n - 1 ];
			const [ a, b ] = range( side );
			// An end side narrower than a trench coming in through it can't take the opening.
			for ( const o of side.openings ) {

				if ( b - a < o.cut - 1e-6 ) flags.push( flag( `junction-narrow-${ o.name }`, 'warn', `${ o.name } comes in through the end of the slide rail pit, ${ metres( b - a ) } between the end posts, narrower than its ${ metres( o.cut ) } cut: corner posts, or bring it in through a long side.`, 'Tool default' ) );

			}

			const before = members.length;
			lineSide( side, a, b, false, [] );
			for ( const m of members.slice( before ) ) if ( m.type === 'panel' ) m.end = true;
			endPanels ++;

		}

	}

	// Roller struts across between facing posts on a linear pit's long sides: 0.9 m under the top and,
	// deeper than 4 m, a second set 1.5 m off the floor (nothing passes under them in a pit but the
	// structure, which goes down between them).
	const rows = [ top - SLIDE_RAIL.topStrut ];
	if ( depth > SLIDE_RAIL.deepStruts ) rows.push( floor + 1.5 );
	const held = new Set();
	// Where struts cross the pit: at a u (between sides 1 and 3) or a v (between 2 and 4).
	const strutsAt = { u: [], v: [] };
	if ( kind === 'linear' ) {

		const [ p, q ] = long.map( n => sides[ n - 1 ] );
		for ( const t of [ ...p.posts ].sort( ( x, y ) => x - y ) ) {

			const s = q.posts.find( s => Math.abs( s - t ) < 0.1 );
			if ( s === undefined ) continue;
			for ( const y of rows ) {

				const a = p.at( t, SLIDE_RAIL.post ), b = q.at( s, SLIDE_RAIL.post );
				members.push( { type: 'strut', a, b, y, radius: SLIDE_RAIL.strutRadius, kind: 'roller' } );
				struts ++;
				strutMetres += Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );

			}

			held.add( `${ p.n } ${ t }` ).add( `${ q.n } ${ s }` );
			strutsAt[ p.n % 2 === 0 ? 'v' : 'u' ].push( ( t + s ) / 2 );

		}

	}

	// A header waler along each other side a trench comes in through, end post to end post, over the
	// pipe: at the strut rows clear of the highest crown through it, or the top row if none is.
	for ( const side of sides ) {

		if ( ! side.openings.length || isLong( side ) ) continue;
		const [ a, b ] = range( side );
		const crown = Math.max( ...side.openings.map( o => o.crown ) );
		const over = rows.filter( y => y - HEADER_HALF > crown + 1e-9 );
		for ( const y of over.length ? over : rows.slice( 0, 1 ) ) {

			members.push( { type: 'waler', a: side.at( a, SLIDE_RAIL.post ), b: side.at( b, SLIDE_RAIL.post ), side: side.n, inward: side.inward, ya: y, yb: y, header: true } );
			headers ++;
			headerMetres += b - a;

		}

		for ( const o of side.openings ) for ( const t of o.posts ) held.add( `${ side.n } ${ t }` );
		if ( ! over.length ) flags.push( flag( `rail-header-low-${ side.n }`, 'warn', `The header waler along side ${ side.n }, ${ metres( top - rows[ 0 ] ) } under the top, is lower than the crown of the pipe coming in under it: the maker's opening detail.`, MAKERS_SOURCE ) );

	}

	for ( const side of sides ) {

		for ( const o of side.openings ) {

			const header = `a header waler along side ${ side.n } over the pipe`;
			const how = o.posts.length ? `its post${ o.posts.length === 1 ? '' : 's' } held by ${ isLong( side ) ? 'roller struts to posts set opposite' : header }` : isLong( side ) ? 'between the end posts, strutted across' : `${ header } carrying the ${ kind === 'corner' ? 'corner' : 'end' } posts`;
			flags.push( flag( `rail-opening-${ o.name }`, 'note', `${ o.name } comes in through an opening in side ${ side.n }${ o.toCorner ? `, run out to the ${ kind === 'corner' ? 'corner' : 'end' } post (timber the gap beside its shoring)` : '' }: ${ how }, to the maker's opening detail.`, MAKERS_SOURCE ) );

		}

	}

	// Any line post with nothing holding it (one opposite an opening on a long side).
	const loose = linePosts.filter( ( { side, t } ) => ! held.has( `${ side.n } ${ t }` ) );
	if ( loose.length ) flags.push( flag( 'rail-post-unbraced', 'warn', `${ loose.length } line post${ loose.length === 1 ? '' : 's' } with no roller strut across (opposite an opening): it stands off its toe alone. A header waler along that side, or the maker's opening detail.`, MAKERS_SOURCE ) );
	// The structure goes down between the struts: the widest gap between them each way.
	const outside = structureSize( params ).outside;
	for ( const [ way, k ] of [ [ 'u', 0 ], [ 'v', 1 ] ] ) {

		if ( ! strutsAt[ way ].length ) continue;
		const edge = ctx.half[ k ] - SLIDE_RAIL.post;
		const marks = [ - edge, ...[ ...new Set( strutsAt[ way ] ) ].sort( ( x, y ) => x - y ), edge ];
		let room = 0;
		for ( let i = 1; i < marks.length; i ++ ) room = Math.max( room, marks[ i ] - marks[ i - 1 ] - SLIDE_RAIL.strutRadius * ( ( i > 1 ? 1 : 0 ) + ( i < marks.length - 1 ? 1 : 0 ) ) );
		if ( room < outside[ k ] + 0.1 ) {

			flags.push( flag( 'rail-struts-in-way', 'warn', `The ${ TYPES[ params.type ].label.toLowerCase() } (${ metres( outside[ k ] ) } along the posts) won't go down between the roller struts (${ metres( room ) } clear): a longer bay over it, a strut-free frame, or sheet piles.`, 'Tool check' ) );
			break;

		}

	}

	if ( short.length ) flags.push( flag( 'rail-short-panel', 'note', `${ short.length } bay${ short.length === 1 ? '' : 's' } ${ short.length === 1 ? 'is' : 'are' } ${ short.length === 1 ? '' : 'down to ' }${ metres( Math.min( ...short ) ) } between posts, under the shortest stock panel (${ SLIDE_RAIL.minBay } m): short panels from the supplier, or timber in the posts' guides.`, 'Tool default (common catalogues)' ) );
	if ( depth > SLIDE_RAIL.maxDepth + 1e-9 ) flags.push( flag( 'rail-deep', 'warn', `${ metres( depth ) } deep: deeper than most slide rail goes (about ${ SLIDE_RAIL.maxDepth } m): check with the supplier, or use sheet piles.`, 'Slide rail makers\' data' ) );
	flags.push( flag( 'rail-data', 'note', MAKERS_DATA, MAKERS_SOURCE ) );
	const kg = panelArea * KG.railPanel + postMetres * KG.railPost + strutMetres * KG.railStrut + headerMetres * KG.waler;
	const postsText = [ posts.corner ? `${ posts.corner } ${ kind === 'corner' ? 'corner' : 'end' } posts` : '', posts.line ? `${ posts.line } line post${ posts.line === 1 ? '' : 's' }` : '' ].filter( Boolean ).join( ', ' );
	const panelsText = [ panels[ '2.4 m' ] ? `${ panels[ '2.4 m' ] } panels 2.4 m` : '', panels[ '1.2 m' ] ? `${ panels[ '1.2 m' ] } × 1.2 m` : '' ].filter( Boolean ).join( ' + ' );
	const openings = sum( sides, side => side.openings.length );
	const summary = `${ kind === 'corner' ? 'corner posts' : 'linear posts and end panels' }, ${ stackText( stack ) } high: ${ postsText }, ${ panelsText }${ toePanels ? `, ${ toePanels } toe panel${ toePanels === 1 ? '' : 's' }` : '' }${ struts ? `, ${ struts } roller strut${ struts === 1 ? '' : 's' }` : '' }${ headers ? `, ${ headers } header waler${ headers === 1 ? '' : 's' } (W360)` : '' }${ openings ? `, ${ openings } opening${ openings === 1 ? '' : 's' } for trenches` : '' }; about ${ tonnes( kg ) } of steel`;
	return { members, flags: [ ...plan.flags, ...flags ], summary, railPosts: kind, quantities: { posts: kind, postCount: posts, panels, endPanels, toePanels, struts, headers, openings, kg } };

}

// --- sheet piles -------------------------------------------------------------------------------------

// Z-sheets round the outline on four standard corner piles, driven to a toe below the floor; a waler
// frame at each level (suggestedLevels, at least one): four W360 walers mitred and joined at the
// corners, so the frame holds without struts across (the structure goes in from above); 6 m and over
// across, corner braces at each frame. Sheets cut out (burned) for each pipe coming in, and a
// T-junction pile each side where a sheet-piled trench's walls meet the pit's.
function planSheetPiles( ctx, plan ) {

	const { sides, floor, top, depth, half, connections } = ctx;
	const { inner, pitch, stickUp } = SYSTEMS[ 'sheet-piles' ];
	const members = [];
	const flags = [];
	const toe = Math.max( MIN_TOE, TOE_BRACED * depth );
	const sheetLength = pileLength( stickUp, depth, toe );
	const y0 = floor - toe, y1 = top + stickUp;
	let sheets = 0, junctions = 0;
	// The walls, side by side anticlockwise seen from above (front, left, back, right in u, v), each
	// cut round its openings: full height beside them, under and over the cut-out across them.
	for ( const side of sides ) {

		const [ a, b ] = [ - side.half, side.half ];
		const add = ( p, q, from, to ) => {

			const [ pa, pb ] = [ side.at( p ), side.at( q ) ];
			members.push( { type: 'sheets', line: [ pa, pb ], side: side.n, out: outSide( pa, pb, side ), grounds: [ ctx.levels.ground, ctx.levels.ground ], y0: from, y1: to } );

		};
		for ( const [ p, q ] of between( side, a, b ) ) add( p, q, y0, y1 );
		for ( const o of side.openings ) {

			add( o.t0, o.t1, y0, o.bottom );
			add( o.t0, o.t1, o.top, y1 );

		}

		sheets += Math.max( 1, Math.ceil( side.length / pitch - 1e-9 ) );

	}

	// Corner piles, and T-junction piles where a sheet-piled trench meets the pit.
	for ( const [ su, sv ] of [ [ 1, 1 ], [ 1, - 1 ], [ - 1, - 1 ], [ - 1, 1 ] ] ) members.push( { type: 'corner-pile', at: [ su * half[ 0 ], sv * half[ 1 ] ], y0, y1, kind: 'standard' } );
	for ( const side of sides ) {

		for ( const o of side.openings ) {

			if ( o.method !== 'sheet-piles' ) continue;
			const c = connections?.find( c => c.name === o.name );
			const w = ( c?.width ?? o.width ) / 2;
			for ( const t of [ o.t - w, o.t + w ] ) members.push( { type: 'corner-pile', at: side.at( t ), y0, y1, kind: 'junction' } );
			junctions += 2;

		}

	}

	// The frames: walers along each side against the sheets' inner flanges, corner to corner.
	let levels = suggestedLevels( depth );
	if ( levels.length === 0 ) levels = [ round( Math.min( 1.5, depth / 4 ), 2 ) ];
	let walerMetres = 0, braces = 0;
	const frames = [];
	const braced = Math.min( ...ctx.outline ) >= CORNER_WIDTH - 1e-9;
	for ( const level of levels ) {

		const y = top - level;
		frames.push( level );
		for ( const side of sides ) {

			const a = side.at( - side.half + inner, inner ), b = side.at( side.half - inner, inner );
			members.push( { type: 'waler', a, b, side: side.n, inward: side.inward, ya: y, yb: y, level } );
			walerMetres += side.length - 2 * inner;

		}

		if ( braced ) {

			const leg = Math.min( CORNER_LEG, Math.min( ...ctx.outline ) / 4 );
			const face = inner + WALER_DEPTH;
			const [ hu, hv ] = [ half[ 0 ] - face, half[ 1 ] - face ];
			for ( const [ su, sv ] of [ [ 1, 1 ], [ 1, - 1 ], [ - 1, - 1 ], [ - 1, 1 ] ] ) {

				members.push( { type: 'strut', a: [ su * hu, sv * ( hv - leg ) ], b: [ su * ( hu - leg ), sv * hv ], y, radius: 0.162, level, kind: 'brace' } );
				braces ++;

			}

		}

	}

	// The lowest waler across a cut-out: it needs a header over the opening.
	const lowest = top - levels[ levels.length - 1 ] - 0.125;
	for ( const side of sides ) {

		for ( const o of side.openings ) if ( lowest < o.top ) flags.push( flag( `waler-cutout-${ o.name }`, 'warn', `The lowest waler frame crosses ${ o.name }'s cut-out in side ${ side.n }: a header over the opening, the engineer's detail.`, 'WorkSafeBC 20.78' ) );

	}

	if ( junctions ) flags.push( flag( 'sheets-junction', 'note', `${ junctions } T-junction piles where sheet-piled trenches meet the pit (fabricated), and its sheets burned out for the pipes.`, 'Tool default (suppliers\' junction details)' ) );
	flags.push( flag( 'sheets-engineer', 'note', 'A professional engineer designs sheet piling: the sheet length, frames and braces here are a layout, not a design.', 'WorkSafeBC 20.78' ) );
	flags.push( flag( 'sheets-water', 'note', 'Sheet piles hold back much of the water, but the interlocks leak: plan to pump.', 'Tool default' ) );
	const kg = ( sheets + 4 + junctions ) * sheetLength * KG.sheet + walerMetres * KG.waler + braces * Math.SQRT2 * Math.min( CORNER_LEG, Math.min( ...ctx.outline ) / 4 ) * KG.strut[ 0 ][ 1 ];
	const cutOuts = sum( sides, side => side.openings.length );
	const summary = `${ sheets } sheets ${ sheetLength.toFixed( 1 ) } m long, 4 corner piles${ junctions ? ` and ${ junctions } T-junction piles` : '' }, ${ levels.length } waler frame${ levels.length === 1 ? '' : 's' } (${ Math.round( walerMetres ) } m of W360)${ braces ? `, ${ braces } corner braces` : '' }${ cutOuts ? `, ${ cutOuts } pipe cut-out${ cutOuts === 1 ? '' : 's' }` : '' }; about ${ tonnes( kg ) } of steel`;
	return { members, flags: [ ...plan.flags, ...flags ], summary, frames, levels, quantities: { sheets, sheetLength, cornerPiles: 4, junctionPiles: junctions, frames: levels.length, walers: walerMetres, braces, cutOuts, kg } };

}

// Which way a sheet wall's earth side is, as shoring-runs.js's `out` takes it: +1 right of the line
// as it runs from a to b, -1 left; the earth is away from the pit's middle.
function outSide( a, b, side ) {

	const dir = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ];
	// Right of the line as it runs: ( dv, -du ).
	const right = [ dir[ 1 ], - dir[ 0 ] ];
	return right[ 0 ] * side.inward[ 0 ] + right[ 1 ] * side.inward[ 1 ] > 0 ? - 1 : 1;

}

// --- a hydraulic manhole brace -----------------------------------------------------------------------

// A square frame of aluminium walers at each cylinder row (cylinderRows: the top 0.45 m under the
// top, the rest at most 1.2 m apart, the lowest 0.75 m off the floor), pressed out against the
// sheeting by a cylinder across each corner, leaving the middle open for the structure to go down;
// rails at the corners carry the frames. Sheeting on all four walls unless none is chosen. Only for
// small pits: 12 ft (3.66 m) a side and 20 ft (6.1 m) deep.
function planBrace( ctx, plan ) {

	const { params, inside, sides, floor, top, depth } = ctx;
	const members = [];
	const flags = [];
	const thick = SHEETING[ params.sheeting ] ?? 0;
	const rows = cylinderRows( depth ).map( r => top - r );
	let walerMetres = 0, cylinders = 0;
	for ( const y of rows ) {

		for ( const side of sides ) {

			const a = side.at( - side.half + thick, thick ), b = side.at( side.half - thick, thick );
			members.push( { type: 'brace-waler', a, b, side: side.n, inward: side.inward, y } );
			walerMetres += side.length - 2 * thick;

		}

		// A cylinder across each corner, between the walers' inner faces BRACE_CORNER along from it.
		const face = thick + BRACE.waler;
		const [ hu, hv ] = [ ctx.half[ 0 ] - face, ctx.half[ 1 ] - face ];
		const reach = Math.min( BRACE_CORNER, Math.min( hu, hv ) / 2 );
		for ( const [ su, sv ] of [ [ 1, 1 ], [ 1, - 1 ], [ - 1, - 1 ], [ - 1, 1 ] ] ) {

			members.push( { type: 'cylinder', a: [ su * hu, sv * ( hv - reach ) ], b: [ su * ( hu - reach ), sv * hv ], y } );
			cylinders ++;

		}

	}

	// The corner rails the frames hang on, from 0.3 m off the floor to 0.3 m out of the ground.
	const face = thick + BRACE.waler / 2;
	for ( const [ su, sv ] of [ [ 1, 1 ], [ 1, - 1 ], [ - 1, - 1 ], [ - 1, 1 ] ] ) members.push( { type: 'brace-rail', at: [ su * ( ctx.half[ 0 ] - face - 0.1 ), sv * ( ctx.half[ 1 ] - face - 0.1 ) ], y0: floor + 0.3, y1: top + 0.3 } );
	// Sheeting, each wall in 1.22 m sheets from the floor to the top, round the cut-outs.
	let sheets = 0;
	if ( thick > 0 ) {

		for ( const side of sides ) {

			const a = - side.half, b = side.half;
			const pieces = between( side, a, b ).map( ( [ p, q ] ) => [ p, q, floor, top ] );
			for ( const o of side.openings ) pieces.push( [ o.t0, o.t1, o.top, top ] );
			for ( const [ p, q, y0, y1 ] of pieces ) {

				const n = Math.max( 1, Math.ceil( ( q - p ) / SHEET_SIZE[ 0 ] - 0.01 ) );
				for ( let k = 0; k < n; k ++ ) members.push( { type: 'sheeting', a: side.at( p + ( q - p ) * k / n ), b: side.at( p + ( q - p ) * ( k + 1 ) / n ), side: side.n, inward: side.inward, y0, y1, thick } );

			}

			sheets += Math.ceil( side.length * depth / ( SHEET_SIZE[ 0 ] * SHEET_SIZE[ 1 ] ) - 1e-9 );

		}

	}

	const biggest = Math.max( ...inside );
	if ( biggest > BRACE.most + 1e-9 ) flags.push( flag( 'brace-big', 'stop', `${ metres( biggest ) } inside: bigger than a manhole brace is made for (12 ft, ${ metres( BRACE.most ) }): a manhole box, slide rail or sheet piles.`, 'Tool default after makers\' manhole braces' ) );
	if ( depth > HYDRAULIC.maxDepth + 1e-9 ) flags.push( flag( 'shore-deep', 'stop', `${ metres( depth ) } deep: hydraulic shore tables stop at 20 ft (${ metres( HYDRAULIC.maxDepth ) }): a manhole box, slide rail or sheet piles.`, 'OSHA 1926 Subpart P App. D, for comparison' ) );
	if ( params.soil === 'C' || params.soil === 'wet' ) flags.push( flag( 'shore-soil', 'warn', `Soil ${ params.soil === 'wet' ? 'C (wet)' : 'C' }: hydraulic systems there take sheeting tight to the walls and the maker's tables for it; a manhole box or slide rail is the usual choice.`, 'OSHA 1926 Subpart P App. D Tables D-1.3, D-1.4, for comparison' ) );
	if ( thick === 0 && depth > SAFE_DEPTH ) flags.push( flag( 'brace-sheeting', 'warn', 'No sheeting: four walls of bare soil between the frames. Plywood or FinForm behind the walers.', 'Tool default after OSHA 1926 Subpart P App. D' ) );
	if ( sides.some( side => side.openings.length ) ) flags.push( flag( 'brace-opening', 'warn', 'A waler cut for a trench coming in leaves the frame open on that side: outside makers\' tables. A manhole box or slide rail with an opening, or the maker\'s detail.', 'Tool default' ) );
	flags.push( flag( 'brace-data', 'note', MAKERS_DATA, MAKERS_SOURCE ) );
	const kg = walerMetres * KG.braceWaler + cylinders * KG.cylinder + 4 * ( top - floor ) * KG.shoreRail;
	const sheetKg = sheets * ( KG[ params.sheeting ] ?? 0 );
	const summary = `${ rows.length } frame${ rows.length === 1 ? '' : 's' } of aluminium walers (${ walerMetres.toFixed( 1 ) } m), ${ cylinders } corner cylinders, 4 rails${ sheets ? `, ${ sheets } ${ params.sheeting === 'finform' ? 'FinForm' : 'plywood' } sheets` : '' }; about ${ tonnes( kg ) } of aluminium${ sheetKg ? ` and ${ tonnes( sheetKg ) } of sheeting` : '' }`;
	return { members, flags: [ ...plan.flags, ...flags ], summary, frames: rows.map( y => top - y ), quantities: { frames: rows.length, cylinders, walers: walerMetres, rails: 4, sheets, kg: kg + sheetKg } };

}

// --- the junction ------------------------------------------------------------------------------------

// A trench end joined to a manhole, as manholeShoring takes it: { name, dir (the way the trench leaves
// the pit, in the structure's frame), width (its cut), method, od (the pipe or duct bank's outside
// width), height (its outside height), invert, floor }. params and geom are the trench's
// (trench-design.js), end 'start' or 'end', siteDir the way it leaves on the site ([ east, north ]),
// heading the structure's.
export function trenchConnection( { name, params, geom, end, siteDir, heading } ) {

	const r = heading * Math.PI / 180;
	const [ e, n ] = siteDir;
	const invert = end === 'start' ? geom.levels.invertStart : geom.levels.invertEnd;
	return {
		name,
		dir: [ e * Math.cos( r ) - n * Math.sin( r ), e * Math.sin( r ) + n * Math.cos( r ) ],
		width: geom.width,
		method: params.method,
		od: outsideWidth( params ),
		height: outsideHeight( params ),
		invert,
		floor: invert - params.bedding,
		sheeting: params.sheeting,
	};

}

// Where a trench's shoring stops at a manhole it's joined to: { face, system, label, sides }, the
// `links` entry trenchShoring takes. face is how far from the structure's middle (the trench's end)
// along siteDir the pit's shoring's outside face is (pitReach). For a sloped or stepped pit (system
// null, sides 'sloped' or 'stepped') it's where the pit's side comes up to the trench's floor, `rise`
// over the pit's floor: its floor's edge, and the slope's run (or the benches') over that rise, so
// the trench's last box or bay doesn't stand out over the slope.
export function junctionFace( params, heading, siteDir, label, rise = 0 ) {

	const reach = pitReach( params, heading, siteDir );
	if ( isShoredPit( params ) ) return { face: reach, system: params.method, label };
	const up = Math.max( 0, rise );
	let run = slopeOf( params ) * up;
	if ( params.method === 'bench' ) {

		// The pit's benches as the excavation cuts them (excavation-design.js benchOf, runAt): equal
		// risers no taller than the bench height, each bench a riser and a half wide unless set.
		const { depth } = manholePit( params, 0 );
		const steps = Math.max( 1, Math.ceil( depth / ( params.benchHeight > 0 ? params.benchHeight : BENCH_HEIGHT ) - 1e-9 ) );
		const riser = depth / steps;
		const width = params.benchWidth > 0 ? params.benchWidth : BENCH_RATIO * riser;
		run = width * ( steps - 1 - Math.min( steps - 1, Math.floor( ( depth - up ) / riser + 1e-9 ) ) );

	}

	return { face: reach + run, system: null, label, sides: params.method === 'bench' ? 'stepped' : 'sloped' };

}

// --- helpers -----------------------------------------------------------------------------------------

function flag( id, level, text, source ) {

	return { id, level, text, source };

}

function sum( list, f ) {

	return list.reduce( ( total, x ) => total + f( x ), 0 );

}

function metres( value, digits = 2 ) {

	return `${ round( value, digits ) } m`;

}

function tonnes( kg ) {

	return kg >= 950 ? `${ round( kg / 1000, kg >= 9500 ? 0 : 1 ) } t` : `${ Math.max( 10, Math.round( kg / 10 ) * 10 ) } kg`;

}

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}
