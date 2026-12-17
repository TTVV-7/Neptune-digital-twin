import { stormAt } from './mars-weather-rules.js';

// Your Mars colony (docs/world-drive.md, "Your Mars colony", since 2026-12-17): a real tycoon on a
// flat plain by Jezero crater, unlike the Moon base's buy-and-collect. You place each building on a
// grid yourself, and they work in chains: ice drills (only on the grid's ice) make water, a smelter
// turns ore and water into steel, and steel is what every building costs. Everything but the lander
// needs power, from solar arrays (which Mars's real dust storms, mars-weather-rules.js, cut) or a
// reactor; short of power, everything slows together. Ore comes from smashing rocks in the quarry
// out on the plain (driven into fast enough, they break) and hauling it home on the truck bed, or
// slowly from a digger. Stores fill and stop: build depots.
//
// Mars dollars ($, the colony's own money, nothing to do with the game's coins): every building costs
// some, on top of its steel, and you get them by selling steel, water or ore to Earth at PRICES. So
// it's always a choice: build with your steel or sell it, and smelting ore into steel is worth far
// more than selling the ore.
//
// Plain data and small functions, nothing of three.js or the browser, so the Worker uses them too
// (worker/drive/colony.js): it keeps each colony, runs it to the moment it's asked, and does every
// build and unload itself, the page only asking.
//
// How it stays fair (stage 1 pays no coins, but it's still the same game on every device):
// - What the colony makes is worked out from the Worker's clock (runColony), in steps, power and
//   storms and stores and all, up to RUN_MOST hours away.
// - A haul of ore is unloaded only if it could have been driven: the rocks named, from the HQ round
//   them all and back, at the fastest a car goes (FASTEST), in no less time than since the last
//   unload; each rock once in REGROW; at most a truck bed's worth.

const RAD = Math.PI / 180;
export const MARS_RADIUS = 3389500;
export const HOUR = 3600 * 1000;

// The colony's middle (its lander, the HQ): the flattest 220 m square within 3 km of the Jezero
// Drift course (arena-rules.js), searched on the game's own heights (body-height.js): no step
// steeper than 1.4°, 2 m from its lowest to highest.
export const COLONY = { world: 'mars', lat: 18.4812, lon: 77.56142 };
// The grid: SIZE cells a side, each CELL m square, the colony's middle at its middle; x counts east,
// y north, from its south-west cell (0, 0).
export const GRID = { size: 10, cell: 14 };
// The HQ (the lander you came in) fills the middle four cells; its unloading bay is round it.
export const HQ = { x: 4, y: 4, w: 2, h: 2, power: 4, store: 120, reach: 24 };
// The grid's ice: buried ice under two patches of the plain. Drills go only here.
export const ICE = [ [ 1, 7 ], [ 2, 7 ], [ 1, 8 ], [ 2, 8 ], [ 7, 1 ], [ 8, 1 ], [ 8, 2 ] ];
const ICE_KEYS = new Set( ICE.map( ( [ x, y ] ) => `${ x },${ y }` ) );
export const isIce = ( x, y ) => ICE_KEYS.has( `${ x },${ y }` );

// What a new colony has: a lander with some steel in its hold, and some Mars dollars.
export const START = { cash: 300, water: 0, ore: 0, steel: 100 };
// The stored things (not the dollars, which no store holds).
export const RESOURCES = [
	{ id: 'steel', icon: '🔩', name: 'Steel' },
	{ id: 'ore', icon: '🪨', name: 'Ore' },
	{ id: 'water', icon: '💧', name: 'Water' },
];
export const MONEY = { id: 'cash', icon: '💵', name: 'Mars dollars' };
// What Earth pays for each (Mars dollars apiece).
export const PRICES = { steel: 6, water: 2, ore: 1 };
// The most sold at once.
export const SELL_MOST = 10000;

// A cost as words: "$50 🔩10".
export function costText( cost, share = 1 ) {

	return Object.entries( cost ).map( ( [ id, n ] ) => id === 'cash' ? `$${ Math.floor( n * share ) }` : `${ RESOURCES.find( res => res.id === id )?.icon ?? id }${ Math.floor( n * share ) }` ).join( ' ' );

}

// The buildings: cost (Mars dollars, steel, and some water), power made (`power`, solar's cut by storms) or used
// (`use`), what each makes and takes an hour at full power, and how much each store holds more.
export const KINDS = [
	{ id: 'solar', name: 'Solar array', icon: '🔆', cost: { cash: 50, steel: 10 }, power: 6, solar: true, does: 'Makes 6 power. Dust storms cut it' },
	{ id: 'drill', name: 'Ice drill', icon: '🧊', cost: { cash: 60, steel: 15 }, use: 3, makes: { water: 20 }, ice: true, does: '20 water an hour. Only on the ice (the pale cells)' },
	{ id: 'smelter', name: 'Smelter', icon: '🏭', cost: { cash: 120, steel: 25 }, use: 5, takes: { ore: 60, water: 15 }, makes: { steel: 30 }, does: 'Turns 60 ore and 15 water an hour into 30 steel' },
	{ id: 'depot', name: 'Storage depot', icon: '📦', cost: { cash: 50, steel: 20 }, store: 150, does: 'Every store holds 150 more' },
	{ id: 'digger', name: 'Regolith digger', icon: '⛏️', cost: { cash: 100, steel: 40 }, use: 4, makes: { ore: 15 }, does: 'Digs 15 ore an hour by itself, a lot slower than smashing rocks' },
	{ id: 'reactor', name: 'Fission reactor', icon: '☢️', cost: { cash: 400, steel: 120, water: 40 }, power: 25, does: 'Makes 25 power, storm or no storm' },
];
const KIND = new Map( KINDS.map( kind => [ kind.id, kind ] ) );
export const kindOf = id => KIND.get( id ) ?? null;
// A storm's thick at most cuts solar by this share.
export const STORM_CUT = 0.85;
// Taking a building down gives back this share of its cost.
export const REFUND = 0.5;

// The colony's levels, by what's been spent building it (worthOf: steel and water, and a fifth of the
// dollars; a name to grow into, stage 2 opens colonists and orders by them).
export const LEVELS = [
	{ n: 1, name: 'Landing site', icon: '🛬', from: 0 },
	{ n: 2, name: 'Outpost', icon: '⛺', from: 250 },
	{ n: 3, name: 'Base', icon: '🏗️', from: 800 },
	{ n: 4, name: 'Colony', icon: '🏘️', from: 2000 },
	{ n: 5, name: 'Town', icon: '🏙️', from: 5000 },
];

export const worthOf = cost => Object.entries( cost ).reduce( ( sum, [ id, n ] ) => sum + ( id === 'cash' ? n / 5 : n ), 0 );

export function levelOf( colony ) {

	const spent = colony?.spent ?? 0;
	const at = LEVELS.filter( level => spent >= level.from ).pop();
	return { ...at, spent, next: LEVELS.find( level => level.n === at.n + 1 ) ?? null };

}

// The quarry: a field of rocks out on the plain, QUARRY.east and .north m from the HQ, each rock
// broken by driving into it at SMASH m/s or more and giving its ore to the truck bed (TRUCK at most),
// back REGROW after it's hauled home.
export const QUARRY = { east: 520, north: - 340, radius: 110, rocks: 36 };
export const SMASH = 12;
export const TRUCK = 60;
export const REGROW = 30 * 60 * 1000;
// The fastest a car goes on Mars (m/s), boosted, with room to spare (base-rules.js's on the Moon).
export const FASTEST = 125;
// A colony left alone works this many hours at most (its stores are full long before).
export const RUN_MOST = 48;
// The steps (ms) it's worked out in: storms change over hours, so this is fine enough.
const STEP = 5 * 60 * 1000;

function mix( h ) {

	h = Math.imul( h ^ ( h >>> 16 ), 0x7feb352d );
	h = Math.imul( h ^ ( h >>> 15 ), 0x846ca68b );
	return ( h ^ ( h >>> 16 ) ) >>> 0;

}

// The quarry's rocks, the same for everyone: [ { id, east, north (m from the HQ), size (m across),
// ore, yaw (degrees) } ], spread round its middle, none closer than 9 m to another.
export const ROCKS = ( () => {

	const out = [];
	let h = 0x3a11c0de;
	for ( let tries = 0; out.length < QUARRY.rocks && tries < 2000; tries ++ ) {

		const a = ( h = mix( h ) ) / 0x100000000 * Math.PI * 2;
		const r = Math.sqrt( ( h = mix( h ) ) / 0x100000000 ) * QUARRY.radius;
		const east = Math.round( QUARRY.east + Math.cos( a ) * r );
		const north = Math.round( QUARRY.north + Math.sin( a ) * r );
		const size = 2.2 + ( h = mix( h ) ) / 0x100000000 * 2.6;
		const yaw = Math.round( ( h = mix( h ) ) / 0x100000000 * 360 );
		if ( out.some( rock => Math.hypot( rock.east - east, rock.north - north ) < 9 ) ) continue;
		out.push( { id: `r${ out.length + 1 }`, east, north, size: Math.round( size * 10 ) / 10, ore: Math.round( size * 3.5 ), yaw } );

	}

	return out;

} )();
const ROCK = new Map( ROCKS.map( rock => [ rock.id, rock ] ) );
export const rockOf = id => ROCK.get( id ) ?? null;

// A place m east and north of the HQ, and back.
export function placeAt( east, north ) {

	return { lat: COLONY.lat + north / MARS_RADIUS / RAD, lon: COLONY.lon + east / MARS_RADIUS / RAD / Math.cos( COLONY.lat * RAD ) };

}

export function offsetOf( { lat, lon } ) {

	return { east: ( lon - COLONY.lon ) * RAD * MARS_RADIUS * Math.cos( COLONY.lat * RAD ), north: ( lat - COLONY.lat ) * RAD * MARS_RADIUS };

}

// Cell ( x, y )'s middle, m east and north of the HQ.
export function cellMiddle( x, y ) {

	const half = GRID.size / 2;
	return { east: ( x + 0.5 - half ) * GRID.cell, north: ( y + 0.5 - half ) * GRID.cell };

}

// The cell a point (m from the HQ) is in, or null off the grid.
export function cellAt( east, north ) {

	const half = GRID.size / 2;
	const x = Math.floor( east / GRID.cell + half ), y = Math.floor( north / GRID.cell + half );
	return x >= 0 && y >= 0 && x < GRID.size && y < GRID.size ? { x, y } : null;

}

export const onHQ = ( x, y ) => x >= HQ.x && x < HQ.x + HQ.w && y >= HQ.y && y < HQ.y + HQ.h;

// A new colony at `now`.
export function newColony( now ) {

	return { at: now, stock: { ...START }, places: [], spent: 0, trip: now, rocks: {} };

}

const count = ( colony, id ) => colony.places.filter( place => place.k === id ).length;

// How much each store holds.
export function storeOf( colony ) {

	return HQ.store + colony.places.reduce( ( sum, place ) => sum + ( kindOf( place.k )?.store ?? 0 ), 0 );

}

// The colony's power at `ms`: { made, used, share (of full speed everything runs at, 0 to 1),
// storm (0 to 1), solar (what solar's making) }.
export function powerOf( colony, ms ) {

	const storm = stormAt( COLONY.lat, COLONY.lon, ms );
	let made = HQ.power, used = 0, solar = 0;
	for ( const place of colony.places ) {

		const kind = kindOf( place.k );
		if ( ! kind ) continue;
		if ( kind.solar ) solar += kind.power * ( 1 - STORM_CUT * storm );
		else if ( kind.power ) made += kind.power;
		if ( kind.use ) used += kind.use;

	}

	made += solar;
	return { made, used, share: used ? Math.min( 1, made / used ) : 1, storm, solar };

}

// What the colony makes and takes an hour now (at `ms`), with its power: { water, ore, steel } net,
// the smelters' share of full speed (`smelting`: short of ore or water, or the steel store full,
// they stand) and why they stand ('ore', 'water', 'full' or null).
export function ratesOf( colony, ms ) {

	const power = powerOf( colony, ms );
	const store = storeOf( colony );
	const rates = { water: 0, ore: 0, steel: 0 };
	for ( const place of colony.places ) {

		const kind = kindOf( place.k );
		if ( kind?.makes && ! kind.takes ) for ( const [ id, n ] of Object.entries( kind.makes ) ) rates[ id ] += n * power.share;

	}

	const smelters = count( colony, 'smelter' );
	const { takes, makes } = kindOf( 'smelter' );
	let why = null;
	let smelting = smelters ? power.share : 0;
	const { ore, water, steel } = colony.stock;
	if ( smelters && ore < 1 && rates.ore < takes.ore * smelting * smelters ) why = 'ore';
	else if ( smelters && water < 1 && rates.water < takes.water * smelting * smelters ) why = 'water';
	else if ( smelters && steel >= store - 0.01 ) why = 'full';
	if ( why ) smelting = 0;
	rates.ore -= takes.ore * smelting * smelters;
	rates.water -= takes.water * smelting * smelters;
	rates.steel += makes.steel * smelting * smelters;
	return { ...rates, power, smelting, why, store };

}

// The colony run on to `now` from its clock: what it made, step by step, its stores filling and its
// smelters eating; a copy, its clock at `now`.
export function runColony( colony, now ) {

	const out = { ...colony, stock: { ...colony.stock }, places: colony.places, rocks: { ...colony.rocks } };
	let t = Math.max( colony.at, now - RUN_MOST * HOUR );
	const store = storeOf( out );
	const smelters = count( out, 'smelter' );
	const { takes, makes } = kindOf( 'smelter' );
	const made = { water: 0, ore: 0 };
	for ( const place of out.places ) {

		const kind = kindOf( place.k );
		if ( kind?.makes && ! kind.takes ) for ( const [ id, n ] of Object.entries( kind.makes ) ) made[ id ] += n;

	}

	while ( t < now ) {

		const dt = Math.min( STEP, now - t );
		const h = dt / HOUR;
		const { share } = powerOf( out, t + dt / 2 );
		const stock = out.stock;
		stock.water = Math.min( store, stock.water + made.water * share * h );
		stock.ore = Math.min( store, stock.ore + made.ore * share * h );
		if ( smelters ) {

			// Hours of one smelter's work this step, as far as ore, water and room for steel go.
			const work = Math.max( 0, Math.min( smelters * share * h, stock.ore / takes.ore, stock.water / takes.water, ( store - stock.steel ) / makes.steel ) );
			stock.ore -= work * takes.ore;
			stock.water -= work * takes.water;
			stock.steel = Math.min( store, stock.steel + work * makes.steel );

		}

		t += dt;

	}

	out.at = Math.max( colony.at, now );
	return out;

}

// Whether `colony` can afford `cost`.
export const affords = ( colony, cost ) => Object.entries( cost ).every( ( [ id, n ] ) => ( colony.stock[ id ] ?? 0 ) >= n );

// Why building kind `id` at ( x, y ) can't be done: 'kind', 'grid', 'hq', 'taken', 'ice' (a drill
// off the ice), 'cost', or null (it can).
export function buildBlock( colony, id, x, y ) {

	const kind = kindOf( id );
	if ( ! kind ) return 'kind';
	if ( ! Number.isInteger( x ) || ! Number.isInteger( y ) || x < 0 || y < 0 || x >= GRID.size || y >= GRID.size ) return 'grid';
	if ( onHQ( x, y ) ) return 'hq';
	if ( colony.places.some( place => place.x === x && place.y === y ) ) return 'taken';
	if ( kind.ice && ! isIce( x, y ) ) return 'ice';
	if ( ! affords( colony, kind.cost ) ) return 'cost';
	return null;

}

// Builds kind `id` at ( x, y ) at `now`: { ok, colony, reason }. (Run to `now` first, so what's been
// made since counts toward the cost.)
export function build( colony, id, x, y, now ) {

	const run = runColony( colony, now );
	const reason = buildBlock( run, id, x, y );
	if ( reason ) return { ok: false, reason, colony: run };
	const kind = kindOf( id );
	for ( const [ res, n ] of Object.entries( kind.cost ) ) run.stock[ res ] -= n;
	run.places = [ ...run.places, { k: id, x, y } ];
	run.spent += worthOf( kind.cost );
	return { ok: true, colony: run };

}

// Takes down the building at ( x, y ): half its cost back, as far as the stores hold.
export function remove( colony, x, y, now ) {

	const run = runColony( colony, now );
	const place = run.places.find( one => one.x === x && one.y === y );
	if ( ! place ) return { ok: false, reason: 'none', colony: run };
	run.places = run.places.filter( one => one !== place );
	const store = storeOf( run );
	const back = {};
	for ( const [ res, n ] of Object.entries( kindOf( place.k )?.cost ?? {} ) ) {

		back[ res ] = Math.floor( n * REFUND );
		run.stock[ res ] = res === 'cash' ? run.stock.cash + back.cash : Math.min( store, run.stock[ res ] + back[ res ] );

	}

	// (A smaller store, with a depot gone, holds no more than it can.)
	for ( const { id } of RESOURCES ) run.stock[ id ] = Math.min( store, run.stock[ id ] );
	return { ok: true, colony: run, back };

}

// Sells `n` (whole) of `res` (steel, water or ore) to Earth at `now`: { ok, colony, got (Mars
// dollars), reason ('kind', 'short': not that much in store) }.
export function sell( colony, res, n, now ) {

	const run = runColony( colony, now );
	if ( ! Object.hasOwn( PRICES, res ) || ! Number.isInteger( n ) || n < 1 || n > SELL_MOST ) return { ok: false, reason: 'kind', colony: run };
	if ( Math.floor( run.stock[ res ] + 1e-6 ) < n ) return { ok: false, reason: 'short', colony: run };
	const got = n * PRICES[ res ];
	run.stock[ res ] = Math.max( 0, run.stock[ res ] - n );
	run.stock.cash += got;
	return { ok: true, colony: run, got, sold: n };

}

// Whether a rock's been smashed and hauled since REGROW ago.
export const rockDown = ( colony, id, now ) => colony.rocks?.[ id ] != null && now - colony.rocks[ id ] < REGROW;

// The least time (ms) a haul of `ids` takes: from the HQ round them in order and back, at FASTEST.
export function haulMs( ids ) {

	let at = { east: 0, north: 0 }, metres = 0;
	for ( const id of ids ) {

		const rock = rockOf( id );
		metres += Math.hypot( rock.east - at.east, rock.north - at.north );
		at = rock;

	}

	metres += Math.hypot( at.east, at.north );
	return metres / FASTEST * 1000;

}

// Unloads a haul (the rocks smashed, in the order they were) at the HQ at `now`: { ok, colony,
// took (the rocks taken off the truck), ore (what they gave), reason }. Whole rocks only, while the
// ore store has room for them (the rest stay on the truck: build a depot); 'bad' (a rock unknown,
// twice, grown back too soon, or more than a truck holds), 'fast' (no time to have driven it),
// 'full' (no room for one).
export function unload( colony, ids, now ) {

	const run = runColony( colony, now );
	if ( ! Array.isArray( ids ) || ! ids.length ) return { ok: false, reason: 'empty', colony: run };
	if ( new Set( ids ).size !== ids.length || ids.some( id => ! rockOf( id ) || rockDown( run, id, now ) ) ) return { ok: false, reason: 'bad', colony: run };
	if ( loadOf( ids ) > TRUCK ) return { ok: false, reason: 'bad', colony: run };
	if ( now - run.trip < haulMs( ids ) ) return { ok: false, reason: 'fast', colony: run };
	const store = storeOf( run );
	const took = [];
	let ore = 0;
	for ( const id of ids ) {

		const rock = rockOf( id );
		if ( run.stock.ore + ore + rock.ore > store ) break;
		ore += rock.ore;
		took.push( id );

	}

	if ( ! took.length ) return { ok: false, reason: 'full', colony: run };
	run.stock.ore += ore;
	run.trip = now;
	const rocks = {};
	for ( const [ id, at ] of Object.entries( run.rocks ) ) if ( now - at < REGROW ) rocks[ id ] = at;
	for ( const id of took ) rocks[ id ] = now;
	run.rocks = rocks;
	return { ok: true, colony: run, took, ore };

}

// The truck's load for a haul's rocks.
export const loadOf = ids => ids.reduce( ( sum, id ) => sum + ( rockOf( id )?.ore ?? 0 ), 0 );

// Whether a rock can go on the truck now (TRUCK at most).
export const fits = ( ids, id ) => loadOf( ids ) + ( rockOf( id )?.ore ?? 0 ) <= TRUCK;

// A colony as saved and sent: whole numbers to the hundredth, rocks grown back dropped.
export function tidy( colony, now ) {

	const round = n => Math.round( n * 100 ) / 100;
	const rocks = {};
	for ( const [ id, at ] of Object.entries( colony.rocks ?? {} ) ) if ( now - at < REGROW ) rocks[ id ] = at;
	return { at: colony.at, stock: { cash: round( colony.stock.cash ?? 0 ), water: round( colony.stock.water ), ore: round( colony.stock.ore ), steel: round( colony.stock.steel ) }, places: colony.places.map( ( { k, x, y } ) => ( { k, x, y } ) ), spent: colony.spent, trip: colony.trip, rocks };

}

// A colony read back (from the database, or the page's own keeping): null if it isn't one.
export function readColony( data ) {

	if ( ! data || typeof data !== 'object' || ! data.stock || ! Array.isArray( data.places ) ) return null;
	const n = v => Number.isFinite( Number( v ) ) ? Number( v ) : 0;
	return {
		at: n( data.at ), trip: n( data.trip ?? data.at ), spent: n( data.spent ),
		// (A colony from before Mars dollars starts with START's.)
		stock: { cash: data.stock.cash == null ? START.cash : n( data.stock.cash ), water: n( data.stock.water ), ore: n( data.stock.ore ), steel: n( data.stock.steel ) },
		places: data.places.filter( place => kindOf( place?.k ) && Number.isInteger( place.x ) && Number.isInteger( place.y ) ).map( ( { k, x, y } ) => ( { k, x, y } ) ),
		rocks: Object.fromEntries( Object.entries( data.rocks ?? {} ).filter( ( [ id, at ] ) => rockOf( id ) && Number.isFinite( at ) ) ),
	};

}

// Where "Go to my colony" drops in: just south of the grid, facing the lander; and the quarry's, on
// the way out from the colony, facing the rocks.
export const COLONY_SPOT = { ...placeAt( 0, - 85 ), heading: 0 };
export const QUARRY_SPOT = ( () => {

	const back = Math.hypot( QUARRY.east, QUARRY.north );
	const east = QUARRY.east - QUARRY.east / back * 160, north = QUARRY.north - QUARRY.north / back * 160;
	return { ...placeAt( east, north ), heading: Math.round( Math.atan2( QUARRY.east - east, QUARRY.north - north ) / RAD + 360 ) % 360 };

} )();

// How far (m) a place is from the HQ.
export const metresFromHQ = place => {

	const { east, north } = offsetOf( place );
	return Math.hypot( east, north );

};
