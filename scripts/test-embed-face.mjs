// node --test scripts/test-embed-face.mjs: anchor rods in a side face (src/embed-face.js,
// src/embed-design.js face, barsPerRod), on the C32 anchor block as Tom modelled it (an extruded pour
// of three tiers on the existing foundation): its faces numbered as an extruded pour's, the west one
// found at a level, the ST231 Detail 1 sheave plate placed on it (its middle, the face about it in
// the rods' frame, the concrete behind), its bars at each rod counted and in the takeoff's rebar, a
// face it hasn't flagged, and rods in a side face neither capping the pour nor grouting its top.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { faceAt, facePlacement, faceTowards, faceWords, sideFaces } from '../src/embed-face.js';
import { barSpots, embedTakeoff, normaliseEmbed, onTop, plateGrouted, rodDiameter } from '../src/embed-design.js';
import { embedConcrete, embedLine } from '../src/takeoff-design.js';
import { extrudeFaces, normaliseExtrude } from '../src/extrude-design.js';

const FDN = { id: 'i0gv8wzel', kind: 'existing-structure', east: 1.15, north: 0, heading: 0, params: { label: 'EX-FDN', points: [ [ - 1.85, - 1.6 ], [ 1.85, - 1.6 ], [ 1.85, 1.6 ], [ - 1.85, 1.6 ] ], levelBy: 'level', bottom: - 1.807, height: 0.6 } };
const RECT = [ [ - 0.54, - 0.76 ], [ 0.53, - 0.76 ], [ 0.53, 0.75 ], [ - 0.54, 0.75 ] ];
const BLK = { id: 'if7yi9oix', kind: 'extrude', east: 1.79, north: 0.56, heading: 0, params: { label: 'ANCHOR-BLK', points: RECT, levelBy: 'footing', on: 'i0gv8wzel', steps: [
	{ points: RECT, from: 0, to: 0.762 },
	{ points: [ [ - 0.54, - 0.76 ], [ 0.97, - 0.76 ], [ 0.97, 0.75 ], [ - 0.54, 0.75 ] ], from: 0.762, to: 2.507 },
	{ points: [ [ - 0.54, - 0.76 ], [ 0.37, - 0.76 ], [ 0.37, 0.27 ], [ 0.97, 0.27 ], [ 0.97, 0.75 ], [ - 0.54, 0.75 ] ], from: 2.507, to: 2.707 },
] } };
const ITEMS = [ FDN, BLK ];
const near = ( a, b, tol = 1e-3 ) => assert.ok( Math.abs( a - b ) < tol, `${ a } ≈ ${ b }` );
const sheave = extra => ( { kind: 'embed', name: 'AR-SHEAVE', east: 1.79, north: 0.56, heading: 0, params: { label: 'AR-SHEAVE', pattern: 'grid', rows: 2, cols: 3, spacingX: 0.2, spacingY: 0.15, projection: 0.125, embed: 0.3, plateWidth: 0.45, plateLength: 0.55, on: 'if7yi9oix', face: 8, below: 0.685, turn: 15, ...extra } } );

test( 'its side faces: numbered tier by tier as an extruded pour\'s, out and across each, and their levels', () => {

	const faces = sideFaces( BLK, ITEMS );
	assert.equal( faces.length, extrudeFaces( normaliseExtrude( BLK.params ) ).length, 'as many as the extruded pour has' );
	assert.deepEqual( faces.map( f => f.n ), faces.map( ( _, i ) => i + 1 ) );
	assert.deepEqual( faces.slice( 0, 4 ).map( f => f.bearing ), [ 180, 90, 0, 270 ] );
	const west = faces[ 7 ];
	assert.equal( faceWords( west ), 'face 8 (west, tier 2)' );
	assert.deepEqual( west.out.map( v => v + 0 ), [ - 1, 0 ] );
	// Seen from the west, to the right is south.
	assert.deepEqual( west.right.map( v => v + 0 ), [ 0, - 1 ] );
	near( west.bottom, - 0.445 );
	near( west.top, 1.3 );
	// The west face at 685 mm under the top (1.5) is tier 2's; at the top's level, tier 3's.
	assert.equal( faceTowards( faces, 'west', 1.5 - 0.685 ).n, 8 );
	assert.equal( faceTowards( faces, 'West', 1.4 ).n, 14 );
	assert.equal( faceTowards( faces, 'up' ), null );
	// A click 5 mm off the west face, 0.8 m up: face 8. On the top: none.
	assert.equal( faceAt( faces, [ 1.255, 0.6 ], 0.8, 1.5 )?.n, 8 );
	assert.equal( faceAt( faces, [ 1.5, 0.6 ], 1.5, 1.5 ), null );

} );

test( 'the sheave plate on the west face: its middle, the face about it in the rods\' frame, and the concrete behind', () => {

	const params = normaliseEmbed( sheave( { along: 0.1 } ).params );
	const at = facePlacement( params, sideFaces( BLK, ITEMS ), 1.5 );
	// 0.1 m right of the face's middle, seen from the west: south of it.
	assert.deepEqual( at.origin, [ 1.25, 0.455, 0.815 ] );
	near( at.depth, 1.51 );
	const c = embedConcrete( sheave( { along: 0.1 } ), ITEMS );
	assert.equal( c.face, 8 );
	assert.equal( c.grout, 0 );
	const take = embedTakeoff( params, c );
	assert.ok( ! take.flags.some( f => f.level === 'stop' ), JSON.stringify( take.flags ) );
	assert.ok( take.edge > 0.3 && take.edge < 0.6, `the nearest edge: ${ take.edge }` );
	// Pushed off the face's bottom: flagged.
	const low = embedTakeoff( normaliseEmbed( sheave( { below: 2.0 } ).params ), embedConcrete( sheave( { below: 2.0 } ), ITEMS ) );
	assert.ok( low.flags.some( f => f.id === 'embed-outside' && /face 8/.test( f.text ) ), JSON.stringify( low.flags.map( f => f.id ) ) );
	// A face it doesn't have.
	const none = embedTakeoff( normaliseEmbed( sheave( { face: 40 } ).params ), embedConcrete( sheave( { face: 40 } ), ITEMS ) );
	assert.ok( none.flags.some( f => f.id === 'embed-face' && f.level === 'stop' ) );

} );

test( 'bars at each rod: two 20M within 50 mm of each, counted, weighed and in the takeoff\'s rebar', () => {

	const params = normaliseEmbed( sheave( { barsPerRod: 2, barSize: '20M', barLength: 1.2 } ).params );
	const spots = barSpots( params );
	assert.equal( spots.length, 12 );
	// Each bar's side within 50 mm of its rod's side.
	const gap = Math.abs( spots[ 1 ][ 0 ] - ( - 0.2 ) ) - rodDiameter( params ) / 2 - 0.0195 / 2;
	assert.ok( gap > 0 && gap <= 0.05 + 1e-9, `${ gap }` );
	const take = embedTakeoff( params, embedConcrete( { ...sheave(), params }, ITEMS ) );
	assert.deepEqual( take.bars, { mark: 'AR-SHEAVE-B', size: '20M', length: 1.2, count: 12, kg: 33.9 } );
	const line = embedLine( take );
	assert.equal( line.rebar[ '20M' ], 33.9 );
	assert.equal( line.rebarKg, 33.9 );

} );

test( 'in a side face they don\'t cap the pour or grout its top; on its top as before', () => {

	assert.equal( onTop( normaliseEmbed( {} ) ), true );
	assert.equal( onTop( normaliseEmbed( { face: 8 } ) ), false );
	assert.equal( plateGrouted( normaliseEmbed( { plateWidth: 0.4, plateLength: 0.4, grout: 0.04 } ) ), true );
	assert.equal( plateGrouted( normaliseEmbed( { plateWidth: 0.4, plateLength: 0.4, grout: 0.04, face: 8 } ) ), false );
	// Saved the old way (no face): set in the top, as they were.
	const old = embedConcrete( { kind: 'embed', east: 1.75, north: 0.4, heading: 15, params: { on: 'if7yi9oix' } }, ITEMS );
	assert.equal( old.face, undefined );
	assert.ok( old.rings.length > 0 );

} );
