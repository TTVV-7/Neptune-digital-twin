// A picture of some of the kerb's things (new-york-kit.js, paris-kit.js, lamp-posts.js) side by side in the studio's light:
// node scripts/new-york/things.mjs out.jpg guimard wallace morris0 lamp_paris … (the studio running: studio.mjs)
import { createRequire } from 'node:module';
const { chromium } = createRequire( import.meta.url )( 'playwright' );
const [ out, ...names ] = process.argv.slice( 2 ), PORT = Number( process.env.STUDIO_PORT ?? 5330 ) + 1;
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const page = await browser.newPage( { viewport: { width: 1500, height: 800 } } );
page.on( 'pageerror', err => console.log( 'error', err.message ) );
page.on( 'console', m => m.type() === 'error' && console.log( m.text().slice( 0, 500 ) ) );
await page.goto( `http://localhost:${ PORT }/scripts/new-york/things.html?names=${ names.join() }` );
await page.waitForFunction( () => window.done, null, { timeout: 60000 } );
console.log( JSON.stringify( await page.evaluate( () => window.done ) ) );
await page.screenshot( { path: out, type: 'jpeg', quality: 90 } );
await browser.close();
