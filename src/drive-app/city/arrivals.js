import { BackSide, DoubleSide, FrontSide, Frustum, Matrix4, MeshDepthMaterial, WebGLRenderTarget } from 'three';

// What comes into view while you drive, let onto the graphics card a little at a time. A new square is 50 to
// 100 MB of points: sent in the one frame it was first drawn in, with any shader it's the first to use, it
// held that frame up for a quarter of a second to a second, just when going fast. So:
// - each frame has so many bytes to spend (`purse`), and what doesn't fit waits for the next: the nearest
//   first (tiles.js's squares, by its own update), or in turn (unveil(), for the rest);
// - shaders are made beforehand, off to the side (ready()).

// Bytes a frame may send: a few milliseconds' worth.
const EACH = { small: 1.5e6, large: 3e6 };
// How long (ms) to wait for a shader before drawing with it all the same.
const PATIENCE = 6000;

// The side a shadow's drawn from, as three.js's own shadow pass has it.
const SHADOW_SIDE = { [ FrontSide ]: BackSide, [ BackSide ]: FrontSide, [ DoubleSide ]: DoubleSide };

// The bytes a shape holds.
export const bytesOf = geometry => [ ...Object.values( geometry.attributes ), geometry.index ].reduce( ( sum, a ) => sum + ( ( a?.array ?? a?.data?.array )?.byteLength ?? 0 ), 0 );

// Shaders made beforehand, side by side where the browser can (where it can't, asking only puts a complaint in
// its console): a promise of them made.
export function compile( renderer, object, camera, scene = null ) {

	if ( renderer.extensions.has( 'KHR_parallel_shader_compile' ) ) return renderer.compileAsync( object, camera, scene );
	renderer.compile( object, camera, scene );
	return Promise.resolve();

}

/**
 * @param into the render target the city's drawn into, asked for as it's needed (a shader depends on it)
 */
export function createArrivals( { renderer, scene, camera, into = () => null, small = false } ) {

	// (view: on a phone, what the camera sees. It can't hold what's behind you as well, so only what's in view is
	// sent there: tiles.js.)
	const purse = { left: Infinity, view: small ? new Frustum() : null }, seen = new Matrix4(), each = small ? EACH.small : EACH.large;
	const queue = [], sent = new WeakSet();
	let shown = [];

	// One mesh of each sort there is among an object's: a shader goes by the material and what the shape has.
	function sorts( object ) {

		const found = new Map();
		object.traverse( o => {

			if ( ! o.isMesh && ! o.isPoints && ! o.isLine && ! o.isSprite ) return;
			for ( const material of [ o.material ].flat() ) {

				const key = [ material.uuid, !! o.isInstancedMesh, !! o.isBatchedMesh, !! o.instanceColor, o.receiveShadow, ...Object.keys( o.geometry?.attributes ?? {} ) ].join();
				if ( ! found.has( key ) ) found.set( key, o );

			}

		} );
		return [ ...new Set( found.values() ) ];

	}

	// The same meshes as the shadow pass draws them: three.js makes those shaders itself, as each is first
	// drawn, and its compile() leaves them out. A material just like the one it'll use asks for the same shader,
	// and is kept so that the shader is. (Neither fog nor surroundings: the shadow pass has none.)
	const casting = new Map(), plain = Object.create( scene, { fog: { value: null, writable: true }, environment: { value: null, writable: true }, background: { value: null, writable: true } } );
	let shadowed = null;
	function casters( object ) {

		const found = [];
		if ( ! renderer.shadowMap.enabled ) return found;
		object.traverse( o => {

			if ( ! o.castShadow || ! ( o.isMesh || o.isPoints || o.isLine ) ) return;
			for ( const material of [ o.material ].flat() ) {

				const side = material.shadowSide ?? SHADOW_SIDE[ material.side ], special = o.customDepthMaterial;
				const cut = material.alphaToCoverage ? 0.5 : material.alphaTest, { map = null, alphaMap = null } = material;
				const key = [ special?.uuid, side, map?.channel, alphaMap?.channel, cut > 0, !! o.isInstancedMesh, !! o.isBatchedMesh, !! o.instanceColor, !! o.isSkinnedMesh, Object.keys( o.geometry?.morphAttributes ?? {} ).length, ...Object.keys( o.geometry?.attributes ?? {} ) ].join();
				if ( casting.has( key ) ) continue;
				// (three.js gives a mesh's own shadow material the same picture and cut too.)
				const depth = Object.assign( special ?? new MeshDepthMaterial(), { side, map, alphaMap, alphaTest: cut } );
				casting.set( key, depth );
				found.push( Object.create( o, { material: { value: depth } } ) );

			}

		} );
		return found;

	}

	// The shaders of some meshes begun, side by side: a promise of them all made.
	function begin( some, target, where ) {

		const before = renderer.getRenderTarget();
		try {

			renderer.setRenderTarget( target );
			return compile( renderer, { traverse: fn => some.forEach( fn ), traverseVisible() {} }, camera, where );

		} finally { renderer.setRenderTarget( before ); }

	}

	const own = {
		purse,
		// Every shadow's shader an object needs, begun: a promise.
		shadows( object ) {

			const some = casters( object );
			return some.length ? begin( some, shadowed ??= new WebGLRenderTarget( 1, 1 ), plain ) : Promise.resolve();

		},
		// At the start of each frame. free: nothing's to be held back (the cover's up).
		tick( free = false ) {

			purse.left = free ? Infinity : each;
			purse.view?.setFromProjectionMatrix( seen.multiplyMatrices( camera.projectionMatrix, camera.matrixWorldInverse ) );
			for ( const o of shown ) o.frustumCulled = true;
			shown = [];
			while ( queue.length && purse.left > 0 ) {

				const { o, done } = queue.shift();
				if ( o ) own.show( o );
				done?.();

			}

		},
		// A mesh let into view, and what it takes off the purse. (Drawn once wherever it is, so it isn't left to
		// be sent with all the others when you next look round.)
		show( o ) {

			let bytes = o.instanceMatrix ? o.instanceMatrix.array.byteLength + ( o.instanceColor?.array.byteLength ?? 0 ) : 0;
			if ( o.geometry && ! sent.has( o.geometry ) ) { sent.add( o.geometry ); bytes += bytesOf( o.geometry ); }
			purse.left -= bytes;
			o.layers.enable( 0 );
			if ( ! small && purse.left < Infinity && o.frustumCulled ) { o.frustumCulled = false; shown.push( o ); }

		},
		// An object's shaders made, and its pictures sent (not with shadersOnly), before it's drawn. pause(): a breath, false to give up.
		async ready( object, pause, { shadersOnly = false } = {} ) {

			const meshes = sorts( object ), pictures = new Set(), dark = casters( object );
			if ( ! shadersOnly ) for ( const o of meshes ) for ( const material of [ o.material ].flat() ) for ( const value of Object.values( material ) ) if ( value?.isTexture && ! value.isRenderTargetTexture && value.image && ! sent.has( value ) ) pictures.add( value );
			for ( const picture of pictures ) {

				sent.add( picture );
				renderer.initTexture( picture );
				if ( ! await pause() ) return false;

			}

			for ( const [ all, target, where ] of [ [ dark, shadowed ??= new WebGLRenderTarget( 1, 1 ), plain ], [ meshes, into(), scene ] ] ) for ( let i = 0; i < all.length; i += 4 ) {

				const made = begin( all.slice( i, i + 4 ), target, where );
				await Promise.race( [ made, new Promise( done => setTimeout( done, PATIENCE ) ) ] );
				if ( ! await pause() ) return false;

			}

			return true;

		},
		// An object that's in the scene but hidden (its `visible`), brought into view bit by bit.
		async unveil( object, pause ) {

			const meshes = [];
			object.traverse( o => { if ( o.isMesh || o.isPoints || o.isLine || o.isSprite ) { o.layers.disable( 0 ); meshes.push( o ); } } );
			object.visible = true;
			// (Whatever goes wrong with its shaders, it's drawn.)
			try { if ( ! await own.ready( object, pause ) ) return false; } catch ( err ) { console.warn( 'City Drive: shaders not readied', err?.message ?? err ); }
			for ( const o of meshes ) queue.push( { o } );
			await new Promise( done => queue.push( { done } ) );
			return true;

		},
	};
	return own;

}
