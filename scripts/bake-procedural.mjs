// Bakes items built in code (src/procedural.js) to .glb, so they can be touched up in Blender
// (scripts/blender-touchup.py) and served from public/library like a downloaded model.
//
//   node scripts/bake-procedural.mjs <id> [<id> ...] [--out dir]
//
// Each item is built in headless Chromium against the dev server, exactly as the app builds it,
// and written with three's GLTFExporter: at its real size in metres, front facing -Z, standing
// on y = 0, with its materials, colours and drawn sign textures. Writes <out>/<id>.glb (out
// defaults to the current directory). `npm run touchup` uses this, then Blender, then compresses.
//
// Also exports openBakery(), the browser session the touch-up reuses to render thumbnails.
//
// Needs Playwright with Chromium.

import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );

// The swiftshader flags make-build-catalog.mjs uses, so WebGL works headless.
const GL_ARGS = [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ];

export async function openBakery( { port = Number( process.env.TEST_VITE_PORT ) || 5187 } = {} ) {

	const { chromium } = require( 'playwright' );
	const vite = await startVite( port );
	let browser;
	try {

		browser = await chromium.launch( { args: GL_ARGS } );

	} catch {

		browser = await chromium.launch( { args: GL_ARGS, executablePath: '/opt/pw-browsers/chromium' } );

	}

	const page = await browser.newPage();
	await page.goto( `${ vite.base }/?prompt` );
	await page.evaluate( async () => {

		const three = await import( '/node_modules/three/build/three.module.js' );
		const { GLTFExporter } = await import( '/node_modules/three/examples/jsm/exporters/GLTFExporter.js' );
		const { GLTFLoader } = await import( '/node_modules/three/examples/jsm/loaders/GLTFLoader.js' );
		const { MeshoptDecoder } = await import( '/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js' );
		const { buildProcedural, PROCEDURAL_ITEMS } = await import( '/src/procedural.js' );
		const toBase64 = bytes => {

			let s = '';
			for ( let i = 0; i < bytes.length; i += 0x8000 ) s += String.fromCharCode( ...bytes.subarray( i, i + 0x8000 ) );
			return btoa( s );

		};

		const fromBase64 = b64 => Uint8Array.from( atob( b64 ), c => c.charCodeAt( 0 ) );
		const loader = new GLTFLoader().setMeshoptDecoder( MeshoptDecoder );

		// One renderer for thumbnails, lit as the sidebar lights built-in items' thumbnails (sidebar.js).
		let renderer = null, scene, camera;
		function stage( size ) {

			if ( ! renderer ) {

				renderer = new three.WebGLRenderer( { antialias: true, alpha: true, preserveDrawingBuffer: true } );
				scene = new three.Scene();
				scene.add( new three.HemisphereLight( 0xffffff, 0x667066, 2 ) );
				const sun = new three.DirectionalLight( 0xffffff, 2 );
				sun.position.set( - 3, 5, - 4 );
				scene.add( sun );
				camera = new three.PerspectiveCamera( 30, 1, 0.01, 1000 );

			}

			renderer.setSize( size, size );

		}

		window.bakery = {
			items: () => PROCEDURAL_ITEMS.map( ( { id, name, category, keywords, rowLength } ) => ( { id, name, category, keywords, rowLength } ) ),
			async bake( id ) {

				const group = buildProcedural( id );
				group.updateMatrixWorld( true );
				const box = new three.Box3().setFromObject( group );
				const size = box.getSize( new three.Vector3() );
				const glb = await new GLTFExporter().parseAsync( group, { binary: true, onlyVisible: true } );
				return { glb: toBase64( new Uint8Array( glb ) ), size: [ size.x, size.y, size.z ], min: [ box.min.x, box.min.y, box.min.z ] };

			},
			// A thumbnail of a .glb (front -Z, at scale 1): three-quarter view from the front-left,
			// slightly above, as the sidebar draws built-in items.
			async thumbnail( b64, size = 256 ) {

				stage( size );
				const gltf = await loader.parseAsync( fromBase64( b64 ).buffer, '' );
				const object = gltf.scene;
				scene.add( object );
				const box = new three.Box3().setFromObject( object );
				const center = box.getCenter( new three.Vector3() );
				const radius = box.getSize( new three.Vector3() ).length() / 2;
				const distance = radius / Math.sin( camera.fov * Math.PI / 360 ) * 1.05;
				camera.position.copy( center ).add( new three.Vector3( - 0.6, 0.45, - 0.75 ).normalize().multiplyScalar( distance ) );
				camera.lookAt( center );
				camera.updateProjectionMatrix();
				renderer.render( scene, camera );
				const url = renderer.domElement.toDataURL( 'image/png' );
				scene.remove( object );
				return url.slice( url.indexOf( ',' ) + 1 );

			},
			// A sheet to compare two versions of an item: rows before and after, columns front, side,
			// three-quarter and a close-up, lit as the app lights the site (world.js addLights), each beside the
			// 1.75 m worker. A version is { procedural: id } or { glb: base64, scale, front }.
			async compare( versions, labels, tile = [ 480, 360 ] ) {

				const [ w, h ] = tile;
				const r = new three.WebGLRenderer( { antialias: true, preserveDrawingBuffer: true } );
				r.setSize( w, h );
				const s = new three.Scene();
				s.background = new three.Color( 0xbfd9ee );
				s.add( new three.HemisphereLight( 0xffffff, 0x556655, 1.5 ) );
				const sun = new three.DirectionalLight( 0xffffff, 2 );
				sun.position.set( - 300, 800, 600 );
				s.add( sun );
				const ground = new three.Mesh( new three.PlaneGeometry( 400, 400 ), new three.MeshStandardMaterial( { color: 0x9a9a8e, roughness: 1 } ) );
				ground.rotation.x = - Math.PI / 2;
				ground.position.y = - 0.002;
				s.add( ground );
				const cam = new three.PerspectiveCamera( 30, w / h, 0.01, 2000 );
				const yaw = { '-z': 0, '+z': Math.PI, '+x': Math.PI / 2, '-x': - Math.PI / 2 };
				const sheet = document.createElement( 'canvas' );
				sheet.width = w * 4;
				sheet.height = h * versions.length;
				const ctx = sheet.getContext( '2d' );
				// The last is a close-up of the three-quarter view, to see edges and shading.
				const views = [ [ 'front', new three.Vector3( 0, 0.12, - 1 ), 1 ], [ 'side', new three.Vector3( 1, 0.12, 0 ), 1 ], [ 'three-quarter', new three.Vector3( - 0.6, 0.45, - 0.75 ), 1 ], [ 'close-up', new three.Vector3( - 0.6, 0.45, - 0.75 ), 0.35 ] ];
				for ( const [ row, version ] of versions.entries() ) {

					let content;
					if ( version.procedural ) content = buildProcedural( version.procedural );
					else {

						content = ( await loader.parseAsync( fromBase64( version.glb ).buffer, '' ) ).scene;
						content.scale.setScalar( version.scale ?? 1 );
						content.rotation.y = yaw[ version.front ] ?? 0;

					}

					// Centred on its footprint, standing on the ground, as models.js places it.
					const holder = new three.Group();
					holder.add( content );
					holder.updateMatrixWorld( true );
					const box = new three.Box3().setFromObject( holder );
					const c = box.getCenter( new three.Vector3() );
					content.position.x -= c.x;
					content.position.z -= c.z;
					content.position.y -= box.min.y;
					const figure = buildProcedural( 'worker-standing' );
					const size = box.getSize( new three.Vector3() );
					figure.position.set( - size.x / 2 - 0.6, 0, - size.z / 2 + 0.3 );
					s.add( holder, figure );
					const all = new three.Box3().setFromObject( holder ).union( new three.Box3().setFromObject( figure ) );
					const center = all.getCenter( new three.Vector3() );
					const radius = all.getSize( new three.Vector3() ).length() / 2;
					const itemCenter = new three.Box3().setFromObject( holder ).getCenter( new three.Vector3() );
					for ( const [ col, [ , dir, zoom ] ] of views.entries() ) {

						const distance = radius / Math.sin( cam.fov * Math.PI / 360 ) * 1.02 * zoom;
						const target = zoom < 1 ? itemCenter : center;
						cam.position.copy( target ).add( dir.clone().normalize().multiplyScalar( distance ) );
						cam.lookAt( target );
						r.render( s, cam );
						ctx.drawImage( r.domElement, col * w, row * h );

					}

					s.remove( holder, figure );
					ctx.font = 'bold 18px sans-serif';
					ctx.fillStyle = '#102030';
					ctx.fillText( labels?.[ row ] ?? ( row ? 'after' : 'before' ), 8, row * h + 22 );

				}

				r.dispose();
				const url = sheet.toDataURL( 'image/png' );
				return url.slice( url.indexOf( ',' ) + 1 );

			},
		};

	} );

	return {
		page,
		items: () => page.evaluate( () => window.bakery.items() ),
		async bake( id ) {

			const { glb, size, min } = await page.evaluate( id => window.bakery.bake( id ), id );
			return { glb: Buffer.from( glb, 'base64' ), size, min };

		},
		async thumbnail( glb, size = 256 ) {

			return Buffer.from( await page.evaluate( ( [ b64, size ] ) => window.bakery.thumbnail( b64, size ), [ Buffer.from( glb ).toString( 'base64' ), size ] ), 'base64' );

		},
		// versions: [ { procedural: id } | { glb: Buffer, scale, front } ]; a PNG sheet as a Buffer.
		async compare( versions, labels ) {

			const plain = versions.map( v => v.glb ? { ...v, glb: Buffer.from( v.glb ).toString( 'base64' ) } : v );
			return Buffer.from( await page.evaluate( ( [ v, l ] ) => window.bakery.compare( v, l ), [ plain, labels ] ), 'base64' );

		},
		async close() {

			await browser.close();
			vite.stop();

		},
	};

}

if ( import.meta.url === pathToFileURL( process.argv[ 1 ] ).href ) {

	const { values, positionals } = parseArgs( { allowPositionals: true, options: { out: { type: 'string', default: '.' } } } );
	if ( ! positionals.length ) {

		console.error( 'Usage: node scripts/bake-procedural.mjs <id> [<id> ...] [--out dir]' );
		process.exit( 1 );

	}

	const out = resolve( values.out );
	mkdirSync( out, { recursive: true } );
	const bakery = await openBakery();
	try {

		for ( const id of positionals ) {

			const { glb, size } = await bakery.bake( id );
			writeFileSync( join( out, `${ id }.glb` ), glb );
			console.log( `${ id }: ${ size.map( v => v.toFixed( 2 ) ).join( ' × ' ) } m (x, y, z), ${ Math.round( glb.length / 1024 ) } KB` );

		}

	} finally {

		await bakery.close();

	}

}
