// CAD edits to an outline drawn by its points (a pit's, earthworks.js; a flatten area's,
// flatten.js): edge lengths, the angle inside each corner, exact coordinates, and adding or taking
// out a point, as typed into the labels on the drawing (handles.js) and the points table in the P
// panel (placement.js). Points are [ [ u, v, ...rest ], ... ] in the item's own frame, as saved: u
// across to its right, v along to its front, from its middle. What comes after u and v (a flatten
// area's height at the point) is carried along. Edge i runs from point i to point i + 1 (the last
// to the first). Each edit gives { points }, to the centimetre as pointsOf has them, or
// { error: '<plain words>' } and nothing changes. No three.js, so Node tests can import it.

import { MAX_POINTS, MIN_POINTS, isSimple, winding } from './polygon.js';

// The shortest edge that can be typed in (m), and how far from the site point a point can be (m),
// as pointsOf keeps them.
export const MIN_EDGE = 0.01;
const REACH = 1000;
// How far outside the outline an edge's length is written (m).
const LABEL_GAP = 0.6;
const DEG = Math.PI / 180;

export const ERRORS = {
	cross: 'The edges would cross',
	short: `Too short: at least ${ MIN_EDGE } m`,
	few: `An outline keeps at least ${ MIN_POINTS } points`,
	many: `At most ${ MAX_POINTS } points`,
	far: `Too far: within ${ REACH } m of the site point`,
	angle: 'An angle from 1° to 359°',
	flipped: 'That angle would turn the outline inside out',
	number: 'Type a number',
};

const cm = v => Math.round( v * 100 ) / 100;
const at = ( points, i ) => points[ ( ( i % points.length ) + points.length ) % points.length ];

// The length of edge i (m).
export function edgeLength( points, i ) {

	const a = at( points, i ), b = at( points, i + 1 );
	return Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );

}

// The angle inside the outline at point i, in degrees, 0 to 360 (over 180 is an inside corner,
// as an L's), whichever way round the points go.
export function interiorAngle( points, i ) {

	const p = at( points, i ), prev = at( points, i - 1 ), next = at( points, i + 1 );
	const ax = prev[ 0 ] - p[ 0 ], ay = prev[ 1 ] - p[ 1 ];
	const bx = next[ 0 ] - p[ 0 ], by = next[ 1 ] - p[ 1 ];
	// Anticlockwise, the inside is to the left of each edge: from the edge out round to the one in.
	const turn = winding( points );
	const angle = Math.atan2( turn * ( bx * ay - by * ax ), bx * ax + by * ay ) / DEG;
	return ( angle + 360 ) % 360;

}

// Point i + 1 moved along edge i, from point i through where it was, to make the edge `length`
// long. Every other point stays.
export function setEdgeLength( points, i, length ) {

	if ( ! Number.isFinite( length ) ) return { error: ERRORS.number };
	if ( length < MIN_EDGE ) return { error: ERRORS.short };
	const n = points.length;
	const a = at( points, i ), b = at( points, i + 1 );
	const now = edgeLength( points, i );
	if ( now < 1e-9 ) return { error: ERRORS.short };
	const k = length / now;
	return checked( points, ( i + 1 ) % n, [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k ] );

}

// Point i + 1 turned about point i, keeping edge i's length, so the angle inside the outline at
// point i is `degrees`. Every other point stays.
export function setInteriorAngle( points, i, degrees ) {

	if ( ! Number.isFinite( degrees ) ) return { error: ERRORS.number };
	if ( degrees < 1 || degrees > 359 ) return { error: ERRORS.angle };
	const n = points.length;
	const p = at( points, i ), prev = at( points, i - 1 );
	const length = edgeLength( points, i );
	// The edge in (back to the point before), turned the other way from the inside by the angle.
	const back = Math.atan2( prev[ 1 ] - p[ 1 ], prev[ 0 ] - p[ 0 ] );
	const out = back - winding( points ) * degrees * DEG;
	const result = checked( points, ( i + 1 ) % n, [ p[ 0 ] + length * Math.cos( out ), p[ 1 ] + length * Math.sin( out ) ] );
	if ( result.error ) return result;
	// Simple, but round the other way (a triangle can't have a corner over 180°).
	if ( Math.abs( interiorAngle( result.points, i ) - degrees ) > 1 ) return { error: ERRORS.flipped };
	return result;

}

// Point i moved to [ u, v ].
export function movePoint( points, i, [ u, v ] ) {

	if ( ! Number.isFinite( u ) || ! Number.isFinite( v ) ) return { error: ERRORS.number };
	return checked( points, i, [ u, v ] );

}

// A point `t` of the way along edge i (halfway: 0.5), after point i. A height at both ends (a
// flatten area's) is taken that far between them.
export function insertPoint( points, i, t = 0.5 ) {

	const n = points.length;
	if ( n >= MAX_POINTS ) return { error: ERRORS.many };
	const a = at( points, i ), b = at( points, i + 1 );
	const point = [ cm( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t ), cm( a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ) ];
	if ( typeof a[ 2 ] === 'number' && typeof b[ 2 ] === 'number' ) point.push( cm( a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t ) );
	const j = ( i % n + n ) % n;
	const next = [ ...points.slice( 0, j + 1 ), point, ...points.slice( j + 1 ) ];
	return isSimple( next ) ? { points: next } : { error: ERRORS.cross };

}

// Point i taken out, the edges either side of it made one.
export function removePoint( points, i ) {

	if ( points.length <= MIN_POINTS ) return { error: ERRORS.few };
	const next = points.filter( ( _, j ) => j !== i );
	return isSimple( next ) ? { points: next } : { error: 'Without it the edges would cross' };

}

// The points with point i at [ u, v ] (to the centimetre, keeping what else it has), if they
// still make a simple outline.
function checked( points, i, [ u, v ] ) {

	if ( Math.abs( u ) > REACH || Math.abs( v ) > REACH ) return { error: ERRORS.far };
	const next = points.map( ( p, j ) => j === i ? [ cm( u ), cm( v ), ...p.slice( 2 ) ] : p );
	if ( edgeLength( next, i - 1 ) < MIN_EDGE || edgeLength( next, i ) < MIN_EDGE ) return { error: ERRORS.short };
	return isSimple( next ) ? { points: next } : { error: ERRORS.cross };

}

// --- the site and the item's frame --------------------------------------------------------------

// A point in the item's frame (it at `east`, `north`, facing `heading`, degrees clockwise from
// north) as metres east and north of the site point, as handles.js places them.
export function ownToSite( { east, north, heading }, [ u, v ] ) {

	const cos = Math.cos( heading * DEG ), sin = Math.sin( heading * DEG );
	return [ east + u * cos + v * sin, north - u * sin + v * cos ];

}

// The other way: metres east and north of the site point into the item's frame.
export function siteToOwn( { east, north, heading }, [ e, n ] ) {

	const cos = Math.cos( heading * DEG ), sin = Math.sin( heading * DEG );
	const de = e - east, dn = n - north;
	return [ de * cos - dn * sin, de * sin + dn * cos ];

}

// The item moved to the middle of the box round its points (to the centimetre) and the points
// with it, so it keeps turning about its middle, and nothing moves on the ground: { points,
// east, north }.
export function recentre( points, { east, north, heading } ) {

	const middle = [ 0, 1 ].map( k => cm( ( Math.min( ...points.map( p => p[ k ] ) ) + Math.max( ...points.map( p => p[ k ] ) ) ) / 2 ) );
	const [ e, n ] = ownToSite( { east, north, heading }, middle );
	return {
		points: points.map( ( [ u, v, ...rest ] ) => [ cm( u - middle[ 0 ] ), cm( v - middle[ 1 ] ), ...rest ] ),
		east: cm( e ),
		north: cm( n ),
	};

}

// --- what goes with each edge -------------------------------------------------------------------

// A list kept edge by edge (a pit's choice of side for each) in step with its points: after
// { inserted: i } edge i is split and both halves keep its value; after { removed: i } the two
// edges either side of point i are one, keeping the one before's value (the last's for point 0).
export function spliceEdges( edges, change ) {

	if ( ! Array.isArray( edges ) ) return edges;
	if ( change.inserted !== undefined ) {

		const i = change.inserted;
		return [ ...edges.slice( 0, i + 1 ), edges[ i ], ...edges.slice( i + 1 ) ];

	}

	// Point i goes with edge i (from it); edge i - 1 now runs on to point i + 1.
	return edges.filter( ( _, j ) => j !== change.removed );

}

// --- labels -------------------------------------------------------------------------------------

// Where edge a to b's length is written: { at, angle }, its middle moved LABEL_GAP outside the
// outline (`turn`: which way round the points go, 1 anticlockwise or -1, winding()), and the
// angle of the text along the edge in degrees anticlockwise from u, turned round when it would
// read upside down (-90 to 90).
export function edgeLabelPlacement( a, b, turn = 1 ) {

	const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ];
	const length = Math.hypot( dx, dy ) || 1;
	// Anticlockwise, the outside is to the right of each edge.
	const out = [ turn * dy / length, - turn * dx / length ];
	let angle = Math.atan2( dy, dx ) / DEG;
	if ( angle > 90 ) angle -= 180;
	else if ( angle <= - 90 ) angle += 180;
	return { at: [ ( a[ 0 ] + b[ 0 ] ) / 2 + out[ 0 ] * LABEL_GAP, ( a[ 1 ] + b[ 1 ] ) / 2 + out[ 1 ] * LABEL_GAP ], angle };

}
