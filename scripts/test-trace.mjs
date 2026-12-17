// npm run test:trace: tracing a scanned drawing into CAD lines (src/trace-design.js), on pictures
// drawn here in grey pixels as a scanner would see a sheet (ink 3 px wide, a little noise): a
// rectangle's four sides come out as four lines that meet at its corners; a circle as a circle at its
// centre and radius; a quarter arc as one arc (not chords) with its centre; a dashed line as one
// line; a line a degree and a half off the drawing's square squared to it; specks left out and
// lettering-sized marks kept apart; two lines crossing each one line through the crossing; and the
// trace laid out as a CAD underlay's drawing in metres (traceDrawing), which makeUnderlay keeps.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitCircle, otsu, traceDrawing, traceImage } from '../src/trace-design.js';
import { makeUnderlay } from '../src/cad-underlay-design.js';
import { arcOf } from '../src/plan-export.js';

// A white sheet w x h, and ways to draw on it in black: a stroke along a function of t (0 to 1),
// `width` px wide.
function sheet( w, h ) {

	const gray = new Uint8Array( w * h ).fill( 255 );
	const dot = ( x, y, r ) => {

		for ( let yy = Math.floor( y - r ); yy <= Math.ceil( y + r ); yy ++ ) for ( let xx = Math.floor( x - r ); xx <= Math.ceil( x + r ); xx ++ ) {

			if ( xx < 0 || yy < 0 || xx >= w || yy >= h ) continue;
			if ( Math.hypot( xx + 0.5 - x, yy + 0.5 - y ) <= r ) gray[ yy * w + xx ] = 0;

		}

	};
	const stroke = ( at, length, width = 3 ) => {

		const steps = Math.ceil( length * 2 );
		for ( let i = 0; i <= steps; i ++ ) dot( ...at( i / steps ), width / 2 );

	};
	const line = ( a, b, width ) => stroke( t => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ], Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), width );
	const arc = ( c, r, from, to, width ) => stroke( t => [ c[ 0 ] + r * Math.cos( from + ( to - from ) * t ), c[ 1 ] + r * Math.sin( from + ( to - from ) * t ) ], r * Math.abs( to - from ), width );
	return { gray, w, h, dot, line, arc };

}

const near = ( p, q, d = 2 ) => Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ) <= d;
const straight = trace => trace.lines.filter( l => l.kind === 'line' && ! l.text );
const hasLine = ( trace, a, b, d = 2.5 ) => straight( trace ).some( l => ( near( l.points[ 0 ], a, d ) && near( l.points[ 1 ], b, d ) ) || ( near( l.points[ 0 ], b, d ) && near( l.points[ 1 ], a, d ) ) );

test( 'Otsu splits ink from paper', () => {

	const gray = new Uint8Array( 1000 );
	for ( let i = 0; i < 1000; i ++ ) gray[ i ] = i < 100 ? 20 + ( i % 10 ) : 230 + ( i % 20 );
	const t = otsu( gray );
	assert.ok( t >= 29 && t < 230, `threshold ${ t }` );

} );

test( 'a circle fitted to points on it: its centre and radius', () => {

	const points = [];
	for ( let i = 0; i < 40; i ++ ) points.push( [ 50 + 20 * Math.cos( i / 40 * 2 * Math.PI ), 30 + 20 * Math.sin( i / 40 * 2 * Math.PI ) ] );
	const c = fitCircle( points );
	assert.ok( near( c.centre, [ 50, 30 ], 1e-6 ) );
	assert.ok( Math.abs( c.radius - 20 ) < 1e-6 );

} );

test( 'a rectangle: four lines meeting at its corners', () => {

	const s = sheet( 400, 300 );
	const [ a, b, c, d ] = [ [ 60, 50 ], [ 340, 50 ], [ 340, 250 ], [ 60, 250 ] ];
	s.line( a, b );
	s.line( b, c );
	s.line( c, d );
	s.line( d, a );
	const trace = traceImage( s.gray, s.w, s.h );
	assert.equal( straight( trace ).length, 4, JSON.stringify( straight( trace ).map( l => l.points ) ) );
	for ( const [ p, q ] of [ [ a, b ], [ b, c ], [ c, d ], [ d, a ] ] ) assert.ok( hasLine( trace, p, q ), `a line ${ p } to ${ q }` );
	assert.equal( trace.circles.length, 0 );

} );

test( 'a circle comes out a circle; a quarter arc one arc with its centre, not chords', () => {

	const s = sheet( 500, 400 );
	for ( let i = 0; i < 64; i ++ ) s.arc( [ 120, 150 ], 60, 0, 2 * Math.PI );
	s.arc( [ 300, 300 ], 160, - Math.PI / 2, 0 );
	const trace = traceImage( s.gray, s.w, s.h );
	const circles = trace.circles.filter( c => ! c.text );
	assert.equal( circles.length, 1 );
	assert.ok( near( circles[ 0 ].centre, [ 120, 150 ], 1 ) && Math.abs( circles[ 0 ].radius - 60 ) < 1, JSON.stringify( circles[ 0 ] ) );
	const arcs = trace.lines.filter( l => l.kind === 'arc' );
	assert.equal( arcs.length, 1, `${ arcs.length } arcs, ${ straight( trace ).length } lines` );
	assert.ok( near( arcs[ 0 ].centre, [ 300, 300 ], 2 ) && Math.abs( arcs[ 0 ].radius - 160 ) < 1.5, JSON.stringify( [ arcs[ 0 ].centre, arcs[ 0 ].radius ] ) );
	assert.equal( straight( trace ).length, 0 );
	// Its points along the curve are listed as smooth (so the snaps find its centre), and as a DXF
	// arc it goes anticlockwise (in y up) from start to end.
	assert.deepEqual( arcs[ 0 ].smooth, arcs[ 0 ].points.map( ( _, i ) => i ).slice( 1, - 1 ) );
	const dxf = arcOf( arcs[ 0 ].points.map( ( [ x, y ] ) => [ x, - y ] ) );
	assert.ok( Math.abs( dxf.radius - 160 ) < 1.5 );
	assert.ok( Math.abs( dxf.start ) < 2 || Math.abs( dxf.start - 360 ) < 2, `start ${ dxf.start }` );
	assert.ok( Math.abs( dxf.end - 90 ) < 2, `end ${ dxf.end }` );

} );

test( 'a dashed line is one line; specks are left out; lettering kept apart', () => {

	const s = sheet( 600, 300 );
	for ( let x = 40; x < 560; x += 20 ) s.line( [ x, 100 ], [ x + 14, 100 ] );
	// Specks.
	for ( let i = 0; i < 30; i ++ ) s.dot( 20 + i * 19, 200 + ( i % 3 ) * 7, 1 );
	// "Lettering": little marks with curves and corners, 8 px tall.
	for ( let i = 0; i < 6; i ++ ) {

		s.arc( [ 100 + i * 14, 260 ], 3, 0, 1.5 * Math.PI, 2 );
		s.line( [ 103 + i * 14, 256 ], [ 103 + i * 14, 264 ], 2 );

	}

	// Lettering up to 14 px (by default it's 0.55% of the picture's longer side: 33 px on a sheet
	// traced 6000 px across, about the height of a drawing's titles).
	const trace = traceImage( s.gray, s.w, s.h, { textSize: 14 } );
	const lines = straight( trace );
	assert.equal( lines.length, 1, JSON.stringify( lines.map( l => l.points ) ) );
	assert.ok( hasLine( trace, [ 40, 100 ], [ 554, 100 ], 3 ) );
	assert.ok( trace.lines.every( l => l.text || Math.max( ...l.points.map( p => p[ 1 ] ) ) < 190 ), 'only the dashed line is a line' );
	assert.ok( trace.lines.some( l => l.text ), 'lettering kept, flagged' );
	const without = traceImage( sheet( 1, 1 ).gray, 1, 1 );
	assert.equal( without.lines.length, 0 );
	const noText = traceImage( s.gray, s.w, s.h, { textSize: 14, keepText: false } );
	assert.ok( noText.lines.every( l => ! l.text ) && noText.circles.every( c => ! c.text ) );

} );

test( 'a line a degree and a half off the drawing\'s square is squared to it; crossing lines go through', () => {

	const s = sheet( 500, 500 );
	// A grid square to the sheet, and a line 1.5 degrees off horizontal crossing it.
	s.line( [ 50, 100 ], [ 450, 100 ] );
	s.line( [ 50, 400 ], [ 450, 400 ] );
	s.line( [ 100, 50 ], [ 100, 450 ] );
	s.line( [ 400, 50 ], [ 400, 450 ] );
	const tilt = Math.tan( 1.5 * Math.PI / 180 );
	s.line( [ 50, 250 ], [ 450, 250 + 400 * tilt ] );
	const trace = traceImage( s.gray, s.w, s.h );
	const lines = straight( trace );
	// Five lines, each one piece through the crossings.
	assert.equal( lines.length, 5, JSON.stringify( lines.map( l => l.points ) ) );
	for ( const l of lines ) {

		const [ a, b ] = l.points;
		const off = Math.min( Math.abs( a[ 0 ] - b[ 0 ] ), Math.abs( a[ 1 ] - b[ 1 ] ) );
		assert.ok( off < 1e-6, `square: ${ JSON.stringify( l.points ) }` );

	}

	const unsquared = straight( traceImage( s.gray, s.w, s.h, { square: false } ) );
	assert.ok( unsquared.some( l => Math.abs( l.points[ 0 ][ 1 ] - l.points[ 1 ][ 1 ] ) > 5 ), 'with square off, it keeps its tilt' );

} );

test( 'a trace as a CAD underlay\'s drawing: metres from the picture\'s middle, y north; kept by makeUnderlay', () => {

	const s = sheet( 400, 200 );
	s.line( [ 100, 50 ], [ 300, 50 ] );
	for ( let i = 0; i < 64; i ++ ) s.arc( [ 200, 130 ], 40, 0, 2 * Math.PI );
	const trace = traceImage( s.gray, s.w, s.h );
	// 0.05 m a pixel: the picture 20 m wide.
	const drawing = traceDrawing( trace, { width: 400, height: 200, metresPerPixel: 0.05 } );
	assert.deepEqual( drawing.units, { key: 'm' } );
	assert.deepEqual( drawing.extents, { min: [ - 10, - 5 ], max: [ 10, 5 ] } );
	const line = drawing.lines.find( l => l.from === 'line' );
	const xs = line.points.map( p => p[ 0 ] ).sort( ( a, b ) => a - b );
	assert.ok( Math.abs( xs[ 0 ] + 5 ) < 0.06 && Math.abs( xs[ 1 ] - 5 ) < 0.06, JSON.stringify( line.points ) );
	assert.ok( line.points.every( p => Math.abs( p[ 1 ] - 2.5 ) < 0.06 ), 'y up: 50 px from the top is 2.5 m north of the middle' );
	assert.equal( drawing.circles.length, 1 );
	assert.ok( Math.abs( drawing.circles[ 0 ].radius - 2 ) < 0.05 && near( drawing.circles[ 0 ].centre, [ 0, - 1.5 ], 0.05 ) );
	const { params, report } = makeUnderlay( drawing, { name: 'plan lines.dxf', units: 'm' } );
	assert.ok( report.fits );
	assert.equal( params.units, 'm' );
	assert.deepEqual( params.origin, [ 0, 0 ] );
	assert.deepEqual( params.layers.map( l => l.name ), [ 'Traced lines', 'Traced arcs and circles' ] );

} );
