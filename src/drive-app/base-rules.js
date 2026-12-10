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

export const BASE_DAY_CAP = 300;
export const HOUR = 3600 * 1000;
// How long a building's storage takes to fill (h).
export const HOLD_HOURS = 12;

// The craters with the ice drills: real low ground on the Moon's heights round your garage (found
// with the page's own ground: the near one a shallow bowl 1.8 km east-south-east of the garage, its
// walls 12° at most; the far one 6.4 km south-south-west, 30 m deep and steeper).
export const CRATERS = {
	near: { lat: 0.68730, lon: 23.60722, name: 'East crater' },
	far: { lat: 0.51219, lon: 23.45782, name: 'Deep crater' },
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
];

// Each pet adopted (coins-rules.js's PETS) helps in the greenhouse: PET_HELP faster each.
export const PET_HELP = 0.1;

const BY_ID = new Map( BASE.map( item => [ item.id, item ] ) );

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
	let rate = item.perHour;
	for ( const up of BASE ) if ( up.upgrades === id && owned.has( up.id ) ) rate = up.perHour;
	rate *= boostOf( owned );
	if ( id === 'base-greenhouse' ) rate *= 1 + PET_HELP * [ ...owned ].filter( own => own.startsWith( 'pet-' ) ).length;
	const drill = item.makes === 'ice';
	return { id, rate, hold: drill ? item.holds : Math.floor( rate * HOLD_HOURS ), pays: drill ? item.pays : 1, drill };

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
	return crater ? metresHome( crater ) / FASTEST * 1000 : 0;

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

// Whether `owned` can buy base item `id`: false if what it needs isn't bought.
export function baseReady( owned, id ) {

	const item = baseItem( id );
	return ! item?.needs || owned.has( item.needs );

}

// "2 h 15 min", "40 min", "under a minute".
export function timeText( ms ) {

	const minutes = Math.ceil( ms / 60000 );
	if ( minutes <= 1 ) return 'under a minute';
	if ( minutes < 60 ) return `${ minutes } min`;
	const hours = Math.floor( minutes / 60 );
	return minutes % 60 ? `${ hours } h ${ minutes % 60 } min` : `${ hours } h`;

}
