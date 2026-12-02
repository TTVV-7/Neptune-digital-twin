// Print sheets (print-sheet.js's pages: lines, texts and pictures in millimetres from the bottom
// left corner) written as one PDF, a page each, with pdf-lib. The pdf-lib module is handed in rather
// than imported, so the editor fetches it only when someone exports (print-view.js's dynamic
// import) and Node tests pass the real one. Lines and text are vectors at their exact size, so a
// sheet at 1:100 measures true: the frame, title block, grid, markups, dimensions, outlines of what's
// placed and the sections' lines and words; the plan view under them, and the sections' fills, are
// pictures (raster). Text is Helvetica, one of a PDF's standard fonts (nothing embedded).

// A PDF point is 1/72 in.
export const PT_PER_MM = 72 / 25.4;

const pt = mm => mm * PT_PER_MM;

// '#rrggbb' as pdf-lib's colour.
function colourOf( lib, hex = '#000000' ) {

	const value = /^#[0-9a-f]{6}$/i.test( hex ) ? hex : '#000000';
	return lib.rgb( parseInt( value.slice( 1, 3 ), 16 ) / 255, parseInt( value.slice( 3, 5 ), 16 ) / 255, parseInt( value.slice( 5, 7 ), 16 ) / 255 );

}

// The PDF's bytes: pages [ { width, height, lines, texts, images } ] (print-sheet.js sheetPage, with
// images { bytes (PNG or JPEG), type: 'png' | 'jpg', x, y, w, h } added), lib: pdf-lib's module.
// info: { title, author, subject } for the document's properties.
export async function sheetPdf( pages, lib, info = {} ) {

	const doc = await lib.PDFDocument.create();
	doc.setTitle( info.title ?? 'Print sheet' );
	doc.setCreator( 'World Drive Build' );
	doc.setProducer( 'World Drive Build (pdf-lib)' );
	if ( info.author ) doc.setAuthor( info.author );
	if ( info.subject ) doc.setSubject( info.subject );
	const fonts = {
		regular: await doc.embedFont( lib.StandardFonts.Helvetica ),
		bold: await doc.embedFont( lib.StandardFonts.HelveticaBold ),
	};

	for ( const sheet of pages ) {

		const page = doc.addPage( [ pt( sheet.width ), pt( sheet.height ) ] );
		// White paper, then pictures (the plan under everything drawn over it), lines and text.
		for ( const image of sheet.images ?? [] ) {

			const embedded = image.type === 'jpg' ? await doc.embedJpg( image.bytes ) : await doc.embedPng( image.bytes );
			page.drawImage( embedded, { x: pt( image.x ), y: pt( image.y ), width: pt( image.w ), height: pt( image.h ) } );

		}

		for ( const line of sheet.lines ?? [] ) drawLine( page, lib, line );
		for ( const label of sheet.texts ?? [] ) drawText( page, lib, fonts, label );

	}

	return doc.save();

}

// A line: its points joined, closed and filled if it says so, at its width and dash (mm).
function drawLine( page, lib, line ) {

	// A point that isn't a number would be written as NaN, which breaks the page: left out.
	const points = ( line.points ?? [] ).filter( p => Number.isFinite( p?.[ 0 ] ) && Number.isFinite( p?.[ 1 ] ) );
	if ( points.length < 2 ) return;
	const ops = [ lib.pushGraphicsState(), lib.setLineWidth( pt( line.width ?? 0.25 ) ), lib.setLineJoin( lib.LineJoinStyle.Round ), lib.setLineCap( lib.LineCapStyle.Butt ) ];
	const stroke = colourOf( lib, line.colour );
	ops.push( lib.setStrokingRgbColor( stroke.red, stroke.green, stroke.blue ) );
	if ( line.dash ) ops.push( lib.setDashPattern( line.dash.map( pt ), 0 ) );
	if ( line.fill ) {

		const fill = colourOf( lib, line.fill );
		ops.push( lib.setFillingRgbColor( fill.red, fill.green, fill.blue ) );

	}

	points.forEach( ( [ x, y ], i ) => ops.push( i ? lib.lineTo( pt( x ), pt( y ) ) : lib.moveTo( pt( x ), pt( y ) ) ) );
	if ( line.closed ) ops.push( lib.closePath() );
	ops.push( line.fill ? lib.fillAndStroke() : lib.stroke(), lib.popGraphicsState() );
	page.pushOperators( ...ops );

}

// A text at its point (its baseline's left, middle or right end, as align says), size (mm) and angle
// (degrees anticlockwise), cut to maxWidth (mm) with an ellipsis. A halo: a white box behind it.
function drawText( page, lib, fonts, label ) {

	const font = label.bold ? fonts.bold : fonts.regular;
	const size = pt( label.size ?? 2.5 );
	let words = standard( String( label.text ?? '' ) );
	if ( ! words ) return;
	if ( label.maxWidth ) {

		const max = pt( label.maxWidth );
		while ( words.length > 1 && font.widthOfTextAtSize( words, size ) > max ) words = `${ words.slice( 0, - 2 ).trimEnd() }…`;

	}

	if ( ! Number.isFinite( label.x ) || ! Number.isFinite( label.y ) ) return;
	const width = font.widthOfTextAtSize( words, size );
	const shift = label.align === 'center' ? width / 2 : label.align === 'right' ? width : 0;
	const a = ( label.angle ?? 0 ) * Math.PI / 180;
	const x = pt( label.x ) - shift * Math.cos( a );
	const y = pt( label.y ) - shift * Math.sin( a );
	if ( label.halo ) page.drawRectangle( { x: x - 2, y: y - size * 0.3, width: width + 4, height: size * 1.25, color: lib.rgb( 1, 1, 1 ), rotate: lib.degrees( label.angle ?? 0 ) } );
	page.drawText( words, { x, y, size, font, color: colourOf( lib, label.colour ), rotate: lib.degrees( label.angle ?? 0 ) } );

}

// Text in what Helvetica (WinAnsi) can write: the few characters a drawing uses that it can't are
// spelled out (the minus sign as a hyphen, primes as quotes, ≥ as >=, the water level's ▽ as WL),
// anything else dropped.
function standard( text ) {

	return text
		.replace( /[−–—]/g, '-' ).replace( /[′’]/g, '\'' ).replace( /[″“”]/g, '"' ).replace( /≥/g, '>=' ).replace( /≤/g, '<=' ).replace( /▽/g, 'WL' )
		.replace( /[^\x20-\x7e -ÿ€…•°±×÷]/g, '' );

}
