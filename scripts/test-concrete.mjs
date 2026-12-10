// npm run test:concrete: the concrete designs in Node, no browser. Sizes (src/concrete-sizes.js):
// plywood and lumber from their published figures, the three-span checks and the steps spacings are
// rounded down to, ordering and exposure minimums. The fresh concrete's pressure on forms
// (src/form-pressure.js) by ACI 347, and the fastest pour a rating takes. Footings and walls as pours
// (src/concrete-design.js): volumes and form areas a super would check by hand, saved only where
// they're set, the saved format pinned byte for byte, a wall drawn over a footing standing on it, and
// the flags; slabs and columns likewise, with a slab's drops at the columns under it. Their forms
// (src/formwork-design.js): stud, waler and tie spacing from the pressure,
// panels past their rating, braces and kickers, footing boards and stakes, and the members drawn
// being what's counted; columns in clamped ply, steel forms or tubes. A slab's falsework
// (src/falsework-design.js): the grid from the deck, joists, stringers and shores' spans and
// capacities, laid out under its outline, shores by the ground under each, frames on their jacks,
// drops and reshores. And drawn at real size (src/formwork-runs.js).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as S from '../src/concrete-sizes.js';
import * as P from '../src/form-pressure.js';
import * as D from '../src/concrete-design.js';
import * as F from '../src/formwork-design.js';
import * as W from '../src/falsework-design.js';
import { insidePolygon, polygonArea } from '../src/polygon.js';
import { Box3 } from 'three';
import { Parts } from '../src/shoring-models.js';
import { FORM_PAINT, pour } from '../src/concrete-models.js';
import { buildForms } from '../src/formwork-runs.js';

const near = ( a, b, tolerance ) => Math.abs( a - b ) <= tolerance;
const within = ( a, b, fraction ) => Math.abs( a - b ) <= Math.abs( b ) * fraction;

test( 'sizes: plywood and lumber from their published figures', () => {

	// 3/4 in Plyform, per metre of width.
	const ply = S.PLY.plyform;
	assert.ok( within( ply.M, 325.5, 0.005 ), `M ${ ply.M }` );
	assert.ok( within( ply.EI, 3092, 0.005 ), `EI ${ ply.EI }` );
	assert.ok( within( ply.V, 7552, 0.005 ), `V ${ ply.V }` );
	// A 2x4 stud, side by side with others.
	const stud = S.lumberMember( '2x4', { repetitive: true } );
	assert.ok( within( stud.M, 652.8, 0.005 ), `M ${ stud.M }` );
	assert.ok( within( stud.EI, 21533, 0.005 ), `EI ${ stud.EI }` );
	assert.ok( within( stud.V, 2627, 0.005 ), `V ${ stud.V }` );
	// Double walers: not repetitive.
	assert.ok( within( S.lumberMember( '2x4', { plies: 2 } ).M, 1135, 0.005 ) );
	const waler = S.lumberMember( '2x6', { plies: 2 } );
	assert.ok( within( waler.M, 2430, 0.005 ), `M ${ waler.M }` );
	assert.ok( within( waler.EI, 167113, 0.005 ), `EI ${ waler.EI }` );

} );

test( 'three spans: what governs, and the steps', () => {

	const at = kPa => S.spanLimit( kPa * 1000, S.PLY.plyform, { support: 0.038 } );
	const ply = at( 49.56 );
	assert.ok( near( ply.bending, 0.256, 0.001 ) && near( ply.deflection, 0.293, 0.001 ) && near( ply.shear, 0.292, 0.001 ), JSON.stringify( ply ) );
	assert.equal( ply.governs, 'bending' );
	assert.ok( near( ply.span, 0.256, 0.001 ) );
	assert.ok( near( S.stepDown( ply.span, S.STEPS.studs ), 10 * S.INCH, 1e-9 ) );
	const low = at( 30 );
	assert.ok( near( low.span, 0.329, 0.001 ) );
	assert.ok( near( S.stepDown( low.span, S.STEPS.studs ), 12 * S.INCH, 1e-9 ) );
	assert.equal( S.stepDown( 0.1, S.STEPS.studs ), null );

} );

test( 'concrete: order rounding, yd³, exposure minimums', () => {

	assert.equal( S.orderOf( 5.04 ), 5.25 );
	assert.equal( S.orderOf( 5.0 ), 5.0 );
	assert.equal( ( 4.8 / S.YD3 ).toFixed( 2 ), '6.28' );
	assert.equal( S.EXPOSURES[ 'C-1' ].fc, 35 );
	assert.equal( S.EXPOSURES.N.fc, 0 );
	assert.ok( near( S.slabDeadLoad( 0.2, 2400 ), 4.8, 1e-9 ) );
	assert.equal( Object.keys( S.FC ).length, 8 );

} );

test( 'pressure: ACI 347 by rate, temperature and chemistry', () => {

	const wall = ( height, rate, more = {} ) => P.formPressure( { element: 'wall', height, rate, temp: 10, ...more } );
	const is = ( p, design, formula ) => {

		assert.ok( near( p.design, design, 0.005 ), `${ p.design } kPa, not ${ design }` );
		assert.equal( p.formula, formula );

	};
	is( wall( 2.4, 1.5 ), 49.56, 'rate' );
	is( wall( 3.0, 1.5 ), 49.56, 'rate' );
	is( wall( 3.6, 2 ), 63.67, 'rate' );
	is( wall( 3.6, 2, { temp: 25 } ), 43.88, 'rate' );
	// Over 4.2 m deep: the second formula.
	is( wall( 5, 1 ), 57.56, 'tall' );
	is( wall( 2.4, 0.5 ), 30.00, 'least' );
	// 7.2 + 1156/27.8 + 244 × 3/27.8 = 75.1, capped at ρ g h.
	is( wall( 1.2, 3 ), 28.25, 'head' );
	is( P.formPressure( { element: 'column', height: 3, rate: 10, temp: 10 } ), 70.63, 'head' );
	is( P.formPressure( { element: 'column', height: 4, rate: 2, temp: 10 } ), 63.67, 'column' );
	// A retarder: 1.2 × 49.56 = 59.47, over the head.
	is( wall( 2.4, 1.5, { cement: 'gu-retarded' } ), 56.51, 'head' );
	is( wall( 3.6, 0.5, { placement: 'full-head' } ), 2400 * 9.81 * 3.6 / 1000, 'head' );
	is( wall( 6, 5 ), 2400 * 9.81 * 6 / 1000, 'head' );
	assert.deepEqual( [ 1900, 2000, 2300, 2500 ].map( d => Math.round( P.unitWeightCoefficient( d ) * 1000 ) / 1000 ), [ 0.909, 0.931, 1, 1.078 ] );
	assert.deepEqual( [ 'gu', 'gu-retarded', 'blend', 'blend-retarded', 'high-scm' ].map( P.chemistryCoefficient ), [ 1, 1.2, 1.2, 1.4, 1.4 ] );

} );

test( 'pressure: the fastest pour a rating takes', () => {

	// 1.85 m/h gives 59.44 kPa, 1.9 gives 60.85.
	assert.equal( P.maxRate( 60, { element: 'wall', height: 3.6, temp: 10 } ), 1.85 );
	// The full head of a 2.4 m wall is 56.51.
	assert.equal( P.maxRate( 80, { element: 'wall', height: 2.4, temp: 10 } ), Infinity );
	assert.equal( P.maxRate( 20, { element: 'wall', height: 3.6, temp: 10 } ), 0 );

} );

// --- footings and walls as pours -------------------------------------------------------------------

const strip = ( points, more = {} ) => D.normaliseFooting( { points, ...more } );
const wall = ( points, more = {} ) => D.normaliseWall( { points, ...more } );

test( 'footings and walls: volumes and form areas a super would check', () => {

	// A 20 m strip 0.6 × 0.3: 3.60 m³, its sides and ends 2 × 20 × 0.3 + 2 × 0.6 × 0.3 = 12.36 m².
	const s = D.pourShape( D.FOOTING, strip( [ [ 0, 0 ], [ 0, 20 ] ] ) );
	assert.ok( near( s.volume, 3.6, 1e-9 ) && near( s.contact, 12.36, 1e-9 ) );
	assert.equal( D.pourShape( D.FOOTING, strip( [ [ 0, 0 ], [ 0, 20 ] ], { forms: 'earth' } ) ).contact, 0 );
	// An L of 10 + 10 m: 12.0 m² on plan, and its mitred outline the same.
	const l = strip( [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ] ] );
	assert.ok( near( D.pourShape( D.FOOTING, l ).area, 12, 1e-9 ) );
	assert.ok( near( polygonArea( D.stripOutline( l.points, 0.6 )[ 0 ] ), 12, 1e-9 ) );
	// A 10 m wall 0.2 × 2.4: 4.80 m³ (6.28 yd³), 2 × 10 × 2.4 + 2 × 0.2 × 2.4 = 48.96 m² of form, 5 %
	// waste 5.04, ordered 5.25.
	const w = wall( [ [ 0, 0 ], [ 10, 0 ] ] );
	const ws = D.pourShape( D.WALL, w );
	assert.ok( near( ws.volume, 4.8, 1e-9 ) && near( ws.contact, 48.96, 1e-9 ) );
	const order = D.concreteOrder( D.WALL, w, ws.volume );
	assert.ok( near( order.total, 5.04, 1e-9 ) && order.order === 5.25 && order.yd3.toFixed( 2 ) === '6.28' && order.waste === 5 );
	// A 10 × 10 m loop: its centreline 40 m, 19.20 m³, 192 m² of form and no ends.
	const loop = D.pourShape( D.WALL, wall( [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 0, 10 ], [ 0, 0 ] ] ) );
	assert.ok( near( loop.length, 40, 1e-9 ) && near( loop.volume, 19.2, 1e-9 ) && near( loop.contact, 192, 1e-9 ) && loop.ends === 0 );
	// Its rings: outside 10.2 square, inside 9.8; between them 8 m² = 0.2 × 40.
	const rings = loop.outline.map( polygonArea ).sort( ( a, b ) => a - b );
	assert.ok( near( rings[ 1 ] - rings[ 0 ], 8, 1e-9 ), String( rings ) );
	// A 1.5 × 1.5 × 0.4 pad: 0.90 m³, 6 × 0.4 = 2.4 m² of form; cast against the earth, 10 % waste.
	const pad = D.normaliseFooting( { shape: 'pad', width: 1.5, length: 1.5, depth: 0.4 } );
	const ps = D.pourShape( D.FOOTING, pad );
	assert.ok( near( ps.volume, 0.9, 1e-9 ) && near( ps.contact, 2.4, 1e-9 ) );
	assert.equal( D.concreteOrder( D.FOOTING, { ...pad, forms: 'earth' }, ps.volume ).waste, 10 );
	// Levels: on the ground, at a level, on a footing's top.
	assert.deepEqual( D.pourLevels( D.FOOTING, pad, 100 ), { bottom: 100, top: 100.4, ground: 100 } );
	assert.equal( D.pourLevels( D.FOOTING, { ...pad, levelBy: 'level', bottom: 98 }, 100 ).top, 98.4 );
	assert.equal( D.pourLevels( D.WALL, { ...w, levelBy: 'footing' }, 100, { footingTop: 100.3 } ).bottom, 100.3 );
	assert.equal( D.pourLevels( D.WALL, { ...w, levelBy: 'footing' }, 100 ).bottom, 100 );

} );

test( 'new pours save only what\'s set', () => {

	const points = [ [ 0, - 5 ], [ 0, 5 ] ];
	const kinds = [ [ D.FOOTING, D.normaliseFooting, D.saveFooting ], [ D.WALL, D.normaliseWall, D.saveWall ] ];
	// A new pour is shown poured, its forms on (the default stage, formed, is what one saved without one shows).
	assert.deepEqual( D.saveFooting( D.normaliseFooting( D.newFootingParams( points, 'F1' ) ) ), { label: 'F1', points, stage: 'poured' } );
	assert.deepEqual( D.saveFooting( D.normaliseFooting( D.newPadParams( 'F1' ) ) ), { label: 'F1', shape: 'pad', stage: 'poured' } );
	assert.deepEqual( D.saveWall( D.normaliseWall( D.newWallParams( points, 'W1' ) ) ), { label: 'W1', points, stage: 'poured' } );
	assert.equal( D.normaliseWall( { points } ).stage, 'formed' );
	// Round trips, and with every key changed.
	const changed = {
		[ D.FOOTING ]: { label: 'F9', fc: 32, exposure: 'S-2', code: 'aci', cover: 60, aggregate: 28, waste: 8, status: 'existing', against: [ 1, 3 ], dowelSize: '#4', dowelAt: 0.3, dowelCount: 6, dowelEmbed: 0.3, dowelProjection: 0.5, adhesive: 'HIT-RE500', dowelFace: 'top', dowelInto: 'iabc12345', pour: 'Pour 2', grout: 0.03, on: 'iabc12345', stage: 'poured', shape: 'pad', points, width: 2, length: 3, depth: 0.5, levelBy: 'level', bottom: 12.5, forms: 'ply', surface: 'A-B', rate: 2.5, temp: 20, density: 2300, cement: 'blend', placement: 'full-head', longSize: '#6', longCount: 3, crossSize: '#4', crossAt: 0.3, topCount: 2, matSize: '#6', matAt: 0.25, topMatAt: 0.3, dowelGrid: true },
		[ D.WALL ]: { label: 'W9', fc: 35, exposure: 'C-1', code: 'aci', cover: 50, aggregate: 14, waste: 0, status: 'existing', against: 'all', dowelSize: '#4', dowelAt: 0.3, dowelCount: 6, dowelEmbed: 0.3, dowelProjection: 0.5, adhesive: 'HIT-RE500', dowelFace: 'top', dowelInto: 'iabc12345', pour: 'Pour 2', grout: 0.03, stage: 'stripped', points, thickness: 0.3, height: 3.6, levelBy: 'footing', bottom: 10, on: 'iabc12345', forms: 'gang', ply: 'formply', stud: '2x6', waler: '2x6', tie: 'she-bolt', braces: 'left', surface: 'C', rate: 2, temp: 25, density: 2200, cement: 'high-scm', placement: 'full-head', vertSize: '#6', vertAt: 0.3, horizSize: '#4', horizAt: 0.3, curtains: 2, dowels: false },
	};
	for ( const [ kind, normalise, save ] of kinds ) {

		for ( const p of [ normalise( { points } ), normalise( changed[ kind ] ) ] ) assert.deepEqual( normalise( save( p ) ), p, kind );
		const all = normalise( changed[ kind ] );
		for ( const key of Object.keys( D.defaultsFor( kind ) ) ) assert.notDeepEqual( all[ key ], D.defaultsFor( kind )[ key ], `${ kind } ${ key } changed` );

	}

	// Junk normalises to the defaults, or the least.
	const junk = D.normaliseFooting( { forms: 'x', depth: - 1, fc: 27, exposure: 'Z', shape: 'round', stage: 'x', points: 'x' } );
	assert.equal( junk.forms, 'lumber' );
	assert.equal( junk.depth, 0.1 );
	assert.equal( junk.fc, 25 );
	assert.equal( junk.exposure, 'N' );
	assert.equal( junk.shape, 'strip' );
	assert.equal( junk.stage, 'formed' );
	assert.equal( junk.points.length, 2 );
	assert.equal( D.normaliseWall( { tie: 'rope', thickness: 9 } ).tie, 'snap' );
	assert.equal( D.normaliseWall( { thickness: 9 } ).thickness, 1.5 );
	// A loop stays a loop; points to the centimetre, repeats dropped, at most 50.
	assert.ok( D.isLoop( D.normaliseWall( { points: [ [ 0, 0 ], [ 5, 0 ], [ 5, 5 ], [ 0, 0 ] ] } ).points ) );
	assert.deepEqual( D.normaliseWall( { points: [ [ 0.123, 0 ], [ 0.12, 0 ], [ 5, 0 ] ] } ).points, [ [ 0.12, 0 ], [ 5, 0 ] ] );
	assert.equal( D.normaliseWall( { points: Array.from( { length: 60 }, ( _, i ) => [ i, 0 ] ) } ).points.length, 50 );
	assert.equal( D.nextLabel( D.FOOTING, [ 'F1', 'F3', 'W7', 'f2' ] ), 'F4' );
	assert.equal( D.nextLabel( D.WALL, [ 'F1' ] ), 'W1' );

} );

// Saved pours, as saved: from here on the format's contract. Slabs, columns and their bars (later
// sections) add keys whose absence means what these already are, and these keep round-tripping.
const SAVED = [
	{ kind: 'footing', params: { label: 'F1', points: [ [ 0, - 10 ], [ 0, 10 ] ] } },
	{ kind: 'footing', params: { label: 'F2', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ], [ - 5, - 5 ] ], width: 0.9, depth: 0.45, forms: 'earth' } },
	{ kind: 'footing', params: { label: 'F3', shape: 'pad', width: 2.4, length: 2.4, depth: 0.6, levelBy: 'level', bottom: 98.25 } },
	{ kind: 'footing', params: { label: 'F4', points: [ [ 0, 0 ], [ 12, 0 ], [ 12, 6 ] ], width: 1.2, depth: 0.9, forms: 'ply', rate: 3 } },
	{ kind: 'concrete-wall', params: { label: 'W1', points: [ [ 0, - 9.5 ], [ 0, 9.5 ] ], levelBy: 'footing', on: 'i3k2z8q1' } },
	{ kind: 'concrete-wall', params: { label: 'W2', points: [ [ 0, 0 ], [ 8, 0 ] ], height: 3, forms: 'hand-set', braces: 'left' } },
	{ kind: 'concrete-wall', params: { label: 'W3', fc: 35, exposure: 'C-1', code: 'aci', cover: 50, aggregate: 14, waste: 7.5, points: [ [ 0, 0 ], [ 20, 0 ], [ 20, 10 ] ], thickness: 0.3, height: 3.6, forms: 'gang', rate: 2, temp: 25, density: 2300, cement: 'blend-retarded', placement: 'full-head' } },
	{ kind: 'concrete-wall', params: { label: 'Core A', stage: 'poured', points: [ [ 0, 0 ], [ 0, 6 ] ], ply: 'formply', stud: '2x6', waler: '2x6', tie: 'coil' } },
];

test( 'the saved format: SAVED round-trips byte for byte', () => {

	for ( const { kind, params } of SAVED ) {

		const [ normalise, save ] = kind === D.WALL ? [ D.normaliseWall, D.saveWall ] : [ D.normaliseFooting, D.saveFooting ];
		assert.equal( JSON.stringify( save( normalise( params ) ) ), JSON.stringify( params ), params.label );

	}

} );

// --- slabs and columns as pours --------------------------------------------------------------------

test( 'slabs and columns: volumes and form areas a super would check', () => {

	// A 10 × 10 × 0.2 m slab: 20.00 m³ (26.16 yd³); the deck 100 m², its edges 40 × 0.2 = 8 m², 108 in
	// all.
	const square = [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ] ];
	const slab = D.normaliseSlab( { points: square } );
	const s = D.pourShape( D.SLAB, slab );
	assert.ok( near( s.volume, 20, 1e-9 ) && ( s.volume / S.YD3 ).toFixed( 2 ) === '26.16' );
	assert.ok( near( s.deckArea, 100, 1e-9 ) && near( s.edges, 8, 1e-9 ) && near( s.contact, 108, 1e-9 ) );
	// A 2 × 2 × 0.15 drop: 0.6 m³ more, and its sides 1.2 m² more.
	const dropped = D.pourShape( D.SLAB, D.normaliseSlab( { points: square, drops: [ [ 0, 0, 2, 2, 0.15 ] ] } ) );
	assert.ok( near( dropped.volume, 20.6, 1e-9 ) && near( dropped.contact, 109.2, 1e-9 ) );
	// On grade: its edges only.
	assert.ok( near( D.pourShape( D.SLAB, { ...slab, support: 'on-grade' } ).contact, 8, 1e-9 ) );
	// A 0.4 × 0.4 × 3 m column: 0.48 m³, 4.8 m²; round 0.6 × 3: 0.848 m³, 5.655 m².
	const c = D.pourShape( D.COLUMN, D.normaliseColumn( {} ) );
	assert.ok( near( c.volume, 0.48, 1e-9 ) && near( c.contact, 4.8, 1e-9 ) );
	const r = D.pourShape( D.COLUMN, D.normaliseColumn( { section: 'round', width: 0.6 } ) );
	assert.ok( near( r.volume, 0.848, 0.0005 ) && near( r.contact, 5.655, 0.0005 ) );
	// A rectangle's other side; a square one's is its width.
	assert.ok( near( D.pourShape( D.COLUMN, D.normaliseColumn( { section: 'rect', width: 0.3, length: 0.6 } ) ).volume, 0.54, 1e-9 ) );
	assert.ok( near( D.pourShape( D.COLUMN, D.normaliseColumn( { width: 0.5, length: 0.9 } ) ).volume, 0.75, 1e-9 ) );
	// Levels: a slab's soffit its height over the ground, or at its level, or on grade the ground;
	// a column's as a wall's.
	assert.deepEqual( D.pourLevels( D.SLAB, slab, 100 ), { bottom: 103, top: 103.2, ground: 100 } );
	assert.equal( D.pourLevels( D.SLAB, { ...slab, levelBy: 'level', soffit: 104.5 }, 100 ).bottom, 104.5 );
	assert.equal( D.pourLevels( D.SLAB, { ...slab, support: 'on-grade' }, 100 ).top, 100.2 );
	assert.equal( D.pourLevels( D.COLUMN, D.normaliseColumn( { levelBy: 'footing' } ), 100, { footingTop: 100.6 } ).top, 103.6 );
	// Ordered: 20 m³ + 5 % = 21.00.
	assert.equal( D.concreteOrder( D.SLAB, slab, s.volume ).order, 21 );

} );

test( 'slabs and columns save only what\'s set', () => {

	const square = [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ] ];
	assert.deepEqual( D.saveSlab( D.normaliseSlab( D.newSlabParams( square, 'S1' ) ) ), { label: 'S1', points: square, stage: 'poured' } );
	assert.deepEqual( D.saveColumn( D.normaliseColumn( D.newColumnParams( 'C1' ) ) ), { label: 'C1', stage: 'poured' } );
	// Round: its tube is round's default, not saved.
	const round = D.normaliseColumn( { label: 'C2', section: 'round' } );
	assert.equal( round.forms, 'tube' );
	assert.deepEqual( D.saveColumn( round ), { section: 'round', label: 'C2' } );
	// A square column's forms on a round one turn to a tube, and back.
	assert.equal( D.normaliseColumn( { section: 'round', forms: 'job-built' } ).forms, 'tube' );
	assert.equal( D.normaliseColumn( { section: 'square', forms: 'steel-round' } ).forms, 'job-built' );
	assert.equal( D.normaliseColumn( { section: 'rect', forms: 'steel' } ).forms, 'steel' );
	// Round trips, with every key changed.
	const changed = {
		[ D.SLAB ]: { label: 'S9', fc: 35, exposure: 'C-1', code: 'aci', cover: 40, aggregate: 14, waste: 3, status: 'existing', against: [ 2 ], dowelSize: '#4', dowelAt: 0.3, dowelCount: 6, dowelEmbed: 0.3, dowelProjection: 0.5, adhesive: 'HIT-RE500', dowelFace: 'top', dowelInto: 'iabc12345', pour: 'Pour 2', grout: 0.03, stage: 'stripped', points: [ [ 0, 0 ], [ 12, 0 ], [ 12, 8 ], [ 0, 8 ] ], thickness: 0.25, levelBy: 'level', height: 4, soffit: 104.2, support: 'frames', beams: 'timber', buggies: true, reshores: 2, drops: [ [ 6, 4, 2, 2, 0.1 ] ], botSize: '#6', botAt: 0.25, topSize: '#4', topAt: 0.3 },
		[ D.COLUMN ]: { label: 'C9', fc: 40, exposure: 'F-2', code: 'aci', cover: 50, aggregate: 28, waste: 2, status: 'existing', against: [ 4 ], dowelSize: '#4', dowelAt: 0.3, dowelCount: 6, dowelEmbed: 0.3, dowelProjection: 0.5, adhesive: 'HIT-RE500', dowelFace: 'top', dowelInto: 'iabc12345', pour: 'Pour 2', grout: 0.03, stage: 'poured', section: 'round', width: 0.6, length: 0.8, height: 4.2, levelBy: 'footing', bottom: 99, on: 'iabc12345', forms: 'steel-round', surface: 'C', rate: 3, temp: 20, density: 2300, cement: 'blend', placement: 'top', barCount: 12, barSize: '#9', tieSize: '#4', tieAt: 0.3, tieType: 'spiral', lapAbove: false },
	};
	for ( const [ kind, normalise, save ] of [ [ D.SLAB, D.normaliseSlab, D.saveSlab ], [ D.COLUMN, D.normaliseColumn, D.saveColumn ] ] ) {

		for ( const p of [ normalise( {} ), normalise( changed[ kind ] ) ] ) assert.deepEqual( normalise( save( p ) ), p, kind );
		const all = normalise( changed[ kind ] );
		for ( const key of Object.keys( D.defaultsFor( kind ) ) ) assert.notDeepEqual( all[ key ], D.defaultsFor( kind )[ key ], `${ kind } ${ key } changed` );

	}

	// An outline that crosses itself, or has too few points, is a 10 m square; a closing repeat goes.
	assert.deepEqual( D.normaliseSlab( { points: [ [ 0, 0 ], [ 4, 4 ], [ 4, 0 ], [ 0, 4 ] ] } ).points, D.normaliseSlab( {} ).points );
	assert.deepEqual( D.normaliseSlab( { points: [ [ 0, 0 ], [ 4, 0 ], [ 4, 4 ], [ 0, 0 ] ] } ).points, [ [ 0, 0 ], [ 4, 0 ], [ 4, 4 ] ] );
	// Drops clamped, and one outside the outline dropped.
	assert.deepEqual( D.normaliseSlab( { drops: [ [ 0, 0, 20, 0.1, 3 ], [ 30, 0, 2, 2, 0.1 ], 'x' ] } ).drops, [ [ 0, 0, 10, 0.3, 1 ] ] );
	assert.equal( D.normaliseSlab( { support: 'x', reshores: 9, buggies: 'yes' } ).support, 'post-shores' );
	assert.equal( D.normaliseSlab( { reshores: 9 } ).reshores, 3 );
	assert.equal( D.normaliseSlab( { buggies: 'yes' } ).buggies, false );
	assert.equal( D.nextLabel( D.SLAB, [ 'S1' ] ), 'S2' );
	assert.equal( D.nextLabel( D.COLUMN, [] ), 'C1' );

} );

// Saved slabs and columns, as saved: part of the format's contract from here on, as SAVED is.
const SAVED_2 = [
	{ kind: 'slab', params: { label: 'S1', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ] ] } },
	{ kind: 'slab', params: { label: 'S2', points: [ [ 0, 0 ], [ 12, 0 ], [ 12, 6 ], [ 6, 6 ], [ 6, 12 ], [ 0, 12 ] ], thickness: 0.25, levelBy: 'level', soffit: 104.2, support: 'alu-shores', beams: 'timber', buggies: true, reshores: 2 } },
	{ kind: 'slab', params: { label: 'S3', fc: 35, exposure: 'C-1', stage: 'stripped', points: [ [ - 6, - 6 ], [ 6, - 6 ], [ 6, 6 ], [ - 6, 6 ] ], height: 4.5, support: 'frames', drops: [ [ - 3, - 3, 2, 2, 0.1 ], [ 3, 3, 2, 2, 0.1 ] ] } },
	{ kind: 'column', params: { label: 'C1' } },
	{ kind: 'column', params: { label: 'C2', section: 'round', width: 0.6, height: 4, levelBy: 'footing', on: 'i3k2z8q1' } },
	{ kind: 'column', params: { label: 'C3', fc: 40, stage: 'poured', section: 'rect', width: 0.3, length: 0.6, height: 3.6, forms: 'steel', rate: 2, placement: 'top' } },
];

test( 'the saved format: SAVED_2 round-trips byte for byte', () => {

	for ( const { kind, params } of SAVED_2 ) {

		const [ normalise, save ] = kind === D.SLAB ? [ D.normaliseSlab, D.saveSlab ] : [ D.normaliseColumn, D.saveColumn ];
		assert.equal( JSON.stringify( save( normalise( params ) ) ), JSON.stringify( params ), params.label );

	}

} );

test( 'the UI suite\'s copy of SAVED and SAVED_2 is the same', () => {

	// scripts/test-concrete-saved.json: the fixtures as scripts/test-concrete-ui.mjs places them in a page.
	const copy = JSON.parse( readFileSync( new URL( './test-concrete-saved.json', import.meta.url ), 'utf8' ) );
	assert.deepEqual( copy, { saved: SAVED, saved2: SAVED_2 } );

} );

test( 'drops at the columns, and flags', () => {

	// Four columns on a 6 m grid under a 12 × 12 slab: a 6 m span each way, a sixth of it each way: 2 ×
	// 2 m, 0.2 / 4 = 0.05 deep, so the least 0.1.
	const slab = D.normaliseSlab( { points: [ [ - 6, - 6 ], [ 6, - 6 ], [ 6, 6 ], [ - 6, 6 ] ] } );
	const columns = [ [ - 3, - 3 ], [ 3, - 3 ], [ 3, 3 ], [ - 3, 3 ], [ 20, 0 ] ];
	assert.equal( D.columnsUnder( slab, columns ).length, 4 );
	assert.deepEqual( D.dropsAtColumns( slab, columns ), [ [ - 3, - 3, 2, 2, 0.1 ], [ 3, - 3, 2, 2, 0.1 ], [ 3, 3, 2, 2, 0.1 ], [ - 3, 3, 2, 2, 0.1 ] ] );
	// One column: a third of the shorter side across; at an edge, kept within it.
	assert.deepEqual( D.dropsAtColumns( slab, [ [ 0, 0 ] ] ), [ [ 0, 0, 4, 4, 0.1 ] ] );
	assert.deepEqual( D.dropsAtColumns( slab, [ [ 5.5, 0 ] ] ), [ [ 4.75, 0, 2.5, 4, 0.1 ] ] );
	// A 400 mm slab's drops a quarter of it deep.
	assert.equal( D.dropsAtColumns( { ...slab, thickness: 0.4 }, [ [ 0, 0 ] ] )[ 0 ][ 4 ], 0.1 );
	assert.equal( D.dropsAtColumns( { ...slab, thickness: 0.6 }, [ [ 0, 0 ] ] )[ 0 ][ 4 ], 0.15 );
	const flags = params => D.pourFlags( D.SLAB, params, null, null ).map( f => f.id );
	assert.ok( flags( { ...slab, thickness: 0.09 } ).includes( 'slab-thin' ) );
	assert.ok( ! flags( { ...slab, thickness: 0.09, support: 'on-grade' } ).includes( 'slab-thin' ) );
	assert.ok( flags( { ...slab, thickness: 0.3, drops: [ [ 0, 0, 2, 2, 0.05 ] ] } ).includes( 'drop-small' ) );
	assert.ok( ! flags( { ...slab, drops: [ [ 0, 0, 2, 2, 0.1 ] ] } ).includes( 'drop-small' ) );
	assert.ok( ! flags( slab ).includes( 'sharp-bend' ) );
	const column = D.normaliseColumn( { width: 0.3, height: 3.5 } );
	assert.ok( D.pourFlags( D.COLUMN, column, null, null ).some( f => f.id === 'column-slender' ) );
	assert.ok( ! D.pourFlags( D.COLUMN, { ...column, height: 3 }, null, null ).some( f => f.id === 'column-slender' ) );
	assert.ok( D.pourFlags( D.COLUMN, { ...column, exposure: 'C-1' }, null, null ).some( f => f.id === 'fc-low' ) );
	// A column on a pad: its middle inside the pad.
	const pads = [ { id: 'p1', shape: 'pad', outline: [ [ 0, 0 ], [ 2, 0 ], [ 2, 2 ], [ 0, 2 ] ] } ];
	assert.equal( D.padUnder( [ 1, 1 ], pads )?.id, 'p1' );
	assert.equal( D.padUnder( [ 3, 1 ], pads ), null );

} );

test( 'a wall drawn over a strip footing stands on it', () => {

	// A footing along the north axis, 0.6 wide; a wall down its middle.
	const footings = [ { id: 'f1', shape: 'strip', path: [ [ 0, - 10 ], [ 0, 10 ] ], width: 0.6 }, { id: 'f2', shape: 'pad', outline: [ [ 20, 0 ], [ 22, 0 ], [ 22, 2 ], [ 20, 2 ] ] } ];
	const path = [ [ 0, - 9.5 ], [ 0, 9.5 ] ];
	assert.equal( D.footingUnder( path, footings )?.id, 'f1' );
	assert.equal( D.footingUnder( [ [ 21, 0.5 ], [ 21, 1.5 ] ], footings )?.id, 'f2' );
	// Within its half width less 5 cm: 0.24 off is on, 0.26 isn't; past its end isn't.
	assert.ok( D.standsOn( path.map( ( [ e, n ] ) => [ e + 0.24, n ] ), footings[ 0 ] ) );
	assert.ok( ! D.standsOn( path.map( ( [ e, n ] ) => [ e + 0.26, n ] ), footings[ 0 ] ) );
	assert.ok( ! D.standsOn( [ [ 0, 5 ], [ 0, 10.5 ] ], footings[ 0 ] ) );
	// Moved 0.5 m off: no longer on it, and flagged.
	const moved = path.map( ( [ e, n ] ) => [ e + 0.5, n ] );
	assert.ok( ! D.standsOn( moved, footings[ 0 ] ) );
	const w = wall( [ [ 0, - 9.5 ], [ 0, 9.5 ] ], { levelBy: 'footing', on: 'f1' } );
	const flags = D.pourFlags( D.WALL, w, D.pourShape( D.WALL, w ), D.pourLevels( D.WALL, w, 0 ), { offFooting: true } );
	assert.ok( flags.some( f => f.id === 'wall-off-footing' && f.level === 'warn' ) );

} );

test( 'flags: f\'c under the exposure\'s least', () => {

	const w = wall( [ [ 0, 0 ], [ 10, 0 ] ], { exposure: 'C-1', fc: 25 } );
	const flags = D.pourFlags( D.WALL, w, D.pourShape( D.WALL, w ), D.pourLevels( D.WALL, w, 0 ) );
	const low = flags.find( f => f.id === 'fc-low' );
	assert.ok( low && low.level === 'warn' && /35 MPa at 56 days/.test( low.text ) && /A23\.1/.test( low.source ) );
	assert.ok( ! D.pourFlags( D.WALL, { ...w, fc: 35 }, null, null ).some( f => f.id === 'fc-low' ) );
	// Thin walls, buried tops and sharp bends are notes.
	assert.ok( D.pourFlags( D.WALL, { ...w, thickness: 0.12 }, null, null ).some( f => f.id === 'wall-thin' ) );
	assert.ok( D.pourFlags( D.FOOTING, strip( [ [ 0, 0 ], [ 0, 5 ] ] ), null, { bottom: 8, top: 8.3, ground: 10 } ).some( f => f.id === 'under-ground' ) );
	assert.ok( D.pourFlags( D.WALL, wall( [ [ 0, 0 ], [ 10, 0 ], [ 0, 1 ] ] ), null, null ).some( f => f.id === 'sharp-bend' ) );
	// On a footing still shown formed: a note that it's poured first.
	assert.ok( D.pourFlags( D.WALL, w, null, null, { footingStage: 'formed' } ).some( f => f.id === 'footing-unpoured' ) );
	assert.ok( ! D.pourFlags( D.WALL, w, null, null, { footingStage: 'stripped' } ).some( f => f.id === 'footing-unpoured' ) );

} );

// --- forms -----------------------------------------------------------------------------------------

const IN = S.INCH;
const formsOf = params => F.wallForms( params, D.pourShape( D.WALL, params ) );
const count = ( plan, type ) => plan.members.filter( m => m.type === type ).length;

test( 'job-built wall: spacing from the pressure', () => {

	// 2.4 m at 1.5 m/h, 10 °C: 49.56 kPa. Plyform spans 0.256 m (bending) → studs 10 in; a 2x4 stud
	// carrying 49.56 × 0.254 spans 0.525 (shear) → walers 18 in; a double 2x4 waler carrying
	// 49.56 × 0.457 spans 0.564, a snap tie's 10 kN reaches 0.441 → ties 16 in, 9.21 kN each.
	const w = D.normaliseWall( { points: [ [ 0, 0 ], [ 10, 0 ] ] } );
	const plan = formsOf( w );
	assert.ok( near( plan.pressure.design, 49.56, 0.005 ) );
	assert.deepEqual( [ plan.spacing.studs, plan.spacing.walers, plan.spacing.ties ].map( m => Math.round( m / IN ) ), [ 10, 18, 16 ] );
	assert.ok( near( plan.quantities.ties.load, 9.21, 0.005 ) );
	// A 10 m wall: 41 studs a face, 6 waler rows, 25 ties a row, 48.96 / 2.973 → 17 sheets.
	assert.equal( plan.quantities.studs.count, 82 );
	assert.equal( plan.quantities.walers.rows, 6 );
	assert.equal( plan.quantities.ties.count, 150 );
	assert.equal( plan.quantities.plySheets, 17 );
	assert.ok( near( plan.quantities.walers.metres, 120, 1e-6 ) );
	// The ties go through the ply between studs, never more than 16 in apart.
	const ties = plan.members.filter( m => m.type === 'tie' && m.y === plan.members.find( t => t.type === 'tie' ).y ).map( m => m.at[ 0 ] ).sort( ( a, b ) => a - b );
	const studs = plan.members.filter( m => m.type === 'stud' ).map( m => m.at[ 0 ] );
	assert.ok( ties.every( x => studs.every( st => Math.abs( x - st ) >= 0.019 + 0.012 - 1e-9 ) ) );
	assert.ok( ties.every( ( x, k ) => k === 0 || x - ties[ k - 1 ] <= 16 * IN + 1e-9 ), String( ties.map( ( x, k ) => k && ( x - ties[ k - 1 ] ) / IN ) ) );
	assert.equal( plan.summary, 'Plyform on 2x4 studs at 10 in, double 2x4 walers at 18 in, standard snap ties at 16 in (9.2 kN each): 82 studs, 120 m of double waler (240 m of 2x4), 150 ties, 17 sheets, 6 pipe braces at 2.1 m' );
	// 30 kPa (0.5 m/h): studs 12 in, walers 24 in, and the tie limits the ties: 30 × 0.61 × 0.61 =
	// 11.2 kN is over 10.0, so 16 in.
	const slow = formsOf( { ...w, rate: 0.5 } );
	assert.deepEqual( [ slow.spacing.studs, slow.spacing.walers, slow.spacing.ties ].map( m => Math.round( m / IN ) ), [ 12, 24, 16 ] );
	// 2x6 studs, double 2x6 walers and coil ties at 49.56: 10, 30 and 24 in, 23.02 kN a tie.
	const heavy = formsOf( { ...w, stud: '2x6', waler: '2x6', tie: 'coil' } );
	assert.deepEqual( [ heavy.spacing.studs, heavy.spacing.walers, heavy.spacing.ties ].map( m => Math.round( m / IN ) ), [ 10, 30, 24 ] );
	assert.ok( near( heavy.quantities.ties.load, 23.02, 0.005 ) );
	// 63.67 kPa (3.6 m at 2 m/h): 8, 18 and 12 in, 8.87 kN.
	const tall = formsOf( { ...w, height: 3.6, rate: 2 } );
	assert.deepEqual( [ tall.spacing.studs, tall.spacing.walers, tall.spacing.ties ].map( m => Math.round( m / IN ) ), [ 8, 18, 12 ] );
	assert.ok( near( tall.quantities.ties.load, 8.87, 0.005 ) );
	assert.ok( tall.flags.some( f => f.id === 'engineer' ) && ! plan.flags.some( f => f.id === 'engineer' ) );
	// Faster and colder pours tighten it; a retarder too.
	const counted = params => formsOf( params ).quantities.studs.count + formsOf( params ).quantities.ties.count;
	assert.ok( counted( { ...w, rate: 2 } ) > counted( w ) && counted( { ...w, temp: 2 } ) >= counted( w ) && counted( { ...w, cement: 'gu-retarded' } ) > counted( w ) );
	// A class C surface (buried) lets the forms deflect L/270 for L/360: it only tells where the
	// ply's deflection governs, at low pressures. At 19.5 kPa (a ply footing form 0.83 m deep, at the
	// full head) the ply spans 0.399 at L/360, studs 12 in, and 0.408 at L/270 (bending), 16 in.
	assert.equal( Math.round( F.jobBuiltSpacing( 19.5 ).studs / IN ), 12 );
	assert.equal( Math.round( F.jobBuiltSpacing( 19.5, { surface: 'C' } ).studs / IN ), 16 );
	assert.ok( near( S.spanLimit( 19500, S.PLY.plyform, { support: 0.038, limit: 270 } ).deflection, S.spanLimit( 19500, S.PLY.plyform, { support: 0.038 } ).deflection * Math.cbrt( 360 / 270 ), 1e-9 ) );
	// At 49.56 bending and shear govern: the same either way.
	assert.deepEqual( formsOf( { ...w, surface: 'C' } ).spacing.studs, plan.spacing.studs );
	// A short wall's runs read to the tenth of a metre, not as none.
	assert.match( formsOf( D.normaliseWall( { points: [ [ 0, 0 ], [ 0.3, 0 ] ] } ) ).summary, /: 6 studs, 3\.6 m of double waler \(7\.2 m of 2x4\), 6 ties, 1 sheet, 1 pipe brace at 2\.1 m$/ );
	// Nothing works: a stop, laid out at the closest step.
	const none = F.jobBuiltSpacing( 400 );
	assert.ok( none.fails.length > 0 );
	assert.ok( formsOf( { ...w, height: 12, placement: 'full-head', tie: 'snap' } ).flags.some( f => f.id === 'no-spacing' && f.level === 'stop' ) );

} );

test( 'panels: rated, and the fastest pour they take', () => {

	// Hand-set, 3.6 m at 2 m/h, 10 °C: 63.67 > 50 kPa, the fastest 1.5 m/h (1.5 gives 49.56, 1.55
	// gives 50.97: the first formula, 3.6 m being under 4.2).
	const w = D.normaliseWall( { points: [ [ 0, 0 ], [ 10, 0 ] ], height: 3.6, rate: 2, forms: 'hand-set' } );
	const plan = formsOf( w );
	const stop = plan.flags.find( f => f.id === 'panel-rating' );
	assert.ok( stop && stop.level === 'stop', JSON.stringify( plan.flags ) );
	assert.equal( plan.pressure.maxRate, 1.5 );
	assert.match( stop.text, /^63\.7 kPa at 2\.0 m\/h is over the panels' 50 kPa: pour no faster than 1\.5 m\/h, or use gang forms\.$/ );
	// Stacked 2.44 + 1.22; 16 full panels and two fillers a face (10 / 0.6096 = 16.4).
	assert.deepEqual( plan.quantities.panels.stack.map( h => h.toFixed( 2 ) ), [ '2.44', '1.22' ] );
	assert.equal( plan.quantities.panels.count, 2 * 16 * 2 );
	assert.equal( plan.quantities.fillers.count, 2 * 2 * 2 );
	// Their ties at every joint between panels: 16 joints between 16 panels and the two fillers'
	// joints, 17 along each of 6 rows every 0.61 m up.
	const ties = plan.members.filter( m => m.type === 'tie' );
	assert.equal( ties.length, 17 * 6 );
	const joints = new Set( plan.members.filter( m => m.type === 'panel' && m.out[ 1 ] < 0 && m.y0 === 0 ).map( m => m.b[ 0 ].toFixed( 3 ) ) );
	assert.ok( ties.every( m => joints.has( m.at[ 0 ].toFixed( 3 ) ) ), 'at the joints' );
	// At the full liquid head the rate doesn't matter: place it from the top, or forms rated for it.
	const full = formsOf( { ...w, placement: 'full-head' } ).flags.find( f => f.id === 'panel-rating' );
	assert.match( full.text, /^84\.8 kPa at the full liquid head is over the panels' 50 kPa: place it from the top, vibrated, no faster than 1\.5 m\/h, or use forms rated for the full head\.$/ );
	// Hand-set panels topped with 4, 3 or 2 ft fillers, the stack that runs least over the top: a
	// 3.0 m wall 2.44 + 0.61 (3.05), not 2.44 + 1.22 (3.66).
	const heights = S.PANELS[ 'hand-set' ].heights;
	const stack = h => F.panelStack( h, heights ).map( x => x.toFixed( 2 ) ).join( ' + ' );
	assert.deepEqual( [ 0.6, 1.2, 2.4, 2.6, 3, 3.3, 4.8 ].map( stack ), [ '0.61', '1.22', '2.44', '2.44 + 0.61', '2.44 + 0.61', '2.44 + 0.91', '2.44 + 2.44' ] );
	assert.deepEqual( formsOf( { ...w, height: 3 } ).quantities.panels.stack.map( h => h.toFixed( 2 ) ), [ '2.44', '0.61' ] );
	// Gang panels: 2.7 m with a 1.2 m panel on top, never two short ones for a tall one.
	assert.deepEqual( [ 2.4, 3, 4.8 ].map( h => F.panelStack( h, S.PANELS.gang.heights ).join( ' + ' ) ), [ '2.7', '2.7 + 1.2', '2.7 + 1.2 + 1.2' ] );
	const gang = formsOf( { ...w, forms: 'gang' } );
	assert.ok( ! gang.flags.some( f => f.id === 'panel-rating' ) );
	assert.equal( gang.pressure.rating, 80 );

} );

test( 'braces and kickers', () => {

	// 10 m × 2.4 m: 1.46 kN/m at the top is 2.19 kN/m at the heads 1.6 m up (the wind's 1.73 kN/m at
	// 1.2 m is 1.30 there); 5 kN across a brace / 2.19 = 2.28 → 2.1 m; ceil( 9.4 / 2.1 ) + 1 = 6.
	const w = D.normaliseWall( { points: [ [ 0, 0 ], [ 10, 0 ] ] } );
	const plan = formsOf( w );
	assert.ok( near( F.braceSpacing( 2.4 ).load, 2.19, 0.005 ) );
	assert.equal( plan.spacing.braces, 2.1 );
	assert.equal( count( plan, 'brace' ), 6 );
	// One side: the right of the path, south of a wall running east.
	assert.ok( plan.members.filter( m => m.type === 'brace' ).every( m => m.foot[ 1 ] < - 0.5 && near( m.head[ 2 ], 1.6, 1e-9 ) && m.foot[ 2 ] === 0 ) );
	assert.ok( formsOf( { ...w, braces: 'left' } ).members.filter( m => m.type === 'brace' ).every( m => m.foot[ 1 ] > 0.5 ) );
	// Each brace on a double 2x6 strongback over the walers, its bracket on the strongback's face.
	assert.equal( count( plan, 'strongback' ), 6 );
	assert.equal( plan.quantities.braces.strongbacks, 6 );
	assert.ok( plan.members.filter( m => m.type === 'brace' ).every( m => near( m.head[ 1 ], - ( 0.1 + 0.019 + 0.089 + 0.089 + 0.14 ), 1e-9 ) ) );
	assert.equal( count( plan, 'kicker' ), 2 );
	// A 1.2 m wall: no braces; kickers along the feet and stakes outside them every 1.2 m, and on the
	// brace side 2x4 kickers from the top waler down to stakes out on the ground.
	const low = formsOf( { ...w, height: 1.2 } );
	assert.equal( count( low, 'brace' ), 0 );
	const cleats = low.members.filter( m => m.type === 'kicker' && ! m.from );
	const diagonals = low.members.filter( m => m.type === 'kicker' && m.from );
	assert.equal( cleats.length, 2 );
	assert.equal( diagonals.length, low.quantities.kickers.count );
	assert.equal( diagonals.length, 9 );
	assert.ok( diagonals.every( m => m.to[ 1 ] < - 1 && near( m.from[ 2 ], low.members.filter( x => x.type === 'waler' ).reduce( ( top, x ) => Math.max( top, x.y ), 0 ), 1e-9 ) ) );
	assert.equal( count( low, 'stake' ), 2 * 10 + 9 );
	// On a footing (the ground 0.3 m below its bottom): no stakes at its foot, only out on the ground.
	assert.equal( F.wallForms( { ...w, height: 1.2 }, D.pourShape( D.WALL, w ), null, { ground: - 0.3 } ).members.filter( m => m.type === 'stake' ).length, 9 );

} );

test( 'footing forms', () => {

	const plan = ( depth, more = {} ) => {

		const f = D.normaliseFooting( { points: [ [ 0, 0 ], [ 0, 20 ] ], depth, ...more } );
		return F.footingForms( f, D.pourShape( D.FOOTING, f ) );

	};
	// 0.28 deep: 2x12 boards both sides (40 m of side), 2 × ( ceil( 20 / 1.2 ) + 1 ) = 36 stakes, 18
	// spreaders.
	const s = plan( 0.28 );
	assert.deepEqual( s.quantities.boards.sizes, [ '2x12' ] );
	assert.ok( near( s.quantities.boards.sides, 40, 1e-6 ) );
	assert.equal( s.quantities.stakes.count, 36 );
	assert.equal( s.quantities.spreaders.count, 18 );
	assert.equal( s.quantities.kickers.count, 0 );
	assert.deepEqual( plan( 0.25 ).quantities.boards.sizes, [ '2x12' ] );
	assert.deepEqual( plan( 0.2 ).quantities.boards.sizes, [ '2x10' ] );
	assert.deepEqual( plan( 0.18 ).quantities.boards.sizes, [ '2x8' ] );
	// 0.3: two boards a side, a 2x12 under a 2x4; deeper than 0.3, a kicker at each stake.
	assert.deepEqual( plan( 0.3 ).quantities.boards.sizes, [ '2x12', '2x4' ] );
	assert.equal( plan( 0.35 ).quantities.kickers.count, 36 );
	// Too deep for boards: ply, warned.
	const deep = plan( 0.7 );
	assert.equal( deep.system, 'job-built' );
	assert.ok( deep.flags.some( f => f.id === 'boards-deep' && f.level === 'warn' ) );
	assert.equal( count( deep, 'brace' ), 0 );
	// Cast against the earth: nothing.
	const earth = plan( 0.3, { forms: 'earth' } );
	assert.equal( earth.members.length, 0 );
	assert.equal( earth.contact, 0 );
	// A pad: boards round its four sides.
	const pad = D.normaliseFooting( { shape: 'pad', width: 1.5, length: 1.5, depth: 0.4 } );
	const padPlan = F.footingForms( pad, D.pourShape( D.FOOTING, pad ) );
	assert.equal( padPlan.members.filter( m => m.type === 'board' ).length, 4 * 2 );
	// Three stakes a side, and deeper than 0.3 m a kicker from each to a stake out on the ground.
	assert.equal( padPlan.quantities.stakes.count, 4 * 3 * 2 );
	assert.equal( padPlan.quantities.kickers.count, 4 * 3 );

} );

test( 'a pad buried with no pit dug for it: its forms within its depth, no stakes or kickers up through the ground, and a warning', () => {

	// A 0.6 m pad 1.5 m down (the ground beside it 1.5 m over its bottom), nothing dug.
	for ( const forms of [ 'lumber', 'ply' ] ) {

		const pad = D.normaliseFooting( { shape: 'pad', width: 2.4, length: 2.4, depth: 0.6, forms } );
		const buried = F.footingForms( pad, D.pourShape( D.FOOTING, pad ), null, { ground: 1.5 } );
		const tops = buried.members.flatMap( m => [ m.top, m.y1, m.y, m.from?.[ 2 ], m.to?.[ 2 ] ] ).filter( Number.isFinite );
		// (A board stack reaches a little past its depth: 2x12 under 2x4 is 0.66 m.)
		assert.ok( Math.max( ...tops ) <= 0.6 + 0.07, `${ forms }: nothing over its top (${ Math.max( ...tops ) })` );
		// Stakes driven from its bottom, kickers down to it (not up toward the ground).
		for ( const m of buried.members.filter( m => m.type === 'stake' ) ) assert.ok( Math.abs( m.bottom + S.STAKE.driven ) < 1e-9, `${ forms } stake from ${ m.bottom }` );
		for ( const m of buried.members.filter( m => m.type === 'kicker' && m.from ) ) assert.ok( m.to[ 2 ] < m.from[ 2 ], `${ forms } kicker goes down` );
		const warn = buried.flags.find( f => f.id === 'no-pit' );
		assert.equal( warn?.level, 'warn', forms );
		assert.match( warn.text, /^The ground beside it is 1\.50 m over its bottom, with no pit or trench dug for it: its forms are drawn as if it were dug to its bottom\. Dig for it/ );
		// In a pit dug to its bottom: no warning, the same forms.
		const dug = F.footingForms( pad, D.pourShape( D.FOOTING, pad ), null, { ground: 0 } );
		assert.ok( ! dug.flags.some( f => f.id === 'no-pit' ) );
		assert.equal( dug.members.length, buried.members.length );

	}

} );

test( 'members are what the quantities count', () => {

	const w = D.normaliseWall( { points: [ [ 0, 0 ], [ 10, 0 ], [ 10, 6 ] ] } );
	const cases = [
		formsOf( w ),
		formsOf( { ...w, points: [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 0, 10 ], [ 0, 0 ] ] } ),
		formsOf( { ...w, height: 1, braces: 'left' } ),
		formsOf( { ...w, forms: 'hand-set' } ),
		formsOf( { ...w, forms: 'gang', height: 3.6 } ),
	];
	for ( const plan of cases ) {

		const q = plan.quantities;
		assert.equal( count( plan, 'tie' ), q.ties.count, plan.summary );
		assert.equal( count( plan, 'brace' ), q.braces.count, plan.summary );
		if ( plan.system === 'job-built' ) {

			assert.equal( count( plan, 'stud' ), q.studs.count );
			assert.equal( count( plan, 'stake' ), q.stakes.count );
			const walers = plan.members.filter( m => m.type === 'waler' ).reduce( ( sum, m ) => sum + Math.hypot( m.b[ 0 ] - m.a[ 0 ], m.b[ 1 ] - m.a[ 1 ] ), 0 );
			assert.ok( near( walers, q.walers.metres, 1e-6 ) );

		} else assert.equal( plan.members.filter( m => m.type === 'panel' && ! m.filler ).length, q.panels.count );

	}

	const f = D.normaliseFooting( { points: [ [ 0, 0 ], [ 12, 0 ], [ 12, 6 ] ], depth: 0.4 } );
	const fp = F.footingForms( f, D.pourShape( D.FOOTING, f ) );
	for ( const type of [ 'stake', 'spreader', 'kicker' ] ) assert.equal( count( fp, type ), fp.quantities[ `${ type }s` ].count, type );
	assert.equal( count( fp, 'board' ), fp.quantities.boards.count );

} );

test( 'forms drawn within the pour\'s footprint plus the forms', () => {

	// The 10 m wall running east: across it (z) the wall's 0.2 m, on the north side the ply, stud,
	// waler and the tie's end (19 + 89 + 89 mm and 40 past), on the braced south side the strongbacks
	// (140 mm) over the walers instead; along it (x) the wall's 10 m and the bulkheads.
	const w = D.normaliseWall( { points: [ [ 0, 0 ], [ 10, 0 ] ] } );
	const plan = formsOf( w );
	const parts = new Parts();
	const counts = buildForms( parts, plan );
	assert.equal( counts.stud, 82 );
	assert.equal( counts.tie, 150 );
	const group = parts.build();
	const box = new Box3();
	for ( const mesh of group.children ) if ( mesh.material !== FORM_PAINT.brace && mesh.material !== FORM_PAINT.hardware ) box.expandByObject( mesh );
	const across = 0.2 + 2 * ( 0.019 + 0.089 + 0.089 ) + 0.04 + 0.14;
	assert.ok( near( box.max.z - box.min.z, across, 0.05 ), `${ box.max.z - box.min.z } across` );
	assert.ok( box.min.x >= - 0.2 && box.max.x <= 10.2 && box.max.x - box.min.x >= 10, `${ box.min.x } to ${ box.max.x }` );
	assert.ok( near( box.min.y, 0, 1e-6 ) && near( box.max.y, 2.4, 1e-6 ) );
	// The braces reach out no further than 1.6 m / tan 60° and their foot plates, on the right (south,
	// +z), from the form's outside.
	const braces = new Box3();
	for ( const mesh of group.children ) if ( mesh.material === FORM_PAINT.brace ) braces.expandByObject( mesh );
	const reach = 0.1 + 0.019 + 0.089 + 0.089 + 0.14 + 1.6 / Math.tan( Math.PI / 3 ) + 0.15;
	assert.ok( braces.max.z <= reach + 1e-6 && braces.min.z > 0, `${ braces.min.z } to ${ braces.max.z }` );
	assert.ok( braces.min.y >= - 1e-6 );
	// One mesh a paint: a handful of draw calls.
	assert.ok( group.children.length <= 10, `${ group.children.length } meshes` );
	// Footing boards, stakes and spreaders, and a pad's.
	const f = D.normaliseFooting( { points: [ [ 0, 0 ], [ 0, 20 ] ], depth: 0.35 } );
	const fparts = new Parts();
	const fcounts = buildForms( fparts, F.footingForms( f, D.pourShape( D.FOOTING, f ) ) );
	assert.deepEqual( [ fcounts.stake, fcounts.spreader, fcounts.kicker ], [ 72, 18, 36 ] );
	const fbox = new Box3().setFromObject( fparts.build() );
	assert.ok( fbox.min.y <= - 0.45 + 1e-6 && fbox.max.y <= 0.375 + 0.039, `${ fbox.min.y } to ${ fbox.max.y }` );
	// The concrete itself: the outline extruded to its height, a loop's hole left open.
	const cparts = new Parts();
	pour( cparts, D.stripOutline( [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 0, 10 ], [ 0, 0 ] ], 0.2 ), 0, 2.4 );
	const concrete = cparts.build().children[ 0 ];
	concrete.geometry.computeBoundingBox();
	const cb = concrete.geometry.boundingBox;
	assert.ok( near( cb.max.x - cb.min.x, 10.2, 1e-6 ) && near( cb.max.y, 2.4, 1e-6 ) && near( cb.min.z, - 10.1, 1e-6 ) );

} );

// --- slab falsework --------------------------------------------------------------------------------

const square = ( side, more = {} ) => D.normaliseSlab( { points: [ [ - side / 2, - side / 2 ], [ side / 2, - side / 2 ], [ side / 2, side / 2 ], [ - side / 2, side / 2 ] ], ...more } );
const falsework = ( slab, ground = () => 0 ) => W.slabFalsework( slab, D.pourShape( D.SLAB, slab ), D.pourLevels( D.SLAB, slab, ground( 0, 0 ) ), ground );

test( 'grid: the most area per shore within each member\'s span', () => {

	const grid = ( t, more = {} ) => {

		const load = W.slabLoad( t, more );
		return { ...W.slabGrid( load.total, more ), w: load };

	};
	// 200 mm, aluminium beams, steel post shores (20 kN): 4.8 + 0.5 + 2.4 = 7.7 kPa; the deck spans
	// 0.545 (deflection) → joists 16 in; 2.1 × 1.2 m, 19.40 kN a shore (and 1.2 × 2.1 ties it: the
	// wider stringer spacing wins).
	let g = grid( 0.2 );
	assert.ok( near( g.w.total, 7.7, 1e-9 ) );
	assert.deepEqual( [ Math.round( g.joists / IN ), g.stringers, g.shores ], [ 16, 2.1, 1.2 ] );
	assert.ok( near( g.load, 19.40, 0.005 ) );
	// 300 mm: 10.1 kPa, 2.1 × 0.9, 19.09 kN.
	g = grid( 0.3 );
	assert.deepEqual( [ g.stringers, g.shores ], [ 2.1, 0.9 ] );
	assert.ok( near( g.load, 19.09, 0.005 ) );
	// 200 mm on H20 timber beams: the stringer's shear holds it to 1.5 × 1.5, 17.33 kN.
	g = grid( 0.2, { beams: 'timber' } );
	assert.deepEqual( [ g.stringers, g.shores ], [ 1.5, 1.5 ] );
	assert.ok( near( g.load, 17.33, 0.005 ) );
	// Aluminium shores (45 kN): 2.4 × 2.4, 44.35 kN.
	g = grid( 0.2, { support: 'alu-shores' } );
	assert.deepEqual( [ g.stringers, g.shores ], [ 2.4, 2.4 ] );
	assert.ok( near( g.load, 44.35, 0.005 ) );
	// Motorized buggies: 3.6 kPa live, 8.9 in all, and a tighter grid.
	g = grid( 0.2, { buggies: true } );
	assert.ok( near( g.w.total, 8.9, 1e-9 ) );
	assert.ok( g.stringers * g.shores < 2.1 * 1.2 - 1e-9, `${ g.stringers } × ${ g.shores }` );
	// The least load: a 50 mm topping still 4.8 kPa.
	assert.equal( W.slabLoad( 0.05 ).total, 4.8 );

} );

test( 'a 10 × 10 m slab 3 m up: 54 shores', () => {

	const plan = falsework( square( 10 ) );
	const q = plan.quantities;
	// 6 stringer lines (9.4 / 2.1 → 5 spaces), 9 shores each (9.4 / 1.2 → 8 spaces), 26 joists (9.8 /
	// 0.406 → 25 spaces), 100 m² of deck → 34 sheets.
	assert.equal( q.stringers.count, 6 );
	assert.equal( q.shores.count, 54 );
	assert.equal( q.joists.count, 26 );
	assert.equal( q.deckSheets, 34 );
	// Every shore from its 2x10 sill (38 mm flat) to the stringer's underside: 3 − 0.019 − 0.165 −
	// 0.225 = 2.591 m over the ground, so 2.553 m of shore: the 1.8-3.0 m size.
	const shores = plan.members.filter( m => m.type === 'shore' );
	assert.equal( shores.length, 54 );
	assert.ok( shores.every( m => near( m.y1, - 0.409, 1e-9 ) && near( m.y0, - 3 + 0.038, 1e-9 ) && m.size === '1.8-3.0 m' ) );
	assert.deepEqual( q.shores.bySize, { '1.8-3.0 m': 54 } );
	// Two shores to a sill along each line: 5 a line.
	assert.equal( q.sills.count, 30 );
	assert.equal( plan.members.filter( m => m.type === 'sill' ).length, 30 );
	assert.equal( plan.summary, 'Aluminium joists at 16 in on aluminium stringers at 2.1 m, 54 steel post shores at 1.2 m (1.8-3.0 m), 19.4 kN each of 20; 34 sheets' );
	// Joists on the stringers, stringers on the shores' heads, the deck on the joists.
	const [ joist, stringer ] = [ plan.members.find( m => m.type === 'joist' ), plan.members.find( m => m.type === 'stringer' ) ];
	assert.ok( near( joist.y, - 0.019, 1e-9 ) && near( stringer.y, - 0.019 - 0.165, 1e-9 ) );
	// The checks: sills, lateral bracing, a guardrail at 3 m, the engineer's design.
	const ids = plan.flags.map( f => f.id );
	for ( const id of [ 'mudsills', 'lateral', 'edge-guardrail', 'falsework-engineer' ] ) assert.ok( ids.includes( id ), id );
	assert.ok( ! plan.flags.some( f => f.level === 'stop' ) );
	assert.ok( ! falsework( square( 10, { height: 2.5 } ) ).flags.some( f => f.id === 'edge-guardrail' ) );
	// Edge forms round it: 40 m, on brackets every 0.6 m.
	assert.ok( near( q.edges.metres, 40, 1e-9 ) );
	assert.equal( plan.members.filter( m => m.type === 'edge' ).length, 4 );

} );

test( 'an L-shaped slab: only what\'s under it', () => {

	const outline = [ [ 0, 0 ], [ 12, 0 ], [ 12, 6 ], [ 6, 6 ], [ 6, 12 ], [ 0, 12 ] ];
	const slab = D.normaliseSlab( { points: outline } );
	const plan = falsework( slab );
	const inside = ( [ u, v ] ) => insidePolygon( outline, u, v );
	assert.ok( plan.members.filter( m => m.type === 'shore' ).every( m => inside( m.at ) ) );
	assert.ok( plan.members.filter( m => m.type === 'joist' || m.type === 'stringer' ).every( m => inside( m.a ) && inside( m.b ) ) );
	// No joist runs on more than 0.45 m past the last stringer under it (an extra line along the
	// inside corner's edges).
	const overhang = p => {

		const stringers = p.members.filter( m => m.type === 'stringer' );
		let most = 0;
		for ( const j of p.members.filter( m => m.type === 'joist' ) ) {

			const u = j.a[ 0 ];
			const under = stringers.filter( m => u >= Math.min( m.a[ 0 ], m.b[ 0 ] ) - 1e-6 && u <= Math.max( m.a[ 0 ], m.b[ 0 ] ) + 1e-6 ).map( m => m.a[ 1 ] );
			const [ lo, hi ] = [ Math.min( j.a[ 1 ], j.b[ 1 ] ), Math.max( j.a[ 1 ], j.b[ 1 ] ) ];
			const on = under.filter( v => v >= lo - 1e-6 && v <= hi + 1e-6 );
			most = Math.max( most, Math.min( ...on ) - lo, hi - Math.max( ...on ) );

		}

		return most;

	};
	assert.ok( overhang( plan ) <= 0.45, `${ overhang( plan ) } m` );
	// Its stringers run along a 12 m edge (east here): a line across the notch's part is shorter;
	// the joists across the notch end at it.
	const stringers = plan.members.filter( m => m.type === 'stringer' );
	assert.ok( stringers.some( m => Math.max( m.a[ 1 ], m.b[ 1 ] ) < 6 ) && stringers.some( m => Math.max( m.a[ 1 ], m.b[ 1 ] ) > 11 ) );
	// A line crossing the notch is two: a U-shaped slab's lines through both arms.
	const u = D.normaliseSlab( { points: [ [ 0, 0 ], [ 12, 0 ], [ 12, 10 ], [ 8, 10 ], [ 8, 4 ], [ 4, 4 ], [ 4, 10 ], [ 0, 10 ] ] } );
	const uPlan = falsework( u );
	const joists = uPlan.members.filter( m => m.type === 'joist' );
	// The joists run across (v) the U's base, and on up each arm: above v = 4, two at each line.
	const high = joists.filter( m => Math.min( m.a[ 1 ], m.b[ 1 ] ) > 4 );
	assert.ok( high.length === 0 || high.length >= 2 );
	const stringersU = uPlan.members.filter( m => m.type === 'stringer' && near( m.a[ 1 ], m.b[ 1 ], 1e-9 ) && m.a[ 1 ] > 4.5 );
	assert.ok( stringersU.length >= 2 && stringersU.every( m => Math.max( m.a[ 0 ], m.b[ 0 ] ) < 4 || Math.min( m.a[ 0 ], m.b[ 0 ] ) > 8 ), JSON.stringify( stringersU.map( m => [ m.a, m.b ] ) ) );
	assert.ok( uPlan.members.filter( m => m.type === 'shore' ).every( m => insidePolygon( u.points, ...m.at ) ) );
	assert.ok( overhang( uPlan ) <= 0.45, `${ overhang( uPlan ) } m` );

} );

test( 'sloping ground: heights by the ground under each shore', () => {

	// The ground falling 10 % to the north: each shore as much longer as the ground under it is lower.
	const fall = ( u, v ) => - 0.1 * v;
	const plan = falsework( square( 10 ), fall );
	for ( const m of plan.members.filter( m => m.type === 'shore' ) ) assert.ok( near( m.y0, - 3 + 0.1 * - m.at[ 1 ] + 0.038, 1e-9 ), `${ m.y0 } at ${ m.at }` );
	// Its sills follow the slope.
	assert.ok( plan.members.filter( m => m.type === 'sill' ).every( m => near( m.a[ 2 ] - m.b[ 2 ], fall( ...m.a ) - fall( ...m.b ) + 0, 0.05 ) ) );
	// 5 m up: steel shores don't reach; frames take it.
	const tall = square( 10, { height: 5 } );
	const stop = falsework( tall ).flags.find( f => f.id === 'shore-long' );
	assert.ok( stop && stop.level === 'stop' && /Frames, or aluminium shores/.test( stop.text ), JSON.stringify( stop ) );
	assert.ok( ! falsework( { ...tall, support: 'frames' } ).flags.some( f => f.level === 'stop' ) );
	assert.ok( ! falsework( { ...tall, support: 'alu-shores' } ).flags.some( f => f.level === 'stop' ) );

} );

test( 'frames: legs within 22 kN, jacks within their travel', () => {

	const g = W.frameGrid( 7.7 );
	// At 2.13 m braces, the widest gap whose legs stay within 22 kN: 7.7 × ( 1.22 + 1.2 ) / 2 × 2.13 =
	// 19.87 kN.
	assert.ok( near( g.brace, 7 * S.FT, 1e-9 ) && g.gap === 1.2 && near( g.load, 19.87, 0.005 ) );
	assert.ok( W.frameGrid( 14 ).load <= 22 + 1e-9 );
	// Stacks: the fewest frames that leave the jacks 0.1 to 0.9 m between them.
	assert.deepEqual( W.frameStack( 2.5 ).map( h => h.toFixed( 2 ) ), [ '1.83' ] );
	assert.deepEqual( W.frameStack( 4.5 ).map( h => h.toFixed( 2 ) ), [ '1.83', '1.83' ] );
	assert.deepEqual( W.frameStack( 3.5 ).map( h => h.toFixed( 2 ) ), [ '1.83', '1.22' ] );
	assert.equal( W.frameStack( 0.5 ), null );
	for ( const height of [ 3, 4.2, 5, 6.5 ] ) {

		const plan = falsework( square( 10, { height, support: 'frames' } ) );
		const jacks = plan.members.filter( m => m.type === 'jack' );
		assert.ok( jacks.length === 2 * plan.quantities.legs && jacks.every( m => m.y1 - m.y0 >= 0.05 - 1e-9 && m.y1 - m.y0 <= 0.45 + 1e-9 ), `${ height } m` );
		assert.ok( plan.grid.load <= 22 + 1e-9 );
		// Each frame stands on its base jacks and its U-heads reach the stringers.
		const frames = plan.members.filter( m => m.type === 'frame' );
		assert.ok( frames.length >= plan.quantities.frames.count );
		assert.ok( ! plan.flags.some( f => f.level === 'stop' || f.id === 'jack-travel' ), `${ height } m: ${ plan.flags.map( f => f.id ) }` );

	}

	// The ground falling too far under a frame: its jacks run out.
	assert.ok( falsework( square( 10, { support: 'frames' } ), ( u, v ) => - 0.5 * v ).flags.some( f => f.id === 'jack-travel' ) );

} );

test( 'drops: the shores under them carry the thicker slab', () => {

	// A 0.3 m drop under a 200 mm slab: the shores in it checked at 0.5 m: 24 × 0.5 + 0.5 + 2.4 = 14.9
	// kPa × 2.52 m² = 37.5 kN, over 20.
	const slab = square( 10, { drops: [ [ 0, 0, 3, 3, 0.3 ] ] } );
	const plan = falsework( slab );
	const warn = plan.flags.find( f => f.id === 'drop-load' );
	assert.ok( warn && warn.level === 'warn' && /37\.5 kN of 20/.test( warn.text ), JSON.stringify( plan.flags ) );
	// Those shores stand 0.3 m shorter, to the drop's soffit; the deck at its bottom, its sides formed.
	const inDrop = plan.members.filter( m => m.type === 'shore' && Math.abs( m.at[ 0 ] ) < 1.5 && Math.abs( m.at[ 1 ] ) < 1.5 );
	assert.ok( inDrop.length > 0 && inDrop.every( m => near( m.y1, - 0.409 - 0.3, 1e-9 ) ) );
	assert.ok( plan.members.some( m => m.type === 'deck' && m.y === - 0.3 ) );
	assert.equal( plan.members.filter( m => m.type === 'edge' && m.drop ).length, 4 );
	assert.ok( plan.members.filter( m => m.type === 'joist' && near( m.y, - 0.319, 1e-9 ) ).length > 0 );
	// A 0.1 m drop: 9.3 × 2.52 = 23.4 kN, still over; nothing under a slab without drops.
	assert.ok( ! falsework( square( 10 ) ).flags.some( f => f.id === 'drop-load' ) );

} );

test( 'no shore where a column stands; no sill over a step', () => {

	// A 400 mm column at ( 0, 1 ) under the 10 × 10 slab, by the shore at ( 0, 0.94 ): that shore's left
	// out (within 0.3 m of its sides), and said so.
	const slab = square( 10 );
	const shape = D.pourShape( D.SLAB, slab );
	const levels = D.pourLevels( D.SLAB, slab, 0 );
	const columns = [ { at: [ 0, 1 ], half: [ 0.2, 0.2 ] } ];
	const plan = W.slabFalsework( slab, shape, levels, () => 0, { columns } );
	const shores = plan.members.filter( m => m.type === 'shore' );
	assert.equal( shores.length, 54 - 1 );
	assert.ok( shores.every( m => Math.abs( m.at[ 0 ] ) >= 0.5 - 1e-9 || Math.abs( m.at[ 1 ] - 1 ) >= 0.5 - 1e-9 ) );
	assert.ok( plan.flags.some( f => f.id === 'columns' ) );
	// Frames: the frame over it goes, both its legs, and its braces to its neighbours.
	const all = W.slabFalsework( { ...slab, support: 'frames' }, shape, levels, () => 0 );
	const leg = all.members.filter( m => m.type === 'frame' )[ 7 ].a;
	const framed = W.slabFalsework( { ...slab, support: 'frames' }, shape, levels, () => 0, { columns: [ { at: leg, half: [ 0.2, 0.2 ] } ] } );
	assert.equal( framed.quantities.legs, all.quantities.legs - 2 * ( all.quantities.frames.count - framed.quantities.frames.count ) );
	assert.ok( framed.quantities.frames.count < all.quantities.frames.count );
	// A shore at a pit's edge and one in it don't share a sill.
	const pit = ( u, v ) => u > 0 ? - 2 : 0;
	const stepped = falsework( square( 10 ), pit );
	assert.ok( stepped.members.filter( m => m.type === 'sill' ).every( m => Math.abs( m.a[ 2 ] - m.b[ 2 ] ) <= 0.15 ) );

} );

test( 'reshores and on grade', () => {

	const plan = falsework( square( 10, { reshores: 2 } ) );
	assert.equal( plan.quantities.reshores, 108 );
	assert.equal( plan.members.filter( m => m.type === 'reshore' ).length, 54 );
	// The count is the most it takes, a reshore at every shore's place on each level: an upper bound
	// for the engineer's layout, said so.
	assert.match( plan.flags.find( f => f.id === 'reshore' ).text, /^Reshored 2 levels below: up to 108, a reshore at every shore's place on each level\. That's the most it takes;/ );
	// On grade: edge boards on stakes, no deck or shores; 8 m² of contact.
	const grade = falsework( square( 10, { support: 'on-grade' } ) );
	assert.equal( grade.contact, 8 );
	assert.equal( grade.quantities.shores.count, 0 );
	assert.ok( ! grade.members.some( m => m.type === 'shore' || m.type === 'deck' ) );
	assert.equal( grade.members.filter( m => m.type === 'board' ).length, 4 );
	// The boards outside the concrete: every board's out away from the middle.
	assert.ok( grade.members.filter( m => m.type === 'board' ).every( m => m.a[ 0 ] * m.out[ 0 ] + m.a[ 1 ] * m.out[ 1 ] > 0 ) );
	assert.match( grade.summary, /^2x10 edge boards/ );

} );

// --- column forms ----------------------------------------------------------------------------------

const columnOf = ( more = {} ) => {

	const c = D.normaliseColumn( more );
	return F.columnForms( c, D.pourShape( D.COLUMN, c ) );

};

test( 'column forms: job-built ply with clamps up the column', () => {

	// A 0.4 m square column 3 m tall at the full head (70.63 kPa): the ply spans 0.215 → 3 stiffeners
	// a face, 0.2 m apart; they span 0.488 (shear) carrying 70.63 × 0.2 → clamps 18 in at the foot,
	// and never closer up the column as the head falls.
	const plan = columnOf();
	assert.ok( near( plan.pressure.design, 70.63, 0.005 ) );
	assert.deepEqual( plan.quantities.stiffeners.perFace, [ 3, 3 ] );
	assert.ok( near( plan.spacing.stiffeners, 0.2, 1e-9 ) );
	const clamps = plan.members.filter( m => m.type === 'clamp' );
	assert.equal( Math.round( plan.spacing.clamps / IN ), 18 );
	const gaps = clamps.slice( 1 ).map( ( m, k ) => m.y - clamps[ k ].y );
	assert.ok( gaps.slice( 0, - 1 ).every( ( g, k ) => k === 0 || g >= gaps[ k - 1 ] - 1e-9 ), String( gaps ) );
	assert.ok( clamps.length >= 6 && clamps.length <= 9, `${ clamps.length } clamps` );
	assert.ok( near( clamps[ 0 ].y, 0.15, 1e-9 ) && 3 - clamps[ clamps.length - 1 ].y <= 0.3 + 1e-9 );
	assert.ok( clamps.every( m => m.load <= 22 + 1e-9 ) );
	assert.equal( plan.quantities.clamps.count, clamps.length );
	assert.equal( plan.members.filter( m => m.type === 'stud' ).length, 12 );
	assert.equal( plan.members.filter( m => m.type === 'ply' ).length, 4 );
	assert.equal( plan.summary, `Plyform with 3 stiffeners a face (2x4 on edge), ${ clamps.length } column clamps from 18 in apart at the foot (6.1 kN a side at most, of 22), 2 sheets, 2 pipe braces` );
	// At 2 m/h from the top: 63.67 kPa, the same bottom spacing and no more clamps (the foot's clamps
	// are set by the stiffeners' span either way).
	const slower = columnOf( { placement: 'top', rate: 2 } );
	assert.ok( near( slower.pressure.design, 63.67, 0.005 ) );
	assert.ok( slower.quantities.clamps.count <= plan.quantities.clamps.count );
	// Each clamp's two side bars share the face's load: the foot's, 0.15 m up under 2.85 m of head
	// (67.10 kPa), carries 67.10 × 18 in × 0.4 m / 2 = 6.14 kN on each, well within 22 kN.
	assert.ok( near( clamps[ 0 ].load, 2400 * 9.81 * 2.85 / 1000 * 18 * IN * 0.4 / 2, 1e-6 ), String( clamps[ 0 ].load ) );
	// A wide face takes more stiffeners, and the clamps stay within 22 kN a side bar: 0.8 m across at
	// 18 in is 67.10 × 0.457 × 0.8 / 2 = 12.3 kN on each (taking the whole face on one bar, 24.5 kN,
	// would close them up to 16 in for nothing).
	const wide = columnOf( { section: 'rect', width: 0.3, length: 0.8 } );
	assert.deepEqual( wide.quantities.stiffeners.perFace, [ 3, 5 ] );
	assert.ok( wide.members.filter( m => m.type === 'clamp' ).every( m => m.load <= 22 + 1e-9 ) && Math.round( wide.spacing.clamps / IN ) === 18 );
	assert.ok( near( wide.quantities.clamps.most, 12.27, 0.005 ), String( wide.quantities.clamps.most ) );
	// Over 0.9 m: heavier clamps, or a wall form.
	assert.ok( columnOf( { width: 1.0 } ).flags.some( f => f.id === 'clamp-size' ) );
	// Two braces at right angles; four over 4.5 m.
	assert.equal( plan.members.filter( m => m.type === 'brace' ).length, 2 );
	assert.equal( columnOf( { height: 5 } ).members.filter( m => m.type === 'brace' ).length, 4 );

} );

test( 'column forms: steel, tubes and round steel', () => {

	// Steel forms on a 4 m column at the full head: 94.2 kPa, under 100; at 4.5 m 105.9, over: the
	// fastest pour (from the top, the column formula) 3.25 m/h.
	const four = columnOf( { forms: 'steel', height: 4 } );
	assert.ok( near( four.pressure.design, 94.18, 0.005 ) && ! four.flags.some( f => f.id === 'panel-rating' ) );
	assert.equal( four.pressure.maxRate, Infinity );
	const tall = columnOf( { forms: 'steel', height: 4.5 } );
	const stop = tall.flags.find( f => f.id === 'panel-rating' );
	assert.ok( stop && stop.level === 'stop' && /pour no faster than 3\.25 m\/h/.test( stop.text ), JSON.stringify( stop ) );
	assert.equal( tall.pressure.maxRate, 3.25 );
	assert.equal( tall.members.filter( m => m.type === 'panel' ).length, 4 );
	// A 600 mm round column in a tube: the 24 in tube (610 mm), noted; 4 m tall, checked.
	const tube = columnOf( { section: 'round', width: 0.6 } );
	assert.equal( tube.quantities.tube.size, 24 );
	assert.ok( tube.flags.some( f => f.id === 'tube-size' && f.level === 'note' && /24 in \(610 mm\)/.test( f.text ) ) );
	assert.ok( ! tube.flags.some( f => f.id === 'tube-check' ) );
	assert.ok( columnOf( { section: 'round', width: 0.6, height: 4 } ).flags.some( f => f.id === 'tube-check' ) );
	assert.ok( ! columnOf( { section: 'round', width: 0.3 } ).flags.some( f => f.id === 'tube-size' ) );
	assert.ok( columnOf( { section: 'round', width: 1.5 } ).flags.some( f => f.id === 'tube-size' && f.level === 'stop' ) );
	assert.equal( tube.members.filter( m => m.type === 'tube' ).length, 1 );
	assert.equal( columnOf( { section: 'round', forms: 'steel-round' } ).members.filter( m => m.type === 'roundForm' ).length, 1 );

} );
