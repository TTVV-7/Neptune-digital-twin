import { DRIVE_CARS, LIBRARY_VEHICLES, PASS_RIDES, WORKS_RIDES } from './catalog.js';
import { FINDS_ON, FIND_IDS } from './finds-data.js';

// Achievements (docs/world-drive.md, "Achievements and rewards"): badges for what a player has
// done, and the construction rides some of them unlock. What the page (achievements.js, the grid
// on the profile card, progress.js counting what it drove, vehicles.js's locks) and the Worker
// (worker/drive/achievements.js, progress.js, challenges.js, live.js) share, so the page shows what
// the Worker counts: plain data and small functions, nothing from three.js or the browser.
//
// Each achievement is a count reaching a target. Some counts the Worker checks itself: the
// challenges a player has a time on (challenge_times), their places on finished boards (final_rank,
// written as a challenge ends), the parties they drove in with another player or someone from
// another address (the party's room says so, never the page), and their days in a row (the days
// the Worker itself saw them take the daily bonus, by its own clock: never the streak a new
// nickname's claim brings from before it). The rest only the page can say (how far it drove, its
// drives on the Moon, Mars, Vesta, Ceres, Mercury, Venus and Phobos, its Garage looks, the rides it tried, the Discoveries it
// collected, finds-data.js): those come with its
// progress reports, each capped as XP is (by the time since the last report), again by a day's
// worth (TALLY_DAY), and a new nickname's claim of what was driven before it by CLAIM_TALLY, so a
// script can't earn them all in one go.

// The counts, and whether the Worker checks each ('checked') or takes the page's word within its
// caps ('trusted').
export const COUNTS = {
	km: 'trusted', // km driven, on any world
	moon: 'trusted', // drives on the Moon (a drop-in there and 250 m driven)
	mars: 'trusted', // drives on Mars (a drop-in there and 250 m driven)
	vesta: 'trusted', // drives on Vesta (a drop-in there and 250 m driven)
	ceres: 'trusted', // drives on Ceres (a drop-in there and 250 m driven)
	mercury: 'trusted', // drives on Mercury (a drop-in there and 250 m driven)
	venus: 'trusted', // drives on Venus (a drop-in there and 250 m driven)
	phobos: 'trusted', // drives on Phobos (a drop-in there and 250 m driven)
	pluto: 'trusted', // drives on Pluto (a drop-in there and 250 m driven)
	charon: 'trusted', // drives on Charon (a drop-in there and 250 m driven)
	enceladus: 'trusted', // drives on Enceladus (a drop-in there and 250 m driven)
	deimos: 'trusted', // drives on Deimos (a drop-in there and 250 m driven)
	bennu: 'trusted', // drives on Bennu (a drop-in there and 250 m driven)
	looks: 'trusted', // Garage choices changed
	rides: 'trusted', // different rides driven (250 m in each)
	// Discoveries collected (finds-data.js: a list of ids, as rides are), all of them and on each world
	// (counted from the list by FINDS_ON, so the book and the achievements always agree).
	finds: 'trusted',
	'finds-moon': 'trusted',
	'finds-mars': 'trusted',
	'finds-vesta': 'trusted',
	'finds-ceres': 'trusted',
	'finds-mercury': 'trusted',
	'finds-venus': 'trusted',
	'finds-phobos': 'trusted',
	'finds-pluto': 'trusted',
	'finds-charon': 'trusted',
	'finds-enceladus': 'trusted',
	'finds-deimos': 'trusted',
	'finds-bennu': 'trusted',
	streak: 'checked', // the most UTC days in a row the Worker saw the daily bonus taken
	parties: 'checked', // parties driven in with another player, or a guest from another address
	challenges: 'checked', // challenges finished (a time on the board)
	placing: 'checked', // a place on a finished board (its final_rank)
};

// The most of each trusted count the Worker takes in one UTC day, whatever the reports say: about
// a long day's driving (500 km is seven hours at 72 km/h), ten drives on each world but the Earth,
// ten Garage changes, four new rides and 40 Discoveries (more than a keen day finds: the Worker can't
// check where the car was, so this and the report's own rate, worker/drive/progress.js, are what keep
// a script from filling the book at once; the stakes are a book and a little XP, no board). So 1,000
// km takes at least two days of a script, and 25 looks three.
export const TALLY_DAY = { km: 500, moon: 10, mars: 10, vesta: 10, ceres: 10, mercury: 10, venus: 10, phobos: 10, pluto: 10, charon: 10, enceladus: 10, deimos: 10, bennu: 10, looks: 10, rides: 4, finds: 40 };

// The most of each trusted count a new nickname's first report (the claim of what was driven before
// it) adds, whatever it says: enough for what a first hour's drive earns (the 10 km's skid steer
// among it), not the 100 km's wheel loader, which takes driving after the nickname (and at least
// three reports' worth of time between them). Ten Discoveries: the rest of a browser's book isn't
// lost, as the page sends again whatever the Worker's list lacks (finds.js's applyServer).
export const CLAIM_TALLY = { km: 25, moon: 2, mars: 2, vesta: 2, ceres: 2, mercury: 2, venus: 2, phobos: 2, pluto: 2, charon: 2, enceladus: 2, deimos: 2, bennu: 2, looks: 5, rides: 3, finds: 10 };

// The drive that counts for a drive on a world but the Earth, or a ride tried: this far (km) since the drop-in,
// as the day's bonus needs (levels.js's DAILY_KM).
export const TALLY_KM = 0.25;

// The rides a report may name as tried: every ride the game offers.
export const RIDE_IDS = new Set( [ 'go-kart', ...LIBRARY_VEHICLES, ...WORKS_RIDES, ...DRIVE_CARS, ...PASS_RIDES ] );

// The achievements, in the grid's order. count: what it counts; target: how much of it (for a
// placing, the place on the board at worst, and on which period's boards, any if none); name: as a
// toast says it ("Achievement: 100 km driven"); goal: the grid's one line; retired: none can earn it
// any more (shownTo shows it only to those who have it, and the count out of is of the rest).
export const ACHIEVEMENTS = [
	{ id: 'first-drive', name: 'First drive', goal: 'Drive your first 250 m', count: 'km', target: TALLY_KM },
	{ id: 'km-10', name: '10 km driven', goal: 'Drive 10 km', count: 'km', target: 10 },
	{ id: 'km-100', name: '100 km driven', goal: 'Drive 100 km', count: 'km', target: 100 },
	{ id: 'km-1000', name: '1,000 km driven', goal: 'Drive 1,000 km', count: 'km', target: 1000 },
	{ id: 'moon-1', name: 'One small step', goal: 'Drive on the Moon', count: 'moon', target: 1 },
	{ id: 'moon-10', name: 'Moon regular', goal: 'Drive on the Moon 10 times', count: 'moon', target: 10 },
	{ id: 'moon-50', name: 'Lunar legend', goal: 'Drive on the Moon 50 times', count: 'moon', target: 50 },
	{ id: 'mars-1', name: 'Touchdown', goal: 'Drive on Mars', count: 'mars', target: 1 },
	{ id: 'mars-10', name: 'Red regular', goal: 'Drive on Mars 10 times', count: 'mars', target: 10 },
	{ id: 'mars-50', name: 'Martian', goal: 'Drive on Mars 50 times', count: 'mars', target: 50 },
	{ id: 'vesta-1', name: 'Into the belt', goal: 'Drive on Vesta', count: 'vesta', target: 1 },
	{ id: 'vesta-10', name: 'Vesta regular', goal: 'Drive on Vesta 10 times', count: 'vesta', target: 10 },
	{ id: 'vesta-50', name: 'Vestal', goal: 'Drive on Vesta 50 times', count: 'vesta', target: 50 },
	{ id: 'ceres-1', name: 'Bright spot', goal: 'Drive on Ceres', count: 'ceres', target: 1 },
	{ id: 'ceres-10', name: 'Ceres regular', goal: 'Drive on Ceres 10 times', count: 'ceres', target: 10 },
	{ id: 'ceres-50', name: 'Cererian', goal: 'Drive on Ceres 50 times', count: 'ceres', target: 50 },
	{ id: 'mercury-1', name: 'Closest to the Sun', goal: 'Drive on Mercury', count: 'mercury', target: 1 },
	{ id: 'mercury-10', name: 'Mercury regular', goal: 'Drive on Mercury 10 times', count: 'mercury', target: 10 },
	{ id: 'mercury-50', name: 'Sun-scorched', goal: 'Drive on Mercury 50 times', count: 'mercury', target: 50 },
	{ id: 'venus-1', name: 'Under the clouds', goal: 'Drive on Venus', count: 'venus', target: 1 },
	{ id: 'venus-10', name: 'Venus regular', goal: 'Drive on Venus 10 times', count: 'venus', target: 10 },
	{ id: 'venus-50', name: 'Pressure-proof', goal: 'Drive on Venus 50 times', count: 'venus', target: 50 },
	{ id: 'phobos-1', name: 'Moon of Mars', goal: 'Drive on Phobos', count: 'phobos', target: 1 },
	{ id: 'phobos-10', name: 'Phobos regular', goal: 'Drive on Phobos 10 times', count: 'phobos', target: 10 },
	{ id: 'phobos-50', name: 'Marsrise', goal: 'Drive on Phobos 50 times', count: 'phobos', target: 50 },
	{ id: 'pluto-1', name: 'Heart of ice', goal: 'Drive on Pluto', count: 'pluto', target: 1 },
	{ id: 'pluto-10', name: 'Pluto regular', goal: 'Drive on Pluto 10 times', count: 'pluto', target: 10 },
	{ id: 'pluto-50', name: 'Kuiper cruiser', goal: 'Drive on Pluto 50 times', count: 'pluto', target: 50 },
	{ id: 'charon-1', name: 'Across the Styx', goal: 'Drive on Charon', count: 'charon', target: 1 },
	{ id: 'charon-10', name: 'Charon regular', goal: 'Drive on Charon 10 times', count: 'charon', target: 10 },
	{ id: 'charon-50', name: 'Ferryman', goal: 'Drive on Charon 50 times', count: 'charon', target: 50 },
	{ id: 'enceladus-1', name: 'Snow on Saturn\'s moon', goal: 'Drive on Enceladus', count: 'enceladus', target: 1 },
	{ id: 'enceladus-10', name: 'Enceladus regular', goal: 'Drive on Enceladus 10 times', count: 'enceladus', target: 10 },
	{ id: 'enceladus-50', name: 'Geyser chaser', goal: 'Drive on Enceladus 50 times', count: 'enceladus', target: 50 },
	{ id: 'deimos-1', name: 'Dread and dust', goal: 'Drive on Deimos', count: 'deimos', target: 1 },
	{ id: 'deimos-10', name: 'Deimos regular', goal: 'Drive on Deimos 10 times', count: 'deimos', target: 10 },
	{ id: 'deimos-50', name: 'Both moons of Mars', goal: 'Drive on Deimos 50 times', count: 'deimos', target: 50 },
	{ id: 'bennu-1', name: 'Touch and go', goal: 'Drive on Bennu', count: 'bennu', target: 1 },
	{ id: 'bennu-10', name: 'Bennu regular', goal: 'Drive on Bennu 10 times', count: 'bennu', target: 10 },
	{ id: 'bennu-50', name: 'Sample return', goal: 'Drive on Bennu 50 times', count: 'bennu', target: 50 },
	// The Discoveries: every target from the list itself, so they stay right as finds are added.
	{ id: 'finds-1', name: 'Ground truth', goal: 'Collect your first discovery', count: 'finds', target: 1 },
	{ id: 'finds-10', name: 'Field notes', goal: 'Collect 10 discoveries', count: 'finds', target: 10 },
	{ id: 'moon-half', name: 'Lunar notes', goal: 'Collect half the Moon\'s discoveries', count: 'finds-moon', target: half( 'moon' ) },
	{ id: 'mars-half', name: 'Red notes', goal: 'Collect half of Mars\'s discoveries', count: 'finds-mars', target: half( 'mars' ) },
	{ id: 'vesta-half', name: 'Vesta notes', goal: 'Collect half of Vesta\'s discoveries', count: 'finds-vesta', target: half( 'vesta' ) },
	{ id: 'ceres-half', name: 'Ceres notes', goal: 'Collect half of Ceres\'s discoveries', count: 'finds-ceres', target: half( 'ceres' ) },
	{ id: 'mercury-half', name: 'Mercury notes', goal: 'Collect half of Mercury\'s discoveries', count: 'finds-mercury', target: half( 'mercury' ) },
	{ id: 'venus-half', name: 'Venus notes', goal: 'Collect half of Venus\'s discoveries', count: 'finds-venus', target: half( 'venus' ) },
	{ id: 'phobos-half', name: 'Phobos notes', goal: 'Collect half of Phobos\'s discoveries', count: 'finds-phobos', target: half( 'phobos' ) },
	{ id: 'pluto-half', name: 'Pluto notes', goal: 'Collect half of Pluto\'s discoveries', count: 'finds-pluto', target: half( 'pluto' ) },
	{ id: 'charon-half', name: 'Charon notes', goal: 'Collect half of Charon\'s discoveries', count: 'finds-charon', target: half( 'charon' ) },
	{ id: 'enceladus-half', name: 'Enceladus notes', goal: 'Collect half of Enceladus\'s discoveries', count: 'finds-enceladus', target: half( 'enceladus' ) },
	{ id: 'deimos-half', name: 'Deimos notes', goal: 'Collect half of Deimos\'s discoveries', count: 'finds-deimos', target: half( 'deimos' ) },
	{ id: 'bennu-half', name: 'Bennu notes', goal: 'Collect half of Bennu\'s discoveries', count: 'finds-bennu', target: half( 'bennu' ) },
	{ id: 'moon-book', name: 'Lunar atlas', goal: 'Collect every discovery on the Moon', count: 'finds-moon', target: FINDS_ON.moon.length },
	{ id: 'mars-book', name: 'Red atlas', goal: 'Collect every discovery on Mars', count: 'finds-mars', target: FINDS_ON.mars.length },
	{ id: 'vesta-book', name: 'Vesta atlas', goal: 'Collect every discovery on Vesta', count: 'finds-vesta', target: FINDS_ON.vesta.length },
	{ id: 'ceres-book', name: 'Ceres atlas', goal: 'Collect every discovery on Ceres', count: 'finds-ceres', target: FINDS_ON.ceres.length },
	{ id: 'mercury-book', name: 'Mercury atlas', goal: 'Collect every discovery on Mercury', count: 'finds-mercury', target: FINDS_ON.mercury.length },
	{ id: 'venus-book', name: 'Venus atlas', goal: 'Collect every discovery on Venus', count: 'finds-venus', target: FINDS_ON.venus.length },
	{ id: 'phobos-book', name: 'Phobos atlas', goal: 'Collect every discovery on Phobos', count: 'finds-phobos', target: FINDS_ON.phobos.length },
	{ id: 'pluto-book', name: 'Pluto atlas', goal: 'Collect every discovery on Pluto', count: 'finds-pluto', target: FINDS_ON.pluto.length },
	{ id: 'charon-book', name: 'Charon atlas', goal: 'Collect every discovery on Charon', count: 'finds-charon', target: FINDS_ON.charon.length },
	{ id: 'enceladus-book', name: 'Enceladus atlas', goal: 'Collect every discovery on Enceladus', count: 'finds-enceladus', target: FINDS_ON.enceladus.length },
	{ id: 'deimos-book', name: 'Deimos atlas', goal: 'Collect every discovery on Deimos', count: 'finds-deimos', target: FINDS_ON.deimos.length },
	{ id: 'bennu-book', name: 'Bennu atlas', goal: 'Collect every discovery on Bennu', count: 'finds-bennu', target: FINDS_ON.bennu.length },
	{ id: 'finds-all', name: 'Grand tour', goal: 'Collect every discovery on every world', count: 'finds', target: FIND_IDS.size },
	{ id: 'challenges-1', name: 'First challenge', goal: 'Finish a challenge', count: 'challenges', target: 1 },
	{ id: 'challenges-10', name: '10 challenges', goal: 'Finish 10 challenges', count: 'challenges', target: 10 },
	{ id: 'challenges-50', name: '50 challenges', goal: 'Finish 50 challenges', count: 'challenges', target: 50 },
	{ id: 'top-10', name: 'Top 10', goal: 'Finish a challenge in its top 10', count: 'placing', target: 10 },
	{ id: 'podium', name: 'Podium', goal: 'Finish a challenge in its top 3', count: 'placing', target: 3 },
	{ id: 'winner', name: 'Winner', goal: 'Finish first on a challenge', count: 'placing', target: 1 },
	{ id: 'weekly-winner', name: 'Weekly winner', goal: 'Finish first on a weekly challenge', count: 'placing', target: 1, period: 'week' },
	// (Retired with the daily challenges on 2026-11-22. Still a placing, so the last daily boards,
	// finished after that, still give it to their winners.)
	{ id: 'daily-winner', name: 'Daily winner', goal: 'Finish first on a daily challenge', count: 'placing', target: 1, period: 'day', retired: true },
	{ id: 'weekly-podium', name: 'Weekly podium', goal: 'Finish a weekly challenge in its top 3', count: 'placing', target: 3, period: 'week' },
	// (Retired with the monthly challenges on 2026-12-17, as Daily winner was.)
	{ id: 'monthly-top-10', name: 'Monthly top 10', goal: 'Finish a monthly challenge in its top 10', count: 'placing', target: 10, period: 'month', retired: true },
	{ id: 'party-1', name: 'Party time', goal: 'Drive in a party with someone else', count: 'parties', target: 1 },
	{ id: 'party-10', name: 'Party regular', goal: 'Drive in 10 parties with others', count: 'parties', target: 10 },
	{ id: 'look-1', name: 'New look', goal: 'Change a look in the Garage', count: 'looks', target: 1 },
	{ id: 'look-25', name: 'Stylist', goal: 'Change 25 looks in the Garage', count: 'looks', target: 25 },
	{ id: 'rides-3', name: 'Test driver', goal: 'Drive 3 different rides', count: 'rides', target: 3 },
	{ id: 'rides-8', name: 'Collector', goal: 'Drive 8 different rides', count: 'rides', target: 8 },
	{ id: 'streak-3', name: '3 days in a row', goal: 'Drive on 3 days in a row (UTC days)', count: 'streak', target: 3 },
	{ id: 'streak-7', name: 'A week in a row', goal: 'Drive on 7 days in a row (UTC days)', count: 'streak', target: 7 },
	{ id: 'streak-30', name: '30 days in a row', goal: 'Drive on 30 days in a row (UTC days)', count: 'streak', target: 30 },
];
export const ACHIEVEMENT_IDS = new Set( ACHIEVEMENTS.map( a => a.id ) );

// The achievements the grid shows a player who has `have` (a Set of ids): every one that can still
// be earned, and a retired one only to those who earned it. Its length is the count out of.
export function shownTo( have ) {

	return ACHIEVEMENTS.filter( a => ! a.retired || have.has( a.id ) );

}

// Half of a world's Discoveries, rounded up (a function declaration: ACHIEVEMENTS, above, uses it).
function half( world ) {

	return Math.ceil( FINDS_ON[ world ].length / 2 );

}

// The Discoveries' counts from a list of their ids: { finds, 'finds-moon', 'finds-mars', ... }, ids
// that aren't finds (any longer) not counted.
export function findCounts( ids ) {

	const have = new Set( ( ids ?? [] ).filter( id => FIND_IDS.has( id ) ) );
	return {
		finds: have.size,
		...Object.fromEntries( Object.keys( FINDS_ON ).map( world => [ `finds-${ world }`, FINDS_ON[ world ].filter( id => have.has( id ) ).length ] ) ),
	};

}

// The placings, which the Worker writes as a challenge's final places are (worker/drive/challenges.js).
export const PLACINGS = ACHIEVEMENTS.filter( a => a.count === 'placing' );
// The most challenges finished that's ever counted (the highest target): a count stops there.
export const CHALLENGES_MOST = Math.max( ...ACHIEVEMENTS.filter( a => a.count === 'challenges' ).map( a => a.target ) );

// The construction rides (catalog.js's WORKS_RIDES) and the achievement each comes with. Not the
// Supporter Pass: as with levels' titles, badges and colours, these come only by earning them.
// unlock: what a locked one says ("Drive 10 km to unlock"); chip: its short tag in the pickers.
export const RIDE_FEATS = {
	'skid-steer-loader-cad': { feat: 'km-10', chip: '10 km', unlock: 'Drive 10 km to unlock' },
	'telehandler-10k-stowed': { feat: 'streak-3', chip: '3 days', unlock: 'Drive on 3 days in a row to unlock' },
	'concrete-mixer-truck': { feat: 'challenges-1', chip: '1 challenge', unlock: 'Finish a challenge to unlock' },
	'roller-single-drum-84in': { feat: 'party-1', chip: 'Party', unlock: 'Drive in a party with someone else to unlock' },
	'wheel-loader': { feat: 'km-100', chip: '100 km', unlock: 'Drive 100 km to unlock' },
	'articulated-dump-truck': { feat: 'challenges-10', chip: '10 challenges', unlock: 'Finish 10 challenges to unlock' },
	'crawler-dozer-20t': { feat: 'top-10', chip: 'Top 10', unlock: 'Finish a challenge in its top 10 to unlock' },
	'hydrovac-truck': { feat: 'weekly-podium', chip: 'Weekly top 3', unlock: 'Finish a weekly challenge in its top 3 to unlock' },
};

// The achievement a ride needs (an id in catalog.js), or null for one none does.
export function rideFeat( id ) {

	return RIDE_FEATS[ id ]?.feat ?? null;

}

// The rides an achievement unlocks (usually one, or none).
export function ridesOf( feat ) {

	return Object.keys( RIDE_FEATS ).filter( id => RIDE_FEATS[ id ].feat === feat );

}

export function achievementOf( id ) {

	return ACHIEVEMENTS.find( a => a.id === id ) ?? null;

}

// --- what a report carries ---

// The trusted counts a progress report (levels.js's REPORT) carries, as its `feats`: { moon, mars,
// vesta, ceres, mercury, venus, phobos, pluto, charon, enceladus, deimos, bennu, looks, rides, finds }, each since the last report: drives on
// the Moon, Mars, Vesta, Ceres, Mercury, Venus and Phobos, Garage changes (whole numbers, at most TALLY_MOST each; one a page from before a world
// doesn't send is none), the rides tried (ids, at most RIDE_IDS' size) and the Discoveries collected
// (ids, finds-data.js's FIND_IDS, at most all of them; a page from before them sends none). Its km are
// the report's own. null if it isn't one the page could send (an id that isn't a find among them).
const TALLY_MOST = 10000;
// The trusted counts that are whole numbers added up (rides are ids); the Worker's account merge
// (worker/drive/accounts.js) keeps the more of each, so a world added here is kept there too.
export const NUMBERS = [ 'moon', 'mars', 'vesta', 'ceres', 'mercury', 'venus', 'phobos', 'pluto', 'charon', 'enceladus', 'deimos', 'bennu', 'looks' ];

export function checkTallies( raw ) {

	if ( ! raw || typeof raw !== 'object' || Array.isArray( raw ) ) return null;
	const tallies = { moon: 0, mars: 0, vesta: 0, ceres: 0, mercury: 0, venus: 0, phobos: 0, pluto: 0, charon: 0, enceladus: 0, deimos: 0, bennu: 0, looks: 0, rides: [], finds: [] };
	for ( const field of NUMBERS ) {

		const value = raw[ field ] ?? 0;
		if ( ! Number.isInteger( value ) || value < 0 || value > TALLY_MOST ) return null;
		tallies[ field ] = value;

	}

	const rides = raw.rides ?? [];
	if ( ! Array.isArray( rides ) || rides.length > RIDE_IDS.size ) return null;
	for ( const id of rides ) if ( typeof id !== 'string' || ! RIDE_IDS.has( id ) ) return null;
	tallies.rides = [ ...new Set( rides ) ];

	const finds = raw.finds ?? [];
	if ( ! Array.isArray( finds ) || finds.length > FIND_IDS.size ) return null;
	for ( const id of finds ) if ( typeof id !== 'string' || ! FIND_IDS.has( id ) ) return null;
	tallies.finds = [ ...new Set( finds ) ];
	return tallies;

}

// Whether a report's tallies have anything in them.
export function hasTallies( tallies ) {

	return !! tallies && ( NUMBERS.some( field => tallies[ field ] > 0 ) || tallies.rides?.length > 0 || tallies.finds?.length > 0 );

}

// Two reports' tallies as one.
export function mergeTallies( a, b ) {

	if ( ! hasTallies( a ) && ! hasTallies( b ) ) return undefined;
	return {
		moon: ( a?.moon ?? 0 ) + ( b?.moon ?? 0 ),
		mars: ( a?.mars ?? 0 ) + ( b?.mars ?? 0 ),
		vesta: ( a?.vesta ?? 0 ) + ( b?.vesta ?? 0 ),
		ceres: ( a?.ceres ?? 0 ) + ( b?.ceres ?? 0 ),
		mercury: ( a?.mercury ?? 0 ) + ( b?.mercury ?? 0 ),
		venus: ( a?.venus ?? 0 ) + ( b?.venus ?? 0 ),
		phobos: ( a?.phobos ?? 0 ) + ( b?.phobos ?? 0 ),
		pluto: ( a?.pluto ?? 0 ) + ( b?.pluto ?? 0 ),
		charon: ( a?.charon ?? 0 ) + ( b?.charon ?? 0 ),
		enceladus: ( a?.enceladus ?? 0 ) + ( b?.enceladus ?? 0 ),
		deimos: ( a?.deimos ?? 0 ) + ( b?.deimos ?? 0 ),
		bennu: ( a?.bennu ?? 0 ) + ( b?.bennu ?? 0 ),
		looks: ( a?.looks ?? 0 ) + ( b?.looks ?? 0 ),
		rides: [ ...new Set( [ ...a?.rides ?? [], ...b?.rides ?? [] ] ) ],
		finds: [ ...new Set( [ ...a?.finds ?? [], ...b?.finds ?? [] ] ) ],
	};

}

// --- the player's counts, as the Worker keeps them ---

// A player's kept counts (players.tallies, JSON): { km, moon, mars, vesta, ceres, mercury, venus, phobos, pluto, charon, enceladus, deimos, bennu, looks, rides:
// [ ids ], finds: [ ids ], streak (the most days in a row the Worker has seen), run and runDay (the
// days in a row it's seeing now, and the last of them), day (the UTC day `today` is for), today: { km,
// moon, mars, vesta, ceres, mercury, venus, phobos, pluto, charon, enceladus, deimos, bennu, looks, rides, finds } (what of each trusted count that day has taken) },
// with anything missing or damaged as none (so counts kept before Mars, Vesta, Ceres, Mercury, Venus, Phobos or the
// Discoveries read with none of them). Only these fields are kept: one added to the counts has to be
// added here too, or the next report's write drops it.
export function readTallies( text ) {

	let raw = null;
	try {

		raw = typeof text === 'string' ? JSON.parse( text ) : text;

	} catch {

		raw = null;

	}

	const number = value => Number.isFinite( value ) && value > 0 ? value : 0;
	const kept = raw && typeof raw === 'object' ? raw : {};
	const today = kept.today && typeof kept.today === 'object' ? kept.today : {};
	return {
		km: number( kept.km ), moon: number( kept.moon ), mars: number( kept.mars ), vesta: number( kept.vesta ), ceres: number( kept.ceres ), mercury: number( kept.mercury ), venus: number( kept.venus ), phobos: number( kept.phobos ), pluto: number( kept.pluto ), charon: number( kept.charon ), enceladus: number( kept.enceladus ), deimos: number( kept.deimos ), bennu: number( kept.bennu ), looks: number( kept.looks ),
		rides: Array.isArray( kept.rides ) ? kept.rides.filter( id => RIDE_IDS.has( id ) ) : [],
		finds: Array.isArray( kept.finds ) ? [ ...new Set( kept.finds.filter( id => FIND_IDS.has( id ) ) ) ] : [],
		streak: number( kept.streak ),
		run: number( kept.run ),
		runDay: typeof kept.runDay === 'string' ? kept.runDay : '',
		day: typeof kept.day === 'string' ? kept.day : '',
		today: { km: number( today.km ), moon: number( today.moon ), mars: number( today.mars ), vesta: number( today.vesta ), ceres: number( today.ceres ), mercury: number( today.mercury ), venus: number( today.venus ), phobos: number( today.phobos ), pluto: number( today.pluto ), charon: number( today.charon ), enceladus: number( today.enceladus ), deimos: number( today.deimos ), bennu: number( today.bennu ), looks: number( today.looks ), rides: number( today.rides ), finds: number( today.finds ) },
	};

}

// `tallies` (readTallies') with what a report adds on UTC day `day`: its km (already capped by the
// time since the last report) and its `feats` (checkTallies'), each held to what's left of the day's
// TALLY_DAY; `daily`, whether the Worker gave the day's bonus with it (a day driven, by its own
// clock: one more in a row after a bonus yesterday, else the first); `findsMost`, the most new
// Discoveries this report may add (worker/drive/progress.js's rate, by the time since the last: the
// rest aren't taken, and the page sends them again). A new object; the counts taken this report in
// `taken` (its rides and finds: the ids newly added, those already kept never counted twice).
export function addTallies( tallies, { km = 0, feats = null, daily = false, findsMost = Infinity }, day ) {

	const today = tallies.day === day ? { mars: 0, vesta: 0, ceres: 0, mercury: 0, venus: 0, phobos: 0, pluto: 0, charon: 0, enceladus: 0, deimos: 0, bennu: 0, finds: 0, ...tallies.today } : { km: 0, moon: 0, mars: 0, vesta: 0, ceres: 0, mercury: 0, venus: 0, phobos: 0, pluto: 0, charon: 0, enceladus: 0, deimos: 0, bennu: 0, looks: 0, rides: 0, finds: 0 };
	const room = field => Math.max( 0, TALLY_DAY[ field ] - today[ field ] );
	const taken = {
		km: Math.min( Math.max( 0, km ), room( 'km' ) ),
		moon: Math.min( feats?.moon ?? 0, room( 'moon' ) ),
		mars: Math.min( feats?.mars ?? 0, room( 'mars' ) ),
		vesta: Math.min( feats?.vesta ?? 0, room( 'vesta' ) ),
		ceres: Math.min( feats?.ceres ?? 0, room( 'ceres' ) ),
		mercury: Math.min( feats?.mercury ?? 0, room( 'mercury' ) ),
		venus: Math.min( feats?.venus ?? 0, room( 'venus' ) ),
		phobos: Math.min( feats?.phobos ?? 0, room( 'phobos' ) ),
		pluto: Math.min( feats?.pluto ?? 0, room( 'pluto' ) ),
		charon: Math.min( feats?.charon ?? 0, room( 'charon' ) ),
		enceladus: Math.min( feats?.enceladus ?? 0, room( 'enceladus' ) ),
		deimos: Math.min( feats?.deimos ?? 0, room( 'deimos' ) ),
		bennu: Math.min( feats?.bennu ?? 0, room( 'bennu' ) ),
		looks: Math.min( feats?.looks ?? 0, room( 'looks' ) ),
	};
	const fresh = ( feats?.rides ?? [] ).filter( id => ! tallies.rides.includes( id ) ).slice( 0, room( 'rides' ) );
	const kept = tallies.finds ?? [];
	const found = [ ...new Set( feats?.finds ?? [] ) ].filter( id => ! kept.includes( id ) ).slice( 0, Math.max( 0, Math.min( room( 'finds' ), findsMost ) ) );
	for ( const field of [ 'km', ...NUMBERS ] ) today[ field ] += taken[ field ];
	today.rides += fresh.length;
	today.finds += found.length;
	let { run, runDay } = tallies;
	if ( daily && runDay !== day ) [ run, runDay ] = [ runDay === previousDay( day ) ? run + 1 : 1, day ];
	return {
		tallies: {
			// km to the metre, so the kept text stays short.
			km: Math.round( ( tallies.km + taken.km ) * 1000 ) / 1000,
			moon: tallies.moon + taken.moon,
			mars: ( tallies.mars ?? 0 ) + taken.mars,
			vesta: ( tallies.vesta ?? 0 ) + taken.vesta,
			ceres: ( tallies.ceres ?? 0 ) + taken.ceres,
			mercury: ( tallies.mercury ?? 0 ) + taken.mercury,
			venus: ( tallies.venus ?? 0 ) + taken.venus,
			phobos: ( tallies.phobos ?? 0 ) + taken.phobos,
			pluto: ( tallies.pluto ?? 0 ) + taken.pluto,
			charon: ( tallies.charon ?? 0 ) + taken.charon,
			enceladus: ( tallies.enceladus ?? 0 ) + taken.enceladus,
			deimos: ( tallies.deimos ?? 0 ) + taken.deimos,
			bennu: ( tallies.bennu ?? 0 ) + taken.bennu,
			looks: tallies.looks + taken.looks,
			rides: [ ...tallies.rides, ...fresh ],
			finds: [ ...kept, ...found ],
			streak: Math.max( tallies.streak, run ),
			run, runDay,
			day,
			today: { ...today, km: Math.round( today.km * 1000 ) / 1000 },
		},
		taken: { ...taken, rides: fresh, finds: found },
	};

}

// What a new nickname's claim (its first report) counts toward the trusted tallies: its km and
// `feats` held to CLAIM_TALLY.
export function claimTallies( { km = 0, feats = null } ) {

	return {
		km: Math.min( km, CLAIM_TALLY.km ),
		feats: feats && {
			moon: Math.min( feats.moon, CLAIM_TALLY.moon ), mars: Math.min( feats.mars ?? 0, CLAIM_TALLY.mars ),
			vesta: Math.min( feats.vesta ?? 0, CLAIM_TALLY.vesta ), ceres: Math.min( feats.ceres ?? 0, CLAIM_TALLY.ceres ),
			mercury: Math.min( feats.mercury ?? 0, CLAIM_TALLY.mercury ), venus: Math.min( feats.venus ?? 0, CLAIM_TALLY.venus ),
			phobos: Math.min( feats.phobos ?? 0, CLAIM_TALLY.phobos ),
			pluto: Math.min( feats.pluto ?? 0, CLAIM_TALLY.pluto ),
			charon: Math.min( feats.charon ?? 0, CLAIM_TALLY.charon ),
			enceladus: Math.min( feats.enceladus ?? 0, CLAIM_TALLY.enceladus ),
			deimos: Math.min( feats.deimos ?? 0, CLAIM_TALLY.deimos ),
			bennu: Math.min( feats.bennu ?? 0, CLAIM_TALLY.bennu ),
			looks: Math.min( feats.looks, CLAIM_TALLY.looks ), rides: feats.rides.slice( 0, CLAIM_TALLY.rides ),
			finds: ( feats.finds ?? [] ).slice( 0, CLAIM_TALLY.finds ),
		},
	};

}

// The counts an achievement is earned by, from a player's tallies and the rest: { km, moon, mars,
// vesta, ceres, mercury, venus, phobos, pluto, charon, enceladus, deimos, bennu, looks, rides, finds, finds-moon, ..., streak, parties, challenges }. The streak is the
// Worker's own (tallies'), never the one the daily bonus's XP goes by, which a claim can bring. The
// Discoveries' counts are from `finds` where it's given (an account's: the union of its players'
// lists, so a book filled on two devices counts whole), else the tallies' own list.
export function countsOf( tallies, { parties = 0, challenges = 0, finds = null } = {} ) {

	return {
		km: tallies.km, moon: tallies.moon, mars: tallies.mars ?? 0, vesta: tallies.vesta ?? 0, ceres: tallies.ceres ?? 0, mercury: tallies.mercury ?? 0, venus: tallies.venus ?? 0, phobos: tallies.phobos ?? 0, pluto: tallies.pluto ?? 0, charon: tallies.charon ?? 0, enceladus: tallies.enceladus ?? 0, deimos: tallies.deimos ?? 0, bennu: tallies.bennu ?? 0, looks: tallies.looks, rides: tallies.rides.length,
		...findCounts( finds ?? tallies.finds ?? [] ),
		streak: tallies.streak, parties, challenges,
	};

}

// The achievements `counts` have reached (not the placings, which come from boards).
export function reached( counts ) {

	return ACHIEVEMENTS.filter( a => a.count !== 'placing' && Number.isFinite( counts[ a.count ] ) && counts[ a.count ] >= a.target ).map( a => a.id );

}

// The achievements reached going from counts `before` to `after`: those a report has just earned.
export function crossed( before, after ) {

	const had = new Set( reached( before ) );
	return reached( after ).filter( id => ! had.has( id ) );

}

// "34 / 100 km": how far a count has got toward an achievement, as the grid shows it.
export function progressLine( achievement, counts ) {

	const { count, target } = achievement;
	if ( count === 'placing' ) return achievement.period ? `On a ${ { day: 'daily', week: 'weekly', month: 'monthly' }[ achievement.period ] } board` : 'On any board';
	const have = Math.min( counts?.[ count ] ?? 0, target );
	if ( count === 'km' ) {

		return target < 1 ? `${ Math.round( have * 1000 ) } / ${ Math.round( target * 1000 ) } m` : `${ formatNumber( Math.floor( have * 10 ) / 10 ) } / ${ formatNumber( target ) } km`;

	}

	const unit = { moon: 'drives', mars: 'drives', vesta: 'drives', ceres: 'drives', mercury: 'drives', venus: 'drives', phobos: 'drives', pluto: 'drives', charon: 'drives', enceladus: 'drives', deimos: 'drives', bennu: 'drives', looks: 'changes', rides: 'rides', streak: 'days', parties: 'parties', challenges: 'finished' }[ count ] ?? ( count.startsWith( 'finds' ) ? 'discoveries' : '' );
	return `${ formatNumber( Math.floor( have ) ) } / ${ formatNumber( target ) } ${ unit }`;

}

// The UTC day before `day` ('YYYY-MM-DD'), as levels.js's dayBefore (which imports this file).
function previousDay( day ) {

	return new Date( Date.parse( `${ day }T12:00:00Z` ) - 24 * 60 * 60 * 1000 ).toISOString().slice( 0, 10 );

}

function formatNumber( n ) {

	return n.toLocaleString( 'en-CA' );

}
