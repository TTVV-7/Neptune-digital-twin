import { SECTION, chainageText, looksText, sectionName, siteSection, staggerLabels } from './site-section.js';
import { isTyping } from './walk.js';

// The drawing of a section line (section-lines.js): a card, as the pit's section card
// (excavation-section.js), with the section to a true scale on paper (sectionSvg: millimetres, at
// 1:50 to 1:1000 across and a vertical exaggeration of 1, 2, 5 or 10), its level datums and
// chainages, a list of what it cuts, and buttons to zoom, fit and export it as an SVG. Shown at
// 100 % a millimetre on the drawing is a millimetre on the screen (96 px to the inch); the drawing
// pans by dragging or scrolling, and Ctrl and the wheel zooms. The scale and exaggeration are this
// viewer's (remembered in the browser). It's drawn again when anything it cuts changes.

export const SCALES = [ 50, 100, 200, 500, 1000 ];
export const EXAGGERATIONS = [ 1, 2, 5, 10 ];
const STORAGE_KEY = 'twin.siteSection';
// Pixels in a millimetre at 100 % (CSS's 96 to the inch).
const PX_PER_MM = 96 / 25.4;
// On the drawing, mm: text, a line of it, the margins (the levels on the left, the chainages and the
// title under it) and the ticks.
const TEXT = 2.5;
const LINE = 4;
const MARGIN = { left: 22, right: 10, top: 8, bottom: 22 };
const TICK = 1.5;
// The widest a drawing should be at its scale by default, mm (an A3 sheet's drawing area).
const FIT_WIDTH = 380;
// Drawn again at most this often while what it cuts changes (s).
const REDRAW = 0.3;
const ZOOM_STEP = 1.25;

// The scale a section is first drawn at: the largest that keeps it within FIT_WIDTH on paper.
export function defaultScale( length ) {

	return SCALES.find( scale => length * 1000 / scale <= FIT_WIDTH ) ?? SCALES[ SCALES.length - 1 ];

}

// The level datums' spacing at a scale: half a metre at 1:50, else a metre (more where they'd crowd).
export function levelStep( scale, exaggeration ) {

	const mm = 1000 / scale * exaggeration;
	if ( scale <= 50 ) return 0.5;
	return [ 1, 2, 5, 10 ].find( step => step * mm >= LINE * 1.2 ) ?? 10;

}

// --- the drawing as SVG (no DOM: tests and the export use it as it is) -------------------------------

const escape = text => String( text ).replace( /[&<>"']/g, c => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' } )[ c ] );
const f = v => ( Math.round( v * 100 ) / 100 ).toString();
const pathOf = ( points, close = false ) => points.map( ( [ x, y ], i ) => `${ i ? 'L' : 'M' }${ f( x ) } ${ f( y ) }` ).join( '' ) + ( close ? 'Z' : '' );
// Fills drawn with a pattern, by kind.
const PATTERNS = { soil: 'ss-soil', dug: 'ss-dug', piled: 'ss-fill', concrete: 'ss-concrete', bedding: 'ss-bedding', existing: 'ss-existing', demo: 'ss-demo', grout: 'ss-grout' };

// On a print sheet (tidy), at 1:500 and smaller, these figures are left out: the spoil setback, the
// adjacent-load line, the tiebacks' no-dig, free and bond lengths, angle and cover (the panel and the
// section card have them); at that scale their 2.5 mm words land on each other and on the walls.
const SECONDARY = /^(spoil|adjacent|reach|free|bond|angle|cover|nodig)-/;
const SPARSE_SCALE = 500;
// About how wide a character of Arial is, as a share of its size, for keeping words apart.
const CHAR_WIDTH = 0.55;

// How the section's lines are drawn on paper (as EXPORT_STYLE has them), for its vectors: width (mm),
// colour and dash, by class.
const LINE_STYLE = {
	line: { width: 0.25 }, before: { width: 0.18 }, after: { width: 0.4 }, surface: { width: 0.4 }, ground: { width: 0.15 }, level: { width: 0.15 }, free: { width: 0.2 },
	groundwater: { colour: '#0066cc' }, nodig: { colour: '#cc3300', dash: [ 1, 0.5 ] }, wedge: { colour: '#cc3300', dash: [ 0.6, 0.8 ] },
	// Dowels and anchor rods: bars as lines, a nut a tick; the part of a dowel drilled and epoxied
	// into existing work dashed.
	dowel: { width: 0.35 }, rod: { width: 0.35 }, nut: { width: 0.6 }, epoxied: { width: 0.35, dash: [ 0.8, 0.4 ] }, leader: { width: 0.12 },
	// A pour's bars along the line (those it cuts are dots).
	rebar: { width: 0.25 },
};
// What's cut that a level beside something else isn't put over.
const SOLIDS = [ 'concrete', 'existing', 'demo', 'item', 'grout', 'plate' ];
// Fills drawn without an outline.
const UNOUTLINED = [ 'soil', 'dug', 'piled', 'cut', 'todo' ];
// Labels over their items are stacked this far apart (mm), and kept this far below the drawing's top.
const LABEL_GAP = 0.8;
// A line of text's height over its size (its ascent and descent, as the browser lays it out).
const LINE_HEIGHT = 1.2;
// A character's width over the size, wide enough for the bold rebar labels.
const BOLD_WIDTH = 0.6;
const LABEL_ROOM = 1;

// The section's drawing (site-section.js siteSection) at 1 : scale across and `exaggeration` times
// that up, in millimetres on paper: { svg, width, height, vectors } (mm). label: the section's
// letter. tidy (a print sheet's): words that would land on others are moved clear (up or down, or
// along their dimension line) or, for a note, left out, and at 1:500 and smaller the secondary
// figures go. vectors: its lines and words as plain data, { lines: [ { points: [ [ x, y ] ], width,
// colour, dash, closed } ], texts: [ { x, y, text, size, align, angle, bold } ] } in mm from its top
// left (y down; a text's y its baseline, its angle degrees anticlockwise), for a PDF to draw them as
// lines and text (print-view.js); fillsOnly leaves them out of the SVG, so it's the fills alone (the
// picture under them). Neither has the title (SECTION A-A 1:200): the sheet titles it.
export function sectionSvg( drawing, { scale = 200, exaggeration = 1, label = 'A', standalone = false, tidy = false, fillsOnly = false } = {} ) {

	const k = 1000 / scale;
	const kv = k * exaggeration;
	const { from, to, bottom } = drawing;
	// Labels over their items, stacked where they'd land on each other (staggerLabels): the drawing
	// goes up as far as they do.
	const solidsOf = ( mapAt ) => drawing.fills.filter( fill => fill.of && SOLIDS.includes( fill.kind ) ).map( fill => {

		const points = fill.points.map( p => mapAt( ...p ) );
		return { of: fill.of, x0: Math.min( ...points.map( p => p[ 0 ] ) ), x1: Math.max( ...points.map( p => p[ 0 ] ) ), y0: Math.min( ...points.map( p => p[ 1 ] ) ), y1: Math.max( ...points.map( p => p[ 1 ] ) ) };

	} );
	const overs = drawing.labels.filter( l => l.above && Number.isFinite( l.value ) );
	const stacked = atTop => {

		const mapAt = ( s, level ) => [ MARGIN.left + ( s - from ) * k, MARGIN.top + ( atTop - level ) * kv ];
		const boxes = overs.map( l => {

			const [ ax, ay ] = mapAt( l.at?.[ 0 ] ?? l.s, l.value );
			// Dowels' and rods' labels go clear of the pour they're in too.
			return { x: ax, y: ay, w: String( l.text ).length * TEXT * BOLD_WIDTH, h: TEXT * LINE_HEIGHT, align: l.align, of: l.kind === 'rebar' ? undefined : l.of };

		} );
		return staggerLabels( boxes, { obstacles: solidsOf( mapAt ), gap: LABEL_GAP, x0: MARGIN.left } );

	};
	let top = drawing.top;
	let placedOver = stacked( top );
	const highest = Math.min( Infinity, ...placedOver.map( b => b.y0 ) );
	if ( highest < LABEL_ROOM ) {

		top += ( LABEL_ROOM - highest ) / kv;
		placedOver = stacked( top );

	}

	// Clear of the levels down the left; the sheet wider where one goes further right than the drawing.
	const width = Math.max( MARGIN.left + ( to - from ) * k + MARGIN.right, ...placedOver.map( b => b.x1 + 2 ) );
	const height = MARGIN.top + ( top - bottom ) * kv + MARGIN.bottom;
	const x = s => MARGIN.left + ( s - from ) * k;
	const y = level => MARGIN.top + ( top - level ) * kv;
	const map = ( s, level ) => [ x( s ), y( level ) ];
	const vectors = { lines: [], texts: [] };
	const vline = ( points, style = {}, closed = false ) => vectors.lines.push( { points, width: style.width ?? 0.25, colour: style.colour ?? '#000000', ...style.dash ? { dash: style.dash } : {}, closed } );
	// A text at its point: its baseline, from a middle (dominant-baseline) where it says so.
	const vtext = ( tx, ty, text, size, anchor = 'start', { angle = 0, middle = false, bold = false } = {} ) => vectors.texts.push( { x: tx, y: middle ? ty + size * 0.35 : ty, text: String( text ), size, align: anchor === 'middle' ? 'center' : anchor === 'end' ? 'right' : 'left', angle: - angle, ...bold ? { bold } : {} } );
	const parts = [ `<svg xmlns="http://www.w3.org/2000/svg" class="site-section-svg" viewBox="0 0 ${ f( width ) } ${ f( height ) }" width="${ f( width ) }mm" height="${ f( height ) }mm" role="img" aria-label="${ escape( sectionName( { label } ) ) }" data-scale="${ scale }" data-exaggeration="${ exaggeration }">` ];
	if ( standalone ) parts.push( `<style>${ EXPORT_STYLE }${ fillsOnly ? 'path.xs-fill{stroke:none}' : '' }</style><rect width="100%" height="100%" fill="#fff"/>` );
	// Drawn in the SVG too, unless it's the fills alone.
	const drawn = svg => fillsOnly || parts.push( svg );
	parts.push( '<defs>',
		'<pattern id="ss-soil" patternUnits="userSpaceOnUse" width="3" height="3" patternTransform="rotate(45)"><rect width="3" height="3" class="ss-soil-ground"/><line x1="0" y1="0" x2="0" y2="3" class="ss-hatch"/></pattern>',
		'<pattern id="ss-dug" patternUnits="userSpaceOnUse" width="2" height="2" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="2" class="ss-dug-hatch"/></pattern>',
		'<pattern id="ss-fill" patternUnits="userSpaceOnUse" width="1.6" height="1.6"><rect width="1.6" height="1.6" class="ss-fill-ground"/><circle cx="0.4" cy="0.4" r="0.22" class="ss-dot"/><circle cx="1.2" cy="1.2" r="0.22" class="ss-dot"/></pattern>',
		'<pattern id="ss-concrete" patternUnits="userSpaceOnUse" width="3" height="3"><rect width="3" height="3" class="ss-concrete-ground"/><circle cx="0.7" cy="0.8" r="0.25" class="ss-dot"/><path d="M1.8 2.4l0.6-0.9 0.5 0.9z" class="ss-dot"/></pattern>',
		'<pattern id="ss-bedding" patternUnits="userSpaceOnUse" width="1.2" height="1.2"><rect width="1.2" height="1.2" class="ss-bedding-ground"/><circle cx="0.6" cy="0.6" r="0.18" class="ss-dot"/></pattern>',
		// Existing concrete hatched at 45° (ANSI31), demo hatched red.
		'<pattern id="ss-existing" patternUnits="userSpaceOnUse" width="1.5" height="1.5" patternTransform="rotate(45)"><rect width="1.5" height="1.5" class="ss-existing-ground"/><line x1="0" y1="0" x2="0" y2="1.5" class="ss-existing-hatch"/></pattern>',
		'<pattern id="ss-demo" patternUnits="userSpaceOnUse" width="1.5" height="1.5" patternTransform="rotate(-45)"><rect width="1.5" height="1.5" class="ss-demo-ground"/><line x1="0" y1="0" x2="0" y2="1.5" class="ss-demo-hatch"/></pattern>',
		// Grout: a fine cross-hatch.
		'<pattern id="ss-grout" patternUnits="userSpaceOnUse" width="0.6" height="0.6" patternTransform="rotate(45)"><rect width="0.6" height="0.6" class="ss-grout-ground"/><line x1="0" y1="0" x2="0" y2="0.6" class="ss-grout-hatch"/><line x1="0" y1="0" x2="0.6" y2="0" class="ss-grout-hatch"/></pattern>',
		'</defs>' );

	// Where words already are (tidy): boxes { x0, x1, y0, y1 } in mm, the levels' in the margin first.
	const taken = [];
	const textBox = ( tx, ty, words, size, anchor = 'middle', angle = 0 ) => {

		const w = String( words ).length * size * CHAR_WIDTH;
		const shift = anchor === 'start' ? 0 : anchor === 'end' ? - w : - w / 2;
		const r = angle * Math.PI / 180;
		const corners = [ [ shift, - size / 2 ], [ shift + w, - size / 2 ], [ shift + w, size / 2 ], [ shift, size / 2 ] ].map( ( [ u, v ] ) => [ tx + u * Math.cos( r ) - v * Math.sin( r ), ty + u * Math.sin( r ) + v * Math.cos( r ) ] );
		const xs = corners.map( c => c[ 0 ] ), ys = corners.map( c => c[ 1 ] );
		return { x0: Math.min( ...xs ), x1: Math.max( ...xs ), y0: Math.min( ...ys ), y1: Math.max( ...ys ) };

	};
	const clashes = box => taken.some( t => box.x0 < t.x1 && box.x1 > t.x0 && box.y0 < t.y1 && box.y1 > t.y0 );
	const sparse = tidy && scale >= SPARSE_SCALE;
	const kept = item => ! sparse || ! SECONDARY.test( item.id ?? '' );

	// The level datums: a faint line across at each, its level in the margin.
	const right = x( to );
	parts.push( '<g class="ss-datums">' );
	// With a datum, each level's geodetic EL; all to as many decimals as the finest needs (1 to 3).
	const shownOf = level => drawing.datum === null || drawing.datum === undefined ? level : Math.round( ( level + drawing.datum ) * 1000 ) / 1000;
	const decimals = [ 1, 2, 3 ].find( d => drawing.datums.levels.every( level => Math.abs( Number( shownOf( level ).toFixed( d ) ) - shownOf( level ) ) < 1e-6 ) ) ?? 3;
	for ( const level of drawing.datums.levels ) {

		const yy = y( level );
		const words = shownOf( level ).toFixed( decimals );
		taken.push( textBox( MARGIN.left - 1.5, yy, words, 2, 'end' ) );
		drawn( `<path class="ss-grid${ level === 0 ? ' ss-zero' : '' }" d="M${ f( MARGIN.left ) } ${ f( yy ) }H${ f( right ) }"/>` );
		drawn( `<text class="ss-level" x="${ f( MARGIN.left - 1.5 ) }" y="${ f( yy ) }" text-anchor="end" dominant-baseline="middle" data-level="${ level }">${ words }</text>` );
		vline( [ [ MARGIN.left, yy ], [ right, yy ] ], level === 0 ? { width: 0.15, dash: [ 3, 0.6, 0.4, 0.6 ] } : { width: 0.1, colour: '#dddddd' } );
		vtext( MARGIN.left - 1.5, yy, words, 2, 'end', { middle: true } );

	}

	parts.push( '</g>' );

	for ( const fill of drawing.fills ) {

		const pattern = PATTERNS[ fill.kind ];
		const data = [ fill.member ? ` data-member="${ fill.member }"` : '', fill.cut ? ' data-cut=""' : '', fill.of ? ` data-of="${ escape( fill.of ) }"` : '', fill.material ? ` data-material="${ fill.material }"` : '', fill.epoxied ? ' data-epoxied=""' : '' ].join( '' );
		parts.push( `<path class="xs-fill xs-${ fill.kind }${ fill.beyond ? ' xs-beyond' : '' }"${ pattern ? ` fill="url(#${ pattern })"` : '' }${ data } d="${ pathOf( fill.points.map( p => map( ...p ) ), true ) }"/>` );
		if ( ! UNOUTLINED.includes( fill.kind ) ) vline( fill.points.map( p => map( ...p ) ), { width: 0.18, ...fill.beyond ? { dash: [ 1, 0.6 ] } : {} }, true );

	}

	for ( const line of drawing.lines ) {

		drawn( `<path class="xs-line xs-${ line.kind }${ line.dashed ? ' xs-dashed' : '' }${ line.embedded ? ' xs-embedded' : '' }${ line.epoxied ? ' xs-epoxied' : '' }"${ line.of ? ` data-of="${ escape( line.of ) }"` : '' } d="${ pathOf( line.points.map( p => map( ...p ) ) ) }"/>` );
		const style = { ...LINE_STYLE.line, ...LINE_STYLE[ line.kind ], ...line.epoxied ? LINE_STYLE.epoxied : {} };
		vline( line.points.map( p => map( ...p ) ), line.dashed && ! style.dash ? { ...style, dash: [ 1.5, 1 ] } : style );

	}

	// Dimensions, then the labels; tidy, each one's words go where they don't land on words already
	// placed: a dimension's slid along its line or stood off it, a label's moved up or down, and a
	// label with nowhere to go left out.
	for ( const dim of drawing.dims.filter( kept ) ) {

		const g = dimGeometry( dim, map );
		if ( ! g ) continue;
		let at = [ g.tx, g.ty ];
		if ( tidy ) {

			const [ nx, ny ] = [ Math.sin( g.r ), - Math.cos( g.r ) ];
			const tries = [ [ 0, 0 ], [ 0.25, 0 ], [ - 0.25, 0 ], [ 0, 1 ], [ 0, - 2.2 ], [ 0.25, 1 ], [ - 0.25, 1 ], [ 0.35, 0 ], [ - 0.35, 0 ] ];
			const box = ( [ a, b ] ) => textBox( g.tx + g.ux * a * g.length + nx * b * TEXT, g.ty + g.uy * a * g.length + ny * b * TEXT, dim.text, TEXT, 'middle', g.angle );
			const free = tries.find( t => ! clashes( box( t ) ) ) ?? [ 0, 0 ];
			at = [ g.tx + g.ux * free[ 0 ] * g.length + nx * free[ 1 ] * TEXT, g.ty + g.uy * free[ 0 ] * g.length + ny * free[ 1 ] * TEXT ];
			taken.push( box( free ) );

		}

		drawn( dimSvg( dim, g, at ) );
		for ( const segment of dimSegments( g ) ) vline( segment, { width: 0.15 } );
		vtext( at[ 0 ], at[ 1 ], dim.text, TEXT, 'middle', { angle: g.angle } );

	}

	// What's cut (concrete, existing work, items): a level beside one isn't put over another.
	const solidBoxes = solidsOf( map );
	// Those over their items first, where staggerLabels put them, a leader back to the item where
	// they were moved up off it.
	overs.forEach( ( l, i ) => {

		const b = placedOver[ i ];
		const [ lx, ly ] = [ ( b.x0 + b.x1 ) / 2, ( b.y0 + b.y1 ) / 2 ];
		if ( b.leader ) {

			const [ [ ax, ay ], [ bx, by ] ] = b.leader;
			drawn( `<path class="xs-leader" data-of="${ escape( l.of ?? '' ) }" d="M${ f( ax ) } ${ f( ay ) }L${ f( bx ) } ${ f( by ) }"/>` );
			vline( [ [ ax, ay ], [ bx, by ] ], LINE_STYLE.leader );

		}

		if ( tidy ) taken.push( { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1 } );
		drawn( `<text class="xs-label xs-${ l.kind } xs-staggered" data-id="${ escape( l.id ) }"${ l.value === undefined ? '' : ` data-value="${ l.value }"` } data-row="${ b.row }" x="${ f( lx ) }" y="${ f( ly ) }" text-anchor="middle" dominant-baseline="middle">${ escape( l.text ) }</text>` );
		vtext( lx, ly, l.text, TEXT, 'middle', { middle: true } );

	} );
	for ( const l of drawing.labels.filter( kept ) ) {

		if ( overs.includes( l ) ) continue;

		let [ lx, ly ] = map( l.s, l.y );
		let align = l.align;
		const size = [ 'level', 'anchor', 'water' ].includes( l.kind ) ? 2.2 : TEXT;
		// A level beside what it's of (a bottom, an invert): on its right, else its left, else under it,
		// wherever it's clear of the others cut.
		if ( l.span ) {

			const [ a, b ] = l.span.map( x );
			const gap = lx - b;
			const over = ( tx, ty, anchor ) => {

				const box = textBox( tx, ty, l.text, size, anchor );
				return solidBoxes.some( t => t.of !== l.of && box.x0 < t.x1 && box.x1 > t.x0 && box.y0 < t.y1 && box.y1 > t.y0 );

			};
			const spot = [ [ lx, ly, 'start' ], [ a - gap, ly, 'end' ], [ ( a + b ) / 2, ly + size + 0.6, 'middle' ] ].find( ( [ tx, ty, anchor ] ) => ! over( tx, ty, anchor ) );
			if ( spot ) [ lx, ly, align ] = spot;

		}

		if ( tidy ) {

			const dy = [ 0, - 1, 1, - 2, 2 ].map( k => k * ( size + 0.4 ) ).find( d => ! clashes( textBox( lx, ly + d, l.text, size, align ) ) );
			if ( dy === undefined && ( l.kind === 'note' || l.kind === 'anchor' ) ) continue;
			ly += dy ?? 0;
			taken.push( textBox( lx, ly, l.text, size, align ) );

		}

		drawn( `<text class="xs-label xs-${ l.kind }" data-id="${ escape( l.id ) }"${ l.value === undefined ? '' : ` data-value="${ l.value }"` } x="${ f( lx ) }" y="${ f( ly ) }" text-anchor="${ align }" dominant-baseline="middle">${ escape( l.text ) }</text>` );
		vtext( lx, ly, l.text, size, align, { middle: true } );

	}

	// The chainages along the bottom, the frame's bottom line, and the datum's note.
	const base = y( bottom );
	drawn( `<g class="ss-chainages"><path class="ss-frame" d="M${ f( MARGIN.left ) } ${ f( y( top ) ) }V${ f( base ) }H${ f( right ) }"/>` );
	vline( [ [ MARGIN.left, y( top ) ], [ MARGIN.left, base ], [ right, base ] ] );
	for ( const s of drawing.datums.chainages ) {

		drawn( `<path class="ss-tick" d="M${ f( x( s ) ) } ${ f( base ) }v${ TICK }"/><text class="ss-chainage" x="${ f( x( s ) ) }" y="${ f( base + TICK + TEXT ) }" text-anchor="middle" data-s="${ s }">${ chainageText( s ) }</text>` );
		vline( [ [ x( s ), base ], [ x( s ), base + TICK ] ] );
		vtext( x( s ), base + TICK + TEXT, chainageText( s ), 2, 'middle' );

	}

	drawn( '</g>' );
	// The section's letters at its ends, over the drawing.
	for ( const [ s, anchor ] of [ [ from, 'start' ], [ to, 'end' ] ] ) {

		drawn( `<text class="ss-letter" x="${ f( x( s ) ) }" y="${ f( MARGIN.top - 2 ) }" text-anchor="${ anchor }">${ escape( label ) }</text>` );
		vtext( x( s ), MARGIN.top - 2, label, 5, anchor, { bold: true } );

	}

	// The title, under it, as a drawing has it: SECTION A-A, and its scales.
	const vertical = exaggeration === 1 ? '' : `, V 1:${ scale / exaggeration } (${ exaggeration }:1)`;
	const titleY = base + TICK + TEXT + LINE + 2;
	drawn( `<text class="ss-title" x="${ f( MARGIN.left + ( right - MARGIN.left ) / 2 ) }" y="${ f( titleY ) }" text-anchor="middle"><tspan class="ss-title-name">SECTION ${ escape( label ) }-${ escape( label ) }</tspan><tspan class="ss-title-scale" dx="3">1:${ scale }${ vertical }</tspan></text>` );
	const datum = drawing.datum === null || drawing.datum === undefined ? 'Levels: EL above the site point (EL 0.00). Chainage from A.' : `Levels: geodetic EL (the site point is EL ${ drawing.datum.toFixed( 3 ) }). Chainage from A.`;
	drawn( `<text class="ss-datum" x="${ f( MARGIN.left ) }" y="${ f( titleY + LINE ) }">${ datum }</text>` );
	vtext( MARGIN.left, titleY + LINE, datum, 2 );
	parts.push( '</svg>' );
	return { svg: parts.join( '' ), width, height, vectors };

}

// Where a dimension is drawn, in millimetres: its ends on the drawing (A, B), what it measures (P1,
// P2), its direction (ux, uy) and length, and its words' place (tx, ty) and angle (kept upright, r in
// radians), or null when it's too short to draw.
function dimGeometry( dim, map ) {

	const [ p1, p2, a, b ] = dim.kind === 'h'
		? [ [ dim.from, dim.base[ 0 ] ], [ dim.to, dim.base[ 1 ] ], [ dim.from, dim.at ], [ dim.to, dim.at ] ]
		: [ [ dim.base, dim.from ], [ dim.base, dim.to ], [ dim.at, dim.from ], [ dim.at, dim.to ] ];
	const [ P1, P2, A, B ] = [ p1, p2, a, b ].map( p => map( ...p ) );
	const [ dx, dy ] = [ B[ 0 ] - A[ 0 ], B[ 1 ] - A[ 1 ] ];
	const length = Math.hypot( dx, dy );
	if ( length < 0.5 ) return null;
	let angle = Math.atan2( dy, dx ) * 180 / Math.PI;
	if ( angle > 90 ) angle -= 180;
	if ( angle <= - 90 ) angle += 180;
	const r = angle * Math.PI / 180;
	return { P1, P2, A, B, ux: dx / length, uy: dy / length, length, angle, r, tx: ( A[ 0 ] + B[ 0 ] ) / 2 + Math.sin( r ) * 1.2, ty: ( A[ 1 ] + B[ 1 ] ) / 2 - Math.cos( r ) * 1.2 };

}

// A dimension's lines, as segments [ [ x, y ], [ x, y ] ] (mm): the extension lines from what's
// measured (a gap at it, just past the line), the line, and a tick at each end.
function dimSegments( { P1, P2, A, B, ux, uy } ) {

	const extension = ( P, Q ) => {

		const [ ex, ey ] = [ Q[ 0 ] - P[ 0 ], Q[ 1 ] - P[ 1 ] ];
		const e = Math.hypot( ex, ey );
		if ( e < 1 ) return [];
		const [ nx, ny ] = [ ex / e, ey / e ];
		return [ [ [ P[ 0 ] + nx * 0.6, P[ 1 ] + ny * 0.6 ], [ Q[ 0 ] + nx, Q[ 1 ] + ny ] ] ];

	};

	const tick = ( [ px, py ] ) => {

		const [ tx, ty ] = [ ( ux - uy ) * 0.9, ( uy + ux ) * 0.9 ];
		return [ [ px - tx, py - ty ], [ px + tx, py + ty ] ];

	};

	return [ ...extension( P1, A ), ...extension( P2, B ), [ A, B ], tick( A ), tick( B ) ];

}

// A dimension: extension lines from what's measured, the line with ticks at its ends, and its text
// along it at [ tx, ty ], kept upright (as the pit's section card draws them), in millimetres.
function dimSvg( dim, geometry, [ tx, ty ] ) {

	const d = dimSegments( geometry ).map( ( [ a, b ] ) => `M${ f( a[ 0 ] ) } ${ f( a[ 1 ] ) }L${ f( b[ 0 ] ) } ${ f( b[ 1 ] ) }` ).join( '' );
	const { angle } = geometry;
	return `<g class="xs-dim" data-id="${ escape( dim.id ) }" data-value="${ dim.value }"><path class="xs-dim-line" d="${ d }"/><text class="xs-dim-text" x="${ f( tx ) }" y="${ f( ty ) }" text-anchor="middle" transform="rotate(${ f( angle ) } ${ f( tx ) } ${ f( ty ) })">${ escape( dim.text ) }</text></g>`;

}

// The exported SVG's own style: black on white, as a drawing is printed.
const EXPORT_STYLE = [
	'text{font-family:Arial,Helvetica,sans-serif;fill:#000}',
	'path.xs-fill{stroke:#000;stroke-width:0.18}path.xs-soil,path.xs-dug,path.xs-piled{stroke:none}',
	'.ss-soil-ground{fill:#fff}.ss-hatch{stroke:#999;stroke-width:0.12}.ss-dug-hatch{stroke:#bbb;stroke-width:0.1}',
	'.ss-fill-ground{fill:#fff}.ss-concrete-ground{fill:#eee}.ss-bedding-ground{fill:#fff6d8}.ss-dot{fill:#555}',
	'.ss-existing-ground{fill:#ddd}.ss-existing-hatch{stroke:#555;stroke-width:0.15}.ss-demo-ground{fill:#fde3de}.ss-demo-hatch{stroke:#c0392b;stroke-width:0.15}',
	'path.xs-cut{fill:#fff;stroke:none}path.xs-todo{fill:none}path.xs-steel{fill:#444}path.xs-timber{fill:#c9a36a}path.xs-panel{fill:#e6b52a}path.xs-member{fill:#bbb}path.xs-member[data-member=bond]{fill:#ff7a52}path.xs-member[data-cut]{fill:#000}',
	'path.xs-pipe{fill:#2c9c4a}path.xs-pipe[data-material=rcp]{fill:#999}path.xs-pipe[data-material=hdpe]{fill:#222}path.xs-duct{fill:#c44}path.xs-void{fill:#fff}path.xs-item{fill:#d8e6f5}path.xs-kicker{fill:#ccc}',
	'path.xs-beyond{fill-opacity:0.12;stroke-dasharray:1 0.6}',
	'.ss-grout-ground{fill:#fff}.ss-grout-hatch{stroke:#555;stroke-width:0.08}path.xs-plate{fill:#222}path.xs-bar{fill:#000}',
	'.xs-dowel,.xs-rod{stroke-width:0.35}.xs-rebar{stroke-width:0.25}.xs-nut{stroke-width:0.6}.xs-epoxied{stroke-dasharray:0.8 0.4}.xs-leader{fill:none;stroke:#000;stroke-width:0.12}',
	'.xs-line{fill:none;stroke:#000;stroke-width:0.25}.xs-dashed{stroke-dasharray:1.5 1}.xs-before{stroke-width:0.18}.xs-after{stroke-width:0.4}.xs-surface{stroke-width:0.4}.xs-ground{stroke-width:0.15}.xs-level{stroke-width:0.15}',
	'.xs-groundwater{stroke:#06c}.xs-nodig{stroke:#c30;stroke-dasharray:1 0.5}.xs-free{stroke-width:0.2}.xs-wedge{stroke:#c30;stroke-dasharray:0.6 0.8}',
	'.xs-dim-line{fill:none;stroke:#000;stroke-width:0.15}.xs-dim-text,.xs-label{font-size:2.5px;fill:#000}.xs-label.xs-level,.xs-label.xs-anchor,.xs-label.xs-water{font-size:2.2px}',
	'.ss-grid{stroke:#ddd;stroke-width:0.1}.ss-zero{stroke:#000;stroke-dasharray:3 0.6 0.4 0.6;stroke-width:0.15}.ss-level,.ss-chainage,.ss-datum{font-size:2px}',
	'.ss-frame,.ss-tick{fill:none;stroke:#000;stroke-width:0.25}.ss-letter{font-size:5px;font-weight:700}.ss-title-name{font-size:4px;font-weight:700;text-decoration:underline}.ss-title-scale{font-size:2.5px}',
].join( '' );

// --- the card ----------------------------------------------------------------------------------

// models; getSources(): what's on the site as site-section.js takes it; lineOf( entry ): a section's
// line; onUpdate; toast; terrain (its changes redraw the section).
export function setUpSiteSectionCard( { models, getSources, lineOf, onUpdate, toast, terrain = null, datum = null } ) {

	const saved = read();
	let scale = SCALES.includes( saved.scale ) ? saved.scale : null;
	let exaggeration = EXAGGERATIONS.includes( saved.exaggeration ) ? saved.exaggeration : 1;
	let zoom = 1;
	let view = null; // { entry, drawing, scale }
	let dirty = false;
	let since = 0;
	const cache = new Map(); // entry -> { key, parts } for the P panel's readout

	const card = document.createElement( 'section' );
	card.className = 'section-card site-section-card';
	card.hidden = true;
	card.setAttribute( 'aria-label', 'Section drawing' );
	card.innerHTML = `
		<header>
			<div class="title"></div>
			<label class="pick" title="Scale across, on paper">H <select class="scale">${ SCALES.map( s => `<option value="${ s }">1:${ s }</option>` ).join( '' ) }</select></label>
			<label class="pick" title="Vertical exaggeration: levels drawn this many times the scale across">V <select class="exaggeration">${ EXAGGERATIONS.map( v => `<option value="${ v }">${ v }:1</option>` ).join( '' ) }</select></label>
			<button type="button" class="close" title="Close the section (Esc)" aria-label="Close the section">✕</button>
		</header>
		<p class="where"></p>
		<div class="tools">
			<button type="button" data-zoom="out" title="Zoom out">−</button>
			<button type="button" data-zoom="real" title="At 100 %: a millimetre on paper is a millimetre on the screen">100 %</button>
			<button type="button" data-zoom="in" title="Zoom in">+</button>
			<button type="button" data-zoom="fit" title="Fit the drawing to the card">Fit</button>
			<span class="zoom"></span>
			<button type="button" class="export" title="Save the drawing as an SVG (black on white, to scale in mm)">Export SVG</button>
		</div>
		<div class="drawing" tabindex="0" aria-label="The section, drag to pan, Ctrl + wheel to zoom"></div>
		<details class="parts" open><summary>What it cuts</summary><ul></ul></details>
		<p class="planning">A planning aid, not engineering design: walls, support levels, anchors and pipes are a professional engineer's to design. Ground from the map; levels are metres above the site point.</p>`;
	document.body.append( card );
	const host = card.querySelector( '.drawing' );
	card.querySelector( '.close' ).addEventListener( 'click', () => close() );
	const scaleSelect = card.querySelector( '.scale' );
	const exaggerationSelect = card.querySelector( '.exaggeration' );
	scaleSelect.addEventListener( 'change', () => {

		scale = Number( scaleSelect.value );
		write();
		render();

	} );
	exaggerationSelect.addEventListener( 'change', () => {

		exaggeration = Number( exaggerationSelect.value );
		write();
		render();

	} );
	for ( const button of card.querySelectorAll( '[data-zoom]' ) ) button.addEventListener( 'click', () => {

		const how = button.dataset.zoom;
		if ( how === 'fit' ) fit();
		else setZoom( how === 'real' ? 1 : how === 'in' ? zoom * ZOOM_STEP : zoom / ZOOM_STEP );

	} );
	card.querySelector( '.export' ).addEventListener( 'click', () => exportSvg() );

	// Drag to pan; Ctrl (or a pinch, which the browser gives as Ctrl) and the wheel zoom.
	let drag = null;
	host.addEventListener( 'pointerdown', e => {

		if ( e.button !== 0 ) return;
		drag = { x: e.clientX, y: e.clientY, left: host.scrollLeft, top: host.scrollTop };
		host.setPointerCapture( e.pointerId );

	} );
	host.addEventListener( 'pointermove', e => {

		if ( ! drag ) return;
		host.scrollLeft = drag.left - ( e.clientX - drag.x );
		host.scrollTop = drag.top - ( e.clientY - drag.y );

	} );
	host.addEventListener( 'pointerup', () => {

		drag = null;

	} );
	host.addEventListener( 'wheel', e => {

		if ( ! e.ctrlKey ) return;
		e.preventDefault();
		setZoom( zoom * ( e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP ) );

	}, { passive: false } );

	// Esc closes it (before the library's Esc deselects).
	window.addEventListener( 'keydown', e => {

		if ( ! view || e.code !== 'Escape' || isTyping( e ) ) return;
		if ( document.getElementById( 'help' )?.hidden === false ) return;
		e.stopImmediatePropagation();
		close();

	}, true );

	// Anything changing may change what it cuts.
	for ( const type of [ 'add', 'remove', 'change', 'hide', 'visibility' ] ) models.addEventListener( type, () => {

		dirty = true;
		cache.clear();

	} );
	terrain?.addEventListener?.( 'change', () => {

		dirty = true;
		cache.clear();

	} );
	// The datum set or changed: its levels written again as EL.
	datum?.onChange?.( () => {

		dirty = true;
		cache.clear();

	} );
	onUpdate( dt => {

		since += dt ?? 0;
		if ( ! view || ! dirty || since < REDRAW ) return;
		if ( ! models.entries.includes( view.entry ) ) return close();
		render();

	} );

	function open( entry ) {

		if ( ! entry || entry.kind !== SECTION ) return;
		const changed = view?.entry !== entry;
		view = { entry };
		card.hidden = false;
		layout();
		render();
		if ( changed ) fit( true );

	}

	function close() {

		view = null;
		card.hidden = true;

	}

	function drawingOf( entry, options = {} ) {

		const line = lineOf( entry );
		return { line, drawing: siteSection( line, getSources(), { below: entry.params.below, ...options } ) };

	}

	// Draw it at the scale picked (or the default for its length), and list what it cuts.
	function render() {

		if ( ! view ) return;
		dirty = false;
		since = 0;
		const { entry } = view;
		const length = lineOf( entry ).length;
		const at = scale ?? defaultScale( length );
		const kv = 1000 / at * exaggeration;
		const { line, drawing } = drawingOf( entry, { unit: LINE * 1.1 / kv, levelStep: levelStep( at, exaggeration ) } );
		const { svg, width } = sectionSvg( drawing, { scale: at, exaggeration, label: entry.params.label } );
		Object.assign( view, { drawing, scale: at, width } );
		const left = host.scrollLeft;
		const top = host.scrollTop;
		host.innerHTML = svg;
		applyZoom();
		host.scrollLeft = left;
		host.scrollTop = top;
		clearLabels( host.querySelector( 'svg' ) );
		scaleSelect.value = String( at );
		exaggerationSelect.value = String( exaggeration );
		card.querySelector( '.title' ).textContent = `${ sectionName( entry.params ) } · ${ line.length.toFixed( 1 ) } m`;
		const p = q => `(${ q[ 0 ].toFixed( 1 ) }, ${ q[ 1 ].toFixed( 1 ) })`;
		card.querySelector( '.where' ).textContent = `From A ${ p( line.a ) } to B ${ p( line.b ) } (east, north from the site point), looking ${ looksText( line ) }. A on the left.`;
		// Its levels: above the site point, or geodetic EL with the project's datum.
		const planning = card.querySelector( '.planning' );
		const words = `A planning aid, not engineering design: walls, support levels, anchors and pipes are a professional engineer's to design. Ground from the map; levels are ${ drawing.datum === null || drawing.datum === undefined ? 'metres above the site point' : `geodetic EL (the site point is EL ${ drawing.datum.toFixed( 3 ) })` }.`;
		if ( planning && planning.textContent !== words ) planning.textContent = words;
		const list = card.querySelector( '.parts ul' );
		list.innerHTML = drawing.parts.length
			? drawing.parts.map( part => `<li data-kind="${ part.kind }" data-name="${ escape( part.name ) }"><span class="ch">${ chainageText( part.s0 ) } – ${ chainageText( part.s1 ) }</span> ${ escape( part.name ) } <span class="kind">${ KIND_NAMES[ part.kind ] ?? part.kind }</span></li>` ).join( '' )
			: '<li class="none">Nothing but the ground: draw it across a pit, a trench, a manhole or an item.</li>';
		cache.set( entry, { key: cacheKey( entry ), parts: drawing.parts } );

	}

	// What a section cuts (for its P panel), worked out again only after something changes.
	function partsOf( entry ) {

		const known = cache.get( entry );
		if ( known && known.key === cacheKey( entry ) ) return known.parts;
		const parts = drawingOf( entry ).drawing.parts;
		cache.set( entry, { key: cacheKey( entry ), parts } );
		return parts;

	}

	const cacheKey = entry => JSON.stringify( [ entry.state.east, entry.state.north, entry.state.heading, entry.params ] );

	function setZoom( value ) {

		zoom = Math.min( 8, Math.max( 0.1, value ) );
		applyZoom();

	}

	function applyZoom() {

		const svg = host.querySelector( 'svg' );
		if ( ! svg || ! view ) return;
		const [ , , w, h ] = svg.getAttribute( 'viewBox' ).split( ' ' ).map( Number );
		svg.setAttribute( 'width', String( Math.round( w * PX_PER_MM * zoom ) ) );
		svg.setAttribute( 'height', String( Math.round( h * PX_PER_MM * zoom ) ) );
		card.querySelector( '.zoom' ).textContent = `${ Math.round( zoom * 100 ) } %`;

	}

	// The whole drawing across the card (no bigger than 100 % unless asked).
	function fit( atMost = false ) {

		const svg = host.querySelector( 'svg' );
		if ( ! svg ) return;
		const [ , , w ] = svg.getAttribute( 'viewBox' ).split( ' ' ).map( Number );
		const room = Math.max( 200, host.clientWidth - 4 );
		const value = room / ( w * PX_PER_MM );
		setZoom( atMost ? Math.min( 1, value ) : value );

	}

	// Beside the library, if it's open, at the top.
	function layout() {

		const library = document.getElementById( 'library' );
		const rect = library && library.getClientRects().length ? library.getBoundingClientRect() : null;
		card.style.left = rect && rect.width > 0 && rect.top < 1 && window.innerWidth > 760 ? `${ Math.round( rect.right + 12 ) }px` : '';

	}

	function exportSvg() {

		if ( ! view ) return;
		const { svg } = sectionSvg( view.drawing, { scale: view.scale, exaggeration, label: view.entry.params.label, standalone: true } );
		const url = URL.createObjectURL( new Blob( [ svg ], { type: 'image/svg+xml' } ) );
		const a = document.createElement( 'a' );
		a.href = url;
		a.download = `section-${ view.entry.params.label }-${ view.entry.params.label }.svg`;
		document.body.append( a );
		a.click();
		a.remove();
		setTimeout( () => URL.revokeObjectURL( url ), 1000 );
		toast?.( `Saved ${ a.download } (1:${ view.scale }, mm)` );

	}

	function write() {

		try {

			localStorage.setItem( STORAGE_KEY, JSON.stringify( { scale, exaggeration } ) );

		} catch {

			// Not remembered: private browsing.

		}

	}

	return {
		open,
		close,
		render,
		partsOf,
		isOpen: entry => !! view && ( ! entry || view.entry === entry ),
		get view() {

			return view;

		},
		get element() {

			return card;

		},
		setScale( value, v = exaggeration ) {

			scale = value;
			exaggeration = v;
			render();

		},
	};

}

const KIND_NAMES = { pit: 'excavation', trench: 'trench', manhole: 'structure', item: 'item', pile: 'stockpile', dowels: 'dowels', bars: 'bars', embed: 'anchor rods', grout: 'grout' };

function read() {

	try {

		return JSON.parse( localStorage.getItem( STORAGE_KEY ) ) ?? {};

	} catch {

		return {};

	}

}

// Text that lands on text drawn before it is moved a line off (up, then down), as the pit's section
// card does, in the drawing's own units (mm), once it's on the page.
function clearLabels( svg ) {

	if ( ! svg?.getBoundingClientRect ) return;
	const ctm = svg.getScreenCTM?.();
	const perUnit = ctm ? Math.hypot( ctm.a, ctm.b ) : 1;
	if ( ! ( perUnit > 0 ) ) return;
	const placed = [];
	const hits = r => placed.some( p => r.width > 0 && p.width > 0 && r.left < p.right - 0.5 && r.right > p.left + 0.5 && r.top < p.bottom - 0.5 && r.bottom > p.top + 0.5 );
	// Those stacked over their items (with their leaders) stay put: the others move off them.
	for ( const text of svg.querySelectorAll( '.xs-staggered' ) ) placed.push( text.getBoundingClientRect() );
	for ( const text of svg.querySelectorAll( '.xs-dim-text, .xs-label:not(.xs-staggered)' ) ) {

		const rect = text.getBoundingClientRect();
		const turned = text.getAttribute( 'transform' ) ?? '';
		const step = ( Math.min( rect.width, rect.height ) + 1 ) / perUnit;
		for ( const k of [ 1, - 1, 2, - 2 ] ) {

			if ( ! hits( text.getBoundingClientRect() ) ) break;
			text.setAttribute( 'transform', `translate(0 ${ ( - k * step ).toFixed( 2 ) }) ${ turned }`.trim() );
			if ( ! hits( text.getBoundingClientRect() ) ) break;
			if ( turned ) text.setAttribute( 'transform', turned );
			else text.removeAttribute( 'transform' );

		}

		placed.push( text.getBoundingClientRect() );

	}

}

