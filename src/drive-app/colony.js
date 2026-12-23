import { send } from './api.js';
import { claimGoal as goalHere, scout as scoutHere, explore as exploreHere, supply as supplyHere, claimEvent as eventHere, replan as replanHere, restart as restartHere, rockOf, giveMartian, REGROW, paintZones, discover as discoverHere, aid as aidHere, upgrade as upgradeHere, build as buildHere, buyLand as landHere, exportMetals as exportHere, fits, growOutpost as outpostHere, loadOf, newColony, readColony, fill as fillHere, release as releaseHere, remove as removeHere, research as researchHere, rockDown, runColony, orderImport as orderImportHere, sell as sellHere, sendCargo as cargoHere, tidy, truckOf, unload as unloadHere } from './colony-rules.js';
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
// The terraforming meter for all of Mars, as the Worker last said it.
let terra = 0;
const TERRA_KEY = 'world-drive.colony-test-terra';
const impacts = new Map();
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
export function zoneCells( player, cells ) {

	return act( player, '/api/colony/build', { kind: 'zones', cells }, colony => paintZones( colony, cells, nowMs() ) );

}

export function build( player, kind, x, y ) {

	return act( player, '/api/colony/build', { kind, x, y }, colony => buildHere( colony, kind, x, y, nowMs() ) );

}

// Takes the building at ( x, y ) to its next Mk: { ok, mk, reason }.
export function upgrade( player, x, y ) {

	return act( player, '/api/colony/upgrade', { x, y }, colony => upgradeHere( colony, x, y, nowMs() ) );

}

// Takes down the building at ( x, y ): { ok, back, reason }.
export function remove( player, x, y ) {

	return act( player, '/api/colony/remove', { x, y }, colony => removeHere( colony, x, y, nowMs() ) );

}

// Sells n of `res` (steel, water or ore) to Earth for Mars dollars: { ok, got, sold, reason }.
// Earth's aid to a stuck colony (colony-rules.js's aid).
export function askAid( player ) {

	return act( player, '/api/colony/aid', {}, colony => aidHere( colony, nowMs() ) );

}

export function orderImport( player, item, qty ) {

	return act( player, '/api/colony/import', { item, qty }, colony => orderImportHere( colony, item, qty, nowMs() ) );

}

export function sell( player, res, n ) {

	return act( player, '/api/colony/sell', { res, n }, colony => sellHere( colony, res, n, nowMs() ) );

}

// Fills Earth's order `order` (its id): { ok, got, order, reason }.
export function fill( player, order ) {

	return act( player, '/api/colony/order', { order }, colony => fillHere( colony, order, nowMs() ) );

}

// Researches tech `tech`: { ok, tech, reason }.
export function research( player, tech ) {

	return act( player, '/api/colony/research', { tech }, colony => researchHere( colony, tech, nowMs() ) );

}

// Buys the next ring of land: { ok, land, reason }.
export function buyLand( player ) {

	return act( player, '/api/colony/land', {}, colony => landHere( colony, nowMs() ) );

}

// Sets up outpost `outpost`, or its next Mk: { ok, mk, reason }.
export function growOutpost( player, outpost ) {

	return act( player, '/api/colony/outpost', { outpost }, colony => outpostHere( colony, outpost, nowMs() ) );

}

// Sends a cargo run home from outpost `outpost`: { ok, load, due, reason }.
export function sendCargo( player, outpost ) {

	return act( player, '/api/colony/cargo', { outpost }, colony => cargoHere( colony, outpost, nowMs() ) );

}

// Launches n rare metals to Earth for coins: { ok, coins, sent, today, reason }.
export function exportMetals( player, n ) {

	return act( player, '/api/colony/export', { n }, colony => exportHere( colony, n, nowMs() ) );

}

// Gives the colony's terraforming gas to the meter: { ok, given, reason }.
export async function terraform( player ) {

	const result = await act( player, '/api/colony/terraform', {}, colony => releaseHere( colony, nowMs() ) );
	return updateMeter( result );

}

function updateMeter( result ) {

	if ( result.ok && result.given && testing() ) {

		terra = testTerra() + result.given;
		localStorage.setItem( TERRA_KEY, String( terra ) );
		changed();

	}

	return result;

}

// The terraforming meter's total.
export const terraNow = () => testing() ? testTerra() : terra;

function testTerra() {

	return Number( localStorage.getItem( TERRA_KEY ) ) || 0;

}

// How much ore the truck holds (more with the research).
export const truckNow = () => truckOf( state?.colony ?? ( testing() ? testKept() : null ) );

// Unloads the haul at the HQ: { ok, took, ore, reason }. What's taken comes off the truck.
export function discover( player, biome ) {

	return act( player, '/api/colony/discover', { biome }, colony => discoverHere( colony, biome, nowMs() ) );

}

// Notes a deposit found by driving out to it (the page sees the car near it).
export function scoutDeposit( player, deposit ) {

	return act( player, '/api/colony/scout', { deposit }, colony => scoutHere( colony, deposit, nowMs() ) );

}

// A far place found: driven out to (the page sees the car at its flag), or a survey team `paid` for.
export function exploreDistrict( player, district, paid = false ) {

	return act( player, '/api/colony/explore', { district, paid }, colony => exploreHere( colony, district, nowMs(), paid ) );

}

// The building site at ( x, y ) finished, the truck there.
export function supplySite( player, x, y ) {

	return act( player, '/api/colony/supply', { x, y }, colony => supplyHere( colony, x, y, nowMs() ) );

}

// The event now open done, the truck there.
export function claimEvent( player, event ) {

	return act( player, '/api/colony/event', { event }, colony => eventHere( colony, event, nowMs() ) );

}

// A colony from before the plan moved onto its plots; or a new colony in its place.
export function replanColony( player ) {

	return act( player, '/api/colony/replan', {}, colony => replanHere( colony, nowMs() ) );

}
export function restartColony( player ) {

	return act( player, '/api/colony/restart', { sure: true }, colony => restartHere( colony, nowMs() ) );

}

// Claims the guide's goal now showing, once done.
export function claimGoal( player, goal ) {

	return act( player, '/api/colony/goal', { goal }, colony => goalHere( colony, goal, nowMs() ) );

}

// Unloads the haul: { ok, took, ore, credited, reason }. One at a time: asked again before the
// answer (the button twice, Enter held), the Worker would say those rocks had grown back, and what
// it had left on the truck would go with them.
let unloading = false;
export async function unload( player ) {

	if ( ! haul.length || unloading ) return { ok: false, reason: 'empty' };
	unloading = true;
	try {

		return await unloadHaul( player );

	} finally {

		unloading = false;

	}

}

async function unloadHaul( player ) {

	const rocks = [ ...haul ];
	const smashedAt = rocks.map( id => impacts.get( id ) );
	const result = await act( player, '/api/colony/unload', { rocks, smashedAt }, colony => unloadHere( colony, rocks, nowMs(), smashedAt ) );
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

		const { colony: _, now: __, terra: ___, ...rest } = answer.body;
		return { ok: true, ...rest };

	}

	if ( ! answer.status ) return { ok: false, reason: 'offline' };
	return { ok: false, reason: answer.body?.reason ?? ( answer.status === 429 ? 'slow' : 'error' ) };

}

function take( body ) {

	const colony = readColony( body.colony );
	if ( ! colony ) return;
	if ( Number.isFinite( body.terra ) ) terra = body.terra;
	state = { colony, now: Number( body.now ) || Date.now(), at: Date.now() };
	changed();

}

// The truck: the rocks on it (in the order smashed), and its load of ore.
export const haulNow = () => [ ...haul ];
export const loadNow = () => loadOf( haul );

// A rock smashed: onto the truck if it fits (true), else false.
export function smashed( id ) {

	if ( haul.includes( id ) || ! fits( haul, id, truckNow() ) ) return false;
	impacts.set( id, nowMs() );
	setHaul( [ ...haul, id ] );
	return true;

}

// Whether a rock's down: hauled home (and not grown back yet), or on the truck now.
export function rockGone( id ) {

	if ( rockOf( id )?.dig ) return haul.includes( id );
	if ( impacts.has( id ) && nowMs() - impacts.get( id ) < REGROW ) return true;
	const colony = state?.colony ?? ( testing() ? testKept() : null );
	return !! colony && rockDown( colony, id, nowMs() );

}

function setHaul( ids ) {

	for ( const id of haul ) if ( ! ids.includes( id ) ) impacts.delete( id );
	haul = ids;
	try {

		localStorage.setItem( HAUL_KEY, JSON.stringify( ids.map( id => ( { id, at: impacts.get( id ) } ) ) ) );

	} catch {}

	changed();

}

function readHaul() {

	try {

		const ids = JSON.parse( localStorage.getItem( HAUL_KEY ) );
		if ( ! Array.isArray( ids ) ) return [];
		for ( const entry of ids ) {

			const id = typeof entry === 'string' ? entry : entry?.id;
			if ( typeof id === 'string' ) impacts.set( id, Number.isFinite( entry.at ) ? entry.at : Date.now() );

		}

		return [ ...impacts.keys() ];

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

export async function meetMartian( player, visitor, slot ) {

	return updateMeter( await act( player, '/api/colony/martian', { visitor, slot }, colony => giveMartian( colony, visitor, slot, nowMs() ) ) );

}
