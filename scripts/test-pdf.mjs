// npm run test:pdf: the PDF reader (src/pdf.js) in Node: a page's vector linework read from its
// content stream as a DXF's is (dxf.js's model), so a structural drawing plotted to PDF can be an
// underlay. A page by hand (lines, re, a closed polyline, a bezier, a circle of beziers, a q/Q
// transform, a clip path not drawn, text turned and invisible text), turned by /Rotate; layers from
// optional content (on and off) with a form XObject drawn twice; a DXF fixture plotted at 1:100 by
// pdf-lib (compressed streams, object streams) read back to the drawing's own coordinates; a scanned
// page, an encrypted file and not a PDF refused; LZW; scales ('1:50', 1/4" = 1'-0") and two
// reference points; and the result stored as an underlay (cad-underlay-design.js) with its
// rectangles closed.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { parseDxf } from '../src/dxf.js';
import { POINT_MM, PdfError, lzwDecode, parsePdf, pdfInMillimetres, pdfReferences, pdfScale } from '../src/pdf.js';
import { decodeLayer, makeUnderlay } from '../src/cad-underlay-design.js';
import { dxfAsPdf, encryptedPdf, handPdf, ocgPdf, rasterPdf, simplePdf, stream } from './pdf-fixtures.mjs';

const near = ( a, b, tol = 0.01 ) => Math.abs( a - b ) <= tol;
const samePoint = ( p, q, tol = 0.01 ) => near( p[ 0 ], q[ 0 ], tol ) && near( p[ 1 ], q[ 1 ], tol );
const hasLine = ( lines, points, tol = 0.01 ) => lines.some( l => l.points.length === points.length && l.points.every( ( p, i ) => samePoint( p, points[ i ], tol ) ) );

test( 'a page by hand: lines, rectangles, curves, transforms and text, by colour', async () => {

	const d = await parsePdf( simplePdf() );
	assert.equal( d.page.number, 1 );
	assert.equal( d.page.count, 1 );
	assert.deepEqual( [ d.page.width, d.page.height ], [ 612, 792 ] );
	assert.equal( d.units, null );
	// Black is the PDF layer (drawn white on the map), blue its own.
	assert.deepEqual( d.layers.map( l => l.name ), [ 'PDF', 'PDF #0000ff' ] );
	assert.equal( d.layers[ 0 ].colour, '#ffffff' );
	assert.equal( d.layers[ 1 ].colour, '#0000ff' );
	const black = d.lines.filter( l => l.layer === 'PDF' );
	assert.ok( hasLine( black, [ [ 72, 72 ], [ 144, 72 ] ] ) );
	const rect = black.find( l => samePoint( l.points[ 0 ], [ 72, 200 ] ) );
	assert.equal( rect.closed, true );
	assert.deepEqual( rect.points, [ [ 72, 200 ], [ 172, 200 ], [ 172, 250 ], [ 72, 250 ] ] );
	const tri = black.find( l => samePoint( l.points[ 0 ], [ 300, 100 ] ) );
	assert.equal( tri.closed, true );
	assert.equal( tri.points.length, 3 );
	// q 2 0 0 2 300 300 cm: (0,0)-(10,0) is (300,300)-(320,300).
	assert.ok( hasLine( black, [ [ 300, 300 ], [ 320, 300 ] ] ) );
	// The clip path isn't drawn (what's drawn inside it is).
	assert.ok( ! black.some( l => l.points.some( p => samePoint( p, [ 612, 792 ] ) ) ) );
	assert.ok( hasLine( black, [ [ 10, 10 ], [ 20, 20 ] ] ) );
	// The curve: from (100,400) to (200,500), its middle points along it (smooth), on the quarter circle.
	const curve = d.lines.find( l => l.layer === 'PDF #0000ff' );
	assert.ok( samePoint( curve.points[ 0 ], [ 100, 400 ] ) && samePoint( curve.points.at( - 1 ), [ 200, 500 ] ) );
	assert.ok( curve.points.length > 4 );
	assert.deepEqual( curve.smooth, curve.points.slice( 1, - 1 ).map( ( p, i ) => i + 1 ) );
	for ( const p of curve.points ) assert.ok( near( Math.hypot( p[ 0 ] - 200, p[ 1 ] - 400 ), 100, 0.1 ), String( p ) );
	// The circle: closed, every point smooth, and a circle too (its centre for snaps).
	const ring = black.find( l => l.closed && l.points.every( p => near( Math.hypot( p[ 0 ] - 450, p[ 1 ] - 400 ), 50, 0.1 ) ) );
	assert.ok( ring );
	assert.equal( ring.smooth.length, ring.points.length );
	assert.equal( d.circles.length, 1 );
	assert.ok( samePoint( d.circles[ 0 ].centre, [ 450, 400 ], 0.05 ) && near( d.circles[ 0 ].radius, 50, 0.05 ) );
	// Text: where it starts, its height and turn; the invisible (3 Tr) left out.
	assert.deepEqual( d.texts.map( t => t.text ), [ 'GRID A', 'UP' ] );
	const [ grid, up ] = d.texts;
	assert.ok( samePoint( grid.at, [ 100, 700 ] ) );
	assert.equal( grid.height, 12 );
	assert.equal( grid.rotation, 0 );
	assert.equal( grid.layer, 'PDF' );
	assert.equal( up.rotation, 90 );
	assert.equal( up.height, 10 );
	assert.deepEqual( d.extents.min.map( Math.round ), [ 10, 10 ] );
	assert.equal( d.version, '1.4' );

} );

test( '/Rotate turns the page as it\'s shown', async () => {

	const d = await parsePdf( simplePdf( { rotate: 90 } ) );
	assert.deepEqual( [ d.page.width, d.page.height ], [ 792, 612 ] );
	// (x, y) shown turned 90° clockwise: (y, 612 - x).
	assert.ok( hasLine( d.lines, [ [ 72, 540 ], [ 72, 468 ] ] ) );
	assert.equal( d.texts.find( t => t.text === 'GRID A' ).rotation, - 90 );

} );

test( 'optional content: a layer each, off as the file has it, forms drawn where they\'re put', async () => {

	const d = await parsePdf( ocgPdf() );
	assert.deepEqual( d.layers.map( l => [ l.name, l.on ] ), [ [ 'S-COLS', true ], [ 'S-GRID', false ], [ 'PDF', true ] ] );
	const cols = d.lines.filter( l => l.layer === 'S-COLS' );
	assert.equal( cols.length, 3 );
	assert.ok( cols.every( l => l.closed ) );
	assert.ok( hasLine( cols, [ [ 300, 300 ], [ 320, 300 ], [ 320, 320 ], [ 300, 320 ] ] ) );
	assert.ok( hasLine( cols, [ [ 500, 300 ], [ 520, 300 ], [ 520, 320 ], [ 500, 320 ] ] ) );
	assert.equal( d.lines.filter( l => l.layer === 'S-GRID' ).length, 1 );
	assert.equal( d.lines.filter( l => l.layer === 'PDF' ).length, 1 );
	assert.equal( d.counts[ 'S-COLS' ], 3 );

} );

test( 'a DXF plotted at 1:100 by pdf-lib (compressed, object streams) reads back to its own coordinates', async () => {

	const drawing = parseDxf( readFileSync( join( import.meta.dirname, 'fixtures', 'r2000-site-mm.dxf' ) ) );
	const { bytes, toPage, k } = await dxfAsPdf( drawing, { ratio: 100, metres: 0.001 } );
	const raw = Buffer.from( bytes ).toString( 'latin1' );
	assert.match( raw, /\/FlateDecode/ );
	assert.match( raw, /\/ObjStm/ );
	const d = await parsePdf( bytes );
	assert.equal( d.page.count, 2 );
	const names = [ ...new Set( drawing.lines.map( l => l.layer ) ) ];
	for ( const name of names ) assert.equal( d.lines.filter( l => l.layer === name ).length, drawing.lines.filter( l => l.layer === name ).length, name );
	// Every line's points where the DXF has them (to 0.01 pt).
	for ( const line of drawing.lines ) assert.ok( hasLine( d.lines.filter( l => l.layer === line.layer ), line.points.map( toPage ), 0.01 ), JSON.stringify( line.points.slice( 0, 2 ) ) );
	// Back in millimetres at 1:100: a point of the DXF is where it was, less where the sheet starts.
	const mm = pdfInMillimetres( d, POINT_MM * 100 );
	assert.equal( mm.units.key, 'mm' );
	const p = drawing.lines[ 0 ].points[ 0 ];
	const q = mm.lines.find( l => l.layer === drawing.lines[ 0 ].layer ).points;
	assert.ok( q.some( r => samePoint( r, toPage( p ).map( v => v * POINT_MM * 100 ), 0.5 ) ) );
	assert.ok( near( k * POINT_MM * 100, 1, 1e-9 ) );
	// Its text, as text.
	const words = drawing.texts.filter( t => /^[\x20-\x7e]+$/.test( t.text ) ).map( t => t.text );
	for ( const w of words ) assert.ok( d.texts.some( t => t.text === w ), w );
	// The second sheet has only a word on it.
	await assert.rejects( parsePdf( bytes, { page: 2 } ), /page 2 has no vector linework/ );
	await assert.rejects( parsePdf( bytes, { page: 3 } ), /page 3: it has 2 pages/ );

} );

test( 'refused: a scanned page, an encrypted file, not a PDF', async () => {

	await assert.rejects( parsePdf( rasterPdf() ), err => err instanceof PdfError && /no vector linework/.test( err.message ) && /scanned/.test( err.message ) && /DXF or vector PDF/.test( err.message ) );
	await assert.rejects( parsePdf( encryptedPdf() ), /encrypted/ );
	await assert.rejects( parsePdf( new TextEncoder().encode( '0\nSECTION\n' ) ), /isn't a PDF/ );

} );

test( 'LZW, as the PDF reference\'s example', () => {

	const out = lzwDecode( Uint8Array.from( [ 0x80, 0x0b, 0x60, 0x50, 0x22, 0x0c, 0x0c, 0x85, 0x01 ] ) );
	assert.deepEqual( [ ...out ], [ 45, 45, 45, 45, 45, 65, 45, 45, 45, 66 ] );

} );

test( 'scales: ratios, architects\' and engineers\' scales, and two reference points', () => {

	assert.equal( pdfScale( '1:50' ), 50 );
	assert.equal( pdfScale( '1 : 200' ), 200 );
	assert.equal( pdfScale( 100 ), 100 );
	assert.equal( pdfScale( '1/4" = 1\'-0"' ), 48 );
	assert.equal( pdfScale( '1/8"=1\'' ), 96 );
	assert.equal( pdfScale( '1" = 20\'' ), 240 );
	assert.equal( pdfScale( '3/4" = 1\'-0"' ), 16 );
	assert.equal( pdfScale( 'big' ), null );
	assert.equal( pdfScale( '0:5' ), null );
	assert.equal( pdfScale( - 2 ), null );
	// 72 points along the page are 10 m along the site, turned: page +x is site north (heading -90).
	const ref = pdfReferences( [ { page: [ 100, 100 ], site: [ 5, 5 ] }, { page: [ 172, 100 ], site: { east: 5, north: 15 } } ] );
	assert.ok( near( ref.mmPerPoint, 10000 / 72, 1e-6 ) );
	assert.ok( near( ref.heading, 270, 1e-6 ) );
	assert.deepEqual( ref.base, [ 100, 100 ] );
	assert.deepEqual( ref.at, [ 5, 5 ] );
	assert.ok( near( ref.ratio, 10000 / 25.4, 1e-6 ) );
	assert.throws( () => pdfReferences( [ { page: [ 1, 1 ], site: [ 0, 0 ] }, { page: [ 1, 1 ], site: [ 1, 0 ] } ] ), /apart/ );
	assert.throws( () => pdfReferences( [ { page: [ 1, 1 ], site: [ 0, 0 ] } ] ), /two/ );

} );

test( 'stored as an underlay: its rectangles closed, at 1:50 in millimetres', async () => {

	const d = pdfInMillimetres( await parsePdf( simplePdf() ), POINT_MM * 50 );
	const { params, report } = makeUnderlay( d, { name: 'S-101.pdf' } );
	assert.equal( report.fits, true );
	assert.equal( params.units, 'mm' );
	assert.equal( report.guessedUnits, null );
	const layer = decodeLayer( params, params.layers[ 0 ] );
	const rect = layer.lines.find( l => l.closed && l.points.length === 4 );
	// 100 x 50 points at 1:50: 1.764 x 0.882 m.
	const xs = rect.points.map( p => p[ 0 ] ), ys = rect.points.map( p => p[ 1 ] );
	assert.ok( near( Math.max( ...xs ) - Math.min( ...xs ), 100 * POINT_MM * 50 / 1000, 0.002 ) );
	assert.ok( near( Math.max( ...ys ) - Math.min( ...ys ), 50 * POINT_MM * 50 / 1000, 0.002 ) );
	assert.equal( layer.texts.length, 2 );

} );

test( 'malformed and hostile files end quickly: a form drawing itself over and over, an object stream claiming millions of objects, an LZW stream past the cap', async () => {

	const page = ( contents, res = '' ) => [
		'<< /Type /Catalog /Pages 2 0 R >>',
		'<< /Type /Pages /Kids [ 3 0 R ] /Count 1 >>',
		`<< /Type /Page /Parent 2 0 R /MediaBox [ 0 0 612 792 ] /Resources << ${ res } >> /Contents 4 0 R >>`,
		stream( contents ),
	];
	// 50 calls of itself at each of 12 levels: 50^12 drawings, cut short at the operations' cap.
	let t0 = Date.now();
	const calls = Array.from( { length: 50 }, () => '/X Do' ).join( '\n' );
	const forms = await parsePdf( handPdf( [ ...page( '/X Do', '/XObject << /X 5 0 R >>' ), stream( `0 0 m 1 1 l S\n${ calls }`, '/Type /XObject /Subtype /Form /BBox [ 0 0 10 10 ] /Resources << /XObject << /X 5 0 R >> >>' ) ] ) );
	assert.ok( Date.now() - t0 < 15000, `${ Date.now() - t0 } ms` );
	assert.ok( forms.lines.length > 0 );
	assert.match( forms.warnings.join( ' ' ), /Only the first \d+ drawing operations read/ );
	// N of 300 million in an object stream holding one pair.
	t0 = Date.now();
	const objstm = await parsePdf( handPdf( [ ...page( '0 0 m 100 100 l S' ), stream( '6 0', '/Type /ObjStm /N 300000000 /First 4' ) ] ) );
	assert.ok( Date.now() - t0 < 2000, `${ Date.now() - t0 } ms` );
	assert.equal( objstm.lines.length, 1 );
	// LZW codes each a letter longer than the last: past the most it may unpack to, refused.
	const codes = [ 65 ];
	for ( let c = 258; c < 511; c ++ ) codes.push( c );
	const bits = codes.flatMap( c => Array.from( { length: 9 }, ( _, b ) => ( c >> ( 8 - b ) ) & 1 ) );
	const bytes = Uint8Array.from( { length: Math.ceil( bits.length / 8 ) }, ( _, i ) => parseInt( bits.slice( i * 8, i * 8 + 8 ).join( '' ).padEnd( 8, '0' ), 2 ) );
	assert.equal( lzwDecode( bytes ).length, 32385 );
	assert.throws( () => lzwDecode( bytes, 1, 10000 ), PdfError );

} );
