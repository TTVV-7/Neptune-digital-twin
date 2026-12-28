import { LOOK_PARTS, checkVehicle } from './live-protocol.js';
import { SPOTS } from './places.js';
import { CITY_CARDS } from './city-cards.js';
import { GAMES, playLink } from './play-links.js';
import { OFF_EARTH, WORLD_IDS } from './worlds.js';
import { APPS } from './in-app.js';

// Play stats (docs/world-drive.md, "Play stats"): what the page counts (stats.js) and the Worker
// adds up a day (worker/drive/stats.js) for the owner's admin page. Plain data and small functions,
// so the Worker imports it too.
//
// Only counts, never who: no cookie, no id of the visitor or their player, no address. The one thing
// kept in the browser for it is the day it last played (SEEN_KEY), so a visit counts as new or back. A drop-in at somewhere other than a start spot is 'other' (or, on
// another world, its id: 'moon', 'mars') here; where it was goes beside the counts only as its cell
// of a grid about a kilometre each way (dropin-cells.js), counted apart from everything else and
// never with who, so a street searched for isn't told from its neighbours. A search is only which
// kind it was, never what was typed, a device only whether it's a phone, a tablet or a computer,
// and a referring site is only its host name.

const ALL = key => key === 'all' ? key : null;
const SPOT_IDS = new Set( SPOTS.map( spot => spot.id ) );
const PARTS = new Set( LOOK_PARTS );
const HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)*$/;
// A link's tag (sourceOf): a short name of letters, digits, dots, - and _.
const SOURCE = /^[a-z0-9][a-z0-9._-]{0,31}$/;
// A key that's one of `keys`.
const oneOf = keys => {

	const known = new Set( keys );
	return key => known.has( key ) ? key : null;

};

// Times in buckets, [ under (ms), name ]: from opening the page to the globe, and from Drive here to
// driving.
export const LOAD_BUCKETS = [ [ 2000, 'under 2 s' ], [ 5000, '2-5 s' ], [ 10000, '5-10 s' ], [ 20000, '10-20 s' ], [ Infinity, 'over 20 s' ] ];
export const DROPIN_BUCKETS = [ [ 5000, 'under 5 s' ], [ 10000, '5-10 s' ], [ 20000, '10-20 s' ], [ 40000, '20-40 s' ], [ Infinity, 'over 40 s' ] ];
const names = buckets => buckets.map( ( [ , name ] ) => name );

// How far a visit gets (the funnel), each step counted once a visit as it's reached: the globe shown,
// a place pinned, a drop-in started, driving, and its driving (not paused) passing each of DROVE's
// seconds.
export const DROVE = [ [ 60, 'drove_1m' ], [ 600, 'drove_10m' ], [ 1800, 'drove_30m' ] ];
// City Drive's steps between those: its first minutes are what's worked on (since 2026-12-22).
export const CITY_DROVE = [ [ 30, 'drove_30s' ], [ 180, 'drove_3m' ] ];
export const FUNNEL = [ 'globe', 'pin', 'dropin', 'driving', ...names( DROVE ) ];
// The funnel's steps City Drive has too, as counted for a visit that got to them in both (METRICS.city).
export const CITY_BOTH = FUNNEL.slice( 2 ).map( step => `both_${ step }` );
export const DEVICES = [ 'phone', 'tablet', 'computer' ];
// City Drive's crashes: the system, and how long the page had been open (s, up to).
export const SYSTEMS = [ 'iphone', 'ipad', 'android', 'other' ];
export const LIVED = [ [ 'under 30 s', 30 ], [ '30-120 s', 120 ], [ '2-10 min', 600 ], [ 'over 10 min', Infinity ] ];
export const livedBucket = seconds => LIVED.find( ( [ , most ] ) => seconds < most )[ 0 ];
// (An iPad's Safari calls itself a Mac: its touch screen tells.)
export const systemOf = ( { agent = '', touches = 0 } ) => /iPhone|iPod/.test( agent ) ? 'iphone' : /iPad/.test( agent ) || /Macintosh/.test( agent ) && touches > 1 ? 'ipad' : /Android/.test( agent ) ? 'android' : 'other';
// The start test's halves (orrery-first.js's ARMS).
export const START_ARMS = [ 'globe', 'galaxy' ];
// A search's kind: of the map ('earth'), of another world's places (its id: 'moon', 'mars'),
// coordinates typed; and, counted as well as its kind, one that found nothing.
export const SEARCHES = [ ...WORLD_IDS, 'coordinates', 'nothing' ];
// What went wrong: no ground at a drop-in (no 3D map there, or another world's ground not loading),
// a ride's model not loading (the go-kart driven instead, or no drive), another world's files not
// loading ('moon_failed', 'mars_failed'), Google's map not loading at all, Google refusing the
// visit's tiles (its map session over), and a drop-in left for the globe before it was driving.
// What the page was doing as it went out of sight (since 2026-12-17: the owner asking why visits
// end): on the globe (with today's Earth drives used up, or not), dropping in, a problem just met
// (PROBLEMS, in the last LEFT_PROBLEM s), driving, flying, on foot, in a challenge run, stopped
// (driving, not moving for LEFT_IDLE s), paused, a dialog open (the pass's sheet, or another); and
// 'back', the page coming back into sight after one of those (a tab switched away from and back,
// not the visit's end): the ends are the others less the backs. Counted with how long the visit
// had driven by then (LEFT_DROVE).
export const LEFT = [ 'globe', 'globe_used_up', 'dropping', 'problem', 'driving', 'flying', 'walking', 'challenge', 'idle', 'paused', 'pass', 'dialog', 'other', 'back' ];
export const LEFT_DROVE = [ [ 1, 'none' ], [ 60, 'under_1m' ], [ 600, '1_10m' ], [ 1800, '10_30m' ], [ Infinity, '30m_plus' ] ];
export const LEFT_PROBLEM = 20;
export const LEFT_IDLE = 30;
export const leftDrove = seconds => LEFT_DROVE.find( ( [ under ] ) => seconds < under )[ 1 ];
// City Drive's: the place not opening, the ride not loading, the 3D graphics lost (a phone out of
// memory), its page killed by the browser (heard of as it opens again) and a part of its frames
// failing in the script (once a visit); and what it was doing as its page went out of sight.
// The game's own page (not City Drive's) closed by the browser or its 3D graphics lost (since 2026-12-25),
// and where it was: the 3D Earth, another world, or a globe with nothing driven.
export const CRASHES = [ 'page_killed', 'graphics_lost' ];
export const CRASHED_AT = [ 'earth', 'world', 'globe' ];
export const CITY_PROBLEMS = [ 'place_failed', 'ride_failed', 'graphics_lost', 'page_killed', 'script_failed', 'load_stuck' ];
// Why a place didn't open (whyFailed): no connection, the map's servers too slow, a file that wouldn't come or
// was answered with an error, no memory left for it, another place asked for meanwhile, or something else in the page itself.
export const CITY_WHY = [ 'offline', 'slow', 'connection', 'server', 'memory', 'stopped', 'page' ];
export function whyFailed( err, online = true ) {

	const said = String( err?.message ?? err );
	if ( ! online ) return 'offline';
	if ( /took too long|timed? ?out/i.test( said ) ) return 'slow';
	if ( /answered \d|elevation \d|bad response code|status/i.test( said ) ) return 'server';
	if ( /failed to fetch|load failed|networkerror|network|connection|dynamically imported|importing a module/i.test( said ) ) return 'connection';
	if ( /memory|allocat|array length|array size|maximum size|length too large/i.test( said ) ) return 'memory';
	if ( said === 'stopped' ) return 'stopped';
	return 'page';

}
// A part of the world as City Drive has them (city/regions.js's regionAt: a rebuilt city, or a region of many
// countries such as 'latin'), never nearer than that.
const REGION = /^[a-z]{2,16}$/, inRegion = key => typeof key === 'string' && REGION.test( key );
const PART = /^[a-z][a-z ]{1,23}$/;
export const CITY_PARTS = [ 'code', 'map', 'shaping', 'building', 'starting' ];
export const CITY_LEFT = [ 'loading', 'menu', 'driving', 'walking', 'idle', 'back' ];
export const PROBLEMS = [ 'no_ground', 'ride_failed', ...OFF_EARTH.map( world => `${ world }_failed` ), 'map_failed', 'map_session_ended', 'drop_abandoned' ];
// How long since this browser last played, for the `seen` count: 'new' when it hasn't (or was
// cleared), else by the whole UTC days between `last` and `today` (each 'YYYY-MM-DD').
export const SEEN_KEY = 'world-drive.last-played';
export const SEEN = [ 'new', 'same_day', 'next_day', 'within_week', 'longer' ];
export function seenBucket( last, today ) {

	const days = Math.round( ( Date.parse( today ) - Date.parse( last ) ) / 86400000 );
	if ( ! ( days >= 0 ) ) return 'new';
	return days === 0 ? 'same_day' : days === 1 ? 'next_day' : days <= 7 ? 'within_week' : 'longer';

}
// A touch screen whose shorter side is at least this (CSS px) is a tablet's (deviceOf).
const TABLET = 600;

// What's counted again for a visit in World Drive's own app (in-app.js), so the admin page can put the
// app beside the website: the visit, that it's this phone's first, that it drove, how far (the funnel's
// steps, once a visit), and that it crashed.
export const APP_COUNTS = [ 'visit', 'new', 'driving', ...names( DROVE ), 'crash' ];

// What may be counted, and for each: what its keys may be (a function giving the key cleaned, or
// null), and the most one post may add to it (all its keys together), so a page can't add a day's
// worth at once. Times are seconds, but load_ms (milliseconds).
export const METRICS = {
	// The page was opened (once a visit): from which site ('direct' for none, or this one's own).
	load: { key: key => key === 'direct' || ( typeof key === 'string' && key.length <= 64 && HOST.test( key ) ) ? key : null, most: 1 },
	// The page was opened on a tagged link (once a visit): the link's ?ref= or ?utm_source= (sourceOf),
	// so a link the owner posts (an Instagram bio or Reel, a video, another site) is counted by name
	// even when the app it's opened in sends no referring site, as Instagram's often doesn't.
	source: { key: key => typeof key === 'string' && SOURCE.test( key ) ? key : null, most: 1 },
	// Where the visit came from, counted once a visit as one thing (cameFrom): the link's tag when it
	// has one, else the referring site ('direct' for none). So a tagged link opened in an app that sends
	// no referrer (ChatGPT's, Instagram's) counts by its tag, not as direct, and nothing counts twice.
	from: { key: key => METRICS.source.key( key ) ?? METRICS.load.key( key ), most: 1 },
	// The app's own visits ('android driving': APP_COUNTS), and the seconds driven in it.
	app: { key: oneOf( APPS.flatMap( app => APP_COUNTS.map( what => `${ app } ${ what }` ) ) ), most: 12 },
	app_play: { key: oneOf( APPS ), most: 1200 },
	// The page was opened on a mini game's link (once a visit: play-links.js), worlddrive.app/mars-tycoon
	// or ?play=: which game, whatever tag the link carries besides.
	game_link: { key: key => GAMES.some( game => game.id === key ) ? key : null, most: 1 },
	// A mini game's picture tapped, on the globe's panel or the galaxy view (main.js's playGame): which game.
	game_bubble: { key: key => GAMES.some( game => game.id === key ) ? key : null, most: 10 },
	// The 2D heists' runs, from their own pages (heist/count.js): begun, and a highway's haul got home or not.
	heist: { key: key => [ 'hometown_go', 'highway_go', 'highway_made', 'highway_lost' ].includes( key ) ? key : null, most: 40 },
	// A rebuilt city's picture card tapped in the galaxy view (city-cards.js): which city.
	city_card: { key: key => CITY_CARDS.some( card => card.id === key ) ? key : null, most: 10 },
	// How long from opening the page to the globe showing: how many in each bucket, and the
	// milliseconds all together (for the mean).
	load_time: { key: oneOf( names( LOAD_BUCKETS ) ), most: 1 },
	load_ms: { key: key => key === 'total' ? key : null, most: 120000 },
	// Drop-ins: where (a start spot's id, 'other' elsewhere on the Earth, or the world's id anywhere
	// on another: 'moon', 'mars'), and in which ride.
	dropin: { key: key => SPOT_IDS.has( key ) || key === 'other' || OFF_EARTH.includes( key ) ? key : null, most: 20 },
	ride: { key: checkVehicle, most: 20 },
	// Ride mode (ride-mode.js): opened, each kind of sensor paired (or the simulated rider), rides
	// started and finished, .FIT files saved, and opened in a browser with no Web Bluetooth.
	ride_mode: { key: oneOf( [ 'open', 'pass', 'no_bluetooth', 'power', 'trainer', 'hr', 'cadence', 'sim', 'start', 'route', 'finish', 'fit' ] ), most: 40 },
	// Seconds driven (not paused), in each ride; and of those, with others in the room.
	play: { key: checkVehicle, most: 600 },
	play_with_others: { key: ALL, most: 600 },
	// The Garage opened, and each change made in it, by part (colour, decal, rim...).
	garage_open: { key: ALL, most: 20 },
	garage_edit: { key: key => PARTS.has( key ) ? key : null, most: 200 },
	// Parties: made (Invite friends) and joined (a party's link opened).
	party: { key: oneOf( [ 'made', 'joined' ] ), most: 5 },
	// Friends (friend-list.js): asked, made (one said yes), and Go to pressed on one.
	friend: { key: oneOf( [ 'asked', 'made', 'go' ] ), most: 60 },
	// How far the visit got (FUNNEL), each step once; and what it's on (deviceOf), once.
	funnel: { key: oneOf( FUNNEL ), most: FUNNEL.length },
	device: { key: oneOf( DEVICES ), most: 1 },
	// Whether this browser has played before, and how long ago (seenBucket), once a visit.
	seen: { key: oneOf( SEEN ), most: 1 },
	// The globe turned to another world (the Moon, Mars); and seconds driven on each world, as play's.
	world: { key: oneOf( OFF_EARTH ), most: 20 },
	play_world: { key: oneOf( WORLD_IDS ), most: 600 },
	// The start test (orrery-first.js's START_TEST, from 2026-12-17): plain loads opened on the Earth's
	// globe ('globe') or the orrery ('galaxy'), once a visit; of those, Google's 3D tiles asked for
	// (an Earth drive, a billed session), seconds driven, the funnel's steps (ARM_STEPS: arm_step,
	// once a visit even over the galaxy half's Earth reload), and the pass's Buy followed to Stripe.
	start_test: { key: oneOf( START_ARMS ), most: 1 },
	start_test_earth: { key: oneOf( START_ARMS ), most: 1 },
	start_test_play: { key: oneOf( START_ARMS ), most: 600 },
	start_test_step: { key: oneOf( START_ARMS.flatMap( arm => FUNNEL.slice( 1 ).map( step => `${ arm }_${ step }` ) ) ), most: FUNNEL.length },
	start_test_buy: { key: oneOf( START_ARMS ), most: 20 },
	// The real 3D Earth's: the made-up traffic knocked flying (traffic.js), and its goals done, its look
	// round opened, a sight set off for (or jumped to) and one reached (earth-tour.js), a time of day or a weather
	// picked (sky-pick.js).
	earth: { key: oneOf( [ 'smash', 'smash_bus', 'goal', 'sights', 'sight_go', 'sight', 'pick_time', 'pick_weather', 'ramp', 'police_on', 'chase', 'chase_lost', 'busted', 'gold', 'route', 'route_go', 'route_done' ] ), most: 600 },
	// City Drive (/city/, the free Earth): opened from the game (a pin's card, the used-up notice), and
	// on its own page, for a visit that came that way: driving begun, seconds driven, and 1, 10 and 30
	// minutes passed.
	// 'offer' and 'offer_open': City Drive offered where the real 3D Earth had no ground, and taken.
	// Once a visit, however many places it drove at (visit-counted.js); 'again' is driving begun at each
	// place after its first. 'both_...': a step of the funnel's the visit had got to in the game as well
	// (for 'both_dropin', a drop-in there before City Drive was opened), so the two can be added up
	// without counting that visit twice.
	city: { key: oneOf( [ ...CITY_BOTH, 'again', 'open', 'driving', 'play', 'drove_1m', 'drove_10m', 'drove_30m', 'offer', 'offer_open', 'goal', 'board', 'you', 'globe', 'uncover', 'pipes', 'sights', 'sight_go', 'sight', 'route', 'route_go', 'route_done', 'workshop', 'flood', 'dive', 'fitting', 'ramp', ...names( CITY_DROVE ), 'first_hit', 'through', 'loan', 'meet' ] ), most: 600 },
	// How long City Drive took from opening its page to its cover lifted ('phone 10-20 s': the device,
	// then the drop-ins' buckets); and where the city came from: a file made ahead (ready-spots.js), the
	// open map on the spot, or one of its own listed cities.
	city_load: { key: oneOf( DEVICES.flatMap( device => names( DROPIN_BUCKETS ).map( name => `${ device } ${ name }` ) ) ), most: 4 },
	city_from: { key: oneOf( [ 'ready', 'built', 'listed' ] ), most: 10 },
	// The same opening without the time a player took to finish their loading game (city_load has that in it, since
	// the cover stays up till their game's over): until the city was ready, and, where they were playing on, how much
	// longer it stayed up. And how long each step of the way took on the player's own device ('phone shaping 5-10 s':
	// CITY_PARTS, in load_time's buckets).
	city_ready: { key: oneOf( DEVICES.flatMap( device => names( DROPIN_BUCKETS ).map( name => `${ device } ${ name }` ) ) ), most: 4 },
	city_waited: { key: oneOf( DEVICES.flatMap( device => names( DROPIN_BUCKETS ).map( name => `${ device } ${ name }` ) ) ), most: 4 },
	city_step: { key: oneOf( DEVICES.flatMap( device => CITY_PARTS.flatMap( part => names( LOAD_BUCKETS ).map( name => `${ device } ${ part } ${ name }` ) ) ) ), most: 2 * CITY_PARTS.length },
	// What went wrong there, and what its page was doing as it went out of sight (as `left` is).
	city_problem: { key: oneOf( CITY_PROBLEMS ), most: 10 },
	// The same again by what it was on ('phone page_killed') and by the part of the world ('page_killed
	// vancouver': apart from the device, and never nearer), with how many places were opened in each to go by;
	// why a place didn't open; and whether a page killed was still opening its place or driving in it.
	city_problem_on: { key: oneOf( DEVICES.flatMap( device => CITY_PROBLEMS.map( problem => `${ device } ${ problem }` ) ) ), most: 10 },
	city_problem_in: { key: key => { const [ problem, region, ...more ] = String( key ).split( ' ' ); return CITY_PROBLEMS.includes( problem ) && inRegion( region ) && ! more.length ? key : null; }, most: 10 },
	city_in: { key: key => inRegion( key ) ? key : null, most: 10 },
	// Places set off for, by device, whether or not they opened: what its page_killed is out of.
	city_asked: { key: oneOf( DEVICES ), most: 10 },
	city_failed_why: { key: oneOf( CITY_WHY ), most: 10 },
	city_killed_while: { key: oneOf( [ 'opening', 'driving', 'again' ] ), most: 3 },
	// What kind of phone or tablet the page was on when the browser closed it or took its 3D, and about how
	// long it had been open: 'iphone closed 30-120 s'. (Nothing that says whose it is.)
	city_crash_after: { key: oneOf( SYSTEMS.flatMap( system => [ 'closed', 'graphics' ].flatMap( what => LIVED.map( ( [ name ] ) => `${ system } ${ what } ${ name }` ) ) ) ), most: 2 },
	// Whether the 3D was lost with the page out of sight (or just back), opening its place, or driving; and the
	// part of the frame that failed in the script, by the name hold-up.js's guard has for it.
	city_lost_while: { key: oneOf( [ 'away', 'opening', 'driving' ] ), most: 2 },
	city_failed_part: { key: key => typeof key === 'string' && PART.test( key ) ? key : null, most: 10 },
	city_left: { key: oneOf( CITY_LEFT ), most: 20 },
	// How long the visit had driven there by then, as left_drove (its backs aren't counted).
	city_left_drove: { key: oneOf( LEFT_DROVE.map( ( [ , name ] ) => name ) ), most: 20 },
	// Searches made, by kind (SEARCHES), never what was typed.
	search: { key: oneOf( SEARCHES ), most: 40 },
	// The globe panel's quick row used (panel.js): Surprise me, or one of its famous spots; and
	// Surprise me's dice landing on another world, and doing so because the Earth was out for the day.
	quick: { key: oneOf( [ 'surprise', 'featured', 'surprise_away', 'surprise_earth_out' ] ), most: 40 },
	// How long each drop-in took, from Drive here to driving, in buckets; and what went wrong.
	dropin_time: { key: oneOf( names( DROPIN_BUCKETS ) ), most: 20 },
	problem: { key: oneOf( PROBLEMS ), most: 20 },
	// The game's crashes, by where it was and by device ('earth phone page_killed'), once a visit each; and
	// the 3D Earth opened, by device: what its crashes are out of.
	crash: { key: oneOf( CRASHED_AT.flatMap( at => DEVICES.flatMap( device => CRASHES.map( crash => `${ at } ${ device } ${ crash }` ) ) ) ), most: 4 },
	earth_on: { key: oneOf( DEVICES ), most: 1 },
	// How the visit ended (LEFT), and how long it had driven by then (LEFT_DROVE).
	left: { key: oneOf( LEFT ), most: 10 },
	left_drove: { key: oneOf( LEFT_DROVE.map( ( [ , name ] ) => name ) ), most: 10 },
	// An Earth drop-in that took over 20 s: which of its waits took longest: the 3D Earth opening (the
	// robot check and Google's first tiles), the look round from above, the street, or the ride's model.
	// Why an Earth drop-in found no ground: none came within the wait, or only the sea floor's.
	no_ground_why: { key: oneOf( [ 'nothing', 'deep' ] ), most: 20 },
	dropin_slow: { key: oneOf( [ 'earth', 'look', 'street', 'ride' ] ), most: 20 },
	// The leaderboard opened, and a nickname picked (a new player); the Supporter Pass's sheet opened,
	// and its Buy followed to Stripe; a level reached.
	board: { key: oneOf( [ 'open', 'named' ] ), most: 20 },
	// nudge: the pass's word to a free player enjoying the Earth (main.js's passNudge), shown; nudge_open
	// its button pressed; nudge_buy a Buy followed to Stripe after it (also counted as its own buy).
	pass: { key: oneOf( [ 'open', 'buy', 'buy_day', 'buy_month', 'ask_signin', 'guest', 'pitch', 'nudge', 'nudge_open', 'nudge_buy' ] ), most: 20 },
	level_up: { key: ALL, most: 10 },
	// Google's ad (ads.js), once a visit each: shown (an ad filled it), or blocked (its script, or its
	// ad, didn't come: an ad blocker, mostly). shown, blocked and missed (it didn't come before its
	// screen went) are the splash's since 2026-12-09, the globe's before; globe_ and wait_ are the
	// globe's and the drop-in card's, should they come back.
	ad: { key: oneOf( [ 'shown', 'blocked', 'missed', 'wait_shown', 'wait_blocked', 'globe_shown', 'globe_blocked' ] ), most: 7 },
	// Challenges (challenges.js): the list opened, a run started (at GO), finished, and its time
	// posted to a board; and the word to a visit driving a while (main.js) said, and its button
	// pressed; a "challenge a friend" link shared (or copied), a page opened on one, and a run
	// started from it.
	challenge: { key: oneOf( [ 'open', 'start', 'finish', 'posted', 'nudge', 'nudge_open', 'share', 'link', 'link_start' ] ), most: 40 },
	// Rocket mode (rocket.js, main.js): its picker opened, a flight launched, flown all the way, or
	// given up; and which world each launch was to (a Supporter Pass world without the pass is a
	// 'pass' 'pitch' instead).
	rocket: { key: oneOf( [ 'open', 'launch', 'arrive', 'abort' ] ), most: 20 },
	rocket_to: { key: oneOf( WORLD_IDS ), most: 20 },
	// Meteor showers on the Earth (meteors.js): a shower's fireball seen while driving (its boost rush).
	meteor: { key: oneOf( [ 'fireball' ] ), most: 20 },
	// On foot (on-foot.js): out of the ride (each time), and each move's first use in a visit: the
	// jetpack, a vault, a ledge climbed, a wall run, a slide.
	on_foot: { key: oneOf( [ 'out', 'jet', 'vault', 'ledge', 'wall', 'slide', 'fly', 'flip', 'roll' ] ), most: 40 },
	// Coins and your garage (coins.js, home-garage.js): the coin shop opened (from the pause menu or
	// the globe, or by driving into the garage), "Go to my garage" pressed, the garage driven into,
	// and buys by kind (a bonus Earth drive, a decoration, a Garage look, a pet, a pet's clothes) or
	// tried without the coins; and Account & settings' Your garage and Mini games buttons (garage-panel.js).
	coins: { key: oneOf( [ 'shop_open', 'home', 'arrive', 'buy_drive', 'buy_decor', 'buy_look', 'buy_pet', 'buy_wear', 'buy_outfit', 'buy_base', 'buy_home', 'poor', 'base_level', 'panel_garage', 'panel_shop', 'panel_home', 'panel_finds', 'notice_drive' ] ), most: 40 },
	// Your Moon base (base.js, moon-base.js): a harvest (greenhouse or helium-3), a tank of ice picked
	// up at a drill and sold at the garage, and collecting turned away by the day's cap.
	base: { key: oneOf( [ 'harvest', 'pickup', 'sell', 'cap', 'panel_go', 'panel_shop', 'globe_pin', 'log_claim', 'next', 'build_here' ] ), most: 40 },
	// Your Mars colony (colony.js, mars-colony.js, colony-panel.js): a rock smashed, a haul unloaded,
	// a building built (by kind) or taken down, the planner opened, its drive-to buttons, the Mini
	// games card's.
	colony: { key: oneOf( [ 'smash', 'full', 'unload', 'open', 'view', 'view_quarry', 'remove', 'sell', 'order', 'build_habitat', 'build_electrolyser', 'build_greenhouse', 'go_colony', 'go_quarry', 'panel_go', 'panel_plan', 'build_solar', 'build_drill', 'build_smelter', 'build_depot', 'build_digger', 'build_reactor', 'build_lab', 'build_silo', 'build_methane', 'build_hauler', 'build_spaceport', 'build_terraformer', 'build_beacon', 'build_tank', 'build_yard', 'build_rack', 'build_gastank', 'build_pantry', 'build_warehouse', 'build_monument', 'build_rail', 'build_dome', 'build_glassworks', 'build_workshop', 'build_pilot', 'build_plastics', 'build_fab', 'build_exchange', 'scout', 'goal', 'replan', 'restart', 'explore', 'survey', 'supply', 'event', 'wish', 'research', 'land', 'outpost', 'cargo', 'export', 'terraform', 'upgrade', 'globe_pin', 'guide', 'aid', 'explain_cash', 'explain_steel', 'explain_ore', 'explain_water', 'explain_oxygen', 'explain_food', 'explain_fuel', 'explain_metals' ] ), most: 60 },
	// Storm chaser (events.js): a real storm's eyewall driven into, and its coins paid.
	storm: { key: oneOf( [ 'chase', 'paid' ] ), most: 10 },
	// Mars's weather (mars-weather.js): a dust devil driven into; the Moon's meteorite strikes
	// (moon-strikes.js): a fresh crater reached.
	mars: { key: oneOf( [ 'devil' ] ), most: 20 },
	moon: { key: oneOf( [ 'strike' ] ), most: 20 },
	// Planet courses (arenas.js): a run started and finished on each course, and Go from the list.
	arena: { key: oneOf( [ 'start:mars-drift', 'finish:mars-drift', 'start:moon-jump', 'finish:moon-jump', 'start:enceladus-ice', 'finish:enceladus-ice', 'go' ] ), most: 40 },
	// The giant ball on Ceres (ball-roll.js): a touch, a big kick, a goal.
	ball: { key: oneOf( [ 'hit', 'kick', 'goal' ] ), most: 40 },
};

// The page posts at most this many counts at once (and keeps no more between posts). What a visit
// has between two posts is mostly a few, but can be many: the once-a-visit ones (the load, its time,
// the device and the funnel's seven steps), the fraction of a second of play kept for the next post
// for each ride driven, and a few minutes of drop-ins at different spots in different rides, Garage
// changes, searches and the rest. 100 leaves room for all of that, so a new count is never crowded
// out by the others, and keeps a post well under the Worker's 8 KB (worker/drive/stats.js).
export const MAX_COUNTS = 100;

// The bucket for a load time, and for a drop-in's (ms).
export function loadBucket( ms ) {

	return bucketOf( LOAD_BUCKETS, ms );

}

export function dropinBucket( ms ) {

	return bucketOf( DROPIN_BUCKETS, ms );

}

function bucketOf( buckets, ms ) {

	return buckets.find( ( [ under ] ) => ms < under )[ 1 ];

}

// The funnel's steps (DROVE) a visit's driving passes going from `before` to `after` seconds.
export function droveSteps( before, after, steps = DROVE ) {

	return steps.filter( ( [ seconds ] ) => before < seconds && after >= seconds ).map( ( [ , step ] ) => step );

}

// What a visit is on, from its main pointer and its screen's size (CSS px): a fine pointer (a mouse,
// a trackpad) is a computer's, whatever the screen, and a coarse one (a finger) a tablet's when the
// screen's shorter side is at least TABLET, else a phone's. A laptop's touch screen is a computer (its
// main pointer is the trackpad), and a tablet with a trackpad is too.
export function deviceOf( { coarse, width, height } ) {

	if ( ! coarse ) return 'computer';
	return Math.min( width, height ) >= TABLET ? 'tablet' : 'phone';

}

// The referring site's host for `referrer` (document.referrer) on a page at `host`: 'direct' for
// none or this site itself, else its host name without www., or null when it isn't one.
export function referrerOf( referrer, host ) {

	if ( ! referrer ) return 'direct';
	try {

		const from = new URL( referrer ).hostname.toLowerCase().replace( /^www\./, '' );
		if ( from === host.replace( /^www\./, '' ) ) return 'direct';
		return METRICS.load.key( from );

	} catch {

		return null;

	}

}

// The tag a link was opened on (`search`: location.search): its ref, else its utm_source, in lower
// case, or null when it has none or it isn't a short name (METRICS.source). Only the tag the link
// carries, which the owner chose: nothing of who opened it.
export function sourceOf( search ) {

	try {

		const params = new URLSearchParams( search );
		const tag = ( params.get( 'ref' ) || params.get( 'utm_source' ) || '' ).trim().toLowerCase();
		return METRICS.source.key( tag );

	} catch {

		return null;

	}

}

// The mini game a link was for (METRICS.game_link: its ?play=, play-links.js), or null.
export function gameLinkOf( search ) {

	return playLink( search )?.id ?? null;

}

// Where a visit came from (METRICS.from): the tag `search` carries (sourceOf), else the referring
// site (referrerOf), or null when neither is one that can be counted.
export function cameFrom( referrer, host, search ) {

	return sourceOf( search ) ?? referrerOf( referrer, host );

}

// The counts a post says ({ 'metric:key': n }), cleaned: [ [ metric, key, n ] ], each n a whole
// number of at least 1, each metric's together no more than its `most`, or null when it isn't
// counts at all. Counts it doesn't know are left out.
export function checkCounts( counts ) {

	if ( ! counts || typeof counts !== 'object' || Array.isArray( counts ) ) return null;
	const entries = Object.entries( counts );
	if ( entries.length > MAX_COUNTS ) return null;
	const used = new Map();
	const clean = [];
	for ( const [ name, value ] of entries ) {

		const split = name.indexOf( ':' );
		const metric = split > 0 ? name.slice( 0, split ) : '';
		const rule = Object.hasOwn( METRICS, metric ) ? METRICS[ metric ] : null;
		const key = rule?.key( name.slice( split + 1 ) );
		const n = Math.floor( Number( value ) );
		if ( ! key || ! Number.isFinite( n ) || n < 1 ) continue;
		const room = rule.most - ( used.get( metric ) ?? 0 );
		const take = Math.min( n, room );
		if ( take < 1 ) continue;
		used.set( metric, ( used.get( metric ) ?? 0 ) + take );
		clean.push( [ metric, key, take ] );

	}

	return clean;

}
