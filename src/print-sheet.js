// Print sheets, as a drawing office lays them out: a sheet of paper (A3, A1, Arch D or Tabloid) with
// a frame, the plan of the site at a true scale (1:50 to 1:1000) in a viewport, the sections beside
// it, and a title block in the bottom right corner (ISO 7200's fields). All of it plain data in
// millimetres on the paper, x to the right and y up from the bottom left corner (as a PDF has it),
// with no three.js and no page: pdf-sheet.js writes it as a PDF, print-view.js previews it as an SVG
// and draws the viewport on the plan, and Node tests check that 10 m on the ground is 100 mm at 1:100.
//
// A sheet, as kept and saved in the layout extra `sheets` (print-view.js):
//   { paper: 'A3' | 'A1' | 'Arch D' | 'Tabloid', landscape: true, scale: 200,
//     centre: [ east, north ]  the ground in the middle of the viewport (m from the site point),
//     turn: 0  degrees: which way the sheet's up points, clockwise from north (north stays up at 0),
//     title: { project, drawing, number, drawnBy, checkedBy, date, revision, notes },
//     sections: [ 'A', ... ]  the section lines (by letter) drawn beside the plan; none: the plan alone
//     byPhase: true  a sheet for each construction phase (phases.js), each showing only what's in it
//       with the phase's name after the drawing title; left out (one sheet of everything) unless so }
//
// Sources: ISO 216 (A sizes), ANSI/ASME Y14.1 (Arch D, Tabloid), ISO 5457 (a 20 mm filing margin on
// the left of the big sheets, 10 mm elsewhere), ISO 7200 (the title block's fields, at most 180 mm
// wide), ISO 128-20 (line widths, simplified); tool default for the rest.

import { gridLabel, lengthLabel, niceStep } from './plan-grid.js';

// Paper sizes as they're named, landscape (mm). binding: a 20 mm filing margin on the left.
export const PAPERS = {
	'A3': { width: 420, height: 297, binding: false },
	'A1': { width: 841, height: 594, binding: true },
	'Arch D': { width: 914.4, height: 609.6, binding: true },
	'Tabloid': { width: 431.8, height: 279.4, binding: false },
};
export const SCALES = [ 50, 100, 200, 500, 1000 ];
// A section beside the plan can also come down to 1:250 (a metric scale), before 1:500, where its
// figures are thinned out.
export const SECTION_SCALES = [ 50, 100, 200, 250, 500, 1000 ];
// Margins (mm): ISO 5457's, and the small sheets' left edge as their others (tool default).
const MARGIN = 10;
const BINDING = 20;
// The title block: ISO 7200's 180 mm wide; its height and rows a tool default.
export const TITLE_WIDTH = 180;
export const TITLE_HEIGHT = 60;
// Line widths (mm), from ISO 128-20's series, simplified.
export const WEIGHTS = { frame: 0.7, title: 0.5, titleThin: 0.25, viewport: 0.35, dimension: 0.25, section: 0.5, outline: 0.35, grid: 0.13, gridMajor: 0.18 };
// Text heights (mm): ISO 3098's 2.5, 3.5, 5 and 7 mm; labels in the title block's cells 1.8 mm.
export const TEXT = { small: 1.8, normal: 2.5, medium: 3.5, large: 5 };
// Grid lines on the sheet: a line at least this far apart (mm), labelled every MAJOR_MM (tool default).
const GRID_MM = 20;
const MAJOR_MM = 100;
// The scale bar: a whole number of metres between these lengths on paper (mm).
const BAR_MM = { min: 50, max: 100 };
// What the title block says about what the drawing is (the shoring's planning-aid note).
export const PLANNING_NOTE = 'A planning layout from World Drive Build: a layout to talk about, not a design. Check all dimensions on site.';
const BLACK = '#000000';
const GREY = '#6b7280';
const DEG = Math.PI / 180;

const round = ( v, places = 3 ) => Math.round( v * 10 ** places ) / 10 ** places;
const text = ( value, max = 120 ) => typeof value === 'string' ? value.replace( /\s+/g, ' ' ).trim().slice( 0, max ) : '';

// A sheet with every field there and sensible.
export function normaliseSheet( s = {} ) {

	const title = s.title && typeof s.title === 'object' ? s.title : {};
	const centre = Array.isArray( s.centre ) && s.centre.length === 2 && s.centre.every( Number.isFinite ) ? s.centre.map( v => round( v, 2 ) ) : [ 0, 0 ];
	return {
		paper: PAPERS[ s.paper ] ? s.paper : 'A3',
		landscape: s.landscape !== false,
		scale: SCALES.includes( s.scale ) ? s.scale : 200,
		centre,
		turn: Number.isFinite( s.turn ) ? round( ( ( s.turn % 360 ) + 540 ) % 360 - 180, 2 ) : 0,
		title: {
			project: text( title.project ),
			drawing: text( title.drawing ) || 'Site plan',
			number: text( title.number, 40 ) || 'SK-001',
			drawnBy: text( title.drawnBy, 40 ),
			checkedBy: text( title.checkedBy, 40 ),
			date: text( title.date, 40 ),
			revision: text( title.revision, 10 ),
			notes: text( title.notes, 300 ),
		},
		sections: [ ...new Set( ( Array.isArray( s.sections ) ? s.sections : [] ).filter( label => typeof label === 'string' && /^[A-Z]{1,3}$/.test( label ) ) ) ],
		// Only when on, so sheets saved before phases save as they were.
		...s.byPhase === true ? { byPhase: true } : {},
	};

}

// A sheet as printed for one phase (byPhase): the phase's name after its drawing title.
export function phaseSheet( sheet, phaseName ) {

	return { ...sheet, title: { ...sheet.title, drawing: text( `${ sheet.title.drawing } - ${ phaseName }` ) } };

}

// The paper's width and height (mm) as it's turned.
export function paperSize( sheet ) {

	const paper = PAPERS[ sheet.paper ] ?? PAPERS.A3;
	return sheet.landscape ? { width: paper.width, height: paper.height } : { width: paper.height, height: paper.width };

}

// Where everything goes on the sheet (mm): { width, height, frame, strip (the band along the bottom
// with the title block at its right), titleBlock, key (the strip left of the title block: north
// arrow and scale bar), viewport (the plan), sectionArea (or null), ground: the viewport's width and
// height on the ground (m) }. Rectangles are { x, y, w, h } from the bottom left.
export function sheetLayout( sheet ) {

	const { width, height } = paperSize( sheet );
	const paper = PAPERS[ sheet.paper ] ?? PAPERS.A3;
	const left = paper.binding ? BINDING : MARGIN;
	const frame = { x: left, y: MARGIN, w: round( width - left - MARGIN ), h: round( height - 2 * MARGIN ) };
	const titleWidth = Math.min( TITLE_WIDTH, frame.w );
	const strip = { x: frame.x, y: frame.y, w: frame.w, h: TITLE_HEIGHT };
	const titleBlock = { x: round( frame.x + frame.w - titleWidth ), y: frame.y, w: titleWidth, h: TITLE_HEIGHT };
	const key = { x: frame.x, y: frame.y, w: round( frame.w - titleWidth ), h: TITLE_HEIGHT };
	const above = { x: frame.x, y: frame.y + TITLE_HEIGHT, w: frame.w, h: round( frame.h - TITLE_HEIGHT ) };
	// Sections beside the plan: a column on the right, at least as wide as the title block.
	const columnWidth = sheet.sections?.length ? Math.max( TITLE_WIDTH, Math.round( frame.w * 0.4 ) ) : 0;
	const viewport = { x: above.x, y: above.y, w: round( above.w - columnWidth ), h: above.h };
	const sectionArea = columnWidth ? { x: round( above.x + above.w - columnWidth ), y: above.y, w: columnWidth, h: above.h } : null;
	const k = sheet.scale / 1000;
	return { width, height, frame, strip, titleBlock, key, viewport, sectionArea, ground: { width: round( viewport.w * k ), height: round( viewport.h * k ) } };

}

// A ground point (m east and north of the site point) on the sheet (mm): the sheet's centre at the
// viewport's middle, turned so that the way the sheet's up points (turn) is up.
export function groundToSheet( sheet, east, north, layout = sheetLayout( sheet ) ) {

	const t = sheet.turn * DEG;
	const de = east - sheet.centre[ 0 ];
	const dn = north - sheet.centre[ 1 ];
	const k = 1000 / sheet.scale;
	const { viewport: v } = layout;
	return {
		x: v.x + v.w / 2 + ( de * Math.cos( t ) - dn * Math.sin( t ) ) * k,
		y: v.y + v.h / 2 + ( de * Math.sin( t ) + dn * Math.cos( t ) ) * k,
	};

}

// The other way: a point on the sheet (mm) on the ground.
export function sheetToGround( sheet, x, y, layout = sheetLayout( sheet ) ) {

	const t = sheet.turn * DEG;
	const { viewport: v } = layout;
	const k = sheet.scale / 1000;
	const sx = ( x - v.x - v.w / 2 ) * k;
	const sy = ( y - v.y - v.h / 2 ) * k;
	return { east: sheet.centre[ 0 ] + sx * Math.cos( t ) + sy * Math.sin( t ), north: sheet.centre[ 1 ] - sx * Math.sin( t ) + sy * Math.cos( t ) };

}

// The viewport's corners on the ground, bottom left, bottom right, top right, top left: [ [ e, n ] ].
export function viewportCorners( sheet ) {

	const layout = sheetLayout( sheet );
	const { viewport: v } = layout;
	return [ [ v.x, v.y ], [ v.x + v.w, v.y ], [ v.x + v.w, v.y + v.h ], [ v.x, v.y + v.h ] ].map( ( [ x, y ] ) => {

		const { east, north } = sheetToGround( sheet, x, y, layout );
		return [ round( east ), round( north ) ];

	} );

}

// The north arrow, in the key: { x, y (its middle, mm), angle (degrees anticlockwise of up that it
// points: the sheet's turn), size (mm), lines, texts }.
export function northArrow( sheet, layout = sheetLayout( sheet ) ) {

	const size = 14;
	const x = layout.key.x + 12;
	const y = layout.key.y + layout.key.h / 2 + 2;
	const angle = sheet.turn;
	const a = angle * DEG;
	// Up the arrow, turned anticlockwise by angle.
	const at = ( u, v ) => [ round( x + u * Math.cos( a ) - v * Math.sin( a ) ), round( y + u * Math.sin( a ) + v * Math.cos( a ) ) ];
	const h = size / 2;
	const lines = [
		{ points: [ at( 0, h ), at( h * 0.45, - h * 0.6 ), at( 0, - h * 0.3 ), at( - h * 0.45, - h * 0.6 ) ], closed: true, width: WEIGHTS.titleThin, colour: BLACK, fill: BLACK },
	];
	const [ nx, ny ] = at( 0, h + 2.5 );
	return { x, y, angle, size, lines, texts: [ { text: 'N', x: nx, y: ny, size: TEXT.medium, bold: true, align: 'center', colour: BLACK, angle } ] };

}

// The scale bar at 1 : scale: a whole number of metres between 50 and 100 mm on paper (a 1-2-5
// length), { metres, mm, label }.
export function scaleBarMm( scale ) {

	const perMm = scale / 1000;
	let metres = Math.max( 1, niceStep( BAR_MM.min * perMm ) );
	if ( metres / perMm > BAR_MM.max ) metres = Math.max( 1, Math.floor( BAR_MM.max * perMm ) );
	return { metres, mm: round( metres / perMm ), label: lengthLabel( metres ) };

}

// The scale bar's drawing in the key: alternate black and white blocks, ticks and figures.
function scaleBarDrawing( sheet, layout ) {

	const bar = scaleBarMm( sheet.scale );
	const x0 = layout.key.x + 30;
	const y0 = layout.key.y + layout.key.h / 2 - 3;
	const blocks = 4;
	const step = bar.mm / blocks;
	const lines = [];
	const texts = [];
	for ( let i = 0; i < blocks; i ++ ) {

		const x = x0 + i * step;
		lines.push( { points: [ [ x, y0 ], [ x + step, y0 ], [ x + step, y0 + 2 ], [ x, y0 + 2 ] ], closed: true, width: WEIGHTS.titleThin, colour: BLACK, fill: i % 2 ? '#ffffff' : BLACK } );

	}

	for ( const i of [ 0, blocks / 2, blocks ] ) texts.push( { text: i === 0 ? '0' : lengthLabel( bar.metres * i / blocks ).replace( ' m', '' ), x: round( x0 + i * step ), y: y0 + 3.2, size: TEXT.normal, align: 'center', colour: BLACK } );
	texts.push( { text: 'm', x: round( x0 + bar.mm + 4 ), y: y0 + 3.2, size: TEXT.normal, colour: BLACK } );
	texts.push( { text: `SCALE 1:${ sheet.scale } AT ${ sheet.paper.toUpperCase() }`, x: x0, y: y0 - 5, size: TEXT.normal, bold: true, colour: BLACK } );
	return { lines, texts, bar };

}

// The grid over the viewport: lines on whole metres from the site point, at least GRID_MM apart on
// paper (2 m at 1:100), the labelled ones every MAJOR_MM or so (10 m at 1:100), clipped to the
// viewport and labelled along its bottom and left edges (E+10, N-20), as the plan view's are.
export function gridOnSheet( sheet, layout = sheetLayout( sheet ) ) {

	const perMm = sheet.scale / 1000;
	const minor = niceStep( GRID_MM * perMm );
	let major = niceStep( MAJOR_MM * perMm );
	if ( Math.abs( major / minor - Math.round( major / minor ) ) > 1e-6 ) major = minor * Math.round( major / minor );
	const corners = viewportCorners( sheet );
	const es = corners.map( c => c[ 0 ] );
	const ns = corners.map( c => c[ 1 ] );
	const lines = [];
	const texts = [];
	const { viewport: v } = layout;
	const along = ( axis, from, to ) => {

		for ( let k = Math.ceil( from / minor - 1e-9 ); k * minor <= to + 1e-9; k ++ ) {

			const at = round( k * minor, 6 );
			const isMajor = Math.abs( at / major - Math.round( at / major ) ) < 1e-6;
			const [ a, b ] = axis === 'east'
				? [ groundToSheet( sheet, at, Math.min( ...ns ), layout ), groundToSheet( sheet, at, Math.max( ...ns ), layout ) ]
				: [ groundToSheet( sheet, Math.min( ...es ), at, layout ), groundToSheet( sheet, Math.max( ...es ), at, layout ) ];
			const clipped = clipSegment( [ a.x, a.y ], [ b.x, b.y ], v );
			if ( ! clipped ) continue;
			lines.push( { points: clipped.map( p => p.map( c => round( c ) ) ), width: isMajor ? WEIGHTS.gridMajor : WEIGHTS.grid, colour: isMajor ? '#7a8794' : '#b8c1ca', grid: true, at, axis, major: isMajor } );
			if ( ! isMajor ) continue;
			// The label where the line leaves the viewport at its bottom (east lines) or left (north).
			const end = axis === 'east' ? ( clipped[ 0 ][ 1 ] < clipped[ 1 ][ 1 ] ? clipped[ 0 ] : clipped[ 1 ] ) : ( clipped[ 0 ][ 0 ] < clipped[ 1 ][ 0 ] ? clipped[ 0 ] : clipped[ 1 ] );
			const label = gridLabel( at, axis );
			if ( axis === 'east' && Math.abs( end[ 1 ] - v.y ) < 0.01 ) texts.push( { text: label, x: round( end[ 0 ] + 1 ), y: round( v.y + 1.2 ), size: TEXT.small, colour: '#4b5563', grid: true } );
			if ( axis === 'north' && Math.abs( end[ 0 ] - v.x ) < 0.01 ) texts.push( { text: label, x: round( v.x + 1.2 ), y: round( end[ 1 ] + 1 ), size: TEXT.small, colour: '#4b5563', grid: true } );

		}

	};
	along( 'east', Math.min( ...es ), Math.max( ...es ) );
	along( 'north', Math.min( ...ns ), Math.max( ...ns ) );
	return { lines, texts, minor, major };

}

// What's drawn on the plan, from the ground to the sheet: `drawing` { lines: [ { points: [ [ e, n ] ],
// closed, width (mm), dash, colour, fill } ], texts: [ { at: [ e, n ], text, size (mm), colour, bold,
// align, angle (degrees anticlockwise from east on the ground) } ] }, clipped to the viewport (a line
// cut where it leaves, a text left out unless its point is inside). The same shapes on the sheet.
export function drawingOnSheet( sheet, drawing, layout = sheetLayout( sheet ) ) {

	const { viewport: v } = layout;
	const lines = [];
	for ( const line of drawing.lines ?? [] ) {

		// A point that isn't a number (something drawn wrongly) is left out rather than written into
		// the PDF, where it would break the page.
		const points = line.points.filter( finitePoint ).map( ( [ e, n ] ) => {

			const p = groundToSheet( sheet, e, n, layout );
			return [ round( p.x ), round( p.y ) ];

		} );
		if ( points.length < 2 ) continue;
		const inside = points.every( p => contains( v, p ) );
		if ( inside ) {

			lines.push( { ...line, points } );
			continue;

		}

		// Cut where it leaves the viewport, a piece at a time (a fill only when it's all inside).
		const ring = line.closed ? [ ...points, points[ 0 ] ] : points;
		let piece = null;
		for ( let i = 0; i < ring.length - 1; i ++ ) {

			const clipped = clipSegment( ring[ i ], ring[ i + 1 ], v );
			if ( ! clipped ) {

				piece = null;
				continue;

			}

			const [ a, b ] = clipped.map( p => p.map( c => round( c ) ) );
			if ( piece && piece.points[ piece.points.length - 1 ].every( ( c, j ) => Math.abs( c - a[ j ] ) < 1e-6 ) ) piece.points.push( b );
			else {

				piece = { ...line, closed: false, fill: undefined, points: [ a, b ] };
				lines.push( piece );

			}

			if ( ! contains( v, ring[ i + 1 ] ) ) piece = null;

		}

	}

	const texts = [];
	for ( const label of drawing.texts ?? [] ) {

		if ( ! finitePoint( label.at ) ) continue;
		const p = groundToSheet( sheet, label.at[ 0 ], label.at[ 1 ], layout );
		if ( ! contains( v, [ p.x, p.y ] ) ) continue;
		const { at, ...rest } = label;
		texts.push( { ...rest, x: round( p.x ), y: round( p.y ), angle: round( uprightAngle( ( label.angle ?? 0 ) + sheet.turn ), 2 ) } );

	}

	return { lines, texts };

}

// An angle (degrees anticlockwise) turned so text along it is never upside down.
function uprightAngle( angle ) {

	const a = ( ( angle % 360 ) + 540 ) % 360 - 180;
	return a > 90 ? a - 180 : a <= - 90 ? a + 180 : a;

}

// The title block: ISO 7200's fields in rows, a thick outline and thin rules between: { lines, texts }.
export function titleBlock( sheet, layout = sheetLayout( sheet ), { number = 1, count = 1 } = {} ) {

	const { x, y, w, h } = layout.titleBlock;
	const t = sheet.title;
	const lines = [ { points: [ [ x, y ], [ x + w, y ], [ x + w, y + h ], [ x, y + h ] ], closed: true, width: WEIGHTS.title, colour: BLACK } ];
	const texts = [];
	// Rows from the top: [ height, [ [ fraction of the width, label, value, size, bold ] ] ].
	const rows = [
		[ 13, [ [ 1, 'PROJECT', t.project || 'Untitled project', TEXT.large, true ] ] ],
		[ 11, [ [ 1, 'DRAWING TITLE', t.drawing, TEXT.medium, true ] ] ],
		[ 8, [ [ 0.45, 'DRAWING NO.', t.number, TEXT.medium, true ], [ 0.3, 'SHEET', `${ number } OF ${ count }`, TEXT.normal ], [ 0.25, 'REV', t.revision || '-', TEXT.normal ] ] ],
		[ 8, [ [ 0.45, 'SCALE', `1:${ sheet.scale } AT ${ sheet.paper.toUpperCase() }`, TEXT.normal ], [ 0.55, 'DATE', t.date || '-', TEXT.normal ] ] ],
		[ 8, [ [ 0.5, 'DRAWN', t.drawnBy || '-', TEXT.normal ], [ 0.5, 'CHECKED', t.checkedBy || '-', TEXT.normal ] ] ],
		[ 12, [ [ 1, 'NOTES', '', TEXT.normal ] ] ],
	];
	let top = y + h;
	rows.forEach( ( [ rowHeight, cells ], i ) => {

		const bottom = top - rowHeight;
		if ( i < rows.length - 1 ) lines.push( { points: [ [ x, round( bottom ) ], [ x + w, round( bottom ) ] ], width: WEIGHTS.titleThin, colour: BLACK } );
		let left = x;
		cells.forEach( ( [ fraction, label, value, size, bold ], j ) => {

			const cellWidth = w * fraction;
			if ( j > 0 ) lines.push( { points: [ [ round( left ), round( top ) ], [ round( left ), round( bottom ) ] ], width: WEIGHTS.titleThin, colour: BLACK } );
			texts.push( { text: label, x: round( left + 1.5 ), y: round( top - TEXT.small - 0.8 ), size: TEXT.small, colour: GREY } );
			if ( value ) texts.push( { text: value, x: round( left + 1.5 ), y: round( bottom + 1.6 ), size, bold: !! bold, colour: BLACK, maxWidth: round( cellWidth - 3 ) } );
			left += cellWidth;

		} );
		top = bottom;

	} );
	// The notes: the sheet's own, then what the drawing is.
	const notesTop = y + 12;
	const notes = [ ...( t.notes ? [ t.notes ] : [] ), PLANNING_NOTE ];
	notes.slice( 0, 2 ).forEach( ( note, i ) => texts.push( { text: note, x: x + 1.5, y: round( notesTop - TEXT.small - 4 - i * 3.2 ), size: TEXT.small + 0.2, colour: i === notes.length - 1 ? '#374151' : BLACK, maxWidth: w - 3 } ) );
	return { lines, texts };

}

// Room for `count` sections in the sheet's section column, one above another: [ { x, y, w, h } ].
export function sectionSlots( layout, count ) {

	const area = layout.sectionArea;
	if ( ! area || count < 1 ) return [];
	const h = area.h / count;
	return Array.from( { length: count }, ( _, i ) => ( { x: area.x, y: round( area.y + area.h - ( i + 1 ) * h ), w: area.w, h: round( h ) } ) );

}

// A section's drawing fitted into a slot: at the sheet's scale if it fits, else the next scale that
// does; sizeAt( scale ) -> { width, height } (mm) of the drawing at that scale (site-section-card.js
// sectionSvg). The drawing goes in the middle of the room above its title. Returns { scale, x, y, w, h,
// fits } (fits false: even 1:1000 is too big, and it's shrunk to the slot: not to scale).
export function fitSection( slot, sizeAt, fromScale = 100 ) {

	const room = { w: slot.w - 8, h: slot.h - 14 };
	const scales = SECTION_SCALES.filter( scale => scale >= fromScale );
	let scale = scales.find( s => {

		const size = sizeAt( s );
		return size.width <= room.w && size.height <= room.h;

	} );
	const fits = scale !== undefined;
	scale ??= SECTION_SCALES[ SECTION_SCALES.length - 1 ];
	let { width: w, height: h } = sizeAt( scale );
	if ( ! fits ) {

		const k = Math.min( room.w / w, room.h / h );
		w *= k;
		h *= k;

	}

	return { scale, fits, w: round( w ), h: round( h ), x: round( slot.x + ( slot.w - w ) / 2 ), y: round( slot.y + 11 + ( room.h - h ) / 2 ) };

}

// A section's title under its drawing, as ISO 128 titles a view: "SECTION A-A", the scale under it.
export function sectionTitle( label, fitted ) {

	const cx = round( fitted.x + fitted.w / 2 );
	const y = round( fitted.y - 5 );
	return {
		lines: [ { points: [ [ round( cx - 22 ), y - 1 ], [ round( cx + 22 ), y - 1 ] ], width: WEIGHTS.titleThin, colour: BLACK } ],
		texts: [
			{ text: `SECTION ${ label }-${ label }`, x: cx, y, size: TEXT.medium, bold: true, align: 'center', colour: BLACK },
			{ text: fitted.fits ? `SCALE 1:${ fitted.scale }` : 'NOT TO SCALE', x: cx, y: y - 4.5, size: TEXT.normal, align: 'center', colour: BLACK },
		],
	};

}

// A whole page as plain data: { width, height (mm), lines, texts, images: [] } with the frame, the
// viewport's border, the grid, what's drawn on the plan (drawingOnSheet's `drawing`, on the ground),
// the key (north arrow, scale bar, layers' key) and the title block. The plan picture and the
// sections' pictures are added by whoever has them (print-view.js), as images { x, y, w, h, ... }.
// options: { number, count, drawing, key: [ { name, colour } ] (layers on the sheet) }.
export function sheetPage( sheet, { number = 1, count = 1, drawing = null, key = [], credits = '' } = {} ) {

	const layout = sheetLayout( sheet );
	const { frame, viewport: v, strip, sectionArea: area } = layout;
	const rect = r => [ [ r.x, r.y ], [ r.x + r.w, r.y ], [ r.x + r.w, r.y + r.h ], [ r.x, r.y + r.h ] ].map( p => p.map( c => round( c ) ) );
	const lines = [];
	const texts = [];
	const add = part => {

		lines.push( ...part.lines );
		texts.push( ...part.texts );

	};

	const grid = gridOnSheet( sheet, layout );
	add( grid );
	if ( drawing ) add( drawingOnSheet( sheet, drawing, layout ) );
	lines.push( { points: rect( v ), closed: true, width: WEIGHTS.viewport, colour: BLACK } );
	lines.push( { points: rect( frame ), closed: true, width: WEIGHTS.frame, colour: BLACK } );
	lines.push( { points: [ [ strip.x, round( strip.y + strip.h ) ], [ round( strip.x + strip.w ), round( strip.y + strip.h ) ] ], width: WEIGHTS.title, colour: BLACK } );
	if ( area ) lines.push( { points: [ [ area.x, area.y ], [ area.x, round( area.y + area.h ) ] ], width: WEIGHTS.title, colour: BLACK } );
	// The plan's title in the viewport's bottom right corner.
	texts.push( { text: `PLAN  1:${ sheet.scale }`, x: round( v.x + v.w - 3 ), y: round( v.y + 3 ), size: TEXT.medium, bold: true, align: 'right', colour: BLACK, halo: true } );
	// Whose map is in the picture, along its foot, where that's to be said (our own Vancouver).
	if ( credits ) texts.push( { text: credits, x: round( v.x + v.w - 3 ), y: round( v.y + 0.8 ), size: 1.4, align: 'right', colour: '#374151', halo: true, maxWidth: v.w - 6 } );
	add( northArrow( sheet, layout ) );
	add( scaleBarDrawing( sheet, layout ) );
	// The layers on it, with their colours, under the scale bar.
	key.slice( 0, 6 ).forEach( ( { name, colour }, i ) => {

		const kx = layout.key.x + 30 + Math.floor( i / 3 ) * 60;
		const ky = layout.key.y + 10 - ( i % 3 ) * 3.5 + 4;
		lines.push( { points: [ [ kx, ky + 0.8 ], [ kx + 6, ky + 0.8 ] ], width: 0.5, colour } );
		texts.push( { text: name, x: kx + 8, y: ky, size: TEXT.small + 0.2, colour: BLACK, maxWidth: 50 } );

	} );
	add( titleBlock( sheet, layout, { number, count } ) );
	return { width: layout.width, height: layout.height, layout, lines, texts, images: [] };

}

// The part of the segment a -> b ([ x, y ]) inside the rectangle, or null (Liang-Barsky).
export function clipSegment( a, b, r ) {

	const dx = b[ 0 ] - a[ 0 ];
	const dy = b[ 1 ] - a[ 1 ];
	let t0 = 0;
	let t1 = 1;
	const edges = [ [ - dx, a[ 0 ] - r.x ], [ dx, r.x + r.w - a[ 0 ] ], [ - dy, a[ 1 ] - r.y ], [ dy, r.y + r.h - a[ 1 ] ] ];
	for ( const [ p, q ] of edges ) {

		if ( Math.abs( p ) < 1e-12 ) {

			if ( q < - 1e-9 ) return null;
			continue;

		}

		const t = q / p;
		if ( p < 0 ) t0 = Math.max( t0, t );
		else t1 = Math.min( t1, t );
		if ( t0 > t1 + 1e-12 ) return null;

	}

	return [ [ a[ 0 ] + dx * t0, a[ 1 ] + dy * t0 ], [ a[ 0 ] + dx * t1, a[ 1 ] + dy * t1 ] ];

}

// A point ([ x, y, ... ]) whose x and y are numbers.
export const finitePoint = p => Array.isArray( p ) && Number.isFinite( p[ 0 ] ) && Number.isFinite( p[ 1 ] );

function contains( r, [ x, y ] ) {

	return x >= r.x - 1e-6 && x <= r.x + r.w + 1e-6 && y >= r.y - 1e-6 && y <= r.y + r.h + 1e-6;

}

// What a PDF file of the sheets is called: "<project> - <drawing number>.pdf", without characters
// a file name can't have.
export function pdfName( sheet ) {

	const name = [ sheet.title.project || 'Site', sheet.title.number ].filter( Boolean ).join( ' - ' );
	return `${ name.replace( /[\\/:*?"<>|]+/g, '-' ).trim() || 'Sheet' }.pdf`;

}

// A page as an SVG (print-view.js's preview): millimetres, y turned down as SVG has it, pictures
// from their `url`, text in Helvetica as the PDF's.
export function sheetSvg( page ) {

	const f = v => ( Math.round( v * 100 ) / 100 ).toString();
	const y = v => f( page.height - v );
	const esc = t => String( t ).replace( /[&<>"']/g, c => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' } )[ c ] );
	const parts = [ `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ f( page.width ) } ${ f( page.height ) }" class="sheet-svg" font-family="Helvetica, Arial, sans-serif"><rect width="100%" height="100%" fill="#fff"/>` ];
	for ( const image of page.images ) if ( image.url ) parts.push( `<image href="${ image.url }" x="${ f( image.x ) }" y="${ y( image.y + image.h ) }" width="${ f( image.w ) }" height="${ f( image.h ) }" preserveAspectRatio="none"/>` );
	for ( const line of page.lines ) {

		const kept = line.points.filter( finitePoint );
		if ( kept.length < 2 ) continue;
		const points = kept.map( ( [ px, py ] ) => `${ f( px ) },${ y( py ) }` ).join( ' ' );
		const dash = line.dash ? ` stroke-dasharray="${ line.dash.join( ' ' ) }"` : '';
		parts.push( `<${ line.closed ? 'polygon' : 'polyline' } points="${ points }" fill="${ line.fill ?? 'none' }" stroke="${ line.colour ?? '#000' }" stroke-width="${ f( line.width ?? 0.25 ) }" stroke-linejoin="round"${ dash }/>` );

	}

	for ( const label of page.texts ) {

		if ( ! Number.isFinite( label.x ) || ! Number.isFinite( label.y ) ) continue;
		const anchor = label.align === 'center' ? 'middle' : label.align === 'right' ? 'end' : 'start';
		const turn = label.angle ? ` transform="rotate(${ f( - label.angle ) } ${ f( label.x ) } ${ y( label.y ) })"` : '';
		const halo = label.halo ? ' stroke="#fff" stroke-width="0.8" paint-order="stroke"' : '';
		parts.push( `<text x="${ f( label.x ) }" y="${ y( label.y ) }" font-size="${ f( label.size ?? 2.5 ) }" text-anchor="${ anchor }" fill="${ label.colour ?? '#000' }"${ label.bold ? ' font-weight="bold"' : '' }${ halo }${ turn }>${ esc( label.text ) }</text>` );

	}

	parts.push( '</svg>' );
	return parts.join( '' );

}
