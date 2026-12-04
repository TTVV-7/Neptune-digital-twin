// npm run test:rebar: reinforcing bars and their detailing rules (src/rebar-sizes.js) in Node, no
// browser. Sizes, masses and soft conversions in both systems; class B tension laps by CSA A23.3 and
// by ACI 318; hooks, compression laps and development; cover by exposure and face; clear spacing.
// Then the bars placed in each pour (src/rebar-design.js): a strip's bars along it lapped at stock
// length with corner bars at its bends, a pad's mats, a wall's curtains and its dowels into the
// footing, a slab's mats clipped to its outline on chairs, a column's cage with ties at the code's
// spacing and crossties where they're needed; and every bar inside the concrete with its cover.
// Every expected number is worked out by hand in the comment beside it.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as R from '../src/rebar-sizes.js';
import * as B from '../src/rebar-design.js';
import * as D from '../src/concrete-design.js';
import { INCH } from '../src/concrete-sizes.js';
import { insidePolygon, nearestOnPolygon } from '../src/polygon.js';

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
	assert.equal( Object.keys( R.BAR_OPTIONS( 'aci' ) )[ 2 ], '#5 (5/8 in)' );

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

// --- bars placed in the pours ----------------------------------------------------------------------

const NORMALISE = { [ D.FOOTING ]: D.normaliseFooting, [ D.WALL ]: D.normaliseWall, [ D.SLAB ]: D.normaliseSlab, [ D.COLUMN ]: D.normaliseColumn };
// A pour's params normalised, its shape, and its bars (standing on `on`, a footing's params).
function barsIn( kind, params, on = null ) {

	const p = NORMALISE[ kind ]( params );
	const footing = on && { params: D.normaliseFooting( on ), shape: D.pourShape( D.FOOTING, D.normaliseFooting( on ) ) };
	return { p, shape: D.pourShape( kind, p ), plan: B.pourRebar( kind, p, D.pourShape( kind, p ), null, { on: footing } ) };

}

// The marks with bars where `text` says (its start), each with only those bars counted.
const where = ( plan, text ) => plan.bars.map( bar => ( { ...bar, count: Object.entries( bar.wheres ).filter( ( [ w ] ) => w.startsWith( text ) ).reduce( ( sum, [ , n ] ) => sum + n, 0 ) } ) ).filter( bar => bar.count > 0 );
const counted = bars => bars.reduce( ( sum, bar ) => sum + bar.count, 0 );

test( 'a strip footing: bars along, laps at stock length, corner bars at a bend', () => {

	// 20 m straight, 2 × 15M: each line 20 − 2 × 0.075 = 19.85 m, in two bars lapped 0.6: a 12 m
	// stock length and 19.85 − 11.4 = 8.45 m; the second line's laps staggered (its short bar first).
	const { plan } = barsIn( D.FOOTING, { points: [ [ 0, 0 ], [ 0, 20 ] ] } );
	assert.equal( counted( where( plan, 'bottom, along' ) ), 4 );
	assert.deepEqual( plan.bars.map( bar => [ bar.size, bar.length, bar.count ] ), [ [ '15M', 12, 2 ], [ '15M', 8.45, 2 ] ] );
	const firsts = plan.bars.flatMap( bar => bar.runs ).filter( run => near( run[ 0 ][ 2 ], - 0.075, 1e-6 ) );
	assert.equal( firsts.length, 2 );
	assert.notEqual( Math.abs( firsts[ 0 ][ 1 ][ 2 ] - firsts[ 1 ][ 1 ][ 2 ] ) < 1e-6, true, 'the two lines\' laps are staggered' );
	assert.equal( plan.laps[ '15M' ], 0.6 );
	// The bars on concrete blocks every metre along each line; 75 mm cover all round.
	assert.equal( plan.chairs.length, 2 * 20 );
	assert.deepEqual( plan.covers, { bottom: 75, sides: 75, top: 75 } );
	// An L, 10 + 10: a corner bar for each line, an L 0.6 + 0.6.
	const l = barsIn( D.FOOTING, { points: [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ] ] } ).plan;
	const corners = l.bars.filter( bar => bar.shape === 'L' );
	assert.equal( counted( corners ), 2 );
	assert.deepEqual( corners[ 0 ].legs, { A: 0.6, B: 0.6 } );
	assert.equal( corners[ 0 ].length, 1.2 );
	// Cross bars 10M at 0.3, under the bars along: the width less the covers, 0.45 m; (20 − 0.15 − 0.0113)
	// / 0.3 → 67 spaces, 68 bars.
	const crossed = barsIn( D.FOOTING, { points: [ [ 0, 0 ], [ 0, 20 ] ], crossAt: 0.3 } ).plan;
	const cross = where( crossed, 'bottom, across' );
	assert.equal( counted( cross ), 68 );
	assert.equal( cross[ 0 ].length, 0.45 );
	const along = where( crossed, 'bottom, along' )[ 0 ].runs[ 0 ][ 0 ][ 1 ];
	assert.ok( near( along, 0.075 + 0.0113 + 0.008, 1e-6 ), 'the bars along sit on the cross bars' );
	// Top bars, and a loop's bars lap where they close: corner bars at all four corners.
	assert.equal( counted( where( barsIn( D.FOOTING, { points: [ [ 0, 0 ], [ 0, 20 ] ], topCount: 2 } ).plan, 'top, along' ) ), 4 );
	const loop = barsIn( D.FOOTING, { points: [ [ 0, 0 ], [ 8, 0 ], [ 8, 8 ], [ 0, 8 ], [ 0, 0 ] ] } ).plan;
	assert.equal( counted( loop.bars.filter( bar => bar.shape === 'L' ) ), 8 );

} );

test( 'a pad: the mat each way inside the cover', () => {

	// 1.5 m square, 15M at 0.3: ( 1.5 − 2 × 0.075 − 0.016 ) / 0.3 → 5 spaces, 6 bars each way, each
	// 1.5 − 2 × 0.075 = 1.35 m.
	const { plan } = barsIn( D.FOOTING, { shape: 'pad', width: 1.5, length: 1.5 } );
	assert.equal( plan.bars.length, 1 );
	assert.equal( plan.bars[ 0 ].count, 12 );
	assert.equal( plan.bars[ 0 ].length, 1.35 );
	// The long way below: a 2.4 × 1.2 pad's bars along u (across) are the lower layer.
	const long = barsIn( D.FOOTING, { shape: 'pad', width: 2.4, length: 1.2 } ).plan;
	const [ low, high ] = [ where( long, 'bottom mat, across' )[ 0 ], where( long, 'bottom mat, along' )[ 0 ] ];
	assert.ok( low.runs[ 0 ][ 0 ][ 1 ] < high.runs[ 0 ][ 0 ][ 1 ] );
	assert.equal( low.length, 2.25 );
	// 12 kg: 12 × 1.35 × 1.570 = 25.43 kg.
	assert.ok( near( plan.total, 25.4, 0.05 ), String( plan.total ) );
	// A top mat as well.
	assert.equal( counted( where( barsIn( D.FOOTING, { shape: 'pad', width: 1.5, length: 1.5, topMatAt: 0.3 } ).plan, 'top mat' ) ), 12 );

} );

test( 'a wall: curtains, verticals and horizontals, dowels into its footing', () => {

	// 10 m × 2.4 × 0.2 (one curtain at 200 mm), 15M at 0.4, F-2's 40 mm cover: ceil( ( 10 − 2 × 0.04 −
	// 0.016 ) / 0.4 ) + 1 = 26 verticals; ( 2.4 − 2 × 0.04 − 0.016 ) / 0.4 → 6 spaces, 7 horizontals,
	// each 10 m line in one bar of 10 − 2 × 0.04 = 9.92 m.
	const points = [ [ 0, 0 ], [ 10, 0 ] ];
	const { plan } = barsIn( D.WALL, { points } );
	assert.equal( B.curtainsOf( D.normaliseWall( { points } ) ), 1 );
	assert.equal( counted( where( plan, 'verticals' ) ), 26 );
	assert.equal( counted( where( plan, 'horizontals' ) ), 7 );
	assert.equal( where( plan, 'horizontals' )[ 0 ].length, 9.92 );
	assert.deepEqual( plan.covers, { bottom: 75, sides: 40, top: 40 } );
	// Two curtains at 250 mm: twice the bars, hairpins at its two free ends (one a row).
	const two = barsIn( D.WALL, { points, thickness: 0.25 } ).plan;
	assert.equal( counted( where( two, 'verticals' ) ), 52 );
	assert.equal( counted( where( two, 'horizontals' ) ), 14 );
	assert.equal( counted( where( two, 'hairpins' ) ), 14 );
	// On a 300 mm footing: 26 L dowels, hooked on its bars, standing 0.6 m (the class B lap) up.
	const on = barsIn( D.WALL, { points, levelBy: 'footing', on: 'f1' }, { points: [ [ - 0.5, 0 ], [ 10.5, 0 ] ] } ).plan;
	const dowels = where( on, 'dowels' );
	assert.equal( counted( dowels ), 26 );
	assert.equal( dowels[ 0 ].shape, 'L' );
	const run = dowels[ 0 ].runs[ 0 ];
	assert.ok( near( run[ 0 ][ 1 ], 0.6, 1e-6 ), 'a lap above the footing' );
	// Its foot on the footing's bars: 0.3 − 0.075 − 0.016 − 0.008 = 0.201 m down.
	assert.ok( near( run[ 1 ][ 1 ], - 0.201, 1e-6 ) && near( run[ 2 ][ 1 ], - 0.201, 1e-6 ) );
	// The verticals start on the footing, and horizontals' laps are top bars' (800 mm).
	assert.ok( near( where( on, 'verticals' )[ 0 ].runs[ 0 ][ 0 ][ 1 ], 0, 1e-6 ) );
	assert.equal( on.topLaps[ '15M' ], 0.8 );
	// No dowels when they're turned off.
	assert.equal( where( barsIn( D.WALL, { points, levelBy: 'footing', on: 'f1', dowels: false }, { points: [ [ - 0.5, 0 ], [ 10.5, 0 ] ] } ).plan, 'dowels' ).length, 0 );
	// An L wall: corner bars at the bend, one a row.
	assert.equal( counted( barsIn( D.WALL, { points: [ [ 0, 0 ], [ 6, 0 ], [ 6, 6 ] ] } ).plan.bars.filter( bar => bar.shape === 'L' ) ), 7 );

} );

test( 'a slab: mats clipped to the outline', () => {

	// 10 × 10, 15M at 0.3: ( 10 − 2 × 0.02 − 0.016 ) / 0.3 → 34 spaces, 35 bars each way, each 10 − 2 ×
	// 0.02 = 9.96 m (N's 20 mm cover).
	const square = [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 0, 10 ] ];
	const { plan } = barsIn( D.SLAB, { points: square } );
	assert.equal( counted( where( plan, 'bottom mat, along u' ) ), 35 );
	assert.equal( counted( where( plan, 'bottom mat, along v' ) ), 35 );
	assert.equal( plan.bars[ 0 ].length, 9.96 );
	// Chairs every metre both ways: 100.
	assert.equal( plan.chairs.length, 100 );
	// An L-shaped slab: the bars across the notch split, each part out to the cover.
	const l = barsIn( D.SLAB, { points: [ [ 0, 0 ], [ 12, 0 ], [ 12, 6 ], [ 6, 6 ], [ 6, 12 ], [ 0, 12 ] ] } ).plan;
	const runs = l.bars.flatMap( bar => bar.runs );
	// Every bar's ends inside the L.
	for ( const run of runs ) for ( const [ x, , z ] of run ) assert.ok( insidePolygon( [ [ 0, 0 ], [ 12, 0 ], [ 12, 6 ], [ 6, 6 ], [ 6, 12 ], [ 0, 12 ] ], x, - z ), `${ x } ${ - z }` );
	// Bars along u above v = 6 stop at the notch: 6 − 2 × 0.02 = 5.96 m.
	assert.ok( l.bars.some( bar => bar.length === 5.96 ) && l.bars.some( bar => bar.length === 11.96 ) );
	// A top mat, on high chairs.
	const top = barsIn( D.SLAB, { points: square, topAt: 0.3 } ).plan;
	assert.equal( counted( where( top, 'top mat' ) ), 70 );
	assert.equal( top.chairs.length, 200 );
	// Top bars lap longer (× 1.3) only over more than 300 mm of fresh concrete (A23.3 12.2.4, ACI 318
	// 25.4.2.5): not in a 200 mm slab, whose top mat laps as the bottom's; in a 500 mm one it does.
	assert.deepEqual( top.topLaps, {} );
	assert.ok( near( top.laps[ '15M' ], R.lapLength( '15M', { code: 'csa', fc: 30 } ), 1e-6 ) );
	const thick = barsIn( D.SLAB, { points: square, thickness: 0.5, topAt: 0.3 } ).plan;
	assert.ok( near( thick.topLaps[ '15M' ], R.lapLength( '15M', { code: 'csa', fc: 30, top: true } ), 1e-6 ) );
	// A strip footing's top bars likewise: 300 mm deep, no; 600 mm, 0.6 − 0.075 − 0.016 over 0.3, yes.
	const strip = ( depth ) => barsIn( D.FOOTING, { points: [ [ 0, 0 ], [ 0, 5 ] ], depth, topCount: 2 } ).plan;
	assert.deepEqual( strip( 0.3 ).topLaps, {} );
	assert.ok( near( strip( 0.6 ).topLaps[ '15M' ], R.lapLength( '15M', { code: 'csa', fc: 25, top: true } ), 1e-6 ) );
	// Longer than stock: lapped (20 m: 12 + 8.56 m, 0.6 lap).
	const long = barsIn( D.SLAB, { points: [ [ 0, 0 ], [ 20, 0 ], [ 20, 4 ], [ 0, 4 ] ] } ).plan;
	assert.ok( where( long, 'bottom mat, along u' ).some( bar => bar.length === 12 ) );

} );

test( 'a column: cage, ties at the code\'s spacing, crossties', () => {

	// 0.4 square, 8-25M, 10M ties: the most spacing min( 16 × 25.2, 48 × 11.3, 400 ) = 400 mm → ties at
	// 0.4, the first at 0.2: 8 ties in 3 m (0.2 to 2.6 m every 0.4, and one 0.2 under the top).
	const { p, plan } = barsIn( D.COLUMN, {} );
	assert.ok( near( B.tieSpacingMost( p ), 0.4, 1e-9 ) );
	const ties = where( plan, 'ties' );
	assert.equal( counted( ties ), 8 );
	assert.deepEqual( ties[ 0 ].runs.map( run => Math.round( run[ 0 ][ 1 ] * 1000 ) ), [ 200, 600, 1000, 1400, 1800, 2200, 2600, 2800 ] );
	// The tie's legs out to out: 0.4 − 2 × 0.030 = 0.34 m each way; its length 4 × 0.34 + 2 × 0.075.
	assert.deepEqual( ties[ 0 ].legs, { A: 0.34, B: 0.34 } );
	assert.ok( near( ties[ 0 ].length, 1.51, 1e-9 ) );
	// No crossties: each face's middle bar is 121 mm clear of its corner bars (the bars' centres 0.4 −
	// 2 × ( 0.030 + 0.0113 + 0.0126 ) = 0.292 apart corner to corner).
	assert.equal( where( plan, 'crossties' ).length, 0 );
	assert.equal( counted( where( plan, 'verticals' ) ), 8 );
	// The verticals run a compression lap (0.75 m) above the top for the next lift.
	assert.ok( near( where( plan, 'verticals' )[ 0 ].runs[ 0 ][ 1 ][ 1 ], 3.75, 1e-6 ) );
	assert.equal( plan.compression[ '25M' ], 0.75 );
	// 12-25M in a 0.6 m square: two bars side by side between the corners, the second held by a
	// crosstie: one each way at each tie.
	const big = barsIn( D.COLUMN, { width: 0.6, barCount: 12 } ).plan;
	assert.equal( counted( where( big, 'crossties' ) ), 2 * counted( where( big, 'ties' ) ) );
	// Round: hoops, or a spiral (10M at 85 mm: 75 mm clear and the bar, to 5 mm under).
	const hoops = barsIn( D.COLUMN, { section: 'round', width: 0.6 } ).plan;
	assert.ok( where( hoops, 'hoops' )[ 0 ].shape === 'hoop' && counted( where( hoops, 'verticals' ) ) === 8 );
	const spiral = barsIn( D.COLUMN, { section: 'round', width: 0.6, tieType: 'spiral' } ).plan;
	assert.ok( where( spiral, 'spiral' )[ 0 ].legs.pitch === 0.085 );
	// On a pad: an L dowel by each vertical, hooked on its mat, a compression lap above its top.
	const on = barsIn( D.COLUMN, { levelBy: 'footing', on: 'f1' }, { shape: 'pad', width: 1.8, length: 1.8, depth: 0.6 } ).plan;
	const dowels = where( on, 'dowels' );
	assert.equal( counted( dowels ), 8 );
	assert.ok( near( dowels[ 0 ].runs[ 0 ][ 0 ][ 1 ], 0.75, 1e-6 ) );

} );

// How far a point [ u, v, y ] is inside a pour: the least of its distances to the faces (its outline's
// edges, its bottom and its top); negative outside.
function inside( shape, [ u, v, y ] ) {

	const rings = shape.outline;
	const [ outer, ...holes ] = [ ...rings ].sort( ( a, b ) => Math.abs( area( b ) ) - Math.abs( area( a ) ) );
	const plan = Math.min( ...rings.map( ring => nearestOnPolygon( ring, u, v )[ 2 ] ) );
	const within = insidePolygon( outer, u, v ) && ! holes.some( hole => insidePolygon( hole, u, v ) );
	return Math.min( within ? plan : - plan, y, shape.height - y );

}

const area = ring => ring.reduce( ( sum, [ x, y ], i ) => sum + x * ring[ ( i + 1 ) % ring.length ][ 1 ] - ring[ ( i + 1 ) % ring.length ][ 0 ] * y, 0 ) / 2;

test( 'every bar is inside the concrete with its cover', () => {

	const cases = [
		[ D.FOOTING, { points: [ [ 0, 0 ], [ 0, 20 ] ], crossAt: 0.3, topCount: 2 } ],
		[ D.FOOTING, { points: [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ] ], longCount: 3, crossAt: 0.4 } ],
		[ D.FOOTING, { points: [ [ 0, 0 ], [ 8, 0 ], [ 8, 8 ], [ 0, 8 ], [ 0, 0 ] ] } ],
		[ D.FOOTING, { shape: 'pad', width: 2.4, length: 1.8, depth: 0.5, topMatAt: 0.3 } ],
		[ D.WALL, { points: [ [ 0, 0 ], [ 10, 0 ] ] } ],
		[ D.WALL, { points: [ [ 0, 0 ], [ 10, 0 ], [ 10, 6 ] ], thickness: 0.3 } ],
		[ D.WALL, { points: [ [ 0, 0 ], [ 10, 0 ], [ 10, 10 ], [ 0, 10 ], [ 0, 0 ] ], thickness: 0.25, exposure: 'C-1' } ],
		[ D.SLAB, { points: [ [ 0, 0 ], [ 12, 0 ], [ 12, 6 ], [ 6, 6 ], [ 6, 12 ], [ 0, 12 ] ], topAt: 0.25 } ],
		[ D.SLAB, { points: [ [ 0, 0 ], [ 9, 1 ], [ 7, 8 ] ], botAt: 0.2 } ],
		[ D.SLAB, { points: [ [ 0, 0 ], [ 6, 0 ], [ 6, 6 ], [ 0, 6 ] ], support: 'on-grade' } ],
		[ D.COLUMN, { lapAbove: false } ],
		[ D.COLUMN, { section: 'rect', width: 0.4, length: 0.9, barCount: 14, lapAbove: false } ],
		[ D.COLUMN, { section: 'round', width: 0.6, lapAbove: false } ],
		[ D.COLUMN, { section: 'round', width: 0.6, tieType: 'spiral', lapAbove: false } ],
	];
	for ( const [ kind, params ] of cases ) {

		const { p, shape, plan } = barsIn( kind, params );
		assert.ok( plan.bars.length, `${ kind } has bars` );
		const covers = plan.covers;
		const least = Math.min( covers.bottom, covers.sides, covers.top ) / 1000;
		for ( const bar of plan.bars ) {

			const radius = R.barOf( bar.size ).db / 2;
			for ( const run of bar.runs ) {

				// Every point at least the cover from every face (a bar's cut end is its centre's), and
				// every segment's middle the cover and half the bar (to the 0.1 mm the runs are given in).
				for ( const [ x, y, z ] of run ) assert.ok( inside( shape, [ x, - z, y ] ) >= least - 1e-4, `${ kind } ${ bar.where } ${ x } ${ y } ${ z }: ${ inside( shape, [ x, - z, y ] ) }` );
				for ( let k = 1; k < run.length; k ++ ) {

					const mid = [ ( run[ k ][ 0 ] + run[ k - 1 ][ 0 ] ) / 2, ( run[ k ][ 1 ] + run[ k - 1 ][ 1 ] ) / 2, ( run[ k ][ 2 ] + run[ k - 1 ][ 2 ] ) / 2 ];
					const length = Math.hypot( run[ k ][ 0 ] - run[ k - 1 ][ 0 ], run[ k ][ 1 ] - run[ k - 1 ][ 1 ], run[ k ][ 2 ] - run[ k - 1 ][ 2 ] );
					if ( length > 0.2 ) assert.ok( inside( shape, [ mid[ 0 ], - mid[ 2 ], mid[ 1 ] ] ) >= least + radius - 1e-4, `${ kind } ${ p.label } ${ bar.where } mid ${ mid }` );

				}

			}

		}

	}

} );

test( 'the saved pours with no bar keys keep their defaults, and switching the code converts sizes', () => {

	// Absent, the bars are the defaults; in the other code's system, soft-converted.
	const w = D.normaliseWall( { points: [ [ 0, 0 ], [ 5, 0 ] ] } );
	assert.equal( w.vertSize, '15M' );
	const aci = D.normaliseWall( { points: [ [ 0, 0 ], [ 5, 0 ] ], code: 'aci', vertSize: '20M', horizSize: '15M' } );
	assert.deepEqual( [ aci.vertSize, aci.horizSize ], [ '#6', '#5' ] );
	// #5, ACI's default, isn't saved; #6 is.
	assert.deepEqual( D.saveWall( aci ), { code: 'aci', points: [ [ 0, 0 ], [ 5, 0 ] ], vertSize: '#6' } );
	// And back.
	assert.equal( D.normaliseWall( { ...aci, code: 'csa' } ).vertSize, '20M' );
	assert.equal( D.normaliseColumn( { code: 'aci' } ).barSize, '#8' );
	// Spacings: 0 is none; else clamped to 50 mm to 1 m.
	assert.equal( D.normaliseSlab( { topAt: 0 } ).topAt, 0 );
	assert.equal( D.normaliseSlab( { botAt: 0.01 } ).botAt, 0.05 );
	assert.equal( D.normaliseSlab( { botAt: 'x' } ).botAt, 0.3 );

} );

// --- the bar list ------------------------------------------------------------------------------------

test( 'the bar list: marks, counts, lengths and mass by size', () => {

	// The 10 m wall on its 300 mm footing: W1-1 15M × 26 verticals, W1-2 15M × 7 horizontals, W1-3
	// 15M × 26 dowels (L).
	const { plan } = barsIn( D.WALL, { label: 'W1', points: [ [ 0, 0 ], [ 10, 0 ] ], levelBy: 'footing', on: 'f1' }, { points: [ [ - 0.5, 0 ], [ 10.5, 0 ] ] } );
	const rows = B.barList( plan );
	assert.deepEqual( rows.map( row => [ row.mark, row.size, row.count, row.shape ] ), [ [ 'W1-1', '15M', 26, 'straight' ], [ 'W1-2', '15M', 7, 'straight' ], [ 'W1-3', '15M', 26, 'L' ] ] );
	// Mass: each count × length × 1.570 kg/m, summed: 26 × 2.36 + 7 × 9.92 + 26 × 1.065 = 158.49 m,
	// 248.8 kg (549 lb).
	const metres = 26 * 2.36 + 7 * 9.92 + 26 * 1.065;
	assert.ok( near( rows[ 0 ].mass, 26 * 2.36 * 1.570, 0.05 ) );
	const totals = B.barTotals( rows );
	assert.ok( near( totals.bySize[ '15M' ].metres, metres, 0.005 ) );
	assert.ok( near( totals.kg, metres * 1.570, 0.05 ), String( totals.kg ) );
	assert.equal( totals.lb, Math.round( totals.kg / 0.45359237 ) );
	assert.equal( totals.kg, plan.total );
	// Re-marked with another label.
	assert.equal( B.barList( plan, 'Core A' )[ 2 ].mark, 'Core A-3' );

} );

test( 'the bar list: a column\'s verticals, ties and crossties, largest first', () => {

	const { plan } = barsIn( D.COLUMN, { label: 'C1', width: 0.6, barCount: 12 } );
	const rows = B.barList( plan );
	assert.deepEqual( rows.map( row => [ row.mark, row.size, row.shape ] ), [ [ 'C1-1', '25M', 'straight' ], [ 'C1-2', '10M', 'tie' ], [ 'C1-3', '10M', 'crosstie' ] ] );
	// The tie's legs out to out, 0.6 − 2 × 0.030 = 0.54 m each way, and two 135° hooks (75 mm each) in
	// its length: 4 × 0.54 + 2 × 0.075 = 2.31 m.
	assert.deepEqual( rows[ 1 ].legs, { A: 0.54, B: 0.54 } );
	assert.equal( rows[ 1 ].length, 2.31 );
	// A crosstie: across, a 135° hook (75 mm) and a 90° tie hook (6 × 11.3 = 67.8, at least 75 mm):
	// 0.54 + 0.075 + 0.075.
	assert.ok( near( rows[ 2 ].length, 0.69, 0.0005 ) );
	assert.equal( rows[ 2 ].legs.C, 0.075 );
	// Sorted by size, largest first, whatever order they're marked in.
	const mixed = B.barList( { code: 'csa', bars: [ { mark: 'X-1', size: '10M', shape: 'straight', legs: { A: 1 }, length: 1, count: 1, where: 'a' }, { mark: 'X-2', size: '20M', shape: 'straight', legs: { A: 1 }, length: 1, count: 1, where: 'b' } ] } );
	assert.deepEqual( mixed.map( row => row.mark ), [ 'X-2', 'X-1' ] );

} );

test( 'the bar list as CSV, and lengths in feet and inches', () => {

	// 9.85 m = 387.8 in = 32 ft 3.8 in, to the inch 32'-4".
	assert.equal( B.feetInches( 9.85 ), '32\'-4"' );
	assert.equal( B.feetInches( 3.6576 ), '12\'-0"' );
	assert.equal( B.lengthText( 9.85, 'csa' ), '9.85 m (32\'-4")' );
	assert.equal( B.lengthText( 9.85, 'aci' ), '32\'-4" (9.85 m)' );
	const { plan } = barsIn( D.WALL, { label: 'W1', points: [ [ 0, 0 ], [ 10, 0 ] ] } );
	const csv = B.barListCsv( B.barList( plan ) ).split( '\n' );
	// No Code column while every shape code is blank.
	assert.equal( csv[ 0 ], 'Mark,Size,Count,Length (m),Length (ft-in),Shape,A,B,C,D,Mass (kg),Where' );
	// 26 × 2.285 m (from 75 mm up, cast on the ground, to 40 under the top) × 1.570 = 93.3 kg; the
	// feet and inches quoted, for their inch mark.
	assert.equal( csv[ 1 ], 'W1-1,15M,26,2.285,"7\'-6""",straight,2.285,,,,93.3,"verticals, middle"' );
	assert.equal( csv.at( - 2 ), `Total,all,,,,,,,,,${ plan.total.toFixed( 1 ) },${ Math.round( plan.total / 0.45359237 ) } lb` );
	// A row with a code brings the column back.
	const coded = B.barListCsv( [ { ...B.barList( plan )[ 0 ], code: 'X' } ] ).split( '\n' );
	assert.equal( coded[ 0 ], 'Mark,Size,Count,Length (m),Length (ft-in),Shape,Code,A,B,C,D,Mass (kg),Where' );
	assert.equal( coded[ 1 ], 'W1-1,15M,26,2.285,"7\'-6""",straight,X,2.285,,,,93.3,"verticals, middle"' );

} );

test( 'the project\'s bar list: every pour\'s rows, totals by size', () => {

	const footing = barsIn( D.FOOTING, { label: 'F1', points: [ [ 0, 0 ], [ 0, 20 ] ] } ).plan;
	const wall = barsIn( D.WALL, { label: 'W1', points: [ [ 0, 0 ], [ 10, 0 ] ] } ).plan;
	const all = B.projectBarList( [ { label: 'F1', plan: footing }, { label: 'W1', plan: wall } ] );
	assert.equal( all.rows.length, footing.bars.length + wall.bars.length );
	assert.ok( near( all.totals.bySize[ '15M' ].kg, footing.mass[ '15M' ] + wall.mass[ '15M' ], 0.1 ) );
	assert.ok( all.rows.some( row => row.mark === 'W1-1' ) );
	// Two pours with the same label (two unlabelled walls, both W): a letter each, no mark twice.
	const twice = B.projectBarList( [ { label: 'W', plan: wall }, { label: 'F1', plan: footing }, { label: 'W', plan: wall } ] );
	const marks = twice.rows.map( row => row.mark );
	assert.equal( new Set( marks ).size, marks.length );
	assert.ok( marks.includes( 'Wa-1' ) && marks.includes( 'Wb-1' ) && marks.includes( 'F1-1' ) );

} );

// --- the checks --------------------------------------------------------------------------------------

const ids = plan => plan.flags.map( flag => flag.id );
const flag = ( plan, id ) => plan.flags.find( f => f.id === id );

test( 'checks: dowels hooked into a footing, and developed in a pad', () => {

	// A 300 mm strip with 15M bars along it, a wall on it with 15M dowels: 300 − 75 − 16 = 209 mm
	// under the 224 mm a confined 15M hook needs at 25 MPa → dowel-hook, deepen it to 325 (224 + 75 +
	// 16 = 315, up to 25 mm), or 10M dowels; with 10M dowels (158 mm), none.
	const footing = { points: [ [ - 0.5, 0 ], [ 10.5, 0 ] ] };
	const points = [ [ 0, 0 ], [ 10, 0 ] ];
	const hooked = barsIn( D.WALL, { points, levelBy: 'footing', on: 'f1' }, footing ).plan;
	const dowel = flag( hooked, 'dowel-hook' );
	assert.ok( dowel && dowel.level === 'warn' && /224 mm/.test( dowel.text ) && /209/.test( dowel.text ) && /325 mm/.test( dowel.text ) && /10M dowels/.test( dowel.text ) && /A23\.3/.test( dowel.source ), JSON.stringify( dowel ) );
	assert.ok( ! ids( barsIn( D.WALL, { points, levelBy: 'footing', on: 'f1', vertSize: '10M' }, footing ).plan ).includes( 'dowel-hook' ) );
	// A 25M column on a 400 mm pad with a 15M mat both ways: 400 − 75 − 32 = 293 mm under 484 →
	// dowel-compression; on a 600 mm pad (493), none.
	const pad = { shape: 'pad', width: 1.8, length: 1.8 };
	assert.ok( ids( barsIn( D.COLUMN, { levelBy: 'footing', on: 'f1' }, { ...pad, depth: 0.4 } ).plan ).includes( 'dowel-compression' ) );
	assert.ok( ! ids( barsIn( D.COLUMN, { levelBy: 'footing', on: 'f1' }, { ...pad, depth: 0.6 } ).plan ).includes( 'dowel-compression' ) );

} );

test( 'checks: an ACI pour\'s checks give sizes in inches and feet, and # bars', () => {

	// The same wall and strip by ACI (#5 bars): the hook needs 0.7 × 0.02 × 60,000 × 0.625 / √3626 =
	// 8.72 in, and the 300 mm footing (11-3/4 in) gives 11.81 − 3 − 0.625 = 8.19 in → deepen it to 8.72 + 3 + 0.625 =
	// 12.35, up to the inch: 13 in.
	const footing = { points: [ [ - 0.5, 0 ], [ 10.5, 0 ] ], code: 'aci' };
	const hooked = barsIn( D.WALL, { points: [ [ 0, 0 ], [ 10, 0 ] ], levelBy: 'footing', on: 'f1', code: 'aci' }, footing ).plan;
	const dowel = flag( hooked, 'dowel-hook' );
	assert.match( dowel.text, /^The dowels' hooks need 8-3\/4 in in the footing and it gives 8-1\/8 in \(its 11-3\/4 in less its cover and bottom bars\): deepen it to 13 in, or #4 dowels\.$/ );
	// No millimetres in any check of an ACI pour, and the # sizes named.
	const slab = barsIn( D.SLAB, { points: [ [ 0, 0 ], [ 6, 0 ], [ 6, 6 ], [ 0, 6 ] ], code: 'aci', botSize: '#3', botAt: 0.5 } ).plan;
	const low = flag( slab, 'steel-low' );
	assert.match( low.text, /each way: 0\.07 in²\/ft, .* \(0\.17 in²\/ft\)/ );
	const wall = barsIn( D.WALL, { points: [ [ 0, 0 ], [ 5, 0 ] ], thickness: 0.3, curtains: 1, code: 'aci', vertAt: 0.6 } ).plan;
	assert.match( flag( wall, 'curtains' ).text, /^One curtain of bars in a 11-3\/4 in wall: over 10 in a wall wants/ );
	assert.match( flag( wall, 'spacing-wide' ).text, /verticals at 23-5\/8 in \(18 in the most\)/ );
	for ( const plan of [ hooked, slab, wall ] ) for ( const f of plan.flags ) assert.ok( ! /\bmm\b/.test( f.text ), f.text );
	// The column's pad check, and a CSA pour's still in mm.
	const column = barsIn( D.COLUMN, { levelBy: 'footing', on: 'f1', code: 'aci' }, { shape: 'pad', width: 1.8, length: 1.8, depth: 0.4, code: 'aci' } ).plan;
	assert.match( flag( column, 'dowel-compression' ).text, /^The dowels need [\d-/]+ in in the pad .*: deepen it to (\d+ in|\d+'-\d+"), or smaller bars\.$/ );
	assert.equal( R.sizeText( 0.625, 'csa' ), '625 mm' );
	assert.deepEqual( [ 0.019, 0.0381, 0.3, 0.9144, 1.27 ].map( m => R.sizeText( m, 'aci' ) ), [ '3/4 in', '1-1/2 in', '11-3/4 in', '3\'-0"', '4\'-2"' ] );

} );

test( 'checks: curtains, spacing and the least steel', () => {

	const points = [ [ 0, 0 ], [ 10, 0 ] ];
	// A 250 mm wall with one curtain: warn; by its thickness it'd have two.
	assert.ok( ids( barsIn( D.WALL, { points, thickness: 0.25, curtains: 1 } ).plan ).includes( 'curtains' ) );
	assert.ok( ! ids( barsIn( D.WALL, { points, thickness: 0.25 } ).plan ).includes( 'curtains' ) );
	// 15M in a 200 mm wall: the most is the lesser of 3 × 200 and 500, so 0.5 passes and 0.55 is wide.
	assert.ok( ! ids( barsIn( D.WALL, { points, vertAt: 0.5 } ).plan ).includes( 'spacing-wide' ) );
	assert.ok( ids( barsIn( D.WALL, { points, vertAt: 0.55 } ).plan ).includes( 'spacing-wide' ) );
	// A 200 mm slab with 10M at 0.5: 200 mm²/m, under 0.002 × 200 × 1000 = 400 → steel-low (warn).
	const square = [ [ 0, 0 ], [ 6, 0 ], [ 6, 6 ], [ 0, 6 ] ];
	const thin = flag( barsIn( D.SLAB, { points: square, botSize: '10M', botAt: 0.5 } ).plan, 'steel-low' );
	assert.ok( thin && thin.level === 'warn' && /200 mm²\/m/.test( thin.text ) && /400 mm²\/m/.test( thin.text ), JSON.stringify( thin ) );
	assert.ok( ! ids( barsIn( D.SLAB, { points: square } ).plan ).includes( 'steel-low' ) );
	// A 0.4 m square column with 4-15M: 800 / 160,000 = 0.5 % → steel-low, a stop; 8-25M, 2.5 %, none.
	const light = flag( barsIn( D.COLUMN, { barCount: 4, barSize: '15M' } ).plan, 'steel-low' );
	assert.ok( light && light.level === 'stop' && /0\.5 %/.test( light.text ), JSON.stringify( light ) );
	assert.deepEqual( ids( barsIn( D.COLUMN, {} ).plan ).filter( id => id.startsWith( 'steel' ) ), [] );
	// Over 4 % lapped: a note; over 8 %: a stop.
	assert.equal( flag( barsIn( D.COLUMN, { barCount: 8, barSize: '35M' } ).plan, 'steel-high' )?.level, 'note' );
	assert.equal( flag( barsIn( D.COLUMN, { barCount: 16, barSize: '35M' } ).plan, 'steel-high' )?.level, 'stop' );
	// Cover set to 25 mm in an F-2 wall: under its 40 → cover-low.
	assert.ok( ids( barsIn( D.WALL, { points, cover: 25 } ).plan ).includes( 'cover-low' ) );
	assert.ok( ! ids( barsIn( D.WALL, { points, cover: 50 } ).plan ).includes( 'cover-low' ) );
	// 25M verticals 50 mm apart: 24.8 mm clear, under 1.4 × 25.2 = 35.3 → spacing-tight.
	assert.ok( ids( barsIn( D.WALL, { points, thickness: 0.3, vertSize: '25M', vertAt: 0.05 } ).plan ).includes( 'spacing-tight' ) );
	// Two curtains that don't fit a 150 mm wall: a stop.
	assert.ok( ids( barsIn( D.WALL, { points, thickness: 0.15, curtains: 2, vertSize: '20M', horizSize: '20M' } ).plan ).includes( 'wall-fit' ) );

} );

test( 'checks: a column\'s bars, ties and spiral; laps round corners; no bars', () => {

	assert.equal( flag( barsIn( D.COLUMN, { barCount: 3 } ).plan, 'column-bars' )?.level, 'stop' );
	assert.ok( ids( barsIn( D.COLUMN, { section: 'round', width: 0.6, barCount: 5 } ).plan ).includes( 'column-bars' ) );
	// CSA ties at least 30 % of the largest bar (A23.3 7.6.5.1): 10M (11.3) round 35M (0.3 × 35.7 =
	// 10.7) passes; round 45M (13.1) 15M at least, round 55M (16.9) 20M.
	assert.ok( ! ids( barsIn( D.COLUMN, { width: 0.6, barSize: '35M' } ).plan ).includes( 'tie-size' ) );
	assert.match( flag( barsIn( D.COLUMN, { width: 0.8, barSize: '45M' } ).plan, 'tie-size' )?.text ?? '', /15M at least/ );
	assert.ok( ! ids( barsIn( D.COLUMN, { width: 0.8, barSize: '45M', tieSize: '15M' } ).plan ).includes( 'tie-size' ) );
	assert.match( flag( barsIn( D.COLUMN, { width: 0.9, barSize: '55M', tieSize: '15M' } ).plan, 'tie-size' )?.text ?? '', /20M at least/ );
	// ACI: #3 round #10, #4 round #11.
	assert.ok( ! ids( barsIn( D.COLUMN, { code: 'aci', width: 0.6, barSize: '#10', tieSize: '#3' } ).plan ).includes( 'tie-size' ) );
	assert.match( flag( barsIn( D.COLUMN, { code: 'aci', width: 0.6, barSize: '#11', tieSize: '#3' } ).plan, 'tie-size' )?.text ?? '', /#4 at least/ );
	assert.ok( ! ids( barsIn( D.COLUMN, {} ).plan ).includes( 'tie-size' ) );
	// Ties 0.45 apart round 25M in a 400 column: 400 the most.
	assert.ok( ids( barsIn( D.COLUMN, { tieAt: 0.45 } ).plan ).includes( 'tie-spacing' ) );
	// A spiral at a 100 mm pitch: 88.7 clear, over 75.
	assert.ok( ids( barsIn( D.COLUMN, { section: 'round', width: 0.6, tieType: 'spiral', tieAt: 0.1 } ).plan ).includes( 'spiral-pitch' ) );
	assert.ok( ! ids( barsIn( D.COLUMN, { section: 'round', width: 0.6, tieType: 'spiral' } ).plan ).includes( 'spiral-pitch' ) );
	// A wall with a 0.5 m leg, shorter than its horizontals' 800 mm top-bar lap.
	assert.ok( ids( barsIn( D.WALL, { points: [ [ 0, 0 ], [ 6, 0 ], [ 6, 0.5 ] ] } ).plan ).includes( 'lap-room' ) );
	assert.ok( ! ids( barsIn( D.WALL, { points: [ [ 0, 0 ], [ 6, 0 ], [ 6, 6 ] ] } ).plan ).includes( 'lap-room' ) );
	// No bars: a note.
	assert.deepEqual( ids( barsIn( D.FOOTING, { points: [ [ 0, 0 ], [ 0, 5 ] ], longCount: 0 } ).plan ), [ 'no-bars' ] );
	// Defaults raise nothing but the planning notes: every kind's default bars pass.
	for ( const [ kind, params ] of [ [ D.FOOTING, { points: [ [ 0, 0 ], [ 0, 5 ] ] } ], [ D.FOOTING, { shape: 'pad' } ], [ D.WALL, { points: [ [ 0, 0 ], [ 5, 0 ] ] } ], [ D.SLAB, {} ], [ D.COLUMN, {} ], [ D.COLUMN, { section: 'round', width: 0.6 } ] ] ) assert.deepEqual( ids( barsIn( kind, params ).plan ), [], `${ kind } ${ JSON.stringify( params ) }` );
	// Every flag names its source.
	for ( const plan of [ barsIn( D.COLUMN, { barCount: 3, tieAt: 0.6 } ).plan, barsIn( D.WALL, { points: [ [ 0, 0 ], [ 5, 0 ] ], cover: 10, vertAt: 0.9 } ).plan ] ) for ( const f of plan.flags ) assert.ok( f.source && f.text, f.id );

} );

test( 'a pedestal with grout on top, or anchor rods in it, laps no verticals up through its base plate', () => {

	const topOf = plan => Math.max( ...plan.bars.filter( bar => bar.where.startsWith( 'verticals' ) ).flatMap( bar => bar.runs.flatMap( run => run.map( point => point[ 1 ] ) ) ) );
	const pad = { shape: 'pad', width: 2.4, length: 2.4, depth: 0.6 };
	const column = { width: 0.6, height: 1.2, levelBy: 'footing', barSize: '20M' };
	const lapped = barsIn( D.COLUMN, column, pad );
	assert.ok( topOf( lapped.plan ) > 1.2 + 0.4, 'lapped above for the next lift, as before' );
	assert.ok( ! lapped.plan.flags.some( f => f.id === 'no-lap-above' ) );
	const grouted = barsIn( D.COLUMN, { ...column, grout: 0.025 }, pad );
	assert.ok( Math.abs( topOf( grouted.plan ) - ( 1.2 - 0.03 ) ) < 0.002, `under its top: ${ topOf( grouted.plan ) }` );
	assert.match( grouted.plan.flags.find( f => f.id === 'no-lap-above' ).text, /stop 30 mm under its top, not lapped above: grout on it/ );
	const p = D.normaliseColumn( column );
	const capped = B.pourRebar( D.COLUMN, p, D.pourShape( D.COLUMN, p ), null, { on: { params: D.normaliseFooting( pad ) }, capped: true } );
	assert.ok( topOf( capped ) < 1.2 );
	assert.match( capped.flags.find( f => f.id === 'no-lap-above' ).text, /anchor rods on it/ );
	assert.ok( capped.total < lapped.plan.total, 'less steel' );
	assert.equal( B.lapsAbove( p ), true );
	assert.equal( B.lapsAbove( { ...p, lapAbove: false } ), false );
	// Set to lap above (not left at auto), it laps even capped, warned that the bars would hit the plate.
	const set = D.normaliseColumn( { ...column, lapAbove: true } );
	const forced = B.pourRebar( D.COLUMN, set, D.pourShape( D.COLUMN, set ), null, { on: { params: D.normaliseFooting( pad ) }, capped: true } );
	assert.ok( topOf( forced ) > 1.2 + 0.4 );
	assert.match( forced.flags.find( f => f.id === 'lap-above-plate' ).text, /up through the anchor rods' base plate on its top: they'd hit the plate/ );
	assert.equal( forced.flags.find( f => f.id === 'lap-above-plate' ).level, 'warn' );
	assert.ok( ! forced.flags.some( f => f.id === 'no-lap-above' ) );
	assert.ok( ! lapped.plan.flags.some( f => f.id === 'lap-above-plate' ), 'set, with nothing on its top: no warning' );
	assert.ok( ! barsIn( D.COLUMN, { ...column, lapAbove: true }, pad ).plan.flags.some( f => f.id === 'lap-above-plate' ) );
	// Saved: auto left out, yes and no kept.
	assert.deepEqual( [ 'auto', true, false, undefined ].map( v => D.saveColumn( D.normaliseColumn( { ...column, lapAbove: v } ) ).lapAbove ), [ undefined, true, false, undefined ] );

} );
