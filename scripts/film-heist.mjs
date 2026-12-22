// A few seconds of Hometown Heist (/heist/) as a tall film, frame by frame, the robot driving:
// node scripts/film-heist.mjs <out.mp4> <lat,lon,name> <day|dusk|night> [seconds] [skip seconds] [seed]
// It starts once the police are close behind and the car's moving well.
// Needs the dev server: npm run dev:drive -- --port 5199
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { robot } from './heist-robot.mjs';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const [ out, spot, hour = 'day', secs = '5', skip = '6', seed = '1' ] = process.argv.slice( 2 ), [ lat, lon, name ] = spot.split( ',' );
const browser = await chromium.launch( { args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const page = await ( await browser.newContext( { viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 } ) ).newPage();
page.on( 'pageerror', e => console.log( 'PAGE ERROR', e.message ) );
await page.addInitScript( s => { Math.random = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul( s ^ s >>> 15, 1 | s ); t = t + Math.imul( t ^ t >>> 7, 61 | t ) ^ t; return ( ( t ^ t >>> 14 ) >>> 0 ) / 4294967296; }; }, Number( seed ) );
await page.goto( `http://localhost:${ process.env.SHOTS_PORT ?? 5199 }/heist/index.html?place=${ lat },${ lon }&name=${ encodeURIComponent( name ) }&hour=${ hour }` );
await page.waitForFunction( () => window.heist?.ready, null, { timeout: 40000 } );
await page.evaluate( robot );
await page.evaluate( () => { document.getElementById( 'pause' ).style.display = 'none'; window.heist.byHand(); window.heist.begin(); } );
await page.evaluate( async skip => { for ( let t = 0; t < skip || t < 70 && ! ( window.heist.game.state.stars >= 2 && window.heist.game.state.nearest < 45 && Math.hypot( window.heist.game.you.vx, window.heist.game.you.vy ) > 14 ); ) { window.heist.frame( 1 / 30 ); if ( window.heist.mode !== 'loading' ) t += 1 / 30; await new Promise( r => setTimeout( r, window.heist.mode === 'loading' ? 20 : 4 ) ); } }, Number( skip ) );
const film = spawn( 'ffmpeg', [ '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '30', out ], { stdio: [ 'pipe', 'inherit', 'inherit' ] } );
for ( let n = 0; n < secs * 30; n ++ ) { await page.evaluate( () => window.heist.frame( 1 / 30 ) ); film.stdin.write( await page.screenshot( { type: 'jpeg', quality: 95 } ) ); }
console.log( name, JSON.stringify( await page.evaluate( () => ( { cash: window.heist.game.state.cash, stars: window.heist.game.state.stars, over: window.heist.game.state.over } ) ) ) );
film.stdin.end();
await new Promise( r => film.on( 'close', r ) );
await browser.close();
