import { Box3, DoubleSide, EdgesGeometry, Group, LineBasicMaterial, LineSegments, Vector3 } from 'three';
import { isTyping } from './walk.js';

// See below ground: the ground made see-through, so what's under it shows (existing foundations,
// grade beams, footings, dowels and anchor rods, trenches, manholes, what's in a pit). Google's map
// (its tiles), a blank site's ground or the stand-in, and the earthworks (dug and piled ground, a
// pit's sides) are drawn faint and behind what's placed, so what's under them is seen as itself
// (bars, dowels, rods and forms too); and the body of each item reaching below the ground under it
// (a pour's concrete, an existing structure, an extruded pour, a manhole, a trench's pipe; your own
// models whole) is outlined thinly over everything, its silhouette and sharp edges only, so it's
// found through what's in front. Forms, stakes and bars aren't outlined: they'd make a buried
// footing a solid mass of lines.
// Flying, the camera goes through the ground (walking, it's still there to stand on), and a click
// on the ground passes through it to what's under it.
//
// I, or the "Solid ground" row's eye in the Show panel (off is see below; listed while anything
// placed reaches below the ground, or while it's on), switches it; it's
// remembered with the panel's rows (layers.js's neptune-twin.layers). Plan view and print sheets
// draw what's on the screen, so they show it too while it's on, and are as before while it's off.
//
// Nothing is done a frame: switching it changes the ground's materials once (and a tile's as it
// loads), and the outlines are made again only after what's placed changes (at most every OUTLINE_WAIT
// seconds), from each item's own meshes.

export const SEE_BELOW_LAYER = 'solid-ground';
// How much of the ground is drawn while it's seen through.
export const GROUND_OPACITY = 0.22;
// An item counts as below ground where its bottom is this far (m) under the ground at its middle.
const BELOW = 0.1;
// The outlines: their colour, how see-through, the least angle (degrees) between faces that makes an
// edge, and meshes with more vertices than this left out (a detailed model's many small edges).
const OUTLINE_COLOUR = 0xffd24a;
const OUTLINE_OPACITY = 0.9;
const EDGE_ANGLE = 30;
const MOST_VERTICES = 60000;
const OUTLINE_WAIT = 0.4;
// Not outlined: the earthworks and areas (they are the ground), drawings and sections.
const NOT_OUTLINED = new Set( [ 'excavation', 'stockpile', 'flatten', 'laydown', 'markup', 'section', 'row' ] );
// An item's body, outlined, by the names its kind's meshes (or the groups they're in) go by: a pour's
// concrete (concrete.js: outlined even while it's only formed, where it's going), an existing
// structure's and an extruded pour's body, a manhole's structure.
const BODIES = new Set( [ 'concrete', 'existing', 'extrude', 'structure' ] );
// A trench's pipe, duct bank or library model in it (trenches.js names them), not its bedding or boxes.
const TRENCH_BODY = /^(pipe:|duct bank|model:)/;
// What of an item is outlined: your own models and library items whole; of a kind, its body alone.
export function isBody( entry, object ) {

	if ( ! entry.kind ) return true;
	if ( entry.kind === 'trench' ) return TRENCH_BODY.test( object.name );
	for ( let o = object; o && o !== entry.pivot; o = o.parent ) if ( BODIES.has( o.name ) ) return true;
	return false;

}

const outlineMaterial = new LineBasicMaterial( { color: OUTLINE_COLOUR, transparent: true, opacity: OUTLINE_OPACITY, depthTest: false, depthWrite: false } );

// tiles: Google's (or null); getGround(): the ground's objects (the map or a blank site's ground, and
// the earthworks); models; controls (WalkController); layers (the Show panel); scene; onUpdate; toast.
export function setUpSeeBelow( { tiles = null, getGround, models, controls, layers = null, scene, onUpdate, toast = () => {} } ) {

	let on = false;
	let dirty = true;
	// Whether anything placed reaches below the ground: the Show panel's row and the Controls' I are
	// listed only then (or while it's on).
	let anyBelow = false;
	let wait = 0;
	const outlines = new Group();
	outlines.name = 'below-ground outlines';
	outlines.renderOrder = 10;
	outlines.visible = false;
	scene.add( outlines );
	// entry -> its outline (a Group of LineSegments), kept until it changes.
	const made = new Map();

	// The ground's materials, see-through or as they were (kept on the material to put back).
	const seeThrough = ( material, through ) => {

		if ( through && ! material.userData.seeBelow ) {

			material.userData.seeBelow = { transparent: material.transparent, opacity: material.opacity, depthWrite: material.depthWrite, side: material.side };
			Object.assign( material, { transparent: true, opacity: Math.min( material.opacity, GROUND_OPACITY ), depthWrite: false } );
			if ( material.isMeshStandardMaterial || material.isMeshBasicMaterial || material.isMeshLambertMaterial || material.isMeshPhongMaterial ) material.side = DoubleSide;
			material.needsUpdate = true;

		} else if ( ! through && material.userData.seeBelow ) {

			Object.assign( material, material.userData.seeBelow );
			delete material.userData.seeBelow;
			material.needsUpdate = true;

		}

	};
	const groundMaterials = ( root, through ) => root.traverse( object => {

		if ( object.isMesh || object.isLine ) for ( const material of [ object.material ].flat() ) if ( material ) seeThrough( material, through );

	} );
	const applyGround = () => {

		for ( const root of getGround() ) groundMaterials( root, on );

	};
	tiles?.addEventListener( 'load-model', ( { scene: tile } ) => {

		if ( on ) groundMaterials( tile, true );

	} );

	// Whether an object is part of the ground.
	const isGround = object => {

		const roots = getGround();
		for ( let o = object; o; o = o.parent ) if ( roots.includes( o ) ) return true;
		return false;

	};
	// Flying, the camera passes through the ground; walking, it stands on it as ever.
	const previous = controls?.passThrough ?? null;
	if ( controls ) controls.passThrough = hit => ( on && controls.mode === 'fly' && isGround( hit.object ) ) || !! previous?.( hit );

	// --- the outlines --------------------------------------------------------------------------------

	const _box = new Box3();
	const _centre = new Vector3();
	const groundAt = ( x, z ) => {

		const y = models.originalHeight?.( x, z );
		return Number.isFinite( y ) ? y : null;

	};
	const candidates = () => models.entries.filter( entry => ! entry.placing && ! entry.hidden && entry.pivot.visible && ! models.isHidden?.( entry ) && ! NOT_OUTLINED.has( entry.kind ) );
	// Below the ground: its box's bottom under the ground at its middle.
	const below = entry => {

		_box.setFromObject( entry.pivot );
		if ( _box.isEmpty() ) return false;
		_box.getCenter( _centre );
		const ground = groundAt( _centre.x, _centre.z );
		return ground !== null && _box.min.y < ground - BELOW;

	};
	const outlineOf = entry => {

		const group = new Group();
		group.name = `outline of ${ entry.state?.name ?? 'an item' }`;
		entry.pivot.updateWorldMatrix( true, true );
		entry.pivot.traverse( object => {

			if ( ! object.isMesh || object.isInstancedMesh || ! object.visible || ! object.geometry?.attributes?.position ) return;
			if ( object.geometry.attributes.position.count > MOST_VERTICES || ! isBody( entry, object ) ) return;
			const lines = new LineSegments( new EdgesGeometry( object.geometry, EDGE_ANGLE ), outlineMaterial );
			lines.matrixAutoUpdate = false;
			lines.matrix.copy( object.matrixWorld );
			lines.renderOrder = 10;
			lines.raycast = () => {};
			group.add( lines );

		} );
		return group;

	};
	const drop = entry => {

		const group = made.get( entry );
		if ( ! group ) return;
		group.traverse( o => o.isLineSegments && o.geometry.dispose() );
		outlines.remove( group );
		made.delete( entry );

	};
	const remake = () => {

		dirty = false;
		const keep = new Set( candidates().filter( below ) );
		anyBelow = keep.size > 0;
		for ( const entry of [ ...made.keys() ] ) if ( ! keep.has( entry ) ) drop( entry );
		for ( const entry of keep ) {

			if ( made.has( entry ) ) continue;
			const group = outlineOf( entry );
			made.set( entry, group );
			outlines.add( group );

		}

	};
	for ( const type of [ 'add', 'remove', 'change', 'hide', 'visibility' ] ) models.addEventListener?.( type, ( { entry } = {} ) => {

		if ( entry ) drop( entry );
		else for ( const e of [ ...made.keys() ] ) drop( e );
		dirty = true;

	} );
	onUpdate?.( dt => {

		wait -= dt ?? 0;
		if ( ! dirty || wait > 0 ) return;
		wait = OUTLINE_WAIT;
		if ( on ) return remake();
		// Off, only whether there's anything below (no outlines made).
		dirty = false;
		anyBelow = candidates().some( below );

	} );

	// --- switching it ----------------------------------------------------------------------------------

	const set = ( value, say ) => {

		value = !! value;
		if ( value === on ) return;
		on = value;
		models.seeBelow = on;
		applyGround();
		outlines.visible = on;
		dirty = true;
		wait = 0;
		if ( on ) remake();
		document.body.classList.toggle( 'see-below', on );
		if ( say ) toast( on
			? `See below ground: the ground is see-through, and what's below it outlined${ api.outlined ? ` (${ api.outlined })` : '' }. Flying goes through it. I puts it back`
			: 'The ground is solid again' );

	};

	let starting = true;
	if ( layers ) layers.addLayer( SEE_BELOW_LAYER, {
		name: 'Solid ground',
		count: () => anyBelow || on ? true : 0,
		setShown: () => set( ! layers.isLayerShown( SEE_BELOW_LAYER ), ! starting ),
	} );
	starting = false;

	const api = {
		get on() {

			return on;

		},
		// Whether anything placed reaches below the ground (as of the last change).
		get anyBelow() {

			return anyBelow;

		},
		// How many items are outlined below the ground now.
		get outlined() {

			return [ ...made.values() ].filter( group => group.children.length ).length;

		},
		set( value ) {

			if ( layers ) layers.setLayerShown( SEE_BELOW_LAYER, ! value );
			else set( value, true );

		},
		toggle() {

			api.set( ! on );

		},
		// For tests: the outlines made now, whatever the wait.
		refresh() {

			if ( on ) remake();

		},
	};

	window.addEventListener( 'keydown', e => {

		if ( e.code !== 'KeyI' || e.repeat || isTyping( e ) || e.ctrlKey || e.metaKey || e.altKey ) return;
		if ( controls?.plan ) return;
		api.toggle();

	} );

	return api;

}
