// node scripts/drive-site-images.mjs [icons] [cards] [<world> [<slug>...] [hub]]...: draws World
// Drive's icons and the pictures its links unfurl with into drive/public/ (icons and cards, with none
// named):
//
// - icons: from World Drive's mark (exports/worlddrive-mark-transparent.png: the globe with the road
//   and the car round it), favicon.svg, icons/favicon-32.png and favicon.ico (16, 32 and 48 px) for the
//   tab, icons/mark-64.png and mark-128.png beside the name, apple-touch-icon.png (180 px), and the web
//   app manifest's icons/icon-192.png, icon-512.png and icon-maskable-512.png (its safe circle kept clear).
// - cards: og/world-drive.png, the 1200 × 630 card a link to the game shows in a chat or a post
//   (og:image), drawn over exports/og-hero.png (a picture made with hi3D), and og/<slug>.png for each
//   place's page (drive/site/places.js), whose name, line and Earth are drawn in HTML and CSS and whose
//   car is the muscle car as World Drive draws it, on nothing. No picture of Google's tiles.
// - moon, mars, vesta, ceres (a world made in the page, worlds.js's OFF_EARTH): og/<world>.png for
//   its page (/moon/ to /ceres/), the world from space as World Drive's globe shows it, and
//   og/<world>-<slug>.png for each of its places' pages (drive/site/<world>.js): World Drive itself,
//   dropped in at the place's start spot in a ride, the camera set by it, looking across the sun (on
//   the Moon, toward the Earth where it's low enough in the sky to share the picture with the ground,
//   so it's where it really is), with the words over it as the other cards have them. The Moon and
//   Mars are NASA's (public domain), Vesta and Ceres from NASA's Dawn mission, and all drawn by the
//   game, so these are pictures of them, not of Google's tiles.
// - build: og/build.png, World Drive Build's card (/build/'s og:image), drawn over
//   exports/og-build-hero.png (a construction site at golden hour, made with hi3D), as the game's is. Until a world's are drawn its pages
//   show World Drive's own card (build.js looks for each file). Slow: a drop-in in Chromium's
//   software renderer takes 15 to 30 s and a frame a second or two, so they're only drawn when asked
//   for by name; `moon tycho plato` draws just those places' cards, `mars hub` just Mars's own, and
//   `moon hub mars korolev` some of each (`vesta`, or `ceres`, alone draws all of that world's).
//
// - searches: og/<slug>.png for the pages for what people search for (drive/site/topics.js) and
//   og/city-<slug>.png for City Drive's cities (drive/site/cities.js): each page's own picture
//   (drive/public/site/, the game's own), or the game's hero where it has none, under its words.
//
// Run it after changing the places (a new page gets its card) or the look. Needs Playwright with
// Chromium for the cards, as the tests do; it starts World Drive's dev server (with no Maps key) on
// TEST_VITE_PORT or 5536 and loads nothing from anywhere else.

import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { WORLD_SITES } from '../drive/site/build.js';
import { PLACES } from '../drive/site/places.js';
import { CITIES } from '../drive/site/cities.js';
import { TOPICS } from '../drive/site/topics.js';
import { OFF_EARTH, onWorld, WORLDS } from '../src/drive-app/worlds.js';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PUBLIC = new URL( '../drive/public/', import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5536;
const CARD = [ 1200, 630 ];
// The car on the card, and where the camera looks at it from: ahead (-z), to its right (+x) and
// a little above, so it faces out to the right of the card.
const CAR = 'muscle-car';
const VIEW = [ 1, 0.32, - 0.95 ];

const asked = process.argv.slice( 2 );
const wanted = what => asked.length === 0 ? ! OFF_EARTH.includes( what ) : asked.includes( what );

// World Drive's mark: the globe with the road and the car round it (the logo's emblem, made with hi3D:
// exports/worlddrive-logo.png), cut out on transparent. Every icon is drawn from it.
const MARK = new URL( '../exports/worlddrive-mark-transparent.png', import.meta.url );
// og/world-drive.png's picture: the muscle car leaping off a highway round the Earth over a city at
// sunrise (made with hi3D, Nano-Banana-Pro), cropped to the card with the words over its dark left.
const HERO = new URL( '../exports/og-hero.png', import.meta.url );
const NAVY = '#070c16';
// og/build.png's picture: a city construction site at golden hour (made with hi3D, Nano-Banana 2).
const BUILD_HERO = new URL( '../exports/og-build-hero.png', import.meta.url );

// The words on every card: the name (big, or small over a place's title), the line or the place's
// region, the chips and the address.
const WORDS_CSS = `
		.words { position: absolute; left: 64px; top: 58px; width: 640px; }
		.logo { margin: 0; font-size: 112px; font-weight: 900; font-style: italic; line-height: 0.95; letter-spacing: -2px; text-transform: uppercase; }
		.logo b, .small-logo b { color: #ffd23f; font-weight: 900; }
		.tagline { margin: 22px 0 0; font-size: 31px; font-weight: 700; color: rgba( 244, 247, 251, 0.85 ); }
		.small-logo { margin: 0; font-size: 34px; font-weight: 900; font-style: italic; text-transform: uppercase; letter-spacing: -0.5px; }
		.place { margin: 26px 0 0; font-size: 66px; line-height: 1.02; font-weight: 900; font-style: italic; letter-spacing: -1px; }
		.region { margin: 14px 0 0; font-size: 26px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; color: rgba( 244, 247, 251, 0.75 ); }
		.chips { display: flex; flex-wrap: wrap; gap: 12px; margin: 30px 0 0; }
		.chips span { padding: 10px 18px; border: 1px solid rgba( 255, 255, 255, 0.18 ); border-radius: 14px; background: rgba( 9, 15, 27, 0.7 ); font-size: 22px; font-weight: 800; }
		.url { position: absolute; left: 64px; bottom: 36px; font-size: 26px; font-weight: 800; color: #070c16; background: #ffd23f; padding: 8px 18px; border-radius: 12px; font-style: italic; }`;

// How each Moon place's card is framed (see frameWorld): the ride (vehicle), and where the camera
// looks: toward the Earth where it's in the sky ('earth'), on the near side where it's no higher than
// a picture with the ground in it can show (MOON_EARTH_HIGHEST); else along a heading (degrees from
// north) across the sun, which is from the south-west, so the ground shows its light and shade.
const MOON_SHOTS = {
	'tranquility-base': { vehicle: 'muscle-car', look: 315 },
	'hadley-rille': { vehicle: 'go-kart', look: 135 },
	'taurus-littrow': { vehicle: 'muscle-car', look: 315 },
	tycho: { vehicle: 'go-kart', look: 'earth' },
	copernicus: { vehicle: 'muscle-car', look: 135 },
	aristarchus: { vehicle: 'go-kart', look: 'earth' },
	plato: { vehicle: 'muscle-car', look: 'earth' },
	'mons-huygens': { vehicle: 'go-kart', look: 315 },
	shackleton: { vehicle: 'muscle-car', look: 135 },
	'mare-orientale': { vehicle: 'go-kart', look: 315 },
	tsiolkovskiy: { vehicle: 'muscle-car', look: 135 },
	'von-karman': { vehicle: 'go-kart', look: 315 },
};
// Mars's: headings only (there's no Earth in its sky), across the sun, which is from the
// south-west there too, toward what's highest round the spot where that's across it (a canyon's
// wall, Mount Sharp, a crater's rim) or down into it (Noctis Labyrinthus's canyons, Korolev's moat).
const MARS_SHOTS = {
	'olympus-mons': { vehicle: 'muscle-car', look: 135 },
	'valles-marineris': { vehicle: 'go-kart', look: 135 },
	'bradbury-landing': { vehicle: 'muscle-car', look: 135 },
	'mount-sharp': { vehicle: 'go-kart', look: 315 },
	jezero: { vehicle: 'muscle-car', look: 315 },
	'hellas-planitia': { vehicle: 'go-kart', look: 315 },
	'chryse-planitia': { vehicle: 'muscle-car', look: 135 },
	'meridiani-planum': { vehicle: 'go-kart', look: 135 },
	gusev: { vehicle: 'muscle-car', look: 315 },
	'noctis-labyrinthus': { vehicle: 'go-kart', look: 315 },
	'arsia-mons': { vehicle: 'muscle-car', look: 315 },
	korolev: { vehicle: 'go-kart', look: 135 },
};
// Vesta's and Ceres's: headings too (no moons, nothing in their black skies), across the sun, from
// the south-west there as well, toward what rises or falls most round the spot (heights measured in
// their height.bin over the level): down a peak's or a scarp's steepest side, up to a crater's
// highest rim, toward Urvara's central peak.
const VESTA_SHOTS = {
	'rheasilvia-central-peak': { vehicle: 'muscle-car', look: 135 },
	rheasilvia: { vehicle: 'go-kart', look: 135 },
	marcia: { vehicle: 'muscle-car', look: 135 },
	calpurnia: { vehicle: 'go-kart', look: 135 },
	'divalia-fossae': { vehicle: 'muscle-car', look: 315 },
	'matronalia-rupes': { vehicle: 'go-kart', look: 135 },
	veneneia: { vehicle: 'muscle-car', look: 135 },
	'saturnalia-fossae': { vehicle: 'go-kart', look: 135 },
	'vestalia-terra': { vehicle: 'muscle-car', look: 315 },
	cornelia: { vehicle: 'go-kart', look: 315 },
	claudia: { vehicle: 'muscle-car', look: 315 },
};
const CERES_SHOTS = {
	occator: { vehicle: 'muscle-car', look: 315 },
	'cerealia-facula': { vehicle: 'go-kart', look: 135 },
	'ahuna-mons': { vehicle: 'muscle-car', look: 135 },
	kerwan: { vehicle: 'go-kart', look: 135 },
	yalode: { vehicle: 'muscle-car', look: 315 },
	urvara: { vehicle: 'go-kart', look: 315 },
	dantu: { vehicle: 'muscle-car', look: 135 },
	haulani: { vehicle: 'go-kart', look: 135 },
	ernutet: { vehicle: 'muscle-car', look: 315 },
	juling: { vehicle: 'go-kart', look: 135 },
	kait: { vehicle: 'muscle-car', look: 315 },
};
const MERCURY_SHOTS = {
	'caloris-montes': { vehicle: 'muscle-car', look: 315 },
	'pantheon-fossae': { vehicle: 'go-kart', look: 135 },
	'enterprise-rupes': { vehicle: 'muscle-car', look: 135 },
	'discovery-rupes': { vehicle: 'go-kart', look: 315 },
	'beagle-rupes': { vehicle: 'muscle-car', look: 135 },
	hokusai: { vehicle: 'go-kart', look: 135 },
	rachmaninoff: { vehicle: 'muscle-car', look: 315 },
	'chao-meng-fu': { vehicle: 'go-kart', look: 135 },
	prokofiev: { vehicle: 'muscle-car', look: 135 },
	kertesz: { vehicle: 'go-kart', look: 315 },
	messenger: { vehicle: 'muscle-car', look: 135 },
	raditladi: { vehicle: 'go-kart', look: 135 },
};
// Venus's: first tries, in turn, as Mercury's were, to be looked at when its cards are drawn.
const VENUS_SHOTS = {
	'maxwell-montes': { vehicle: 'muscle-car', look: 135 },
	'maat-mons': { vehicle: 'go-kart', look: 135 },
	'sapas-mons': { vehicle: 'muscle-car', look: 315 },
	'lakshmi-planum': { vehicle: 'go-kart', look: 315 },
	cleopatra: { vehicle: 'muscle-car', look: 135 },
	'artemis-corona': { vehicle: 'go-kart', look: 135 },
	'diana-chasma': { vehicle: 'muscle-car', look: 315 },
	'baltis-vallis': { vehicle: 'go-kart', look: 135 },
	mead: { vehicle: 'muscle-car', look: 315 },
	'seoritsu-farra': { vehicle: 'go-kart', look: 135 },
	'venera-13': { vehicle: 'muscle-car', look: 135 },
	'venera-9': { vehicle: 'go-kart', look: 315 },
};
// Phobos's: first tries, in turn, as Venus's were, to be looked at when its cards are drawn. On the
// side facing Mars it's in the sky (looks.js, inSky), so most look its way.
const PHOBOS_SHOTS = {
	stickney: { vehicle: 'muscle-car', look: 135 },
	'sub-mars': { vehicle: 'go-kart', look: 135 },
	limtoc: { vehicle: 'muscle-car', look: 315 },
	hall: { vehicle: 'go-kart', look: 315 },
	'kepler-dorsum': { vehicle: 'muscle-car', look: 135 },
	'laputa-regio': { vehicle: 'go-kart', look: 135 },
	'lagado-planitia': { vehicle: 'muscle-car', look: 315 },
	gulliver: { vehicle: 'go-kart', look: 135 },
	roche: { vehicle: 'muscle-car', look: 315 },
	drunlo: { vehicle: 'go-kart', look: 135 },
	grildrig: { vehicle: 'muscle-car', look: 135 },
	'anti-mars': { vehicle: 'go-kart', look: 315 },
};
// Pluto's and Charon's: first tries, in turn, as Phobos's were. Each hangs in the other's sky on the
// side that faces it (looks.js, inSky), so the spots there look its way.
const PLUTO_SHOTS = {
	'sputnik-planitia': { vehicle: 'muscle-car', look: 135 },
	'tombaugh-regio': { vehicle: 'go-kart', look: 135 },
	'wright-mons': { vehicle: 'muscle-car', look: 315 },
	'tenzing-montes': { vehicle: 'go-kart', look: 315 },
	'hillary-montes': { vehicle: 'muscle-car', look: 135 },
	'al-idrisi-montes': { vehicle: 'go-kart', look: 135 },
	'tartarus-dorsa': { vehicle: 'muscle-car', look: 315 },
	'belton-regio': { vehicle: 'go-kart', look: 135 },
	burney: { vehicle: 'muscle-car', look: 315 },
	'virgil-fossae': { vehicle: 'go-kart', look: 135 },
	'lowell-regio': { vehicle: 'muscle-car', look: 135 },
	'sub-charon': { vehicle: 'go-kart', look: 135 },
};
const CHARON_SHOTS = {
	'sub-pluto': { vehicle: 'muscle-car', look: 135 },
	'kubrick-mons': { vehicle: 'go-kart', look: 135 },
	'butler-mons': { vehicle: 'muscle-car', look: 315 },
	'clarke-montes': { vehicle: 'go-kart', look: 135 },
	'argo-chasma': { vehicle: 'muscle-car', look: 135 },
	'mandjet-chasma': { vehicle: 'go-kart', look: 315 },
	'caleuche-chasma': { vehicle: 'muscle-car', look: 315 },
	dorothy: { vehicle: 'go-kart', look: 135 },
	'neverland-regio': { vehicle: 'muscle-car', look: 135 },
	'mccaffrey-dorsum': { vehicle: 'go-kart', look: 315 },
	pirx: { vehicle: 'muscle-car', look: 135 },
	nasreddin: { vehicle: 'go-kart', look: 315 },
};
// Enceladus's: Saturn hangs over the side that faces it (0° E), so the spots there look west, its way.
const ENCELADUS_SHOTS = {
	'sub-saturn': { vehicle: 'muscle-car', look: 135 },
	'baghdad-sulcus': { vehicle: 'go-kart', look: 315 },
	'damascus-sulcus': { vehicle: 'muscle-car', look: 315 },
	'south-pole': { vehicle: 'go-kart', look: 135 },
	'samarkand-sulci': { vehicle: 'muscle-car', look: 250 },
	'harran-sulci': { vehicle: 'go-kart', look: 135 },
	'labtayt-sulci': { vehicle: 'muscle-car', look: 315 },
	'sarandib-planitia': { vehicle: 'go-kart', look: 270 },
	'diyar-planitia': { vehicle: 'muscle-car', look: 135 },
	'ali-baba': { vehicle: 'go-kart', look: 135 },
	aladdin: { vehicle: 'muscle-car', look: 315 },
	dunyazad: { vehicle: 'go-kart', look: 135 },
};
const DEIMOS_SHOTS = {
	'sub-mars': { vehicle: 'muscle-car', look: 135 },
	voltaire: { vehicle: 'go-kart', look: 315 },
	swift: { vehicle: 'muscle-car', look: 135 },
	leading: { vehicle: 'go-kart', look: 270 },
	trailing: { vehicle: 'muscle-car', look: 90 },
	'anti-mars': { vehicle: 'go-kart', look: 135 },
	'south-hollow': { vehicle: 'muscle-car', look: 315 },
	'north-pole': { vehicle: 'go-kart', look: 135 },
};
const BENNU_SHOTS = {
	hokioi: { vehicle: 'go-kart', look: 135 },
	'roc-saxum': { vehicle: 'muscle-car', look: 315 },
	'benben-saxum': { vehicle: 'go-kart', look: 135 },
	'simurgh-saxum': { vehicle: 'muscle-car', look: 90 },
	minokawa: { vehicle: 'go-kart', look: 270 },
	'tlanuwa-regio': { vehicle: 'muscle-car', look: 135 },
	huhuk: { vehicle: 'go-kart', look: 315 },
	bralgah: { vehicle: 'muscle-car', look: 135 },
	alicanto: { vehicle: 'go-kart', look: 270 },
	'thorondor-saxum': { vehicle: 'muscle-car', look: 315 },
	'gullinkambi-saxum': { vehicle: 'go-kart', look: 135 },
	wuchowsen: { vehicle: 'muscle-car', look: 135 },
};
// And what every one has, unless its own says otherwise: the field of view (°, driving's own); where
// on the card the ride and the Earth are (rideAt, earthAt: across and up, -1 to 1, both on the
// right, the words' side clear); how far the ride's turned from facing away from the camera (°);
// and, with no Earth to look at, how far up the camera looks (°).
const FRAME = { fov: 70, rideAt: [ 0.4, - 0.45 ], earthAt: [ 0.45, 0.75 ], turn: 145, pitch: - 5 };
// Higher in the sky than this (°), the Earth and the ground can't both be in the picture.
const MOON_EARTH_HIGHEST = 56;
// Each world's cards: the chips on them (what it's made from, and on its own page's its gravity),
// how its places' are framed, and where its globe looks on its own page's (lat, lon: the middle of
// the view; nearer: a share of the globe's own distance): the Moon's near side; Mars's Tharsis
// volcanoes and Valles Marineris; Vesta's Rheasilvia, its central peak on the limb; Ceres's Occator
// and its bright spots; Mercury's Caloris; Venus's Atla Regio, Maat Mons among its volcanoes;
// Phobos's Stickney, on the side that faces Mars; Pluto's heart; Charon's side facing Pluto, its
// canyons and red north pole; Enceladus's tiger stripes, from over its southern half; Deimos's side
// facing Mars; Bennu's Hokioi and Roc Saxum.
const WORLD_CARDS = {
	moon: { real: 'The real Moon, from NASA', gravity: 'A sixth of the gravity', shots: MOON_SHOTS, globe: { lat: 10, lon: 8, nearer: 0.9 } },
	mars: { real: 'The real Mars, from NASA', gravity: '38% of the gravity', shots: MARS_SHOTS, globe: { lat: - 2, lon: - 88, nearer: 0.9 } },
	vesta: { real: 'The real Vesta, from NASA\'s Dawn', gravity: '2.5% of the gravity', shots: VESTA_SHOTS, globe: { lat: - 40, lon: 80, nearer: 0.9 } },
	ceres: { real: 'The real Ceres, from NASA\'s Dawn', gravity: '2.9% of the gravity', shots: CERES_SHOTS, globe: { lat: 15, lon: - 120, nearer: 0.9 } },
	mercury: { real: 'The real Mercury, from NASA\'s MESSENGER', gravity: '38% of the gravity', shots: MERCURY_SHOTS, globe: { lat: 25, lon: 160, nearer: 0.9 } },
	venus: { real: 'The real Venus, from NASA\'s Magellan', gravity: '90% of the gravity', shots: VENUS_SHOTS, globe: { lat: 0, lon: - 170, nearer: 0.9 } },
	phobos: { real: 'The real Phobos, from ESA\'s Mars Express', gravity: 'Driven in the Moon\'s gravity', shots: PHOBOS_SHOTS, globe: { lat: 0, lon: - 40, nearer: 0.9 } },
	pluto: { real: 'The real Pluto, from NASA\'s New Horizons', gravity: '6% of the gravity', shots: PLUTO_SHOTS, globe: { lat: 15, lon: 175, nearer: 0.9 } },
	charon: { real: 'The real Charon, from NASA\'s New Horizons', gravity: '2.9% of the gravity', shots: CHARON_SHOTS, globe: { lat: 25, lon: 20, nearer: 0.9 } },
	enceladus: { real: 'The real Enceladus, from NASA\'s Cassini', gravity: '1.2% of the gravity', shots: ENCELADUS_SHOTS, globe: { lat: - 40, lon: 60, nearer: 0.9 } },
	deimos: { real: 'The real Deimos, from NASA\'s MRO and Viking', gravity: 'Driven in the Moon\'s gravity', shots: DEIMOS_SHOTS, globe: { lat: 10, lon: 0, nearer: 0.9 } },
	bennu: { real: 'The real Bennu, from NASA\'s OSIRIS-REx', gravity: 'Driven in the Moon\'s gravity', shots: BENNU_SHOTS, globe: { lat: 20, lon: 30, nearer: 0.9 } },
};
for ( const id of OFF_EARTH ) if ( ! WORLD_CARDS[ id ] ) throw new Error( `No cards for ${ id }: add it to WORLD_CARDS` );
// The cards are photographs, which a PNG keeps large: under this many bytes each, fewer colours
// as needed.
const WORLD_CARD_BYTES = 200000;

// The worlds named, each with the places named after it (and "hub" for its own page), or all of
// its pages: checked before anything's drawn.
const worldsAsked = new Map();
let naming = null;
for ( const word of asked ) {

	if ( OFF_EARTH.includes( word ) ) {

		naming = word;
		if ( ! worldsAsked.has( word ) ) worldsAsked.set( word, [] );

	} else if ( word === 'icons' || word === 'cards' || word === 'build' || word === 'searches' ) {

		naming = null;

	} else if ( ! naming ) {

		throw new Error( `${ word } isn't icons, cards, build, searches or a world (${ OFF_EARTH.join( ', ' ) }): name the world before its places` );

	} else {

		const { pages } = WORLD_SITES[ naming ];
		if ( word !== 'hub' && ! pages.some( place => place.slug === word ) ) throw new Error( `No ${ WORLDS[ naming ].name } page called ${ word }: they're ${ pages.map( place => place.slug ).join( ', ' ) }` );
		worldsAsked.get( naming ).push( word );

	}

}

if ( wanted( 'icons' ) ) await drawIcons();
if ( wanted( 'cards' ) ) await drawCards();
if ( wanted( 'build' ) ) await drawBuildCard();
if ( wanted( 'searches' ) ) await drawSearchCards();
for ( const [ world, named ] of worldsAsked ) await drawWorld( world, named.length ? named : [ 'hub', ...WORLD_SITES[ world ].pages.map( place => place.slug ) ] );

async function drawIcons() {

	mkdirSync( new URL( 'icons/', PUBLIC ), { recursive: true } );
	// The mark at `size`, as palette PNGs (a few kB each); on the night sky, at `scale` of the square,
	// when it's for a home screen (a square the phone corners) or a web app's icon.
	const mark = size => sharp( MARK.pathname ).resize( size, size, { kernel: 'lanczos3' } ).png().toBuffer();
	const png = async ( size, { background = null, scale = 1 } = {} ) => {

		if ( ! background ) return sharp( await mark( size ) ).png( { compressionLevel: 9, palette: true } ).toBuffer();
		const inner = Math.round( size * scale );
		return sharp( { create: { width: size, height: size, channels: 4, background } } )
			.composite( [ { input: await mark( inner ), gravity: 'center' } ] ).png( { compressionLevel: 9, palette: true } ).toBuffer();

	};

	// The browser's tab: favicon.svg (the 64 px mark inside, which every browser that reads an SVG icon
	// shows sharply in a tab), icons/favicon-32.png for the ones that don't (Safari), and favicon.ico.
	writeFileSync( new URL( 'favicon.svg', PUBLIC ), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><image width="64" height="64" href="data:image/png;base64,${ ( await png( 64 ) ).toString( 'base64' ) }"/></svg>` );
	writeFileSync( new URL( 'icons/favicon-32.png', PUBLIC ), await png( 32 ) );
	writeFileSync( new URL( 'favicon.ico', PUBLIC ), ico( await Promise.all( [ 16, 32, 48 ].map( size => png( size ) ) ), [ 16, 32, 48 ] ) );
	// Beside the name, on the game's screens and the site's pages (style.css and site.css's .logo img).
	for ( const size of [ 64, 128 ] ) writeFileSync( new URL( `icons/mark-${ size }.png`, PUBLIC ), await png( size ) );
	// On a home screen the icon is a square, cornered by the phone: the mark on the night sky.
	writeFileSync( new URL( 'apple-touch-icon.png', PUBLIC ), await png( 180, { background: NAVY, scale: 0.88 } ) );
	for ( const size of [ 192, 512 ] ) writeFileSync( new URL( `icons/icon-${ size }.png`, PUBLIC ), await png( size, { background: NAVY, scale: 0.9 } ) );
	// Maskable: anything outside the middle 80 % may be cut off, so the mark sits inside that.
	writeFileSync( new URL( 'icons/icon-maskable-512.png', PUBLIC ), await png( 512, { background: NAVY, scale: 0.72 } ) );
	console.log( 'Drew favicon.svg, favicon.ico, apple-touch-icon.png and icons/' );

}

// An .ico holding PNGs (as every browser since Windows Vista's time reads them).
function ico( images, sizes ) {

	const header = Buffer.alloc( 6 + 16 * images.length );
	header.writeUInt16LE( 0, 0 );
	header.writeUInt16LE( 1, 2 );
	header.writeUInt16LE( images.length, 4 );
	let offset = header.length;
	images.forEach( ( image, i ) => {

		const at = 6 + 16 * i;
		header.writeUInt8( sizes[ i ] % 256, at );
		header.writeUInt8( sizes[ i ] % 256, at + 1 );
		header.writeUInt8( 0, at + 2 );
		header.writeUInt8( 0, at + 3 );
		header.writeUInt16LE( 1, at + 4 );
		header.writeUInt16LE( 32, at + 6 );
		header.writeUInt32LE( image.length, at + 8 );
		header.writeUInt32LE( offset, at + 12 );
		offset += image.length;

	} );
	return Buffer.concat( [ header, ...images ] );

}

async function drawCards() {

	const { chromium } = require( 'playwright' );
	mkdirSync( new URL( 'og/', PUBLIC ), { recursive: true } );
	const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
	const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	try {

		const page = await browser.newPage();
		await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
		await page.goto( `http://127.0.0.1:${ PORT }/` );
		await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
		const car = await page.evaluate( drawCar, { id: CAR, size: [ 1400, 900 ], view: VIEW } );
		const trimmed = await sharp( Buffer.from( car.split( ',' )[ 1 ], 'base64' ) ).trim( { threshold: 1 } ).png().toBuffer();
		const carUrl = `data:image/png;base64,${ trimmed.toString( 'base64' ) }`;

		const hero = await sharp( HERO.pathname ).resize( CARD[ 0 ], CARD[ 1 ], { fit: 'cover', position: 'attention' } ).png().toBuffer();
		const heroUrl = `data:image/png;base64,${ hero.toString( 'base64' ) }`;
		const cards = [
			{ file: 'world-drive.png', html: heroHtml( heroUrl ) },
			...PLACES.map( place => ( { file: `${ place.slug }.png`, html: cardHtml( { carUrl, place } ) } ) ),
		];
		const card = await browser.newPage( { viewport: { width: CARD[ 0 ], height: CARD[ 1 ] } } );
		await card.route( /^https?:\/\//, route => route.abort() );
		for ( const { file, html } of cards ) {

			await card.setContent( html );
			await card.evaluate( () => document.fonts.ready );
			const shot = await card.screenshot( { type: 'png' } );
			// A palette keeps each card small (they're fetched by every chat a link is posted in); the
			// game's own, a photograph all over, with fewer colours to stay under CARD_BYTES (250 kB).
			const photo = file === 'world-drive.png' ? { colours: 96, quality: 60, dither: 0, effort: 10 } : { quality: 92, dither: 0.6 };
			await sharp( shot ).png( { palette: true, compressionLevel: 9, ...photo } ).toFile( new URL( `og/${ file }`, PUBLIC ).pathname );
			console.log( `Drew og/${ file }` );

		}

	} finally {

		await browser.close();
		vite.stop();

	}

}

// World Drive Build's card (og/build.png): its words over the dark left of its picture, as the
// game's card has them. Only a browser to lay out the words: no dev server, nothing of the game.
async function drawBuildCard() {

	const { chromium } = require( 'playwright' );
	const browser = await chromium.launch();
	try {

		// (Softened a touch: a photograph's fine noise is what makes a card heavy.)
		const hero = await sharp( BUILD_HERO.pathname ).resize( CARD[ 0 ], CARD[ 1 ], { fit: 'cover', position: 'right' } ).blur( 0.8 ).png().toBuffer();
		const card = await browser.newPage( { viewport: { width: CARD[ 0 ], height: CARD[ 1 ] } } );
		await card.route( /^https?:\/\//, route => route.abort() );
		await card.setContent( buildHtml( `data:image/png;base64,${ hero.toString( 'base64' ) }` ) );
		await card.evaluate( () => document.fonts.ready );
		const shot = await card.screenshot( { type: 'png' } );
		// (Fewer colours than the game's: a photograph all over, it needs them to stay under the
		// 250 kB a card may be, test-drive-seo.mjs's CARD_BYTES.)
		await sharp( shot ).png( { palette: true, colours: 64, quality: 60, dither: 0, compressionLevel: 9, effort: 10 } ).toFile( new URL( 'og/build.png', PUBLIC ).pathname );
		console.log( 'Drew og/build.png' );

	} finally {

		await browser.close();

	}

}

function buildHtml( heroUrl ) {

	return `<!doctype html><html><head><meta charset="utf-8"><style>
		* { box-sizing: border-box; }
		html, body { margin: 0; width: ${ CARD[ 0 ] }px; height: ${ CARD[ 1 ] }px; overflow: hidden; }
		body { position: relative; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
			color: #f4f7fb; background: ${ NAVY } url( ${ heroUrl } ) center / cover; }
		.shade { position: absolute; inset: 0;
			background: linear-gradient( 90deg, rgba( 7, 12, 22, 0.92 ) 0%, rgba( 7, 12, 22, 0.7 ) 38%, rgba( 7, 12, 22, 0 ) 64% ); }
		${ WORDS_CSS }
		.words { text-shadow: 0 3px 18px rgba( 0, 0, 0, 0.6 ); }
		.small-logo { font-size: 40px; }
		.place { font-size: 92px; color: #ffd23f; }
		.tagline { color: rgba( 244, 247, 251, 0.92 ); }
		.chips { width: 560px; }
		.chips span { text-shadow: none; }
	</style></head><body>
		<div class="shade"></div>
		<div class="words"><p class="small-logo">World <b>Drive</b></p>
			<h1 class="place">BUILD</h1>
			<p class="tagline">Lay out a construction site on a 3D map of the real address.</p>
			<p class="chips"><span>Real-scale equipment</span><span>Earthworks</span><span>In your browser</span></p></div>
		<p class="url">worlddrive.app/build</p>
	</body></html>`;

}

// In the page: the car alone, lit as World Drive lights it, on nothing (see-through), as a PNG's
// data URL. three.js's classes come from the objects window.drive holds.
// The cards of the pages for what people search for (topics.js) and of the cities (cities.js).
async function drawSearchCards() {

	const { chromium } = require( 'playwright' );
	const browser = await chromium.launch();
	try {

		const card = await browser.newPage( { viewport: { width: CARD[ 0 ], height: CARD[ 1 ] } } );
		await card.route( /^https?:\/\//, route => route.abort() );
		const cards = [
			...TOPICS.map( topic => ( { file: topic.slug.replace( /\//g, '-' ), title: topic.heading ?? topic.title, picture: topic.picture, chip: { 'virtual-cycling': 'With the Supporter Pass', 'google-maps-driving-simulator': 'One free try' }[ topic.slug ] ?? 'Free in your browser' } ) ),
			...CITIES.length ? [ { file: 'cities', title: 'Drive a real city', picture: CITIES[ 0 ].picture, chip: 'Free in your browser' } ] : [],
			...CITIES.map( city => ( { file: `city-${ city.slug }`, title: city.title, picture: city.picture, chip: 'Free in your browser' } ) ),
		];
		for ( const { file, title, picture, chip } of cards ) {

			const from = picture ? new URL( `site/${ picture.file }`, PUBLIC ) : HERO;
			const photo = await sharp( from.pathname ).resize( CARD[ 0 ], CARD[ 1 ], { fit: 'cover' } ).png().toBuffer();
			await card.setContent( searchCardHtml( { title, chip, narrow: ! picture, photo: `data:image/png;base64,${ photo.toString( 'base64' ) }` } ) );
			await card.evaluate( () => document.fonts.ready );
			const shot = await card.screenshot( { type: 'png' } );
			// (The hero is a photograph all over: drawn as og/world-drive.png is, to stay small.)
			const png = picture ? await smallPng( shot, 245000 ) : await sharp( shot ).png( { palette: true, compressionLevel: 9, colours: 96, quality: 60, dither: 0, effort: 10 } ).toBuffer();
			writeFileSync( new URL( `og/${ file }.png`, PUBLIC ), png );
			console.log( `Drew og/${ file }.png (${ Math.round( png.length / 1000 ) } kB)` );

		}

	} finally {

		await browser.close();

	}

}

// narrow: over the hero, whose car starts halfway across.
function searchCardHtml( { title, chip, photo, narrow } ) {

	return `<!doctype html><html><head><meta charset="utf-8"><style>
		* { box-sizing: border-box; }
		html, body { margin: 0; width: ${ CARD[ 0 ] }px; height: ${ CARD[ 1 ] }px; overflow: hidden; }
		body { position: relative; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
			color: #f4f7fb; background: ${ NAVY } url( ${ photo } ) center / cover no-repeat; }
		.shade { position: absolute; inset: 0; background: linear-gradient( 90deg, rgba( 4, 7, 14, 0.92 ) 0%, rgba( 4, 7, 14, 0.78 ) 42%, rgba( 4, 7, 14, 0.1 ) 78% ); }
		${ WORDS_CSS }
		.place { font-size: ${ narrow ? 56 : title.length > 40 ? 54 : 66 }px;${ narrow ? ' width: 500px;' : '' } }
	</style></head><body>
		<div class="shade"></div>
		<div class="words"><p class="small-logo">World <b>Drive</b></p>
			<h1 class="place">${ esc( title ) }</h1>
			<p class="chips"><span>${ esc( chip ) }</span></p></div>
		<p class="url">worlddrive.app</p>
	</body></html>`;

}

async function drawCar( { id, size, view } ) {

	const { renderer: shown, scene: world, camera: worldCamera, models } = window.drive;
	const { loadVehicles } = await import( '/src/drive-app/vehicles.js' );
	const vehicle = ( await loadVehicles() ).find( v => v.id === id );
	const model = vehicle.build ? vehicle.build() : await vehicle.load( models.loader );
	const renderer = new shown.constructor( { antialias: true, alpha: true, preserveDrawingBuffer: true } );
	renderer.setSize( ...size );
	renderer.setClearColor( 0x000000, 0 );
	const scene = new world.constructor();
	for ( const light of world.children.filter( child => child.isLight ) ) {

		const copy = light.clone();
		scene.add( copy );
		if ( copy.target ) scene.add( copy.target );

	}

	scene.add( model );
	model.updateMatrixWorld( true );
	const point = model.position.clone();
	const centre = model.position.clone();
	const corners = [];
	model.traverse( object => {

		if ( ! object.isMesh ) return;
		const positions = object.geometry.attributes.position;
		for ( let i = 0; i < positions.count; i ++ ) corners.push( point.fromBufferAttribute( positions, i ).applyMatrix4( object.matrixWorld ).clone() );

	} );
	for ( const corner of corners ) centre.add( corner );
	centre.divideScalar( corners.length );
	const radius = Math.max( ...corners.map( corner => corner.distanceTo( centre ) ) );
	const camera = new worldCamera.constructor( 26, size[ 0 ] / size[ 1 ], 0.05, 500 );
	camera.position.set( ...view ).normalize().multiplyScalar( radius / Math.sin( 13 * Math.PI / 180 ) * 0.85 ).add( centre );
	camera.lookAt( centre );
	renderer.render( scene, camera );
	const data = renderer.domElement.toDataURL( 'image/png' );
	renderer.dispose();
	return data;

}

// A world's cards: for each of `which` (one of its pages' slugs, or 'hub' for its own page), World
// Drive on that world in a page of the card's size, its picture with the words over it.
async function drawWorld( world, which ) {

	const { chromium } = require( 'playwright' );
	mkdirSync( new URL( 'og/', PUBLIC ), { recursive: true } );
	const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
	const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	const base = `http://127.0.0.1:${ PORT }`;
	try {

		const card = await browser.newPage( { viewport: { width: CARD[ 0 ], height: CARD[ 1 ] } } );
		await card.route( /^https?:\/\//, route => route.abort() );
		for ( const slug of which ) {

			const place = WORLD_SITES[ world ].pages.find( p => p.slug === slug ) ?? null;
			const shot = place ? { ...FRAME, ...WORLD_CARDS[ world ].shots[ slug ] } : null;
			// A fresh page each time, with the ride picked and the boost pads off (they'd be in the picture).
			const context = await browser.newContext( { viewport: { width: CARD[ 0 ], height: CARD[ 1 ] } } );
			await context.addInitScript( ride => {

				localStorage.setItem( 'world-drive.vehicle', ride );
				localStorage.setItem( 'world-drive.pads', 'off' );
		// Trick mode on (walls bounce the car off), as the stunt tests were written for; slide mode's own test turns it off.
		if ( ! localStorage.getItem( 'world-drive.tricks' ) ) localStorage.setItem( 'world-drive.tricks', 'on' );

			}, shot?.vehicle ?? 'go-kart' );
			const page = await context.newPage();
			await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort() );
			let photo;
			try {

				photo = place ? await worldGround( page, base, world, place, shot ) : await worldGlobe( page, base, world );

			} finally {

				await context.close();

			}

			await card.setContent( worldCardHtml( { world, photo, place } ) );
			await card.evaluate( () => document.fonts.ready );
			const file = `og/${ place ? `${ world }-${ slug }` : world }.png`;
			const png = await smallPng( await card.screenshot( { type: 'png' } ) );
			writeFileSync( new URL( file, PUBLIC ), png );
			console.log( `Drew ${ file } (${ Math.round( png.length / 1000 ) } kB)` );

		}

	} finally {

		await browser.close();
		vite.stop();

	}

}

// Dropped in at the place's start spot (its link pins it, as its page's Drive here does), framed
// (frameWorld), the ground sharpened round the camera and the ride, and the picture with nothing
// over it: a PNG's data URL.
async function worldGround( page, base, world, place, shot ) {

	await page.goto( `${ base }/?spot=${ place.spot }&pro=1` );
	await page.waitForFunction( ( [ id, world ] ) => window.drive?.world === world && window.drive.panel.pinned?.id === id && ! window.drive.globe.flight, [ place.spot, world ], { timeout: 120000 } );
	await page.evaluate( () => {

		window.drive.dropIn( window.drive.panel.pinned );

	} );
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 300000 } );
	const framed = await page.evaluate( frameWorld, { ...shot, world, highest: MOON_EARTH_HIGHEST } );
	console.log( `${ world } ${ place.slug }: ${ JSON.stringify( framed ) }` );
	return snapshot( page, world );

}

// The world from space, as the globe shows it once turned there, on the right of the card.
async function worldGlobe( page, base, world ) {

	await page.goto( `${ base }/?pro=1` );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 120000 } );
	await page.evaluate( id => window.drive.setWorld( id ), world );
	await page.waitForFunction( id => window.drive.world === id && ! window.drive.globe.flight, world, { timeout: 120000 } );
	await page.evaluate( ( [ width, height, { lat, lon, nearer } ] ) => {

		const { globe, camera } = window.drive;
		const orbit = globe.orbit( lat, lon );
		globe.place( { ...orbit, distance: orbit.distance * nearer } );
		// Moved right of the middle, the words' side left to the stars.
		camera.setViewOffset( width, height, - width * 0.2, 0, width, height );

	}, [ ...CARD, WORLD_CARDS[ world ].globe ] );
	return snapshot( page, world );

}

// Once the world's ground has nothing more to build for a few frames (built faster meanwhile, as
// while the loading screen is up), the page's picture with everything over the 3D view hidden.
async function snapshot( page, world ) {

	await page.evaluate( id => {

		window.drive.bodies[ id ].rush = true;
		window.__quiet = 0;

	}, world );
	await page.waitForFunction( id => {

		window.__quiet = window.drive.bodies[ id ].pending === 0 ? window.__quiet + 1 : 0;
		return window.__quiet >= 4;

	}, world, { polling: 'raf', timeout: 300000 } );
	await page.addStyleTag( { content: 'body > :not( #app ) { display: none !important; }' } );
	// No Discovery's beacon: the card's spot is the find's own place, so the camera would be in its
	// glow (the game drops in APPROACH m off, facing it).
	await page.evaluate( () => window.drive.finds?.setMode( 'dropping' ) );
	await page.evaluate( () => new Promise( resolve => requestAnimationFrame( () => requestAnimationFrame( resolve ) ) ) );
	const png = await page.screenshot( { type: 'png', timeout: 120000 } );
	return `data:image/png;base64,${ png.toString( 'base64' ) }`;

}

// In the page, once dropped in on `world`: the camera looking toward the Earth so it's at `earthAt`
// on the card (the Moon's, look: 'earth'), or along the heading `look` with the camera `pitch`° up
// (every world's); the ride turned `turn`° from facing straight away from it (and let settle on the
// ground that way for a few frames, so it sits on a slope as it would), then it and the camera held
// still (the driver's update and the field of view taken over), the ride at `rideAt` on the card, a
// little over its length away. Where that would put the camera under the ground (a high Earth,
// looked up at, or a slope behind), the ride and the camera go up together, as in a jump. Says
// where the Earth was (looking for it) and what was done.
async function frameWorld( { world, look, fov, rideAt: [ rideX, rideY ], earthAt: [ earthX, earthY ], turn, pitch: level, highest } ) {

	const { driver, camera, bodies, entry, ground } = window.drive;
	const Vector = camera.position.constructor;
	const DEG = Math.PI / 180;
	// (The loop eases the field of view toward driving's and sets it each frame: this one stays.)
	Object.defineProperty( camera, 'fov', { configurable: true, get: () => fov, set: () => {} } );
	camera.updateProjectionMatrix();
	const tan = Math.tan( fov * DEG / 2 );
	const { aspect } = camera;
	// The Moon's Earth, over the middle of its near side: its heading and height in the sky here (the
	// body's frame's X: only the Moon's always faces the Earth).
	const { group } = bodies[ world ];
	group.updateMatrixWorld();
	const toEarth = new Vector( 1, 0, 0 ).transformDirection( group.matrixWorld );
	const earthUp = Math.asin( toEarth.y ) / DEG;
	const earthHeading = Math.atan2( - toEarth.x, toEarth.z ) / DEG;
	const seen = world === 'moon' && look === 'earth' && earthUp > 2 && earthUp <= highest;
	const heading = seen ? earthHeading - Math.atan( earthX * tan * aspect ) / DEG : ( typeof look === 'number' ? look : 135 );
	const pitch = seen ? earthUp - Math.atan( earthY * tan ) / DEG : level;
	// (The scene's frame: x west, y up, z north.)
	const forward = new Vector( - Math.sin( heading * DEG ) * Math.cos( pitch * DEG ), Math.sin( pitch * DEG ), Math.cos( heading * DEG ) * Math.cos( pitch * DEG ) );
	// The ride turned, and let settle there with the camera ours.
	driver.placeCamera = () => {};
	const facing = ( ( heading + turn ) % 360 + 360 ) % 360;
	Object.assign( driver, { heading: facing, view: facing, speed: 0, vy: 0 } );
	for ( let i = 0; i < 6; i ++ ) await new Promise( resolve => requestAnimationFrame( resolve ) );
	driver.update = () => {};
	camera.up.set( 0, 1, 0 );
	camera.position.set( 0, 0, 0 );
	camera.lookAt( forward );
	const { pivot } = entry;
	const centre = pivot.getWorldPosition( new Vector() );
	centre.y += driver.height / 2;
	const ray = new Vector( rideX * tan * aspect, rideY * tan, - 1 ).normalize().applyQuaternion( camera.quaternion );
	const distance = Math.max( 4.5, driver.length * 1.8 );
	camera.position.copy( centre ).addScaledVector( ray, - distance );
	const under = ground.heightAt( camera.position.x, camera.position.z, camera.position.y + 300, 1000 );
	const lift = under === null ? 0 : Math.max( 0, under + 0.8 - camera.position.y );
	camera.position.y += lift;
	pivot.position.y += lift;
	pivot.updateMatrixWorld( true );
	camera.updateMatrixWorld();
	// Where the Earth and the ride came out on the card (-1 to 1 across and up), to check by.
	const round = value => Math.round( value * 100 ) / 100;
	const onCard = point => point.project( camera ).toArray().slice( 0, 2 ).map( round );
	return {
		...look === 'earth' ? { earthUp: round( earthUp ), earthHeading: round( earthHeading ) } : {},
		heading: round( heading ), pitch: round( pitch ), lift: round( lift ), under: under === null ? null : round( under ),
		earth: seen ? onCard( camera.position.clone().addScaledVector( toEarth, 1000 ) ) : null,
		ride: onCard( pivot.getWorldPosition( new Vector() ).add( new Vector( 0, driver.height / 2, 0 ) ) ),
	};

}

// A card as a palette PNG under WORLD_CARD_BYTES: fewer colours until it fits.
async function smallPng( shot, limit = WORLD_CARD_BYTES ) {

	let png;
	// (Undithered, then rougher, last: a street full of leaves and windows may not fit otherwise.)
	for ( const [ colours, dither, quality ] of [ [ 256, 0.8, 90 ], [ 192, 0.8, 90 ], [ 128, 0.8, 90 ], [ 96, 0.8, 90 ], [ 64, 0.8, 90 ], [ 64, 0, 90 ], [ 64, 0, 50 ], [ 64, 0, 45 ], [ 64, 0, 40 ] ] ) {

		png = await sharp( shot ).png( { palette: true, colours, quality, dither, compressionLevel: 9, effort: 10 } ).toBuffer();
		if ( png.length < limit ) break;

	}

	return png;

}

// A world's card: World Drive's picture of it, shaded on the left under the words, as the others
// have them.
function worldCardHtml( { world, photo, place = null } ) {

	const { real, gravity } = WORLD_CARDS[ world ];
	// Pass worlds (worlds.js) come with the Supporter Pass, so their cards don't say free.
	const how = WORLDS[ world ]?.pass ? 'With the Supporter Pass' : 'Free in your browser';
	const words = place
		? `<p class="small-logo">World <b>Drive</b></p>
			<h1 class="place${ place.title.length > 40 ? ' long' : '' }">${ esc( place.title ) }</h1>
			<p class="region">${ esc( place.region ) }</p>
			<p class="chips"><span>${ esc( real ) }</span><span>${ how }</span></p>`
		: `<h1 class="logo">World <b>Drive</b></h1>
			<p class="tagline">Drive ${ esc( onWorld( world ) ) }.</p>
			<p class="chips"><span>${ esc( real ) }</span><span>${ esc( gravity ) }</span><span>${ how }</span></p>`;
	return `<!doctype html><html><head><meta charset="utf-8"><style>
		* { box-sizing: border-box; }
		html, body { margin: 0; width: ${ CARD[ 0 ] }px; height: ${ CARD[ 1 ] }px; overflow: hidden; }
		body {
			position: relative;
			font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
			color: #f4f7fb;
			background: #000 url( ${ photo } ) center / cover no-repeat;
		}
		.shade { position: absolute; inset: 0; background: linear-gradient( 90deg, rgba( 4, 7, 14, 0.82 ) 0%, rgba( 4, 7, 14, 0.6 ) 40%, rgba( 4, 7, 14, 0 ) 64% ); }
		.place.long { font-size: 54px; }
		${ WORDS_CSS }
	</style></head><body>
		<div class="shade"></div>
		<div class="words">${ words }</div>
		<p class="url">worlddrive.app</p>
	</body></html>`;

}

function esc( text ) {

	return String( text ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /"/g, '&quot;' );

}

// The card: the night sky, the top of the Earth (the test globe's blue, with its lines) curving
// along the bottom, the car driving over it with a boost's trail, and the words.
// World Drive's own card: the hero picture, darkened to the left under the name, the line, the chips
// and the address.
function heroHtml( heroUrl ) {

	return `<!doctype html><html><head><meta charset="utf-8"><style>
		* { box-sizing: border-box; }
		html, body { margin: 0; width: ${ CARD[ 0 ] }px; height: ${ CARD[ 1 ] }px; overflow: hidden; }
		body { position: relative; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
			color: #f4f7fb; background: ${ NAVY } url( ${ heroUrl } ) center / cover; }
		.shade { position: absolute; inset: 0;
			background: linear-gradient( 90deg, rgba( 7, 12, 22, 0.88 ) 0%, rgba( 7, 12, 22, 0.6 ) 34%, rgba( 7, 12, 22, 0 ) 58% ); }
		${ WORDS_CSS }
		.words { text-shadow: 0 3px 18px rgba( 0, 0, 0, 0.6 ); }
		.tagline { color: rgba( 244, 247, 251, 0.92 ); }
		.chips { width: 520px; }
		.chips span { text-shadow: none; }
	</style></head><body>
		<div class="shade"></div>
		<div class="words"><h1 class="logo">World <b>Drive</b></h1>
			<p class="tagline">Pick anywhere on Earth. Drop in. Drive.</p>
			<p class="chips"><span>Real cities in 3D</span><span>Stunts · Boosts · Fly</span><span>Free in your browser</span></p></div>
		<p class="url">worlddrive.app</p>
	</body></html>`;

}

function cardHtml( { carUrl, place = null } ) {

	const words = place
		? `<p class="small-logo">World <b>Drive</b></p>
			<h1 class="place">${ esc( place.title ) }</h1>
			<p class="region">${ esc( place.region ) }</p>
			<p class="chips"><span>Free in your browser</span><span>Stunts · Boosts · Fly</span></p>`
		: `<h1 class="logo">World <b>Drive</b></h1>
			<p class="tagline">Pick anywhere on Earth. Drop in. Drive.</p>
			<p class="chips"><span>Real cities in 3D</span><span>Stunts · Boosts · Fly</span><span>Free in your browser</span></p>`;
	return `<!doctype html><html><head><meta charset="utf-8"><style>
		* { box-sizing: border-box; }
		html, body { margin: 0; width: ${ CARD[ 0 ] }px; height: ${ CARD[ 1 ] }px; overflow: hidden; }
		body {
			position: relative;
			font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
			color: #f4f7fb;
			background:
				radial-gradient( 1.5px 1.5px at 12% 18%, rgba( 255, 255, 255, 0.9 ), transparent 60% ),
				radial-gradient( 1.5px 1.5px at 46% 9%, rgba( 255, 255, 255, 0.7 ), transparent 60% ),
				radial-gradient( 2px 2px at 72% 14%, rgba( 255, 255, 255, 0.8 ), transparent 60% ),
				radial-gradient( 1.5px 1.5px at 88% 34%, rgba( 255, 255, 255, 0.6 ), transparent 60% ),
				radial-gradient( 1.5px 1.5px at 58% 30%, rgba( 255, 255, 255, 0.5 ), transparent 60% ),
				radial-gradient( 1px 1px at 33% 42%, rgba( 255, 255, 255, 0.6 ), transparent 60% ),
				radial-gradient( 1.5px 1.5px at 94% 8%, rgba( 255, 255, 255, 0.7 ), transparent 60% ),
				radial-gradient( ellipse at 70% 120%, #16407a 0%, #0b1a33 45%, #070c16 75% );
		}
		.earth { position: absolute; left: -200px; top: 430px; width: 1600px; height: 1600px; border-radius: 50%;
			background: radial-gradient( circle at 50% 8%, #2f8ad6 0%, #1d6fb8 18%, #155a9c 40%, #0d3b6b 70% );
			box-shadow: 0 0 60px 18px rgba( 62, 193, 255, 0.45 ), inset 0 18px 40px rgba( 207, 232, 255, 0.35 ); overflow: hidden; }
		.earth::before { content: ''; position: absolute; inset: 0; border-radius: 50%;
			background:
				repeating-linear-gradient( 90deg, transparent 0 118px, rgba( 255, 255, 255, 0.22 ) 118px 121px ),
				repeating-radial-gradient( circle at 50% 50%, transparent 0 96px, rgba( 255, 255, 255, 0.18 ) 96px 99px ); }
		.trail { position: absolute; left: 420px; top: 452px; width: 420px; height: 26px; border-radius: 13px;
			background: linear-gradient( 90deg, transparent, rgba( 255, 210, 63, 0.25 ) 35%, rgba( 255, 210, 63, 0.9 ) 85%, #fff4c2 );
			filter: blur( 3px ); transform: rotate( -3deg ); }
		.streak { position: absolute; height: 3px; border-radius: 2px; background: linear-gradient( 90deg, transparent, rgba( 255, 255, 255, 0.75 ) ); }
		.car { position: absolute; right: 30px; bottom: 120px; width: 560px; filter: drop-shadow( 0 18px 18px rgba( 0, 0, 0, 0.55 ) ); }
		${ WORDS_CSS }
	</style></head><body>
		<div class="earth"></div>
		<div class="trail"></div>
		<div class="streak" style="left: 470px; top: 410px; width: 220px"></div>
		<div class="streak" style="left: 520px; top: 500px; width: 170px"></div>
		<div class="streak" style="left: 430px; top: 470px; width: 140px; opacity: 0.6"></div>
		<img class="car" src="${ carUrl }" alt="">
		<div class="words">${ words }</div>
		<p class="url">worlddrive.app</p>
	</body></html>`;

}
