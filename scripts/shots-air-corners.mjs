// Where each ride's jump light trails start (src/drive-air-trails.js's backCorners), drawn as two balls
// on it, seen from behind and from above: node scripts/shots-air-corners.mjs <out folder> [id ...]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { startVite } from './worker-harness.mjs';
import { WORKS_RIDES } from '../src/drive-app/catalog.js';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5541;
const [ , , out, ...wanted ] = process.argv;
mkdirSync( out, { recursive: true } );
const read = path => JSON.parse( readFileSync( new URL( path, import.meta.url ), 'utf8' ) );
const library = read( '../public/library/library.json' );
const rides = [ ...read( '../drive/public/cars/cars.json' ).map( c => ( { id: c.id } ) ), ...WORKS_RIDES.map( id => ( { id, item: library.find( i => i.id === id ) } ) ), ...( process.env.LIBRARY ?? '' ).split( ',' ).filter( Boolean ).map( id => ( { id, item: library.find( i => i.id === id ) } ) ) ].filter( r => ! wanted.length || wanted.includes( r.id ) );
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {

	const page = await browser.newPage();
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
	await page.goto( `http://127.0.0.1:${ PORT }/` );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	for ( const ride of rides ) try {

		const got = await page.evaluate( async ( { id, item } ) => {

			// (three as the page's own modules get it: its address is Vite's to choose.)
			const T = await import( ( await ( await fetch( '/src/drive-air-trails.js' ) ).text() ).match( /from\s*"([^"]*\/three[^"\/]*)"/ )[ 1 ] );
			const { backCorners } = await import( '/src/drive-air-trails.js' );
			const { models } = window.drive;
			let model;
			if ( item ) {

				const { frontToYaw } = await import( '/src/library.js' );
				const content = ( await models.loader.loadAsync( `/library/${ item.file }` ) ).scene;
				content.rotation.y = frontToYaw( item.front );
				model = new T.Group().add( content );
				model.scale.setScalar( item.scale ?? 1 );

			} else {

				const { loadCar, CARS } = await import( '/src/drive-app/cars.js' );
				const entry = ( await ( await fetch( '/cars/cars.json' ) ).json() ).find( i => i.id === id );
				model = await loadCar( models.loader, CARS.find( c => c.id === id ) ?? { id, name: id }, entry );

			}
			const pivot = new T.Group().add( model );
			pivot.updateMatrixWorld( true );
			const box = new T.Box3().setFromObject( pivot );
			model.position.x -= ( box.min.x + box.max.x ) / 2; model.position.z -= ( box.min.z + box.max.z ) / 2; model.position.y -= box.min.y;
			// (As big as it's driven.)
			const { rideFit } = await import( '/src/drive-app/ride-sizes.js' );
			const fit = rideFit( { id } );
			pivot.updateMatrixWorld( true );
			const d = box.getSize( new T.Vector3() );
			const began = performance.now();
			const corners = backCorners( pivot, fit );
			const ms = performance.now() - began;
			const scene = new T.Scene();
			scene.background = new T.Color( 0x8899aa );
			scene.add( pivot, new T.HemisphereLight( 0xffffff, 0x888888, 3 ) );
			for ( const corner of corners ) { const ball = new T.Mesh( new T.SphereGeometry( Math.max( 0.03, d.x * 0.03 ) ), new T.MeshBasicMaterial( { color: 0xff00ff } ) ); ball.position.set( corner.x, corner.y, corner.z ); scene.add( ball ); }
			const canvas = document.createElement( 'canvas' ), sheet = canvas.getContext( '2d' );
			canvas.width = 480; canvas.height = 200;
			const r = window.__r ??= new T.WebGLRenderer( { antialias: true, preserveDrawingBuffer: true } );
			r.setSize( 240, 200 );
			const reach = Math.max( d.x * 0.75, d.y * 0.9, d.z * 0.3 );
			const camera = new T.PerspectiveCamera( 35, 1.2, 0.05, 200 );
			camera.position.set( reach * 1.6, d.y * 0.5 + reach * 1.3, d.z / 2 + reach * 2.6 ); camera.lookAt( 0, d.y * 0.4, d.z * 0.3 );
			r.render( scene, camera ); sheet.drawImage( r.domElement, 0, 0, 240, 200 );
			camera.position.set( 0, d.y + reach * 3.6, d.z * 0.3 ); camera.up.set( 0, 0, - 1 ); camera.lookAt( 0, 0, d.z * 0.3 );
			r.render( scene, camera ); sheet.drawImage( r.domElement, 240, 0, 240, 200 );
			sheet.font = '13px sans-serif'; sheet.fillText( id, 4, 14 );
			return { png: canvas.toDataURL().split( ',' )[ 1 ], ms: Math.round( ms ), corners, half: d.x / 2, rear: d.z / 2, high: corners[ 0 ].y * fit };

		}, ride );
		writeFileSync( `${ out }/${ ride.id }.png`, Buffer.from( got.png, 'base64' ) );
		console.log( ride.id, `${ got.ms } ms, x ${ got.corners.map( c => c.x.toFixed( 2 ) ) } of ${ got.half.toFixed( 2 ) }, z ${ got.corners.map( c => c.z.toFixed( 2 ) ) } of ${ got.rear.toFixed( 2 ) }, ${ got.high.toFixed( 2 ) } m up` );

	} catch ( err ) { console.log( ride.id, String( err ).slice( 0, 300 ) ); }

} finally { await browser.close(); vite.kill?.() ?? vite.stop?.(); }
process.exit( 0 );
