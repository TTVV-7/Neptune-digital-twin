// What a site markup is (markups.js), as plain numbers and words: its params as kept and saved,
// what a dimension measures and how its length is written, and the little bits of geometry the
// drawing tools share. No three.js, so Node tests and the MCP server (worker/drive/mcp.js) can
// import it.
//
// A markup's params:
//   type: 'dimension' | 'arrow' | 'note'
//   points: [ [ east, north, up ], ... ] metres from its origin, in its own frame
//   text: the arrow's or note's words
//   colour: 'red' | 'amber' | 'blue' | 'green' | 'white'
//   offset: a dimension's line, metres to the left of A -> B (negative: right)
//   vertical: true for a height dimension
//   attach: [ { item: id, at: [ x, y, z ] } or null, ... ] (only when some point is pinned)

export const MARKUP = 'markup';
export const COLOURS = { red: '#ff453a', amber: '#ffb020', blue: '#3d9bff', green: '#34d06b', white: '#f4f7fa' };
export const TYPES = [ 'dimension', 'arrow', 'note' ];
export const DEFAULT_COLOUR = { dimension: 'white', arrow: 'red', note: 'blue' };
export const MAX_TEXT = 500;
export const MAX_OFFSET = 1000;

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
		.map( pt => [ round( pt[ 0 ] ), round( pt[ 1 ] ), round( finite( pt[ 2 ] ) ? pt[ 2 ] : 0 ) ] );
	while ( points.length < count ) points.push( points.length ? [ points[ 0 ][ 0 ] + 5, points[ 0 ][ 1 ], points[ 0 ][ 2 ] ] : [ 0, 0, 0 ] );
	const out = {
		type,
		points,
		colour: COLOURS[ p.colour ] ? p.colour : DEFAULT_COLOUR[ type ],
		text: typeof p.text === 'string' ? p.text.slice( 0, MAX_TEXT ) : '',
	};
	// Only a dimension's mean anything, but every markup has them for the P panel (they're saved
	// only for a dimension: saveMarkup).
	out.offset = type === 'dimension' && finite( p.offset ) ? Math.max( - MAX_OFFSET, Math.min( MAX_OFFSET, round( p.offset ) ) ) : 0;
	out.vertical = type === 'dimension' && p.vertical === true;

	const pin = a => a && typeof a.item === 'string' && a.item && Array.isArray( a.at ) && a.at.length === 3 && a.at.every( finite );
	if ( Array.isArray( p.attach ) && p.attach.some( pin ) ) out.attach = points.map( ( _, i ) => pin( p.attach[ i ] ) ? { item: p.attach[ i ].item, at: p.attach[ i ].at.map( v => round( v, 3 ) ) } : null );
	return out;

}

// The params as saved: an arrow's or a note's without a dimension's offset and height flag.
export function saveMarkup( params ) {

	const out = { ...params };
	if ( out.type !== 'dimension' ) {

		delete out.offset;
		delete out.vertical;

	}

	return out;

}

// What a dimension measures (m): on plan, or the difference in height. Null for the others.
export function measure( params ) {

	if ( params.type !== 'dimension' ) return null;
	const [ a, b ] = params.points;
	return params.vertical ? Math.abs( b[ 2 ] - a[ 2 ] ) : Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );

}

export function formatLength( metres ) {

	return `${ metres.toFixed( 1 ) } m`;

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
