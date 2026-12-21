import './cad-underlays.css';
import { BufferGeometry, DoubleSide, Group, Line, LineBasicMaterial, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Ray, Raycaster, SRGBColorSpace, Texture, Vector2, Vector3 } from 'three';
import { registerKind } from './kinds.js';
import { DEFAULT_OPACITY, DEFAULT_WIDTH, IMAGE_FILES, IMAGE_KIND, MIN_SIDE, QUALITY, calibrate, firstSide, fitSide, heightOf, imageBytes, imageCorners, imageInfo, imageRoom, nextTry, normalizeImage, saveImage, scanWidth, siteOfImage } from './image-underlay-design.js';
import { localToEnu } from './geo.js';
import { fromElevation, toElevation } from './datum.js';
import { pdfScale } from './pdf.js';
import { passesHitFilters } from './walk.js';
import { bareGround } from './bare-ground.js';
import { setFromView } from './view-ray.js';

// Image underlays: a picture (a site plan screenshot, a scanned or photographed drawing, a marked-up
// sketch, an aerial photo; PNG, JPEG or WebP) laid on the site at a scale, to plan over: Import in
// the library (or an image dropped on the page) opens a card to set it up (how wide it is on the
// ground, or a scan's scale and dots per inch, or calibrated after it's placed by two points of it a
// known distance apart; its turn, on the ground or at a level, how see-through), and it's made small
// enough for the project (image-underlay-design.js) and placed in the middle of the view. Then it's a
// placed item like any other (kinds.js): moved, turned, locked, hidden, deleted and undone; its P
// panel has its width and opacity, Calibrate (two points) again, Zoom to it and Replace image.
//
// It's drawn as a CAD underlay is (cad-underlays.js): over the map and under what's placed, draped on
// the bare ground under it (a grid of points, read a few milliseconds a frame, with what stands on the
// map taken away: bare-ground.js) or flat at its level.
// A click anywhere on it selects it (lock it, or its Show panel row, to click through it). It's in
// the CAD underlays row of the Show panel. On a print sheet it's in the plan's picture (a raster),
// with no outline or name drawn over it; share links show it as the editor does.

// Drawn after the ground and a flatten area's surface (0.5), with CAD underlays, before placed items.
const IMAGE_ORDER = 0.58;
// Draped this far (m) over the bare ground under it, on a grid at most this many cells across (4.5 m
// a cell on a picture 430 m across), a cell no smaller than this (m).
const LIFT = 0.05;
const DRAPE_CELLS = 96;
const DRAPE_CELL_M = 2;
// How long (ms) a frame may spend reading the ground, and how often (s) it's read again while sharper
// tiles load (for the first READ_AGAIN_FOR seconds after it's moved), and after.
const DRAPE_BUDGET = 3;
const READ_AGAIN = 4;
const READ_AGAIN_FOR = 40;
const READ_AGAIN_LATER = 30;
// The import card's preview, px.
const PREVIEW = [ 396, 220 ];
const FEET = 0.3048;

const _inverse = new Matrix4();
const _ray = new Ray();
const _v = new Vector3();
const _w = new Vector3();
const _ndc = new Vector2();
const DOWN = new Vector3( 0, - 1, 0 );

// --- drawing it ------------------------------------------------------------------------------------------

// Textures by picture (data URL), so a change of width or opacity doesn't decode it again.
const textures = new Map();
const TEXTURES_KEPT = 6;

function textureOf( url ) {

	if ( ! url || typeof document === 'undefined' ) return null;
	let texture = textures.get( url );
	if ( texture ) {

		// The most recently used last.
		textures.delete( url );
		textures.set( url, texture );
		return texture;

	}

	const image = new Image();
	texture = new Texture( image );
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	image.onload = () => {

		texture.needsUpdate = true;
		texture.userData.ready = true;

	};
	image.src = url;
	textures.set( url, texture );
	while ( textures.size > TEXTURES_KEPT ) textures.delete( textures.keys().next().value );
	return texture;

}

// The params' picture on a sheet the size it is on the ground, cut into cells so it can follow the
// ground (draped below), flat in its own frame (x east, -z north of its middle).
function buildImage( params ) {

	const group = new Group();
	group.name = 'image-underlay';
	const w = params.width, h = heightOf( params );
	const sx = Math.max( 1, Math.min( DRAPE_CELLS, Math.ceil( w / DRAPE_CELL_M ) ) );
	const sy = Math.max( 1, Math.min( DRAPE_CELLS, Math.ceil( h / DRAPE_CELL_M ) ) );
	const geometry = new PlaneGeometry( w, h, sx, sy ).rotateX( - Math.PI / 2 );
	const map = textureOf( params.image );
	const material = new MeshBasicMaterial( { map, color: map ? 0xffffff : 0x808080, transparent: true, opacity: params.opacity, side: DoubleSide, depthTest: false, depthWrite: false } );
	const mesh = new Mesh( geometry, material );
	mesh.name = 'image';
	mesh.renderOrder = IMAGE_ORDER;
	mesh.userData.noCollide = true;
	// useFastRaycast (models.js) gives every mesh the BVH's raycast, which wouldn't follow the
	// drape: this one keeps its own.
	Object.defineProperty( mesh, 'raycast', { get: () => imageRaycast, set: () => {} } );
	group.add( mesh );
	group.userData.image = { mesh, w, h, sx, sy, heights: null, heightAt: () => 0 };
	return group;

}

// Where the ray meets the picture (at the height it's draped at there): a hit anywhere on it, with
// the point of it hit (uv: metres right and up from its middle).
function imageRaycast( raycaster, intersects ) {

	const data = this.parent?.userData.image;
	if ( ! data ) return;
	_inverse.copy( this.matrixWorld ).invert();
	_ray.copy( raycaster.ray ).applyMatrix4( _inverse );
	if ( Math.abs( _ray.direction.y ) < 1e-6 ) return;
	let y = 0, u = 0, v = 0;
	for ( let pass = 0; pass < 3; pass ++ ) {

		const t = ( y - _ray.origin.y ) / _ray.direction.y;
		if ( t < 0 ) return;
		u = _ray.origin.x + _ray.direction.x * t;
		v = - ( _ray.origin.z + _ray.direction.z * t );
		const next = data.heightAt( u, v );
		if ( Math.abs( next - y ) < 0.02 ) break;
		y = next;

	}

	if ( Math.abs( u ) > data.w / 2 || Math.abs( v ) > data.h / 2 ) return;
	_v.set( u, data.heightAt( u, v ), - v ).applyMatrix4( this.matrixWorld );
	const distance = raycaster.ray.origin.distanceTo( _v );
	if ( distance < raycaster.near || distance > raycaster.far ) return;
	intersects.push( { distance, point: _v.clone(), object: this, imagePoint: [ u, v ] } );

}

// --- the editor ------------------------------------------------------------------------------------------

// The editor's: scene, camera, canvas, models, layout, sidebar, panel, getGround, getPlayer,
// getPlanView, onUpdate, toast, showBanner, getDatum.
export function setUpImageUnderlays( { scene, camera, canvas, models, layout, sidebar, panel, getGround, getPlayer, getPlanView, onUpdate, toast, showBanner, getDatum = () => null } ) {

	const datumEl = () => getDatum() ?? null;
	const history = sidebar.history;
	const raycaster = new Raycaster();
	raycaster.firstHitOnly = true;
	// entry -> the ground read under its grid's points ({ key, heights, next, done, finished, started }).
	const drapes = new Map();
	let clock = 0;

	const isImage = entry => entry?.kind === IMAGE_KIND;
	const images = () => models.entries.filter( e => isImage( e ) && ! e.placing );
	const dataOf = entry => entry.pivot.children[ 0 ]?.userData.image ?? null;

	registerKind( IMAGE_KIND, {
		label: 'Image underlay',
		// Listed (and hidden) with the CAD drawings.
		layer: 'CAD underlays',
		build: buildImage,
		normalize: normalizeImage,
		save: saveImage,
		solid: false,
		// In a print sheet's picture of the plan, as it's drawn; no outline or name over it.
		printsAsPicture: true,
		snapShapes: entry => snapShapes( entry ),
		level: {
			name: () => datumEl() === null ? 'up (m)' : 'level EL (m)',
			step: () => datumEl() === null ? 0.05 : 0.001,
			toShown: up => up === null || up === undefined ? up : round( toElevation( up, datumEl() ), 3 ),
			fromShown: value => fromElevation( value, datumEl() ),
		},
		fields: [
			{ key: 'width', label: 'width on the ground (m)', min: 0.01, step: 0.01, size: true, undoable: true },
			{ key: 'opacity', label: 'opacity', min: 0.1, max: 1, step: 0.05, undoable: true },
		],
		readouts: [
			{ label: 'file', get: entry => entry.params.file },
			{ label: 'on the ground', get: entry => `${ fmt( entry.params.width ) } × ${ fmt( heightOf( entry.params ) ) } m` },
			{ label: 'picture', get: entry => pictureText( entry.params ) },
			{ label: 'pixel', get: entry => `${ fmt( entry.params.width / entry.params.px[ 0 ] * 1000 ) } mm on the ground` },
		],
		actionsSection: 'Image',
		actions: [
			{ label: 'Calibrate: click two points, type the distance', run: entry => startCalibrate( entry ) },
			{ label: 'Zoom to the image', run: entry => zoomTo( entry ) },
			{ label: 'Replace image…', run: entry => chooseFile( entry ) },
			// Set by trace-tool.js (main.js), which traces it into CAD lines laid over it.
			{ label: 'Trace into CAD lines…', run: entry => api.trace?.( entry ) },
		],
	} );

	models.addEventListener( 'remove', ( { entry } ) => {

		if ( isImage( entry ) ) drapes.delete( entry );

	} );
	// Built again (its width or opacity changed): draped on what was read, if it's the same grid.
	models.addEventListener( 'change', ( { entry } ) => {

		if ( ! isImage( entry ) ) return;
		const job = drapes.get( entry );
		const data = dataOf( entry );
		if ( job?.done && data && ! data.heights ) lift( entry, job );

	} );

	// --- draping -------------------------------------------------------------------------------------

	// What the ground under it depends on: its place, turn, size and whether it's draped.
	function drapeKey( entry ) {

		const { east, north, heading, snap } = entry.state;
		const p = entry.params;
		return [ east, north, heading, snap, p.width, ...p.px ].map( v => typeof v === 'number' ? Math.round( v * 100 ) : v ).join();

	}

	// A few milliseconds a frame: the ground read under each image's grid points.
	function readGround() {

		const end = performance.now() + DRAPE_BUDGET;
		const ground = getGround();
		for ( const entry of images() ) {

			const data = dataOf( entry );
			if ( ! data ) continue;
			if ( ! entry.state.snap ) {

				if ( drapes.has( entry ) || data.heights ) {

					drapes.delete( entry );
					flatten( entry );

				}

				continue;

			}

			const key = drapeKey( entry );
			let job = drapes.get( entry );
			const age = clock - ( job?.started ?? 0 );
			const again = job?.done && clock - job.finished > ( age < READ_AGAIN_FOR ? READ_AGAIN : READ_AGAIN_LATER );
			if ( ! job || job.key !== key || again ) {

				const position = data.mesh.geometry.getAttribute( 'position' );
				const fresh = { key, heights: new Float64Array( position.count ).fill( NaN ), next: 0, done: false, finished: clock, started: job?.key === key ? job.started : clock };
				job = fresh;
				drapes.set( entry, job );

			}

			if ( job.done ) continue;
			const mesh = data.mesh;
			const position = mesh.geometry.getAttribute( 'position' );
			if ( job.heights.length !== position.count ) {

				drapes.delete( entry );
				continue;

			}

			entry.pivot.updateWorldMatrix( true, true );
			while ( job.next < position.count ) {

				mesh.localToWorld( raycaster.ray.origin.set( position.getX( job.next ), 0, position.getZ( job.next ) ) );
				raycaster.ray.origin.y = 4000;
				raycaster.ray.direction.copy( DOWN );
				const hit = raycaster.intersectObjects( ground, true ).find( h => h.object.isMesh && passesHitFilters( h ) );
				job.heights[ job.next ++ ] = hit ? hit.point.y : NaN;
				if ( job.next % 8 === 0 && performance.now() > end ) return;

			}

			job.done = true;
			job.finished = clock;
			job.filled = bareGround( job.heights, data.sx + 1, data.sy + 1, data.w / data.sx, data.h / data.sy );
			if ( job.filled ) lift( entry, job );
			if ( performance.now() > end ) return;

		}

	}

	// Its grid's points lifted onto the bare ground under them (world heights, job.filled), and how
	// high it is between them (for clicks and snaps).
	function lift( entry, job ) {

		const data = dataOf( entry );
		if ( ! data || ! job.filled ) return;
		const position = data.mesh.geometry.getAttribute( 'position' );
		if ( position.count !== job.filled.length ) return;
		const base = data.mesh.getWorldPosition( _w ).y;
		const local = job.filled.map( y => y - base + LIFT );
		setHeights( entry, local );

	}

	function flatten( entry ) {

		setHeights( entry, null );

	}

	function setHeights( entry, local ) {

		const data = dataOf( entry );
		const position = data.mesh.geometry.getAttribute( 'position' );
		for ( let i = 0; i < position.count; i ++ ) position.setY( i, local ? local[ i ] : 0 );
		position.needsUpdate = true;
		data.mesh.geometry.computeBoundingSphere();
		data.mesh.geometry.computeBoundingBox();
		data.heights = local;
		const nx = data.sx + 1;
		data.heightAt = ! local ? () => 0 : ( u, v ) => {

			const fx = Math.max( 0, Math.min( data.sx, ( u + data.w / 2 ) / data.w * data.sx ) );
			const fy = Math.max( 0, Math.min( data.sy, ( data.h / 2 - v ) / data.h * data.sy ) );
			const i = Math.min( data.sx - 1, Math.floor( fx ) ), j = Math.min( data.sy - 1, Math.floor( fy ) );
			const s = fx - i, t = fy - j;
			const k = j * nx + i;
			return ( local[ k ] * ( 1 - s ) + local[ k + 1 ] * s ) * ( 1 - t ) + ( local[ k + nx ] * ( 1 - s ) + local[ k + nx + 1 ] * s ) * t;

		};
		models.dispatchEvent( { type: 'visibility' } );

	}

	onUpdate( dt => {

		clock += dt;
		readGround();

	} );

	// Its frame as snaps take it: corners (endpoints) and edges' middles.
	function snapShapes( entry ) {

		const data = dataOf( entry );
		if ( ! data ) return { polylines: [], circles: [] };
		const w = data.w / 2, h = data.h / 2;
		const corners = [ [ - w, - h ], [ w, - h ], [ w, h ], [ - w, h ] ];
		const site = ( [ u, v ] ) => [ ...siteOfImage( entry.state, [ u, v ] ), entry.state.up + data.heightAt( u, v ) ];
		return { polylines: [ { name: entry.state.name, ref: entry, points: corners.map( site ), closed: true } ], circles: [] };

	}

	// --- the P panel's actions -------------------------------------------------------------------------

	// Moved and its params changed as one step to undo.
	function place( entry, { east = entry.state.east, north = entry.state.north, params = null }, label ) {

		const before = { east: entry.state.east, north: entry.state.north, params: entry.params };
		const after = { east, north, params: params ?? entry.params };
		const put = value => {

			const target = history.resolve( entry );
			if ( ! target ) return;
			Object.assign( target.state, { east: value.east, north: value.north } );
			if ( value.params !== target.params ) models.setParams( target, value.params );
			else models.apply( target );
			panel.refresh?.( target );

		};
		history.push( { label, refs: [ entry ], undo: () => put( before ), redo: () => put( after ) } );
		put( after );

	}

	function zoomTo( entry ) {

		const corners = imageCorners( entry.params, entry.state );
		const es = corners.map( c => c[ 0 ] ), ns = corners.map( c => c[ 1 ] );
		const plan = getPlanView();
		if ( ! plan ) return;
		const [ e0, e1, n0, n1 ] = [ Math.min( ...es ), Math.max( ...es ), Math.min( ...ns ), Math.max( ...ns ) ];
		const at = { east: ( e0 + e1 ) / 2, north: ( n0 + n1 ) / 2, halfHeight: Math.max( 10, Math.max( n1 - n0, ( e1 - e0 ) * canvas.clientHeight / Math.max( 1, canvas.clientWidth ) ) * 0.6 ) };
		if ( plan.on ) plan.exit();
		plan.enter( at );

	}

	// --- calibrating: two points of it, and the distance between them ----------------------------------

	// { entry, a: { site, world } | null, line } while picking.
	let calibrating = null;
	let justPicked = false;

	function startCalibrate( entry ) {

		stopCalibrate();
		const line = new Line( new BufferGeometry().setFromPoints( [ new Vector3(), new Vector3() ] ), new LineBasicMaterial( { color: 0xffd60a, depthTest: false, depthWrite: false } ) );
		line.renderOrder = 10;
		line.visible = false;
		line.frustumCulled = false;
		scene?.add( line );
		calibrating = { entry, a: null, line };
		document.body.classList.add( 'cad-picking' );
		toast( 'Calibrate: click a point on the image, then another a known distance from it (Esc cancels)' );

	}

	function stopCalibrate() {

		if ( ! calibrating ) return;
		calibrating.line.removeFromParent();
		calibrating.line.geometry.dispose();
		calibrating = null;
		document.body.classList.remove( 'cad-picking' );

	}

	// The point of the image under the pointer: { site: [ east, north ], world }, or null if it's not
	// over it.
	function pointOn( entry, x, y ) {

		const rect = canvas.getBoundingClientRect();
		_ndc.set( ( x - rect.left ) / rect.width * 2 - 1, - ( y - rect.top ) / rect.height * 2 + 1 );
		setFromView( raycaster, _ndc, camera );
		const content = entry.pivot.children[ 0 ];
		if ( ! content ) return null;
		const hit = raycaster.intersectObject( content, true )[ 0 ];
		if ( ! hit ) return null;
		const { east, north } = localToEnu( hit.point );
		return { site: [ east, north ], world: hit.point.clone() };

	}

	// Before the editor's own clicks (on the window, as it's caught first).
	window.addEventListener( 'pointerdown', e => {

		if ( ! calibrating || e.button !== 0 || e.target !== canvas ) return;
		e.stopImmediatePropagation();
		e.preventDefault();
		justPicked = true;
		const entry = history.resolve( calibrating.entry );
		if ( ! entry ) return stopCalibrate();
		const at = pointOn( entry, e.clientX, e.clientY );
		if ( ! at ) return toast( 'Click on the image' );
		if ( ! calibrating.a ) {

			calibrating.a = at;
			toast( 'Now click the second point' );
			return;

		}

		const a = calibrating.a;
		stopCalibrate();
		askDistance( entry, a.site, at.site );

	}, true );
	window.addEventListener( 'pointermove', e => {

		if ( ! calibrating?.a || e.target !== canvas ) return;
		const entry = history.resolve( calibrating.entry );
		const at = entry && pointOn( entry, e.clientX, e.clientY );
		if ( ! at ) return;
		calibrating.line.geometry.setFromPoints( [ calibrating.a.world, at.world ] );
		calibrating.line.visible = true;

	} );
	// The press that picked doesn't also click or drag what's under it.
	for ( const type of [ 'pointerup', 'click' ] ) window.addEventListener( type, e => {

		if ( e.target === canvas && justPicked ) {

			e.stopImmediatePropagation();
			justPicked = type === 'pointerup';

		}

	}, true );
	window.addEventListener( 'keydown', e => {

		if ( calibrating && e.key === 'Escape' ) {

			stopCalibrate();
			toast( 'Not calibrated' );

		}

	} );

	// The card asking the distance between the two points picked; Apply scales it about the first.
	function askDistance( entry, a, b ) {

		const now = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( now < 1e-6 ) return toast( 'The two points are the same: calibrate again' );
		pending = { calibrate: { entry, a, b, now } };
		card.setAttribute( 'aria-label', 'Calibrate an image' );
		card.innerHTML = `
			<header><span class="title">Calibrate ${ html( entry.state.name ) }</span><button type="button" class="close" title="Cancel" aria-label="Cancel">×</button></header>
			<p class="hint">The two points you clicked are ${ fmt( now ) } m apart on the image now. How far apart are they really? The image is scaled about the first point, which stays where it is.</p>
			<div class="grid">
				<label>Real distance <input class="distance" type="number" step="any" min="0" value="${ round( now, 3 ) }"></label>
				<label>In <select class="distance-unit"><option value="m">metres</option><option value="ft">feet</option></select></label>
			</div>
			<footer><button type="button" class="cancel">Cancel</button><button type="button" class="go primary">Apply</button></footer>`;
		wireCard();
		card.querySelector( '.go' ).addEventListener( 'click', () => applyCalibration() );
		card.hidden = false;
		card.querySelector( '.distance' ).select();

	}

	// Calibrated as the card says (or as given: { distance, unit }, for tests and the console).
	function applyCalibration( given = null ) {

		const c = pending?.calibrate;
		if ( ! c ) return false;
		const distance = given?.distance ?? Number( card.querySelector( '.distance' ).value );
		const unit = given?.unit ?? card.querySelector( '.distance-unit' ).value;
		const metres = distance * ( unit === 'ft' ? FEET : 1 );
		const entry = history.resolve( c.entry );
		const done = entry && calibrate( entry.params, entry.state, c.a, c.b, metres );
		if ( ! done ) {

			card.querySelector( '.distance' )?.classList.add( 'invalid' );
			return false;

		}

		closeCard();
		place( entry, { east: done.east, north: done.north, params: { ...entry.params, width: done.width } }, `calibrate ${ entry.state.name }` );
		toast( `Calibrated: ${ entry.state.name } is ${ fmt( done.width ) } × ${ fmt( heightOf( { ...entry.params, width: done.width } ) ) } m on the ground` );
		return true;

	}

	// --- importing ---------------------------------------------------------------------------------------

	const fileInput = Object.assign( document.createElement( 'input' ), { type: 'file', accept: '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp', hidden: true } );
	document.body.append( fileInput );
	let replacing = null;
	fileInput.addEventListener( 'change', () => {

		const file = fileInput.files[ 0 ];
		fileInput.value = '';
		if ( file ) openFile( file, { replace: replacing } );

	} );

	function chooseFile( entry = null ) {

		replacing = entry;
		fileInput.click();

	}

	const card = document.createElement( 'section' );
	card.className = 'cad-import-card image-import-card';
	card.hidden = true;
	card.setAttribute( 'role', 'dialog' );
	document.body.append( card );
	// The image being set up: { name, info, source, fitted, room, ... }, or { calibrate }.
	let pending = null;
	// The fit under way, so one that's overtaken is dropped.
	let fitting = 0;

	// A picture's pixels, ready to draw: { source (an ImageBitmap or an <img>), width, height }.
	async function decode( file ) {

		if ( typeof createImageBitmap === 'function' ) {

			try {

				const source = await createImageBitmap( file, { imageOrientation: 'from-image' } );
				return { source, width: source.width, height: source.height };

			} catch {

				// An <img> below.

			}

		}

		const url = URL.createObjectURL( file );
		try {

			const image = new Image();
			image.src = url;
			await image.decode();
			return { source: image, width: image.naturalWidth, height: image.naturalHeight };

		} finally {

			URL.revokeObjectURL( url );

		}

	}

	// Whether the browser makes WebP (Safari makes a PNG instead).
	let webp = null;
	const makesWebp = () => webp ??= document.createElement( 'canvas' ).toDataURL( 'image/webp' ).startsWith( 'data:image/webp' );

	// Whether a picture has see-through parts (looked at small).
	function hasAlpha( source, w, h ) {

		const [ cw, ch ] = fitSide( w, h, 96 );
		const c = Object.assign( document.createElement( 'canvas' ), { width: cw, height: ch } );
		const context = c.getContext( '2d', { willReadFrequently: true } );
		context.drawImage( source, 0, 0, cw, ch );
		const data = context.getImageData( 0, 0, cw, ch ).data;
		for ( let i = 3; i < data.length; i += 4 ) if ( data[ i ] < 250 ) return true;
		return false;

	}

	// The picture made small enough for `target` bytes as saved (params with it, as JSON): its own
	// size (MAX_SIDE at most) first, then less quality, then smaller (nextTry), until it fits.
	// { image, px, bytes, quality, type } or null if it doesn't fit even at MIN_SIDE.
	async function fit( decoded, target, alpha, ticket ) {

		const { source, width, height } = decoded;
		const type = makesWebp() ? 'webp' : alpha ? 'png' : 'jpeg';
		let attempt = { side: firstSide( width, height ), quality: QUALITY };
		for ( let tries = 0; tries < 16 && attempt; tries ++ ) {

			// A breath between tries, so the page keeps up.
			await new Promise( resolve => setTimeout( resolve, 0 ) );
			if ( ticket !== fitting ) return null;
			const px = fitSide( width, height, attempt.side );
			const c = Object.assign( document.createElement( 'canvas' ), { width: px[ 0 ], height: px[ 1 ] } );
			const context = c.getContext( '2d' );
			context.imageSmoothingQuality = 'high';
			if ( type === 'jpeg' ) {

				context.fillStyle = '#ffffff';
				context.fillRect( 0, 0, px[ 0 ], px[ 1 ] );

			}

			context.drawImage( source, 0, 0, px[ 0 ], px[ 1 ] );
			const image = c.toDataURL( `image/${ type }`, attempt.quality );
			const bytes = JSON.stringify( saveImage( { file: pending?.name ?? 'image.png', image, px, original: [ width, height ], width: 100.123, opacity: 0.85 } ) ).length;
			if ( bytes <= target ) return { image, px, bytes, quality: attempt.quality, type: image.slice( 11, image.indexOf( ';' ) ) };
			// PNG has no quality to give up: straight to smaller.
			attempt = nextTry( type === 'png' ? { ...attempt, quality: 0 } : attempt, bytes, target );
			if ( attempt && type === 'png' ) attempt.quality = QUALITY;

		}

		return null;

	}

	// The room (bytes, as saved) the project has for an image: its 1 MB less the project as it is,
	// without the one it replaces, less a margin (imageRoom).
	function roomFor( replace = null ) {

		const data = layout.getData?.();
		if ( ! data ) return imageRoom( 0 );
		let bytes = JSON.stringify( data ).length;
		if ( replace ) bytes -= JSON.stringify( models.toConfig( replace ) ).length + 1;
		return imageRoom( bytes );

	}

	// A file chosen (Import, a drop, or Replace image): read and fitted; its card opened, or for a
	// replacement, put in place at once.
	// (room: the room to fit it to, for tests; else the project's. scan: a scanned PDF's page drawn
	// as a picture (cad-underlays.js, pdf-render.js): { dpi, page, pages, ratio, turnTo( page ) },
	// its card opened scaled as a scan at that dpi, with a choice of page.)
	async function openFile( file, { replace = null, room: given = null, scan = null } = {} ) {

		const name = file.name || 'image.png';
		try {

			const bytes = new Uint8Array( await file.arrayBuffer() );
			const read = imageInfo( bytes );
			const info = read && scan ? { ...read, dpi: scan.dpi } : read;
			if ( ! info ) throw new Error( `${ name } isn't a PNG, JPEG or WebP picture. Save it as one of those (a HEIC photo from an iPhone: export it as JPEG) and import it again` );
			const decoded = await decode( new Blob( [ bytes ], { type: `image/${ info.type }` } ) );
			const replaceEntry = replace ? history.resolve( replace ) : null;
			const room = given ?? roomFor( replaceEntry );
			if ( replaceEntry ) return await replaceImage( replaceEntry, name, decoded, room, info );
			pending = { name, info, decoded, room, scan, fitted: null, alpha: ! scan && info.type !== 'jpeg' && hasAlpha( decoded.source, decoded.width, decoded.height ) };
			renderCard();
			card.hidden = false;
			const ticket = ++ fitting;
			const fitted = await fit( decoded, room, pending.alpha, ticket );
			if ( ticket !== fitting || ! pending || pending.decoded !== decoded ) return;
			pending.fitted = fitted;
			pending.fitDone = true;
			refreshSize();
			return true;

		} catch ( err ) {

			showBanner( /^\S+ isn't/.test( err.message ) ? err.message : `Could not read ${ name }: ${ err.message }`, 12000 );
			return false;

		}

	}

	function closeCard() {

		card.hidden = true;
		pending = null;
		fitting ++;

	}

	function wireCard() {

		card.querySelector( '.close' ).addEventListener( 'click', closeCard );
		card.querySelector( '.cancel' ).addEventListener( 'click', closeCard );
		// Keys typed in the card don't drive the camera.
		card.addEventListener( 'keydown', e => {

			e.stopPropagation();
			if ( e.key === 'Escape' ) closeCard();
			if ( e.key === 'Enter' && e.target.tagName === 'INPUT' ) card.querySelector( '.go' )?.click();

		} );

	}

	// The card: the picture, how big it is on the ground, its turn, level and opacity; Import or Cancel.
	function renderCard() {

		const p = pending;
		const [ w, h ] = [ p.decoded.width, p.decoded.height ];
		const dpi = p.scan ? p.info.dpi : p.info.dpi && p.info.dpi > 72 ? p.info.dpi : 300;
		card.setAttribute( 'aria-label', 'Import an image' );
		card.innerHTML = `
			<header><span class="title">Import image</span><button type="button" class="close" title="Cancel" aria-label="Cancel">×</button></header>
			<p class="file"><b>${ html( p.name ) }</b> · ${ p.scan ? `scanned PDF${ p.scan.pages > 1 ? ` · page <input class="scan-page" type="number" min="1" max="${ p.scan.pages }" step="1" value="${ p.scan.page }" aria-label="Page"> of ${ p.scan.pages }` : '' } · ${ fmt( w / p.info.dpi * 25.4 ) } × ${ fmt( h / p.info.dpi * 25.4 ) } mm sheet` : p.info.type.toUpperCase() } · ${ w.toLocaleString( 'en-CA' ) } × ${ h.toLocaleString( 'en-CA' ) } px${ p.info.dpi ? ` · ${ p.info.dpi } dpi` : '' }</p>
			<canvas class="preview" width="${ PREVIEW[ 0 ] * 2 }" height="${ PREVIEW[ 1 ] * 2 }" aria-label="Preview of the image"></canvas>
			<fieldset class="scale-by"><legend>Its size on the ground</legend>
				<label><input type="radio" name="image-scale" value="width" ${ p.scan ? '' : 'checked' }><span>Width on the ground <span class="xy"><input class="width" type="number" step="any" min="0" value="${ DEFAULT_WIDTH }"><select class="width-unit"><option value="m">m</option><option value="ft">ft</option></select></span></span></label>
				<label><input type="radio" name="image-scale" value="scan" ${ p.scan ? 'checked' : '' }><span>A scanned drawing: drawn at <span class="xy"><input class="ratio pdf-scale" type="text" value="${ html( p.scan?.ratio ?? '1:100' ) }" title="1:50, or 1/4&quot; = 1'-0&quot;"> scanned at <input class="dpi" type="number" step="any" min="1" value="${ dpi }"> dpi</span></span></label>
				<label><input type="radio" name="image-scale" value="calibrate"><span>Calibrate once it's placed: click two points on it a known distance apart and type that distance</span></label>
			</fieldset>
			<p class="hint scale-hint"></p>
			<div class="grid">
				<label>Turn (° clockwise) <input class="turn" type="number" step="any" value="0"></label>
				<label>Lies <select class="lies"><option value="ground">draped on the ground</option><option value="level">flat at a level</option></select></label>
				<label class="level-field" hidden>${ datumEl() === null ? 'Level (m above the site point)' : 'Level EL (m)' } <input class="level" type="number" step="any" value="${ datumEl() === null ? 0 : round( datumEl(), 3 ) }"></label>
				<label>Opacity <input class="opacity" type="range" min="10" max="100" step="5" value="${ Math.round( DEFAULT_OPACITY * 100 ) }"></label>
			</div>
			<p class="hint">It goes in the middle of the view; move and turn it after as anything placed.</p>
			<p class="size">Fitting it to the project…</p>
			<footer><button type="button" class="cancel">Cancel</button><button type="button" class="go primary" disabled>Import</button></footer>`;
		wireCard();
		card.querySelector( '.go' ).addEventListener( 'click', () => finish() );
		card.querySelector( '.lies' ).addEventListener( 'change', e => {

			card.querySelector( '.level-field' ).hidden = e.target.value !== 'level';

		} );
		// A scanned PDF's other page: drawn, and the card opened again on it (the scale kept).
		card.querySelector( '.scan-page' )?.addEventListener( 'change', e => {

			const page = Math.round( Number( e.target.value ) );
			if ( ! ( page >= 1 && page <= p.scan.pages ) || page === p.scan.page ) return;
			const ratio = card.querySelector( '.ratio' ).value.trim();
			e.target.disabled = true;
			card.querySelector( '.size' ).textContent = `Drawing page ${ page }…`;
			Promise.resolve( p.scan.turnTo( page, ratio ) ).catch( err => {

				showBanner( `Could not draw page ${ page } of ${ p.name }: ${ err.message }`, 12000 );
				e.target.disabled = false;

			} );

		} );
		card.querySelector( '.scale-by' ).addEventListener( 'input', () => refreshScale() );
		card.querySelector( '.scale-by' ).addEventListener( 'change', () => refreshScale() );
		// Typing in a field picks its choice.
		for ( const [ selector, value ] of [ [ '.width', 'width' ], [ '.width-unit', 'width' ], [ '.ratio', 'scan' ], [ '.dpi', 'scan' ] ] ) card.querySelector( selector ).addEventListener( 'focus', () => {

			card.querySelector( `input[name="image-scale"][value="${ value }"]` ).checked = true;
			refreshScale();

		} );
		refreshScale();
		drawPreview();

	}

	// How wide it'll be (m), as the card says: { width, how, ok }.
	function widthChosen() {

		const p = pending;
		const read = selector => card.querySelector( selector );
		const by = card.querySelector( 'input[name="image-scale"]:checked' )?.value ?? 'width';
		if ( by === 'scan' ) {

			const ratio = pdfScale( read( '.ratio' ).value.trim() );
			const dpi = Number( read( '.dpi' ).value );
			const ok = ratio !== null && dpi > 0;
			read( '.ratio' ).classList.toggle( 'invalid', ratio === null );
			return { by, ok, width: ok ? scanWidth( p.decoded.width, dpi, ratio ) : DEFAULT_WIDTH };

		}

		const typed = Number( read( '.width' ).value ) * ( read( '.width-unit' ).value === 'ft' ? FEET : 1 );
		const ok = typed > 0;
		read( '.width' ).classList.toggle( 'invalid', by === 'width' && ! ok );
		return { by, ok: by === 'calibrate' || ok, width: ok ? typed : DEFAULT_WIDTH };

	}

	function refreshScale() {

		const p = pending;
		const { by, ok, width } = widthChosen();
		const height = width * p.decoded.height / p.decoded.width;
		card.querySelector( '.scale-hint' ).textContent = ! ok ? 'Type a scale like 1:100 and the dots per inch it was scanned at' : by === 'calibrate' ? `Placed ${ fmt( width ) } m wide to start; then click two points on it and type the distance between them.` : `${ fmt( width ) } × ${ fmt( height ) } m on the ground (${ fmt( width / p.decoded.width * 1000 ) } mm a pixel of the file)`;
		refreshGo();

	}

	function refreshSize() {

		const p = pending;
		const element = card.querySelector( '.size' );
		if ( ! p.fitted ) element.innerHTML = `<span class="warn">Too big for this project even at ${ MIN_SIDE } px across: it has room for ${ Math.round( p.room / 1000 ) } kB more. Make room in the project (another image or drawing out) and import it again</span>`;
		else {

			const f = p.fitted;
			const smaller = f.px[ 0 ] !== p.decoded.width;
			element.textContent = `Kept at ${ f.px[ 0 ].toLocaleString( 'en-CA' ) } × ${ f.px[ 1 ].toLocaleString( 'en-CA' ) } px${ smaller ? ` (from ${ p.decoded.width.toLocaleString( 'en-CA' ) } × ${ p.decoded.height.toLocaleString( 'en-CA' ) })` : '' } as ${ f.type.toUpperCase() }, about ${ Math.round( f.bytes / 1000 ).toLocaleString( 'en-CA' ) } kB in the project (room for ${ Math.round( p.room / 1000 ).toLocaleString( 'en-CA' ) } kB).${ smaller ? ' Made smaller to keep the project under 1 MB.' : '' }`;

		}

		refreshGo();

	}

	function refreshGo() {

		const go = card.querySelector( '.go' );
		if ( go && pending && ! pending.calibrate ) go.disabled = ! pending.fitted || ! widthChosen().ok;

	}

	function drawPreview() {

		const p = pending;
		const element = card.querySelector( '.preview' );
		const c = element.getContext( '2d' );
		const [ W, H ] = [ element.width, element.height ];
		c.fillStyle = '#0b1015';
		c.fillRect( 0, 0, W, H );
		const pad = 12;
		const s = Math.min( ( W - 2 * pad ) / p.decoded.width, ( H - 2 * pad ) / p.decoded.height );
		const [ w, h ] = [ p.decoded.width * s, p.decoded.height * s ];
		c.imageSmoothingQuality = 'high';
		c.drawImage( p.decoded.source, ( W - w ) / 2, ( H - h ) / 2, w, h );

	}

	// Import: placed in the middle of the view at the width chosen, one step to undo; calibrated
	// next, if that was chosen.
	async function finish() {

		const p = pending;
		if ( ! p?.fitted ) return null;
		const read = selector => card.querySelector( selector );
		const { by, ok, width } = widthChosen();
		if ( ! ok ) return null;
		const level = read( '.lies' ).value === 'level' ? fromElevation( Number( read( '.level' ).value ) || 0, datumEl() ) : null;
		const params = normalizeImage( { file: p.name, image: p.fitted.image, px: p.fitted.px, original: [ p.decoded.width, p.decoded.height ], width: round( width, 4 ), opacity: Number( read( '.opacity' ).value ) / 100 } );
		const centre = viewCentre();
		const config = { kind: IMAGE_KIND, name: p.name.replace( IMAGE_FILES, '' ), east: centre.east, north: centre.north, up: level, heading: ( ( Number( read( '.turn' ).value ) || 0 ) % 360 + 360 ) % 360, scale: 1, params };
		closeCard();
		try {

			const entry = await models.load( config );
			const step = {
				label: `import ${ p.name }`,
				refs: [ entry ],
				undo: () => {

					const target = history.resolve( entry );
					if ( target ) {

						step.config = models.toConfig( target );
						models.remove( target );

					}

				},
				redo: async () => {

					const back = await models.load( step.config ?? config );
					step.refs = [ back ];

				},
			};
			history.push( step );
			sidebar.select?.( entry );
			toast( `${ p.name }: ${ fmt( params.width ) } × ${ fmt( heightOf( params ) ) } m, kept at ${ params.px[ 0 ] } × ${ params.px[ 1 ] } px. It's in the CAD underlays row of the Show panel` );
			if ( by === 'calibrate' ) startCalibrate( entry );
			return entry;

		} catch ( err ) {

			showBanner( `Could not import ${ p.name }: ${ err.message }`, 10000 );
			return null;

		}

	}

	// A new picture in an image's place: the same middle, turn, width and opacity. One step to undo.
	async function replaceImage( entry, name, decoded, room, info ) {

		const ticket = ++ fitting;
		const fitted = await fit( decoded, room, info.type !== 'jpeg' && hasAlpha( decoded.source, decoded.width, decoded.height ), ticket );
		if ( ticket !== fitting ) return;
		if ( ! fitted ) return showBanner( `${ name } is too big for this project even at ${ MIN_SIDE } px across: it has room for ${ Math.round( room / 1000 ) } kB`, 12000 );
		const params = { ...entry.params, file: name, image: fitted.image, px: fitted.px, original: [ decoded.width, decoded.height ] };
		place( entry, { params }, `replace ${ entry.state.name }'s image` );
		toast( `Image replaced with ${ name }, kept at ${ fitted.px[ 0 ] } × ${ fitted.px[ 1 ] } px` );

	}

	// Where the view looks: the plan view's middle, or the ground in the middle of the 3D view (within
	// a kilometre), else where the player is.
	function viewCentre() {

		const plan = getPlanView();
		if ( plan?.on ) return { east: round( plan.view.east, 1 ), north: round( plan.view.north, 1 ) };
		const player = getPlayer();
		setFromView( raycaster, _ndc.set( 0, 0 ), camera );
		const hit = raycaster.intersectObjects( getGround(), true ).find( h => h.object.isMesh && passesHitFilters( h ) );
		if ( hit ) {

			const { east, north } = localToEnu( hit.point );
			if ( Math.hypot( east - player.east, north - player.north ) < 1000 ) return { east: round( east, 1 ), north: round( north, 1 ) };

		}

		return { east: round( player.east, 1 ), north: round( player.north, 1 ) };

	}

	// The library's Import button (and a drop on the page) takes PNG, JPEG and WebP.
	sidebar.addImporter?.( file => IMAGE_FILES.test( file.name ) || /^image\/(png|jpeg|webp)$/.test( file.type ), file => openFile( file ) );

	function pictureText( params ) {

		const [ w, h ] = params.px;
		const smaller = params.original[ 0 ] !== w;
		return `${ w } × ${ h } px${ smaller ? ` (of ${ params.original[ 0 ] } × ${ params.original[ 1 ] })` : '' }, ${ Math.round( imageBytes( params ) / 1000 ) } kB`;

	}

	const api = {
		openFile,
		finish,
		close: closeCard,
		applyCalibration,
		startCalibrate,
		stopCalibrate,
		get calibrating() {

			return calibrating ? { entry: calibrating.entry, a: calibrating.a?.site ?? null } : null;

		},
		get pending() {

			const p = pending;
			if ( ! p ) return null;
			if ( p.calibrate ) return { calibrate: true, a: p.calibrate.a, b: p.calibrate.b, now: p.calibrate.now };
			return { name: p.name, width: p.decoded.width, height: p.decoded.height, dpi: p.info.dpi, room: p.room, fitting: ! p.fitDone, fitted: p.fitted ? { px: p.fitted.px, bytes: p.fitted.bytes, type: p.fitted.type, quality: p.fitted.quality } : null };

		},
		card,
		images,
		drapeOf: entry => drapes.get( entry ) ?? null,
		zoomTo,
		roomFor,
		// Trace into CAD lines (trace-tool.js, set up by main.js).
		trace: null,
	};
	if ( window.twin ) window.twin.imageUnderlays = api;
	return api;

}

function fmt( v ) {

	const a = Math.abs( v );
	return ( Math.round( v * ( a >= 100 ? 10 : a >= 1 ? 100 : 1000 ) ) / ( a >= 100 ? 10 : a >= 1 ? 100 : 1000 ) ).toLocaleString( 'en-CA' );

}

function round( v, places = 3 ) {

	return Math.round( v * 10 ** places ) / 10 ** places;

}

function html( s ) {

	return String( s ).replace( /[&<>"']/g, c => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' } )[ c ] );

}
