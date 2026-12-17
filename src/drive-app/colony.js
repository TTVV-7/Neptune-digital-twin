import { send } from './api.js';
import { build as buildHere, fits, loadOf, newColony, readColony, fill as fillHere, remove as removeHere, rockDown, runColony, sell as sellHere, tidy, unload as unloadHere } from './colony-rules.js';
import { testing } from './coins.js';

// The page's side of your Mars colony (colony-rules.js, worker/drive/colony.js; docs/world-drive.md
// "Your Mars colony"): the colony as the Worker last said it, run on to now by the same rules for the
// meters, and asking the Worker to build, take down and unload. The Worker decides; the page shows.
//
// The haul (the rocks smashed since the last unload, on the truck bed) is the page's own until it's
// unloaded at the HQ, kept in this browser so a reload doesn't tip it off the truck.
//
// With ?coins=N on localhost (coins.js's testing), the colony runs in this browser alone, by the same
// rules, so it can be tried without a Worker.

const TEST_KEY = 'world-drive.colony-test';
const HAUL_KEY = 'world-drive.colony-haul';
const listeners = new Set();
// { colony, now (the Worker's), at (this page's clock then) }, or null.
let state = null;
let haul = readHaul();

export function onColonyChange( fn ) {

	listeners.add( fn );
	return () => listeners.delete( fn );

}

// The colony now (run on from the Worker's last word), or null before it.
export function colonyNow() {

	if ( testing() && ! state ) state = { colony: testKept(), now: Date.now(), at: Date.now() };
	if ( ! state ) return null;
	return runColony( state.colony, nowMs() );

}

// The Worker's time now, as near as this page can tell.
export function nowMs() {

	return state ? state.now + ( Date.now() - state.at ) : Date.now();

}

export async function refreshColony( player ) {

	if ( testing() ) return changed();
	if ( ! player?.id || ! player.secret ) return null;
	const answer = await send( 'POST', '/api/colony', { id: player.id, secret: player.secret } );
	if ( answer.ok ) take( answer.body );
	return answer.ok ? colonyNow() : null;

}

// Places building `kind` at ( x, y ): { ok, reason }.
export function build( player, kind, x, y ) {

	return act( player, '/api/colony/build', { kind, x, y }, colony => buildHere( colony, kind, x, y, nowMs() ) );

}

// Takes down the building at ( x, y ): { ok, back, reason }.
export function remove( player, x, y ) {

	return act( player, '/api/colony/remove', { x, y }, colony => removeHere( colony, x, y, nowMs() ) );

}

// Sells n of `res` (steel, water or ore) to Earth for Mars dollars: { ok, got, sold, reason }.
export function sell( player, res, n ) {

	return act( player, '/api/colony/sell', { res, n }, colony => sellHere( colony, res, n, nowMs() ) );

}

// Fills Earth's order `order` (its id): { ok, got, order, reason }.
export function fill( player, order ) {

	return act( player, '/api/colony/order', { order }, colony => fillHere( colony, order, nowMs() ) );

}

// Unloads the haul at the HQ: { ok, took, ore, reason }. What's taken comes off the truck.
export async function unload( player ) {

	if ( ! haul.length ) return { ok: false, reason: 'empty' };
	const rocks = [ ...haul ];
	const result = await act( player, '/api/colony/unload', { rocks }, colony => unloadHere( colony, rocks, nowMs() ) );
	// Taken, or no good (grown back, or a haul from before a reset): off the truck.
	if ( result.ok ) setHaul( haul.filter( id => ! result.took.includes( id ) ) );
	else if ( result.reason === 'bad' ) {

		const colony = colonyNow();
		const kept = haul.filter( id => colony && ! rockDown( colony, id, nowMs() ) );
		setHaul( kept.length < haul.length ? kept : [] );

	}
	return result;

}

async function act( player, path, body, local ) {

	if ( testing() ) {

		const done = local( colonyNow() ?? newColony( Date.now() ) );
		if ( done.ok ) {

			localStorage.setItem( TEST_KEY, JSON.stringify( tidy( done.colony, Date.now() ) ) );
			state = { colony: done.colony, now: Date.now(), at: Date.now() };
			changed();

		}

		const { colony: _, ...rest } = done;
		return rest;

	}

	if ( ! player?.id || ! player.secret ) return { ok: false, reason: 'nickname' };
	const answer = await send( 'POST', path, { id: player.id, secret: player.secret, ...body } );
	if ( answer.body?.colony ) take( answer.body );
	if ( answer.ok ) {

		const { colony: _, now: __, ...rest } = answer.body;
		return { ok: true, ...rest };

	}

	if ( ! answer.status ) return { ok: false, reason: 'offline' };
	return { ok: false, reason: answer.body?.reason ?? ( answer.status === 429 ? 'slow' : 'error' ) };

}

function take( body ) {

	const colony = readColony( body.colony );
	if ( ! colony ) return;
	state = { colony, now: Number( body.now ) || Date.now(), at: Date.now() };
	changed();

}

// The truck: the rocks on it (in the order smashed), and its load of ore.
export const haulNow = () => [ ...haul ];
export const loadNow = () => loadOf( haul );

// A rock smashed: onto the truck if it fits (true), else false.
export function smashed( id ) {

	if ( haul.includes( id ) || ! fits( haul, id ) ) return false;
	setHaul( [ ...haul, id ] );
	return true;

}

// Whether a rock's down: hauled home (and not grown back yet), or on the truck now.
export function rockGone( id ) {

	if ( haul.includes( id ) ) return true;
	const colony = state?.colony ?? ( testing() ? testKept() : null );
	return !! colony && rockDown( colony, id, nowMs() );

}

function setHaul( ids ) {

	haul = ids;
	try {

		localStorage.setItem( HAUL_KEY, JSON.stringify( ids ) );

	} catch {}

	changed();

}

function readHaul() {

	try {

		const ids = JSON.parse( localStorage.getItem( HAUL_KEY ) );
		return Array.isArray( ids ) ? ids.filter( id => typeof id === 'string' ) : [];

	} catch {

		return [];

	}

}

function changed() {

	for ( const fn of listeners ) {

		try {

			fn();

		} catch ( err ) {

			console.warn( 'Colony:', err?.message );

		}

	}

	return colonyNow();

}

// The browser-only colony (?coins=N on localhost).
function testKept() {

	try {

		return readColony( JSON.parse( localStorage.getItem( TEST_KEY ) ) ) ?? newColony( Date.now() );

	} catch {

		return newColony( Date.now() );

	}

}
