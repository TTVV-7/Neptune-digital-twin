// node --test scripts/test-face-renumber.mjs: faces keep who they are when a corner is added or
// taken out (src/face-renumber.js). Checked against the faces as the takeoff numbers them
// (against-design.js pourFaces, extrude-design.js extrudeFaces, embed-face.js sideFaces): a split
// face's halves lie on it, the faces after it move by one, `against` / `dowelFace` / `bulkheads`
// follow, and rods set in a face stay where they were on the site. On the C32 counterweight extension
// (CWT-EXT, cast against face 2) and the existing foundation (EX-FDN) from the C32 fixture.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { faceMap, faceShape, keepFaces, mapNumbers, refaceEmbed } from '../src/face-renumber.js';
import { pourFaces } from '../src/against-design.js';
import { FOOTING, SLAB, WALL, normaliseFooting, normaliseSlab, normaliseWall } from '../src/concrete-design.js';
import { EXTRUDE, extrudeFaces, normaliseExtrude } from '../src/extrude-design.js';
import { facePlacement, sideFaces } from '../src/embed-face.js';
import { normaliseEmbed } from '../src/embed-design.js';

const C32 = JSON.parse( readFileSync( new URL( './fixtures/c32-pedestals.json', import.meta.url ) ) );
const byName = name => C32.items.find( i => i.name === name );

// The points with one added halfway along edge i (after point i), as a click on a plus adds it.
const insert = ( points, i ) => {

	const [ a, b ] = [ points[ i ], points[ ( i + 1 ) % points.length ] ];
	return [ ...points.slice( 0, i + 1 ), [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ], ...points.slice( i + 1 ) ];

};
const remove = ( points, k ) => points.filter( ( _, i ) => i !== k );

// b's segment lies along a's line, within it.
function onFace( a, b, what ) {

	const off = p => Math.abs( ( p[ 0 ] - a.a[ 0 ] ) * a.dir[ 1 ] - ( p[ 1 ] - a.a[ 1 ] ) * a.dir[ 0 ] );
	const t = p => ( p[ 0 ] - a.a[ 0 ] ) * a.dir[ 0 ] + ( p[ 1 ] - a.a[ 1 ] ) * a.dir[ 1 ];
	for ( const p of [ b.a, b.b ] ) {

		assert.ok( off( p ) < 1e-6, `${ what }: face ${ b.n } is on old face ${ a.n }'s line` );
		assert.ok( t( p ) > - 1e-6 && t( p ) < a.length + 1e-6, `${ what }: face ${ b.n } is within old face ${ a.n }` );

	}

	assert.ok( b.dir[ 0 ] * a.dir[ 0 ] + b.dir[ 1 ] * a.dir[ 1 ] > 0.999, `${ what }: face ${ b.n } runs the way old face ${ a.n } did` );

}

// Every old face's new faces lie on it (a split's halves, or itself moved up or down a number);
// every new face comes from some old face, and the faces count up by one per point added.
function checkSplit( kind, params, faces, change, what ) {

	const map = faceMap( kind, params, change );
	assert.ok( map, `${ what }: a map` );
	const next = { ...params, points: insert( params.points, change.inserted ) };
	const [ before, after ] = [ faces( params ), faces( next ) ];
	assert.equal( map.size, before.length, `${ what }: every old face` );
	const reached = new Set();
	for ( const [ n, list ] of map ) {

		assert.ok( list.length >= 1, `${ what }: old face ${ n } goes somewhere` );
		for ( const m of list ) {

			onFace( before[ n - 1 ], after[ m - 1 ], what );
			reached.add( m );

		}

	}

	assert.equal( reached.size, after.length, `${ what }: every new face comes from an old one` );
	return map;

}

test( 'a slab, an extrude and existing work (closed outlines): a corner added splits that face, the rest keep theirs or move up one', () => {

	const slab = normaliseSlab( { points: [ [ 0, 0 ], [ 4, 0 ], [ 4, 3 ], [ 0, 3 ] ], thickness: 0.2 } );
	assert.equal( faceShape( SLAB, slab ), 'closed' );
	const map = checkSplit( SLAB, slab, p => pourFaces( SLAB, p ), { inserted: 1 }, 'slab' );
	assert.deepEqual( [ ...map ], [ [ 1, [ 1 ] ], [ 2, [ 2, 3 ] ], [ 3, [ 4 ] ], [ 4, [ 5 ] ] ] );
	// The closing edge (point 4 back to point 1): split by a point added after point 4.
	assert.deepEqual( faceMap( SLAB, slab, { inserted: 3 } ).get( 4 ), [ 4, 5 ] );

	const cwt = byName( 'CWT-EXT' );
	const extrude = normaliseExtrude( cwt.params );
	for ( let i = 0; i < 4; i ++ ) checkSplit( EXTRUDE, extrude, extrudeFaces, { inserted: i }, `CWT-EXT edge ${ i + 1 }` );

	const fdn = byName( 'EX-FDN' );
	assert.equal( faceShape( fdn.kind, fdn.params ), 'closed' );
	for ( let i = 0; i < 4; i ++ ) checkSplit( fdn.kind, fdn.params, p => sideFaces( { ...fdn, params: p }, C32.items ), { inserted: i }, `EX-FDN edge ${ i + 1 }` );

} );

test( 'a strip footing and a wall (open), and a wall round an area (a loop): right side, far end, left side back, near end', () => {

	const strip = normaliseFooting( { shape: 'strip', points: [ [ 0, 0 ], [ 6, 0 ], [ 6, 4 ] ], width: 0.6, depth: 0.3 } );
	assert.equal( faceShape( FOOTING, strip ), 'open' );
	assert.equal( pourFaces( FOOTING, strip ).length, 6 );
	for ( let i = 0; i < 2; i ++ ) checkSplit( FOOTING, strip, p => pourFaces( FOOTING, p ), { inserted: i }, `strip leg ${ i + 1 }` );
	// Leg 1 split: right 1 -> 1, 2; right 2 -> 3; far end 3 -> 4; left 2 (face 4) -> 5; left 1 (5) -> 6, 7; near end 6 -> 8.
	assert.deepEqual( [ ...faceMap( FOOTING, strip, { inserted: 0 } ) ], [ [ 1, [ 1, 2 ] ], [ 2, [ 3 ] ], [ 3, [ 4 ] ], [ 4, [ 5 ] ], [ 5, [ 6, 7 ] ], [ 6, [ 8 ] ] ] );

	const wall = normaliseWall( { points: [ [ 0, 0 ], [ 5, 0 ] ], thickness: 0.2, height: 2 } );
	checkSplit( WALL, wall, p => pourFaces( WALL, p ), { inserted: 0 }, 'wall' );

	const loop = normaliseWall( { points: [ [ 0, 0 ], [ 5, 0 ], [ 5, 4 ], [ 0, 4 ], [ 0, 0 ] ], thickness: 0.2, height: 2 } );
	assert.equal( faceShape( WALL, loop ), 'loop' );
	for ( let i = 0; i < 4; i ++ ) checkSplit( WALL, loop, p => pourFaces( WALL, p ), { inserted: i }, `loop wall leg ${ i + 1 }` );

} );

test( 'a corner taken out: the two faces either side of it become one, the faces after it move down one', () => {

	const slab = normaliseSlab( { points: [ [ 0, 0 ], [ 4, 0 ], [ 5, 1.5 ], [ 4, 3 ], [ 0, 3 ] ], thickness: 0.2 } );
	assert.deepEqual( [ ...faceMap( SLAB, slab, { removed: 2 } ) ], [ [ 1, [ 1 ] ], [ 2, [ 2 ] ], [ 3, [ 2 ] ], [ 4, [ 3 ] ], [ 5, [ 4 ] ] ] );
	// The first point: the closing edge and edge 1 join, as the last face.
	assert.deepEqual( [ ...faceMap( SLAB, slab, { removed: 0 } ) ], [ [ 1, [ 4 ] ], [ 2, [ 1 ] ], [ 3, [ 2 ] ], [ 4, [ 3 ] ], [ 5, [ 4 ] ] ] );
	// The faces the map keeps are the same faces: the unchanged ones on the same line, the joined one
	// from the old one's start to the next one's end.
	const [ before, after ] = [ pourFaces( SLAB, slab ), pourFaces( SLAB, { ...slab, points: remove( slab.points, 2 ) } ) ];
	for ( const [ n, [ m ] ] of faceMap( SLAB, slab, { removed: 2 } ) ) if ( n !== 2 && n !== 3 ) onFace( before[ n - 1 ], after[ m - 1 ], 'slab less a corner' );
	assert.deepEqual( after[ 1 ].a, before[ 1 ].a );
	assert.deepEqual( after[ 1 ].b, before[ 2 ].b );

	// An open strip's end point: its end leg's sides are gone (nothing keeps them), the ends stay ends.
	const strip = normaliseFooting( { shape: 'strip', points: [ [ 0, 0 ], [ 6, 0 ], [ 6, 4 ] ], width: 0.6, depth: 0.3 } );
	assert.deepEqual( [ ...faceMap( FOOTING, strip, { removed: 0 } ) ], [ [ 1, [] ], [ 2, [ 1 ] ], [ 3, [ 2 ] ], [ 4, [ 3 ] ], [ 5, [] ], [ 6, [ 4 ] ] ] );

} );

test( 'what a pour keeps by face number follows: against, dowelFace and bulkheads', () => {

	// CWT-EXT is cast against face 2 (the existing foundation's side): a corner added on face 1 makes
	// that face 3; one on face 2 casts both halves against.
	const cwt = normaliseExtrude( byName( 'CWT-EXT' ).params );
	assert.deepEqual( cwt.against, [ 2 ] );
	assert.deepEqual( keepFaces( cwt, faceMap( EXTRUDE, cwt, { inserted: 0 } ) ).against, [ 3 ] );
	assert.deepEqual( keepFaces( cwt, faceMap( EXTRUDE, cwt, { inserted: 1 } ) ).against, [ 2, 3 ] );
	assert.deepEqual( keepFaces( cwt, faceMap( EXTRUDE, cwt, { inserted: 2 } ) ).against, [ 2 ] );

	const map = faceMap( EXTRUDE, cwt, { inserted: 1 } );
	const kept = keepFaces( { ...cwt, dowelFace: [ 2, 4 ], bulkheads: [ { face: 2, keyway: true }, { face: 4, keyway: false } ] }, map );
	assert.deepEqual( kept.dowelFace, [ 2, 3, 5 ] );
	assert.deepEqual( kept.bulkheads.map( b => [ b.face, b.keyway ] ), [ [ 2, true ], [ 3, true ], [ 5, false ] ] );
	// Two joined: the first's bulkhead stays; 'all' and 'top' are as they were.
	const pent = normaliseSlab( { points: [ [ 0, 0 ], [ 4, 0 ], [ 5, 1.5 ], [ 4, 3 ], [ 0, 3 ] ], thickness: 0.2 } );
	const joined = keepFaces( { ...pent, against: 'all', dowelFace: 'top', bulkheads: [ { face: 3, keyway: false }, { face: 2, keyway: true } ] }, faceMap( SLAB, pent, { removed: 2 } ) );
	assert.equal( joined.against, 'all' );
	assert.equal( joined.dowelFace, 'top' );
	assert.deepEqual( joined.bulkheads, [ { face: 2, keyway: false } ] );
	// Nothing to follow: as it was.
	assert.equal( keepFaces( cwt, null ), cwt );
	assert.deepEqual( mapNumbers( [ 9 ], map ), [ 9 ] );

} );

test( 'not numbered round its points: a pad, a column, a stepped extrude (the C32 anchor block)', () => {

	assert.equal( faceShape( FOOTING, normaliseFooting( { shape: 'pad', width: 1, length: 1, depth: 0.4 } ) ), null );
	assert.equal( faceShape( 'column', { width: 0.4 } ), null );
	const blk = byName( 'ANCHOR-BLK' );
	assert.equal( faceMap( EXTRUDE, normaliseExtrude( blk.params ), { inserted: 0 } ), null );
	// A move of a point, not an add or a take-out: no change of numbers.
	assert.equal( faceMap( EXTRUDE, normaliseExtrude( byName( 'CWT-EXT' ).params ), { moved: 1 } ), null );

} );

test( 'rods set in a face stay where they are on the site: on the half they\'re on after a split, on the joined face after a take-out', () => {

	const fdn = byName( 'EX-FDN' );
	const items = C32.items;
	const top = sideFaces( fdn, items )[ 0 ].top;
	// A plate of rods in EX-FDN's face 2, 0.9 m to the right of its middle.
	const rod = normaliseEmbed( { pattern: 'grid', rows: 2, cols: 2, spacingX: 0.2, spacingY: 0.2, on: fdn.id, face: 2, along: 0.9, below: 0.3 } );
	const site = ( pour, params ) => facePlacement( params, sideFaces( pour, items ), top ).origin;
	const was = site( fdn, rod );

	for ( const [ change, points ] of [ [ { inserted: 1 }, insert( fdn.params.points, 1 ) ], [ { inserted: 0 }, insert( fdn.params.points, 0 ) ] ] ) {

		const next = { ...fdn, params: { ...fdn.params, points } };
		const moved = refaceEmbed( rod, sideFaces( fdn, items ), sideFaces( next, items ), faceMap( fdn.kind, fdn.params, change ) );
		assert.ok( moved, `rods follow ${ JSON.stringify( change ) }` );
		const now = site( next, { ...rod, ...moved } );
		for ( let i = 0; i < 3; i ++ ) assert.ok( Math.abs( now[ i ] - was[ i ] ) < 1e-3, `${ JSON.stringify( change ) }: rods where they were (${ now } vs ${ was })` );

	}

	// Split on its own face: onto the half its middle is on (to the right of the middle: the second
	// half, seen from outside, is the one face 2 runs into).
	const split = { ...fdn, params: { ...fdn.params, points: insert( fdn.params.points, 1 ) } };
	const half = refaceEmbed( rod, sideFaces( fdn, items ), sideFaces( split, items ), faceMap( fdn.kind, fdn.params, { inserted: 1 } ) );
	assert.ok( [ 2, 3 ].includes( half.face ) );
	assert.ok( Math.abs( half.along ) < 0.9, 'nearer the middle of a half than of the whole face' );

	// A corner taken out of a five-cornered foundation: rods on either face beside it end on the
	// joined face, where they were.
	const five = { ...fdn, params: { ...fdn.params, points: insert( fdn.params.points, 1 ) } };
	const fivePts = five.params.points.map( ( p, i ) => i === 2 ? [ p[ 0 ] + 0.4, p[ 1 ] ] : p );
	const bent = { ...fdn, params: { ...fdn.params, points: fivePts } };
	const straight = { ...fdn, params: { ...fdn.params, points: remove( fivePts, 2 ) } };
	const map = faceMap( fdn.kind, bent.params, { removed: 2 } );
	for ( const face of [ 2, 3 ] ) {

		const r = { ...rod, face, along: 0.2 };
		const moved = refaceEmbed( r, sideFaces( bent, items ), sideFaces( straight, items ), map );
		assert.equal( moved.face, 2, `face ${ face } joined into face 2` );

	}

	// Not in a face (on the top), or its face gone: nothing to do.
	assert.equal( refaceEmbed( { ...rod, face: 0 }, [], [], map ), null );

} );
