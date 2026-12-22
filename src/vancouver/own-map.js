import {
	BufferAttribute,
	BufferGeometry,
	CircleGeometry,
	DataTexture,
	EventDispatcher,
	Fog,
	Group,
	LineSegments,
	LinearFilter,
	LinearMipmapLinearFilter,
	Matrix4,
	Mesh,
	MeshLambertMaterial,
	NearestFilter,
	RedFormat,
	SRGBColorSpace,
	Texture,
	Vector3,
	Vector4,
} from 'three';
import { useFastRaycast } from '../raycast.js';
import { CREDITS } from './credits.js';
import { TILE, frameOf, tileOf } from './frame.js';
import { createMaterials } from './materials.js';

// Our own Vancouver (docs/vancouver.md), as World Drive Build's map: made from the City of
// Vancouver's open data, OpenStreetMap and Canada's 1 m lidar (scripts/vancouver/), and drawn here.
//
// It stands in for Google's tiles (world.js's createGoogleTiles) wherever the app takes `tiles`, and
// answers to as much of 3d-tiles-renderer's TilesRenderer as the app uses: its group, root,
// visibleTiles, activeTiles and loadProgress; update(), forEachLoadedModel(), registerPlugin() and
// getAttributions(); and the load-model, tile-visibility-change, dispose-model and update-before
// events. So pits cut it, flatten areas press it, see below ground sees through it and you walk on it
// just as on Google's.
//
// What Google calls a tile is here a piece of one of our 500 m tiles (pieces.js): its ground from
// afar and close up, its buildings, its trees, its streets. Each is fetched and made in a worker as
// the camera comes near, and dropped once it's well away. Under them all is the whole map from afar,
// which isn't drawn (or walked on) where a tile's own ground is.

// How near (m) a tile has to be for each of its pieces, on a computer and on a phone or tablet.
const REACH = {
	full: { ground: 2300, buildings: 2300, trees: 1700, 'near-ground': 330, 'near-trees': 260, street: 420, fine: 850, finest: 110 },
	lite: { ground: 1300, buildings: 1300, trees: 800, 'near-ground': 160, 'near-trees': 110, street: 220, fine: 0, finest: 0 },
};
// Pictures' sizes (pixels a side): a tile's from afar, the same nearer (within `fine`), a near
// tile's quarters, and the quarters the camera is over (within `finest`).
const SIZES = { full: { far: 512, fine: 1024, near: 1024, finest: 2048 }, lite: { far: 256, fine: 256, near: 512, finest: 512 } };
// A piece is let go this much further off than it was asked for.
const LEAVE = 1.25;
// How far out (m) the finer ground's heights can be trusted, as Google's tiles' geometric error says it.
const ERRORS = { 'near-ground': 0.5, ground: 6, far: 60 };
const ORDER = [ 'ground', 'near-ground', 'buildings', 'near-trees', 'trees', 'street' ];
const LOOK = 0.15; // s between looks at what's wanted
const FOG = [ 4000, 24000 ];
const CELL = 250;

export class OwnMap extends EventDispatcher {

	// site: { lat, lon }; scene for its haze; base: where the tiles are; onError( error ) when none load.
	constructor( { site, camera, renderer, scene = null, base = '/vancouver/', lite = isLite(), onError = () => {} } ) {

		super();
		this.isOwnMap = true;
		this.camera = camera;
		this.group = new Group();
		this.group.name = 'our own Vancouver';
		// (As 3d-tiles-renderer's group has: flatten.js presses the ground through it.)
		this.group.matrixWorldInverse = new Matrix4();
		this.root = null;
		this.visibleTiles = new Set();
		this.activeTiles = new Set();
		this.plugins = [];
		this.site = frameOf( site.lat, site.lon );
		// The ground at the site point (m above sea level, CGVD2013), once it's read: the scene's level 0.
		this.level = null;
		this.base = new URL( base, document.baseURI ).href;
		this.reach = lite ? REACH.lite : REACH.full;
		this.sizes = lite ? SIZES.lite : SIZES.full;
		this.pieces = new Map(); // key -> piece
		this.onError = onError;
		this.anisotropy = Math.min( 8, renderer.capabilities.getMaxAnisotropy() );
		this.wait = 0;
		this.last = performance.now();
		this.failures = new Map(); // a piece's key -> how many times running it's failed
		this.eye = new Vector3();
		this.fog = scene ? scene.fog = new Fog( 0xc6d8e4, ...FOG ) : null;
		this.crew = new Crew( Math.max( 1, Math.min( lite ? 2 : 4, ( navigator.hardwareConcurrency ?? 4 ) - 1 ) ) );
		this.ready = this.start();

	}

	// Opened, tried again a little later each time it can't be.
	async start() {

		for ( let tries = 1; ; tries ++ ) {

			try {

				return await this.open();

			} catch ( error ) {

				this.onError( { tile: null, error } );
				await new Promise( resolve => setTimeout( resolve, Math.min( 12000, 4000 * tries ) ) );

			}

		}

	}

	async open() {

		const res = await fetch( `${ this.base }index.json` );
		if ( ! res.ok ) throw new Error( `the map's index answered ${ res.status }` );
		this.index = await res.json();
		const [ i0, j0, i1, j1 ] = this.index.range;
		this.range = [ i0, j0, i1 - i0 + 1, j1 - j0 + 1 ];
		this.known = new Map( this.index.tiles.map( ( [ i, j, low, high, buried ] ) => [ `${ i }_${ j }`, { i, j, low, high, buried: !! buried } ] ) );
		const drawn = new DataTexture( new Uint8Array( this.range[ 2 ] * this.range[ 3 ] ), this.range[ 2 ], this.range[ 3 ], RedFormat );
		drawn.unpackAlignment = 1;
		drawn.minFilter = drawn.magFilter = NearestFilter;
		drawn.needsUpdate = true;
		this.drawn = drawn;
		this.materials = createMaterials( { loaded: { value: drawn }, range: new Vector4( ...this.range ) } );
		const [ i, j ] = tileOf( this.site.x, this.site.y );
		const { level } = await this.ask( { what: 'level', i, j, x: this.site.x - i * TILE, y: this.site.y - j * TILE } );
		this.level = level;
		// (+X west, +Z north: geo.js.)
		this.group.position.set( this.site.x, - level, - this.site.y );
		this.group.updateMatrixWorld( true );
		this.group.matrixWorldInverse.copy( this.group.matrixWorld ).invert();
		this.root = { own: true };
		this.dispatchEvent( { type: 'load-root-tileset' } );
		this.loadFar();

	}

	// Something made by a worker (pieces.js).
	ask( request, rank = 0 ) {

		return this.crew.ask( { ...request, base: this.base }, rank );

	}

	async loadFar() {

		const piece = this.pieces.get( 'far' ) ?? { key: 'far', what: 'far', far: true };
		this.pieces.set( 'far', piece );
		try {

			const { blocks, towers, bridges } = await this.ask( { what: 'far', i: 0, j: 0 } );
			piece.failed = false;
			const scene = new Group();
			for ( const block of blocks ) scene.add( new Mesh( geometryOf( block ), this.materials.far ) );
			// A little lower than the tiles' own ground, which covers its ragged edge.
			scene.position.y = - 1.2;
			if ( towers ) {

				const mesh = new Mesh( geometryOf( towers ), this.materials.far );
				mesh.userData.standing = true;
				scene.add( mesh );

			}

			// The long bridges whole, whatever tiles are near (up with the tiles' own level).
			const whole = [ [ bridges.decks, this.materials.buildings ], [ bridges.frames, this.materials.plain ] ].filter( ( [ data ] ) => data ).map( ( [ data, material ] ) => new Mesh( geometryOf( data ), material ) );
			for ( const mesh of whole ) {

				mesh.position.y = 1.2;
				mesh.userData.standing = true;
				mesh.userData.deck = true;
				scene.add( mesh );

			}

			// Beyond the map: level country, lost in the haze.
			const rim = new Mesh( new CircleGeometry( 60000, 48 ).rotateX( - Math.PI / 2 ), new MeshLambertMaterial( { color: 0x7f8b78, name: 'vancouver rim' } ) );
			rim.position.y = - 12;
			scene.add( rim );
			this.show( piece, scene );
			rim.raycast = () => {};
			for ( const mesh of scene.children ) if ( mesh !== rim && ! whole.includes( mesh ) ) this.passThroughDrawn( mesh );

		} catch ( error ) {

			// The near map does without it meanwhile.
			piece.failed = true;
			piece.tries = ( piece.tries ?? 0 ) + 1;
			setTimeout( () => this.loadFar(), Math.min( 12000, 3000 * piece.tries ) );
			this.onError( { tile: piece, error } );

		}

	}

	// The map from afar isn't there to stand on or hit where a tile's own ground is drawn.
	passThroughDrawn( mesh ) {

		const { raycast } = mesh;
		const [ i0, j0, w, h ] = this.range;
		const at = new Vector3();
		mesh.raycast = ( raycaster, hits ) => {

			const mine = [];
			raycast.call( mesh, raycaster, mine );
			for ( const hit of mine ) {

				this.group.worldToLocal( at.copy( hit.point ) );
				const i = Math.floor( - at.x / TILE ) - i0, j = Math.floor( at.z / TILE ) - j0;
				if ( ! ( i >= 0 && j >= 0 && i < w && j < h && this.drawn.image.data[ j * w + i ] ) ) hits.push( hit );

			}

		};

	}

	// ---------- what's wanted, and getting it ----------

	update() {

		this.dispatchEvent( { type: 'update-before' } );
		const now = performance.now();
		const dt = ( now - this.last ) / 1000;
		this.last = now;
		this.wait -= dt;
		if ( ! this.root || this.wait > 0 ) return;
		this.wait = LOOK;
		this.look();

	}

	look() {

		const { camera, reach, sizes } = this;
		camera.getWorldPosition( this.eye );
		this.group.worldToLocal( this.eye );
		const x = - this.eye.x, y = this.eye.z;
		// How wide the camera sees, against this app's usual view: a plan view from far up is as close
		// as what it shows is small.
		const e = camera.projectionMatrix.elements;
		const flat = e[ 15 ] === 1;
		const zoom = Math.abs( 1 / e[ 5 ] ) / 0.7;
		if ( this.fog ) [ this.fog.near, this.fog.far ] = flat ? [ 1e7, 1e8 ] : [ FOG[ 0 ] + Math.max( 0, this.eye.y ) * 3, FOG[ 1 ] + Math.max( 0, this.eye.y ) * 6 ];
		const facing = camera.getWorldDirection( new Vector3() );

		const far = Math.max( reach.ground, reach.buildings ) * LEAVE;
		const [ ci, cj ] = tileOf( x, y );
		const span = Math.ceil( far / TILE );
		const seen = new Set();
		for ( let j = cj - span; j <= cj + span; j ++ ) for ( let i = ci - span; i <= ci + span; i ++ ) {

			const info = this.known.get( `${ i }_${ j }` );
			if ( ! info ) continue;
			const dx = Math.max( i * TILE - x, 0, x - ( i + 1 ) * TILE ), dy = Math.max( j * TILE - y, 0, y - ( j + 1 ) * TILE );
			const up = flat ? zoom : Math.max( 0, this.eye.y - info.high ) * zoom;
			const d = Math.hypot( dx, dy, up );
			// What's behind waits for what's ahead.
			const ahead = ( ( i + 0.5 ) * TILE - x ) * - facing.x + ( ( j + 0.5 ) * TILE - y ) * facing.z;
			const rank = d + ( ahead < - 300 ? 900 : 0 );
			for ( const what of ORDER ) {

				const key = `${ what }:${ i }_${ j }`;
				const piece = this.pieces.get( key );
				if ( d < reach[ what ] ) {

					seen.add( key );
					if ( ! piece ) this.load( { key, what, i, j, info }, rank + ORDER.indexOf( what ) * 60 );
					else if ( piece.request ) piece.request.rank = rank + ORDER.indexOf( what ) * 60;

				} else if ( piece && d < reach[ what ] * LEAVE ) seen.add( key );

			}

			this.sharpen( i, j, d, x, y, up, sizes );

		}

		for ( const [ key, piece ] of this.pieces ) if ( ! seen.has( key ) && ! piece.far ) this.drop( piece );
		this.settle();

	}

	async load( piece, rank ) {

		this.pieces.set( piece.key, piece );
		const { what, i, j } = piece;
		const size = what === 'ground' ? this.sizes.far : this.sizes.near;
		piece.request = this.crew.request( { what, i, j, size, base: this.base }, rank );
		try {

			const made = await piece.request.done;
			piece.request = null;
			if ( this.pieces.get( piece.key ) !== piece ) return freed( made );
			this.build( piece, made );
			this.failures.delete( piece.key );

		} catch ( error ) {

			piece.request = null;
			if ( error === GIVEN_UP ) return;
			// Tried again when it's next looked for, a little later each time it fails.
			piece.failed = true;
			const failures = ( this.failures.get( piece.key ) ?? 0 ) + 1;
			this.failures.set( piece.key, failures );
			setTimeout( () => this.pieces.get( piece.key ) === piece && this.pieces.delete( piece.key ), Math.min( 12000, 3000 * failures ) );
			this.onError( { tile: piece, error } );

		}

	}

	build( piece, made ) {

		const { what, i, j } = piece;
		const scene = new Group();
		scene.position.set( - i * TILE, 0, j * TILE );
		const { materials } = this;
		const add = ( data, material, standing = false ) => {

			if ( ! data ) return null;
			const mesh = new Mesh( geometryOf( data ), material );
			if ( standing ) mesh.userData.standing = true;
			scene.add( mesh );
			return mesh;

		};

		if ( what === 'ground' ) {

			const mesh = add( made.mesh, materials.ground( this.texture( made.picture ) ) );
			piece.cells = [ { mesh, x0: 0, y0: 0, span: TILE, size: this.sizes.far } ];
			add( made.water, materials.water );

		} else if ( what === 'near-ground' ) {

			piece.cells = made.cells.map( ( { a, b, mesh, picture } ) => ( { mesh: add( mesh, materials.ground( this.texture( picture ) ) ), x0: a * CELL, y0: b * CELL, span: CELL, size: this.sizes.near } ) );
			add( made.water, materials.water );

		} else if ( what === 'buildings' ) {

			for ( const mesh of made.meshes ) add( mesh, materials.buildings, true );
			const decks = add( made.decks, materials.buildings, true );
			if ( decks ) decks.userData.deck = true;

		} else if ( what === 'trees' || what === 'near-trees' ) {

			// Leaves don't stop you, and nothing's set down on them.
			for ( const mesh of made.meshes ) {

				const trees = add( mesh, materials.leaves, true );
				if ( trees ) Object.assign( trees.userData, { passable: true, trees: { ...mesh.trees, down: new Map() } } );

			}

		} else if ( what === 'street' ) {

			add( made.mesh, materials.plain, true );
			if ( made.wires ) {

				const geometry = new BufferGeometry().setAttribute( 'position', new BufferAttribute( made.wires.position, 3 ) );
				const wires = new LineSegments( geometry, materials.wires );
				wires.raycast = () => {};
				wires.userData.standing = true;
				scene.add( wires );

			}

		}

		this.show( piece, scene );

	}

	texture( picture ) {

		const texture = new Texture( picture );
		texture.colorSpace = SRGBColorSpace;
		// A picture made in a worker comes top row first, as its uv has it (ground.js).
		texture.flipY = false;
		texture.anisotropy = this.anisotropy;
		texture.magFilter = LinearFilter;
		texture.minFilter = LinearMipmapLinearFilter;
		texture.needsUpdate = true;
		texture.onUpdate = () => {

			picture.close?.();
			texture.onUpdate = null;

		};
		return texture;

	}

	// The pictures under and near the camera painted finer, and coarser again once it's gone by.
	sharpen( i, j, d, x, y, up, sizes ) {

		for ( const what of [ 'ground', 'near-ground' ] ) {

			const piece = this.pieces.get( `${ what }:${ i }_${ j }` );
			for ( const cell of piece?.cells ?? [] ) {

				if ( cell.painting || ( what === 'ground' && piece.covered ) ) continue;
				const [ cx, cy ] = [ i * TILE + cell.x0, j * TILE + cell.y0 ];
				const near = Math.hypot( Math.max( cx - x, 0, x - cx - cell.span ), Math.max( cy - y, 0, y - cy - cell.span ), up );
				const [ small, large, reach ] = what === 'ground' ? [ sizes.far, sizes.fine, this.reach.fine ] : [ sizes.near, sizes.finest, this.reach.finest ];
				const size = near < reach ? large : near > reach * LEAVE + 30 ? small : cell.size;
				if ( size === cell.size ) continue;
				cell.painting = true;
				this.ask( { what: 'paint', i, j, x0: cell.x0, y0: cell.y0, span: cell.span, size }, near + 200 ).then( ( { picture } ) => {

					cell.painting = false;
					if ( this.pieces.get( piece.key ) !== piece ) return picture.close?.();
					cell.size = size;
					const { material } = cell.mesh;
					material.map.dispose();
					material.map = this.texture( picture );
					this.dispatchEvent( { type: 'needs-render' } );

				}, () => {

					cell.painting = false;

				} );

			}

		}

	}

	// ---------- what's drawn ----------

	// A piece made: told of as a tile loaded, then drawn unless a finer one is.
	show( piece, scene ) {

		piece.scene = scene;
		piece.geometricError = ERRORS[ piece.what ] ?? 0.5;
		piece.engineData = { scene };
		scene.name = piece.key;
		useFastRaycast( scene );
		scene.traverse( object => {

			object.userData.tile = piece;
			if ( object.userData.passable ) object.raycast = () => {};

		} );
		this.group.add( scene );
		scene.updateMatrixWorld( true );
		this.group.remove( scene );
		this.dispatchEvent( { type: 'load-model', scene, tile: piece } );
		this.settle();

	}

	// A tile's ground close up in place of the same from afar, and its whole trees of its plain ones.
	settle() {

		for ( const piece of this.pieces.values() ) {

			if ( ! piece.scene ) continue;
			const finer = piece.what === 'ground' ? 'near-ground' : piece.what === 'trees' ? 'near-trees' : null;
			piece.covered = !! finer && !! this.pieces.get( `${ finer }:${ piece.i }_${ piece.j }` )?.scene;
			this.draw( piece, ! piece.covered );

		}

	}

	draw( piece, on ) {

		if ( on === this.visibleTiles.has( piece ) ) return;
		if ( on ) {

			for ( const plugin of this.plugins ) plugin.setTileActive?.( piece, true );
			this.visibleTiles.add( piece );
			this.activeTiles.add( piece );
			this.group.add( piece.scene );
			piece.scene.updateMatrixWorld( true );

		} else {

			this.visibleTiles.delete( piece );
			this.activeTiles.delete( piece );
			this.group.remove( piece.scene );
			for ( const plugin of this.plugins ) plugin.setTileActive?.( piece, false );

		}

		if ( piece.what === 'ground' || piece.what === 'near-ground' ) this.markDrawn( piece );
		this.dispatchEvent( { type: 'tile-visibility-change', scene: piece.scene, tile: piece, visible: on } );
		this.dispatchEvent( { type: 'needs-render' } );

	}

	markDrawn( { i, j } ) {

		const [ i0, j0, w ] = this.range;
		const on = [ 'ground', 'near-ground' ].some( what => this.visibleTiles.has( this.pieces.get( `${ what }:${ i }_${ j }` ) ) ) ? 255 : 0;
		const k = ( j - j0 ) * w + i - i0;
		if ( this.drawn.image.data[ k ] === on ) return;
		this.drawn.image.data[ k ] = on;
		this.drawn.needsUpdate = true;

	}

	drop( piece ) {

		if ( piece.failed ) return;
		this.pieces.delete( piece.key );
		piece.request?.cancel();
		if ( ! piece.scene ) return;
		this.draw( piece, false );
		this.dispatchEvent( { type: 'dispose-model', scene: piece.scene, tile: piece } );
		piece.scene.traverse( object => {

			object.geometry?.dispose();
			if ( ! piece.cells?.some( cell => cell.mesh === object ) ) return;
			object.material.map?.dispose();
			object.material.dispose();

		} );

	}

	// ---------- as a TilesRenderer ----------

	get loadProgress() {

		if ( ! this.root ) return 0;
		let ready = 0;
		for ( const piece of this.pieces.values() ) if ( piece.scene || piece.failed ) ready ++;
		return this.pieces.size > 1 ? ready / this.pieces.size : 0;

	}

	registerPlugin( plugin ) {

		this.plugins.push( plugin );
		plugin.init?.( this );

	}

	forEachLoadedModel( fn ) {

		for ( const piece of this.pieces.values() ) if ( piece.scene ) fn( piece.scene, piece );

	}

	setResolutionFromRenderer() {}

	getAttributions() {

		return CREDITS.map( ( { text } ) => ( { type: 'string', value: text } ) );

	}

	// Whether the map's data has this scene place's tile, and the tile's own numbers.
	tileAt( x, z ) {

		const [ i, j ] = tileOf( this.site.x - x, this.site.y + z );
		return this.known?.get( `${ i }_${ j }` ) ?? null;

	}

	// The ground's level above the sea (m, CGVD2013) at a height in the scene.
	elevationOf( y ) {

		return this.level === null ? null : y + this.level;

	}

}

// A phone or a tablet, or little memory: smaller pictures and less of the city at once.
function isLite() {

	return window.matchMedia?.( '(pointer: coarse)' ).matches && Math.min( window.innerWidth, window.innerHeight ) < 900 || ( navigator.deviceMemory ?? 8 ) < 4;

}

export function geometryOf( { position, normal, colour, wall, uv, index } ) {

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
	geometry.setAttribute( 'normal', new BufferAttribute( normal, 4, true ) );
	if ( colour ) geometry.setAttribute( 'color', new BufferAttribute( linear( colour ), 4, true ) );
	if ( wall ) geometry.setAttribute( 'wall', new BufferAttribute( wall, 4 ) );
	if ( uv ) geometry.setAttribute( 'uv', new BufferAttribute( uv, 2 ) );
	geometry.setIndex( new BufferAttribute( index, 1 ) );
	return geometry;

}

// Colours are picked as they look (sRGB); a mesh's corners are taken as light (linear).
const LINEAR = Uint8Array.from( { length: 256 }, ( _, k ) => Math.round( 255 * ( k / 255 <= 0.04045 ? k / 255 / 12.92 : ( ( k / 255 + 0.055 ) / 1.055 ) ** 2.4 ) ) );
function linear( colour ) {

	for ( let k = 0; k < colour.length; k ++ ) if ( k % 4 !== 3 ) colour[ k ] = LINEAR[ colour[ k ] ];
	return colour;

}

function freed( made ) {

	made?.picture?.close?.();
	for ( const cell of made?.cells ?? [] ) cell.picture.close?.();

}

const GIVEN_UP = new Error( 'no longer wanted' );

// The workers. Each tile always goes to the same one, which keeps what it has read of it; each is
// given one thing to do at a time, the most wanted of what's asked of it.
class Crew {

	constructor( size ) {

		this.next = 1;
		this.hands = Array.from( { length: size }, () => {

			const hand = { worker: null, waiting: [], doing: null };
			this.start( hand );
			return hand;

		} );

	}

	start( hand ) {

		const worker = hand.worker = new Worker( new URL( './tile-worker.js', import.meta.url ), { type: 'module' } );
		let answered = false;
		worker.onmessage = ( { data: { result, error } } ) => {

			answered = true;
			const { resolve, reject } = hand.doing;
			hand.doing = null;
			if ( error ) reject( new Error( error ) );
			else resolve( result );
			this.give( hand );

		};
		worker.onerror = event => {

			const error = new Error( event.message || 'the map\'s worker didn\'t load' );
			const job = hand.doing;
			hand.doing = null;
			if ( ! answered ) {

				// Its script never came: another is started for the next thing asked, and what was asked of
				// this one is asked again by whoever wanted it.
				worker.terminate();
				hand.worker = null;
				for ( const waiting of hand.waiting.splice( 0 ) ) waiting.reject( error );

			}

			job?.reject( error );
			this.give( hand );

		};

	}

	request( ask, rank ) {

		const hand = this.hands[ Math.abs( ask.i * 7 + ask.j * 3 ) % this.hands.length ];
		const job = { ask, rank };
		job.done = new Promise( ( resolve, reject ) => Object.assign( job, { resolve, reject } ) );
		job.cancel = () => {

			const k = hand.waiting.indexOf( job );
			if ( k >= 0 ) hand.waiting.splice( k, 1 )[ 0 ].reject( GIVEN_UP );

		};
		hand.waiting.push( job );
		this.give( hand );
		return job;

	}

	ask( ask, rank ) {

		return this.request( ask, rank ).done;

	}

	give( hand ) {

		if ( hand.doing || ! hand.waiting.length ) return;
		let best = 0;
		hand.waiting.forEach( ( job, k ) => job.rank < hand.waiting[ best ].rank && ( best = k ) );
		const job = hand.waiting.splice( best, 1 )[ 0 ];
		hand.doing = job;
		if ( ! hand.worker ) this.start( hand );
		hand.worker.postMessage( { id: this.next ++, ...job.ask } );

	}

}
