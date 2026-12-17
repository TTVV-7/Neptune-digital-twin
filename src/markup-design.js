import { feetInches, formatArea as unitsArea, isImperial } from './units.js';
// What a site markup is (markups.js), as plain numbers and words: its params as kept and saved,
// what a dimension measures and how its length is written, and the little bits of geometry the
// drawing tools share. No three.js, so Node tests and the MCP server (worker/drive/mcp.js) can
// import it.
//
// A markup's params:
//   type: 'dimension' | 'arrow' | 'note', or drafting: 'line' | 'polyline' | 'arc' | 'circle' |
//         'rectangle'
//   points: [ [ east, north, up ], ... ] metres from its origin, in its own frame, to the
//           millimetre (a point snapped to a corner is the corner: snaps.js): a line's two ends; a
//           polyline's points, two or more; an arc's start, a point on it and its end (AutoCAD's
//           three-point ARC); a circle's centre and a point on it; a rectangle's opposite corners
//           (its sides east-west and north-south in its own frame)
//   text: the arrow's or note's words
//   colour: 'red' | 'amber' | 'blue' | 'green' | 'white', or 'layer': its drawing layer's colour
//           (cad-layers.js; white on no layer)
//   offset: a dimension's line, metres to the left of A -> B (negative: right)
//   vertical: true for a height dimension
//   axis: 'east' | 'north' for a linear dimension (AutoCAD's DIMLINEAR): only the east-west or the
//         north-south distance; absent for an aligned one, along A -> B. A linear dimension's line
//         is `offset` north (east-west) or east (north-south) of A and B's middle
//   ends: 'arrows' for a dimension with closed arrowheads at its ends; absent for ticks
//   weight: 'thin' | 'thick' for a drafted line; absent for medium
//   style: 'dashed' for a drafted line; absent for solid
//   closed: true for a polyline whose last point joins its first (a polygon)
//   label: true for a drafted shape with its length (or area, sides or radius) written on it
//   attach: [ { item: id, at: [ x, y, z ] } or null, ... ] (only when some point is pinned)

export const MARKUP = 'markup';
export const COLOURS = { red: '#ff453a', amber: '#ffb020', blue: '#3d9bff', green: '#34d06b', white: '#f4f7fa' };
// A markup drawn in its drawing layer's colour (layers.js), as AutoCAD's ByLayer.
export const BY_LAYER = 'layer';
// Drafting, as a CAD program's basic drawing commands (AutoCAD's LINE, PLINE, ARC, CIRCLE and
// RECTANG): plain lines in a colour, a weight and solid or dashed.
export const DRAFTING = [ 'line', 'polyline', 'arc', 'circle', 'rectangle' ];
export const TYPES = [ 'dimension', 'arrow', 'note', ...DRAFTING ];
export const DEFAULT_COLOUR = { dimension: 'white', arrow: 'red', note: 'blue', line: 'white', polyline: 'white', arc: 'white', circle: 'white', rectangle: 'white' };
// A drafted line's weights (medium, the default, isn't saved) and styles (solid isn't saved).
export const WEIGHTS = [ 'thin', 'medium', 'thick' ];
export const STYLES = [ 'solid', 'dashed' ];
// The most points a polyline has.
export const MAX_POINTS = 1000;
// How many short lines a whole circle is drawn as (an arc, as many for its share of one).
const CIRCLE_SEGMENTS = 72;
export const MAX_TEXT = 500;
export const MAX_OFFSET = 1000;
// What a linear dimension can measure along, and its ends other than ticks.
export const AXES = [ 'east', 'north' ];
export const ENDS = [ 'arrows' ];
// A dimension's third click within this many degrees of square off A -> B makes it aligned
// (dimensionLine), and a linear one measures at least this much (m): tool defaults.
const ALIGNED_WITHIN = 30;
const MIN_LINEAR = 0.05;
// What a length is written to by default (m): a tenth of a metre, as dimensions always were.
export const PRECISION = 0.1;

const round = ( v, places = 2 ) => Math.round( v * 10 ** places ) / 10 ** places;
const finite = v => typeof v === 'number' && Number.isFinite( v );

// How many points each type has (a polyline: at least this many).
export function pointCount( type ) {

	return type === 'note' ? 1 : type === 'arc' ? 3 : 2;

}

// Whether a type is a drafted line (a line, polyline, arc, circle or rectangle).
export function isDrafting( type ) {

	return DRAFTING.includes( type );

}

export function normalizeMarkup( p ) {

	const type = TYPES.includes( p.type ) ? p.type : 'note';
	const count = pointCount( type );
	const points = ( Array.isArray( p.points ) ? p.points : [] )
		.filter( pt => Array.isArray( pt ) && finite( pt[ 0 ] ) && finite( pt[ 1 ] ) )
		.slice( 0, type === 'polyline' ? MAX_POINTS : count )
		.map( pt => [ round( pt[ 0 ], 3 ), round( pt[ 1 ], 3 ), round( finite( pt[ 2 ] ) ? pt[ 2 ] : 0, 3 ) ] );
	while ( points.length < count ) points.push( points.length ? [ points[ 0 ][ 0 ] + 5, points[ 0 ][ 1 ], points[ 0 ][ 2 ] ] : [ 0, 0, 0 ] );
	const out = {
		type,
		points,
		colour: COLOURS[ p.colour ] || p.colour === BY_LAYER ? p.colour : DEFAULT_COLOUR[ type ],
		text: typeof p.text === 'string' ? p.text.slice( 0, MAX_TEXT ) : '',
	};
	// Only a dimension's mean anything, but every markup has them for the P panel (they're saved
	// only for a dimension: saveMarkup).
	out.offset = type === 'dimension' && finite( p.offset ) ? Math.max( - MAX_OFFSET, Math.min( MAX_OFFSET, round( p.offset ) ) ) : 0;
	out.vertical = type === 'dimension' && p.vertical === true;
	// Kept only where they mean something, so a dimension from before them saves as it was.
	if ( type === 'dimension' && ! out.vertical && AXES.includes( p.axis ) ) out.axis = p.axis;
	if ( type === 'dimension' && ENDS.includes( p.ends ) ) out.ends = p.ends;
	// A drafted line's weight and style, whether a polyline is closed and whether its figure is
	// written on it, kept too only when they aren't the default.
	if ( isDrafting( type ) ) {

		if ( WEIGHTS.includes( p.weight ) && p.weight !== 'medium' ) out.weight = p.weight;
		if ( p.style === 'dashed' ) out.style = 'dashed';
		if ( type === 'polyline' && p.closed === true && points.length > 2 ) out.closed = true;
		if ( p.label === true ) out.label = true;

	}

	const pin = a => a && typeof a.item === 'string' && a.item && Array.isArray( a.at ) && a.at.length === 3 && a.at.every( finite );
	if ( Array.isArray( p.attach ) && p.attach.some( pin ) ) out.attach = points.map( ( _, i ) => pin( p.attach[ i ] ) ? { item: p.attach[ i ].item, at: p.attach[ i ].at.map( v => round( v, 3 ) ) } : null );
	return out;

}

// The params as saved: an arrow's or a note's without a dimension's offset and height flag, and
// a dimension's axis and ends only when it has them.
export function saveMarkup( params ) {

	const out = { ...params };
	if ( out.type !== 'dimension' ) {

		delete out.offset;
		delete out.vertical;

	}

	if ( out.type !== 'dimension' || ! AXES.includes( out.axis ) ) delete out.axis;
	if ( out.type !== 'dimension' || ! ENDS.includes( out.ends ) ) delete out.ends;
	// A drafted line has no words.
	if ( isDrafting( out.type ) ) delete out.text;

	return out;

}

// What a dimension measures (m): on plan (only east-west or north-south, for a linear one), or the
// difference in height. Null for the others.
export function measure( params ) {

	if ( params.type !== 'dimension' ) return null;
	const [ a, b ] = params.points;
	if ( params.vertical ) return Math.abs( b[ 2 ] - a[ 2 ] );
	if ( params.axis === 'east' ) return Math.abs( b[ 0 ] - a[ 0 ] );
	if ( params.axis === 'north' ) return Math.abs( b[ 1 ] - a[ 1 ] );
	return Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );

}

// A length as a label says it: to a tenth of a metre, or to the precision given (0.01, 0.001 m).
export function formatLength( metres, precision = PRECISION ) {

	// In feet and inches where the person works in imperial (units.js; always metric in the Worker).
	if ( isImperial() ) return feetInches( metres );
	const places = Math.max( 0, Math.min( 4, Math.round( - Math.log10( precision > 0 ? precision : PRECISION ) ) ) );
	return `${ metres.toFixed( places ) } m`;

}

// A markup's name as the editor and the Show panel give it.
export function markupName( params ) {

	if ( params.type === 'dimension' ) return params.vertical ? 'Height' : 'Dimension';
	if ( isDrafting( params.type ) ) return params.type.charAt( 0 ).toUpperCase() + params.type.slice( 1 );
	return params.type === 'arrow' ? 'Arrow' : 'Note';

}

// B squared to A: due east or west of it, or due north or south, whichever it's nearer.
export function squareTo( a, b ) {

	return Math.abs( b.east - a.east ) >= Math.abs( b.north - a.north ) ? { ...b, north: a.north } : { ...b, east: a.east };

}

// How far p is to the left of the line A -> B on plan (negative: to the right).
export function offsetFrom( a, b, p ) {

	const de = b.east - a.east;
	const dn = b.north - a.north;
	const length = Math.hypot( de, dn );
	if ( length < 1e-6 ) return 0;
	return ( ( p.east - a.east ) * - dn + ( p.north - a.north ) * de ) / length;

}

// Where a dimension's line goes for its third click at p (A, B and p: { east, north }): within 30°
// of square off A -> B it's aligned, `offset` to the left of A -> B; otherwise linear, as AutoCAD's
// DIMLINEAR picks: measuring east-west when the pointer has gone more north or south of A and B's
// middle than east or west (its line `offset` north of the middle), else north-south (`offset`
// east). Linear only where it measures something. { axis: 'east' | 'north' | null, offset }.
export function dimensionLine( a, b, p ) {

	const de = b.east - a.east, dn = b.north - a.north;
	const length = Math.hypot( de, dn );
	const ve = p.east - ( a.east + b.east ) / 2, vn = p.north - ( a.north + b.north ) / 2;
	const aligned = { axis: null, offset: offsetFrom( a, b, p ) };
	if ( length < 1e-6 || Math.hypot( ve, vn ) < 1e-6 ) return aligned;
	const along = Math.abs( ve * de + vn * dn ) / length;
	const across = Math.abs( vn * de - ve * dn ) / length;
	if ( Math.atan2( along, across ) <= ALIGNED_WITHIN * Math.PI / 180 ) return aligned;
	const axis = Math.abs( vn ) >= Math.abs( ve ) ? 'east' : 'north';
	if ( Math.abs( axis === 'east' ? de : dn ) < MIN_LINEAR ) return aligned;
	return { axis, offset: axis === 'east' ? vn : ve };

}

// An area as a label says it, to the same places as a length: "120.5 m²".
export function formatArea( squareMetres, precision = PRECISION ) {

	if ( isImperial() ) return unitsArea( squareMetres, 1 );
	return formatLength( squareMetres, precision ).replace( / m$/, ' m²' );

}

// The circle through three points on plan ([ east, north, ... ]), as an arc from a through b to c:
// { centre: [ east, north ], radius, start (radians, anticlockwise from east), sweep (radians,
// anticlockwise positive) }, or null if they're in a line (or two are in the same place).
export function arcThrough( a, b, c ) {

	const d = 2 * ( a[ 0 ] * ( b[ 1 ] - c[ 1 ] ) + b[ 0 ] * ( c[ 1 ] - a[ 1 ] ) + c[ 0 ] * ( a[ 1 ] - b[ 1 ] ) );
	const span = Math.max( Math.hypot( c[ 0 ] - a[ 0 ], c[ 1 ] - a[ 1 ] ), Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) );
	const near = Math.min( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), Math.hypot( c[ 0 ] - b[ 0 ], c[ 1 ] - b[ 1 ] ), Math.hypot( c[ 0 ] - a[ 0 ], c[ 1 ] - a[ 1 ] ) );
	if ( near < 1e-6 || Math.abs( d ) < 1e-3 * span * span ) return null;
	const sq = p => p[ 0 ] * p[ 0 ] + p[ 1 ] * p[ 1 ];
	const e = ( sq( a ) * ( b[ 1 ] - c[ 1 ] ) + sq( b ) * ( c[ 1 ] - a[ 1 ] ) + sq( c ) * ( a[ 1 ] - b[ 1 ] ) ) / d;
	const n = ( sq( a ) * ( c[ 0 ] - b[ 0 ] ) + sq( b ) * ( a[ 0 ] - c[ 0 ] ) + sq( c ) * ( b[ 0 ] - a[ 0 ] ) ) / d;
	const angle = p => Math.atan2( p[ 1 ] - n, p[ 0 ] - e );
	const turn = v => ( ( v % ( 2 * Math.PI ) ) + 2 * Math.PI ) % ( 2 * Math.PI );
	const start = angle( a );
	const toEnd = turn( angle( c ) - start );
	// Anticlockwise from a to c if b is on the way; else clockwise.
	const sweep = turn( angle( b ) - start ) < toEnd ? toEnd : toEnd - 2 * Math.PI;
	return { centre: [ e, n ], radius: Math.hypot( a[ 0 ] - e, a[ 1 ] - n ), start, sweep };

}

// A rectangle's four corners from two opposite ones, a and c ([ east, north, up ]), its sides
// east-west and north-south: a, then round to c and on. The corner beside a along east-west is at
// a's height, the other at c's.
export function rectangleCorners( a, c ) {

	return [ a, [ c[ 0 ], a[ 1 ], a[ 2 ] ], c, [ a[ 0 ], c[ 1 ], c[ 2 ] ] ];

}

// A drafted markup's lines, in its own frame: [ { points: [ [ east, north, up ], ... ], closed,
// smooth } ] (closed: the last point joins the first; smooth: the indexes of points along a curve,
// as snaps.js takes them). An arc's or a circle's are short lines round it, the arc's heights going
// evenly from its start to its end, the circle's at its centre's. An arc through three points in a
// line is the line from its start to its end. Empty for a dimension, an arrow or a note.
export function draftedLines( params ) {

	const pts = params.points;
	if ( params.type === 'line' ) return [ { points: pts.slice( 0, 2 ), closed: false } ];
	if ( params.type === 'polyline' ) return [ { points: pts, closed: params.closed === true && pts.length > 2 } ];
	if ( params.type === 'rectangle' ) return [ { points: rectangleCorners( pts[ 0 ], pts[ 1 ] ), closed: true } ];
	if ( params.type === 'circle' ) {

		const [ c, p ] = pts;
		const r = Math.hypot( p[ 0 ] - c[ 0 ], p[ 1 ] - c[ 1 ] );
		const points = Array.from( { length: CIRCLE_SEGMENTS }, ( _, i ) => {

			const t = i / CIRCLE_SEGMENTS * 2 * Math.PI;
			return [ c[ 0 ] + r * Math.cos( t ), c[ 1 ] + r * Math.sin( t ), c[ 2 ] ];

		} );
		return [ { points, closed: true, smooth: points.map( ( _, i ) => i ) } ];

	}

	if ( params.type === 'arc' ) {

		const [ a, b, c ] = pts;
		const arc = arcThrough( a, b, c );
		if ( ! arc ) return [ { points: [ a, c ], closed: false } ];
		const count = Math.max( 4, Math.ceil( Math.abs( arc.sweep ) / ( 2 * Math.PI ) * CIRCLE_SEGMENTS ) );
		const points = Array.from( { length: count + 1 }, ( _, i ) => {

			const t = arc.start + arc.sweep * i / count;
			return [ arc.centre[ 0 ] + arc.radius * Math.cos( t ), arc.centre[ 1 ] + arc.radius * Math.sin( t ), a[ 2 ] + ( c[ 2 ] - a[ 2 ] ) * i / count ];

		} );
		// Its ends exactly where they were clicked.
		points[ 0 ] = [ ...a ];
		points[ count ] = [ ...c ];
		return [ { points, closed: false, smooth: points.map( ( _, i ) => i ).slice( 1, - 1 ) } ];

	}

	return [];

}

// What a drafted markup comes to on plan: { length (m; a closed one's all the way round), area (m²,
// a closed one's, else null), radius (an arc's or a circle's, else null), width and height (a
// rectangle's, east-west and north-south, else null) }; null for the others.
export function measureDrafting( params ) {

	if ( ! isDrafting( params.type ) ) return null;
	const pts = params.points;
	const out = { length: 0, area: null, radius: null, width: null, height: null };
	if ( params.type === 'circle' ) {

		out.radius = Math.hypot( pts[ 1 ][ 0 ] - pts[ 0 ][ 0 ], pts[ 1 ][ 1 ] - pts[ 0 ][ 1 ] );
		out.length = 2 * Math.PI * out.radius;
		out.area = Math.PI * out.radius * out.radius;
		return out;

	}

	if ( params.type === 'arc' ) {

		const arc = arcThrough( ...pts );
		if ( arc ) {

			out.radius = arc.radius;
			out.length = arc.radius * Math.abs( arc.sweep );

		} else out.length = Math.hypot( pts[ 2 ][ 0 ] - pts[ 0 ][ 0 ], pts[ 2 ][ 1 ] - pts[ 0 ][ 1 ] );
		return out;

	}

	const [ { points, closed } ] = draftedLines( params );
	const n = points.length;
	for ( let i = 0; i < ( closed ? n : n - 1 ); i ++ ) out.length += Math.hypot( points[ ( i + 1 ) % n ][ 0 ] - points[ i ][ 0 ], points[ ( i + 1 ) % n ][ 1 ] - points[ i ][ 1 ] );
	if ( closed ) {

		// The shoelace formula, on plan.
		let twice = 0;
		for ( let i = 0; i < n; i ++ ) twice += points[ i ][ 0 ] * points[ ( i + 1 ) % n ][ 1 ] - points[ ( i + 1 ) % n ][ 0 ] * points[ i ][ 1 ];
		out.area = Math.abs( twice ) / 2;

	}

	if ( params.type === 'rectangle' ) {

		out.width = Math.abs( pts[ 1 ][ 0 ] - pts[ 0 ][ 0 ] );
		out.height = Math.abs( pts[ 1 ][ 1 ] - pts[ 0 ][ 1 ] );

	}

	return out;

}

// What a drafted markup's label says: a rectangle its sides ("12.0 × 8.0 m"), a circle its radius
// ("R 5.0 m"), a closed polyline its area ("120.5 m²"), a line, an open polyline or an arc its
// length. '' for the others.
export function draftingLabel( params, precision = PRECISION ) {

	const m = measureDrafting( params );
	if ( ! m ) return '';
	if ( params.type === 'rectangle' ) return `${ formatLength( m.width, precision ).replace( / m$/, '' ) } × ${ formatLength( m.height, precision ) }`;
	if ( params.type === 'circle' ) return `R ${ formatLength( m.radius, precision ) }`;
	if ( m.area !== null ) return formatArea( m.area, precision );
	return formatLength( m.length, precision );

}

// What object snaps (snaps.js) find on a markup, in its own frame: its lines ([ { points, closed,
// smooth } ]: a dimension's, an arrow's or a note's through its points), the centres of an arc, a
// circle or a rectangle, and an arc's middle ([ east, north, up ] each).
export function markupSnapShapes( params ) {

	if ( ! isDrafting( params.type ) ) return { lines: [ { points: params.points, closed: false } ], centres: [], mids: [] };
	const lines = draftedLines( params );
	const centres = [];
	const mids = [];
	const pts = params.points;
	if ( params.type === 'circle' ) centres.push( pts[ 0 ] );
	if ( params.type === 'rectangle' ) centres.push( pts[ 0 ].map( ( v, k ) => ( v + pts[ 1 ][ k ] ) / 2 ) );
	if ( params.type === 'arc' ) {

		const arc = arcThrough( ...pts );
		if ( arc ) {

			const up = ( pts[ 0 ][ 2 ] + pts[ 2 ][ 2 ] ) / 2;
			const t = arc.start + arc.sweep / 2;
			centres.push( [ ...arc.centre, up ] );
			mids.push( [ arc.centre[ 0 ] + arc.radius * Math.cos( t ), arc.centre[ 1 ] + arc.radius * Math.sin( t ), up ] );

		}

	}

	return { lines, centres, mids };

}
