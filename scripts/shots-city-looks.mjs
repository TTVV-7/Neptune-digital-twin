// Pictures of City Drive from fixed spots, for before and after a change to how it looks:
//   node scripts/shots-city-looks.mjs <out folder> [spot,spot...]
// (A spot of your own: name@latitude:longitude.)
// Each spot is a place (or the listed city) with a few cameras in it; the map's tiles are kept in
// CITY_TILE_CACHE (default ~/.cache/city-tiles) so the same spot is the same every time.
// PORT (default 5301), PHONE=1 for a phone's screen and quality, QUERY=extra=1&url=switches,
// (left, right: what's along one side of the street, from 32 m off the other: only when asked for.)
// HALF=1100 for a bigger square (default 480 m each way: quick), VIEWS=street,above to take only some cameras, REPO=<folder> to serve another checkout.
// POSES='{"side":[east,north,up,heading,down,fov]}' for cameras of your own.
// OUTSKIRTS=1 to have the squares round it as well (much slower).
// SCALE=2 for a sharper picture, to show (slow).
// PLACE=<lat>,<lon> with the spot `place` for anywhere else.
// RIDE=<a ride's id> for one other than the go-kart (an unlocked one). WEATHER=storm (or rain, snow, fog) for that weather.
// Also writes <out>/numbers.json: draw calls, triangles, textures and geometries for each picture.
// PROBE='<JavaScript>' prints what that gives in the page, before the pictures (window.cityDrive is the game).
// TALLY=1 also says there what they go to: [ draw calls, triangles ] by group, the shadows' apart (over two frames).
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire( import.meta.url )( 'playwright' );
const REPO = resolve( process.env.REPO ?? join( dirname( fileURLToPath( import.meta.url ) ), '..' ) );
const PORT = Number( process.env.PORT ) || 5301;
const CACHE = process.env.CITY_TILE_CACHE ?? join( homedir(), '.cache', 'city-tiles' );
const PHONE = process.env.PHONE === '1';

// cameras: chase (the game's own, behind the car at a start: `start` its number or at: [e, n, heading])
// or free ones as [ east, north, metres above the ground there, heading, pitch down, zoom fov ] (a seventh: above that height, not the ground).
const SPOTS = {
	gastown: { query: 'city=vancouver', start: 'Gastown' },
	robson: { query: 'city=vancouver', start: 'Robson' },
	park: { query: 'city=vancouver', start: 'Stanley' },
	lionsgatestart: { query: 'city=vancouver', start: 'Lions Gate' },
	neptune: { query: 'city=vancouver', start: 'Neptune' },
	shipyards: { query: 'city=vancouver', start: 'Shipyards' },
	ambleside: { query: 'city=vancouver', start: 'Ambleside' },
	santamonica: { query: 'city=losangeles', start: 'Pier' },
	timessquare: { query: 'place=40.75800,-73.98550&name=Times%20Square' },
	empirestate: { query: 'place=40.74844,-73.98566&name=Empire%20State' },
	flatiron: { query: 'place=40.74200,-73.98930&name=Flatiron' },
	grandcentral: { query: 'place=40.75260,-73.97900&name=42nd%20Street' },
	wallstreet: { query: 'place=40.70750,-74.01100&name=Wall%20Street' },
	worldtrade: { query: 'place=40.71150,-74.01150&name=World%20Trade%20Center' },
	goldengate: { query: 'place=37.80780,-122.47500&name=Golden%20Gate' },
	goldengatebridge: { query: 'place=37.81990,-122.47830&name=Golden%20Gate%20Bridge' },
	brooklynbridge: { query: 'place=40.70610,-73.99690&name=Brooklyn%20Bridge' },
	paris: { query: 'place=48.87380,2.29500&name=Arc%20de%20Triomphe' },
	ternes: { query: 'place=48.87830,2.29470&name=Avenue%20des%20Ternes' },
	market: { query: 'place=35.66160,139.69850&name=Center%20Gai' },
	shibuya: { query: 'place=35.65950,139.70050&name=Shibuya' },
	unionsquare: { query: 'place=37.78700,-122.40750&name=Union%20Square' },
	chinatown: { query: 'place=37.79410,-122.40660&name=Chinatown' },
	paintedladies: { query: 'place=37.77625,-122.43280&name=Alamo%20Square' },
	northbeach: { query: 'place=37.80000,-122.41000&name=North%20Beach' },
	lombard: { query: 'place=37.80210,-122.41850&name=Lombard%20Street' },
	embarcadero: { query: 'place=37.79500,-122.39450&name=Ferry%20Building' },
	haight: { query: 'place=37.76990,-122.44680&name=Haight%20Ashbury' },
	castro: { query: 'place=37.76180,-122.43500&name=Castro' },
	mission: { query: 'place=37.75990,-122.42150&name=Mission' },
	marina: { query: 'place=37.80100,-122.44000&name=Marina' },
	sunset: { query: 'place=37.75500,-122.48500&name=Sunset' },
	monaco: { query: 'place=43.73470,7.42060&name=Monaco' },
	suburb: { query: 'place=39.96120,-82.99880&name=Columbus' },
	houses: { query: 'place=41.78550,-88.14700&name=Naperville' },
	london: { query: 'place=51.51300,-0.20100&name=Notting%20Hill' },
	cairo: { query: 'place=30.04900,31.24200&name=Cairo' },
	lionsgate: { query: 'place=49.31260,-123.14150&name=Lions%20Gate' },
	sydney: { query: 'place=-33.85700,151.21300&name=Sydney' },
	rio: { query: 'place=-22.94900,-43.16500&name=Rio' },
	alps: { query: 'place=46.02070,7.74910&name=Zermatt' },
	vancouver: { query: 'place=49.28270,-123.12070&name=Vancouver' },
	falsecreek: { query: 'place=49.27300,-123.12300&name=False%20Creek' },
	place: { query: `place=${ process.env.PLACE }&name=Here` },
	palms: { query: 'place=34.07300,-118.40500&name=Beverly%20Hills' },
};

const [ , , out, list ] = process.argv;
if ( ! out ) throw new Error( 'Where to? node scripts/shots-city-looks.mjs <out folder> [spots]' );
mkdirSync( out, { recursive: true } );
mkdirSync( CACHE, { recursive: true } );
const vite = spawn( process.execPath, [ join( REPO, 'node_modules/vite/bin/vite.js' ), '--config', 'vite.drive.config.js', '--port', String( PORT ), '--strictPort' ], { cwd: REPO, stdio: [ 'ignore', 'pipe', 'inherit' ], env: { ...process.env, TEST_VITE_CACHE: join( REPO, 'node_modules', `.vite-looks-${ PORT }` ) } } );
await new Promise( ( done, fail ) => { vite.stdout.on( 'data', d => String( d ).includes( String( PORT ) ) && done() ); vite.on( 'exit', () => fail( new Error( 'no dev server' ) ) ); } );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const numbers = existsSync( join( out, 'numbers.json' ) ) ? JSON.parse( readFileSync( join( out, 'numbers.json' ) ) ) : {};
const views = process.env.VIEWS?.split( ',' );

for ( const given of ( list ?? Object.keys( SPOTS ).join() ).split( ',' ) ) {

	const own = /^(\w+)@([-.\d]+):([-.\d]+)$/.exec( given ), name = own?.[ 1 ] ?? given, spot = own ? { query: `place=${ own[ 2 ] },${ own[ 3 ] }&name=${ name }` } : SPOTS[ name ] ?? ( () => { throw new Error( `no spot ${ name }` ); } )();
	const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: Number( process.env.SCALE ) || 1 } );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( name, 'PAGE ERROR', String( e ) ) );
	page.on( 'console', m => { if ( m.type() === 'error' || /City Drive: (no|shops)|shader|Shader/.test( m.text() ) ) if ( ! /about:blank/.test( m.text() ) ) console.log( name, m.type(), m.text().slice( 0, 600 ) ); } );
	await page.route( u => ! u.href.startsWith( `http://localhost:${ PORT }` ), async route => {

		const request = route.request(), url = request.url();
		if ( ! /overturemaps-extras|elevation-tiles-prod/.test( url ) ) return route.abort();
		const range = request.headers().range ?? '';
		const file = join( CACHE, createHash( 'sha1' ).update( `${ url } ${ range }` ).digest( 'hex' ) );
		if ( ! existsSync( file + '.json' ) ) {

			for ( let tries = 0; ; tries ++ ) try {

				const res = await route.fetch( { timeout: 60000 } );
				if ( res.status() >= 500 ) throw new Error( `status ${ res.status() }` );
				writeFileSync( file, await res.body() );
				writeFileSync( file + '.json', JSON.stringify( { status: res.status(), headers: res.headers() } ) );
				break;

			} catch ( err ) { if ( tries >= 3 ) return route.abort(); }

		}
		const { status, headers } = JSON.parse( readFileSync( file + '.json' ) );
		delete headers[ 'content-encoding' ];
		await route.fulfill( { status, headers: { ...headers, 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' }, body: readFileSync( file ) } );

	} );
	const began = Date.now();
	await page.goto( `http://localhost:${ PORT }/city/?${ spot.query }&warmup=0&quality=high&outskirts=${ process.env.OUTSKIRTS ?? 0 }&half=${ process.env.HALF ?? 480 }&time=${ process.env.TIME ?? 14.9 }&${ process.env.QUERY ?? '' }`, { timeout: 120000 } );
	await page.waitForFunction( () => window.cityDrive?.city && ! document.getElementById( 'go' ).disabled, null, { timeout: 600000 } );
	await page.evaluate( async ( { start, ride, weather } ) => {

		const d = window.cityDrive;
		const index = d.city.data.starts.findIndex( s => s.name.includes( start ?? '!' ) );
		if ( index >= 0 ) document.getElementById( 'start' ).value = String( index );
		if ( ride && [ ...document.getElementById( 'ride' ).options ].some( o => o.value === ride ) ) document.getElementById( 'ride' ).value = ride;
		await d.drive();
		if ( weather ) d.weather.pick( weather );
		document.head.append( Object.assign( document.createElement( 'style' ), { textContent: '#hud, #menu, #credit, #side, #map, #chart, #weather, #time, #damage, #wanted, body > *:not( #app ) { visibility: hidden !important } #app, #app * { visibility: visible !important }' } ) );

	}, { start: spot.start, ride: process.env.RIDE, weather: process.env.WEATHER } );
	if ( process.env.TALLY ) await page.evaluate( () => { window.__tally = true; } );
	if ( process.env.POSES ) await page.evaluate( p => { window.__poses = p; }, JSON.parse( process.env.POSES ) );
	console.log( name, 'built in', Math.round( ( Date.now() - began ) / 1000 ), 's' );
	await page.waitForTimeout( 6000 );
	if ( process.env.PROBE ) console.log( name, 'probe', JSON.stringify( await page.evaluate( process.env.PROBE ) ) );
	const cameras = await page.evaluate( views => {

		const { driver, city } = window.cityDrive;
		// Low over the water, 45 m or so off the shore nearest the start, looking back at it (`water`), and along it (`shore`).
		const water = () => {

			const wet = ( x, y ) => city.heightAt( x, y ) < 0.81 && /^water$/.test( window.cityDrive.groundAt( x, y )?.what ?? '' );
			for ( let r = 30; r < 460; r += 15 ) for ( let k = 0; k < 24; k ++ ) {

				const x = driver.east + Math.cos( k * Math.PI / 12 ) * r, y = driver.north + Math.sin( k * Math.PI / 12 ) * r;
				if ( Math.max( Math.abs( x ), Math.abs( y ) ) > city.data.size[ 0 ] / 2 - 60 || ! [ 0, 1, 2, 3, 4, 5, 6, 7 ].every( j => wet( x + Math.cos( j * Math.PI / 4 ) * 45, y + Math.sin( j * Math.PI / 4 ) * 45 ) ) || ! wet( x, y ) ) continue;
				const back = Math.atan2( driver.east - x, driver.north - y ) * 180 / Math.PI;
				return { water: [ x, y, 1.8, back, 1, 60 ], shore: [ x, y, 9, back + 50, 12, 60 ] };

			}

			return {};

		};
		const e = driver.east, n = driver.north, h = driver.heading ?? 0;
		// Straight at the nearest shopfronts, from across the sidewalk and along it.
		const shopViews = () => {

			const list = [ ...window.cityDrive.city.shops?.fronts ?? [] ].filter( f => f.real ).sort( ( a, b ) => Math.hypot( a.at[ 0 ] - e, a.at[ 1 ] - n ) - Math.hypot( b.at[ 0 ] - e, b.at[ 1 ] - n ) );
			const look = ( f, out, along, turn ) => [ f.at[ 0 ] + f.out[ 0 ] * out + f.right[ 0 ] * along, f.at[ 1 ] + f.out[ 1 ] * out + f.right[ 1 ] * along, 1.7, Math.atan2( - f.out[ 0 ], - f.out[ 1 ] ) * 180 / Math.PI + turn, 0, 60 ];
			return list.length ? { shop: look( list[ 0 ], 6.5, 2, - 12 ), shops: look( list[ Math.min( 6, list.length - 1 ) ], 3.6, - 5, 52 ), shop2: look( list[ Math.min( 25, list.length - 1 ) ], 7.5, 0, 0 ) } : {};

		};

		const on = ( ahead, side ) => { const r = h * Math.PI / 180; return [ e + Math.sin( r ) * ahead + Math.cos( r ) * side, n + Math.cos( r ) * ahead - Math.sin( r ) * side ]; };
		if ( window.__poses ) return window.__poses;
		return { chase: null, street: [ ...on( - 12, 0 ), 1.7, h, 0, 60 ], kerb: [ ...on( 4, 7 ), 1.6, h - 35, 0, 60 ], back: [ ...on( 10, 0 ), 5, h + 180, 4, 60 ], above: [ ...on( - 160, 0 ), 95, h, 22, 55 ], high: [ ...on( - 700, 0 ), 420, h, 24, 55 ], ...water(), ...shopViews(), ...views && { left: [ ...on( 0, 32 ), 5, h - 90, 0, 60 ], right: [ ...on( 0, - 32 ), 5, h + 90, 0, 60 ] } };

	}, views );
	// WILD=dog,cat,...: a close look at a group of each of these animals, wherever they've settled by the start, or by WILDAT=east,north, where the car's put (a kind that hasn't come is left out).
	if ( process.env.WILD ) Object.assign( cameras, await page.evaluate( async ( [ ids, at ] ) => {

		const { wildlife, driver, city } = window.cityDrive, { wild, herds } = wildlife, found = {};
		if ( at ) [ driver.east, driver.north ] = at;
		const player = { east: driver.east, north: driver.north, heading: 0, speed: 0, long: 4.6, wide: 1.9, low: false, afloat: false, active: true };
		for ( let round = 0; round < 60; round ++ ) {

			for ( let i = 0; i < 40; i ++ ) wild.update( 0.1, player );
			for ( const group of wild.groups ) if ( ids.includes( group.id ) && ! found[ group.id ] && ( group.state ?? 'down' ) === 'down' ) found[ group.id ] = group;
			if ( ids.every( id => found[ id ] ) ) break;
			for ( const group of [ ...wild.groups ] ) if ( found[ group.id ] !== group ) wild.groups.splice( wild.groups.indexOf( group ), 1 );

		}

		for ( let i = 0; i < 200 && Object.keys( found ).some( id => ! herds.get( id ) ); i ++ ) await new Promise( done => setTimeout( done, 300 ) );
		return Object.fromEntries( Object.entries( found ).map( ( [ id, { folk, kind } ] ) => {

			// (From the side with nothing in the way.)
			const one = folk[ 0 ], off = Math.max( 1.2, kind.length * 2.4 + Math.sqrt( folk.length ) * kind.length * 0.6 ), h = [ 0, 1, 2, 3, 4, 5, 6, 7 ].map( k => k * 45 ).find( h => [ 0.5, 1, 1.4 ].every( s => ! window.cityDrive.wildlife.land.blocked( one.e - Math.sin( h * Math.PI / 180 ) * off * s, one.n - Math.cos( h * Math.PI / 180 ) * off * s, 0.5 ) ) ) ?? 0;
			const soars = kind.does === 'soar', up = soars ? 1.7 : kind.length * 0.9 + 0.35;
			return [ `wild-${ id }`, [ one.e - Math.sin( h * Math.PI / 180 ) * off, one.n - Math.cos( h * Math.PI / 180 ) * off, up, h, soars ? - 45 : 12, 50 ] ];

		} ) );

	}, [ process.env.WILD.split( ',' ), process.env.WILDAT?.split( ',' ).map( Number ) ] ) );
	for ( const [ view, pose ] of Object.entries( cameras ) ) {

		if ( views && ! views.includes( view ) && ! view.startsWith( 'wild-' ) ) continue;
		const got = await page.evaluate( async pose => {

			const d = window.cityDrive, { camera, renderer, driver } = d;
			// A free camera: the driving's own is overruled just before each frame's drawn.
			window.__pose = pose;
			if ( ! window.__hooked ) {

				window.__hooked = true;
				const update = driver.update.bind( driver );
				driver.update = dt => {

					if ( ! window.__pose ) return update( dt );
					const [ e, n, up, heading, down, fov ] = window.__pose;
					const r = heading * Math.PI / 180, p = down * Math.PI / 180;
					const base = window.__pose.y ??= window.__pose[ 6 ] ?? Math.max( d.city.heightAt( e, n ), up < 20 ? d.groundAt( e, n, d.city.heightAt( e, n ) + 3 )?.y ?? 0 : 0 );
					camera.position.set( - e, base + up, n );
					camera.lookAt( - e - Math.sin( r ) * Math.cos( p ), base + up - Math.sin( p ), n + Math.cos( r ) * Math.cos( p ) );
					camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();

				};

			}
			// (Enough frames for what's near the camera to be swapped in.)
			let frames = 0;
			await new Promise( done => { const start = renderer.info.render.frame; const tick = () => ( ++ frames, renderer.info.render.frame >= start + 14 && frames >= 6 ? done() : requestAnimationFrame( tick ) ); tick(); } );
			// (And for the shopfronts to be drawn, a few a frame in the game: a frame takes long here.)
			for ( let i = 0, had = - 1; i < 3000 && d.city.shops?.drawn; i ++ ) { d.city.shops.update( camera.position ); if ( i % 100 === 99 ) { const now = d.city.shops.drawn.far + d.city.shops.drawn.near; if ( now === had ) break; had = now; } }
			const { memory, render } = renderer.info;
			const auto = renderer.info.autoReset;
			renderer.info.autoReset = false; renderer.info.reset();
			const tally = {}, draw = renderer.renderBufferDirect;
			if ( window.__tally ) renderer.renderBufferDirect = ( ...args ) => {

				const [ from, , , , object ] = args, calls = render.calls, triangles = render.triangles;
				draw( ...args );
				let top = object;
				const names = [];
				for ( ; top; top = top.parent ) if ( top.name ) names.unshift( top.name );
				const key = `${ from.isOrthographicCamera && from !== camera ? 'shadow' : 'view' } ${ names.slice( 0, 3 ).join( '/' ) || object.type }`, one = tally[ key ] ??= [ 0, 0 ];
				one[ 0 ] += render.calls - calls; one[ 1 ] += render.triangles - triangles;

			};
			await new Promise( done => requestAnimationFrame( () => requestAnimationFrame( done ) ) );
			renderer.renderBufferDirect = draw;
			const one = { calls: render.calls, triangles: render.triangles, textures: memory.textures, geometries: memory.geometries, frames: 2, ...window.__tally && { tally: Object.fromEntries( Object.entries( tally ).sort( ( a, b ) => b[ 1 ][ 1 ] - a[ 1 ][ 1 ] ).slice( 0, 40 ) ) } };
			renderer.info.autoReset = auto;
			return one;

		}, pose );
		// LOOKS=real,comic,... : the same view in each of the city's looks (styles.js).
		for ( const style of process.env.LOOKS?.split( ',' ) ?? [ null ] ) {

			if ( style ) await page.evaluate( async id => {

				const { styles, renderer, guard } = window.cityDrive, from = renderer.info.render.frame;
				guard.failed.delete( 'style' );
				styles.pick( id, false );
				await new Promise( done => { let n = 0; const tick = () => ++ n > 3 && renderer.info.render.frame > from + 3 ? done() : requestAnimationFrame( tick ); tick(); } );

			}, style );
			await page.screenshot( { path: join( out, `${ name }-${ view }${ style ? `-${ style }` : '' }.png` ), timeout: 120000 } );

		}

		numbers[ `${ name }-${ view }` ] = got;
		writeFileSync( join( out, 'numbers.json' ), JSON.stringify( numbers, null, '\t' ) );
		console.log( name, view, JSON.stringify( got ) );

	}

	await context.close();

}

await browser.close();
vite.kill();
