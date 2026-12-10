// Joined solids (Join in the edit bar, join-solids.js): existing structures that are one mass on
// site (an old foundation, the grade beams on it, a pedestal through them) drawn as one solid, with
// no seams where the pieces meet, as Shapr3D's union does. Each piece stays an item of its own (its
// levels, its faces to cast against and dowel into, its demo, its takeoff), so nothing that refers
// to it changes; only the drawing is joined. A piece's `joined` param names the join it's in.
//
// The union is exact for what an existing structure is: upright prisms, an outline (or a step's)
// between two levels. Cut into bands at every level where any piece starts or stops, each band's
// outline is the union of the outlines crossing it (polygon-clipping: several separate polygons, or
// ones with holes, as they come), and bands next to each other with the same outline are one. Its
// edges are only the real ones: where two bands meet, the outline of what's different between them
// (a step out, a step in; none where a wall carries on flush), the bottom's and the top's all round,
// and the upright corners of each band.
//
// Points are [ x, y ] on plan in any frame (join-solids.js uses the scene's x and -z), levels are y.
// No scene, no DOM and no three.js: scripts/test-join.mjs runs it.

import polygonClipping from 'polygon-clipping';

// Levels this close (m) are one; an outline this small in area (m²) is nothing.
const SAME = 1e-4;
const TINY = 1e-6;
// A corner turning less than this (degrees) isn't drawn as an upright edge (a point on a straight
// side, as a union leaves where two pieces' sides meet).
const STRAIGHT = 8;

// A label for a join that isn't one of `taken`: J1, J2, ...
export function nextJoinLabel( taken = [] ) {

	const used = new Set( taken );
	for ( let n = 1; ; n ++ ) if ( ! used.has( `J${ n }` ) ) return `J${ n }`;

}

// A join's name as saved: letters, digits, - and _, 1 to 24 of them; anything else is none.
export function joinOf( value ) {

	return typeof value === 'string' && /^[A-Za-z0-9_-]{1,24}$/.test( value ) ? value : null;

}

const area = multi => multi.reduce( ( sum, polygon ) => sum + polygon.reduce( ( s, ring, i ) => s + ( i ? - 1 : 1 ) * Math.abs( ringArea( ring ) ), 0 ), 0 );
function ringArea( ring ) {

	let sum = 0;
	for ( let i = 0; i < ring.length - 1; i ++ ) sum += ring[ i ][ 0 ] * ring[ i + 1 ][ 1 ] - ring[ i + 1 ][ 0 ] * ring[ i ][ 1 ];
	return sum / 2;

}

const closed = ring => {

	const [ a, b ] = [ ring[ 0 ], ring[ ring.length - 1 ] ];
	return a[ 0 ] === b[ 0 ] && a[ 1 ] === b[ 1 ] ? ring : [ ...ring, a ];

};
// polygon-clipping can throw on nearly collinear edges (a stack overflow, seen with xor on turned
// rectangles flush to the centimetre): each use has a fallback that still draws something sound.
// The union, else the outlines as they are (overlapping, drawn over each other).
const union = list => {

	if ( ! list.length ) return [];
	const polygons = list.map( points => [ [ closed( points ) ] ] );
	try {

		return polygonClipping.union( ...polygons );

	} catch {

		return polygons;

	}

};
// Whether two bands' outlines are the same (else, where it can't tell, they're kept as two).
const same = ( a, b ) => {

	try {

		return area( polygonClipping.xor( a, b ) ) < TINY;

	} catch {

		return false;

	}

};
// Where two bands meet: the outline of what differs, else both outlines.
const differ = ( under, over ) => {

	try {

		return polygonClipping.xor( under, over );

	} catch {

		return [ ...under, ...over ];

	}

};

// pieces: [ { points: [ [ x, y ], ... ], bottom, top } ] (a stepped piece is one per step). Returns
// { bands: [ { bottom, top, polygons } ], edges: [ [ [ x, y, z ], [ x, y, z ] ], ... ], volume }:
// polygons as polygon-clipping gives them ([ outer ring, holes... ], each ring closed), z the level.
export function joinSolids( pieces ) {

	const valid = pieces.filter( p => p.points?.length >= 3 && Number.isFinite( p.bottom ) && Number.isFinite( p.top ) && p.top - p.bottom > SAME );
	const levels = [ ...new Set( valid.flatMap( p => [ p.bottom, p.top ] ) ) ].sort( ( a, b ) => a - b )
		.filter( ( level, i, all ) => i === 0 || level - all[ i - 1 ] > SAME );
	const bands = [];
	for ( let i = 0; i < levels.length - 1; i ++ ) {

		const [ bottom, top ] = [ levels[ i ], levels[ i + 1 ] ];
		const middle = ( bottom + top ) / 2;
		const polygons = union( valid.filter( p => p.bottom < middle && p.top > middle ).map( p => p.points ) );
		const last = bands[ bands.length - 1 ];
		if ( ! polygons.length || area( polygons ) < TINY ) continue;
		if ( last && Math.abs( last.top - bottom ) <= SAME && same( last.polygons, polygons ) ) last.top = top;
		else bands.push( { bottom, top, polygons } );

	}

	const edges = [];
	const ringEdges = ( multi, z ) => {

		for ( const polygon of multi ) for ( const ring of polygon ) for ( let i = 0; i < ring.length - 1; i ++ ) edges.push( [ [ ...ring[ i ], z ], [ ...ring[ i + 1 ], z ] ] );

	};
	// Where bands meet (and at the bottom and the top): the outline of what differs.
	const ends = [ ...new Set( bands.flatMap( b => [ b.bottom, b.top ] ) ) ].sort( ( a, b ) => a - b ).filter( ( z, i, all ) => i === 0 || z - all[ i - 1 ] > SAME );
	for ( const z of ends ) {

		const under = bands.find( b => Math.abs( b.top - z ) <= SAME )?.polygons ?? [];
		const over = bands.find( b => Math.abs( b.bottom - z ) <= SAME )?.polygons ?? [];
		ringEdges( differ( under, over ), z );

	}

	// The upright corners of each band.
	for ( const band of bands ) for ( const polygon of band.polygons ) for ( const ring of polygon ) {

		const n = ring.length - 1;
		for ( let i = 0; i < n; i ++ ) {

			const [ a, b, c ] = [ ring[ ( i + n - 1 ) % n ], ring[ i ], ring[ ( i + 1 ) % n ] ];
			const turn = Math.abs( Math.atan2( ( b[ 0 ] - a[ 0 ] ) * ( c[ 1 ] - b[ 1 ] ) - ( b[ 1 ] - a[ 1 ] ) * ( c[ 0 ] - b[ 0 ] ), ( b[ 0 ] - a[ 0 ] ) * ( c[ 0 ] - b[ 0 ] ) + ( b[ 1 ] - a[ 1 ] ) * ( c[ 1 ] - b[ 1 ] ) ) );
			if ( turn * 180 / Math.PI >= STRAIGHT ) edges.push( [ [ ...b, band.bottom ], [ ...b, band.top ] ] );

		}

	}

	const volume = bands.reduce( ( sum, b ) => sum + area( b.polygons ) * ( b.top - b.bottom ), 0 );
	return { bands, edges, volume };

}
