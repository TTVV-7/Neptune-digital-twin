// Your Mars colony (docs/world-drive.md, "Your Mars colony"; the rules are
// src/drive-app/colony-rules.js, which the page shares): kept here, one row an account (migration
// 0035), run on to the moment it's asked by this Worker's clock, and every build, take-down and
// unload done here by the same rules. The page only asks.
//
// POST /api/colony { id, secret }: the colony now ({ now, colony }), made the first time.
// POST /api/colony/build { id, secret, kind, x, y }: a building placed. 409 { reason: 'grid' | 'hq'
// | 'taken' | 'ice' | 'cost' | 'kind' | 'busy' }.
// POST /api/colony/remove { id, secret, x, y }: one taken down, half its cost back ({ back }).
// POST /api/colony/unload { id, secret, rocks: [ rock ids, in the order smashed ] }: a haul of ore
// unloaded at the HQ ({ took, ore }). 409 { reason: 'bad' | 'fast' | 'full' | 'empty' | 'busy' }.
// POST /api/colony/sell { id, secret, res: 'steel' | 'water' | 'ore', n }: n of it sold to Earth for
// Mars dollars ({ got, sold }). 409 { reason: 'kind' | 'short' | 'busy' }.
// POST /api/colony/order { id, secret, order }: one of Earth's orders filled ({ got, order }). 409
// { reason: 'level' | 'gone' | 'done' | 'short' | 'busy' }.
// POST /api/colony/upgrade { id, secret, x, y }: the building there taken to its next Mk. 409
// { reason: 'none' | 'top' | 'level' | 'cost' | 'busy' }.
// Chapter 3 to 5:
// POST /api/colony/research { id, secret, tech }: a tech researched. 409 { reason: 'kind' | 'done' |
// 'level' | 'needs' | 'cost' | 'busy' }.
// POST /api/colony/land { id, secret }: the next ring of land bought. 409 { reason: 'all' | 'level' |
// 'cost' | 'busy' }.
// POST /api/colony/outpost { id, secret, outpost }: an outpost set up or taken to its next Mk. 409
// { reason: 'kind' | 'top' | 'level' | 'cost' | 'busy' }.
// POST /api/colony/cargo { id, secret, outpost }: a cargo run sent home from it ({ load, due }). 409
// { reason: 'none' | 'away' | 'fuel' | 'empty' | 'busy' }.
// POST /api/colony/export { id, secret, n }: n rare metals launched to Earth for coins ({ coins, sent },
// EXPORT_DAY coins a day an account at most, table colony_exports, which coins.js counts as earned).
// 409 { reason: 'port' | 'kind' | 'short' | 'fuel' | 'cap' | 'busy' }.
// POST /api/colony/terraform { id, secret }: the colony's terraforming gas given to the meter for all
// of Mars (table mars_terraform; { given }). 409 { reason: 'none' | 'busy' }.
// POST /api/colony/aid { id, secret }: Earth's aid to a stuck colony ({ sent }, AID once every
// AID_EVERY). 409 { reason: 'fine' | 'soon' | 'busy' }.
// POST /api/colony/explore { id, secret, district, paid }: a far place found by driving to it
// ({ reward }), or by a survey team paid for. 409 { reason: 'bad' | 'done' | 'level' | 'cost' | 'busy' }.
// POST /api/colony/supply { id, secret, x, y }: the building site there finished, the truck at it
// ({ pay, kind }). 409 { reason: 'none' | 'busy' }.
// POST /api/colony/event { id, secret, event }: the event now open done, driven to ({ pay }). 409
// { reason: 'gone' | 'busy' }.
// Each answers the colony after it, and the terraforming meter's total (`terra`).

import { HttpError, isObject, json, readJson } from '../http.js';
import { claimGoal, scout, explore, supply, claimEvent, replan, restart, giveMartian, EXPORT_DAY, paintZones, discover, aid, build, upgrade, buyLand, exportMetals, fill, growOutpost, newColony, outpostOf, readColony, release, remove, research, rockOf, orderImport, sell, sendCargo, techOf, tidy, unload } from '../../src/drive-app/colony-rules.js';
import { MINE } from './coins.js';
import { authenticate, credentials, database } from './players.js';

export async function postColony( { request, env, now } ) {

	const { db, owner } = await asker( request, env );
	const { colony } = await load( db, owner, now, true );
	return json( { now, colony: tidy( colony, now ), terra: await terraOf( db ) } );

}

export async function upgradeColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	return act( db, owner, now, colony => upgrade( colony, body.x, body.y, now ) );

}

export async function researchColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( typeof body.tech !== 'string' || ! techOf( body.tech ) ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => research( colony, body.tech, now ) );

}

export async function landColony( { request, env, now } ) {

	const { db, owner } = await asker( request, env );
	return act( db, owner, now, colony => buyLand( colony, now ) );

}

export async function outpostColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( typeof body.outpost !== 'string' || ( ! outpostOf( body.outpost ) && ! rockOf( body.outpost )?.dig ) ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => growOutpost( colony, body.outpost, now ) );

}

export async function cargoColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( typeof body.outpost !== 'string' || ! outpostOf( body.outpost ) ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => sendCargo( colony, body.outpost, now ) );

}

// What today's launches have paid the asker's account, and so what's left of EXPORT_DAY; the launch
// done to the colony (rev checked) and then its coins written, so a launch that lost a race pays nothing.
export async function exportColony( { request, env, now } ) {

	const { db, owner, body, player } = await asker( request, env );
	if ( ! Number.isInteger( body.n ) ) throw new HttpError( 400, 'Bad request' );
	const day = new Date( now ).toISOString().slice( 0, 10 );
	const today = await db.prepare( `SELECT COALESCE( SUM( e.coins ), 0 ) AS coins FROM colony_exports e, players p WHERE p.id = ?1 AND e.day = ?2 AND e.player_id IN ${ MINE( 'p' ) }` ).bind( player.id, day ).first();
	const left = Math.max( 0, EXPORT_DAY - ( today?.coins ?? 0 ) );
	return act( db, owner, now, colony => exportMetals( colony, body.n, now, left ), async done => {

		await db.prepare( 'INSERT INTO colony_exports ( player_id, at, day, metals, coins ) VALUES ( ?1, ?2, ?3, ?4, ?5 )' ).bind( player.id, now, day, done.sent, done.coins ).run();
		return { today: ( today?.coins ?? 0 ) + done.coins };

	} );

}

export async function terraformColony( { request, env, now } ) {

	const { db, owner } = await asker( request, env );
	return act( db, owner, now, colony => release( colony, now ), async done => {

		await db.prepare( 'UPDATE mars_terraform SET total = total + ?1, updated_at = ?2 WHERE id = 1' ).bind( done.given, now ).run();
		return {};

	} );

}

// The terraforming meter's total (0 before migration 0036's row).
async function terraOf( db ) {

	try {

		return ( await db.prepare( 'SELECT total FROM mars_terraform WHERE id = 1' ).first() )?.total ?? 0;

	} catch {

		return 0;

	}

}

export async function buildColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env, 4096 );
	if ( body.kind === 'zones' ) return act( db, owner, now, colony => paintZones( colony, body.cells, now ) );
	if ( typeof body.kind !== 'string' ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => build( colony, body.kind, body.x, body.y, now ) );

}

export async function removeColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	return act( db, owner, now, colony => remove( colony, body.x, body.y, now ) );

}

export async function discoverColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	return act( db, owner, now, colony => discover( colony, body.biome, now ) );

}

// POST /api/colony/scout { id, secret, deposit }: a deposit out in the dark found by driving to it
// ({ reward }). 409 { reason: 'bad' | 'done' | 'busy' }.
export async function scoutColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( typeof body.deposit !== 'string' ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => scout( colony, body.deposit, now ) );

}

// POST /api/colony/goal { id, secret, goal }: the guide's goal claimed once done ({ pay }). 409
// { reason: 'bad' | 'order' | 'done' | 'not' | 'busy' }.
export async function exploreColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( typeof body.district !== 'string' ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => explore( colony, body.district, now, body.paid === true ) );

}

export async function supplyColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( ! Number.isInteger( body.x ) || ! Number.isInteger( body.y ) ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => supply( colony, body.x, body.y, now ) );

}

export async function eventColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( ! Number.isInteger( body.event ) ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => claimEvent( colony, body.event, now ) );

}

// POST /api/colony/replan { id, secret }: a colony from before the plan moved onto its plots
// ({ moved, sold }). 409 { reason: 'none' | 'busy' }. POST /api/colony/restart { id, secret, sure: true }:
// a new colony in its place.
export async function replanColony( { request, env, now } ) {

	const { db, owner } = await asker( request, env );
	return act( db, owner, now, colony => replan( colony, now ) );

}

export async function restartColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( body.sure !== true ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => restart( colony, now ) );

}

export async function goalColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( typeof body.goal !== 'string' ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => claimGoal( colony, body.goal, now ) );

}

export async function unloadColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	const rocks = body.rocks;
	if ( ! Array.isArray( rocks ) || rocks.length > 40 || rocks.some( id => typeof id !== 'string' || ! rockOf( id ) ) ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => unload( colony, rocks, now, Array.isArray( body.smashedAt ) ? body.smashedAt : [] ) );

}

export async function fillColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( typeof body.order !== 'string' || body.order.length > 24 ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => fill( colony, body.order, now ) );

}

export async function aidColony( { request, env, now } ) {

	const { db, owner } = await asker( request, env );
	return act( db, owner, now, colony => aid( colony, now ) );

}

export async function importColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( typeof body.item !== 'string' || ! Number.isInteger( body.qty ) ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => orderImport( colony, body.item, body.qty, now ) );

}

export async function sellColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	if ( typeof body.res !== 'string' || ! Number.isInteger( body.n ) ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => sell( colony, body.res, body.n, now ) );

}

async function act( db, owner, now, change, after = null ) {

	const { colony, rev } = await load( db, owner, now, true );
	const done = change( colony );
	if ( ! done.ok ) refuse( done.reason, done.colony, now );
	if ( ! await save( db, owner, done.colony, rev, now ) ) refuse( 'busy', ( await load( db, owner, now ) ).colony, now );
	const more = after ? await after( done ) : {};
	const { colony: _, ok, ...got } = done;
	return json( { now, colony: tidy( done.colony, now ), ...got, ...more, terra: await terraOf( db ) } );

}

// The colony of `owner` and its rev; a new one made (and kept, with `make`) the first time.
async function load( db, owner, now, make = false ) {

	const row = await db.prepare( 'SELECT state, rev FROM colonies WHERE owner = ?1' ).bind( owner ).first();
	let colony = null;
	if ( row ) {

		try {

			colony = readColony( JSON.parse( row.state ) );

		} catch {

			colony = null;

		}

	}

	// Stable across devices and old saves.
	const seed = Array.from( owner ).reduce( ( h, c ) => Math.imul( h ^ c.charCodeAt( 0 ), 16777619 ) >>> 0, 2166136261 );
	if ( colony ) colony.seed = seed;
	if ( colony ) return { colony, rev: row.rev };
	colony = newColony( now );
	colony.seed = seed;
	if ( make && ! row ) await db.prepare( 'INSERT INTO colonies ( owner, state, rev, updated_at ) VALUES ( ?1, ?2, 0, ?3 ) ON CONFLICT ( owner ) DO NOTHING' ).bind( owner, JSON.stringify( tidy( colony, now ) ), now ).run();
	return { colony, rev: row?.rev ?? 0 };

}

// Written only if nobody saved it since it was read.
async function save( db, owner, colony, rev, now ) {

	const result = await db.prepare( 'UPDATE colonies SET state = ?2, rev = rev + 1, updated_at = ?3 WHERE owner = ?1 AND rev = ?4' )
		.bind( owner, JSON.stringify( tidy( colony, now ) ), now, rev ).run();
	return result.meta?.changes === 1;

}

async function asker( request, env, limit = 2048 ) {

	const db = database( env );
	const body = await readJson( request, limit );
	if ( ! isObject( body ) ) throw new HttpError( 400, 'Bad request' );
	const { id, secret } = credentials( body );
	if ( env.COLONY_ASKS && ! ( await env.COLONY_ASKS.limit( { key: `colony:${ id }` } ) ).success ) {

		throw new HttpError( 429, 'Too many asks. Try again in a minute', { retryAfter: 60 }, { 'Retry-After': '60' } );

	}

	const player = await authenticate( db, id, secret );
	return { db, body, player, owner: player.account_id ? `a:${ player.account_id }` : `p:${ player.id }` };

}

function refuse( reason, colony, now ) {

	throw new HttpError( 409, 'Not done', { reason, now, colony: tidy( colony, now ) } );

}

export async function martianColony( { request, env, now } ) {

	const { db, owner, body } = await asker( request, env );
	const { visitor, slot } = body;
	if ( ! Number.isInteger( visitor ) || visitor < 0 || visitor > 7 || ! Number.isSafeInteger( slot ) ) throw new HttpError( 400, 'Bad request' );
	return act( db, owner, now, colony => giveMartian( colony, visitor, slot, now ), async done => {

		if ( done.given ) await db.prepare( 'UPDATE mars_terraform SET total = total + ?1, updated_at = ?2 WHERE id = 1' ).bind( done.given, now ).run();
		return {};

	} );

}
