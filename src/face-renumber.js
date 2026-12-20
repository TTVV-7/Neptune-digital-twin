// Faces keep who they are when a corner is added or taken out (nightly polish, December 2026).
//
// A pour's, an extruded pour's or an existing structure's side faces are numbered round its outline
// (against-design.js pourFaces, extrude-design.js extrudeFaces, embed-face.js sideFaces): a closed
// outline's (a slab's, an extrude's, existing work's) edge by edge from its first point; an open
// strip's or wall's right side leg by leg, its far end, its left side back and its near end; a loop's
// (a wall round an area) outside ring then its inside. So a point added to edge 2 used to make every
// later face one higher, and what was kept by number (`against`, `bulkheads`, `dowelFace`, rods set
// in a face) jumped to the wrong face.
//
// faceMap works out, for a point added after point i ({ inserted: i }) or point k taken out
// ({ removed: k }), where each old face went: the faces before it keep their numbers, a split face
// becomes both its halves, two faces joined by taking out the corner between them become the one
// face, the faces after it move up or down by one. A face that's gone (an open strip's end leg when
// its end point is taken out) goes nowhere. keepFaces applies it to the numbers a pour keeps; an
// embed in a face (embed-design.js face, along) is moved onto the half its rods' middle is on by
// refaceEmbed.
//
// Pure: no three.js, no DOM. The editor's kinds (concrete.js, extrude.js) and the tests use it.

import { FOOTING, SLAB, WALL, againstOf, isLoop } from './concrete-design.js';
import { EXTRUDE } from './extrude-shape.js';
import { EXISTING } from './existing-design.js';

// The point list after the change, as the old points' indexes ('new' for one added). A loop's last
// point is its first: as handles.js withoutPoint keeps it, still closed.
function nextIds( count, change, loop ) {

	const ids = Array.from( { length: count }, ( _, i ) => i );
	if ( Number.isInteger( change?.inserted ) && change.inserted >= 0 && change.inserted < count ) {

		ids.splice( change.inserted + 1, 0, 'new' );
		return ids;

	}

	if ( Number.isInteger( change?.removed ) && change.removed >= 0 && change.removed < count ) {

		if ( ! loop ) return ids.filter( i => i !== change.removed );
		// A loop: its ring without the point (the closing point is the first), closed again.
		const k = change.removed === count - 1 ? 0 : change.removed;
		const ring = ids.slice( 0, - 1 ).filter( i => i !== k );
		return ring.length >= 3 ? [ ...ring, ring[ 0 ] ] : ring;

	}

	return null;

}

// Legs of a point list as pairs of ids ([ a, b ]), round to the first for a closed outline.
function legsOf( ids, closed ) {

	const legs = [];
	for ( let i = 0; i < ids.length - 1; i ++ ) legs.push( [ ids[ i ], ids[ i + 1 ] ] );
	if ( closed && ids.length > 2 ) legs.push( [ ids[ ids.length - 1 ], ids[ 0 ] ] );
	return legs;

}

// For each new leg, the old legs (their index) it's made from: a half of a split leg the leg split, a
// leg joined over a point taken out the leg into it and the leg out of it.
function legSources( oldIds, newIds, closed, loop, count, change ) {

	// A loop's closing point is its first.
	const same = i => loop && i === count - 1 ? 0 : i;
	const oldLegs = legsOf( oldIds, closed ).map( ( [ a, b ] ) => [ same( a ), same( b ) ] );
	const find = ( a, b ) => oldLegs.findIndex( ( [ p, q ] ) => p === a && q === b );
	const removed = Number.isInteger( change?.removed ) ? same( change.removed ) : null;
	return legsOf( newIds, closed ).map( ( [ a, b ] ) => {

		if ( a === 'new' || b === 'new' ) return change.inserted < oldLegs.length ? [ change.inserted ] : [];
		[ a, b ] = [ same( a ), same( b ) ];
		const leg = find( a, b );
		if ( leg >= 0 ) return [ leg ];
		return removed === null ? [] : [ find( a, removed ), find( removed, b ) ].filter( i => i >= 0 );

	} );

}

// The faces in number order as what they are: { leg, side } ('right', 'left', or a closed outline's
// 'edge') or { end: 'far' | 'near' }. legs: the legs' count.
function faceList( shape, legs ) {

	const faces = [];
	if ( shape === 'closed' ) {

		for ( let i = 0; i < legs; i ++ ) faces.push( { leg: i, side: 'edge' } );

	} else if ( shape === 'loop' ) {

		for ( let i = 0; i < legs; i ++ ) faces.push( { leg: i, side: 'right' } );
		for ( let i = 0; i < legs; i ++ ) faces.push( { leg: i, side: 'left' } );

	} else {

		for ( let i = 0; i < legs; i ++ ) faces.push( { leg: i, side: 'right' } );
		faces.push( { end: 'far' } );
		for ( let i = legs - 1; i >= 0; i -- ) faces.push( { leg: i, side: 'left' } );
		faces.push( { end: 'near' } );

	}

	return faces;

}

// How an item's faces are numbered from its points: 'closed', 'open' (a strip or wall), 'loop', or
// null where they aren't numbered round its points (a pad, a column, a stepped extrude).
export function faceShape( kind, params ) {

	if ( ! Array.isArray( params?.points ) || params.points.length < 2 ) return null;
	if ( params.steps?.length ) return null;
	if ( kind === SLAB || kind === EXTRUDE || kind === EXISTING ) return 'closed';
	if ( kind === WALL || ( kind === FOOTING && params.shape !== 'pad' ) ) return isLoop( params.points ) ? 'loop' : 'open';
	return null;

}

// Where each old face went: Map( old number -> [ new numbers ] ), or null for no change it can follow
// (none given, or faces not numbered round the points). points: the old points; change: { inserted }
// or { removed }.
export function faceMap( kind, params, change ) {

	const shape = faceShape( kind, params );
	if ( ! shape ) return null;
	const count = params.points.length;
	const loop = shape === 'loop';
	const closed = shape === 'closed';
	const oldIds = Array.from( { length: count }, ( _, i ) => i );
	const newIds = nextIds( count, change, loop );
	if ( ! newIds || newIds.length < 2 ) return null;
	const sources = legSources( oldIds, newIds, closed, loop, count, change );
	const oldFaces = faceList( shape, legsOf( oldIds, closed ).length );
	const newFaces = faceList( shape, sources.length );
	const map = new Map( oldFaces.map( ( _, i ) => [ i + 1, [] ] ) );
	newFaces.forEach( ( face, j ) => {

		const from = face.end
			? oldFaces.flatMap( ( f, i ) => f.end === face.end ? [ i ] : [] )
			: sources[ face.leg ].map( leg => oldFaces.findIndex( f => f.leg === leg && f.side === face.side ) ).filter( i => i >= 0 );
		for ( const i of from ) map.get( i + 1 ).push( j + 1 );

	} );
	return map;

}

// Numbers through the map: each to where it went, each once, in order. Numbers past the map's (a
// face it doesn't know) are left as they were.
export function mapNumbers( list, map ) {

	const out = new Set();
	for ( const n of list ) for ( const m of map.has( n ) ? map.get( n ) : [ n ] ) out.add( m );
	return [ ...out ].sort( ( a, b ) => a - b );

}

// A pour's params with what it keeps by face number following its faces: `against` (a face split in
// two is cast against on both halves, two joined are if either was), `dowelFace` the same, and
// `bulkheads` (each half of a split face keeps its bulkhead; of two joined, the first's stays).
export function keepFaces( params, map ) {

	if ( ! map ) return params;
	const out = { ...params };
	if ( Array.isArray( params.against ) && params.against.length ) out.against = againstOf( mapNumbers( params.against, map ) );
	if ( Array.isArray( params.dowelFace ) && params.dowelFace.length ) out.dowelFace = mapNumbers( params.dowelFace, map );
	if ( Array.isArray( params.bulkheads ) && params.bulkheads.length ) {

		const byFace = new Map();
		for ( const b of params.bulkheads ) {

			const n = Number( typeof b === 'object' && b ? b.face : b );
			for ( const m of map.has( n ) ? map.get( n ) : [ n ] ) if ( ! byFace.has( m ) ) byFace.set( m, typeof b === 'object' && b ? { ...b, face: m } : m );

		}

		out.bulkheads = [ ...byFace.values() ].sort( ( a, b ) => ( a.face ?? a ) - ( b.face ?? b ) );

	}

	return out;

}

// An embed set in a face (embed-design.js: face, along m to the right of the face's middle, seen from
// outside) after its pour's faces changed: { face, along } on the new face its rods' middle is on.
// oldFaces, newFaces: embed-face.js sideFaces before and after (or any faces with n, a, b, mid,
// right, length); map: faceMap's. Null where it isn't in a face, or the face is gone.
export function refaceEmbed( params, oldFaces, newFaces, map ) {

	const n = Number( params?.face );
	if ( ! ( n > 0 ) || ! map?.has( n ) ) return null;
	const old = oldFaces.find( f => f.n === n );
	const candidates = map.get( n ).map( m => newFaces.find( f => f.n === m ) ).filter( Boolean );
	if ( ! old || ! candidates.length ) return null;
	const along = Number( params.along ) || 0;
	const at = [ old.mid[ 0 ] + old.right[ 0 ] * along, old.mid[ 1 ] + old.right[ 1 ] * along ];
	// On each candidate: how far along it from its middle (to the right), and how far off its ends.
	const placed = candidates.map( f => {

		const a = ( at[ 0 ] - f.mid[ 0 ] ) * f.right[ 0 ] + ( at[ 1 ] - f.mid[ 1 ] ) * f.right[ 1 ];
		return { face: f.n, along: Math.round( a * 1000 ) / 1000 + 0, off: Math.max( 0, Math.abs( a ) - f.length / 2 ) };

	} );
	const best = placed.reduce( ( p, q ) => q.off < p.off - 1e-9 ? q : p );
	return { face: best.face, along: best.along };

}
