// Your Moon base (docs/world-drive.md, "Your Moon base", since 2026-12-10): a little tycoon round
// your garage on the Moon. Buildings bought with coins (coins-rules.js's items, kind 'base') make
// things while you're away, and you come back to collect them and sell them for coins: potatoes
// from a greenhouse, helium-3 from a harvester, and ice from drills out in two craters, which you
// drive home on your car's roof. Plain data and small functions, nothing of three.js or the
// browser, so the Worker uses them too (worker/drive/base.js): the Worker works out every coin the
// base pays from its own clock, and the page only shows what the same rules say.
//
// How it stays fair (Tom, 2026-12-10: saves are on the device, so it has to be hard to fake):
// - What a building has made is its rate × the time since its clock (the Worker's time of its buy,
//   then of each collection), up to what it holds (HOLD_HOURS: a week away pays as 12 hours do).
//   The page asks to collect; it never says how much.
// - No day's cap (Tom, 2026-12-15: it made the game "annoying as hell to play"): what's made pays
//   whenever it's collected, and a store holds only so much.
// - A tank of ice is sold only once it's had time to be driven home (haulSeconds: the crater's
//   distance at BOOSTED top speed), so even skipping the drive gets no more ice than the drill makes,
//   which is what an honest player gets.
// - No Supporter Pass multiplier: the pass earns 1.5× on driving already.

// Your garage (coins-rules.js's HOME, which is this: kept here so this file needs nothing of that
// one's): on the Moon, on the flat mare a couple of km east of Tranquility Base.
export const HOME = { world: 'moon', lat: 0.70, lon: 23.55 };

export const HOUR = 3600 * 1000;
// How long a building's storage takes to fill (h).
export const HOLD_HOURS = 12;

// The craters with the ice drills: real low ground on the Moon's heights round your garage (found
// with the page's own ground: the near one a shallow bowl 1.8 km east-south-east of the garage, its
// walls 12° at most; the far one 6.4 km south-south-west, 30 m deep and steeper).
export const CRATERS = {
	near: { lat: 0.68730, lon: 23.60722, name: 'East crater' },
	far: { lat: 0.51219, lon: 23.45782, name: 'Deep crater' },
	// Shackleton (Tom, 2026-12-10, the late game): real ice, in the floor of a crater at the Moon's
	// south pole that the Sun never reaches. The drill stands on its rim, 1,700 km from the garage and
	// 670 m from the Moon's "Shackleton crater rim" spot (moon-places.js), its pipe down into the
	// dark. Too far to drive: a tank goes home by rocket or "Go to my garage", so its haul is a
	// flight's (`haulMs`), not a drive's.
	pole: { lat: - 89.30, lon: 129.78, name: 'Shackleton crater', haulMs: 90 * 1000 },
};

// The fastest a car goes on the Moon (m/s): the fastest car's top speed, boosted (challenge-rules.js's
// BOOSTED), with room to spare.
export const FASTEST = 125;

// Mk upgrades (Tom, 2026-12-17: "we can make the base have more progression too"): each of the
// base's main producers goes Mk I (as built) to Mk V, each Mk making MK_STEP more than Mk I and its
// store holding as much more (a drill: a tank more). Each costs `times` the producer's own price
// (about 2.5x the Mk before), needs the Mk before it, and the higher ones open at a base level.
export const MK_OF = [ 'base-greenhouse', 'base-drill-near', 'base-drill-far', 'base-helium' ];
export const MKS = [
	{ n: 2, times: 2, level: 0 },
	{ n: 3, times: 5, level: 2 },
	{ n: 4, times: 12, level: 3 },
	{ n: 5, times: 30, level: 4 },
];
export const MK_STEP = 0.25;
const ROMAN = [ '', 'I', 'II', 'III', 'IV', 'V' ];
export const mkName = n => `Mk ${ ROMAN[ n ] ?? n }`;
export const mkId = ( of, n ) => `${ of }-mk${ n }`;
const MK_FIRST = {
	'base-greenhouse': { name: 'Greenhouse', icon: '🥔', price: 250, what: 'grows' },
	'base-drill-near': { name: 'East crater drill', icon: '🧊', price: 300, what: 'drills' },
	'base-drill-far': { name: 'Deep crater drill', icon: '❄️', price: 700, what: 'drills' },
	'base-helium': { name: 'Helium-3 harvester', icon: '⚛️', price: 1500, what: 'harvests' },
};

function mkItem( of, { n, times, level } ) {

	const first = MK_FIRST[ of ];
	const more = Math.round( MK_STEP * ( n - 1 ) * 100 );
	const drill = of.startsWith( 'base-drill' );
	return {
		id: mkId( of, n ), name: `${ first.name } ${ mkName( n ) }`, icon: first.icon, price: first.price * times,
		mkOf: of, mk: n, needs: n === 2 ? of : mkId( of, n - 1 ), ...( level ? { level } : {} ),
		does: `${ first.name } ${ mkName( n ) }: ${ first.what } ${ more }% faster than Mk I${ drill ? ` and holds ${ n - 1 } tank${ n === 2 ? '' : 's' } more` : ', and its store holds as much more' }`,
	};

}

// Producer `of`'s Mk for `owned`: 1 (as built) to 5.
export function mkOf( of, owned ) {

	let n = 1;
	while ( n < 5 && owned.has( mkId( of, n + 1 ) ) ) n ++;
	return n;

}

// The build to go for next with `owned` and `coins`: { item, need (coins short, 0: it can be bought
// now) }, or null (everything's built). The dearest that can be bought now, else the cheapest that's
// open; a producer first of all.
export function nextBuild( owned, coins ) {

	const open = BASE.filter( item => ! owned.has( item.id ) && baseReady( owned, item.id ) );
	if ( ! open.length ) return null;
	const first = ! PRODUCERS.some( id => owned.has( id ) );
	const can = open.filter( item => item.price <= coins && ( ! first || item.makes ) );
	const item = can.length ? can.reduce( ( a, b ) => b.price > a.price ? b : a ) : open.filter( one => ! first || one.makes ).reduce( ( a, b ) => b.price < a.price ? b : a );
	return { item, need: Math.max( 0, item.price - coins ) };

}

// What's for sale. Producers make something (`makes`); the rest make the base faster or upgrade one.
// perHour: coins an hour (crops, helium) or tanks an hour (drills: `pays` coins a tank, sold at the
// garage). needs: what has to be bought first.
export const BASE = [
	{ id: 'base-greenhouse', name: 'Greenhouse dome', icon: '🥔', price: 250, makes: 'potatoes', perHour: 3, does: 'Grows potatoes: 3 coins an hour. Drive up to it to harvest' },
	{ id: 'base-drill-near', name: 'Ice drill, East crater', icon: '🧊', price: 300, makes: 'ice', crater: 'near', perHour: 1 / 3, holds: 2, pays: 30, does: 'A tank of ice every 3 hours, 1.8 km away. Drive it home: 30 coins a tank' },
	{ id: 'base-solar', name: 'Solar panels', icon: '🔆', price: 400, boost: 0.25, does: 'Everything on the base works 25% faster' },
	{ id: 'base-dome', name: 'Big dome', icon: '🌿', price: 600, needs: 'base-greenhouse', upgrades: 'base-greenhouse', perHour: 6, does: 'A bigger dome with algae tanks: the greenhouse makes 6 coins an hour' },
	{ id: 'base-drill-far', name: 'Ice drill, Deep crater', icon: '❄️', price: 700, makes: 'ice', crater: 'far', perHour: 1 / 3, holds: 2, pays: 60, does: 'A tank every 3 hours, 6.4 km away down a deep crater: 60 coins a tank' },
	{ id: 'base-solar-farm', name: 'Solar farm', icon: '☀️', price: 1000, needs: 'base-solar', boost: 0.5, does: 'A field of panels: everything works 50% faster (instead of 25%)' },
	{ id: 'base-helium', name: 'Helium-3 harvester', icon: '⚛️', price: 1500, needs: 'base-solar', makes: 'helium-3', perHour: 8, does: 'Rare fusion fuel from the dust: 8 coins an hour' },
	// The late game (Tom, 2026-12-10: an established account finds the rest cheap): bigger stores, a
	// new haul and things to look at.
	{ id: 'base-drill-near-2', name: 'Big tanks, East crater', icon: '🛢️', price: 1500, needs: 'base-drill-near', bigger: 'base-drill-near', holds: 4, does: 'The East crater drill holds 4 tanks instead of 2' },
	{ id: 'base-drill-far-2', name: 'Big tanks, Deep crater', icon: '🛢️', price: 1500, needs: 'base-drill-far', bigger: 'base-drill-far', holds: 4, does: 'The Deep crater drill holds 4 tanks instead of 2' },
	{ id: 'base-ring', name: 'Farm ring', icon: '🌾', price: 2000, needs: 'base-dome', bigger: 'base-greenhouse', hours: 24, does: 'Two more domes joined to the greenhouse: it holds 24 hours instead of 12' },
	{ id: 'base-refinery', name: 'Ice refinery', icon: '🏭', price: 3000, needs: 'base-drill-near', refines: 1.5, does: 'Turns ice into water and rocket fuel: East and Deep crater tanks sell for 50% more' },
	{ id: 'base-observatory', name: 'Observatory', icon: '🔭', price: 3500, does: 'A dome with a telescope that follows the Earth. Just for looks' },
	{ id: 'base-helium-2', name: 'Twin harvester', icon: '⚛️', price: 4000, needs: 'base-helium', bigger: 'base-helium', hours: 24, does: 'A second harvester: helium-3 holds 24 hours instead of 12' },
	{ id: 'base-shackleton', name: 'Shackleton expedition', icon: '🧭', price: 5000, needs: 'base-drill-far', makes: 'ice', crater: 'pole', perHour: 1 / 24, holds: 1, pays: 250, refined: false, does: 'A drill at the south pole, 1,700 km away: one tank a day worth 250. Drop in at Shackleton, load it, take it home' },
	{ id: 'base-statue', name: 'Gold statue', icon: '🏆', price: 12000, does: 'A giant gold statue of the car you drive, by your garage. Just for looks' },
	// The base grows (Tom, 2026-12-11: "bigger and bigger as you go on"): builds that open at a base
	// level (LEVELS: what's been spent on the base), each bigger than the last.
	// Colony:
	{ id: 'base-road', name: 'Lit road to East crater', icon: '🛣️', price: 3000, level: 2, needs: 'base-drill-near', does: 'A paved road from your garage to the East crater drill, lamps all the way and no boulders on it' },
	{ id: 'base-habitat', name: 'Habitat block', icon: '🏢', price: 4000, level: 2, does: 'Stacked living modules with lit windows. Your pets move in: each helps the greenhouse twice as much' },
	{ id: 'base-hauler', name: 'Robo-hauler', icon: '🚛', price: 7500, level: 2, needs: 'base-drill-near', makes: 'hauled ice', hauls: true, does: 'A robot truck that brings a tank from each crater drill home a day by itself. Drive into its bay to collect' },
	// Settlement:
	{ id: 'base-lander', name: 'Landing pad and lander', icon: '🛬', price: 8000, level: 3, does: 'A lit landing pad with a gold lunar lander parked on it' },
	{ id: 'base-mass-driver', name: 'Mass driver', icon: '🎯', price: 10000, level: 3, needs: 'base-drill-near', does: 'A 170 m launch rail that fires ice canisters off the Moon every few seconds' },
	// City:
	{ id: 'base-dome-city', name: 'Dome city', icon: '🏙️', price: 25000, level: 4, does: 'A 120 m glass dome over a park and towers that light up. Drive right in' },
	{ id: 'base-trade-port', name: 'Trade port', icon: '🏗️', price: 30000, level: 4, needs: 'base-mass-driver', does: 'A cargo dock with cranes loading ships for Earth' },
	// Spaceport:
	{ id: 'base-launch', name: 'Launch tower and Moon rocket', icon: '🚀', price: 50000, level: 5, needs: 'base-trade-port', does: 'An 80 m tower and a rocket that blasts off every few minutes and lands again' },
	// The upgrades (Tom, 2026-12-17: "more progression"): MK's, below.
	...MKS.flatMap( mk => MK_OF.map( of => mkItem( of, mk ) ) ),
];

// The base's levels: reached by what's been spent on it (worthOf), each opening bigger builds
// (an item's `level`) (docs/world-drive.md, "The base grows"). The base itself grows with its level
// too (moon-base.js's makeDressing): lamps round it, flags, searchlights.
export const LEVELS = [
	{ n: 1, name: 'Outpost', icon: '🏕️', from: 0 },
	{ n: 2, name: 'Colony', icon: '🏘️', from: 5000 },
	{ n: 3, name: 'Settlement', icon: '🛰️', from: 15000 },
	{ n: 4, name: 'City', icon: '🏙️', from: 35000 },
	{ n: 5, name: 'Spaceport', icon: '🚀', from: 75000 },
	// With the Mk upgrades (2026-12-17) there's far more to build.
	{ n: 6, name: 'Moon capital', icon: '🌕', from: 250000 },
];

// Each pet adopted (coins-rules.js's PETS) helps in the greenhouse: PET_HELP faster each.
export const PET_HELP = 0.1;

const BY_ID = new Map( BASE.map( item => [ item.id, item ] ) );

// What's been spent on the base (the catalogue's prices of what's bought of it).
export function worthOf( owned ) {

	return BASE.reduce( ( sum, item ) => sum + ( owned.has( item.id ) ? item.price : 0 ), 0 );

}

// The base's level for `owned`: { ...LEVELS entry, worth, next (the next level or null) }.
export function levelOf( owned ) {

	const worth = worthOf( owned );
	const at = LEVELS.filter( level => worth >= level.from ).pop();
	return { ...at, worth, next: LEVELS.find( level => level.n === at.n + 1 ) ?? null };

}

export const levelNamed = n => LEVELS.find( level => level.n === n ) ?? null;

export function baseItem( id ) {

	return BY_ID.get( id ) ?? null;

}

export const PRODUCERS = BASE.filter( item => item.makes ).map( item => item.id );

export const isDrill = id => baseItem( id )?.makes === 'ice';

// How much faster the base works for `owned` (a Set of item ids): 1, 1.25 or 1.5.
export function boostOf( owned ) {

	const boosts = BASE.filter( item => item.boost && owned.has( item.id ) ).map( item => item.boost );
	return 1 + Math.max( 0, ...boosts );

}

// Producer `id`'s numbers for `owned`: { id, rate (a unit an hour), hold (units), pays (coins a
// unit), drill }, or null if it isn't bought. Crops' and helium's unit is a coin; a drill's a tank.
export function producerOf( id, owned ) {

	const item = baseItem( id );
	if ( ! item?.makes || ! owned.has( id ) ) return null;
	// The robo-hauler: a tank from each crater drill a day, at what a tank sells for, in coins.
	if ( item.hauls ) {

		const tanks = [ 'base-drill-near', 'base-drill-far' ].map( drill => producerOf( drill, owned ) ).filter( Boolean );
		const rate = tanks.reduce( ( sum, tank ) => sum + tank.pays, 0 ) / 24 * boostOf( owned );
		return { id, rate, hold: Math.floor( rate * 24 ), pays: 1, drill: false };

	}

	let rate = item.perHour;
	let holds = item.holds;
	let hours = HOLD_HOURS;
	for ( const up of BASE ) {

		if ( ! owned.has( up.id ) ) continue;
		if ( up.upgrades === id ) rate = up.perHour;
		if ( up.bigger === id ) {

			holds = up.holds ?? holds;
			hours = up.hours ?? hours;

		}

	}

	const mk = MK_OF.includes( id ) ? mkOf( id, owned ) : 1;
	rate *= ( 1 + MK_STEP * ( mk - 1 ) ) * boostOf( owned );
	if ( holds ) holds += mk - 1;
	if ( id === 'base-greenhouse' ) rate *= 1 + PET_HELP * ( owned.has( 'base-habitat' ) ? 2 : 1 ) * [ ...owned ].filter( own => own.startsWith( 'pet-' ) ).length;
	const drill = item.makes === 'ice';
	// The refinery's ice sells for more (not Shackleton's: that's refined at the pole already).
	const refined = drill && item.refined !== false ? Math.max( 1, ...BASE.filter( up => up.refines && owned.has( up.id ) ).map( up => up.refines ) ) : 1;
	return { id, rate, hold: drill ? holds : Math.floor( rate * hours ), pays: drill ? Math.round( item.pays * refined ) : 1, drill };

}

// What a producer has made by `now` (ms) since its clock: units, up to what it holds.
export function stockOf( producer, clock, now ) {

	return Math.min( producer.hold, Math.max( 0, ( now - clock ) / HOUR * producer.rate ) );

}

// A producer's clock before anything's been collected from it, bought at `bought` (ms). The two a
// base starts with come with their first store full, once (since 2026-12-23: a new greenhouse stood
// empty for hours, and a new drill had no ice to drive home, so there was nothing to do with the
// first thing a player bought).
export const STARTERS = [ 'base-greenhouse', 'base-drill-near' ];
export function firstClock( producer, bought ) {

	return STARTERS.includes( producer.id ) ? bought - producer.hold / producer.rate * HOUR : bought;

}

// Collecting `units` (whole ones, at most what's made) from a producer: its new clock. The clock
// never trails `now` by more than the storage fills in, and moves on only by what's taken, so
// what's left waits.
export function clockAfter( producer, clock, now, units ) {

	const full = now - producer.hold / producer.rate * HOUR;
	return Math.max( clock, full ) + units / producer.rate * HOUR;

}

// What collecting a crop or helium producer gives now: { units, coins, clock }.
export function harvest( producer, clock, now ) {

	const units = Math.max( 0, Math.floor( stockOf( producer, clock, now ) ) );
	return { units, coins: units * producer.pays, clock: clockAfter( producer, clock, now, units ) };

}

// The least time (ms) a tank from producer `id` takes to be driven home.
export function haulMs( id ) {

	const crater = CRATERS[ baseItem( id )?.crater ];
	return crater ? crater.haulMs ?? metresHome( crater ) / FASTEST * 1000 : 0;

}

// How far (m) a place is from your garage.
export function metresHome( { lat, lon } ) {

	const RAD = Math.PI / 180;
	const radius = 1737400;
	return Math.hypot( ( lat - HOME.lat ) * RAD * radius, ( lon - HOME.lon ) * RAD * radius * Math.cos( HOME.lat * RAD ) );

}

// The UTC day of `now` ('2026-12-10'): the day "paid today" counts.
export function dayOf( now ) {

	return new Date( now ).toISOString().slice( 0, 10 );

}

// Whether `owned` can buy base item `id`: false if what it needs isn't bought, or the base's level
// is too low for it (baseBlock says which).
export function baseReady( owned, id ) {

	return ! baseBlock( owned, id );

}

// Why `owned` can't buy base item `id` yet: 'level', 'needs', or null (it can).
export function baseBlock( owned, id ) {

	const item = baseItem( id );
	if ( item?.level && levelOf( owned ).n < item.level ) return 'level';
	if ( item?.needs && ! owned.has( item.needs ) ) return 'needs';
	return null;

}

// "2 h 15 min", "40 min", "under a minute".
export function timeText( ms ) {

	const minutes = Math.ceil( ms / 60000 );
	if ( minutes <= 1 ) return 'under a minute';
	if ( minutes < 60 ) return `${ minutes } min`;
	const hours = Math.floor( minutes / 60 );
	return minutes % 60 ? `${ hours } h ${ minutes % 60 } min` : `${ hours } h`;

}

// The base log and Commander rank (Tom, 2026-12-17: "more progression"): long goals for the base,
// each paying a one-off coin reward when claimed, and a rank by how many are done. The Worker works
// each one's progress out from what it has itself (base_takes, coin_buys: loggedOf), so a claim is
// only paid once the goal's really met. `goal`: made (units collected from a producer; crops and
// helium count coins, the hauler coins it brought), sold ('ice': tanks from the two crater drills
// sold, 'pole': Shackleton's), built (base buildings, upgrades not counted), mk (producers at that
// Mk or higher; `all` for every one of MK_OF), level (the base's level).
export const LOG = [
	{ id: 'log-first', icon: '🏗️', name: 'Breaking ground', does: 'Build your first base building', goal: { built: 1 }, coins: 50 },
	{ id: 'log-potato-1', icon: '🥔', name: 'Potato farmer', does: 'Harvest 100 potatoes', goal: { made: 'base-greenhouse', n: 100 }, coins: 100 },
	{ id: 'log-potato-2', icon: '🥔', name: 'Potato baron', does: 'Harvest 1,000 potatoes', goal: { made: 'base-greenhouse', n: 1000 }, coins: 300 },
	{ id: 'log-potato-3', icon: '🥔', name: 'Feeds the Moon', does: 'Harvest 10,000 potatoes', goal: { made: 'base-greenhouse', n: 10000 }, coins: 1000 },
	{ id: 'log-ice-1', icon: '🧊', name: 'Ice trucker', does: 'Sell 10 tanks of crater ice', goal: { sold: 'ice', n: 10 }, coins: 150 },
	{ id: 'log-ice-2', icon: '🧊', name: 'Ice road', does: 'Sell 100 tanks of crater ice', goal: { sold: 'ice', n: 100 }, coins: 600 },
	{ id: 'log-ice-3', icon: '🧊', name: 'Ice king', does: 'Sell 500 tanks of crater ice', goal: { sold: 'ice', n: 500 }, coins: 2000 },
	{ id: 'log-helium-1', icon: '⚛️', name: 'Fusion fuel', does: 'Collect 500 helium-3', goal: { made: 'base-helium', n: 500 }, coins: 200 },
	{ id: 'log-helium-2', icon: '⚛️', name: 'Powers a city', does: 'Collect 5,000 helium-3', goal: { made: 'base-helium', n: 5000 }, coins: 1000 },
	{ id: 'log-pole-1', icon: '🧭', name: 'Polar explorer', does: 'Sell a tank of Shackleton ice', goal: { sold: 'pole', n: 1 }, coins: 250 },
	{ id: 'log-pole-2', icon: '🧭', name: 'Dark side regular', does: 'Sell 25 tanks of Shackleton ice', goal: { sold: 'pole', n: 25 }, coins: 1500 },
	{ id: 'log-hauler', icon: '🚛', name: 'Robots do the driving', does: 'Have the robo-hauler bring home 🪙 1,000 of ice', goal: { made: 'base-hauler', n: 1000 }, coins: 300 },
	{ id: 'log-mk-1', icon: '🔧', name: 'First upgrade', does: 'Upgrade a building to Mk II', goal: { mk: 2, n: 1 }, coins: 100 },
	{ id: 'log-mk-2', icon: '🔧', name: 'Top spec', does: 'Upgrade a building to Mk V', goal: { mk: 5, n: 1 }, coins: 1000 },
	{ id: 'log-mk-3', icon: '🔧', name: 'Fully upgraded', does: 'Every building that can be upgraded at Mk V', goal: { mk: 5, n: 4 }, coins: 5000 },
	{ id: 'log-level-2', icon: '🏘️', name: 'Colony', does: 'Grow your base to a Colony', goal: { level: 2 }, coins: 200 },
	{ id: 'log-level-3', icon: '🛰️', name: 'Settlement', does: 'Grow your base to a Settlement', goal: { level: 3 }, coins: 500 },
	{ id: 'log-level-4', icon: '🏙️', name: 'City', does: 'Grow your base to a City', goal: { level: 4 }, coins: 1000 },
	{ id: 'log-level-5', icon: '🚀', name: 'Spaceport', does: 'Grow your base to a Spaceport', goal: { level: 5 }, coins: 2000 },
	{ id: 'log-level-6', icon: '🌕', name: 'Moon capital', does: 'Grow your base to the Moon capital', goal: { level: 6 }, coins: 3000 },
];

// Commander ranks: reached by how many base log goals are claimed.
export const RANKS = [
	{ n: 1, name: 'Cadet', icon: '🧑‍🚀', from: 0 },
	{ n: 2, name: 'Ensign', icon: '🎖️', from: 2 },
	{ n: 3, name: 'Lieutenant', icon: '🎖️', from: 5 },
	{ n: 4, name: 'Commander', icon: '🎖️', from: 9 },
	{ n: 5, name: 'Captain', icon: '🏅', from: 13 },
	{ n: 6, name: 'Commodore', icon: '🏅', from: 17 },
	{ n: 7, name: 'Moon Admiral', icon: '👑', from: LOG.length },
];

export const logItem = id => LOG.find( one => one.id === id ) ?? null;
// The base_takes building a claimed goal's row is kept under.
export const logRow = id => `log:${ id }`;

// The rank for `done` goals claimed: { ...RANKS entry, done, next (or null) }.
export function rankOf( done ) {

	const at = RANKS.filter( rank => done >= rank.from ).pop();
	return { ...at, done, next: RANKS.find( rank => rank.n === at.n + 1 ) ?? null };

}

// How far goal `one` is for the base `owned` (a Set) and `totals` ({ made: { building: units },
// ice, pole }): { have, need }.
export function logProgress( one, owned, totals ) {

	const { goal } = one;
	if ( goal.built ) return { have: BASE.filter( item => ! item.mkOf && owned.has( item.id ) ).length, need: goal.built };
	if ( goal.made ) return { have: Math.floor( totals?.made?.[ goal.made ] ?? 0 ), need: goal.n };
	if ( goal.sold ) return { have: totals?.[ goal.sold ] ?? 0, need: goal.n };
	if ( goal.mk ) return { have: MK_OF.filter( of => owned.has( of ) && mkOf( of, owned ) >= goal.mk ).length, need: goal.n };
	if ( goal.level ) return { have: levelOf( owned ).n, need: goal.level };
	return { have: 0, need: 1 };

}

export const logDone = ( one, owned, totals ) => {

	const { have, need } = logProgress( one, owned, totals );
	return have >= need;

};
