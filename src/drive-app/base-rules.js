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
// - What the base pays is held to DAY_CAP coins a day an account (UTC days); what's over waits in
//   storage for tomorrow (a collection moves the clock on only by what it took).
// - A tank of ice is sold only once it's had time to be driven home (haulSeconds: the crater's
//   distance at BOOSTED top speed), so even skipping the drive gets no more ice than the drill makes,
//   which is what an honest player gets.
// - No Supporter Pass multiplier: the pass earns 1.5× on driving already.

// Your garage (coins-rules.js's HOME, which is this: kept here so this file needs nothing of that
// one's): on the Moon, on the flat mare a couple of km east of Tranquility Base.
export const HOME = { world: 'moon', lat: 0.70, lon: 23.55 };

// The most the base pays a day: BASE_DAY_CAP to start, and each building bought adds to it (capOf;
// Tom, 2026-12-15: 300 was far too low and "grows with your base" was his pick): CAP_SHARE of its
// price, rounded to 5, and a cap builder's (mass driver, trade port, launch tower) `cap` on top.
// The Worker works it out from what's bought, as it does every coin (worker/drive/base.js).
export const BASE_DAY_CAP = 300;
export const CAP_SHARE = 0.04;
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
	// new haul and things to look at. Like every building, each adds its share to the day's cap.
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
	{ id: 'base-mass-driver', name: 'Mass driver', icon: '🎯', price: 10000, level: 3, needs: 'base-drill-near', cap: 100, does: 'A 170 m launch rail that fires ice canisters off the Moon: the base can pay 500 more coins a day' },
	// City:
	{ id: 'base-dome-city', name: 'Dome city', icon: '🏙️', price: 25000, level: 4, does: 'A 120 m glass dome over a park and towers that light up. Drive right in' },
	{ id: 'base-trade-port', name: 'Trade port', icon: '🏗️', price: 30000, level: 4, needs: 'base-mass-driver', cap: 100, does: 'A cargo dock with cranes loading ships for Earth: the base can pay 1,300 more coins a day' },
	// Spaceport:
	{ id: 'base-launch', name: 'Launch tower and Moon rocket', icon: '🚀', price: 50000, level: 5, needs: 'base-trade-port', cap: 100, does: 'An 80 m tower and a rocket that blasts off every few minutes and lands again: the base can pay 2,100 more coins a day' },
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

// What building `id` adds to the day's cap (coins): its share of its price, rounded to 5, and a cap
// builder's extra.
export function capAdds( id ) {

	const item = BY_ID.get( id );
	return item ? Math.round( item.price * CAP_SHARE / 5 ) * 5 + ( item.cap ?? 0 ) : 0;

}

// The most the base pays a day for `owned`: BASE_DAY_CAP and what each building bought adds.
export function capOf( owned ) {

	return BASE.reduce( ( sum, item ) => sum + ( owned.has( item.id ) ? capAdds( item.id ) : 0 ), BASE_DAY_CAP );

}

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

	rate *= boostOf( owned );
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

// Collecting `units` (whole ones, at most what's made) from a producer: its new clock. The clock
// never trails `now` by more than the storage fills in, and moves on only by what's taken, so
// what's left waits.
export function clockAfter( producer, clock, now, units ) {

	const full = now - producer.hold / producer.rate * HOUR;
	return Math.max( clock, full ) + units / producer.rate * HOUR;

}

// What collecting a crop or helium producer gives now: { units, coins, clock }, `left` the coins the
// day's cap still allows.
export function harvest( producer, clock, now, left ) {

	const units = Math.max( 0, Math.min( Math.floor( stockOf( producer, clock, now ) ), Math.floor( left ) ) );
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

// The UTC day of `now` ('2026-12-10'): the day the cap counts.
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
