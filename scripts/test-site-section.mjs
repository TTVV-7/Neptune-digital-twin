// npm run test:site-section: sections along any line, in Node with no browser. A pit cut at any
// angle (excavation-section-drawing.js obliqueCut): along u through its middle it's the pit's own
// section across; at 45° its walls are as thick as they are over the cosine; struts it crosses are
// circles at their level; a line behind a tied-back wall crosses the tendons, in their bond where it
// is. And the site section (site-section.js): a line square across a pit is the pit's own section
// moved along; the ground before and after with a stockpile's fill; a trench's pipe as a circle
// (an ellipse on the slant) at its invert; a manhole and an item where the line crosses them; the
// level datums and chainage ticks; and nothing crossed, nothing but the ground.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planExcavation } from '../src/excavation-design.js';
import { obliqueCut, sectionDrawing } from '../src/excavation-section-drawing.js';

const near = ( a, b, within, message ) => assert.ok( Math.abs( a - b ) <= within, `${ message ?? '' } ${ a } is not within ${ within } of ${ b }` );
const DEG = Math.PI / 180;

// y at s on a polyline sorted by s, away from its steps.
function yAt( points, s ) {

	for ( let i = 1; i < points.length; i ++ ) {

		const [ [ s0, y0 ], [ s1, y1 ] ] = [ points[ i - 1 ], points[ i ] ];
		if ( s >= s0 && s <= s1 && s1 > s0 ) return y0 + ( y1 - y0 ) * ( s - s0 ) / ( s1 - s0 );

	}

	return null;

}

const lineOf = ( drawing, kind ) => drawing.lines.find( l => l.kind === kind ).points;
// The width and middle of a fill on s.
const spanOf = fill => {

	const ss = fill.points.map( p => p[ 0 ] );
	return { width: Math.max( ...ss ) - Math.min( ...ss ), middle: ( Math.max( ...ss ) + Math.min( ...ss ) ) / 2 };

};

// --- obliqueCut ----------------------------------------------------------------------------------

test( 'a sloped pit cut along u through its middle: the same surface as its own section across', () => {

	const design = planExcavation( { width: 10, length: 20, depth: 4, slope: 1 } );
	const own = sectionDrawing( design, { along: false, at: 0 } );
	const cut = obliqueCut( design, { origin: [ 0, 0 ], dir: [ 1, 0 ], from: own.from, to: own.to } );
	const [ a, b ] = [ lineOf( own, 'surface' ), lineOf( cut, 'surface' ) ];
	for ( let s = own.from + 0.013; s < own.to; s += 0.37 ) near( yAt( b, s ), yAt( a, s ), 1e-6, `at ${ s.toFixed( 2 ) }` );
	// The floor is 4 down, the top 18 m wide (10 + 2 x 4 at 1 : 1).
	near( Math.min( ...b.map( p => p[ 1 ] ) ), - 4, 1e-9 );

} );

test( 'a sheet-piled pit cut at 45° through its middle: wall bands as thick over cos 45°, the floor between', () => {

	const design = planExcavation( { width: 10, length: 20, depth: 3, support: 'sheet-piles', outline: 'floor' } );
	const dir = [ Math.cos( 45 * DEG ), Math.sin( 45 * DEG ) ];
	const cut = obliqueCut( design, { origin: [ 0, 0 ], dir, from: - 15, to: 15 } );
	const walls = cut.fills.filter( f => f.kind === 'steel' );
	assert.equal( walls.length, 2 );
	const top = design.geom.sides[ 1 ].top;
	for ( const wall of walls ) {

		const { width, middle } = spanOf( wall );
		near( width, ( 0.19 + 0.21 ) / Math.sin( 45 * DEG ), 1e-9, 'band width' );
		// The outline crosses at u = ±top: s = top / cos 45°, the band from inner to back about it.
		near( Math.abs( middle ), ( top + ( 0.21 - 0.19 ) / 2 ) / Math.cos( 45 * DEG ), 1e-9, 'band place' );

	}

	const surface = lineOf( cut, 'surface' );
	near( yAt( surface, 0 ), - 3, 1e-9 );
	near( yAt( surface, 5 ), - 3, 1e-9 );

} );

test( 'a strutted pit cut at 30° across its struts: each strut it crosses once, a circle at its level', () => {

	const design = planExcavation( { width: 10, length: 30, depth: 8, support: 'sheet-piles', bracing: 'struts', outline: 'floor' } );
	// Through the middle, 30° off v: it crosses the struts (which run along u) near the middle.
	const dir = [ Math.sin( 30 * DEG ), Math.cos( 30 * DEG ) ];
	const cut = obliqueCut( design, { origin: [ 0, 0 ], dir, from: - 25, to: 25 } );
	const struts = cut.fills.filter( f => f.member === 'strut' && f.cut );
	// Every strut whose plan line the cutting line crosses, once.
	const crossed = design.plan.members.filter( m => m.type === 'strut' ).filter( m => {

		const w = ( [ x, , z ] ) => - x * dir[ 1 ] + ( - z ) * dir[ 0 ];
		return w( m.a ) * w( m.b ) < 0;

	} );
	assert.ok( crossed.length > 0 );
	assert.equal( struts.length, crossed.length );
	const levels = new Set( design.plan.levels.map( z => ( - z ).toFixed( 6 ) ) );
	for ( const f of struts ) {

		assert.ok( levels.has( f.circle.y.toFixed( 6 ) ), `a strut at ${ f.circle.y }` );
		near( f.circle.ry, 0.45 / 2, 1e-9 );

	}

	// A line beside the pit, clear of everything: no members.
	const clear = obliqueCut( design, { origin: [ 30, 0 ], dir, from: - 25, to: 25 } );
	assert.equal( clear.fills.filter( f => f.kind === 'member' ).length, 0 );
	assert.equal( clear.fills.filter( f => f.kind === 'steel' ).length, 0 );

} );

test( 'tiebacks: a line along a tied-back wall behind it crosses the tendons, in their bond where it is', () => {

	const design = planExcavation( { width: 30, length: 40, depth: 10, support: 'secant-piles', bracing: 'tiebacks', levels: '1.5, 5', outline: 'floor' } );
	const side = design.geom.sides[ 0 ];
	const tiebacks = design.plan.members.filter( m => m.type === 'tieback' && m.side === 1 );
	const free = Math.min( ...tiebacks.map( m => m.free ) );
	// Along side 1 (the front, v = top), 3 m behind it and halfway along the bond.
	for ( const [ behind, kind ] of [ [ 3, 'tendon' ], [ side.top + free * Math.cos( 20 * DEG ) + 4, 'bond' ] ] ) {

		const v = behind === 3 ? side.top + 3 : behind;
		const cut = obliqueCut( design, { origin: [ 0, v ], dir: [ 1, 0 ], from: - 30, to: 30 } );
		const sections = cut.fills.filter( f => f.cut && ( f.member === 'tendon' || f.member === 'bond' ) );
		// Every tieback of side 1 reaching that far, once (some rows' bonds may end before).
		const reaching = tiebacks.filter( m => - m.b[ 2 ] > v );
		assert.equal( sections.length, reaching.length, `${ kind } sections` );
		assert.ok( sections.some( f => f.member === kind ), `some ${ kind }` );
		// The no-dig zone runs the whole way along it.
		assert.ok( cut.lines.some( l => l.kind === 'nodig' && l.side === 1 ) );

	}

} );
