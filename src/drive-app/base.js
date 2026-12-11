import { send } from './api.js';
import { BASE_DAY_CAP, PRODUCERS, capOf, clockAfter, dayOf, harvest, haulMs, producerOf, stockOf } from './base-rules.js';
import { addBaseCoins, ownedItems, refreshCoins, testing } from './coins.js';

// The page's side of your Moon base (base-rules.js, worker/drive/base.js; docs/world-drive.md "Your
// Moon base"): the base's state as the Worker last said it, what each building has made since
// (worked out with the Worker's clock, by the same rules), and asking the Worker to collect and to
// sell. The Worker decides what's paid; the page shows it.
//
// With ?coins=N on localhost (coins.js's testing), the base runs in this browser alone, by the same
// rules, so it can be tried without a Worker.

const TEST_KEY = 'world-drive.base-test';
const listeners = new Set();
// { now (the Worker's), at (this page's clock then), day, cap, today, producers }, or null.
let state = null;

export function onBaseChange( fn ) {

	listeners.add( fn );
	return () => listeners.delete( fn );

}

// The base now: { cap, today, producers: [ { id, rate, hold, pays, drill, stock, carrying, full
// (ms till the store is full) } ] }, or null before the Worker's first word.
export function baseNow() {

	if ( testing() ) state = testState();
	if ( ! state ) return null;
	const now = state.now + ( Date.now() - state.at );
	const today = dayOf( now ) === state.day ? state.today : 0;
	return {
		cap: state.cap,
		today,
		producers: state.producers.map( one => {

			const stock = stockOf( one, one.clock, now );
			return { ...one, stock, full: Math.max( 0, ( one.hold - stock ) / one.rate * 3600000 ) };

		} ),
	};

}

// The producer `id` now, or null.
export function producerNow( id ) {

	return baseNow()?.producers.find( one => one.id === id ) ?? null;

}

export async function refreshBase( player ) {

	if ( testing() ) return changed();
	if ( ! player?.id || ! player.secret ) return null;
	const answer = await send( 'POST', '/api/base', { id: player.id, secret: player.secret } );
	if ( answer.ok ) take( answer.body );
	return answer.ok ? baseNow() : null;

}

// Collects from producer `id` (a harvest, or a tank of ice picked up): { ok, got: { units, coins },
// reason }.
export async function collect( player, id ) {

	if ( testing() ) return testCollect( id );
	if ( ! player?.id || ! player.secret ) return { ok: false, reason: 'nickname' };
	return act( '/api/base/collect', player, id );

}

// Sells the tank of ice from drill `id` (at the garage).
export async function sell( player, id ) {

	if ( testing() ) return testSell( id );
	if ( ! player?.id || ! player.secret ) return { ok: false, reason: 'nickname' };
	return act( '/api/base/sell', player, id );

}

async function act( path, player, id ) {

	const answer = await send( 'POST', path, { id: player.id, secret: player.secret, building: id } );
	if ( answer.body?.producers ) take( answer.body );
	if ( answer.ok && answer.body.got?.coins ) await refreshCoins( player );
	if ( answer.ok ) return { ok: true, got: answer.body.got };
	if ( ! answer.status ) return { ok: false, reason: 'offline' };
	return { ok: false, reason: answer.body?.reason ?? answer.body?.error ?? 'error' };

}

function take( body ) {

	if ( ! Array.isArray( body.producers ) ) return;
	state = {
		now: Number( body.now ) || Date.now(),
		at: Date.now(),
		day: body.day,
		cap: Number( body.cap ) || BASE_DAY_CAP,
		today: Number( body.today ) || 0,
		producers: body.producers.filter( one => PRODUCERS.includes( one.id ) ),
	};
	changed();

}

function changed() {

	for ( const fn of listeners ) {

		try {

			fn();

		} catch ( err ) {

			console.warn( 'Base:', err?.message );

		}

	}

	return baseNow();

}

// The browser-only base (?coins=N on localhost): clocks start when a building's first seen.
function testKept() {

	try {

		return JSON.parse( localStorage.getItem( TEST_KEY ) ) ?? {};

	} catch {

		return {};

	}

}

function testState() {

	const kept = testKept();
	const now = Date.now();
	const owned = ownedItems();
	const producers = [];
	let dirty = false;
	for ( const id of PRODUCERS ) {

		const producer = producerOf( id, owned );
		if ( ! producer ) continue;
		// A test start: the store half full, so there's something to try at once.
		if ( ! kept[ id ] ) {

			kept[ id ] = { clock: now - producer.hold / 2 / producer.rate * 3600000 };
			dirty = true;

		}

		producers.push( { ...producer, clock: kept[ id ].clock, carrying: kept[ id ].took ? { took: kept[ id ].took } : null } );

	}

	if ( dirty ) localStorage.setItem( TEST_KEY, JSON.stringify( kept ) );
	const day = dayOf( now );
	return { now, at: now, day, cap: capOf( owned ), today: kept.day === day ? kept.today ?? 0 : 0, producers };

}

function testCollect( id ) {

	const now = Date.now();
	const base = testState();
	const one = base.producers.find( producer => producer.id === id );
	if ( ! one ) return { ok: false, reason: 'missing' };
	const kept = testKept();
	if ( one.drill ) {

		if ( one.carrying ) return { ok: false, reason: 'carrying' };
		if ( stockOf( one, one.clock, now ) < 1 ) return { ok: false, reason: 'empty' };
		kept[ id ] = { clock: clockAfter( one, one.clock, now, 1 ), took: now };
		localStorage.setItem( TEST_KEY, JSON.stringify( kept ) );
		changed();
		return { ok: true, got: { units: 1, coins: 0 } };

	}

	const got = harvest( one, one.clock, now, base.cap - base.today );
	if ( ! got.units ) return { ok: false, reason: stockOf( one, one.clock, now ) >= 1 ? 'cap' : 'empty' };
	kept[ id ] = { clock: got.clock };
	paid( kept, base, got.coins );
	return { ok: true, got: { units: got.units, coins: got.coins } };

}

function testSell( id ) {

	const now = Date.now();
	const base = testState();
	const one = base.producers.find( producer => producer.id === id );
	if ( ! one?.carrying ) return { ok: false, reason: 'none' };
	if ( now - one.carrying.took < haulMs( id ) ) return { ok: false, reason: 'early' };
	const left = base.cap - base.today;
	if ( left <= 0 ) return { ok: false, reason: 'cap' };
	const kept = testKept();
	kept[ id ] = { clock: one.clock };
	const coins = Math.min( one.pays, left );
	paid( kept, base, coins );
	return { ok: true, got: { units: 1, coins } };

}

function paid( kept, base, coins ) {

	kept.day = base.day;
	kept.today = base.today + coins;
	localStorage.setItem( TEST_KEY, JSON.stringify( kept ) );
	addBaseCoins( coins );
	changed();

}
