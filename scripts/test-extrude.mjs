// node --test scripts/test-extrude.mjs: extruded pours and stepped / chamfered / cut existing work
// (src/extrude-shape.js, src/extrude-design.js, src/existing-design.js's extras), their sections
// (src/site-section.js) and pictures of them (worker/drive/section-view.js), and lines joined into
// outlines off an underlay layer (worker/drive/mcp-shapes.js).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { solidShape, cutCorners, insetTerms } from '../src/extrude-shape.js';
import { EXTRUDE, barsOf, demoOf, dowelsOf, extrudeFaces, extrudeForms, extrudeLevels, extrudeRebar, extrudeShape, formsOf, nextExtrudeLabel, normaliseExtrude, overlappingTiers, saveExtrude } from '../src/extrude-design.js';
import { extrudeWorks, fixedLevels, levelsOf } from '../src/pour-works.js';
import { existingDemo, existingLevels, existingNotes, existingShape, normaliseExisting, saveExisting } from '../src/existing-design.js';
import { pourShape } from '../src/concrete-design.js';
import { sectionLine, siteSection } from '../src/site-section.js';
import { sectionView } from '../worker/drive/section-view.js';
import { fetchDxf, joinLines } from '../worker/drive/mcp-shapes.js';

const near = ( a, b, tol = 1e-6, what = '' ) => assert.ok( Math.abs( a - b ) <= tol, `${ what } ${ a } vs ${ b }` );
const SQUARE = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ];
const L1 = [ [ 0, 0 ], [ 3, 0 ], [ 3, 1 ], [ 1, 1 ], [ 1, 2 ], [ 0, 2 ] ];
const L2 = [ [ 0, 0 ], [ 2.5, 0 ], [ 2.5, 1 ], [ 1, 1 ], [ 1, 2 ], [ 0, 2 ] ];

test( 'volumes are exact: a prism, a top chamfer, a bottom and corner chamfers', () => {

	near( solidShape( { points: SQUARE, height: 1 } ).volume, 4 );
	// A 2 x 2 x 1 block with a 0.2 m top chamfer: 4 - (L c² / 2 - K c³ / 3), L = 8, K = 4.
	near( solidShape( { points: SQUARE, height: 1, chamferTop: 0.2 } ).volume, 4 - ( 8 * 0.04 / 2 - 4 * 0.008 / 3 ) );
	// Corner chamfers cut a c² / 2 triangle off each convex corner, the whole height.
	near( solidShape( { points: SQUARE, height: 1, chamferVertical: 0.1 } ).volume, 4 - 4 * 0.005 );
	assert.equal( cutCorners( SQUARE, 0.1 ).length, 8 );
	// The L's reflex corner isn't cut.
	assert.equal( cutCorners( L1, 0.1 ).length, 11 );
	near( insetTerms( L1 ).area, 4 );

} );

test( 'an L-shaped notched block in two tiers: one element, its faces numbered tier by tier, forms and against', () => {

	const p = normaliseExtrude( { points: L1, steps: [ { points: L1, from: 0, to: 0.525 }, { points: L2, from: 0.525, to: 1 } ], levelBy: 'level', bottom: - 1, against: [ 1 ] } );
	assert.equal( p.height, 1 );
	const shape = extrudeShape( p );
	near( shape.volume, 4 * 0.525 + 3.5 * 0.475, 1e-9, 'volume' );
	const faces = extrudeFaces( p );
	assert.equal( faces.length, 12 );
	assert.deepEqual( faces.map( f => f.tier ), [ 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2 ] );
	assert.deepEqual( faces[ 0 ].a, [ 0, 0 ] );
	const forms = extrudeForms( p, extrudeLevels( p, 0 ) );
	assert.notEqual( forms.system, 'earth' );
	near( forms.against.area, 3 * 0.525, 1e-6, 'face 1 against' );
	// Every vertical face formed but face 1 (the notch's top included only as its riser).
	near( forms.contact, 10 * 0.525 + 9 * 0.475 - 3 * 0.525, 1e-6, 'contact' );
	assert.deepEqual( overlappingTiers( { steps: [ { points: L1, from: 0, to: 1 }, { points: L2, from: 0.5, to: 1.5 } ] } ).length, 1 );
	// No bars unless asked for.
	assert.equal( extrudeRebar( p ).bars.length, 0 );
	assert.ok( extrudeRebar( { ...p, barAt: 0.3 } ).total > 0 );

} );

test( 'saved as given, a plain extrude small; labels X1, X2...; the against machinery takes a tier', () => {

	const plain = saveExtrude( normaliseExtrude( { label: 'X1', points: SQUARE } ) );
	assert.deepEqual( plain, { label: 'X1', points: SQUARE } );
	const stepped = saveExtrude( normaliseExtrude( { points: L1, steps: [ { points: L1, from: 0, to: 0.5 }, { points: L2, from: 0.5, to: 1 } ], chamferTop: 0.02 } ) );
	assert.equal( stepped.height, undefined );
	assert.equal( stepped.steps.length, 2 );
	assert.deepEqual( saveExtrude( normaliseExtrude( stepped ) ), stepped );
	assert.equal( nextExtrudeLabel( [ 'X1', 'X3', 'F1' ] ), 'X4' );
	near( pourShape( EXTRUDE, normaliseExtrude( { points: SQUARE, height: 2 } ) ).volume, 8 );

} );

test( 'existing structures: old layouts save byte for byte; steps, chamfers, condition, verify, adjacent saved only when set', () => {

	const old = { label: 'E1', points: SQUARE, levelBy: 'level', bottom: - 1, height: 2 };
	assert.equal( JSON.stringify( saveExisting( normaliseExisting( old ) ) ), JSON.stringify( old ) );
	const more = saveExisting( normaliseExisting( { ...old, chamferTop: 0.025, condition: 'delaminated', verify: true, adjacent: [ 'abc' ], cutAt: 0.2 } ) );
	assert.deepEqual( more, { ...old, chamferTop: 0.025, cutAt: 0.2, condition: 'delaminated', verify: true, adjacent: [ 'abc' ] } );
	const notes = existingNotes( normaliseExisting( more ), existingShape( normaliseExisting( more ) ) ).map( n => n.id );
	assert.ok( notes.includes( 'verify' ) && notes.includes( 'delaminated' ), notes.join() );

} );

test( 'partial demo: a 1 x 1 x 2 pedestal cut 1.2 m up: 0.8 m³ (1.92 t) out, a 4 m saw cut of 1 m²', () => {

	const p = normaliseExisting( { points: [ [ - 0.5, - 0.5 ], [ 0.5, - 0.5 ], [ 0.5, 0.5 ], [ - 0.5, 0.5 ] ], levelBy: 'level', bottom: - 1, height: 2, cutAt: 0.2 } );
	const levels = existingLevels( p, 0 );
	assert.equal( levels.cut, 0.2 );
	const demo = existingDemo( p, levels );
	near( demo.volume, 0.8 );
	near( demo.tonnes, 1.92 );
	near( demo.below, 1.2 );
	near( demo.cut.length, 4 );
	near( demo.cut.area, 1 );
	const notes = existingNotes( p, existingShape( p ), levels );
	assert.match( notes[ 0 ].text, /GPR/ );
	assert.match( notes[ 0 ].text, /shore/ );
	// A cut outside it isn't one.
	assert.equal( existingLevels( { ...p, cutAt: 5 }, 0 ).cut, undefined );
	// An existing extrude cut likewise.
	const x = normaliseExtrude( { points: p.points, levelBy: 'level', bottom: - 1, height: 2, status: 'existing', cutAt: 0.2 } );
	near( demoOf( x, extrudeShape( x ), extrudeLevels( x, 0 ) ).volume, 0.8 );

} );

test( 'a section cuts tiers and a cut two-tone, tagged VERIFY ON SITE; drawn as a PNG', async () => {

	const drawing = siteSection( sectionLine( [ - 1, 0.5 ], [ 6, 0.5 ] ), { concrete: [
		{ name: 'X1', status: 'new', tiers: [ { rings: [ L1 ], bottom: - 1, top: - 0.475, chamfer: { top: 0, bottom: 0 } }, { rings: [ L2 ], bottom: - 0.475, top: 0, chamfer: { top: 0.2, bottom: 0 } } ] },
		{ name: 'E1', status: 'existing', rings: [ [ [ 4, 0 ], [ 5, 0 ], [ 5, 1 ], [ 4, 1 ] ] ], bottom: - 1, top: 1, cut: 0.2, verify: true },
	], datum: 100 } );
	const kinds = drawing.parts.map( part => `${ part.name }:${ part.kind }` );
	assert.ok( kinds.includes( 'E1:existing' ) && kinds.includes( 'E1:demo' ), kinds.join() );
	assert.equal( kinds.filter( k => k.startsWith( 'X1' ) ).length, 2 );
	assert.ok( drawing.labels.some( l => /VERIFY ON SITE/.test( l.text ) ), JSON.stringify( drawing.labels.map( l => l.text ) ) );
	const view = await sectionView( drawing, { title: 'Section A-A' } );
	assert.equal( view.mimeType, 'image/png' );
	assert.deepEqual( [ ...view.bytes.slice( 0, 8 ) ], [ 137, 80, 78, 71, 13, 10, 26, 10 ] );
	assert.ok( view.width > 300 && view.height > 200 );

} );

test( 'lines end to end join into a loop (outline_from), open ones stay a path', () => {

	const seg = ( a, b ) => ( { points: [ a, b ], closed: false } );
	const loops = joinLines( [ seg( [ 0, 0 ], [ 2, 0 ] ), seg( [ 2, 1 ], [ 2, 0 ] ), seg( [ 2, 1 ], [ 0, 1 ] ), seg( [ 0, 1 ], [ 0, 0 ] ), seg( [ 5, 5 ], [ 6, 5 ] ) ] );
	assert.equal( loops.filter( l => l.closed ).length, 1 );
	assert.equal( loops.find( l => l.closed ).points.length, 5 );
	assert.equal( loops.filter( l => ! l.closed ).length, 1 );

} );

test( 'a saw cut on a step: the tier just below it', () => {

	const p = normaliseExtrude( { status: 'existing', levelBy: 'level', bottom: 0, cutAt: 1, steps: [ { points: L1, from: 0, to: 1 }, { points: L2, from: 1, to: 2 } ] } );
	const demo = demoOf( p, extrudeShape( p ), extrudeLevels( p, 0 ) );
	near( demo.cut.length, insetTerms( L1 ).perimeter, 1e-6, 'length' );
	near( demo.cut.area, insetTerms( L1 ).area, 1e-6, 'area' );

} );

test( 'a DXF by URL: redirects checked hop by hop, the body capped as it streams', async () => {

	class ToolError extends Error {}
	const kit = { ToolError };
	const real = globalThis.fetch;
	const seen = [];
	const big = () => new ReadableStream( { pull( c ) {

		seen.push( 'chunk' );
		c.enqueue( new Uint8Array( 1024 * 1024 ) );

	} } );
	globalThis.fetch = async ( url, init ) => {

		assert.equal( init.redirect, 'manual' );
		const u = String( url );
		if ( u.endsWith( '/to-http' ) ) return new Response( null, { status: 302, headers: { location: 'http://example.com/a.dxf' } } );
		if ( u.endsWith( '/hop' ) ) return new Response( null, { status: 301, headers: { location: '/ok.dxf' } } );
		if ( u.endsWith( '/ok.dxf' ) ) return new Response( '0\nEOF\n' );
		if ( u.endsWith( '/huge.dxf' ) ) return new Response( big() );
		return new Response( 'no', { status: 404 } );

	};
	try {

		await assert.rejects( fetchDxf( kit, new URL( 'https://example.com/to-http' ) ), /redirects off https/ );
		assert.equal( new TextDecoder().decode( await fetchDxf( kit, new URL( 'https://example.com/hop' ) ) ), '0\nEOF\n' );
		await assert.rejects( fetchDxf( kit, new URL( 'https://example.com/huge.dxf' ) ), /more than 12 MB/ );
		assert.ok( seen.length <= 14, `${ seen.length } MB read` );
		await assert.rejects( fetchDxf( kit, new URL( 'https://example.com/none' ) ), /HTTP 404/ );

	} finally {

		globalThis.fetch = real;

	}

} );

test( 'an extrude\'s pour and grout: kept and saved only where set', () => {

	assert.deepEqual( saveExtrude( normaliseExtrude( { points: SQUARE } ) ), { points: SQUARE } );
	const p = normaliseExtrude( { points: SQUARE, pour: ' Pour 2 ', grout: 0.025 } );
	assert.deepEqual( [ p.pour, p.grout ], [ 'Pour 2', 0.025 ] );
	assert.deepEqual( saveExtrude( p ), { points: SQUARE, pour: 'Pour 2', grout: 0.025 } );

} );

// --- bars as drawn, dowels, on and forms words (B2D2's anchor block) --------------------------------

const rect = ( e0, n0, e1, n1 ) => [ [ e0, n0 ], [ e1, n0 ], [ e1, n1 ], [ e0, n1 ] ];
const BLOCK = rect( 0, - 1.5, 6, 1.5 );
const insideBox = ( [ u, , z ], [ u0, v0, u1, v1 ] ) => u >= u0 - 1e-6 && u <= u1 + 1e-6 && - z >= v0 - 1e-6 && - z <= v1 + 1e-6;

test( 'forms take every element\'s words, old saved values load; bars, dowels, on and stage saved only where set', () => {

	for ( const [ word, kept ] of [ [ 'job-built', 'ply' ], [ 'ply', 'ply' ], [ 'lumber', 'ply' ], [ 'earth', 'earth' ], [ 'none', 'earth' ], [ 'junk', 'ply' ] ] ) assert.equal( normaliseExtrude( { points: SQUARE, forms: word } ).forms, kept, word );
	assert.equal( formsOf( 'Job-Built' ), 'ply' );
	assert.equal( formsOf( 'tube' ), null );
	// An old layout's extrude saves as it was, byte for byte.
	const old = { points: SQUARE, height: 1.2, levelBy: 'level', bottom: - 1, barAt: 0.3, topBarAt: 0.3, forms: 'earth', against: [ 1, 2 ], pour: 'Pour 1' };
	assert.deepEqual( saveExtrude( normaliseExtrude( old ) ), old );
	const drawn = { points: SQUARE, levelBy: 'footing', on: 'iabc', stage: 'bars',
		bars: { cage: { size: '25M', spacing: 0.25, faceSize: '20M', faceSpacing: 0.3 }, faces: [ { face: 2, size: '15M', spacing: 0.2, vertical: true, horizontal: false } ], mid: [ { at: 0.5, size: '20M', spacing: 0.3 } ], cover: 0.06 },
		dowels: [ { into: 'iabc', face: 'bottom', size: '25M', count: 20, spacing: 0, embed: 0, projection: 0, adhesive: 'epoxy' }, { into: '', face: 3, size: '20M', count: 0, spacing: 0.35, embed: 0.3, projection: 0.6, adhesive: 'HIT-RE500' } ] };
	assert.deepEqual( saveExtrude( normaliseExtrude( drawn ) ), drawn );
	// Junk left out: a bar spec without a size, a mid mat out of reach, a face of no number.
	assert.equal( barsOf( { top: { spacing: 0.3 } } ), null );
	assert.deepEqual( barsOf( { top: { size: '15M', spacing: 0.3 }, mid: [ { at: - 1, size: '15M', spacing: 0.3 } ], faces: [ { face: 'x', size: '15M', spacing: 0.3 } ] } ), { top: { size: '15M', spacing: 0.3 } } );
	// ACI bars as #, CSA as M.
	assert.equal( barsOf( { cage: { size: '25M', spacing: 0.25 } }, 'aci' ).cage.size, '#8' );
	assert.deepEqual( dowelsOf( { face: 'bottom', size: '25M', count: 4 } ).map( d => [ d.face, d.count, d.spacing ] ), [ [ 'bottom', 4, 0 ] ] );

} );

test( 'a cage: each face both ways, top and bottom mats, U-bars round its edges, clipped to its tiers, by size', () => {

	const p = normaliseExtrude( { points: BLOCK, height: 2, bars: { cage: { size: '25M', spacing: 0.25, faceSize: '20M', faceSpacing: 0.3 }, mid: [ { at: 1, size: '20M', spacing: 0.3 } ] } } );
	const t0 = performance.now();
	const r = extrudeRebar( p );
	assert.ok( performance.now() - t0 < 200, 'fast' );
	const by = layer => r.bars.filter( b => b.layer.startsWith( layer ) ).reduce( ( n, b ) => n + b.count, 0 );
	// 6 m faces at 300: 21 positions less the corner's; 3 m faces 11 less one. Heights 2 - 0.125 at 300: 8 rows.
	assert.equal( by( 'face 1 verticals' ), 20 );
	assert.equal( by( 'face 2 verticals' ), 10 );
	assert.equal( by( 'face 1 horizontals' ), 8 );
	assert.ok( by( 'U-bars' ) >= 68 && by( 'U-bars' ) <= 76, `U-bars ${ by( 'U-bars' ) }` );
	assert.ok( by( 'bottom mat' ) > 0 && by( 'top mat' ) > 0 && by( 'mat 1.00 m up' ) > 0 );
	// Weight by size, and the total theirs.
	assert.deepEqual( Object.keys( r.mass ).sort(), [ '20M', '25M' ] );
	near( r.total, Object.values( r.mass ).reduce( ( a, b ) => a + b, 0 ), 1e-6, 'total' );
	assert.ok( r.total > 2500 && r.total < 4000, `${ r.total } kg` );
	near( r.count, r.bars.reduce( ( n, b ) => n + b.count, 0 ), 0, 'count' );
	// Every bar within the block less its cover (50 mm formed), up from 75 mm on the ground to 50 under its top.
	for ( const b of r.bars ) for ( const run of b.runs ) for ( const pt of run ) {

		assert.ok( insideBox( pt, [ 0.05, - 1.45, 5.95, 1.45 ] ), `${ b.layer } ${ pt }` );
		assert.ok( pt[ 1 ] >= 0.075 - 1e-6 && pt[ 1 ] <= 1.95 + 1e-6, `${ b.layer } y ${ pt[ 1 ] }` );

	}

	// A U-bar: a leg into each mat, down the face between them.
	const u = r.bars.find( b => b.shape === 'U' );
	assert.equal( u.runs[ 0 ].length, 4 );
	assert.match( r.flags.map( f => f.text ).join( ' ' ), /50 mm cover at its sides \(formed\), 75 mm at its bottom \(on the ground\)/ );
	// Cast against the earth: 75 mm at its sides.
	const earth = extrudeRebar( normaliseExtrude( { points: BLOCK, height: 2, forms: 'earth', bars: { faces: { size: '20M', spacing: 0.3 } } } ) );
	for ( const b of earth.bars ) for ( const run of b.runs ) for ( const pt of run ) assert.ok( insideBox( pt, [ 0.075, - 1.425, 5.925, 1.425 ] ), `${ b.layer } ${ pt }` );
	assert.equal( earth.bars.filter( b => b.layer.includes( 'mat' ) ).length, 0 );

} );

test( 'drawn bars follow each tier: a notched block\'s upper tier has its own faces and top mat', () => {

	const p = normaliseExtrude( { points: L1, steps: [ { points: L1, from: 0, to: 0.6 }, { points: L2, from: 0.6, to: 1.2 } ], bars: { faces: [ { face: 'all', size: '15M', spacing: 0.3 } ], top: { size: '15M', spacing: 0.3 }, bottom: { size: '15M', spacing: 0.3 } } } );
	const r = extrudeRebar( p );
	const layers = new Set( r.bars.map( b => b.layer ) );
	assert.ok( layers.has( 'face 7 verticals, tier 2' ) );
	assert.ok( [ ...layers ].some( l => l.startsWith( 'bottom mat, tier 1' ) ) );
	assert.ok( [ ...layers ].some( l => l.startsWith( 'top mat, tier 2' ) ) );
	// Tier 2 sits on all but the east 0.5 m of tier 1: tier 1's top is open there, so it keeps its
	// top mat (on through under tier 2) and its verticals there stop at the top cover; under tier 2
	// they run on into it. Tier 2's bottom is all on tier 1: no mat, no cover.
	assert.ok( [ ...layers ].some( l => l.startsWith( 'top mat, tier 1' ) ) );
	assert.ok( ! [ ...layers ].some( l => l.startsWith( 'bottom mat, tier 2' ) ) );
	const tops = r.bars.filter( b => / verticals, tier 1$/.test( b.layer ) ).flatMap( b => b.runs.map( run => [ run[ 0 ][ 0 ], run[ 1 ][ 1 ] ] ) );
	assert.ok( tops.length );
	for ( const [ x, top ] of tops ) assert.ok( Math.abs( top - ( x > 2.5 ? 0.55 : 0.6 ) ) < 1e-6, `vertical at ${ x } tops at ${ top }` );
	// The same outline both tiers: tier 1's top all covered, no top mat on it.
	const same = extrudeRebar( normaliseExtrude( { points: L1, steps: [ { points: L1, from: 0, to: 0.6 }, { points: L1, from: 0.6, to: 1.2 } ], bars: { faces: [ { face: 'all', size: '15M', spacing: 0.3 } ], top: { size: '15M', spacing: 0.3 }, bottom: { size: '15M', spacing: 0.3 } } } ) );
	assert.ok( ! same.bars.some( b => b.layer.startsWith( 'top mat, tier 1' ) || b.layer.startsWith( 'bottom mat, tier 2' ) ) );
	// Tier 2's bars inside its own outline (L2: 2.5 m long at its foot).
	for ( const b of r.bars.filter( b => b.layer.endsWith( 'tier 2' ) || b.layer.includes( 'tier 2,' ) ) ) for ( const run of b.runs ) for ( const pt of run ) assert.ok( pt[ 0 ] <= 2.45 + 1e-6 && pt[ 1 ] >= 0.6 - 1e-6, `${ b.layer } ${ pt }` );

} );

test( 'set on existing work (on): its bottom the top under its outline, cut where it\'s cut; dowels into it and beside it', () => {

	// EX-FDN under its west part, a grade beam under its east, an existing pedestal against part of its north face.
	const fdn = { id: 'fdn', kind: 'existing-structure', east: 0, north: 0, heading: 0, params: { label: 'EX-FDN', points: rect( - 1, - 2, 3, 2 ), levelBy: 'level', bottom: - 2, height: 1 } };
	const gb = { id: 'gb', kind: 'existing-structure', east: 0, north: 0, heading: 0, params: { label: 'GB', points: rect( 3, - 1, 7, 0.5 ), levelBy: 'level', bottom: - 1.6, height: 0.6 } };
	const ped = { id: 'ped', kind: 'existing-structure', east: 0, north: 0, heading: 0, params: { label: 'PED', points: rect( 1, 1.5, 3, 2.5 ), levelBy: 'level', bottom: - 1, height: 2 } };
	const blk = { id: 'blk', kind: 'extrude', east: 0, north: 0, heading: 0, params: { label: 'ANCHOR-BLK', points: BLOCK, height: 2, levelBy: 'footing', on: 'fdn', forms: 'job-built',
		bars: { cage: { size: '25M', spacing: 0.25, faceSize: '20M', faceSpacing: 0.3 } },
		dowels: [ { into: 'fdn', face: 'bottom', size: '25M', count: 20 }, { into: 'gb', face: 'bottom', size: '20M', spacing: 0.35 }, { into: 'ped', face: 3, size: '25M', count: 9 } ] } };
	const items = [ fdn, gb, ped, blk ];
	assert.deepEqual( levelsOf( blk, items ), { bottom: - 1, top: 1, ground: 0, cut: null } );
	assert.deepEqual( fixedLevels( blk, items ), { bottom: - 1, top: 1, ground: 0, cut: null } );
	// Cut, it stands on the cut.
	assert.equal( levelsOf( blk, [ { ...fdn, params: { ...fdn.params, cutAt: - 1.2 } }, gb, ped, blk ] ).bottom, - 1.2 );
	// Gone, on the ground.
	assert.equal( levelsOf( blk, [ gb, ped, blk ] ).bottom, 0 );
	const w = extrudeWorks( blk, items );
	assert.equal( w.support, fdn );
	const groups = w.rebar.dowels;
	assert.deepEqual( groups.map( g => [ g.spec, g.into, g.where, g.size, g.cast ?? false ] ), [ [ 0, 'EX-FDN', 'its top', '25M', false ], [ 1, 'GB', 'its top', '20M', false ], [ 2, 'PED', 'face 3', '25M', false ] ] );
	assert.equal( groups[ 0 ].count, 20 );
	assert.equal( groups[ 2 ].count, 9 );
	// Into EX-FDN only where it's over it (x under 3), into PED only along the part of face 3 on it (x 1 to 3).
	const runs = layer => w.rebar.bars.filter( b => b.layer.startsWith( 'dowels' ) && b.layer.includes( layer ) ).flatMap( b => b.runs );
	for ( const run of runs( 'EX-FDN' ) ) assert.ok( run[ 0 ][ 0 ] < 3 && run[ 0 ][ 1 ] < 0, `${ run }` );
	for ( const run of runs( 'PED' ) ) assert.ok( run[ 0 ][ 0 ] > 1 && run[ 0 ][ 0 ] < 3 && - run[ 0 ][ 2 ] > 1.5, `${ run }` );
	// Holes, adhesive and the GPR note; the dowels in the bars by size.
	assert.ok( groups.every( g => g.hole && g.adhesive.cartridges > 0 ) );
	assert.match( w.rebar.flags.map( f => f.text ).join( ' ' ), /GPR/ );
	const cage = extrudeRebar( normaliseExtrude( blk.params ) );
	near( w.rebar.total - cage.total, groups.reduce( ( kg, g ) => kg + g.count * g.length * ( g.size === '25M' ? 3.925 : 2.355 ), 0 ), 0.5, 'dowels kg' );
	// Into new concrete beside it: cast in.
	const fresh = { id: 'new', kind: 'extrude', east: 0, north: 0, heading: 0, params: { label: 'X9', points: rect( 1, 1.5, 3, 2.5 ), levelBy: 'level', bottom: - 1, height: 2 } };
	const cast = extrudeWorks( { ...blk, params: { ...blk.params, dowels: [ { into: 'new', face: 'against', size: '20M', count: 4 } ] } }, [ fdn, gb, fresh, blk ] );
	assert.deepEqual( cast.rebar.dowels.map( g => [ g.into, g.cast, g.count ] ), [ [ 'X9', true, 4 ] ] );
	// Into nothing there: said, none placed.
	const none = extrudeWorks( { ...blk, params: { ...blk.params, dowels: [ { into: 'gb', face: 1, size: '20M', count: 4 } ] } }, items );
	assert.equal( none.rebar.dowels.length, 0 );
	assert.match( none.rebar.flags.map( f => f.text ).join( ' ' ), /Dowels 1 .*face 1 lies on GB nowhere/ );

} );

test( 'chamfer strip only on formed edges: none along faces cast against the earth or existing work', () => {

	// A 2 x 2 x 1 block, 20 mm chamfers top, bottom and on its corners: 8 m round the top and the
	// bottom and 4 corners 1 m tall, 20 m of strip.
	const block = normaliseExtrude( { points: SQUARE, height: 1, levelBy: 'level', bottom: 0, chamferTop: 0.02, chamferBottom: 0.02, chamferVertical: 0.02 } );
	near( extrudeForms( block, extrudeLevels( block, 0 ) ).chamfer.strip, 20 );
	// Face 1 cast against the earth all the way up: its 2 m top and bottom edges and both corners at
	// its ends come off: 20 - 4 - 2 = 14 m.
	const one = normaliseExtrude( { ...block, against: [ 1 ] } );
	near( extrudeForms( one, extrudeLevels( one, 0 ) ).chamfer.strip, 14 );
	// Every face against: none.
	const all = normaliseExtrude( { ...block, against: 'all' } );
	near( extrudeForms( all, extrudeLevels( all, 0 ) ).chamfer.strip, 0 );
	// Face 1 on existing work only to 0.5 m up: its top edge and the corners' upper halves are formed.
	near( extrudeForms( one, extrudeLevels( one, 0 ), { covered: { 1: [ [ 0, 0.5 ] ] } } ).chamfer.strip, 20 - 2 - 2 * 0.5 );
	// A 100 mm sloped face likewise: none formed along face 1.
	const sloped = normaliseExtrude( { points: SQUARE, height: 1, chamferTop: 0.1, against: [ 1 ] } );
	near( extrudeForms( sloped, extrudeLevels( sloped, 0 ) ).chamfer.sloped, 6 * 0.1 * Math.SQRT2 );

} );

test( 'two bars.faces entries for the same faces, one vertical and one horizontal, both stand', () => {

	const p = normaliseExtrude( { points: SQUARE, height: 1, bars: { faces: [ { face: 'all', size: '20M', spacing: 0.2, horizontal: false }, { face: 'all', size: '15M', spacing: 0.3, vertical: false } ] } } );
	const layers = new Set( extrudeRebar( p ).bars.map( b => `${ b.layer.replace( /face \d+ /, '' ) } ${ b.size }` ) );
	assert.ok( layers.has( 'verticals 20M' ), [ ...layers ].join( ', ' ) );
	assert.ok( layers.has( 'horizontals 15M' ), [ ...layers ].join( ', ' ) );
	// A later entry for one face only changes what it names there.
	const q = normaliseExtrude( { points: SQUARE, height: 1, bars: { faces: [ { face: 'all', size: '20M', spacing: 0.2 }, { face: 2, size: '25M', spacing: 0.2, horizontal: false } ] } } );
	const sizes = extrudeRebar( q ).bars.map( b => `${ b.layer } ${ b.size }` );
	assert.ok( sizes.some( s => s.startsWith( 'face 2 verticals 25M' ) ) );
	assert.ok( sizes.some( s => s.startsWith( 'face 2 horizontals 20M' ) ) );
	assert.ok( sizes.some( s => s.startsWith( 'face 1 verticals 20M' ) ) );

} );

test( 'a mat\'s lines reach both edges: none lost on the far edge of the ring', () => {

	// A 1 m square, 15M at 0.3 m (its simple mat): 0.9 m across inside the cover, four lines each way.
	const simple = extrudeRebar( normaliseExtrude( { points: [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ] ], height: 1, barSize: '15M', barAt: 0.3 } ) );
	assert.deepEqual( simple.bars.map( b => b.count ), [ 4, 4 ] );
	// Drawn mats 20M at 0.3 m on a 1.6 m block, wound either way and anywhere: six lines each way.
	for ( const [ dx, ring ] of [ [ 0, [ [ 0, 0 ], [ 1.6, 0 ], [ 1.6, 1.6 ], [ 0, 1.6 ] ] ], [ 0, [ [ 0, 0 ], [ 0, 1.6 ], [ 1.6, 1.6 ], [ 1.6, 0 ] ] ], [ - 2.71, null ], [ 1.23, null ] ] ) {

		const points = ring ?? [ [ dx, dx ], [ dx + 1.6, dx ], [ dx + 1.6, dx + 1.6 ], [ dx, dx + 1.6 ] ];
		const drawn = extrudeRebar( normaliseExtrude( { points, height: 1, bars: { bottom: { size: '20M', spacing: 0.3 }, top: { size: '20M', spacing: 0.3 } } } ) );
		assert.deepEqual( drawn.bars.map( b => b.count ), [ 6, 6, 6, 6 ], JSON.stringify( points ) );

	}

} );
