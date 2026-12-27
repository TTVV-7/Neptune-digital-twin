// The Controls panel, bottom right: the keys and mouse moves for what you're doing right now
// (walking, flying, the library, placing, drawing an area or a row, an item selected, driving, digging),
// changing as that changes. It folds away to a small Controls button; whether it's open is
// remembered in this browser. It opens by itself on a first visit, except on a phone, where it
// starts as the button. H (or its All controls button) opens the full help. The Show panel
// (layers.js) stands on top of it, in the same column (stack()), and is placed with it.

import { BUILD_APP } from './product.js';
import { getKind, resizeShape } from './kinds.js';
import { SITE } from './config.js';
import { asMapped, inUse } from './map-choice.js';

const STORAGE_KEY = 'neptune-twin.legend';
// Narrower than this (px) counts as a phone: the panel starts folded away.
const PHONE_WIDTH = 700;
// Space (px) kept between the panel and the screen's edges and anything it steps round.
const GAP = 8;
const EDGE = 12;
// Squeezed shorter than this (px), the panel scrolls; with less room still it folds to its button.
const MIN_HEIGHT = 140;
const KEYS_TOAST_TIME = 4000;
// Toasts (Undo, Before / After...) sit this high (px) off the bottom, in the middle (.toast in
// style.css), and are about this tall. They move left of the panels where the panels come down
// that far, if that leaves them at least TOAST_ROOM px, or else up over them if the panels are
// low down (their buttons, on a phone).
const TOAST_BOTTOM = 128;
const TOAST_HEIGHT = 64;
const TOAST_ROOM = 320;

// A row is [ chips, text ]. A chip is a key, or a mouse move written with a leading '~'; '/' and
// '+' go between chips as they are.
const DRIVE = [
	[ [ 'W', '/', 'S' ], 'Gas · brake, hold S to reverse' ],
	[ [ 'A', '/', 'D' ], 'Steer' ],
	[ [ 'Shift' ], 'Boost' ],
	[ [ 'Space' ], 'Hop' ],
	[ [ 'R' ], 'Stuck? Back on the ground' ],
	[ [ 'C' ], 'Camera: chase or driver\'s seat' ],
	[ [ '~Wheel' ], 'Camera nearer or farther' ],
	[ [ 'V', '/', 'Esc' ], 'Get out' ],
];

const EXCAVATOR = [
	[ [ 'Space' ], 'Dig (hold), or hold the mouse button' ],
	[ [ 'Q', '/', 'E' ], 'Swing' ],
	[ [ 'R', '/', 'F' ], 'Reach, or the wheel' ],
	[ [ 'X' ], 'Dump side' ],
	[ [ 'W', 'A', 'S', 'D' ], 'Drive the tracks' ],
	[ [ 'C' ], 'Camera' ],
	[ [ 'V', '/', 'Esc' ], 'Get out' ],
];

// controls, driver, models: the walk controller, race mode and what's placed. getSidebar: the
// library sidebar, once loaded. getDriving: what V does (drive-prompt.js), once loaded.
// getLayers: the Show panel, once loaded. toggleHelp: shows or hides the full help.
export function createLegend( { controls, driver, player, models, getSidebar, getDriving, getLayers, getUnderground, getSeeBelow, toggleHelp } ) {

	const root = document.getElementById( 'legend' );
	const openButton = root.querySelector( '.legend-open' );
	const panel = root.querySelector( '.legend-panel' );
	const mode = panel.querySelector( '.mode' );
	const rows = panel.querySelector( '.rows' );
	const note = panel.querySelector( '.note' );
	const library = document.getElementById( 'library' );
	const obstacles = [ 'hint', 'drive-prompt', 'drive-hud', 'library', 'library-toggle' ].map( id => document.getElementById( id ) );
	// Without a mouse (a phone or tablet), mouse moves aren't listed and clicks are taps.
	const mouse = window.matchMedia( '(any-pointer: fine)' ).matches;

	const saved = storage( () => localStorage.getItem( STORAGE_KEY ) );
	let open = saved ? saved === 'open' : window.innerWidth >= PHONE_WIDTH;
	let shown = '';
	// Opened by hand while there's no room for it (a phone with the P panel open): it then stays
	// open over the P panel, until there's room again.
	let insist = false;
	// The panel standing on top of this one (stack()), as { root, panel, button, open, insist }.
	let other = null;
	// Both folded to their buttons for now, without changing what's saved or wanted: a section's
	// cut-away needs the room (excavation-section.js). Opening either by hand lets go.
	let held = false;

	function hold( value ) {

		held = value;
		update();

	}

	function setOpen( value ) {

		if ( value ) held = false;
		open = value;
		insist = value;
		storage( () => localStorage.setItem( STORAGE_KEY, open ? 'open' : 'closed' ) );
		update();

	}

	openButton.addEventListener( 'click', () => setOpen( true ) );
	panel.querySelector( '.hide' ).addEventListener( 'click', () => setOpen( false ) );
	panel.querySelector( '.all' ).addEventListener( 'click', () => toggleHelp() );

	// What the player is doing, as { title, rows, note }. In plan view (plan-view.js) the mouse and
	// the keys that move pan the plan, and O goes back to 3D.
	function current() {

		const doing = activity();
		if ( ! controls.plan || driver.active ) return doing;
		const rows = doing.rows.map( ( [ chips, text ] ) => [ chips, text === 'Look around' || text === 'Move' ? 'Pan' : text ] );
		if ( ! rows.some( ( [ chips ] ) => chips[ 0 ] === 'O' || chips[ 0 ] === '0' ) ) rows.push( controls.plan.on ? [ [ 'O' ], 'Back to the 3D view' ] : [ [ '0' ], 'Back to the 3D view' ] );
		return { ...doing, rows };

	}

	function activity() {

		if ( driver.active ) {

			const name = driver.entry?.state.name ?? '';
			return { title: `Driving ${ name }`.trim(), rows: driver.machine ? EXCAVATOR : DRIVE };

		}

		const sidebar = getSidebar();
		const line = sidebar?.getLine();
		if ( line ) return lineRows( line );
		// A tool that says what it does itself (a markup, markups.js), given how the pointer clicks.
		const own = sidebar?.getTool?.()?.legend?.( { click, mouse } );
		if ( own ) return own;
		const tool = library.querySelector( '.card.tool.active' );
		if ( tool ) return drawingRows( tool.querySelector( '.name' )?.textContent ?? '' );
		if ( library.classList.contains( 'placing' ) ) return placingRows( models.entries.find( entry => entry.placing )?.state.name ?? '' );
		const several = sidebar?.getSelection?.() ?? [];
		if ( several.length > 1 ) return groupRows( several.length );
		const selected = sidebar?.getSelected();
		if ( selected ) return selectedRows( selected );
		if ( sidebar?.isOpen() ) return libraryRows();
		if ( controls.plan ) return planRows();
		return controls.mode === 'walk' ? walkRows() : flyRows();

	}

	const click = mouse ? 'Click' : 'Tap';
	const look = () => controls.locked
		? [ [ [ '~Mouse' ], 'Look around' ], [ [ 'Esc' ], 'Free the mouse' ] ]
		: mouse ? [ [ [ '~Click' ], 'Look · Esc frees the mouse' ], [ [ '~Right-drag' ], 'Look around' ] ] : [];
	const zoom = mouse ? [ [ [ '~Wheel' ], 'Zoom to the cursor' ] ] : [];

	function driveRow() {

		const target = getDriving()?.target();
		return [ [ 'V' ], target ? `Drive the ${ target.entry.state.name }` : 'Drive a pickup' ];

	}

	// Before / After (layers.js).
	function beforeRow() {

		const layers = getLayers();
		// With construction phases, B steps Before, each phase, All.
		if ( layers?.phases?.phases.length ) return [ [ 'B' ], 'Step: before, each phase, all (Shift+B back)' ];
		return [ [ 'B' ], layers?.before ? 'After: show your changes again' : SITE.blank ? 'Before: the blank ground' : `Before: ${ asMapped() }` ];

	}

	// Only with Google's tiles, where there's ground to be under.
	function undergroundRows() {

		const underground = getUnderground?.();
		if ( ! underground ) return [];
		return [ [ [ 'U' ], underground.on ? `Underground is on: U puts ${ inUse.own ? 'the' : 'Google\'s' } ground back` : 'See underground: into your own models' ] ];

	}

	// See below ground (see-below.js): the ground see-through, on the map or a blank site.
	function seeBelowRows() {

		const seeBelow = getSeeBelow?.();
		if ( ! seeBelow || ! ( BUILD_APP || seeBelow.on || seeBelow.anyBelow ) ) return [];
		const rows = [ [ [ 'I' ], seeBelow.on ? 'Below ground is shown: I makes the ground solid' : 'Below ground: see through the ground' ] ];
		if ( seeBelow.on ) rows.push( [ [ 'Shift', '+', 'I' ], seeBelow.lines ? 'Below ground: no outlines' : 'Below ground: outline what\'s under it' ] );
		return rows;

	}

	function walkRows() {

		return { title: 'Walking', rows: [
			[ [ 'W', 'A', 'S', 'D' ], 'Move · Shift runs' ],
			[ [ 'Space' ], 'Jump' ],
			[ [ 'C' ], player?.thirdPerson ? 'Camera: first person' : 'Camera: third person' ],
			[ [ 'K' ], `Character: ${ player?.character?.name ?? '' }` ],
			[ [ 'F' ], 'Fly' ],
			...look(),
			...zoom,
			driveRow(),
			beforeRow(),
			...undergroundRows(),
			...seeBelowRows(),
			[ [ 'M' ], 'Measure' ],
			[ [ 'O' ], 'Plan view (top down)' ],
			...cubeRows(),
			[ [ 'L' ], 'Library: place equipment' ],
		] };

	}

	function flyRows() {

		return { title: 'Flying', rows: [
			[ [ 'W', 'A', 'S', 'D' ], 'Move · Shift for faster' ],
			[ [ 'E', '/', 'Q' ], 'Up · down' ],
			[ [ 'F' ], 'Walk on the ground' ],
			...look(),
			...zoom,
			[ [ 'G' ], controls.ghost ? 'Ghost is on: G to bump into walls' : 'Ghost: fly through walls' ],
			driveRow(),
			beforeRow(),
			...undergroundRows(),
			...seeBelowRows(),
			[ [ 'M' ], 'Measure' ],
			[ [ 'O' ], 'Plan view (top down)' ],
			...cubeRows(),
			[ [ 'L' ], 'Library: place equipment' ],
		] };

	}

	// The view cube's keys (view-cube.js).
	function cubeRows() {

		return [ [ [ '1', '/', '2', '/', '3', '/', '4' ], 'Front, right, back, left elevation' ], [ [ '5', '/', '6' ], 'Top (plan) · bottom' ], [ [ '0' ], 'Home: the 3D view you came from' ] ];

	}

	// Plan view (plan-view.js): straight down, north up, the grid in metres east and north. An
	// elevation or the bottom (the view cube's): levels across, a section through the middle.
	function planRows() {

		if ( ! controls.plan.on ) {

			const elevation = controls.plan.elevation;
			return { title: elevation ? `${ controls.plan.face[ 0 ].toUpperCase() }${ controls.plan.face.slice( 1 ) } elevation` : 'Bottom view', rows: [
				[ [ '~Drag' ], 'Empty space: pan' ],
				...mouse ? [ [ [ '~Right-drag' ], 'Pan, anywhere' ] ] : [],
				...mouse ? [ [ [ '~Wheel' ], 'Zoom about the cursor' ] ] : [],
				[ [ 'W', 'A', 'S', 'D' ], 'Pan · Shift for faster' ],
				[ [ 'Q', '/', 'E' ], 'Zoom out · in' ],
				...elevation ? [ [ [ '[', '/', ']' ], 'Turn to the next side' ] ] : [],
				[ [ 'M' ], 'Measure: a height, across and the slope' ],
				...cubeRows(),
				[ [ 'O' ], 'Plan view' ],
				...seeBelowRows(),
			], note: elevation
				? 'Levels are above the site point (EL with a datum). Only the section either side of the middle is shown. A drag moves an item sideways (and up or down, if it isn\'t on the ground); its handles are in plan view and 3D.'
				: 'Looking up from under the ground, north up the screen.' };

		}

		return { title: 'Plan view', rows: [
			[ [ '~Drag' ], 'The ground: pan' ],
			...mouse ? [ [ [ '~Right-drag' ], 'Pan, anywhere' ] ] : [],
			...mouse ? [ [ [ '~Wheel' ], 'Zoom about the cursor' ] ] : [],
			[ [ 'W', 'A', 'S', 'D' ], 'Pan · Shift for faster' ],
			[ [ 'Q', '/', 'E' ], 'Zoom out · in' ],
			[ [ 'M' ], 'Measure' ],
			[ [ 'O' ], 'Back to the 3D view' ],
			[ [ '1', '/', '2', '/', '3', '/', '4' ], 'Elevations · 6 bottom' ],
			...seeBelowRows(),
			driveRow(),
			beforeRow(),
			[ [ 'L' ], 'Library: place equipment' ],
		], note: 'The grid is in metres east and north of the site point, as on Claude\'s view_site.' };

	}

	// The keys for copy, paste and the rest: Ctrl, or ⌘ on a Mac.
	const mod = /Mac|iPhone|iPad/.test( navigator.platform ?? '' ) ? '⌘' : 'Ctrl';

	// Several selected together (sidebar.js).
	function groupRows( n ) {

		return { title: `Selected: ${ n } items`, rows: [
			[ [ '~Drag' ], 'One of them: move them all' ],
			[ [ '~Drag' ], 'The round handle: rotate them about their middle' ],
			[ [ 'R', '/', 'Shift', '+', 'R' ], 'Turn them 15°' ],
			[ [ 'Shift', '+', `~${ click }` ], 'Add another, or take one out' ],
			[ [ mod, '+', 'C' ], 'Copy · X cut · V paste at the pointer (opens the library)' ],
			[ [ mod, '+', 'D' ], 'Duplicate them' ],
			[ [ mod, '+', 'L' ], 'Lock them, or unlock them' ],
			[ [ 'Delete' ], 'Delete them' ],
			[ [ mod, '+', 'Z' ], 'Undo · Shift+Z redo' ],
			[ [ 'P' ], 'What they are, and changes to them all' ],
			[ [ 'Esc' ], 'Deselect' ],
		] };

	}

	function libraryRows() {

		return { title: 'Library', rows: [
			[ [ `~${ click }` ], 'An item, then the ground: place it' ],
			...mouse ? [ [ [ '~Drag' ], 'An item onto the map: place it' ] ] : [],
			[ [ `~${ click }` ], 'A tool, then drag on the ground: draw an area' ],
			[ [ '~Row' ], 'On a card: draw a line to place many' ],
			[ [ `~${ click }` ], 'Something placed: select it' ],
			[ [ '~Drag' ], 'Something placed: move it' ],
			...mouse ? [ [ [ 'Shift', '+', '~Drag' ], 'On the ground: select a box' ] ] : [ [ [ '~Select' ], 'Then drag: select a box' ] ],
			[ [ mod, '+', 'A' ], 'Select all · V paste · Z undo' ],
			...mouse ? [ [ [ '~Right-drag' ], 'Look around' ] ] : [],
			...zoom,
			[ [ 'W', 'A', 'S', 'D' ], 'Move' ],
			beforeRow(),
			[ [ 'L' ], 'Close the library' ],
		] };

	}

	function placingRows( name ) {

		return { title: `Placing ${ name }`.trim(), rows: [
			[ [ `~${ click }` ], 'The ground: put it there' ],
			[ [ 'Shift', '+', `~${ click }` ], 'Put it there and place another' ],
			[ mouse ? [ 'R', '/', '~Wheel' ] : [ 'R' ], 'Turn it' ],
			[ [ 'Esc' ], 'Cancel' ],
			...mouse ? [ [ [ '~Right-drag' ], 'Look around' ] ] : [],
			[ [ 'W', 'A', 'S', 'D' ], 'Move' ],
		] };

	}

	function drawingRows( name ) {

		return { title: name ? `New ${ name.toLowerCase() }` : 'New area', rows: [
			[ [ '~Drag' ], 'Draw it on the ground' ],
			[ [ `~${ click }` ], 'Make one of the usual size' ],
			[ [ 'Esc' ], 'Cancel' ],
			...mouse ? [ [ [ '~Right-drag' ], 'Look around' ] ] : [],
			[ [ 'W', 'A', 'S', 'D' ], 'Move' ],
		], note: 'Afterwards, drag its handles to resize it.' };

	}

	// Drawing a row of items (rows.js): the line is clicked point by point.
	function lineRows( { name } ) {

		return { title: `Row: ${ name }`, rows: [
			[ [ `~${ click }` ], 'The ground: add a point, corners and all' ],
			[ [ `~${ click }` ], 'The first point again: close the loop' ],
			[ [ '~Drag' ], 'From the first point: a straight row' ],
			[ mouse ? [ '~Double-click', '/', 'Enter' ] : [ '~Done' ], 'Finish' ],
			[ mouse ? [ 'Backspace' ] : [ '~Undo point' ], 'Take the last point back' ],
			[ [ 'Esc' ], 'Cancel' ],
			...mouse ? [ [ [ '~Right-drag' ], 'Look around' ] ] : [],
			...zoom,
		], note: 'Spacing, line-up and ends are in the panel at the top.' };

	}

	function selectedRows( entry ) {

		// Locked (sidebar.js): it stays as it is, so there's nothing to drag or press but to unlock it.
		if ( entry.locked ) return { title: `Locked: ${ entry.state.name ?? '' }`, rows: [
			[ [ mod, '+', 'L' ], 'Unlock it, to move or change it' ],
			[ [ `~${ click }` ], 'The buttons above it: edit, unlock, hide' ],
			[ [ 'P' ], 'Its settings (read-only while it\'s locked)' ],
			[ [ 'Shift', '+', `~${ click }` ], 'Another: select it too' ],
			[ [ mod, '+', 'C' ], 'Copy it (copies aren\'t locked) · Z undo' ],
			[ [ 'Esc' ], window.twin?.section?.view ? 'Close the section' : 'Deselect' ],
		], note: 'Locked, it can\'t be moved, turned, resized or deleted.' };

		// What its handles and toolbar (handles.js, toolbar.js) offer: areas, pits and piles (kinds
		// with `resize`) have a size to change and a pit a depth; a round pile doesn't turn. Kept
		// short, as the panel can cover the item's handles: R and Delete are on the buttons' tips.
		const kind = getKind( entry.kind );
		const shape = resizeShape( kind, entry.params );
		const turns = shape !== 'circle';
		const drivable = getDriving()?.isDrivable( entry );
		// Buttons other modules add (a row's Break apart, rows.js), as the toolbar shows them.
		const extras = getSidebar()?.toolbar.labels( entry ) ?? [];
		// A kind with fields but no handles (the tower crane) still has a Size button for its size
		// fields (as toolbar.js's sizeFields picks them), and P is where all its settings are.
		const sized = !! shape || !! kind?.fields?.some( f => f.size && ! f.type && ( ! f.options || f.editor ) && ( ! f.when || f.when( entry.params ) ) );
		const settings = ! shape && kind?.fields?.length > 0;
		const buttons = [ turns && 'rotate', sized && 'size', drivable && 'drive', ...extras.map( text => text.toLowerCase() ), 'edit', 'lock', 'hide', 'delete' ].filter( Boolean );
		const points = shape === 'points';
		// A markup's points (markups.js): always as many (but a polyline's), so no pluses and none taken out.
		const fixed = points && ( typeof kind.resize.fixed === 'function' ? kind.resize.fixed( entry.params ) : kind.resize.fixed );
		// A flatten area shaped by its points (flatten.js): round its outline, each with a height.
		const closed = points && kind.resize.closed;
		// The tool bar's tool (tools.js): only what that tool's handles do. 'all': every handle.
		const tool = getSidebar()?.handles.tool ?? 'all';
		const moving = tool === 'move' || tool === 'all';
		const pushing = tool === 'push' || tool === 'all';
		const moveRows = [
			[ [ '~Drag' ], 'Move it: snaps to corners and sides (Alt: free); a number, Enter: that far' ],
			[ [ '~Drag' ], tool === 'all' ? 'An arrow: move it east, north or up, or push/pull a face (a number, Enter: exactly)' : 'An arrow: move it east, north or up (a number, Enter: exactly)' ],
			...turns ? [ [ [ '~Drag' ], 'The round handle: rotate (click it to type the heading)' ] ] : [],
		];
		const pushRows = [
			...tool === 'all' ? [ [ [ '~Click' ], 'It again: pick a face to push or pull (again to let it go)' ] ] : [
				[ [ `~${ click }` ], 'A face (side, top, bottom): its arrow; again to let it go' ],
				[ [ '~Drag' ], 'The arrow: push or pull that face (a number, Enter: exactly)' ],
			],
			...fixed ? [ [ [ '~Drag' ], 'A dot: move that point' ] ] : closed ? [
				[ [ '~Drag' ], 'A dot: move that corner' ],
				[ [ '~Drag' ], 'A plus: add a corner there (or click it)' ],
				[ mouse ? [ '~Click', '+', 'Delete' ] : [ '~Double-tap' ], 'A dot: take that corner out' ],
				...mouse && kind.resize.pointHeight ? [ [ [ 'Alt', '+', '~Drag' ], 'A dot up or down: its height' ] ] : [],
			] : points ? [
				[ [ '~Drag' ], 'A dot: move that point of the line' ],
				[ [ '~Drag' ], 'A plus: add a point there (or click it)' ],
				[ [ mouse ? '~Double-click' : '~Double-tap' ], 'A dot: take that point out' ],
			] : shape ? [ [ [ '~Drag' ], shape === 'rect' ? 'The square handles: resize' : 'The square handle: resize' ] ] : [],
			...kind?.resize?.depth ? [ [ [ '~Drag' ], 'The arrow in the middle: depth' ] ] : [],
		];
		const raiseRows = kind?.resize?.raise ? [
			[ [ '~Drag' ], 'The arrow in the middle: raise or lower' ],
			[ [ 'PgUp', '/', 'PgDn' ], 'Raise / lower 0.25 m (Shift 0.05, Ctrl 1 m)' ],
			[ [ 'Ctrl', '+', 'Z' ], 'Undo that (Shift for redo)' ],
		] : [];
		return { title: `Selected: ${ entry.state.name ?? '' }`, rows: [
			// Walking, K picks the next character (player.js); the pointer captured, the tools are away.
			...( tool === 'select' || tool === 'measure' ) && ! controls.locked ? [ controls.mode === 'walk' && controls.enabled ? [ [ 'J' ], 'Move it (Push/Pull is on the left)' ] : [ [ 'J', '/', 'K' ], 'Move it · Push/Pull its faces (the tools on the left)' ] ] : [],
			...moving ? moveRows : [],
			...pushing ? pushRows : [],
			...moving ? raiseRows : [ ...raiseRows.slice( 1 ) ],
			[ [ `~${ click }` ], `The buttons above it: ${ buttons.join( ', ' ) }` ],
			[ [ 'P' ], kind?.settingsText ? kind.settingsText : fixed ? 'Its words, colour and position' : closed ? 'Surface, ground, heights at its corners' : points ? 'Spacing, item and position' : kind?.resize?.depth ? 'Sides, shoring, section; exact size' : shape ? 'Exact size and position' : settings ? 'Its settings and exact position' : 'Exact position' ],
			...drivable ? [ [ [ 'V' ], 'Drive it' ] ] : [],
			[ [ 'Shift', '+', `~${ click }` ], 'Another: select it too' ],
			[ [ mod, '+', 'C' ], 'Copy · D duplicate · L lock · Z undo' ],
			// An open section closes first (excavation-section.js).
			[ [ 'Esc' ], window.twin?.section?.view ? 'Close the section' : 'Deselect' ],
		] };

	}

	// Called a few times a second and after key presses and clicks: redraws only what changed,
	// and keeps clear of the other panels, which come and go and change size.
	function update() {

		const now = current();
		const key = JSON.stringify( [ open, now ] );
		if ( key !== shown ) {

			shown = key;
			mode.textContent = now.title;
			rows.replaceChildren( ...now.rows.flatMap( ( [ chips, text ] ) => [
				Object.assign( document.createElement( 'dt' ), { innerHTML: chipsHtml( chips ) } ),
				Object.assign( document.createElement( 'dd' ), { textContent: text } ),
			] ) );
			note.textContent = now.note ?? '';
			note.hidden = ! now.note;

		}

		root.hidden = false;
		place();

	}

	// Bottom right, above whatever else is at the bottom of the screen there (Google's attribution,
	// the hint, the drive prompt and HUD, the library on a phone), below the status readout, and
	// below or beside the P panel, with the other panel (the Show panel) on top of it in the same
	// column. Where there's no room for both, the other folds to its button first, then this one.
	// One opened by hand stays open over the P panel instead, until there's room again. On a phone
	// both fold while the library, a sheet over the bottom half there, is open: they would cover
	// most of the map left to place things on.
	function place() {

		const gui = visibleRect( document.querySelector( '.lil-gui.lil-root' ) );
		const sheet = visibleRect( library );
		const sheetUp = !! sheet && sheet.top > 1;
		const stacked = other && ! other.root.hidden ? other : null;
		const wanted = [ open && ! held, !! stacked?.open && ! held ];
		const tries = [ wanted, [ wanted[ 0 ], false ], [ false, wanted[ 1 ] ], [ false, false ] ]
			.filter( ( [ a, b ], i, all ) => ! ( sheetUp && ( a || b ) ) && all.findIndex( ( [ c, d ] ) => c === a && d === b ) === i );
		let column = null;
		for ( const [ a, b ] of tries ) {

			column = arrange( a, b, stacked, gui );
			if ( column ) break;

		}

		if ( column?.open[ 0 ] ) insist = false;
		if ( column?.open[ 1 ] ) stacked.insist = false;
		const forced = [ open && insist && ! held, !! stacked?.open && stacked.insist && ! held ];
		if ( forced.some( ( force, i ) => force && ! column?.open[ i ] ) ) {

			column = arrange( forced[ 0 ] || !! column?.open[ 0 ], forced[ 1 ] || !! column?.open[ 1 ], stacked, null ) ?? column;

		}

		column ??= arrange( false, false, stacked, gui ) ?? arrange( false, false, stacked, null );
		column ??= { ...arrange( false, false, stacked, null, true ), spot: { right: EDGE, bottom: EDGE, height: window.innerHeight - EDGE * 2 } };

		// Each panel gets the height it needs where there's room, else its least and a share of the rest.
		const { spot, sizes } = column;
		display( ...column.open, stacked );
		const least = sizes.reduce( ( sum, size ) => sum + size.least, 0 );
		const need = sizes.reduce( ( sum, size ) => sum + size.natural - size.least, 0 );
		const spare = Math.max( 0, spot.height - GAP * ( sizes.length - 1 ) - least );
		const share = need > 0 ? Math.min( 1, spare / need ) : 1;
		const heights = sizes.map( size => Math.floor( size.least + ( size.natural - size.least ) * share ) );
		root.style.right = `${ spot.right }px`;
		root.style.bottom = `${ spot.bottom }px`;
		panel.style.maxHeight = `${ heights[ 0 ] }px`;
		const folded = ! column.open[ 0 ];
		openButton.setAttribute( 'aria-expanded', String( ! folded ) );
		document.body.classList.toggle( 'legend-open', ! folded );
		if ( stacked ) {

			stacked.panel.style.maxHeight = `${ heights[ 1 ] }px`;
			stacked.root.style.right = `${ spot.right }px`;
			stacked.root.style.bottom = `${ spot.bottom + root.offsetHeight + GAP }px`;
			stacked.button.setAttribute( 'aria-expanded', String( column.open[ 1 ] ) );

		}

		clearToasts( stacked );

	}

	// Beside the P panel the column stands in from the right, where a toast in the middle of the
	// screen (the Undo after Hide or Delete) would cover it: toasts are then centred in the space
	// to its left (--toast-right in style.css), where there's room for them. On a phone, where
	// there isn't, they go up over the panels' buttons (--toast-bottom) rather than on them.
	function clearToasts( stacked ) {

		const top = window.innerHeight - TOAST_BOTTOM - TOAST_HEIGHT;
		const bottom = window.innerHeight - TOAST_BOTTOM;
		const rects = [ root, stacked?.root ]
			.map( visibleRect )
			.filter( rect => rect && rect.top < bottom && rect.bottom > top );
		const style = document.documentElement.style;
		style.removeProperty( '--toast-right' );
		style.removeProperty( '--toast-bottom' );
		if ( rects.length === 0 ) return;
		const right = window.innerWidth - Math.min( ...rects.map( rect => rect.left ) ) + GAP;
		const above = Math.min( ...rects.map( rect => rect.top ) );
		if ( window.innerWidth - right - EDGE >= TOAST_ROOM ) style.setProperty( '--toast-right', `${ right }px` );
		else if ( above > window.innerHeight / 2 ) style.setProperty( '--toast-bottom', `${ window.innerHeight - above + GAP }px` );

	}

	// The column with this panel open or folded to its button (a), and the other panel on top of it
	// (b), if there's a spot for it clear of the P panel (`gui`, if given; any spot if `anyway`): as
	// { spot, sizes: [ { natural, least } ] (heights in px), open: [ a, b ] }, or null.
	function arrange( a, b, stacked, gui, anyway = false ) {

		const boxes = display( a, b, stacked );

		// A panel can be squeezed down to MIN_HEIGHT (it scrolls); a button can't.
		const sizes = boxes.map( box => {

			const natural = box.scrollHeight;
			return { natural, least: box === panel || box === stacked?.panel ? Math.min( natural, MIN_HEIGHT ) : natural };

		} );
		const gaps = GAP * ( boxes.length - 1 );
		const sum = key => sizes.reduce( ( total, size ) => total + size[ key ], gaps );
		const spot = anyway ? null : spotFor( Math.max( ...boxes.map( box => box.offsetWidth ) ), sum( 'natural' ), sum( 'least' ), gui );
		return spot || anyway ? { spot, sizes, open: [ a, b ] } : null;

	}

	// Show each panel or its button, as a and b say; returns what's shown, bottom first.
	function display( a, b, stacked ) {

		panel.hidden = ! a;
		openButton.hidden = a;
		if ( ! stacked ) return [ a ? panel : openButton ];
		stacked.panel.hidden = ! b;
		stacked.button.hidden = b;
		return [ a ? panel : openButton, b ? stacked.panel : stacked.button ];

	}

	// Where a column `width` wide fits, as { right, bottom, height } (its insets from the right and
	// the bottom and the most height it has), clear of the P panel (`gui`) if given: at the right
	// edge, else beside the P panel; `natural` high if it can, else squeezed (but not under
	// `least`). Null if neither.
	function spotFor( width, natural, least, gui ) {

		const sidebar = visibleRect( library );
		const leftLimit = sidebar && sidebar.top < 1 ? sidebar.right + GAP : EDGE;
		const rights = [ EDGE ];
		if ( gui ) rights.push( window.innerWidth - gui.left + GAP );
		const spots = rights
			.filter( right => window.innerWidth - right - width >= leftLimit || right === EDGE )
			.map( right => {

				const bottom = clearBelow( right, width );
				return { right, bottom, height: window.innerHeight - bottom - clearAbove( right, width, gui ) };

			} );
		return spots.find( spot => spot.height >= natural ) ?? spots.find( spot => spot.height >= least ) ?? null;

	}

	// How far down (px from the top) the panel must start to clear the status readout and the P
	// panel above it, given its right inset and width.
	function clearAbove( right, width, gui ) {

		const left = window.innerWidth - right - width;
		const spans = [ visibleRect( document.getElementById( 'status' ) ), gui ]
			.filter( rect => rect && rect.right > left && rect.left < window.innerWidth - right );
		return Math.max( EDGE, ...spans.map( rect => rect.bottom + GAP ) );

	}

	// How high (px from the bottom) the panel must sit to clear what's at the bottom of the screen
	// under it, given its right inset and width.
	function clearBelow( right, width ) {

		const left = window.innerWidth - right - width;
		const spans = [ ...obstacles, ...document.querySelectorAll( '#attribution img, #attribution .credits' ) ]
			.map( visibleRect )
			.filter( rect => rect && rect.right > left && rect.left < window.innerWidth - right && rect.top > window.innerHeight / 3 );
		return Math.max( EDGE, ...spans.map( rect => window.innerHeight - rect.top + GAP ) );

	}

	// Refresh soon after anything that may change what you're doing.
	let pending = false;
	const soon = () => {

		if ( pending ) return;
		pending = true;
		requestAnimationFrame( () => {

			pending = false;
			update();

		} );

	};

	for ( const type of [ 'keydown', 'keyup', 'pointerup', 'click' ] ) window.addEventListener( type, soon, true );
	window.addEventListener( 'resize', soon );
	update();

	return {
		update,
		isOpen: () => open,
		setOpen,
		hold,
		// Another panel to stand on top of this one (see `other` above).
		stack( value ) {

			other = value;
			update();

		},
	};

}

// A short toast of the keys for a drive ('drive') or an excavator ('excavator'), when one starts.
export function showDrivingKeys( which ) {

	const toast = document.createElement( 'div' );
	toast.className = 'toast keys-toast';
	toast.innerHTML = ( which === 'excavator' ? EXCAVATOR : DRIVE )
		.map( ( [ chips, text ] ) => `<span>${ chipsHtml( chips ) } ${ escape( text.split( ',' )[ 0 ] ) }</span>` )
		.join( '' );
	document.body.append( toast );
	setTimeout( () => toast.remove(), KEYS_TOAST_TIME );

}

function chipsHtml( chips ) {

	return chips.map( chip => {

		if ( chip === '/' || chip === '+' ) return `<span class="sep">${ chip }</span>`;
		if ( chip.startsWith( '~' ) ) return `<span class="gesture">${ escape( chip.slice( 1 ) ) }</span>`;
		return `<kbd>${ escape( chip ) }</kbd>`;

	} ).join( '' );

}

function escape( text ) {

	return text.replace( /[&<>"]/g, c => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } )[ c ] );

}

// A fixed element's box on screen, or null while it isn't shown.
function visibleRect( element ) {

	if ( ! element || element.getClientRects().length === 0 ) return null;
	const rect = element.getBoundingClientRect();
	return rect.width > 0 && rect.height > 0 ? rect : null;

}

// localStorage can throw in private windows; the panel still works without it.
function storage( fn ) {

	try {

		return fn();

	} catch {

		return null;

	}

}
