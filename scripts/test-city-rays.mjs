// Whether rays ask the right squares (src/drive-app/city/nearby.js): the same hits as asking every
// one of them, in a built place. node scripts/test-city-rays.mjs [query] (needs a dev server: PORT).
import { createRequire } from 'node:module';

const { chromium, devices } = createRequire( import.meta.url )( 'playwright' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
try {

	const page = await ( await browser.newContext( { ...devices[ 'iPhone 14' ], defaultBrowserType: undefined } ) ).newPage();
	page.on( 'pageerror', err => console.log( 'page error:', err.message ) );
	await page.goto( `http://localhost:${ process.env.PORT ?? 5341 }/city/?${ process.argv[ 2 ] ?? '' }` );
	await page.waitForFunction( () => window.cityDrive?.city, null, { timeout: 200000 } );
	const result = await page.evaluate( () => {

		const { city, driver } = window.cityDrive;
		const root = city.colliders, fast = root.raycast;
		if ( ! Object.hasOwn( root, 'raycast' ) ) return { bad: 'no squares filed' };
		const caster = new driver.raycaster.constructor(), V = caster.ray.origin.constructor;
		const took = [ 0, 0 ], N = 1500;
		let bad = 0, hits = 0;
		const cast = way => {

			if ( way ) root.raycast = fast; else delete root.raycast;
			const began = performance.now(), found = caster.intersectObject( root, true );
			took[ way ] += performance.now() - began;
			return found.map( hit => hit.distance.toFixed( 4 ) + hit.object.uuid ).sort().join();

		};
		for ( let i = 0; i < N; i ++ ) {

			const down = i % 2, turn = Math.random() * 7;
			const from = new V( ( Math.random() - 0.5 ) * 3000, down ? 80 : 1 + Math.random() * 30, ( Math.random() - 0.5 ) * 3000 );
			caster.set( from, down ? new V( 0, - 1, 0 ) : new V( Math.sin( turn ), 0, Math.cos( turn ) ) );
			caster.far = down ? 1000 : 2 + Math.random() * 60;
			cast( 0 );
			const all = cast( 0 ), near = cast( 1 );
			if ( all ) hits ++;
			if ( all !== near ) bad ++;

		}
		return { rays: N, hits, bad, everySquareMs: took[ 0 ] / N / 2, filedMs: took[ 1 ] / N };

	} );
	console.log( JSON.stringify( result ) );
	if ( result.bad ) process.exitCode = 1;

} finally { await browser.close(); }
