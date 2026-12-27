import {
	Box3,
	BoxHelper,
	BufferGeometry,
	LineBasicMaterial,
	LineDashedMaterial,
	LineLoop,
	DirectionalLight,
	HemisphereLight,
	PerspectiveCamera,
	Raycaster,
	Scene,
	Vector2,
	Vector3,
	WebGLRenderer,
} from 'three';
import { itemConfig } from './library.js';
import { setUpLibraryNav } from './library-nav.js';
import { TOOL_KEYWORDS } from './tool-keywords.js';
import { buildProcedural } from './procedural.js';
import { enuToLocal, localToEnu } from './geo.js';
import { parseTyped } from './lift.js';
import { typedMove } from './precision.js';
import { isTyping, passesHitFilters } from './walk.js';
import { setFromView } from './view-ray.js';
import { ZONE_ID, defaultGrade, defaultSurface } from './flatten.js';
import { availableSets, memberPlacement } from './sets.js';
import { getKind } from './kinds.js';
import { faceMap, faceShape, refaceEmbed } from './face-renumber.js';
import { sideFaces } from './embed-face.js';
import { EMBED } from './embed-design.js';
import { createHandles, toScreen } from './handles.js';
import { createToolbar } from './toolbar.js';
import { createHistory } from './history.js';
import { createEditBar } from './edit-bar.js';
import { joinOf, nextJoinLabel } from './join-design.js';
import { clipboardOf, clipboardText, libraryIdsOf, middleOf, parseClipboard, pastedConfigs, readStoredClipboard, storeClipboard } from './clipboard.js';
import { withFollowers } from './follow.js';
import { resolveItem } from './layout.js';
import { toast } from './placement.js';
import { BUILD_APP } from './product.js';
import { canRaise, createRaising } from './raise.js';
import { IMAGE_KIND, heightOf } from './image-underlay-design.js';
import { formatFigure, formatLength, isImperial, lengthKey } from './units.js';

const ROTATE_STEP = 15;
// The wheel turns what's being placed or moved by ROTATE_STEP per notch of a mouse wheel; a
// trackpad's small steps add up to one every WHEEL_STEP pixels.
const WHEEL_NOTCH = 40;
const WHEEL_STEP = 80;
const DRAG_TYPE = 'application/x-library-item';
// A press that moves less than this many pixels (a finger: TOUCH_SLOP) is a click, not a drag.
const CLICK_SLOP = 5;
const TOUCH_SLOP = 12;
// Drawing a line, a second click this soon (ms) where the last one was finishes it.
const DOUBLE_CLICK = 400;
// A first press dragged this far (pixels; a finger: twice as far) is a straight line at once, and
// less is a click, so that a shaky first click doesn't end the line before it's begun.
const LINE_DRAG = 24;
// The pointer this close to the first point (pixels; a finger: twice that) is on it: a click there
// closes the line into a loop.
const CLOSE_RADIUS = 12;
// Several selected together: their outlines (one box each), and at most this many of them.
const GROUP_COLOR = 0xffb02e;
const MAX_OUTLINES = 300;
// Duplicating puts the copies this far east and south (metres), and pasting again where the last
// paste went steps each one on as far again, so they don't land exactly on top of each other.
const PASTE_STEP = 2;
// Ctrl/Cmd+V waits this long (ms) for the browser's paste event, which brings what's on the system
// clipboard, before pasting what this browser keeps.
const PASTE_WAIT = 60;
// Why a Pro item copied by someone with Pro isn't pasted for someone without.
const BUILD_PRO_SAYING = BUILD_APP ? 'they need Build Pro' : 'they\'re in the Pro equipment pack';
// A phone: the library is a sheet over the bottom of the screen there (style.css).
const PHONE = window.matchMedia( '( max-width: 700px )' );
// Locking what's selected (Ctrl/Cmd+L), as the key is written in what's said about it; and the
// colour of a locked thing's outline instead of the usual blue, or the amber of several.
const LOCK_KEY = /Mac|iPhone|iPad/.test( navigator.platform ?? '' ) ? '⌘L' : 'Ctrl+L';
const LOCKED_COLOR = 0xe5484d;
const SELECTED_COLOR = 0x3d9be9;
// The same thing said about a locked item again within this long (ms) isn't said twice.
const LOCKED_TOAST_TIME = 1500;
// The padlock on a locked premium item's Pro badge.
const LOCK_ICON = '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M3.5 5.5V3.5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="2" y="5.5" width="8" height="6" rx="1" fill="currentColor"/></svg>';
// Three in a line, on the Row button of a card.
const ROW_ICON = '<svg viewBox="0 0 14 10" width="13" height="9" aria-hidden="true"><path d="M1 8.5h12" stroke="currentColor" stroke-width="1.2" stroke-dasharray="1.5 1.5"/><rect x="1" y="3" width="3" height="4" rx="0.6" fill="currentColor"/><rect x="5.5" y="3" width="3" height="4" rx="0.6" fill="currentColor"/><rect x="10" y="3" width="3" height="4" rx="0.6" fill="currentColor"/></svg>';

const _ndc = new Vector2();
const _offset = new Vector3();
const _size = new Vector3();
const _center = new Vector3();
const _box = new Box3();

// The library sidebar (L): pick an item and click the ground to place it, or drag it onto the
// scene. A see-through preview follows the mouse; R or the wheel rotates it, Esc cancels and
// Shift+click keeps placing more of the same. Placed items can be clicked to select, dragged to
// move, turned with R and removed with Delete. Tools at the top (addTool) draw areas or pick
// points on the ground instead: flatten areas, and whatever other modules add. The selected item
// has handles on the map to turn and resize it (handles.js) and a toolbar over it (toolbar.js).
//
// Premium items (library.json "premium": true) can be locked by a gate (setGate, from premium.js):
// their cards show a Pro badge, and picking one asks the gate instead of placing it. Only picking
// new ones is gated; placed items, and layouts that have them, load as always.
//
// Each card can also have a Row button (setRowMaker, from rows.js), which places a row of the item
// along a line drawn on the ground: startLine() draws the line, clicking point after point.
//
// Several things can be selected together: Shift+click (or Ctrl/Cmd+click) adds or takes out one,
// Shift+drag on the ground (or a drag with the edit bar's Select on) selects everything in the box,
// Ctrl/Cmd+A everything shown, Esc nothing. They're outlined, moved together by dragging any of
// them, turned together about their middle (the ring's knob, R, the toolbar), hidden and deleted
// together; the P panel has them as "N items". Copy, Cut, Paste and Duplicate (Ctrl/Cmd+C, X, V,
// D, and the edit bar's buttons) work on what's selected, through clipboard.js, and moving,
// turning, resizing, deleting, cutting, pasting and duplicating are steps to undo and redo
// (Ctrl/Cmd+Z, Shift+Z or Ctrl+Y; history.js).
//
// Anything placed can be locked, so it isn't changed by accident (setLocked: the toolbar's and the
// edit bar's Lock, Ctrl/Cmd+L, or Locked in the P panel; a step to undo, and saved with the layout).
// A locked thing can still be selected, to see its settings, copy it or unlock it: it's outlined
// red, it has no handles, its toolbar has no turn, size or delete, and its settings are read-only.
// Dragging, turning, deleting or cutting it says it's locked instead. Of several selected, the
// locked ones stay as they are while the rest are moved, turned, deleted or cut, saying how many
// stayed. Copies of a locked thing aren't locked. This isn't the Pro items' lock (setGate), which
// is about picking new ones from the library.
// How long before something new another can have gone that it took the place of (recordFresh).
const REPLACED_WITHIN = 1000;
// How far off along the pointer a click can land on level 0 when no ground is hit (groundPoint).
const LEVEL_ZERO_REACH = 3000;

export function createSidebar( { library, models, layout, scene, camera, canvas, controls, getGround, getPlayer, panel, isDriving, onError } ) {

	const root = document.getElementById( 'library' );
	const toggle = document.getElementById( 'library-toggle' );
	const list = root.querySelector( '.items' );
	const search = root.querySelector( 'input[type=search]' );
	const count = root.querySelector( '.count' );
	const raycaster = new Raycaster();
	const highlight = new BoxHelper( undefined, SELECTED_COLOR );
	highlight.visible = false;
	// Seen through what stands in front (tree canopy on the map, the item's own faces), like the
	// group outlines and the handles.
	highlight.material.depthTest = false;
	highlight.material.transparent = true;
	highlight.renderOrder = 999;
	highlight.userData.noCollide = true;
	highlight.raycast = () => {};
	scene.add( highlight );

	let open = false;
	let placing = null; // { item, entry, heading, cancelled }
	let selected = null;
	// Everything selected: [ selected ] or [], or several (selected is then the one picked last).
	let selection = [];
	// Several selected: one stand-in for them all, for the handles and the toolbar (see makeGroup).
	let group = null;
	const outlines = [];
	// Each of several selected's box in the scene, and round them all: worked out again only when
	// one has changed (models' 'change'), not every frame, as a few hundred selected would be slow.
	const memberBoxes = new Map();
	const groupBox = new Box3();
	let groupStale = true;
	// A box being dragged out to select what's in it: { start: { x, y }, end, add, element, pointerId }.
	let boxing = null;
	// The edit bar's Select: a drag on the ground selects a box, without Shift.
	let boxMode = false;
	// Where the last paste went ({ east, north, step }), so pasting there again steps aside.
	let lastPaste = null;
	// Ctrl/Cmd+V waiting for the browser's paste event: { timer, at }.
	let pasting = null;
	// What Ctrl/Cmd+C or X has just copied, for the copy event to put on the system clipboard.
	let copying = null;
	// This tab's clipboard, should the browser not keep it (clipboard.js).
	let clipboard = null;
	let dragging = null; // { entry, offset, press, slop, moved }
	let suppressClick = false;
	// Given a press on empty ground that nothing here takes (plan-view.js pans with it): true if it
	// took it.
	let onGroundPress = null;
	let pointer = null; // last pointer position over the scene, in client pixels
	let drawing = null; // { tool, start, heading, outline } while a tool is in use; a line: { tool, points, press, click, cursor }
	let gate = null; // { isLocked( item ), onLocked( item ) }
	let rowMaker = null; // item => starts a row of it (rows.js)
	let wheel = 0; // trackpad scrolling not yet turned into a turn, in pixels

	// Undo and redo (Ctrl/Cmd+Z, Shift+Z or Ctrl+Y; history.js): moves, turns, deletes, pastes, and
	// raising and lowering flatten areas (raise.js) by the arrow, the keys or the P panel.
	const history = createHistory( { models, onError } );
	const raising = createRaising( { models, history } );
	panel.onChangeParams = ( entry, patch, label ) => raising.change( entry, patch, label );
	// Another layout opened in this one's place (a project, a shared one): its steps would put the
	// old one's items into it, so they go, with what was selected and where the last paste went.
	layout.onReplace?.( () => {

		history.clear();
		lastPaste = null;
		select( null );

	} );
	// Anything new by hand (placed from the library, drawn with a tool, a layout imported) is one
	// step to undo, like a paste. Those placed from a card are recorded as they're put down
	// (commitPlacing); the rest as they come (models' add), unless something else saw to them: a
	// step pushed since (a paste, a split, a CAD import record their own), an undo or redo putting
	// them back, a layout loading. Told once every load under way has finished, so the tool that
	// made them has had its chance to push its own step first. Nor when something went just before
	// or meanwhile (a row broken into its items, a row redrawn): those took another's place, and
	// taking the new ones away wouldn't bring it back.
	const fresh = { entries: [], pushes: 0, timer: null, since: 0 };
	let lastRemoved = - Infinity;
	models.addEventListener( 'remove', ( { entry } ) => {

		if ( ! entry.placing && ! entry.inConfig && ! history.busy ) lastRemoved = performance.now();

	} );
	models.addEventListener( 'add', ( { entry } ) => {

		if ( entry.placing || entry.inConfig || history.busy || layout.loading ) return;
		if ( fresh.entries.length === 0 ) {

			fresh.pushes = history.pushes;
			fresh.since = performance.now() - REPLACED_WITHIN;

		}

		fresh.entries.push( entry );
		clearTimeout( fresh.timer );
		fresh.timer = setTimeout( recordFresh, 0 );

	} );

	function recordFresh() {

		clearTimeout( fresh.timer );
		fresh.timer = null;
		if ( models.loading > 0 ) {

			fresh.timer = setTimeout( recordFresh, 50 );
			return;

		}

		const entries = fresh.entries.filter( entry => models.entries.includes( entry ) && ! entry.placing );
		const seenTo = history.pushes !== fresh.pushes || lastRemoved >= fresh.since;
		fresh.entries = [];
		if ( entries.length === 0 || seenTo || history.busy ) return;
		recordAdded( entries );

	}

	function recordAdded( entries ) {

		const removal = removalStep( '', entries );
		history.push( {
			label: `add ${ entries.length === 1 ? entries[ 0 ].state.name : itemCount( entries.length ) }`,
			undo: () => removal.redo(),
			redo: () => removal.undo(),
		} );

	}

	// What a handle (turn, resize, a row's points) was pressed on, as it was then: a step once let go.
	let handleStart = null;
	// Snaps for an item dragged across the ground (setMoveSnap): snap-view.js's, or none.
	let moveSnapper = null;
	// Push/Pull pressed on something that isn't pushed itself (a drawn rectangle: solids.js makes it
	// a solid to push up): fn( entry ) gives true when it took the press (setPushOutline).
	let pushOutline = () => false;
	// The closed outline a ray goes through the inside of (setInsidePick, markups.js): fn( ray ) gives
	// { entry, point, area } or null. And the one the ground was last pressed in, for when that turns
	// out to be a click (clickGround).
	let insidePick = () => null;
	let pressedInside = null;
	const handles = createHandles( {
		scene,
		camera,
		canvas,
		models,
		onRaised: ( entry, before, after ) => raising.record( entry, before, after ),
		onPress: target => {

			// Of several, the locked ones stay where they are as the rest are turned (groupBase). Of
			// one, the rods set in its faces too: a point added or taken out moves them onto the
			// face they were on (faceFollowers), in the same step.
			const members = target.group ? target.members.filter( e => ! e.locked ) : [ target, ...setInFaces( target ) ];
			if ( target.group ) target.base = groupBase( target );
			handleStart = { target, members, before: members.map( stateOf ) };

		},
		onEnd: ( target, points ) => {

			if ( handleStart?.target !== target ) return;
			const { members, before } = handleStart;
			handleStart = null;
			if ( target.group ) target.base = null;
			if ( points ) faceFollowers( target, points );
			recordTransform( target.group ? `turn ${ members.length } items` : `change ${ target.state.name }`, members, before );

		},
	} );
	const vehicles = new Set( library.filter( item => item.category === 'Vehicles' || item.drive ).map( item => item.id ) );
	const toolbar = createToolbar( {
		camera,
		canvas,
		models,
		panel,
		select: entry => select( entry ),
		rotate: degrees => rotateSelected( degrees ),
		drive,
		canDrive: entry => vehicles.has( entry.library ),
		hide: entry => models.setHidden( entry, true ),
		deleteItems: entries => deleteItems( entries ),
		copy: () => copySelection(),
		duplicate: () => duplicateSelection(),
		edit: target => target.group ? showGroupPanel( true ) : panel.focus( target, true ),
		lock: () => toggleLock(),
	} );
	// The P panel's Remove deletes as the toolbar does, with Undo, so a misclick there isn't final.
	panel.onRemove = entry => toolbar.remove( entry );
	// Its Locked tick box locks and unlocks as the toolbar's Lock does, as a step to undo.
	panel.onLock = ( entry, on ) => setLocked( [ entry ], on );
	// The points table (an outline's points by the numbers) moves it and changes its points as a
	// step to undo, as its handles do.
	panel.onChangePlacement = ( entry, { east, north, params, change = null }, label ) => {

		const members = [ entry, ...setInFaces( entry ) ];
		const before = members.map( stateOf );
		const from = { east: entry.state.east, north: entry.state.north, heading: entry.state.heading, params: entry.params };
		Object.assign( entry.state, { east, north } );
		models.setParams( entry, params );
		if ( change ) faceFollowers( entry, { from, change } );
		recordTransform( label, members, before );

	};

	// Rods (embeds) set in a side face of this pour or existing structure, by number.
	function setInFaces( entry ) {

		if ( ! entry?.id || ! faceShape( entry.kind, entry.params ) ) return [];
		return models.entries.filter( e => e.kind === EMBED && ! e.placing && e.params?.on === entry.id && Number( e.params.face ) > 0 );

	}

	// A point added to its outline or taken out (handles.js, the points table): its faces' numbers
	// move (face-renumber.js), so the rods set in them follow, onto the face (the half of a split
	// one) their middle is on, at the same place on it.
	function faceFollowers( entry, { from, change } ) {

		const rods = setInFaces( entry );
		const map = rods.length ? faceMap( entry.kind, from.params, change ) : null;
		if ( ! map ) return;
		const items = models.entries.filter( e => ! e.placing && e.params ).map( e => models.toConfig( e ) );
		const now = models.toConfig( entry );
		const kind = getKind( entry.kind );
		const was = { ...now, east: from.east, north: from.north, heading: from.heading, params: kind?.save ? kind.save( from.params ) : { ...from.params } };
		const [ oldFaces, newFaces ] = [ sideFaces( was, items ), sideFaces( now, items ) ];
		for ( const rod of rods ) {

			const next = refaceEmbed( rod.params, oldFaces, newFaces, map );
			if ( next && ( next.face !== rod.params.face || next.along !== rod.params.along ) ) models.setParams( rod, { ...rod.params, ...next } );

		}

	}
	const editBar = createEditBar( {
		toggleBox: () => setBoxMode( ! boxMode ),
		copy: () => copySelection(),
		cut: () => cutSelection(),
		paste: () => paste( null ),
		duplicate: () => duplicateSelection(),
		lock: () => toggleLock(),
		join: () => toggleJoin(),
		undo: () => history.undo(),
		redo: () => history.redo(),
	} );

	// --- the list ------------------------------------------------------------------------

	// Tools come first, in their own group, then the library by category.
	const toolsHeading = document.createElement( 'h3' );
	toolsHeading.textContent = 'Tools';
	const toolCards = document.createElement( 'div' );
	toolCards.className = 'tools';
	list.append( toolsHeading, toolCards );
	const toolList = []; // [ { card, item } ], as the library's `cards`, for its search
	let libraryNav = null;

	// A tool card. spec:
	//   name, hint (shown under the name), title (tooltip), icon (SVG markup, 64 x 64 viewBox)
	//   mode: 'rect' to drag out a rectangle lined up with the way you're looking (a click without
	//         a drag makes one defaultSize = [ width, length ] in metres), 'point' to click a spot,
	//         'line' to click a line point by point (startLine, with the spec as its spec), or 'custom' for a tool that takes the presses itself (markups.js): onStart() when it's
	//         picked, onPress( e ) and onMove( e ) with the scene's pointer events, onCancel() when
	//         it ends (Esc, another tool, or cancelDrawing() once it has done its work)
	//   color: outline colour while dragging
	//   onDone( shape ): called with { east, north, height, heading, width, length, dragged } (just
	//         east/north/height/heading for 'point'); may return a placed entry (or a promise of
	//         one), which is then selected.
	function addTool( spec ) {

		const card = document.createElement( 'button' );
		card.type = 'button';
		card.className = 'card tool';
		card.title = spec.title ?? spec.hint ?? '';
		const icon = document.createElement( 'img' );
		icon.alt = '';
		icon.src = 'data:image/svg+xml,' + encodeURIComponent( spec.icon );
		const name = document.createElement( 'span' );
		name.className = 'name';
		name.textContent = spec.name;
		const hint = document.createElement( 'span' );
		hint.className = 'dims';
		hint.textContent = spec.hint ?? '';
		card.append( icon, name, hint );
		const tool = { ...spec, mode: spec.mode ?? 'rect', card };
		// A line tool (a trench) clicks its points as a row's line is clicked.
		card.addEventListener( 'click', () => tool.mode === 'line' ? startLine( tool ) : startDrawing( tool ) );
		toolCards.append( card );
		toolList.push( { card, item: { name: spec.name, category: 'Tools', keywords: TOOL_KEYWORDS[ spec.name ] } } );
		// Most tools are added once the library is up: one added while it's being searched is too.
		libraryNav?.filter();
		return tool;

	}

	// The flatten tool clears Google's mesh (rail cars, trucks, sheds) from an area.
	addTool( {
		name: 'Flatten area',
		hint: 'Drag a rectangle to clear it and lay gravel, rock, asphalt or concrete',
		title: 'Drag a rectangle on the ground; everything in Google\'s 3D map inside it is pressed flat and surfaced (gravel to start), graded to follow the ground\'s slope with batters at its edges (make it level, one slope, crowned or terraced in the P panel)',
		icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M6 46h52" stroke="#8a8f86" stroke-width="3"/><rect x="14" y="30" width="18" height="16" fill="#8e3b2a" opacity=".45"/><rect x="34" y="34" width="16" height="12" fill="#2a4f8e" opacity=".45"/><rect x="10" y="20" width="44" height="28" fill="#ff5544" fill-opacity=".2" stroke="#ff3322" stroke-width="2.5" stroke-dasharray="5 3"/><path d="M32 8v10m-5-5 5 5 5-5" stroke="#eef2f5" stroke-width="2.5" fill="none"/></svg>',
		mode: 'rect',
		color: 0xff3322,
		onDone: ( { east, north, heading, width, length } ) => models.load( {
			kind: ZONE_ID,
			params: { width, length, surface: defaultSurface(), grade: defaultGrade() },
			east,
			north,
			heading,
			up: null,
		} ),
	} );

	for ( const item of library.filter( i => i.procedural ) ) item.dimensions = measure( buildProcedural( item.id ) );

	let category = null;
	const cards = [];

	// Sets come next, before the library: a few items that go together, placed in one go (sets.js).
	const sets = availableSets( library );
	if ( sets.length ) {

		const heading = document.createElement( 'h3' );
		heading.textContent = 'Sets';
		list.append( heading );

	}

	for ( const set of sets ) {

		const card = document.createElement( 'button' );
		card.type = 'button';
		card.className = 'card set';
		card.dataset.set = set.id;
		card.title = `Places ${ set.members.length } items together: ${ set.names.join( ', ' ) }. Each can then be moved or deleted on its own.`;
		// Up to four of its pieces' pictures, as a grid.
		const thumbs = document.createElement( 'span' );
		thumbs.className = 'set-thumbs';
		for ( const piece of [ ...new Set( set.members.map( m => m.libraryItem ) ) ].filter( i => i.thumb ).slice( 0, 4 ) ) {

			const img = document.createElement( 'img' );
			img.alt = '';
			img.loading = 'lazy';
			img.src = new URL( `library/${ piece.thumb }`, document.baseURI ).href;
			thumbs.append( img );

		}

		const name = document.createElement( 'span' );
		name.className = 'name';
		name.textContent = set.name;
		const dims = document.createElement( 'span' );
		dims.className = 'dims';
		dims.textContent = `${ set.members.length } items · about ${ Math.max( set.dimensions.width, set.dimensions.length ) } × ${ Math.min( set.dimensions.width, set.dimensions.length ) } m`;
		card.append( thumbs, name, dims );
		// A set with a locked piece (premium.js) is locked: picking it says what unlocks it.
		card.addEventListener( 'click', () => {

			const locked = set.members.find( m => isLocked( m.libraryItem ) );
			if ( locked ) pickLocked( locked.libraryItem );
			else startPlacingSet( set );

		} );
		list.append( card );
		cards.push( { card, item: { id: set.id, name: set.name, category: 'Sets', keywords: `${ set.keywords } ${ set.names.join( ' ' ) }` }, thumb: null, badge: null, row: null } );

	}

	for ( const item of library ) {

		if ( item.category !== category ) {

			category = item.category;
			const heading = document.createElement( 'h3' );
			heading.textContent = category;
			list.append( heading );

		}

		const card = document.createElement( 'button' );
		card.type = 'button';
		card.className = 'card';
		card.dataset.item = item.id;
		card.draggable = true;
		card.title = item.source ? `${ item.source.title } by ${ item.source.author } (${ item.source.license })` : item.own ? 'Our own model' : 'Built in';
		const thumb = document.createElement( 'img' );
		thumb.alt = '';
		thumb.loading = 'lazy';
		if ( item.thumb ) thumb.src = new URL( `library/${ item.thumb }`, document.baseURI ).href;
		const name = document.createElement( 'span' );
		name.className = 'name';
		name.textContent = item.name;
		const dims = document.createElement( 'span' );
		dims.className = 'dims';
		const d = item.dimensions;
		// Longest side first, whichever way the item faces.
		dims.textContent = d ? `${ Math.max( d.length, d.width ) } × ${ Math.min( d.length, d.width ) } × ${ d.height } m` : '';
		card.append( thumb, name, dims );
		// Inside the card, so it lines up with it in the grid; its click doesn't reach the card's.
		let row = null;
		if ( ! item.kind ) {

			row = document.createElement( 'span' );
			row.className = 'row-chip';
			row.innerHTML = `${ ROW_ICON }Row`;
			row.title = 'A row of these: draw a line on the ground, and they\'re placed along it, end to end or spaced as you choose';
			row.hidden = true;
			row.addEventListener( 'click', e => {

				e.stopPropagation();
				if ( isLocked( item ) ) pickLocked( item );
				else rowMaker?.( item );

			} );
			card.append( row );

		}

		let badge = null;
		if ( item.premium ) {

			badge = document.createElement( 'span' );
			badge.className = 'pro';
			badge.innerHTML = `${ LOCK_ICON }Pro`;
			badge.hidden = true;
			card.append( badge );

		}

		card.addEventListener( 'click', () => {

			if ( isLocked( item ) ) pickLocked( item );
			else startPlacing( item );

		} );
		card.addEventListener( 'dragstart', e => {

			if ( isLocked( item ) ) {

				e.preventDefault();
				pickLocked( item );
				return;

			}

			e.dataTransfer.setData( DRAG_TYPE, item.id );
			e.dataTransfer.effectAllowed = 'copy';
			startPlacing( item, { fromDrag: true } );

		} );
		card.addEventListener( 'dragend', () => {

			// Dropped somewhere other than the scene.
			if ( placing?.fromDrag ) cancelPlacing();

		} );
		list.append( card );
		cards.push( { card, item, thumb, badge, row } );

	}

	// Links to each section under the search, which with it filter the cards, and the handle that
	// widens the sidebar (library-nav.js).
	libraryNav = setUpLibraryNav( { root, list, search, cards, tools: toolList, toolCards } );

	const hint = document.getElementById( 'hint' );
	const walkHint = hint.innerHTML;
	const editHint = 'Click an item to select it, drag to move &middot; drag its handles to turn or resize &middot; right-drag to look &middot; <b>L</b> closes';

	let thumbnailsRendered = false;
	let thumbnails = null;
	function setOpen( value ) {

		open = value;
		root.hidden = ! open;
		hint.innerHTML = open ? editHint : walkHint;
		models.setBuildMode( open );
		toggle.setAttribute( 'aria-expanded', String( open ) );
		document.body.classList.toggle( 'library-open', open );
		if ( open ) {

			document.exitPointerLock?.();
			if ( ! thumbnailsRendered ) {

				thumbnailsRendered = true;
				thumbnails = renderThumbnails( cards.filter( c => c.item.procedural ) );

			}

		} else {

			cancelPlacing();
			cancelDrawing();
			// What only shows with the library open (an excavation, say) doesn't stay selected out of
			// sight, with its keys in the Controls panel and Delete removing it unseen.
			if ( selection.length > 1 ) setSelection( selection.filter( e => isVisible( e.pivot ) ), selected );
			else if ( selected && ! isVisible( selected.pivot ) ) select( null );
			setBoxMode( false );

		}

	}

	toggle.addEventListener( 'click', () => setOpen( ! open ) );
	root.querySelector( '.close' ).addEventListener( 'click', () => setOpen( false ) );
	root.querySelector( '.export' ).addEventListener( 'click', () => layout.export() );
	root.querySelector( '.clear' ).addEventListener( 'click', () => {

		if ( window.confirm( 'Remove every library item you have placed?' ) ) layout.clear();

	} );
	const fileInput = root.querySelector( 'input[type=file]' );
	root.querySelector( '.import' ).addEventListener( 'click', () => fileInput.click() );
	// Import takes a layout (.json), or a file a feature reads (addImporter: a CAD drawing, .dxf).
	const importers = [];
	const importFile = file => {

		const importer = importers.find( i => i.test( file ) );
		if ( importer ) importer.run( file );
		else layout.import( file );

	};
	fileInput.addEventListener( 'change', () => {

		if ( fileInput.files[ 0 ] ) importFile( fileInput.files[ 0 ] );
		fileInput.value = '';

	} );

	// A row of items counts as its copies.
	const updateCount = () => {

		const n = models.entries.filter( e => e.library && ! e.placing && ! e.inConfig ).reduce( ( sum, e ) => sum + ( getKind( e.kind )?.count?.( e ) ?? 1 ), 0 );
		count.textContent = n === 1 ? '1 item placed' : `${ n } items placed`;

	};

	models.addEventListener( 'add', updateCount );
	models.addEventListener( 'change', ( { entry } ) => {

		if ( getKind( entry.kind )?.count ) updateCount();

	} );
	models.addEventListener( 'remove', ( { entry } ) => {

		if ( selection.length > 1 && selection.includes( entry ) ) setSelection( selection.filter( e => e !== entry ), selected === entry ? null : selected );
		else if ( entry === selected ) select( null );
		// The preview was removed some other way, e.g. from the P panel.
		if ( entry === placing?.entry ) {

			placing = null;
			root.classList.remove( 'placing' );

		}

		updateCount();

	} );
	updateCount();
	// One of several selected moved, turned, resized or went: its box and theirs are measured again.
	for ( const type of [ 'change', 'remove' ] ) models.addEventListener( type, ( { entry } ) => {

		if ( memberBoxes.delete( entry ) ) groupStale = true;

	} );
	models.addEventListener( 'buildmode', () => {

		memberBoxes.clear();
		groupStale = true;

	} );
	// Hidden things can't stay selected (the Show panel, the toolbar's Hide, Before).
	models.addEventListener( 'visibility', () => {

		memberBoxes.clear();
		groupStale = true;
		if ( selection.length > 1 && selection.some( e => models.isHidden( e ) ) ) setSelection( selection.filter( e => ! models.isHidden( e ) ), selected );
		else if ( selected && models.isHidden( selected ) ) select( null );

	} );

	// Locked or unlocked (here, by undo, or by the P panel): outlined in its colour again.
	models.addEventListener( 'lock', () => {

		groupStale = true;

	} );

	// --- premium items -------------------------------------------------------------------

	function isLocked( item ) {

		return !! item.premium && !! gate?.isLocked( item );

	}

	function pickLocked( item ) {

		cancelPlacing();
		cancelDrawing();
		select( null );
		gate.onLocked( item );

	}

	// The Row buttons on the cards start a row of their item with maker( item ).
	function setRowMaker( maker ) {

		rowMaker = maker;
		for ( const { row } of cards ) if ( row ) row.hidden = ! maker;

	}

	// null unlocks everything, as it is without premium.
	function setGate( value ) {

		gate = value;
		for ( const { card, item, badge } of cards ) {

			if ( ! badge ) continue;
			const locked = isLocked( item );
			badge.hidden = ! locked;
			card.classList.toggle( 'locked', locked );

		}

	}

	// --- placing -------------------------------------------------------------------------

	async function startPlacing( item, { fromDrag = false, heading } = {} ) {

		// Placing takes over from a tool in use, as a tool takes over from placing; otherwise the
		// tool would take the click meant to place the item.
		cancelDrawing();
		cancelPlacing();
		select( null );
		document.exitPointerLock?.();
		const player = getPlayer();
		// Face the player by default, so you see the front of what you place.
		const state = { item, entry: null, heading: heading ?? ( player.heading + 180 ) % 360, fromDrag, cancelled: false };
		placing = state;
		root.classList.add( 'placing' );

		const ahead = Math.max( item.dimensions?.length ?? 4, item.dimensions?.width ?? 0 ) / 2 + 6;
		const rad = player.heading * Math.PI / 180;
		const start = pointer && groundPoint( pointer.x, pointer.y );
		const { east, north } = start ? localToEnu( start ) : { east: player.east + Math.sin( rad ) * ahead, north: player.north + Math.cos( rad ) * ahead };

		try {

			const entry = await models.load( { ...itemConfig( item, { east, north, heading: state.heading } ), placing: true } );
			if ( state.cancelled ) {

				models.remove( entry );
				return;

			}

			state.entry = entry;
			setGhost( entry, true );
			if ( pointer ) followPointer();

		} catch ( err ) {

			if ( placing === state ) placing = null;
			root.classList.remove( 'placing' );
			onError( `Could not load ${ item.name }: ${ err.message }` );

		}

	}

	// A set (sets.js): all its pieces load as see-through previews and follow the pointer
	// together, turned about the set's middle; a click puts them all down as separate items.
	async function startPlacingSet( set, { heading } = {} ) {

		cancelDrawing();
		cancelPlacing();
		select( null );
		document.exitPointerLock?.();
		const player = getPlayer();
		const state = { item: set, set, entry: null, members: [], heading: heading ?? ( player.heading + 180 ) % 360, fromDrag: false, cancelled: false };
		placing = state;
		root.classList.add( 'placing' );

		const ahead = Math.max( set.dimensions.length, set.dimensions.width ) / 2 + 8;
		const rad = player.heading * Math.PI / 180;
		const start = pointer && groundPoint( pointer.x, pointer.y );
		const { east, north } = start ? localToEnu( start ) : { east: player.east + Math.sin( rad ) * ahead, north: player.north + Math.cos( rad ) * ahead };
		state.middle = { east, north };

		const results = await Promise.allSettled( set.members.map( member => models.load( {
			...itemConfig( member.libraryItem, memberPlacement( member, east, north, state.heading ) ),
			placing: true,
		} ) ) );
		const loaded = results.flatMap( ( r, i ) => r.status === 'fulfilled' ? [ { entry: r.value, member: set.members[ i ] } ] : [] );
		if ( state.cancelled ) {

			for ( const { entry } of loaded ) models.remove( entry );
			return;

		}

		const failed = results.filter( r => r.status === 'rejected' );
		if ( failed.length ) onError( `Could not load ${ failed.length } of the set's items: ${ failed[ 0 ].reason?.message ?? failed[ 0 ].reason }` );
		if ( loaded.length === 0 ) {

			if ( placing === state ) placing = null;
			root.classList.remove( 'placing' );
			return;

		}

		state.members = loaded;
		state.entry = loaded[ 0 ].entry;
		for ( const { entry } of loaded ) setGhost( entry, true );
		if ( pointer ) followPointer();

	}

	// The set's pieces where they stand round its middle, as it's turned now.
	function arrangeSet() {

		const { middle, heading, members } = placing;
		for ( const { entry, member } of members ) {

			const at = memberPlacement( member, middle.east, middle.north, heading );
			Object.assign( entry.state, at );
			models.apply( entry );

		}

	}

	function followPointer() {

		const { entry } = placing ?? {};
		if ( ! entry || ! pointer ) return;
		if ( placing.set ) {

			const point = groundPoint( pointer.x, pointer.y, placing.members.map( m => m.entry.pivot ) );
			if ( ! point ) return;
			placing.middle = localToEnu( point );
			arrangeSet();
			return;

		}

		const point = groundPoint( pointer.x, pointer.y, entry.pivot );
		if ( point ) models.moveTo( entry, point );

	}

	function rotatePlacing( degrees ) {

		if ( ! placing ) return;
		placing.heading = ( placing.heading + degrees + 360 ) % 360;
		if ( placing.set ) {

			if ( placing.entry ) arrangeSet();

		} else if ( placing.entry ) {

			placing.entry.state.heading = placing.heading;
			models.apply( placing.entry );

		}

	}

	function commitPlacing( keepPlacing, touch = false ) {

		const { entry, item, heading, set, members } = placing ?? {};
		if ( ! entry ) return;
		placing = null;
		root.classList.remove( 'placing' );
		const put = set ? members.map( m => m.entry ) : [ entry ];
		for ( const placed of put ) {

			placed.placing = false;
			setGhost( placed, false );
			models.apply( placed );

		}

		updateCount();
		// One step to undo: the item, or the whole set.
		recordAdded( put );
		if ( set ) {

			// Shift+click puts down another set; otherwise its first piece is selected.
			if ( keepPlacing ) startPlacingSet( set, { heading } );
			else select( entry, touch );
			return;

		}

		// Shift+click places another, unless it has been locked meanwhile (signed out, say).
		if ( keepPlacing && ! isLocked( item ) ) startPlacing( item, { heading } );
		else select( entry, touch );

	}

	function cancelPlacing() {

		if ( ! placing ) return;
		placing.cancelled = true;
		if ( placing.set ) for ( const { entry } of placing.members ) models.remove( entry );
		else if ( placing.entry ) models.remove( placing.entry );
		placing = null;
		root.classList.remove( 'placing' );

	}

	// See-through while it follows the mouse; materials are cloned because built-in pieces share them.
	// What's already more see-through (glass, a tower crane's reach circle) stays as it was.
	function setGhost( entry, on ) {

		entry.pivot.traverse( object => {

			if ( ! object.isMesh ) return;
			if ( on ) {

				object.userData.solidMaterial = object.material;
				object.material = [ object.material ].flat().map( m => Object.assign( m.clone(), { transparent: true, opacity: Math.min( m.opacity, 0.55 ) } ) );
				if ( object.material.length === 1 ) object.material = object.material[ 0 ];

			} else if ( object.userData.solidMaterial ) {

				[ object.material ].flat().forEach( m => m.dispose() );
				object.material = object.userData.solidMaterial;
				delete object.userData.solidMaterial;

			}

		} );

	}

	// --- selecting and moving ------------------------------------------------------------

	// Also opens the P panel at this entry. touch: picked with a finger, whose tap's click arrives
	// after the press and would land on whatever control had opened under it by then, so the panel
	// opens once that click has gone by (and on a phone not at all).
	function select( entry, touch = false ) {

		// Several: as one selection.
		if ( Array.isArray( entry ) ) {

			setSelection( entry );
			return;

		}

		// Not what's on a locked drawing layer, or of a locked kind (layers.js): that can't be picked.
		if ( entry && models.isLayerLocked( entry ) ) entry = null;
		const was = selection;
		selected = entry;
		selection = entry ? [ entry ] : [];
		if ( was.length > 1 ) groupChanged();
		// A row of items (rows.js) shows as its line with dots on it instead: a box round all of a
		// long or bent row would be mostly empty ground.
		highlight.visible = boxShown( entry );
		// Nothing selected: Build's panel goes with the selection (placement.js clear).
		if ( ! entry ) return void panel.clear?.();
		highlight.setFromObject( entry.pivot );
		panel.focus( entry, ! touch );
		// Not on a phone, where the panel would cover the toolbar and most of the map left above the
		// library: the toolbar's Edit opens it there.
		if ( touch && ! PHONE.matches ) showPanelAfterTap( entry );

	}

	function showPanelAfterTap( entry ) {

		const show = () => {

			clearTimeout( timer );
			window.removeEventListener( 'click', show, true );
			if ( selected === entry ) panel.focus( entry, true );

		};
		window.addEventListener( 'click', show, true );
		// A drag has no click.
		const timer = setTimeout( show, 600 );

	}

	function rotateSelected( degrees, entry = selected ) {

		if ( ! entry ) return;
		// Several selected: all of them, about their middle, but for those that are locked.
		if ( group && selection.includes( entry ) ) {

			const free = unlockedOf( selection, 'turn', 'turned' );
			if ( free.length === 0 ) return;
			const before = free.map( stateOf );
			turnGroup( groupBase( group ), degrees );
			group.state.heading = ( group.state.heading + degrees + 360 ) % 360;
			if ( ! dragging ) recordTransform( `turn ${ free.length } items`, free, before, true );
			return;

		}

		if ( unlockedOf( [ entry ], 'turn', 'turned' ).length === 0 ) return;
		const before = [ stateOf( entry ) ];
		entry.state.heading = ( entry.state.heading + degrees + 360 ) % 360;
		models.apply( entry );
		// Unless it's following the mouse (the wheel while it's dragged: the move is the step).
		if ( ! dragging ) recordTransform( `turn ${ entry.state.name }`, [ entry ], before, true );

	}

	// --- several selected together -----------------------------------------------------------

	// Select these (several, or one or none as select() does). `primary`: the one picked last.
	function setSelection( entries, primary = null ) {

		// Never what's hidden (undo touching a hidden one, say): it couldn't be seen to be selected,
		// and Delete would take it unseen.
		// Nor what's on a locked drawing layer (layers.js).
		const list = [ ...new Set( entries ) ].filter( e => e && models.entries.includes( e ) && ! e.placing && ! models.isHidden( e ) && ! models.isLayerLocked( e ) );
		if ( list.length <= 1 ) {

			select( list[ 0 ] ?? null );
			return;

		}

		selection = list;
		selected = primary && list.includes( primary ) ? primary : list[ list.length - 1 ];
		highlight.visible = false;
		groupChanged();

	}

	// Shift+click: add it to what's selected, or take it out.
	function toggleSelected( entry ) {

		if ( selection.includes( entry ) ) setSelection( selection.filter( e => e !== entry ) );
		else setSelection( [ ...selection, entry ], entry );

	}

	// What's selected has changed between one or none and several, or which several.
	function groupChanged() {

		const several = selection.length > 1;
		const shown = several ? Math.min( selection.length, MAX_OUTLINES ) : 0;
		for ( let i = 0; i < Math.max( outlines.length, shown ); i ++ ) {

			if ( ! outlines[ i ] ) {

				outlines[ i ] = new BoxHelper( undefined, GROUP_COLOR );
				// Seen through what stands in front, like the handles.
				outlines[ i ].material.depthTest = false;
				outlines[ i ].material.transparent = true;
				outlines[ i ].renderOrder = 999;
				outlines[ i ].userData.noCollide = true;
				outlines[ i ].raycast = () => {};
				scene.add( outlines[ i ] );

			}

			outlines[ i ].visible = i < shown;

		}

		group = several ? makeGroup( selection ) : null;
		memberBoxes.clear();
		groupStale = true;
		showGroupPanel( false );

	}

	// The P panel's "N items", with what can be done to them all.
	function showGroupPanel( show ) {

		if ( ! group ) {

			panel.showGroup( null );
			return;

		}

		panel.showGroup( selection, {
			'Rotate left 15°': () => rotateSelected( - ROTATE_STEP ),
			'Rotate right 15°': () => rotateSelected( ROTATE_STEP ),
			'Copy': () => copySelection(),
			'Cut': () => cutSelection(),
			'Duplicate': () => duplicateSelection(),
			'Lock or unlock them': () => toggleLock(),
			'Hide them': () => toolbar.hideTarget( group ),
			'Delete them': () => deleteItems( selection ),
		}, { open: show } );

	}

	// Several selected, as one for the handles (a ring round them all with a knob to turn them about
	// their middle) and the toolbar (over them all). Its heading is the knob's: turning the knob
	// turns every one of them by as much, about the middle of where they stand (base, while turning).
	function makeGroup( members ) {

		const stand = {
			group: true,
			members,
			kind: null,
			params: null,
			footprint: new Box3(),
			state: { name: `${ members.length } items`, east: 0, north: 0, up: 0, heading: 0, scale: 1 },
			base: null,
			apply() {

				if ( stand.base ) turnGroup( stand.base, stand.state.heading - stand.base.heading );

			},
		};
		return stand;

	}

	// The middle of the group (the mean of where they stand: turning about it leaves it where it is)
	// and how far out they reach, and the box round them all in the scene (into `box`).
	function measureGroup( stand, box ) {

		box.makeEmpty();
		let east = 0;
		let north = 0;
		for ( const member of stand.members ) {

			box.union( memberBox( member ) );
			east += member.state.east;
			north += member.state.north;

		}

		if ( ! stand.base ) {

			stand.state.east = east / stand.members.length;
			stand.state.north = north / stand.members.length;

		}

		// The furthest corner of the box from the middle, as the corner of a square footprint.
		const cx = - stand.state.east;
		const cz = stand.state.north;
		const reach = Math.max( ...[ [ box.min.x, box.min.z ], [ box.max.x, box.min.z ], [ box.max.x, box.max.z ], [ box.min.x, box.max.z ] ].map( ( [ x, z ] ) => Math.hypot( x - cx, z - cz ) ) );
		const half = Number.isFinite( reach ) ? reach / Math.SQRT2 : 1;
		stand.footprint.min.set( - half, 0, - half );
		stand.footprint.max.set( half, 1, half );
		stand.state.up = box.min.y;

	}

	function memberBox( entry ) {

		let box = memberBoxes.get( entry );
		if ( ! box ) {

			box = new Box3().setFromObject( entry.pivot );
			memberBoxes.set( entry, box );

		}

		return box;

	}

	// An outline (a BoxHelper) drawn round a box, as BoxHelper.update() draws round an object.
	function outlineBox( helper, box ) {

		if ( box.isEmpty() ) return;
		const { min, max } = box;
		const array = helper.geometry.attributes.position.array;
		array.set( [
			max.x, max.y, max.z, min.x, max.y, max.z, min.x, min.y, max.z, max.x, min.y, max.z,
			max.x, max.y, min.z, min.x, max.y, min.z, min.x, min.y, min.z, max.x, min.y, min.z,
		] );
		helper.geometry.attributes.position.needsUpdate = true;
		helper.geometry.computeBoundingSphere();

	}

	// Where each of the group stands now, and the middle and heading they're turned from. The locked
	// ones aren't turned, so they're left out.
	function groupBase( stand ) {

		return {
			heading: stand.state.heading,
			east: stand.state.east,
			north: stand.state.north,
			members: stand.members.filter( entry => ! entry.locked ).map( entry => ( { entry, east: entry.state.east, north: entry.state.north, heading: entry.state.heading } ) ),
		};

	}

	// Turn the group from where it stood (base) by `degrees` about its middle: each one goes round
	// the middle, turned by as much itself, and settles on the ground where it lands.
	function turnGroup( base, degrees ) {

		const rad = degrees * Math.PI / 180;
		const cos = Math.cos( rad );
		const sin = Math.sin( rad );
		for ( const { entry, east, north, heading } of base.members ) {

			if ( ! models.entries.includes( entry ) ) continue;
			const de = east - base.east;
			const dn = north - base.north;
			entry.state.east = round2( base.east + de * cos + dn * sin );
			entry.state.north = round2( base.north - de * sin + dn * cos );
			entry.state.heading = round2( ( ( heading + degrees ) % 360 + 360 ) % 360 );
			models.apply( entry );

		}

	}

	// --- undo and redo -----------------------------------------------------------------------

	// What undo puts back: where it stands, which way it faces, its height and its params (a size).
	function stateOf( entry ) {

		const { east, north, heading, up, snap } = entry.state;
		return { east, north, heading, up, snap, params: entry.params ? { ...entry.params } : null };

	}

	// Put back `to` where it differs from `from` (the other end of the step), and nothing else: a
	// change made since that the step didn't make (a size or material typed in the P panel, the
	// "N items" fields) stays as it is.
	function putState( entry, to, from ) {

		const changes = {};
		for ( const key of [ 'east', 'north', 'heading', 'up', 'snap' ] ) if ( to[ key ] !== from[ key ] ) changes[ key ] = to[ key ];
		// A snapped height follows the ground: it isn't put back unless snapping changed.
		if ( to.snap && from.snap ) delete changes.up;
		Object.assign( entry.state, changes );
		const params = {};
		for ( const key of new Set( [ ...Object.keys( to.params ?? {} ), ...Object.keys( from.params ?? {} ) ] ) ) {

			if ( JSON.stringify( to.params?.[ key ] ) !== JSON.stringify( from.params?.[ key ] ) ) params[ key ] = to.params?.[ key ];

		}

		if ( entry.params && Object.keys( params ).length ) models.setParams( entry, params );
		else models.apply( entry );

	}

	// A step for having moved, turned or resized these from `before` to where they are now, if they
	// changed at all (snapped heights aside: they follow the ground). `merge`: one straight after
	// another on the same items (R, R, R) is one step.
	function recordTransform( label, entries, before, merge = false ) {

		const after = entries.map( stateOf );
		const moved = ( a, b ) => JSON.stringify( { ...a, up: a.snap ? 0 : a.up } ) !== JSON.stringify( { ...b, up: b.snap ? 0 : b.up } );
		if ( ! after.some( ( state, i ) => moved( state, before[ i ] ) ) ) return;
		const refs = [ ...entries ];
		const step = {
			label,
			refs,
			before,
			after,
			undo: () => putStates( refs, step.before, step.after ),
			redo: () => putStates( refs, step.after, step.before ),
		};
		if ( merge ) step.merge = top => {

			if ( top.label !== label || top.refs?.length !== refs.length || ! top.refs.every( ( e, i ) => history.resolve( e ) === refs[ i ] ) ) return false;
			step.before = top.before;
			return true;

		};
		history.push( step );

	}

	function putStates( refs, states, others ) {

		const entries = [];
		refs.forEach( ( ref, i ) => {

			const entry = history.resolve( ref );
			if ( ! entry ) return;
			putState( entry, states[ i ], others[ i ] );
			entries.push( entry );

		} );
		// Selected again, to see what moved back.
		if ( entries.length && ! entries.every( e => selection.includes( e ) ) ) setSelection( entries );

	}

	// Delete these, as one step with an Undo toast: undoing loads each back as it was.
	// Those that are locked stay, which the Undo toast says (or a toast of its own, if that's all).
	function deleteItems( entries ) {

		const present = entries.filter( e => models.entries.includes( e ) );
		const chosen = present.filter( e => ! e.locked );
		// What follows them (anchor rods set in a pour, columns and walls standing on a footing, and
		// what's set in those: follow.js) goes with them in the same step, the toast naming it.
		const carried = withFollowers( chosen, models.entries.filter( e => ! e.placing ) ).filter( f => f.leader && ! f.item.locked );
		const targets = [ ...chosen, ...carried.map( f => f.item ) ];
		const kept = present.length - chosen.length;
		if ( targets.length === 0 ) {

			unlockedOf( present, 'delete', 'deleted' );
			return;

		}

		const name = chosen.length === 1 ? chosen[ 0 ].state.name : itemCount( chosen.length );
		const nameOf = e => e.params?.label || e.state.name;
		const withThem = carried.length ? `, with ${ carried.map( f => `${ nameOf( f.item ) } (${ getKind( f.item.kind )?.followsKinds ? 'standing on' : 'set in' } ${ chosen.length === 1 && f.leader === chosen[ 0 ] ? 'it' : nameOf( f.leader ) })` ).join( ', ' ) }` : '';
		const step = removalStep( `delete ${ name }`, targets );
		history.push( step );
		step.redo();
		const note = kept ? ` (${ kept === 1 ? '1 locked item wasn\'t' : `${ kept } locked items weren't` } deleted)` : '';
		toolbar.offerUndo( `Deleted ${ name }${ withThem }${ note }`, () => history.undo( step ) );

	}

	// A step that takes entries away (redo) and loads them back (undo). Configs are taken as each
	// goes, so it comes back as it was then; sharedId and inConfig too: without them an item put back
	// would no longer be the record saved for everyone, so its panel couldn't update or remove it.
	function removalStep( label, entries ) {

		const refs = [ ...entries ];
		let configs = [];
		return {
			label,
			refs,
			async undo() {

				const epoch = history.epoch;
				const results = await Promise.allSettled( configs.map( config => models.load( config ) ) );
				// Another layout was opened while they loaded: not into that one.
				if ( history.epoch !== epoch ) {

					for ( const r of results ) if ( r.status === 'fulfilled' ) models.remove( r.value );
					return;

				}

				const back = [];
				results.forEach( ( r, i ) => {

					if ( r.status !== 'fulfilled' ) return;
					history.replace( refs[ i ], r.value );
					back.push( r.value );

				} );
				updateCount();
				const failed = results.length - back.length;
				if ( failed ) onError( `${ failed } could not be put back: ${ results.find( r => r.status === 'rejected' ).reason?.message ?? '' }` );
				if ( back.length ) setSelection( back );

			},
			redo() {

				const gone = refs.map( ref => history.resolve( ref ) );
				// Deselected first, not one by one as each goes.
				if ( gone.some( e => e && selection.includes( e ) ) ) select( null );
				configs = gone.map( entry => entry ? { ...models.toConfig( entry ), inConfig: entry.inConfig, sharedId: entry.sharedId } : null );
				for ( const entry of gone ) if ( entry ) models.remove( entry );
				// Those already gone (deleted some other way) aren't put back.
				for ( let i = refs.length - 1; i >= 0; i -- ) if ( ! configs[ i ] ) {

					refs.splice( i, 1 );
					configs.splice( i, 1 );

				}

			},
		};

	}

	// --- locking -----------------------------------------------------------------------------

	// Lock these (on) or unlock them, as one step to undo. Returns how many changed.
	function setLocked( entries, on ) {

		const targets = entries.filter( e => models.entries.includes( e ) && ! e.placing && e.locked !== on );
		if ( targets.length === 0 ) return 0;
		const refs = [ ...targets ];
		const put = value => {

			for ( const ref of refs ) {

				const entry = history.resolve( ref );
				if ( entry ) models.setLocked( entry, value );

			}

		};
		const name = targets.length === 1 ? targets[ 0 ].state.name : itemCount( targets.length );
		history.push( { label: `${ on ? 'lock' : 'unlock' } ${ name }`, undo: () => put( ! on ), redo: () => put( on ) } );
		put( on );
		return targets.length;

	}

	// The toolbar's and the edit bar's Lock, and Ctrl/Cmd+L: what's selected is unlocked if every
	// one of it is locked, else it's all locked.
	function toggleLock() {

		if ( selection.length === 0 ) return;
		const on = ! selection.every( e => e.locked );
		const changing = selection.filter( e => e.locked !== on );
		const name = changing.length === 1 ? changing[ 0 ].state.name : itemCount( changing.length );
		setLocked( changing, on );
		toast( on ? `Locked ${ name }: not to be moved, changed or deleted until unlocked (${ LOCK_KEY })` : `Unlocked ${ name }` );

	}

	// Join (the edit bar): existing structures selected, drawn as one solid (join-solids.js), each
	// kept as itself; or Separate, once all of them are in one join already. One step to undo.
	const joinable = entry => entry.kind === 'existing-structure' && entry.params?.status !== 'demo';
	function joinState() {

		const pieces = selection.filter( joinable );
		if ( pieces.length < 2 && ! pieces.some( e => joinOf( e.params.joined ) ) ) return null;
		const names = new Set( pieces.map( e => joinOf( e.params.joined ) ) );
		return names.size === 1 && ! names.has( null ) ? 'separate' : pieces.length >= 2 ? 'join' : null;

	}

	function toggleJoin() {

		const how = joinState();
		if ( ! how ) return;
		const pieces = unlockedOf( selection.filter( joinable ), how === 'join' ? 'join' : 'separate', how === 'join' ? 'joined' : 'separated' );
		if ( ! pieces.length ) return;
		const before = pieces.map( stateOf );
		let name = null;
		if ( how === 'join' ) {

			const taken = models.entries.map( e => joinOf( e.params?.joined ) ).filter( Boolean );
			name = pieces.map( e => joinOf( e.params.joined ) ).find( Boolean ) ?? nextJoinLabel( taken );

		}

		for ( const entry of pieces ) models.setParams( entry, { joined: name ?? undefined } );
		const label = how === 'join' ? `join ${ itemCount( pieces.length ) }` : `separate ${ itemCount( pieces.length ) }`;
		recordTransform( label, pieces, before );
		toast( how === 'join'
			? `Joined ${ itemCount( pieces.length ) } into one solid (${ name }): each is still its own item to select and change. Separate puts them apart`
			: `Separated ${ itemCount( pieces.length ) }: each drawn on its own again` );

	}

	// Those of `entries` that aren't locked, to be changed. Any that are locked stay as they are,
	// and a toast says so: `verb` (move) when that's all of them, `done` (moved) when it's some.
	function unlockedOf( entries, verb, done ) {

		const free = entries.filter( e => ! e.locked );
		const kept = entries.length - free.length;
		if ( kept === 0 ) return free;
		if ( free.length === 0 ) lockedToast( kept === 1 ? `Locked: unlock it to ${ verb } it (${ LOCK_KEY })` : `They're locked: unlock them to ${ verb } them (${ LOCK_KEY })` );
		else lockedToast( `${ kept === 1 ? '1 locked item wasn\'t' : `${ kept } locked items weren't` } ${ done }` );
		return free;

	}

	// A toast about something locked; the same one again straight after (R held down) isn't shown.
	let lockedSaid = { text: '', at: - Infinity };
	function lockedToast( text ) {

		const now = performance.now();
		if ( text === lockedSaid.text && now - lockedSaid.at < LOCKED_TOAST_TIME ) return;
		lockedSaid = { text, at: now };
		toast( text );

	}

	// --- copy and paste ----------------------------------------------------------------------

	function copySelection( { quiet = false } = {} ) {

		if ( selection.length === 0 ) return null;
		const data = clipboardOf( selection, models );
		clipboard = data;
		const kept = storeClipboard( data );
		copying = clipboardText( data );
		// The system clipboard too, where the browser lets it (for the keys, the copy event does it).
		navigator.clipboard?.writeText( copying ).catch( () => {} );
		if ( ! quiet ) toast( `Copied ${ itemCount( data.items.length ) }${ kept ? '' : ' (this tab only: the browser isn\'t keeping it)' }` );
		return data;

	}

	// Cut: copied and taken away. Pro items stay where they are while they're locked, as paste
	// wouldn't put them back (a free account would lose them); so do things locked in the editor;
	// the rest are cut.
	function cutSelection() {

		const pinned = selection.filter( entry => entry.locked );
		const locked = selection.filter( entry => ! entry.locked && configLocked( models.toConfig( entry ) ) );
		const entries = selection.filter( entry => ! entry.locked && ! locked.includes( entry ) );
		const notes = [
			locked.length ? `${ locked.length === 1 ? '1 Pro item wasn\'t cut' : `${ locked.length } Pro items weren't cut` }: ${ BUILD_PRO_SAYING }` : '',
			pinned.length ? `${ pinned.length === 1 ? '1 locked item wasn\'t cut' : `${ pinned.length } locked items weren't cut` }` : '',
		].filter( Boolean );
		const note = notes.join( '; ' );
		if ( entries.length === 0 ) {

			if ( pinned.length && ! locked.length ) lockedToast( pinned.length === 1 ? `Locked: unlock it to cut it (${ LOCK_KEY })` : `They're locked: unlock them to cut them (${ LOCK_KEY })` );
			else if ( note ) toast( note );
			return;

		}

		if ( locked.length || pinned.length ) setSelection( entries );
		if ( ! copySelection( { quiet: true } ) ) return;
		const step = removalStep( `cut ${ itemCount( entries.length ) }`, entries );
		history.push( step );
		step.redo();
		toolbar.offerUndo( `Cut ${ itemCount( entries.length ) }${ note ? ` (${ note })` : '' }`, () => history.undo( step ) );

	}

	// Whether a saved item (a config) is Pro and locked for this account (premium.js's gate).
	function configLocked( config ) {

		return libraryIdsOf( config ).some( id => isLocked( library.find( i => i.id === id ) ?? {} ) );

	}

	// Duplicate: what's selected again, PASTE_STEP metres east and south, not on the clipboard.
	function duplicateSelection() {

		if ( selection.length === 0 ) return Promise.resolve( [] );
		const data = clipboardOf( selection, models );
		const middle = middleOf( selection );
		return placeCopies( data, { east: middle.east + PASTE_STEP, north: middle.north - PASTE_STEP }, 'duplicate' );

	}

	// The clipboard: what this browser keeps, or the system clipboard's if that's newer (copied in
	// another browser, say). `text`: what the paste event brought from the system clipboard.
	function currentClipboard( text = '' ) {

		const stored = readStoredClipboard();
		const system = text ? parseClipboard( text ) : null;
		const mine = [ stored, clipboard ].filter( Boolean ).sort( ( a, b ) => b.copiedAt - a.copiedAt )[ 0 ] ?? null;
		return system && ( ! mine || system.copiedAt > mine.copiedAt ) ? system : mine;

	}

	// Paste at a point on the screen ({ x, y }: the pointer), or with none in the middle of the view.
	function paste( at, text = '' ) {

		const data = currentClipboard( text );
		if ( ! data ) {

			toast( 'Nothing to paste: select something and copy it first (Ctrl+C)' );
			return Promise.resolve( [] );

		}

		const rect = canvas.getBoundingClientRect();
		const spot = at ?? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
		const point = groundPoint( spot.x, spot.y );
		let middle;
		if ( point ) middle = localToEnu( point );
		else {

			const player = getPlayer();
			const rad = player.heading * Math.PI / 180;
			middle = { east: player.east + Math.sin( rad ) * 15, north: player.north + Math.cos( rad ) * 15 };

		}

		// Again where the last paste went: a step further along each time.
		if ( lastPaste && Math.hypot( middle.east - lastPaste.at.east, middle.north - lastPaste.at.north ) < 0.5 ) {

			lastPaste.step ++;
			middle = { east: lastPaste.at.east + PASTE_STEP * lastPaste.step, north: lastPaste.at.north - PASTE_STEP * lastPaste.step };

		} else lastPaste = { at: middle, step: 0 };

		return placeCopies( data, middle, 'paste' );

	}

	// Load the clipboard's items round `middle` as new items, as one step, and select them. Pro
	// items are left out while they're locked (premium.js's gate), saying how many.
	async function placeCopies( data, middle, verb ) {

		const allowed = [];
		let locked = 0;
		for ( const item of data.items ) {

			if ( configLocked( item.config ) ) locked ++;
			else allowed.push( item );

		}

		const pasted = verb === 'paste' ? 'pasted' : 'duplicated';
		if ( locked ) toast( `${ locked === 1 ? '1 Pro item wasn\'t' : `${ locked } Pro items weren't` } ${ pasted }: ${ BUILD_PRO_SAYING }` );
		if ( allowed.length === 0 ) return [];
		// What followed another copied with it (anchor rods, a column on its footing) follows the copy.
		return placeConfigs( pastedConfigs( allowed, middle ), verb, { said: !! locked } );

	}

	// New items from configs (pastedConfigs'), selected, as one step to undo. verb: 'paste',
	// 'duplicate', or another word for the step ('copy', 'array', 'mirror': transform-tool.js).
	async function placeConfigs( configList, verb, { said = false } = {} ) {

		const pasted = verb === 'paste' ? 'pasted' : verb === 'duplicate' ? 'duplicated' : 'made';
		cancelPlacing();
		cancelDrawing();
		const configs = configList.map( config => resolveItem( config, library ) );
		// Nothing is pasted onto a locked drawing layer (layers.js): copies from one go on no layer.
		for ( const config of configs ) if ( config.layer && models.isLayerLocked( { layer: config.layer } ) ) delete config.layer;
		const epoch = history.epoch;
		const results = await Promise.allSettled( configs.map( config => models.load( config ) ) );
		if ( history.epoch !== epoch ) {

			for ( const r of results ) if ( r.status === 'fulfilled' ) models.remove( r.value );
			return [];

		}

		const placed = results.filter( r => r.status === 'fulfilled' ).map( r => r.value );
		const failed = results.length - placed.length;
		if ( failed ) onError( `${ failed } of ${ results.length } couldn't be ${ pasted }: ${ results.find( r => r.status === 'rejected' ).reason?.message ?? '' }` );
		if ( placed.length === 0 ) return [];
		updateCount();
		setSelection( placed );
		// Undone, they're taken away; redone, loaded again as they were.
		const removal = removalStep( '', placed );
		history.push( {
			label: `${ verb } ${ itemCount( placed.length ) }`,
			undo: () => removal.redo(),
			redo: () => removal.undo(),
		} );
		if ( verb === 'paste' && ! said ) toast( `Pasted ${ itemCount( placed.length ) }` );
		return placed;

	}

	// --- selecting with a box ------------------------------------------------------------------

	function setBoxMode( on ) {

		boxMode = on;
		document.body.classList.toggle( 'box-select', on );

	}

	function startBox( e, add ) {

		const element = document.createElement( 'div' );
		element.className = 'select-box';
		document.body.append( element );
		boxing = { start: { x: e.clientX, y: e.clientY }, end: { x: e.clientX, y: e.clientY }, add, element };
		canvas.setPointerCapture( e.pointerId );
		drawBox();

	}

	function drawBox() {

		const { start, end, element } = boxing;
		element.style.transform = `translate( ${ Math.min( start.x, end.x ) }px, ${ Math.min( start.y, end.y ) }px )`;
		element.style.width = `${ Math.abs( end.x - start.x ) }px`;
		element.style.height = `${ Math.abs( end.y - start.y ) }px`;

	}

	// Let go: everything whose footprint is in the box or crosses it is selected (added to what was,
	// with Shift). A box too small to be one is a click on the ground: nothing selected, without Shift.
	function finishBox( e ) {

		const { start, add, element } = boxing;
		boxing = null;
		element.remove();
		const end = e ? { x: e.clientX, y: e.clientY } : start;
		const slop = e?.pointerType === 'touch' ? TOUCH_SLOP : CLICK_SLOP;
		if ( Math.hypot( end.x - start.x, end.y - start.y ) < slop ) {

			if ( ! add ) clickGround( e?.pointerType === 'touch' );
			else if ( pressedInside ) toggleSelected( pressedInside );
			return;

		}

		const box = { left: Math.min( start.x, end.x ), right: Math.max( start.x, end.x ), top: Math.min( start.y, end.y ), bottom: Math.max( start.y, end.y ) };
		const found = selectable().filter( entry => inScreenBox( entry, box ) );
		setSelection( add ? [ ...selection, ...found ] : found );

	}

	function cancelBox() {

		boxing?.element.remove();
		boxing = null;

	}

	// What a box or Ctrl/Cmd+A can select: what's shown and placed in this layout, not what loads for
	// everyone (models from config.js, items saved for everyone), which Shift+click can still pick,
	// nor what's on a locked drawing layer (layers.js).
	function selectable() {

		return models.entries.filter( entry => ! entry.placing && ! entry.inConfig && ! models.isHidden( entry ) && isVisible( entry.pivot ) && ! models.isLayerLocked( entry ) );

	}

	// Whether an entry's footprint on screen is in a box or crosses it: the rectangle round its box's
	// corners overlapping it, or for a row of items (rows.js) a point along its line in it, as a
	// row's box is mostly the ground between.
	function inScreenBox( entry, box ) {

		const rect = canvas.getBoundingClientRect();
		const kind = getKind( entry.kind );
		entry.pivot.updateWorldMatrix( true, false );
		const line = kind?.resize?.shape === 'points' ? kind.resize.points( entry.params ) : null;
		const points = [];
		// A single point (a note, markups.js): just that.
		if ( line?.length === 1 ) points.push( new Vector3( line[ 0 ][ 0 ], 0, - line[ 0 ][ 1 ] ) );
		if ( line ) {

			for ( let i = 0; i < line.length - 1; i ++ ) {

				const [ a, b ] = [ line[ i ], line[ i + 1 ] ];
				const n = Math.min( 50, Math.max( 1, Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) ) ) );
				// In its own frame, as rows.js has them: ( east, 0, - north ).
				for ( let k = 0; k <= n; k ++ ) points.push( new Vector3( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / n, 0, - ( a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / n ) ) );

			}

		} else {

			const { min, max } = entry.footprint;
			for ( const x of [ min.x, max.x ] ) for ( const y of [ min.y, max.y ] ) for ( const z of [ min.z, max.z ] ) points.push( new Vector3( x, y, z ) );

		}

		const screen = points.map( p => toScreen( entry.pivot.localToWorld( p ), camera, rect ) ).filter( p => p.visible );
		if ( screen.length === 0 ) return false;
		if ( line ) return screen.some( p => p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom );
		const xs = screen.map( p => p.x );
		const ys = screen.map( p => p.y );
		return Math.min( ...xs ) <= box.right && Math.max( ...xs ) >= box.left && Math.min( ...ys ) <= box.bottom && Math.max( ...ys ) >= box.top;

	}

	// Whether this browser keeps a clipboard (read again at most once a second: it's JSON).
	let stored = { at: - Infinity, has: false };
	function hasStoredClipboard() {

		const now = performance.now();
		if ( now - stored.at > 1000 ) stored = { at: now, has: !! readStoredClipboard() };
		return stored.has;

	}

	function itemCount( n ) {

		return n === 1 ? '1 item' : `${ n } items`;

	}

	// Get in a vehicle or machine: main.js's startDriving if it has one, else as V does.
	function drive( entry ) {

		if ( window.twin?.startDriving ) {

			window.twin.startDriving( entry );
			return;

		}

		if ( selected !== entry ) select( entry );
		for ( const type of [ 'keydown', 'keyup' ] ) window.dispatchEvent( new KeyboardEvent( type, { code: 'KeyV', key: 'v' } ) );

	}

	// One turn per notch of a mouse wheel, or per WHEEL_STEP pixels of a trackpad's scrolling.
	function wheelTurn( e ) {

		const delta = e.deltaY * ( e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1 );
		if ( Math.abs( delta ) >= WHEEL_NOTCH ) wheel = 0;
		else {

			wheel += delta;
			if ( Math.abs( wheel ) < WHEEL_STEP ) return 0;
			wheel = 0;

		}

		return Math.sign( delta ) * ROTATE_STEP;

	}

	// --- pointer and keyboard ------------------------------------------------------------

	// The left button can be let go while another is still held (e.g. right-drag to look); that
	// arrives as a pointermove, not a pointerup, so presses end whenever it is no longer down.
	function endPress( e ) {

		if ( dragging?.again && ! dragging.moved ) handles.pickFace( dragging.entry, dragging.again );
		finishDrag();
		if ( boxing ) finishBox( e );
		if ( drawing?.start ) finishDrawing( e );
		else if ( drawing?.press ) releaseLine( e );

	}

	canvas.addEventListener( 'pointermove', e => {

		pointer = { x: e.clientX, y: e.clientY };
		if ( ( dragging || boxing || drawing?.start || drawing?.press ) && ( e.buttons & 1 ) === 0 ) endPress( e );
		if ( boxing ) {

			boxing.end = { x: e.clientX, y: e.clientY };
			drawBox();

		}

		if ( drawing?.start ) {

			// Its far corner too, unless a size is being typed.
			if ( ! drawing.typed ) {

				const snapped = moveSnapper?.snap( e );
				drawing.end = snapped ? enuToLocal( snapped.east, snapped.north, drawing.start.y ) : null;

			}

			updateDrawing();

		}

		if ( drawing?.tool.mode === 'line' ) moveLine( e );
		if ( drawing?.tool.mode === 'custom' ) drawing.tool.onMove?.( e );
		if ( placing ) followPointer();
		// A press on an item selects it; it only moves once the pointer has gone further than a
		// click's slip, since from afar one pixel of jitter covers metres of ground.
		if ( dragging && ! dragging.moved && Math.hypot( e.clientX - dragging.press.x, e.clientY - dragging.press.y ) < dragging.slop ) return;
		if ( dragging?.locked ) {

			if ( ! dragging.said ) lockedToast( `Locked: unlock it to move it (${ LOCK_KEY })` );
			dragging.said = true;
			return;

		}

		if ( dragging && ! dragging.moved && dragging.kept ) lockedToast( `${ dragging.kept === 1 ? '1 locked item stays' : `${ dragging.kept } locked items stay` } where ${ dragging.kept === 1 ? 'it is' : 'they are' }` );
		if ( dragging?.side ) {

			dragSideways( e );
			return;

		}

		if ( dragging ) {

			const { entry, members } = dragging;
			// While a distance is being typed, it stands rather than the pointer.
			if ( dragging.typed ) return;
			const point = groundPoint( e.clientX, e.clientY, members.map( m => m.pivot ) );
			if ( point ) {

				// Several: each moves as far as the one under the pointer, keeping where they are from
				// each other, and settles on the ground where it lands. Snapped (snap-view.js
				// moveSnap): one of its corners, middles or its centre onto another's, flush on a
				// side, or lined up east-west or north-south.
				const i = members.indexOf( entry );
				const start = dragging.starts[ i ];
				const to = localToEnu( point.clone().add( dragging.offset ) );
				let delta = [ to.east - start.east, to.north - start.north ];
				if ( moveSnapper ) {

					dragging.snapMove ??= moveSnapper.startMove( members );
					const at = localToEnu( point );
					const snapped = moveSnapper.moveSnap( dragging.snapMove, delta, e, at );
					delta = snapped.delta;
					dragging.snapped = snapped.snap;

				}

				moveMembersBy( delta );
				dragging.pointer = { x: e.clientX, y: e.clientY };
				dragging.moved = true;
				showMoveReadout();

			}

		}

	} );

	canvas.addEventListener( 'pointerleave', () => {

		pointer = null;

	} );

	canvas.addEventListener( 'pointerdown', e => {

		if ( e.button !== 0 || controls.locked || isDriving() || handles.busy ) return;
		pointer = { x: e.clientX, y: e.clientY };

		if ( drawing?.tool.mode === 'line' ) {

			pressLine( e );
			suppressClick = true;
			return;

		}

		// A tool that takes the clicks itself (a markup, markups.js).
		if ( drawing?.tool.mode === 'custom' ) {

			drawing.tool.onPress?.( e );
			suppressClick = true;
			return;

		}

		if ( drawing ) {

			const start = groundPoint( e.clientX, e.clientY );
			if ( start && drawing.tool.mode === 'point' ) finishPoint( start, e.pointerType !== 'mouse' );
			else if ( start ) {

				// A rectangle's first corner lands on an object snap near the pointer (a corner, a
				// middle, a side: snap-view.js), at the ground's height there.
				const snapped = moveSnapper?.snap( e );
				drawing.start = snapped ? enuToLocal( snapped.east, snapped.north, start.y ) : start;
				drawing.startSnapped = !! snapped;
				drawing.typed = '';
				drawing.press = { x: e.clientX, y: e.clientY };
				canvas.setPointerCapture( e.pointerId );

			}

			suppressClick = true;
			return;

		}

		const mouse = e.pointerType === 'mouse';
		if ( placing ) {

			followPointer();
			commitPlacing( e.shiftKey, ! mouse );
			suppressClick = true;
			return;

		}

		finishDrag();
		let hit = pick( e.clientX, e.clientY );
		// Inside a drawn outline (a rectangle, say) with nothing on it there: a click selects it, but
		// a drag is still the ground's (a pan, a box), unless it's selected already and the tool moves
		// things: then it's dragged as by its edge.
		const inside = insideUnder( hit );
		pressedInside = inside?.entry ?? null;
		if ( inside ) hit = selection.includes( inside.entry ) && ! [ 'select', 'push' ].includes( handles.tool ) && ! ( e.shiftKey || e.ctrlKey || e.metaKey || boxMode ) ? inside : null;
		// Shift (or Ctrl/Cmd) and a click on something: added to what's selected, or taken out.
		const adding = e.shiftKey || e.ctrlKey || e.metaKey;
		if ( hit && adding ) {

			toggleSelected( hit.entry );
			suppressClick = true;
			return;

		}

		// The tool bar's Select and Push/Pull (tools.js) never move what's pressed: Select only selects
		// it, Push/Pull selects it and picks the face pressed, for its arrow.
		const tool = handles.tool;
		if ( hit && ( tool === 'select' || tool === 'push' ) ) {

			const together = selection.length > 1 && selection.includes( hit.entry );
			if ( ! together && hit.entry !== selected ) select( hit.entry, ! mouse );
			if ( tool === 'push' && ! together && ! hit.entry.locked && ! pushOutline( hit.entry ) ) handles.pickFace( hit.entry, hit.point.clone() );
			suppressClick = true;
			return;

		}

		if ( hit ) {

			// A click on what's already selected (alone) picks the face under the pointer (handles.js),
			// but not with the Move tool, which has no face arrows.
			const again = hit.entry === selected && selection.length <= 1 && tool !== 'move' ? hit.point.clone() : null;
			// One of several selected: they all move together.
			const together = selection.length > 1 && selection.includes( hit.entry );
			if ( ! together && hit.entry !== selected ) select( hit.entry, ! mouse );
			const slop = e.pointerType === 'touch' ? TOUCH_SLOP : CLICK_SLOP;
			// A locked one stays put: pressed and dragged, it says so (once the press is a drag).
			if ( hit.entry.locked ) {

				dragging = { locked: true, members: [], press: { x: e.clientX, y: e.clientY }, slop, moved: false };
				canvas.setPointerCapture( e.pointerId );
				suppressClick = true;
				return;

			}

			// Of several, the locked ones stay where they are while the rest move.
			const members = together ? selection.filter( m => ! m.locked ) : [ hit.entry ];
			if ( sideways() ) {

				// In an elevation: across the screen and up it, never into it.
				dragging = {
					side: { from: viewPlanePoint( e.clientX, e.clientY, hit.point ), through: hit.point.clone(), starts: members.map( m => ( { east: m.state.east, north: m.state.north, up: m.state.up } ) ), said: false },
					entry: hit.entry,
					members,
					kept: together ? selection.length - members.length : 0,
					before: members.map( stateOf ),
					press: { x: e.clientX, y: e.clientY },
					slop,
					moved: false,
				};
				canvas.setPointerCapture( e.pointerId );
				suppressClick = true;
				return;

			}

			const ground = groundPoint( e.clientX, e.clientY, members.map( m => m.pivot ) ) ?? hit.point;
			dragging = {
				again,
				entry: hit.entry,
				members,
				kept: together ? selection.length - members.length : 0,
				before: members.map( stateOf ),
				// Where each was, for a snapped or typed move from there (precision.js).
				starts: members.map( m => ( { east: m.state.east, north: m.state.north } ) ),
				typed: '',
				offset: _offset.copy( hit.entry.pivot.position ).sub( ground ).setY( 0 ).clone(),
				press: { x: e.clientX, y: e.clientY },
				slop,
				moved: false,
			};
			canvas.setPointerCapture( e.pointerId );
			suppressClick = true;
			return;

		}

		// On the ground with Shift, or with the edit bar's Select on: a box to select what's in it.
		if ( boxMode || ( open && adding ) ) {

			startBox( e, adding );
			suppressClick = true;
			return;

		}

		// Empty ground in plan view: a pan (plan-view.js), which lets go of what's selected if it's
		// only a click.
		if ( onGroundPress?.( e ) ) {

			suppressClick = true;
			return;

		}

		if ( open ) {

			clickGround( ! mouse );
			suppressClick = true;

		}

	} );

	canvas.addEventListener( 'pointerup', e => {

		if ( ( e.buttons & 1 ) === 0 ) endPress( e );

	} );

	// The browser took the touch over (scrolling, a system gesture) or capture was lost: stop
	// dragging, so the item doesn't later jump to wherever the next touch lands.
	canvas.addEventListener( 'pointercancel', () => {

		finishDrag();
		cancelBox();
		if ( drawing?.start ) cancelDrawing();
		// A press that turned out to be the browser's (a pinch, say) isn't a point.
		else if ( drawing?.press ) drawing.press = null;

	} );
	canvas.addEventListener( 'lostpointercapture', () => {

		finishDrag();
		cancelBox();

	} );

	// Whether the view is an elevation or looking up (plan-view.js), where a drag on the ground's plane
	// would run off into the distance.
	function sideways() {

		const face = camera.userData.plan?.face;
		return !! face && face !== 'top';

	}

	// The point under a point on screen on the plane square to the view through `through` (scene).
	function viewPlanePoint( x, y, through ) {

		const rect = canvas.getBoundingClientRect();
		_ndc.set( ( x - rect.left ) / rect.width * 2 - 1, - ( y - rect.top ) / rect.height * 2 + 1 );
		setFromView( raycaster, _ndc, camera );
		const { origin, direction } = raycaster.ray;
		return origin.clone().addScaledVector( direction, _offset.copy( through ).sub( origin ).dot( direction ) );

	}

	// A drag in an elevation: what's moved goes across the screen as the pointer does, and up or down
	// with it if it stands at a level of its own; what sits on the ground stays on it (a toast says
	// so once), its level being the P panel's.
	function dragSideways( e ) {

		const { side, members } = dragging;
		const to = viewPlanePoint( e.clientX, e.clientY, side.through );
		const { east: de, north: dn, up: du } = localToEnu( to.sub( side.from ) );
		let grounded = false;
		members.forEach( ( member, i ) => {

			if ( ! models.entries.includes( member ) ) return;
			const start = side.starts[ i ];
			member.state.east = round2( start.east + de );
			member.state.north = round2( start.north + dn );
			if ( member.state.snap ) grounded ||= Math.abs( du ) > 0.05;
			else member.state.up = round2( start.up + du );
			models.apply( member );

		} );
		if ( grounded && ! side.said ) {

			side.said = true;
			toast( 'In an elevation it moves across: it sits on the ground, so its level is set in the P panel' );

		}

		dragging.moved = true;

	}

	// What's being dragged, moved [ de, dn ] metres from where each began (to the millimetre).
	function moveMembersBy( [ de, dn ] ) {

		dragging.delta = [ de, dn ];
		dragging.members.forEach( ( member, i ) => {

			if ( ! models.entries.includes( member ) ) return;
			const start = dragging.starts[ i ];
			member.state.east = round3( start.east + de );
			member.state.north = round3( start.north + dn );
			models.apply( member );

		} );

	}

	// The readout by the pointer while an item is dragged: how far it has gone east, north and in
	// all, what it snapped to, or the distance being typed.
	const moveReadout = document.createElement( 'div' );
	moveReadout.id = 'move-readout';
	moveReadout.hidden = true;
	moveReadout.setAttribute( 'role', 'status' );
	document.body.append( moveReadout );
	function showMoveReadout() {

		if ( ! dragging?.delta || dragging.side ) return;
		const [ de, dn ] = dragging.delta;
		const signed = v => `${ v < 0 ? '−' : '+' }${ formatFigure( Math.abs( v ) ) }`;
		const typed = dragging.typed ? ` · typed ${ dragging.typed }, Enter` : ' · type a distance';
		moveReadout.textContent = `E ${ signed( de ) }  N ${ signed( dn ) } · ${ formatLength( Math.hypot( de, dn ) ) }${ typed }`;
		const at = dragging.pointer ?? dragging.press;
		moveReadout.style.transform = `translate( ${ ( at.x + 16 ).toFixed( 1 ) }px, ${ ( at.y - 34 ).toFixed( 1 ) }px )`;
		moveReadout.hidden = false;

	}

	// A distance typed while an item is dragged (precision.js typedMove): "3.5" along the way it's
	// going (square on an axis if near one), "@2,1.5" east and north. Enter makes it exactly that and
	// lets go; Esc puts it back where it was.
	window.addEventListener( 'keydown', e => {

		if ( ! dragging?.moved || dragging.side || ! dragging.delta || isTyping( e ) ) return;
		if ( e.key === 'Escape' ) {

			e.preventDefault();
			e.stopImmediatePropagation();
			moveMembersBy( [ 0, 0 ] );
			dragging.moved = false;
			finishDrag();
			return;

		}

		if ( e.key === 'Enter' ) {

			if ( ! dragging.typed ) return;
			e.preventDefault();
			e.stopImmediatePropagation();
			const delta = typedMove( dragging.typed, dragging.way ?? dragging.delta, parseTyped );
			if ( ! delta ) return;
			moveMembersBy( delta );
			finishDrag();
			return;

		}

		let typed = dragging.typed;
		if ( e.key === 'Backspace' ) typed = typed.slice( 0, - 1 );
		else if ( lengthKey( e.key, typed ) ) typed += e.key;
		else return;
		e.preventDefault();
		e.stopImmediatePropagation();
		// The way it was going when typing began, kept while the number is typed.
		if ( ! dragging.typed ) dragging.way = dragging.delta;
		dragging.typed = typed;
		const delta = typedMove( typed, dragging.way, parseTyped );
		if ( delta ) moveMembersBy( delta );
		showMoveReadout();

	}, { capture: true } );

	// Let go of what was being moved: a step to undo, if it moved.
	function finishDrag() {

		moveReadout.hidden = true;
		if ( dragging?.snapMove ) moveSnapper?.clear();
		if ( ! dragging ) return;
		const { members, before, moved } = dragging;
		dragging = null;
		if ( moved ) recordTransform( members.length === 1 ? `move ${ members[ 0 ].state.name }` : `move ${ members.length } items`, members, before );

	}

	// While editing, a click selects or places instead of capturing the mouse.
	controls.canLockPointer = () => {

		const allowed = ! suppressClick && ! placing && ! drawing;
		suppressClick = false;
		return allowed;

	};

	// The wheel turns what's being placed or moved, rather than whatever else it does over the scene
	// (zooming): taken here first, at the window, and marked as used.
	window.addEventListener( 'wheel', e => {

		if ( e.target !== canvas ) return;
		const turning = dragging?.entry;
		if ( ! placing && ! turning && ! handles.busy ) return;
		e.preventDefault();
		const degrees = handles.busy ? 0 : wheelTurn( e );
		if ( ! degrees ) return;
		if ( placing ) rotatePlacing( degrees );
		else rotateSelected( degrees, turning );

	}, { capture: true, passive: false } );

	// Dragging a card onto the scene. Only the scene takes the drop; let go anywhere else (over the
	// sidebar, say) and the card's dragend cancels it.
	window.addEventListener( 'dragover', e => {

		if ( ! e.dataTransfer?.types.includes( DRAG_TYPE ) || e.target !== canvas ) return;
		e.preventDefault();
		e.dataTransfer.dropEffect = 'copy';
		pointer = { x: e.clientX, y: e.clientY };
		followPointer();

	} );

	window.addEventListener( 'drop', e => {

		if ( ! e.dataTransfer?.types.includes( DRAG_TYPE ) || e.target !== canvas ) return;
		e.preventDefault();
		pointer = { x: e.clientX, y: e.clientY };
		followPointer();
		if ( placing?.entry ) commitPlacing( false );
		else if ( placing ) {

			// Still loading: place it when it arrives. No longer a drag, so dragend leaves it be.
			placing.fromDrag = false;
			placing.commitWhenLoaded = true;

		}

	} );

	window.addEventListener( 'keydown', e => {

		if ( isTyping( e ) || isDriving() ) return;
		// A selected flatten area: PageUp / PageDown raise and lower it (raise.js), with Ctrl, Cmd or
		// Alt too (a metre).
		if ( ( e.code === 'PageUp' || e.code === 'PageDown' ) && canRaise( selected ) && ! placing && ! drawing && ! handles.busy ) {

			e.preventDefault();
			if ( selected.locked ) lockedToast( `Locked: unlock it to raise or lower it (${ LOCK_KEY })` );
			else raising.nudge( selected, e.code === 'PageUp' ? 1 : - 1, e );
			return;

		}

		if ( e.ctrlKey || e.metaKey || e.altKey ) return;
		if ( e.code === 'KeyL' && ! e.repeat ) setOpen( ! open );
		else if ( e.code === 'Escape' ) {

			// A drag put back is all Esc does: Move or Push/Pull stays (tools.js).
			if ( handles.busy ) {

				handles.cancel();
				e.preventDefault();

			} else if ( boxing ) cancelBox();
			else if ( drawing ) cancelDrawing();
			else if ( placing ) cancelPlacing();
			else if ( selection.length === 0 && boxMode ) setBoxMode( false );
			else select( null );

		} else if ( drawing?.tool.mode === 'line' && ( e.code === 'Enter' || e.code === 'NumpadEnter' ) ) {

			e.preventDefault();
			finishLine();

		} else if ( drawing?.tool.mode === 'line' && ( e.code === 'Backspace' || e.code === 'Delete' ) ) {

			e.preventDefault();
			undoPoint();

		} else if ( e.code === 'KeyR' ) {

			const step = e.shiftKey ? - ROTATE_STEP : ROTATE_STEP;
			if ( placing ) rotatePlacing( step );
			else rotateSelected( step );

		} else if ( ( e.code === 'Delete' || e.code === 'Backspace' ) && selected && ! placing && ! handles.busy ) {

			e.preventDefault();
			// A point picked out on a flatten area shaped by its points goes, not the area (handles.js).
			if ( ! group && handles.removePicked() ) return;
			toolbar.remove( group ?? selected );

		}

	}, true );

	// Ctrl/Cmd with A, C, X, V, D, L, Z and Y: select all, copy, cut, paste, duplicate, lock or
	// unlock, undo and redo.
	// Not while typing (a field's own copy and paste...), nor while text on the page is selected
	// (copying that), nor driving. Paste opens the library if it's closed. Undo and redo work
	// whenever editing, and also from a field of the item's panel: what's typed there is applied as
	// it's typed, so the field lets go (keeping it, as one step) and that step is undone. A toast says
	// what was undone, as it may be off screen.
	window.addEventListener( 'keydown', e => {

		const undoKey = e.code === 'KeyZ' || e.code === 'KeyY';
		const panelField = undoKey && e.target instanceof HTMLElement && e.target.closest( '.lil-gui' ) && ! ( e.target instanceof HTMLTextAreaElement ) && ! e.target.isContentEditable;
		if ( ! ( e.ctrlKey || e.metaKey ) || e.altKey || ( isTyping( e ) && ! panelField ) || isDriving() || dialogOpen() ) return;
		const textSelected = !! window.getSelection?.()?.toString();
		const busy = handles.busy || !! dragging || !! boxing;
		switch ( e.code ) {

			case 'KeyA':
				// Only while building, where there's nothing else to select.
				if ( ! open && selection.length === 0 ) return;
				e.preventDefault();
				cancelPlacing();
				cancelDrawing();
				setSelection( selectable() );
				break;
			case 'KeyC':
				if ( textSelected || selection.length === 0 ) return;
				// The browser's copy event follows, and puts it on the system clipboard (see below).
				copySelection();
				break;
			case 'KeyX':
				if ( textSelected || selection.length === 0 || busy ) return;
				cutSelection();
				break;
			case 'KeyV':
				if ( busy ) return;
				// With the library closed (walking round, the pointer captured to look) it opens, and
				// what's pasted goes in the middle of the view.
				if ( ! open ) {

					setOpen( true );
					startPaste( null );

				} else startPaste();
				// The browser's paste event brings the system clipboard, if it will; else this browser's.
				break;
			case 'KeyD':
				if ( selection.length === 0 || busy ) return;
				e.preventDefault();
				duplicateSelection();
				break;
			case 'KeyL':
				// Not the browser's address bar, while something's selected.
				if ( selection.length === 0 || busy ) return;
				e.preventDefault();
				toggleLock();
				break;
			case 'KeyZ':
				if ( busy ) return;
				e.preventDefault();
				if ( panelField ) e.target.blur();
				if ( e.shiftKey ) redoStep();
				else undoStep();
				break;
			case 'KeyY':
				if ( busy || e.metaKey ) return;
				e.preventDefault();
				if ( panelField ) e.target.blur();
				redoStep();
				break;

		}

	}, true );

	function undoStep() {

		const label = history.undoLabel;
		if ( ! history.canUndo ) return toast( 'Nothing to undo' );
		history.undo();
		toast( label ? `Undone: ${ label }` : 'Undone' );

	}

	function redoStep() {

		const label = history.redoLabel;
		if ( ! history.canRedo ) return toast( 'Nothing to redo' );
		history.redo();
		toast( label ? `Redone: ${ label }` : 'Redone' );

	}

	// A modal dialog (a Pro dialog, a project's) has the keys.
	function dialogOpen() {

		return !! document.querySelector( 'dialog[open]' );

	}

	function startPaste( spot = pointer ) {

		clearTimeout( pasting?.timer );
		const at = spot ? { ...spot } : null;
		pasting = { at, timer: setTimeout( () => {

			pasting = null;
			paste( at );

		}, PASTE_WAIT ) };

	}

	document.addEventListener( 'copy', e => {

		if ( ! copying ) return;
		const text = copying;
		copying = null;
		if ( isTyping( e ) || window.getSelection?.()?.toString() ) return;
		e.clipboardData?.setData( 'text/plain', text );
		e.preventDefault();

	} );
	document.addEventListener( 'cut', e => {

		if ( ! copying ) return;
		const text = copying;
		copying = null;
		if ( isTyping( e ) || window.getSelection?.()?.toString() ) return;
		e.clipboardData?.setData( 'text/plain', text );
		e.preventDefault();

	} );
	document.addEventListener( 'paste', e => {

		if ( ! pasting || isTyping( e ) ) return;
		clearTimeout( pasting.timer );
		const { at } = pasting;
		pasting = null;
		e.preventDefault();
		paste( at, e.clipboardData?.getData( 'text/plain' ) ?? '' );

	} );

	// --- tools: drawing areas and picking points -------------------------------------------

	// Drag out a rectangle on the ground, lined up with the way you're looking, or pick a point.
	function startDrawing( tool ) {

		cancelPlacing();
		cancelDrawing();
		select( null );
		document.exitPointerLock?.();
		const outline = new LineLoop( new BufferGeometry(), new LineBasicMaterial( { color: tool.color ?? 0xff3322 } ) );
		outline.visible = false;
		scene.add( outline );
		drawing = { tool, start: null, heading: getPlayer().heading, outline };
		root.classList.add( 'placing' );
		tool.card.classList.add( 'active' );
		tool.onStart?.();

	}

	// The rectangle from the drag start to the pointer, in the drawing's own axes.
	// Snapped or typed (precision.js), its sizes are exact (`exact`); else to the 10 cm.
	function drawnRectangle() {

		const end = drawing.end ?? ( pointer && groundPoint( pointer.x, pointer.y ) );
		if ( ! end ) return null;
		const a = localToEnu( drawing.start );
		const b = localToEnu( end );
		const rad = drawing.heading * Math.PI / 180;
		const de = b.east - a.east;
		const dn = b.north - a.north;
		let across = de * Math.cos( rad ) - dn * Math.sin( rad );
		let along = de * Math.sin( rad ) + dn * Math.cos( rad );
		// A size typed: "6 x 4" (across, then along: as it faces), or one number for across; each
		// the way the drag goes.
		const sizes = typedSizes( drawing.typed );
		if ( sizes ) {

			across = Math.sign( across || 1 ) * sizes[ 0 ];
			if ( sizes.length > 1 ) along = Math.sign( along || 1 ) * sizes[ 1 ];

		}

		// The middle: half of each from the first corner, turned back onto the ground.
		const u = across / 2, v = along / 2;
		return {
			across,
			along,
			east: a.east + u * Math.cos( rad ) + v * Math.sin( rad ),
			north: a.north - u * Math.sin( rad ) + v * Math.cos( rad ),
			height: drawing.start.y,
			exact: !! sizes || !! drawing.end || drawing.startSnapped,
		};

	}

	// A rectangle's size typed while it's drawn: [ across ] or [ across, along ] (m), or null.
	function typedSizes( text ) {

		if ( ! text ) return null;
		const parts = text.split( /\s*[x×*]\s*/i ).filter( Boolean );
		if ( ! parts.length || parts.length > 2 ) return null;
		const values = parts.map( parseTyped );
		return values.every( v => Number.isFinite( v ) && v > 0 ) ? values : null;

	}

	// A size typed while a rectangle is drawn (its far corner held): "6 x 4" or "6"; Enter makes it
	// that, Esc stops drawing it.
	window.addEventListener( 'keydown', e => {

		if ( ! drawing?.start || ! drawing.press || isTyping( e ) ) return;
		if ( e.key === 'Enter' ) {

			if ( ! typedSizes( drawing.typed ) ) return;
			e.preventDefault();
			e.stopImmediatePropagation();
			finishDrawing( { pointerType: 'mouse', clientX: Infinity, clientY: Infinity, typed: true } );
			return;

		}

		let typed = drawing.typed ?? '';
		if ( e.key === 'Backspace' ) typed = typed.slice( 0, - 1 );
		else if ( /^[xX*×]$/.test( e.key ) || ( lengthKey( e.key, typed ) && ! /^[;@+-]$/.test( e.key ) ) ) typed += e.key;
		else return;
		e.preventDefault();
		e.stopImmediatePropagation();
		drawing.typed = typed;
		updateDrawing();

	}, { capture: true } );

	// What a rectangle being drawn measures, by the pointer.
	function showDrawingReadout( rect ) {

		const at = pointer ?? drawing.press;
		const typed = drawing.typed ? ` · typed ${ drawing.typed }, Enter` : ' · type W x L';
		moveReadout.textContent = isImperial() ? `${ formatFigure( Math.abs( rect.across ) ) } × ${ formatFigure( Math.abs( rect.along ) ) }${ typed }` : `${ Math.abs( rect.across ).toFixed( 3 ) } × ${ Math.abs( rect.along ).toFixed( 3 ) } m${ typed }`;
		moveReadout.style.transform = `translate( ${ ( at.x + 16 ).toFixed( 1 ) }px, ${ ( at.y + 18 ).toFixed( 1 ) }px )`;
		moveReadout.hidden = false;

	}

	function updateDrawing() {

		const rect = drawnRectangle();
		if ( ! rect ) return;
		showDrawingReadout( rect );
		const rad = drawing.heading * Math.PI / 180;
		const corners = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ i, j ] ) => {

			const x = i * rect.across / 2;
			const y = j * rect.along / 2;
			const east = rect.east + x * Math.cos( rad ) + y * Math.sin( rad );
			const north = rect.north - x * Math.sin( rad ) + y * Math.cos( rad );
			return new Vector3( - east, rect.height + 0.2, north );

		} );
		drawing.outline.geometry.setFromPoints( corners );
		drawing.outline.visible = true;
		// What the tool makes of it, where that's more than the rectangle (an excavation drawn by its
		// floor reaches out to the top of its cut): outlined dashed, with its size by the pointer.
		const preview = drawing.tool.preview?.( { width: Math.abs( rect.across ), length: Math.abs( rect.along ) } );
		if ( preview ) showPreview( rect, preview );

	}

	// preview: { top: { u0, u1, v0, v1 } in the rectangle's frame (u across, v along), label }.
	function showPreview( rect, { top, label } ) {

		if ( top ) {

			if ( ! drawing.top ) {

				drawing.top = new LineLoop( new BufferGeometry(), new LineDashedMaterial( { color: drawing.tool.color ?? 0xff3322, dashSize: 0.8, gapSize: 0.5 } ) );
				scene.add( drawing.top );

			}

			const rad = drawing.heading * Math.PI / 180;
			const corners = [ [ top.u0, top.v0 ], [ top.u1, top.v0 ], [ top.u1, top.v1 ], [ top.u0, top.v1 ] ].map( ( [ u, v ] ) => new Vector3( - ( rect.east + u * Math.cos( rad ) + v * Math.sin( rad ) ), rect.height + 0.2, rect.north - u * Math.sin( rad ) + v * Math.cos( rad ) ) );
			drawing.top.geometry.setFromPoints( corners );
			drawing.top.computeLineDistances();
			drawing.top.visible = true;

		}

		if ( label && pointer ) {

			if ( ! drawing.label ) {

				drawing.label = document.createElement( 'div' );
				drawing.label.className = 'handle-label row-label drawing-label';
				document.body.append( drawing.label );

			}

			if ( drawing.label.textContent !== label ) drawing.label.textContent = label;
			drawing.label.style.transform = `translate( ${ pointer.x.toFixed( 1 ) }px, ${ ( pointer.y - 26 ).toFixed( 1 ) }px ) translate( -50%, -100% )`;

		}

	}

	// e is the pointer event that ended the press.
	async function finishDrawing( e ) {

		const { heading, tool, start, press } = drawing;
		// A click makes an area of the tool's default size where it was pressed. Whether the
		// pointer moved is judged on screen: from a distance one pixel covers metres of ground, so
		// a click that slipped a pixel would otherwise make a sliver.
		const slop = e.pointerType === 'touch' ? TOUCH_SLOP : CLICK_SLOP;
		const clicked = ! e.typed && ! drawing.end && Math.hypot( e.clientX - press.x, e.clientY - press.y ) < slop;
		const { east, north } = localToEnu( start );
		const rect = clicked ? { across: 0, along: 0, east, north, height: start.y } : drawnRectangle();
		cancelDrawing();
		if ( ! rect ) return;
		// Close up, a drag can be under a metre: one that short both ways counts as a click too, and
		// one that short one way takes the tool's default size that way.
		const [ defaultWidth, defaultLength ] = tool.defaultSize ?? [ 10, 10 ];
		const dragged = Math.abs( rect.across ) >= 1 || Math.abs( rect.along ) >= 1 || ( !! rect.exact && ( Math.abs( rect.across ) >= 0.05 || Math.abs( rect.along ) >= 0.05 ) );
		// Snapped or typed, to the millimetre; free, to the 10 cm. (Close up, a drag under a metre
		// still takes the default, unless it's exact.)
		const size = v => rect.exact ? round3( Math.abs( v ) ) : Math.round( Math.abs( v ) * 10 ) / 10;
		const least = rect.exact ? 0.05 : 1;
		const width = Math.abs( rect.across ) < least ? defaultWidth : size( rect.across );
		const length = Math.abs( rect.along ) < least ? defaultLength : size( rect.along );
		await runTool( tool, {
			east: rect.exact ? round3( rect.east ) : Math.round( rect.east * 100 ) / 100,
			north: rect.exact ? round3( rect.north ) : Math.round( rect.north * 100 ) / 100,
			height: rect.height,
			heading: Math.round( heading * 10 ) / 10,
			width,
			length,
			dragged,
		}, e.pointerType !== 'mouse' );

	}

	async function finishPoint( point, touch ) {

		const { heading, tool } = drawing;
		cancelDrawing();
		const { east, north } = localToEnu( point );
		await runTool( tool, { east: Math.round( east * 100 ) / 100, north: Math.round( north * 100 ) / 100, height: point.y, heading: Math.round( heading * 10 ) / 10 }, touch );

	}

	async function runTool( tool, shape, touch ) {

		try {

			const entry = await tool.onDone( shape );
			if ( entry?.pivot ) select( entry, touch );

		} catch ( err ) {

			onError( `${ tool.name }: ${ err.message }` );

		}

	}

	function cancelDrawing() {

		const tool = drawing?.tool;
		stopDrawing();
		tool?.onCancel?.();

	}

	function stopDrawing() {

		if ( ! drawing ) return;
		moveReadout.hidden = true;
		if ( drawing.start ) moveSnapper?.clear();
		for ( const line of [ drawing.outline, drawing.top ] ) {

			if ( ! line ) continue;
			scene.remove( line );
			line.geometry.dispose();
			line.material.dispose();

		}

		drawing.label?.remove();

		drawing.tool.card?.classList.remove( 'active' );
		drawing = null;
		root.classList.remove( 'placing' );
		document.body.classList.remove( 'drawing-line' );

	}

	// --- drawing a line: a row of items ------------------------------------------------------

	// Click points on the ground for a line, corners and all (rows.js): a double-click, Enter or
	// finishLine() ends it, a click on the first point closes it into a loop and ends it, Backspace
	// or undoPoint() takes the last point back and Esc cancels; on a finger each tap is a point. A
	// press dragged out before any point is clicked makes a straight line at once. spec: { name,
	// card (marked while drawing), points (any to start with), onChange( points, cursor ), onDone(
	// points, touch ) (may return a placed entry, which is then selected), onCancel() }. Points are
	// on the ground, as positions in the scene; cursor is the point on the ground under the pointer,
	// or null (none, or a finger that has been lifted); it is the first point itself while the
	// pointer is on that, about to close the loop. closes: false never closes it (a trench's path).
	function startLine( spec ) {

		cancelPlacing();
		cancelDrawing();
		select( null );
		document.exitPointerLock?.();
		drawing = { tool: { ...spec, mode: 'line' }, points: [ ...( spec.points ?? [] ) ], press: null, click: null, cursor: null };
		root.classList.add( 'placing' );
		spec.card?.classList.add( 'active' );
		document.body.classList.add( 'drawing-line' );
		lineChanged();

	}

	function pressLine( e ) {

		const point = surfacePoint( e.clientX, e.clientY );
		if ( ! point ) return;
		drawing.press = { x: e.clientX, y: e.clientY, point, moved: false };
		canvas.setPointerCapture( e.pointerId );

	}

	function moveLine( e ) {

		const { press } = drawing;
		const slop = e.pointerType === 'touch' ? TOUCH_SLOP : CLICK_SLOP;
		if ( press && ! press.moved ) press.moved = Math.hypot( e.clientX - press.x, e.clientY - press.y ) >= slop;
		drawing.cursor = firstPointAt( e.clientX, e.clientY, e.pointerType !== 'mouse' ) ?? surfacePoint( e.clientX, e.clientY );
		lineChanged();

	}

	// The first point, if it's under the pointer and two or more have been added after it.
	function firstPointAt( x, y, touch ) {

		const [ first ] = drawing.points;
		if ( drawing.points.length < 3 || drawing.tool.closes === false ) return null;
		const spot = toScreen( first, camera, canvas.getBoundingClientRect() );
		return spot.visible && Math.hypot( spot.x - x, spot.y - y ) <= CLOSE_RADIUS * ( touch ? 2 : 1 ) ? first : null;

	}

	// A click adds a point, and a second one straight after it finishes; one on the first point
	// closes the loop. A drag adds the point it ends at, or, from the first press, is the whole line.
	function releaseLine( e ) {

		const { press, click } = drawing;
		drawing.press = null;
		const touch = e.pointerType !== 'mouse';
		const slop = touch ? TOUCH_SLOP : CLICK_SLOP;
		const now = performance.now();
		const first = firstPointAt( press.moved ? e.clientX : press.x, press.moved ? e.clientY : press.y, touch );
		// The first press dragged only a little was a click.
		if ( press.moved && drawing.points.length === 0 && Math.hypot( e.clientX - press.x, e.clientY - press.y ) < LINE_DRAG * ( touch ? 2 : 1 ) ) press.moved = false;
		if ( first ) {

			drawing.points.push( first.clone() );
			drawing.click = null;
			finishLine( touch );
			return;

		} else if ( press.moved ) {

			const end = surfacePoint( e.clientX, e.clientY ) ?? drawing.cursor;
			drawing.click = null;
			if ( end && drawing.points.length === 0 ) {

				drawing.points.push( press.point, end );
				finishLine( touch );
				return;

			}

			if ( end ) drawing.points.push( end );

		} else if ( click && now - click.time < DOUBLE_CLICK && Math.hypot( press.x - click.x, press.y - click.y ) < slop ) {

			drawing.click = null;
			if ( finishLine( touch ) ) return;

		} else {

			drawing.points.push( press.point );
			drawing.click = { x: press.x, y: press.y, time: now };

		}

		// A finger isn't over the ground once it's lifted.
		if ( touch ) drawing.cursor = null;
		lineChanged();

	}

	// End the line and hand it over, if it has two points or more (true then).
	function finishLine( touch = false ) {

		if ( drawing?.tool.mode !== 'line' || drawing.points.length < 2 ) return false;
		const { tool, points } = drawing;
		stopDrawing();
		// On a phone the library sheet stepped aside for the line (rows.css); it stays folded so that
		// the line just drawn, and the dots to change it, aren't under it. Library opens it again.
		if ( PHONE.matches ) setOpen( false );
		Promise.resolve()
			.then( () => tool.onDone( points, touch ) )
			.then( entry => entry?.pivot && select( entry, touch ), err => onError( `${ tool.name }: ${ err.message }` ) );
		return true;

	}

	function undoPoint() {

		if ( drawing?.tool.mode !== 'line' ) return;
		drawing.points.pop();
		drawing.click = null;
		lineChanged();

	}

	// While the first press is dragged out, the line runs from where it was pressed.
	function lineChanged() {

		const { points, press, cursor } = drawing;
		drawing.tool.onChange?.( press?.moved && points.length === 0 ? [ press.point ] : points, cursor );

	}

	// --- helpers -------------------------------------------------------------------------

	// Whether one selected item shows its box. A row, line or drawn outline (resize shape 'points')
	// shows as its line with dots on it instead: a box round all of a long or bent one would be mostly
	// empty ground. But the Select and Move tools hide those dots (handles.js TOOL_HANDLES), and
	// then the box is all that shows it's selected.
	function boxShown( entry ) {

		if ( ! entry ) return false;
		const shape = getKind( entry.kind )?.resize?.shape;
		const points = ( typeof shape === 'function' ? shape( entry.params ?? {} ) : shape ) === 'points';
		if ( ! points ) return true;
		const tool = handles.tool;
		return !! tool && tool !== 'all' && tool !== 'push';

	}

	// The point on the ground (or on another model) under the cursor, skipping `exclude`.
	function groundPoint( x, y, exclude ) {

		// exclude: what's being placed (one pivot, or a set's), which the pointer looks through.
		const excluded = exclude ? [ exclude ].flat() : [];
		const hit = castFromScreen( x, y, [ ...getGround(), models.group ] )
			.find( h => ! excluded.some( pivot => isInside( h.object, pivot ) ) );
		return hit ? hit.point.clone() : levelZeroPoint();

	}

	// Where the last cast pointer ray meets level 0, for when it hits no ground: the 3D map hidden,
	// or its tiles not loaded there yet. Not past the horizon or far out of the site.
	function levelZeroPoint() {

		const { origin, direction } = raycaster.ray;
		if ( direction.y > - 1e-3 ) return null;
		const along = - origin.y / direction.y;
		if ( along < 0 || along > LEVEL_ZERO_REACH ) return null;
		return origin.clone().addScaledVector( direction, along );

	}

	// The ground (Google's mesh, dug and piled earth) under the cursor, not what's placed on it.
	function surfacePoint( x, y ) {

		return castFromScreen( x, y, getGround() )[ 0 ]?.point.clone() ?? null;

	}

	// The placed model under the cursor, unless something else (a building) is in front of it. What's
	// on a locked drawing layer (layers.js) is looked through, as if it weren't there.
	function pick( x, y ) {

		const hit = castFromScreen( x, y, [ ...getGround(), models.group ] ).find( h => {

			const entry = models.entryFor( h.object );
			// Seeing below ground (see-below.js), a click goes through the ground to what's under it.
			return entry ? ! models.isLayerLocked( entry ) : ! models.seeBelow;

		} );
		const entry = hit && models.entryFor( hit.object );
		return entry && ! entry.placing ? { entry, point: hit.point } : null;

	}

	// The drawn outline the last cast pointer ray (pick's) goes through the inside of, given what pick
	// found there: whatever is on it goes first, but for a picture laid under it that's bigger.
	function insideUnder( hit ) {

		if ( hit && hit.entry.kind !== IMAGE_KIND ) return null;
		const inside = insidePick( raycaster.ray );
		if ( ! inside || ! hit ) return inside;
		const { params, state } = hit.entry;
		return inside.area < params.width * heightOf( params ) * state.scale ** 2 ? inside : null;

	}

	// A click on the ground: the outline it's inside of selected (made a solid, with Push/Pull, as a
	// press on its edge does), or else nothing.
	function clickGround( touch = false ) {

		const entry = pressedInside;
		pressedInside = null;
		if ( ! entry || ! models.entries.includes( entry ) ) {

			select( null );
			return;

		}

		if ( entry !== selected || selection.length > 1 ) select( entry, touch );
		if ( handles.tool === 'push' ) pushOutline( entry );

	}

	function castFromScreen( x, y, objects ) {

		const rect = canvas.getBoundingClientRect();
		_ndc.set( ( x - rect.left ) / rect.width * 2 - 1, - ( y - rect.top ) / rect.height * 2 + 1 );
		setFromView( raycaster, _ndc, camera );
		// Hidden things (flatten zones outside build mode) can't be clicked.
		return raycaster.intersectObjects( objects, true ).filter( h => h.object.isMesh && isVisible( h.object ) && passesHitFilters( h ) );

	}

	return {
		// A built-in card's drawn picture (a data URL) now, drawing it first if it isn't yet (the
		// Pro pack's dialog shows them before they're scrolled to); null before the library opens.
		thumbnailOf( id ) {

			return thumbnails?.now( id ) ?? null;

		},
		update() {

			if ( group ) {

				if ( groupStale ) {

					groupStale = false;
					measureGroup( group, groupBox );
					selection.slice( 0, MAX_OUTLINES ).forEach( ( entry, i ) => {

						outlineBox( outlines[ i ], memberBox( entry ) );
						outlines[ i ].material.color.setHex( entry.locked ? LOCKED_COLOR : GROUP_COLOR );

					} );

				}

				_box.copy( groupBox );

			} else if ( selected ) {

				_box.setFromObject( selected.pivot );
				highlight.setFromObject( selected.pivot );
				highlight.material.color.setHex( selected.locked ? LOCKED_COLOR : SELECTED_COLOR );
				// The tool can change while it's selected (Select hides the dots that stand in for the box).
				highlight.visible = boxShown( selected );

			}

			// Handles and the toolbar are for the pointer: not while it's captured to look around,
			// or for something hidden (an excavation once the library closes).
			const target = group ?? selected;
			const seen = group ? selection.some( e => isVisible( e.pivot ) ) : selected && isVisible( selected.pivot );
			const shown = target && ! controls.locked && ! isDriving() && seen ? target : null;
			// A locked one has no handles; several have theirs while any of them isn't locked.
			const fixed = group ? selection.every( e => e.locked ) : !! selected?.locked;
			// In an elevation or looking up (plan-view.js) the handles, made for the ground, aren't shown.
			handles.update( fixed || sideways() ? null : shown, _box );
			// Out of the way while the item is moved or a handle dragged.
			toolbar.update( dragging?.moved || handles.busy ? null : shown, _box, handles.onScreen() );
			if ( placing?.entry && placing.commitWhenLoaded ) commitPlacing( false );
			editBar.update( {
				shown: ( open || selection.length > 1 ) && ! isDriving(),
				boxing: boxMode,
				selected: selection.length,
				locked: selection.length > 0 && selection.every( e => e.locked ),
				join: joinState(),
				canPaste: !! clipboard || hasStoredClipboard(),
				undo: history.undoLabel,
				redo: history.redoLabel,
			} );

		},
		// The library opened on one item's card (?item=<id>, from World Drive Build's library pages,
		// /build/library/<id>/): searched for by its name, scrolled to and focused, ready to click and
		// place. Nothing is placed and nothing unlocked. False for an id the library hasn't.
		showItem( id ) {

			const found = cards.find( c => c.item.id === id );
			if ( ! found ) return false;
			setOpen( true );
			search.value = found.item.name;
			search.dispatchEvent( new Event( 'input' ) );
			found.card.scrollIntoView( { block: 'nearest' } );
			found.card.focus( { preventScroll: true } );
			return true;

		},
		isOpen: () => open,
		// For the edit tools (transform-tool.js): an entry's state and params as a step keeps them,
		// a step from `before` to now, and new items from configs as one step.
		stateOf: entry => stateOf( entry ),
		recordTransform: ( label, entries, before ) => recordTransform( label, entries, before ),
		placeConfigs: ( configs, verb ) => placeConfigs( configs, verb ),
		// A step that takes entries away (redo) and puts them back (undo), not yet on the history (solids.js).
		removalStep: ( label, entries ) => removalStep( label, entries ),
		// Snaps for an item dragged across the ground (snap-view.js startMove, moveSnap, clear).
		setMoveSnap: snapper => {

			moveSnapper = snapper;

		},
		// What Push/Pull does pressed on a drawn outline (solids.js): fn( entry ) -> true if it took it.
		setPushOutline: fn => {

			pushOutline = fn ?? ( () => false );

		},
		// What finds the drawn outline a click is inside of (markups.js): fn( ray ) -> { entry, point, area }.
		setInsidePick: fn => {

			insidePick = fn ?? ( () => null );

		},
		// A press on the ground that turned out to be a click (plan-view.js, where a drag pans).
		clickGround: touch => clickGround( touch ),
		// An item being dragged across the ground (the snap marker stays while it is).
		get moving() {

			return !! dragging?.moved || !! drawing?.start;

		},
		// The one selected; null with none, or with several (getSelection has those).
		getSelected: () => selection.length > 1 ? null : selected,
		getSelection: () => [ ...selection ],
		setSelection: ( entries, primary ) => setSelection( entries, primary ),
		deselect: () => select( null ),
		select: entry => select( entry ),
		copy: () => copySelection(),
		cut: () => cutSelection(),
		// Paste at a point on the screen ({ x, y }), or the middle of the view; resolves to what was placed.
		paste: at => paste( at ?? null ),
		duplicate: () => duplicateSelection(),
		deleteSelected: () => deleteItems( selection ),
		// Lock these (on) or unlock them, as one step to undo; toggleLock() does what's selected.
		setLocked: ( entries, on ) => setLocked( entries, on ),
		toggleLock: () => toggleLock(),
		rotateSelected: degrees => rotateSelected( degrees ),
		setBoxMode: on => setBoxMode( on ),
		get boxMode() {

			return boxMode;

		},
		history,
		raising,
		editBar,
		addTool,
		setGate,
		setRowMaker,
		isLocked,
		pickLocked,
		startLine,
		finishLine,
		undoPoint,
		cancelPlacing,
		cancelDrawing,
		// The tool in use, if any (a markup's: markups.js).
		getTool: () => drawing?.tool ?? null,
		get onGroundPress() {

			return onGroundPress;

		},
		set onGroundPress( fn ) {

			onGroundPress = fn;

		},
		// The line being drawn, if any: { name, points } (how many).
		getLine: () => drawing?.tool.mode === 'line' ? { name: drawing.tool.name, points: drawing.points.length } : null,
		cardFor: id => cards.find( c => c.item.id === id )?.card ?? null,
		handles,
		toolbar,
		// A kind of file Import takes besides layouts: test( file ) says it's one, run( file ) reads it.
		addImporter: ( test, run ) => importers.push( { test, run } ),
		// A file imported as if chosen with Import (a .dxf dropped on the page, main.js).
		importFile,
	};

}

function round2( v ) {

	return Math.round( v * 100 ) / 100;

}

function round3( v ) {

	return Math.round( v * 1000 ) / 1000 + 0;

}

function isVisible( object ) {

	for ( let o = object; o; o = o.parent ) if ( ! o.visible ) return false;
	return true;

}

function isInside( object, ancestor ) {

	for ( let o = object; o; o = o.parent ) if ( o === ancestor ) return true;
	return false;

}

function measure( object ) {

	new Box3().setFromObject( object ).getSize( _size );
	const round = v => Math.round( v * 10 ) / 10;
	const [ length, width ] = _size.x >= _size.z ? [ _size.x, _size.z ] : [ _size.z, _size.x ];
	return { length: round( length ), width: round( width ), height: round( _size.y ) };

}

// Small renders of the built-in pieces for their cards, drawn once when the sidebar first opens.
// Procedural cards' pictures, drawn here rather than shipped. The cards scrolled into view first, a
// few a frame within a time budget, then the rest when idle, so opening the library never stalls on building every model at
// once (it took seconds with hundreds of them). One renderer, let go once every picture is drawn.
function renderThumbnails( cards ) {

	const size = 128;
	const BUDGET = 8; // ms of drawing a frame
	let renderer = null, scene, camera;
	const queue = new Set();
	const left = new Set( cards );

	function setUp() {

		renderer = new WebGLRenderer( { antialias: true, alpha: true, preserveDrawingBuffer: true } );
		renderer.setSize( size, size );
		scene = new Scene();
		scene.add( new HemisphereLight( 0xffffff, 0x667066, 2 ) );
		const sun = new DirectionalLight( 0xffffff, 2 );
		sun.position.set( - 3, 5, - 4 );
		scene.add( sun );
		camera = new PerspectiveCamera( 30, 1, 0.01, 1000 );

	}

	function draw( { item, thumb } ) {

		const object = buildProcedural( item.id );
		scene.add( object );
		const box = new Box3().setFromObject( object );
		box.getCenter( _center );
		const radius = box.getSize( _size ).length() / 2;
		const distance = radius / Math.sin( camera.fov * Math.PI / 360 ) * 1.05;
		// Three-quarter view from the front-left, slightly above.
		camera.position.copy( _center ).add( new Vector3( - 0.6, 0.45, - 0.75 ).normalize().multiplyScalar( distance ) );
		camera.lookAt( _center );
		camera.updateProjectionMatrix();
		renderer.render( scene, camera );
		thumb.src = renderer.domElement.toDataURL();
		scene.remove( object );
		object.traverse( o => o.geometry?.dispose() );

	}

	// Those in view first, a frame at a time; then the rest when the page is idle, so they're there
	// by the time they're scrolled to.
	const idle = window.requestIdleCallback ?? ( callback => setTimeout( () => callback( { timeRemaining: () => BUDGET } ), 50 ) );
	let scheduled = false;
	function schedule() {

		if ( scheduled || ! left.size ) return;
		scheduled = true;
		if ( queue.size ) requestAnimationFrame( () => work( BUDGET ) );
		else idle( deadline => work( Math.min( BUDGET, deadline.timeRemaining() ) ), { timeout: 1000 } );

	}

	function work( budget ) {

		scheduled = false;
		if ( ! renderer ) setUp();
		const start = performance.now();
		for ( const card of queue.size ? queue : left ) {

			queue.delete( card );
			left.delete( card );
			draw( card );
			if ( performance.now() - start > budget ) break;

		}

		if ( ! left.size ) {

			observer.disconnect();
			renderer.dispose();
			renderer.forceContextLoss();
			renderer = null;
			return;

		}

		schedule();

	}

	const byThumb = new Map( cards.map( c => [ c.thumb, c ] ) );
	const observer = new IntersectionObserver( entries => {

		for ( const entry of entries ) {

			const card = byThumb.get( entry.target );
			if ( ! card || ! left.has( card ) ) continue;
			if ( entry.isIntersecting ) queue.add( card );
			else queue.delete( card );

		}

		schedule();

	}, { rootMargin: '300px 0px' } );
	for ( const { thumb } of cards ) observer.observe( thumb );

	return {
		now( id ) {

			const card = cards.find( c => c.item.id === id );
			if ( ! card ) return null;
			if ( left.has( card ) ) {

				if ( ! renderer ) setUp();
				queue.delete( card );
				left.delete( card );
				draw( card );
				if ( ! left.size ) work( 0 );

			}

			return card.thumb.src || null;

		},
	};

}
