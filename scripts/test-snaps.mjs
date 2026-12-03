// npm run test:snaps: object snaps in Node with no browser (snaps.js): an item's corners and the
// middles of its sides, a pointer within reach snapping and one beyond it not, a corner winning
// over a nearer side (AutoCAD's order), two lines crossing, the foot of a perpendicular from the
// last point, the nearest point on a side, the plan grid, snap kinds turned off, a circle's centre,
// and heights carried with the snap.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SNAP_KINDS, SNAP_NAMES, candidatesFor, footOf, nearestSegment, nearestSnap, segmentIntersection } from '../src/snaps.js';

const near = ( a, b, within, message ) => assert.ok( Math.abs( a - b ) <= within, `${ message ?? '' } ${ a } is not within ${ within } of ${ b }` );
const DEG = Math.PI / 180;

// A 10 x 4 footprint about the site point, turned 30° (anticlockwise on plan).
const turned = ( [ u, v ] ) => [ u * Math.cos( 30 * DEG ) - v * Math.sin( 30 * DEG ), u * Math.sin( 30 * DEG ) + v * Math.cos( 30 * DEG ) ];
const corners = [ [ - 5, - 2 ], [ 5, - 2 ], [ 5, 2 ], [ - 5, 2 ] ].map( turned );
const box = candidatesFor( { footprints: [ { name: 'Site office', corners, up: 3 } ] } );

test( 'a turned footprint: four corners and four side middles, its sides as segments', () => {

	const ends = box.points.filter( p => p.kind === 'end' );
	const mids = box.points.filter( p => p.kind === 'mid' );
	assert.equal( ends.length, 4 );
	assert.equal( mids.length, 4 );
	assert.equal( box.segments.length, 4 );
	for ( const c of corners ) assert.ok( ends.some( p => Math.hypot( p.at[ 0 ] - c[ 0 ], p.at[ 1 ] - c[ 1 ] ) < 1e-9 ) );
	const [ m0 ] = mids;
	near( m0.at[ 0 ], ( corners[ 0 ][ 0 ] + corners[ 1 ][ 0 ] ) / 2, 1e-9 );
	assert.equal( m0.of, 'Site office' );

} );

test( 'within reach a corner snaps; beyond it, it doesn\'t', () => {

	const c = corners[ 2 ];
	// 0.2 m out from the corner, away from the box.
	const out = [ c[ 0 ] + 0.2 * Math.cos( 30 * DEG ), c[ 1 ] + 0.2 * Math.sin( 30 * DEG ) ];
	const snap = nearestSnap( box, out, 0.5 );
	assert.equal( snap.kind, 'end' );
	near( snap.at[ 0 ], c[ 0 ], 1e-9 );
	near( snap.at[ 1 ], c[ 1 ], 1e-9 );
	const far = [ c[ 0 ] + 0.6 * Math.cos( 30 * DEG ), c[ 1 ] + 0.6 * Math.sin( 30 * DEG ) ];
	assert.equal( nearestSnap( box, far, 0.5 ), null );

} );

test( 'a corner 0.3 m away wins over a side 0.1 m away', () => {

	const square = candidatesFor( { footprints: [ { name: 'A', corners: [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 0, 10 ] ] } ] } );
	const snap = nearestSnap( square, [ 0.3, - 0.1 ], 0.5 );
	assert.equal( snap.kind, 'end' );
	assert.deepEqual( snap.at, [ 0, 0 ] );

} );

test( 'two lines crossing: an intersection where they cross', () => {

	const lines = candidatesFor( { polylines: [ { name: 'Trench T1', points: [ [ 0, 0 ], [ 10, 3 ] ] }, { name: 'Trench T2', points: [ [ 2, 6 ], [ 7, - 4 ] ] } ] } );
	const cross = segmentIntersection( [ 0, 0 ], [ 10, 3 ], [ 2, 6 ], [ 7, - 4 ] );
	// On both lines.
	near( cross[ 1 ], cross[ 0 ] * 0.3, 1e-9 );
	near( cross[ 1 ], 6 - ( cross[ 0 ] - 2 ) * 2, 1e-9 );
	const snap = nearestSnap( lines, [ cross[ 0 ] + 0.1, cross[ 1 ] - 0.1 ], 0.5 );
	assert.equal( snap.kind, 'intersection' );
	near( snap.at[ 0 ], cross[ 0 ], 1e-9 );
	near( snap.at[ 1 ], cross[ 1 ], 1e-9 );
	assert.equal( snap.of, 'Trench T1 and Trench T2' );
	assert.equal( segmentIntersection( [ 0, 0 ], [ 1, 0 ], [ 0, 1 ], [ 1, 1 ] ), null, 'parallel' );
	assert.equal( segmentIntersection( [ 0, 0 ], [ 1, 0 ], [ 2, - 1 ], [ 2, 1 ] ), null, 'short of each other' );

} );

test( 'perpendicular: the foot from the last point on the side under the pointer, none off the end', () => {

	const line = candidatesFor( { polylines: [ { name: 'Fence', points: [ [ 0, 0 ], [ 10, 0 ] ] } ] } );
	const snap = nearestSnap( line, [ 5.8, 0.2 ], 0.5, { from: [ 6, 7 ] } );
	assert.equal( snap.kind, 'perpendicular' );
	assert.deepEqual( snap.at, [ 6, 0 ] );
	// The foot from (15, 7) is off the fence's end: the nearest point instead.
	const off = nearestSnap( line, [ 9.2, 0.2 ], 0.5, { from: [ 15, 7 ] } );
	assert.equal( off.kind, 'nearest' );
	assert.deepEqual( footOf( [ 0, 0 ], [ 10, 0 ], [ 15, 7 ] ), { at: [ 15, 0 ], t: 1.5 } );

} );

test( 'nearest: the point on the side under the pointer', () => {

	const line = candidatesFor( { polylines: [ { name: 'Fence', points: [ [ 0, 0 ], [ 10, 0 ] ] } ] } );
	const snap = nearestSnap( line, [ 3.3, 0.2 ], 0.5 );
	assert.equal( snap.kind, 'nearest' );
	near( snap.at[ 0 ], 3.3, 1e-9 );
	assert.equal( snap.at[ 1 ], 0 );
	assert.equal( snap.of, 'Fence' );

} );

test( 'grid: the nearest grid point when nothing else is in reach, and it loses to any object snap', () => {

	const empty = candidatesFor( {} );
	const snap = nearestSnap( empty, [ 12.3, 7.6 ], 0.5, { grid: 5 } );
	assert.equal( snap.kind, 'grid' );
	assert.deepEqual( snap.at, [ 10, 10 ] );
	assert.equal( snap.up, null );
	const line = candidatesFor( { polylines: [ { name: 'Fence', points: [ [ 0, 7.8 ], [ 20, 7.8 ] ] } ] } );
	assert.equal( nearestSnap( line, [ 12.3, 7.6 ], 0.5, { grid: 5 } ).kind, 'nearest' );

} );

test( 'snap kinds turned off aren\'t offered', () => {

	const c = corners[ 0 ];
	const snap = nearestSnap( box, [ c[ 0 ] + 0.01, c[ 1 ] ], 0.5, { modes: SNAP_KINDS.filter( k => k !== 'end' ) } );
	assert.notEqual( snap?.kind, 'end' );
	assert.equal( nearestSnap( box, [ c[ 0 ] + 0.01, c[ 1 ] ], 0.5, { modes: [] } ), null );

} );

test( 'a circle\'s centre, and a footprint\'s own', () => {

	const round = candidatesFor( { circles: [ { name: 'Manhole MH1', centre: [ 4, 4 ], radius: 0.6 } ], footprints: [ { name: 'Pit', corners: [ [ 10, 10 ], [ 20, 10 ], [ 20, 20 ], [ 10, 20 ] ], centre: [ 15, 15 ] } ] } );
	const snap = nearestSnap( round, [ 4.2, 3.9 ], 0.5 );
	assert.equal( snap.kind, 'centre' );
	assert.deepEqual( snap.at, [ 4, 4 ] );
	assert.equal( nearestSnap( round, [ 15.1, 15 ], 0.5 ).kind, 'centre' );

} );

test( 'heights: a snap on something up keeps its height; on the ground it has none', () => {

	const snap = nearestSnap( box, corners[ 1 ], 0.5 );
	assert.equal( snap.up, 3 );
	const ground = candidatesFor( { polylines: [ { name: 'Path', points: [ [ 0, 0, 1 ], [ 10, 0, 3 ] ] }, { name: 'Line', points: [ [ 0, 5 ], [ 10, 5 ] ] } ] } );
	assert.equal( nearestSnap( ground, [ 5, 0.1 ], 0.5 ).up, 2, 'halfway up the path' );
	assert.equal( nearestSnap( ground, [ 5, 5.1 ], 0.5 ).up, null );

} );

test( 'what the editor knows a shape by comes back with its snap', () => {

	const item = { id: 'container' };
	const snaps = candidatesFor( { footprints: [ { name: 'Container', corners: [ [ 0, 0 ], [ 6, 0 ], [ 6, 2.4 ], [ 0, 2.4 ] ], ref: item } ] } );
	assert.equal( nearestSnap( snaps, [ 0.1, 0.1 ], 0.5 ).ref, item );
	assert.equal( nearestSnap( snaps, [ 3, 1.3 ], 0.5, { grid: 1 } ).ref, null, 'a grid snap is on nothing' );

} );

test( 'nearestSegment: the side under the pointer, for measuring from', () => {

	const square = candidatesFor( { footprints: [ { name: 'Pit', corners: [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 0, 10 ] ] } ] } );
	const side = nearestSegment( square, [ 9.8, 4 ], 0.5 );
	assert.deepEqual( [ side.a.slice( 0, 2 ), side.b.slice( 0, 2 ) ], [ [ 10, 0 ], [ 10, 10 ] ] );
	assert.equal( side.of, 'Pit' );
	near( side.distance, 0.2, 1e-9 );
	assert.equal( nearestSegment( square, [ 5, 5 ], 0.5 ), null );

} );

test( 'every kind has a name for the tooltip', () => {

	for ( const kind of SNAP_KINDS ) assert.equal( typeof SNAP_NAMES[ kind ], 'string' );
	assert.deepEqual( SNAP_KINDS, [ 'end', 'intersection', 'centre', 'mid', 'perpendicular', 'nearest', 'grid' ] );

} );

test( 'a line along a curve (a CAD drawing\'s arc as short lines): no ends or middles along it, its own spots instead', () => {

	// A slot's end: a corner, five points round a half circle (smooth), a corner.
	const arc = Array.from( { length: 7 }, ( _, i ) => [ 10 + 3 * Math.sin( i * Math.PI / 6 ), 3 - 3 * Math.cos( i * Math.PI / 6 ) ] );
	const snaps = candidatesFor( {
		polylines: [ { name: 'Pit', points: arc, smooth: [ 1, 2, 3, 4, 5 ] } ],
		spots: [ { name: 'Pit', kind: 'centre', at: [ 10, 3 ] }, { name: 'Pit', kind: 'mid', at: [ 13, 3 ] } ],
	} );
	assert.deepEqual( snaps.points.filter( p => p.kind === 'end' ).map( p => p.at.map( v => Math.round( v * 1000 ) / 1000 ) ), [ [ 10, 0 ], [ 10, 6 ] ] );
	assert.deepEqual( snaps.points.filter( p => p.kind === 'mid' ).map( p => p.at ), [ [ 13, 3 ] ] );
	assert.equal( snaps.segments.length, 6, 'its pieces are still there for the nearest point and crossings' );
	// Near a point along it: no endpoint there, the nearest point on it instead.
	const p = arc[ 2 ];
	assert.equal( nearestSnap( snaps, [ p[ 0 ] + 0.05, p[ 1 ] ], 0.3 ).kind, 'nearest' );
	assert.equal( nearestSnap( snaps, [ 10.1, 3.1 ], 0.3 ).kind, 'centre' );
	assert.equal( nearestSnap( snaps, [ 12.9, 3.05 ], 0.3 ).kind, 'mid' );

} );
