// Pictures of Hometown Heist (/heist/) as it plays, by the robot: node scripts/shots-heist.mjs <dir> [phone] [lat,lon,name] [day|dusk|night] [seconds]
// Needs the dev server: npm run dev:drive -- --port 5199
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { robot } from './heist-robot.mjs';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const [ dir = 'shots-heist', ...rest ] = process.argv.slice( 2 ), phone = rest.includes( 'phone' ), hour = rest.find( a => /^(day|dusk|night)$/.test( a ) ) ?? 'day';
const spot = rest.find( a => a.includes( ',' ) ) ?? '38.7115,-9.1375,Lisbon', [ lat, lon, name ] = spot.split( ',' ), secs = Number( rest.find( a => /^\d+$/.test( a ) ) ?? 24 );
mkdirSync( dir, { recursive: true } );
const browser = await chromium.launch( { args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const page = await ( await browser.newContext( phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 } ) ).newPage();
page.on( 'pageerror', e => console.log( 'PAGE ERROR', e.message, e.stack?.split( '\n' )[ 1 ] ) );
page.on( 'console', m => { if ( m.type() === 'error' ) console.log( m.type(), m.text().slice( 0, 400 ) ); } );
const t0 = Date.now(), tag = `${ name.toLowerCase().replace( / /g, '-' ) }-${ hour }${ phone ? '-phone' : '' }`;
await page.goto( `http://localhost:${ process.env.SHOTS_PORT ?? 5199 }/heist/index.html?place=${ lat },${ lon }&name=${ encodeURIComponent( name ) }&hour=${ hour }` );
await page.waitForFunction( () => window.heist?.ready, null, { timeout: 40000 } );
console.log( 'drawn after', Date.now() - t0, 'ms' );
await page.waitForTimeout( 1500 );
await page.screenshot( { path: `${ dir }/${ tag }-0.png` } );
await page.evaluate( robot );
await page.evaluate( () => { window.heist.byHand(); window.heist.begin(); } );
for ( let n = 1; n <= 6; n ++ ) {

	const info = await page.evaluate( async secs => { for ( let t = 0; t < secs; t += 1 / 30 ) { window.heist.frame( 1 / 30 ); if ( window.heist.mode === 'loading' ) { t -= 1 / 30; await new Promise( r => setTimeout( r, 20 ) ); } else if ( Math.random() < 0.1 ) await new Promise( r => setTimeout( r, 8 ) ); } const { state: s, you } = window.heist.game; return { mode: window.heist.mode, cash: s.cash, stars: s.stars, bags: s.bags, hp: Math.round( you.hp ), over: s.over, time: Math.round( s.time ), smashed: s.smashed, wrecks: s.wrecks, cops: window.heist.game.cops.length, cars: window.heist.game.cars.length, people: window.heist.game.people.length, calls: window.heist.view.renderer.info.render.calls, tris: window.heist.view.renderer.info.render.triangles, v: Math.round( Math.hypot( you.vx, you.vy ) ) }; }, secs / 6 );
	console.log( JSON.stringify( info ) );
	await page.screenshot( { path: `${ dir }/${ tag }-${ n }.png` } );
	if ( info.over ) { await page.waitForTimeout( 1900 ); await page.screenshot( { path: `${ dir }/${ tag }-end.png` } ); break; }

}
await browser.close();
