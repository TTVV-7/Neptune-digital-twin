// Pictures of Highway Heist (/heist/highway/) as the robot drives it: node scripts/shots-highway.mjs <dir> [phone] [job,job...] [far=0.2,0.5]
// Needs the dev server: npm run dev:drive -- --port 5199
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { JOBS, mostOf } from '../src/drive-app/heist/highway/jobs.js';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const [ dir = 'shots-highway', ...rest ] = process.argv.slice( 2 ), phone = rest.includes( 'phone' ), size = rest.find( a => /^\d+x\d+$/.test( a ) )?.split( 'x' ).map( Number );
const jobs = ( rest.find( a => /^[a-z]+\d*(,[a-z]+\d*)*$/.test( a ) && a !== 'phone' ) ?? JOBS.map( job => job.id ).join( ',' ) ).split( ',' ), fars = ( rest.find( a => a.startsWith( 'far=' ) )?.slice( 4 ) ?? '0.12,0.3' ).split( ',' ).map( Number );
// (car=wedge, and full=5: everything at that level, or as near as it goes.)
const car = rest.find( a => a.startsWith( 'car=' ) )?.slice( 4 ), full = + ( rest.find( a => a.startsWith( 'full=' ) )?.slice( 5 ) ?? - 1 ), ups = full < 0 ? { engine: 2, armour: 2, tyres: 1, nitro: 1 } : Object.fromEntries( [ 'engine', 'armour', 'tyres', 'nitro', 'ram', 'boot', 'dot', 'mack', 'springs', 'blast', 'oil', 'mines', 'rocket' ].map( k => [ k, Math.min( full, mostOf( k ) ) ] ) );
mkdirSync( dir, { recursive: true } );
const browser = await chromium.launch( { args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const base = `http://localhost:${ process.env.SHOTS_PORT ?? 5199 }`;
for ( const job of jobs ) {

	const page = await ( await browser.newContext( phone ? { viewport: { width: size?.[ 0 ] ?? 390, height: size?.[ 1 ] ?? 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true } : { viewport: { width: size?.[ 0 ] ?? 1280, height: size?.[ 1 ] ?? 720 }, deviceScaleFactor: 1 } ) ).newPage();
	page.on( 'pageerror', e => console.log( 'PAGE ERROR', e.message, e.stack?.split( '\n' )[ 1 ] ) );
	page.on( 'console', m => { if ( m.type() === 'error' ) console.log( m.type(), m.text().slice( 0, 400 ) ); } );
	await page.goto( `${ base }/heist/highway/index.html` );
	await page.waitForFunction( () => window.highway, null, { timeout: 60000 } );
	const tag = `${ job }${ phone ? '-phone' : '' }`;
	await page.evaluate( async ( { job, root, car, ups, all } ) => { window.robotOf = ( await import( root ) ).drive; const h = window.highway; h.byHand(); h.give( { done: Object.fromEntries( all.map( j => [ j, 99 ] ) ), at: job, cash: 5000, ups, ...( car ? { car, cars: [ 'banger', car ] } : {} ) } ); h.frame( 1 / 30 ); }, { job, car, ups, all: [ ...JOBS.slice( 0, JOBS.length ).map( j => j.id ), ...( /^w\d/.test( job ) ? [ job ] : [] ) ], root: `/@fs${ new URL( './highway-robot.mjs', import.meta.url ).pathname }` } );
	await page.waitForTimeout( 400 );
	if ( job === jobs[ 0 ] ) await page.screenshot( { path: `${ dir }/${ tag }-hideout.png` } );
	await page.evaluate( () => { window.highway.begin(); window.highway.drive( window.robotOf( window.highway.run ) ); } );
	for ( const [ i, far ] of [ ...fars.entries(), [ 'end', 2 ] ] ) {

		if ( i === 'end' && ! rest.includes( 'end' ) ) break;
		const r = await page.evaluate( far => { const h = window.highway, to = h.run.job.long * far; while ( h.run.you.y < to - 60 && ! h.run.state.over ) h.skip( 1 / 80 ); for ( let n = 0; n < 40 && ( h.mode === 'play' || n < 10 ); n ++ ) h.frame( 1 / 30 ); const s = h.run.state; return { y: Math.round( h.run.you.y ), hp: Math.round( s.hp ), cash: s.cash, over: s.over, cars: h.run.cars.length, cops: h.run.cops.length, time: Math.round( s.time ) }; }, far );
		console.log( tag, JSON.stringify( r ) );
		await page.screenshot( { path: `${ dir }/${ tag }-${ i }.png` } );
		if ( r.over ) { await page.evaluate( () => { for ( let i = 0; i < 20; i ++ ) window.highway.frame( 1 / 30 ); } ); await page.waitForTimeout( 1900 ); await page.screenshot( { path: `${ dir }/${ tag }-end.png` } ); break; }

	}
	await page.close();

}
await browser.close();
