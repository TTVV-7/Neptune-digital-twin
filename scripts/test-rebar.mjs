// npm run test:rebar: reinforcing bars and their detailing rules (src/rebar-sizes.js) in Node, no
// browser. Sizes, masses and soft conversions in both systems; class B tension laps by CSA A23.3 and
// by ACI 318; hooks, compression laps and development; cover by exposure and face; clear spacing.
// Every expected number is worked out by hand in the comment beside it.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as R from '../src/rebar-sizes.js';
import { INCH } from '../src/concrete-sizes.js';

const near = ( a, b, tolerance ) => Math.abs( a - b ) <= tolerance;
const mm = metres => Math.round( metres * 1000 * 10 ) / 10;
const inches = metres => Math.round( metres / INCH * 100 ) / 100;

test( 'bars: sizes, masses and soft conversions', () => {

	assert.equal( R.BARS[ '15M' ].kg, 1.570 );
	assert.equal( R.BARS[ '15M' ].area, 200 );
	assert.equal( R.BARS[ '#5' ].kg, 1.552 );
	// 12 bars 15M, 6 m long.
	assert.ok( near( 12 * 6 * R.BARS[ '15M' ].kg, 113.04, 1e-9 ) );
	assert.equal( R.softConvert( '15M', 'aci' ), '#5' );
	assert.equal( R.softConvert( '#4', 'csa' ), '10M' );
	assert.equal( R.softConvert( '#5', 'aci' ), '#5' );
	// Steel at 7850 kg/m³: each bar's mass is a round bar's of its diameter, within 1 % (the US bars'
	// areas are the tables' rounded in², #4's 0.20 for 0.196).
	for ( const [ size, b ] of Object.entries( R.BARS ) ) assert.ok( Math.abs( b.kg - Math.PI / 4 * b.db ** 2 * 7850 ) <= 0.01 * b.kg, size );
	assert.ok( Math.abs( R.BARS[ '15M' ].kg - 200 * 7850 / 1e6 ) <= 0.01 * R.BARS[ '15M' ].kg );
	assert.deepEqual( Object.values( R.BAR_OPTIONS( 'csa' ) ), [ '10M', '15M', '20M', '25M', '30M', '35M', '45M', '55M' ] );
	assert.equal( Object.keys( R.BAR_OPTIONS( 'aci' ) )[ 2 ], '#5 (16 mm)' );

} );

test( 'laps: CSA A23.3 class B at 25 MPa, rounded up to 25 mm', () => {

	// ld = 0.45 k4 ( 400 / 5 ) db: 10M 325.4 (k4 0.8) → lap 423 → 425; 15M 460.8 → 599 → 600; 20M
	// 561.6 → 730 → 750; 25M 907.2 (k4 1.0) → 1179 → 1200; 30M 1076.4 → 1399 → 1400.
	assert.deepEqual( [ '10M', '15M', '20M', '25M', '30M' ].map( size => mm( R.lapLength( size, { code: 'csa', fc: 25 } ) ) ), [ 425, 600, 750, 1200, 1400 ] );
	// A top bar (k1 1.3): 599 × 1.3 = 779 → 800.
	assert.equal( mm( R.lapLength( '15M', { code: 'csa', fc: 25, top: true } ) ), 800 );
	// √f'c stops at 8 MPa.
	assert.equal( R.lapLength( '25M', { fc: 64 } ), R.lapLength( '25M', { fc: 80 } ) );
	assert.ok( R.lapLength( '25M', { fc: 49 } ) > R.lapLength( '25M', { fc: 64 } ) );

} );

test( 'laps: ACI 318 at 4000 psi, Grade 60', () => {

	// ld = 60,000 db / ( 25 √4000 ) = 37.9 db for #6 and smaller, / 20 = 47.4 db for #7 and larger:
	// #4 19.0 in → lap 24.7 → 25 in; #5 23.7 → 30.8 → 31; #6 28.5 → 37.0 → 37; #8 47.4 → 61.7 → 62.
	// (The plan had 20, 25, 30 and 62 from an extra 0.8 on the small bars that the table's 25 already
	// takes in; these match CRSI's class B lap tables.)
	const fc = 4000 / 145.038;
	assert.deepEqual( [ '#4', '#5', '#6', '#8' ].map( size => inches( R.lapLength( size, { code: 'aci', fc } ) ) ), [ 25, 31, 37, 62 ] );

} );

test( 'hooks, compression and embedment', () => {

	// CSA at 25 MPa: 15M hook 100 × 16 / 5 = 320 mm, × 0.7 confined = 224.
	assert.equal( mm( R.hookEmbedment( '15M', { code: 'csa', fc: 25, confined: false } ) ), 320 );
	assert.equal( mm( R.hookEmbedment( '15M', { code: 'csa', fc: 25 } ) ), 224 );
	// 25M in compression: 0.24 × 400 × 25.2 / 5 = 483.8, over 0.044 × 400 × 25.2 = 443.5.
	assert.ok( near( mm( R.compressionDevelopment( '25M', { fc: 25 } ) ), 483.8, 0.1 ) );
	// 25M compression lap: 0.073 × 400 × 25.2 = 735.8 → 750.
	assert.equal( mm( R.compressionLap( '25M' ) ), 750 );
	// #8 compression lap: 0.0005 × 60,000 × 1 in = 30 in.
	assert.equal( inches( R.compressionLap( '#8' ) ), 30 );
	// ACI #5 hook: 0.02 × 60,000 × 0.625 / √4000 = 11.86 in.
	assert.equal( inches( R.hookEmbedment( '#5', { fc: 4000 / 145.038, confined: false } ) ), 11.86 );
	// Hooks' extensions: 90° 12 db; 180° 4 db or 60 mm; 135° 6 db or 75 mm.
	assert.ok( near( R.hookLeg( '15M', 90 ), 0.192, 1e-9 ) );
	assert.ok( near( R.hookLeg( '10M', 180 ), 0.06, 1e-9 ) );
	assert.ok( near( R.hookLeg( '10M', 135 ), 0.075, 1e-9 ) );

} );

test( 'cover by exposure and face', () => {

	const csa = ( exposure, member = 'slab-wall', size = '15M', face = 'formed' ) => R.coverFor( { code: 'csa', exposure, member, size, face } );
	assert.equal( csa( 'N', 'slab-wall', '15M', 'earth' ), 75 );
	assert.deepEqual( [ 'N', 'F-2', 'C-1' ].map( e => csa( e ) ), [ 20, 40, 60 ] );
	assert.deepEqual( [ 'N', 'F-2' ].map( e => csa( e, 'beam-column' ) ), [ 30, 40 ] );
	// A 55M bar in an interior wall: at least its diameter, 56.4 → 57 mm.
	assert.equal( csa( 'N', 'slab-wall', '55M' ), 57 );
	const aci = ( exposure, size, face = 'formed' ) => Math.round( R.coverFor( { code: 'aci', exposure, member: 'slab-wall', size, face } ) / 25.4 * 100 ) / 100;
	assert.equal( aci( 'N', '#5', 'earth' ), 3 );
	assert.equal( aci( 'F-2', '#5' ), 1.5 );
	assert.equal( aci( 'F-2', '#6' ), 2 );
	assert.equal( aci( 'N', '#5' ), 0.75 );

} );

test( 'clear spacing', () => {

	// 25M with 20 mm aggregate: 1.4 × 25.2 = 35.3 mm; 10M: 30 mm.
	assert.equal( mm( R.clearSpacing( '25M', { aggregate: 20 } ) ), 35.3 );
	assert.equal( mm( R.clearSpacing( '10M', { aggregate: 20 } ) ), 30 );

} );
