// npm run test:print-sheet: print sheets as plain data and as a PDF, in Node with no browser
// (print-sheet.js, pdf-sheet.js with the real pdf-lib): A3 landscape at 1:100 is 420 x 297 mm and its
// viewport covers a tenth of its millimetres in metres, 10 m east of the centre 100 mm to the right;
// A1 has a 20 mm binding margin on the left; Arch D and Tabloid are their exact sizes; the scale bar
// is a whole number of metres 50 to 100 mm long; a sheet turned 30° has its north arrow 30°
// anticlockwise of up; and a two-page PDF read back has A3's 1190.55 x 841.89 pt page, the title
// block's words and two grid lines 10 m apart drawn 283.46 pt (100 mm) apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import * as pdfLib from 'pdf-lib';
import { PAPERS, clipSegment, drawingOnSheet, fitSection, gridOnSheet, groundToSheet, normaliseSheet, northArrow, pdfName, scaleBarMm, sectionSlots, sheetLayout, sheetPage, sheetToGround, viewportCorners } from '../src/print-sheet.js';
import { PT_PER_MM, sheetPdf } from '../src/pdf-sheet.js';

const near = ( a, b, within, message ) => assert.ok( Math.abs( a - b ) <= within, `${ message ?? '' } ${ a } is not within ${ within } of ${ b }` );

test( 'A3 landscape at 1:100: 420 x 297 mm, the viewport a tenth of its millimetres in metres', () => {

	const sheet = normaliseSheet( { paper: 'A3', scale: 100, centre: [ 5, - 3 ] } );
	const layout = sheetLayout( sheet );
	assert.equal( layout.width, 420 );
	assert.equal( layout.height, 297 );
	const { viewport: v, frame, titleBlock } = layout;
	// Inside the frame, above the title block's strip.
	assert.ok( v.x >= frame.x && v.x + v.w <= frame.x + frame.w + 1e-9 && v.y >= titleBlock.y + titleBlock.h - 1e-9 && v.y + v.h <= frame.y + frame.h + 1e-9 );
	near( layout.ground.width, v.w / 10, 1e-9 );
	near( layout.ground.height, v.h / 10, 1e-9 );
	// The centre is the viewport's middle; 10 m east is 100 mm to the right; 10 m north 100 mm up.
	const c = groundToSheet( sheet, 5, - 3 );
	near( c.x, v.x + v.w / 2, 1e-9 );
	near( c.y, v.y + v.h / 2, 1e-9 );
	const east = groundToSheet( sheet, 15, - 3 );
	near( east.x - c.x, 100, 1e-9 );
	near( east.y, c.y, 1e-9 );
	near( groundToSheet( sheet, 5, 7 ).y - c.y, 100, 1e-9 );
	// And back.
	const back = sheetToGround( sheet, east.x, east.y );
	near( back.east, 15, 1e-9 );
	near( back.north, - 3, 1e-9 );
	// The title block: bottom right, 180 mm wide, at the frame's corner.
	assert.equal( titleBlock.w, 180 );
	near( titleBlock.x + titleBlock.w, frame.x + frame.w, 1e-9 );
	assert.equal( titleBlock.y, frame.y );

} );

test( 'A1 at 1:200 has a 20 mm binding margin on the left, 10 mm elsewhere', () => {

	const layout = sheetLayout( normaliseSheet( { paper: 'A1', scale: 200 } ) );
	assert.equal( layout.width, 841 );
	assert.equal( layout.height, 594 );
	assert.equal( layout.frame.x, 20 );
	assert.equal( layout.frame.y, 10 );
	near( layout.frame.x + layout.frame.w, 841 - 10, 1e-9 );
	near( layout.frame.y + layout.frame.h, 594 - 10, 1e-9 );
	near( layout.ground.width, layout.viewport.w / 5, 1e-9 );
	// A3's left margin is 10 mm.
	assert.equal( sheetLayout( normaliseSheet( { paper: 'A3' } ) ).frame.x, 10 );

} );

test( 'Arch D and Tabloid are their exact sizes, and portrait turns the paper', () => {

	assert.deepEqual( [ PAPERS[ 'Arch D' ].width, PAPERS[ 'Arch D' ].height ], [ 914.4, 609.6 ] );
	assert.deepEqual( [ PAPERS.Tabloid.width, PAPERS.Tabloid.height ], [ 431.8, 279.4 ] );
	const arch = sheetLayout( normaliseSheet( { paper: 'Arch D' } ) );
	assert.deepEqual( [ arch.width, arch.height ], [ 914.4, 609.6 ] );
	const tabloid = sheetLayout( normaliseSheet( { paper: 'Tabloid', landscape: false } ) );
	assert.deepEqual( [ tabloid.width, tabloid.height ], [ 279.4, 431.8 ] );

} );

test( 'the scale bar is a whole number of metres 50 to 100 mm long at every scale', () => {

	for ( const scale of [ 50, 100, 200, 500, 1000 ] ) {

		const bar = scaleBarMm( scale );
		assert.ok( Number.isInteger( bar.metres ), `${ bar.metres } m at 1:${ scale }` );
		assert.ok( bar.mm >= 50 && bar.mm <= 100, `${ bar.mm } mm at 1:${ scale }` );
		near( bar.mm, bar.metres * 1000 / scale, 1e-9 );

	}

	assert.deepEqual( scaleBarMm( 100 ), { metres: 5, mm: 50, label: '5 m' } );

} );

test( 'a sheet turned 30°: the north arrow points 30° anticlockwise of up, and the ground turns with it', () => {

	const sheet = normaliseSheet( { scale: 100, turn: 30 } );
	const arrow = northArrow( sheet );
	assert.equal( arrow.angle, 30 );
	// Its tip is up and to the left of its middle, 30° off up.
	const [ tx, ty ] = arrow.lines[ 0 ].points[ 0 ];
	near( Math.atan2( - ( tx - arrow.x ), ty - arrow.y ) * 180 / Math.PI, 30, 0.01 );
	// Ground 10 m along the sheet's up (a bearing of 30°) is straight up the sheet.
	const c = groundToSheet( sheet, 0, 0 );
	const up = groundToSheet( sheet, 10 * Math.sin( 30 * Math.PI / 180 ), 10 * Math.cos( 30 * Math.PI / 180 ) );
	near( up.x, c.x, 1e-9 );
	near( up.y - c.y, 100, 1e-9 );
	// Unturned, north is up.
	assert.equal( northArrow( normaliseSheet( {} ) ).angle, 0 );
	// The viewport's corners on the ground are as far apart as its size at the scale.
	const corners = viewportCorners( sheet );
	const { viewport: v } = sheetLayout( sheet );
	near( Math.hypot( corners[ 1 ][ 0 ] - corners[ 0 ][ 0 ], corners[ 1 ][ 1 ] - corners[ 0 ][ 1 ] ), v.w / 10, 0.002 );

} );

test( 'the grid: lines on whole metres, 2 m apart at 1:100 and labelled every 10 m, inside the viewport', () => {

	const sheet = normaliseSheet( { scale: 100, centre: [ 0.4, 0.3 ] } );
	const grid = gridOnSheet( sheet );
	assert.equal( grid.minor, 2 );
	assert.equal( grid.major, 10 );
	const { viewport: v } = sheetLayout( sheet );
	for ( const line of grid.lines ) for ( const [ x, y ] of line.points ) assert.ok( x >= v.x - 1e-6 && x <= v.x + v.w + 1e-6 && y >= v.y - 1e-6 && y <= v.y + v.h + 1e-6 );
	const e0 = grid.lines.find( l => l.axis === 'east' && l.at === 0 );
	const e10 = grid.lines.find( l => l.axis === 'east' && l.at === 10 );
	near( e10.points[ 0 ][ 0 ] - e0.points[ 0 ][ 0 ], 100, 1e-3 );
	assert.ok( grid.texts.some( t => t.text === 'E+10' ) );
	assert.ok( grid.texts.some( t => t.text === 'N0' ) );

} );

test( 'what is drawn on the plan is clipped to the viewport; text outside it is left out', () => {

	const sheet = normaliseSheet( { scale: 100 } );
	const { viewport: v } = sheetLayout( sheet );
	const far = v.w / 10;
	const drawn = drawingOnSheet( sheet, {
		lines: [ { points: [ [ 0, 0 ], [ far, 0 ] ], width: 0.25, colour: '#ff0000' }, { points: [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ], closed: true, width: 0.35 } ],
		texts: [ { at: [ 0, 0 ], text: 'inside' }, { at: [ far, 0 ], text: 'outside' } ],
	} );
	assert.equal( drawn.lines.length, 2 );
	near( drawn.lines[ 0 ].points[ 1 ][ 0 ], v.x + v.w, 1e-3 );
	assert.equal( drawn.lines[ 1 ].closed, true );
	assert.deepEqual( drawn.texts.map( t => t.text ), [ 'inside' ] );
	assert.equal( clipSegment( [ 0, 0 ], [ 1, 1 ], { x: 5, y: 5, w: 1, h: 1 } ), null );

} );

test( 'sections beside the plan: a column of their own, each fitted at the sheet scale or the next that fits', () => {

	const sheet = normaliseSheet( { scale: 100, sections: [ 'A', 'B', 'x', 'A' ] } );
	assert.deepEqual( sheet.sections, [ 'A', 'B' ] );
	const layout = sheetLayout( sheet );
	assert.ok( layout.sectionArea.w >= 180 );
	near( layout.viewport.w + layout.sectionArea.w, layout.frame.w, 1e-9 );
	const slots = sectionSlots( layout, 2 );
	assert.equal( slots.length, 2 );
	// A 60 m long, 12 m deep section: too wide at 1:100 or 1:200 (600, 300 mm), fits at 1:500.
	const sizeAt = scale => ( { width: 60000 / scale + 32, height: 12000 / scale + 30 } );
	const fitted = fitSection( slots[ 0 ], sizeAt, 100 );
	assert.equal( fitted.scale, 500 );
	assert.equal( fitted.fits, true );
	assert.ok( fitted.x >= slots[ 0 ].x && fitted.x + fitted.w <= slots[ 0 ].x + slots[ 0 ].w );

} );

test( 'a file name from the project and the drawing number', () => {

	assert.equal( pdfName( normaliseSheet( { title: { project: 'Main St / pump station', number: 'SK-101' } } ) ), 'Main St - pump station - SK-101.pdf' );

} );

// The page's content stream(s) as text, inflated where they're compressed.
function contentOf( page ) {

	const { PDFArray, PDFRawStream } = pdfLib;
	const contents = page.node.Contents();
	const streams = contents instanceof PDFArray ? contents.asArray().map( ref => page.doc.context.lookup( ref ) ) : [ contents ];
	return streams.map( stream => {

		const bytes = stream instanceof PDFRawStream ? stream.contents : stream.getContents();
		const filter = stream.dict.get( pdfLib.PDFName.of( 'Filter' ) );
		return Buffer.from( filter ? inflateSync( bytes ) : bytes ).toString( 'latin1' );

	} ).join( '\n' );

}

// Hex strings in a content stream (<48656C6C6F> Tj), as text.
function wordsIn( content ) {

	return [ ...content.matchAll( /<([0-9A-Fa-f]+)>\s*Tj/g ) ].map( m => Buffer.from( m[ 1 ], 'hex' ).toString( 'latin1' ) );

}

test( 'a two-page PDF: A3 landscape in points, the title block in words, 10 m of grid 100 mm apart', async () => {

	const sheet = normaliseSheet( { paper: 'A3', scale: 100, centre: [ 0.4, 0.3 ], title: { project: 'Main St pump station', drawing: 'Shoring plan', number: 'SK-101', drawnBy: 'JD', date: '2026-12-02' } } );
	const one = sheetPage( sheet, { number: 1, count: 2, drawing: { lines: [], texts: [ { at: [ 0, 0 ], text: '24.6 m' } ] } } );
	const two = sheetPage( normaliseSheet( { ...sheet, paper: 'A1', scale: 500 } ), { number: 2, count: 2 } );
	const bytes = await sheetPdf( [ one, two ], pdfLib, { title: 'Shoring plan' } );
	const doc = await pdfLib.PDFDocument.load( bytes );
	assert.equal( doc.getPageCount(), 2 );
	const [ page1, page2 ] = doc.getPages();
	near( page1.getWidth(), 1190.55, 0.01 );
	near( page1.getHeight(), 841.89, 0.01 );
	near( page2.getWidth(), 841 * PT_PER_MM, 0.01 );
	const content = contentOf( page1 );
	const words = wordsIn( content );
	for ( const word of [ 'Main St pump station', 'Shoring plan', 'SK-101', '1 OF 2', 'SCALE 1:100 AT A3', 'JD', '2026-12-02', '24.6 m', 'E+10' ] ) assert.ok( words.includes( word ), `"${ word }" is on the page: ${ words.join( ' | ' ) }` );
	// The grid's lines at E0 and E+10, from the drawing's own operators: x m ... l, 283.46 pt apart.
	const grid = one.lines.filter( l => l.grid && l.axis === 'east' );
	const x0 = grid.find( l => l.at === 0 ).points[ 0 ][ 0 ] * PT_PER_MM;
	const x10 = grid.find( l => l.at === 10 ).points[ 0 ][ 0 ] * PT_PER_MM;
	const moves = [ ...content.matchAll( /(-?[\d.]+) (-?[\d.]+) m\s+(-?[\d.]+) (-?[\d.]+) l/g ) ].map( m => m.slice( 1 ).map( Number ) ).filter( ( [ ax, , bx ] ) => Math.abs( ax - bx ) < 1e-3 );
	const at = x => moves.find( ( [ ax ] ) => Math.abs( ax - x ) < 0.01 );
	assert.ok( at( x0 ) && at( x10 ), 'both grid lines are drawn' );
	near( at( x10 )[ 0 ] - at( x0 )[ 0 ], 283.46, 0.01 );

} );

test( 'points that aren\'t numbers are left out, never written into the PDF as NaN', async () => {

	const sheet = normaliseSheet( { paper: 'A3', scale: 200, centre: [ 0, 0 ] } );
	const drawing = {
		lines: [
			{ points: [ [ 0, 0 ], [ NaN, 5 ], [ 10, 10 ] ], closed: true, width: 0.35, colour: '#000000' },
			{ points: [ [ undefined, 1 ], [ 2, NaN ] ], width: 0.35, colour: '#000000' },
		],
		texts: [ { at: [ NaN, 0 ], text: 'lost' }, { at: [ 1, 1 ], text: 'kept' } ],
	};
	const { lines, texts } = drawingOnSheet( sheet, drawing );
	assert.equal( lines.length, 1 );
	assert.equal( lines[ 0 ].points.length, 2 );
	assert.deepEqual( texts.map( t => t.text ), [ 'kept' ] );
	// Straight to the PDF and the SVG, a NaN point too: left out there as well.
	const page = sheetPage( sheet, { drawing } );
	page.lines.push( { points: [ [ 10, 10 ], [ NaN, NaN ], [ 20, 20 ] ], width: 0.25 } );
	page.texts.push( { x: NaN, y: 5, text: 'nowhere' } );
	const doc = await pdfLib.PDFDocument.load( await sheetPdf( [ page ], pdfLib ) );
	const content = contentOf( doc.getPage( 0 ) );
	assert.ok( ! /NaN|Infinity/.test( content ) );
	assert.ok( ! wordsIn( content ).includes( 'nowhere' ) );
	const { sheetSvg } = await import( '../src/print-sheet.js' );
	assert.ok( ! sheetSvg( page ).includes( 'NaN' ) );

} );

test( 'a section beside the plan comes down to 1:250 before 1:500', () => {

	const layout = sheetLayout( normaliseSheet( { scale: 100, sections: [ 'A' ] } ) );
	const [ slot ] = sectionSlots( layout, 1 );
	// Just too wide at 1:200, fits at 1:250.
	const length = ( slot.w - 8 - 32 ) * 0.22;
	const sizeAt = scale => ( { width: length * 1000 / scale + 32, height: 30 } );
	assert.ok( sizeAt( 200 ).width > slot.w - 8 );
	assert.equal( fitSection( slot, sizeAt, 100 ).scale, 250 );

} );
