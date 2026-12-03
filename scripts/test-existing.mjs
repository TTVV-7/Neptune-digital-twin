// npm run test:existing: building on existing concrete, in Node, no browser. A pour's status (new,
// existing, demo: src/concrete-design.js) and what existing and demo pours leave out (forms, bars,
// order, form pressure), saved only where it isn't new; the existing-structure kind
// (src/existing-design.js): an outline extruded between a bottom and a top, saved compactly; the
// project's datum (src/datum.js): levels as geodetic EL; faces cast against existing work or the
// earth (src/against-design.js): no forms there, the contact area and quantities less, a wall
// formed one side only flagged for single-sided bracing; dowels drilled and epoxied into existing
// concrete (src/dowel-design.js): hole, embedment, edge distance and spacing, in the bar list; and
// the section through them (src/site-section.js) with levels in EL.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as D from '../src/concrete-design.js';
import * as F from '../src/formwork-design.js';
import * as B from '../src/rebar-design.js';
import * as E from '../src/existing-design.js';
import * as T from '../src/datum.js';
import * as S from '../src/site-section.js';
import * as C from '../src/site-section-card.js';
import * as A from '../src/against-design.js';
import * as W from '../src/falsework-design.js';
import * as G from '../src/dowel-design.js';
import { insidePolygon } from '../src/polygon.js';
import * as P from '../src/pour-works.js';
import { embedConcrete } from '../src/takeoff-design.js';

const near = ( a, b, tolerance ) => Math.abs( a - b ) <= tolerance;

// --- 1. status -------------------------------------------------------------------------------------

test( 'status: new by default and not saved; existing and demo kept and saved', () => {

	for ( const [ normalise, save, extra ] of [ [ D.normaliseFooting, D.saveFooting, { points: [ [ 0, 0 ], [ 5, 0 ] ] } ], [ D.normaliseWall, D.saveWall, { points: [ [ 0, 0 ], [ 5, 0 ] ] } ], [ D.normaliseSlab, D.saveSlab, {} ], [ D.normaliseColumn, D.saveColumn, {} ] ] ) {

		const fresh = normalise( { ...extra, label: 'X1' } );
		assert.equal( fresh.status, 'new' );
		assert.equal( 'status' in save( fresh ), false );
		assert.equal( normalise( { ...extra, status: 'junk' } ).status, 'new' );
		for ( const status of [ 'existing', 'demo' ] ) {

			const p = normalise( { ...extra, status } );
			assert.equal( p.status, status );
			assert.equal( save( p ).status, status );
			assert.deepEqual( normalise( save( p ) ), p );

		}

	}

	assert.deepEqual( Object.values( D.STATUSES ), [ 'new', 'existing', 'demo' ] );
	assert.equal( D.isExisting( { status: 'existing' } ), true );
	assert.equal( D.isExisting( { status: 'demo' } ), true );
	assert.equal( D.isExisting( { status: 'new' } ), false );

} );

test( 'existing and demo pours: no forms, no bars, no order; their notes', () => {

	const p = D.normaliseFooting( { shape: 'pad', width: 2, length: 3, depth: 0.5, status: 'existing' } );
	const shape = D.pourShape( D.FOOTING, p );
	const plan = D.existingPlan( p );
	assert.equal( plan.contact, 0 );
	assert.equal( plan.members.length, 0 );
	assert.equal( plan.pressure, null );
	const rebar = B.pourRebar( D.FOOTING, p, shape, null );
	assert.equal( rebar.bars.length, 0 );
	assert.equal( rebar.total, 0 );
	assert.equal( rebar.flags.length, 0 );
	const flags = D.existingFlags( p, shape );
	assert.match( flags[ 0 ].text, /Existing concrete/ );
	const demo = D.normaliseColumn( { width: 0.6, height: 1, status: 'demo' } );
	const demoFlags = D.existingFlags( demo, D.pourShape( D.COLUMN, demo ) );
	assert.match( demoFlags[ 0 ].text, /demolished: about 0\.36 m³ .*0\.9 t/ );
	// A new pour's bars are as they were.
	const fresh = D.normaliseFooting( { shape: 'pad' } );
	assert.ok( B.pourRebar( D.FOOTING, fresh, D.pourShape( D.FOOTING, fresh ), null ).bars.length > 0 );
	assert.ok( F.footingForms( fresh, D.pourShape( D.FOOTING, fresh ) ).contact > 0 );

} );

// --- 2. existing structures ------------------------------------------------------------------------

test( 'an existing structure: an outline extruded between its bottom and top, saved compactly', () => {

	const L = [ [ 0, 0 ], [ 6, 0 ], [ 6, 2 ], [ 2, 2 ], [ 2, 5 ], [ 0, 5 ] ];
	const p = E.normaliseExisting( { points: L, label: 'E1' } );
	assert.deepEqual( [ p.status, p.levelBy, p.bottom, p.height, p.colour ], [ 'existing', 'ground', null, 1, '' ] );
	assert.deepEqual( E.saveExisting( p ), { label: 'E1', points: L } );
	const shape = E.existingShape( p );
	assert.ok( near( shape.area, 6 * 2 + 2 * 3, 1e-9 ) );
	assert.ok( near( shape.volume, 18, 1e-9 ) );
	assert.deepEqual( E.existingLevels( p, 1.5 ), { bottom: 1.5, top: 2.5, ground: 1.5 } );
	// Set: at a level, its height, red to come out; a closing repeat goes; junk is the 2 m square.
	const set = E.normaliseExisting( { points: [ ...L, [ 0, 0 ] ], levelBy: 'level', bottom: - 1.2, height: 1.5, status: 'demo', colour: '#AA3300', label: '  Old base  ' } );
	assert.deepEqual( set.points, L );
	assert.deepEqual( E.saveExisting( set ), { label: 'Old base', status: 'demo', colour: '#aa3300', points: L, levelBy: 'level', bottom: - 1.2, height: 1.5 } );
	assert.deepEqual( E.normaliseExisting( E.saveExisting( set ) ), set );
	const levels = E.existingLevels( set, 5 );
	assert.deepEqual( [ levels.bottom, levels.ground ], [ - 1.2, 5 ] );
	assert.ok( near( levels.top, 0.3, 1e-9 ) );
	assert.equal( E.existingColour( set ), E.DEMO_COLOUR );
	assert.equal( E.existingColour( p ), E.EXISTING_COLOUR );
	assert.equal( E.normaliseExisting( { points: [ [ 0, 0 ], [ 4, 4 ], [ 4, 0 ], [ 0, 4 ] ] } ).points.length, 4 );
	assert.deepEqual( E.normaliseExisting( { points: 'x', height: - 3, colour: 'red' } ), { label: '', status: 'existing', colour: '', points: [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], levelBy: 'ground', bottom: null, height: 0.05 } );
	assert.equal( E.nextExistingLabel( [ 'E1', 'E4', 'W2' ] ), 'E5' );
	assert.deepEqual( E.rectangleOutline( 2, 4 ), [ [ - 1, - 2 ], [ 1, - 2 ], [ 1, 2 ], [ - 1, 2 ] ] );
	assert.match( E.existingNotes( set, E.existingShape( set ) )[ 0 ].text, /To be demolished: about 27\.00 m³ .*64\.8 t/ );

} );

// --- 3. the datum ----------------------------------------------------------------------------------

test( 'the datum: the site point\'s EL, levels written and typed as EL', () => {

	assert.deepEqual( T.normaliseDatum( { el: 2.6184 } ), { el: 2.618 } );
	assert.deepEqual( T.normaliseDatum( { el: 'x' } ), { el: null } );
	assert.deepEqual( T.normaliseDatum( null ), { el: null } );
	assert.deepEqual( T.normaliseDatum( { el: 1e6 } ), { el: null } );
	assert.equal( T.saveDatum( { el: null } ), null );
	assert.deepEqual( T.saveDatum( { el: 100 } ), { el: 100 } );
	assert.equal( T.elevationText( 0.75, 2.618 ), 'EL 3.368' );
	assert.equal( T.elevationText( 0.75, null ), '0.75' );
	assert.equal( T.elevationText( - 2.618, 2.618 ), 'EL 0.000' );
	assert.ok( near( T.toElevation( 1, 2.5 ), 3.5, 1e-12 ) );
	assert.ok( near( T.fromElevation( 3.5, 2.5 ), 1, 1e-12 ) );
	assert.equal( T.toElevation( 1, null ), 1 );
	assert.equal( T.datumText( 2.618 ), 'site point = EL 2.618' );
	assert.equal( S.levelText( 0.5, 100.123 ), 'EL 100.623' );
	assert.equal( S.levelText( 0.5 ), 'EL 0.50' );

} );

test( 'a section through new, existing and demo concrete: cut where it crosses, levels in EL', () => {

	// An existing L-shaped foundation, a new block in its notch, a demo pedestal beyond.
	const L = [ [ 0, 0 ], [ 6, 0 ], [ 6, 2 ], [ 2, 2 ], [ 2, 5 ], [ 0, 5 ] ];
	const line = S.sectionLine( [ - 1, 3 ], [ 12, 3 ] );
	// The line at north 3 crosses the L's upright (east 0 to 2) only.
	assert.deepEqual( S.polygonSpans( line, [ L ] ).map( span => span.map( s => Math.round( s * 1000 ) / 1000 ) ), [ [ 1, 3 ] ] );
	// Along north 1 it crosses the L's foot (0 to 6) in one span.
	assert.deepEqual( S.polygonSpans( S.sectionLine( [ - 1, 1 ], [ 12, 1 ] ), [ L ] ).map( span => span.map( s => Math.round( s * 1000 ) / 1000 ) ), [ [ 1, 7 ] ] );
	const concrete = [
		{ name: 'E1', rings: [ L ], bottom: - 1.2, top: - 0.2, status: 'existing' },
		{ name: 'F1', rings: [ [ [ 2, 2 ], [ 4, 2 ], [ 4, 4 ], [ 2, 4 ] ] ], bottom: - 1.2, top: 0, status: 'new' },
		{ name: 'Ped', rings: [ [ [ 8, 2.5 ], [ 9, 2.5 ], [ 9, 3.5 ], [ 8, 3.5 ] ] ], bottom: 0, top: 0.9, status: 'demo' },
	];
	const drawing = S.siteSection( line, { groundBefore: () => 0, concrete, datum: 2.618 }, { levelStep: 1 } );
	const fills = kind => drawing.fills.filter( f => f.kind === kind );
	assert.equal( fills( 'existing' ).length, 1 );
	assert.equal( fills( 'concrete' ).length, 1 );
	assert.equal( fills( 'demo' ).length, 1 );
	const box = f => [ Math.min( ...f.points.map( p => p[ 0 ] ) ), Math.max( ...f.points.map( p => p[ 0 ] ) ), Math.min( ...f.points.map( p => p[ 1 ] ) ), Math.max( ...f.points.map( p => p[ 1 ] ) ) ].map( v => Math.round( v * 1000 ) / 1000 );
	assert.deepEqual( box( fills( 'existing' )[ 0 ] ), [ 1, 3, - 1.2, - 0.2 ] );
	assert.deepEqual( box( fills( 'concrete' )[ 0 ] ), [ 3, 5, - 1.2, 0 ] );
	assert.deepEqual( box( fills( 'demo' )[ 0 ] ), [ 9, 10, 0, 0.9 ] );
	assert.deepEqual( drawing.parts.map( p => [ p.kind, p.name ] ), [ [ 'existing', 'E1' ], [ 'pour', 'F1' ], [ 'demo', 'Ped' ] ] );
	// Levels in EL: the datums on round ELs, the labels' levels as EL.
	assert.equal( drawing.datum, 2.618 );
	for ( const level of drawing.datums.levels ) assert.ok( near( ( level + 2.618 ) % 1, 0, 1e-6 ) || near( ( level + 2.618 ) % 1, 1, 1e-6 ), `${ level }` );
	assert.ok( drawing.labels.some( l => l.text === 'E1 (existing) · top EL 2.418' ), drawing.labels.map( l => l.text ).join( ' | ' ) );
	assert.ok( drawing.labels.some( l => l.text === 'F1 · top EL 2.618' ) );
	assert.ok( drawing.labels.some( l => l.text === 'Ped (demo) · top EL 3.518' ) );
	const svg = C.sectionSvg( drawing, { scale: 100, label: 'A' } ).svg;
	assert.match( svg, /Levels: geodetic EL \(the site point is EL 2\.618\)/ );
	assert.match( svg, />2\.0<\/text>/ );
	assert.match( svg, /fill="url\(#ss-existing\)"/ );
	assert.match( svg, /fill="url\(#ss-demo\)"/ );
	// E1's bottom level would land on F1 beside it: it's put on E1's left instead; F1's, clear, on
	// its right; neither over the other's box.
	const at = ( text, id ) => {

		const m = text.match( new RegExp( `data-id="${ id }"[^>]* x="([\\d.]+)" y="([\\d.]+)" text-anchor="(\\w+)"` ) );
		return m && { x: Number( m[ 1 ] ), y: Number( m[ 2 ] ), anchor: m[ 3 ] };

	};
	const e1 = at( svg, 'concrete-bottom-E1' ), f1 = at( svg, 'concrete-bottom-F1' );
	assert.ok( e1 && f1, svg.match( /concrete-bottom[^<]*/g )?.join( ' | ' ) );
	assert.equal( e1.anchor, 'end' );
	assert.equal( f1.anchor, 'start' );
	assert.ok( f1.x > e1.x );
	// The margin's levels all to the same decimals: every half metre, 1.5 and 2.0.
	const halves = C.sectionSvg( S.siteSection( line, { groundBefore: () => 0, concrete }, { levelStep: 0.5 } ), { scale: 100 } ).svg;
	const margin = [ ...halves.matchAll( /class="ss-level"[^>]*>([^<]+)</g ) ].map( m => m[ 1 ] );
	assert.ok( margin.length > 3 && margin.every( w => /^-?\d+\.\d$/.test( w ) ), margin.join( ' ' ) );
	const quarters = C.sectionSvg( S.siteSection( line, { groundBefore: () => 0, concrete, datum: 2.618 }, { levelStep: 0.25 } ), { scale: 100 } ).svg;
	const marginEl = [ ...quarters.matchAll( /class="ss-level"[^>]*>([^<]+)</g ) ].map( m => m[ 1 ] );
	assert.ok( marginEl.every( w => /^-?\d+\.\d\d$/.test( w ) ), marginEl.join( ' ' ) );
	// Without a datum, as before.
	const plain = S.siteSection( line, { groundBefore: () => 0, concrete } );
	assert.equal( plain.datum, null );
	assert.ok( plain.labels.some( l => l.text === 'E1 (existing) · top -0.20' ) );
	assert.match( C.sectionSvg( plain ).svg, /Levels: EL above the site point/ );

} );

// --- 4. faces cast against -------------------------------------------------------------------------

// Members on a face: those whose plan point is outside it (not past its ends by much).
const outsideOf = ( face, members ) => members.filter( m => {

	const p = m.at ?? ( m.a && m.b ? [ ( m.a[ 0 ] + m.b[ 0 ] ) / 2, ( m.a[ 1 ] + m.b[ 1 ] ) / 2 ] : m.head ?? null );
	if ( ! p ) return false;
	const [ x, y ] = [ p[ 0 ] - face.a[ 0 ], p[ 1 ] - face.a[ 1 ] ];
	const t = x * face.dir[ 0 ] + y * face.dir[ 1 ];
	const d = x * face.out[ 0 ] + y * face.out[ 1 ];
	return d > 0.005 && d < 1 && t > 0.05 && t < face.length - 0.05;

} );

test( 'against: faces numbered round the outline; typed and kept', () => {

	assert.deepEqual( A.againstOf( [ 3, 1, 3, 0, 'x', 2.5 ] ), [ 1, 3 ] );
	assert.equal( A.againstOf( 'all' ), 'all' );
	assert.deepEqual( A.againstOf( '4, 2' ), [ 2, 4 ] );
	assert.deepEqual( A.againstOf( null ), [] );
	assert.equal( A.facesText( [ 1, 3 ] ), '1, 3' );
	// A pad's faces: its front (north, placed facing north), then clockwise: east, south, west.
	const pad = D.normaliseFooting( { shape: 'pad', width: 2, length: 3 } );
	assert.equal( pad.faceOrder, 'front' );
	const faces = A.pourFaces( D.FOOTING, pad );
	assert.deepEqual( faces.map( f => [ f.n, f.out, f.length ] ), [ [ 1, [ 0, 1 ], 2 ], [ 2, [ 1, 0 ], 3 ], [ 3, [ 0, - 1 ], 2 ], [ 4, [ - 1, 0 ], 3 ] ] );
	assert.equal( A.facesWords( D.FOOTING, pad ), '1 N 2.00 m · 2 E 3.00 m · 3 S 2.00 m · 4 W 3.00 m' );
	assert.equal( A.facesWords( D.FOOTING, pad, 90 ), '1 E 2.00 m · 2 S 3.00 m · 3 W 2.00 m · 4 N 3.00 m' );
	assert.deepEqual( A.facesCompass( D.COLUMN, D.normaliseColumn( {} ), 90 ), { 1: 'east', 2: 'south', 3: 'west', 4: 'north' } );
	// Saved before (faces named, no faceOrder): the old order, south first, loaded and saved as it was.
	const old = D.normaliseFooting( { shape: 'pad', width: 2, length: 3, against: [ 1 ] } );
	assert.equal( old.faceOrder, 'south' );
	assert.deepEqual( A.pourFaces( D.FOOTING, old ).map( f => [ f.n, f.out ] ), [ [ 1, [ 0, - 1 ] ], [ 2, [ 1, 0 ] ], [ 3, [ 0, 1 ] ], [ 4, [ - 1, 0 ] ] ] );
	assert.deepEqual( D.saveFooting( old ), { shape: 'pad', width: 2, length: 3, against: [ 1 ] } );
	// In the front order its south face is 3; saved with the order beside it.
	const moved = D.normaliseFooting( { ...old, ...A.inFrontOrder( D.FOOTING, old ) } );
	assert.deepEqual( D.saveFooting( moved ), { shape: 'pad', width: 2, length: 3, against: [ 3 ], faceOrder: 'front' } );
	assert.deepEqual( D.normaliseFooting( D.saveFooting( moved ) ), moved );
	assert.deepEqual( A.againstFaces( D.FOOTING, moved ).map( f => f.out ), [ [ 0, - 1 ] ] );
	// A column likewise; a round one has no order.
	assert.deepEqual( D.saveColumn( D.normaliseColumn( { against: [ 2 ], faceOrder: 'front' } ) ), { against: [ 2 ], faceOrder: 'front' } );
	assert.ok( ! ( 'faceOrder' in D.normaliseColumn( { section: 'round' } ) ) );
	// A wall north along u = 0: its east face, its far end, its west face, its near end.
	const wall = D.normaliseWall( { points: [ [ 0, - 5 ], [ 0, 5 ] ] } );
	assert.deepEqual( A.pourFaces( D.WALL, wall ).map( f => [ f.n, f.out.map( Math.round ), Math.round( f.length * 100 ) / 100 ] ), [ [ 1, [ 1, 0 ], 10 ], [ 2, [ 0, 1 ], 0.2 ], [ 3, [ - 1, 0 ], 10 ], [ 4, [ 0, - 1 ], 0.2 ] ] );

} );

test( 'against: a pad on two faces loses their side boards, stakes and contact', () => {

	const p = D.normaliseFooting( { shape: 'pad', width: 2, length: 2, depth: 0.5, against: [ 1, 2 ] } );
	const shape = D.pourShape( D.FOOTING, p );
	const before = F.footingForms( p, shape );
	const plan = A.applyAgainst( before, D.FOOTING, p );
	assert.ok( near( before.contact, 4, 1e-9 ) );
	assert.ok( near( plan.contact, 2, 1e-9 ) );
	assert.ok( near( plan.quantities.contact, 2, 1e-9 ) );
	const faces = A.pourFaces( D.FOOTING, p );
	for ( const face of faces.slice( 0, 2 ) ) assert.equal( outsideOf( face, plan.members ).length, 0, `face ${ face.n }` );
	for ( const face of faces.slice( 2 ) ) assert.ok( outsideOf( face, plan.members ).length > 0, `face ${ face.n }` );
	assert.ok( plan.quantities.stakes.count < before.quantities.stakes.count );
	assert.equal( plan.quantities.stakes.count, plan.members.filter( m => m.type === 'stake' ).length );
	assert.equal( plan.quantities.boards.count, plan.members.filter( m => m.type === 'board' ).length );
	assert.match( plan.summary, /side boards on edge, 4\.0 m of side/ );
	assert.match( plan.flags.find( f => f.id === 'against' ).text, /^Faces 1, 2 cast against existing work or the earth: no forms there, 2\.00 m² less form contact/ );
	// None against: the plan as it was.
	const none = D.normaliseFooting( { shape: 'pad' } );
	const plain = F.footingForms( none, D.pourShape( D.FOOTING, none ) );
	assert.equal( A.applyAgainst( plain, D.FOOTING, none ), plain );

} );

test( 'against: a wall cast against on one side is a single-sided form, flagged; ply sheets and studs less', () => {

	const p = D.normaliseWall( { points: [ [ 0, - 5 ], [ 0, 5 ] ], against: [ 1 ] } );
	const shape = D.pourShape( D.WALL, p );
	const before = F.wallForms( p, shape );
	const plan = A.applyAgainst( before, D.WALL, p );
	assert.ok( near( before.contact, 48.96, 1e-6 ) );
	assert.ok( near( plan.contact, 24.96, 1e-6 ) );
	assert.equal( plan.members.filter( m => m.type === 'tie' ).length, 0 );
	assert.equal( plan.quantities.ties.count, 0 );
	assert.equal( plan.oneSided, true );
	const flag = plan.flags.find( f => f.id === 'one-sided' );
	assert.equal( flag.level, 'warn' );
	assert.match( flag.text, /single-sided form.*single-sided bracing system.*professional engineer/ );
	assert.ok( ! plan.flags.some( f => f.id === 'tie-load' ) );
	// The east face's studs and ply gone, the west's kept.
	assert.ok( plan.members.filter( m => m.type === 'stud' ).every( m => m.at[ 0 ] < 0 ) );
	assert.ok( plan.members.filter( m => m.type === 'ply' && ! m.end ).every( m => m.a[ 0 ] < 0 ) );
	assert.equal( plan.quantities.studs.count, plan.members.filter( m => m.type === 'stud' ).length );
	assert.ok( plan.quantities.studs.count < before.quantities.studs.count );
	assert.equal( plan.quantities.plySheets, Math.ceil( 24.96 / ( 1.2192 * 2.4384 ) ) );
	assert.match( plan.summary, /single-sided: no ties, braced back/ );
	// Its far end against too (a bulkhead less).
	const end = A.applyAgainst( before, D.WALL, D.normaliseWall( { points: [ [ 0, - 5 ], [ 0, 5 ] ], against: [ 2 ] } ) );
	assert.equal( end.quantities.bulkheads.count, 1 );
	assert.ok( end.members.some( m => m.type === 'tie' ) );

} );

test( 'against: a wall cast against on every face has no forms and isn\'t single-sided; on both sides, only its ends formed', () => {

	for ( const against of [ 'all', [ 1, 2, 3, 4 ] ] ) {

		const p = D.normaliseWall( { points: [ [ 0, - 5 ], [ 0, 5 ] ], against } );
		const plan = A.applyAgainst( F.wallForms( p, D.pourShape( D.WALL, p ) ), D.WALL, p );
		assert.equal( plan.contact, 0 );
		assert.equal( plan.members.length, 0 );
		assert.equal( plan.oneSided, false, JSON.stringify( against ) );
		assert.ok( ! plan.flags.some( f => f.id === 'one-sided' || f.id === 'ties-against' ) );
		assert.match( plan.flags.find( f => f.id === 'against' ).text, /cast against on every face/ );
		assert.equal( plan.summary, 'none: cast against on every face' );

	}

	// Both sides against, its ends formed: bulkheads only, not a single-sided form.
	const p = D.normaliseWall( { points: [ [ 0, - 5 ], [ 0, 5 ] ], against: [ 1, 3 ] } );
	const plan = A.applyAgainst( F.wallForms( p, D.pourShape( D.WALL, p ) ), D.WALL, p );
	assert.ok( near( plan.contact, 0.96, 1e-6 ) );
	assert.equal( plan.oneSided, false );
	assert.ok( ! plan.flags.some( f => f.id === 'one-sided' ) );

} );

test( 'against: existing work covering part of a face\'s height takes off only that part', () => {

	// A 2.4 m wall, its east face (1) against existing work its bottom 0.5 m.
	const p = D.normaliseWall( { points: [ [ 0, - 5 ], [ 0, 5 ] ], against: [ 1 ] } );
	const before = F.wallForms( p, D.pourShape( D.WALL, p ) );
	const low = A.applyAgainst( before, D.WALL, p, { what: 'E1', covered: { 1: [ [ - 1, 0.5 ] ] } } );
	assert.ok( near( low.contact, 48.96 - 10 * 0.5, 1e-6 ), `${ low.contact }` );
	assert.ok( near( low.against.area, 5, 1e-6 ) );
	// The east face's ply and studs stay over it (cut back to its top), ties above it too: not
	// single-sided. The west face's as they were.
	assert.equal( low.oneSided, false );
	assert.ok( ! low.flags.some( f => f.id === 'one-sided' ) );
	const east = low.members.filter( m => ( m.type === 'stud' && m.at[ 0 ] > 0 ) || ( m.type === 'ply' && ! m.end && m.a[ 0 ] > 0 ) );
	assert.ok( east.some( m => m.type === 'stud' ) && east.some( m => m.type === 'ply' ) );
	assert.ok( east.every( m => m.y0 === 0.5 && m.y1 === 2.4 ), JSON.stringify( east.map( m => [ m.type, m.y0, m.y1 ] ) ) );
	assert.ok( low.members.filter( m => m.type === 'stud' && m.at[ 0 ] < 0 ).every( m => m.y0 === 0 ) );
	assert.ok( near( low.quantities.studs.metres, before.quantities.studs.metres - 0.5 * east.filter( m => m.type === 'stud' ).length, 1e-6 ) );
	const ties = low.members.filter( m => m.type === 'tie' );
	assert.ok( ties.length > 0 && ties.every( m => m.y > 0.5 ) );
	assert.ok( ties.length < before.members.filter( m => m.type === 'tie' ).length );
	assert.equal( low.quantities.ties.count, ties.length );
	// Walers within its bottom 0.5 m come off; those above stay.
	const walers = m => m.type === 'waler' && ( m.a[ 0 ] + m.b[ 0 ] ) > 0;
	assert.ok( low.members.filter( walers ).every( m => m.y > 0.5 ) );
	assert.ok( low.members.filter( walers ).length > 0 );
	assert.match( low.flags.find( f => f.id === 'against' ).text, /^Face 1 cast against E1 \(face 1 to 0\.50 m up, formed the rest of its height\): no forms there, 5\.00 m² less/ );
	// Covered all the way up (or nothing known behind it): as before, single-sided.
	const tall = A.applyAgainst( before, D.WALL, p, { covered: { 1: [ [ - 1, 3 ] ] } } );
	const typed = A.applyAgainst( before, D.WALL, p );
	for ( const plan of [ tall, typed ] ) {

		assert.ok( near( plan.contact, 24.96, 1e-6 ) );
		assert.equal( plan.oneSided, true );

	}

	// Work beside it but wholly above or below it: nothing cast against.
	assert.equal( A.applyAgainst( before, D.WALL, p, { covered: { 1: [ [ 3, 4 ] ] } } ), before );
	// A pad 1.2 m deep against work 1 m tall on two faces: 2 m² off each, its ply kept above.
	const pad = D.normaliseFooting( { shape: 'pad', width: 2, length: 2, depth: 1.2, forms: 'ply', against: [ 1, 4 ] } );
	const padPlan = A.applyAgainst( F.footingForms( pad, D.pourShape( D.FOOTING, pad ) ), D.FOOTING, pad, { covered: { 1: [ [ 0, 1 ] ], 4: [ [ 0, 1 ] ] } } );
	assert.ok( near( padPlan.contact, 9.6 - 4, 1e-6 ), `${ padPlan.contact }` );
	// A slab's edge against work its lower half: half its thickness off.
	const s = D.normaliseSlab( { points: [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 0, 10 ] ], against: [ 1 ] } );
	const slab = W.slabFalsework( s, D.pourShape( D.SLAB, s ), D.pourLevels( D.SLAB, s, 0 ), () => 0 );
	assert.ok( near( slab.contact - A.applyAgainst( slab, D.SLAB, s, { covered: { 1: [ [ - 1, 0.1 ] ] } } ).contact, 10 * 0.1, 1e-9 ) );

} );

test( 'against: a round column is cast against all round or not at all', () => {

	const c = D.normaliseColumn( { section: 'round', against: [ 1, 3 ] } );
	const before = F.columnForms( c, D.pourShape( D.COLUMN, c ) );
	const plan = A.applyAgainst( before, D.COLUMN, c );
	assert.equal( plan.contact, before.contact );
	assert.equal( plan.members.length, before.members.length );
	assert.match( plan.flags.find( f => f.id === 'against-round' ).text, /round column is cast against all round or not at all: its face numbers \(1, 3\) are left out/ );
	assert.deepEqual( A.againstFaces( D.COLUMN, c ), [] );
	const all = D.normaliseColumn( { section: 'round', against: 'all' } );
	assert.equal( A.applyAgainst( F.columnForms( all, D.pourShape( D.COLUMN, all ) ), D.COLUMN, all ).contact, 0 );

} );

test( 'against: a column loses its clamps, a slab its edge forms there', () => {

	const c = D.normaliseColumn( { against: [ 1 ] } );
	const plan = A.applyAgainst( F.columnForms( c, D.pourShape( D.COLUMN, c ) ), D.COLUMN, c );
	assert.ok( near( plan.contact, 0.4 * 3 * 3, 1e-9 ) );
	assert.equal( plan.members.filter( m => m.type === 'clamp' ).length, 0 );
	assert.equal( plan.quantities.clamps.count, 0 );
	assert.equal( plan.flags.find( f => f.id === 'column-against' ).level, 'warn' );
	assert.equal( plan.members.filter( m => m.type === 'ply' ).length, 3 );
	const s = D.normaliseSlab( { points: [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 0, 10 ] ], against: [ 1 ] } );
	const shape = D.pourShape( D.SLAB, s );
	const before = W.slabFalsework( s, shape, D.pourLevels( D.SLAB, s, 0 ), () => 0 );
	const after = A.applyAgainst( before, D.SLAB, s );
	assert.ok( near( before.contact - after.contact, 10 * 0.2, 1e-9 ) );
	assert.ok( after.members.filter( m => m.type === 'edge' ).every( m => ! ( Math.abs( m.a[ 1 ] ) < 1e-6 && Math.abs( m.b[ 1 ] ) < 1e-6 ) ) );
	assert.ok( after.quantities.edges.brackets < before.quantities.edges.brackets );
	assert.equal( after.members.filter( m => m.type === 'shore' ).length, before.members.filter( m => m.type === 'shore' ).length );

} );

test( 'against: no form checks on faces not formed; none at all with nothing formed', () => {

	// A 1500 mm column, wider than clamps go: warned formed, not cast against all round or on a face.
	const wide = against => D.normaliseColumn( { width: 1.5, height: 2, against, faceOrder: 'front' } );
	const ids = against => A.applyAgainst( F.columnForms( wide( against ), D.pourShape( D.COLUMN, wide( against ) ) ), D.COLUMN, wide( against ) ).flags.map( f => f.id );
	assert.ok( ids( [] ).includes( 'clamp-size' ) );
	for ( const against of [ 'all', [ 1, 2, 3, 4 ] ] ) {

		const left = ids( against );
		assert.deepEqual( left, [ 'against' ], JSON.stringify( left ) );

	}

	assert.ok( ! ids( [ 2 ] ).includes( 'clamp-size' ) );
	assert.ok( ids( [ 2 ] ).includes( 'column-against' ) );
	// A wall cast against on both sides and its ends: no tie, brace or pressure notes.
	const w = D.normaliseWall( { points: [ [ 0, 0 ], [ 6, 0 ] ], height: 4, against: 'all' } );
	assert.deepEqual( A.applyAgainst( F.wallForms( w, D.pourShape( D.WALL, w ) ), D.WALL, w ).flags.map( f => f.id ), [ 'against' ] );

} );

test( 'against: the faces lying on an existing L-shaped foundation, within 25 mm', () => {

	const L = [ [ 0, 0 ], [ 6, 0 ], [ 6, 2 ], [ 2, 2 ], [ 2, 5 ], [ 0, 5 ] ];
	// A 2 m block in the L's notch: its south face on the L's foot, its west on its upright.
	const block = D.normaliseFooting( { shape: 'pad', width: 2, length: 2, depth: 1 } );
	const onSite = A.pourFaces( D.FOOTING, block ).map( f => ( { ...f, a: [ f.a[ 0 ] + 3, f.a[ 1 ] + 3 ], b: [ f.b[ 0 ] + 3, f.b[ 1 ] + 3 ] } ) );
	// Its back (3, south) and left (4, west).
	assert.deepEqual( A.facesTouching( onSite, [ L ] ), [ 3, 4 ] );
	// 20 mm off still touches; 40 mm doesn't.
	const shifted = d => onSite.map( f => ( { ...f, a: [ f.a[ 0 ] + d, f.a[ 1 ] + d ], b: [ f.b[ 0 ] + d, f.b[ 1 ] + d ] } ) );
	assert.deepEqual( A.facesTouching( shifted( 0.02 ), [ L ] ), [ 3, 4 ] );
	assert.deepEqual( A.facesTouching( shifted( 0.04 ), [ L ] ), [] );

} );

// --- 5. dowels drilled and epoxied ----------------------------------------------------------------

test( 'dowels: typical holes and embedment for the bar, to verify against the maker\'s data', () => {

	assert.deepEqual( [ G.holeOf( '15M' ).mm, G.holeOf( '15M' ).words ], [ 20, '20 mm' ] );
	assert.equal( G.holeOf( '#5' ).words, '3/4 in (19 mm)' );
	assert.equal( G.embedmentOf( '15M' ), 0.25 );
	assert.equal( G.embedmentOf( '25M' ), 0.4 );
	assert.ok( near( G.embedmentOf( '#5' ), 10 * 0.0254, 1e-9 ) );
	assert.ok( near( G.leastEdge( '15M' ), 0.096, 1e-9 ) );
	assert.equal( G.leastEdge( '10M' ), 0.075 );

} );

test( 'dowels: a block cast against an existing L on two faces, drilled and epoxied into each, in its bar list', () => {

	// The block 2 m square, 1.2 m deep, in the L's notch; the L's 1 m deep from the block's bottom.
	const p = D.normaliseFooting( { shape: 'pad', width: 2, length: 2, depth: 1.2, forms: 'ply', against: [ 1, 4 ], label: 'B1' } );
	const shape = D.pourShape( D.FOOTING, p );
	const L = [ [ - 3, - 3 ], [ 3, - 3 ], [ 3, - 1 ], [ - 1, - 1 ], [ - 1, 2 ], [ - 3, 2 ] ];
	const faces = A.pourFaces( D.FOOTING, p ).filter( f => [ 1, 4 ].includes( f.n ) ).map( face => ( { face, label: 'E1', rings: [ L ], y0: 0, y1: 1 } ) );
	const dowels = G.epoxyDowels( D.FOOTING, p, shape, { faces } );
	assert.deepEqual( dowels.groups.map( g => [ g.into, g.where, g.size, g.count, g.hole.mm, g.embed, g.projection ] ), [ [ 'E1', 'face 1', '15M', 18, 20, 0.25, 0.6 ], [ 'E1', 'face 4', '15M', 18, 20, 0.25, 0.6 ] ] );
	for ( const g of dowels.groups ) {

		assert.ok( near( g.edge, 0.15, 1e-6 ), `${ g.where } edge ${ g.edge }` );
		assert.ok( g.spacing >= G.leastSpacing( '15M' ) );
		assert.ok( near( g.room, 1.95, 1e-6 ), `${ g.where } room ${ g.room }` );

	}

	assert.deepEqual( dowels.flags.map( f => f.id ), [ 'epoxy-dowels', 'epoxy-dowels' ] );
	assert.match( dowels.flags[ 0 ].text, /^18 15M dowels drilled and epoxied into E1 \(face 1\): 20 mm holes 250 mm deep \(typical adhesive-anchor values: verify against the adhesive maker's ESR \/ CCMC data\), each lapped 600 mm into the pour \(850 mm long\)/ );
	// Each dowel embedded in the L and lapped into the block: one end out past the face, one in.
	for ( const bar of dowels.bars ) {

		const [ a, b ] = bar.run.map( ( [ x, , z ] ) => [ x, - z ] );
		assert.ok( insidePolygon( L, ...a ), `${ a } in the L` );
		assert.ok( Math.abs( b[ 0 ] ) < 1 && Math.abs( b[ 1 ] ) < 1, `${ b } in the block` );

	}

	// In its bar list, drilled and epoxied.
	const rebar = B.pourRebar( D.FOOTING, p, shape, null );
	const all = G.withDowels( rebar, dowels, p, D.FOOTING );
	const rows = B.barList( all, 'B1' );
	const row = rows.find( r => r.where.includes( 'drilled & epoxied' ) );
	assert.deepEqual( [ row.size, row.count, row.length, row.shape ], [ '15M', 36, 0.85, 'straight' ] );
	assert.match( row.where, /drilled & epoxied into E1, face 1; drilled & epoxied into E1, face 4/ );
	assert.equal( row.mark, `B1-${ rebar.bars.length + 1 }` );
	assert.ok( near( all.total, rebar.total + 36 * 0.85 * 1.57, 0.2 ) );
	assert.equal( all.count, rebar.count + 36 );
	assert.match( B.barListCsv( rows ), /drilled & epoxied into E1/ );

} );

test( 'dowels: a column on an existing pedestal, beside its verticals; edge distance and embedment checked', () => {

	const c = D.normaliseColumn( { levelBy: 'footing', on: 'iped', label: 'C1' } );
	const shape = D.pourShape( D.COLUMN, c );
	const rebar = B.pourRebar( D.COLUMN, c, shape, null );
	const square = h => [ [ - h, - h ], [ h, - h ], [ h, h ], [ - h, h ] ];
	const big = G.epoxyDowels( D.COLUMN, c, shape, { on: { label: 'P1', rings: [ square( 0.5 ) ], depth: 0.6 }, rebar } );
	assert.deepEqual( big.groups.map( g => [ g.where, g.size, g.count, g.embed ] ), [ [ 'its top', '25M', 8, 0.4 ] ] );
	// Beside 8-25M verticals in a 400 mm column they're closer than 6 bars: flagged.
	assert.deepEqual( big.flags.map( f => f.id ), [ 'epoxy-dowels', 'dowel-spacing' ] );
	// Each dowel beside a vertical, down into the pedestal.
	for ( const bar of big.bars ) assert.ok( near( bar.run[ 0 ][ 1 ], - 0.4, 1e-9 ) && bar.run[ 1 ][ 1 ] > 0 );
	// A pedestal only 0.5 m across and 0.3 m deep: too near its edge, not deep enough.
	const small = G.epoxyDowels( D.COLUMN, c, shape, { on: { label: 'P1', rings: [ square( 0.25 ) ], depth: 0.3 }, rebar } );
	assert.deepEqual( small.flags.map( f => [ f.id, f.level ] ), [ [ 'epoxy-dowels', 'note' ], [ 'dowel-edge', 'warn' ], [ 'dowel-spacing', 'warn' ], [ 'dowel-embed', 'warn' ] ] );
	assert.match( small.flags[ 1 ].text, /come \d+ mm from its edge, under the 151 mm \(6 bars\)/ );
	assert.match( small.flags[ 3 ].text, /400 mm holes need more than P1 gives there \(250 mm/ );
	// A 10 × 20 m pad on existing work: round its edge at 400 mm by default (not 1326 over its
	// plan), a grid when asked for; worked out quickly either way.
	const pad = D.normaliseFooting( { shape: 'pad', width: 10, length: 20, depth: 1, levelBy: 'footing', on: 'ie1' } );
	const padShape = D.pourShape( D.FOOTING, pad );
	const under = { label: 'E1', rings: [ padShape.outline[ 0 ].map( ( [ u, v ] ) => [ u * 1.2, v * 1.2 ] ) ], depth: 0.6 };
	let t = performance.now();
	const edge = G.epoxyDowels( D.FOOTING, pad, padShape, { on: under } );
	assert.deepEqual( edge.groups.map( g => [ g.where, g.count ] ), [ [ 'its top', 150 ] ] );
	assert.ok( near( edge.groups[ 0 ].spacing, 9.7 / 25, 1e-9 ), `${ edge.groups[ 0 ].spacing }` );
	assert.ok( near( edge.groups[ 0 ].edge, 1.15, 1e-9 ) );
	for ( const bar of edge.bars ) {

		const [ u, v ] = [ bar.run[ 0 ][ 0 ], - bar.run[ 0 ][ 2 ] ];
		assert.ok( near( Math.abs( u ), 4.85, 1e-9 ) || near( Math.abs( v ), 9.85, 1e-9 ), `${ u }, ${ v } round its edge` );

	}

	const grid = G.epoxyDowels( D.FOOTING, { ...pad, dowelGrid: true }, padShape, { on: under } );
	assert.equal( grid.groups[ 0 ].count, 1326 );
	assert.ok( near( grid.groups[ 0 ].spacing, 0.388, 1e-3 ) );
	assert.ok( performance.now() - t < 150, `${ performance.now() - t } ms` );
	assert.equal( D.normaliseFooting( { dowelGrid: 'yes' } ).dowelGrid, false );
	assert.deepEqual( D.saveFooting( { ...D.normaliseFooting( { shape: 'pad' } ), dowelGrid: true } ), { shape: 'pad', dowelGrid: true } );
	assert.ok( ! ( 'dowelGrid' in D.saveFooting( D.normaliseFooting( { shape: 'pad' } ) ) ) );
	// A wall on existing work, its dowels left out: none.
	const w = D.normaliseWall( { points: [ [ 0, 0 ], [ 4, 0 ] ], dowels: false } );
	assert.equal( G.epoxyDowels( D.WALL, w, D.pourShape( D.WALL, w ), { on: { label: 'E1', rings: [ square( 10 ) ], depth: 1 }, rebar: B.pourRebar( D.WALL, w, D.pourShape( D.WALL, w ) ) } ).bars.length, 0 );

} );

// Saved items for pour-works.js: an existing block E (4 x 2 m), and a wall along its north face.
const block = more => ( { id: 'e', kind: E.EXISTING, east: 0, north: 0, heading: 0, params: { points: [ [ - 2, - 1 ], [ 2, - 1 ], [ 2, 1 ], [ - 2, 1 ] ], levelBy: 'level', bottom: 0, ...more } } );
const northWall = more => ( { id: 'w', kind: D.WALL, east: 0, north: 0, heading: 0, params: { points: [ [ - 2, 1.1 ], [ 2, 1.1 ] ], levelBy: 'level', bottom: 0, height: 3, thickness: 0.2, ...more } } );

test( 'existing work cut for partial demo stands to its cut: what stands on it, and what\'s cast against it', () => {

	const cut = block( { height: 3, cutAt: 1 } );
	assert.deepEqual( P.levelsOf( cut, [ cut ] ), { bottom: 0, top: 1, ground: 0, cut: 1, whole: 3 } );
	// A wall on it sits at the cut.
	const on = { id: 'w', kind: D.WALL, east: 0, north: 0, heading: 0, params: { points: [ [ - 1, 0 ], [ 1, 0 ] ], levelBy: 'footing', on: 'e', height: 3 } };
	assert.equal( P.pourWorks( on, [ cut, on ] ).levels.bottom, 1 );
	// Cast against its 1 m left: 4 m², not 12.
	const wall = northWall( { against: [ 1 ] } );
	const works = P.pourWorks( wall, [ cut, wall ] );
	assert.ok( Math.abs( works.plan.against.area - 4 ) < 0.01, `against ${ works.plan.against.area }` );
	// Its dowels into it, drilled only into what's left.
	const dowelled = northWall( { against: [ 1 ], dowelAt: 0.4 } );
	const group = P.pourWorks( dowelled, [ cut, dowelled ] ).dowels.groups[ 0 ];
	assert.ok( group && group.edge <= 0.5 + 1e-6, JSON.stringify( group ) );
	// Anchor rods set in its top: as deep as what's left.
	const rods = { id: 'm', kind: 'embed', east: 0, north: 0, heading: 0, params: { on: 'e' } };
	assert.equal( embedConcrete( rods, [ cut, rods ] ).depth, 1 );

} );

test( 'stepped existing work is cast against tier by tier', () => {

	// A 1 m lower tier, its upper tier (to 3 m) set back from the wall's face: as a plain 1 m block.
	const stepped = block( { steps: [ { points: [ [ - 2, - 1 ], [ 2, - 1 ], [ 2, 1 ], [ - 2, 1 ] ], from: 0, to: 1 }, { points: [ [ - 2, - 1 ], [ 2, - 1 ], [ 2, 0 ], [ - 2, 0 ] ], from: 1, to: 3 } ] } );
	const plain = block( { height: 1 } );
	const of = ex => {

		const wall = northWall( { against: 'all', dowelAt: 0.4 } );
		const w = P.pourWorks( wall, [ ex, wall ] );
		return { contact: w.plan.contact.toFixed( 2 ), against: w.plan.against.area.toFixed( 2 ), faces: w.touching.map( t => t.faces ), dowels: w.dowels.groups.map( g => [ g.where, g.count ] ) };

	};
	assert.deepEqual( of( stepped ), of( plain ) );
	assert.equal( of( plain ).contact, '8.00' );
	// Flush with both tiers: covered all the way up, each tier's dowels in its own height.
	const flush = block( { steps: [ { points: [ [ - 2, - 1 ], [ 2, - 1 ], [ 2, 1 ], [ - 2, 1 ] ], from: 0, to: 1 }, { points: [ [ - 2, 0 ], [ 2, 0 ], [ 2, 1 ], [ - 2, 1 ] ], from: 1, to: 3 } ] } );
	const wall = northWall( { against: [ 1 ] } );
	assert.ok( Math.abs( P.pourWorks( wall, [ flush, wall ] ).plan.against.area - 12 ) < 0.01 );

} );

test( 'existing extruded pours are existing work: rings of every tier, stood on, cast against, set in', () => {

	const ext = { id: 'x', kind: 'extrude', east: 0, north: 0, heading: 0, params: { points: [ [ - 2, - 1 ], [ 2, - 1 ], [ 2, 1 ], [ - 2, 1 ] ], height: 1, status: 'existing', levelBy: 'level', bottom: - 1 } };
	assert.ok( P.isWorkItem( ext ) );
	assert.ok( ! P.isWorkItem( { ...ext, params: { ...ext.params, status: 'new' } } ) );
	assert.equal( P.ringsOnSite( { ...ext, params: { ...ext.params, steps: [ { points: ext.params.points, from: 0, to: 0.5 }, { points: [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], from: 0.5, to: 1 } ] } } ).length, 2 );
	const wall = { id: 'w', kind: D.WALL, east: 0, north: 0, heading: 0, params: { points: [ [ - 1.5, 0 ], [ 1.5, 0 ] ], levelBy: 'footing', on: 'x', height: 2 } };
	const w = P.pourWorks( wall, [ ext, wall ] );
	assert.ok( w.support?.work );
	assert.deepEqual( [ w.levels.bottom, w.levels.top ], [ 0, 2 ] );
	assert.ok( w.dowels.groups.length > 0 );
	const rods = { id: 'm', kind: 'embed', east: 0, north: 0, heading: 0, params: { on: 'x' } };
	const concrete = embedConcrete( rods, [ ext, rods ] );
	assert.deepEqual( [ concrete.depth, concrete.existing ], [ 1, true ] );
	// Cast against it.
	const against = northWall( { against: [ 1 ], bottom: - 1, height: 2 } );
	assert.ok( Math.abs( P.pourWorks( against, [ ext, against ] ).plan.against.area - 4 ) < 0.01 );

} );

test( 'a saw cut on a step: the tier just below it', () => {

	const steps = [ { points: [ [ - 2, - 1 ], [ 2, - 1 ], [ 2, 1 ], [ - 2, 1 ] ], from: 0, to: 1 }, { points: [ [ - 2, - 1 ], [ 2, - 1 ], [ 2, 0 ], [ - 2, 0 ] ], from: 1, to: 3 } ];
	const p = E.normaliseExisting( { steps, levelBy: 'level', bottom: 0, cutAt: 1 } );
	const demo = E.existingDemo( p, E.existingLevels( p, 0 ) );
	assert.ok( Math.abs( demo.cut.length - 12 ) < 1e-6 && Math.abs( demo.cut.area - 8 ) < 1e-6, JSON.stringify( demo.cut ) );
	assert.ok( Math.abs( demo.volume - 8 ) < 1e-6 );

} );

test( 'a pad saved in the old face order: its dowel faces renumbered with its against', () => {

	const old = D.normaliseFooting( { shape: 'pad', width: 2, length: 3, against: [ 1 ], dowelFace: [ 1, 2 ] } );
	assert.equal( old.faceOrder, 'south' );
	assert.deepEqual( A.inFrontOrder( D.FOOTING, old ), { against: [ 3 ], faceOrder: 'front', dowelFace: [ 2, 3 ] } );
	// Its faces in the new order are the same faces.
	const moved = D.normaliseFooting( { ...old, ...A.inFrontOrder( D.FOOTING, old ) } );
	const out = ( params, list ) => A.pourFaces( D.FOOTING, params ).filter( f => list.includes( f.n ) ).map( f => f.out.join() ).sort();
	assert.deepEqual( out( moved, moved.dowelFace ), out( old, old.dowelFace ) );

} );
