// What a site markup is (markups.js), as plain numbers and words: its params as kept and saved,
// what a dimension measures and how its length is written, and the little bits of geometry the
// drawing tools share. No three.js, so Node tests and the MCP server (worker/drive/mcp.js) can
// import it.
//
// A markup's params:
//   type: 'dimension' | 'arrow' | 'note'
//   points: [ [ east, north, up ], ... ] metres from its origin, in its own frame, to the
//           millimetre (a point snapped to a corner is the corner: snaps.js)
//   text: the arrow's or note's words
//   colour: 'red' | 'amber' | 'blue' | 'green' | 'white', or 'layer': its drawing layer's colour
//           (cad-layers.js; white on no layer)
//   offset: a dimension's line, metres to the left of A -> B (negative: right)
//   vertical: true for a height dimension
//   axis: 'east' | 'north' for a linear dimension (AutoCAD's DIMLINEAR): only the east-west or the
//         north-south distance; absent for an aligned one, along A -> B. A linear dimension's line
//         is `offset` north (east-west) or east (north-south) of A and B's middle
//   ends: 'arrows' for a dimension with closed arrowheads at its ends; absent for ticks
//   attach: [ { item: id, at: [ x, y, z ] } or null, ... ] (only when some point is pinned)

export const MARKUP = 'markup';
export const COLOURS = { red: '#ff453a', amber: '#ffb020', blue: '#3d9bff', green: '#34d06b', white: '#f4f7fa' };
// A markup drawn in its drawing layer's colour (layers.js), as AutoCAD's ByLayer.
export const BY_LAYER = 'layer';
export const TYPES = [ 'dimension', 'arrow', 'note' ];
export const DEFAULT_COLOUR = { dimension: 'white', arrow: 'red', note: 'blue' };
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

// How many points each type has.
export function pointCount( type ) {

	return type === 'note' ? 1 : 2;

}

export function normalizeMarkup( p ) {

	const type = TYPES.includes( p.type ) ? p.type : 'note';
	const count = pointCount( type );
	const points = ( Array.isArray( p.points ) ? p.points : [] )
		.filter( pt => Array.isArray( pt ) && finite( pt[ 0 ] ) && finite( pt[ 1 ] ) )
		.slice( 0, count )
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

	const places = Math.max( 0, Math.min( 4, Math.round( - Math.log10( precision > 0 ? precision : PRECISION ) ) ) );
	return `${ metres.toFixed( places ) } m`;

}

// A markup's name as the editor and the Show panel give it.
export function markupName( params ) {

	if ( params.type === 'dimension' ) return params.vertical ? 'Height' : 'Dimension';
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
