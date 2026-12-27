import './plan-view.css';
import { MathUtils, Raycaster, Vector2, Vector3 } from 'three';
import { ZOOM } from './config.js';
import { enuToLocal, headingToYaw, localToEnu } from './geo.js';
import { PLAN_ZOOM, gridLabel, gridLines, gridSteps, groundToScreen, orthoFrame, scaleBar, screenToGround, zoomAbout } from './plan-grid.js';
import { FACES, FACE_NAMES, axisAt, axisLabel, axisValue, dot, gridAxis, headingWords, lookHeading, nextSide, viewBasis } from './view-cube-design.js';
import { blocks, isTyping } from './walk.js';
import { setFromView } from './view-ray.js';

// Plan view (O, or the Plan button): looking straight down, north up, as AutoCAD's PLAN command
// shows a drawing, with a metre grid over it, a scale bar and a north arrow. The camera is still
// the one PerspectiveCamera every module holds: its projection is made orthographic, and
// camera.userData.plan says so, which turns every ray from the screen (view-ray.js) along the
// view, so selecting, moving, the handles and the drawing tools work as they do in 3D. Dragging
// the ground pans (or the right or middle button anywhere), the wheel zooms about the cursor, and
// W A S D or the arrows pan, Q and E zoom. O again puts the camera back exactly where it was.
// Whether it's on, and where it looks, are remembered for the session.
//
// The same orthographic view looks the other ways the view cube (view-cube.js) gives: the four
// elevations (FRONT, RIGHT, BACK, LEFT: level, looking along a heading) and BOTTOM (straight up).
// An elevation's grid is levels across (above the site point, or EL with the project's datum) and
// metres along its right (E or N where it's square to the compass); it pans and zooms as plan view
// does, and it's a section: only what's within `section` metres either side of the plane through
// the middle of the view is drawn and picked (the camera's near and far planes), so the ground and
// whatever's in front don't hide what's looked at. With no section everything is drawn.

const STORAGE_KEY = 'twin.planView';
const AT_KEY = 'twin.planView.at';
// The camera stands this far (m) above the height that shows the view's ground as a perspective
// view would, for the 3D tiles' detail (their screen-space error is worked out as for a
// perspective camera at that distance), and above a tall tower crane's top (90 m under the hook):
// tool default. An elevation's camera stands as far back from its plane.
const ABOVE = 150;
// And it sees this far (m) below the ground under the middle, for deep pits and low ground (an
// elevation with no section, this far past its plane).
const BELOW = 3000;
// Panning with the keys goes this many view heights a second (Shift FAST times that); Q and E zoom
// by e (2.7 times) in this many seconds (tool defaults).
const PAN_SPEED = 0.8;
const FAST = 2.5;
const ZOOM_TIME = 0.7;
// A press on the ground that moves less than this (px) is a click: it lets go of what's selected.
const CLICK_SLOP = 5;
// Entering from 3D: no closer than this, nor farther than this (m, half the view's height).
const ENTER_ZOOM = { min: 10, max: 2000 };
// What a remembered view is written no more often than (ms).
const SAVE_EVERY = 500;
// An elevation's section, either side of its plane (m): the least and the most (tool defaults).
export const SECTION = { least: 0.1, most: 1000 };
// Grid line colours: minor, major and the lines through the site point.
const MINOR = 'rgba( 255, 255, 255, 0.16 )';
const MAJOR = 'rgba( 255, 255, 255, 0.38 )';
const AXIS = 'rgba( 255, 214, 10, 0.75 )';
const SHADOW = 'rgba( 0, 0, 0, 0.22 )';

const _ndc = new Vector2();
const _from = new Vector3();
const _dir = new Vector3();
const DOWN = new Vector3( 0, - 1, 0 );

// scene, camera, canvas, controls (walk.js), driver: the editor's. getGround: what counts as the
// ground (the camera stands above it). getSidebar: the library sidebar, once loaded (a press on
// empty ground pans). toast: says why plan view left by itself. getDatum: the project's datum (the
// site point's EL, datum.js) or null, for an elevation's levels.
export function setUpPlanView( { scene, camera, canvas, controls, driver, getGround, getSidebar, toast, getDatum = () => null } ) {

	const raycaster = new Raycaster();
	raycaster.firstHitOnly = true;

	// The grid, drawn on a canvas over the scene's, under the handles.
	const grid = document.createElement( 'canvas' );
	grid.id = 'plan-grid';
	grid.hidden = true;
	grid.setAttribute( 'aria-hidden', 'true' );
	const context = grid.getContext( '2d' );

	// The scale bar (bottom left) and the north arrow (top right; the view cube's TOP shows north
	// while there's one).
	const scale = document.createElement( 'div' );
	scale.id = 'plan-scale';
	scale.hidden = true;
	scale.innerHTML = '<span class="bar"></span><span class="label"></span>';
	const north = document.createElement( 'div' );
	north.id = 'plan-north';
	north.hidden = true;
	north.setAttribute( 'role', 'img' );
	north.setAttribute( 'aria-label', 'North is up' );
	north.innerHTML = `
		<svg viewBox="-20 -26 40 52" width="34" height="44" aria-hidden="true">
			<path d="M0 -22 L9 8 L0 3 L-9 8 Z" class="north"/>
			<text y="22" text-anchor="middle">N</text>
		</svg>`;

	// The button beside Library L.
	const button = document.createElement( 'button' );
	button.type = 'button';
	button.id = 'plan-toggle';
	button.setAttribute( 'aria-pressed', 'false' );
	button.title = 'Plan view: straight down, north up, with a metre grid (O)';
	button.innerHTML = 'Plan <kbd>O</kbd>';
	document.getElementById( 'library-toggle' )?.after( button );
	document.body.append( grid, scale, north );
	// Just right of Library L, however wide that is.
	const besideLibrary = () => {

		const right = document.getElementById( 'library-toggle' )?.getBoundingClientRect().right;
		if ( right ) document.documentElement.style.setProperty( '--plan-toggle-left', `${ Math.round( right + 8 ) }px` );

	};
	besideLibrary();
	window.addEventListener( 'resize', besideLibrary );
	button.addEventListener( 'click', () => {

		toggle();
		button.blur();

	} );

	let on = false;
	// Which way it looks (view-cube-design.js's FACES), and for the sides, the heading the front
	// looks along (the cube's frame: 0, north, for the site).
	let face = 'top';
	let front = 0;
	let basis = viewBasis( 'top' );
	// An elevation's section: how far (m) either side of its plane is drawn, or null for all of it.
	let section = null;
	// What's put back on the way out: the camera, the walk controller's view and mode, the fog and
	// the camera's own projection.
	let saved = null;
	// The view: the point in the middle of the screen, metres east and north of the site point (and
	// for a side or the bottom, up: in plan view it's the ground's), and half the screen's height in
	// metres.
	const view = { east: 0, north: 0, up: 0, halfHeight: 50 };
	// The height of the ground under the middle, and where it was looked for.
	let groundY = 0;
	let groundAt = null;
	// What the grid was last drawn for, to draw it again only when that changes.
	let drawn = '';
	// A pan by dragging: { pointerId, x, y, at: the view as it was, button, moved }.
	let pan = null;
	// Whether the view has moved since it was last remembered, and how long (ms) until it is.
	let pending = false;
	let saveTimer = 0;
	// The sidebar given the press on empty ground (hook()).
	let hooked = null;
	// Told when the view turns or leaves (the view cube).
	const listeners = [];

	function remembered() {

		try {

			const at = JSON.parse( sessionStorage.getItem( AT_KEY ) );
			return [ at?.east, at?.north, at?.halfHeight ].every( Number.isFinite ) ? at : null;

		} catch {

			return null;

		}

	}

	function remember( value ) {

		try {

			sessionStorage.setItem( STORAGE_KEY, value ? '1' : '0' );
			if ( value ) {

				const at = { east: round( view.east ), north: round( view.north ), halfHeight: round( view.halfHeight ) };
				// An elevation's way and plane too (plan view's as it always was).
				if ( face !== 'top' ) Object.assign( at, { face, front, up: round( view.up ), section } );
				sessionStorage.setItem( AT_KEY, JSON.stringify( at ) );

			}

		} catch {

			// Private windows can refuse: plan view still works, it's just not remembered.

		}

	}

	// Into an orthographic view from 3D: the camera and the rest kept to put back.
	function begin() {

		saved = {
			position: camera.position.clone(),
			yaw: controls.yaw,
			pitch: controls.pitch,
			mode: controls.mode,
			fog: scene.fog,
			projection: Object.hasOwn( camera, 'updateProjectionMatrix' ) ? camera.updateProjectionMatrix : null,
		};
		on = true;
		camera.userData.plan = { halfHeight: view.halfHeight, face, dir: new Vector3(), reach: Infinity };
		// Kept orthographic by whoever asks for the projection again (main.js on a resize).
		camera.updateProjectionMatrix = planProjection;
		scene.fog = null;
		document.exitPointerLock?.();
		controls.keys.clear();
		controls.settle();
		controls.plan = api;
		hook();
		grid.hidden = scale.hidden = false;

	}

	// Into plan view: centred on the ground under the middle of the screen, zoomed to show about
	// what the 3D view did there (or at a view given, e.g. the one remembered). From an elevation,
	// over the same middle.
	function enter( at = null ) {

		if ( on && face === 'top' ) return;
		if ( ! on && ( driver?.active || ! controls.enabled ) ) return;
		if ( on ) {

			// Turned from another way: the same middle and zoom, looking down.
			Object.assign( view, at ?? {} );

		} else Object.assign( view, at ?? lookingAt() );
		view.halfHeight = MathUtils.clamp( view.halfHeight, PLAN_ZOOM.min, PLAN_ZOOM.max );
		if ( ! on ) begin();
		turnTo( 'top' );
		remember( true );

	}

	// Into another way of looking (a FACES name): an elevation, the bottom, or the top (plan view).
	// options: front, the heading the front looks along (the site's 0 unless given); at, the view
	// ({ east, north, up, halfHeight }: by default the middle of what's seen now); section, how far
	// either side of an elevation's plane is drawn (m; null for all, undefined to keep it).
	function setFace( next, { front: heading = front, at = null, section: depth } = {} ) {

		if ( ! FACES.includes( next ) ) return;
		if ( next === 'top' ) return enter( at );
		if ( ! on && ( driver?.active || ! controls.enabled ) ) return;
		if ( on ) {

			// From plan view the middle is on the ground there.
			if ( face === 'top' ) view.up = groundY;
			Object.assign( view, at ?? {} );

		} else Object.assign( view, at ?? lookingAt() );
		view.halfHeight = MathUtils.clamp( view.halfHeight, PLAN_ZOOM.min, PLAN_ZOOM.max );
		front = Number.isFinite( heading ) ? ( ( heading % 360 ) + 360 ) % 360 : 0;
		if ( depth !== undefined ) section = depth === null ? null : MathUtils.clamp( depth, SECTION.least, SECTION.most );
		if ( ! on ) begin();
		turnTo( next );
		remember( true );

	}

	// The camera turned to look `next` way, the grid and the button said so.
	function turnTo( next ) {

		face = next;
		basis = viewBasis( face, front );
		camera.userData.plan.face = face;
		document.body.classList.toggle( 'plan-view', face === 'top' );
		document.body.classList.toggle( 'elevation-view', face !== 'top' );
		document.body.classList.add( 'ortho-view' );
		button.setAttribute( 'aria-pressed', String( face === 'top' ) );
		north.hidden = face !== 'top' || !! document.getElementById( 'view-cube' );
		groundAt = null;
		drawn = '';
		place();
		for ( const fn of listeners ) fn( api );

	}

	// The next side round (by +1 to the right, -1 to the left), in an elevation.
	function turn( by ) {

		const next = nextSide( face, by );
		if ( on && next ) setFace( next );

	}

	// Back to the 3D view exactly as it was. reason: said in a toast, when it leaves by itself.
	function exit( reason = null ) {

		if ( ! on ) return;
		on = false;
		endPan();
		controls.plan = null;
		camera.userData.plan = null;
		if ( saved.projection ) camera.updateProjectionMatrix = saved.projection;
		else delete camera.updateProjectionMatrix;
		camera.updateProjectionMatrix();
		scene.fog = saved.fog;
		if ( controls.mode !== saved.mode ) controls.setMode( saved.mode );
		camera.position.copy( saved.position );
		controls.yaw = saved.yaw;
		controls.pitch = saved.pitch;
		controls.keys.clear();
		controls.settle();
		controls.applyRotation();
		camera.updateMatrixWorld();
		saved = null;
		grid.hidden = scale.hidden = north.hidden = true;
		document.body.classList.remove( 'plan-view', 'plan-panning', 'elevation-view', 'ortho-view' );
		button.setAttribute( 'aria-pressed', 'false' );
		pending = false;
		face = 'top';
		basis = viewBasis( 'top' );
		remember( false );
		if ( reason ) toast?.( reason );
		for ( const fn of listeners ) fn( api );

	}

	// O: plan view, or back to 3D from it. From an elevation it looks down.
	function toggle() {

		if ( on && face === 'top' ) exit();
		else enter();

	}

	// The view that shows what the 3D camera looks at: the ground under the middle of the screen,
	// as far across as the view is there (or, looking at the sky, straight under the camera).
	function lookingAt() {

		_ndc.set( 0, 0 );
		setFromView( raycaster, _ndc, camera );
		raycaster.far = Infinity;
		const hit = raycaster.intersectObjects( getGround(), true ).find( blocks );
		const { east, north } = localToEnu( hit ? hit.point : camera.position );
		const up = hit ? hit.point.y : groundUnder( camera.position.x, camera.position.z );
		const distance = hit ? hit.distance : Math.abs( camera.position.y - groundUnder( camera.position.x, camera.position.z ) );
		const halfHeight = MathUtils.clamp( distance * Math.tan( camera.fov * MathUtils.DEG2RAD / 2 ), ENTER_ZOOM.min, ENTER_ZOOM.max );
		return { east: round( east ), north: round( north ), up: round( up ), halfHeight: round( halfHeight ) };

	}

	// The ground's height under a point of the scene (x, z), or 0 over nothing.
	function groundUnder( x, z ) {

		raycaster.set( _from.set( x, 20000, z ), DOWN );
		raycaster.far = Infinity;
		return raycaster.intersectObjects( getGround(), true ).find( blocks )?.point.y ?? 0;

	}

	// The camera's height over the ground under the middle (or, for another way, back from the
	// middle).
	function standing() {

		return view.halfHeight / Math.tan( camera.fov * MathUtils.DEG2RAD / 2 ) + ABOVE;

	}

	// The orthographic projection of the view, in place of the camera's perspective one: an
	// elevation's sees only its section.
	function planProjection() {

		const halfHeight = view.halfHeight;
		const halfWidth = halfHeight * camera.aspect;
		const back = standing();
		const sliced = face !== 'top' && section !== null;
		camera.projectionMatrix.makeOrthographic( - halfWidth, halfWidth, halfHeight, - halfHeight, sliced ? back - section : 1, sliced ? back + section : back + BELOW );
		camera.projectionMatrixInverse.copy( camera.projectionMatrix ).invert();

	}

	// The camera over the middle of the view, looking straight down with north up the screen; or for
	// another way, back from the middle, looking along it.
	function place() {

		const plan = camera.userData.plan;
		plan.halfHeight = view.halfHeight;
		if ( face === 'top' ) {

			const key = `${ view.east },${ view.north }`;
			if ( groundAt !== key ) {

				groundAt = key;
				const middle = enuToLocal( view.east, view.north, 0, _from );
				groundY = groundUnder( middle.x, middle.z );

			}

			enuToLocal( view.east, view.north, groundY + standing(), camera.position );
			// Turned half round (facing north), then pitched straight down: up the screen is +z, north,
			// and east (-x) is to the right.
			camera.rotation.set( - Math.PI / 2, Math.PI, 0, 'YXZ' );
			plan.dir.copy( DOWN );
			plan.reach = Infinity;

		} else {

			const [ e, n, u ] = basis.forward;
			plan.dir.copy( enuToLocal( e, n, u, _dir ) );
			enuToLocal( view.east, view.north, view.up, camera.position ).addScaledVector( plan.dir, - standing() );
			// Level, turned to the heading; or the bottom: pitched straight up, north up the screen.
			if ( face === 'bottom' ) camera.rotation.set( Math.PI / 2, 0, 0, 'YXZ' );
			else camera.rotation.set( 0, headingToYaw( lookHeading( face, front ) ), 0, 'YXZ' );
			plan.reach = section === null ? Infinity : 2 * section;

		}

		camera.updateProjectionMatrix();
		camera.updateMatrixWorld();

	}

	// Every frame while on, in place of walking or flying (walk.js): the keys pan and zoom.
	function update( dt, keys ) {

		const fast = keys.has( 'ShiftLeft' ) || keys.has( 'ShiftRight' ) ? FAST : 1;
		const right = ( keys.has( 'KeyD' ) || keys.has( 'ArrowRight' ) ? 1 : 0 ) - ( keys.has( 'KeyA' ) || keys.has( 'ArrowLeft' ) ? 1 : 0 );
		const up = ( keys.has( 'KeyW' ) || keys.has( 'ArrowUp' ) ? 1 : 0 ) - ( keys.has( 'KeyS' ) || keys.has( 'ArrowDown' ) ? 1 : 0 );
		const out = ( keys.has( 'KeyQ' ) ? 1 : 0 ) - ( keys.has( 'KeyE' ) ? 1 : 0 );
		if ( right || up ) {

			const step = PAN_SPEED * fast * view.halfHeight * dt;
			const length = Math.hypot( right, up );
			shift( right / length * step, up / length * step );
			changed();

		}

		if ( out ) {

			zoomBy( middle(), Math.exp( out * fast * dt / ZOOM_TIME ) );
			changed();

		}

		hook();
		place();
		drawGrid();
		if ( pending && ( saveTimer -= dt * 1000 ) <= 0 ) {

			pending = false;
			remember( true );

		}

	}

	// The middle moved `across` metres to the screen's right and `up` up it.
	function shift( across, up ) {

		if ( face === 'top' ) {

			view.east += across;
			view.north += up;
			return;

		}

		view.east += across * basis.right[ 0 ] + up * basis.up[ 0 ];
		view.north += across * basis.right[ 1 ] + up * basis.up[ 1 ];
		view.up += across * basis.right[ 2 ] + up * basis.up[ 2 ];

	}

	// The middle of the view, as a point (east, north, up).
	function middle() {

		return { east: view.east, north: view.north, up: face === 'top' ? groundY : view.up };

	}

	// Zoomed by `factor` (under 1 in) about a point of the view, which stays where it is on screen.
	function zoomBy( point, factor ) {

		if ( face === 'top' ) {

			Object.assign( view, zoomAbout( view, point, factor ) );
			return;

		}

		const to = MathUtils.clamp( view.halfHeight * factor, PLAN_ZOOM.min, PLAN_ZOOM.max );
		const applied = to / view.halfHeight;
		view.east = point.east + ( view.east - point.east ) * applied;
		view.north = point.north + ( view.north - point.north ) * applied;
		view.up = point.up + ( view.up - point.up ) * applied;
		view.halfHeight = to;

	}

	// The view moved: remembered for the session a moment later.
	function changed() {

		if ( ! pending ) saveTimer = SAVE_EVERY;
		pending = true;

	}

	// The wheel or a pinch (zoom.js): notches over 0 zoom out, about the ground under the cursor.
	function zoomAt( x, y, notches, bigger ) {

		const step = bigger ? ZOOM.shiftStep : ZOOM.step;
		zoomBy( groundAtScreen( x, y ), ( 1 - step ) ** - notches );
		changed();
		place();

	}

	// The ground point (east, north) under a point on screen, in client pixels; for another way, the
	// point (east, north, up) on the plane through the middle of the view.
	function groundAtScreen( x, y ) {

		const rect = canvas.getBoundingClientRect();
		const ndcX = ( x - rect.left ) / rect.width * 2 - 1;
		const ndcY = - ( y - rect.top ) / rect.height * 2 + 1;
		const aspect = rect.width / ( rect.height || 1 );
		if ( face === 'top' ) return screenToGround( view, aspect, ndcX, ndcY );
		const a = ndcX * view.halfHeight * aspect, b = ndcY * view.halfHeight;
		return {
			east: view.east + a * basis.right[ 0 ] + b * basis.up[ 0 ],
			north: view.north + a * basis.right[ 1 ] + b * basis.up[ 1 ],
			up: view.up + a * basis.right[ 2 ] + b * basis.up[ 2 ],
		};

	}

	// Metres a pixel covers.
	function metresPerPixel() {

		return 2 * view.halfHeight / ( canvas.clientHeight || 1 );

	}

	// --- panning by dragging ----------------------------------------------------------------

	// A left press on empty ground, which the sidebar has no use for (sidebar.js): a pan, which is a
	// click (selecting the drawn outline it's inside of, or letting go of what's selected) if it
	// hardly moves.
	function hook() {

		const sidebar = getSidebar?.();
		if ( ! sidebar || hooked === sidebar ) return;
		hooked = sidebar;
		sidebar.onGroundPress = e => {

			if ( ! on ) return false;
			startPan( e );
			return true;

		};

	}

	function startPan( e ) {

		pan = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, at: { ...view }, button: e.button, moved: false };
		try {

			canvas.setPointerCapture( e.pointerId );

		} catch {

			// A pointer that has already gone: the pan still follows moves over the canvas.

		}

		document.body.classList.add( 'plan-panning' );

	}

	function endPan() {

		if ( ! pan ) return;
		const { pointerId } = pan;
		pan = null;
		document.body.classList.remove( 'plan-panning' );
		try {

			if ( canvas.hasPointerCapture( pointerId ) ) canvas.releasePointerCapture( pointerId );

		} catch {

			// Already let go.

		}

	}

	// The right or middle button pans anywhere on the scene (it looks around in 3D).
	canvas.addEventListener( 'pointerdown', e => {

		if ( ! on || pan || ( e.button !== 1 && e.button !== 2 ) ) return;
		e.preventDefault();
		startPan( e );

	} );
	// Not the browser's scrolling with the middle button.
	canvas.addEventListener( 'mousedown', e => {

		if ( on && e.button === 1 ) e.preventDefault();

	} );
	canvas.addEventListener( 'pointermove', e => {

		if ( ! pan || e.pointerId !== pan.pointerId ) return;
		const dx = e.clientX - pan.x;
		const dy = e.clientY - pan.y;
		if ( ! pan.moved && Math.hypot( dx, dy ) < CLICK_SLOP ) return;
		pan.moved = true;
		// The ground pressed on stays under the pointer.
		const mpp = metresPerPixel();
		Object.assign( view, { east: pan.at.east, north: pan.at.north, up: pan.at.up } );
		shift( - dx * mpp, dy * mpp );
		changed();
		place();

	} );
	const release = e => {

		if ( ! pan || e.pointerId !== pan.pointerId ) return;
		const click = pan.button === 0 && ! pan.moved;
		endPan();
		if ( click && e.type === 'pointerup' ) getSidebar?.()?.clickGround( e.pointerType !== 'mouse' );

	};
	canvas.addEventListener( 'pointerup', release );
	canvas.addEventListener( 'pointercancel', release );
	canvas.addEventListener( 'lostpointercapture', release );

	// O, while not typing or driving.
	window.addEventListener( 'keydown', e => {

		if ( e.code !== 'KeyO' || isTyping( e ) || e.ctrlKey || e.metaKey || e.altKey || e.repeat || driver?.active ) return;
		toggle();

	}, true );

	// --- the grid ---------------------------------------------------------------------------

	// Drawn again only when the view, the canvas or what covers its edges changed. Plan view's lines
	// are east and north; an elevation's are levels (EL with a datum) and metres along it.
	function drawGrid() {

		const ratio = Math.min( window.devicePixelRatio || 1, 2 );
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
		const inset = covered();
		const el = face === 'top' ? null : datum();
		const key = [ face, front, view.east, view.north, view.up, view.halfHeight, width, height, ratio, inset.left, inset.top, el ].join( ',' );
		if ( key === drawn ) return;
		drawn = key;
		if ( grid.width !== Math.round( width * ratio ) || grid.height !== Math.round( height * ratio ) ) {

			grid.width = Math.round( width * ratio );
			grid.height = Math.round( height * ratio );

		}

		const c = context;
		c.setTransform( ratio, 0, 0, ratio, 0, 0 );
		c.clearRect( 0, 0, width, height );
		const aspect = width / ( height || 1 );
		const mpp = metresPerPixel();
		const steps = gridSteps( mpp );
		let lines, toX, toY, labelX, labelY, zeroX, zeroY;
		if ( face === 'top' ) {

			const frame = orthoFrame( { ...view, aspect } );
			lines = gridLines( { east0: frame.left, east1: frame.right, north0: frame.bottom, north1: frame.top }, steps );
			toX = east => ( groundToScreen( view, aspect, east, view.north ).x + 1 ) / 2 * width;
			toY = north => ( 1 - groundToScreen( view, aspect, view.east, north ).y ) / 2 * height;
			labelX = at => gridLabel( at, 'east' );
			labelY = at => gridLabel( at, 'north' );
			zeroX = 0;
			zeroY = 0;

		} else {

			// Along the screen's right and up: where the middle is on each, and what each is labelled by.
			const centre = [ view.east, view.north, view.up ];
			const across = gridAxis( basis.right );
			const upward = gridAxis( basis.up, el );
			const ca = dot( centre, basis.right ), cb = dot( centre, basis.up );
			const halfWidth = view.halfHeight * aspect;
			const range = ( from, to, axis ) => [ axisValue( from, axis ), axisValue( to, axis ) ].sort( ( p, q ) => p - q );
			const [ a0, a1 ] = range( ca - halfWidth, ca + halfWidth, across );
			const [ b0, b1 ] = range( cb - view.halfHeight, cb + view.halfHeight, upward );
			lines = gridLines( { east0: a0, east1: a1, north0: b0, north1: b1 }, steps );
			toX = value => ( ( axisAt( value, across ) - ca ) / halfWidth + 1 ) / 2 * width;
			toY = value => ( 1 - ( axisAt( value, upward ) - cb ) / view.halfHeight ) / 2 * height;
			labelX = at => axisLabel( at, across );
			labelY = at => axisLabel( at, upward );
			// The site point's lines: across, through it; up, at its level (with a datum, the datum's EL).
			zeroX = axisValue( 0, across );
			zeroY = axisValue( 0, upward );

		}

		const isZero = ( at, zero ) => Math.abs( at - zero ) < 1e-9;
		const style = ( at, zero ) => isZero( at, zero ) ? AXIS : null;

		// Minor lines, then major ones, then the two through the site point, each a thin light line
		// on a faint dark one so it shows on pale ground as well as dark.
		for ( const pass of [ 'minor', 'major', 'axis' ] ) {

			c.beginPath();
			for ( const { at, major } of lines.east ) if ( kind( at, major, zeroX ) === pass ) line( c, Math.round( toX( at ) ) + 0.5, 0, Math.round( toX( at ) ) + 0.5, height );
			for ( const { at, major } of lines.north ) if ( kind( at, major, zeroY ) === pass ) line( c, 0, Math.round( toY( at ) ) + 0.5, width, Math.round( toY( at ) ) + 0.5 );
			// A datum's level of the site point needn't be on a grid line: drawn as its own.
			if ( pass === 'axis' && face !== 'top' && ! lines.north.some( l => isZero( l.at, zeroY ) ) ) line( c, 0, Math.round( toY( zeroY ) ) + 0.5, width, Math.round( toY( zeroY ) ) + 0.5 );
			c.lineWidth = pass === 'minor' ? 1 : 3;
			c.strokeStyle = SHADOW;
			if ( pass !== 'minor' ) c.stroke();
			c.lineWidth = 1;
			c.strokeStyle = pass === 'minor' ? MINOR : pass === 'major' ? MAJOR : AXIS;
			c.stroke();

		}

		// The site point: a red cross, as on Claude's view_site pictures.
		const sx = toX( zeroX );
		const sy = toY( zeroY );
		if ( sx > - 10 && sy > - 10 && sx < width + 10 && sy < height + 10 ) {

			c.beginPath();
			line( c, sx - 8, sy, sx + 8, sy );
			line( c, sx, sy - 8, sx, sy + 8 );
			c.lineWidth = 4;
			c.strokeStyle = SHADOW;
			c.stroke();
			c.lineWidth = 2;
			c.strokeStyle = '#ff5b52';
			c.stroke();

		}

		// The major lines' labels: east (or along) along the top, north (or the level) down the left,
		// where nothing covers them (the status, the north arrow, a bar of buttons).
		c.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
		c.textBaseline = 'middle';
		const panels = obstacles();
		gridLabels = [];
		const blocked = ( x, y, w, h ) => panels.some( r => x < r.right && x + w > r.left && y < r.bottom && y + h > r.top );
		for ( const { at, major } of lines.east ) {

			if ( ! major ) continue;
			const words = labelX( at );
			const w = c.measureText( words ).width + 8;
			const x = toX( at ) - w / 2;
			if ( x < inset.left + 4 || x + w > width - 4 ) continue;
			// In an elevation, along the foot where something covers the top.
			if ( ! label( c, words, x, inset.top + 6, w, blocked, style( at, zeroX ) ) && face !== 'top' ) label( c, words, x, height - 26, w, blocked, style( at, zeroX ) );

		}

		for ( const { at, major } of lines.north ) {

			if ( ! major ) continue;
			const words = labelY( at );
			const w = c.measureText( words ).width + 8;
			const y = toY( at ) - 18 - 2;
			if ( y < inset.top + 26 || y + 18 > height - 4 ) continue;
			label( c, words, inset.left + 6, y, w, blocked, style( at, zeroY ) );

		}

		// The scale bar.
		const bar = scaleBar( mpp );
		scale.querySelector( '.bar' ).style.width = `${ Math.round( bar.pixels ) }px`;
		scale.querySelector( '.label' ).textContent = bar.label;

	}

	function datum() {

		const el = getDatum?.();
		return Number.isFinite( el ) ? el : null;

	}

	// The left and top edges of the scene the panels leave clear: the library, open, covers the left.
	function covered() {

		const library = document.getElementById( 'library' );
		const left = library && ! library.hidden ? Math.round( library.getBoundingClientRect().right ) : 0;
		return { left: Math.max( 0, left ), top: 0 };

	}

	// What labels mustn't go under, worked out once a redraw: the status (top left), the north arrow
	// and the scale bar, and whatever else shown over the scene takes the pointer (the bar of views,
	// the buttons, the panels, the toolbars, the view cube), as the page's own children: their boxes,
	// not a hit test for every label, which would lay the page out dozens of times a frame while
	// panning.
	function obstacles() {

		const own = [ 'status', 'plan-north', 'plan-scale' ].map( id => document.getElementById( id ) ).filter( el => el && ! el.hidden );
		const over = [ ...document.body.children ].filter( el => {

			if ( el === grid || el.contains( canvas ) || own.includes( el ) || el.hidden ) return false;
			const style = getComputedStyle( el );
			return style.display !== 'none' && style.visibility !== 'hidden' && style.pointerEvents !== 'none';

		} );
		return [ ...own, ...over ].map( el => el.getBoundingClientRect() ).filter( r => r.width > 0 && r.height > 0 );

	}

	const api = {

		// Plan view (looking down) is on.
		get on() {

			return on && face === 'top';

		},
		// Any of its ways is on: plan view, an elevation or the bottom.
		get ortho() {

			return on;

		},
		// An elevation (a side, looking level) is on.
		get elevation() {

			return on && face !== 'top' && face !== 'bottom';

		},
		// Which way it looks (a FACES name), and the heading its front looks along.
		get face() {

			return on ? face : null;

		},
		get front() {

			return front;

		},
		// How far (m) either side of an elevation's plane is drawn, or null for everything.
		get section() {

			return section;

		},
		// The view: { east, north, up, halfHeight } (a copy).
		get view() {

			return { ...view };

		},
		// The view's axes: { forward, up, right }, each [ east, north, up ].
		get basis() {

			return basis;

		},
		// The grid's labels as last drawn (for tests): E+20, +2.5, EL 102.5...
		get gridLabels() {

			return [ ...gridLabels ];

		},
		// The 3D view it goes back to: { position, yaw, pitch, mode }, or null.
		get saved() {

			return saved ? { position: saved.position.clone(), yaw: saved.yaw, pitch: saved.pitch, mode: saved.mode } : null;

		},
		// What the status says it is: PLAN VIEW, FRONT ELEVATION · looking north...
		describe() {

			if ( ! on ) return null;
			if ( face === 'top' ) return 'PLAN VIEW · O for 3D';
			if ( face === 'bottom' ) return 'BOTTOM VIEW · looking up · 0 for 3D';
			return `${ FACE_NAMES[ face ].toUpperCase() } ELEVATION · looking ${ headingWords( lookHeading( face, front ) ) } · 0 for 3D`;

		},
		enter,
		exit,
		toggle,
		setFace,
		turn,
		// The section either side of an elevation's plane (m, or null for all of it).
		setSection( depth ) {

			section = depth === null ? null : MathUtils.clamp( depth, SECTION.least, SECTION.most );
			if ( on ) place();
			drawn = '';
			remember( on );
			for ( const fn of listeners ) fn( api );

		},
		zoomAt,
		update,
		metresPerPixel,
		// The point on the view's middle plane under a point on screen (client px).
		pointAt: ( x, y ) => {

			const p = groundAtScreen( x, y );
			return { east: p.east, north: p.north, up: p.up ?? groundY };

		},
		onChange( fn ) {

			listeners.push( fn );

		},
		// Back into plan view (or the elevation) if it was on in this session, where it looked (once
		// the editor's up).
		restore() {

			let was = null;
			try {

				was = sessionStorage.getItem( STORAGE_KEY ) === '1';

			} catch {

				was = false;

			}

			if ( ! was ) return;
			const at = remembered();
			if ( at && FACES.includes( at.face ) && at.face !== 'top' ) {

				const { face: next, front: heading, section: depth, ...rest } = at;
				setFace( next, { front: Number.isFinite( heading ) ? heading : 0, at: { ...rest, up: Number.isFinite( rest.up ) ? rest.up : 0 }, section: Number.isFinite( depth ) ? depth : null } );

			} else enter( at );

		},

	};
	return api;

}

function kind( at, major, zero = 0 ) {

	return Math.abs( at - zero ) < 1e-9 ? 'axis' : major ? 'major' : 'minor';

}

function line( c, x0, y0, x1, y1 ) {

	c.moveTo( x0, y0 );
	c.lineTo( x1, y1 );

}

// A grid label on a dark pill, unless something covers where it would go.
// The grid's labels last drawn (for tests).
let gridLabels = [];

function label( c, words, x, y, w, blocked, colour ) {

	const h = 18;
	if ( blocked( x, y, w, h ) ) return false;
	c.fillStyle = 'rgba( 16, 22, 28, 0.72 )';
	c.beginPath();
	c.roundRect( x, y, w, h, 4 );
	c.fill();
	c.fillStyle = colour ?? '#fff';
	c.fillText( words, x + 4, y + h / 2 + 0.5 );
	gridLabels.push( words );
	return true;

}

function round( value ) {

	return Math.round( value * 1000 ) / 1000;

}
