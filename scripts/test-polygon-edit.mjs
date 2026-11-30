// npm run test:polygon-edit: the CAD edits to an outline drawn by its points in Node, with no
// browser (polygon-edit.js): edge lengths and the angle inside each corner, typing a length (only
// the end point moves), an angle (only the next point turns) or a point's place, adding a point
// mid-edge and taking one out, what's refused and why, a flatten point's height carried along,
// the site and the item's frame, keeping a list edge by edge in step, and where labels go.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ERRORS, edgeLabelPlacement, edgeLength, insertPoint, interiorAngle, movePoint, ownToSite, recentre, removePoint, setEdgeLength, setInteriorAngle, siteToOwn, spliceEdges } from '../src/polygon-edit.js';

const near = ( a, b, within, message ) => assert.ok( Math.abs( a - b ) <= within, `${ message ?? '' } ${ a } is not within ${ within } of ${ b }` );

const L = [ [ 0, 0 ], [ 10, 0 ], [ 10, 4 ], [ 4, 4 ], [ 4, 10 ], [ 0, 10 ] ];
const reversed = list => [ ...list ].reverse();
const square = [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 0, 10 ] ];

test( 'edgeLength and interiorAngle, either way round', () => {

	assert.equal( edgeLength( L, 1 ), 4 );
	assert.equal( edgeLength( L, 5 ), 10, 'the last edge joins the first point' );
	near( interiorAngle( L, 3 ), 270, 1e-9, 'the inside corner' );
	near( interiorAngle( L, 0 ), 90, 1e-9 );
	// Reversed, point i is point 5 - i.
	const R = reversed( L );
	near( interiorAngle( R, 2 ), 270, 1e-9, 'the inside corner, clockwise' );
	near( interiorAngle( R, 5 ), 90, 1e-9 );
	const sum = L.reduce( ( s, _, i ) => s + interiorAngle( L, i ), 0 );
	near( sum, ( L.length - 2 ) * 180, 1e-9, 'the angles add up' );

} );

test( 'setEdgeLength: only the end point moves, along the edge', () => {

	const { points } = setEdgeLength( L, 1, 7.25 );
	assert.deepEqual( points[ 2 ], [ 10, 7.25 ] );
	for ( const i of [ 0, 1, 3, 4, 5 ] ) assert.deepEqual( points[ i ], L[ i ], `point ${ i } stays` );
	assert.equal( edgeLength( points, 1 ), 7.25 );
	// The last edge moves the first point.
	const last = setEdgeLength( L, 5, 12 ).points;
	assert.deepEqual( last[ 0 ], [ 0, - 2 ] );
	assert.deepEqual( setEdgeLength( L, 2, 11 ), { error: ERRORS.cross } );
	assert.equal( setEdgeLength( L, 2, 11 ).error, 'The edges would cross' );
	assert.deepEqual( setEdgeLength( L, 1, 0.001 ), { error: 'Too short: at least 0.01 m' } );
	assert.deepEqual( setEdgeLength( L, 1, NaN ), { error: ERRORS.number } );
	// On a slant, to the centimetre.
	const slant = setEdgeLength( [ [ 0, 0 ], [ 3, 4 ], [ - 2, 6 ] ], 0, 10 ).points;
	assert.deepEqual( slant[ 1 ], [ 6, 8 ] );

} );

test( 'setInteriorAngle: the next point turns about this one, keeping the edge\'s length', () => {

	const { points } = setInteriorAngle( square, 1, 60 );
	near( interiorAngle( points, 1 ), 60, 0.1 );
	near( edgeLength( points, 1 ), 10, 0.01 );
	for ( const i of [ 0, 1, 3 ] ) assert.deepEqual( points[ i ], square[ i ], `point ${ i } stays` );
	assert.notDeepEqual( points[ 2 ], square[ 2 ] );
	// Clockwise the same.
	const cw = [ [ 0, 0 ], [ 0, 10 ], [ 10, 10 ], [ 10, 0 ] ];
	const turned = setInteriorAngle( cw, 1, 120 ).points;
	near( interiorAngle( turned, 1 ), 120, 0.1 );
	assert.deepEqual( turned[ 3 ], cw[ 3 ] );
	// The L's inside corner opened up to a straight line, and back to 270.
	const L2 = setInteriorAngle( L, 3, 270 ).points;
	assert.deepEqual( L2, L );
	assert.deepEqual( setInteriorAngle( square, 1, 0 ), { error: ERRORS.angle } );
	assert.deepEqual( setInteriorAngle( square, 1, 360 ), { error: ERRORS.angle } );
	// A triangle can't have a corner over 180°: refused, not turned inside out.
	assert.ok( setInteriorAngle( [ [ 0, 0 ], [ 10, 0 ], [ 0, 10 ] ], 0, 200 ).error );
	// Crossing.
	assert.deepEqual( setInteriorAngle( L, 0, 300 ), { error: ERRORS.cross } );

} );

test( 'movePoint, insertPoint and removePoint', () => {

	const moved = movePoint( L, 3, [ 5, 5 ] ).points;
	assert.deepEqual( moved[ 3 ], [ 5, 5 ] );
	assert.deepEqual( movePoint( L, 3, [ 11, 2 ] ), { error: ERRORS.cross } );
	assert.deepEqual( movePoint( L, 3, [ 2000, 5 ] ), { error: ERRORS.far } );
	const added = insertPoint( L, 1 ).points;
	assert.equal( added.length, 7 );
	assert.deepEqual( added[ 2 ], [ 10, 2 ] );
	assert.deepEqual( removePoint( added, 2 ).points, L, 'round trip' );
	const end = insertPoint( L, 5 ).points;
	assert.deepEqual( end[ 6 ], [ 0, 5 ], 'on the last edge, after the last point' );
	assert.deepEqual( removePoint( [ [ 0, 0 ], [ 1, 0 ], [ 0, 1 ] ], 0 ), { error: 'An outline keeps at least 3 points' } );
	const many = Array.from( { length: 50 }, ( _, i ) => [ Math.cos( i / 50 * 2 * Math.PI ) * 20, Math.sin( i / 50 * 2 * Math.PI ) * 20 ] );
	assert.deepEqual( insertPoint( many, 3 ), { error: 'At most 50 points' } );
	// Taking out the L's inside corner leaves a simple outline.
	assert.ok( removePoint( L, 3 ).points );

} );

test( 'a flatten point\'s height goes with it', () => {

	const area = [ [ 0, 0, 0.5 ], [ 10, 0, - 0.25 ], [ 10, 4 ], [ 0, 4, 1 ] ];
	const longer = setEdgeLength( area, 0, 12 ).points;
	assert.deepEqual( longer[ 1 ], [ 12, 0, - 0.25 ] );
	assert.deepEqual( longer[ 0 ], [ 0, 0, 0.5 ] );
	const moved = movePoint( area, 3, [ - 1, 5 ] ).points;
	assert.deepEqual( moved[ 3 ], [ - 1, 5, 1 ] );
	assert.deepEqual( insertPoint( area, 0 ).points[ 1 ], [ 5, 0, 0.13 ] );
	assert.deepEqual( insertPoint( area, 1 ).points[ 2 ], [ 10, 2 ] );

} );

test( 'spliceEdges keeps a list edge by edge in step', () => {

	const edges = [ 'a', 'b', 'c', 'd' ];
	assert.deepEqual( spliceEdges( edges, { inserted: 0 } ), [ 'a', 'a', 'b', 'c', 'd' ] );
	assert.deepEqual( spliceEdges( edges, { inserted: 2 } ), [ 'a', 'b', 'c', 'c', 'd' ] );
	assert.deepEqual( spliceEdges( edges, { inserted: 3 } ), [ 'a', 'b', 'c', 'd', 'd' ] );
	assert.deepEqual( spliceEdges( edges, { removed: 0 } ), [ 'b', 'c', 'd' ], 'the last edge runs on to point 1' );
	assert.deepEqual( spliceEdges( edges, { removed: 2 } ), [ 'a', 'b', 'd' ] );
	assert.deepEqual( spliceEdges( edges, { removed: 3 } ), [ 'a', 'b', 'c' ] );
	assert.equal( spliceEdges( undefined, { removed: 1 } ), undefined );
	// In step with the points: after taking out point i, edge i - 1 ends where edge i did.
	const after = removePoint( L, 2 ).points;
	assert.deepEqual( after[ 2 ], L[ 3 ] );

} );

test( 'the site and the item\'s frame, either way and back', () => {

	for ( const heading of [ 0, 30, 117.5, 245 ] ) {

		const item = { east: 12.3, north: - 40.5, heading };
		for ( const p of [ [ 0, 0 ], [ 3.2, - 7.1 ], [ - 10, 4 ] ] ) {

			const back = siteToOwn( item, ownToSite( item, p ) );
			near( back[ 0 ], p[ 0 ], 1e-9 );
			near( back[ 1 ], p[ 1 ], 1e-9 );

		}

	}

	// Facing east, its front (v) is east and its right (u) south.
	const east = ownToSite( { east: 0, north: 0, heading: 90 }, [ 1, 2 ] );
	near( east[ 0 ], 2, 1e-12 );
	near( east[ 1 ], - 1, 1e-12 );

} );

test( 'recentre: the middle of the box, nothing moved on the ground', () => {

	const item = { east: 100, north: 50, heading: 0 };
	const { points, east, north } = recentre( setEdgeLength( L, 1, 7.25 ).points, item );
	assert.equal( east, 105 );
	assert.equal( north, 55 );
	assert.deepEqual( points[ 0 ], [ - 5, - 5 ] );
	assert.deepEqual( points[ 2 ], [ 5, 2.25 ] );
	// Turned, still in place on the ground to the centimetre.
	const turned = { east: 10, north: 20, heading: 117.5 };
	const odd = [ [ 0, 0 ], [ 7.33, 0 ], [ 7.33, 5.01 ], [ 0, 5.01 ] ];
	const r = recentre( odd, turned );
	odd.forEach( ( p, i ) => {

		const [ a, b ] = [ ownToSite( turned, p ), ownToSite( { ...r, heading: turned.heading }, r.points[ i ] ) ];
		near( a[ 0 ], b[ 0 ], 0.011 );
		near( a[ 1 ], b[ 1 ], 0.011 );

	} );
	near( edgeLength( r.points, 0 ), 7.33, 1e-9, 'lengths kept exactly' );

} );

test( 'edgeLabelPlacement: outside the outline, never upside down', () => {

	// The bottom edge of an anticlockwise square: below it, reading left to right.
	const bottom = edgeLabelPlacement( [ 0, 0 ], [ 10, 0 ], 1 );
	assert.deepEqual( bottom.at, [ 5, - 0.6 ] );
	assert.equal( bottom.angle, 0 );
	// The top edge runs right to left: above it, still reading left to right.
	const top = edgeLabelPlacement( [ 10, 10 ], [ 0, 10 ], 1 );
	assert.deepEqual( top.at, [ 5, 10.6 ] );
	assert.equal( top.angle, 0 );
	// Clockwise, the outside is to the left.
	assert.deepEqual( edgeLabelPlacement( [ 0, 0 ], [ 0, 10 ], - 1 ).at, [ - 0.6, 5 ] );
	for ( let a = 0; a < 360; a += 15 ) {

		const r = a * Math.PI / 180;
		const { angle } = edgeLabelPlacement( [ 0, 0 ], [ Math.cos( r ), Math.sin( r ) ] );
		assert.ok( angle > - 90 && angle <= 90, `${ a }° reads ${ angle }` );

	}

} );
