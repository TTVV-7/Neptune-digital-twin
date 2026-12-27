import './handles.css';
import { Box3, MathUtils, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { getKind, kindParams, resizeShape } from './kinds.js';
import { headingToYaw } from './geo.js';
import { MAX_POINTS, winding } from './polygon.js';
import { withFollowers } from './follow.js';
import { alongArrow, parseTyped, standsOn } from './lift.js';
import { nearestFace, outlineFaces, pushEdge, pushRect, rectFaces, snapAlong } from './faces.js';
import { ERRORS, edgeLabelPlacement, edgeLength, interiorAngle, movePoint, ownToSite, recentre, setEdgeLength, setInteriorAngle, siteToOwn } from './polygon-edit.js';
import { setFromView, worldPerPixel as metresPerPixel } from './view-ray.js';
import { alignHeading, bearingOf, sidesNear, typedHeading } from './precision.js';
import { createClearances } from './clearance-view.js';
import { lengthKey } from './units.js';

// On-map handles for the selected item (sidebar.js): a ring round its footprint with a knob in
// front of it to turn it, and for areas (kinds with `resize`, see kinds.js) squares on the corners
// and edges to resize them, one on the edge of a round pile, and an arrow in the middle of a pit to
// set its depth. A row of items (rows.js) has a dot on each point of its line to move it, a plus
// halfway along each stretch to add a point there, and its line drawn through them. A flatten area
// shaped by its points (flatten.js, resize.closed) is the same round its outline, the last point
// joined to the first: a click picks a point out and Delete takes it out (leaving at least three),
// Alt-dragging a point up or down sets its height, and a drag that would make edges cross isn't
// taken (resize.valid). A kind with resize.dimensions (a pit or a flatten area drawn by its points)
// also has each edge's length written beside it, CAD-style, which a click turns into a box to type
// the length in (the edge's end point moves along it); the point picked out has a box with the
// angle inside the outline there and its exact east and north, each to type in (polygon-edit.js).
//
// Over a single item, Shapr3D-style: arrows to move it east-west and north-south only (and up and
// down, for a library item or a kind with `lift`, kinds.js / lift.js), and on a pour a push/pull
// arrow on its top that sets its height, its bottom kept. A drag snaps to MOVE_STEP (Shift:
// MOVE_FREE); typing a number while dragging, then Enter, makes it exactly that; a click on an
// arrow opens a box to type it in (a distance moved, or the height).
// A click on the selected item picks the face under the pointer (faces.js): a side of an outline or
// a rectangle, outlined in orange with an arrow out of it to push or pull it (its neighbours kept on
// their lines, or the opposite side kept), its top (the push/pull arrow) or a pour's bottom (an
// arrow down, its top kept). A drag along any of these arrows snaps (SNAP_PX) to what's near:
// another item's corner lined up with one of its own, or its top or bottom level; Alt doesn't snap.
// The handles
// are elements over the canvas, so they are the same size on screen at any distance, stay on top
// of the map and the models, and a press on one never reaches the scene (where it would move the
// item instead). The ring and the outlines are lines drawn over everything.

// Pixels from the footprint's furthest corner out to the ring, which the knob sits on.
const RING_GAP = 34;
// Sizes snap to SIZE_STEP metres, or to FREE_STEP with Shift; depths likewise.
const SIZE_STEP = 0.5;
const FREE_STEP = 0.1;
const DEPTH_STEP = 0.1;
const DEPTH_FREE = 0.01;
// A flatten area's raise snaps to RAISE_STEP metres, or to RAISE_FREE with Shift; so does a
// point's height dragged with Alt.
const RAISE_STEP = 0.05;
const RAISE_FREE = 0.01;
// How long (ms) a word on why a point can't be taken out stays.
const NOTICE_TIME = 1600;
// Dragging the depth arrow takes at least this many pixels per metre.
const MIN_PER_METRE = 16;
// Shift snaps the knob to this many degrees; otherwise it turns in whole degrees.
const TURN_SNAP = 15;
// A turn within this many degrees of bringing a side square or parallel to one near it snaps there
// (Alt doesn't), and looks for sides within TURN_ALIGN_REACH metres of its own reach.
const TURN_ALIGN = 2;
const TURN_ALIGN_REACH = 15;
// Kinds that are quick to rebuild follow a handle at most this often (ms).
const LIVE_INTERVAL = 100;
// Handles closer than this on screen (pixels) would be hard to tell apart, so some step aside:
// edge handles on shorter sides, then the corners, and the depth arrow in a small pit.
const EDGE_ROOM = 64;
const CORNER_ROOM = 24;
const DEPTH_ROOM = 56;
// The arc of the ring either side of the knob drawn in the accent colour, in degrees.
const ARC = 22;
// A point handle moves once the pointer has gone this many pixels (a finger: TOUCH_SLOP), so a
// click on it doesn't nudge it; two clicks this close together (ms) take the point out.
const CLICK_SLOP = 5;
const TOUCH_SLOP = 12;
const DOUBLE_CLICK = 400;
// The move arrows' length on screen (pixels); the up arrow reaches at least ARROW_OVER pixels over
// the item's top, past the push/pull arrow there. An arrow seen end on, a metre of it shorter than
// END_ON pixels against a metre across the view, is hidden (the up arrow in plan view).
const ARROW_PX = 74;
const ARROW_OVER = 44;
// Pixels an arrow keeps from the turning knob.
const KNOB_CLEAR = 40;
const END_ON = 0.2;
// A drag along an arrow snaps to what's around within SNAP_PX pixels, looking SNAP_REACH metres round.
const SNAP_PX = 8;
const SNAP_REACH = 60;
const FACE_COLOUR = 0xf5a524;
// Moves and heights snap to MOVE_STEP metres, MOVE_FREE with Shift.
const MOVE_STEP = 0.05;
const MOVE_FREE = 0.005;
const AXES = {
	east: { colour: 0xe5484d, word: 'east', back: 'west', short: 'E' },
	north: { colour: 0x30a46c, word: 'north', back: 'south', short: 'N' },
	up: { colour: 0x3e63dd, word: 'up', back: 'down', short: 'up' },
};
// A plus to add a point shows on stretches at least this long on screen (pixels).
const INSERT_ROOM = 56;
// An edge's length is written beside it when it's at least this long on screen (pixels), this far
// out from it (to the middle of the text).
const DIMENSION_ROOM = 40;
const DIMENSION_GAP = 20;
const LIFT = 0.08;
const ACCENT = 0x3d9be9;
const DEG = MathUtils.DEG2RAD;

const TURN_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/></svg>';
const RAISE_ICON = '<svg viewBox="0 0 24 24" width="16" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5M4 12h16" stroke-width="1.6"/></svg>';
const DEPTH_ICON = '<svg viewBox="0 0 24 24" width="16" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/></svg>';
const ARROW_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const PUSH_ICON = '<svg viewBox="0 0 24 24" width="16" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v16M7 9l5-5 5 5"/><path d="M5 20h14" stroke-width="2.6"/></svg>';
const INSERT_ICON = '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 2v8M2 6h8"/></svg>';

const UP = new Vector3( 0, 1, 0 );

// Which handles each tool of the tool bar (tools.js) shows: Select none (it only selects), Move the
// arrows and the turning ring, Push/Pull the grips, faces, tops, points and lengths. 'all' shows
// every one, as before there were tools.
export const TOOL_HANDLES = {
	select: [ 'clearance' ],
	move: [ 'turn', 'axis', 'raise', 'clearance' ],
	push: [ 'corner', 'edge', 'radius', 'depth', 'face', 'top', 'point', 'insert', 'dimension' ],
	measure: [],
};
const _ndc = new Vector2();
const _point = new Vector3();
const _projected = new Vector3();

// Where a point in the scene is on screen, in client pixels, and whether it's in view.
export function toScreen( point, camera, rect, target = {} ) {

	_projected.copy( point ).project( camera );
	target.x = rect.left + ( _projected.x + 1 ) / 2 * rect.width;
	target.y = rect.top + ( 1 - _projected.y ) / 2 * rect.height;
	target.visible = _projected.z < 1 && Math.abs( _projected.x ) < 1.1 && Math.abs( _projected.y ) < 1.1;
	return target;

}

// onPress( entry ) and onEnd( entry ) are told when a handle is pressed and let go (or the drag is
// cancelled), for undo (history.js). An entry with an apply() of its own (several items selected
// together, turned about their middle: sidebar.js) is applied with that instead of models.apply.
// onRaised( entry, before, after ): a flatten area's raise arrow was let go, having changed its
// params from `before` to `after` (a step of its own, raise.js, rather than onPress/onEnd's).
// When a point was added to its outline or taken out, onEnd's second argument says so: { from: its
// placement before ({ east, north, heading, params }), change: { inserted } or { removed } }, for
// what's kept on its faces by number (face-renumber.js: rods set in a face); else null.
export function createHandles( { scene, camera, canvas, models, onPress = () => {}, onEnd: ended = () => {}, onRaised = () => {} } ) {

	// The point added or taken out since the handle was pressed (place), for onEnd.
	let pointChange = null;
	const onEnd = entry => {

		const faces = pointChange?.entry === entry ? pointChange : null;
		pointChange = null;
		ended( entry, faces && { from: faces.from, change: faces.change } );

	};

	const applyTo = entry => entry.apply ? entry.apply() : models.apply( entry );
	// Object snaps for a dragged point (setSnapPoint), or none.
	let snapPoint = null;
	// What's around the selected item, for lining a turn up and its clearances (setPrecision):
	// { split( entries ) -> { own, others }, on() }, or none.
	let precision = null;

	const root = document.createElement( 'div' );
	root.className = 'handles';
	root.hidden = true;
	// Straight after the scene, under the panels and overlays.
	document.getElementById( 'app' ).after( root );
	const label = document.createElement( 'div' );
	label.className = 'handle-label';
	label.hidden = true;
	root.append( label );
	// Revit-style distances to what's beside the selected item (clearance-view.js): a click on one
	// types it, moving the item as one step.
	const clearances = createClearances( { root, camera, canvas, move: ( entry, [ de, dn ] ) => {

		onPress( entry );
		entry.state.east = round3( entry.state.east + de );
		entry.state.north = round3( entry.state.north + dn );
		applyTo( entry );
		onEnd( entry );

	} } );

	const handles = [
		{ type: 'turn', className: 'knob', html: TURN_ICON, title: 'Drag to turn it. Shift snaps to 15°' },
		...[ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ sx, sy ] ) => ( { type: 'corner', sx, sy, className: 'grip' } ) ),
		...[ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ].map( ( [ sx, sy ] ) => ( { type: 'edge', sx, sy, className: 'grip edge' } ) ),
		{ type: 'radius', sx: 1, sy: 0, className: 'grip', title: 'Drag to make it bigger or smaller. Shift for any size' },
		{ type: 'depth', className: 'depth', html: DEPTH_ICON, title: 'Drag down to dig deeper, up for shallower. Shift for any depth' },
		{ type: 'raise', className: 'depth raise', html: RAISE_ICON, title: 'Drag up to raise it, down to lower it (0.05 m steps; Shift for finer). PageUp / PageDown too' },
		...Object.entries( AXES ).map( ( [ axis, { word, back } ] ) => ( { type: 'axis', axis, className: `arrow ${ axis }`, html: ARROW_ICON, title: `Drag to move it ${ word } or ${ back } only (${ MOVE_STEP } m steps; Shift for finer; type a number and Enter for exactly that). Click to type how far` } ) ),
		{ type: 'face', className: 'arrow face', html: ARROW_ICON, title: 'Drag to push or pull this face (type a number and Enter for exactly that; Alt: no snapping). Click to type how far' },
		{ type: 'top', className: 'depth pushpull', html: PUSH_ICON, title: 'Push or pull its top: drag up or down to set its height, its bottom kept (type a number and Enter for exactly that). Click to type the height' },
	];
	for ( const handle of handles ) makeHandle( handle );

	function makeHandle( handle ) {

		const element = document.createElement( 'div' );
		element.className = `handle ${ handle.className }`;
		element.dataset.handle = handle.type;
		element.innerHTML = handle.html ?? '';
		element.title = handle.title ?? 'Drag to resize. Shift for any size';
		element.hidden = true;
		element.addEventListener( 'pointerdown', e => press( e, handle ) );
		element.addEventListener( 'pointermove', move );
		element.addEventListener( 'pointerup', release );
		element.addEventListener( 'pointercancel', cancel );
		element.addEventListener( 'lostpointercapture', cancel );
		// Wheel over a handle still reaches the scene (to zoom, say).
		element.addEventListener( 'wheel', e => {

			e.preventDefault();
			canvas.dispatchEvent( new WheelEvent( 'wheel', e ) );

		}, { passive: false } );
		root.append( element );
		Object.assign( handle, { element, world: new Vector3(), screen: { x: 0, y: 0, visible: false }, active: false } );
		return handle;

	}

	// An edge's length, written beside it: a click on it opens the box to type one in.
	function makeDimension( index ) {

		const element = document.createElement( 'div' );
		element.className = 'dimension';
		element.title = 'Click to type this edge\'s length: its end point moves along it';
		element.hidden = true;
		// Not a press on the scene (which would move the item or deselect it).
		element.addEventListener( 'pointerdown', e => {

			e.preventDefault();
			e.stopPropagation();

		} );
		element.addEventListener( 'click', e => {

			e.stopPropagation();
			openLength( index );

		} );
		element.addEventListener( 'wheel', e => {

			e.preventDefault();
			canvas.dispatchEvent( new WheelEvent( 'wheel', e ) );

		}, { passive: false } );
		root.append( element );
		return { type: 'dimension', index, element, screen: { x: 0, y: 0, visible: false }, angle: 0, text: '', active: false };

	}

	const knob = handles[ 0 ];
	// A row's points and the pluses between them, made as many as are needed: { type: 'point' or
	// 'insert', index, ... } like the handles above. A plus at index i adds a point after point i.
	const points = [];
	const inserts = [];
	const pointHandle = ( list, i, type ) => list[ i ] ??= makeHandle( type === 'point'
		? { type, index: i, className: 'point', title: 'Drag to move this point. Double-click to take it out' }
		: { type, index: i, className: 'insert', html: INSERT_ICON, title: 'Drag, or click, to add a point here' } );
	// The edges' lengths (resize.dimensions), made as many as are needed: { type: 'dimension', index,
	// element, screen, angle, text }, the screen angle that the text reads along.
	const dimensions = [];
	const dimensionLabel = i => dimensions[ i ] ??= makeDimension( i );
	// The box a length is typed into, over its label: { entry, index } while it's open.
	const lengthInput = document.createElement( 'input' );
	lengthInput.className = 'dimension-input';
	lengthInput.inputMode = 'decimal';
	lengthInput.hidden = true;
	lengthInput.setAttribute( 'aria-label', 'Edge length (m)' );
	root.append( lengthInput );
	let typing = null;
	// The picked point's box: the angle inside the outline there, and its east and north (site m).
	const pointBox = document.createElement( 'div' );
	pointBox.className = 'point-box';
	pointBox.hidden = true;
	pointBox.innerHTML = '<div class="point-title"></div><label>angle <input name="angle" inputmode="decimal"><span>°</span></label><label>E <input name="east" inputmode="decimal"><span>m</span></label><label>N <input name="north" inputmode="decimal"><span>m</span></label>';
	const pointInputs = Object.fromEntries( [ ...pointBox.querySelectorAll( 'input' ) ].map( input => [ input.name, input ] ) );
	root.append( pointBox );
	// The box whose value was refused, while it says so.
	let refused = null;

	// The last click on a point, to tell a double-click: { entry, index, time }.
	let lastClick = null;
	// The point picked out by a click on a closed outline's (a flatten area's), which Delete takes
	// out: { entry, index }, or null.
	let picked = null;
	let noticeTimer = 0;

	// The ring (a dark halo under a light line, to show on bright concrete and dark water alike),
	// the accent arc either side of the knob, the outline a resize will give, the floor of a pit
	// being deepened and a line down to it.
	const circle = Array.from( { length: 65 }, ( _, i ) => new Vector3( Math.sin( i / 32 * Math.PI ), 0, - Math.cos( i / 32 * Math.PI ) ) );
	const arc = Array.from( { length: 9 }, ( _, i ) => {

		const a = ( i / 4 - 1 ) * ARC * DEG;
		return new Vector3( Math.sin( a ), 0, - Math.cos( a ) );

	} );
	const square = [ [ - 0.5, - 0.5 ], [ 0.5, - 0.5 ], [ 0.5, 0.5 ], [ - 0.5, 0.5 ], [ - 0.5, - 0.5 ] ].map( ( [ x, z ] ) => new Vector3( x, 0, z ) );
	const ringHalo = overlayLine( scene, circle, 5, 0x000000, 0.35, 1000 );
	const ring = overlayLine( scene, circle, 1.5, 0xffffff, 0.9, 1001 );
	const ringArc = overlayLine( scene, arc, 3.5, ACCENT, 1, 1002 );
	const outline = overlayLine( scene, square, 2.5, ACCENT, 1, 1002 );
	const roundOutline = overlayLine( scene, circle, 2.5, ACCENT, 1, 1002 );
	const floor = overlayLine( scene, square, 2, ACCENT, 0.8, 1002 );
	const plumb = overlayLine( scene, [ new Vector3(), new Vector3( 0, - 1, 0 ) ], 2, ACCENT, 0.8, 1002 );
	// A row's line, through its points.
	const path = overlayLine( scene, [ new Vector3(), new Vector3( 0, 0, 1 ) ], 2.5, ACCENT, 0.9, 1002 );
	let pathKey = '';
	// The move arrows' shafts, from the middle of its base out to each arrow.
	const shafts = Object.fromEntries( Object.entries( AXES ).map( ( [ axis, { colour } ] ) => [ axis, overlayLine( scene, [ new Vector3(), new Vector3( 0, 0, 1 ) ], 3, colour, 0.95, 1003 ) ] ) );
	// The picked face's outline.
	const faceLine = overlayLine( scene, [ 0, 1, 2, 3, 0 ].map( () => new Vector3() ), 3.5, FACE_COLOUR, 1, 1003 );
	const lines = [ ringHalo, ring, ringArc, outline, roundOutline, floor, plumb, path, faceLine, ...Object.values( shafts ) ];
	// The face picked by a click on the selected item: { entry, kind: 'side', index } or
	// { entry, kind: 'top' | 'bottom' }, or null.
	let picked3d = null;
	// The tool bar's tool (tools.js): which handles are shown (TOOL_HANDLES).
	let tool = 'all';
	const allowed = type => tool === 'all' || !! TOOL_HANDLES[ tool ]?.includes( type );
	// The box a distance or height is typed into after a click on an arrow: { entry, handle } while open.
	const valueBox = document.createElement( 'label' );
	valueBox.className = 'value-box';
	valueBox.hidden = true;
	valueBox.innerHTML = '<span></span><input inputmode="decimal"><span>m</span>';
	const valueWord = valueBox.querySelector( 'span' );
	const valueUnit = valueBox.querySelector( 'span:last-child' );
	const valueInput = valueBox.querySelector( 'input' );
	root.append( valueBox );
	let valueTyping = null;
	// The middle of the selected item's base, and its levels (lift.levels, or its box), as last shown.
	const gizmo = new Vector3();
	let shownLevels = null;

	const raycaster = new Raycaster();
	const plane = new Plane();
	const centre = new Vector3();
	const front = new Vector3();
	const right = new Vector3();
	const middle = { x: 0, y: 0, visible: false };
	let target = null;
	// While a handle is held: { handle, entry, kind, pointerId, start, base, draft, applied, ... }
	let drag = null;
	let base = 0;

	// --- dragging ----------------------------------------------------------------------------

	function press( e, handle ) {

		if ( ! target || drag || ( e.pointerType === 'mouse' && e.button !== 0 ) ) return;
		// Not a text selection, and not a press on the scene (which would move the item).
		e.preventDefault();
		e.stopPropagation();
		document.activeElement?.blur?.();
		handle.element.setPointerCapture( e.pointerId );
		const { state, params } = target;
		drag = {
			handle,
			entry: target,
			kind: getKind( target.kind ),
			pointerId: e.pointerId,
			start: { east: state.east, north: state.north, heading: state.heading, up: state.up, snap: state.snap, params: params ? { ...params } : null },
			// Pointers are followed on a level plane through the item's base, which is steadier than
			// the ground itself (with models and buildings standing on it) and what sizes are measured on.
			base,
			draft: null,
			applied: 0,
			press: { x: e.clientX, y: e.clientY },
		};
		if ( handle.type !== 'raise' ) onPress( target );
		if ( handle.type === 'depth' || handle.type === 'raise' ) measureDepthDrag( drag );
		if ( handle.type === 'turn' ) {

			closeValue();
			drag.typed = '';
			drag.align = turnAlign( target );

		}
		if ( isArrow( handle ) ) {

			closeValue();
			drag.levels = levelsOf( target );
			drag.typed = '';
			drag.face = handle.type === 'face' ? { ...picked3d } : null;
			drag.dir = arrowDir( handle, target );
			drag.ruler = measureAlong( handle.type === 'axis' ? gizmo : handle.world, drag.dir );
			drag.snaps = snapsFor( drag );

		}
		// A point is moved on a level plane through where it is, rather than the item's base. With Alt
		// (a kind that keeps a height at each point), it's raised or lowered instead, as the raise arrow.
		if ( handle.type === 'point' || handle.type === 'insert' ) drag.base = handle.world.y;
		if ( handle.type === 'point' && e.altKey && drag.kind.resize.pointHeight ) {

			drag.height = drag.kind.resize.pointHeight( params, handle.index );
			measureDepthDrag( drag );

		}
		root.classList.add( 'dragging' );
		handle.element.classList.add( 'active' );
		showLabel( e, handle.type === 'turn' ? `${ Math.round( state.heading ) }°` : isArrow( handle ) ? arrowLabel( drag, 0 ) : handle.type === 'raise' ? drag.kind.resize.raiseLabel( params, target ) : drag.kind.resize.label( params, state.heading ) );

	}

	function move( e ) {

		if ( ! drag || e.pointerId !== drag.pointerId ) return;
		const { handle, entry, kind, start } = drag;
		if ( handle.type === 'depth' ) {

			// Pixels moved along the way down the pit looks on screen, in metres at its floor.
			const { axis, perMetre } = drag;
			const along = ( e.clientX - drag.press.x ) * axis.x + ( e.clientY - drag.press.y ) * axis.y;
			const depth = snap( start.params.depth + along / perMetre, e.shiftKey ? DEPTH_FREE : DEPTH_STEP );
			setDraft( e, { east: start.east, north: start.north, heading: start.heading, params: kindParams( kind, { ...start.params, depth: Math.max( DEPTH_FREE, depth ) } ) } );
			return;

		}

		if ( handle.type === 'raise' ) {

			// As the depth arrow, the other way: up the screen raises it. Its raise, or its exact
			// finished height.
			const { axis, perMetre } = drag;
			const down = ( e.clientX - drag.press.x ) * axis.x + ( e.clientY - drag.press.y ) * axis.y;
			const step = e.shiftKey ? RAISE_FREE : RAISE_STEP;
			const key = start.params.finished !== null && start.params.finished !== undefined ? 'finished' : 'raise';
			const value = snap( start.params[ key ] - down / perMetre, step );
			drag.pointer = { clientX: e.clientX, clientY: e.clientY };
			setDraft( e, { east: start.east, north: start.north, heading: start.heading, params: kindParams( kind, { ...start.params, [ key ]: value } ) } );
			return;

		}

		if ( isArrow( handle ) ) {

			drag.pointer = { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey };
			const slop = e.pointerType === 'touch' ? TOUCH_SLOP : CLICK_SLOP;
			if ( ! drag.moved && Math.hypot( e.clientX - drag.press.x, e.clientY - drag.press.y ) < slop ) return;
			drag.moved = true;
			// While a number is being typed, it stands rather than the pointer.
			if ( drag.typed ) return;
			let metres = alongArrow( e.clientX - drag.press.x, e.clientY - drag.press.y, drag.ruler, e.shiftKey ? MOVE_FREE : MOVE_STEP );
			drag.snapped = null;
			if ( ! e.altKey && drag.snaps ) {

				drag.snapped = snapAlong( metres, drag.snaps.refs, drag.snaps.candidates, SNAP_PX / drag.ruler.perMetre );
				if ( drag.snapped ) metres = drag.snapped.metres;

			}

			arrowDraft( drag.pointer, metres );
			return;

		}

		if ( handle.type === 'point' || handle.type === 'insert' ) {

			const slop = e.pointerType === 'touch' ? TOUCH_SLOP : CLICK_SLOP;
			if ( ! drag.moved && Math.hypot( e.clientX - drag.press.x, e.clientY - drag.press.y ) < slop ) return;
			drag.moved = true;

		}

		if ( handle.type === 'point' && drag.height !== undefined ) {

			// Up the screen raises the point, as the raise arrow does the area.
			const { axis, perMetre } = drag;
			const down = ( e.clientX - drag.press.x ) * axis.x + ( e.clientY - drag.press.y ) * axis.y;
			const height = snap( drag.height - down / perMetre, e.shiftKey ? RAISE_FREE : RAISE_STEP );
			const list = kind.resize.points( start.params ).map( ( p, i ) => i === handle.index ? [ p[ 0 ], p[ 1 ], height ] : p );
			setDraft( e, withPoints( list, drag, handle.index, true ) );
			showLabel( e, `point ${ handle.index + 1 }: ${ height > 0 ? '+' : height < 0 ? '−' : '±' }${ Math.abs( height ).toFixed( 2 ) } m` );
			return;

		}

		const point = planePoint( e.clientX, e.clientY, drag.base );
		if ( ! point ) return;
		const de = - point.x - start.east;
		const dn = point.z - start.north;

		if ( handle.type === 'turn' ) {

			// Its front points at the pointer. A click (no further than a slip) opens a box to type
			// the heading instead; a number typed while turning stands rather than the pointer.
			const slop = e.pointerType === 'touch' ? TOUCH_SLOP : CLICK_SLOP;
			if ( ! drag.moved && Math.hypot( e.clientX - drag.press.x, e.clientY - drag.press.y ) < slop ) return;
			drag.moved = true;
			drag.pointer = { clientX: e.clientX, clientY: e.clientY };
			if ( drag.typed ) return;
			if ( Math.hypot( de, dn ) < 1e-3 ) return;
			const raw = Math.atan2( de, dn ) / DEG;
			// A side brought square or parallel to one near it (not with Shift's 15° steps, or Alt).
			const aligned = ! e.shiftKey && ! e.altKey && drag.align ? alignHeading( raw, start.heading, drag.align.own, drag.align.others, TURN_ALIGN ) : null;
			const heading = aligned ? aligned.heading : ( ( e.shiftKey ? Math.round( raw / TURN_SNAP ) * TURN_SNAP : Math.round( raw ) ) + 360 ) % 360;
			if ( heading !== entry.state.heading ) {

				entry.state.heading = heading;
				applyTo( entry );

			}

			showLabel( e, `${ headingText( heading ) }${ aligned ? ` · square to ${ aligned.of }` : '' } · type an angle` );
			return;

		}

		if ( handle.type === 'point' || handle.type === 'insert' ) {

			// A point of a kind that snaps (a markup's: resize.snaps) goes to an object snap near the
			// pointer (snap-view.js), if there is one.
			const snapped = handle.type === 'point' && kind.resize.snaps ? snapPoint?.( e, entry ) : null;
			const pe = snapped ? snapped.east - start.east : de;
			const pn = snapped ? snapped.north - start.north : dn;
			// Into its own frame, as if it faced north: across (east) and along (north).
			const rad = start.heading * DEG;
			const at = [ pe * Math.cos( rad ) - pn * Math.sin( rad ), pe * Math.sin( rad ) + pn * Math.cos( rad ) ];
			const list = kind.resize.points( start.params );
			// A loop's first point is its last too: they move together, so it stays closed.
			const moves = i => i === handle.index || ( handle.index === 0 && i === list.length - 1 && isLoop( list, kind ) );
			// (What else a point keeps, a flatten area's height there, goes with it.)
			const next = handle.type === 'point' ? list.map( ( p, i ) => moves( i ) ? [ ...at, ...p.slice( 2 ) ] : p ) : [ ...list.slice( 0, handle.index + 1 ), at, ...list.slice( handle.index + 1 ) ];
			setDraft( e, withPoints( next, drag, handle.type === 'point' ? handle.index : - 1, false, handle.type === 'insert' ? { inserted: handle.index } : {} ) );
			return;

		}

		const step = e.shiftKey ? FREE_STEP : SIZE_STEP;
		if ( handle.type === 'radius' ) {

			const diameter = Math.max( step, snap( 2 * Math.hypot( de, dn ), step ) );
			const params = kindParams( kind, { ...start.params, ...kind.resize.withRadius( start.params, diameter / 2 ) } );
			setDraft( e, { east: start.east, north: start.north, heading: start.heading, params } );
			return;

		}

		// Across (width) and along (length) the area as it was when pressed. The opposite corner or
		// edge stays put, so the middle moves by half of what the size changes by.
		const rad = start.heading * DEG;
		const cos = Math.cos( rad );
		const sin = Math.sin( rad );
		const u = de * cos - dn * sin;
		const v = de * sin + dn * cos;
		const { sx, sy } = handle;
		const fixedU = - sx * start.params.width / 2;
		const fixedV = - sy * start.params.length / 2;
		const width = sx ? Math.max( step, snap( ( u - fixedU ) * sx, step ) ) : start.params.width;
		const length = sy ? Math.max( step, snap( ( v - fixedV ) * sy, step ) ) : start.params.length;
		const params = kindParams( kind, { ...start.params, width, length } );
		const cu = sx ? fixedU + sx * params.width / 2 : 0;
		const cv = sy ? fixedV + sy * params.length / 2 : 0;
		setDraft( e, {
			east: round( start.east + cu * cos + cv * sin ),
			north: round( start.north - cu * sin + cv * cos ),
			heading: start.heading,
			params,
		} );

	}

	function setDraft( e, draft ) {

		// A shape the kind won't have (an outline whose edges cross): the last one stands.
		if ( draft.refused || ( drag.kind?.resize?.valid && ! drag.kind.resize.valid( draft.params ) ) ) {

			showLabel( e, REFUSED_POINTS[ draft.refused ] ?? REFUSED_POINTS.cross );
			return;

		}

		drag.draft = draft;
		// The heading too, for what's said by the compass (a graded area's downhill side).
		if ( isArrow( drag.handle ) ) showLabel( e, arrowLabel( drag, draft.metres ) );
		else showLabel( e, drag.handle.type === 'raise' ? drag.kind.resize.raiseLabel( draft.params, drag.entry ) : drag.kind.resize.label( draft.params, draft.heading ?? drag.entry.state.heading ) );
		// Quick kinds follow the handle; the rest show the outline until it's let go.
		if ( ( isArrow( drag.handle ) || drag.kind?.resize?.live ) && performance.now() - drag.applied >= LIVE_INTERVAL ) {

			drag.applied = performance.now();
			place( drag.entry, draft );

		}

	}

	function release( e ) {

		if ( ! drag || e.pointerId !== drag.pointerId ) return;
		const drag0 = drag;
		const { entry, draft, handle, moved } = drag;
		if ( ( handle.type === 'point' || handle.type === 'insert' ) && ! moved ) {

			clickPoint( handle );
			return;

		}

		if ( ( isArrow( handle ) || handle.type === 'turn' ) && ! moved && ! drag.typed ) {

			end();
			onEnd( entry );
			openValue( entry, handle );
			return;

		}

		end();
		if ( draft ) place( entry, draft );
		if ( handle.type !== 'raise' ) onEnd( entry );
		else if ( draft ) {

			const pick = p => ( { raise: p.raise, finished: p.finished } );
			const [ before, after ] = [ pick( drag0.start.params ), pick( draft.params ) ];
			if ( JSON.stringify( before ) !== JSON.stringify( after ) ) onRaised( entry, before, after );

		}

	}

	// A click on a plus adds a point there; a second click on a point straight after the first
	// takes it out, leaving at least two (three round a closed outline). A click on a point of a
	// closed outline picks it out, for Delete. Each change is a step (onPress before, onEnd after).
	function clickPoint( handle ) {

		const { entry, kind, start } = drag;
		end();
		const list = kind.resize.points( start.params );
		const now = performance.now();
		const least = kind.resize.closed ? 3 : 2;
		const change = ( points, what ) => {

			const next = withPoints( points, { entry, kind, start }, - 1, false, what );
			if ( ! next.refused ) place( entry, next );
			else notice( handle.screen, REFUSED_POINTS[ next.refused ] );

		};
		if ( handle.type === 'insert' ) {

			const [ a, b ] = [ list[ handle.index ], list[ ( handle.index + 1 ) % list.length ] ];
			const middle = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
			change( [ ...list.slice( 0, handle.index + 1 ), middle, ...list.slice( handle.index + 1 ) ], { inserted: handle.index } );
			lastClick = null;
			picked = null;

		} else if ( ! fixedPoints( kind, start.params ) && lastClick?.entry === entry && lastClick.index === handle.index && now - lastClick.time < DOUBLE_CLICK ) {

			lastClick = null;
			picked = null;
			if ( list.length > least ) change( withoutPoint( list, handle.index, kind ), { removed: handle.index } );

		} else {

			lastClick = { entry, index: handle.index, time: now };
			if ( kind.resize.closed ) picked = picked?.entry === entry && picked.index === handle.index ? null : { entry, index: handle.index };

		}

		onEnd( entry );

	}

	// Take out the point picked out on the selected item (Delete): true if there was one, whether
	// or not it could go (it can't with only three left, or if the edges would cross without it).
	function removePicked() {

		if ( ! picked || drag || picked.entry !== target ) return false;
		const entry = target;
		const kind = getKind( entry.kind );
		const list = kind.resize.points( entry.params );
		const { index } = picked;
		const handle = points[ index ];
		if ( index >= list.length ) {

			picked = null;
			return false;

		}

		if ( list.length <= 3 ) {

			notice( handle?.screen, 'An area keeps at least 3 points' );
			return true;

		}

		const start = { east: entry.state.east, north: entry.state.north, heading: entry.state.heading, params: { ...entry.params } };
		const next = withPoints( withoutPoint( list, index, kind ), { kind, start }, - 1, false, { removed: index } );
		if ( next.refused ) {

			notice( handle?.screen, next.refused === 'cross' ? 'Without it the edges would cross' : REFUSED_POINTS[ next.refused ] );
			return true;

		}

		onPress( entry );
		place( entry, next );
		onEnd( entry );
		picked = null;
		return true;

	}

	// The points without one. A loop (a fence round an area) stays closed, its first point its last,
	// unless too few are left for one.
	function withoutPoint( list, index, kind = null ) {

		if ( ! isLoop( list, kind ) ) return list.filter( ( _, i ) => i !== index );
		const ring = list.slice( 0, - 1 ).filter( ( _, i ) => i !== index );
		return ring.length >= 3 ? [ ...ring, ring[ 0 ] ] : ring;

	}

	// A placement with these points (in its frame as when the drag began), its origin moved to the
	// middle of them so that it keeps turning about its middle. The drag's kind and start, or another's.
	// `moved`: the index of the point dragged, for kinds that keep more about each point (a markup's
	// height and what it's pinned to, markups.js), -1 for none; `change`: { inserted: i } for a point
	// added after point i, { removed: i } for point i taken out, for kinds that keep something for
	// each edge (a pit's way of cutting each, earthworks.js). `refused` says why where the kind won't
	// have the points (refusedPoints), and nothing is to be placed.
	function withPoints( list, { kind, start } = drag, moved = - 1, height = false, change = {} ) {

		const { points: centred, east, north } = recentre( list, start );
		const raw = kind.resize.withPoints( start.params, centred, { moved, height, ...change } );
		const params = kindParams( kind, raw );
		const refused = refusedPoints( kind, start.params, raw, params, centred );
		// A point added or taken out: what it was before, for the faces' numbers (onEnd).
		const points = change.inserted !== undefined || change.removed !== undefined ? { from: { east: start.east, north: start.north, heading: start.heading, params: start.params }, change } : null;
		return { east, north, heading: start.heading, params, ...refused ? { refused } : {}, ...points ? { points } : {} };

	}

	// Esc, or the browser taking the pointer: put it back as it was.
	function cancel( e ) {

		if ( ! drag || ( e?.pointerId !== undefined && e.pointerId !== drag.pointerId ) ) return;
		const { entry, start } = drag;
		end();
		if ( entry.apply || models.entries.includes( entry ) ) place( entry, start );
		onEnd( entry );

	}

	function end() {

		const { handle, pointerId } = drag;
		drag = null;
		if ( handle.element.hasPointerCapture( pointerId ) ) handle.element.releasePointerCapture( pointerId );
		handle.element.classList.remove( 'active' );
		root.classList.remove( 'dragging' );
		label.hidden = true;

	}

	// Move, turn and resize an entry to a placement { east, north, heading, params }.
	function place( entry, { east, north, heading, params, up: draftUp, snap: draftSnap, points = null } ) {

		pointChange = points ? { entry, ...points } : null;

		Object.assign( entry.state, { east, north, heading } );
		if ( draftUp !== undefined ) Object.assign( entry.state, { up: draftUp, snap: draftSnap } );
		if ( JSON.stringify( params ) === JSON.stringify( entry.params ) ) applyTo( entry );
		else models.setParams( entry, params );

	}

	// How a drag on the depth arrow maps to metres: the way a metre down the pit runs on screen
	// at its floor, so the arrow follows the pointer, or straight down the screen when looking down
	// into it (where depth doesn't show).
	function measureDepthDrag( d ) {

		const rect = canvas.getBoundingClientRect();
		const top = toScreen( d.handle.world, camera, rect, {} );
		_point.copy( d.handle.world ).y -= 1;
		const below = toScreen( _point, camera, rect, {} );
		const dx = below.x - top.x;
		const dy = below.y - top.y;
		const length = Math.hypot( dx, dy );
		const square = 1 / worldPerPixel( d.handle.world );
		const shows = length > square / 4;
		d.axis = shows ? { x: dx / length, y: dy / length } : { x: 0, y: 1 };
		// From afar a metre is only a few pixels: slower then, for depths to the decimetre.
		d.perMetre = Math.max( MIN_PER_METRE, shows ? length : square );

	}

	// --- the move and push/pull arrows ----------------------------------------------------------

	// An item's levels: its kind's (a pour's bottom and top), or else its box's.
	function levelsOf( entry ) {

		const kind = getKind( entry.kind );
		if ( kind?.lift ) return kind.lift.levels( entry );
		return shownLevels ?? { bottom: entry.state.up, top: entry.state.up };

	}

	// Whether it has an up arrow: a library item, or a kind with `lift` that can be moved up or down
	// (not a slab on grade). One standing on something keeps it, to say why it won't go.
	function liftable( entry, levels ) {

		if ( ! entry.kind ) return true;
		const lift = getKind( entry.kind )?.lift;
		return !! lift && ( standsOn( entry.params ) || !! lift.bottom( entry.params, levels, levels.bottom ) );

	}

	// The scene's direction for east, north or up (east is -x in the scene).
	function axisVector( axis ) {

		return axis === 'east' ? new Vector3( - 1, 0, 0 ) : axis === 'north' ? new Vector3( 0, 0, 1 ) : UP.clone();

	}

	// How pixels along an arrow map to metres: the way a metre along it runs on screen from `from`,
	// so the item follows the pointer. { axis: unit screen vector, perMetre, endOn: seen end on }.
	function measureAlong( from, dir ) {

		const rect = canvas.getBoundingClientRect();
		const a = toScreen( from, camera, rect, {} );
		_point.copy( from ).add( dir );
		const b = toScreen( _point, camera, rect, {} );
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		const length = Math.hypot( dx, dy );
		const square = 1 / worldPerPixel( from );
		const endOn = length < square * END_ON;
		return { axis: endOn ? { x: 0, y: - 1 } : { x: dx / length, y: dy / length }, perMetre: Math.max( MIN_PER_METRE, endOn ? square : length ), endOn };

	}

	// The placement that moves the dragged item `metres` along its arrow (or, for push/pull, sets
	// its top that far from where it was). Null where its kind won't have it.
	function arrowPlacement( d, metres ) {

		const { handle, entry, kind, start, levels } = d;
		const at = { east: start.east, north: start.north, heading: start.heading, params: start.params, metres };
		if ( handle.type === 'top' ) {

			const patch = kind?.lift?.top( start.params, levels, levels.top + metres );
			return patch ? { ...at, params: kindParams( kind, { ...start.params, ...patch } ) } : null;

		}

		if ( handle.type === 'face' ) return facePlacement( d, at, metres );
		if ( handle.axis === 'east' ) return { ...at, east: round3( start.east + metres ) };
		if ( handle.axis === 'north' ) return { ...at, north: round3( start.north + metres ) };
		if ( kind?.lift ) {

			const patch = kind.lift.bottom( start.params, levels, levels.bottom + metres );
			return patch ? { ...at, params: kindParams( kind, { ...start.params, ...patch } ), ...byLevel( kind, levels, metres ) } : null;

		}

		// A library item: off the ground, at a height of its own.
		return entry.kind ? null : { ...at, up: round3( start.up + metres ), snap: false };

	}

	function arrowDraft( e, metres ) {

		const draft = arrowPlacement( drag, metres );
		if ( ! draft ) {

			showLabel( e, refusal( drag ) );
			return;

		}

		setDraft( e, draft );

	}

	// Why an arrow won't move it: a top that can't be pulled, or what it stands on.
	function refusal( d ) {

		if ( d.handle.type === 'top' ) return 'Its top can\'t be pulled here: set its levels in P';
		if ( standsOn( d.start.params ) ) {

			const under = models.entries.find( other => other.id === d.start.params.on );
			return `It stands on ${ under?.params?.label || under?.state?.name || 'what\'s under it' }: move that, or set its bottom at a level in P`;

		}

		return 'It can\'t be moved up or down here: set its levels in P';

	}

	// What the label says while an arrow is dragged: how far it has moved, or its height and top.
	function arrowLabel( d, metres ) {

		const { handle, kind, levels } = d;
		const el = kind?.lift?.el ?? ( level => `${ level.toFixed( 3 ) } m` );
		const typed = ( d.snapped && ! d.typed ? ` · to ${ d.snapped.name }` : '' ) + ( d.typed ? ` · typed ${ d.typed } m, Enter` : '' );
		if ( handle.type === 'face' && d.face?.kind === 'bottom' ) return `bottom ${ el( levels.bottom - metres ) } · height ${ ( levels.top - levels.bottom + metres ).toFixed( 3 ) } m${ typed }`;
		if ( handle.type === 'face' ) return `${ metres < 0 ? 'in' : 'out' } ${ Math.abs( metres ).toFixed( 3 ) } m${ typed }`;
		if ( handle.type === 'top' ) {

			const height = levels.top - levels.bottom + metres;
			return `height ${ height.toFixed( 3 ) } m · top ${ el( levels.top + metres ) }${ typed }`;

		}

		const { word, back } = AXES[ handle.axis ];
		const way = metres < 0 ? back : word;
		const level = handle.axis === 'up' && ( kind?.lift || ! d.entry.kind ) ? ` · bottom ${ el( levels.bottom + metres ) }` : '';
		return `${ way } ${ Math.abs( metres ).toFixed( 3 ) } m${ level }${ typed }`;

	}

	function isArrow( handle ) {

		return handle.type === 'axis' || handle.type === 'top' || handle.type === 'face';

	}

	// A typed value as metres along the arrow: the height for push/pull, else how far.
	function typedMetres( d, value ) {

		return d.handle.type === 'top' ? value - ( d.levels.top - d.levels.bottom ) : value;

	}

	// The scene's direction an arrow runs: east, north or up; a picked side's outward normal; down
	// for a bottom.
	function arrowDir( handle, entry ) {

		if ( handle.type === 'top' ) return UP.clone();
		if ( handle.type !== 'face' ) return axisVector( handle.axis );
		if ( picked3d?.kind === 'bottom' ) return UP.clone().negate();
		const face = facesOf( entry )?.[ picked3d.index ];
		const [ e, n ] = ownVector( entry.state.heading, face.normal );
		return new Vector3( - e, 0, n );

	}

	// --- faces ----------------------------------------------------------------------------------

	// Its sides as faces (faces.js), in its own frame: an outline drawn by its points, or a rectangle.
	function facesOf( entry, params = entry.params ) {

		const kind = getKind( entry.kind );
		if ( ! kind?.resize || ! params ) return null;
		const shape = resizeShape( kind, params );
		if ( shape === 'points' && kind.resize.closed ) return outlineFaces( kind.resize.points( params ) );
		if ( shape === 'rect' ) return rectFaces( params.width, params.length );
		return null;

	}

	// A vector in an item's frame as metres east and north.
	function ownVector( heading, [ u, v ] ) {

		const cos = Math.cos( heading * DEG ), sin = Math.sin( heading * DEG );
		return [ u * cos + v * sin, - u * sin + v * cos ];

	}

	// A point in an item's frame (at { east, north, heading }) in the scene, at height y.
	function ownToScene( { east, north, heading }, [ u, v ], y, target = new Vector3() ) {

		const [ de, dn ] = ownVector( heading, [ u, v ] );
		return target.set( - ( east + de ), y, north + dn );

	}

	// A click on the selected item at `point` (the scene): the face there, picked (or none). Looking
	// straight down (plan view), where a top's or bottom's arrow can't be seen, the side nearest. The
	// face already picked, clicked again, is let go, and its points and edge lengths show again.
	function pickFace( entry, point ) {

		if ( entry.group || ( drag && entry === target ) ) return;
		const was = picked3d?.entry === entry ? picked3d : null;
		const levels = levelsOf( entry );
		const kind = getKind( entry.kind );
		const tall = levels.top - levels.bottom;
		const near = Math.max( 0.02, Math.min( 0.1, tall * 0.1 ) );
		const endOn = measureAlong( point, UP ).endOn;
		if ( kind?.lift && ! endOn && point.y >= levels.top - near ) picked3d = { entry, kind: 'top' };
		else if ( kind?.lift && ! endOn && point.y <= levels.bottom + near && kind.lift.bottom( entry.params, levels, levels.bottom ) && kind.lift.top( entry.params, levels, levels.top ) ) picked3d = { entry, kind: 'bottom' };
		else {

			const faces = facesOf( entry );
			if ( ! faces ) {

				picked3d = null;
				return;

			}

			const { east, north, heading } = entry.state;
			const [ u, v ] = siteToOwn( { east, north, heading }, [ - point.x, point.z ] );
			picked3d = { entry, kind: 'side', index: nearestFace( faces, [ u, v ] ) };

		}

		if ( was && was.kind === picked3d.kind && was.index === picked3d.index ) picked3d = null;

	}

	// A kind whose level is its own rather than a param (lift.byLevel: a solid): its bottom moved by
	// `metres` as where it stands, from its level when the drag began (levels.base).
	function byLevel( kind, levels, metres ) {

		return kind?.lift?.byLevel && Number.isFinite( levels.base ) ? { up: round3( levels.base + metres ), snap: false } : {};

	}

	// The params (and where it stands) with the picked face pushed out `metres`.
	function facePlacement( d, at, metres ) {

		const { entry, kind, start, levels, face } = d;
		if ( ! face ) return null;
		if ( face.kind === 'bottom' ) {

			// Its top kept: the bottom stops where its height would pass the kind's limits (a footing's
			// 3 m deep), rather than taking the top with it.
			let bottom = levels.bottom - metres;
			const kept = kind?.lift?.top( start.params, { bottom, top: levels.top }, levels.top );
			const height = kept ? Object.values( kept )[ 0 ] : NaN;
			if ( Number.isFinite( height ) ) bottom = round3( levels.top - height );
			const lowered = kind?.lift?.bottom( start.params, levels, bottom );
			return lowered && kept ? { ...at, metres: round3( levels.bottom - bottom ), params: kindParams( kind, { ...start.params, ...lowered, ...kept } ), ...byLevel( kind, levels, bottom - levels.bottom ) } : null;

		}

		const shape = resizeShape( kind, start.params );
		if ( shape === 'rect' ) {

			// As far as the kind lets it grow (a pad's 10 m), the opposite face kept: its middle moves
			// half what it grew. A kind whose sides are one size (a square or round column) takes a push
			// on its front or back as one on its side, growing both ways across.
			const { width, length } = start.params;
			const across = face.index === 1 || face.index === 3;
			const pushed = pushRect( width, length, face.index, metres );
			let params = kindParams( kind, { ...start.params, width: pushed.width, length: pushed.length } );
			if ( ! across && params.length !== pushed.length && params.length === params.width ) params = kindParams( kind, { ...start.params, width: pushed.length, length: pushed.length } );
			const sign = face.index === 1 || face.index === 2 ? 1 : - 1;
			const shift = across ? [ sign * ( params.width - width ) / 2, 0 ] : [ 0, sign * ( params.length - length ) / 2 ];
			const [ de, dn ] = ownVector( start.heading, shift );
			return { ...at, east: round3( start.east + de ), north: round3( start.north + dn ), params };

		}

		const list = pushEdge( kind.resize.points( start.params ), face.index, metres );
		return { ...withPoints( list, d ), metres };

	}

	// Where the picked face is: its arrow at the middle of it, pointing out, and its outline.
	function placeFace( entry, kind, rect ) {

		const face = picked3d?.entry === entry ? picked3d : null;
		const handle = handles.find( h => h.type === 'face' );
		if ( ! face ) return;
		const { bottom, top } = levelsOf( entry );
		const per = worldPerPixel( gizmo );
		if ( face.kind === 'top' || face.kind === 'bottom' ) {

			const outlinePoints = facesOf( entry )?.map( f => f.a );
			const y = face.kind === 'top' ? top : bottom;
			if ( outlinePoints ) setFaceLine( outlinePoints.map( p => ownToScene( entry.state, p, y ) ) );
			if ( face.kind === 'top' ) return;
			handle.active = true;
			handle.world.set( gizmo.x, bottom - ARROW_PX * per * 0.6, gizmo.z );

		} else {

			const f = facesOf( entry )?.[ face.index ];
			if ( ! f ) {

				picked3d = null;
				return;

			}

			setFaceLine( [ ownToScene( entry.state, f.a, bottom ), ownToScene( entry.state, f.b, bottom ), ownToScene( entry.state, f.b, top ), ownToScene( entry.state, f.a, top ) ] );
			const [ e, n ] = ownVector( entry.state.heading, f.normal );
			ownToScene( entry.state, f.mid, ( bottom + top ) / 2, handle.world ).add( _point.set( - e, 0, n ).multiplyScalar( ARROW_OVER * per ) );

		}

		handle.active = true;
		const from = toScreen( handle.world, camera, rect, {} );
		const dir = arrowDir( handle, entry );
		const towards = toScreen( _point.copy( handle.world ).add( dir ), camera, rect, {} );
		handle.turn = Math.atan2( towards.y - from.y, towards.x - from.x );

	}

	function setFaceLine( corners ) {

		const ring = [ ...corners, corners[ 0 ] ];
		faceLine.geometry.setPositions( ring.flatMap( p => [ p.x, p.y + LIFT / 4, p.z ] ) );
		faceLine.computeLineDistances?.();
		faceLine.visible = true;

	}

	// --- snapping a drag along an arrow ----------------------------------------------------------

	// What the drag can snap to: refs, the values along the arrow (from the item's base middle) of
	// what moves, and candidates, those of what's around: other items' corners, or their levels for
	// an arrow up or down.
	function snapsFor( d ) {

		const { handle, entry, dir, levels } = d;
		const origin = gizmo.clone();
		const along = p => _point.copy( p ).sub( origin ).dot( dir );
		const vertical = Math.abs( dir.y ) > 0.9;
		let refs;
		if ( vertical ) refs = handle.type === 'top' ? [ levels.top ] : d.face?.kind === 'bottom' ? [ levels.bottom ] : [ levels.bottom, levels.top ];
		else if ( handle.type === 'face' ) {

			const f = facesOf( entry )[ d.face.index ];
			refs = [ along( ownToScene( entry.state, f.mid, 0 ) ) ];

		} else refs = cornersOf( entry ).map( along );
		if ( vertical ) refs = refs.map( y => ( y - origin.y ) * Math.sign( dir.y ) );

		// What follows it (a column on a footing, rods in a pour) goes with it when it's moved, and
		// stands on its top: nothing to line up with, but for a side pushed, which they stay by.
		const going = handle.type === 'face' && ! vertical ? new Set() : new Set( withFollowers( [ entry ], models.entries ).map( ( { item } ) => item ) );
		const candidates = [];
		for ( const other of models.entries ) {

			if ( going.has( other ) || other === entry || other.placing || models.isHidden?.( other ) || ! other.pivot?.visible ) continue;
			if ( Math.hypot( other.state.east - entry.state.east, other.state.north - entry.state.north ) > SNAP_REACH ) continue;
			const name = other.params?.label || other.state.name || 'another item';
			if ( vertical ) {

				const theirs = getKind( other.kind )?.lift ? getKind( other.kind ).lift.levels( other ) : boxLevels( other );
				for ( const [ y, which ] of [ [ theirs.top, 'top' ], [ theirs.bottom, 'bottom' ] ] ) candidates.push( { value: ( y - origin.y ) * Math.sign( dir.y ), name: `${ name } ${ which }` } );

			} else {

				for ( const corner of cornersOf( other ) ) candidates.push( { value: along( corner ), name } );

			}

		}

		return { refs, candidates };

	}

	// An item's corners on plan, in the scene (at y 0): its outline's, its rectangle's, or its box's.
	function cornersOf( entry ) {

		const kind = getKind( entry.kind );
		const params = entry.params;
		const shape = kind?.resize && params ? resizeShape( kind, params ) : null;
		if ( shape === 'points' ) return kind.resize.points( params ).map( p => ownToScene( entry.state, p, 0 ) );
		if ( shape === 'rect' ) return rectFaces( params.width, params.length ).map( f => ownToScene( entry.state, f.a, 0 ) );
		const box = new Box3().setFromObject( entry.pivot );
		if ( box.isEmpty() ) return [];
		return [ [ box.min.x, box.min.z ], [ box.max.x, box.min.z ], [ box.max.x, box.max.z ], [ box.min.x, box.max.z ] ].map( ( [ x, z ] ) => new Vector3( x, 0, z ) );

	}

	function boxLevels( entry ) {

		const box = new Box3().setFromObject( entry.pivot );
		return box.isEmpty() ? { bottom: entry.state.up, top: entry.state.up } : { bottom: box.min.y, top: box.max.y };

	}

	// The number typed while an arrow is held: it shows in the label; Enter makes the move exactly
	// that (a distance; for push/pull, the height) and lets go, Esc puts it back.
	window.addEventListener( 'keydown', e => {

		if ( drag?.handle.type === 'turn' ) return turnKey( e );
		if ( ! drag || ! isArrow( drag.handle ) ) return;
		const at = drag.pointer ?? { clientX: drag.press.x, clientY: drag.press.y };
		if ( e.key === 'Escape' ) {

			e.preventDefault();
			e.stopImmediatePropagation();
			cancel();
			return;

		}

		if ( e.key === 'Enter' ) {

			e.preventDefault();
			e.stopImmediatePropagation();
			const value = parseTyped( drag.typed );
			if ( ! Number.isFinite( value ) ) return;
			const metres = typedMetres( drag, value );
			const draft = arrowPlacement( drag, metres );
			if ( ! draft ) return;
			if ( draft.refused ) {

				showLabel( at, REFUSED_POINTS[ draft.refused ] );
				return;

			}

			const { entry } = drag;
			end();
			place( entry, draft );
			onEnd( entry );
			return;

		}

		let typed = drag.typed;
		if ( e.key === 'Backspace' ) typed = typed.slice( 0, - 1 );
		else if ( lengthKey( e.key, typed ) && ! /^[;@]$/.test( e.key ) ) typed += e.key;
		else return;
		e.preventDefault();
		e.stopImmediatePropagation();
		drag.typed = typed;
		drag.moved = true;
		const value = parseTyped( typed );
		if ( Number.isFinite( value ) ) {

			const metres = typedMetres( drag, value );
			const draft = arrowPlacement( drag, metres );
			if ( draft ) {

				setDraft( at, draft );
				return;

			}

		}

		showLabel( at, arrowLabel( drag, drag.draft?.metres ?? 0 ) );

	}, { capture: true } );

	// A key while the knob is held: a heading typed ("90", or "+15" / "-15" to turn by that much)
	// turns it there as it's typed; Enter keeps it and lets go, Esc puts it back.
	function turnKey( e ) {

		const at = drag.pointer ?? { clientX: drag.press.x, clientY: drag.press.y };
		if ( e.key === 'Escape' ) {

			e.preventDefault();
			e.stopImmediatePropagation();
			cancel();
			return;

		}

		if ( e.key === 'Enter' ) {

			if ( ! drag.typed ) return;
			e.preventDefault();
			e.stopImmediatePropagation();
			if ( ! Number.isFinite( typedHeading( drag.typed, drag.start.heading ) ) ) return;
			const { entry } = drag;
			end();
			onEnd( entry );
			return;

		}

		let typed = drag.typed;
		if ( e.key === 'Backspace' ) typed = typed.slice( 0, - 1 );
		else if ( /^[0-9.,+-]$/.test( e.key ) ) typed += e.key;
		else return;
		e.preventDefault();
		e.stopImmediatePropagation();
		drag.typed = typed;
		drag.moved = true;
		const heading = typedHeading( typed, drag.start.heading );
		if ( Number.isFinite( heading ) && heading !== drag.entry.state.heading ) {

			drag.entry.state.heading = heading;
			applyTo( drag.entry );

		}

		showLabel( at, `${ headingText( drag.entry.state.heading ) } · typed ${ typed }°, Enter` );

	}

	// The sides a turn of `entry` lines up with: its own sides' bearings and those of what's near
	// (precision.js), or null with snaps off or nothing near.
	function turnAlign( entry ) {

		if ( ! precision?.on() ) return null;
		const entries = entry.group ? entry.members : [ entry ];
		const { own, others } = precision.split( entries );
		if ( ! own.segments.length ) return null;
		const pts = own.segments.flatMap( s => [ s.a, s.b ] );
		const mid = [ pts.reduce( ( t, p ) => t + p[ 0 ], 0 ) / pts.length, pts.reduce( ( t, p ) => t + p[ 1 ], 0 ) / pts.length ];
		const reach = Math.max( ...pts.map( p => Math.hypot( p[ 0 ] - mid[ 0 ], p[ 1 ] - mid[ 1 ] ) ) );
		const near = sidesNear( others, mid, reach + TURN_ALIGN_REACH );
		if ( ! near.length ) return null;
		const ownBearings = [ ...new Set( own.segments.filter( s => Math.hypot( s.b[ 0 ] - s.a[ 0 ], s.b[ 1 ] - s.a[ 1 ] ) > 0.05 ).map( s => Math.round( bearingOf( s.a, s.b ) * 100 ) / 100 ) ) ];
		return { own: ownBearings, others: near };

	}

	// After a click on an arrow: a box by it to type how far to move (or, for push/pull, the height).
	function openValue( entry, handle ) {

		valueTyping = { entry, handle };
		if ( handle.type === 'turn' ) {

			valueWord.textContent = 'heading';
			valueUnit.textContent = '°';
			valueInput.value = headingText( entry.state.heading ).replace( '°', '' );
			valueInput.placeholder = '';
			valueInput.title = 'The way its front faces, degrees clockwise from north (0 to 360), or +15 / -15 to turn it by that much. Enter to turn it, Esc to leave it';
			valueInput.classList.remove( 'refused' );
			valueBox.hidden = false;
			placeValue();
			valueInput.focus();
			valueInput.select();
			return;

		}

		valueUnit.textContent = 'm';
		const { short } = AXES[ handle.axis ] ?? {};
		const levels = levelsOf( entry );
		valueWord.textContent = handle.type === 'top' ? 'height' : handle.type === 'face' ? ( picked3d?.kind === 'bottom' ? 'lower by' : 'push out' ) : `move ${ short }`;
		valueInput.value = handle.type === 'top' ? ( levels.top - levels.bottom ).toFixed( 3 ) : '';
		valueInput.placeholder = handle.type === 'top' ? '' : '0.000';
		valueInput.title = handle.type === 'top' ? 'Its height (m), its bottom kept. Enter to set it, Esc to leave it' : handle.type === 'face' ? 'How far to push this face out (m; minus to pull it in). Enter to set it, Esc to leave it' : `How far to move it ${ AXES[ handle.axis ].word } (m; minus for ${ AXES[ handle.axis ].back }). Enter to move it, Esc to leave it`;
		valueInput.classList.remove( 'refused' );
		valueBox.hidden = false;
		placeValue();
		valueInput.focus();
		valueInput.select();

	}

	function closeValue() {

		if ( ! valueTyping ) return;
		valueTyping = null;
		if ( refused === valueInput ) unrefuse();
		valueBox.hidden = true;
		if ( document.activeElement === valueInput ) valueInput.blur();

	}

	function placeValue() {

		if ( ! valueTyping ) return;
		const { screen } = valueTyping.handle;
		valueBox.style.transform = `translate( ${ ( screen.x + 18 ).toFixed( 1 ) }px, ${ screen.y.toFixed( 1 ) }px ) translate( 0, -50% )`;

	}

	valueInput.addEventListener( 'keydown', e => {

		e.stopPropagation();
		if ( e.key === 'Escape' ) {

			e.preventDefault();
			closeValue();
			return;

		}

		if ( e.key !== 'Enter' || ! valueTyping ) return;
		e.preventDefault();
		const { entry, handle } = valueTyping;
		if ( handle.type === 'turn' ) {

			const heading = typedHeading( valueInput.value, entry.state.heading );
			if ( ! Number.isFinite( heading ) ) {

				valueInput.classList.add( 'refused' );
				return;

			}

			onPress( entry );
			entry.state.heading = heading;
			applyTo( entry );
			onEnd( entry );
			closeValue();
			return;

		}

		const value = parseTyped( valueInput.value );
		const kind = getKind( entry.kind );
		const levels = levelsOf( entry );
		const { state, params } = entry;
		const d = { handle, entry, kind, levels, face: handle.type === 'face' ? { ...picked3d } : null, start: { east: state.east, north: state.north, heading: state.heading, up: state.up, snap: state.snap, params: params ? { ...params } : null } };
		const draft = Number.isFinite( value ) ? arrowPlacement( d, typedMetres( d, value ) ) : null;
		if ( ! draft || draft.refused ) {

			if ( draft?.refused ) refuse( valueInput, REFUSED_POINTS[ draft.refused ] );
			else valueInput.classList.add( 'refused' );
			return;

		}

		onPress( entry );
		place( entry, draft );
		onEnd( entry );
		closeValue();

	} );
	valueInput.addEventListener( 'blur', () => setTimeout( () => document.activeElement !== valueInput && closeValue(), 0 ) );
	valueInput.addEventListener( 'input', () => refused === valueInput && unrefuse() );
	// Typing in it isn't a key for the scene (W walks, Delete deletes).
	valueInput.addEventListener( 'keyup', e => e.stopPropagation() );
	valueBox.addEventListener( 'pointerdown', e => e.stopPropagation() );

	// The readout beside the handle while dragging, above the pointer so a finger doesn't hide it.
	function showLabel( e, text ) {

		label.hidden = false;
		if ( label.textContent !== text ) label.textContent = text;
		label.style.transform = `translate( ${ e.clientX.toFixed( 1 ) }px, ${ ( e.clientY - 26 ).toFixed( 1 ) }px ) translate( -50%, -100% )`;

	}

	// A word on why a click wasn't taken, by `screen` ({ x, y }: the handle clicked), for a moment.
	function notice( screen, text ) {

		showLabel( { clientX: screen?.x ?? 0, clientY: screen?.y ?? 0 }, text );
		clearTimeout( noticeTimer );
		noticeTimer = setTimeout( () => {

			if ( ! drag ) label.hidden = true;

		}, NOTICE_TIME );

	}

	// --- typing in lengths, angles and points ---------------------------------------------------

	// The box over edge i's label, with its length in it, selected to type over.
	function openLength( index ) {

		if ( ! target || drag ) return;
		const list = getKind( target.kind ).resize.points( target.params );
		if ( index >= list.length ) return;
		typing = { entry: target, index };
		lengthInput.value = edgeLength( list, index ).toFixed( 2 );
		lengthInput.title = `Edge ${ index + 1 }'s length (m). Enter to set it, Esc to leave it`;
		lengthInput.classList.remove( 'refused' );
		lengthInput.hidden = false;
		placeLengthInput();
		lengthInput.focus();
		lengthInput.select();

	}

	function closeLength() {

		if ( ! typing ) return;
		typing = null;
		unrefuse();
		lengthInput.hidden = true;
		if ( document.activeElement === lengthInput ) lengthInput.blur();

	}

	function placeLengthInput() {

		const at = dimensions[ typing?.index ]?.screen;
		if ( ! at ) return;
		lengthInput.style.transform = `translate( ${ at.x.toFixed( 1 ) }px, ${ at.y.toFixed( 1 ) }px ) translate( -50%, -50% )`;

	}

	lengthInput.addEventListener( 'keydown', e => {

		if ( e.key === 'Escape' ) {

			e.preventDefault();
			closeLength();

		} else if ( e.key === 'Enter' ) {

			e.preventDefault();
			const { entry, index } = typing;
			const list = getKind( entry.kind ).resize.points( entry.params );
			if ( typed( entry, setEdgeLength( list, index, parseTyped( lengthInput.value ) ), lengthInput ) ) closeLength();

		}

	} );
	lengthInput.addEventListener( 'blur', () => closeLength() );
	lengthInput.addEventListener( 'input', unrefuse );

	// The picked point's box: Enter in one of its boxes sets that, Esc leaves it as it was.
	for ( const input of Object.values( pointInputs ) ) {

		input.addEventListener( 'keydown', e => {

			if ( e.key === 'Escape' ) {

				e.preventDefault();
				input.blur();

			} else if ( e.key === 'Enter' ) {

				e.preventDefault();
				if ( ! picked || picked.entry !== target ) return;
				const entry = target;
				const list = getKind( entry.kind ).resize.points( entry.params );
				const i = picked.index;
				const value = input.name === 'angle' ? parseAngle( input.value ) : parseTyped( input.value );
				let result;
				if ( input.name === 'angle' ) result = setInteriorAngle( list, i, value );
				else {

					const site = ownToSite( entry.state, list[ i ] );
					site[ input.name === 'east' ? 0 : 1 ] = value;
					result = movePoint( list, i, siteToOwn( entry.state, site ) );

				}

				if ( typed( entry, result, input ) ) {

					input.blur();
					fillPointBox( true );

				}

			}

		} );
		input.addEventListener( 'focus', () => input.select() );
		input.addEventListener( 'input', unrefuse );
		input.addEventListener( 'blur', () => {

			unrefuse();
			fillPointBox( true );

		} );

	}

	// Points typed in (from polygon-edit.js: { points } or { error }) made the entry's, as one step
	// (onPress, then onEnd, as a drag is): true. Refused, the reason shows by the box it was typed
	// in, which stays open: false.
	function typed( entry, result, input ) {

		const kind = getKind( entry.kind );
		let next = null;
		if ( result.points ) {

			const start = { east: entry.state.east, north: entry.state.north, heading: entry.state.heading, params: { ...entry.params } };
			next = withPoints( result.points, { kind, start } );

		}

		if ( ! next || next.refused ) {

			refuse( input, result.error ?? ( ! next || next.refused === 'cross' ? ERRORS.cross : REFUSED_POINTS[ next.refused ] ) );
			return false;

		}

		onPress( entry );
		place( entry, next );
		onEnd( entry );
		return true;

	}

	// Why a value typed in wasn't taken: in the box's title, outlined red, and said just below it
	// (clear of the pointer and the item's name), until something else is typed or it's left.
	function refuse( input, text ) {

		input.title = text;
		input.classList.add( 'refused' );
		refused = input;
		const box = input.getBoundingClientRect();
		showLabel( { clientX: 0, clientY: 0 }, text );
		label.style.transform = `translate( ${ ( box.left + box.width / 2 ).toFixed( 1 ) }px, ${ ( box.bottom + 6 ).toFixed( 1 ) }px ) translate( -50%, 0 )`;

	}

	function unrefuse() {

		if ( ! refused ) return;
		refused.classList.remove( 'refused' );
		refused = null;
		if ( ! drag ) label.hidden = true;

	}

	// An angle typed in degrees: "90", "112,5", "135°"; NaN if it isn't one. (Lengths and places are
	// parseTyped's: "600 mm" is 0.6 m.)
	function parseAngle( text ) {

		const m = String( text ).trim().replace( ',', '.' ).match( /^([+-]?(?:\d+\.?\d*|\.\d+))\s*(?:°|deg)?$/i );
		return m ? Number( m[ 1 ] ) : NaN;

	}

	// The picked point's box beside it, with its angle and its east and north as they are now (not
	// while one of them is being typed in, unless `force`).
	function fillPointBox( force = false ) {

		if ( ! picked || ! target || picked.entry !== target ) return;
		const list = getKind( target.kind ).resize.points( target.params );
		const i = picked.index;
		if ( i >= list.length ) return;
		const [ e, n ] = ownToSite( target.state, list[ i ] );
		const values = { angle: interiorAngle( list, i ).toFixed( 1 ), east: e.toFixed( 2 ), north: n.toFixed( 2 ) };
		for ( const [ name, input ] of Object.entries( pointInputs ) ) {

			if ( ! force && document.activeElement === input ) continue;
			if ( input.value !== values[ name ] ) input.value = values[ name ];

		}

		const title = `point ${ i + 1 }`;
		const heading = pointBox.firstChild;
		if ( heading.textContent !== title ) heading.textContent = title;

	}

	// --- drawing -----------------------------------------------------------------------------

	// Where the handles go, and what they look like, for `entry` (null hides them). `box` is the
	// entry's bounding box in the scene, for the height of its base.
	function update( entry, box ) {

		if ( entry !== target && drag ) cancel();
		if ( entry !== target ) {

			picked = null;
			// (A face picked as the item was selected, by Push/Pull's press, stays.)
			if ( picked3d?.entry !== entry ) picked3d = null;
			closeLength();
			closeValue();

		}

		target = entry;
		root.hidden = ! entry;
		for ( const line of lines ) line.visible = false;
		if ( ! entry ) {

			clearances.update( null );
			return;

		}

		// Not while a handle is held, or in Push/Pull (where the edges' lengths are).
		clearances.update( drag || ! allowed( 'clearance' ) ? null : entry, box.min.y );

		const kind = getKind( entry.kind );
		const { east, north, heading, params } = drag?.draft ?? { ...entry.state, params: entry.params };
		const shape = resizeShape( kind, params );
		if ( ! drag ) base = box.min.y;
		centre.set( - east, base, north );
		const rad = heading * DEG;
		front.set( - Math.sin( rad ), 0, Math.cos( rad ) );
		right.set( - Math.cos( rad ), 0, - Math.sin( rad ) );
		const yaw = headingToYaw( heading );
		const rect = canvas.getBoundingClientRect();
		toScreen( centre, camera, rect, middle );

		// Metres from the middle to the furthest corner of the footprint, and out to the ring. A
		// kind with outlines (a pit, whose top of the cut can be wider than its rectangle) goes by
		// the outer one.
		const radius = shape === 'circle' ? kind.resize.radius( params ) : null;
		const shapes = shape === 'rect' ? kind.resize.outlines?.( params ) ?? null : null;
		const reach = shape === 'rect' ? ( shapes ? rectReach( shapes.top ) : Math.hypot( params.width, params.length ) / 2 ) : radius ?? footprintReach( entry );
		const ringRadius = radius ?? reach + RING_GAP * worldPerPixel( centre );
		for ( const line of [ ringHalo, ring, ringArc ] ) {

			line.position.copy( centre ).y += LIFT;
			line.rotation.y = yaw;
			line.scale.setScalar( ringRadius );
			line.visible = true;

		}

		// A round pile looks the same any way round, so it doesn't turn.
		ringArc.visible = shape !== 'circle';

		for ( const handle of handles ) handle.active = false;
		knob.active = shape !== 'circle';
		knob.world.copy( centre ).addScaledVector( front, ringRadius );
		if ( shape === 'rect' ) {

			for ( const handle of handles ) {

				if ( handle.type !== 'corner' && handle.type !== 'edge' ) continue;
				handle.active = true;
				handle.world.copy( centre ).addScaledVector( right, handle.sx * params.width / 2 ).addScaledVector( front, handle.sy * params.length / 2 );

			}

		}

		const radiusHandle = handles.find( h => h.type === 'radius' );
		if ( shape === 'circle' ) {

			radiusHandle.active = true;
			radiusHandle.world.copy( centre ).addScaledVector( right, radius );

		}

		// A flatten area's raise arrow: in its middle, on its finished ground.
		const raiseHandle = handles.find( h => h.type === 'raise' );
		if ( kind?.resize?.raise ) {

			raiseHandle.active = true;
			raiseHandle.world.copy( centre ).y = entry.state.up;
			// While it's dragged, what it comes to (the earth moved) follows as it's worked out.
			if ( drag?.handle === raiseHandle && drag.pointer && drag.draft ) showLabel( drag.pointer, kind.resize.raiseLabel( drag.draft.params, entry ) );

		}

		const depthHandle = handles.find( h => h.type === 'depth' );
		if ( kind?.resize?.depth ) {

			depthHandle.active = true;
			depthHandle.world.copy( centre ).y -= params.depth;

		}

		placeArrows( entry, kind, box, rect, ringRadius );
		if ( ! entry.group ) placeFace( entry, kind, rect );
		placePoints( entry, kind, shape === 'points' ? kind.resize.points( params ) : [], { east, north }, rect );
		// Only the tool's own handles, and the lines that go with them.
		for ( const handle of [ ...handles, ...points, ...inserts ] ) if ( handle.active && drag?.handle !== handle && ! allowed( handle.type ) ) handle.active = false;
		// Push/Pull with a face picked: that face's arrow alone (the top's, for its top).
		const only = tool === 'push' && picked3d?.entry === entry ? ( picked3d.kind === 'top' ? 'top' : 'face' ) : null;
		if ( only ) for ( const handle of [ ...handles, ...points, ...inserts ] ) if ( handle.active && drag?.handle !== handle && handle.type !== only ) handle.active = false;
		if ( ! allowed( 'turn' ) ) for ( const line of [ ringHalo, ring, ringArc ] ) line.visible = false;
		if ( ! allowed( 'axis' ) ) for ( const line of Object.values( shafts ) ) line.visible = false;
		if ( ! allowed( 'face' ) ) faceLine.visible = false;
		for ( const handle of handles ) if ( handle.active ) toScreen( handle.world, camera, rect, handle.screen );
		if ( shape === 'rect' ) makeRoom( depthHandle, raiseHandle );

		for ( const handle of [ ...handles, ...points, ...inserts ] ) {

			const { element, screen } = handle;
			// The one being dragged stays, even off screen: hiding it would lose the pointer.
			const shown = drag?.handle === handle || ( handle.active && screen.visible && ! ( drag && handle.type === 'turn' ) && ! ( drag && isArrow( handle ) ) );
			if ( element.hidden !== ! shown ) element.hidden = ! shown;
			if ( ! shown ) continue;
			element.style.transform = `translate( ${ screen.x.toFixed( 1 ) }px, ${ screen.y.toFixed( 1 ) }px ) translate( -50%, -50% )${ handle.type === 'axis' || handle.type === 'face' ? ` rotate( ${ handle.turn.toFixed( 3 ) }rad )` : '' }`;
			if ( handle.type === 'corner' || handle.type === 'edge' || handle.type === 'radius' ) {

				const cursor = resizeCursor( screen.x - middle.x, screen.y - middle.y );
				if ( element.style.cursor !== cursor ) element.style.cursor = cursor;

			}

		}

		// The size being dragged out.
		const resizing = drag && ! [ 'turn', 'axis', 'top', 'face' ].includes( drag.handle.type );
		if ( resizing && shape === 'rect' ) {

			// The rectangle, or the outer of the kind's outlines (a pit's top of the cut).
			const { width, length } = params;
			placeRect( outline, shapes?.top ?? { u0: - width / 2, u1: width / 2, v0: - length / 2, v1: length / 2 }, centre.y + LIFT, yaw );

		} else if ( resizing && shape === 'circle' ) {

			roundOutline.position.copy( centre ).y += LIFT;
			roundOutline.scale.setScalar( radius );
			roundOutline.visible = true;

		}

		if ( resizing && kind.resize.depth ) {

			plumb.position.copy( centre );
			plumb.scale.set( 1, params.depth, 1 );
			plumb.visible = true;
			// The floor, as the kind outlines it (a pit's, inside its sides at the depth), while
			// there is one; else smaller than the top by the side slopes.
			if ( shapes ) {

				if ( shapes.floor ) placeRect( floor, shapes.floor, centre.y - params.depth, yaw );

			} else if ( shape === 'rect' ) {

				// (Not round a kind shaped by its points: a pit drawn so has no rectangle to inset.)
				const inset = 2 * ( params.slope ?? 0 ) * params.depth;
				const { width, length } = params;
				if ( width > inset && length > inset ) placeRect( floor, { u0: ( inset - width ) / 2, u1: ( width - inset ) / 2, v0: ( inset - length ) / 2, v1: ( length - inset ) / 2 }, centre.y - params.depth, yaw );

			}

		}

	}

	// The move arrows from the middle of its base (east, north, and up past its top), and the
	// push/pull arrow on its top: for one item, not several, and each only while it isn't seen end on.
	function placeArrows( entry, kind, box, rect, ringRadius ) {

		if ( entry.group ) {

			closeValue();
			return;

		}

		box.getCenter( gizmo );
		gizmo.y = box.min.y;
		shownLevels = { bottom: box.min.y, top: box.max.y };
		const levels = kind?.lift ? kind.lift.levels( entry ) : shownLevels;
		const per = worldPerPixel( gizmo );
		for ( const handle of handles ) {

			if ( handle.type !== 'axis' ) continue;
			if ( handle.axis === 'up' && ! liftable( entry, levels ) ) continue;
			const dir = axisVector( handle.axis );
			// Out past its top, or past its side, clear of the handles on its outline.
			const half = handle.axis === 'east' ? ( box.max.x - box.min.x ) / 2 : ( box.max.z - box.min.z ) / 2;
			let reach = Math.max( ARROW_PX * per, ( handle.axis === 'up' ? box.max.y - box.min.y : half ) + ARROW_OVER * per );
			// Never on the turning knob: past the ring, where it would be.
			if ( knob.active && handle.axis !== 'up' ) {

				const tip = toScreen( _point.copy( gizmo ).addScaledVector( dir, reach ), camera, rect, {} );
				const k = toScreen( knob.world, camera, rect, {} );
				if ( Math.hypot( tip.x - k.x, tip.y - k.y ) < KNOB_CLEAR ) reach = Math.max( reach, ringRadius + ARROW_OVER * per );

			}
			if ( drag?.handle !== handle && measureAlong( gizmo, dir ).endOn ) continue;
			handle.active = true;
			handle.world.copy( gizmo ).addScaledVector( dir, reach );
			const shaft = shafts[ handle.axis ];
			shaft.position.copy( gizmo );
			// A line from (0, 0, 0) to (0, 0, 1), turned and stretched along the arrow.
			shaft.lookAt( _point.copy( gizmo ).add( dir ) );
			shaft.scale.set( 1, 1, reach );
			shaft.visible = true;
			// Its arrowhead points the way the arrow runs on screen.
			const towards = toScreen( handle.world, camera, rect, {} );
			const from = toScreen( gizmo, camera, rect, {} );
			handle.turn = Math.atan2( towards.y - from.y, towards.x - from.x );

		}

		const top = handles.find( h => h.type === 'top' );
		if ( kind?.lift && kind.lift.top( entry.params, levels, levels.top ) && ( drag?.handle === top || ! measureAlong( gizmo, UP ).endOn ) ) {

			top.active = true;
			top.world.set( gizmo.x, levels.top, gizmo.z );

		}

		placeValue();

	}

	// A square outline line drawn round a rectangle in the item's frame (u to its right, v to its
	// front, from its middle), at height y.
	function placeRect( line, { u0, u1, v0, v1 }, y, yaw ) {

		line.position.copy( centre ).addScaledVector( right, ( u0 + u1 ) / 2 ).addScaledVector( front, ( v0 + v1 ) / 2 );
		line.position.y = y;
		line.rotation.y = yaw;
		line.scale.set( u1 - u0, 1, v1 - v0 );
		line.visible = true;

	}

	// A row's points (`line`, in its frame as if it faced north) sit on the ground under them, the
	// pluses halfway between them where there's room on screen, and the line is drawn through them.
	// While a plus is dragged it is the new point. `at`: where its origin is.
	function placePoints( entry, kind, line, at, rect ) {

		const heights = line.length > 0 ? kind.resize.heights?.( entry ) : null;
		const adding = drag?.handle.type === 'insert' ? drag.handle.index + 1 : - 1;
		// A loop's last point is its first: one dot for both, the first's.
		const shut = isLoop( line, kind ) ? line.length - 1 : - 1;
		// A closed outline (a flatten area's) joins its last point to its first without repeating it.
		const closed = !! kind?.resize?.closed && line.length > 2;
		if ( picked && ( picked.entry !== entry || picked.index >= line.length ) ) picked = null;
		for ( const handle of [ ...points, ...inserts ] ) handle.active = false;
		line.forEach( ( [ e, n ], i ) => {

			const handle = pointHandle( points, i, 'point' );
			handle.active = i !== adding && i !== shut;
			const title = closed ? 'Drag to move this point, Alt-drag up or down to set its height. Click it and press Delete to take it out' : 'Drag to move this point. Double-click to take it out';
			if ( handle.element.title !== title ) handle.element.title = title;
			handle.element.classList.toggle( 'selected', picked?.index === i );
			handle.world.set( - at.east, entry.state.up + ( heights?.[ i ] ?? 0 ), at.north ).addScaledVector( right, e ).addScaledVector( front, n );
			toScreen( handle.world, camera, rect, handle.screen );

		} );
		for ( let i = 0; i < line.length - ( closed ? 0 : 1 ); i ++ ) {

			const handle = pointHandle( inserts, i, 'insert' );
			const [ a, b ] = [ points[ i ], points[ ( i + 1 ) % line.length ] ];
			if ( drag?.handle === handle ) handle.world.copy( points[ adding ].world );
			else handle.world.addVectors( a.world, b.world ).multiplyScalar( 0.5 );
			toScreen( handle.world, camera, rect, handle.screen );
			// A kind with a fixed number of points (a markup's) has no pluses.
			handle.active = ! drag && ! fixedPoints( kind, entry.params ) && Math.hypot( a.screen.x - b.screen.x, a.screen.y - b.screen.y ) >= INSERT_ROOM;

		}

		placeDimensions( kind, closed && kind.resize.dimensions ? line : [], rect );
		// No line through the dots where they aren't on the shape's own line (an arc's, say).
		if ( line.length < 2 || kind.resize.path?.( entry.params ) === false ) return;
		const positions = [ ...line.keys(), ...( closed ? [ 0 ] : [] ) ].flatMap( i => [ points[ i ].world.x, points[ i ].world.y + LIFT, points[ i ].world.z ] );
		const key = positions.map( v => v.toFixed( 2 ) ).join();
		if ( key !== pathKey ) {

			pathKey = key;
			path.geometry.setPositions( positions );

		}

		path.visible = true;

	}

	// Each edge's length beside it, outside the outline, reading along it the right way up on
	// screen (in plan view and in 3D alike), where the edge is long enough on screen for it; none
	// while a handle is dragged (the label by the pointer says what it comes to). The picked
	// point's box beside it. `line`: the points, in the item's frame (none: all hidden).
	function placeDimensions( kind, line, rect ) {

		const n = line.length;
		const turn = n > 2 ? winding( line ) : 1;
		for ( const dimension of dimensions ) dimension.active = false;
		for ( let i = 0; i < n; i ++ ) {

			const dimension = dimensionLabel( i );
			const [ a, b ] = [ points[ i ], points[ ( i + 1 ) % n ] ];
			const dx = b.screen.x - a.screen.x;
			const dy = b.screen.y - a.screen.y;
			const across = Math.hypot( dx, dy );
			dimension.active = ! drag && a.screen.visible && b.screen.visible && across >= DIMENSION_ROOM;
			if ( ! dimension.active ) continue;
			// Which side of the edge on screen is outside: towards where the label would be on the ground.
			const { at } = edgeLabelPlacement( line[ i ], line[ ( i + 1 ) % n ], turn );
			_point.addVectors( a.world, b.world ).multiplyScalar( 0.5 );
			const mid = toScreen( _point, camera, rect, {} );
			_point.set( - target.state.east, _point.y, target.state.north ).addScaledVector( right, at[ 0 ] ).addScaledVector( front, at[ 1 ] );
			const out = toScreen( _point, camera, rect, {} );
			let [ nx, ny ] = [ - dy / across, dx / across ];
			if ( nx * ( out.x - mid.x ) + ny * ( out.y - mid.y ) < 0 ) [ nx, ny ] = [ - nx, - ny ];
			dimension.screen.x = mid.x + nx * DIMENSION_GAP;
			dimension.screen.y = mid.y + ny * DIMENSION_GAP;
			dimension.screen.visible = true;
			dimension.across = across;
			let angle = Math.atan2( dy, dx ) / DEG;
			if ( angle > 90 ) angle -= 180;
			else if ( angle <= - 90 ) angle += 180;
			dimension.angle = angle;
			dimension.text = `E${ i + 1 } ${ edgeLength( line, i ).toFixed( 2 ) } m`;

		}

		// The longest edges on screen first; a label that would overlap one already placed is left out.
		const taken = [];
		const order = dimensions.filter( d => d.active ).sort( ( a, b ) => b.across - a.across );
		for ( const dimension of order ) {

			// The box round the turned text, its size guessed from how many characters it has.
			const [ w, h ] = [ dimension.text.length * 6.6 + 8, 16 ];
			const [ c, s ] = [ Math.abs( Math.cos( dimension.angle * DEG ) ), Math.abs( Math.sin( dimension.angle * DEG ) ) ];
			const half = [ ( w * c + h * s ) / 2, ( w * s + h * c ) / 2 ];
			const { x, y } = dimension.screen;
			dimension.radius = Math.max( ...half );
			if ( taken.some( t => Math.abs( t.x - x ) < t.half[ 0 ] + half[ 0 ] && Math.abs( t.y - y ) < t.half[ 1 ] + half[ 1 ] ) ) dimension.active = false;
			else taken.push( { x, y, half } );

		}

		for ( const dimension of dimensions ) {

			const { element, screen } = dimension;
			const shown = dimension.active && allowed( 'dimension' ) && ! ( tool === 'push' && picked3d?.entry === target ) && typing?.index !== dimension.index;
			if ( element.hidden !== ! shown ) element.hidden = ! shown;
			if ( ! shown ) continue;
			if ( element.textContent !== dimension.text ) element.textContent = dimension.text;
			element.style.transform = `translate( ${ screen.x.toFixed( 1 ) }px, ${ screen.y.toFixed( 1 ) }px ) translate( -50%, -50% ) rotate( ${ dimension.angle.toFixed( 1 ) }deg )`;

		}

		if ( typing && ( typing.entry !== target || typing.index >= n || drag ) ) closeLength();
		if ( typing ) placeLengthInput();

		// The picked point's box beside it, on the side away from the middle of the outline, so it
		// doesn't cover the other points.
		const point = picked && n > 0 && kind.resize.dimensions && ! drag ? points[ picked.index ] : null;
		const boxShown = !! point?.screen.visible && allowed( 'point' );
		if ( pointBox.hidden !== ! boxShown ) pointBox.hidden = ! boxShown;
		if ( ! boxShown ) return;
		fillPointBox();
		const [ cx, cy ] = [ 'x', 'y' ].map( k => points.slice( 0, n ).reduce( ( sum, p ) => sum + p.screen[ k ], 0 ) / n );
		const [ onRight, below ] = [ point.screen.x >= cx, point.screen.y >= cy ];
		// Its middle, for the toolbar to keep clear of (measured once).
		pointBox.size ||= [ pointBox.offsetWidth, pointBox.offsetHeight ];
		const [ w, h ] = pointBox.size;
		pointBox.middle = { x: point.screen.x + ( onRight ? 16 + w / 2 : - 16 - w / 2 ), y: point.screen.y + ( below ? 16 + h / 2 : - 16 - h / 2 ), r: Math.hypot( w, h ) / 2 };
		pointBox.style.transform = `translate( ${ ( point.screen.x + ( onRight ? 16 : - 16 ) ).toFixed( 1 ) }px, ${ ( point.screen.y + ( below ? 16 : - 16 ) ).toFixed( 1 ) }px ) translate( ${ onRight ? 0 : - 100 }%, ${ below ? 0 : - 100 }% )`;

	}

	// Hide handles that would crowd each other on screen: a far-off or narrow area keeps its
	// corners, and a small one just the knob. The one being dragged always shows.
	function makeRoom( depthHandle, raiseHandle ) {

		const corner = ( sx, sy ) => handles.find( h => h.type === 'corner' && h.sx === sx && h.sy === sy ).screen;
		const gap = ( a, b ) => Math.hypot( a.x - b.x, a.y - b.y );
		const across = gap( corner( - 1, - 1 ), corner( 1, - 1 ) );
		const along = gap( corner( 1, - 1 ), corner( 1, 1 ) );
		for ( const handle of handles ) {

			if ( drag?.handle === handle ) continue;
			if ( handle.type === 'edge' ) handle.active = ( handle.sx ? along : across ) >= EDGE_ROOM;
			else if ( handle.type === 'corner' ) handle.active = Math.max( across, along ) >= CORNER_ROOM;

		}

		if ( depthHandle.active && drag?.handle !== depthHandle ) depthHandle.active = Math.min( across, along ) >= DEPTH_ROOM;
		if ( raiseHandle.active && drag?.handle !== raiseHandle ) raiseHandle.active = Math.min( across, along ) >= DEPTH_ROOM;

	}

	function planePoint( x, y, height ) {

		const rect = canvas.getBoundingClientRect();
		_ndc.set( ( x - rect.left ) / rect.width * 2 - 1, - ( y - rect.top ) / rect.height * 2 + 1 );
		setFromView( raycaster, _ndc, camera );
		plane.set( UP, - height );
		return raycaster.ray.intersectPlane( plane, _point );

	}

	// The handles on screen: none while nothing is selected, whatever each was last.
	function shown() {

		return root.hidden ? [] : [ ...handles, ...points, ...inserts ].filter( h => ! h.element.hidden );

	}

	// Metres across one pixel of the screen at `point`.
	function worldPerPixel( point ) {

		return metresPerPixel( camera, point, canvas.clientHeight );

	}

	return {

		update,
		cancel,
		removePicked,
		// The tool bar's tool (tools.js), which says which handles show.
		get tool() {

			return tool;

		},
		setTool( name ) {

			if ( name === tool ) return;
			if ( drag ) cancel();
			tool = name;
			closeLength();
			closeValue();
			if ( ! allowed( 'face' ) ) picked3d = null;

		},
		pickFace,
		// The face picked on the selected item: { kind: 'side', index } or { kind: 'top' | 'bottom' }.
		get face() {

			return picked3d && picked3d.entry === target ? { kind: picked3d.kind, index: picked3d.index } : null;

		},
		clearFace() {

			picked3d = null;

		},
		// Where a dragged point of a kind that snaps lands: fn( event, entry ) gives { east, north }
		// or null (snap-view.js snap, set once it's up).
		setSnapPoint( fn ) {

			snapPoint = fn;

		},
		// What's around the selected item, for lining a turn up and its clearances (precision.js):
		// { split( entries ) -> { own, others }, on() } (snap-view.js, set once it's up).
		setPrecision( source ) {

			precision = source;
			clearances.setSource( source );

		},
		// The clearances shown now: [ { side, distance, of, screen } ] (for tests).
		clearances: () => clearances.shown(),
		// The point picked out (a click on a flatten area's), as { index }, or null (for tests).
		get picked() {

			return picked && picked.entry === target ? { index: picked.index } : null;

		},
		// A handle is being dragged.
		get busy() {

			return drag !== null;

		},
		// The handles on screen now, as { x, y, r } in client pixels, for the toolbar to keep clear of
		// (with the edges' lengths and the picked point's box).
		onScreen: () => [ ...shown().map( h => {

			// Measured once: reading it every frame would make the page lay itself out again.
			h.radius ||= h.element.offsetHeight / 2;
			return { x: h.screen.x, y: h.screen.y, r: h.radius };

		} ), ...( root.hidden ? [] : dimensions.filter( d => ! d.element.hidden ).map( d => ( { x: d.screen.x, y: d.screen.y, r: d.radius } ) ) ), ...( root.hidden || pointBox.hidden || ! pointBox.middle ? [] : [ pointBox.middle ] ) ],
		// Each handle shown now, with where it is in the scene and on screen (for tests).
		positions: () => shown().map( ( { type, sx, sy, axis, index, world, screen } ) => ( { type, sx, sy, axis, index, world: world.clone(), screen: { ...screen } } ) ),
		// The edges' lengths written on the drawing now: { type: 'dimension', index, screen, text,
		// angle } (for tests).
		dimensions: () => root.hidden ? [] : dimensions.filter( d => ! d.element.hidden ).map( ( { type, index, screen, text, angle } ) => ( { type, index, screen: { ...screen }, text, angle } ) ),
		label: () => label.hidden ? null : label.textContent,

	};

}

// A line drawn over everything (no depth test, drawn last), its width in pixels.
function overlayLine( scene, points, width, color, opacity, order ) {

	const geometry = new LineGeometry().setPositions( points.flatMap( p => [ p.x, p.y, p.z ] ) );
	const line = new Line2( geometry, new LineMaterial( { color, linewidth: width, transparent: true, opacity, depthTest: false, depthWrite: false } ) );
	line.renderOrder = order;
	line.frustumCulled = false;
	line.visible = false;
	line.raycast = () => {};
	line.userData.noCollide = true;
	scene.add( line );
	return line;

}

// Metres from the middle to the furthest corner of a rectangle { u0, u1, v0, v1 }.
function rectReach( { u0, u1, v0, v1 } ) {

	return Math.max( Math.hypot( u0, v0 ), Math.hypot( u1, v0 ), Math.hypot( u1, v1 ), Math.hypot( u0, v1 ) );

}

// Metres from an entry's pivot to the furthest corner of its footprint.
function footprintReach( { footprint: { min, max }, state } ) {

	return Math.max( ...[ [ min.x, min.z ], [ max.x, min.z ], [ max.x, max.z ], [ min.x, max.z ] ].map( ( [ x, z ] ) => Math.hypot( x, z ) ) ) * state.scale;

}

// Why a kind won't have points dragged or typed (`centred`: the outline as asked, recentred) as its
// resize.withPoints (`raw`) and its normaliser (`params`) keep them, or '' where it will:
// - 'invalid': a path (not closed) its resize.valid won't have (a trench longer than it may be).
// - 'cross': its edges would cross. That's asked of the outline as dragged too (to the centimetre,
//   without repeats, as the kinds keep it), since a kind's normaliser swaps a crossing outline for
//   its default square, which resize.valid would then pass.
// - 'steps', 'many', 'kept': an outline (a kind with resize.valid and closed) that the kind keeps as
//   it was: a stepped pour's is its steps', and there are at most MAX_POINTS. Placed, the item would
//   only have moved, its middle recentred on points it didn't take.
function refusedPoints( kind, before, raw, params, centred ) {

	const { valid, closed } = kind.resize;
	if ( ! valid ) return '';
	if ( ! closed ) return valid( params ) ? '' : 'invalid';
	if ( ! valid( params ) ) return 'cross';
	const asked = keptOutline( centred );
	if ( ! valid( { ...raw, points: asked } ) ) return 'cross';
	if ( sameOutline( kind.resize.points( params ) ?? [], asked ) ) return '';
	if ( Array.isArray( before?.steps ) && before.steps.length ) return 'steps';
	return asked.length > MAX_POINTS ? 'many' : 'kept';

}

// What's said where points aren't taken (refusedPoints).
const REFUSED_POINTS = {
	invalid: 'It can\'t take that: move it back',
	cross: 'Edges can\'t cross: move it back',
	steps: 'Its steps set its outline: it can\'t be pushed here',
	many: ERRORS.many,
	kept: 'Its outline can\'t take that',
};

// An outline's points as the kinds keep them: to the centimetre, without a point repeated straight
// after itself, or the first repeated at the end.
function keptOutline( points ) {

	const out = [];
	for ( const [ u, v, ...rest ] of points ) {

		const point = [ Math.round( u * 100 ) / 100, Math.round( v * 100 ) / 100, ...rest ];
		const last = out[ out.length - 1 ];
		if ( ! last || last[ 0 ] !== point[ 0 ] || last[ 1 ] !== point[ 1 ] ) out.push( point );

	}

	const [ first, last ] = [ out[ 0 ], out[ out.length - 1 ] ];
	if ( out.length > 3 && first[ 0 ] === last[ 0 ] && first[ 1 ] === last[ 1 ] ) out.pop();
	return out;

}

// Two outlines with the same points, in order, to the half centimetre.
function sameOutline( a, b ) {

	return a.length === b.length && a.every( ( p, i ) => Math.abs( p[ 0 ] - b[ i ][ 0 ] ) < 0.005 && Math.abs( p[ 1 ] - b[ i ][ 1 ] ) < 0.005 );

}

// Whether a kind's points are always as many (resize.fixed, which may say so for some params only:
// a markup's, all but a polyline's).
function fixedPoints( kind, params ) {

	const fixed = kind?.resize?.fixed;
	return typeof fixed === 'function' ? !! fixed( params ) : !! fixed;

}

// The resize cursor that points the way a handle is from the middle on screen.
function resizeCursor( dx, dy ) {

	const sector = ( ( Math.round( Math.atan2( dy, dx ) / ( Math.PI / 4 ) ) % 4 ) + 4 ) % 4;
	return [ 'ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize' ][ sector ];

}

// Whether points ([ east, north ]) end where they start: a loop, such as a fence round an area.
// Never for a kind with a fixed number of points (a markup), nor for a closed outline (a flatten
// area's), which joins its last point to its first without repeating it.
function isLoop( list, kind = null ) {

	return ! kind?.resize?.fixed && ! kind?.resize?.closed && list.length > 3 && Math.hypot( list[ 0 ][ 0 ] - list[ list.length - 1 ][ 0 ], list[ 0 ][ 1 ] - list[ list.length - 1 ][ 1 ] ) < 0.05;

}

function snap( value, step ) {

	return Math.round( Math.round( value / step ) * step * 100 ) / 100;

}

function round( value ) {

	return Math.round( value * 100 ) / 100;

}

function round3( value ) {

	return Math.round( value * 1000 ) / 1000;

}

// A heading as written: whole degrees as they are, else to a hundredth ("32.5°").
function headingText( heading ) {

	return `${ Number.isInteger( heading ) ? heading : Math.round( heading * 100 ) / 100 }°`;

}
