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

// --- dowels, anchor rods, plates and grout; labels stacked with leaders ------------------------------

// Saved items (pour-works.js): EX-GB-SOUTH, an existing grade beam 8 x 0.8 m, 0.6 m deep to -0.6; P1-W,
// a wall standing on it with 25M dowels at 0.35 m drilled and epoxied into its top, 25 mm grout on
// its top; AR1, four 3/4" rods in a 300 mm circle in the wall's top with a 400 mm plate on 25 mm grout.
const gradeBeam = { id: 'gb', kind: 'existing-structure', name: 'EX-GB-SOUTH', east: 0, north: 0, heading: 0, params: { label: 'EX-GB-SOUTH', points: [ [ - 4, - 0.4 ], [ 4, - 0.4 ], [ 4, 0.4 ], [ - 4, 0.4 ] ], levelBy: 'level', bottom: - 1.2, height: 0.6 } };
const wallOn = { id: 'w', kind: 'concrete-wall', name: 'P1-W', east: 0, north: 0, heading: 0, params: { label: 'P1-W', points: [ [ - 3, 0 ], [ 3, 0 ] ], levelBy: 'footing', on: 'gb', height: 2, thickness: 0.3, dowelSize: '25M', dowelAt: 0.35, dowelFace: 'top', grout: 0.025 } };
const rods = { id: 'ar', kind: 'embed', name: 'AR1', east: 2, north: 0, heading: 0, params: { label: 'AR1', on: 'w', plateWidth: 0.4, plateLength: 0.4, grout: 0.025 } };

test( 'dowels: lines with their embed (epoxied, into the existing work) and projection, within half their spacing, labelled', async () => {

	const { savedSectionSources } = await import( '../src/section-sources.js' );
	const { dowels } = savedSectionSources( [ gradeBeam, wallOn ] );
	assert.equal( dowels.length, 1 );
	const [ g ] = dowels;
	assert.equal( g.size, '25M' );
	assert.equal( g.epoxied, true );
	assert.equal( g.into, 'EX-GB-SOUTH' );
	// Across the wall at e = 1: its bars there, from 0.4 down into the beam's top (-0.6) to 1.2 up.
	const across = siteSection( sectionLine( [ 1, - 2 ], [ 1, 2 ] ), { dowels } );
	const lines = across.lines.filter( l => l.kind === 'dowel' );
	assert.ok( lines.length >= 2, `${ lines.length } dowel lines` );
	const embedded = lines.filter( l => l.embedded );
	assert.ok( embedded.length && embedded.every( l => l.epoxied ) );
	for ( const l of embedded ) {

		near( Math.min( ...l.points.map( p => p[ 1 ] ) ), - 0.6 - g.embed, 1e-6 );
		near( Math.max( ...l.points.map( p => p[ 1 ] ) ), - 0.6, 1e-6 );

	}

	const out = lines.filter( l => ! l.embedded );
	for ( const l of out ) near( Math.max( ...l.points.map( p => p[ 1 ] ) ), - 0.6 + g.projection, 1e-6 );
	const label = across.labels.find( l => l.kind === 'rebar' );
	assert.match( label.text, /^25M dowels @\d+, 400 embed, epoxied into EX-GB-SOUTH$/ );
	assert.equal( label.above, true );
	assert.ok( across.parts.some( p => p.kind === 'dowels' && p.name === 'P1-W' ) );
	// A line 2 m off the wall: none.
	assert.equal( siteSection( sectionLine( [ - 5, 2 ], [ 5, 2 ] ), { dowels } ).lines.filter( l => l.kind === 'dowel' ).length, 0 );

} );

test( 'anchor rods: each rod a line with a nut tick at its top (and its embedded end, cast in), the plate on its grout', async () => {

	const { savedSectionSources } = await import( '../src/section-sources.js' );
	const { embeds } = savedSectionSources( [ gradeBeam, wallOn, rods ] );
	assert.equal( embeds.length, 1 );
	const [ e ] = embeds;
	// In the wall's top (on the beam's top at -0.6, 2 m tall).
	near( e.top, 1.4, 1e-9 );
	const drawing = siteSection( sectionLine( [ 0, 0 ], [ 4, 0 ] ), { embeds } );
	const rodLines = drawing.lines.filter( l => l.kind === 'rod' );
	// Four rods in a circle seen along e: three places (two in line).
	assert.equal( rodLines.length, 3 );
	for ( const l of rodLines ) {

		near( Math.min( ...l.points.map( p => p[ 1 ] ) ), 1.4 - 0.3, 1e-9 );
		near( Math.max( ...l.points.map( p => p[ 1 ] ) ), 1.4 + 0.15 + e.nut, 1e-9 );

	}

	assert.equal( drawing.lines.filter( l => l.kind === 'nut' ).length, 6 );
	const plate = drawing.fills.find( f => f.kind === 'plate' );
	const grout = drawing.fills.find( f => f.kind === 'grout' );
	near( Math.min( ...plate.points.map( p => p[ 1 ] ) ), 1.425, 1e-9 );
	near( Math.max( ...plate.points.map( p => p[ 1 ] ) ), 1.45, 1e-9 );
	near( Math.max( ...plate.points.map( p => p[ 0 ] ) ) - Math.min( ...plate.points.map( p => p[ 0 ] ) ), 0.4, 1e-9 );
	near( Math.max( ...grout.points.map( p => p[ 0 ] ) ) - Math.min( ...grout.points.map( p => p[ 0 ] ) ), 0.5, 1e-9 );
	assert.ok( drawing.labels.some( l => l.text === 'grout 25' ) );
	assert.ok( drawing.labels.some( l => l.text === 'AR1: 4 3/4" rods, 300 embed, 150 proj, PL 25' ) );
	// Missed by a line 1 m off.
	assert.equal( siteSection( sectionLine( [ 0, 1 ], [ 4, 1 ] ), { embeds } ).lines.length, 2 );

} );

test( 'a pour\'s grout: a thin layer on its top, its thickness said', () => {

	const rings = [ [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ] ];
	const drawing = siteSection( sectionLine( [ - 3, 0 ], [ 3, 0 ] ), { concrete: [ { name: 'F1', rings, bottom: - 0.5, top: 0, status: 'new', grout: 0.03 } ] } );
	const grout = drawing.fills.find( f => f.kind === 'grout' );
	near( Math.min( ...grout.points.map( p => p[ 1 ] ) ), 0, 1e-9 );
	near( Math.max( ...grout.points.map( p => p[ 1 ] ) ), 0.03, 1e-9 );
	assert.ok( drawing.labels.some( l => l.text === 'grout 30' ) );

} );

test( 'labels over their items stacked: one landing on another goes up a row with a leader to its item', async () => {

	const { staggerLabels } = await import( '../src/site-section.js' );
	// Two items side by side, their labels too wide to sit side by side.
	const out = staggerLabels( [ { x: 10, y: 50, w: 30, h: 3, align: 'middle' }, { x: 20, y: 50, w: 30, h: 3, align: 'middle' } ], { gap: 1 } );
	assert.equal( out[ 0 ].row, 0 );
	assert.equal( out[ 0 ].leader, null );
	assert.equal( out[ 1 ].row, 1 );
	near( out[ 1 ].y1, 50 - 1 - 4, 1e-9 );
	assert.deepEqual( out[ 1 ].leader[ 0 ], [ 20, 50 ] );
	near( out[ 1 ].leader[ 1 ][ 1 ], out[ 1 ].y1, 1e-9 );
	// The higher item's goes first, just over it; the lower one's steps up past it and its item.
	const tall = staggerLabels( [ { x: 10, y: 50, w: 30, h: 3, align: 'middle', of: 'low' }, { x: 12, y: 20, w: 10, h: 3, align: 'middle', of: 'tall' } ], { gap: 1, obstacles: [ { x0: 9, x1: 15, y0: 20, y1: 50, of: 'tall' } ] } );
	assert.equal( tall[ 1 ].row, 0 );
	assert.ok( tall[ 0 ].y1 <= tall[ 1 ].y0 + 1e-9, JSON.stringify( tall ) );
	assert.ok( tall[ 0 ].leader );

} );

test( 'section B-B: EX-GB-SOUTH\'s tag no longer on P1-W\'s, in the card\'s SVG and as vectors', async () => {

	const { sectionSvg } = await import( '../src/site-section-card.js' );
	const { savedSectionSources } = await import( '../src/section-sources.js' );
	const wallRings = [ [ [ - 3, - 0.15 ], [ 3, - 0.15 ], [ 3, 0.15 ], [ - 3, 0.15 ] ] ];
	const beamRings = [ gradeBeam.params.points ];
	const concrete = [ { name: 'EX-GB-SOUTH', rings: beamRings, bottom: - 1.2, top: - 0.6, status: 'existing', verify: true }, { name: 'P1-W', rings: wallRings, bottom: - 0.6, top: 1.4, status: 'new', grout: 0.025 } ];
	const drawing = siteSection( sectionLine( [ 2.1, - 3 ], [ 2.1, 3 ] ), { concrete, ...savedSectionSources( [ gradeBeam, wallOn, rods ] ) } );
	const { svg, vectors } = sectionSvg( drawing, { scale: 50, label: 'B' } );
	const boxes = [ ...svg.matchAll( /<text class="xs-label[^"]*xs-staggered" data-id="([^"]+)"[^>]*x="([\d.-]+)" y="([\d.-]+)"[^>]*>([^<]*)</g ) ].map( m => ( { id: m[ 1 ], x: Number( m[ 2 ] ), y: Number( m[ 3 ] ), w: m[ 4 ].length * 2.5 * 0.55 } ) );
	const gb = boxes.find( b => b.id === 'concrete-EX-GB-SOUTH' );
	const wall = boxes.find( b => b.id === 'concrete-P1-W' );
	assert.ok( gb && wall, boxes.map( b => b.id ).join( ' ' ) );
	const overlap = ( a, b ) => Math.abs( a.x - b.x ) < ( a.w + b.w ) / 2 && Math.abs( a.y - b.y ) < 2.5;
	for ( let i = 0; i < boxes.length; i ++ ) for ( let j = i + 1; j < boxes.length; j ++ ) assert.ok( ! overlap( boxes[ i ], boxes[ j ] ), `${ boxes[ i ].id } on ${ boxes[ j ].id }` );
	// The beam's moved up off the wall, a leader back down to it.
	assert.match( svg, /<path class="xs-leader" data-of="EX-GB-SOUTH"/ );
	assert.ok( vectors.lines.some( l => l.width === 0.12 ) );
	// The dowels, rods and plate are drawn.
	assert.match( svg, /class="xs-line xs-dowel xs-embedded xs-epoxied"/ );
	assert.match( svg, /class="xs-fill xs-plate"/ );
	assert.match( svg, /class="xs-fill xs-grout" fill="url\(#ss-grout\)"/ );

} );

test( 'an extrude\'s dowels list in a section: each group drawn as itself (two of one size and length too), cast in or drilled, face dowels across', async () => {

	const { savedSectionSources } = await import( '../src/section-sources.js' );
	const rect = ( e0, n0, e1, n1 ) => [ [ e0, n0 ], [ e1, n0 ], [ e1, n1 ], [ e0, n1 ] ];
	// ANCHOR-BLK 6 x 3 m set on EX-FDN; a new block X9 and an existing pedestal PED against its north
	// face: 25M into EX-FDN's top, 25M into X9 (cast in, the same size and length) and 20M into PED.
	const fdn = { id: 'fdn', kind: 'existing-structure', east: 0, north: 0, heading: 0, params: { label: 'EX-FDN', points: rect( - 1, - 2, 7, 2 ), levelBy: 'level', bottom: - 2, height: 1 } };
	const x9 = { id: 'x9', kind: 'extrude', east: 0, north: 0, heading: 0, params: { label: 'X9', points: rect( 3, 1.5, 5, 2.5 ), levelBy: 'level', bottom: - 1, height: 2 } };
	const ped = { id: 'ped', kind: 'existing-structure', east: 0, north: 0, heading: 0, params: { label: 'PED', points: rect( 1, 1.5, 2.8, 2.5 ), levelBy: 'level', bottom: - 1, height: 2 } };
	const blk = { id: 'blk', kind: 'extrude', east: 0, north: 0, heading: 0, params: { label: 'ANCHOR-BLK', points: rect( 0, - 1.5, 6, 1.5 ), height: 2, levelBy: 'footing', on: 'fdn',
		dowels: [ { into: 'fdn', face: 'bottom', size: '25M', count: 8, embed: 0.4, projection: 0.6 }, { into: 'x9', face: 3, size: '25M', count: 3, embed: 0.4, projection: 0.6 }, { into: 'ped', face: 3, size: '20M', count: 4 } ] } };
	const { dowels } = savedSectionSources( [ fdn, x9, ped, blk ] );
	assert.deepEqual( dowels.map( d => [ d.name, d.size, d.into, d.epoxied, d.bars.length ] ), [ [ 'ANCHOR-BLK', '25M', 'EX-FDN', true, 8 ], [ 'ANCHOR-BLK', '25M', 'X9', false, 3 ], [ 'ANCHOR-BLK', '20M', 'PED', true, 4 ] ] );
	// Into EX-FDN: down from its bottom (-1) into the foundation's top; into X9 and PED: level, north.
	for ( const [ p, q ] of dowels[ 0 ].bars ) {

		near( p[ 2 ], - 1.4, 1e-6 );
		near( q[ 2 ], - 0.4, 1e-6 );

	}

	for ( const g of dowels.slice( 1 ) ) for ( const [ p, q ] of g.bars ) {

		near( p[ 2 ], q[ 2 ], 1e-6 );
		assert.ok( p[ 1 ] > 1.5 && q[ 1 ] < 1.5, `${ p } ${ q }` );

	}

	// A line north-south through one of X9's dowels: drawn across it, cast in (not epoxied), labelled so.
	const e = dowels[ 1 ].bars[ 1 ][ 0 ][ 0 ];
	const drawing = siteSection( sectionLine( [ e, - 3 ], [ e, 4 ] ), { dowels } );
	const cast = drawing.lines.filter( l => l.kind === 'dowel' && l.embedded && ! l.epoxied && l.of === 'ANCHOR-BLK' );
	assert.ok( cast.length >= 1 );
	assert.ok( drawing.labels.some( l => /^25M dowels @\d+, 400 embed, cast into X9$/.test( l.text ) ), drawing.labels.map( l => l.text ).join( ' | ' ) );

} );

test( 'post-installed anchor rods into new concrete: drawn drilled (no embedded nut), as into existing work', async () => {

	const { savedSectionSources } = await import( '../src/section-sources.js' );
	const post = { ...rods, params: { ...rods.params, install: 'post-installed', adhesive: 'HIT-RE500' } };
	const [ e ] = savedSectionSources( [ gradeBeam, wallOn, post ] ).embeds;
	assert.equal( e.existing, true );
	const drawing = siteSection( sectionLine( [ 0, 0 ], [ 4, 0 ] ), { embeds: [ e ] } );
	assert.equal( drawing.lines.filter( l => l.kind === 'nut' ).length, 3, 'a nut at the top of each, none embedded' );
	assert.match( drawing.labels.find( l => l.kind === 'rebar' ).text, /epoxied$/ );
	assert.equal( savedSectionSources( [ gradeBeam, wallOn, rods ] ).embeds[ 0 ].existing, false );

} );

test( 'grout under a plate on a pour\'s grout: one label beside both, both thicknesses where they differ', async () => {

	const { savedSectionSources } = await import( '../src/section-sources.js' );
	const wallRings = [ [ [ - 3, - 0.15 ], [ 3, - 0.15 ], [ 3, 0.15 ], [ - 3, 0.15 ] ] ];
	const concrete = [ { name: 'P1-W', rings: wallRings, bottom: - 0.6, top: 1.4, status: 'new', grout: 0.025 } ];
	const line = sectionLine( [ 2.1, - 3 ], [ 2.1, 3 ] );
	const grouts = drawing => drawing.labels.filter( l => /^grout/.test( l.text ) );
	const same = siteSection( line, { concrete, ...savedSectionSources( [ gradeBeam, wallOn, rods ] ) } );
	assert.deepEqual( grouts( same ).map( l => l.text ), [ 'grout 25' ] );
	// Beside the wider of the two (the plate's skirt past the wall's 0.3 m).
	near( grouts( same )[ 0 ].span[ 1 ], 3.25, 1e-6 );
	assert.equal( same.fills.filter( f => f.kind === 'grout' ).length, 2 );
	const thicker = { ...rods, params: { ...rods.params, grout: 0.04 } };
	const differ = siteSection( line, { concrete, ...savedSectionSources( [ gradeBeam, wallOn, thicker ] ) } );
	assert.deepEqual( grouts( differ ).map( l => l.text ), [ 'grout 25 / 40' ] );
	// Apart (another pour's grout 1 m up): each its own.
	const apart = siteSection( line, { concrete: [ ...concrete, { name: 'P2', rings: [ [ [ 2, 1 ], [ 2.5, 1 ], [ 2.5, 2 ], [ 2, 2 ] ] ], bottom: 1.4, top: 2.4, status: 'new', grout: 0.025 } ] } );
	assert.equal( grouts( apart ).length, 2 );

} );

test( 'a pour\'s bars: dots where the line cuts them, the nearest of each set along it a line, inside the cover, labelled', async () => {

	const { savedSectionSources } = await import( '../src/section-sources.js' );
	const { sectionSvg } = await import( '../src/site-section-card.js' );
	// F1: a pad 2.4 m square, 0.6 m deep to -1.5, a 20M mat at 0.3 m each way and a top mat; C1, a
	// 600 mm pedestal 1.2 m tall standing on it with 8-20M verticals and 10M ties.
	const pad = { id: 'pad', kind: 'footing', name: 'F1', east: 0, north: 0, heading: 0, params: { label: 'F1', shape: 'pad', width: 2.4, length: 2.4, depth: 0.6, levelBy: 'level', bottom: - 1.5, matSize: '20M', matAt: 0.3, topMatAt: 0.3 } };
	const ped = { id: 'ped', kind: 'column', name: 'C1', east: 0, north: 0, heading: 0, params: { label: 'C1', width: 0.6, height: 1.2, levelBy: 'footing', on: 'pad', barSize: '20M', barCount: 8 } };
	const { bars } = savedSectionSources( [ pad, ped ] );
	assert.deepEqual( bars.map( b => b.name ), [ 'F1', 'C1' ] );
	// Across both, east-west through their middles.
	const concrete = [ { name: 'F1', rings: [ [ [ - 1.2, - 1.2 ], [ 1.2, - 1.2 ], [ 1.2, 1.2 ], [ - 1.2, 1.2 ] ] ], bottom: - 1.5, top: - 0.9, status: 'new' } ];
	const drawing = siteSection( sectionLine( [ - 2, 0 ], [ 2, 0 ] ), { bars, concrete } );
	const of = ( name, kind ) => kind === 'bar' ? drawing.fills.filter( f => f.kind === 'bar' && f.of === name ) : drawing.lines.filter( l => l.kind === 'rebar' && l.of === name );
	// The pad's bars running north-south are cut: a dot each, 0.3 m or so apart, near its bottom (75
	// cover) and its top.
	const dots = of( 'F1', 'bar' ).map( f => f.circle );
	assert.ok( dots.length >= 14, `${ dots.length } dots` );
	const low = dots.filter( d => d.y < - 1.2 ), high = dots.filter( d => d.y > - 1.2 );
	assert.ok( low.length >= 7 && high.length >= 7, `${ low.length } low, ${ high.length } high` );
	for ( const d of low ) assert.ok( d.y > - 1.5 + 0.075 - 1e-6 && d.y < - 1.5 + 0.075 + 0.05, `bottom bar at ${ d.y }` );
	for ( const d of high ) assert.ok( d.y < - 0.9 - 0.05 + 0.03 && d.y > - 0.9 - 0.15, `top bar at ${ d.y }` );
	// Inside its sides less the cover, and the size of a 20M across.
	for ( const d of dots ) {

		assert.ok( Math.abs( d.s - 2 ) < 1.2 - 0.05, `at s ${ d.s }` );
		near( d.rx, 0.0195 / 2, 0.002 );

	}

	// Those running east-west, along the line: the nearest of each mat a line, one a mat.
	const along = of( 'F1', 'line' );
	assert.ok( along.length >= 2, `${ along.length } lines` );
	for ( const l of along ) assert.ok( Math.abs( l.points[ 0 ][ 1 ] - l.points[ 1 ][ 1 ] ) < 1e-6 && Math.abs( l.points[ 1 ][ 0 ] - l.points[ 0 ][ 0 ] ) > 2, JSON.stringify( l.points ) );
	// The pedestal's verticals in the line's plane: lines up its height, at its faces less the cover.
	const verticals = of( 'C1', 'line' ).filter( l => Math.abs( l.points[ 0 ][ 0 ] - l.points[ 1 ][ 0 ] ) < 1e-6 );
	assert.ok( verticals.length >= 2, `${ verticals.length } verticals` );
	for ( const l of verticals ) {

		assert.ok( Math.abs( Math.abs( l.points[ 0 ][ 0 ] - 2 ) - 0.3 ) < 0.08, `at ${ l.points[ 0 ][ 0 ] }` );
		// From the pad's top (where they lap its dowels) to under its top.
		assert.ok( Math.min( ...l.points.map( p => p[ 1 ] ) ) <= - 0.9 + 1e-6 && Math.max( ...l.points.map( p => p[ 1 ] ) ) > 0.3 - 0.1, JSON.stringify( l.points ) );

	}

	// The dots over the concrete they're in.
	const order = drawing.fills.map( f => f.kind );
	assert.ok( order.includes( 'concrete' ) && order.lastIndexOf( 'concrete' ) < order.indexOf( 'bar' ) );
	// Its ties: cut where they cross the line (dots), each side.
	assert.ok( of( 'C1', 'bar' ).length >= 4 );
	// One label a pour, with its sizes and covers.
	assert.match( drawing.labels.find( l => l.id === 'bars-F1' ).text, /^F1 bars: 20M, cover 75 bottom, \d+ sides$/ );
	assert.ok( drawing.parts.some( p => p.kind === 'bars' && p.name === 'C1' ) );
	// In the card's SVG: the lines as xs-rebar, the dots as bars.
	const { svg } = sectionSvg( drawing, { scale: 25, label: 'A' } );
	assert.match( svg, /class="xs-line xs-rebar" data-of="F1"/ );
	assert.match( svg, /class="xs-fill xs-bar" data-of="C1"|class="xs-fill xs-bar"[^>]*data-of="C1"/ );
	// A line clear of both: none.
	assert.equal( siteSection( sectionLine( [ - 2, 3 ], [ 2, 3 ] ), { bars } ).fills.filter( f => f.kind === 'bar' ).length, 0 );

} );
