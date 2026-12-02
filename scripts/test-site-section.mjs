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
import { pitFrame } from '../src/excavation-design.js';
import * as T from '../src/trench-design.js';
import { chainageText, levelText, sectionLine, siteSection } from '../src/site-section.js';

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

// --- siteSection ---------------------------------------------------------------------------------

// A trench on flat ground at `ground`, its path given on the site (heading 0, origin at the site
// point), and its source for the section.
function trench( points, extra = {}, ground = 0 ) {

	const params = T.normaliseTrench( { ...T.newTrenchParams( points ), ...extra } );
	const length = T.pathOf( params.points ).length;
	const along = Float64Array.from( { length: Math.ceil( length / T.GROUND_STEP ) + 1 }, () => ground );
	const geom = T.trenchGeometry( params, { along, step: T.GROUND_STEP } );
	return { name: 'Trench 1', params, geom, frame: pitFrame( { east: 0, north: 0, heading: 0 } ) };

}

// Drop what a part adds (of) to compare with the pit's own drawing.
const bare = list => list.map( ( { of, ...rest } ) => rest );

test( 'a line square across a pit: the pit\'s own section, moved along by the chainage of its middle', () => {

	const design = planExcavation( { width: 10, length: 20, depth: 4, support: 'sheet-piles', outline: 'floor' } );
	const pit = { name: 'Pit', design, frame: pitFrame( { east: 0, north: 0, heading: 0 } ), rim: 0 };
	const line = sectionLine( [ - 40, 0 ], [ 40, 0 ] );
	const drawing = siteSection( line, { pits: [ pit ] }, { unit: 1.2 } );
	const own = sectionDrawing( design, { along: false, at: 0, groundAt: () => 0, unit: 1.2 } );
	const shift = ( [ s, y ] ) => [ s + 40, y ];
	const mine = kind => bare( drawing[ kind ].filter( x => x.of === 'Pit' ) );
	assert.deepEqual( mine( 'fills' ).map( f => f.points ), own.fills.map( f => f.points.map( shift ) ) );
	assert.deepEqual( mine( 'fills' ).map( f => f.kind ), own.fills.map( f => f.kind ) );
	assert.deepEqual( mine( 'lines' ).map( l => l.points ), own.lines.map( l => l.points.map( shift ) ) );
	assert.deepEqual( mine( 'labels' ).map( l => [ l.id, l.s, l.y, l.text ] ), own.labels.map( l => [ l.id, l.s + 40, l.y, l.text ] ) );
	assert.deepEqual( mine( 'dims' ).map( d => [ d.id, d.text ] ), own.dims.map( d => [ d.id, d.text ] ) );
	assert.deepEqual( drawing.parts.map( p => p.kind ), [ 'pit' ] );
	// Run the other way (B to A), it's the same section turned end for end (its points in the
	// pit's order, so running back along the site's s).
	const back = siteSection( sectionLine( [ 40, 0 ], [ - 40, 0 ] ), { pits: [ pit ] } );
	const surface = d => d.lines.find( l => l.kind === 'surface' ).points;
	for ( let s = 31; s < 49; s += 0.7 ) near( yAt( surface( back ).map( ( [ x, y ] ) => [ 80 - x, y ] ), s ), yAt( surface( drawing ), s ), 1e-9 );

} );

test( 'the ground before and after: a stockpile\'s fill between them, in one piece', () => {

	// A cone 3 m high, 8 m round, at (10, 0).
	const cone = ( e, n ) => Math.max( 0, 3 - Math.hypot( e - 10, n ) * 3 / 8 );
	const line = sectionLine( [ 0, 0 ], [ 30, 0 ] );
	const drawing = siteSection( line, { groundBefore: () => 1, groundAfter: ( e, n ) => 1 + cone( e, n ), piles: [ { name: 'Topsoil', heightAt: cone } ] } );
	const before = drawing.lines.find( l => l.kind === 'before' );
	const after = drawing.lines.find( l => l.kind === 'after' );
	assert.ok( before.dashed );
	near( yAt( after.points, 10 ) - yAt( before.points, 10 ), 3, 1e-9 );
	assert.equal( drawing.fills.filter( f => f.kind === 'piled' ).length, 1 );
	assert.equal( drawing.fills.filter( f => f.kind === 'dug' ).length, 0 );
	assert.deepEqual( drawing.parts.map( p => [ p.kind, p.name ] ), [ [ 'pile', 'Topsoil' ] ] );

} );

test( 'a trench: the pipe a circle at its invert, square; an ellipse twice as wide at 30°; stretched 5:1 nearly along it', () => {

	// A 300 mm (12 in) PVC trench running north from (12, -20) to (12, 20).
	const t = trench( [ [ 12, - 20 ], [ 12, 20 ] ], { material: 'pvc', size: 12 }, 0 );
	const od = T.outsideWidth( t.params );
	const square = siteSection( sectionLine( [ 0, 0 ], [ 30, 0 ] ), { trenches: [ t ] } );
	const pipe = square.fills.find( f => f.kind === 'pipe' );
	near( pipe.circle.s, 12, 1e-9 );
	const invert = T.invertAt( t.geom.levels, 20 );
	near( pipe.circle.y, invert + od / 2, 1e-9 );
	near( pipe.circle.rx * 2, od, 1e-9 );
	near( pipe.circle.ry * 2, od, 1e-9 );
	const label = square.labels.find( l => l.kind === 'pipe' );
	assert.equal( label.text, `12 in PVC SDR 35, IE ${ invert.toFixed( 2 ) }` );
	assert.deepEqual( square.parts.map( p => p.kind ), [ 'trench' ] );
	// At 30° to the path (60° off east): twice as wide, as high.
	const dir = [ Math.cos( 60 * Math.PI / 180 ), Math.sin( 60 * Math.PI / 180 ) ];
	const slant = siteSection( sectionLine( [ 12 - dir[ 0 ] * 10, - dir[ 1 ] * 10 ], [ 12 + dir[ 0 ] * 10, dir[ 1 ] * 10 ] ), { trenches: [ t ] } ).fills.find( f => f.kind === 'pipe' );
	near( slant.circle.rx * 2, 2 * od, 1e-9 );
	near( slant.circle.ry * 2, od, 1e-9 );
	// 1° off the path: drawn stretched 5:1, and said so.
	const r = 1 * Math.PI / 180;
	const along = siteSection( sectionLine( [ 12 - Math.sin( r ) * 15, - Math.cos( r ) * 15 ], [ 12 + Math.sin( r ) * 15, Math.cos( r ) * 15 ] ), { trenches: [ t ] } );
	near( along.fills.find( f => f.kind === 'pipe' ).circle.rx * 2, 5 * od, 1e-9 );
	assert.ok( along.labels.some( l => /nearly along the trench/.test( l.text ) ) );

} );

test( 'a manhole: a box from rim to base where the line crosses it', () => {

	const manhole = { name: 'MH1', centre: [ 20, 0 ], heading: 0, round: true, outside: [ 1.47, 1.47 ], wall: 0.127, base: 0.2, rim: 0.5, invert: - 1.9, bottom: - 2.1 };
	const drawing = siteSection( sectionLine( [ 0, 0 ], [ 40, 0 ] ), { manholes: [ manhole ] } );
	const box = drawing.fills.find( f => f.kind === 'concrete' && f.of === 'MH1' );
	const ss = box.points.map( p => p[ 0 ] );
	const ys = box.points.map( p => p[ 1 ] );
	near( Math.min( ...ss ), 20 - 0.735, 1e-9 );
	near( Math.max( ...ss ), 20 + 0.735, 1e-9 );
	near( Math.min( ...ys ), - 2.1, 1e-9 );
	near( Math.max( ...ys ), 0.5, 1e-9 );
	assert.ok( drawing.labels.some( l => l.text === 'MH1 · rim 0.50' ) );

} );

test( 'an item: a 20 ft container crossed square, 2.44 wide and 2.59 high on the ground, named', () => {

	// Lying east-west, 6.06 long and 2.44 wide, at (15, 0), on ground at 1.
	const corners = [ [ 15 - 3.03, - 1.22 ], [ 15 + 3.03, - 1.22 ], [ 15 + 3.03, 1.22 ], [ 15 - 3.03, 1.22 ] ];
	const drawing = siteSection( sectionLine( [ 15, - 10 ], [ 15, 10 ] ), { groundBefore: () => 1, items: [ { name: 'Shipping container (20 ft)', corners, base: 1, height: 2.59 } ] } );
	const box = drawing.fills.find( f => f.kind === 'item' );
	const ss = box.points.map( p => p[ 0 ] );
	const ys = box.points.map( p => p[ 1 ] );
	near( Math.max( ...ss ) - Math.min( ...ss ), 2.44, 1e-9 );
	near( Math.min( ...ys ), 1, 1e-9 );
	near( Math.max( ...ys ) - Math.min( ...ys ), 2.59, 1e-9 );
	assert.ok( drawing.labels.some( l => l.text === 'Shipping container (20 ft)' ) );
	assert.deepEqual( drawing.parts.map( p => [ p.kind, p.name ] ), [ [ 'item', 'Shipping container (20 ft)' ] ] );
	near( drawing.parts[ 0 ].s0, 10 - 1.22, 1e-9 );
	near( drawing.parts[ 0 ].s1, 10 + 1.22, 1e-9 );

} );

test( 'datums: a level every metre from the bottom to the top, chainage ticks every 5 m on 40 m', () => {

	const t = trench( [ [ 20, - 10 ], [ 20, 10 ] ], { depthStart: 2, depthEnd: 2 }, 0 );
	const drawing = siteSection( sectionLine( [ 0, 0 ], [ 40, 0 ] ), { trenches: [ t ] }, { below: 2 } );
	const floor = T.floorAt( t.geom.levels, t.params, 10 );
	assert.ok( drawing.bottom <= floor - 2 + 1e-9 );
	const { levels, chainages } = drawing.datums;
	assert.equal( levels[ 0 ], Math.ceil( drawing.bottom ) );
	for ( let i = 1; i < levels.length; i ++ ) near( levels[ i ] - levels[ i - 1 ], 1, 1e-9 );
	assert.ok( levels.at( - 1 ) <= drawing.top );
	assert.deepEqual( chainages, [ 0, 5, 10, 15, 20, 25, 30, 35, 40 ] );
	assert.equal( chainageText( 12.5 ), '0+012.5' );
	assert.equal( chainageText( 1040 ), '1+040' );
	assert.equal( levelText( - 2.345 ), 'EL -2.35' );

} );

test( 'nothing crossed: the ground lines, and no parts', () => {

	const drawing = siteSection( sectionLine( [ 0, 0 ], [ 30, 0 ] ), { groundBefore: () => 2 } );
	assert.deepEqual( drawing.parts, [] );
	assert.deepEqual( drawing.lines.map( l => l.kind ), [ 'before', 'after' ] );
	assert.deepEqual( drawing.fills.map( f => f.kind ), [ 'soil' ] );

} );

// --- the drawing on paper (site-section-card.js sectionSvg) ----------------------------------------

test( 'on a print sheet: at 1:500 the secondary figures go, no two words land on each other, and the lines and words come as vectors', async () => {

	const { sectionSvg } = await import( '../src/site-section-card.js' );
	// The owner's pit, tied back: 20 x 30 m, 8.5 m deep, cut across by a 60 m line.
	const design = planExcavation( { width: 20, length: 30, depth: 8.5, support: 'sheet-piles', bracing: 'auto', outline: 'floor' } );
	const pit = { name: 'Pit', design, frame: pitFrame( { east: 0, north: 0, heading: 0 } ), rim: 0 };
	const drawing = siteSection( sectionLine( [ - 30, 0 ], [ 30, 0 ] ), { pits: [ pit ] } );
	const ids = svg => [ ...svg.matchAll( /data-id="([^"]+)"/g ) ].map( m => m[ 1 ] );
	const full = sectionSvg( drawing, { scale: 500 } );
	assert.ok( ids( full.svg ).some( id => /^(spoil|adjacent|reach|free|bond|cover)-/.test( id ) ) );
	// Tidy at 1:500: none of those; at 1:200 they stay.
	const tidy = sectionSvg( drawing, { scale: 500, tidy: true } );
	assert.ok( ! ids( tidy.svg ).some( id => /^(spoil|adjacent|reach|free|bond|angle|cover|nodig)-/.test( id ) ), ids( tidy.svg ).join( ' ' ) );
	assert.ok( ids( tidy.svg ).includes( 'depth' ) );
	assert.ok( ids( sectionSvg( drawing, { scale: 200, tidy: true } ).svg ).some( id => id.startsWith( 'spoil-' ) ) );
	// Its words as vectors: none on another (by the same estimate of their widths the tidying uses),
	// the level scale in the margin left of the frame.
	const { texts, lines } = tidy.vectors;
	assert.ok( texts.some( t => t.text === '8.50 m deep' ) );
	const boxOf = t => {

		const w = t.text.length * t.size * 0.5;
		const r = t.angle * Math.PI / 180;
		const x0 = t.align === 'center' ? - w / 2 : t.align === 'right' ? - w : 0;
		const corners = [ [ x0, 0 ], [ x0 + w, 0 ], [ x0 + w, t.size * 0.7 ], [ x0, t.size * 0.7 ] ].map( ( [ u, v ] ) => [ t.x + u * Math.cos( r ) + v * Math.sin( r ), t.y - u * Math.sin( r ) + v * Math.cos( r ) - t.size * 0.35 ] );
		return { x0: Math.min( ...corners.map( c => c[ 0 ] ) ), x1: Math.max( ...corners.map( c => c[ 0 ] ) ), y0: Math.min( ...corners.map( c => c[ 1 ] ) ), y1: Math.max( ...corners.map( c => c[ 1 ] ) ) };

	};
	const inside = texts.filter( t => t.size <= 2.5 && ! /^Levels:/.test( t.text ) && ! /^\d+\+\d+$/.test( t.text ) );
	for ( let i = 0; i < inside.length; i ++ ) for ( let j = i + 1; j < inside.length; j ++ ) {

		const [ a, b ] = [ boxOf( inside[ i ] ), boxOf( inside[ j ] ) ];
		const overlap = Math.min( a.x1, b.x1 ) - Math.max( a.x0, b.x0 ) > 0.3 && Math.min( a.y1, b.y1 ) - Math.max( a.y0, b.y0 ) > 0.3;
		assert.ok( ! overlap, `"${ inside[ i ].text }" on "${ inside[ j ].text }"` );

	}

	assert.ok( lines.length > 10 && lines.every( l => l.points.every( p => p.every( Number.isFinite ) ) ) );
	// The fills alone: no words, no lines but the fills' own paths.
	const fills = sectionSvg( drawing, { scale: 500, tidy: true, standalone: true, fillsOnly: true } );
	assert.ok( ! /<text class="(xs-label|xs-dim-text|ss-level|ss-chainage)/.test( fills.svg ) );
	assert.ok( ! /class="xs-line/.test( fills.svg ) );
	assert.ok( /class="xs-fill/.test( fills.svg ) );
	// Without tidy, the drawing is as it was: no vectors in its way.
	assert.equal( sectionSvg( drawing, { scale: 200 } ).svg, sectionSvg( drawing, { scale: 200, fillsOnly: false } ).svg );

} );
