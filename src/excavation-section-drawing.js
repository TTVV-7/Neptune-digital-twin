// The section through an excavation, worked out from its design (excavation-design.js) and the
// ground along the cut, and the figures the section view lists: everything it draws, in the cut's
// own frame, with no scene and no DOM. excavation-section.js draws it in the section card (SVG)
// and over the scene, and the tests check it against the design.
//
// The cut's frame: s along the cut from the middle of the pit, y up from the rim (the floor is at
// y = -depth). A cut across runs along u at v = at and is seen from the back (side 3) looking to
// the front: side 4 on the left, side 2 on the right. A cut along runs along v at u = at and is
// seen from the right (side 2) looking left: side 3 on the left, side 1 on the right. So s grows
// to the right either way, and what's beyond the cut is the side it's seen towards.
//
// The design surface is drawn sharp, as designed: a wall is a vertical line where the terrain,
// on its 0.5 m grid, eases it across two cells (excavation-design.js depthAt).
//
// A pit drawn by its points (geom.polygon) is cut the same two ways through the box round its top
// of the cut, at the box's middle to begin with: its sides in this frame are the box's (cutSides),
// cut all round by its one profile. Its surface is the design's depth sampled along the line
// (profileAlong, as the terrain digs it, so a vertical face is eased across the grid), and the line
// may cross the cut more than once (an L, a U): each crossing has its own top and floor.

import {
	ABOVE,
	DEFAULT_GROUNDWATER,
	FRICTION_ANGLE,
	KICKER,
	SLOPE_REACH,
	SPOIL_OTHER,
	SPOIL_TRENCH,
	SYSTEMS,
	WALER_DEPTH,
	depthAt,
	geometryAtStage,
	outlineText,
	pitFrame,
	pitToEnu,
	profileAlong,
	ratio,
	sideCompass,
	sideLabel,
} from './excavation-design.js';
import { insidePolygon, polygonBounds, polygonDistance } from './polygon.js';

const DEG = Math.PI / 180;
// The ground is drawn this far past the top of the cut (and past the end of any tiebacks).
const GROUND_PAST = 5;
// Members this close to the cut are in it; further away they're seen beyond it, dashed.
const NEAR = 0.5;
// Members as drawn in section, metres: a strut's pipe, a raker, a king post, a tieback's bond.
const STRUT = 0.45;
const RAKER = 0.3;
const POST = 0.3;
const BOND = 0.24;
// A tieback's tendon in its free length, cut (a strand bundle in its sheath: tool default).
const TENDON = 0.1;
// Soldier piles (HP310): the inner flange 0.15 m in from the outline, the outer 0.155 m out, and
// 75 mm lagging behind the inner flanges [GEC4] 5.4.2 Table 12, up to the soil's face.
const PILE_OUT = 0.155;
const LAGGING_IN = 0.13;
// A pile wall's capping beam: 0.1 m wider than the piles each side, 0.9 m deep (tool default).
const CAP_OVER = 0.1;
const CAP_DEPTH = 0.9;
// A trench system's panels, 120 mm (shoring-models.js PANEL), inside the outline.
const PANEL = 0.12;
// The side headings' tier above the ground, in lines: over the spoil (1), top and no-dig (2) and
// adjacent (3) dimensions, with room for the adjacent's figures.
const SIDE_TIER = 4.6;
// A tandem dump truck's load, loose m³ (earthworks.js TRUCK_LOAD), and the swell (terrain.js SWELL).
export const TRUCK_LOAD = 10;
export const SWELL = 1.25;

// --- the cut ---------------------------------------------------------------------------------------

// Which sides a cut shows in profile (left and right), which it's seen towards (far) and from
// (near), and where along the other way it can be (between the near and far top edges).
// middle: where the cut is "through the middle" (0, or a polygon's box's middle).
export function cutSides( geom, along ) {

	const [ front, right, back, left ] = geom.polygon ? boxSides( geom ) : geom.sides;
	const range = along ? [ - left.top, right.top ] : [ - back.top, front.top ];
	const middle = geom.polygon ? ( range[ 0 ] + range[ 1 ] ) / 2 : 0;
	if ( along ) return { left: back, right: front, far: left, near: right, range, middle };
	return { left, right, far: front, near: back, range, middle };

}

// A polygon pit's sides, as the cut sees them: the box round its top of the cut (every loop), each
// side cut by the pit's one profile, top the distance out to the box's edge, toe the run in from it.
function boxSides( geom ) {

	const box = topBox( geom );
	const side = ( n, top ) => ( { ...geom.profile, n, top, toe: top - geom.profile.run } );
	return [ side( 1, box.maxY ), side( 2, box.maxX ), side( 3, - box.minY ), side( 4, - box.minX ) ];

}

function topBox( geom ) {

	return polygonBounds( geom.topLoops?.length ? geom.topLoops.flat() : geom.top );

}

// Where to open a cut so a row of tiebacks or rakers on the sides in profile is in it, as they're
// spaced along the walls and may all miss the middle: the row nearest the middle, to 0.1 m, or the
// middle itself when one's there already or there are none.
export function memberCut( design, along ) {

	const { left, right, range, middle } = cutSides( design.geom, along );
	// A polygon has no members: through the middle of the box round it.
	if ( design.geom.polygon ) return middle;
	const ws = design.plan.members
		.filter( m => ( m.type === 'tieback' || m.type === 'raker' ) && ( m.side === left.n || m.side === right.n ) )
		.map( m => along ? m.a[ 0 ] : - m.a[ 2 ] );
	if ( ws.length === 0 || ws.some( w => Math.abs( w ) <= NEAR ) ) return 0;
	const w = ws.reduce( ( a, b ) => Math.abs( b ) < Math.abs( a ) ? b : a );
	return Math.min( range[ 1 ], Math.max( range[ 0 ], Math.round( w * 10 ) / 10 ) );

}

// The point [ u, v ] of the pit at s along a cut placed at `at`.
export function cutPoint( along, at, s ) {

	return along ? [ at, s ] : [ s, at ];

}

// How far along the cut the drawing reaches: past the top edges by GROUND_PAST, and past the end
// of the tiebacks and of the adjacent band on the sides in profile, with room for their labels.
export function sectionRange( design, along ) {

	const { geom, plan } = design;
	const { left, right } = cutSides( geom, along );
	if ( geom.polygon ) {

		// The adjacent band reaches the depth out from the toe, the run in from the top.
		const reach = Math.max( GROUND_PAST, geom.depth - geom.profile.run + 1.5 );
		return { from: - left.top - reach, to: right.top + reach };

	}

	const adjacent = side => Math.max( 0, side.toe ) + geom.depth - side.top;
	const reach = side => Math.max( GROUND_PAST, ( plan.anchors[ side.n ]?.reach ?? 0 ) + 1.5, adjacent( side ) + 1.5 );
	return { from: - left.top - reach( left ), to: right.top + reach( right ) };

}

// What a pit covers on plan, in its own frame: the box round its top of the cut ({ u0, u1, v0, v1 }),
// and the box its sections reach (past the top by the ground, the tiebacks and the adjacent band, as
// sectionRange), for a section along any line through the site (site-section.js).
export function pitExtent( design ) {

	const { geom } = design;
	const [ across, along ] = [ cutSides( geom, false ), cutSides( geom, true ) ];
	const [ u, v ] = [ sectionRange( design, false ), sectionRange( design, true ) ];
	return {
		top: { u0: - across.left.top, u1: across.right.top, v0: - along.left.top, v1: along.right.top },
		reach: { u0: u.from, u1: u.to, v0: v.from, v1: v.to },
	};

}

// --- the design surface along the cut --------------------------------------------------------------

// A side's profile, sharp, at e (its distance inside the top edge): the depth it allows, Infinity
// for no limit (a vertical side), or null where it isn't cut.
function profileValue( side, e ) {

	if ( side.profile === 'slope' ) return e < - SLOPE_REACH ? null : e / side.slope;
	if ( e < 0 ) return null;
	if ( side.profile === 'vertical' ) return Infinity;
	if ( side.profile === 'bench' ) return side.rise * benchCount( side, e );
	return side.bermTop + e / side.bermSlope;

}

// How many risers down a bench profile is at e: the top one at the edge, one more every bench.
function benchCount( side, e ) {

	return Math.min( side.steps, Math.floor( e / side.benchWidth + 1e-9 ) + 1 );

}

// Where a side's profile has a corner or a step, as distances inside its top edge.
function profileBreaks( side ) {

	if ( side.profile === 'slope' ) return [ - SLOPE_REACH ];
	if ( side.profile === 'bench' ) return Array.from( { length: side.steps }, ( _, k ) => k * side.benchWidth );
	return [ 0 ];

}

// A side's profile over a stretch of the cut where e = e0 + de s, as [ a, k ] for a + k s, or
// Infinity, or null, from the middle m of the stretch.
function profilePiece( side, e0, de, m ) {

	const value = profileValue( side, e0 + de * m );
	if ( value === null || value === Infinity ) return value;
	if ( side.profile === 'slope' ) return [ e0 / side.slope, de / side.slope ];
	if ( side.profile === 'berm' ) return [ side.bermTop + e0 / side.bermSlope, de / side.bermSlope ];
	return [ value, 0 ];

}

// The design's depth below the rim along a cut, exactly: [ { s0, s1, d0, d1 } ] pieces, linear in
// each, where it's cut (negative above the rim, where a slope climbs past its top edge onto
// higher ground). The two sides in profile vary along the cut; the other two give a limit there,
// as the cap (the depth dug so far) does.
export function depthLine( geom, { along = false, at = 0, cap = geom.depth, from, to } ) {

	const varying = [];
	let limit = cap;
	for ( const side of geom.sides ) {

		// A cut across meets the right and left sides (u sides); one along, the front and back.
		if ( ( side.axis === 1 ) !== along ) {

			varying.push( { side, e0: side.top, de: - side.sign } );
			continue;

		}

		const value = profileValue( side, side.top - side.sign * at );
		if ( value === null ) return [];
		limit = Math.min( limit, value );

	}

	const breaks = new Set( [ from, to ] );
	for ( const { side, e0, de } of varying ) {

		for ( const e of profileBreaks( side ) ) {

			const s = ( e - e0 ) / de;
			if ( s > from && s < to ) breaks.add( s );

		}

	}

	const xs = [ ...breaks ].sort( ( a, b ) => a - b );
	const pieces = [];
	for ( let i = 0; i < xs.length - 1; i ++ ) {

		const [ a, b ] = [ xs[ i ], xs[ i + 1 ] ];
		if ( b - a < 1e-9 ) continue;
		const lines = [ [ limit, 0 ] ];
		let cut = true;
		for ( const { side, e0, de } of varying ) {

			const piece = profilePiece( side, e0, de, ( a + b ) / 2 );
			if ( piece === null ) cut = false;
			else if ( piece !== Infinity ) lines.push( piece );

		}

		if ( ! cut ) continue;
		// The shallowest of the lines, which may change where two of them cross.
		const at = [ a, b ];
		for ( let j = 0; j < lines.length; j ++ ) {

			for ( let k = j + 1; k < lines.length; k ++ ) {

				const [ [ a1, k1 ], [ a2, k2 ] ] = [ lines[ j ], lines[ k ] ];
				if ( k1 === k2 ) continue;
				const s = ( a2 - a1 ) / ( k1 - k2 );
				if ( s > a + 1e-9 && s < b - 1e-9 ) at.push( s );

			}

		}

		at.sort( ( p, q ) => p - q );
		for ( let j = 0; j < at.length - 1; j ++ ) {

			const [ p, q ] = [ at[ j ], at[ j + 1 ] ];
			if ( q - p < 1e-9 ) continue;
			const m = ( p + q ) / 2;
			const [ a0, k0 ] = lines.reduce( ( best, line ) => line[ 0 ] + line[ 1 ] * m < best[ 0 ] + best[ 1 ] * m ? line : best );
			pieces.push( { s0: p, s1: q, d0: a0 + k0 * p, d1: a0 + k0 * q } );

		}

	}

	return mergePieces( pieces );

}

// Neighbouring pieces on one straight line, as one.
function mergePieces( pieces ) {

	const out = [];
	for ( const piece of pieces ) {

		const last = out[ out.length - 1 ];
		const slope = p => ( p.d1 - p.d0 ) / ( p.s1 - p.s0 );
		if ( last && Math.abs( last.s1 - piece.s0 ) < 1e-9 && Math.abs( last.d1 - piece.d0 ) < 1e-9 && Math.abs( slope( last ) - slope( piece ) ) < 1e-9 ) {

			last.s1 = piece.s1;
			last.d1 = piece.d1;

		} else out.push( { ...piece } );

	}

	return out;

}

// The ground along the cut, every `step` metres from `from` to `to`: [ [ s, y ] ], y up from the
// rim. groundAt( s ) gives it, or null where it doesn't know (level with the rim, then).
export function groundLine( groundAt, from, to, step ) {

	const n = Math.max( 1, Math.ceil( ( to - from ) / step - 1e-9 ) );
	return Array.from( { length: n + 1 }, ( _, i ) => {

		const s = i === n ? to : from + i * ( to - from ) / n;
		const y = groundAt( s );
		return [ s, Number.isFinite( y ) ? y : 0 ];

	} );

}

// The surface along the cut: the ground, or the design where it's lower. [ [ s, y ] ], with a
// point twice at the same s where it steps (a wall).
export function surfaceLine( pieces, ground ) {

	const events = new Set( ground.map( ( [ s ] ) => s ) );
	const lo = ground[ 0 ][ 0 ];
	const hi = ground[ ground.length - 1 ][ 0 ];
	for ( const { s0, s1 } of pieces ) for ( const s of [ s0, s1 ] ) if ( s > lo && s < hi ) events.add( s );
	const xs = [ ...events ].sort( ( a, b ) => a - b );
	const out = [];
	const push = ( s, y ) => {

		const last = out[ out.length - 1 ];
		if ( ! last || Math.abs( last[ 0 ] - s ) > 1e-9 || Math.abs( last[ 1 ] - y ) > 1e-9 ) out.push( [ s, y ] );

	};

	const groundY = lineReader( ground );
	let p = 0;
	for ( let i = 0; i < xs.length - 1; i ++ ) {

		const [ a, b ] = [ xs[ i ], xs[ i + 1 ] ];
		if ( b - a < 1e-12 ) continue;
		const m = ( a + b ) / 2;
		while ( p < pieces.length && pieces[ p ].s1 <= m ) p ++;
		const piece = pieces[ p ] && pieces[ p ].s0 <= m ? pieces[ p ] : null;
		const [ ga, gb ] = [ groundY( a ), groundY( b ) ];
		if ( ! piece ) {

			push( a, ga );
			push( b, gb );
			continue;

		}

		const depth = s => piece.d0 + ( piece.d1 - piece.d0 ) * ( s - piece.s0 ) / ( piece.s1 - piece.s0 );
		const [ ya, yb ] = [ - depth( a ), - depth( b ) ];
		push( a, Math.min( ga, ya ) );
		const [ ha, hb ] = [ ga - ya, gb - yb ];
		if ( ha * hb < 0 ) {

			const t = ha / ( ha - hb );
			push( a + t * ( b - a ), ga + t * ( gb - ga ) );

		}

		push( b, Math.min( gb, yb ) );

	}

	return out;

}

// y at s on a polyline sorted by s (no steps), read in order or not.
function lineReader( points ) {

	return s => {

		let lo = 0;
		let hi = points.length - 1;
		if ( s <= points[ 0 ][ 0 ] ) return points[ 0 ][ 1 ];
		if ( s >= points[ hi ][ 0 ] ) return points[ hi ][ 1 ];
		while ( hi - lo > 1 ) {

			const mid = ( lo + hi ) >> 1;
			if ( points[ mid ][ 0 ] <= s ) lo = mid;
			else hi = mid;

		}

		const [ [ s0, y0 ], [ s1, y1 ] ] = [ points[ lo ], points[ hi ] ];
		return s1 - s0 < 1e-12 ? y1 : y0 + ( y1 - y0 ) * ( s - s0 ) / ( s1 - s0 );

	};

}

// --- the drawing -----------------------------------------------------------------------------------

// Everything the section view draws for a design (planExcavation) cut across (along: false) or
// along, at `at`: { along, at, from, to, top, bottom, stage, fills, lines, dims, labels, sides }.
//   fills  [ { kind, points, beyond } ]: soil, cut (what's dug), todo (still to dig at this stage),
//          steel, concrete, timber, panel, member, kicker; beyond: seen past the cut (dashed)
//   lines  [ { kind, points, dashed } ]: ground (as it was), surface, final, groundwater, wedge,
//          free (a tieback's free length), level (a waler seen beyond)
//   dims   [ { id, kind: 'h' | 'v', from, to, at, base, text, value } ]: a dimension from `from` to
//          `to` along s ('h', its line at y = at) or y ('v', at s = at); base: where its extension
//          lines start (the measured points' other coordinate)
//   labels [ { id, s, y, text, align, kind, value } ]
// groundAt( s ): the ground along the cut, metres up from the rim (null if unknown); heading: the
// pit's, for the sides' compass points; unit: about one line of text, in metres at the scale it's
// drawn (dimensions above the ground stack this far apart).
export function sectionDrawing( design, { along = false, at = 0, groundAt = () => 0, heading = 0, unit = 1.2 } = {} ) {

	const { geom, plan, stage, stages, params, quantities } = design;
	if ( geom.polygon ) return polygonSection( design, { along, at, groundAt, heading, unit } );
	const D = geom.depth;
	// The walers' depth from the wall's face (a plan worked out before they had sizes: a W360); cut,
	// they're drawn that wide and a W360's flange high.
	const WALER = plan.waler?.depth ?? WALER_DEPTH;
	const finished = stage.index === stages.length - 1;
	const { left, right, far } = cutSides( geom, along );
	const { from, to } = sectionRange( design, along );
	const ground = groundLine( groundAt, from, to, Math.max( 0.25, ( to - from ) / 600 ) );
	const finalPieces = depthLine( geom, { along, at, from, to } );
	const stagePieces = finished ? finalPieces : depthLine( geometryAtStage( geom, plan, stage ), { along, at, cap: stage.dig, from, to } );
	const surface = surfaceLine( stagePieces, ground );
	const final = finished ? surface : surfaceLine( finalPieces, ground );
	const groundTop = Math.max( 0, ...ground.map( ( [ , y ] ) => y ) );

	const fills = [];
	const lines = [];
	const dims = [];
	const labels = [];
	const drawing = { along, at, from, to, top: 0, bottom: 0, stage: finished ? null : { index: stage.index, count: stages.length, label: stage.label, dig: stage.dig }, fills, lines, dims, labels, sides: { left: left.n, right: right.n, far: far.n } };
	const rect = ( s0, s1, y0, y1 ) => [ [ s0, y0 ], [ s1, y0 ], [ s1, y1 ], [ s0, y1 ] ];
	const band = ( [ s0, y0 ], [ s1, y1 ], width ) => {

		const len = Math.hypot( s1 - s0, y1 - y0 ) || 1;
		const [ ns, ny ] = [ - ( y1 - y0 ) / len * width / 2, ( s1 - s0 ) / len * width / 2 ];
		return [ [ s0 + ns, y0 + ny ], [ s1 + ns, y1 + ny ], [ s1 - ns, y1 - ny ], [ s0 - ns, y0 - ny ] ];

	};

	// How deep the drawing goes: below the toes, king posts and tiebacks.
	let deepest = D + 1;
	if ( plan.walls.length ) deepest = Math.max( deepest, D + plan.toe );
	for ( const m of plan.members ) for ( const p of [ m.a, m.b ] ) if ( p ) deepest = Math.max( deepest, - p[ 1 ] );
	const bottom = - deepest - 1.5;

	// What's dug, the ground still standing, and at a stage what's still to dig.
	fills.push( { kind: 'cut', points: [ ...ground, ...[ ...surface ].reverse() ] } );
	const beyond = [];
	const inPlane = [];

	// --- members, in the cut or seen beyond it -----------------------------------------------

	const toCut = ( [ x, y, z ] ) => along ? [ - z, x, y ] : [ x, - z, y ];
	const beyondSign = along ? - 1 : 1;
	const where = ( w, near = NEAR ) => Math.abs( w - at ) <= near ? 'in' : beyondSign * ( w - at ) > 0 ? 'beyond' : 'near';
	const profileSide = n => n === left.n || n === right.n;
	const installed = m => m.level === null || m.level === undefined || m.level < stage.installed;
	const drawn = new Set();
	const once = key => drawn.has( key ) ? false : ( drawn.add( key ), true );
	const place = ( state, fill ) => {

		if ( state === 'in' ) inPlane.push( fill );
		else if ( state === 'beyond' ) beyond.push( { ...fill, beyond: true } );

	};

	for ( const m of plan.members ) {

		if ( ! installed( m ) || ! stage.walls ) continue;
		const [ sa, wa, ya ] = toCut( m.a );
		const [ sb, wb, yb ] = m.b ? toCut( m.b ) : [ sa, wa, ya ];
		const parallel = Math.abs( wa - wb ) < 1e-6;
		const across = Math.abs( sa - sb ) < 1e-6 && Math.abs( ya - yb ) < 1e-6;
		const spans = Math.min( wa, wb ) - NEAR <= at && at <= Math.max( wa, wb ) + NEAR;
		if ( m.type === 'waler' ) {

			if ( profileSide( m.side ) && spans ) inPlane.push( { kind: 'member', points: rect( sa - WALER / 2, sa + WALER / 2, ya - WALER_DEPTH / 2, ya + WALER_DEPTH / 2 ), member: 'waler', level: m.level, cut: true } );
			else if ( m.side === far.n && once( `far-waler-${ m.level }` ) ) lines.push( { kind: 'level', points: [ [ sa, ya ], [ sb, yb ] ], dashed: true } );

		} else if ( m.type === 'strut' ) {

			if ( parallel ) {

				const state = where( wa );
				if ( once( `strut-${ m.level }-${ state }` ) ) place( state, { kind: 'member', points: band( [ sa, ya ], [ sb, yb ], STRUT ), member: 'strut', level: m.level } );

			} else if ( across && spans ) inPlane.push( { kind: 'member', points: rect( sa - STRUT / 2, sa + STRUT / 2, ya - STRUT / 2, ya + STRUT / 2 ), member: 'strut', level: m.level, cut: true } );

		} else if ( m.type === 'kingpost' ) {

			const state = where( wa );
			if ( once( `post-${ sa.toFixed( 2 ) }-${ state }` ) ) place( state, { kind: 'member', points: rect( sa - POST / 2, sa + POST / 2, ya, yb ), member: 'kingpost' } );

		} else if ( m.type === 'raker' ) {

			if ( parallel && profileSide( m.side ) ) {

				const state = where( wa );
				if ( once( `raker-${ m.side }-${ m.level }-${ state }` ) ) place( state, { kind: 'member', points: band( [ sa, ya ], [ sb, yb ], RAKER ), member: 'raker', level: m.level, side: m.side } );

			} else if ( ! parallel && Math.min( wa, wb ) <= at && at <= Math.max( wa, wb ) ) {

				const t = ( at - wa ) / ( wb - wa );
				const [ s, y ] = [ sa + t * ( sb - sa ), ya + t * ( yb - ya ) ];
				inPlane.push( { kind: 'member', points: rect( s - RAKER / 2, s + RAKER / 2, y - RAKER / 2, y + RAKER / 2 ), member: 'raker', level: m.level, cut: true } );

			}

		} else if ( m.type === 'kicker' ) {

			// A kicker is as long as KICKER.along along its wall and KICKER.across out from it.
			const [ halfS, halfW ] = profileSide( m.side ) ? [ KICKER.across / 2, KICKER.along / 2 ] : [ KICKER.along / 2, KICKER.across / 2 ];
			const state = where( wa, halfW );
			if ( once( `kicker-${ m.side }-${ m.level }-${ sa.toFixed( 2 ) }-${ state }` ) ) place( state, { kind: 'kicker', points: rect( sa - halfS, sa + halfS, ya, ya + KICKER.height ), member: 'kicker', side: m.side } );

		} else if ( m.type === 'tieback' && profileSide( m.side ) && parallel ) {

			const state = where( wa );
			if ( state === 'near' || ! once( `tieback-${ m.side }-${ m.level }-${ state }` ) ) continue;
			const [ sf, , yf ] = toCut( m.bondStart );
			lines.push( { kind: 'free', points: [ [ sa, ya ], [ sf, yf ] ], dashed: state !== 'in' } );
			place( state, { kind: 'member', points: band( [ sf, yf ], [ sb, yb ], BOND ), member: 'bond', level: m.level, side: m.side } );

		}

	}

	// --- walls ------------------------------------------------------------------------------

	const walls = [];
	const stuck = [];
	const wallOf = ( side, dir ) => {

		const outline = dir * side.top;
		if ( side.method === 'wall' && stage.walls ) {

			const system = SYSTEMS[ side.system ];
			const toe = - D - plan.toe;
			const top = system.stickUp;
			stuck.push( top );
			const inner = outline - dir * system.inner;
			if ( side.system === 'soldier-piles' ) {

				// Piles every 2.4 m, seen past the lagging the cut goes through.
				beyond.push( { kind: 'steel', points: rect( outline - dir * system.inner, outline + dir * PILE_OUT, toe, top ), beyond: true } );
				walls.push( { kind: 'timber', points: rect( outline - dir * LAGGING_IN, outline + dir * system.back, - stage.dig, 0 ) } );

			} else if ( side.system === 'sheet-piles' ) {

				walls.push( { kind: 'steel', points: rect( inner, outline + dir * system.back, toe, top ) } );

			} else {

				const back = outline + dir * system.back;
				walls.push( { kind: 'concrete', points: rect( inner, back, toe, top - CAP_DEPTH ) } );
				walls.push( { kind: 'concrete', points: rect( inner - dir * CAP_OVER, back + dir * CAP_OVER, top - CAP_DEPTH, top ), cap: true } );

			}

			return { side, dir, outline, inner, face: inner - dir * WALER, toe, top, system };

		}

		if ( side.method === 'trench' && lined( geom, side ) && stage.walls ) {

			walls.push( { kind: 'panel', points: rect( outline - dir * PANEL, outline, - stage.dig, ABOVE ) } );
			stuck.push( ABOVE );

		}

		return null;

	};

	const wallLeft = wallOf( left, - 1 );
	const wallRight = wallOf( right, 1 );

	// The far side's wall, seen beyond the pit, with its levels.
	if ( far.method === 'wall' && stage.walls ) {

		const [ a, b ] = along ? [ geom.sides[ 2 ], geom.sides[ 0 ] ] : [ geom.sides[ 3 ], geom.sides[ 1 ] ];
		const kind = far.system === 'sheet-piles' || far.system === 'soldier-piles' ? 'steel' : 'concrete';
		beyond.push( { kind, points: rect( - a.top, b.top, - stage.dig, SYSTEMS[ far.system ].stickUp ), beyond: true, far: true } );

	} else if ( far.method === 'trench' && lined( geom, far ) && stage.walls ) {

		const [ a, b ] = along ? [ geom.sides[ 2 ], geom.sides[ 0 ] ] : [ geom.sides[ 3 ], geom.sides[ 1 ] ];
		beyond.push( { kind: 'panel', points: rect( - a.top, b.top, - stage.dig, ABOVE ), beyond: true, far: true } );

	}

	fills.push( ...beyond );
	fills.push( { kind: 'soil', points: [ ...surface, [ to, bottom ], [ from, bottom ] ] } );
	if ( ! finished ) fills.push( { kind: 'todo', points: [ ...surface, ...[ ...final ].reverse() ] } );
	fills.push( ...walls, ...inPlane );

	lines.unshift( { kind: 'ground', points: ground, dashed: true } );
	lines.push( { kind: 'surface', points: surface } );
	if ( ! finished ) lines.push( { kind: 'final', points: final, dashed: true } );

	// --- dimensions and labels ---------------------------------------------------------------

	const metres = value => `${ value.toFixed( value < 10 ? 2 : 1 ) } m`;
	const dim = ( id, kind, a, b, place, base, text, value ) => dims.push( { id, kind, from: a, to: b, at: place, base, text, value } );
	const label = ( id, s, y, text, align = 'middle', kind = 'note', value ) => text !== '' && labels.push( { id, s, y, text, align, kind, value } );
	const tier = n => groundTop + Math.max( 0, ...stuck ) + n * unit;

	// The floor along the cut, where the finished pit is at full depth.
	const floor = finalPieces.filter( p => Math.abs( p.d0 - D ) < 1e-6 && Math.abs( p.d1 - D ) < 1e-6 );
	const floorFrom = floor.length ? floor[ 0 ].s0 : null;
	const floorTo = floor.length ? floor[ floor.length - 1 ].s1 : null;
	const middle = floorFrom !== null ? ( floorFrom + floorTo ) / 2 : ( right.top - left.top ) / 2;

	// The depth inside the right wall or toe, clear of struts and king posts in the middle.
	const deep = wallRight ? wallRight.face - 2.2 * unit : floorTo !== null ? floorTo - 1.2 * unit : middle;
	dim( 'depth', 'v', 0, - D, deep, deep, `${ metres( D ) } deep`, D );
	if ( ! finished && stage.dig < D - 1e-6 ) dim( 'dug', 'v', 0, - stage.dig, deep - 1.6 * unit, deep, `dug ${ metres( stage.dig ) }`, stage.dig );
	dim( 'top', 'h', - left.top, right.top, tier( 2 ), [ groundAtS( ground, - left.top ), groundAtS( ground, right.top ) ], `top ${ metres( left.top + right.top ) }`, left.top + right.top );
	// Below the floor, where the level chain's figures in the pit don't reach (the toe is measured
	// behind the wall).
	if ( floorFrom !== null && floorTo - floorFrom > 0.5 ) dim( 'floor', 'h', floorFrom, floorTo, - D - 0.7 * unit, [ - D, - D ], `floor ${ metres( floorTo - floorFrom ) }`, floorTo - floorFrom );

	const setback = quantities.trench ? SPOIL_TRENCH : SPOIL_OTHER;
	for ( const [ side, dir ] of [ [ left, - 1 ], [ right, 1 ] ] ) {

		const { n } = side;
		const edge = dir * side.top;
		const end = dir > 0 ? 'end' : 'start';
		const what = sideMethodText( side );
		const piles = side.method === 'wall' ? plan.pileLength[ side.system ] : undefined;
		label( `side-${ n }`, dir > 0 ? to : from, tier( SIDE_TIER ), `${ sideLabel( heading, n ) } · ${ what }${ piles ? `, ${ piles.toFixed( 1 ) } m ${ side.system === 'sheet-piles' ? 'sheets' : 'piles' }` : '' }`, end, 'side', piles );
		dim( `spoil-${ n }`, 'h', edge, edge + dir * setback, tier( 1 ), [ groundAtS( ground, edge ), groundAtS( ground, edge + dir * setback ) ], `spoil ≥ ${ setback.toFixed( 1 ) } m`, setback );
		// WorkSafeBC's "adjacent": the depth out from a vertical line through the toe [P20] 20.1.
		// Shown where it reaches past the top edge: inside the cut nothing can stand.
		const toeLine = dir * Math.max( 0, side.toe );
		if ( Math.max( 0, side.toe ) + D > side.top + 0.05 ) dim( `adjacent-${ n }`, 'h', toeLine, toeLine + dir * D, tier( 3 ), [ 0, 0 ], `adjacent ${ metres( D ) }`, D );

		if ( side.profile === 'slope' && side.method !== 'wall' ) {

			const [ s0, s1 ] = [ dir * side.toe, edge ];
			label( `slope-${ n }`, ( s0 + s1 ) / 2 - dir * 0.6 * unit, - D / 2, ratio( side.slope ), dir > 0 ? 'end' : 'start', 'slope', side.slope );

		} else if ( side.profile === 'bench' ) {

			dim( `riser-${ n }`, 'v', 0, - side.rise, edge + dir * 1.4 * unit, edge, metres( side.rise ), side.rise );
			dim( `bench-${ n }`, 'h', edge, edge - dir * side.benchWidth, - side.rise + 0.6 * unit, [ - side.rise, - side.rise ], metres( side.benchWidth ), side.benchWidth );
			label( `steps-${ n }`, edge - dir * ( side.steps - 1 ) * side.benchWidth / 2, - D - 0.9 * unit, `${ side.steps } steps of ${ metres( side.rise ) } × ${ metres( side.benchWidth ) }`, 'middle', 'note', side.steps );

		}

	}

	// Walls: their levels (once, on the left wall if both are walls), the toe and the pile length.
	const shown = [ wallLeft, wallRight ].filter( Boolean );
	shown.forEach( ( wall, i ) => {

		const { side, dir, inner, face, toe, outline, system } = wall;
		const { n } = side;
		const chain = face - dir * 2.2 * unit;
		// The toe behind the wall, below the floor, where nothing else is drawn.
		const back = outline + dir * Math.max( system.back, PILE_OUT );
		if ( i === 0 ) dim( 'toe', 'v', - D, toe, back + dir * 3 * unit, back, `toe ${ metres( plan.toe ) }`, plan.toe );
		plan.levels.forEach( ( z, k ) => label( `level-${ n }-${ k + 1 }`, face - dir * 0.15, - z, `L${ k + 1 }`, dir > 0 ? 'end' : 'start', 'level', z ) );
		if ( i === 0 && plan.levels.length ) {

			const stops = [ 0, ...plan.levels, D ];
			for ( let k = 0; k < stops.length - 1; k ++ ) {

				const id = k === 0 ? 'level-1' : k === stops.length - 2 ? 'level-floor' : `level-${ k + 1 }`;
				dim( id, 'v', - stops[ k ], - stops[ k + 1 ], chain, inner, ( stops[ k + 1 ] - stops[ k ] ).toFixed( 2 ), stops[ k + 1 ] - stops[ k ] );

			}

		}

		const anchors = plan.anchors[ n ];
		if ( anchors ) {

			const edge = dir * side.top;
			dim( `reach-${ n }`, 'h', edge, edge + dir * anchors.reach, tier( 2 ), [ 0, 0 ], `no-dig ${ metres( anchors.reach ) }`, anchors.reach );
			anchors.rows.forEach( ( row, k ) => {

				const theta = row.angle * DEG;
				const head = [ face, - row.z ];
				const tendon = l => [ head[ 0 ] + dir * l * Math.cos( theta ), head[ 1 ] - l * Math.sin( theta ) ];
				const [ fs, fy ] = tendon( row.free * 0.3 );
				const [ bs, by ] = tendon( row.free + row.bond / 2 );
				// The top row in full, the others' free lengths (the bond is the same).
				label( `free-${ n }-${ k + 1 }`, fs, fy + 0.55 * unit, k === 0 ? `free ${ metres( row.free ) }` : row.free.toFixed( 2 ), dir > 0 ? 'start' : 'end', 'anchor', row.free );
				// Under the bond, clear of the cover dimension above its middle.
				label( `bond-${ n }-${ k + 1 }`, bs, by - 0.65 * unit, k === 0 ? `bond ${ metres( row.bond ) }` : '', 'middle', 'anchor', row.bond );
				label( `angle-${ n }-${ k + 1 }`, head[ 0 ] + dir * 0.9 * unit, head[ 1 ] - 0.75 * unit, k === 0 ? `${ row.angle }°` : '', dir > 0 ? 'start' : 'end', 'anchor', row.angle );
				if ( k === 0 ) dim( `cover-${ n }`, 'v', groundAtS( ground, bs ), - row.bondCentre, bs, bs, `${ row.bondCentre.toFixed( 2 ) } cover`, row.bondCentre );

			} );
			// The active wedge rises from the foot of the wall at 45 + phi/2 [GEC4] 5.3.2.
			const rise = Math.tan( ( 45 + FRICTION_ANGLE / 2 ) * DEG );
			lines.push( { kind: 'wedge', points: [ [ inner, - D ], [ inner + dir * D / rise, 0 ] ], dashed: true } );

		}

		const rakers = plan.rakers[ n ];
		if ( rakers ) {

			// Below the floor's own dimension, clear of the levels and the depth in the pit.
			dim( `rakers-${ n }`, 'h', wall.outline, wall.outline - dir * rakers.reach, - D - 1.7 * unit, [ - D, - D ], `rakers + kickers ${ metres( rakers.reach ) }`, rakers.reach );
			label( `raker-${ n }`, face - dir * rakers.rows[ 0 ].reach / 2, - ( D + rakers.rows[ 0 ].z ) / 2 + 0.5 * unit, `rakers ${ rakers.rows[ 0 ].angle }°`, dir > 0 ? 'end' : 'start', 'note', rakers.rows[ 0 ].angle );

		}

	} );

	// Groundwater, as assumed (the groundwater param).
	if ( params.groundwater < - bottom ) {

		lines.push( { kind: 'groundwater', points: [ [ from, - params.groundwater ], [ to, - params.groundwater ] ], dashed: true } );
		label( 'groundwater', from + 0.3 * unit, - params.groundwater + 0.45 * unit, `▽ ${ metres( params.groundwater ) }${ params.groundwater === DEFAULT_GROUNDWATER ? ' (assumed)' : '' }`, 'start', 'water', params.groundwater );

	}

	if ( drawing.stage ) label( 'stage', from + 0.3 * unit, tier( SIDE_TIER + 1 ), `Stage ${ stage.index + 1 } of ${ stages.length }: ${ stage.label }`, 'start', 'stage' );
	drawing.top = tier( SIDE_TIER + ( drawing.stage ? 1.6 : 0.6 ) );
	drawing.bottom = bottom;
	return drawing;

}

// --- a pit drawn by its points ---------------------------------------------------------------------

// The section through a pit drawn by its points (sectionDrawing's, which hands it over): the box
// round its top's sides in profile (cutSides), the design's surface sampled along the line, and a
// top and a floor for each stretch where the line crosses the cut (an L's corner, a U's two arms);
// with no floor (the sides meet above it) the stretch is a V. Shored, or cut edge by edge, where the
// line crosses a wall or a trench system's edge it's drawn there as a rectangle's side is (wallOf),
// cut on the slant: its thicknesses along the line are the edge's over the cosine of the angle
// between the line and the edge's square. A line within 20° of running along an edge shows its face
// only, with a note.
function polygonSection( design, { along, at, groundAt, heading, unit } ) {

	const { geom, plan, stage, stages, params, quantities } = design;
	const D = geom.depth;
	const WALER = plan.waler?.depth ?? WALER_DEPTH;
	const { run } = geom.profile;
	const finished = stage.index === stages.length - 1;
	const { left, right, far } = cutSides( geom, along );
	const { from, to } = sectionRange( design, along );
	const step = Math.min( 0.25, Math.max( 0.02, ( to - from ) / 1000 ) );
	// Where the line is inside the top of the cut, and inside the floor (the run in from the top).
	const tops = polygonSpans( geom, along, at, 0, from, to, step );
	const floors = geom.floor ? polygonSpans( geom, along, at, run, from, to, step ) : [];
	const ends = [ ...tops.flat(), ...floors.flat() ];
	const ground = groundLine( groundAt, from, to, Math.max( 0.25, ( to - from ) / 600 ) );
	const finalPieces = polygonPieces( geom, { along, at, cap: D, step, extra: ends } );
	const stagePieces = finished ? finalPieces : polygonPieces( geom, { along, at, cap: stage.dig, step, extra: ends } );
	const surface = surfaceLine( stagePieces, ground );
	const final = finished ? surface : surfaceLine( finalPieces, ground );
	const groundTop = Math.max( 0, ...ground.map( ( [ , y ] ) => y ) );
	const crossings = geom.edges ? edgeCrossings( design, along, at, from, to ) : [];
	let deepest = D;
	if ( crossings.some( c => c.edge.method === 'wall' ) ) deepest = D + plan.toe;
	const bottom = - deepest - 2.5;

	const fills = [
		{ kind: 'cut', points: [ ...ground, ...[ ...surface ].reverse() ] },
		{ kind: 'soil', points: [ ...surface, [ to, bottom ], [ from, bottom ] ] },
	];
	if ( ! finished ) fills.push( { kind: 'todo', points: [ ...surface, ...[ ...final ].reverse() ] } );
	const lines = [ { kind: 'ground', points: ground, dashed: true }, { kind: 'surface', points: surface } ];
	if ( ! finished ) lines.push( { kind: 'final', points: final, dashed: true } );
	const dims = [];
	const labels = [];
	const drawing = { along, at, from, to, top: 0, bottom, stage: finished ? null : { index: stage.index, count: stages.length, label: stage.label, dig: stage.dig }, fills, lines, dims, labels, sides: { left: left.n, right: right.n, far: far.n } };

	const metres = value => `${ value.toFixed( value < 10 ? 2 : 1 ) } m`;
	const dim = ( id, kind, a, b, place, base, text, value ) => dims.push( { id, kind, from: a, to: b, at: place, base, text, value } );
	const label = ( id, s, y, text, align = 'middle', kind = 'note', value ) => text !== '' && labels.push( { id, s, y, text, align, kind, value } );
	const tier = n => groundTop + n * unit;
	const numbered = ( name, k ) => k === 0 ? name : `${ name }-${ k + 1 }`;
	const depthOf = pieceReader( finalPieces );

	// How deep: at the widest floor the line crosses, inside its right end; with none, as deep as
	// the line goes, where it's deepest (a V's bottom).
	const widest = floors.reduce( ( best, f ) => ! best || f[ 1 ] - f[ 0 ] > best[ 1 ] - best[ 0 ] ? f : best, null );
	if ( widest ) {

		const place = widest[ 1 ] - widest[ 0 ] > 2.4 * unit ? widest[ 1 ] - 1.2 * unit : ( widest[ 0 ] + widest[ 1 ] ) / 2;
		dim( 'depth', 'v', 0, - D, place, place, `${ metres( D ) } deep`, D );

	} else {

		let deepest = null;
		for ( const p of finalPieces ) for ( const [ s, d ] of [ [ p.s0, p.d0 ], [ p.s1, p.d1 ] ] ) if ( d > 0 && ( ! deepest || d > deepest[ 1 ] ) ) deepest = [ s, d ];
		if ( deepest ) dim( 'depth', 'v', 0, - deepest[ 1 ], deepest[ 0 ], deepest[ 0 ], `${ metres( deepest[ 1 ] ) } deep`, deepest[ 1 ] );

	}

	const deep = dims.find( d => d.id === 'depth' );
	if ( deep && ! finished && stage.dig < D - 1e-6 ) dim( 'dug', 'v', 0, - stage.dig, deep.at - 1.6 * unit, deep.at, `dug ${ metres( stage.dig ) }`, stage.dig );

	// Walls and trench systems where the line crosses their edges, with the walers in them, and the
	// toe and pile length once.
	const rect = ( s0, s1, y0, y1 ) => [ [ Math.min( s0, s1 ), y0 ], [ Math.max( s0, s1 ), y0 ], [ Math.max( s0, s1 ), y1 ], [ Math.min( s0, s1 ), y1 ] ];
	let toeShown = false;
	crossings.forEach( ( { edge, s, dir, slant }, k ) => {

		if ( ! stage.walls ) return;
		const name = `E${ edge.n }`;
		if ( slant === null ) {

			// Along the edge: its face only.
			label( `along-${ edge.n }`, s, 0.6 * unit, `${ name } runs along the cut: its face shown only`, 'middle', 'note' );
			lines.push( { kind: 'level', points: [ [ s, 0 ], [ s, - stage.dig ] ], dashed: true } );
			return;

		}

		const k2 = 1 / slant;
		if ( edge.method === 'trench' ) {

			const lined = edge.system === 'slide-rail' ? plan.slideRail?.edges.some( e => e.n === edge.n ) : plan.boxes.some( b => b.edges.includes( edge.n ) );
			if ( lined ) fills.push( { kind: 'panel', points: rect( s - dir * PANEL * k2, s, - stage.dig, ABOVE ) } );
			label( `edge-${ edge.n }`, s, ABOVE + 0.6 * unit, `${ name } · ${ sideMethodText( edge ) }${ lined ? '' : ' (not lined: see the checks)' }`, 'middle', 'side' );
			return;

		}

		const system = SYSTEMS[ edge.system ];
		const toe = - D - plan.toe;
		const top = system.stickUp;
		const inner = s - dir * system.inner * k2;
		if ( edge.system === 'soldier-piles' ) {

			fills.push( { kind: 'steel', points: rect( inner, s + dir * PILE_OUT * k2, toe, top ), beyond: true } );
			fills.push( { kind: 'timber', points: rect( s - dir * LAGGING_IN * k2, s + dir * system.back * k2, - stage.dig, 0 ) } );

		} else if ( edge.system === 'sheet-piles' ) fills.push( { kind: 'steel', points: rect( inner, s + dir * system.back * k2, toe, top ) } );
		else {

			const back = s + dir * system.back * k2;
			fills.push( { kind: 'concrete', points: rect( inner, back, toe, top - CAP_DEPTH ) } );
			fills.push( { kind: 'concrete', points: rect( inner - dir * CAP_OVER * k2, back + dir * CAP_OVER * k2, top - CAP_DEPTH, top ), cap: true } );

		}

		// Its walers, in once their level is.
		for ( const m of plan.members.filter( m => m.type === 'waler' && m.side === edge.n && m.level < stage.installed ) ) {

			const y = m.a[ 1 ];
			fills.push( { kind: 'member', points: rect( inner, inner - dir * WALER * k2, y - WALER_DEPTH / 2, y + WALER_DEPTH / 2 ), member: 'waler', level: m.level, cut: true } );

		}

		const piles = plan.pileLength[ edge.system ];
		label( `edge-${ edge.n }`, s, top + 0.6 * unit, `${ name } · ${ sideMethodText( edge ) }, ${ piles.toFixed( 1 ) } m ${ edge.system === 'sheet-piles' ? 'sheets' : 'piles' }`, 'middle', 'side', piles );
		if ( ! toeShown ) {

			const back = s + dir * Math.max( system.back, PILE_OUT ) * k2;
			dim( 'toe', 'v', - D, toe, back + dir * 3 * unit, back, `toe ${ metres( plan.toe ) }`, plan.toe );
			plan.levels.forEach( ( z, i ) => label( `level-${ edge.n }-${ i + 1 }`, inner - dir * ( WALER * k2 + 0.15 ), - z, `L${ i + 1 }`, dir > 0 ? 'end' : 'start', 'level', z ) );
			toeShown = true;

		}

	} );

	// Struts, rakers and braces the line cuts through, as squares where they cross it.
	const toCut = ( [ x, y, z ] ) => along ? [ - z, x, y ] : [ x, - z, y ];
	for ( const m of plan.members ) {

		if ( ! m.b || ! [ 'strut', 'raker', 'corner' ].includes( m.type ) || ! ( m.level < stage.installed ) || ! stage.walls ) continue;
		const [ sa, wa, ya ] = toCut( m.a );
		const [ sb, wb, yb ] = toCut( m.b );
		if ( Math.abs( wa - wb ) < 1e-6 || ( wa - at ) * ( wb - at ) > 0 ) continue;
		const t = ( at - wa ) / ( wb - wa );
		const [ sc, yc ] = [ sa + t * ( sb - sa ), ya + t * ( yb - ya ) ];
		const size = m.type === 'raker' ? RAKER : STRUT;
		fills.push( { kind: 'member', points: rect( sc - size / 2, sc + size / 2, yc - size / 2, yc + size / 2 ), member: m.type, level: m.level, cut: true } );

	}
	tops.forEach( ( [ a, b ], k ) => dim( numbered( 'top', k ), 'h', a, b, tier( 2 ), [ groundAtS( ground, a ), groundAtS( ground, b ) ], `top ${ metres( b - a ) }`, b - a ) );
	floors.filter( ( [ a, b ] ) => b - a > 0.5 ).forEach( ( [ a, b ], k ) => dim( numbered( 'floor', k ), 'h', a, b, - D - 0.7 * unit, [ - D, - D ], `floor ${ metres( b - a ) }`, b - a ) );

	// The slope at each end of each stretch, halfway down to its toe (or a V's bottom).
	const { profile } = geom;
	if ( profile.profile === 'slope' ) {

		let k = 0;
		for ( const [ a, b ] of tops ) {

			const middle = ( a + b ) / 2;
			for ( const [ edge, dir ] of [ [ a, - 1 ], [ b, 1 ] ] ) {

				const toe = dir < 0 ? Math.min( a + run, middle ) : Math.max( b - run, middle );
				k ++;
				label( `slope-${ k }`, ( edge + toe ) / 2 - dir * 0.6 * unit, - Math.max( 0, depthOf( toe ) ) / 2, ratio( profile.slope ), dir > 0 ? 'end' : 'start', 'slope', profile.slope );

			}

		}

	} else if ( profile.profile === 'bench' && tops.length ) {

		// The steps, once: at the first stretch's left edge.
		const [ a ] = tops[ 0 ];
		dim( 'riser', 'v', 0, - profile.rise, a - 1.4 * unit, a, metres( profile.rise ), profile.rise );
		dim( 'bench', 'h', a, a + profile.benchWidth, - profile.rise + 0.6 * unit, [ - profile.rise, - profile.rise ], metres( profile.benchWidth ), profile.benchWidth );
		label( 'steps', a + ( profile.steps - 1 ) * profile.benchWidth / 2, - D - 0.9 * unit, `${ profile.steps } steps of ${ metres( profile.rise ) } × ${ metres( profile.benchWidth ) }`, 'middle', 'note', profile.steps );

	}

	// The sides in profile by their compass points (a polygon's have no numbers), and round the
	// outermost top edges the spoil set-back and the adjacent band, as a rectangle's.
	const setback = quantities.trench ? SPOIL_TRENCH : SPOIL_OTHER;
	for ( const [ side, dir ] of [ [ left, - 1 ], [ right, 1 ] ] ) {

		const { n } = side;
		// Shored or cut edge by edge, each edge the line crosses says how it's cut.
		const how = ! geom.edges ? sideMethodText( side ) : geom.mixed ? 'cut edge by edge' : sideMethodText( geom.edges[ 0 ] );
		label( `side-${ n }`, dir > 0 ? to : from, tier( SIDE_TIER ), `${ sideCompass( heading, n ) } · ${ how }`, dir > 0 ? 'end' : 'start', 'side' );
		if ( ! tops.length ) continue;
		const edge = dir > 0 ? tops[ tops.length - 1 ][ 1 ] : tops[ 0 ][ 0 ];
		dim( `spoil-${ n }`, 'h', edge, edge + dir * setback, tier( 1 ), [ groundAtS( ground, edge ), groundAtS( ground, edge + dir * setback ) ], `spoil ≥ ${ setback.toFixed( 1 ) } m`, setback );
		const toe = edge - dir * run;
		if ( D - run > 0.05 ) dim( `adjacent-${ n }`, 'h', toe, toe + dir * D, tier( 3 ), [ 0, 0 ], `adjacent ${ metres( D ) }`, D );

	}

	// Groundwater, as assumed (the groundwater param).
	if ( params.groundwater < - bottom ) {

		lines.push( { kind: 'groundwater', points: [ [ from, - params.groundwater ], [ to, - params.groundwater ] ], dashed: true } );
		label( 'groundwater', from + 0.3 * unit, - params.groundwater + 0.45 * unit, `▽ ${ metres( params.groundwater ) }${ params.groundwater === DEFAULT_GROUNDWATER ? ' (assumed)' : '' }`, 'start', 'water', params.groundwater );

	}

	if ( drawing.stage ) label( 'stage', from + 0.3 * unit, tier( SIDE_TIER + 1 ), `Stage ${ stage.index + 1 } of ${ stages.length }: ${ stage.label }`, 'start', 'stage' );
	drawing.top = tier( SIDE_TIER + ( drawing.stage ? 1.6 : 0.6 ) );
	return drawing;

}

// Where the cut crosses a shaped pit's walls and trench systems' edges: [ { edge, s (along the
// cut), dir (-1: the pit is beyond it, towards +s, as a rectangle's left side; 1: before it),
// slant (how square the cut is to the edge: the cosine, or null within 20° of along it) } ].
function edgeCrossings( design, along, at, from, to ) {

	const { geom } = design;
	const [ u0, v0 ] = cutPoint( along, at, from );
	const [ u1, v1 ] = cutPoint( along, at, to );
	const length = to - from;
	const d = [ ( u1 - u0 ) / length, ( v1 - v0 ) / length ];
	const out = [];
	for ( const edge of geom.edges ) {

		if ( edge.method !== 'wall' && edge.method !== 'trench' ) continue;
		// Where the cut's line meets the edge's: t along the edge, s along the cut.
		const cross = d[ 0 ] * edge.dir[ 1 ] - d[ 1 ] * edge.dir[ 0 ];
		if ( Math.abs( cross ) < 1e-9 ) continue;
		const [ px, py ] = [ edge.a[ 0 ] - u0, edge.a[ 1 ] - v0 ];
		const s = from + ( px * edge.dir[ 1 ] - py * edge.dir[ 0 ] ) / cross;
		const t = ( px * d[ 1 ] - py * d[ 0 ] ) / cross;
		if ( t < 0 || t > edge.length ) continue;
		const facing = d[ 0 ] * edge.inward[ 0 ] + d[ 1 ] * edge.inward[ 1 ];
		const slant = Math.abs( facing ) < Math.cos( 70 * DEG ) ? null : Math.abs( facing );
		out.push( { edge, s, dir: facing > 0 ? - 1 : 1, slant } );

	}

	return out.sort( ( a, b ) => a.s - b.s );

}

// Where along a cut a polygon pit is at least `level` in from its top of the cut (the distance in
// from its points plus its offset; 0 for the top, the run for the floor): [ [ a, b ] ] in order,
// each end found to a nanometre between samples `step` apart.
function polygonSpans( geom, along, at, level, from, to, step ) {

	// Cut edge by edge, by the design's depth: cut at all for the top, at full depth for the floor.
	const inside = s => {

		const [ u, v ] = cutPoint( along, at, s );
		if ( geom.mixed ) return level === 0 ? depthAt( geom, u, v, geom.depth ) > 1e-9 : depthAt( geom, u, v, geom.depth ) >= geom.depth - 1e-6;
		return polygonDistance( geom.points, u, v ) + geom.offset - level >= 0;

	};

	const n = Math.max( 1, Math.ceil( ( to - from ) / step ) );
	const spans = [];
	let [ s0, in0 ] = [ from, inside( from ) ];
	let start = in0 ? from : null;
	for ( let i = 1; i <= n; i ++ ) {

		const s1 = i === n ? to : from + i * ( to - from ) / n;
		const in1 = inside( s1 );
		if ( in1 !== in0 ) {

			let [ lo, hi ] = [ s0, s1 ];
			while ( hi - lo > 1e-9 ) {

				const m = ( lo + hi ) / 2;
				if ( inside( m ) === in0 ) lo = m;
				else hi = m;

			}

			if ( in1 ) start = ( lo + hi ) / 2;
			else spans.push( [ start, ( lo + hi ) / 2 ] );

		}

		[ s0, in0 ] = [ s1, in1 ];

	}

	if ( in0 ) spans.push( [ start, to ] );
	return spans;

}

// A polygon pit's depth along the cut as depthLine gives a rectangle's: [ { s0, s1, d0, d1 } ],
// from the design's own depth (profileAlong, and depthAt at the `extra` places: the top and floor
// edges), straight between samples, where it's cut, down to `cap`.
function polygonPieces( geom, { along, at, cap, step, extra } ) {

	const samples = profileAlong( geom, { along, at, step, cap } ).map( p => [ p.s, p.depth ] );
	for ( const s of extra ) {

		const d = along ? depthAt( geom, at, s, cap ) : depthAt( geom, s, at, cap );
		samples.push( [ s, d === - Infinity ? null : d ] );

	}

	samples.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
	const pieces = [];
	for ( let i = 0; i < samples.length - 1; i ++ ) {

		const [ [ s0, d0 ], [ s1, d1 ] ] = [ samples[ i ], samples[ i + 1 ] ];
		if ( d0 !== null && d1 !== null && s1 - s0 > 1e-9 ) pieces.push( { s0, s1, d0, d1 } );

	}

	return mergePieces( pieces );

}

// The depth at s on pieces (0 where it isn't cut).
function pieceReader( pieces ) {

	return s => {

		const p = pieces.find( q => q.s0 <= s && s <= q.s1 );
		return p ? p.d0 + ( p.d1 - p.d0 ) * ( s - p.s0 ) / ( p.s1 - p.s0 ) : 0;

	};

}

// Whether a trench system's panels line this side: slide rail lines all four, the others the two
// long walls (the trench runs along the longer side).
function lined( geom, side ) {

	if ( geom.system === 'slide-rail' ) return true;
	const along = geom.hw > geom.hl ? 1 : 0;
	return ( side.axis === 1 ) !== ( along === 1 );

}

function groundAtS( ground, s ) {

	return lineReader( ground )( s );

}

// How a side is cut, in a few words: "sloped 1.5 : 1", "stepped", "sheet piles"...
export function sideMethodText( side ) {

	if ( side.method === 'wall' || side.method === 'trench' ) return SYSTEMS[ side.system ].label.toLowerCase();
	if ( side.method === 'bench' ) return side.steps > 1 ? 'stepped' : 'cut vertical';
	return side.profile === 'slope' ? `sloped ${ ratio( side.slope ) }` : 'cut vertical, unsupported';

}

// --- a cut at any angle ----------------------------------------------------------------------------

// The design's depth below the rim along any line through a rectangle's pit, exactly, as depthLine
// gives it along u or v: the line from origin ([ u, v ]) along dir (a unit [ du, dv ]), s from `from`
// to `to`. Each side's distance inside its top edge changes along the line at its own rate (none for
// a side the line runs along), so every side varies, and the shallowest wins as before.
export function depthAlongLine( geom, { origin, dir, cap = geom.depth, from, to } ) {

	// A u side (axis 1: the right and left) is measured along u, a v side along v.
	const varying = geom.sides.map( side => {

		const k = side.axis === 1 ? 0 : 1;
		return { side, e0: side.top - side.sign * origin[ k ], de: - side.sign * dir[ k ] };

	} );
	const breaks = new Set( [ from, to ] );
	for ( const { side, e0, de } of varying ) {

		if ( Math.abs( de ) < 1e-12 ) continue;
		for ( const e of profileBreaks( side ) ) {

			const s = ( e - e0 ) / de;
			if ( s > from && s < to ) breaks.add( s );

		}

	}

	const xs = [ ...breaks ].sort( ( a, b ) => a - b );
	const pieces = [];
	for ( let i = 0; i < xs.length - 1; i ++ ) {

		const [ a, b ] = [ xs[ i ], xs[ i + 1 ] ];
		if ( b - a < 1e-9 ) continue;
		const lines = [ [ cap, 0 ] ];
		let cut = true;
		for ( const { side, e0, de } of varying ) {

			const piece = profilePiece( side, e0, de, ( a + b ) / 2 );
			if ( piece === null ) cut = false;
			else if ( piece !== Infinity ) lines.push( piece );

		}

		if ( ! cut ) continue;
		// The shallowest of the lines, which may change where two of them cross (a hip, cut on the
		// slant).
		const at = [ a, b ];
		for ( let j = 0; j < lines.length; j ++ ) {

			for ( let k = j + 1; k < lines.length; k ++ ) {

				const [ [ a1, k1 ], [ a2, k2 ] ] = [ lines[ j ], lines[ k ] ];
				if ( Math.abs( k1 - k2 ) < 1e-12 ) continue;
				const s = ( a2 - a1 ) / ( k1 - k2 );
				if ( s > a + 1e-9 && s < b - 1e-9 ) at.push( s );

			}

		}

		at.sort( ( p, q ) => p - q );
		for ( let j = 0; j < at.length - 1; j ++ ) {

			const [ p, q ] = [ at[ j ], at[ j + 1 ] ];
			if ( q - p < 1e-9 ) continue;
			const m = ( p + q ) / 2;
			const [ a0, k0 ] = lines.reduce( ( best, line ) => line[ 0 ] + line[ 1 ] * m < best[ 0 ] + best[ 1 ] * m ? line : best );
			pieces.push( { s0: p, s1: q, d0: a0 + k0 * p, d1: a0 + k0 * q } );

		}

	}

	return mergePieces( pieces );

}

// A pit drawn by its points, along any line: its design's depth sampled every `step` (as the
// terrain digs it), straight between samples, where it's cut.
function polygonAlongLine( geom, { origin, dir, cap, from, to, step } ) {

	const n = Math.max( 1, Math.ceil( ( to - from ) / step ) );
	const samples = [];
	for ( let i = 0; i <= n; i ++ ) {

		const s = i === n ? to : from + i * ( to - from ) / n;
		const d = depthAt( geom, origin[ 0 ] + dir[ 0 ] * s, origin[ 1 ] + dir[ 1 ] * s, cap );
		samples.push( [ s, d === - Infinity ? null : d ] );

	}

	const pieces = [];
	for ( let i = 0; i < samples.length - 1; i ++ ) {

		const [ [ s0, d0 ], [ s1, d1 ] ] = [ samples[ i ], samples[ i + 1 ] ];
		if ( d0 !== null && d1 !== null && s1 - s0 > 1e-9 ) pieces.push( { s0, s1, d0, d1 } );

	}

	return mergePieces( pieces );

}

// A circle (a strut or a tendon cut square) or an ellipse (cut on the slant) as a polygon: rx across
// the drawing, ry up it.
export function ellipsePoints( s, y, rx, ry = rx, sides = 24 ) {

	return Array.from( { length: sides }, ( _, i ) => {

		const a = 2 * Math.PI * i / sides;
		return [ s + rx * Math.cos( a ), y + ry * Math.sin( a ) ];

	} );

}

// The section through a pit along any line in its own frame: from origin ([ u, v ], metres from the
// pit's middle) along dir (a unit [ du, dv ]), s from `from` to `to`, y up from the rim, the ground
// along it groundAt( s ) (metres up from the rim, null if unknown). What the pit's own section
// draws, for a line at any angle to it (site-section.js uses sectionDrawing itself for a line square
// to it): { from, to, top, bottom, fills, lines, dims, labels }, as sectionDrawing's.
//   - the design surface, exactly (depthAlongLine), or a shaped pit's sampled;
//   - each wall where the line crosses its side, its band as thick as the wall over the cosine of
//     the angle between the line and the wall's square (as a shaped pit's edges are cut), from its
//     stick-up to its toe, with the walers in it; a line within 20° of running along a wall shows
//     its face only, with a note;
//   - each strut, raker, brace and tieback where it crosses the vertical plane of the line, as a
//     section (a circle of its size, cut: true; a tendon in its bond is a bond, before it the free
//     length's thin tendon); members within NEAR of the plane drawn whole, as seen; king posts
//     within NEAR of it standing;
//   - the tiebacks' no-dig zone where the line runs through it, as a line at the ground.
export function obliqueCut( design, { origin = [ 0, 0 ], dir = [ 1, 0 ], from = - 20, to = 20, groundAt = () => 0, unit = 1.2 } = {} ) {

	const { geom, plan, stage, stages } = design;
	const D = geom.depth;
	const WALER = plan.waler?.depth ?? WALER_DEPTH;
	const finished = stage.index === stages.length - 1;
	const step = Math.min( 0.25, Math.max( 0.02, ( to - from ) / 1000 ) );
	const along = ( cap, g = geom ) => g.polygon ? polygonAlongLine( g, { origin, dir, cap, from, to, step } ) : depthAlongLine( g, { origin, dir, cap, from, to } );
	const ground = groundLine( groundAt, from, to, Math.max( 0.25, ( to - from ) / 600 ) );
	const finalPieces = along( D );
	const stagePieces = finished ? finalPieces : along( stage.dig, geometryAtStage( geom, plan, stage ) );
	const surface = surfaceLine( stagePieces, ground );
	const final = finished ? surface : surfaceLine( finalPieces, ground );
	const groundTop = Math.max( 0, ...ground.map( ( [ , y ] ) => y ) );
	// Across the line: how far a point of the pit [ u, v ] is off it, and how far along it.
	const normal = [ - dir[ 1 ], dir[ 0 ] ];
	const off = ( u, v ) => ( u - origin[ 0 ] ) * normal[ 0 ] + ( v - origin[ 1 ] ) * normal[ 1 ];
	const sOf = ( u, v ) => ( u - origin[ 0 ] ) * dir[ 0 ] + ( v - origin[ 1 ] ) * dir[ 1 ];
	// A member's point [ x, y, z ] (excavation-design.js: u, up, -v) as [ s, w (off the line), y ].
	const toLine = ( [ x, y, z ] ) => [ sOf( x, - z ), off( x, - z ), y ];

	let deepest = D + 1;
	if ( plan.walls.length ) deepest = Math.max( deepest, D + plan.toe );
	for ( const m of plan.members ) for ( const p of [ m.a, m.b ] ) if ( p && Math.abs( toLine( p )[ 1 ] ) <= NEAR ) deepest = Math.max( deepest, - p[ 1 ] );
	const bottom = - deepest - 1.5;

	const fills = [
		{ kind: 'cut', points: [ ...ground, ...[ ...surface ].reverse() ] },
		{ kind: 'soil', points: [ ...surface, [ to, bottom ], [ from, bottom ] ] },
	];
	if ( ! finished ) fills.push( { kind: 'todo', points: [ ...surface, ...[ ...final ].reverse() ] } );
	const lines = [ { kind: 'ground', points: ground, dashed: true }, { kind: 'surface', points: surface } ];
	if ( ! finished ) lines.push( { kind: 'final', points: final, dashed: true } );
	const dims = [];
	const labels = [];
	const drawing = { oblique: true, from, to, top: 0, bottom, stage: finished ? null : { index: stage.index, count: stages.length, label: stage.label, dig: stage.dig }, fills, lines, dims, labels };
	const metres = value => `${ value.toFixed( value < 10 ? 2 : 1 ) } m`;
	const label = ( id, s, y, text, align = 'middle', kind = 'note', value ) => text !== '' && labels.push( { id, s, y, text, align, kind, value } );
	const rect = ( s0, s1, y0, y1 ) => [ [ Math.min( s0, s1 ), y0 ], [ Math.max( s0, s1 ), y0 ], [ Math.max( s0, s1 ), y1 ], [ Math.min( s0, s1 ), y1 ] ];
	const band = ( [ s0, y0 ], [ s1, y1 ], width ) => {

		const len = Math.hypot( s1 - s0, y1 - y0 ) || 1;
		const [ ns, ny ] = [ - ( y1 - y0 ) / len * width / 2, ( s1 - s0 ) / len * width / 2 ];
		return [ [ s0 + ns, y0 + ny ], [ s1 + ns, y1 + ny ], [ s1 - ns, y1 - ny ], [ s0 - ns, y0 - ny ] ];

	};

	// The deepest the line goes, with its depth.
	let low = null;
	for ( const p of finalPieces ) for ( const [ s, d ] of [ [ p.s0, p.d0 ], [ p.s1, p.d1 ] ] ) if ( d > 0 && ( ! low || d > low[ 1 ] + 1e-9 ) ) low = [ s, d ];
	if ( low ) dims.push( { id: 'depth', kind: 'v', from: 0, to: - low[ 1 ], at: low[ 0 ], base: low[ 0 ], text: `${ metres( low[ 1 ] ) } deep`, value: low[ 1 ] } );

	// --- walls where the line crosses them ---------------------------------------------------

	const walls = stage.walls ? wallCrossings( geom, origin, dir, from, to ) : [];
	let toeShown = false;
	for ( const { side, s, dir: way, slant } of walls ) {

		const name = geom.polygon ? `E${ side.n }` : `side ${ side.n }`;
		if ( slant === null ) {

			label( `along-${ side.n }`, s, 0.6 * unit, `${ name } runs along the cut: its face shown only`, 'middle', 'note' );
			lines.push( { kind: 'level', points: [ [ s, 0 ], [ s, - stage.dig ] ], dashed: true } );
			continue;

		}

		const k2 = 1 / slant;
		if ( side.method === 'trench' ) {

			fills.push( { kind: 'panel', points: rect( s - way * PANEL * k2, s, - stage.dig, ABOVE ), side: side.n } );
			label( `wall-${ side.n }`, s, ABOVE + 0.6 * unit, `${ name } · ${ sideMethodText( side ) }`, 'middle', 'side' );
			continue;

		}

		const system = SYSTEMS[ side.system ];
		const toe = - D - plan.toe;
		const top = system.stickUp;
		const inner = s - way * system.inner * k2;
		if ( side.system === 'soldier-piles' ) {

			fills.push( { kind: 'steel', points: rect( inner, s + way * PILE_OUT * k2, toe, top ), beyond: true, side: side.n } );
			fills.push( { kind: 'timber', points: rect( s - way * LAGGING_IN * k2, s + way * system.back * k2, - stage.dig, 0 ), side: side.n } );

		} else if ( side.system === 'sheet-piles' ) fills.push( { kind: 'steel', points: rect( inner, s + way * system.back * k2, toe, top ), side: side.n } );
		else {

			const back = s + way * system.back * k2;
			fills.push( { kind: 'concrete', points: rect( inner, back, toe, top - CAP_DEPTH ), side: side.n } );
			fills.push( { kind: 'concrete', points: rect( inner - way * CAP_OVER * k2, back + way * CAP_OVER * k2, top - CAP_DEPTH, top ), cap: true, side: side.n } );

		}

		// Its walers, cut where the line crosses the wall, once their level is in.
		for ( const m of plan.members.filter( m => m.type === 'waler' && m.side === side.n && m.level < stage.installed ) ) {

			const y = m.a[ 1 ];
			fills.push( { kind: 'member', points: rect( inner, inner - way * WALER * k2, y - WALER_DEPTH / 2, y + WALER_DEPTH / 2 ), member: 'waler', level: m.level, cut: true } );

		}

		const piles = plan.pileLength[ side.system ];
		label( `wall-${ side.n }`, s, top + 0.6 * unit, `${ name } · ${ sideMethodText( side ) }${ piles ? `, ${ piles.toFixed( 1 ) } m ${ side.system === 'sheet-piles' ? 'sheets' : 'piles' }` : '' }`, 'middle', 'side', piles );
		if ( ! toeShown ) {

			const back = s + way * Math.max( system.back, PILE_OUT ) * k2;
			dims.push( { id: 'toe', kind: 'v', from: - D, to: toe, at: back + way * 3 * unit, base: back, text: `toe ${ metres( plan.toe ) }`, value: plan.toe } );
			plan.levels.forEach( ( z, i ) => label( `level-${ side.n }-${ i + 1 }`, inner - way * ( WALER * k2 + 0.15 ), - z, `L${ i + 1 }`, way > 0 ? 'end' : 'start', 'level', z ) );
			toeShown = true;

		}

	}

	// --- members: cut where they cross the line's plane, or seen within NEAR of it -----------------

	const installed = m => m.level === null || m.level === undefined || m.level < stage.installed;
	const SIZES = { strut: STRUT, corner: STRUT, raker: RAKER };
	for ( const m of plan.members ) {

		if ( ! installed( m ) || ! stage.walls || ! m.b ) continue;
		const [ sa, wa, ya ] = toLine( m.a );
		const [ sb, wb, yb ] = toLine( m.b );
		if ( m.type === 'kingpost' ) {

			if ( Math.abs( wa ) <= NEAR + POST / 2 ) fills.push( { kind: 'member', points: rect( sa - POST / 2, sa + POST / 2, ya, yb ), member: 'kingpost' } );
			continue;

		}

		if ( ! [ 'strut', 'corner', 'raker', 'tieback' ].includes( m.type ) ) continue;
		// Within NEAR of the plane all along: drawn whole, as seen.
		if ( Math.abs( wa ) <= NEAR && Math.abs( wb ) <= NEAR ) {

			if ( m.type === 'tieback' ) {

				const [ sf, , yf ] = toLine( m.bondStart );
				lines.push( { kind: 'free', points: [ [ sa, ya ], [ sf, yf ] ] } );
				fills.push( { kind: 'member', points: band( [ sf, yf ], [ sb, yb ], BOND ), member: 'bond', level: m.level, side: m.side } );

			} else fills.push( { kind: 'member', points: band( [ sa, ya ], [ sb, yb ], SIZES[ m.type ] ), member: m.type, level: m.level } );
			continue;

		}

		if ( wa * wb > 0 || Math.abs( wa - wb ) < 1e-9 ) continue;
		// Where it crosses the plane, as a section: a circle of its size (an ellipse on the slant).
		const t = wa / ( wa - wb );
		const [ sc, yc ] = [ sa + t * ( sb - sa ), ya + t * ( yb - ya ) ];
		// How square it crosses: its length on plan over its run across the line.
		const [ da, db ] = [ [ m.a[ 0 ], - m.a[ 2 ] ], [ m.b[ 0 ], - m.b[ 2 ] ] ];
		const planLength = Math.hypot( db[ 0 ] - da[ 0 ], db[ 1 ] - da[ 1 ] );
		const stretch = planLength > 1e-9 ? Math.min( 5, planLength / Math.abs( wb - wa ) ) : 1;
		if ( m.type === 'tieback' ) {

			const bonded = t * m.length >= m.free;
			const size = bonded ? BOND : TENDON;
			fills.push( { kind: 'member', points: ellipsePoints( sc, yc, size / 2 * stretch, size / 2 ), member: bonded ? 'bond' : 'tendon', level: m.level, side: m.side, cut: true, circle: { s: sc, y: yc, rx: size / 2 * stretch, ry: size / 2 } } );
			continue;

		}

		const size = SIZES[ m.type ];
		fills.push( { kind: 'member', points: ellipsePoints( sc, yc, size / 2 * stretch, size / 2 ), member: m.type, level: m.level, cut: true, circle: { s: sc, y: yc, rx: size / 2 * stretch, ry: size / 2 } } );

	}

	// --- the tiebacks' no-dig zones the line runs through ----------------------------------------

	if ( ! geom.polygon ) {

		for ( const side of geom.sides ) {

			const anchors = plan.anchors[ side.n ];
			if ( ! anchors ) continue;
			// The zone: from the side's top edge out by the anchors' reach, along the side's length.
			const k = side.axis === 1 ? 0 : 1;
			const [ lo, hi ] = sideExtent( geom, side );
			const span = clipToBox( origin, dir, from, to, k, side.sign > 0 ? [ side.top, side.top + anchors.reach ] : [ - side.top - anchors.reach, - side.top ], 1 - k, [ lo, hi ] );
			if ( ! span ) continue;
			const y = Math.max( groundAtS( ground, span[ 0 ] ), groundAtS( ground, span[ 1 ] ) ) + 0.3 * unit;
			lines.push( { kind: 'nodig', points: [ [ span[ 0 ], y ], [ span[ 1 ], y ] ], side: side.n } );
			label( `nodig-${ side.n }`, ( span[ 0 ] + span[ 1 ] ) / 2, y + 0.6 * unit, `no-dig ${ metres( anchors.reach ) } (side ${ side.n }'s tiebacks)`, 'middle', 'anchor', anchors.reach );

		}

	}

	drawing.top = groundTop + Math.max( 0, ...walls.filter( w => w.side.method === 'wall' ).map( w => SYSTEMS[ w.side.system ].stickUp ) ) + 2 * unit;
	return drawing;

}

// A rectangle's side's reach along its length: between its neighbours' top edges.
function sideExtent( geom, side ) {

	const [ front, right, back, left ] = geom.sides;
	return side.axis === 1 ? [ - back.top, front.top ] : [ - left.top, right.top ];

}

// Where the line (origin, dir, s from `from` to `to`) is inside a box [ a0, a1 ] on axis k and
// [ b0, b1 ] on axis j: [ s0, s1 ] or null.
function clipToBox( origin, dir, from, to, k, [ a0, a1 ], j, [ b0, b1 ] ) {

	let [ lo, hi ] = [ from, to ];
	for ( const [ axis, min, max ] of [ [ k, a0, a1 ], [ j, b0, b1 ] ] ) {

		if ( Math.abs( dir[ axis ] ) < 1e-12 ) {

			if ( origin[ axis ] < min || origin[ axis ] > max ) return null;
			continue;

		}

		const [ t0, t1 ] = [ ( min - origin[ axis ] ) / dir[ axis ], ( max - origin[ axis ] ) / dir[ axis ] ].sort( ( p, q ) => p - q );
		lo = Math.max( lo, t0 );
		hi = Math.min( hi, t1 );

	}

	return hi - lo > 1e-9 ? [ lo, hi ] : null;

}

// Where a line crosses a pit's walls and trench systems' sides (a rectangle's sides, a shaped pit's
// edges): [ { side, s, dir, slant } ] in order along it, as edgeCrossings gives a shaped pit's (dir
// -1 where the pit is beyond it, towards +s; slant the cosine of the angle off square, or null
// within 20° of along it).
function wallCrossings( geom, origin, dir, from, to ) {

	const out = [];
	const slantOf = facing => Math.abs( facing ) < Math.cos( 70 * DEG ) ? null : Math.abs( facing );
	if ( geom.polygon ) {

		for ( const edge of geom.edges ?? [] ) {

			if ( edge.method !== 'wall' && edge.method !== 'trench' ) continue;
			const cross = dir[ 0 ] * edge.dir[ 1 ] - dir[ 1 ] * edge.dir[ 0 ];
			if ( Math.abs( cross ) < 1e-9 ) continue;
			const [ px, py ] = [ edge.a[ 0 ] - origin[ 0 ], edge.a[ 1 ] - origin[ 1 ] ];
			const s = ( px * edge.dir[ 1 ] - py * edge.dir[ 0 ] ) / cross;
			const t = ( px * dir[ 1 ] - py * dir[ 0 ] ) / cross;
			if ( t < 0 || t > edge.length || s < from || s > to ) continue;
			const facing = dir[ 0 ] * edge.inward[ 0 ] + dir[ 1 ] * edge.inward[ 1 ];
			out.push( { side: edge, s, dir: facing > 0 ? - 1 : 1, slant: slantOf( facing ) } );

		}

		return out.sort( ( a, b ) => a.s - b.s );

	}

	for ( const side of geom.sides ) {

		if ( side.method !== 'wall' && side.method !== 'trench' ) continue;
		if ( side.method === 'trench' && ! lined( geom, side ) ) continue;
		const k = side.axis === 1 ? 0 : 1;
		if ( Math.abs( dir[ k ] ) < 1e-9 ) continue;
		const s = ( side.sign * side.top - origin[ k ] ) / dir[ k ];
		const [ lo, hi ] = sideExtent( geom, side );
		const other = origin[ 1 - k ] + dir[ 1 - k ] * s;
		if ( s < from || s > to || other < lo - 1e-9 || other > hi + 1e-9 ) continue;
		// Inward is against the side's sign.
		const facing = - side.sign * dir[ k ];
		out.push( { side, s, dir: facing > 0 ? - 1 : 1, slant: slantOf( facing ) } );

	}

	return out.sort( ( a, b ) => a.s - b.s );

}

// --- quantities --------------------------------------------------------------------------------

// A volume as the P panel shows it: whole cubic metres once there are a hundred.
export function volumeText( value ) {

	if ( value >= 100 ) return Math.round( value ).toLocaleString( 'en-CA' );
	return value >= 10 ? value.toFixed( 0 ) : value.toFixed( 1 );

}

function truckLoads( bank ) {

	return Math.max( 0, Math.ceil( bank * SWELL / TRUCK_LOAD - 0.01 ) );

}

// The design's cut from flat ground at the rim, loose, and in truck loads.
export function designCutText( design ) {

	const v = design.quantities.volume;
	return `${ volumeText( v ) } m³ · ${ volumeText( v * SWELL ) } m³ loose · about ${ truckLoads( v ) } loads`;

}

// The top of the cut's area and size.
export function footprintText( design ) {

	const { top, area } = design.quantities;
	return `${ volumeText( area ) } m² (${ top.width.toFixed( 1 ) } × ${ top.length.toFixed( 1 ) } m)`;

}

const PLURAL = { sheet: 'sheets', pile: 'piles' };
function count( n, one, many = `${ one }s` ) {

	return `${ n.toLocaleString( 'en-CA' ) } ${ n === 1 ? one : many }`;

}

// The quantities, as rows for the section card: [ [ what, how much ] ]. piles: the sheets or piles
// of each system as the shoring draws them (shoring.js), which can be a few more than the shared
// module's count round corners.
export function quantityRows( design, piles = design.quantities.piles ) {

	const { quantities: q, plan, geom } = design;
	const rows = [
		[ 'Cut (bank, flat ground)', `${ volumeText( q.volume ) } m³` ],
		[ `Loose (× ${ SWELL })`, `${ volumeText( q.volume * SWELL ) } m³` ],
		[ 'Truck loads', `about ${ truckLoads( q.volume ) } (tandem, ${ TRUCK_LOAD } m³)` ],
		// One drawn by its points: the areas, how far round and the points (outlineText).
		[ 'Top of the cut', geom.polygon ? outlineText( geom, 'top' ) : `${ q.top.width.toFixed( 1 ) } × ${ q.top.length.toFixed( 1 ) } m, ${ volumeText( q.area ) } m²` ],
		[ 'Floor', geom.polygon ? outlineText( geom, 'floor' ) : q.floor ? `${ q.floor.width.toFixed( 1 ) } × ${ q.floor.length.toFixed( 1 ) } m` : `none: the sides meet ${ q.meets.toFixed( 1 ) } m down` ],
		[ 'Spoil kept back', `${ ( q.trench ? SPOIL_TRENCH : SPOIL_OTHER ).toFixed( 1 ) } m from the top edge` ],
	];
	if ( q.walls.length ) {

		rows.push( [ 'Wall area', `${ volumeText( q.wallArea ) } m²` ] );
		for ( const system of Object.keys( q.piles ) ) {

			const n = piles[ system ] ?? q.piles[ system ];
			const { label } = SYSTEMS[ system ];
			const list = q.walls.filter( w => w.system === system ).map( w => w.side );
			const sides = list.join( ', ' );
			const unit = system === 'sheet-piles' ? 'sheet' : 'pile';
			rows.push( [ label, `${ count( n, unit, PLURAL[ unit ] ) }, ${ ( plan.pileLength[ system ] ?? 0 ).toFixed( 1 ) } m long (${ geom.edges ? 'edge' : 'side' }${ list.length > 1 ? 's' : '' } ${ sides })` ] );

		}

		if ( q.cornerPiles && q.cornerPiles.standard + q.cornerPiles.fabricated ) rows.push( [ 'Corner piles', `${ q.cornerPiles.standard } standard (90°)${ q.cornerPiles.fabricated ? `, ${ q.cornerPiles.fabricated } fabricated to the angle` : '' }` ] );

		const lagging = q.walls.reduce( ( sum, w ) => sum + ( w.lagging ?? 0 ), 0 );
		if ( lagging > 0 ) rows.push( [ 'Lagging', `${ volumeText( lagging ) } m²` ] );
		rows.push( [ 'Embedment', `${ plan.toe.toFixed( 2 ) } m below the floor` ] );
		if ( plan.levels.length ) rows.push( [ 'Support levels', plan.levels.map( z => `${ z.toFixed( 2 ) }` ).join( ', ' ) + ' m down' ] );
		if ( q.walers > 0 ) rows.push( [ 'Walers', `${ volumeText( q.walers ) } m${ plan.waler ? ` (${ plan.waler.size })` : '' }` ] );
		if ( q.struts.count ) rows.push( [ 'Struts', `${ q.struts.count }, ${ volumeText( q.struts.metres ) } m in all` ] );
		if ( q.corners ) rows.push( [ 'Corner braces', String( q.corners ) ] );
		if ( q.kingPosts ) rows.push( [ 'King posts', String( q.kingPosts ) ] );
		if ( q.rakers.count ) rows.push( [ 'Rakers', `${ q.rakers.count }, ${ volumeText( q.rakers.metres ) } m in all, on ${ q.kickers } kicker blocks` ] );
		if ( q.tiebacks.count ) rows.push( [ 'Tiebacks', `${ q.tiebacks.count }, ${ volumeText( q.tiebacks.metres ) } m drilled` ] );
		for ( const zone of q.zones.anchors ) rows.push( [ `No-dig, ${ geom.edges ? `E${ zone.side }` : `side ${ zone.side }` }`, `${ zone.reach.toFixed( 1 ) } m behind the top edge` ] );

	} else if ( geom.trench && ! geom.polygon ) {

		rows.push( [ 'Shoring', `${ SYSTEMS[ geom.system ].label }: see the shoring in the P panel` ] );

	}

	// A shaped pit's slide rail and trench boxes, counted round its outline.
	if ( q.slideRail ) rows.push( [ 'Slide rail', `${ q.slideRail.panels } panels, ${ q.slideRail.posts } posts (${ q.slideRail.cornerPosts } at corners)` ] );
	if ( q.boxes ) rows.push( [ 'Trench boxes', String( q.boxes ) ] );
	return rows;

}

// The comparison as rows for the section card: [ { label, volume, change, top, area, current } ].
export function comparisonRows( list ) {

	const [ current ] = list;
	return list.map( o => ( {
		label: o.current ? 'as planned' : o.label,
		volume: o.volume,
		change: o.current ? null : o.volume - current.volume,
		top: `${ o.top.width.toFixed( 1 ) } × ${ o.top.length.toFixed( 1 ) } m`,
		area: o.area,
		current: o.current,
	} ) );

}

// --- what's placed in the footprint --------------------------------------------------------------

// The design's zones at the surface as rectangles on the map (rectFrame's { east, north, sin,
// cos, hw, hl }), for a pit standing at state ({ east, north, heading }): [ { zone, side, rect } ].
// A pit drawn by its points also has each zone's own outline on the map ([ [ east, north ] ]) as
// `polygon`, which findConflicts goes by: its rect is only the box round it.
export function zoneRects( design, state ) {

	const frame = pitFrame( state );
	const { zones } = design.quantities;
	const shaped = design.geom?.polygon;
	const rectOf = polygon => {

		const us = polygon.map( p => p[ 0 ] );
		const vs = polygon.map( p => p[ 1 ] );
		const [ u0, u1, v0, v1 ] = [ Math.min( ...us ), Math.max( ...us ), Math.min( ...vs ), Math.max( ...vs ) ];
		const { east, north } = pitToEnu( frame, ( u0 + u1 ) / 2, ( v0 + v1 ) / 2 );
		return { east, north, sin: frame.sin, cos: frame.cos, hw: ( u1 - u0 ) / 2, hl: ( v1 - v0 ) / 2 };

	};

	const zone = ( name, polygon, side ) => ( {
		zone: name,
		...( side === undefined ? {} : { side } ),
		rect: rectOf( polygon ),
		...( shaped ? { polygon: polygon.map( ( [ u, v ] ) => {

			const { east, north } = pitToEnu( frame, u, v );
			return [ east, north ];

		} ) } : {} ),
	} );
	return [
		zone( 'cut', zones.cut ),
		...zones.anchors.map( a => zone( 'anchors', a.polygon, a.side ) ),
		zone( 'spoil', zones.spoil ),
		zone( 'adjacent', zones.adjacent ),
		...( zones.shored ?? [] ).map( z => zone( 'surcharge', z.polygon, z.side ) ),
	];

}

// Whether a rectangle (rectFrame's) and an outline on the map ([ [ east, north ] ]) overlap: a
// corner of either inside the other, or an edge of each crossing.
function rectMeetsPolygon( rect, polygon ) {

	const corners = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ a, b ] ) => [
		rect.east + a * rect.hw * rect.cos + b * rect.hl * rect.sin,
		rect.north - a * rect.hw * rect.sin + b * rect.hl * rect.cos,
	] );
	if ( corners.some( ( [ e, n ] ) => insidePolygon( polygon, e, n ) ) ) return true;
	if ( polygon.some( ( [ e, n ] ) => insidePolygon( corners, e, n ) ) ) return true;
	const side = ( [ ax, ay ], [ bx, by ], [ cx, cy ] ) => Math.sign( ( bx - ax ) * ( cy - ay ) - ( by - ay ) * ( cx - ax ) );
	const cross = ( a, b, c, d ) => side( a, b, c ) * side( a, b, d ) < 0 && side( c, d, a ) * side( c, d, b ) < 0;
	for ( let i = 0; i < 4; i ++ ) for ( let j = 0, n = polygon.length; j < n; j ++ ) {

		if ( cross( corners[ i ], corners[ ( i + 1 ) % 4 ], polygon[ j ], polygon[ ( j + 1 ) % n ] ) ) return true;

	}

	return false;

}

// Zones an item is told of on top of the one it's in: over the tiebacks, and spoil in the band a
// shored side holds. The others go in order, the first only: in the cut, a stockpile inside the
// spoil set-back, within the adjacent band.
const ALSO = [ 'anchors', 'surcharge' ];
const ORDER = [ 'cut', 'spoil', 'adjacent' ];
// Only piles of spoil count against the set-back and as a surcharge.
const SPOIL_ONLY = [ 'spoil', 'surcharge' ];

// What's placed where the pit reaches: items [ { name, kind, rect } ] (rect as above) against the
// zones: the first of ORDER it's in, and the ALSO zones (unless it's in the cut, which says it
// all). overlaps( a, b ): terrain.js rectsOverlap; a polygon pit's zones go by their outlines. [ { zone, side, name, level } ].
export function findConflicts( design, state, items, overlaps ) {

	const zones = zoneRects( design, state );
	const found = [];
	for ( const item of items ) {

		const hits = zones.filter( z => ( ! SPOIL_ONLY.includes( z.zone ) || item.kind === 'stockpile' ) && ( z.polygon ? rectMeetsPolygon( item.rect, z.polygon ) : overlaps( z.rect, item.rect ) ) );
		const first = hits.filter( h => ORDER.includes( h.zone ) ).sort( ( a, b ) => ORDER.indexOf( a.zone ) - ORDER.indexOf( b.zone ) )[ 0 ];
		const also = first?.zone === 'cut' ? [] : hits.filter( h => ALSO.includes( h.zone ) );
		for ( const hit of [ ...( first ? [ first ] : [] ), ...also ] ) found.push( { zone: hit.zone, side: hit.side ?? null, name: item.name, level: hit.zone === 'adjacent' ? 'note' : 'warn' } );

	}

	return found;

}

// The conflicts in a few sentences, grouped by zone, for the P panel and the card.
export function conflictsText( conflicts, design ) {

	const names = list => {

		const unique = [ ...new Set( list.map( c => c.name ) ) ];
		if ( unique.length <= 1 ) return unique.join( '' );
		return `${ unique.slice( 0, - 1 ).join( ', ' ) } and ${ unique[ unique.length - 1 ] }`;

	};

	const of = zone => conflicts.filter( c => c.zone === zone );
	const are = list => new Set( list.map( c => c.name ) ).size > 1 ? 'are' : 'is';
	const bySide = list => [ ...new Set( list.map( c => c.side ) ) ].sort().map( side => [ side, list.filter( c => c.side === side ) ] );
	// Shored, a structure in the adjacent band makes it a professional engineer's [P20] 20.78(2).
	const shored = design.plan.walls.length > 0 || design.geom.trench;
	const out = [];
	if ( of( 'cut' ).length ) out.push( `The cut reaches ${ names( of( 'cut' ) ) }.` );
	for ( const [ side, list ] of bySide( of( 'anchors' ) ) ) out.push( `Tiebacks on side ${ side } run under ${ names( list ) }: consent, or steeper or shorter anchors (FHWA GEC 4 5.3.6).` );
	const spoil = of( 'spoil' );
	if ( spoil.length ) out.push( `${ names( spoil ) } ${ are( spoil ) } inside the spoil set-back (${ ( design.quantities.trench ? SPOIL_TRENCH : SPOIL_OTHER ).toFixed( 1 ) } m, WorkSafeBC 20.90).` );
	for ( const [ side, list ] of bySide( of( 'surcharge' ) ) ) out.push( `${ names( list ) } ${ are( list ) } beside the shoring on side ${ side }: over 0.6 m deep on average, the shoring must allow for it (WorkSafeBC 20.86).` );
	const adjacent = of( 'adjacent' );
	if ( adjacent.length ) out.push( `Within ${ design.geom.depth.toFixed( 1 ) } m of the toe (adjacent): ${ names( adjacent ) }. A structure there means ${ shored ? 'a PE\'s written instructions, as it\'s shored (WorkSafeBC 20.78(1)(b), (2))' : 'a QRP\'s written instructions (WorkSafeBC 20.78(1)(b))' }.` );
	// The ground beyond a side, as the map has it (excavation-section.js groundSlopes).
	for ( const c of of( 'ground' ) ) out.push( `The ground beyond side ${ c.side } ${ c.name } steeper than 1 in 3 (as the map has it): a QRP's written instructions, a PE's with support (WorkSafeBC 20.78(1)(d), (2)).` );
	return out.join( ' ' );

}
