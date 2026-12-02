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
	// A pad's faces: south, east, north, west.
	const pad = D.normaliseFooting( { shape: 'pad', width: 2, length: 3 } );
	const faces = A.pourFaces( D.FOOTING, pad );
	assert.deepEqual( faces.map( f => [ f.n, f.out, f.length ] ), [ [ 1, [ 0, - 1 ], 2 ], [ 2, [ 1, 0 ], 3 ], [ 3, [ 0, 1 ], 2 ], [ 4, [ - 1, 0 ], 3 ] ] );
	assert.equal( A.facesWords( D.FOOTING, pad ), '1 S 2.00 m · 2 E 3.00 m · 3 N 2.00 m · 4 W 3.00 m' );
	assert.equal( A.facesWords( D.FOOTING, pad, 90 ), '1 W 2.00 m · 2 S 3.00 m · 3 E 2.00 m · 4 N 3.00 m' );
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

test( 'against: the faces lying on an existing L-shaped foundation, within 25 mm', () => {

	const L = [ [ 0, 0 ], [ 6, 0 ], [ 6, 2 ], [ 2, 2 ], [ 2, 5 ], [ 0, 5 ] ];
	// A 2 m block in the L's notch: its south face on the L's foot, its west on its upright.
	const block = D.normaliseFooting( { shape: 'pad', width: 2, length: 2, depth: 1 } );
	const onSite = A.pourFaces( D.FOOTING, block ).map( f => ( { ...f, a: [ f.a[ 0 ] + 3, f.a[ 1 ] + 3 ], b: [ f.b[ 0 ] + 3, f.b[ 1 ] + 3 ] } ) );
	assert.deepEqual( A.facesTouching( onSite, [ L ] ), [ 1, 4 ] );
	// 20 mm off still touches; 40 mm doesn't.
	const shifted = d => onSite.map( f => ( { ...f, a: [ f.a[ 0 ] + d, f.a[ 1 ] + d ], b: [ f.b[ 0 ] + d, f.b[ 1 ] + d ] } ) );
	assert.deepEqual( A.facesTouching( shifted( 0.02 ), [ L ] ), [ 1, 4 ] );
	assert.deepEqual( A.facesTouching( shifted( 0.04 ), [ L ] ), [] );

} );
