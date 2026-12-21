import { send } from './api.js';
import { PRODUCERS, baseItem, clockAfter, dayOf, harvest, haulMs, logDone, logItem, producerOf, stockOf } from './base-rules.js';
import { addBaseCoins, ownedItems, refreshCoins, takeCoins, testing } from './coins.js';

// The page's side of your Moon base (base-rules.js, worker/drive/base.js; docs/world-drive.md "Your
// Moon base"): the base's state as the Worker last said it, what each building has made since
// (worked out with the Worker's clock, by the same rules), and asking the Worker to collect and to
// sell. The Worker decides what's paid; the page shows it.
//
// With ?coins=N on localhost (coins.js's testing), the base runs in this browser alone, by the same
// rules, so it can be tried without a Worker.

const TEST_KEY = 'world-drive.base-test';
const listeners = new Set();
// { now (the Worker's), at (this page's clock then), day, today, producers }, or null.
let state = null;

export function onBaseChange( fn ) {

	listeners.add( fn );
	return () => listeners.delete( fn );

}

// The base now: { today, log (base-rules.js's LOG totals and claimed goals), producers: [ { id, rate, hold, pays, drill, stock, carrying, full
// (ms till the store is full) } ] }, or null before the Worker's first word.
export function baseNow() {

	if ( testing() ) state = testState();
	if ( ! state ) return null;
	const now = state.now + ( Date.now() - state.at );
	const today = dayOf( now ) === state.day ? state.today : 0;
	return {
		today,
		log: state.log,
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

// Claims base log goal `goal`'s reward: { ok, got: { coins }, reason }.
export async function claimGoal( player, goal ) {

	if ( testing() ) return testClaim( goal );
	if ( ! player?.id || ! player.secret ) return { ok: false, reason: 'nickname' };
	return act( '/api/base/log', player, goal, 'goal' );

}

async function act( path, player, id, key = 'building' ) {

	const answer = await send( 'POST', path, { id: player.id, secret: player.secret, [ key ]: id } );
	if ( answer.body?.producers ) take( answer.body );
	// The answer has the coins after it (worker/drive/base.js's withCoins); asked for only if not.
	if ( answer.ok && answer.body.got?.coins ) {

		if ( answer.body.coins ) takeCoins( player.id, answer.body.coins );
		else await refreshCoins( player );

	}
	if ( answer.ok ) return { ok: true, got: answer.body.got };
	if ( ! answer.status ) return { ok: false, reason: 'offline' };
	return { ok: false, reason: answer.body?.reason ?? answer.body?.error ?? 'error' };

}

// The base as an answer had it (a base build's, coins.js's buy).
export function takeBase( body ) {

	if ( body && ! testing() ) take( body );

}

function take( body ) {

	if ( ! Array.isArray( body.producers ) ) return;
	state = {
		now: Number( body.now ) || Date.now(),
		at: Date.now(),
		day: body.day,
		today: Number( body.today ) || 0,
		producers: body.producers.filter( one => PRODUCERS.includes( one.id ) ),
		log: logOf( body.log ),
	};
	changed();

}

const logOf = log => ( {
	made: log?.made && typeof log.made === 'object' ? log.made : {},
	ice: Number( log?.ice ) || 0,
	pole: Number( log?.pole ) || 0,
	claimed: Array.isArray( log?.claimed ) ? log.claimed.filter( id => logItem( id ) ) : [],
} );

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
	return { now, at: now, day, today: kept.day === day ? kept.today ?? 0 : 0, producers, log: logOf( kept.log ) };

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

	const got = harvest( one, one.clock, now );
	if ( ! got.units ) return { ok: false, reason: 'empty' };
	kept[ id ] = { clock: got.clock };
	kept.log = logOf( kept.log );
	kept.log.made[ id ] = ( kept.log.made[ id ] ?? 0 ) + got.units;
	paid( kept, base, got.coins );
	return { ok: true, got: { units: got.units, coins: got.coins } };

}

function testSell( id ) {

	const now = Date.now();
	const base = testState();
	const one = base.producers.find( producer => producer.id === id );
	if ( ! one?.carrying ) return { ok: false, reason: 'none' };
	if ( now - one.carrying.took < haulMs( id ) ) return { ok: false, reason: 'early' };
	const kept = testKept();
	kept[ id ] = { clock: one.clock };
	kept.log = logOf( kept.log );
	kept.log[ baseItem( id )?.crater === 'pole' ? 'pole' : 'ice' ] ++;
	const coins = one.pays;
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

function testClaim( goal ) {

	const one = logItem( goal );
	const base = testState();
	if ( ! one ) return { ok: false, reason: 'error' };
	if ( base.log.claimed.includes( goal ) ) return { ok: false, reason: 'claimed' };
	if ( ! logDone( one, ownedItems(), base.log ) ) return { ok: false, reason: 'early' };
	const kept = testKept();
	kept.log = logOf( kept.log );
	kept.log.claimed.push( goal );
	paid( kept, base, one.coins );
	return { ok: true, got: { units: 0, coins: one.coins } };

}
