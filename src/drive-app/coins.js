import { send } from './api.js';
import { canBuy, coinsOf, itemOf } from './coins-rules.js';
import { storage } from './places.js';

// The page's side of coins (coins-rules.js, worker/drive/coins.js): what this player has spent and
// bought, as the Worker last said, kept in this browser too (so a bought look is on the car before
// the Worker answers, and offline), and the balance shown: the coins of the XP shown (progress.js's,
// which counts what's been driven since the Worker's last word) less what's spent. Before a
// nickname nothing can be bought (there's no player to keep it with), but the coins are counted all
// the same, as XP is, and come with the claim.
//
// For testing, ?coins=N in the address on this computer (localhost) adds N coins to what's shown and
// lets buys happen in this browser alone, as pro.js's ?pro=1: the Worker never takes it for anything.

const KEY = 'world-drive.coins';
const TEST_HOSTS = [ 'localhost', '127.0.0.1', '[::1]' ];

const listeners = new Set();
let kept = load();
const testCoins = typeof location !== 'undefined' && TEST_HOSTS.includes( location.hostname )
	? Math.max( 0, Number( new URLSearchParams( location.search ).get( 'coins' ) ) || 0 ) : 0;

// What's bought (ids), for the player kept (or this browser's test buys).
export function ownedItems() {

	return new Set( kept.owned );

}

export function owns( id ) {

	return kept.owned.includes( id );

}

// Bonus Earth drives bought and not yet taken.
export function drivesWaiting() {

	return kept.drives;

}

// fn() whenever what's spent or bought changes. Returns a function that stops listening.
export function onCoinsChange( fn ) {

	listeners.add( fn );
	return () => listeners.delete( fn );

}

// The balance for `xp` (the XP shown, progress.js's), for player `id` ('' before a nickname).
export function balance( xp, id = '' ) {

	const mine = kept.id === id || testCoins;
	const spent = mine ? kept.spent : 0;
	// What the Moon base has paid (base.js), as the Worker last said.
	const base = mine ? kept.base : 0;
	// And what storm chasing has paid (worker/drive/storm-chase.js).
	const storms = mine ? kept.storms : 0;
	// And the flying courses' weekly prizes (worker/drive/challenges.js's payCourses), which the
	// Worker counts in what's earned too.
	const prizes = mine ? kept.prizes : 0;
	return Math.max( 0, coinsOf( xp ) + testCoins + base + storms + prizes - spent );

}

// The Worker's word for `player` ({ id, secret }): kept, and what's shown follows.
export async function refreshCoins( player ) {

	if ( ! player?.id || ! player.secret || testCoins ) return null;
	const answer = await send( 'POST', '/api/coins', { id: player.id, secret: player.secret } );
	if ( answer.ok ) take( player.id, answer.body );
	return answer.ok ? answer.body : null;

}

// Buys `id` for `player` ({ id, secret }), the balance shown being `coins`: { ok, reason, state }.
// reason: 'nickname' (no player yet), 'poor', 'owned', 'full', 'offline' or the Worker's message.
export async function buy( player, id, coins ) {

	const item = itemOf( id );
	if ( ! item ) return { ok: false, reason: 'unknown' };
	const why = canBuy( { coins, owned: ownedItems(), drives: kept.drives }, id );
	if ( why !== 'buy' ) return { ok: false, reason: why };
	if ( testCoins ) {

		kept = { ...kept, spent: kept.spent + item.price, owned: item.kind === 'drive' ? kept.owned : [ ...kept.owned, id ], drives: kept.drives + ( item.kind === 'drive' ? 1 : 0 ) };
		changed();
		return { ok: true };

	}

	if ( ! player?.id || ! player.secret ) return { ok: false, reason: 'nickname' };
	const answer = await send( 'POST', '/api/coins/buy', { id: player.id, secret: player.secret, item: id } );
	if ( answer.body && typeof answer.body.spent === 'number' ) take( player.id, answer.body );
	// A base build's answer has the base after it too (base.js's takeBase), so it needn't be asked for.
	if ( answer.ok ) return { ok: true, base: answer.body?.moonBase ?? null };
	if ( ! answer.status ) return { ok: false, reason: 'offline' };
	return { ok: false, reason: answer.body?.reason ?? answer.body?.error ?? 'error' };

}

// Storm chaser (events.js, worker/drive/storm-chase.js): `player` ({ id, secret }) drove into
// `storm`'s eyewall at ( lat, lon ). { ok, coins (what it paid), reason: 'nickname' (no player yet),
// 'chased', 'gone', 'far', 'offline' or the Worker's message }. In the browser-only test (?coins=N)
// it pays here.
export async function chaseStorm( player, storm, lat, lon, coins ) {

	if ( testCoins ) {

		kept = { ...kept, storms: kept.storms + coins };
		changed();
		return { ok: true, coins };

	}

	if ( ! player?.id || ! player.secret ) return { ok: false, reason: 'nickname' };
	const answer = await send( 'POST', '/api/storm-chase', { id: player.id, secret: player.secret, storm: storm[ 0 ], lat, lon } );
	if ( answer.body && typeof answer.body.spent === 'number' ) take( player.id, answer.body );
	if ( answer.ok ) return { ok: true, coins: answer.body.got?.coins ?? 0 };
	if ( ! answer.status ) return { ok: false, reason: 'offline' };
	return { ok: false, reason: answer.body?.reason ?? answer.body?.error ?? 'error' };

}

// Whether coins are the browser's alone (?coins=N on localhost).
export function testing() {

	return testCoins > 0;

}

// Coins the Moon base paid in the browser-only test (base.js).
export function addBaseCoins( coins ) {

	kept = { ...kept, base: kept.base + coins };
	changed();

}

// A bonus Earth drive the Worker just took (the visit's answer said coinDrive: boot.js's event).
export function droveOne() {

	kept = { ...kept, drives: Math.max( 0, kept.drives - 1 ) };
	changed();

}

if ( typeof window !== 'undefined' ) window.addEventListener( 'world-drive:coin-drive', () => droveOne() );

// The Worker's word on coins for player `id` that came with another answer (the Moon base's
// collects, sales and log goals carry it), so the balance needn't be asked for after.
export function takeCoins( id, body ) {

	if ( id && body && typeof body.spent === 'number' && ! testCoins ) take( id, body );

}

function take( id, body ) {

	const owned = Array.isArray( body.owned ) ? body.owned.filter( item => typeof item === 'string' && itemOf( item ) ) : [];
	kept = { id, spent: Number( body.spent ) || 0, owned, drives: Number( body.drives ) || 0, base: Number( body.base ) || 0, storms: Number( body.storms ) || 0, prizes: Number( body.prizes ) || 0 };
	changed();

}

function changed() {

	storage( () => localStorage.setItem( KEY, JSON.stringify( kept ) ) );
	for ( const fn of listeners ) {

		try {

			fn();

		} catch ( err ) {

			console.warn( 'Coins:', err?.message );

		}

	}

}

function load() {

	const empty = { id: '', spent: 0, owned: [], drives: 0, base: 0, storms: 0, prizes: 0 };
	const saved = storage( () => JSON.parse( localStorage.getItem( KEY ) ) );
	if ( ! saved || typeof saved !== 'object' ) return empty;
	return {
		id: typeof saved.id === 'string' ? saved.id : '',
		spent: Number( saved.spent ) || 0,
		owned: Array.isArray( saved.owned ) ? saved.owned.filter( item => typeof item === 'string' ) : [],
		drives: Number( saved.drives ) || 0,
		base: Number( saved.base ) || 0,
		storms: Number( saved.storms ) || 0,
		prizes: Number( saved.prizes ) || 0,
	};

}
