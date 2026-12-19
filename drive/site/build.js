import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPOTS } from '../../src/drive-app/places.js';
import { SPOTS_ON } from '../../src/drive-app/world-places.js';
import { OFF_EARTH, onWorld, OnWorld, TheWorld, WORLDS } from '../../src/drive-app/worlds.js';
import { BUILD_PAGE_SOURCES, buildSeoPages } from './build-pages.js';
import { GUIDES } from './build-guides.js';
import { CERES_SITE } from './ceres.js';
import { MARS_SITE } from './mars.js';
import { MERCURY_SITE } from './mercury.js';
import { VENUS_SITE } from './venus.js';
import { PHOBOS_SITE } from './phobos.js';
import { PLUTO_SITE } from './pluto.js';
import { CHARON_SITE } from './charon.js';
import { ENCELADUS_SITE } from './enceladus.js';
import { DEIMOS_SITE } from './deimos.js';
import { BENNU_SITE } from './bennu.js';
import { MOON_SITE } from './moon.js';
import { PLACES } from './places.js';
import { PLAY_PATHS, playPages } from './play-pages.js';
import { VESTA_SITE } from './vesta.js';
import { BUILD_LEGAL_LINKS, buildLegalPages, buildSalesOn, contactDetails, legalPages, missingContact } from './legal.js';

// World Drive's pages for search engines and links (docs/world-drive.md, "Search engines"): a page
// for each place in places.js at /drive/<slug>/, a page listing them at /drive/, and for each world
// made in the page (worlds.js's OFF_EARTH: the Moon, Mars, Vesta, Ceres, Mercury, Venus, Phobos, Pluto, Charon, Enceladus, Deimos and Bennu) its own page at
// /<world>/ with one for each of its start spots at /<world>/<slug>/ (its words in
// drive/site/<world>.js: moon.js, mars.js, vesta.js, ceres.js, mercury.js, venus.js, phobos.js, pluto.js, charon.js, enceladus.js, deimos.js, bennu.js); the lists on the home page
// (drive/index.html's <!-- places --> and <!-- <world> places -->, <!-- moon places --> to
// <!-- bennu places -->, become them) and /sitemap.xml. They're plain HTML, made when the site is
// built (and by the dev server as they're asked for), with their styles (site.css) in the page and
// no script, so they show at once and read the same to a crawler as to a person. Each "Drive here"
// opens the game with the place pinned on the globe: /?spot=<id> for a start spot (another world's
// spot's id, "moon-<name>", "mars-<name>", "vesta-<name>" or "ceres-<name>", turns the globe to that
// world), /?at=<lat>,<lon>&name=... for the others (places.js's linkedPlace reads them).
//
// A world's pages live beside the files the game fetches from /<world>/ (height.bin and
// colour.webp, from drive/public/<world>/): the build puts <world>/index.html and
// <world>/<slug>/index.html next to them, and the dev server makes the pages and passes every other
// /<world>/ request on to them.

const HERE = dirname( fileURLToPath( import.meta.url ) );
const ROOT = join( HERE, '..', '..' );
const PUBLIC = join( ROOT, 'drive', 'public' );
export const SITE = 'https://worlddrive.app';
const NAME = 'World Drive';
// The shared picture links unfurl with (scripts/drive-site-images.mjs draws it, each place's, and
// each other world's from World Drive itself: og/<world>.png and og/<world>-<slug>.png).
const CARD = '/og/world-drive.png';
const CARD_SIZE = [ 1200, 630 ];
// Each world made in the page's words (drive/site/<world>.js): its places' pages (each with its
// start spot, by `spot`), what they share about how it's made and driving there, its own page's
// words, and its credit.
export const WORLD_SITES = { moon: MOON_SITE, mars: MARS_SITE, vesta: VESTA_SITE, ceres: CERES_SITE, mercury: MERCURY_SITE, venus: VENUS_SITE, phobos: PHOBOS_SITE, pluto: PLUTO_SITE, charon: CHARON_SITE, enceladus: ENCELADUS_SITE, deimos: DEIMOS_SITE, bennu: BENNU_SITE };
for ( const id of OFF_EARTH ) if ( ! WORLD_SITES[ id ] ) throw new Error( `World Drive's site has no pages for ${ id }: drive/site/${ id }.js` );
// The files each page is made from, for its date in the sitemap (see lastChanged): a world's pages
// from its words, its places and the look; the Earth's places' pages from the other worlds' words
// too (each lists them, with their lines).
const SOURCES = {
	home: [ 'drive/index.html', 'drive/site/places.js', ...OFF_EARTH.map( id => `drive/site/${ id }.js` ) ],
	places: [ 'drive/site/places.js', 'drive/site/build.js', 'drive/site/site.css', ...OFF_EARTH.map( id => `drive/site/${ id }.js` ) ],
	world: id => [ `drive/site/${ id }.js`, 'drive/site/build.js', 'drive/site/site.css', `src/drive-app/${ id }-places.js` ],
	topics: [ 'drive/site/build.js', 'drive/site/site.css', ...OFF_EARTH.map( id => `drive/site/${ id }.js` ) ],
	legal: [ 'drive/site/legal.js' ],
};
// The footer's credit for the Earth's map and search (each other world's is its own: its `credit`).
const EARTH_CREDIT = 'World Drive is a free arcade driving game on Google\'s photorealistic 3D map; it isn\'t made or endorsed by Google. Map data © Google and its data providers; place search from Google Maps or © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, as each result says.';

// Each place with where it is ({ lat, lon }, a start spot's from SPOTS), its page's path and its
// "Drive here" link.
export function sitePlaces() {

	return PLACES.map( place => {

		const spot = place.spot ? SPOTS.find( s => s.id === place.spot ) : null;
		if ( place.spot && ! spot ) throw new Error( `World Drive's page for ${ place.slug } names a start spot that isn't one: ${ place.spot }` );
		const at = spot ? { lat: spot.lat, lon: spot.lon } : place.at;
		return { ...place, ...at, path: `/drive/${ place.slug }/`, play: playLink( place ) };

	} );

}

// The game's address with this place pinned (see linkedPlace in src/drive-app/places.js).
export function playLink( place ) {

	if ( place.spot ) return `/?spot=${ encodeURIComponent( place.spot ) }`;
	const { lat, lon, heading } = place.at;
	const params = new URLSearchParams( { at: `${ lat },${ lon }`, name: place.name, region: place.region } );
	if ( Number.isFinite( heading ) ) params.set( 'heading', String( heading ) );
	return `/?${ params }`;

}

// Each of a world's pages with its start spot's place ({ lat, lon }, as the world's coordinates
// have them: north and east positive), its page's path and its "Drive here" link, which turns the
// globe to that world.
export function worldPlaces( id ) {

	const { name } = WORLDS[ id ];
	return WORLD_SITES[ id ].pages.map( place => {

		const spot = SPOTS_ON[ id ].find( s => s.id === place.spot );
		if ( ! spot ) throw new Error( `World Drive's ${ name } page for ${ place.slug } names a ${ name } start spot that isn't one: ${ place.spot }` );
		return { ...place, lat: spot.lat, lon: spot.lon, path: `/${ id }/${ place.slug }/`, play: playLink( place ) };

	} );

}

// Every page the build makes here, as { path (the address), file (where it goes in dist-drive/),
// html }, and the sitemap. `when` is each page's date, from git (see lastChanged).
export function sitePages( { when = lastChanged, contact = contactDetails() } = {} ) {

	const places = sitePlaces();
	const earthPages = [
		{ path: '/drive/', file: 'drive/index.html', html: hubPage( places ) },
		...places.map( place => ( { path: place.path, file: `drive/${ place.slug }/index.html`, html: placePage( place, places ) } ) ),
	];
	// Each other world's: its own page, and each of its places'.
	const worldPages = OFF_EARTH.map( id => {

		const own = worldPlaces( id );
		return [
			{ path: `/${ id }/`, file: `${ id }/index.html`, html: worldHubPage( id, own ) },
			...own.map( place => ( { path: place.path, file: `${ id }/${ place.slug }/index.html`, html: worldPage( id, place, own ) } ) ),
		];

	} );
	// The two pages across the worlds: driving in space (the other worlds together) and driving
	// with others.
	const topicPages = [
		{ path: '/space/', file: 'space/index.html', html: spacePage() },
		{ path: '/multiplayer/', file: 'multiplayer/index.html', html: multiplayerPage() },
	];
	// The privacy policy, terms, refunds and contact pages (legal.js), with who runs World Drive from
	// the environment.
	const legal = legalPages( contact ).map( item => ( { path: `/${ item.slug }/`, file: `${ item.slug }/index.html`, html: legalPage( item ) } ) );
	const homeDate = when( SOURCES.home );
	const placesDate = when( SOURCES.places );
	const sitemap = sitemapXml( [
		{ path: '/', date: homeDate },
		// World Drive Build's own page (drive/build/index.html), and its equipment library and guides
		// (build-pages.js), the pages of /build/ in search.
		{ path: '/build/', date: when( [ 'drive/build/index.html' ] ) },
		...buildSearchEntries( when ),
		...earthPages.map( page => ( { path: page.path, date: placesDate } ) ),
		...topicPages.map( page => ( { path: page.path, date: when( SOURCES.topics ) } ) ),
		...legal.map( page => ( { path: page.path, date: when( SOURCES.legal ) } ) ),
		...OFF_EARTH.flatMap( ( id, i ) => {

			const date = when( SOURCES.world( id ) );
			return worldPages[ i ].map( page => ( { path: page.path, date } ) );

		} ),
	] );
	return { pages: [ ...earthPages, ...topicPages, ...legal, ...worldPages.flat() ], sitemap };

}

// World Drive Build's equipment library and guides (build-pages.js) in the sitemap, each group of
// pages with the date its files last changed.
function buildSearchEntries( when ) {

	const dates = Object.fromEntries( Object.entries( BUILD_PAGE_SOURCES ).map( ( [ group, files ] ) => [ group, when( files ) ] ) );
	return buildSeoPages().map( page => ( { path: page.path, date: dates[ page.group ] } ) );

}

// World Drive Build's legal pages (legal.js's buildLegalPages): { path, file (in dist-drive/), html }
// for /build/terms/ and the rest, with its model credits from public/library/CREDITS.md. They're out
// of search, as Build's editor and account are (only /build/ itself, its equipment library and its guides, build-pages.js, are in search and the sitemap); and
// they're written into dist-drive/build/ by vite.drive.config.js's buildApp, after the dashboard's
// own build has emptied that folder.
// sales: whether they offer Build Pro for sale (legal.js's buildSalesOn: the build's BUILD_SALES).
export function buildSitePages( { contact = contactDetails(), sales = buildSalesOn() } = {} ) {

	const credits = readFileSync( join( ROOT, 'public', 'library', 'CREDITS.md' ), 'utf8' );
	return buildLegalPages( contact, credits, { sales } ).map( item => ( { path: `/build/${ item.slug }/`, file: `build/${ item.slug }/index.html`, html: buildLegalPage( item ) } ) );

}

// The home page's list of places (in its static content: drive/index.html). Each links to its
// page, and says where its Drive here goes (data-play), so a tap in the game flies the globe there
// rather than leaving the visit (main.js).
export function placesList() {

	return sitePlaces().map( place => `<li><a href="${ place.path }" data-play="${ esc( place.play ) }">${ esc( place.name ) }</a></li>` ).join( '' );

}

// The same for another world's places: each links to its page, and a tap in the game turns the
// globe to that world and flies there (its data-play is that world's spot's link).
export function worldPlacesList( id ) {

	return worldPlaces( id ).map( place => `<li><a href="${ place.path }" data-play="${ esc( place.play ) }">${ esc( place.name ) }</a></li>` ).join( '' );

}

// The addresses the site's pages are at: /drive/..., /space/, /multiplayer/, the legal pages
// (/privacy/, /terms/, /refunds/, /contact/) and each other world's, /moon/... to /ceres/...
export const LEGAL_PATHS = [ 'privacy', 'terms', 'refunds', 'contact' ];
// World Drive Build's own (legal.js's buildLegalPages): /build/terms/ and the rest.
export const BUILD_LEGAL_PATHS = [ 'terms', 'privacy', 'refunds', 'acceptable-use', 'credits' ];
// And Build's equipment library and guides (build-pages.js): /build/library/... and /build/<guide>/.
const PAGES_AT = new RegExp( `^/(${ [ 'drive', 'space', 'multiplayer', ...LEGAL_PATHS, ...OFF_EARTH, ...[ ...BUILD_LEGAL_PATHS, 'library', ...GUIDES.map( guide => guide.slug ) ].map( slug => `build/${ slug }` ) ].join( '|' ) })(/|$)` );

// A Vite plugin (vite.drive.config.js): the places' pages, /drive/, each other world's pages and
// /sitemap.xml in the build and from the dev server, and the home page's lists of places.
export function driveSite() {

	return {
		name: 'world-drive-site',
		transformIndexHtml( html, { path } = {} ) {

			// Only the game's page has the lists (not City Drive's, /city/, or World Drive Build's, /build/).
			if ( path?.startsWith( '/city/' ) || path?.startsWith( '/build/' ) ) return html;
			const lists = [ [ '<!-- places -->', placesList ], ...OFF_EARTH.map( id => [ `<!-- ${ id } places -->`, () => worldPlacesList( id ) ] ) ];
			for ( const [ list ] of lists ) if ( ! html.includes( list ) ) throw new Error( `drive/index.html has lost its ${ list } list` );
			return lists.reduce( ( text, [ list, make ] ) => text.replace( list, make() ), html );

		},
		configureServer( server ) {

			server.middlewares.use( ( req, res, next ) => {

				const url = new URL( req.url ?? '/', 'http://localhost' );
				// A mini game's short address (play-pages.js), with or without its slash, as Cloudflare's
				// assets serve its <id>.html.
				const game = PLAY_PATHS.test( url.pathname ) && playPages().find( p => url.pathname.replace( /\/$/, '' ) === p.path );
				if ( game ) return send( res, 'text/html; charset=utf-8', game.html );
				// (Every world's, or Vite's fallback would answer /vesta/ with the game's own page.)
				if ( url.pathname !== '/sitemap.xml' && ! PAGES_AT.test( url.pathname ) ) return next();
				// A file (a world's height.bin and colour.webp, which the game fetches from /moon/ to
				// /ceres/) is never a page: it's passed on, to be served from drive/public/ as before.
				if ( /\.[a-z0-9]+$/i.test( url.pathname ) && url.pathname !== '/sitemap.xml' ) return next();
				// Made afresh each time, so an edit to places.js or a world's words shows on a reload.
				const { pages: sitePagesNow, sitemap } = sitePages( { when: () => today() } );
				if ( url.pathname === '/sitemap.xml' ) return send( res, 'application/xml; charset=utf-8', sitemap );
				const pages = [ ...sitePagesNow, ...buildSitePages(), ...buildSeoPages() ];
				const page = pages.find( p => p.path === url.pathname );
				if ( page ) return send( res, 'text/html; charset=utf-8', page.html );
				// As Cloudflare's assets do: the address without its slash is sent on to it.
				if ( pages.some( p => p.path === `${ url.pathname }/` ) ) {

					res.statusCode = 307;
					res.setHeader( 'Location', `${ url.pathname }/${ url.search }` );
					return res.end();

				}

				next();

			} );

		},
		buildStart() {

			// Consumer law and Stripe both ask for who runs the shop and how to reach them before anyone
			// pays: say so if the environment blanks either out (legal.js).
			const missing = missingContact( contactDetails() );
			if ( missing.length ) this.warn( `World Drive's contact page and policies are missing ${ missing.join( ', ' ) }: set them before taking payments (docs/world-drive.md, "Legal pages").` );

		},
		generateBundle() {

			const { pages, sitemap } = sitePages();
			for ( const page of pages ) this.emitFile( { type: 'asset', fileName: page.file, source: page.html } );
			for ( const page of playPages() ) this.emitFile( { type: 'asset', fileName: page.file, source: page.html } );
			this.emitFile( { type: 'asset', fileName: 'sitemap.xml', source: sitemap } );

		},
	};

}

function send( res, type, text ) {

	res.setHeader( 'Content-Type', type );
	res.end( text );

}

// --- the pages ---

function placePage( place, places ) {

	const others = places.filter( other => other !== place );
	const url = SITE + place.path;
	const card = existsSync( join( PUBLIC, 'og', `${ place.slug }.png` ) ) ? `/og/${ place.slug }.png` : CARD;
	const data = [
		breadcrumbs( [ [ NAME, '/' ], [ 'Places to drive', '/drive/' ], [ place.name, place.path ] ] ),
		{
			'@context': 'https://schema.org',
			'@type': 'WebPage',
			name: place.title,
			description: place.description,
			url,
			inLanguage: 'en',
			isPartOf: { '@type': 'WebSite', name: NAME, url: `${ SITE }/` },
			primaryImageOfPage: SITE + card,
			about: {
				'@type': 'Place',
				name: place.name,
				address: place.region,
				geo: { '@type': 'GeoCoordinates', latitude: place.lat, longitude: place.lon },
			},
		},
	];

	return page( {
		title: `${ place.title } – ${ NAME }`,
		social: place.title,
		description: place.description,
		path: place.path,
		card,
		cardAlt: `${ place.name } in World Drive: drive it in 3D, free in your browser`,
		data,
		body: `
	<nav class="crumbs" aria-label="Breadcrumb"><a href="/">World Drive</a> <span aria-hidden="true">›</span> <a href="/drive/">Places to drive</a> <span aria-hidden="true">›</span> <span aria-current="page">${ esc( place.name ) }</span></nav>
	<section class="hero">
		<p class="region">${ esc( place.region ) }</p>
		<h1>${ esc( place.title ) }</h1>
		<p class="lede">${ esc( place.description ) }</p>
		<p><a class="go" href="${ esc( place.play ) }">Drive here</a></p>
		<p class="note">Opens World Drive with ${ esc( place.called ?? place.name ) } pinned on the globe: pick your ride and press <b>Drive here</b> to drop in. Free, in your browser, with nothing to download.</p>
	</section>
	<section>
		<h2>About ${ esc( place.called ?? place.name ) }</h2>
		${ place.about.map( text => `<p>${ esc( text ) }</p>` ).join( '\n\t\t' ) }
	</section>
	<section>
		<h2>What to do there</h2>
		<ul>
			${ place.todo.map( text => `<li>${ esc( text ) }</li>` ).join( '\n\t\t\t' ) }
		</ul>
		${ place.open ? '<p class="note">Out here it\'s mostly open country: the land, the road and the view, with few buildings.</p>' : '' }
	</section>
	${ howToPlay() }
	<section>
		<h2>More places to drive</h2>
		<ul class="places">
			${ others.map( other => `<li><a href="${ other.path }">${ esc( other.name ) }<span>${ esc( other.region ) }</span></a></li>` ).join( '\n\t\t\t' ) }
			${ OFF_EARTH.map( worldLink ).join( '\n\t\t\t' ) }
		</ul>
		<p>Or anywhere else: search for any city, landmark or address on the globe, type coordinates, or tap the globe to drop a pin.</p>
	</section>`,
	} );

}

// Driving in space: the other worlds together, for those searching for a game to drive on other
// planets, the Moon or Mars rather than one of them by name. Each with its gravity, what it's made
// from, a few of its places and its own page.
function spacePage() {

	const title = 'Space Driving Game: Drive the Moon, Mars and Asteroids';
	const description = 'A free space driving game in your browser: drive the real Moon, Mars, Mercury, Venus, Phobos, Deimos, Pluto, Charon, Enceladus, Vesta, Ceres and Bennu in 3D.';
	const worlds = OFF_EARTH.map( id => ( { id, site: WORLD_SITES[ id ], places: worldPlaces( id ), gravity: Math.round( WORLDS[ id ].gravity * 1000 ) / 10 } ) );
	const data = [
		breadcrumbs( [ [ NAME, '/' ], [ 'Drive in space', '/space/' ] ] ),
		{
			'@context': 'https://schema.org',
			'@type': 'CollectionPage',
			name: title,
			description,
			url: `${ SITE }/space/`,
			inLanguage: 'en',
			isPartOf: { '@type': 'WebSite', name: NAME, url: `${ SITE }/` },
			mainEntity: {
				'@type': 'ItemList',
				itemListElement: worlds.map( ( { id }, i ) => ( { '@type': 'ListItem', position: i + 1, url: `${ SITE }/${ id }/`, name: `Drive on ${ TheWorld( id ).replace( /^The /, 'the ' ) }` } ) ),
			},
		},
	];

	return page( {
		title: `${ title } – ${ NAME }`,
		social: title,
		description,
		path: '/space/',
		card: existsSync( join( PUBLIC, 'og', 'moon.png' ) ) ? '/og/moon.png' : CARD,
		cardAlt: 'World Drive in space: drive the Moon, Mars, Mercury, Venus, Vesta, Ceres, Phobos, Deimos, Pluto, Charon, Enceladus and Bennu in 3D, free in your browser',
		data,
		body: `
	<nav class="crumbs" aria-label="Breadcrumb"><a href="/">World Drive</a> <span aria-hidden="true">›</span> <span aria-current="page">Drive in space</span></nav>
	<section class="hero">
		<h1>${ esc( title ) }</h1>
		<p class="lede">World Drive's globe turns to ${ listed( OFF_EARTH.map( id => WORLDS[ id ].the ), 'and' ) }: real worlds, built from NASA's own maps of their ground, that you drive in your browser with nothing to download. Every crater, canyon and mountain is where it really is, and on all but Venus the low gravity turns every bump into a long, slow jump.</p>
		<p><a class="go" href="${ esc( worlds[ 0 ].places[ 0 ]?.play ?? '/' ) }">Drive on ${ esc( TheWorld( worlds[ 0 ].id ).replace( /^The /, 'the ' ) ) }</a></p>
		<p class="note">Free, as much as you like: the other worlds have no daily limit. On a computer, a phone or a tablet.</p>
	</section>
	<ul class="cards">
		${ worlds.map( ( { id, site, places, gravity } ) => `<li>
			<h2><a href="/${ id }/">Drive on ${ esc( TheWorld( id ).replace( /^The /, 'the ' ) ) }</a></h2>
			<p class="region">${ esc( site.tagline ) } · ${ esc( site.gravity ?? `${ gravity }% of the Earth's gravity` ) }</p>
			<p>${ site.others }</p>
			<p>${ places.slice( 0, 4 ).map( place => `<a href="${ place.path }">${ esc( place.name ) }</a>` ).join( ' · ' ) }</p>
			<p><a class="small-go" href="${ esc( places[ 0 ]?.play ?? `/${ id }/` ) }">Drive here</a></p>
		</li>` ).join( '\n\t\t' ) }
	</ul>
	<section>
		<h2>What's it like to drive there?</h2>
		<ul>
			<li><b>Low gravity.</b> A sixth of the Earth's on the Moon, 38% on Mars and Mercury, under 3% on Vesta, Ceres and Charon, 1% on Enceladus, 6% on Pluto: a ramp or a crater's rim throws you high, and a jump can last many seconds. (Venus's is 90% of the Earth's; Phobos's, Deimos's and Bennu's own are so weak a car would drive off them, so they're driven in the Moon's.)</li>
			<li><b>Real places to find.</b> Drive to the Apollo landing sites, Olympus Mons and Valles Marineris, the rovers' landing sites, Mercury's Caloris basin, Venus's Maxwell Montes and Maat Mons, Phobos's great crater Stickney, Vesta's Rheasilvia peak, Ceres's bright salt spots, Pluto's heart of ice, Charon's great canyons, Enceladus's tiger stripes and where OSIRIS-REx took its sample from Bennu, and collect each one's card of real facts.</li>
			<li><b>The real heights.</b> Press <kbd>L</kbd> to colour the ground by its measured height, from the spacecraft's own laser, radar and camera data.</li>
			<li><b>With others.</b> Everyone driving the same area is there with you, as on the Earth, and a party link brings friends to any world. <a href="/multiplayer/">Driving with friends</a>.</li>
			<li><b>Challenges.</b> A weekly and a monthly challenge on every world, with a leaderboard and ghosts to race.</li>
		</ul>
	</section>
	<section>
		<h2>And the Earth</h2>
		<p>Back home, drive anywhere on Earth in Google's photorealistic 3D map: your own street, Times Square, a pass in the Alps. <a href="/drive/">Places to drive on Earth</a>.</p>
	</section>
	${ howToPlay() }`,
	} );

}

// Driving with others: for those searching for a multiplayer driving game in the browser, to play
// with friends. What's true of World Drive's (docs/world-drive.md, "Driving with others"): everyone
// driving an area together, as ghosts, party links, on every world, no chat; challenges with ghosts
// and a friend's link.
function multiplayerPage() {

	const title = 'Multiplayer Driving Game in Your Browser';
	const description = 'Drive with friends in World Drive, free in your browser: send a party link and drive together anywhere on Earth, on the Moon or Mars, and race each other\'s ghosts.';
	const data = [
		breadcrumbs( [ [ NAME, '/' ], [ 'Drive with friends', '/multiplayer/' ] ] ),
		{
			'@context': 'https://schema.org',
			'@type': 'WebPage',
			name: title,
			description,
			url: `${ SITE }/multiplayer/`,
			inLanguage: 'en',
			isPartOf: { '@type': 'WebSite', name: NAME, url: `${ SITE }/` },
		},
	];

	return page( {
		title: `${ title } – ${ NAME }`,
		social: title,
		description,
		path: '/multiplayer/',
		card: CARD,
		cardAlt: 'World Drive: drive with friends anywhere on Earth or on the Moon, free in your browser',
		data,
		body: `
	<nav class="crumbs" aria-label="Breadcrumb"><a href="/">World Drive</a> <span aria-hidden="true">›</span> <span aria-current="page">Drive with friends</span></nav>
	<section class="hero">
		<h1>${ esc( title ) }</h1>
		<p class="lede">World Drive is a free online driving game you play with others in your browser, with nothing to download and no account needed. Drop in anywhere on Earth in photorealistic 3D, or on ${ listed( OFF_EARTH.map( id => WORLDS[ id ].the ), 'and' ) }, and drive with whoever is there, or bring your friends with a link.</p>
		<p><a class="go" href="/">Play World Drive</a></p>
	</section>
	<section>
		<h2>Two ways to drive together</h2>
		<ul>
			<li><b>Nearby.</b> When you drop in you're in the room for the area you're in, about 11 km across, and see everyone else driving there in their own rides, with their names over them. A busy spot is busy.</li>
			<li><b>A party with your friends.</b> Press <b>Invite friends</b> and send the link. Whoever opens it joins your party wherever each of you is, on any world, and can jump straight to where you're driving.</li>
		</ul>
		<p>On the globe, glowing dots show where people are driving right now and how many, so you can drop in where it's busy.</p>
	</section>
	<section>
		<h2>Race your friends</h2>
		<ul>
			<li><b>Challenges.</b> A weekly and a monthly challenge on every world: checkpoint sprints, collecting them all, or racing to a landmark, each with its own leaderboard.</li>
			<li><b>Ghosts.</b> Every run is recorded, so you race a ghost of the best time, or of your own.</li>
			<li><b>Challenge a friend.</b> Share a link to your best run: it opens the game racing your ghost, so a friend has a time to beat.</li>
			<li><b>Levels and leaderboards.</b> Driving earns XP for 50 levels of cars, paint, boost trails and titles, and the stunt boards keep the best scores.</li>
		</ul>
	</section>
	<section>
		<h2>Good to know</h2>
		<ul>
			<li>Cars are ghosts that pass through each other, so nobody can ram you off the road, and there's no chat: just driving. Press <kbd>H</kbd> for the horn.</li>
			<li>Others see your nickname (or a guest name), your level, your ride and where your car is in the game, never where you really are. You can switch it off in the pause menu.</li>
			<li>It works on a computer, a phone or a tablet, so friends on different devices can drive together.</li>
		</ul>
	</section>
	<section>
		<h2>Where to drive</h2>
		<ul class="places">
			<li><a href="/drive/">Places on Earth<span>Famous roads, bridges and cities</span></a></li>
			<li><a href="/space/">Drive in space<span>The Moon, Mars, Mercury, Venus, Vesta, Ceres, Phobos, Deimos, Pluto, Charon, Enceladus and Bennu</span></a></li>
			${ OFF_EARTH.map( worldLink ).join( '\n\t\t\t' ) }
		</ul>
	</section>
	${ howToPlay() }`,
	} );

}

// A legal page (legal.js): the privacy policy, the terms, refunds and cancelling, or contact.
function legalPage( { slug, title, crumb, description, body } ) {

	const path = `/${ slug }/`;
	const data = [
		breadcrumbs( [ [ NAME, '/' ], [ crumb, path ] ] ),
		{
			'@context': 'https://schema.org',
			'@type': slug === 'contact' ? 'ContactPage' : 'WebPage',
			name: title,
			description,
			url: SITE + path,
			inLanguage: 'en',
			isPartOf: { '@type': 'WebSite', name: NAME, url: `${ SITE }/` },
		},
	];
	return page( {
		title: `${ title } – ${ NAME }`,
		social: `${ NAME }: ${ title }`,
		description,
		path,
		card: CARD,
		cardAlt: 'World Drive: drive anywhere on Earth or on the Moon, free in your browser',
		data,
		body: `
	<nav class="crumbs" aria-label="Breadcrumb"><a href="/">World Drive</a> <span aria-hidden="true">›</span> <span aria-current="page">${ esc( crumb ) }</span></nav>
	<section class="legal">
		<h1>${ esc( title ) }</h1>
		${ body }
	</section>`,
	} );

}

// A World Drive Build legal page: the same look as the game's (site.css), in Build's slate and safety
// yellow, kept out of search, with links to the others and back to Build at its foot. No script, and
// nothing loaded from anyone else.
const BUILD_CSS = `
		body {
			background: #11171d;
		}
		.brand b {
			margin-left: 6px;
			padding: 2px 8px;
			border-radius: 4px;
			background: var( --accent );
			color: var( --accent-ink );
			font-size: 15px;
			font-style: normal;
			vertical-align: middle;
		}
		.legal code {
			font-size: 14px;
			overflow-wrap: anywhere;
		}
		.legal .credits {
			font-size: 14px;
		}
`;
function buildLegalPage( { slug, title, crumb, description, body } ) {

	const path = `/build/${ slug }/`;
	const css = readFileSync( join( HERE, 'site.css' ), 'utf8' );
	return `<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<title>${ esc( title ) } – World Drive Build</title>
	<meta name="description" content="${ esc( description ) }" />
	<!-- Out of search for now, like the rest of /build/ while it's on trial. -->
	<meta name="robots" content="noindex, nofollow" />
	<link rel="canonical" href="${ SITE + path }" />
	<meta name="theme-color" content="#11171d" />
	<link rel="icon" href="/favicon.ico?v=2" sizes="48x48" />
	<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml" />
	<link rel="icon" href="/icons/favicon-32.png?v=2" type="image/png" sizes="32x32" />
	<style>
${ css }${ BUILD_CSS }	</style>
</head>
<body>
<header class="top">
	<a class="brand" href="/build/">World Drive <b>Build</b></a>
	<a class="play" href="/build/">Open Build</a>
</header>
<main>
	<nav class="crumbs" aria-label="Breadcrumb"><a href="/build/">World Drive Build</a> <span aria-hidden="true">›</span> <span aria-current="page">${ esc( crumb ) }</span></nav>
	<section class="legal">
		<h1>${ esc( title ) }</h1>
		${ body }
	</section>
</main>
<footer>
	<p>${ BUILD_LEGAL_LINKS.map( ( [ name, href ] ) => `<a href="${ href }">${ esc( name ) }</a>` ).join( ' · ' ) }</p>
	<p><a href="/build/">World Drive Build</a> · <a href="/">World Drive</a></p>
</footer>
</body>
</html>
`;

}

// Another world among the Earth's places, in each one's list of the others.
function worldLink( id ) {

	return `<li><a href="/${ id }/">${ esc( TheWorld( id ) ) }<span>${ esc( WORLD_SITES[ id ].tagline ) }</span></a></li>`;

}

function hubPage( places ) {

	const title = 'Places to Drive in 3D';
	const description = 'Famous roads, bridges and cities to drive in World Drive, the free 3D driving game: the Golden Gate Bridge, Times Square, Monaco, Shibuya and more.';
	const data = [
		breadcrumbs( [ [ NAME, '/' ], [ 'Places to drive', '/drive/' ] ] ),
		{
			'@context': 'https://schema.org',
			'@type': 'CollectionPage',
			name: title,
			description,
			url: `${ SITE }/drive/`,
			inLanguage: 'en',
			isPartOf: { '@type': 'WebSite', name: NAME, url: `${ SITE }/` },
			mainEntity: {
				'@type': 'ItemList',
				itemListElement: places.map( ( place, i ) => ( { '@type': 'ListItem', position: i + 1, url: SITE + place.path, name: place.name } ) ),
			},
		},
	];

	return page( {
		title: `${ title } – ${ NAME }`,
		social: title,
		description,
		path: '/drive/',
		card: CARD,
		cardAlt: 'World Drive: pick anywhere on Earth, drop in and drive it in 3D',
		data,
		body: `
	<nav class="crumbs" aria-label="Breadcrumb"><a href="/">World Drive</a> <span aria-hidden="true">›</span> <span aria-current="page">Places to drive</span></nav>
	<section class="hero">
		<h1>Places to drive</h1>
		<p class="lede">World Drive drops you into Google's photorealistic 3D map of the real world, anywhere on Earth. These are a few places to start: each opens the game with the place pinned on the globe.</p>
		<p><a class="go" href="/">Play World Drive</a></p>
	</section>
	<ul class="cards">
		${ places.map( place => `<li>
			<h2><a href="${ place.path }">${ esc( place.name ) }</a></h2>
			<p class="region">${ esc( place.region ) }</p>
			<p>${ esc( place.description ) }</p>
			<p><a class="small-go" href="${ esc( place.play ) }">Drive here</a></p>
		</li>` ).join( '\n\t\t' ) }
	</ul>
	<p>Or anywhere else: search for any city, landmark or address on the globe, type coordinates, or tap the globe to drop a pin.</p>
	<section>
		<h2>And ${ listed( OFF_EARTH.map( id => WORLDS[ id ].the ), 'and' ) }</h2>
		${ OFF_EARTH.map( id => `<p>${ WORLD_SITES[ id ].others }</p>` ).join( '\n\t\t' ) }
	</section>
	${ howToPlay() }`,
	} );

}

// A place's page on another world: as an Earth place's, under that world (The Moon, Vesta), with
// where it is on it in its words (schema.org's GeoCoordinates are the Earth's, so its structured
// data has none), what World Drive's world is and isn't, and links to its other places.
function worldPage( id, place, places ) {

	const site = WORLD_SITES[ id ];
	const world = TheWorld( id );
	const on = onWorld( id );
	const others = places.filter( other => other !== place );
	const url = SITE + place.path;
	const card = existsSync( join( PUBLIC, 'og', `${ id }-${ place.slug }.png` ) ) ? `/og/${ id }-${ place.slug }.png` : CARD;
	const called = place.called ?? place.name;
	const data = [
		breadcrumbs( [ [ NAME, '/' ], [ world, `/${ id }/` ], [ place.name, place.path ] ] ),
		{
			'@context': 'https://schema.org',
			'@type': 'WebPage',
			name: place.title,
			description: place.description,
			url,
			inLanguage: 'en',
			isPartOf: { '@type': 'WebSite', name: NAME, url: `${ SITE }/` },
			primaryImageOfPage: SITE + card,
			about: { '@type': 'Place', name: place.name, containedInPlace: { '@type': 'Place', name: world } },
		},
	];

	return page( {
		title: `${ place.title } – ${ NAME }`,
		social: place.title,
		description: place.description,
		path: place.path,
		card,
		cardAlt: `${ place.name } ${ on } in World Drive: drive it in 3D, free in your browser`,
		data,
		credit: site.credit,
		body: `
	<nav class="crumbs" aria-label="Breadcrumb"><a href="/">World Drive</a> <span aria-hidden="true">›</span> <a href="/${ id }/">${ esc( world ) }</a> <span aria-hidden="true">›</span> <span aria-current="page">${ esc( place.name ) }</span></nav>
	<section class="hero">
		<p class="region">${ esc( world ) } · ${ esc( place.region ) }</p>
		<h1>${ esc( place.title ) }</h1>
		<p class="lede">${ esc( place.description ) }</p>
		<p><a class="go" href="${ esc( place.play ) }">Drive here</a></p>
		<p class="note">Opens World Drive ${ on } with ${ esc( called ) } pinned on the globe: pick your ride and press <b>Drive here</b> to drop in. Free, in your browser, with nothing to download.</p>
	</section>
	<section>
		<h2>About ${ esc( called ) }</h2>
		${ place.about.map( text => `<p>${ esc( text ) }</p>` ).join( '\n\t\t' ) }
		<p class="note">${ OnWorld( id ) } at ${ latLon( place ) } (${ esc( site.coordinates ) }).</p>
	</section>
	<section>
		<h2>What to do there</h2>
		<ul>
			${ place.todo.map( text => `<li>${ esc( text ) }</li>` ).join( '\n\t\t\t' ) }
		</ul>
	</section>
	<section>
		<h2>${ esc( world ) } in World Drive</h2>
		<ul>
			${ site.driving.map( text => `<li>${ text }</li>` ).join( '\n\t\t\t' ) }
		</ul>
		${ site.made.map( text => `<p>${ esc( text ) }</p>` ).join( '\n\t\t' ) }
		${ place.game ? `<p>${ esc( place.game ) }</p>` : '' }
	</section>
	${ howToPlay() }
	<section>
		<h2>More places to drive ${ on }</h2>
		<ul class="places">
			${ others.map( other => `<li><a href="${ other.path }">${ esc( other.name ) }<span>${ esc( other.region ) }</span></a></li>` ).join( '\n\t\t\t' ) }
		</ul>
		<p>Or anywhere else ${ on }: ${ esc( site.search ) }, type coordinates, or tap the globe to drop a pin. <a href="/${ id }/">All about driving ${ on }</a> · <a href="/drive/">Places to drive on the Earth</a></p>
	</section>`,
	} );

}

// Another world's own page: what driving it in World Drive is, how World Drive's is made, and its
// places. Its driving list (`driving`) is trusted HTML, as on its places' pages.
function worldHubPage( id, places ) {

	const site = WORLD_SITES[ id ];
	const world = TheWorld( id );
	const on = onWorld( id );
	const { title, description } = site;
	const card = existsSync( join( PUBLIC, 'og', `${ id }.png` ) ) ? `/og/${ id }.png` : CARD;
	// Its Drive on <world> pins the first of them (the Moon's Tranquility Base, Mars's Olympus Mons,
	// Vesta's Rheasilvia's central peak, Ceres's Occator).
	const first = places[ 0 ];
	const data = [
		breadcrumbs( [ [ NAME, '/' ], [ world, `/${ id }/` ] ] ),
		{
			'@context': 'https://schema.org',
			'@type': 'CollectionPage',
			name: title,
			description,
			url: `${ SITE }/${ id }/`,
			inLanguage: 'en',
			isPartOf: { '@type': 'WebSite', name: NAME, url: `${ SITE }/` },
			primaryImageOfPage: SITE + card,
			about: { '@type': 'Place', name: world },
			mainEntity: {
				'@type': 'ItemList',
				itemListElement: places.map( ( place, i ) => ( { '@type': 'ListItem', position: i + 1, url: SITE + place.path, name: place.name } ) ),
			},
		},
	];

	return page( {
		title: `${ title } – ${ NAME }`,
		social: site.social,
		description,
		path: `/${ id }/`,
		card,
		cardAlt: site.cardAlt,
		data,
		credit: site.credit,
		body: `
	<nav class="crumbs" aria-label="Breadcrumb"><a href="/">World Drive</a> <span aria-hidden="true">›</span> <span aria-current="page">${ esc( world ) }</span></nav>
	<section class="hero">
		<h1>Drive ${ on }</h1>
		<p class="lede">${ esc( site.lede ) }</p>
		<p><a class="go" href="${ esc( first.play ) }">Drive ${ on }</a></p>
		<p class="note">Opens World Drive ${ on } with ${ esc( first.called ?? first.name ) }, ${ esc( site.first ) }, pinned on the globe: press <b>Drive here</b> to drop in there, or pick anywhere else. Free, in your browser, with nothing to download.</p>
	</section>
	<section>
		<h2>The real ${ esc( WORLDS[ id ].name ) }, from ${ esc( site.from ?? 'NASA\'s maps' ) }</h2>
		${ site.made.map( text => `<p>${ esc( text ) }</p>` ).join( '\n\t\t' ) }
		<p>${ esc( site.data ) }</p>
	</section>
	<section>
		<h2>Driving there</h2>
		<ul>
			${ site.driving.map( text => `<li>${ text }</li>` ).join( '\n\t\t\t' ) }
		</ul>
	</section>
	<h2>Where to drive ${ on }</h2>
	<ul class="cards">
		${ places.map( place => `<li>
			<h2><a href="${ place.path }">${ esc( place.name ) }</a></h2>
			<p class="region">${ esc( place.region ) }</p>
			<p>${ esc( place.description ) }</p>
			<p><a class="small-go" href="${ esc( place.play ) }">Drive here</a></p>
		</li>` ).join( '\n\t\t' ) }
	</ul>
	<p>Or anywhere else ${ on }: ${ esc( site.search ) }, type coordinates, or tap the globe to drop a pin.</p>
	${ howToPlay() }
	<section>
		<h2>${ esc( site.elsewhere.heading ) }</h2>
		<p>${ site.elsewhere.html }</p>
	</section>`,
	} );

}

// "43.31° S, 11.36° W": a place on another world, as its pages say it.
function latLon( { lat, lon } ) {

	return `${ Math.abs( lat ).toFixed( 2 ) }° ${ lat < 0 ? 'S' : 'N' }, ${ Math.abs( lon ).toFixed( 2 ) }° ${ lon < 0 ? 'W' : 'E' }`;

}

function howToPlay() {

	return `<section>
		<h2>How to play</h2>
		<p>World Drive is a free arcade driving game in your browser. Pick a ride (a pickup, a go-kart or a muscle car to start, and six more cars as you level up), drop in and drive: hit a wall and you bounce off it into the air, so spin, flip and roll and land on your wheels to score. Boost into overdrive, drift for a mini-turbo, fly over the rooftops, and drive with friends with a party link. Driving earns XP for 50 levels of cars, paint, boost trails and titles. And you can switch the globe to ${ listed( OFF_EARTH.map( id => WORLDS[ id ].the ), 'or' ) } and drive that, in low gravity.</p>
		<p class="keys"><kbd>W</kbd> <kbd>S</kbd> gas and brake · <kbd>A</kbd> <kbd>D</kbd> steer · <kbd>Space</kbd> drift · <kbd>Shift</kbd> boost · <kbd>F</kbd> fly (<kbd>Q</kbd> <kbd>E</kbd> roll and <kbd>Z</kbd> <kbd>X</kbd> loop the plane) · <kbd>R</kbd> back on the road · <kbd>L</kbd> the real heights (Moon, Mars, Mercury, Venus, Vesta, Ceres, Phobos, Pluto, Charon, Enceladus) · <kbd>M</kbd> back to the globe. On a phone or a tablet, buttons on the screen.</p>
	</section>`;

}

// The page round `body`: the head every page has (title, description, canonical address, the
// pictures links unfurl with, icons, structured data) and the header and footer, with the credits
// for the Earth's map or, on another world's pages, that world's.
function page( { title, social, description, path, card, cardAlt, data, body, credit = EARTH_CREDIT } ) {

	const url = SITE + path;
	const css = readFileSync( join( HERE, 'site.css' ), 'utf8' );
	return `<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<title>${ esc( title ) }</title>
	<meta name="description" content="${ esc( description ) }" />
	<link rel="canonical" href="${ url }" />
	<meta name="theme-color" content="#070c16" />
	<meta property="og:site_name" content="${ NAME }" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content="${ esc( social ) }" />
	<meta property="og:description" content="${ esc( description ) }" />
	<meta property="og:url" content="${ url }" />
	<meta property="og:image" content="${ SITE + card }" />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="${ CARD_SIZE[ 0 ] }" />
	<meta property="og:image:height" content="${ CARD_SIZE[ 1 ] }" />
	<meta property="og:image:alt" content="${ esc( cardAlt ) }" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="${ esc( social ) }" />
	<meta name="twitter:description" content="${ esc( description ) }" />
	<meta name="twitter:image" content="${ SITE + card }" />
	<meta name="twitter:image:alt" content="${ esc( cardAlt ) }" />
	<link rel="icon" href="/favicon.ico?v=2" sizes="48x48" />
	<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml" />
	<link rel="icon" href="/icons/favicon-32.png?v=2" type="image/png" sizes="32x32" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2" />
	<link rel="manifest" href="/site.webmanifest" />
	${ data.map( item => `<script type="application/ld+json">${ json( item ) }</script>` ).join( '\n\t' ) }
	<style>
${ css }	</style>
</head>
<body>
<header class="top">
	<a class="brand" href="/"><img src="/icons/mark-64.png" width="32" height="32" alt="" />World <b>Drive</b></a>
	<a class="play" href="/">Play free</a>
</header>
<main>
${ body }
</main>
<footer>
	<p><a href="/">Play World Drive</a> · <a href="/drive/">All places to drive</a> · ${ OFF_EARTH.map( id => `<a href="/${ id }/">Drive ${ onWorld( id ) }</a>` ).join( ' · ' ) }</p>
	<p><a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a> · <a href="/refunds/">Refunds</a> · <a href="/contact/">Contact</a></p>
	<p>${ credit }</p>
</footer>
</body>
</html>
`;

}

// "the Moon and Mars", "the Moon or Mars" ("the Moon, Mars and Vesta" with more).
function listed( words, joiner ) {

	return words.length < 2 ? words.join( '' ) : `${ words.slice( 0, - 1 ).join( ', ' ) } ${ joiner } ${ words.at( - 1 ) }`;

}

function breadcrumbs( trail ) {

	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: trail.map( ( [ name, path ], i ) => ( { '@type': 'ListItem', position: i + 1, name, item: SITE + path } ) ),
	};

}

// A page without a date (see lastChanged) has no <lastmod>: none is better than a wrong one.
function sitemapXml( entries ) {

	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ entries.map( ( { path, date } ) => `\t<url>\n\t\t<loc>${ esc( SITE + path ) }</loc>\n${ date ? `\t\t<lastmod>${ date }</lastmod>\n` : '' }\t</url>` ).join( '\n' ) }
</urlset>
`;

}

// The day (YYYY-MM-DD) the last commit touching `files` was made, so a page's date in the sitemap
// moves when what it says does (Google only trusts lastmod that does) and not on every build.
// Outside git, or for files never committed, today. In a shallow clone (a build server's, cloned
// with only the last commits: Workers Builds') the oldest commit there seems to add every file, so
// every page would get that commit's date, moving on every deploy. So the first time it's asked, a
// shallow clone fetches the rest of its history, the commits and trees only (no files' contents: a
// few seconds and about a megabyte); if that can't be done, null, and the sitemap gives no date.
let unshallowed = false;
export function lastChanged( files ) {

	try {

		const git = args => execFileSync( 'git', args, { cwd: ROOT, encoding: 'utf8', stdio: [ 'ignore', 'pipe', 'ignore' ], timeout: 120000 } ).trim();
		if ( git( [ 'rev-parse', '--is-shallow-repository' ] ) === 'true' ) {

			if ( unshallowed ) return null;
			unshallowed = true;
			try {

				git( [ 'fetch', '--unshallow', '--filter=blob:none', '--quiet' ] );

			} catch {

				return null;

			}

			if ( git( [ 'rev-parse', '--is-shallow-repository' ] ) === 'true' ) return null;

		}

		const date = git( [ 'log', '-1', '--format=%cs', '--', ...files ] );
		if ( /^\d{4}-\d\d-\d\d$/.test( date ) ) return date;

	} catch {

		// No git here (a copy of the site's files): today will do.

	}

	return today();

}

function today() {

	return new Date().toISOString().slice( 0, 10 );

}

export function esc( text ) {

	return String( text ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /"/g, '&quot;' );

}

// JSON for a <script> in the page: nothing in it can end the script early.
function json( value ) {

	return JSON.stringify( value ).replace( /</g, '\\u003c' );

}
