// The 2D heists' cover pictures (drive/public/art/covers/, 800x300) and link cards (drive/public/og/,
// 1200x630), taken from the games as they play: node scripts/art-heist.mjs <out dir>, on the dev server
// (npm run dev:drive -- --port 5199). It takes several of each to choose from; keep the good ones by hand.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { robot } from './heist-robot.mjs';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const [ dir = 'art-heist', which = 'highway,hometown' ] = process.argv.slice( 2 ), base = `http://localhost:${ process.env.SHOTS_PORT ?? 5199 }`;
mkdirSync( dir, { recursive: true } );
const browser = await chromium.launch( { args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const SIZES = Object.fromEntries( Object.entries( { cover: [ 800, 300 ], card: [ 1200, 630 ] } ).filter( ( [ kind ] ) => ! process.env.KIND || kind === process.env.KIND ) );
for ( const game of which.split( ',' ) ) for ( const [ kind, [ width, height ] ] of Object.entries( SIZES ) ) {

	const page = await browser.newPage( { viewport: { width, height } } );
	page.on( 'pageerror', e => console.log( 'PAGE ERROR', e.message ) );
	await page.goto( game === 'highway' ? `${ base }/heist/highway/index.html` : `${ base }/heist/index.html?place=40.7577,-73.9857&name=New%20York` );
	// (The title over the link card only: a cover has its name put on it by the page.)
	const dress = title => page.evaluate( ( { title, kind } ) => { for ( const id of [ 'hud', 'title', 'end', 'ink' ] ) document.getElementById( id ).style.display = 'none'; if ( kind !== 'card' ) return; const h = Object.assign( document.createElement( 'h1' ), { innerHTML: `<span>${ title[ 0 ] }</span> <span>${ title[ 1 ] }</span>` } ); h.style.cssText = 'position:fixed;left:44px;bottom:38px;font-size:128px;z-index:9;filter:drop-shadow(7px 7px 0 #241d3d);-webkit-text-stroke:9px #241d3d;paint-order:stroke fill'; document.body.append( h ); h.children[ 1 ].style.textAlign = 'left'; }, { title, kind } );
	if ( game === 'highway' ) {

		await page.waitForFunction( () => window.highway );
		await dress( [ 'HIGHWAY', 'HEIST' ] );
		await page.evaluate( async root => { window.robotOf = ( await import( root ) ).drive; const h = window.highway; h.byHand(); h.give( { done: { vegas: 9, keywest: 9, whistler: 9, nice: 9, osaka: 9, innsbruck: 9, boston: 9 }, cars: [ 'muscle' ], car: 'muscle', at: 'boston', ups: { armour: 5, tyres: 3, engine: 2 } } ); h.begin(); h.drive( window.robotOf( h.run ) ); }, `/@fs${ new URL( './highway-robot.mjs', import.meta.url ).pathname }` );
		for ( let n = 0; n < 5; n ++ ) {

			// On to a busy moment with the police about, then the camera on its side, so the road runs across.
			await page.evaluate( kind => {

				const h = window.highway;
				if ( h.run.state.over ) { h.begin(); h.drive( window.robotOf( h.run ) ); }
				for ( let t = 0; t < 500; t ++ ) h.skip( 1 / 80 );
				for ( let t = 0; t < 4000 && ! h.run.state.over; t ++ ) { h.skip( 1 / 80 ); if ( h.run.cops.filter( c => ! c.dead && Math.abs( c.y - h.run.you.y ) < 26 ).length > 1 && h.run.cars.filter( c => c.y > h.run.you.y + 6 && c.y < h.run.you.y + 30 ).length > 1 && h.run.state.hp > 60 && ! h.run.state.air ) break; }
				for ( let i = 0; i < 4; i ++ ) h.frame( 1 / 60 );
				const { you, cops, road } = h.run;
				h.run.state.burning = true;
				cops.filter( c => ! c.dead ).slice( 0, 2 ).forEach( ( c, i ) => { c.y = you.y - 8 - i * 4.5; c.off = you.off + ( i ? 1 : - 1 ) * 1.7; c.x = road.xAt( c.y ) + c.off; c.a = Math.PI / 2 + ( i ? 0.12 : - 0.1 ); } );
				h.run.draw( { lamps: [] } );
				h.view.look( road.xAt( you.y ) + ( kind === 'cover' ? you.off * 0.75 : you.off + 5 ), you.y + ( kind === 'cover' ? 3 : 6 ), kind === 'cover' ? 21 : 30, Math.PI / 2 ); h.view.draw( 1 );

			}, kind );
			await page.screenshot( { path: `${ dir }/${ game }-${ kind }-${ n }.png` } );

		}

	} else {

		await page.waitForFunction( () => window.heist?.ready, null, { timeout: 60000 } ).catch( () => console.log( 'no map' ) );
		await dress( [ 'HOMETOWN', 'HEIST' ] );
		await page.evaluate( robot );
		await page.evaluate( () => { window.heist.byHand(); window.heist.begin(); } );
		for ( let n = 0; n < 4; n ++ ) { await page.evaluate( async () => { for ( let t = 0; t < 7; t += 1 / 20 ) { window.heist.frame( 1 / 20 ); if ( window.heist.mode === 'loading' ) { t -= 1 / 20; await new Promise( r => setTimeout( r, 20 ) ); } else if ( Math.random() < 0.1 ) await new Promise( r => setTimeout( r, 5 ) ); } } ); await page.screenshot( { path: `${ dir }/${ game }-${ kind }-${ n }.png` } ); }

	}
	await page.close();

}
await browser.close();
