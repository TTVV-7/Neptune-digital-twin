// npm run test:poly-sheet: 6 mil poly's numbers in Node, with no browser (poly-sheet.js): the
// sheet draped over a cone against the cone's own surface, rolls with their laps, seams and
// weights, an excavation's lining (floor, walls, the anchor strip, and shored faces left out), and
// the params saved only while it's on.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POLY, ROLLS, along, coneSurface, drapeTriangles, liningAreas, normalisePoly, pileSheet, ridgeSurface, rollLabel, rollsFor, rollsForStrips, savePoly, seamCount, stripLayout, stripPieces, weightsFor } from '../src/poly-sheet.js';
import { planExcavation } from '../src/excavation-design.js';

const near = ( a, b, within, message ) => assert.ok( Math.abs( a - b ) <= within, `${ message ?? '' } ${ a } is not within ${ within } of ${ b }` );

// A grid of nodes CELL apart round the origin, as the terrain gives them.
function grid( half, cell = 0.5 ) {

	const ni = Math.round( 2 * half / cell ) + 1;
	const count = ni * ni;
	const x = new Float32Array( count );
	const z = new Float32Array( count );
	for ( let n = 0; n < count; n ++ ) {

		x[ n ] = - half + ( n % ni ) * cell;
		z[ n ] = - half + Math.floor( n / ni ) * cell;

	}

	return { ni, count, x, z };

}

test( 'the sheet over a 50 m³ gravel cone is the cone\'s surface, within 3%', () => {

	const tan = Math.tan( 37 * Math.PI / 180 );
	const r = Math.cbrt( 3 * 50 / ( Math.PI * tan ) );
	const nodes = grid( Math.ceil( r ) + 2 );
	const heightAt = ( x, z ) => Math.max( 0, ( r - Math.hypot( x, z ) ) * tan );
	// Covered where the pile is: how far in from its toe.
	const covered = Array.from( { length: nodes.count }, ( _, n ) => r - Math.hypot( nodes.x[ n ], nodes.z[ n ] ) );
	const drape = drapeTriangles( nodes, covered, heightAt );
	near( drape.area / coneSurface( 50, tan ), 1, 0.03, 'the draped area' );
	assert.equal( drape.loops.length, 1, 'one edge round its toe' );
	// Every corner on or over the cone, facing up.
	for ( let k = 0; k < drape.positions.length; k += 3 ) near( drape.positions[ k + 1 ], heightAt( drape.positions[ k ], drape.positions[ k + 2 ] ), 1e-4 );
	const [ a, b, c ] = [ 0, 3, 6 ].map( k => [ drape.positions[ k ], drape.positions[ k + 1 ], drape.positions[ k + 2 ] ] );
	// The normal's y: ( b - a ) × ( c - a ).
	const up = ( b[ 2 ] - a[ 2 ] ) * ( c[ 0 ] - a[ 0 ] ) - ( b[ 0 ] - a[ 0 ] ) * ( c[ 2 ] - a[ 2 ] );
	assert.ok( up > 0, 'the first triangle faces up' );
	// Its edge is round the toe: 2πr long, give or take the grid.
	const loop = drape.loops[ 0 ];
	const length = loop.reduce( ( sum, p, i ) => sum + Math.hypot( loop[ ( i + 1 ) % loop.length ][ 0 ] - p[ 0 ], loop[ ( i + 1 ) % loop.length ][ 1 ] - p[ 1 ] ), 0 );
	near( length / ( 2 * Math.PI * r ), 1, 0.06, 'round the toe' );
	// With a skirt 0.5 m out round its toe: a ring of flat ground more.
	const skirt = covered.map( t => t + POLY.skirt );
	const ring = Math.PI * ( ( r + POLY.skirt ) ** 2 - r * r );
	near( drapeTriangles( nodes, skirt, heightAt ).area / ( coneSurface( 50, tan ) + ring ), 1, 0.03, 'with its skirt' );

} );

test( 'cone and ridge surfaces on flat ground', () => {

	const tan = 1;
	// A cone of radius 3 at 45°: π 9 √2.
	near( coneSurface( Math.PI * 27 / 3, tan ), Math.PI * 9 * Math.SQRT2, 1e-9 );
	// A hip roof's faces all slope alike: its plan over the cosine.
	near( ridgeSurface( 8, 12, tan ), 96 * Math.SQRT2, 1e-9 );
	// Capped at 2 m: a flat top 4 × 8 in the middle.
	near( ridgeSurface( 8, 12, tan, 2 ), ( 96 - 32 ) * Math.SQRT2 + 32, 1e-9 );
	near( ridgeSurface( 12, 8, tan, 2 ), ridgeSurface( 8, 12, tan, 2 ), 1e-9, 'either way round' );
	// With its skirt.
	const sheet = pileSheet( { shape: 'ridge', width: 8, length: 12 }, tan );
	near( sheet.area, 96 * Math.SQRT2 + 40 * POLY.skirt, 1e-9 );
	assert.ok( sheet.rolls >= 1 );

} );

test( 'rolls counted from the strips laid: end laps, and cut-offs that can\'t be used', () => {

	// Two 22 m strips can't come out of one 30.48 m roll: two rolls, though 44 m² × 2 fits one by area.
	assert.equal( rollsForStrips( [ [ 22 ], [ 22 ] ] ).rolls, 2 );
	// But a 22 and an 8 can.
	assert.equal( rollsForStrips( [ [ 22 ], [ 8 ] ] ).rolls, 1 );
	// A 40 m strip is a whole roll and 10.12 m more, lapped 0.3 m: the rest of its second roll takes
	// a 20 m strip.
	const long = rollsForStrips( [ [ 40 ], [ 20 ] ] );
	assert.equal( long.pieces, 3 );
	assert.equal( long.rolls, 2 );
	near( long.withLaps, ( 40 + 0.3 + 20 ) * ROLLS[ '20x100' ][ 0 ], 1e-9 );
	assert.equal( rollsForStrips( [] ).rolls, 0 );
	assert.equal( rollsForStrips( [ [], [ 5 ] ] ).strips, 1 );
	// Strips across a span: centred, lapped.
	const layout = stripLayout( 0, 6.096 * 2 - 0.3 );
	assert.equal( layout.count, 2 );
	near( layout.start, 0, 1e-9 );
	assert.equal( stripLayout( 0, 1 ).count, 1 );
	// A strip along a 10 m flat square: one piece 10 m long (to a step); along a bump, longer by its
	// slopes.
	const square = ( x, z ) => Math.min( 5 - Math.abs( x ), 5 - Math.abs( z ) );
	const flat = stripPieces( { covered: square, heightAt: () => 0, dir: [ 1, 0 ], layout: stripLayout( - 5, 5 ), t0: - 6, t1: 6 } );
	assert.equal( flat.length, 2 );
	near( flat[ 0 ][ 0 ], 10, 0.3 );
	const bump = stripPieces( { covered: square, heightAt: x => 5 - Math.abs( x ), dir: [ 1, 0 ], layout: stripLayout( - 5, 5 ), t0: - 6, t1: 6 } );
	near( bump[ 0 ][ 0 ], 10 * Math.SQRT2, 0.5 );
	// A gap across it: two pieces.
	const split = stripPieces( { covered: ( x, z ) => Math.abs( x ) < 1 ? - 1 : square( x, z ), heightAt: () => 0, dir: [ 1, 0 ], layout: stripLayout( - 5, 5 ), t0: - 6, t1: 6 } );
	assert.equal( split[ 0 ].length, 2 );
	// A cone of about 430 m² (800 m³ at 37°) is four strips about 20 m long: four rolls, where its
	// area alone (with side laps only) says three.
	const cone = pileSheet( { shape: 'cone', volume: 800 }, Math.tan( 37 * Math.PI / 180 ) );
	near( cone.area, 430, 5 );
	assert.equal( cone.strips, 4 );
	assert.equal( cone.rolls, 4 );
	assert.equal( Math.ceil( cone.area * 6.096 / 5.796 / ( 6.096 * 30.48 ) ), 3 );
	// A small one: two short strips out of one roll.
	assert.equal( pileSheet( { shape: 'cone', volume: 50 }, Math.tan( 37 * Math.PI / 180 ) ).rolls, 1 );
	// A long ridge: its strips run past a roll, joined end to end.
	const ridge = pileSheet( { shape: 'ridge', width: 20, length: 60, maxHeight: 4 }, 1 );
	assert.ok( ridge.pieces > ridge.strips );
	assert.ok( ridge.rolls * 6.096 * 30.48 >= ridge.area );

} );

test( 'rolls with their laps, seams and weights', () => {

	// Roughly, from the area: 412 m² × 6.096 / 5.796 = 433 m², and 15% for waste 498 m², over
	// 185.8 m² a roll.
	assert.equal( rollsFor( 412, '20x100' ).rolls, 3 );
	near( rollsFor( 412, '20x100' ).withLaps, 412 * 6.096 / 5.796 * 1.15, 1e-9 );
	assert.equal( rollsFor( 500, '20x100' ).rolls, 4 );
	assert.equal( rollsFor( 0 ).rolls, 0 );
	assert.equal( rollsFor( 100, '40x100' ).rolls, 1 );
	near( ROLLS[ '20x100' ][ 0 ] * ROLLS[ '20x100' ][ 1 ], 185.8, 0.05 );
	assert.equal( rollLabel( '20x100' ), '20 × 100 ft' );
	assert.equal( rollLabel( 'nonsense' ), '20 × 100 ft' );
	// One roll is no seam; two rolls lapped cover 2 × 6.096 - 0.3.
	assert.equal( seamCount( 5, '20x100' ), 0 );
	assert.equal( seamCount( 6.096 * 2 - 0.3, '20x100' ), 1 );
	assert.equal( seamCount( 6.096 * 2, '20x100' ), 2 );
	// Sandbags every 1.5 m along edges and 3 m along seams; tires 2 and 4.
	assert.equal( weightsFor( { edge: 30, seams: 12 }, 'sandbags' ), 20 + 4 );
	assert.equal( weightsFor( { edge: 30, seams: 12 }, 'tires' ), 15 + 3 );
	assert.equal( weightsFor( { edge: 31 } ), 21 );
	// Evenly along a 10 m square, closed: 7 places 40/7 apart.
	const square = [ [ 0, 0, 0 ], [ 10, 0, 0 ], [ 10, 10, 0 ], [ 0, 10, 0 ] ];
	assert.equal( along( square, 6 ).length, 7 );
	assert.equal( along( square, 1.5 ).length, 27 );

} );

test( 'a 10 × 10 × 2 m pit by its floor, sloped 1:1, lined', () => {

	const design = planExcavation( { width: 10, length: 10, depth: 2, outline: 'floor', slopeBy: 'custom', slope: 1 } );
	const areas = liningAreas( design, 'both' );
	near( areas.floor, 100, 1e-9, 'the floor' );
	// Each side: a trapezoid 14 m along the top, 10 m along the toe, 2 m down, seen square on, over
	// the slope's cosine.
	near( areas.walls, 4 * ( 14 + 10 ) / 2 * 2 * Math.SQRT2, 1e-6, 'the walls' );
	near( areas.anchor, 4 * 14 * POLY.anchor, 1e-9, 'the anchor strip round the top' );
	assert.equal( areas.skipped, 0 );
	const floor = liningAreas( design, 'floor' );
	assert.deepEqual( [ floor.walls, floor.anchor ], [ 0, 0 ] );
	near( floor.floor, 100, 1e-9 );
	const walls = liningAreas( design, 'walls' );
	assert.equal( walls.floor, 0 );
	near( walls.walls, areas.walls, 1e-9 );

} );

test( 'a sheet-piled side is skipped, not lined', () => {

	const sloped = { width: 10, length: 10, depth: 2, outline: 'floor', slopeBy: 'custom', slope: 1 };
	const design = planExcavation( { ...sloped, method: 'sides', side1: 'sheet-piles' } );
	const areas = liningAreas( design, 'both' );
	assert.ok( areas.skipped > 15, `the sheet-piled side's area is skipped (${ areas.skipped })` );
	const all = liningAreas( planExcavation( sloped ), 'both' );
	assert.ok( areas.walls < all.walls * 0.8, 'and isn\'t in the walls' );
	assert.ok( areas.anchor < all.anchor, 'nor anchored at its top' );
	// Shored all round: nothing on the walls.
	const shored = liningAreas( planExcavation( { ...sloped, support: 'sheet-piles' } ), 'both' );
	assert.equal( shored.walls, 0 );
	assert.equal( shored.anchor, 0 );
	assert.ok( shored.skipped > 70 );

} );

test( 'a shaped pit\'s lining', () => {

	const L = [ [ 0, 0 ], [ 10, 0 ], [ 10, 4 ], [ 4, 4 ], [ 4, 10 ], [ 0, 10 ] ];
	const design = planExcavation( { points: L, depth: 2, outline: 'floor', slopeBy: 'custom', slope: 1 } );
	const areas = liningAreas( design, 'both' );
	near( areas.floor, 64, 1e-6, 'the L\'s floor' );
	assert.ok( areas.walls > 40 * 2 * Math.SQRT2 * 0.9, `its walls ${ areas.walls }` );
	assert.ok( areas.anchor > 40, `its anchor ${ areas.anchor }` );

} );

test( 'saved only while it\'s on', () => {

	assert.deepEqual( normalisePoly( {} ), { poly: false, polyColour: 'white', polyWeights: 'sandbags', polyRoll: '20x100' } );
	assert.equal( normalisePoly( {}, 'pit' ).poly, 'none' );
	assert.equal( normalisePoly( { poly: 'walls' }, 'pit' ).poly, 'walls' );
	assert.equal( normalisePoly( { poly: 'yes' }, 'pit' ).poly, 'none' );
	assert.equal( normalisePoly( { poly: 'true' } ).poly, false );
	const pile = { material: 'gravel', shape: 'cone', volume: 50, width: 8, length: 12, maxHeight: 0 };
	assert.deepEqual( savePoly( { ...pile, ...normalisePoly( {} ) } ), pile, 'off: nothing' );
	assert.equal( JSON.stringify( savePoly( { ...pile, ...normalisePoly( {} ) } ) ), JSON.stringify( pile ), 'in the same order' );
	assert.deepEqual( savePoly( { ...pile, ...normalisePoly( { poly: true } ) } ), { ...pile, poly: true } );
	assert.deepEqual( savePoly( { ...pile, ...normalisePoly( { poly: true, polyWeights: 'tires', polyRoll: '40x100' } ) } ), { ...pile, poly: true, polyWeights: 'tires', polyRoll: '40x100' } );
	// Off, the other choices aren't kept either.
	assert.deepEqual( savePoly( { ...pile, ...normalisePoly( { polyColour: 'black' } ) } ), pile );
	assert.deepEqual( savePoly( { depth: 2, ...normalisePoly( { poly: 'floor', polyColour: 'clear' }, 'pit' ) }, 'pit' ), { depth: 2, poly: 'floor', polyColour: 'clear' } );
	assert.deepEqual( savePoly( { depth: 2, ...normalisePoly( { polyColour: 'clear' }, 'pit' ) }, 'pit' ), { depth: 2 } );

} );
