import './print-view.css';
import { inUse } from './map-choice.js';
import { CREDITS } from './vancouver/credits.js';
import { Raycaster, Vector2, Vector3 } from 'three';
import { SITE } from './config.js';
import { enuToLocal, localToEnu } from './geo.js';
import { getKind } from './kinds.js';
import { BY_LAYER, COLOURS, draftedLines, draftingLabel, formatLength, isDrafting, measure } from './markup-design.js';
import { SECTION, siteSection } from './site-section.js';
import { sectionSvg } from './site-section-card.js';
import { PAPERS, SCALES, TEXT, WEIGHTS, fitSection, normaliseSheet, pdfName, phaseSheet, sectionSlots, sectionTitle, sheetLayout, sheetPage, sheetSvg, viewportCorners } from './print-sheet.js';
import { sheetPdf } from './pdf-sheet.js';
import { blocks, isTyping } from './walk.js';

// Print sheets (Print on the toolbar, or Ctrl/Cmd+P in the editor, which opens this instead of the
// browser's print): a card to set a sheet up (paper, which way up, scale, the title block's fields,
// the sections to put beside the plan, and which way the sheet is turned), a preview of the sheet as
// it'll print, and Export PDF. While it's open the editor is in plan view and the sheet's viewport is
// drawn on the plan as a frame at the chosen scale: drag it to move what's on the sheet, and its knob
// to turn the sheet (north stays up until it's turned; a turned sheet's north arrow points the true
// way). Add sheet keeps another set-up (sheet 2 of 2 ...); Export PDF writes them all, a page each.
//
// The PDF (pdf-sheet.js, with pdf-lib fetched only now) is made by the app, not the browser's print,
// so 1:100 measures 1:100 on every machine: the title block, frame, grid, scale bar, north arrow,
// markups and dimensions, section lines, outlines of what's placed and the layers' key are vectors
// (print-sheet.js lays them out), as is a CAD underlay's linework and text (cad-underlays.js); under
// them the plan view is a picture (raster: the pits' walls,
// walers and what's placed as the 3D view draws them), rendered at DPI (less on a sheet too big for
// one canvas), tiled when it's bigger than the graphics card can draw at once; the sections are drawn
// (site-section-card.js sectionSvg) at the sheet's scale, or the next that fits beside the plan, their
// lines and words as vectors over a picture of their fills. What's hidden (a layer
// switched off, Before) isn't on it. The sheets are saved with the layout (the `sheets` extra, left
// out until a sheet is set up). With construction phases (layers.js), a sheet can be printed once for
// each phase (One sheet per phase): the Show panel shows each phase in turn while its page is drawn,
// its name after the drawing title, and goes back to what it showed.

// The plan's picture: dots per inch on paper, and the preview's pixels a millimetre (tool default).
const DPI = 200;
const PREVIEW_PX_MM = 1.6;
// The largest picture drawn in one go (px): a tile, at most the graphics card's largest texture.
const TILE = 2048;
// The sections' pictures, dots per inch.
const SECTION_DPI = 300;
// The most pixels a picture is drawn into (one 2D canvas): iPad and iPhone Safari give a blank
// canvas over about 16.7 million, so a big sheet's picture comes down from DPI to fit.
const MAX_CANVAS_PX = 16e6;
// The camera stands this far over the ground for the plan's picture, and sees this far (m).
const ABOVE = 500;
const DEPTH = 5000;
// The preview is drawn again this long (ms) after the last change.
const PREVIEW_DELAY = 250;
// The frame's turn knob, px past the frame's top edge.
const KNOB = 26;
// White on the screen is black on paper; amber darker, to read on white.
const PAPER = { white: '#000000', amber: '#c77700' };
// A drafted line's weights on paper (mm), as a drawing's pens.
const PAPER_WEIGHTS = { thin: 0.18, medium: 0.35, thick: 0.7 };
const OUTLINE = '#2b2b2b';
const SECTION_RED = '#d92d20';
const DEG = Math.PI / 180;

const _v = new Vector3();
const _ndc = new Vector2();

// The editor's: scene, camera, renderer, canvas, models, layout, layers (the Show panel's drawing
// layers), sections (section-lines.js), getPlanView, getGround, sidebar, onUpdate, toast.
export function setUpPrintView( { scene, camera, renderer, canvas, models, layout, layers, sections, getPlanView, getGround, sidebar, onUpdate, toast } ) {

	// The sheets as saved; while there are none, the one being set up (saved once it's changed).
	let sheets = [];
	let draft = null;
	let index = 0;
	let open = false;
	let previewTimer = null;
	const raycaster = new Raycaster();

	const sheet = () => sheets[ index ] ?? draft;
	const today = () => new Date().toISOString().slice( 0, 10 );
	const fresh = ( from = {} ) => normaliseSheet( { ...from, title: { project: SITE.name ?? '', date: today(), ...from.title } } );

	layout.registerExtra( 'sheets', {
		save: () => sheets.length ? sheets.map( s => normaliseSheet( s ) ) : null,
		load: ( data, { merge = false } = {} ) => {

			if ( merge && sheets.length ) return;
			sheets = Array.isArray( data ) ? data.map( s => normaliseSheet( s ) ) : [];
			index = 0;
			draft = null;
			if ( open ) show();

		},
		clear: () => {

			sheets = [];
			draft = null;
			index = 0;
			if ( open ) close();

		},
	} );

	// A change to the sheet showing: kept (the draft becomes sheet 1), saved, and shown (fit: and the
	// plan view zoomed to it).
	function change( patch, fit = false ) {

		const next = normaliseSheet( { ...sheet(), ...patch, title: { ...sheet().title, ...patch.title } } );
		if ( sheets.length ) sheets[ index ] = next;
		else {

			sheets = [ next ];
			draft = null;
			index = 0;

		}

		layout.changed();
		show();
		if ( fit ) fitView();

	}

	// --- the card ---------------------------------------------------------------------------------

	const card = document.createElement( 'section' );
	card.className = 'print-card';
	card.hidden = true;
	card.setAttribute( 'aria-label', 'Print sheet' );
	const paperOptions = Object.keys( PAPERS ).map( name => `<option value="${ name }">${ name }</option>` ).join( '' );
	const scaleOptions = SCALES.map( s => `<option value="${ s }">1:${ s }</option>` ).join( '' );
	const field = ( key, label, wide = false ) => `<label class="${ wide ? 'wide' : '' }"><span>${ label }</span><input type="text" data-title="${ key }" maxlength="${ key === 'notes' ? 300 : 120 }"></label>`;
	card.innerHTML = `
		<header><span class="title">Print sheet</span><button type="button" class="close" aria-label="Close" title="Close (Esc)">×</button></header>
		<div class="sheets"><select class="sheet-pick" aria-label="Sheet"></select><button type="button" class="add-sheet" title="Another sheet, set up as this one: Export PDF writes them all">+ Sheet</button><button type="button" class="remove-sheet" title="Take this sheet out">Remove</button></div>
		<div class="grid">
			<label><span>Paper</span><select class="paper">${ paperOptions }</select></label>
			<label><span>Way up</span><select class="orientation"><option value="landscape">Landscape</option><option value="portrait">Portrait</option></select></label>
			<label><span>Scale</span><select class="scale">${ scaleOptions }</select></label>
			<label><span>Turned (°)</span><input type="number" class="turn" step="1" min="-180" max="180" title="Which way the sheet's up points, clockwise from north: 0 keeps north up"></label>
		</div>
		<div class="grid title-fields">
			${ field( 'project', 'Project', true ) }
			${ field( 'drawing', 'Drawing title', true ) }
			${ field( 'number', 'Drawing no.' ) }
			${ field( 'revision', 'Revision' ) }
			${ field( 'date', 'Date' ) }
			${ field( 'drawnBy', 'Drawn' ) }
			${ field( 'checkedBy', 'Checked' ) }
			${ field( 'notes', 'Notes', true ) }
		</div>
		<div class="section-picks"></div>
		<label class="by-phase" hidden><input type="checkbox"> One sheet per phase <span class="phase-count"></span></label>
		<div class="preview" aria-label="The sheet as it will print"></div>
		<p class="hint">Drag the frame on the plan to move it; its knob turns the sheet.</p>
		<footer><button type="button" class="fit" title="The plan view zoomed to the sheet">Fit view</button><span class="status" aria-live="polite"></span><button type="button" class="export primary">Export PDF</button></footer>`;
	document.body.append( card );
	const $ = selector => card.querySelector( selector );
	const preview = $( '.preview' );
	const status = $( '.status' );

	// The Print button, after Plan O.
	const button = document.createElement( 'button' );
	button.type = 'button';
	button.id = 'print-toggle';
	button.title = 'Print sheet: the plan at a true scale in a title block, as a PDF (Ctrl+P)';
	button.textContent = 'Print';
	( document.getElementById( 'plan-toggle' ) ?? document.getElementById( 'library-toggle' ) )?.after( button );
	button.addEventListener( 'click', () => {

		button.blur();
		if ( open ) close();
		else openCard();

	} );

	// The frame on the plan: the viewport's outline, and a knob to turn it.
	const frame = document.createElementNS( 'http://www.w3.org/2000/svg', 'svg' );
	frame.id = 'print-frame';
	frame.setAttribute( 'aria-hidden', 'true' );
	frame.innerHTML = '<polygon class="area"/><line class="stem"/><circle class="knob" r="7"/><text class="label"></text>';
	// (An <svg> has no hidden property, as HTML elements do: the attribute, which the CSS hides.)
	frame.toggleAttribute( 'hidden', true );
	document.body.append( frame );
	const area = frame.querySelector( '.area' );
	const knob = frame.querySelector( '.knob' );
	const stem = frame.querySelector( '.stem' );
	const frameLabel = frame.querySelector( '.label' );

	$( '.close' ).addEventListener( 'click', close );
	// A new size of sheet or scale: the plan view zoomed to the frame again.
	$( '.paper' ).addEventListener( 'change', e => change( { paper: e.target.value }, true ) );
	$( '.orientation' ).addEventListener( 'change', e => change( { landscape: e.target.value === 'landscape' }, true ) );
	$( '.scale' ).addEventListener( 'change', e => change( { scale: Number( e.target.value ) }, true ) );
	$( '.turn' ).addEventListener( 'change', e => change( { turn: Number( e.target.value ) || 0 } ) );
	for ( const input of card.querySelectorAll( '[data-title]' ) ) input.addEventListener( 'change', () => change( { title: { [ input.dataset.title ]: input.value } } ) );
	$( '.section-picks' ).addEventListener( 'change', e => {

		const labels = [ ...card.querySelectorAll( '.section-picks input:checked' ) ].map( input => input.value );
		if ( e.target.matches( 'input' ) ) change( { sections: labels } );

	} );
	$( '.sheet-pick' ).addEventListener( 'change', e => {

		index = Number( e.target.value );
		show();
		fitView();

	} );
	$( '.add-sheet' ).addEventListener( 'click', () => addSheet() );
	$( '.remove-sheet' ).addEventListener( 'click', () => {

		if ( sheets.length < 2 ) return;
		sheets.splice( index, 1 );
		index = Math.min( index, sheets.length - 1 );
		layout.changed();
		show();

	} );
	$( '.by-phase input' ).addEventListener( 'change', e => change( { byPhase: e.target.checked } ) );
	// Phases added, renamed or taken away: the tick box and the sheets' count follow.
	layers?.onPhasesChange?.( () => {

		if ( open && ! exporting ) show();

	} );
	$( '.fit' ).addEventListener( 'click', () => fitView() );
	$( '.export' ).addEventListener( 'click', () => exportPdf() );
	// Typing in the card moves nothing in the scene.
	card.addEventListener( 'keydown', e => {

		e.stopPropagation();
		if ( e.key === 'Escape' ) close();

	} );

	// Another sheet, set up as this one with the next drawing number.
	function addSheet( patch = {} ) {

		if ( ! sheets.length ) sheets = [ sheet() ];
		const from = sheets[ index ];
		const number = from.title.number.replace( /(\d+)(?!.*\d)/, n => String( Number( n ) + sheets.length ).padStart( n.length, '0' ) );
		sheets.push( normaliseSheet( { ...from, ...patch, title: { ...from.title, number: number === from.title.number ? `${ number }-${ sheets.length + 1 }` : number } } ) );
		index = sheets.length - 1;
		layout.changed();
		show();

	}

	function openCard() {

		if ( ! sheet() ) draft = fresh();
		const plan = getPlanView();
		if ( ! plan.on ) plan.enter();
		// A new sheet: round everything placed (AutoCAD's zoom extents), at the largest scale that
		// takes it all in; with nothing placed, where the plan view looks.
		if ( ! sheets.length && draft.centre.every( v => v === 0 ) ) {

			const box = extents();
			if ( box ) {

				const fits = scale => {

					const { ground } = sheetLayout( { ...draft, scale } );
					return ground.width >= ( box.east1 - box.east0 ) * 1.1 && ground.height >= ( box.north1 - box.north0 ) * 1.1;

				};
				draft = normaliseSheet( { ...draft, centre: [ ( box.east0 + box.east1 ) / 2, ( box.north0 + box.north1 ) / 2 ], scale: SCALES.find( fits ) ?? SCALES[ SCALES.length - 1 ] } );

			} else if ( plan.on ) draft = normaliseSheet( { ...draft, centre: [ plan.view.east, plan.view.north ] } );

		}
		open = true;
		card.hidden = false;
		button.setAttribute( 'aria-pressed', 'true' );
		show();
		fitView();

	}

	// What's placed and shown, as { east0, east1, north0, north1 } on the ground, or null.
	function extents() {

		let box = null;
		for ( const entry of models.entries ) {

			if ( entry.placing || entry.inConfig || models.isHidden( entry ) ) continue;
			const content = entry.pivot.children[ 0 ];
			if ( ! content ) continue;
			content.updateWorldMatrix( true, false );
			const { min, max } = entry.footprint;
			for ( const [ x, z ] of [ [ min.x, min.z ], [ max.x, min.z ], [ max.x, max.z ], [ min.x, max.z ] ] ) {

				const [ e, n ] = onGround( content, x, min.y, z );
				box = box ? { east0: Math.min( box.east0, e ), east1: Math.max( box.east1, e ), north0: Math.min( box.north0, n ), north1: Math.max( box.north1, n ) } : { east0: e, east1: e, north0: n, north1: n };

			}

		}

		return box;

	}

	function close() {

		open = false;
		card.hidden = true;
		frame.toggleAttribute( 'hidden', true );
		button.setAttribute( 'aria-pressed', 'false' );

	}

	// The plan view zoomed so the sheet's viewport fills most of the screen the card and the library
	// leave clear, in the middle of it.
	function fitView() {

		const plan = getPlanView();
		const s = sheet();
		if ( ! plan || ! s ) return;
		const { ground } = sheetLayout( s );
		const turn = Math.abs( s.turn ) * DEG;
		const w = ground.width * Math.abs( Math.cos( turn ) ) + ground.height * Math.abs( Math.sin( turn ) );
		const h = ground.width * Math.abs( Math.sin( turn ) ) + ground.height * Math.abs( Math.cos( turn ) );
		const rect = canvas.getBoundingClientRect();
		const right = open && ! card.hidden ? Math.max( 0, rect.right - card.getBoundingClientRect().left ) : 0;
		const library = document.body.classList.contains( 'library-open' ) ? Math.max( 0, ( document.getElementById( 'library' )?.getBoundingClientRect().right ?? 0 ) - rect.left ) : 0;
		const clear = Math.max( rect.width * 0.3, rect.width - right - library );
		// Metres a pixel that fits it in 85 % of the clear width and of the height.
		const perPx = Math.max( w / ( clear * 0.85 ), h / ( rect.height * 0.85 ) );
		const halfHeight = perPx * rect.height / 2;
		// The clear part's middle is this many pixels right of the screen's.
		const shift = ( library - right ) / 2;
		plan.exit();
		plan.enter( { east: s.centre[ 0 ] - shift * perPx, north: s.centre[ 1 ], halfHeight } );

	}

	// The card's fields as the sheet is, and the preview soon.
	function show() {

		const s = sheet();
		if ( ! s ) return;
		const count = Math.max( 1, sheets.length );
		$( '.sheet-pick' ).innerHTML = Array.from( { length: count }, ( _, i ) => `<option value="${ i }">Sheet ${ i + 1} of ${ count }: ${ escape( ( sheets[ i ] ?? s ).title.number ) }</option>` ).join( '' );
		$( '.sheet-pick' ).value = String( index );
		$( '.remove-sheet' ).disabled = sheets.length < 2;
		$( '.paper' ).value = s.paper;
		$( '.orientation' ).value = s.landscape ? 'landscape' : 'portrait';
		$( '.scale' ).value = String( s.scale );
		if ( document.activeElement !== $( '.turn' ) ) $( '.turn' ).value = String( s.turn );
		for ( const input of card.querySelectorAll( '[data-title]' ) ) if ( document.activeElement !== input ) input.value = s.title[ input.dataset.title ];
		const labels = sectionEntries().map( e => e.params.label );
		$( '.section-picks' ).innerHTML = labels.length
			? `<span>Sections beside the plan</span>${ labels.map( label => `<label><input type="checkbox" value="${ label }"${ s.sections.includes( label ) ? ' checked' : '' }> ${ label }-${ label }</label>` ).join( '' ) }`
			: '<span>No section lines yet: draw one (Section tool) to put it on the sheet.</span>';
		const phaseList = phaseNames();
		$( '.by-phase' ).hidden = phaseList.length === 0;
		$( '.by-phase input' ).checked = s.byPhase === true;
		$( '.by-phase .phase-count' ).textContent = phaseList.length ? `(${ phaseList.length } sheets: ${ phaseList.join( ', ' ) })` : '';
		clearTimeout( previewTimer );
		previewTimer = setTimeout( drawPreview, PREVIEW_DELAY );

	}

	// The project's construction phases, by name in order (none without the Show panel).
	function phaseNames() {

		return ( layers?.phases?.phases ?? [] ).map( phase => phase.name );

	}

	// The pages the sheets make: each sheet once, or once for each phase where it's byPhase, as
	// [ { sheet, phase (an id, or null) } ].
	function pagePlan( list ) {

		const phases = layers?.phases?.phases ?? [];
		return list.flatMap( s => s.byPhase && phases.length ? phases.map( phase => ( { sheet: phaseSheet( s, phase.name ), phase: phase.id } ) ) : [ { sheet: s, phase: null } ] );

	}

	// The Show panel showing a phase (or what it showed, 'restore'), and the ground dug for it: a frame
	// or two for the earthworks to be made again.
	async function showPhase( view ) {

		if ( ! layers?.setView || layers.view === view ) return;
		layers.setView( view );
		for ( let i = 0; i < 3; i ++ ) await new Promise( resolve => requestAnimationFrame( resolve ) );

	}

	function sectionEntries() {

		return models.entries.filter( e => e.kind === SECTION && ! e.placing ).sort( ( a, b ) => a.params.label.localeCompare( b.params.label ) );

	}

	// --- the frame on the plan --------------------------------------------------------------------

	const toScreen = ( east, north ) => {

		const rect = canvas.getBoundingClientRect();
		const local = enuToLocal( east, north, groundAt( east, north ), _v );
		local.project( camera );
		return [ rect.left + ( local.x + 1 ) / 2 * rect.width, rect.top + ( 1 - local.y ) / 2 * rect.height ];

	};
	const toGround = ( x, y ) => {

		const plan = getPlanView();
		const rect = canvas.getBoundingClientRect();
		const view = plan.view;
		const ndcX = ( x - rect.left ) / rect.width * 2 - 1;
		const ndcY = - ( y - rect.top ) / rect.height * 2 + 1;
		return [ view.east + ndcX * view.halfHeight * camera.aspect, view.north + ndcY * view.halfHeight ];

	};

	function placeFrame() {

		const plan = getPlanView();
		const s = sheet();
		const shown = open && !! s && !! plan?.on;
		if ( frame.hasAttribute( 'hidden' ) === shown ) frame.toggleAttribute( 'hidden', ! shown );
		if ( ! shown ) return;
		const corners = viewportCorners( s ).map( ( [ e, n ] ) => toScreen( e, n ) );
		area.setAttribute( 'points', corners.map( p => p.map( v => v.toFixed( 1 ) ).join( ',' ) ).join( ' ' ) );
		// The knob past the middle of the top edge (corners 2 and 3).
		const top = [ ( corners[ 2 ][ 0 ] + corners[ 3 ][ 0 ] ) / 2, ( corners[ 2 ][ 1 ] + corners[ 3 ][ 1 ] ) / 2 ];
		const bottom = [ ( corners[ 0 ][ 0 ] + corners[ 1 ][ 0 ] ) / 2, ( corners[ 0 ][ 1 ] + corners[ 1 ][ 1 ] ) / 2 ];
		const up = [ top[ 0 ] - bottom[ 0 ], top[ 1 ] - bottom[ 1 ] ];
		const length = Math.hypot( ...up ) || 1;
		const k = [ top[ 0 ] + up[ 0 ] / length * KNOB, top[ 1 ] + up[ 1 ] / length * KNOB ];
		knob.setAttribute( 'cx', k[ 0 ].toFixed( 1 ) );
		knob.setAttribute( 'cy', k[ 1 ].toFixed( 1 ) );
		stem.setAttribute( 'x1', top[ 0 ].toFixed( 1 ) );
		stem.setAttribute( 'y1', top[ 1 ].toFixed( 1 ) );
		stem.setAttribute( 'x2', k[ 0 ].toFixed( 1 ) );
		stem.setAttribute( 'y2', k[ 1 ].toFixed( 1 ) );
		frameLabel.setAttribute( 'x', ( corners[ 3 ][ 0 ] + 6 ).toFixed( 1 ) );
		frameLabel.setAttribute( 'y', ( corners[ 3 ][ 1 ] + 16 ).toFixed( 1 ) );
		frameLabel.setAttribute( 'transform', '' );
		frameLabel.textContent = `${ s.paper } 1:${ s.scale }${ s.turn ? `, turned ${ s.turn }°` : '' }`;

	}

	// Dragging the frame moves the sheet's centre; dragging the knob turns it (whole degrees).
	let drag = null;
	for ( const [ target, what ] of [ [ area, 'move' ], [ knob, 'turn' ] ] ) target.addEventListener( 'pointerdown', e => {

		if ( e.button !== 0 ) return;
		e.preventDefault();
		e.stopPropagation();
		target.setPointerCapture( e.pointerId );
		drag = { what, start: toGround( e.clientX, e.clientY ), centre: [ ...sheet().centre ], pointerId: e.pointerId };
		frame.classList.add( 'dragging' );

	} );
	frame.addEventListener( 'pointermove', e => {

		if ( ! drag || e.pointerId !== drag.pointerId ) return;
		const at = toGround( e.clientX, e.clientY );
		const s = sheet();
		if ( drag.what === 'move' ) setLive( { centre: [ drag.centre[ 0 ] + at[ 0 ] - drag.start[ 0 ], drag.centre[ 1 ] + at[ 1 ] - drag.start[ 1 ] ] } );
		else setLive( { turn: Math.round( Math.atan2( at[ 0 ] - s.centre[ 0 ], at[ 1 ] - s.centre[ 1 ] ) / DEG ) } );

	} );
	const endDrag = e => {

		if ( ! drag || e.pointerId !== drag.pointerId ) return;
		drag = null;
		frame.classList.remove( 'dragging' );
		change( {} );

	};
	frame.addEventListener( 'pointerup', endDrag );
	frame.addEventListener( 'pointercancel', endDrag );

	// While dragging: the sheet follows without saving each step.
	function setLive( patch ) {

		const next = normaliseSheet( { ...sheet(), ...patch } );
		if ( sheets.length ) sheets[ index ] = next;
		else draft = next;
		placeFrame();

	}

	onUpdate( () => placeFrame() );

	// Ctrl/Cmd+P in the editor: this card, not the browser's print dialog.
	window.addEventListener( 'keydown', e => {

		if ( e.code !== 'KeyP' || ! ( e.ctrlKey || e.metaKey ) || e.altKey || e.shiftKey || isTyping( e ) || ! models.buildMode ) return;
		e.preventDefault();
		e.stopPropagation();
		if ( ! open ) openCard();

	}, true );

	// --- what's drawn on the sheet ----------------------------------------------------------------

	// The ground under a point (m above the site point), for the frame and the plan's picture.
	function groundAt( east, north ) {

		const from = enuToLocal( east, north, 20000, new Vector3() );
		raycaster.set( from, new Vector3( 0, - 1, 0 ) );
		raycaster.far = Infinity;
		return raycaster.intersectObjects( getGround(), true ).find( blocks )?.point.y ?? 0;

	}

	// A point in an entry's content (its own frame) on the ground: [ east, north ].
	const onGround = ( content, x, y, z ) => {

		const { east, north } = localToEnu( _v.set( x, y, z ).applyMatrix4( content.matrixWorld ) );
		return [ east, north ];

	};

	// The colour something is drawn in on paper: its layer's when it's on one, else `own`.
	const paperColour = ( entry, own ) => layers?.drawingLayerOf( entry )?.colour ?? own;

	// Everything shown, as lines and words on the ground (print-sheet.js drawingOnSheet's `drawing`),
	// sized for the sheet's scale: outlines of what's placed, markups, dimensions and section lines.
	function planDrawing( s ) {

		const mm = s.scale / 1000;
		const lines = [];
		const texts = [];
		const precision = layers?.precision;
		for ( const entry of models.entries ) {

			if ( entry.placing || models.isHidden( entry ) ) continue;
			const content = entry.pivot.children[ 0 ];
			if ( ! content ) continue;
			content.updateWorldMatrix( true, false );
			const kind = getKind( entry.kind );
			if ( entry.kind === 'markup' ) markupOnPaper( entry, content, mm, precision, lines, texts );
			else if ( entry.kind === SECTION ) sectionOnPaper( entry, mm, lines, texts );
			// A kind that draws itself on paper (a CAD underlay's lines and words).
			else if ( kind?.paper ) kind.paper( entry, { lines, texts, mm } );
			// A kind that's only in the plan's picture (an image underlay): nothing drawn over it.
			else if ( kind?.printsAsPicture ) continue;
			else {

				const colour = paperColour( entry, OUTLINE );
				const outline = kind?.resize?.outlines?.( entry.params );
				const shape = kind?.resize?.shape;
				const points = shape === 'points' ? kind.resize.points( entry.params ) : null;
				if ( outline?.top ) {

					// A pit: the top of its cut, and its floor dashed (out of sight, as drawings show it). A
					// rectangle's are { u0, u1, v0, v1 }; a shaped pit's are loops of [ u, v ] points, every
					// piece of each (topLoops, floorLoops).
					const loop = points => points.map( ( [ u, v ] ) => onGround( content, u, 0, - v ) );
					const rect = ( { u0, u1, v0, v1 } ) => loop( [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ] );
					const shaped = Array.isArray( outline.top );
					const tops = shaped ? outline.topLoops ?? [ outline.top ] : [ outline.top ];
					const floors = ! outline.floor ? [] : shaped ? outline.floorLoops ?? [ outline.floor ] : [ outline.floor ];
					for ( const top of tops ) if ( shaped ? top.length > 2 : true ) lines.push( { points: shaped ? loop( top ) : rect( top ), closed: true, width: WEIGHTS.outline, colour } );
					for ( const floor of floors ) if ( shaped ? floor.length > 2 : true ) lines.push( { points: shaped ? loop( floor ) : rect( floor ), closed: true, width: WEIGHTS.dimension, colour, dash: [ 2, 1 ] } );

				} else if ( points?.length > 1 ) {

					// A trench or a row: its line.
					lines.push( { points: points.map( ( [ e, n ] ) => onGround( content, e, 0, - n ) ), width: WEIGHTS.section, colour } );

				} else {

					const { min, max } = entry.footprint;
					lines.push( { points: [ [ min.x, min.z ], [ max.x, min.z ], [ max.x, max.z ], [ min.x, max.z ] ].map( ( [ x, z ] ) => onGround( content, x, min.y, z ) ), closed: true, width: WEIGHTS.outline, colour } );

				}

				// Kinds (pits, trenches, manholes, areas) named in the middle.
				if ( kind ) {

					const { min, max } = entry.footprint;
					const middle = points?.length > 1 ? onGround( content, ...[ points[ Math.floor( points.length / 2 ) ] ].map( ( [ e, n ] ) => [ e, 0, - n ] )[ 0 ] ) : onGround( content, ( min.x + max.x ) / 2, 0, ( min.z + max.z ) / 2 );
					texts.push( { at: middle, text: entry.params?.label || entry.state.name, size: TEXT.normal, colour, align: 'center', halo: true } );

				}

			}

		}

		return { lines, texts };

	}

	// A markup on paper: a dimension's line, extension lines, ticks or arrows and its length along it;
	// an arrow's line and head and its words; a note's dot and words; a drafted shape's lines. Sizes in
	// mm on paper (mm: metres a millimetre).
	function markupOnPaper( entry, content, mm, precision, lines, texts ) {

		const p = entry.params;
		const own = p.colour === BY_LAYER ? layers?.layerColourOf( entry ) ?? '#000000' : PAPER[ p.colour ] ?? COLOURS[ p.colour ] ?? '#000000';
		const colour = own.toLowerCase() === '#f4f7fa' ? '#000000' : own;
		const pts = p.points.map( q => onGround( content, q[ 0 ], q[ 2 ], - q[ 1 ] ) );
		const width = WEIGHTS.dimension;
		const angleOf = ( a, b ) => Math.atan2( b[ 1 ] - a[ 1 ], b[ 0 ] - a[ 0 ] ) / DEG;
		const head = ( tip, from, size ) => {

			const d = Math.hypot( tip[ 0 ] - from[ 0 ], tip[ 1 ] - from[ 1 ] ) || 1;
			const u = [ ( tip[ 0 ] - from[ 0 ] ) / d, ( tip[ 1 ] - from[ 1 ] ) / d ];
			const back = [ tip[ 0 ] - u[ 0 ] * size, tip[ 1 ] - u[ 1 ] * size ];
			const side = [ - u[ 1 ] * size * 0.3, u[ 0 ] * size * 0.3 ];
			lines.push( { points: [ tip, [ back[ 0 ] + side[ 0 ], back[ 1 ] + side[ 1 ] ], [ back[ 0 ] - side[ 0 ], back[ 1 ] - side[ 1 ] ] ], closed: true, width, colour, fill: colour } );

		};
		if ( isDrafting( p.type ) ) {

			// A drafted shape: its lines in its weight, dashed if it is, and its figure in its middle if
			// it's written on it.
			const shapes = draftedLines( p ).map( s => ( { ...s, points: s.points.map( q => onGround( content, q[ 0 ], q[ 2 ], - q[ 1 ] ) ) } ) );
			for ( const { points, closed } of shapes ) lines.push( { points, closed, width: PAPER_WEIGHTS[ p.weight ] ?? PAPER_WEIGHTS.medium, colour, ...p.style === 'dashed' ? { dash: [ 3, 1.5 ] } : {} } );
			if ( p.label && shapes.length ) {

				// A closed one's in its middle, a circle's at its centre, an open one's over its middle
				// point (a line's halfway along it).
				const { points, closed } = shapes[ 0 ];
				const all = p.type === 'circle' ? [ pts[ 0 ] ] : closed ? points : points.length === 2 ? points : [ points[ Math.floor( points.length / 2 ) ] ];
				const at = all.reduce( ( m, q ) => [ m[ 0 ] + q[ 0 ] / all.length, m[ 1 ] + q[ 1 ] / all.length ], [ 0, closed ? 0 : 1.5 * mm ] );
				texts.push( { at, text: draftingLabel( p, precision ), size: TEXT.normal, colour, align: 'center', halo: true } );

			}

			return;

		}

		if ( p.type === 'note' ) {

			const [ at ] = pts;
			const r = 0.8 * mm;
			lines.push( { points: Array.from( { length: 12 }, ( _, i ) => [ at[ 0 ] + r * Math.cos( i * 30 * DEG ), at[ 1 ] + r * Math.sin( i * 30 * DEG ) ] ), closed: true, width, colour, fill: colour } );
			texts.push( { at: [ at[ 0 ], at[ 1 ] + 2 * mm ], text: p.text || 'Note', size: TEXT.normal, colour, align: 'center', halo: true } );
			return;

		}

		if ( p.type === 'arrow' ) {

			const [ tip, end ] = pts;
			lines.push( { points: [ end, tip ], width, colour } );
			head( tip, end, 3 * mm );
			if ( p.text ) texts.push( { at: [ end[ 0 ] + 1 * mm, end[ 1 ] + 1 * mm ], text: p.text, size: TEXT.normal, colour, halo: true } );
			return;

		}

		// A dimension. A height has no length on plan: its figure by its foot.
		const [ a, b ] = pts;
		if ( p.vertical ) {

			texts.push( { at: [ a[ 0 ] + 1.5 * mm, a[ 1 ] ], text: `H ${ formatLength( measure( p ), precision ) }`, size: TEXT.normal, colour, halo: true } );
			return;

		}

		let a2;
		let b2;
		if ( p.axis === 'east' || p.axis === 'north' ) {

			// Linear: the line `offset` north (or east) of A and B's middle, as markup-design.js says.
			const middle = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
			if ( p.axis === 'east' ) [ a2, b2 ] = [ [ a[ 0 ], middle[ 1 ] + p.offset ], [ b[ 0 ], middle[ 1 ] + p.offset ] ];
			else [ a2, b2 ] = [ [ middle[ 0 ] + p.offset, a[ 1 ] ], [ middle[ 0 ] + p.offset, b[ 1 ] ] ];

		} else {

			const d = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
			const left = [ - ( b[ 1 ] - a[ 1 ] ) / d, ( b[ 0 ] - a[ 0 ] ) / d ];
			[ a2, b2 ] = [ a, b ].map( q => [ q[ 0 ] + left[ 0 ] * p.offset, q[ 1 ] + left[ 1 ] * p.offset ] );

		}

		// Extension lines from the points to just past the dimension line, with a gap at the point.
		for ( const [ q, q2 ] of [ [ a, a2 ], [ b, b2 ] ] ) {

			const d = Math.hypot( q2[ 0 ] - q[ 0 ], q2[ 1 ] - q[ 1 ] );
			if ( d < 1e-6 ) continue;
			const u = [ ( q2[ 0 ] - q[ 0 ] ) / d, ( q2[ 1 ] - q[ 1 ] ) / d ];
			const gap = Math.min( d, 1 * mm );
			lines.push( { points: [ [ q[ 0 ] + u[ 0 ] * gap, q[ 1 ] + u[ 1 ] * gap ], [ q2[ 0 ] + u[ 0 ] * 1.5 * mm, q2[ 1 ] + u[ 1 ] * 1.5 * mm ] ], width: 0.18, colour } );

		}

		lines.push( { points: [ a2, b2 ], width, colour } );
		if ( p.ends === 'arrows' ) {

			head( a2, b2, 2.5 * mm );
			head( b2, a2, 2.5 * mm );

		} else {

			// Architectural ticks: 45° slashes 2.5 mm long, heavier.
			const angle = angleOf( a2, b2 ) * DEG + Math.PI / 4;
			const t = [ Math.cos( angle ) * 1.25 * mm, Math.sin( angle ) * 1.25 * mm ];
			for ( const q of [ a2, b2 ] ) lines.push( { points: [ [ q[ 0 ] - t[ 0 ], q[ 1 ] - t[ 1 ] ], [ q[ 0 ] + t[ 0 ], q[ 1 ] + t[ 1 ] ] ], width: 0.5, colour } );

		}

		// The figure over the middle of the line, along it, read from the bottom or the right.
		let angle = angleOf( a2, b2 );
		if ( angle > 90 || angle <= - 90 ) angle += 180;
		const n = [ - Math.sin( angle * DEG ), Math.cos( angle * DEG ) ];
		const middle = [ ( a2[ 0 ] + b2[ 0 ] ) / 2 + n[ 0 ] * 1 * mm, ( a2[ 1 ] + b2[ 1 ] ) / 2 + n[ 1 ] * 1 * mm ];
		texts.push( { at: middle, text: formatLength( measure( p ), precision ), size: TEXT.normal, colour, align: 'center', angle } );

	}

	// A section line on paper: a chain line, heavy at its ends, with an arm and an arrow at each end the
	// way it looks, and its letter by each (A-A).
	function sectionOnPaper( entry, mm, lines, texts ) {

		const line = sections.lineOf( entry );
		const colour = paperColour( entry, SECTION_RED );
		const { a, b, length, dir, normal } = line;
		if ( length < 1e-6 ) return;
		const at = t => [ a[ 0 ] + dir[ 0 ] * t, a[ 1 ] + dir[ 1 ] * t ];
		const end = Math.min( length / 3, Math.max( 1, Math.min( 4, length / 8 ) ) );
		lines.push( { points: [ at( 0 ), at( end ) ], width: 0.7, colour } );
		lines.push( { points: [ at( length - end ), at( length ) ], width: 0.7, colour } );
		lines.push( { points: [ at( end ), at( length - end ) ], width: WEIGHTS.dimension, colour, dash: [ 12, 1.5, 1.5, 1.5 ] } );
		for ( const [ i, p ] of [ a, b ].entries() ) {

			const arm = 8 * mm;
			const tip = [ p[ 0 ] + normal[ 0 ] * arm, p[ 1 ] + normal[ 1 ] * arm ];
			lines.push( { points: [ p, tip ], width: 0.5, colour } );
			const back = [ tip[ 0 ] - normal[ 0 ] * 3 * mm, tip[ 1 ] - normal[ 1 ] * 3 * mm ];
			const side = [ - normal[ 1 ] * 1 * mm, normal[ 0 ] * 1 * mm ];
			lines.push( { points: [ tip, [ back[ 0 ] + side[ 0 ], back[ 1 ] + side[ 1 ] ], [ back[ 0 ] - side[ 0 ], back[ 1 ] - side[ 1 ] ] ], closed: true, width: 0.25, colour, fill: colour } );
			// Its letter just beyond the arrow, out past the line's end.
			const out = i === 0 ? - 1 : 1;
			texts.push( { at: [ tip[ 0 ] + ( normal[ 0 ] * 2 + dir[ 0 ] * out * 2.5 ) * mm, tip[ 1 ] + ( normal[ 1 ] * 2 + dir[ 1 ] * out * 2.5 - 1.7 ) * mm ], text: entry.params.label, size: TEXT.large, bold: true, colour, align: 'center' } );

		}

	}

	// The layers on the sheet, for its key: those of your own that are shown (not a CAD drawing's).
	const layerKey = () => ( layers?.drawing.layers ?? [] ).filter( layer => layer.shown && ! layer.group ).map( ( { name, colour } ) => ( { name, colour } ) );

	// A sheet as a page (print-sheet.js), with the plan's picture (at dpi) and the sections' pictures.
	async function pageFor( s, number, count, dpi = DPI ) {

		const page = sheetPage( s, { number, count, drawing: planDrawing( s ), key: layerKey(), credits: inUse.own ? `Map: ${ CREDITS.map( c => c.text ).join( ', ' ) }` : '' } );
		const picture = planPicture( s, dpi );
		const { viewport: v } = page.layout;
		page.images.push( { bytes: picture.bytes, url: picture.url, type: 'jpg', x: v.x, y: v.y, w: v.w, h: v.h } );
		page.planDpi = picture.dpi;
		const entries = s.sections.map( label => sectionEntries().find( e => e.params.label === label ) ).filter( Boolean );
		const slots = sectionSlots( page.layout, entries.length );
		for ( const [ i, entry ] of entries.entries() ) {

			const drawing = siteSection( sections.lineOf( entry ), sections.sources(), { below: entry.params.below } );
			const label = entry.params.label;
			const fitted = fitSection( slots[ i ], scale => sectionSvg( drawing, { scale, label, tidy: true } ), s.scale );
			// Its fills (the soil's hatching, the walls, pipes) as a picture, and its lines and words
			// over them as the PDF's own lines and text, at their size on the sheet; its own title
			// goes: the sheet titles it in words (sectionTitle) under it.
			const { svg, width, height, vectors } = sectionSvg( drawing, { scale: fitted.scale, label, standalone: true, tidy: true, fillsOnly: true } );
			const image = await svgPicture( svg.replace( /<text class="ss-title"[^>]*>.*?<\/text>/, '' ), fitted.w, fitted.h, dpi === DPI ? SECTION_DPI : dpi );
			page.images.push( { ...image, type: 'png', x: fitted.x, y: fitted.y, w: fitted.w, h: fitted.h } );
			const k = fitted.w / width;
			const mm = v => Math.round( v * 1000 ) / 1000;
			const at = ( [ px, py ] ) => [ mm( fitted.x + px * k ), mm( fitted.y + ( height - py ) * k ) ];
			for ( const line of vectors.lines ) page.lines.push( { ...line, points: line.points.map( at ), width: line.width * k, ...line.dash ? { dash: line.dash.map( d => d * k ) } : {} } );
			for ( const text of vectors.texts ) {

				const [ tx, ty ] = at( [ text.x, text.y ] );
				page.texts.push( { ...text, x: tx, y: ty, size: text.size * k, colour: '#000000' } );

			}

			const title = sectionTitle( label, fitted );
			page.lines.push( ...title.lines );
			page.texts.push( ...title.texts );

		}

		return page;

	}

	// The plan view of the sheet's viewport rendered as a picture: the camera straight down over its
	// middle, turned as the sheet is, orthographic to exactly its ground, tile by tile into one canvas.
	// Markups and section lines are left out of it (they're drawn as lines over it), as is what's
	// selected. { bytes (JPEG, for the PDF), url (for the preview), width, height }.
	function planPicture( s, asked ) {

		const { viewport: v, ground } = sheetLayout( s );
		const dpi = fittedDpi( v.w, v.h, asked );
		const width = Math.max( 1, Math.round( v.w / 25.4 * dpi ) );
		const height = Math.max( 1, Math.round( v.h / 25.4 * dpi ) );
		const out = document.createElement( 'canvas' );
		out.width = width;
		out.height = height;
		const context = out.getContext( '2d' );
		const tile = Math.min( TILE, renderer.capabilities.maxTextureSize );
		const selection = sidebar.getSelection();
		sidebar.deselect();
		const drawn = models.entries.filter( e => ( e.kind === 'markup' || e.kind === SECTION || getKind( e.kind )?.paper ) && e.pivot.visible );
		for ( const e of drawn ) e.pivot.visible = false;
		const was = {
			size: renderer.getSize( new Vector2() ),
			ratio: renderer.getPixelRatio(),
			position: camera.position.clone(),
			quaternion: camera.quaternion.clone(),
			fog: scene.fog,
		};
		try {

			renderer.setPixelRatio( 1 );
			scene.fog = null;
			enuToLocal( s.centre[ 0 ], s.centre[ 1 ], groundAt( ...s.centre ) + ABOVE, camera.position );
			camera.rotation.set( - Math.PI / 2, Math.PI - s.turn * DEG, 0, 'YXZ' );
			camera.updateMatrixWorld();
			const perPx = ground.width / width;
			for ( let y0 = 0; y0 < height; y0 += tile ) for ( let x0 = 0; x0 < width; x0 += tile ) {

				const w = Math.min( tile, width - x0 );
				const h = Math.min( tile, height - y0 );
				renderer.setSize( w, h, false );
				camera.projectionMatrix.makeOrthographic( - ground.width / 2 + x0 * perPx, - ground.width / 2 + ( x0 + w ) * perPx, ground.height / 2 - y0 * perPx, ground.height / 2 - ( y0 + h ) * perPx, 1, DEPTH );
				camera.projectionMatrixInverse.copy( camera.projectionMatrix ).invert();
				renderer.render( scene, camera );
				context.drawImage( renderer.domElement, 0, 0, w, h, x0, y0, w, h );

			}

		} finally {

			for ( const e of drawn ) e.pivot.visible = true;
			scene.fog = was.fog;
			renderer.setPixelRatio( was.ratio );
			renderer.setSize( was.size.x, was.size.y );
			camera.position.copy( was.position );
			camera.quaternion.copy( was.quaternion );
			camera.updateProjectionMatrix();
			camera.updateMatrixWorld();
			if ( selection.length ) sidebar.setSelection( selection );

		}

		const url = out.toDataURL( 'image/jpeg', 0.88 );
		return { bytes: dataBytes( url ), url, width, height, dpi };

	}

	// The dots per inch a picture w x h mm is drawn at: dpi, or less where that would be more pixels
	// than a canvas can hold (MAX_CANVAS_PX), to a whole number.
	function fittedDpi( w, h, dpi ) {

		const px = ( w / 25.4 * dpi ) * ( h / 25.4 * dpi );
		return px <= MAX_CANVAS_PX ? dpi : Math.floor( dpi * Math.sqrt( MAX_CANVAS_PX / px ) );

	}

	// An SVG (a section's drawing) as a PNG picture w x h mm at dpi.
	async function svgPicture( svg, w, h, dpi ) {

		const image = new Image();
		const url = URL.createObjectURL( new Blob( [ svg ], { type: 'image/svg+xml' } ) );
		try {

			image.src = url;
			await image.decode();
			const c = document.createElement( 'canvas' );
			const fitted = fittedDpi( w, h, dpi );
			c.width = Math.max( 1, Math.round( w / 25.4 * fitted ) );
			c.height = Math.max( 1, Math.round( h / 25.4 * fitted ) );
			const context = c.getContext( '2d' );
			context.fillStyle = '#fff';
			context.fillRect( 0, 0, c.width, c.height );
			context.drawImage( image, 0, 0, c.width, c.height );
			const data = c.toDataURL( 'image/png' );
			return { bytes: dataBytes( data ), url: data };

		} finally {

			URL.revokeObjectURL( url );

		}

	}

	// --- the preview and the PDF --------------------------------------------------------------------

	let previewing = 0;
	async function drawPreview() {

		const s = sheet();
		if ( ! open || ! s ) return;
		const ticket = ++ previewing;
		const list = sheets.length ? sheets : [ s ];
		const page = await pageFor( s, index + 1, list.length, PREVIEW_PX_MM * 25.4 );
		if ( ticket !== previewing ) return;
		preview.innerHTML = sheetSvg( page );

	}

	let exporting = false;
	async function exportPdf() {

		if ( exporting || ! sheet() ) return null;
		exporting = true;
		status.textContent = 'Making the PDF…';
		try {

			const list = sheets.length ? sheets : [ sheet() ];
			const plan = pagePlan( list );
			const pages = [];
			const viewWas = layers?.view;
			try {

				for ( const [ i, { sheet: s, phase } ] of plan.entries() ) {

					if ( phase ) await showPhase( phase );
					else if ( viewWas !== undefined ) await showPhase( viewWas );
					pages.push( await pageFor( s, i + 1, plan.length ) );

				}

			} finally {

				if ( viewWas !== undefined ) await showPhase( viewWas );

			}

			const lib = await import( 'pdf-lib' );
			const first = list[ 0 ];
			const bytes = await sheetPdf( pages, lib, { title: `${ first.title.project } ${ first.title.drawing }`.trim(), subject: 'A planning layout from World Drive Build: a layout to talk about, not a design.' } );
			const link = document.createElement( 'a' );
			link.href = URL.createObjectURL( new Blob( [ bytes ], { type: 'application/pdf' } ) );
			link.download = pdfName( first );
			link.click();
			setTimeout( () => URL.revokeObjectURL( link.href ), 5000 );
			// The dpi the plan's picture came out at: DPI, or less on a big sheet (MAX_CANVAS_PX).
			const least = Math.min( ...pages.map( page => page.planDpi ?? DPI ) );
			status.textContent = `${ pages.length === 1 ? '1 sheet' : `${ pages.length } sheets` } saved as ${ link.download } (plan picture at ${ least } dpi)`;
			return bytes;

		} catch ( err ) {

			console.error( err );
			status.textContent = `Couldn't make the PDF: ${ err.message }`;
			return null;

		} finally {

			exporting = false;

		}

	}

	const api = {
		open: openCard,
		close,
		get isOpen() {

			return open;

		},
		// The sheet showing (a copy), all the saved ones, and changing it.
		get sheet() {

			return sheet() && structuredClone( sheet() );

		},
		get sheets() {

			return structuredClone( sheets );

		},
		set: patch => change( patch ),
		addSheet,
		exportPdf,
		fitView,
		// The frame's corners on the screen, for tests.
		frameCorners: () => sheet() ? viewportCorners( sheet() ).map( ( [ e, n ] ) => toScreen( e, n ) ) : [],
		// The sheet's lines and words over the plan's picture (markups, outlines...), for tests.
		drawing: () => sheet() ? planDrawing( sheet() ) : null,
		card,
	};
	if ( window.twin ) window.twin.print = api;
	return api;

}

const escape = text => String( text ).replace( /[&<>"']/g, c => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' } )[ c ] );

// A data: URL's bytes.
function dataBytes( url ) {

	const binary = atob( url.slice( url.indexOf( ',' ) + 1 ) );
	const bytes = new Uint8Array( binary.length );
	for ( let i = 0; i < binary.length; i ++ ) bytes[ i ] = binary.charCodeAt( i );
	return bytes;

}
