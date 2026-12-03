// A solid made from plan outlines: one or more tiers, each an outline (any simple polygon) extruded
// between two heights, with optional 45° chamfers on its top edges, its bottom edges and its
// vertical corners. An extruded pour (extrude-design.js) and an existing structure
// (existing-design.js) are drawn and measured with it: an L-shaped, notched block is two tiers,
// the full L to the notch and the notched L above it.
//
// Plain data, no scene, no DOM and no three.js: the editor, the MCP server and the tests use the
// same numbers. Points are metres in the item's frame ([ u, v ]: east and north as if it faced
// north); a tier's from and to are metres above the element's bottom.
//
// Volumes are exact for straight 45° chamfers: the vertical chamfer cuts each convex corner (an
// inside corner keeps its square), and the outline then moved in by t at 45° has area
// A(t) = A - L t + K t², K the sum over its corners of tan( turn / 2 ) (turn: how far the outline
// turns there, negative at an inside corner), so a top chamfer c takes L c² / 2 - K c³ / 3 off.
// The top chamfer is on the top edges of the tiers that reach the element's top, the bottom chamfer
// on the bottom edges of those at its bottom; a step's own edges (a notch's floor) are square.

import { MAX_POINTS, MIN_POINTS, isSimple } from './polygon.js';

// The extruded pour's kind (extrude-design.js).
export const EXTRUDE = 'extrude';
// Chamfers: at most this (m), and at most this share of a tier's height together (tool default).
export const CHAMFER_MOST = 0.5;
// At most this many tiers.
export const MOST_TIERS = 8;

// Signed area (anticlockwise positive).
export function signedArea( points ) {

	let a = 0;
	for ( let i = 0; i < points.length; i ++ ) {

		const p = points[ i ], q = points[ ( i + 1 ) % points.length ];
		a += p[ 0 ] * q[ 1 ] - q[ 0 ] * p[ 1 ];

	}

	return a / 2;

}

// [ [ u, v ] ] anticlockwise.
export function anticlockwise( points ) {

	return signedArea( points ) < 0 ? [ ...points ].reverse() : points;

}

// The outline's corners' turns (radians, anticlockwise outline: positive convex), and its K.
function turns( points ) {

	const ring = anticlockwise( points );
	const n = ring.length;
	return ring.map( ( p, i ) => {

		const prev = ring[ ( i + n - 1 ) % n ], next = ring[ ( i + 1 ) % n ];
		const a = Math.atan2( p[ 1 ] - prev[ 1 ], p[ 0 ] - prev[ 0 ] );
		const b = Math.atan2( next[ 1 ] - p[ 1 ], next[ 0 ] - p[ 0 ] );
		let t = b - a;
		while ( t > Math.PI ) t -= 2 * Math.PI;
		while ( t < - Math.PI ) t += 2 * Math.PI;
		return t;

	} );

}

// { area, perimeter, k }: what A(t) = area - perimeter t + k t² needs.
export function insetTerms( points ) {

	let perimeter = 0;
	for ( let i = 0; i < points.length; i ++ ) {

		const p = points[ i ], q = points[ ( i + 1 ) % points.length ];
		perimeter += Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] );

	}

	return { area: Math.abs( signedArea( points ) ), perimeter, k: turns( points ).reduce( ( sum, t ) => sum + Math.tan( t / 2 ), 0 ) };

}

// The outline with each convex corner cut by a 45°-ish chamfer `leg` m along each edge (an inside
// corner kept), anticlockwise. A leg longer than a third of an edge is cut to that.
export function cutCorners( points, leg ) {

	const ring = anticlockwise( points );
	if ( ! ( leg > 0 ) ) return ring;
	const n = ring.length;
	const t = turns( ring );
	const out = [];
	for ( let i = 0; i < n; i ++ ) {

		const p = ring[ i ];
		if ( t[ i ] <= 1e-6 ) {

			out.push( [ p[ 0 ], p[ 1 ] ] );
			continue;

		}

		const prev = ring[ ( i + n - 1 ) % n ], next = ring[ ( i + 1 ) % n ];
		const l1 = Math.hypot( p[ 0 ] - prev[ 0 ], p[ 1 ] - prev[ 1 ] ), l2 = Math.hypot( next[ 0 ] - p[ 0 ], next[ 1 ] - p[ 1 ] );
		const d = Math.min( leg, l1 / 3, l2 / 3 );
		out.push( [ p[ 0 ] + ( prev[ 0 ] - p[ 0 ] ) / l1 * d, p[ 1 ] + ( prev[ 1 ] - p[ 1 ] ) / l1 * d ] );
		out.push( [ p[ 0 ] + ( next[ 0 ] - p[ 0 ] ) / l2 * d, p[ 1 ] + ( next[ 1 ] - p[ 1 ] ) / l2 * d ] );

	}

	return out;

}

// The outline moved in by t (at 45°, mitred), anticlockwise.
export function insetBy( points, t ) {

	const ring = anticlockwise( points );
	if ( ! ( t > 0 ) ) return ring.map( p => [ ...p ] );
	const n = ring.length;
	return ring.map( ( p, i ) => {

		const prev = ring[ ( i + n - 1 ) % n ], next = ring[ ( i + 1 ) % n ];
		const inward = ( a, b ) => {

			const l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
			return [ - ( b[ 1 ] - a[ 1 ] ) / l, ( b[ 0 ] - a[ 0 ] ) / l ];

		};
		const n1 = inward( prev, p ), n2 = inward( p, next );
		const dot = n1[ 0 ] * n2[ 0 ] + n1[ 1 ] * n2[ 1 ];
		const k = t / ( 1 + dot );
		return [ p[ 0 ] + ( n1[ 0 ] + n2[ 0 ] ) * k, p[ 1 ] + ( n1[ 1 ] + n2[ 1 ] ) * k ];

	} );

}

// Whether moving the outline in by t keeps it the same shape (no edge turned inside out): each edge
// still as long or longer than nothing, the way it went.
export function insetHolds( points, t ) {

	if ( ! ( t > 0 ) ) return true;
	const ring = anticlockwise( points );
	const moved = insetBy( ring, t );
	const n = ring.length;
	for ( let i = 0; i < n; i ++ ) {

		const [ a, b ] = [ ring[ i ], ring[ ( i + 1 ) % n ] ];
		const [ c, d ] = [ moved[ i ], moved[ ( i + 1 ) % n ] ];
		if ( ( b[ 0 ] - a[ 0 ] ) * ( d[ 0 ] - c[ 0 ] ) + ( b[ 1 ] - a[ 1 ] ) * ( d[ 1 ] - c[ 1 ] ) <= 0 ) return false;

	}

	return isSimple( moved, 0 ) && signedArea( moved ) > 0;

}

// --- tiers ---------------------------------------------------------------------------------------

// [ [ u, v ], ... ] to the centimetre, without repeats or a closing repeat, at most MAX_POINTS; null
// if it isn't a simple outline of three corners or more.
export function outlineOf( list ) {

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
	return out.length >= MIN_POINTS && isSimple( out ) ? out : null;

}

// Steps as kept: [ { points, from, to } ], each a simple outline, from under to (m above the
// element's bottom, to the millimetre, 0 to 100), at most MOST_TIERS; [] for none or junk.
export function stepsOf( list ) {

	if ( ! Array.isArray( list ) ) return [];
	const out = [];
	for ( const s of list ) {

		if ( out.length >= MOST_TIERS || ! s || typeof s !== 'object' ) continue;
		const points = outlineOf( s.points );
		const [ from, to ] = [ Number( s.from ), Number( s.to ) ];
		if ( ! points || ! Number.isFinite( from ) || ! Number.isFinite( to ) ) continue;
		const [ a, b ] = [ round( Math.min( 100, Math.max( 0, from ) ), 3 ), round( Math.min( 100, Math.max( 0, to ) ), 3 ) ];
		if ( b - a < 0.01 ) continue;
		out.push( { points, from: a, to: b } );

	}

	return out;

}

// The tiers of an element: its steps, or its outline from 0 to its height.
export function tiersOf( params ) {

	return params.steps?.length ? params.steps.map( s => ( { points: s.points, from: s.from, to: s.to } ) ) : [ { points: params.points, from: 0, to: params.height } ];

}

// Chamfers as kept: { top, bottom, vertical } (m, to the millimetre, 0 to CHAMFER_MOST).
export function chamferOf( p = {} ) {

	const one = v => {

		const n = Number( v );
		return Number.isFinite( n ) && n > 0 ? round( Math.min( CHAMFER_MOST, n ), 3 ) : 0;

	};
	return { top: one( p.chamferTop ), bottom: one( p.chamferBottom ), vertical: one( p.chamferVertical ) };

}

const hasChamfer = c => c.top > 0 || c.bottom > 0 || c.vertical > 0;

// Each tier as it's measured and drawn: { points (as given), ring (anticlockwise, its vertical
// corners cut), from, to, top (its top chamfer), bottom (its bottom chamfer), terms }.
export function solidTiers( tiers, chamfer = { top: 0, bottom: 0, vertical: 0 } ) {

	const low = Math.min( ...tiers.map( t => t.from ) );
	const high = Math.max( ...tiers.map( t => t.to ) );
	return tiers.map( tier => {

		const ring = cutCorners( tier.points, chamfer.vertical );
		const h = tier.to - tier.from;
		let top = Math.abs( tier.to - high ) < 1e-6 ? chamfer.top : 0;
		let bottom = Math.abs( tier.from - low ) < 1e-6 ? chamfer.bottom : 0;
		// Never more than the tier's height between them.
		if ( top + bottom > h ) {

			const k = h / ( top + bottom );
			[ top, bottom ] = [ top * k, bottom * k ];

		}

		return { points: tier.points, ring, from: tier.from, to: tier.to, top, bottom, terms: insetTerms( ring ) };

	} );

}

// The plan area of a tier's section t m in from its outline.
const areaAt = ( terms, t ) => terms.area - terms.perimeter * t + terms.k * t * t;
const integral = ( terms, t ) => terms.area * t - terms.perimeter * t * t / 2 + terms.k * t * t * t / 3;

// A tier's volume between heights za and zb (m above the element's bottom), exact.
export function tierVolume( tier, za = - Infinity, zb = Infinity ) {

	const [ a, b ] = [ Math.max( za, tier.from ), Math.min( zb, tier.to ) ];
	if ( b <= a ) return 0;
	const { terms } = tier;
	let v = 0;
	// The bottom chamfer: t from tier.bottom down to 0 as y rises through it.
	const y1 = tier.from + tier.bottom;
	if ( tier.bottom > 0 && a < y1 ) {

		const [ ya, yb ] = [ a, Math.min( b, y1 ) ];
		v += integral( terms, y1 - ya ) - integral( terms, y1 - yb );

	}

	// The middle, square.
	const y2 = tier.to - tier.top;
	const [ ma, mb ] = [ Math.max( a, y1 ), Math.min( b, y2 ) ];
	if ( mb > ma ) v += terms.area * ( mb - ma );
	// The top chamfer: t from 0 up to tier.top.
	if ( tier.top > 0 && b > y2 ) {

		const [ ya, yb ] = [ Math.max( a, y2 ), b ];
		v += integral( terms, yb - y2 ) - integral( terms, ya - y2 );

	}

	return v;

}

// The solid's volume between two heights above its bottom (all of it by default).
export function solidVolume( solid, za = - Infinity, zb = Infinity ) {

	return solid.reduce( ( sum, tier ) => sum + tierVolume( tier, za, zb ), 0 );

}

// A tier's section area at height y (its outline moved in by the chamfer there).
export function tierAreaAt( tier, y ) {

	if ( y < tier.from || y > tier.to ) return 0;
	const t = Math.max( 0, tier.from + tier.bottom - y ) + Math.max( 0, y - ( tier.to - tier.top ) );
	return areaAt( tier.terms, t );

}

// The rings a tier is drawn with, bottom to top: [ { y, ring } ] (y above the element's bottom),
// its chamfers' insets at their edges.
export function tierRings( tier ) {

	const out = [];
	if ( tier.bottom > 0 ) out.push( { y: tier.from, ring: insetBy( tier.ring, tier.bottom ) } );
	out.push( { y: tier.from + tier.bottom, ring: tier.ring } );
	out.push( { y: tier.to - tier.top, ring: tier.ring } );
	if ( tier.top > 0 ) out.push( { y: tier.to, ring: insetBy( tier.ring, tier.top ) } );
	return out;

}

// Whether two tiers that share height overlap on plan (an edge crossing another, or a corner of one
// inside the other): they'd count the same concrete twice.
export function tiersOverlap( a, b ) {

	if ( Math.min( a.to, b.to ) - Math.max( a.from, b.from ) < 1e-3 ) return false;
	const inside = ( ring, [ x, y ] ) => {

		let odd = false;
		for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

			const [ xi, yi ] = ring[ i ], [ xj, yj ] = ring[ j ];
			if ( ( yi > y ) !== ( yj > y ) && x < ( xj - xi ) * ( y - yi ) / ( yj - yi ) + xi ) odd = ! odd;

		}

		return odd;

	};
	const mid = ( p, q ) => [ ( p[ 0 ] + q[ 0 ] ) / 2, ( p[ 1 ] + q[ 1 ] ) / 2 ];
	const probes = ring => ring.flatMap( ( p, i ) => {

		const q = ring[ ( i + 1 ) % ring.length ];
		const m = mid( p, q );
		// Just inside each edge's middle.
		const c = ring.reduce( ( s, r ) => [ s[ 0 ] + r[ 0 ] / ring.length, s[ 1 ] + r[ 1 ] / ring.length ], [ 0, 0 ] );
		return [ [ m[ 0 ] + ( c[ 0 ] - m[ 0 ] ) * 0.01, m[ 1 ] + ( c[ 1 ] - m[ 1 ] ) * 0.01 ] ];

	} );
	const [ ra, rb ] = [ anticlockwise( a.points ), anticlockwise( b.points ) ];
	return probes( ra ).some( p => inside( rb, p ) ) || probes( rb ).some( p => inside( ra, p ) );

}

// What an element is: { tiers (solidTiers), outline: [ its first tier's outline ], area (on plan,
// the largest of its tiers'), perimeter (its first tier's), volume (exact), height (its top over its
// bottom), chamfer, stepped (more than one tier) }.
export function solidShape( params ) {

	const tiers = tiersOf( params );
	const chamfer = chamferOf( params );
	const solid = solidTiers( tiers, chamfer );
	const height = Math.max( ...tiers.map( t => t.to ) );
	const plain = tiers.length === 1 && ! hasChamfer( chamfer );
	const first = insetTerms( tiers[ 0 ].points );
	return {
		tiers: solid,
		outline: [ tiers[ 0 ].points ],
		area: Math.max( ...tiers.map( t => Math.abs( signedArea( t.points ) ) ) ),
		perimeter: first.perimeter,
		// A plain prism exactly as it always was: its area times its height.
		volume: plain ? first.area * height : solidVolume( solid ),
		height,
		chamfer,
		stepped: tiers.length > 1,
	};

}

// The tiers a cut at `at` (m over its bottom) goes through: those it's within, or where it's on a
// step (between tiers), the tiers just below it.
export function cutTiers( tiers, at ) {

	const within = tiers.filter( t => at > t.from + 1e-9 && at < t.to - 1e-9 );
	return within.length ? within : tiers.filter( t => at > t.from + 1e-9 && Math.abs( at - t.to ) <= 1e-9 );

}

// A tier's levels for a section (site-section.js's concrete tiers): { points, bottom, top,
// chamfer: { top, bottom } } with bottom its from plus `base`.
export function sectionTiers( shape, base ) {

	return shape.tiers.map( t => ( { points: t.points, bottom: base + t.from, top: base + t.to, chamfer: { top: t.top, bottom: t.bottom } } ) );

}

// One tier as concrete-design.js's pourShape gives a pour (its outline from 0 to its height, every
// vertical face formed): for against-design.js, tier by tier.
export function extrudePourShape( params ) {

	const terms = insetTerms( params.points );
	const height = params.height;
	return { length: terms.perimeter, area: terms.area, volume: terms.area * height, contact: terms.perimeter * height, perimeter: terms.perimeter, ends: 0, outline: [ params.points ], legs: [], height };

}

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}
