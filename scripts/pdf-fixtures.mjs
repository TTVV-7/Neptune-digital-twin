// PDFs for the tests (test-pdf.mjs, test-build-mcp-shapes.mjs), made here rather than kept as files:
// handPdf writes one by hand (classic xref table, nothing compressed), and dxfAsPdf draws a DXF
// (dxf.js parseDxf) as a CAD program's plot would, with pdf-lib: its layers as optional content
// groups (AutoCAD's "include layer information"), each stroked in its colour, its text as text, at
// a scale on the sheet, saved with compressed content and object streams (pdf-lib's own way).

import { PDFDocument, PDFName, PDFOperator, PDFString, StandardFonts, rgb } from 'pdf-lib';

// A PDF from its objects' bodies (1-based: objects[ 0 ] is 1 0 obj), the catalog 1 0 R, with a
// classic cross-reference table. extra: more of the trailer ('/Encrypt 9 0 R').
export function handPdf( objects, { extra = '' } = {} ) {

	let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
	const offsets = [];
	objects.forEach( ( body, i ) => {

		offsets.push( out.length );
		out += `${ i + 1 } 0 obj\n${ body }\nendobj\n`;

	} );
	const xref = out.length;
	out += `xref\n0 ${ objects.length + 1 }\n0000000000 65535 f \n${ offsets.map( o => `${ String( o ).padStart( 10, '0' ) } 00000 n \n` ).join( '' ) }`;
	out += `trailer\n<< /Size ${ objects.length + 1 } /Root 1 0 R ${ extra } >>\nstartxref\n${ xref }\n%%EOF\n`;
	return Uint8Array.from( out, c => c.charCodeAt( 0 ) & 255 );

}

export const stream = ( content, dict = '' ) => `<< /Length ${ content.length } ${ dict } >>\nstream\n${ content }\nendstream`;

// A page of a CAD drawing by hand: black lines (a line, a rectangle by re, a polyline closed by h),
// a blue bezier curve, a circle of four beziers, a line drawn in a transformed q/Q, text, and a clip
// path (not drawn). Letter, 612 x 792 points.
export function simplePdf( { rotate = 0, extraContent = '' } = {} ) {

	const content = [
		'0 G 0.5 w',
		'72 72 m 144 72 l S',
		'72 200 100 50 re S',
		'300 100 m 400 100 l 400 160 l h S',
		'0 0 1 RG 100 400 m 100 455.23 144.77 500 200 500 c S',
		'0 g 0 G',
		// A circle of radius 50 round (450, 400).
		'500 400 m 500 427.61 477.61 450 450 450 c 422.39 450 400 427.61 400 400 c 400 372.39 422.39 350 450 350 c 477.61 350 500 372.39 500 400 c h S',
		'q 2 0 0 2 300 300 cm 0 0 m 10 0 l S Q',
		'q 0 0 612 792 re W n 10 10 m 20 20 l S Q',
		'BT /F1 12 Tf 100 700 Td (GRID A) Tj ET',
		'BT /F1 10 Tf 0 1 -1 0 500 600 Tm (UP) Tj ET',
		'BT 3 Tr /F1 10 Tf 50 50 Td (HIDDEN) Tj ET',
		extraContent,
	].join( '\n' );
	return handPdf( [
		'<< /Type /Catalog /Pages 2 0 R >>',
		'<< /Type /Pages /Kids [ 3 0 R ] /Count 1 >>',
		`<< /Type /Page /Parent 2 0 R /MediaBox [ 0 0 612 792 ] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R ${ rotate ? `/Rotate ${ rotate }` : '' } >>`,
		stream( content ),
		'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
	] );

}

// Optional content by hand: two layers (S-COLS on, S-GRID off in the view), a form XObject drawn
// twice with its own matrix, inside S-COLS, and a red line outside any layer.
export function ocgPdf() {

	const page = [
		'/OC /oc1 BDC 0 G 100 100 50 50 re S /Fm1 Do q 1 0 0 1 200 0 cm /Fm1 Do Q EMC',
		'/OC /oc2 BDC 0 0 m 600 0 l S EMC',
		'1 0 0 RG 10 700 m 600 700 l S',
	].join( '\n' );
	const form = '0 0 m 20 0 l 20 20 l 0 20 l h S';
	return handPdf( [
		'<< /Type /Catalog /Pages 2 0 R /OCProperties << /OCGs [ 6 0 R 7 0 R ] /D << /Order [ 6 0 R 7 0 R ] /OFF [ 7 0 R ] >> >> >>',
		'<< /Type /Pages /Kids [ 3 0 R ] /Count 1 >>',
		'<< /Type /Page /Parent 2 0 R /MediaBox [ 0 0 842 595 ] /Resources << /Properties << /oc1 6 0 R /oc2 7 0 R >> /XObject << /Fm1 5 0 R >> >> /Contents 4 0 R >>',
		stream( page ),
		stream( form, '/Type /XObject /Subtype /Form /BBox [ 0 0 20 20 ] /Matrix [ 1 0 0 1 300 300 ]' ),
		'<< /Type /OCG /Name (S-COLS) >>',
		'<< /Type /OCG /Name (S-GRID) >>',
	] );

}

// A scanned sheet: a picture and nothing else (an image XObject).
export function rasterPdf() {

	const pixels = '\xff\x00\x00\x00\xff\x00\x00\x00\xff\xff\xff\xff';
	return handPdf( [
		'<< /Type /Catalog /Pages 2 0 R >>',
		'<< /Type /Pages /Kids [ 3 0 R ] /Count 1 >>',
		'<< /Type /Page /Parent 2 0 R /MediaBox [ 0 0 612 792 ] /Resources << /XObject << /Im1 5 0 R >> >> /Contents 4 0 R >>',
		stream( 'q 612 0 0 792 0 0 cm /Im1 Do Q' ),
		stream( pixels, '/Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceRGB /BitsPerComponent 8' ),
	] );

}

export function encryptedPdf() {

	return handPdf( [
		'<< /Type /Catalog /Pages 2 0 R >>',
		'<< /Type /Pages /Kids [ 3 0 R ] /Count 1 >>',
		'<< /Type /Page /Parent 2 0 R /MediaBox [ 0 0 612 792 ] /Contents 4 0 R >>',
		stream( '0 0 m 10 10 l S' ),
		'<< /Filter /Standard /V 1 /R 2 /O (x) /U (y) /P -4 >>',
	], { extra: '/Encrypt 5 0 R /ID [ <00> <00> ]' } );

}

// A DXF drawing (parseDxf's) plotted on a sheet at 1:ratio, in its units (metres a unit), as pdf-lib
// saves it: compressed, in object streams. Its lines go on the sheet at margin points from its
// bottom left corner (extents.min). Two pages: the drawing, then a blank second sheet. Returns
// { bytes, toPage( [ x, y ] drawing units ) -> [ x, y ] points }.
export async function dxfAsPdf( drawing, { ratio = 100, metres = 0.001, margin = 36 } = {} ) {

	const doc = await PDFDocument.create();
	const k = metres * 1000 / ratio / 25.4 * 72;
	const [ x0, y0 ] = drawing.extents.min;
	const toPage = ( [ x, y ] ) => [ margin + ( x - x0 ) * k, margin + ( y - y0 ) * k ];
	const [ w, h ] = toPage( drawing.extents.max ).map( v => v + margin );
	const page = doc.addPage( [ Math.max( 200, w ), Math.max( 200, h ) ] );
	const font = await doc.embedFont( StandardFonts.Helvetica );
	const fontName = page.node.newFontDictionary( 'Helvetica', font.ref );
	const layerNames = [ ...new Set( [ ...drawing.lines.map( l => l.layer ), ...drawing.texts.map( t => t.layer ) ] ) ];
	const ocgs = layerNames.map( name => doc.context.register( doc.context.obj( { Type: 'OCG', Name: PDFString.of( name ) } ) ) );
	const props = {};
	layerNames.forEach( ( name, i ) => props[ `oc${ i }` ] = ocgs[ i ] );
	page.node.Resources().set( PDFName.of( 'Properties' ), doc.context.obj( props ) );
	doc.catalog.set( PDFName.of( 'OCProperties' ), doc.context.obj( { OCGs: ocgs, D: { Order: ocgs } } ) );
	const op = ( name, ...args ) => PDFOperator.of( name, args.map( a => typeof a === 'number' ? doc.context.obj( a ) : a ) );
	const n = v => Math.round( v * 1000 ) / 1000;
	const colour = hex => [ 1, 3, 5 ].map( i => parseInt( hex.slice( i, i + 2 ), 16 ) / 255 );
	const layerColour = new Map( drawing.layers.map( l => [ l.name, l.colour ] ) );
	const ops = [];
	layerNames.forEach( ( name, i ) => {

		ops.push( op( 'BDC', PDFName.of( 'OC' ), PDFName.of( `oc${ i }` ) ) );
		const [ r, g, b ] = colour( layerColour.get( name ) ?? '#000000' );
		ops.push( op( 'RG', n( r ), n( g ), n( b ) ), op( 'w', 0.25 ) );
		for ( const line of drawing.lines.filter( l => l.layer === name ) ) {

			const [ first, ...rest ] = line.points.map( toPage );
			ops.push( op( 'm', n( first[ 0 ] ), n( first[ 1 ] ) ) );
			for ( const p of rest ) ops.push( op( 'l', n( p[ 0 ] ), n( p[ 1 ] ) ) );
			if ( line.closed ) ops.push( op( 'h' ) );
			ops.push( op( 'S' ) );

		}

		for ( const t of drawing.texts.filter( t => t.layer === name && /^[\x20-\x7e]+$/.test( t.text ) ) ) {

			const [ x, y ] = toPage( t.at );
			const a = t.rotation * Math.PI / 180;
			ops.push( op( 'BT' ), op( 'Tf', fontName, 1 ), op( 'Tm', ...[ Math.cos( a ), Math.sin( a ), - Math.sin( a ), Math.cos( a ) ].map( v => n( v * t.height * k ) ), n( x ), n( y ) ), op( 'Tj', PDFString.of( t.text ) ), op( 'ET' ) );

		}

		ops.push( op( 'EMC' ) );

	} );
	page.pushOperators( ...ops );
	doc.addPage( [ 200, 200 ] ).drawText( 'blank', { x: 20, y: 20, size: 10, font, color: rgb( 0, 0, 0 ) } );
	return { bytes: await doc.save( { useObjectStreams: true } ), toPage, k };

}
