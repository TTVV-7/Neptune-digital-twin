// Links straight into a mini game (Tom, 2026-12-17: "links to the mini games like the mars tycoon
// so people can go directly to it", for Reels and bios). Plain data and functions with no imports,
// so the page (places.js, boot.js, main.js), the site's build (drive/site/play-pages.js) and the
// tests (scripts/test-drive-play-links.mjs, in node) share them.
//
// Two ways in, both to the same place:
// - a short address, worlddrive.app/mars-tycoon: a tiny page of its own (play-pages.js), with its own
//   preview card for chat apps, that sends you on to /?play=mars-tycoon with the rest of its query
//   (?ref=reel-12 and the like stay, so a Reel's visits are still counted by its tag);
// - ?play=<a game's id or another of its names> on any address of the game.
// Either way the page opens on the game's world, flies to its spot and drops in by itself (a
// place's ?spot= link only pins it, for a tap on Drive here: main.js). Mars Tycoon then goes up
// into the colony's overhead view, as a drop-in at "Your Mars colony" always does.

// Each game: its id (the short address's path, and what the play stats count it as), the start
// spot it drops in at (an id from world-places.js), other names ?play= takes for it, the words
// and picture for its short address's preview card (a picture from drive/public/og/), and its
// short name and cover painting (drive/public/art/covers/) for its picture bubble on the galaxy start
// (orrery.js, Tom 2026-12-18: "a mini game map on the side ... just the picture").
// A game on a page of its own (the 2D heists, /heist/) has that page (href) in place of a spot: its short
// address and its pictures go straight there, and ?play= isn't for it.
export const GAMES = [
	{
		id: 'highway-heist', href: '/heist/highway/', also: [ 'highway', 'getaway' ],
		title: 'Highway Heist', icon: '💰',
		blurb: 'Drive the haul down the highway from A to B: dodge the traffic, lose the police, then spend the take on your car.',
		card: 'highway-heist.png',
		short: 'Highway Heist', cover: '/art/covers/highway-heist.webp', fresh: true,
	},
	{
		id: 'hometown-heist', href: '/heist/', also: [ 'heist' ],
		title: 'Hometown Heist', icon: '🚨',
		blurb: 'Rob your own town, seen from above: its real streets, bags of cash, and every police car they have.',
		card: 'hometown-heist.png',
		short: 'Hometown Heist', cover: '/art/covers/hometown-heist.webp',
	},
	{
		id: 'mars-tycoon', spot: 'mars-colony', also: [ 'mars-colony', 'colony', 'tycoon' ],
		title: 'Mars Tycoon', icon: '🔴',
		blurb: 'Build your own colony by Jezero crater on the real Mars: place buildings from above, smash rocks for ore and haul it home.',
		card: 'mars-jezero.png',
		short: 'Mars colony', cover: '/art/covers/mars-colony.webp',
	},
	{
		id: 'moon-base', spot: 'moon-base', also: [ 'moon-tycoon', 'base', 'moon-garage' ],
		title: 'Moon base tycoon', icon: '🌕',
		blurb: 'Your garage and base on the real Moon\'s Sea of Tranquillity: build farms and mines, collect what they make, upgrade to Mk V.',
		card: 'moon-tranquility-base.png',
		short: 'Moon base', cover: '/art/covers/moon-base.webp',
	},
	{
		id: 'ceres-ball', spot: 'ceres-occator', also: [ 'ball', 'ceres-car-ball', 'car-ball' ],
		title: 'Giant ball on Ceres', icon: '⚽',
		blurb: 'Push a giant ball anywhere over the real dwarf planet Ceres in low gravity: hit it, kick it, send it flying over craters.',
		card: 'ceres-occator.png',
		short: 'Ceres ball', cover: '/art/covers/ceres-ball.webp',
	},
];

// What, in the address, asks for a game.
export const PLAY_PARAM = 'play';

// The game a name stands for (its id or one of its other names, any case), or null.
export function gameOf( name ) {

	if ( typeof name !== 'string' ) return null;
	const key = name.trim().toLowerCase();
	if ( ! key ) return null;
	return GAMES.find( game => game.id === key || game.also.includes( key ) ) ?? null;

}

// The game a page's address (`search`, location.search) asks for with ?play=, or null.
export function playLink( search = '' ) {

	try {

		const game = gameOf( new URLSearchParams( search ).get( PLAY_PARAM ) );
		return game?.spot ? game : null;

	} catch {

		return null;

	}

}

// Where a game's short address sends you (play-pages.js's page does this in the browser): the
// game's own address, with everything else its query had (a ?ref= tag) kept, as a path and query.
export function playUrl( id, search = '' ) {

	const params = new URLSearchParams( search );
	params.delete( PLAY_PARAM );
	const rest = params.toString(), page = gameOf( id )?.href;
	if ( page ) return `${ page }${ rest ? `?${ rest }` : '' }`;
	return `/?${ PLAY_PARAM }=${ encodeURIComponent( id ) }${ rest ? `&${ rest }` : '' }`;

}
