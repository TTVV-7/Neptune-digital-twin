import './city-map.css';
import { Color, EventDispatcher, Fog, Group, Matrix4, Raycaster, Vector3 } from 'three';
import { useFastRaycast } from '../raycast.js';
import { frameOf, mapAt } from '../vancouver/frame.js';
import { Buried } from '../vancouver/buried.js';
import { cityTone } from '../drive-app/city/grade.js';
import { heightHaze } from '../drive-app/city/haze.js';
import { nightLights } from '../drive-app/city/lighting.js';
import { skyEnvironment } from '../drive-app/city/sky.js';
import { facadeSun } from '../drive-app/city/walls.js';
import { GROUND, loadGround } from '../drive-app/city/ground-materials.js';
import { placeLook } from '../drive-app/city/looks.js';
import { addLandmarks, buildCity, openCityKit, roadGrid } from '../drive-app/city/build.js';
import { buildPlace } from '../drive-app/city/place.js';
import { makePlace, stopMaking, warmUp } from '../drive-app/city/square-maker.js';
import { raiseParts } from '../drive-app/city/square-shapes.js';
import { slowly } from '../drive-app/city/slices.js';
import { tileCity } from '../drive-app/city/tiles.js';
import { createOutskirts } from '../drive-app/city/outskirts.js';
import { furnishSquare, plantSquare, rideIn } from '../drive-app/city/dress.js';
import { loadProps } from '../drive-app/city/props.js';
import { loadModels } from '../drive-app/city/models.js';
import { seaMoves, waterTime } from '../drive-app/city/water.js';
import { hideWhereDug } from './dug.js';

// The city, World Drive Build's map: City Drive's own cities (src/drive-app/city/), built from the open
// maps for wherever the site is, in place of Google's 3D tiles. See docs/city-map.md.
//
// It answers to as much of 3d-tiles-renderer's TilesRenderer as the app uses, as vancouver/own-map.js
// does: so pits cut it, flatten areas press it, see below ground sees through it and you walk on it.
// What Google calls a tile is here one mesh of a square of ground, street or buildings some 400 m
// wide (tiles.js cuts them so). What's set out many times over (trees, lamps, parked cars) isn't a tile:
// it's drawn beside them, can't be hit, and is gone from wherever the ground's been dug or flattened (dug.js).
//
// The square round the site is built first, in the background (square-maker.js), and the squares round
// that one as the camera nears them (outskirts.js). In Vancouver and Surrey the cities' own buried pipes
// are under it all (vancouver/buried.js, utilities.js), at their depth under this ground.

const SKY = new Color( 0xdde8ef );
const RANGE = { full: 2600, lite: 1200 }; // m drawn
const LOOK = 0.15; // s between looks at what's near
// What's ground, of all there is to hit: the rest stands on it (nothing snaps to it).
const GROUND_MESHES = /^(land|roads|paths|sidewalks|plazas|water|ponds)$/;
const LYING = /^(land|roads|paths|sidewalks|plazas|water|ponds|lines|crossings|curbs|gutters|pitches|beds|aprons)$/;
// Nobody drives here: what the squares' things ask of a ride (dress.js).
const NOBODY = { active: false, speed: 0, heading: 0, course: 0, front: 0, rear: 0, width: 0, length: 0, y: - 1e6, east: 1e7, north: 1e7, grounded: false, aircraft: null, power: null };
const R = 6371008.8;
const DOWN = new Vector3( 0, - 1, 0 ), _from = new Vector3();
// The groups a square's trees and street things hang in.
const DRESSING = new Set( [ 'planted', 'near things', 'trees' ] );

export const CITY_CREDITS = [
	{ text: '© OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' },
	{ text: 'Overture Maps Foundation', href: 'https://docs.overturemaps.org/attribution/' },
	{ text: 'Elevation: Mapzen Terrain Tiles', href: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md' },
];

export class CityMap extends EventDispatcher {

	// site: { lat, lon, name }; lights: { hemisphere, sun } (world.js); onError( { tile, error } ).
	constructor( { site, camera, renderer, scene, lights = null, lite = isLite(), onError = () => {} } ) {

		super();
		this.isOwnMap = true;
		this.isCityMap = true;
		this.place = { lat: site.lat, lon: site.lon, name: site.name ?? 'Site', asItLies: true };
		this.camera = camera;
		this.renderer = renderer;
		this.lite = lite;
		this.range = lite ? RANGE.lite : RANGE.full;
		this.onError = onError;
		this.group = new Group();
		this.group.name = 'the city';
		this.group.matrixWorldInverse = new Matrix4();
		this.root = null;
		this.visibleTiles = new Set();
		this.activeTiles = new Set();
		this.plugins = [];
		this.ray = new Raycaster();
		this.pieces = new Map(); // mesh -> piece
		this.squares = [];
		this.stage = { share: 0, saying: 'Fetching the map' };
		this.eye = { position: new Vector3() };
		this.last = performance.now();
		this.wait = 0;

		// What's buried, where a city's own records say (Vancouver, Surrey).
		const survey = mapAt( site );
		this.buried = survey ? new Buried( { site: frameOf( site.lat, site.lon, survey ), map: survey } ) : null;
		this.credits = [ ...CITY_CREDITS, ...( survey?.credits ?? [] ).filter( c => ! /OpenStreetMap/.test( c.text ) ) ];

		// Its light: the sun its walls' shadows are drawn for, its sky and its haze.
		heightHaze( { sun: facadeSun, thickness: lite ? 0.35 : 0.4 } );
		nightLights();
		renderer.toneMapping = cityTone();
		scene.fog = new Fog( SKY, this.range * 0.4, this.range );
		this.fog = scene.fog;
		if ( lights ) {

			lights.hemisphere.intensity = 1.1;
			lights.sun.intensity = 3;
			lights.sun.color.set( 0xfff0dc );
			lights.sun.position.copy( facadeSun ).multiplyScalar( 1000 );

		}

		this.sky = skyEnvironment( renderer, { horizon: SKY, sun: facadeSun.toArray() } );
		scene.environment = this.sky.texture;
		scene.environmentIntensity = 0.55;
		scene.add( this.sky.dome );
		this.sky.dome.raycast = () => {};

		this.ready = this.open().catch( error => {

			console.error( error );
			this.failed = true;
			this.onError( { tile: null, error } );

		} );

	}

	// Whose else it turns out to be made from: ' · ' between each, as City Drive has them.
	credit( text ) {

		const added = text.split( ' · ' ).map( part => part.trim() ).filter( part => part && ! /^(Map data|Elevation)/.test( part ) && ! this.credits.some( c => c.text === part ) );
		if ( added.length ) this.credits = [ ...this.credits, ...added.map( text => ( { text } ) ) ];

	}

	say( share, saying ) {

		this.stage = { share, saying };
		this.dispatchEvent( { type: 'progress', share, saying } );

	}

	async open() {

		const { place } = this;
		const lookOf = city => placeLook( place.lat, place.lon, city.raised, city.dry );
		// The trees and the street things, meanwhile.
		const kinds = loadProps().catch( () => null ), models = this.lite ? Promise.resolve( null ) : loadModels( { place: true } ).catch( () => null );
		warmUp();
		const progress = ( share, label ) => this.say( share * 0.45, label );
		let map, shapes;
		const make = () => { const making = makePlace( place, progress, lookOf ); shapes = making.shapes; return making.map; };
		map = await make().catch( error => { if ( error.noWorker || error.message === 'stopped' ) throw error; return make(); } ).catch( error => {

			if ( ! error.noWorker ) throw error;
			shapes = null;
			return buildPlace( { ...place, decodeElevation: elevationPicture, progress } );

		} );
		const { city } = map, look = lookOf( city );
		this.city = city;
		this.credit( city.credit ?? '' );
		openCityKit( city );
		if ( GROUND ) await loadGround();
		this.say( 0.5, 'Raising the buildings' );
		const made = await Promise.resolve( shapes ).catch( error => { console.warn( 'City map: shaping it on the page', error?.message ?? error ); if ( this.lite ) stopMaking(); return null; } );
		const pause = async () => { await breath(); return true; };
		const built = made ? await slowly( raiseParts( city, made, { look, sea: true } ), { pause } ) : buildCity( city, { look } );
		this.built = built;
		this.say( 0.8, 'Laying the streets' );
		await addLandmarks( city, built.colliders, built.heightAt );

		// (+X west, +Z north: geo.js.) Its metres are a round earth's: stretched to the real one's, 0.3% at most.
		const p = place.lat * Math.PI / 180, degree = Math.PI / 180 * R;
		this.stretch = {
			east: ( 111412.84 * Math.cos( p ) - 93.5 * Math.cos( 3 * p ) + 0.118 * Math.cos( 5 * p ) ) / ( degree * ( city.cos ?? Math.cos( p ) ) ),
			north: ( 111132.954 - 559.822 * Math.cos( 2 * p ) + 1.175 * Math.cos( 4 * p ) ) / degree,
		};
		// Level 0 is the ground as it's drawn at the site point: a street lies a little over the land. (Set
		// before the squares are cut: they stay where they are from then on.)
		this.base = built.heightAt( 0, 0 );
		built.group.updateMatrixWorld( true );
		this.base = topOf( this.ray, [ built.colliders ], 0, this.base, 0 ) ?? this.base;
		this.group.scale.set( this.stretch.east, 1, this.stretch.north );
		this.group.position.y = - this.base;
		this.group.add( built.group );
		this.group.updateMatrixWorld( true );
		this.group.matrixWorldInverse.copy( this.group.matrixWorld ).invert();

		const cull = tileCity( built.group, { skip: new Set( [ 'far', 'water' ] ) } );
		useFastRaycast( built.colliders );
		const roadsNear = roadGrid( { roads: city.roads } );
		const core = { dx: 0, dy: 0, group: built.group, colliders: built.colliders, cull, heightAt: built.heightAt, core: true, square: { city, footprints: built.footprints, at: built.heightAt, onWalk: built.onWalk, crossings: built.crossings, under: built.under, roadsNear, town: built.paving } };
		const shared = {};
		built.group.traverse( o => { if ( o.isMesh && [ 'roads', 'sidewalks', 'plazas', 'land' ].includes( o.name ) && ! Array.isArray( o.material ) ) shared[ o.name ] ??= o.material; } );
		this.squares.push( core );
		this.root = { own: true };
		this.dispatchEvent( { type: 'load-root-tileset' } );
		this.take( core );
		this.buried?.open( ( x, z ) => this.groundAt( x, z ), ( x, z ) => this.surfaceAt( x, z ) ).catch( error => console.warn( 'City map: no pipes', error ) );
		this.say( 0.9, 'Planting the trees' );

		// Trees, lamps, yards, bridges' piers; then the parked cars, shopfronts and gardens.
		const kit = { kinds: await kinds, models: await models, crowd: null, grass: null, lights: null, trees: true, onHit: () => {} };
		const makers = [ ...new Set( ( kit.models?.credits ?? [] ).filter( c => ! c.own ).map( c => c.author ) ) ];
		if ( makers.length ) this.credit( `Street models: ${ makers.join( ', ' ) } (Sketchfab, CC BY 4.0)` );
		try {

			if ( kit.kinds ) core.planted = await plantSquare( core.square, { ...kit, look, pause, parent: holder( built.group, 'planted' ) } );
			if ( core.planted ) kit.wild = { thin: core.planted.props.thin, most: { tree: this.lite ? 5000 : 14000, shrub: 5000, grass: 4000, rock: 2000 } };
			this.dress( core );
			if ( core.planted && kit.models ) core.near = await furnishSquare( core.square, core.planted, { ...kit, look, small: this.lite, walk: shared.sidewalks, parent: holder( built.group, 'near things' ), pause } );
			this.dress( core );

		} catch ( error ) {

			console.warn( 'City map: left plain', error );

		}

		// The country past it, a square at a time.
		if ( city.ground.moved ) this.outskirts = createOutskirts( {
			data: city, scene: this.group, look, shared, small: this.lite, decodeElevation: elevationPicture,
			dress: () => kit.kinds ? kit : null,
			prepare: group => group && this.take( { group, colliders: group.getObjectByName( 'ground' ) } ),
			onDrop: tile => this.leave( tile.group ),
		} );
		this.done = true;
		this.say( 1, '' );

	}

	// ---------- its pieces ----------

	// A square's meshes, told of as tiles loaded. Only its colliders can be hit.
	take( { group, colliders } ) {

		group.raycast = ( raycaster, hits ) => {

			raycaster.intersectObject( colliders, true, hits );
			return false;

		};
		group.updateMatrixWorld( true );
		group.traverse( mesh => {

			if ( ! mesh.isMesh || mesh.isInstancedMesh || mesh.isBatchedMesh || this.pieces.has( mesh ) ) return;
			this.piece( mesh );

		} );
		this.dispatchEvent( { type: 'needs-render' } );

	}

	piece( mesh ) {

		const piece = { key: `${ mesh.name }:${ mesh.id }`, what: mesh.name, scene: mesh, geometricError: 0.5, engineData: { scene: mesh } };
		mesh.userData.tile = piece;
		// (Every material here is other squares' too.)
		for ( const material of [ mesh.material ].flat() ) { material.userData.shared = true; keyed( material ); }
		if ( ! GROUND_MESHES.test( mesh.name ) ) mesh.userData.standing = true;
		if ( ! LYING.test( mesh.name ) ) mesh.userData.tall = true;
		this.pieces.set( mesh, piece );
		this.dispatchEvent( { type: 'load-model', scene: mesh, tile: piece } );
		for ( const plugin of this.plugins ) plugin.setTileActive?.( piece, true );
		this.visibleTiles.add( piece );
		this.activeTiles.add( piece );
		this.dispatchEvent( { type: 'tile-visibility-change', scene: mesh, tile: piece, visible: true } );

	}

	// What's planted and furnished: not there to hit, and gone where the ground's dug.
	dress( { group } ) {

		if ( ! this.mask ) return;
		group.traverse( o => { if ( o.isInstancedMesh || o.isBatchedMesh || ( o.isMesh && ! this.pieces.has( o ) ) ) for ( const material of [ o.material ].flat() ) hideWhereDug( material, this.mask ); } );

	}

	// Where the earthworks are (terrain.js's mask), for what's planted.
	setMask( mask ) {

		this.mask = mask;
		for ( const square of this.squares ) this.dress( square );

	}

	// Seen through (see-below.js): what's planted and furnished, and the sea lying under the whole city,
	// would only be in the way of what's under it.
	setBelow( on ) {

		this.below = on;
		const tell = group => {

			for ( const child of group.children ) if ( DRESSING.has( child.name ) ) child.visible = ! on;
			const sea = group.getObjectByName( 'ground' )?.getObjectByName( 'water' );
			if ( sea ) sea.visible = ! on;

		};
		for ( const { group } of [ ...this.squares, ...this.outskirts?.ready ?? [] ] ) tell( group );

	}

	leave( group ) {

		group?.traverse( mesh => {

			const piece = this.pieces.get( mesh );
			if ( ! piece ) return;
			this.pieces.delete( mesh );
			this.visibleTiles.delete( piece );
			this.activeTiles.delete( piece );
			this.dispatchEvent( { type: 'dispose-model', scene: mesh, tile: piece } );

		} );

	}

	// ---------- each frame ----------

	update() {

		this.dispatchEvent( { type: 'update-before' } );
		const now = performance.now(), dt = Math.min( 0.1, ( now - this.last ) / 1000 );
		this.last = now;
		waterTime.value += dt;
		const { camera, eye, sky } = this;
		camera.getWorldPosition( eye.position );
		sky.dome.position.copy( eye.position );
		// How far it's drawn: further from up high, and in a plan view, all of it.
		const flat = camera.projectionMatrix.elements[ 15 ] === 1, up = Math.max( 0, eye.position.y );
		const range = this.range + ( flat ? 1e5 : Math.min( 4000, up * 2.5 ) );
		if ( flat ) [ this.fog.near, this.fog.far ] = [ 1e7, 1e8 ];
		else [ this.fog.near, this.fog.far ] = [ range * 0.4, range ];
		sky.dome.visible = ! flat;
		if ( ! this.root ) return;
		this.group.worldToLocal( eye.position );
		const { x, z } = eye.position, facing = camera.getWorldDirection( new Vector3() );
		const heading = Math.atan2( - facing.x, facing.z ) * 180 / Math.PI;
		for ( const square of this.squares ) {

			square.cull.update( eye.position, range );
			const { planted, near } = square;
			if ( ! planted ) continue;
			const ride = square.ride ??= rideIn( NOBODY, 0, 0 );
			planted.props.update( eye, ride, dt, - x, z );
			planted.signals?.update( eye.position, dt, now / 1000 );
			this.wait -= dt;
			if ( this.wait > 0 ) continue;
			this.wait = LOOK;
			planted.yards?.update( eye.position );
			for ( const name of [ 'models', 'streetlife', 'shops', 'gardens', 'rooftops', 'fronts' ] ) near?.[ name ]?.update?.( eye.position );

		}

		this.outskirts?.update( { east: - x, north: z, heading, speed: 0, flying: up > 60, driving: true, camera: eye, range, driver: NOBODY, dt, clock: now / 1000 } );
		if ( this.outskirts && this.mask ) for ( const tile of this.outskirts.ready ) {

			const stage = tile.near ? 2 : tile.planted ? 1 : 0;
			if ( tile.masked === stage ) continue;
			tile.masked = stage;
			this.dress( tile );

		}

		if ( this.below ) this.setBelow( true );
		seaMoves( eye, 0, { data: this.city }, this.outskirts, null, dt );

	}

	// ---------- as a TilesRenderer ----------

	get loadProgress() {

		return this.failed ? 1 : this.stage.share;

	}

	registerPlugin( plugin ) {

		this.plugins.push( plugin );
		plugin.init?.( this );

	}

	forEachLoadedModel( fn ) {

		for ( const [ mesh, piece ] of this.pieces ) fn( mesh, piece );

	}

	setResolutionFromRenderer() {}

	getAttributions() {

		return this.credits.map( ( { text } ) => ( { type: 'string', value: text } ) );

	}

	// The city's ground at a place in the scene (its height there), or null where it isn't built.
	groundAt( x, z ) {

		if ( ! this.built ) return null;
		const east = - x / this.stretch.east, north = z / this.stretch.north, half = this.city.size[ 0 ] / 2;
		const y = Math.abs( east ) < half && Math.abs( north ) < half ? this.built.heightAt( east, north ) : this.outskirts?.heightAt( east, north ) ?? null;
		return y === null ? null : y - this.base;

	}

	// The same, but of what's drawn on it: a street, a sidewalk.
	surfaceAt( x, z ) {

		const ground = this.groundAt( x, z );
		if ( ground === null ) return null;
		return topOf( this.ray, [ ...this.squares.map( square => square.colliders ), ...this.outskirts?.colliders() ?? [] ], x, ground, z ) ?? ground;

	}

	dispose() {

		this.outskirts?.dispose();
		stopMaking();

	}

}

// The height of the ground's own meshes at a place where the land is at `ground`, or null.
function topOf( ray, colliders, x, ground, z ) {

	ray.set( _from.set( x, ground + 1, z ), DOWN );
	ray.far = 3;
	const hit = ray.intersectObjects( colliders, true ).find( ( { object } ) => GROUND_MESHES.test( object.name ) );
	return hit ? hit.point.y : null;

}

function holder( parent, name ) {

	const group = new Group();
	group.name = name;
	parent.add( group );
	return group;

}

const breath = () => new Promise( resolve => setTimeout( resolve, 0 ) );

// A material's shader is made afresh for each change made to it since (terrain.js, underground.js,
// excavation-section.js): three.js would find the one made before, by the city's own name for it.
function keyed( material ) {

	if ( material.userData.keyed ) return;
	material.userData.keyed = true;
	const own = material.customProgramCacheKey;
	material.customProgramCacheKey = () => `${ own.call( material ) }|${ material.userData.twinCut ? 'c' : '' }${ material.userData.twinHoles ? 'h' : '' }`;

}

function isLite() {

	return window.matchMedia?.( '(pointer: coarse)' ).matches && Math.min( window.innerWidth, window.innerHeight ) < 900 || ( navigator.deviceMemory ?? 8 ) < 4;

}

// The elevation tiles' pictures, for building on the page where there's no worker to be had.
async function elevationPicture( url ) {

	const res = await fetch( url );
	if ( ! res.ok ) throw new Error( `elevation ${ res.status }` );
	const blob = await res.blob();
	const image = await createImageBitmap( blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } );
	const canvas = new OffscreenCanvas( image.width, image.height );
	const ctx = canvas.getContext( '2d', { willReadFrequently: true } );
	ctx.drawImage( image, 0, 0 );
	return { width: image.width, height: image.height, data: ctx.getImageData( 0, 0, image.width, image.height ).data, bytes: blob.size };

}
