// npm run test:drive-colony: World Drive's Mars colony (src/drive-app/colony-rules.js,
// worker/drive/colony.js; docs/world-drive.md "Your Mars colony"): the grid and its ice, the
// quarry's rocks, building (costs, cells, ice), power and storms, the chains run on the clock
// (water, ore, steel, stores filling and smelters standing), taking down, hauls (what fits, regrowing,
// no faster than a car), and the Worker's /api/colony over node's SQLite with its own migrations.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, test } from 'node:test';
import * as R from '../src/drive-app/colony-rules.js';
import { stormAt } from '../src/drive-app/mars-weather-rules.js';
import { buildColony, fillColony, postColony, removeColony, sellColony, unloadColony } from '../worker/drive/colony.js';

const T0 = Date.UTC( 2026, 11, 17, 12 );
const H = R.HOUR;
// A time with no storm at the colony, and one in a storm's thick (searched hour by hour).
const calm = ( () => {

	for ( let t = T0; t < T0 + 400 * H; t += H ) if ( stormAt( R.COLONY.lat, R.COLONY.lon, t ) === 0 && stormAt( R.COLONY.lat, R.COLONY.lon, t + 30 * H ) === 0 ) return t;
	return T0;

} )();

describe( 'the colony\'s layout', () => {

	test( 'the grid is square round the lander, its ice off the lander, the spots off the grid', () => {

		assert.equal( R.GRID.size, 10 );
		for ( const [ x, y ] of R.ICE ) assert.ok( ! R.onHQ( x, y ) && x >= 0 && y >= 0 && x < R.GRID.size && y < R.GRID.size );
		const { east, north } = R.cellMiddle( 0, 0 );
		assert.deepEqual( R.cellAt( east, north ), { x: 0, y: 0 } );
		assert.equal( R.cellAt( 80, 0 ), null );
		assert.ok( R.metresFromHQ( R.COLONY_SPOT ) > R.GRID.size * R.GRID.cell / 2 );
		const spot = R.offsetOf( R.COLONY_SPOT );
		assert.ok( Math.abs( spot.north + 85 ) < 0.01 && Math.abs( spot.east ) < 0.01 );

	} );

	test( 'the quarry has its rocks, spread apart, each worth some ore, all far from the grid', () => {

		assert.equal( R.ROCKS.length, R.QUARRY.rocks );
		for ( const rock of R.ROCKS ) {

			assert.ok( rock.ore >= 7 && rock.ore <= 18, `${ rock.id } ${ rock.ore }` );
			assert.ok( Math.hypot( rock.east - R.QUARRY.east, rock.north - R.QUARRY.north ) <= R.QUARRY.radius + 1 );
			assert.ok( Math.hypot( rock.east, rock.north ) > 400 );
			for ( const other of R.ROCKS ) if ( other !== rock ) assert.ok( Math.hypot( rock.east - other.east, rock.north - other.north ) >= 9 );

		}

		const quarry = R.offsetOf( R.QUARRY_SPOT );
		assert.ok( Math.abs( Math.hypot( quarry.east - R.QUARRY.east, quarry.north - R.QUARRY.north ) - 160 ) < 1 );

	} );

} );

describe( 'building', () => {

	test( 'a new colony has steel for its first few buildings and a working lander', () => {

		const c = R.newColony( calm );
		assert.deepEqual( c.stock, R.START );
		assert.equal( R.powerOf( c, calm ).made, R.HQ.power );
		assert.equal( R.levelOf( c ).n, 1 );

	} );

	test( 'costs are paid, cells checked, drills only on the ice', () => {

		let c = R.newColony( calm );
		let r = R.build( c, 'solar', 0, 0, calm );
		assert.ok( r.ok );
		c = r.colony;
		assert.equal( c.stock.steel, 90 );
		assert.equal( c.stock.cash, 250 );
		assert.equal( c.spent, 20 );
		assert.equal( R.build( c, 'solar', 0, 0, calm ).reason, 'taken' );
		assert.equal( R.build( c, 'solar', 4, 4, calm ).reason, 'hq' );
		assert.equal( R.build( c, 'solar', 10, 0, calm ).reason, 'grid' );
		assert.equal( R.build( c, 'drill', 3, 3, calm ).reason, 'ice' );
		assert.equal( R.build( c, 'castle', 3, 3, calm ).reason, 'kind' );
		r = R.build( c, 'drill', 1, 7, calm );
		assert.ok( r.ok );
		c = r.colony;
		assert.equal( R.build( c, 'reactor', 3, 3, calm ).reason, 'cost' );
		assert.ok( R.build( c, 'smelter', 3, 3, calm ).ok );

	} );

	test( 'taking one down gives half back', () => {

		const c = R.build( R.newColony( calm ), 'smelter', 3, 3, calm ).colony;
		const r = R.remove( c, 3, 3, calm );
		assert.ok( r.ok );
		assert.equal( r.colony.stock.steel, 75 + 12 );
		assert.equal( r.colony.stock.cash, 180 + 60 );
		assert.equal( r.colony.places.length, 0 );
		assert.equal( R.remove( r.colony, 3, 3, calm ).reason, 'none' );

	} );

} );

describe( 'the colony at work', () => {

	const starter = () => {

		let c = R.newColony( calm );
		for ( const [ k, x, y ] of [ [ 'solar', 0, 0 ], [ 'drill', 1, 7 ], [ 'smelter', 3, 3 ] ] ) c = R.build( c, k, x, y, calm ).colony;
		return c;

	};

	test( 'power: the lander and solar run a drill and a smelter; short, everything slows together', () => {

		const c = starter();
		const p = R.powerOf( c, calm );
		assert.equal( p.made, 10 );
		assert.equal( p.used, 8 );
		assert.equal( p.share, 1 );
		const more = R.build( { ...c, stock: { ...c.stock, steel: 100, cash: 500 } }, 'digger', 2, 2, calm ).colony;
		assert.ok( R.powerOf( more, calm ).share < 1 );

	} );

	test( 'a dust storm cuts solar, never the reactor', () => {

		let storm = null;
		for ( let t = T0; t < T0 + 2000 * H && ! storm; t += H ) if ( stormAt( R.COLONY.lat, R.COLONY.lon, t ) > 0.9 ) storm = t;
		assert.ok( storm, 'a storm within a few months' );
		let c = R.newColony( storm );
		c = { ...c, stock: { cash: 1000, steel: 500, water: 100, ore: 0 } };
		c = R.build( c, 'solar', 0, 0, storm ).colony;
		c = R.build( c, 'reactor', 1, 0, storm ).colony;
		const p = R.powerOf( c, storm );
		assert.ok( p.solar < 6 * 0.3, `solar ${ p.solar }` );
		assert.ok( p.made >= R.HQ.power + 25 );

	} );

	test( 'water flows, the smelter stands without ore, and turns ore into steel', () => {

		const c = starter();
		let later = R.runColony( c, calm + H );
		assert.ok( Math.abs( later.stock.water - 20 ) < 0.01 );
		assert.equal( R.ratesOf( later, calm + H ).why, 'ore' );
		const fed = { ...later, stock: { ...later.stock, ore: 60 } };
		later = R.runColony( fed, calm + 2 * H );
		// An hour: 60 ore and 15 water into 30 steel, the drill making 20 water meanwhile.
		assert.ok( later.stock.ore < 1, `ore ${ later.stock.ore }` );
		assert.ok( Math.abs( later.stock.steel - ( fed.stock.steel + 30 ) ) < 0.5, `steel ${ later.stock.steel }` );
		assert.ok( Math.abs( later.stock.water - ( 20 + 20 - 15 ) ) < 0.5, `water ${ later.stock.water }` );

	} );

	test( 'stores fill and stop; a week away is no more than RUN_MOST hours', () => {

		const c = starter();
		const week = R.runColony( c, calm + 7 * 24 * H );
		assert.equal( week.stock.water, R.storeOf( c ) );
		assert.equal( week.at, calm + 7 * 24 * H );
		const depot = R.build( { ...c, stock: { ...c.stock, steel: 100 } }, 'depot', 0, 1, calm ).colony;
		assert.equal( R.storeOf( depot ), R.HQ.store + 150 );

	} );

	test( 'a saved colony reads back the same', () => {

		const c = R.runColony( starter(), calm + 3 * H );
		const back = R.readColony( JSON.parse( JSON.stringify( R.tidy( c, calm + 3 * H ) ) ) );
		assert.deepEqual( back.places, c.places );
		assert.ok( Math.abs( back.stock.water - c.stock.water ) < 0.01 );
		assert.equal( R.readColony( { nope: 1 } ), null );
		assert.equal( back.stock.cash, c.stock.cash );
		// One saved before Mars dollars gets START's.
		assert.equal( R.readColony( { at: calm, stock: { steel: 5, ore: 0, water: 0 }, places: [] } ).stock.cash, R.START.cash );

	} );

	test( 'selling to Earth: dollars for steel, water or ore, never more than the store has', () => {

		const c = R.runColony( starter(), calm + 2 * H );
		const steel = Math.floor( c.stock.steel );
		let r = R.sell( c, 'steel', steel, calm + 2 * H );
		assert.ok( r.ok );
		assert.equal( r.got, steel * R.PRICES.steel );
		assert.ok( Math.abs( r.colony.stock.cash - ( c.stock.cash + r.got ) ) < 1e-9 );
		assert.ok( r.colony.stock.steel < 1 );
		assert.equal( R.sell( c, 'steel', steel + 1, calm + 2 * H ).reason, 'short' );
		assert.equal( R.sell( c, 'cash', 1, calm ).reason, 'kind' );
		assert.equal( R.sell( c, 'steel', 0, calm ).reason, 'kind' );
		assert.equal( R.sell( c, 'steel', 1.5, calm ).reason, 'kind' );
		// Smelting is worth it: a smelter's steel sells for more than the ore and water it eats.
		const { takes, makes } = R.kindOf( 'smelter' );
		assert.ok( makes.steel * R.PRICES.steel > takes.ore * R.PRICES.ore + takes.water * R.PRICES.water );
		// Every building costs some dollars; a new colony can afford the first three.
		assert.ok( R.KINDS.every( kind => kind.cost.cash > 0 ) );
		r = { colony: R.newColony( calm ) };
		for ( const [ k, x, y ] of [ [ 'solar', 0, 0 ], [ 'drill', 1, 7 ], [ 'smelter', 3, 3 ] ] ) {

			r = R.build( r.colony, k, x, y, calm );
			assert.ok( r.ok, k );

		}

		assert.equal( R.costText( R.kindOf( 'reactor' ).cost ), '$300 🔩90 💧30' );

	} );

} );

describe( 'chapter 2: colonists, oxygen, food, orders', () => {

	// A level 2 colony with power to spare, rich enough to build anything.
	const outpost = () => {

		let c = R.newColony( calm );
		c = { ...c, spent: 300, stock: { ...c.stock, cash: 5000, steel: 500, water: 100 } };
		for ( const [ k, x, y ] of [ [ 'reactor', 0, 0 ], [ 'drill', 1, 7 ], [ 'drill', 2, 7 ], [ 'depot', 0, 1 ] ] ) {

			const r = R.build( c, k, x, y, calm );
			assert.ok( r.ok, `${ k } ${ r.reason }` );
			c = r.colony;

		}

		return c;

	};

	test( 'the chapter 2 buildings wait for level 2', () => {

		const c = R.newColony( calm );
		assert.equal( R.build( { ...c, stock: { ...c.stock, cash: 900, steel: 200 } }, 'habitat', 0, 0, calm ).reason, 'level' );
		assert.ok( R.build( outpost(), 'habitat', 3, 3, calm ).ok );

	} );

	test( 'ships bring colonists to free homes; they pay, breathe and eat; short of air they leave', () => {

		let c = R.build( outpost(), 'habitat', 3, 3, calm ).colony;
		assert.equal( c.people, 0 );
		const ship = R.nextShip( calm );
		c = R.runColony( c, ship + 1000 );
		assert.equal( c.people, R.ARRIVE );
		assert.ok( c.stock.oxygen > 0 && c.stock.food > 0 );
		const cash = c.stock.cash;
		const later = R.runColony( c, ship + H );
		assert.ok( Math.abs( later.stock.cash - cash - R.ARRIVE * R.TAX ) < 0.5, `cash ${ later.stock.cash - cash }` );
		// Two ships fill the habitat's 6 homes, and no more come.
		const full = R.runColony( c, ship + 2 * R.SHIP_EVERY + 1000 );
		assert.ok( full.people <= 6 );
		// With no oxygen plant or greenhouse, their kits run out and they go.
		const gone = R.runColony( full, ship + 15 * H );
		assert.ok( gone.people < full.people, `people ${ gone.people }` );
		assert.equal( gone.stock.oxygen, 0 );

	} );

	test( 'oxygen plants and greenhouses need crew and water, and keep colonists', () => {

		let c = outpost();
		for ( const [ k, x, y ] of [ [ 'habitat', 3, 3 ], [ 'electrolyser', 3, 2 ], [ 'greenhouse', 2, 2 ] ] ) c = R.build( c, k, x, y, calm ).colony;
		// No crew yet: nothing made.
		assert.equal( R.crewShare( c ), 0 );
		assert.ok( R.ratesOf( c, calm ).oxygen <= 0 );
		const ship = R.nextShip( calm );
		c = R.runColony( c, ship + 1000 );
		assert.equal( R.crewShare( c ), R.ARRIVE / 4 );
		const rates = R.ratesOf( c, ship + 1000 );
		assert.ok( rates.oxygen > 0, `oxygen ${ rates.oxygen }` );
		assert.ok( rates.food > 0, `food ${ rates.food }` );
		// A day on, they're all still there (and more came).
		const day = R.runColony( c, ship + 24 * H );
		assert.equal( Math.round( day.people ), 6 );

	} );

	test( 'Earth\'s orders: the same for everyone, paid above the market, once each', () => {

		// (A colonist pays more than the air and food they use would sell for.)
		assert.ok( R.TAX > R.BREATHE * R.PRICES.oxygen + R.EAT * R.PRICES.food );
		const orders = R.ordersAt( calm, 2 );
		assert.equal( orders.length, R.ORDERS );
		assert.deepEqual( R.ordersAt( calm + 1000, 2 ), orders );
		for ( const order of orders ) assert.ok( order.pay > order.n * R.PRICES[ order.res ] );
		let c = outpost();
		c = { ...c, stock: { ...c.stock, steel: 400, water: 400, ore: 400, oxygen: 400, food: 400 } };
		const cash = c.stock.cash;
		const r = R.fill( c, orders[ 0 ].id, calm );
		assert.ok( r.ok, r.reason );
		assert.equal( r.colony.stock.cash, cash + orders[ 0 ].pay );
		assert.equal( R.fill( r.colony, orders[ 0 ].id, calm ).reason, 'done' );
		assert.equal( R.fill( r.colony, orders[ 0 ].id, calm + R.ORDER_EVERY ).reason, 'gone' );
		assert.equal( R.fill( R.newColony( calm ), orders[ 0 ].id, calm ).reason, 'level' );
		assert.equal( R.fill( { ...outpost(), stock: { ...c.stock, [ orders[ 1 ].res ]: 0 } }, orders[ 1 ].id, calm ).reason, 'short' );
		const back = R.readColony( JSON.parse( JSON.stringify( R.tidy( r.colony, calm ) ) ) );
		assert.deepEqual( back.filled, [ orders[ 0 ].id ] );
		assert.equal( back.orders, 1 );

	} );

} );

describe( 'hauls', () => {

	const near = [ ...R.ROCKS ].sort( ( a, b ) => Math.hypot( a.east, a.north ) - Math.hypot( b.east, b.north ) );
	const haul = () => {

		const ids = [];
		for ( const rock of near ) if ( R.fits( ids, rock.id ) ) ids.push( rock.id );
		return ids;

	};

	test( 'a truck holds TRUCK ore at most', () => {

		const ids = haul();
		assert.ok( R.loadOf( ids ) <= R.TRUCK && R.loadOf( ids ) > R.TRUCK - 18 );

	} );

	test( 'unloaded: the ore stored, the rocks down till they grow back; never faster than a car', () => {

		const c = R.newColony( calm );
		const ids = haul();
		const back = calm + R.haulMs( ids );
		assert.equal( R.unload( c, ids, back - 1000 ).reason, 'fast' );
		const r = R.unload( c, ids, back + 1 );
		assert.ok( r.ok );
		assert.equal( r.ore, R.loadOf( ids ) );
		assert.equal( r.colony.stock.ore, R.loadOf( ids ) );
		assert.ok( R.rockDown( r.colony, ids[ 0 ], back + 1000 ) );
		assert.equal( R.unload( r.colony, [ ids[ 0 ] ], back + 600000 ).reason, 'bad' );
		assert.ok( ! R.rockDown( r.colony, ids[ 0 ], back + R.REGROW + 1 ) );

	} );

	test( 'no twice, no unknown rocks, no more than a truck; what the store can\'t take stays on the truck', () => {

		const c = R.newColony( calm );
		assert.equal( R.unload( c, [ 'r1', 'r1' ], calm + H ).reason, 'bad' );
		assert.equal( R.unload( c, [ 'r999' ], calm + H ).reason, 'bad' );
		assert.equal( R.unload( c, R.ROCKS.slice( 0, 8 ).map( rock => rock.id ), calm + H ).reason, 'bad' );
		assert.equal( R.unload( c, [], calm + H ).reason, 'empty' );
		const full = { ...c, stock: { ...c.stock, ore: R.HQ.store - 10 } };
		const ids = haul();
		const r = R.unload( full, ids, calm + H );
		assert.ok( r.ok );
		assert.ok( r.took.length < ids.length && r.colony.stock.ore <= R.HQ.store );
		assert.equal( R.unload( { ...c, stock: { ...c.stock, ore: R.HQ.store } }, ids, calm + H ).reason, 'full' );

	} );

} );

// --- the Worker, over SQLite ---

function d1() {

	const db = new DatabaseSync( ':memory:' );
	const migrations = new URL( '../worker/drive/migrations/', import.meta.url );
	for ( const file of readdirSync( migrations ).sort() ) db.exec( readFileSync( new URL( file, migrations ), 'utf8' ) );
	const statement = ( sql, values = [] ) => ( {
		bind: ( ...bound ) => statement( sql, bound ),
		first: async () => db.prepare( sql ).get( ...values ) ?? null,
		all: async () => ( { results: db.prepare( sql ).all( ...values ) } ),
		run: async () => ( { meta: { changes: Number( db.prepare( sql ).run( ...values ).changes ) } } ),
	} );
	return { db, DB: { prepare: sql => statement( sql ) } };

}

let made = 0;
function player( { db }, account = null ) {

	made ++;
	const id = `Colony${ String( made ).padStart( 10, '0' ) }`;
	const secret = String( made % 10 ).repeat( 32 );
	db.prepare( 'INSERT INTO players ( id, name, name_key, secret_hash, created_at, last_seen_at, xp, account_id ) VALUES ( ?, ?, ?, ?, 0, 0, 0, ? )' )
		.run( id, `Builder ${ made }`, `builder${ made }`, createHash( 'sha256' ).update( secret ).digest( 'hex' ), account );
	return { id, secret };

}

const call = async ( handler, base, body, now ) => {

	try {

		const request = new Request( 'https://worlddrive.app/api/colony', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( body ) } );
		const res = await handler( { request, env: { DB: base.DB }, now } );
		return { status: res.status, body: await res.json() };

	} catch ( err ) {

		return { status: err.status, body: { error: err.message, ...err.extra } };

	}

};

describe( 'the Worker: /api/colony', () => {

	test( 'made the first time, built on, taken down, kept', async () => {

		const base = d1();
		const me = player( base );
		let res = await call( postColony, base, me, calm );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.deepEqual( res.body.colony.stock, R.START );
		res = await call( buildColony, base, { ...me, kind: 'solar', x: 0, y: 0 }, calm + 1000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.equal( res.body.colony.stock.steel, 90 );
		res = await call( buildColony, base, { ...me, kind: 'drill', x: 3, y: 3 }, calm + 2000 );
		assert.equal( res.status, 409 );
		assert.equal( res.body.reason, 'ice' );
		assert.equal( res.body.colony.places.length, 1 );
		res = await call( removeColony, base, { ...me, x: 0, y: 0 }, calm + 3000 );
		assert.equal( res.status, 200 );
		assert.deepEqual( res.body.back, { cash: 25, steel: 5 } );
		res = await call( postColony, base, me, calm + 4000 );
		assert.equal( res.body.colony.places.length, 0 );
		assert.equal( res.body.colony.stock.steel, 95 );
		assert.equal( res.body.colony.stock.cash, 275 );
		res = await call( sellColony, base, { ...me, res: 'steel', n: 20 }, calm + 5000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.equal( res.body.got, 20 * R.PRICES.steel );
		assert.equal( res.body.colony.stock.cash, 275 + 120 );
		assert.equal( res.body.colony.stock.steel, 75 );
		res = await call( sellColony, base, { ...me, res: 'ore', n: 5 }, calm + 6000 );
		assert.equal( res.status, 409 );
		assert.equal( res.body.reason, 'short' );
		res = await call( sellColony, base, { ...me, res: 'steel', n: 'lots' }, calm + 7000 );
		assert.equal( res.status, 400 );

	} );

	test( 'a haul unloaded once; a made-up fast one refused; a stranger\'s secret refused', async () => {

		const base = d1();
		const me = player( base );
		await call( postColony, base, me, calm );
		const rocks = [ 'r2' ];
		let res = await call( unloadColony, base, { ...me, rocks }, calm + 1000 );
		assert.equal( res.status, 409 );
		assert.equal( res.body.reason, 'fast' );
		res = await call( unloadColony, base, { ...me, rocks }, calm + R.haulMs( rocks ) + 1000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.equal( res.body.ore, R.rockOf( 'r2' ).ore );
		res = await call( unloadColony, base, { ...me, rocks }, calm + 2 * R.haulMs( rocks ) + 2000 );
		assert.equal( res.body.reason, 'bad' );
		res = await call( postColony, base, { id: me.id, secret: 'f'.repeat( 32 ) }, calm );
		assert.equal( res.status, 403 );
		res = await call( unloadColony, base, { ...me, rocks: [ 'nope' ] }, calm + H );
		assert.equal( res.status, 400 );

	} );

	test( 'an order filled through the Worker, once', async () => {

		const base = d1();
		const me = player( base );
		await call( postColony, base, me, calm );
		const order = R.ordersAt( calm, 2 )[ 0 ];
		let res = await call( fillColony, base, { ...me, order: order.id }, calm + 1000 );
		assert.equal( res.status, 409 );
		assert.equal( res.body.reason, 'level' );
		const state = { ...R.newColony( calm ), spent: 300, stock: { ...R.START, [ order.res ]: 500 } };
		base.db.prepare( 'UPDATE colonies SET state = ?' ).run( JSON.stringify( R.tidy( state, calm ) ) );
		res = await call( fillColony, base, { ...me, order: order.id }, calm + 2000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.equal( res.body.got, order.pay );
		res = await call( fillColony, base, { ...me, order: order.id }, calm + 3000 );
		assert.equal( res.body.reason, 'done' );
		res = await call( fillColony, base, { ...me, order: 7 }, calm + 3000 );
		assert.equal( res.status, 400 );

	} );

	test( 'an account\'s players share one colony', async () => {

		const base = d1();
		base.db.prepare( 'INSERT INTO accounts ( id, google_sub, email, name, created_at, last_login_at ) VALUES ( 7, ?, ?, ?, 0, 0 )' ).run( 'g1', 'a@example.com', 'A' );
		const a = player( base, 7 ), b = player( base, 7 );
		await call( buildColony, base, { ...a, kind: 'solar', x: 2, y: 2 }, calm );
		const res = await call( postColony, base, b, calm + 1000 );
		assert.deepEqual( res.body.colony.places, [ { k: 'solar', x: 2, y: 2 } ] );

	} );

} );
