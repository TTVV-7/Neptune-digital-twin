import './plan-view.css';
import { MathUtils, Raycaster, Vector2, Vector3 } from 'three';
import { ZOOM } from './config.js';
import { enuToLocal, localToEnu } from './geo.js';
import { PLAN_ZOOM, gridLabel, gridLines, gridSteps, groundToScreen, orthoFrame, scaleBar, screenToGround, zoomAbout } from './plan-grid.js';
import { blocks, isTyping } from './walk.js';
import { setFromView } from './view-ray.js';

// Plan view (O, or the Plan button): looking straight down, north up, as AutoCAD's PLAN command
// shows a drawing, with a metre grid over it, a scale bar and a north arrow. The camera is still
// the one PerspectiveCamera every module holds: its projection is made orthographic, and
// camera.userData.plan says so, which turns every ray from the screen (view-ray.js) straight
// down, so selecting, moving, the handles and the drawing tools work as they do in 3D. Dragging
// the ground pans (or the right or middle button anywhere), the wheel zooms about the cursor, and
// W A S D or the arrows pan, Q and E zoom. O again puts the camera back exactly where it was.
// Whether it's on, and where it looks, are remembered for the session.

const STORAGE_KEY = 'twin.planView';
const AT_KEY = 'twin.planView.at';
// The camera stands this far (m) above the height that shows the view's ground as a perspective
// view would, for the 3D tiles' detail (their screen-space error is worked out as for a
// perspective camera at that distance), and above a tall tower crane's top (90 m under the hook):
// tool default.
const ABOVE = 150;
// And it sees this far (m) below the ground under the middle, for deep pits and low ground.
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
// Grid line colours: minor, major and the lines through the site point.
const MINOR = 'rgba( 255, 255, 255, 0.16 )';
const MAJOR = 'rgba( 255, 255, 255, 0.38 )';
const AXIS = 'rgba( 255, 214, 10, 0.75 )';
const SHADOW = 'rgba( 0, 0, 0, 0.22 )';

const _ndc = new Vector2();
const _from = new Vector3();
const DOWN = new Vector3( 0, - 1, 0 );

// scene, camera, canvas, controls (walk.js), driver: the editor's. getGround: what counts as the
// ground (the camera stands above it). getSidebar: the library sidebar, once loaded (a press on
// empty ground pans). toast: says why plan view left by itself.
export function setUpPlanView( { scene, camera, canvas, controls, driver, getGround, getSidebar, toast } ) {

	const raycaster = new Raycaster();
	raycaster.firstHitOnly = true;

	// The grid, drawn on a canvas over the scene's, under the handles.
	const grid = document.createElement( 'canvas' );
	grid.id = 'plan-grid';
	grid.hidden = true;
	grid.setAttribute( 'aria-hidden', 'true' );
	const context = grid.getContext( '2d' );

	// The scale bar (bottom left) and the north arrow (top right).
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
	// What's put back on the way out: the camera, the walk controller's view and mode, the fog and
	// the camera's own projection.
	let saved = null;
	// The view: the ground point in the middle of the screen, metres east and north of the site
	// point, and half the screen's height in metres.
	const view = { east: 0, north: 0, halfHeight: 50 };
	// The height of the ground under the middle, and where it was looked for.
	let groundY = 0;
	let groundAt = null;
	// What the grid was last drawn for, to draw it again only when that changes.
	let drawn = '';
	// A pan by dragging: { pointerId, x, y, east, north, button, moved }.
	let pan = null;
	// Whether the view has moved since it was last remembered, and how long (ms) until it is.
	let pending = false;
	let saveTimer = 0;
	// The sidebar given the press on empty ground (hook()).
	let hooked = null;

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
			if ( value ) sessionStorage.setItem( AT_KEY, JSON.stringify( { east: round( view.east ), north: round( view.north ), halfHeight: round( view.halfHeight ) } ) );

		} catch {

			// Private windows can refuse: plan view still works, it's just not remembered.

		}

	}

	// Into plan view: centred on the ground under the middle of the screen, zoomed to show about
	// what the 3D view did there (or at a view given, e.g. the one remembered).
	function enter( at = null ) {

		if ( on || driver?.active || ! controls.enabled ) return;
		saved = {
			position: camera.position.clone(),
			yaw: controls.yaw,
			pitch: controls.pitch,
			mode: controls.mode,
			fog: scene.fog,
			projection: Object.hasOwn( camera, 'updateProjectionMatrix' ) ? camera.updateProjectionMatrix : null,
		};
		Object.assign( view, at ?? lookingAt() );
		view.halfHeight = MathUtils.clamp( view.halfHeight, PLAN_ZOOM.min, PLAN_ZOOM.max );
		on = true;
		camera.userData.plan = { halfHeight: view.halfHeight };
		// Kept orthographic by whoever asks for the projection again (main.js on a resize).
		camera.updateProjectionMatrix = planProjection;
		scene.fog = null;
		document.exitPointerLock?.();
		controls.keys.clear();
		controls.settle();
		controls.plan = api;
		hook();
		grid.hidden = scale.hidden = north.hidden = false;
		document.body.classList.add( 'plan-view' );
		button.setAttribute( 'aria-pressed', 'true' );
		groundAt = null;
		drawn = '';
		place();
		remember( true );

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
		document.body.classList.remove( 'plan-view', 'plan-panning' );
		button.setAttribute( 'aria-pressed', 'false' );
		pending = false;
		remember( false );
		if ( reason ) toast?.( reason );

	}

	function toggle() {

		if ( on ) exit();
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
		const distance = hit ? hit.distance : Math.abs( camera.position.y - groundUnder( camera.position.x, camera.position.z ) );
		const halfHeight = MathUtils.clamp( distance * Math.tan( camera.fov * MathUtils.DEG2RAD / 2 ), ENTER_ZOOM.min, ENTER_ZOOM.max );
		return { east: round( east ), north: round( north ), halfHeight: round( halfHeight ) };

	}

	// The ground's height under a point of the scene (x, z), or 0 over nothing.
	function groundUnder( x, z ) {

		raycaster.set( _from.set( x, 20000, z ), DOWN );
		raycaster.far = Infinity;
		return raycaster.intersectObjects( getGround(), true ).find( blocks )?.point.y ?? 0;

	}

	// The camera's height over the ground under the middle.
	function standing() {

		return view.halfHeight / Math.tan( camera.fov * MathUtils.DEG2RAD / 2 ) + ABOVE;

	}

	// The orthographic projection of the view, in place of the camera's perspective one.
	function planProjection() {

		const halfHeight = view.halfHeight;
		const halfWidth = halfHeight * camera.aspect;
		camera.projectionMatrix.makeOrthographic( - halfWidth, halfWidth, halfHeight, - halfHeight, 1, standing() + BELOW );
		camera.projectionMatrixInverse.copy( camera.projectionMatrix ).invert();

	}

	// The camera over the middle of the view, looking straight down with north up the screen.
	function place() {

		const key = `${ view.east },${ view.north }`;
		if ( groundAt !== key ) {

			groundAt = key;
			const middle = enuToLocal( view.east, view.north, 0, _from );
			groundY = groundUnder( middle.x, middle.z );

		}

		camera.userData.plan.halfHeight = view.halfHeight;
		enuToLocal( view.east, view.north, groundY + standing(), camera.position );
		// Turned half round (facing north), then pitched straight down: up the screen is +z, north,
		// and east (-x) is to the right.
		camera.rotation.set( - Math.PI / 2, Math.PI, 0, 'YXZ' );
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
			view.east += right / length * step;
			view.north += up / length * step;
			changed();

		}

		if ( out ) {

			Object.assign( view, zoomAbout( view, view, Math.exp( out * fast * dt / ZOOM_TIME ) ) );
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

	// The view moved: remembered for the session a moment later.
	function changed() {

		if ( ! pending ) saveTimer = SAVE_EVERY;
		pending = true;

	}

	// The wheel or a pinch (zoom.js): notches over 0 zoom out, about the ground under the cursor.
	function zoomAt( x, y, notches, bigger ) {

		const step = bigger ? ZOOM.shiftStep : ZOOM.step;
		const ground = groundAtScreen( x, y );
		Object.assign( view, zoomAbout( view, ground, ( 1 - step ) ** - notches ) );
		changed();
		place();

	}

	// The ground point (east, north) under a point on screen, in client pixels.
	function groundAtScreen( x, y ) {

		const rect = canvas.getBoundingClientRect();
		return screenToGround( view, rect.width / ( rect.height || 1 ), ( x - rect.left ) / rect.width * 2 - 1, - ( y - rect.top ) / rect.height * 2 + 1 );

	}

	// Metres a pixel covers.
	function metresPerPixel() {

		return 2 * view.halfHeight / ( canvas.clientHeight || 1 );

	}

	// --- panning by dragging ----------------------------------------------------------------

	// A left press on empty ground, which the sidebar has no use for (sidebar.js): a pan, which is a
	// click (letting go of what's selected) if it hardly moves.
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

		pan = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, east: view.east, north: view.north, button: e.button, moved: false };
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
		view.east = pan.east - dx * mpp;
		view.north = pan.north + dy * mpp;
		changed();
		place();

	} );
	const release = e => {

		if ( ! pan || e.pointerId !== pan.pointerId ) return;
		const click = pan.button === 0 && ! pan.moved;
		endPan();
		if ( click && e.type === 'pointerup' ) getSidebar?.()?.deselect();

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

	// Drawn again only when the view, the canvas or what covers its edges changed.
	function drawGrid() {

		const ratio = Math.min( window.devicePixelRatio || 1, 2 );
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
		const inset = covered();
		const key = [ view.east, view.north, view.halfHeight, width, height, ratio, inset.left, inset.top ].join( ',' );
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
		const frame = orthoFrame( { ...view, aspect } );
		const lines = gridLines( { east0: frame.left, east1: frame.right, north0: frame.bottom, north1: frame.top }, steps );
		const toX = east => ( groundToScreen( view, aspect, east, view.north ).x + 1 ) / 2 * width;
		const toY = north => ( 1 - groundToScreen( view, aspect, view.east, north ).y ) / 2 * height;
		const style = at => at === 0 ? AXIS : null;

		// Minor lines, then major ones, then the two through the site point, each a thin light line
		// on a faint dark one so it shows on pale ground as well as dark.
		for ( const pass of [ 'minor', 'major', 'axis' ] ) {

			c.beginPath();
			for ( const { at, major } of lines.east ) if ( kind( at, major ) === pass ) line( c, Math.round( toX( at ) ) + 0.5, 0, Math.round( toX( at ) ) + 0.5, height );
			for ( const { at, major } of lines.north ) if ( kind( at, major ) === pass ) line( c, 0, Math.round( toY( at ) ) + 0.5, width, Math.round( toY( at ) ) + 0.5 );
			c.lineWidth = pass === 'minor' ? 1 : 3;
			c.strokeStyle = SHADOW;
			if ( pass !== 'minor' ) c.stroke();
			c.lineWidth = 1;
			c.strokeStyle = pass === 'minor' ? MINOR : pass === 'major' ? MAJOR : AXIS;
			c.stroke();

		}

		// The site point: a red cross, as on Claude's view_site pictures.
		const sx = toX( 0 );
		const sy = toY( 0 );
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

		// The major lines' labels: east along the top, north down the left, where nothing covers them
		// (the status, the north arrow, a bar of buttons).
		c.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
		c.textBaseline = 'middle';
		const panels = obstacles();
		const blocked = ( x, y, w, h ) => panels.some( r => x < r.right && x + w > r.left && y < r.bottom && y + h > r.top );
		for ( const { at, major } of lines.east ) {

			if ( ! major ) continue;
			const words = gridLabel( at, 'east' );
			const w = c.measureText( words ).width + 8;
			const x = toX( at ) - w / 2;
			if ( x < inset.left + 4 || x + w > width - 4 ) continue;
			label( c, words, x, inset.top + 6, w, blocked, style( at ) );

		}

		for ( const { at, major } of lines.north ) {

			if ( ! major ) continue;
			const words = gridLabel( at, 'north' );
			const w = c.measureText( words ).width + 8;
			const y = toY( at ) - 18 - 2;
			if ( y < inset.top + 26 || y + 18 > height - 4 ) continue;
			label( c, words, inset.left + 6, y, w, blocked, style( at ) );

		}

		// The scale bar.
		const bar = scaleBar( mpp );
		scale.querySelector( '.bar' ).style.width = `${ Math.round( bar.pixels ) }px`;
		scale.querySelector( '.label' ).textContent = bar.label;

	}

	// The left and top edges of the scene the panels leave clear: the library, open, covers the left.
	function covered() {

		const library = document.getElementById( 'library' );
		const left = library && ! library.hidden ? Math.round( library.getBoundingClientRect().right ) : 0;
		return { left: Math.max( 0, left ), top: 0 };

	}

	// What labels mustn't go under, worked out once a redraw: the status (top left), the north arrow
	// and the scale bar, and whatever else shown over the scene takes the pointer (the bar of views,
	// the buttons, the panels, the toolbars), as the page's own children: their boxes, not a hit
	// test for every label, which would lay the page out dozens of times a frame while panning.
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

		get on() {

			return on;

		},
		// The view: { east, north, halfHeight } (a copy).
		get view() {

			return { ...view };

		},
		enter,
		exit,
		toggle,
		zoomAt,
		update,
		metresPerPixel,
		// Back into plan view if it was on in this session, where it looked (once the editor's up).
		restore() {

			let was = null;
			try {

				was = sessionStorage.getItem( STORAGE_KEY ) === '1';

			} catch {

				was = false;

			}

			if ( was ) enter( remembered() );

		},

	};
	return api;

}

function kind( at, major ) {

	return at === 0 ? 'axis' : major ? 'major' : 'minor';

}

function line( c, x0, y0, x1, y1 ) {

	c.moveTo( x0, y0 );
	c.lineTo( x1, y1 );

}

// A grid label on a dark pill, unless something covers where it would go.
function label( c, words, x, y, w, blocked, colour ) {

	const h = 18;
	if ( blocked( x, y, w, h ) ) return;
	c.fillStyle = 'rgba( 16, 22, 28, 0.72 )';
	c.beginPath();
	c.roundRect( x, y, w, h, 4 );
	c.fill();
	c.fillStyle = colour ?? '#fff';
	c.fillText( words, x + 4, y + h / 2 + 0.5 );

}

function round( value ) {

	return Math.round( value * 1000 ) / 1000;

}
