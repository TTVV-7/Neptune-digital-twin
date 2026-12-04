import { blend, segment, text, textWidth } from './site-view.js';
import { staggerLabels } from '../../src/site-section.js';

// A section drawing as a picture, for the MCP server's view_section (mcp.js, mcp-shapes.js): what
// src/site-section.js's siteSection works out along a section line (the same data the editor's
// section card draws as an SVG) drawn to scale as a PNG, in plain JavaScript with no canvas (as
// site-view.js draws view_site's picture): the ground, what's cut (new concrete stippled, existing
// hatched grey, demo hatched red, items blue), its labels (levels in EL with a datum), the level
// datums down the left and the chainages along the bottom. Line art compresses well as a PNG
// (deflated with the runtime's own CompressionStream), and stays sharp.

// px per mm on paper (96 dpi), and the picture's limits.
const PX_PER_MM = 96 / 25.4;
const MOST = { width: 1600, height: 1200 };
const LEAST = { width: 480, height: 320 };
const MARGIN = { left: 92, right: 24, top: 40, bottom: 46 };
const SCALES = [ 20, 25, 50, 100, 200, 250, 500, 1000, 2000 ];
const INK = [ 20, 20, 20 ];
const PAPER = [ 255, 255, 255 ];
const GRID = [ 205, 210, 215 ];
const FILLS = {
	soil: { ground: [ 232, 222, 200 ] },
	dug: { ground: [ 246, 240, 228 ], hatch: [ 180, 160, 130 ], spacing: 10 },
	piled: { ground: [ 236, 224, 196 ], dots: [ 150, 120, 80 ] },
	concrete: { ground: [ 238, 238, 238 ], dots: [ 70, 70, 70 ] },
	existing: { ground: [ 221, 221, 221 ], hatch: [ 85, 85, 85 ], spacing: 7 },
	demo: { ground: [ 253, 227, 222 ], hatch: [ 192, 57, 43 ], spacing: 7 },
	item: { ground: [ 205, 218, 240 ] },
	void: { ground: [ 255, 255, 255 ] },
	cut: { ground: [ 246, 240, 228 ] },
	bedding: { ground: [ 255, 246, 216 ] },
	pipe: { ground: [ 210, 210, 210 ] },
	duct: { ground: [ 210, 210, 210 ] },
	panel: { ground: [ 230, 181, 42 ] },
	// Grout a fine hatch, a base plate dark steel, a bar's end (square to the line) a dot.
	grout: { ground: [ 236, 232, 222 ], hatch: [ 120, 112, 100 ], spacing: 3, lineWidth: 1 },
	plate: { ground: [ 70, 84, 98 ] },
	bar: { ground: [ 190, 90, 20 ] },
};
// A hatch line's width (px across the scanline) unless its fill gives one: one pixel a row drew a
// 45° line as a stair of dots.
const HATCH_WIDTH = 2;
const OUTLINED = new Set( [ 'concrete', 'existing', 'demo', 'item', 'void', 'pipe', 'duct', 'panel', 'grout', 'plate' ] );
const LABEL_INK = { level: [ 40, 40, 40 ], side: INK, item: [ 30, 60, 140 ], pipe: [ 30, 60, 140 ], note: [ 120, 60, 0 ], rebar: [ 150, 70, 0 ] };
// Dowels, a pour's bars and anchor rods (site-section.js): px wide and their colour; the part of a
// dowel drilled and epoxied into existing work dashed red.
const BARS = { dowel: { width: 3, colour: [ 190, 90, 20 ] }, rebar: { width: 2, colour: [ 190, 90, 20 ] }, rod: { width: 2.5, colour: [ 60, 60, 60 ] }, nut: { width: 3, colour: INK }, epoxied: { width: 3, colour: [ 200, 40, 30 ] } };
// The lowest a label over its item may sit (px from the top: under the title), and the gap between
// stacked ones.
const LABEL_TOP = 22;
const LABEL_GAP = 3;

// The picture: { bytes (a PNG's), mimeType, width, height, scale (1:n across), vertical (the
// exaggeration), pxPerMetre }. drawing: siteSection's. options: scale (1:n, chosen to fit when not
// given or too big), vertical (1, 2, 5 or 10), title.
export async function sectionView( drawing, { scale = null, vertical = 1, title = '' } = {} ) {

	const L = drawing.length;
	const span = Math.max( 0.5, drawing.top - drawing.bottom );
	// The scale: as asked if it fits, else the largest that does.
	const pxAt = n => 1000 / n * PX_PER_MM;
	const fits = n => L * pxAt( n ) + MARGIN.left + MARGIN.right <= MOST.width && span * vertical * pxAt( n ) + MARGIN.top + MARGIN.bottom <= MOST.height;
	let n = Number.isFinite( scale ) && scale > 0 ? scale : null;
	let refitted = false;
	if ( n === null ) n = SCALES.find( s => fits( s ) && L * pxAt( s ) <= 1000 ) ?? SCALES.find( fits ) ?? SCALES.at( - 1 );
	else if ( ! fits( n ) ) {

		n = SCALES.find( s => s >= n && fits( s ) ) ?? SCALES.at( - 1 );
		refitted = true;

	}

	const k = pxAt( n );
	const width = Math.round( Math.max( LEAST.width, Math.min( MOST.width, L * k + MARGIN.left + MARGIN.right ) ) );
	let height = Math.round( Math.max( LEAST.height, Math.min( MOST.height, span * vertical * k + MARGIN.top + MARGIN.bottom ) ) );
	const x0 = MARGIN.left;
	const right = x0 + L * k;
	const at = h => ( [ s, y ] ) => [ x0 + s * k, h - MARGIN.bottom - ( y - drawing.bottom ) * vertical * k ];
	// The labels over their items (concrete, items, dowels, rods), stacked where they'd land on each
	// other, a leader back down to each one moved up (staggerLabels); the picture taller (to its most)
	// where they go up past the title.
	const overs = drawing.labels.filter( l => l.above && Number.isFinite( l.value ) );
	const rowsOf = label => {

		const parts = String( label.text ).split( ' · ' );
		const long = parts.length > 2 && textWidth( clean( label.text ) ) > ( right - x0 ) / 2;
		return ( long ? [ parts.slice( 0, 2 ).join( ' · ' ), parts.slice( 2 ).join( ' · ' ) ] : [ label.text ] ).map( clean );

	};
	const stack = h => {

		const toPixelAt = at( h );
		const boxes = overs.map( l => {

			const rows = rowsOf( l );
			const [ sx, sy ] = toPixelAt( [ l.at?.[ 0 ] ?? l.s, l.value ] );
			return { x: sx, y: sy, w: Math.max( ...rows.map( textWidth ) ) + 4, h: 13 * rows.length + 2, align: 'middle', of: l.kind === 'rebar' ? undefined : l.of };

		} );
		const obstacles = drawing.fills.filter( f => f.of && OUTLINED.has( f.kind ) ).map( f => {

			const pts = f.points.map( toPixelAt );
			return { of: f.of, x0: Math.min( ...pts.map( p => p[ 0 ] ) ), x1: Math.max( ...pts.map( p => p[ 0 ] ) ), y0: Math.min( ...pts.map( p => p[ 1 ] ) ), y1: Math.max( ...pts.map( p => p[ 1 ] ) ) };

		} );
		return staggerLabels( boxes, { obstacles, gap: LABEL_GAP, x0: x0 + 2, x1: right - 2 } );

	};
	let stacked = stack( height );
	const highest = Math.min( Infinity, ...stacked.map( b => b.y0 ) );
	if ( highest < LABEL_TOP && height < MOST.height ) {

		height = Math.min( MOST.height, height + Math.ceil( LABEL_TOP - highest ) );
		stacked = stack( height );

	}

	const image = { width, height, rgb: new Uint8Array( width * height * 3 ) };
	image.rgb.fill( 255 );
	const yTop = height - MARGIN.bottom - span * vertical * k;
	const toPixel = at( height );
	const datum = drawing.datum;

	// The level datums: faint lines across, labelled down the left.
	for ( const level of drawing.datums.levels ) {

		const [ , py ] = toPixel( [ 0, level ] );
		if ( py < yTop - 1 || py > height - MARGIN.bottom + 1 ) continue;
		for ( let x = Math.round( x0 ); x < Math.round( x0 + L * k ); x += 6 ) segment( image, [ x, py ], [ Math.min( x + 3, x0 + L * k ), py ], 1, GRID );
		const words = clean( datum === null || datum === undefined ? `EL ${ level.toFixed( 2 ) }` : `EL ${ ( level + datum ).toFixed( 2 ) }` );
		text( image, words, x0 - 6 - textWidth( words ), py - 6, INK, { halo: 0 } );
		segment( image, [ x0 - 4, py ], [ x0, py ], 1, INK );

	}

	// Fills, in order (the soil first), patterned by kind; then their outlines.
	for ( const fill of drawing.fills ) paint( image, fill.points.map( toPixel ), FILLS[ fill.kind ] ?? FILLS.soil );
	for ( const fill of drawing.fills ) {

		if ( ! OUTLINED.has( fill.kind ) ) continue;
		const pts = fill.points.map( toPixel );
		for ( let i = 0; i < pts.length; i ++ ) segment( image, pts[ i ], pts[ ( i + 1 ) % pts.length ], fill.kind === 'void' ? 1 : 1.6, INK );

	}

	// Lines: the ground after solid, before dashed, the rest thin; dowels and rods bars, nuts ticks.
	for ( const line of drawing.lines ) {

		const pts = line.points.map( toPixel );
		const bar = line.epoxied ? BARS.epoxied : BARS[ line.kind ];
		const w = bar?.width ?? ( line.kind === 'after' ? 2 : 1.2 );
		for ( let i = 1; i < pts.length; i ++ ) {

			if ( line.dashed || line.epoxied ) dashed( image, pts[ i - 1 ], pts[ i ], w, bar?.colour ?? [ 90, 90, 90 ] );
			else segment( image, pts[ i - 1 ], pts[ i ], w, bar?.colour ?? INK );

		}

	}

	// The frame: the chainages along the bottom.
	const base = height - MARGIN.bottom;
	segment( image, [ x0, base ], [ x0 + L * k, base ], 1, INK );
	segment( image, [ x0, yTop ], [ x0, base ], 1, INK );
	for ( const s of drawing.datums.chainages ) {

		const [ px ] = toPixel( [ s, 0 ] );
		segment( image, [ px, base ], [ px, base + 5 ], 1, INK );
		const words = chainage( s );
		text( image, words, px - textWidth( words ) / 2, base + 8, INK, { halo: 0 } );

	}

	// The labels: each where it's put, moved up (or down, a level's) clear of those placed already.
	// An item's label (above: its top is its value) sits just over its top, kept inside the plot,
	// on two lines when long (its name and top, then its notes).
	const placed = [];
	overs.forEach( ( label, i ) => {

		const b = stacked[ i ];
		const rows = rowsOf( label );
		if ( b.leader ) segment( image, b.leader[ 0 ], b.leader[ 1 ], 1, [ 110, 110, 110 ] );
		for ( let y = Math.floor( b.y0 ); y < b.y1; y ++ ) for ( let x = Math.floor( b.x0 ); x < b.x1; x ++ ) blend( image, x, y, PAPER, 0.75 );
		rows.forEach( ( words, r ) => text( image, words, ( b.x0 + b.x1 ) / 2 - textWidth( words ) / 2, b.y0 + 1 + 13 * r, LABEL_INK[ label.kind ] ?? INK, { halo: 0 } ) );
		placed.push( [ b.x0, b.y0, b.x1, b.y1 ] );

	} );
	for ( const label of drawing.labels ) {

		if ( overs.includes( label ) ) continue;

		const parts = String( label.text ).split( ' · ' );
		const long = label.above && parts.length > 2 && textWidth( clean( label.text ) ) > ( right - x0 ) / 2;
		const rows = ( long ? [ parts.slice( 0, 2 ).join( ' · ' ), parts.slice( 2 ).join( ' · ' ) ] : [ label.text ] ).map( clean );
		const w = Math.max( ...rows.map( textWidth ) ), h = 13 * rows.length;
		const [ sx, sy ] = toPixel( [ label.s, label.above ? label.value : label.y ] );
		let [ px, py ] = [ sx, label.above ? sy - h - 3 : sy - h / 2 ];
		if ( label.align === 'middle' ) px -= w / 2;
		else if ( label.align === 'end' ) px -= w;
		if ( label.above ) {

			px = w + 4 < right - x0 ? Math.max( x0 + 2, Math.min( right - w - 2, px ) ) : px;
			py = Math.max( yTop + 2, Math.min( base - h - 2, py ) );

		}

		px = Math.max( 2, Math.min( width - w - 2, px ) );
		const way = label.kind === 'level' ? 1 : - 1;
		for ( let tries = 0; tries < 12 && placed.some( b => px < b[ 2 ] && px + w > b[ 0 ] && py < b[ 3 ] && py + h > b[ 1 ] ); tries ++ ) py += way * ( h + 2 );
		py = Math.max( label.above ? 20 : 2, Math.min( height - h - 2, py ) );
		placed.push( [ px - 2, py - 1, px + w + 2, py + h + 1 ] );
		// A leader back to its spot where it's been moved off it.
		if ( label.above ? sy - py - h > h : Math.abs( sy - ( py + h / 2 ) ) > h ) segment( image, [ sx, sy ], [ Math.max( px, Math.min( px + w, sx ) ), py + ( sy > py ? h : 0 ) ], 1, [ 120, 120, 120 ] );
		for ( let y = Math.floor( py - 1 ); y < py + h + 1; y ++ ) for ( let x = Math.floor( px - 2 ); x < px + w + 2; x ++ ) blend( image, x, y, PAPER, 0.75 );
		rows.forEach( ( words, i ) => text( image, words, px, py + 13 * i, LABEL_INK[ label.kind ] ?? INK, { halo: 0 } ) );

	}

	// The title, and the scale.
	const scaleWords = `1:${ n }${ vertical !== 1 ? `, vertical ${ vertical }x (1:${ Math.round( n / vertical ) })` : '' }`;
	text( image, clean( title ), x0, 12, INK, { halo: 0 } );
	text( image, scaleWords, width - MARGIN.right - textWidth( scaleWords ), 12, INK, { halo: 0 } );
	return { bytes: await encodePng( image ), mimeType: 'image/png', width, height, scale: n, vertical, pxPerMetre: k, refitted };

}

// A polygon filled with its kind's ground and pattern (dots or a 45° hatch), scanline by scanline.
function paint( image, points, style ) {

	if ( points.length < 3 ) return;
	const top = Math.max( 0, Math.floor( Math.min( ...points.map( p => p[ 1 ] ) ) ) );
	const bottom = Math.min( image.height - 1, Math.ceil( Math.max( ...points.map( p => p[ 1 ] ) ) ) );
	for ( let y = top; y <= bottom; y ++ ) {

		const py = y + 0.5;
		const crossings = [];
		for ( let i = 0; i < points.length; i ++ ) {

			const [ ax, ay ] = points[ i ], [ bx, by ] = points[ ( i + 1 ) % points.length ];
			if ( ( ay <= py ) !== ( by <= py ) ) crossings.push( ax + ( py - ay ) / ( by - ay ) * ( bx - ax ) );

		}

		crossings.sort( ( a, b ) => a - b );
		for ( let c = 0; c + 1 < crossings.length; c += 2 ) {

			for ( let x = Math.max( 0, Math.round( crossings[ c ] ) ); x < Math.min( image.width, Math.round( crossings[ c + 1 ] ) ); x ++ ) {

				let colour = style.ground;
				if ( style.hatch && ( ( x + y ) % style.spacing + style.spacing ) % style.spacing < ( style.lineWidth ?? HATCH_WIDTH ) ) colour = style.hatch;
				else if ( style.dots && dot( x, y ) ) colour = style.dots;
				const k = ( y * image.width + x ) * 3;
				image.rgb[ k ] = colour[ 0 ];
				image.rgb[ k + 1 ] = colour[ 1 ];
				image.rgb[ k + 2 ] = colour[ 2 ];

			}

		}

	}

}

// A stipple: a dot here and there, the same each time.
function dot( x, y ) {

	const h = ( Math.imul( x * 73856093 ^ y * 19349663, 2654435761 ) >>> 0 ) % 37;
	return h === 0;

}

function dashed( image, a, b, width, colour ) {

	const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
	if ( length < 1e-6 ) return;
	const [ dx, dy ] = [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ];
	for ( let t = 0; t < length; t += 9 ) segment( image, [ a[ 0 ] + dx * t, a[ 1 ] + dy * t ], [ a[ 0 ] + dx * Math.min( length, t + 5 ), a[ 1 ] + dy * Math.min( length, t + 5 ) ], width, colour );

}

// 12.5 m along: 0+012.5.
function chainage( s ) {

	const tenths = Math.round( s * 10 );
	const whole = Math.floor( tenths / 10 );
	const rest = tenths % 10;
	return `${ Math.floor( whole / 1000 ) }+${ String( whole % 1000 ).padStart( 3, '0' ) }${ rest ? `.${ rest }` : '' }`;

}

// The words in the picture's font (ASCII, ©, ° and ×).
function clean( words ) {

	return String( words ).replace( /·/g, '-' ).replace( /²/g, '2' ).replace( /³/g, '3' ).replace( /[–—]/g, '-' ).replace( /[^\x20-\x7e©°×]/g, '?' );

}

// --- PNG ---------------------------------------------------------------------------------------------

const CRC = Uint32Array.from( { length: 256 }, ( _, n ) => {

	let c = n;
	for ( let k = 0; k < 8; k ++ ) c = c & 1 ? 0xedb88320 ^ ( c >>> 1 ) : c >>> 1;
	return c >>> 0;

} );

function crc32( bytes ) {

	let c = 0xffffffff;
	for ( const b of bytes ) c = CRC[ ( c ^ b ) & 0xff ] ^ ( c >>> 8 );
	return ( c ^ 0xffffffff ) >>> 0;

}

async function deflate( bytes ) {

	const stream = new Blob( [ bytes ] ).stream().pipeThrough( new CompressionStream( 'deflate' ) );
	return new Uint8Array( await new Response( stream ).arrayBuffer() );

}

// An RGB image as a PNG: 8-bit truecolour, each row filtered Up (line art packs small that way).
export async function encodePng( { width, height, rgb } ) {

	const row = width * 3;
	const raw = new Uint8Array( ( row + 1 ) * height );
	for ( let y = 0; y < height; y ++ ) {

		raw[ y * ( row + 1 ) ] = 2;
		for ( let i = 0; i < row; i ++ ) raw[ y * ( row + 1 ) + 1 + i ] = ( rgb[ y * row + i ] - ( y ? rgb[ ( y - 1 ) * row + i ] : 0 ) ) & 0xff;

	}

	const chunk = ( type, data ) => {

		const out = new Uint8Array( 12 + data.length );
		const view = new DataView( out.buffer );
		view.setUint32( 0, data.length );
		for ( let i = 0; i < 4; i ++ ) out[ 4 + i ] = type.charCodeAt( i );
		out.set( data, 8 );
		view.setUint32( 8 + data.length, crc32( out.subarray( 4, 8 + data.length ) ) );
		return out;

	};
	const header = new Uint8Array( 13 );
	const hv = new DataView( header.buffer );
	hv.setUint32( 0, width );
	hv.setUint32( 4, height );
	header.set( [ 8, 2, 0, 0, 0 ], 8 );
	const parts = [ new Uint8Array( [ 137, 80, 78, 71, 13, 10, 26, 10 ] ), chunk( 'IHDR', header ), chunk( 'IDAT', await deflate( raw ) ), chunk( 'IEND', new Uint8Array( 0 ) ) ];
	const out = new Uint8Array( parts.reduce( ( n, p ) => n + p.length, 0 ) );
	let at = 0;
	for ( const p of parts ) {

		out.set( p, at );
		at += p.length;

	}

	return out;

}
