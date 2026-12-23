import './view-cube.css';
import { Box3, MathUtils, Raycaster, Vector2, Vector3 } from 'three';
import { enuToLocal, localToEnu } from './geo.js';
import { CUBE_FACES, FACES, FACE_KEYS, FACE_NAMES, cellAction, cubeToSite, dot, fromView, lookFrom, nearestFace, nextSide, siteToCube, viewBasis, viewRect } from './view-cube-design.js';
import { isTyping } from './walk.js';
import { setFromView } from './view-ray.js';

// The view cube (top right), as AutoCAD's ViewCube: a cube that turns with the view, its faces
// named TOP, FRONT, RIGHT, BACK, LEFT and BOTTOM, on a compass ring with N in yellow (and a yellow N
// on TOP's north edge), so north is never in doubt.
// - A click on a face looks square at it, orthographic: TOP is plan view (O), the sides are
//   elevations, BOTTOM looks up from under the ground (plan-view.js does all of them). A click on
//   an edge or a corner is a 3D view from that way, at what was in the middle of the view.
// - Dragging the cube orbits round the middle of the view (or what's selected), in 3D.
// - Home (the house, or 0) goes back to the 3D view you came from before the cube moved it.
// - In an elevation the arrows either side turn to the next side round ([ and ]).
// - The keys: 1 Front, 2 Right, 3 Back, 4 Left, 5 Top, 6 Bottom, 0 home (Digit or Numpad).
// Which way is FRONT (view-cube-design.js): by default the site's, looking north at its south
// elevation, as a drawing set names them; Item turns the cube square to what's selected, FRONT
// looking at its front face. With one item selected, an elevation fits round it and is cut to a
// section through it (the camera's near and far planes): the ground and what's in front of it don't
// hide it. The section's depth is the menu under the cube while an elevation is on.
//
// The cube is CSS 3D (each face a 3 by 3 of buttons: the middle the face, the rest its edges and
// corners), so it's crisp, and a click lands on the cell the browser draws there.

// Which way is the front, remembered in this browser: 'item' or 'site' (the default).
const FRAME_KEY = 'twin.viewCube.front';
// The cube's side and its compass ring's radius (px).
const SIZE = 50;
const RING = 52;
// Dragging the cube turns the view this many degrees a pixel; a press that moves less than this
// (px) is a click.
// The panels and bars the cube keeps clear of (placeClear).
const CLEAR_OF = '#views, #layers, #legend, #status, .site-picker .site-bar:has( .map-choice ), #library, .lil-gui.lil-root, .edit-bar';
// The buttons along the foot of the screen, which an elevation fitted round something keeps above.
const FOOT_BUTTONS = '#plan-toggle, #below-toggle, #print-toggle, #snap-tools';
const ORBIT_PER_PX = 0.45;
const CLICK_SLOP = 4;
// A 3D view from an edge or a corner, or an orbit, stands this far (m) from what it looks at, at
// the least and the most, when it doesn't come from an orthographic view (tool defaults).
const DISTANCE = { least: 6, most: 3000, sky: 60 };
// An elevation fitted round what's selected: this much of the view's height left round it, and the
// section this far (m) past its front and back (tool defaults).
const FIT = 1.35;
const SECTION_MARGIN = 0.5;
// The sections in the menu (m either side of the plane), and with nothing selected, the default.
const SECTIONS = [ 0.5, 1, 2, 5, 10, 20, 50 ];
const SECTION_DEFAULT = 10;
// How often (s) its place is looked at again, clear of the bar of views and the panels on the right.
const PLACE_EVERY = 0.5;

const _ndc = new Vector2();
const _v = new Vector3();
const _box = new Box3();
const _forward = new Vector3();
const _up = new Vector3();
const _right = new Vector3();

// camera, canvas, controls (walk.js), planView (plan-view.js), models, getSidebar, getGround,
// driver: the editor's; toast; ground: a blank site's north arrow (blank-ground.js), whose words on
// the ground ("Flat") go under the cube in its place.
export function setUpViewCube( { camera, canvas, controls, planView, models, getSidebar, getGround, driver = null, toast = () => {}, ground = null } ) {

	const raycaster = new Raycaster();
	raycaster.firstHitOnly = true;
	let frameChoice = read( FRAME_KEY ) === 'item' ? 'item' : 'site';
	// The 3D view to go home to, kept when the cube first moves the view from it.
	let home = null;

	// --- the cube ---------------------------------------------------------------------------

	const root = document.createElement( 'div' );
	root.id = 'view-cube';
	root.setAttribute( 'role', 'group' );
	root.setAttribute( 'aria-label', 'View cube: a face looks square at it, an edge or corner in 3D from there; drag to orbit' );
	root.innerHTML = `
		<div class="cube-top">
			<button type="button" class="cube-home" title="Home: back to the 3D view you came from (0)" aria-label="Home view"><svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M2 8 L8 2.5 L14 8 M4 6.5 V13.5 H12 V6.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button>
			<button type="button" class="cube-more" title="Which way is the front, and the section" aria-label="View cube settings" aria-expanded="false" aria-haspopup="true">⚙</button>
		</div>
		<div class="cube-stage">
			<button type="button" class="cube-turn left" title="Turn to the next side on the left ([)" aria-label="Turn left">◀</button>
			<div class="cube-view"><div class="cube"></div></div>
			<button type="button" class="cube-turn right" title="Turn to the next side on the right (])" aria-label="Turn right">▶</button>
		</div>
		<div class="cube-menu" hidden>
		<div class="cube-front" role="radiogroup" aria-label="Which way is the front">
			<span>Front</span>
			<button type="button" role="radio" data-frame="site" title="FRONT looks north, at the site's south elevation">Site</button>
			<button type="button" role="radio" data-frame="item" title="FRONT looks at the front of what's selected (one item)">Item</button>
		</div>
		<label class="cube-section" title="How far either side of the elevation's plane is shown: what's in front and behind is cut away">Section
			<select aria-label="Section depth">
				<option value="fit">round the selection</option>
				${ SECTIONS.map( d => `<option value="${ d }">± ${ d } m</option>` ).join( '' ) }
				<option value="all">all of it</option>
			</select>
		</label>
		</div>`;
	const cube = root.querySelector( '.cube' );
	const view = root.querySelector( '.cube-view' );
	const select = root.querySelector( '.cube-section select' );
	const homeButton = root.querySelector( '.cube-home' );
	// The settings (which way is the front, the section) folded into ⚙, beside the cube when open.
	const moreButton = root.querySelector( '.cube-more' );
	const menu = root.querySelector( '.cube-menu' );
	const showMenu = open => {

		menu.hidden = ! open;
		moreButton.setAttribute( 'aria-expanded', String( open ) );

	};
	moreButton.addEventListener( 'click', () => {

		showMenu( menu.hidden );
		moreButton.blur();

	} );
	// A press anywhere else, or Esc, folds it away.
	window.addEventListener( 'pointerdown', e => {

		if ( ! menu.hidden && ! menu.contains( e.target ) && ! moreButton.contains( e.target ) ) showMenu( false );

	}, true );
	window.addEventListener( 'keydown', e => {

		if ( e.code === 'Escape' && ! menu.hidden ) showMenu( false );

	} );

	// The faces, each a 3 by 3 of cells, placed round the middle in the cube's own terms (x right of
	// the front, y to the back, z up).
	const faces = {};
	for ( const name of FACES ) {

		const { normal: n, across: u, down: v } = CUBE_FACES[ name ];
		const face = document.createElement( 'div' );
		face.className = `cube-face ${ name }`;
		face.dataset.face = name;
		const h = SIZE / 2;
		face.style.transform = `matrix3d( ${ [ ...u, 0, ...v, 0, ...n, 0, n[ 0 ] * h, n[ 1 ] * h, n[ 2 ] * h, 1 ].join( ', ' ) } )`;
		for ( const row of [ - 1, 0, 1 ] ) for ( const column of [ - 1, 0, 1 ] ) {

			const cell = document.createElement( 'button' );
			cell.type = 'button';
			cell.tabIndex = - 1;
			cell.className = column === 0 && row === 0 ? 'cell middle' : column === 0 || row === 0 ? 'cell edge' : 'cell corner';
			cell.dataset.face = name;
			cell.dataset.column = String( column );
			cell.dataset.row = String( row );
			if ( column === 0 && row === 0 ) {

				cell.textContent = name.toUpperCase();
				cell.title = `${ FACE_NAMES[ name ] }${ name === 'top' ? ': plan view' : name === 'bottom' ? ': looking up' : ' elevation' } (${ Object.keys( FACE_KEYS ).find( k => FACE_KEYS[ k ] === name ) })`;
				cell.setAttribute( 'aria-label', cell.title );

			} else cell.setAttribute( 'aria-label', `3D view from the ${ column === 0 || row === 0 ? 'edge' : 'corner' }` );
			face.append( cell );

		}

		cube.append( face );
		faces[ name ] = face;

	}

	// TOP's N, on its north edge.
	const mark = document.createElement( 'span' );
	mark.className = 'cube-north';
	mark.textContent = 'N';
	mark.setAttribute( 'aria-hidden', 'true' );
	faces.top.append( mark );

	// The compass ring round the foot of the cube, by the compass whichever way the front is.
	const ring = document.createElement( 'div' );
	ring.className = 'cube-ring';
	ring.setAttribute( 'aria-hidden', 'true' );
	ring.innerHTML = '<span class="n">N</span><span class="e">E</span><span class="s">S</span><span class="w">W</span>';
	cube.prepend( ring );

	if ( ground ) {

		// A blank site's words on its ground ("Flat", "Falls 2 % to the east") under the cube.
		ground.classList.add( 'under-cube' );
		root.append( ground );

	}

	document.body.append( root );

	// --- which way the front is ------------------------------------------------------------

	// The one item selected, if any.
	function selectedOne() {

		const sidebar = getSidebar?.();
		const one = sidebar?.getSelected?.();
		return one && ! one.placing ? one : null;

	}

	// What's selected (one or several), not being placed.
	function selection() {

		const sidebar = getSidebar?.();
		return ( sidebar?.getSelection?.() ?? [] ).filter( e => ! e.placing && models.entries.includes( e ) );

	}

	// The heading FRONT looks along: the orthographic view's own while one is on; else 0 (the site),
	// or, set to Item with one thing selected, square at its front (its heading turned half round).
	function frontHeading() {

		if ( planView.ortho ) return planView.front;
		const one = frameChoice === 'item' ? selectedOne() : null;
		return one ? ( ( one.state.heading + 180 ) % 360 ) : 0;

	}

	for ( const button of root.querySelectorAll( '.cube-front button' ) ) button.addEventListener( 'click', () => {

		frameChoice = button.dataset.frame;
		write( FRAME_KEY, frameChoice );
		if ( frameChoice === 'item' && ! selectedOne() ) toast( 'Front: Item turns the cube square to what\'s selected: select one item' );
		button.blur();
		// An elevation on now turns to the new front.
		if ( planView.ortho && planView.face !== 'top' ) goFace( planView.face );
		refresh();

	} );

	// --- going places -------------------------------------------------------------------------

	// Keep the 3D view to come home to, the first time the cube moves the view away from it.
	function keepHome() {

		if ( home ) return;
		const saved = planView.ortho ? planView.saved : null;
		home = saved ?? { position: camera.position.clone(), yaw: controls.yaw, pitch: controls.pitch, mode: controls.mode };

	}

	function goHome() {

		if ( driver?.active ) return;
		if ( planView.ortho ) planView.exit();
		if ( home ) {

			const { position, yaw, pitch, mode } = home;
			if ( controls.mode !== mode ) controls.setMode( mode );
			camera.position.copy( position );
			controls.yaw = yaw;
			controls.pitch = pitch;
			controls.keys.clear();
			controls.settle();
			controls.applyRotation();
			camera.updateMatrixWorld();

		}

		home = null;
		refresh();

	}

	// A face square on: plan view for the top, else an elevation or the bottom, fitted round what's
	// selected and cut to a section through it.
	function goFace( face ) {

		if ( driver?.active || ! controls.enabled ) return;
		keepHome();
		if ( face === 'top' ) {

			if ( ! planView.on ) planView.enter();
			refresh();
			return;

		}

		const front = frontHeadingFor();
		const fit = fitRound( selection(), face, front );
		const chosen = select.value;
		let section;
		if ( fit && ( chosen === 'fit' || ! planView.ortho || planView.face === 'top' ) ) {

			section = fit.section;
			select.value = 'fit';

		} else if ( chosen === 'all' ) section = null;
		else if ( chosen === 'fit' ) section = SECTION_DEFAULT;
		else section = Number( chosen );
		if ( ! fit && chosen === 'fit' ) select.value = String( SECTION_DEFAULT );
		planView.setFace( face, { front, at: fit?.at ?? null, section } );
		refresh();

	}

	// The front for a face about to be looked at: an elevation on keeps its own, unless the frame has
	// just been changed (the cube's buttons).
	function frontHeadingFor() {

		const one = frameChoice === 'item' ? selectedOne() : null;
		return one ? ( ( one.state.heading + 180 ) % 360 ) : 0;

	}

	// The view and the section that fit round some placed items, looking `face` way: { at, section }
	// or null with none.
	function fitRound( entries, face, front ) {

		if ( ! entries.length ) return null;
		const basis = viewBasis( face, front );
		const corners = [];
		for ( const entry of entries ) {

			_box.setFromObject( entry.pivot );
			if ( _box.isEmpty() ) continue;
			for ( const x of [ _box.min.x, _box.max.x ] ) for ( const y of [ _box.min.y, _box.max.y ] ) for ( const z of [ _box.min.z, _box.max.z ] ) {

				const p = localToEnu( _v.set( x, y, z ) );
				corners.push( [ p.east, p.north, p.up ] );

			}

		}

		const rect = viewRect( corners, basis );
		if ( ! rect ) return null;
		// Fitted into the part of the screen nothing covers, the middle of what's selected in the middle
		// of it: the view's own middle moved by as much as that part's is off the screen's.
		const width = canvas.clientWidth || 1, height = canvas.clientHeight || 1;
		const clear = clearArea();
		const perPixel = Math.max( FIT * ( rect.b1 - rect.b0 ) / clear.height, FIT * ( rect.a1 - rect.a0 ) / clear.width, 4 / height );
		const halfHeight = perPixel * height / 2;
		const across = ( clear.x + clear.width / 2 - width / 2 ) * perPixel;
		const downward = ( clear.y + clear.height / 2 - height / 2 ) * perPixel;
		const [ east, north, up ] = fromView( basis, [ ( rect.a0 + rect.a1 ) / 2 - across, ( rect.b0 + rect.b1 ) / 2 + downward, rect.depth ] );
		return { at: { east, north, up, halfHeight }, section: Math.round( ( ( rect.far - rect.near ) / 2 + SECTION_MARGIN ) * 1000 ) / 1000 };

	}

	// The part of the canvas no panel covers ({ x, y, width, height }, px from its top left): in from
	// the library and anything else down the left, the panels and the cube on the right, the bars
	// along the top and the buttons along the foot. The whole canvas if that leaves too little.
	function clearArea() {

		const box = canvas.getBoundingClientRect();
		const W = box.width || 1, H = box.height || 1;
		let left = 0, right = 0, top = 0, bottom = 0;
		for ( const el of document.querySelectorAll( `${ CLEAR_OF }, #view-cube, .measure-card, ${ FOOT_BUTTONS }` ) ) {

			if ( el.hidden ) continue;
			const r = el.getBoundingClientRect();
			if ( r.width <= 0 || r.height <= 0 || r.right <= box.left || r.left >= box.right || r.bottom <= box.top || r.top >= box.bottom ) continue;
			const x0 = r.left - box.left, x1 = r.right - box.left, y0 = r.top - box.top, y1 = r.bottom - box.top;
			const middle = ( x0 + x1 ) / 2;
			if ( middle > W * 0.6 ) right = Math.max( right, W - x0 );
			else if ( y1 - y0 > H * 0.5 ) left = Math.max( left, x1 );
			else if ( y1 < H * 0.3 ) top = Math.max( top, y1 );
			else if ( y0 > H * 0.7 ) bottom = Math.max( bottom, H - y0 );

		}

		const clear = { x: left, y: top, width: W - left - right, height: H - top - bottom };
		return clear.width >= 160 && clear.height >= 120 ? clear : { x: 0, y: 0, width: W, height: H };

	}

	// What a 3D view from the cube looks at, and from how far: the middle of an orthographic view; or
	// what's selected; or what's under the middle of the screen. { target: Vector3 (scene), distance }.
	function focus() {

		if ( planView.ortho ) {

			const v = planView.view;
			const up = planView.face === 'top' ? planView.pointAt( canvas.getBoundingClientRect().left + canvas.clientWidth / 2, canvas.getBoundingClientRect().top + canvas.clientHeight / 2 ).up : v.up;
			return { target: enuToLocal( v.east, v.north, up, new Vector3() ), distance: v.halfHeight / Math.tan( camera.fov * MathUtils.DEG2RAD / 2 ) };

		}

		const picked = selection();
		if ( picked.length ) {

			_box.makeEmpty();
			for ( const entry of picked ) _box.expandByObject( entry.pivot );
			if ( ! _box.isEmpty() ) {

				const target = _box.getCenter( new Vector3() );
				return { target, distance: MathUtils.clamp( camera.position.distanceTo( target ), DISTANCE.least, DISTANCE.most ) };

			}

		}

		_ndc.set( 0, 0 );
		setFromView( raycaster, _ndc, camera );
		const hit = raycaster.intersectObjects( [ ...getGround(), models.group ], true ).find( h => h.object.isMesh && shown( h.object ) );
		if ( hit ) return { target: hit.point.clone(), distance: MathUtils.clamp( hit.distance, DISTANCE.least, DISTANCE.most ) };
		camera.getWorldDirection( _forward );
		return { target: camera.position.clone().addScaledVector( _forward, DISTANCE.sky ), distance: DISTANCE.sky };

	}

	// A 3D view looking at `target` (scene) from `distance` metres along `from` ([ east, north, up ]).
	function lookAt( target, distance, from ) {

		const length = Math.hypot( ...from ) || 1;
		const dir = from.map( v => v / length );
		const { heading, pitch } = lookFrom( dir );
		const position = target.clone().add( enuToLocal( dir[ 0 ] * distance, dir[ 1 ] * distance, dir[ 2 ] * distance, _v ) );
		if ( controls.mode === 'walk' ) controls.setMode( 'fly' );
		controls.setPose( position, heading, MathUtils.clamp( pitch, - 89, 89 ) );
		camera.updateMatrixWorld();

	}

	// An edge or a corner: a 3D view from that way (`from` in the cube's terms).
	function goFrom( from ) {

		if ( driver?.active || ! controls.enabled ) return;
		const front = frontHeading();
		const { target, distance } = focus();
		keepHome();
		lookAt( target, distance, cubeToSite( from, front ) );
		refresh();

	}

	// --- clicks and drags on the cube -----------------------------------------------------------

	let press = null;
	view.addEventListener( 'pointerdown', e => {

		if ( e.button !== 0 ) return;
		e.preventDefault();
		press = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, cell: e.target.closest( '.cell' ), orbit: null };
		view.setPointerCapture( e.pointerId );

	} );
	view.addEventListener( 'pointermove', e => {

		if ( ! press || e.pointerId !== press.pointerId ) return;
		const dx = e.clientX - press.x, dy = e.clientY - press.y;
		if ( ! press.orbit && Math.hypot( dx, dy ) < CLICK_SLOP ) return;
		if ( ! press.orbit ) {

			if ( driver?.active || ! controls.enabled ) return;
			// From an orthographic view the orbit starts square to it, in 3D.
			const { target, distance } = focus();
			const forward = planView.ortho ? planView.basis.forward : siteForward();
			keepHome();
			const { heading, pitch } = lookFrom( forward.map( v => - v ) );
			press.orbit = { target, distance, heading, pitch: MathUtils.clamp( pitch, - 89, 89 ) };
			root.classList.add( 'orbiting' );

		}

		// The cube turns as it's dragged: right shows its left side, down its top.
		const o = press.orbit;
		const heading = o.heading + dx * ORBIT_PER_PX;
		const pitch = MathUtils.clamp( o.pitch - dy * ORBIT_PER_PX, - 89, 89 );
		const h = heading * MathUtils.DEG2RAD, p = pitch * MathUtils.DEG2RAD;
		lookAt( o.target, o.distance, [ - Math.sin( h ) * Math.cos( p ), - Math.cos( h ) * Math.cos( p ), - Math.sin( p ) ] );
		refresh();

	} );
	const release = e => {

		if ( ! press || e.pointerId !== press.pointerId ) return;
		const { cell, orbit } = press;
		press = null;
		root.classList.remove( 'orbiting' );
		if ( view.hasPointerCapture?.( e.pointerId ) ) view.releasePointerCapture( e.pointerId );
		if ( orbit || e.type !== 'pointerup' || ! cell ) return;
		const action = cellAction( cell.dataset.face, Number( cell.dataset.column ), Number( cell.dataset.row ) );
		if ( action.face ) goFace( action.face );
		else goFrom( action.from );

	};
	view.addEventListener( 'pointerup', release );
	view.addEventListener( 'pointercancel', release );
	// Cells are buttons for the keyboard's sake: Enter or Space on a focused one (and a click that
	// comes without a press, from a screen reader).
	cube.addEventListener( 'click', e => {

		if ( e.detail !== 0 ) return;
		const cell = e.target.closest( '.cell' );
		if ( ! cell ) return;
		const action = cellAction( cell.dataset.face, Number( cell.dataset.column ), Number( cell.dataset.row ) );
		if ( action.face ) goFace( action.face );
		else goFrom( action.from );

	} );

	homeButton.addEventListener( 'click', () => {

		goHome();
		homeButton.blur();

	} );
	for ( const button of root.querySelectorAll( '.cube-turn' ) ) button.addEventListener( 'click', () => {

		turn( button.classList.contains( 'right' ) ? 1 : - 1 );
		button.blur();

	} );

	function turn( by ) {

		if ( ! planView.elevation ) return;
		goFace( nextSide( planView.face, by ) );

	}

	select.addEventListener( 'change', () => {

		const value = select.value;
		if ( value === 'fit' ) {

			const fit = planView.elevation || planView.face === 'bottom' ? fitRound( selection(), planView.face, planView.front ) : null;
			if ( fit ) planView.setFace( planView.face, { at: fit.at, section: fit.section } );
			else {

				toast( 'Select something to cut the section round it' );
				select.value = String( planView.section ?? 'all' );

			}

		} else planView.setSection( value === 'all' ? null : Number( value ) );
		select.blur();

	} );

	// --- the keys ---------------------------------------------------------------------------------

	window.addEventListener( 'keydown', e => {

		if ( isTyping( e ) || e.ctrlKey || e.metaKey || e.altKey || e.repeat || driver?.active ) return;
		const digit = /^(?:Digit|Numpad)(\d)$/.exec( e.code )?.[ 1 ];
		if ( digit === '0' ) {

			e.preventDefault();
			goHome();

		} else if ( digit && FACE_KEYS[ digit ] ) {

			e.preventDefault();
			goFace( FACE_KEYS[ digit ] );

		} else if ( ( e.code === 'BracketLeft' || e.code === 'BracketRight' ) && planView.elevation ) {

			e.preventDefault();
			turn( e.code === 'BracketRight' ? 1 : - 1 );

		}

	} );

	// --- turning with the view ------------------------------------------------------------------

	function siteForward() {

		camera.getWorldDirection( _forward );
		const p = localToEnu( _forward );
		return [ p.east, p.north, p.up ];

	}

	let drawnKey = '';
	let placeTimer = 0;

	// Every frame: the cube turned as the camera is, the face looked at square picked out, and the
	// buttons for what's on.
	function update( dt = 0 ) {

		if ( ( placeTimer -= dt ) <= 0 ) {

			placeTimer = PLACE_EVERY;
			placeClear();

		}

		const front = frontHeading();
		camera.updateMatrixWorld();
		_forward.set( 0, 0, - 1 ).applyQuaternion( camera.quaternion );
		_up.set( 0, 1, 0 ).applyQuaternion( camera.quaternion );
		_right.crossVectors( _forward, _up );
		const enu = v => {

			const p = localToEnu( v );
			return siteToCube( [ p.east, p.north, p.up ], front );

		};
		const F = enu( _forward ), U = enu( _up ), R = enu( _right );
		const key = [ ...F, ...U, front, planView.face, frameChoice ].map( v => typeof v === 'number' ? v.toFixed( 4 ) : v ).join( ',' );
		if ( key === drawnKey ) return;
		drawnKey = key;
		// The cube's terms onto the screen's: x right, y down, z out of the screen.
		const m = [ 0, 1, 2 ].flatMap( j => [ R[ j ], - U[ j ], - F[ j ], 0 ] );
		cube.style.transform = `matrix3d( ${ [ ...m, 0, 0, 0, 1 ].map( v => tidy( v ) ).join( ', ' ) } )`;
		// Only the faces towards the camera are shown (and can be clicked).
		for ( const name of FACES ) faces[ name ].classList.toggle( 'away', dot( CUBE_FACES[ name ].normal, F ) > - 0.02 );
		const square = planView.ortho ? planView.face : null;
		for ( const name of FACES ) faces[ name ].classList.toggle( 'current', name === square );
		// The ring by the compass: east across it and south down it, in the cube's terms.
		const e = siteToCube( [ 1, 0, 0 ], front ), s = siteToCube( [ 0, - 1, 0 ], front );
		ring.style.transform = `matrix3d( ${ [ ...e, 0, ...s, 0, 0, 0, 1, 0, 0, 0, - SIZE / 2 - 1, 1 ].map( v => tidy( v ) ).join( ', ' ) } )`;
		// TOP's N toward north, in its own terms (across x, down -y).
		const n = siteToCube( [ 0, 1, 0 ], front );
		mark.style.left = `${ 50 + 36 * n[ 0 ] }%`;
		mark.style.top = `${ 50 - 36 * n[ 1 ] }%`;
		refreshButtons();

	}

	function refreshButtons() {

		root.classList.toggle( 'elevation', planView.elevation );
		root.classList.toggle( 'ortho', planView.ortho );
		root.classList.toggle( 'sectioned', planView.ortho && planView.face !== 'top' );
		homeButton.disabled = ! planView.ortho && ! home;
		moreButton.title = `Front: ${ frameChoice === 'item' ? 'the selected item\'s' : 'the site\'s (looking north)' }${ planView.ortho && planView.face !== 'top' ? `; section ${ planView.section === null ? 'all of it' : `± ${ planView.section } m` }` : '' }`;
		for ( const button of root.querySelectorAll( '.cube-front button' ) ) button.setAttribute( 'aria-checked', String( button.dataset.frame === frameChoice ) );
		if ( planView.ortho && planView.face !== 'top' && select.value !== 'fit' ) {

			const value = planView.section === null ? 'all' : String( planView.section );
			if ( [ ...select.options ].some( o => o.value === value ) ) select.value = value;

		}

	}

	// Again now, whatever it was last.
	function refresh() {

		drawnKey = '';
		update();

	}

	// Top right; below the bar of views where that reaches it, and left of the Show and Controls
	// panels where they reach up beside it.
	function placeClear() {

		const width = root.offsetWidth || 160;
		const height = root.offsetHeight || 170;
		const W = window.innerWidth, H = window.innerHeight;
		// What it mustn't cover: the panels and bars that stay put (not a toast, nor the bar over a
		// selection, which follows it).
		const blocks = [];
		for ( const el of document.querySelectorAll( CLEAR_OF ) ) {

			if ( el.hidden || el === root ) continue;
			const r = el.getBoundingClientRect();
			if ( r.width > 0 && r.height > 0 ) blocks.push( r );

		}

		// Top right if it's clear; else as near it as it can be: beside or under what's there.
		const rights = [ 16, ...blocks.map( r => Math.round( W - r.left + 8 ) ) ];
		const tops = [ 12, ...blocks.map( r => Math.round( r.bottom + 8 ) ) ];
		let best = null;
		for ( const right of rights ) for ( const top of tops ) {

			const left = W - right - width;
			if ( left < 0 || top + height > H ) continue;
			const clear = blocks.every( r => r.right <= left || r.left >= W - right || r.bottom <= top || r.top >= top + height );
			if ( clear && ( ! best || right + top < best.right + best.top ) ) best = { right, top };

		}

		best ??= { right: 16, top: 12 };
		root.style.top = `${ best.top }px`;
		root.style.right = `${ best.right }px`;

	}

	planView.onChange( () => refresh() );
	window.addEventListener( 'resize', () => {

		placeTimer = 0;

	} );
	refresh();

	const api = {
		update,
		goFace,
		goFrom,
		goHome,
		turn,
		get front() {

			return frontHeading();

		},
		get frame() {

			return frameChoice;

		},
		get home() {

			return home;

		},
		// The face looked at nearest square, for tests: as the camera is now.
		nearest: () => nearestFace( siteForward(), frontHeading() ),
		element: root,
	};
	return api;

}

function tidy( v ) {

	return Math.abs( v ) < 1e-9 ? 0 : Number( v.toFixed( 6 ) );

}

function shown( object ) {

	for ( let o = object; o; o = o.parent ) if ( ! o.visible ) return false;
	return true;

}

function read( key ) {

	try {

		return localStorage.getItem( key );

	} catch {

		return null;

	}

}

function write( key, value ) {

	try {

		localStorage.setItem( key, value );

	} catch {

		// Not remembered (storage blocked): it still works for this visit.

	}

}
