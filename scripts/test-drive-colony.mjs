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
import { scoutColony, goalColony, exploreColony, supplyColony, eventColony, replanColony, restartColony, outpostColony, martianColony, discoverColony, aidColony, buildColony, cargoColony, exportColony, fillColony, landColony, postColony, removeColony, researchColony, importColony, sellColony, terraformColony, unloadColony } from '../worker/drive/colony.js';

const T0 = Date.UTC( 2026, 11, 17, 12 );
// Most of these test the systems, not the light: their colonies have all the old land (lit -3 to 12),
// as a colony from before the redesign might. (The redesign's own tests use R.newColony.)
const newColony = now => ( { ...R.newColony( now ), land: R.LAND.length, plan: 0 } );
const H = R.HOUR;
// A time with no storm at the colony, and one in a storm's thick (searched hour by hour).
const calm = ( () => {

	for ( let t = T0; t < T0 + 400 * H; t += H ) if ( stormAt( R.COLONY.lat, R.COLONY.lon, t ) === 0 && stormAt( R.COLONY.lat, R.COLONY.lon, t + 30 * H ) === 0 ) return t;
	return T0;

} )();

describe( 'the colony\'s layout', () => {

	test( 'the grid is square round the lander, its ice off the lander, the spots off the grid', () => {

		assert.equal( R.GRID.size, 10 );
		const { lo, hi } = R.rangeOf();
		// Deposits: on the plain, off the lander, none sharing a cell; ice and ore in the lander's light.
		const seen = new Set();
		for ( const one of R.DEPOSITS ) for ( const [ x, y ] of one.cells ) {

			assert.ok( ! R.onHQ( x, y ) && x >= lo && y >= lo && x <= hi && y <= hi, one.id );
			assert.ok( ! seen.has( `${ x },${ y }` ), `${ x },${ y }` );
			seen.add( `${ x },${ y }` );

		}
		const fresh = R.newColony( calm );
		for ( const res of [ 'ice', 'ore' ] ) assert.ok( R.DEPOSITS.some( one => one.res === res && R.foundDeposit( fresh, one ) ), res );
		assert.ok( R.DEPOSITS.filter( one => ! R.foundDeposit( fresh, one ) ).length >= 10 );
		// (Each ring of land bought before the redesign has ice of its own.)
		for ( let ring = 1; ring <= R.LAND.length; ring ++ ) assert.ok( R.ICE.some( ( [ x, y ] ) => Math.max( - x, - y, x - R.GRID.size + 1, y - R.GRID.size + 1 ) === ring ), `ring ${ ring }` );
		const { east, north } = R.cellMiddle( 0, 0 );
		assert.deepEqual( R.cellAt( east, north ), { x: 0, y: 0 } );
		assert.equal( R.cellAt( 1000, 0 ), null );
		assert.ok( R.metresFromHQ( R.COLONY_SPOT ) > R.GRID.size * R.GRID.cell / 2 );
		const spot = R.offsetOf( R.COLONY_SPOT );
		assert.ok( Math.abs( spot.north + 85 ) < 0.01 && Math.abs( spot.east ) < 0.01 );

	} );

	test( 'the quarry has its rocks, spread apart, each worth some ore, all far from the grid', () => {

		assert.equal( R.ROCKS.length, R.QUARRY.rocks + 200 + 28 * R.BIOMES.length );
		for ( const rock of R.ROCKS ) {

			if ( ! rock.biome ) assert.ok( rock.ore >= 7 && rock.ore <= 18, `${ rock.id } ${ rock.ore }` );
			if ( R.ROCKS.indexOf( rock ) < R.QUARRY.rocks ) assert.ok( Math.hypot( rock.east - R.QUARRY.east, rock.north - R.QUARRY.north ) <= R.QUARRY.radius + 1 );
			const radius = Math.hypot( rock.east, rock.north );
			assert.ok( radius >= 150 && radius <= ( rock.biome ? 2300 : 1000 ) );
			assert.ok( Math.hypot( rock.east, rock.north ) > R.LIGHT * R.GRID.cell + 60 );
			for ( const other of R.ROCKS ) if ( other !== rock ) assert.ok( Math.hypot( rock.east - other.east, rock.north - other.north ) >= 9 );

		}

		const quarry = R.offsetOf( R.QUARRY_SPOT );
		assert.ok( Math.abs( Math.hypot( quarry.east - R.QUARRY.east, quarry.north - R.QUARRY.north ) - 160 ) < 1 );

	} );

} );

describe( 'building', () => {

	test( 'a new colony has steel for its first few buildings and a working lander', () => {

		const c = newColony( calm );
		assert.deepEqual( c.stock, R.START );
		assert.equal( R.powerOf( c, calm ).made, R.HQ.power );
		assert.equal( R.levelOf( c ).n, 1 );

	} );

	test( 'costs are paid, cells checked, drills only on the ice', () => {

		let c = newColony( calm );
		let r = R.build( c, 'solar', 0, 0, calm );
		assert.ok( r.ok );
		c = r.colony;
		assert.equal( c.stock.steel, 90 );
		assert.equal( c.stock.cash, R.START.cash - 50 );
		assert.equal( c.spent, 20 );
		assert.equal( R.build( c, 'solar', 0, 0, calm ).reason, 'taken' );
		assert.equal( R.build( c, 'solar', 4, 4, calm ).reason, 'hq' );
		assert.equal( R.build( c, 'solar', 20, 0, calm ).reason, 'grid' );
		assert.equal( R.build( c, 'solar', 15, 0, calm ).reason, 'dark' );
		assert.equal( R.build( c, 'drill', 3, 3, calm ).reason, 'ice' );
		assert.equal( R.build( c, 'castle', 3, 3, calm ).reason, 'kind' );
		r = R.build( c, 'drill', 1, 7, calm );
		assert.ok( r.ok );
		c = r.colony;
		assert.equal( R.build( c, 'reactor', 3, 3, calm ).reason, 'level' );
		assert.equal( R.build( { ...c, spent: 600 }, 'reactor', 3, 3, calm ).reason, 'needs-smelter' );
		assert.ok( R.build( c, 'smelter', 3, 3, calm ).ok );

	} );

	test( 'taking one down gives half back', () => {

		const c = R.build( R.build( newColony( calm ), 'drill', 1, 7, calm ).colony, 'smelter', 3, 3, calm ).colony;
		const r = R.remove( c, 3, 3, calm );
		assert.ok( r.ok );
		assert.equal( r.colony.stock.steel, 65 + 12 );
		assert.equal( r.colony.stock.cash, R.START.cash - 165 + 60 );
		assert.equal( r.colony.places.length, 1 );
		assert.equal( R.remove( r.colony, 3, 3, calm ).reason, 'none' );

	} );

} );

describe( 'the colony at work', () => {

	const starter = () => {

		let c = newColony( calm );
		for ( const [ k, x, y ] of [ [ 'solar', 0, 0 ], [ 'drill', 1, 7 ], [ 'smelter', 3, 3 ] ] ) c = R.build( c, k, x, y, calm ).colony;
		return c;

	};

	test( 'a calm start (Tom, 2026-12-19): the guide\'s goals, an Outpost in a quarter hour or so, a Base in a couple of hours', () => {

		// A player following the guide, hauling a load every 12 minutes, building where there's room.
		const spot = ( c, kind ) => {

			const rich = { ...c, stock: { ...c.stock, cash: 1e9, steel: 1e9, water: 1e9 } };
			for ( let r = 0; r < 12; r ++ ) for ( let x = 5 - r; x <= 5 + r; x ++ ) for ( let y = 5 - r; y <= 5 + r; y ++ ) if ( ! R.buildBlock( rich, kind, x, y ) ) return [ x, y ];
			return null;

		};
		let c = R.newColony( calm );
		const plan = [ 'solar', 'drill', 'smelter', 'beacon', 'yard', 'solar', 'digger', 'solar', 'drill', 'rack', 'tank', 'solar', 'habitat', 'solar', 'electrolyser', 'greenhouse', 'solar', 'digger', 'pantry', 'habitat', 'solar', 'tank', 'solar' ];
		const reached = {}, claimed = [];
		let rock = 0;
		for ( let minute = 1; minute <= 240 && ! reached[ 3 ]; minute ++ ) {

			const now = calm + minute * H / 60;
			c = R.runColony( c, now );
			if ( minute % 12 === 2 ) {

				const ids = R.ROCKS.slice( rock, rock += 6 ).map( one => one.id );
				const haul = R.unload( { ...c, trip: now - H }, ids, now );
				if ( haul.ok ) c = haul.colony;

			}
			if ( minute === 20 ) c = R.scout( c, 'ore-west', now ).colony;
			if ( R.farOpen( c ).length ) c = R.explore( c, R.farOpen( c )[ 0 ].id, now ).colony;
			for ( const site of c.sites ) if ( site.due - now < 60000 ) c = R.supply( c, site.x, site.y, now ).colony;
			const goal = R.goalNow( c );
			const claim = goal && R.claimGoal( c, goal.id, now );
			if ( claim?.ok ) {

				c = claim.colony;
				claimed.push( goal.id );

			}
			const kind = plan[ 0 ];
			if ( ! kind ) continue;
			const cost = R.kindOf( kind ).cost;
			const sell = Math.ceil( ( cost.cash - c.stock.cash ) / R.PRICES.steel );
			if ( sell > 0 && c.stock.steel >= cost.steel + sell ) c = R.sell( c, 'steel', sell, now ).colony;
			const at = spot( c, kind );
			const result = at && R.build( c, kind, ...at, now );
			if ( ! result?.ok ) continue;
			c = result.colony;
			plan.shift();
			reached[ R.levelOf( c ).n ] ??= minute;

		}

		assert.ok( reached[ 2 ] >= 12 && reached[ 2 ] <= 30, JSON.stringify( reached ) );
		assert.ok( reached[ 3 ] >= 60 && reached[ 3 ] <= 180, JSON.stringify( [ reached, claimed, plan ] ) );
		assert.deepEqual( claimed.slice( 0, 8 ), R.GOALS.slice( 0, 8 ).map( goal => goal.id ) );

	} );

	test( 'power: the lander and solar run a drill and a smelter; short, everything slows together', () => {

		const c = starter();
		const p = R.powerOf( c, calm );
		assert.equal( p.made, 10 );
		assert.equal( p.used, 8 );
		assert.equal( p.share, 1 );
		const more = R.build( { ...c, stock: { ...c.stock, steel: 100, cash: 500 } }, 'digger', 7, 7, calm ).colony;
		assert.ok( R.powerOf( more, calm ).share < 1 );

	} );

	test( 'a dust storm cuts solar, never the reactor', () => {

		let storm = null;
		for ( let t = T0; t < T0 + 2000 * H && ! storm; t += H ) if ( stormAt( R.COLONY.lat, R.COLONY.lon, t ) > 0.9 ) storm = t;
		assert.ok( storm, 'a storm within a few months' );
		let c = newColony( storm );
		c = { ...c, spent: 600, stock: { cash: 1000, steel: 500, water: 100, ore: 0 } };
		c.places.push( { k: 'smelter', x: 3, y: 3 } );
		c = R.build( c, 'solar', 0, 0, storm ).colony;
		c = R.build( c, 'reactor', 1, 0, storm ).colony;
		const p = R.powerOf( c, storm );
		assert.ok( p.solar < 6 * 0.3, `solar ${ p.solar }` );
		assert.ok( p.made >= R.HQ.power + 25 );

	} );

	test( 'water flows, the smelter stands without ore, and turns ore into steel', () => {

		const c = starter();
		let later = R.runColony( c, calm + H );
		assert.ok( Math.abs( later.stock.water - 90 ) < 0.01 );
		assert.equal( R.ratesOf( later, calm + H ).why, 'ore' );
		const fed = { ...later, stock: { ...later.stock, ore: 240 } };
		later = R.runColony( fed, calm + 2 * H );
		// An hour: 240 ore and 60 water into 120 steel, the drill making 90 water meanwhile.
		assert.ok( later.stock.ore < 1, `ore ${ later.stock.ore }` );
		assert.ok( Math.abs( later.stock.steel - ( fed.stock.steel + 120 ) ) < 0.5, `steel ${ later.stock.steel }` );
		assert.ok( Math.abs( later.stock.water - ( 90 + 90 - 60 ) ) < 0.5, `water ${ later.stock.water }` );

	} );

	test( 'stores fill and stop; a week away is no more than RUN_MOST hours', () => {

		const c = starter();
		const week = R.runColony( c, calm + 7 * 24 * H );
		assert.equal( week.stock.water, R.storeOf( c ).water );
		assert.equal( week.at, calm + 7 * 24 * H );
		// Each store holds more of its own things only; the old depots, of everything (but no new ones).
		const tank = R.build( { ...c, stock: { ...c.stock, steel: 100 } }, 'tank', 0, 1, calm ).colony;
		assert.equal( R.storeOf( tank ).water, R.HQ.store + 500 );
		assert.equal( R.storeOf( tank ).steel, R.HQ.store );
		assert.equal( R.build( { ...c, stock: { ...c.stock, steel: 100 } }, 'depot', 0, 1, calm ).reason, 'retired' );
		const depot = { ...c, places: [ ...c.places, { k: 'depot', x: 0, y: 1 } ] };
		assert.equal( R.storeOf( depot ).steel, R.HQ.store + 300 );
		assert.equal( R.capOf( R.storeOf( depot ), 'science' ), Infinity );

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
		r = { colony: newColony( calm ) };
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

		let c = newColony( calm );
		c = { ...c, spent: 0, stock: { ...c.stock, cash: 5000, steel: 500, water: 100 } };
		for ( const [ k, x, y ] of [ [ 'drill', 1, 7 ], [ 'drill', 2, 7 ], [ 'smelter', 6, 6 ] ] ) {

			const r = R.build( c, k, x, y, calm );
			assert.ok( r.ok, `${ k } ${ r.reason }` );
			c = r.colony;

		}

		// (A reactor's from level 3 now, and depots are no longer built: put in as an old colony's.)
		c.places = [ ...c.places, { k: 'reactor', x: 0, y: 0 }, { k: 'depot', x: 0, y: 1 } ];
		c.spent += R.worthOf( R.kindOf( 'reactor' ).cost ) + R.worthOf( R.kindOf( 'depot' ).cost );
		return c;

	};

	test( 'the chapter 2 buildings wait for level 2', () => {

		const c = newColony( calm );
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
		const later = R.runColony( c, ship + R.SHIP_EVERY );
		assert.ok( Math.abs( later.stock.cash - cash - R.ARRIVE * R.TAX / 6 ) < 0.5, `cash ${ later.stock.cash - cash }` );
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
		assert.equal( R.fill( newColony( calm ), orders[ 0 ].id, calm ).reason, 'level' );
		assert.equal( R.fill( { ...outpost(), stock: { ...c.stock, [ orders[ 1 ].res ]: 0 } }, orders[ 1 ].id, calm ).reason, 'short' );
		const back = R.readColony( JSON.parse( JSON.stringify( R.tidy( r.colony, calm ) ) ) );
		assert.deepEqual( back.filled, [ orders[ 0 ].id ] );
		assert.equal( back.orders, 1 );

	} );

} );

describe( 'Mars field guide', () => {

	test( 'discoveries pay once across saves, including a pre-biome colony', () => {

		const old = newColony( calm );
		delete old.found;
		let colony = R.readColony( old );
		assert.equal( R.discover( colony, 'fake', calm ).ok, false );
		for ( const site of R.BIOMES ) {

			const result = R.discover( colony, site.id, calm );
			assert.equal( result.colony.stock.cash, colony.stock.cash + 50 );
			colony = R.readColony( R.tidy( result.colony, calm ) );
			assert.equal( R.discover( colony, site.id, calm ).reason, 'done' );

		}

	} );

	test( 'mixed loads validate ids, level, distance, storage and regrowth', () => {

		const c = newColony( calm );
		const ids = R.BIOMES.map( site => site.id + '0' );
		for ( const id of ids ) assert.equal( R.rockOf( id ).id, id );
		assert.equal( R.unload( c, [ 'basalt28' ], calm + H ).reason, 'bad' );
		assert.equal( R.unload( c, ids, calm + H ).reason, 'level' );
		c.spent = R.LEVELS[ 2 ].from;
		assert.equal( R.unload( c, [ 'crystal0' ], calm + 1000 ).reason, 'fast' );
		assert.ok( R.unload( c, [ 'crystal0' ], calm + 80000 ).ok );
		const result = R.unload( c, ids, calm + H );
		assert.equal( result.colony.stock.ore, 39 );
		assert.equal( result.colony.stock.water, 16 );
		assert.equal( result.colony.stock.metals, 2 );
		assert.ok( R.ROCKS.some( rock => rock.yield?.science ) );
		for ( const id of ids ) assert.ok( R.rockDown( result.colony, id, calm + H ) );
		c.stock.ore = R.HQ.store;
		const partial = R.unload( c, ids, calm + H );
		assert.deepEqual( partial.took, [ 'frost0', 'crystal0' ] );
		assert.deepEqual( partial.colony.onBoard, [ 'basalt0', 'mesa0' ] );

	} );

} );

describe( 'hauls', () => {

	const near = [ ...R.ROCKS ].sort( ( a, b ) => Math.hypot( a.east, a.north ) - Math.hypot( b.east, b.north ) );
	const haul = () => {

		const ids = [];
		for ( const rock of near ) if ( R.fits( ids, rock.id ) ) ids.push( rock.id );
		return ids;

	};

	test( 'nearby ore regrows from impact across unload and reload', () => {

		const ids = [ near[ 0 ].id ];
		const hit = calm + 5000;
		const back = hit + 30000;
		assert.ok( R.unload( newColony( calm ), ids, calm + 2000 ).ok );
		const result = R.unload( newColony( calm ), ids, back, [ hit ] );
		assert.ok( result.ok );
		const saved = R.readColony( R.tidy( result.colony, back ) );
		const ready = hit + R.REGROW;
		assert.equal( R.unload( saved, ids, ready - 1 ).reason, 'bad' );
		assert.ok( ! R.rockDown( saved, ids[ 0 ], ready ) );
		assert.ok( R.unload( saved, ids, ready ).ok );

	} );

	test( 'a truck holds TRUCK ore at most', () => {

		const ids = haul();
		assert.ok( R.loadOf( ids ) <= R.TRUCK && R.loadOf( ids ) > R.TRUCK - 18 );

	} );

	test( 'unloaded: the ore stored, the rocks down till they grow back; never faster than a car', () => {

		const c = newColony( calm );
		const ids = haul();
		const back = calm + R.haulMs( ids );
		assert.equal( R.unload( c, ids, back - 1000 ).reason, 'fast' );
		const r = R.unload( c, ids, back + 1 );
		assert.ok( r.ok );
		assert.equal( r.ore, R.loadOf( ids ) );
		assert.equal( r.colony.stock.ore, R.loadOf( ids ) );
		assert.ok( R.rockDown( r.colony, ids[ 0 ], back + 1000 ) );
		assert.equal( R.unload( r.colony, [ ids[ 0 ] ], back + R.REGROW - 1 ).reason, 'bad' );
		assert.ok( ! R.rockDown( r.colony, ids[ 0 ], back + R.REGROW + 1 ) );

	} );

	test( 'no twice, no unknown rocks, no more than a truck; what the store can\'t take stays on the truck', () => {

		const c = newColony( calm );
		assert.equal( R.unload( c, [ 'r1', 'r1' ], calm + H ).reason, 'bad' );
		assert.equal( R.unload( c, [ 'r999' ], calm + H ).reason, 'bad' );
		assert.equal( R.unload( c, R.ROCKS.slice( 0, 8 ).map( rock => rock.id ), calm + H ).reason, 'bad' );
		assert.equal( R.unload( c, [], calm + H ).reason, 'empty' );
		const full = { ...c, stock: { ...c.stock, ore: R.HQ.store - near[ 0 ].ore } };
		const ids = haul();
		const r = R.unload( full, ids, calm + H );
		assert.ok( r.ok );
		assert.ok( r.took.length < ids.length && r.colony.stock.ore <= R.HQ.store );
		const saved = R.readColony( R.tidy( r.colony, calm + H ) );
		const sold = R.sell( saved, 'ore', 100, calm + H + 500 ).colony;
		assert.equal( R.unload( sold, [ 'r36' ], calm + H + 1000 ).reason, 'fast' );
		assert.ok( R.unload( sold, ids.slice( r.took.length ), calm + H + 1000 ).ok );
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

// A colony far along: spent enough for `level`, its stores full, colonists in.
function grown( level, more = {} ) {

	const c = newColony( calm );
	const stock = Object.fromEntries( Object.keys( c.stock ).map( id => [ id, 250 ] ) );
	const silos = Array.from( { length: 10 }, ( _, x ) => ( { k: 'silo', x, y: 9 } ) );
	return { ...c, spent: R.LEVELS[ level - 1 ].from, stock: { ...stock, cash: 1e6, steel: 5000, science: 2000, terra: 0 }, places: silos, ...more };

}

describe( 'chapter 3: research and land', () => {

	test( 'twelve levels, each further than the last', () => {

		assert.equal( R.LEVELS.length, 12 );
		for ( let i = 1; i < R.LEVELS.length; i ++ ) assert.ok( R.LEVELS[ i ].from > R.LEVELS[ i - 1 ].from );
		assert.equal( R.levelOf( { spent: R.LEVELS[ 11 ].from } ).name, 'Capital of Mars' );

	} );

	test( 'the lab makes research points only with crew, past any store', () => {

		let c = grown( 6 );
		c.places.push( { k: 'habitat', x: 3, y: 3 } );
		const lab = R.build( c, 'lab', 0, 1, calm );
		assert.ok( lab.ok, lab.reason );
		c = { ...lab.colony, places: [ ...lab.colony.places.filter( place => place.k !== 'habitat' ), { k: 'reactor', x: 0, y: 2 } ], people: 0 };
		assert.equal( R.runColony( c, calm + 10 * H ).stock.science, c.stock.science );
		c = { ...c, people: 3 };
		const later = R.runColony( c, calm + 10 * H );
		assert.ok( Math.abs( later.stock.science - c.stock.science - 50 ) < 0.5, later.stock.science );
		const high = R.runColony( { ...c, stock: { ...c.stock, science: 9000 } }, calm + 10 * H );
		assert.ok( high.stock.science > R.storeOf( c ).steel );
		assert.equal( R.build( grown( 5 ), 'lab', 0, 1, calm ).reason, 'level' );

	} );

	test( 'research: by level, after what it needs, paid once; and it changes things', () => {

		let c = grown( 6 );
		assert.equal( R.research( c, 'furnaces', calm ).reason, 'level' );
		assert.equal( R.research( grown( 7 ), 'furnaces', calm ).reason, 'needs' );
		assert.equal( R.research( { ...c, stock: { ...c.stock, science: 10 } }, 'drills', calm ).reason, 'cost' );
		assert.equal( R.research( c, 'magic', calm ).reason, 'kind' );
		const before = R.ratesOf( { ...c, places: [ ...c.places, { k: 'drill', x: 1, y: 7 } ] }, calm ).water;
		const r = R.research( c, 'drills', calm );
		assert.ok( r.ok );
		assert.equal( r.colony.stock.science, 2000 - 40 );
		assert.equal( R.research( r.colony, 'drills', calm ).reason, 'done' );
		const after = R.ratesOf( { ...r.colony, places: [ ...c.places, { k: 'drill', x: 1, y: 7 } ] }, calm ).water;
		assert.ok( Math.abs( after - before * 1.5 ) < 0.01, `${ before } ${ after }` );
		// The truck, the habitats and the methane plant.
		c = R.research( R.research( R.research( grown( 7 ), 'truck', calm ).colony, 'stacked', calm ).colony, 'sabatier', calm ).colony;
		assert.equal( R.truckOf( c ), 200 );
		assert.equal( R.homesOf( { ...c, places: [ ...c.places, { k: 'habitat', x: 0, y: 1 } ] } ), 10 );
		assert.equal( R.build( grown( 7 ), 'methane', 0, 1, calm ).reason, 'tech' );
		c.places.push( { k: 'drill', x: 1, y: 7 }, { k: 'habitat', x: 3, y: 3 } );
		assert.ok( R.build( c, 'methane', 0, 1, calm ).ok );

	} );

	test( 'land: rings bought in order, by level; then built on, ice and all', () => {

		// (Land isn't sold since the redesign, but what was bought stays lit.)
		let c = { ...grown( 6 ), land: 0 };
		assert.equal( R.build( c, 'drill', - 1, - 1, calm ).reason, 'dark' );
		let r = R.buyLand( c, calm );
		assert.ok( r.ok );
		c = r.colony;
		assert.ok( R.build( c, 'drill', - 1, - 1, calm ).ok );
		assert.equal( R.build( c, 'solar', - 2, 0, calm ).reason, 'dark' );
		assert.equal( R.buyLand( c, calm ).reason, 'level' );
		c = { ...c, spent: R.LEVELS[ 7 ].from };
		c = R.buyLand( R.buyLand( c, calm ).colony, calm ).colony;
		assert.equal( c.land, 3 );
		assert.equal( R.buyLand( c, calm ).reason, 'all' );
		assert.equal( R.readColony( R.tidy( c, calm ) ).land, 3 );

	} );

	test( 'upgrades: one Mk at a time, by level, ever dearer; more of everything; refunded with the building', () => {

		let c = grown( 2, { places: [ { k: 'solar', x: 0, y: 0 } ] } );
		assert.equal( R.upgrade( c, 5, 5, calm ).reason, 'none' );
		assert.equal( R.upgrade( c, 0, 0, calm ).reason, 'level' );
		c = { ...c, spent: R.LEVELS[ 2 ].from };
		const power1 = R.powerOf( c, calm ).made;
		const cost = R.upgradeCost( 'solar', 1 );
		const r = R.upgrade( c, 0, 0, calm );
		assert.ok( r.ok );
		assert.equal( r.mk, 2 );
		assert.equal( r.colony.stock.cash, c.stock.cash - cost.cash );
		assert.ok( r.colony.spent > c.spent );
		assert.ok( R.powerOf( r.colony, calm ).made > power1 );
		assert.equal( R.upgrade( r.colony, 0, 0, calm ).reason, 'level' );
		assert.ok( R.upgradeCost( 'solar', 2 ).cash > cost.cash );
		assert.equal( R.upgradeCost( 'solar', 10 ), null );
		assert.equal( R.placeCost( r.colony.places[ 0 ] ).cash, R.kindOf( 'solar' ).cost.cash + cost.cash );
		assert.equal( R.readColony( R.tidy( r.colony, calm ) ).places[ 0 ].mk, 2 );
		const gone = R.remove( r.colony, 0, 0, calm );
		assert.equal( gone.colony.stock.cash, r.colony.stock.cash + Math.floor( R.placeCost( r.colony.places[ 0 ] ).cash * R.REFUND ) );

	} );

} );

describe( 'chapter 4: outposts', () => {

	test( 'set up by level, filling their own stores, brought home by cargo runs for fuel', () => {

		let c = grown( 3 );
		assert.equal( R.growOutpost( c, 'polar', calm ).reason, 'level' );
		c = grown( 4 );
		c = { ...c, stock: { ...c.stock, fuel: 2000 } };
		assert.equal( R.growOutpost( c, 'canyon', calm ).reason, 'level' );
		let r = R.growOutpost( c, 'polar', calm );
		assert.ok( r.ok, r.reason );
		c = r.colony;
		assert.equal( R.sendCargo( c, 'polar', calm ).reason, 'empty' );
		c = R.runColony( c, calm + 4 * H );
		assert.ok( Math.abs( c.outposts.polar.stock.water - 600 ) < 1 );
		assert.equal( R.sendCargo( { ...c, stock: { ...c.stock, fuel: 10 } }, 'polar', calm + 4 * H ).reason, 'fuel' );
		r = R.sendCargo( c, 'polar', calm + 4 * H );
		assert.ok( r.ok, r.reason );
		assert.deepEqual( r.load, { water: 600 } );
		assert.equal( r.colony.stock.fuel, c.stock.fuel - R.outpostOf( 'polar' ).fuel );
		assert.equal( R.sendCargo( r.colony, 'polar', calm + 4 * H ).reason, 'away' );
		const water = r.colony.stock.water;
		const store = R.storeOf( r.colony );
		const landed = R.runColony( r.colony, r.due + 1000 );
		assert.equal( landed.cargo.length, 0 );
		assert.equal( landed.stock.water, Math.min( store.water, water + 600 ) );
		// Mk 2: twice as much, for 0.6 of the first's cost; Mk 3 the top.
		r = R.growOutpost( landed, 'polar', r.due + 1000 );
		assert.equal( r.mk, 2 );
		r = R.growOutpost( r.colony, 'polar', r.due + 1000 );
		assert.equal( R.growOutpost( r.colony, 'polar', r.due + 1000 ).reason, 'top' );
		const kept = R.readColony( JSON.parse( JSON.stringify( R.tidy( r.colony, calm ) ) ) );
		assert.equal( kept.outposts.polar.mk, 3 );

	} );

} );

describe( 'chapter 5: the spaceport and terraforming', () => {

	test( 'metals launched for coins, a day\'s at most, from a spaceport', () => {

		let c = grown( 11 );
		Object.assign( c.stock, { metals: 400, fuel: 400 } );
		assert.equal( R.exportMetals( c, 100, calm ).reason, 'port' );
		c.places.push( { k: 'methane', x: 3, y: 3 } );
		const r = R.build( c, 'spaceport', 0, 1, calm );
		assert.ok( r.ok, r.reason );
		c = r.colony;
		assert.equal( R.build( c, 'spaceport', 0, 2, calm ).reason, 'one' );
		let x = R.exportMetals( c, 100, calm );
		assert.equal( x.coins, 50 );
		assert.equal( x.colony.stock.fuel, 400 - R.EXPORT_FUEL );
		x = R.exportMetals( c, 1000, calm, 30 );
		assert.equal( x.sent, 60 );
		assert.equal( x.coins, 30 );
		assert.equal( R.exportMetals( c, 100, calm, 2 ).reason, 'cap' );
		assert.equal( R.exportMetals( c, 5, calm ).reason, 'kind' );
		assert.equal( R.runFuel( c, 'polar' ), R.outpostOf( 'polar' ).fuel / 2 );

	} );

	test( 'terraformers make gas, given to the meter', () => {

		let c = grown( 12 );
		assert.equal( R.build( c, 'terraformer', 0, 1, calm ).reason, 'tech' );
		c = R.research( c, 'sabatier', calm ).colony;
		c = R.research( c, 'atmosphere', calm ).colony;
		c.places.push( { k: 'drill', x: 1, y: 7 }, { k: 'methane', x: 3, y: 3 } );
		c = R.build( c, 'terraformer', 0, 1, calm ).colony;
		c = { ...c, places: [ ...c.places, { k: 'reactor', x: 0, y: 2 } ] };
		c = R.runColony( c, calm + 10 * H );
		assert.ok( Math.abs( c.stock.terra - 100 ) < 0.5, c.stock.terra );
		const r = R.release( c, calm + 10 * H );
		assert.equal( r.given, Math.floor( c.stock.terra ) );
		assert.equal( R.release( r.colony, calm + 10 * H ).reason, 'none' );
		assert.equal( R.terraStage( 0 ).n, 0 );
		assert.equal( R.terraStage( 150000 ).name, 'Pink sky' );

	} );

} );

describe( 'the Worker: /api/colony', () => {

	test( 'made the first time, built on, taken down, kept', async () => {

		const base = d1();
		const me = player( base );
		let res = await call( postColony, base, me, calm );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.deepEqual( res.body.colony.stock, R.START );
		res = await call( buildColony, base, { ...me, kind: 'solar', x: 0, y: 0 }, calm + 1000 );
		assert.equal( res.body.reason, 'dark' );
		res = await call( buildColony, base, { ...me, kind: 'solar', x: 3, y: 2 }, calm + 1000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.equal( res.body.colony.stock.steel, 90 );
		res = await call( buildColony, base, { ...me, kind: 'drill', x: 3, y: 3 }, calm + 2000 );
		assert.equal( res.status, 409 );
		assert.equal( res.body.reason, 'plan' );
		assert.equal( res.body.colony.places.length, 1 );
		res = await call( removeColony, base, { ...me, x: 3, y: 2 }, calm + 3000 );
		assert.equal( res.status, 200 );
		assert.deepEqual( res.body.back, { cash: 25, steel: 5 } );
		res = await call( postColony, base, me, calm + 4000 );
		assert.equal( res.body.colony.places.length, 0 );
		assert.equal( res.body.colony.stock.steel, 95 );
		assert.equal( res.body.colony.stock.cash, R.START.cash - 25 );
		res = await call( sellColony, base, { ...me, res: 'steel', n: 20 }, calm + 5000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.equal( res.body.got, 20 * R.PRICES.steel );
		assert.equal( res.body.colony.stock.cash, R.START.cash - 25 + 120 );
		assert.equal( res.body.colony.stock.steel, 75 );
		res = await call( sellColony, base, { ...me, res: 'ore', n: 5 }, calm + 6000 );
		assert.equal( res.status, 409 );
		assert.equal( res.body.reason, 'short' );
		res = await call( sellColony, base, { ...me, res: 'steel', n: 'lots' }, calm + 7000 );
		assert.equal( res.status, 400 );

	} );

	test( 'the Worker saves each find once and checks mixed biome loads', async () => {

		const base = d1();
		const me = player( base );
		await call( postColony, base, me, calm );
		const visit = { ...me, biome: 'frost' };
		const first = await call( discoverColony, base, visit, calm );
		assert.equal( first.body.colony.stock.cash, R.START.cash + 50 );
		assert.equal( ( await call( discoverColony, base, visit, calm ) ).body.reason, 'done' );
		assert.equal( ( await call( unloadColony, base, { ...me, rocks: [ 'frost99' ] }, calm + H ) ).status, 400 );
		const haul = await call( unloadColony, base, { ...me, rocks: [ 'basalt0', 'frost0' ] }, calm + H );
		assert.deepEqual( haul.body.credited, { ore: 24, water: 16 } );
		assert.deepEqual( haul.body.colony.found, [ 'frost' ] );

	} );

	test( 'the Worker accepts a nearby rock again one hour after impact', async () => {

		const base = d1();
		const me = player( base );
		await call( postColony, base, me, calm );
		const rock = R.ROCKS.find( rock => Math.hypot( rock.east, rock.north ) < 180 );
		const rocks = [ rock.id ];
		const hit = calm + 5000;
		const ready = hit + 60 * 60 * 1000;
		const first = await call( unloadColony, base, { ...me, rocks, smashedAt: [ hit ] }, hit + 2000 );
		assert.equal( first.status, 200 );
		assert.equal( first.body.colony.rocks[ rock.id ], hit );
		const early = await call( unloadColony, base, { ...me, rocks }, ready - 1 );
		assert.equal( early.body.reason, 'bad' );
		const again = await call( unloadColony, base, { ...me, rocks }, ready + 2000 );
		assert.equal( again.status, 200 );
		assert.equal( again.body.ore, rock.ore );

	} );

	test( 'a haul unloaded once; a made-up fast one refused; a stranger\'s secret refused', async () => {

		const base = d1();
		const me = player( base );
		await call( postColony, base, me, calm );
		const rocks = [ 'r2' ];
		let res = await call( unloadColony, base, { ...me, rocks }, calm + 1000 );
		assert.equal( res.status, 409 );
		assert.equal( res.body.reason, 'fast' );
		// Quarry drop-in, r2 to the HQ ring at rush speed (90 m/s). No time
		// added for acceleration, smashing or braking, even this should pass.
		const rock = R.rockOf( rocks[ 0 ] );
		const fast = Math.ceil( ( Math.hypot( rock.east, rock.north ) - R.HQ.reach ) / 90 * 1000 );
		res = await call( unloadColony, base, { ...me, rocks }, calm + fast );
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
		const state = { ...newColony( calm ), spent: 300, stock: { ...R.START, [ order.res ]: 500 } };
		base.db.prepare( 'UPDATE colonies SET state = ?' ).run( JSON.stringify( R.tidy( state, calm ) ) );
		res = await call( fillColony, base, { ...me, order: order.id }, calm + 2000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.equal( res.body.got, order.pay );
		res = await call( fillColony, base, { ...me, order: order.id }, calm + 3000 );
		assert.equal( res.body.reason, 'done' );
		res = await call( fillColony, base, { ...me, order: 7 }, calm + 3000 );
		assert.equal( res.status, 400 );

	} );

	test( 'research, land, cargo, a launch for coins (a day\'s at most) and terraforming, through the Worker', async () => {

		const base = d1();
		const me = player( base );
		await call( postColony, base, me, calm );
		let res = await call( researchColony, base, { ...me, tech: 'drills' }, calm + 1000 );
		assert.equal( res.body.reason, 'level' );
		const state = grown( 12, { places: [ { k: 'spaceport', x: 0, y: 1 }, ...Array.from( { length: 10 }, ( _, x ) => ( { k: 'silo', x, y: 9 } ) ) ], outposts: { polar: { mk: 1, stock: { water: 500 } } }, land: 0 } );
		state.stock.metals = 1000;
		base.db.prepare( 'UPDATE colonies SET state = ?' ).run( JSON.stringify( R.tidy( state, calm ) ) );
		res = await call( researchColony, base, { ...me, tech: 'drills' }, calm + 2000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.deepEqual( res.body.colony.techs, [ 'drills' ] );
		res = await call( landColony, base, me, calm + 3000 );
		assert.equal( res.body.colony.land, 1 );
		res = await call( cargoColony, base, { ...me, outpost: 'polar' }, calm + 4000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.equal( res.body.colony.cargo.length, 1 );
		res = await call( exportColony, base, { ...me, n: 400 }, calm + 5000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.equal( res.body.coins, 200 );
		res = await call( exportColony, base, { ...me, n: 400 }, calm + 6000 );
		assert.equal( res.body.coins, R.EXPORT_DAY - 200 );
		res = await call( exportColony, base, { ...me, n: 100 }, calm + 7000 );
		assert.equal( res.body.reason, 'cap' );
		const paid = base.db.prepare( 'SELECT SUM( coins ) AS coins FROM colony_exports' ).get();
		assert.equal( paid.coins, R.EXPORT_DAY );
		res = await call( terraformColony, base, me, calm + 8000 );
		assert.equal( res.body.reason, 'none' );
		base.db.prepare( 'UPDATE colonies SET state = ?' ).run( JSON.stringify( R.tidy( { ...R.readColony( JSON.parse( base.db.prepare( 'SELECT state FROM colonies' ).get().state ) ), stock: { ...state.stock, terra: 75 } }, calm ) ) );
		res = await call( terraformColony, base, me, calm + 8500 );
		assert.equal( res.body.given, 75 );
		res = await call( postColony, base, me, calm + 9000 );
		assert.equal( res.body.terra, 75 );

	} );

	test( 'an account\'s players share one colony', async () => {

		const base = d1();
		base.db.prepare( 'INSERT INTO accounts ( id, google_sub, email, name, created_at, last_login_at ) VALUES ( 7, ?, ?, ?, 0, 0 )' ).run( 'g1', 'a@example.com', 'A' );
		const a = player( base, 7 ), b = player( base, 7 );
		await call( buildColony, base, { ...a, kind: 'solar', x: 3, y: 2 }, calm );
		const res = await call( postColony, base, b, calm + 1000 );
		assert.deepEqual( res.body.colony.places, [ { k: 'solar', x: 3, y: 2 } ] );

	} );

} );

describe( 'explaining the colony and getting unstuck (2026-12-18)', () => {

	test( 'flowsOf says which buildings make and use each thing, and what holds a smelter back', () => {

		let c = newColony( calm );
		for ( const [ k, x, y ] of [ [ 'solar', 0, 0 ], [ 'drill', 1, 7 ], [ 'drill', 2, 7 ], [ 'smelter', 3, 3 ] ] ) c = R.build( c, k, x, y, calm ).colony;
		c = { ...c, stock: { ...c.stock, ore: 0, water: 50 } };
		let f = R.flowsOf( c, calm );
		assert.ok( f.flows.water.drill > 0, 'drills make water' );
		assert.equal( f.limits.smelter, 'ore', 'the smelter waits on ore' );
		assert.ok( ( f.running.smelter ?? 0 ) < 0.01 );
		c = { ...c, stock: { ...c.stock, ore: 200 } };
		f = R.flowsOf( c, calm );
		assert.ok( f.flows.steel.smelter > 0 );
		assert.ok( f.flows.ore.smelter < 0 && f.flows.water.smelter < 0 );
		const net = R.ratesOf( c, calm );
		assert.ok( Math.abs( net.water - Object.values( f.flows.water ).reduce( ( a, b ) => a + b, 0 ) ) < 1e-6, 'the flows add up to the net rate' );

	} );

	test( 'a colony with no steel or dollars is stuck and gets aid once every AID_EVERY; one that can still build doesn\'t', () => {

		const broke = { ...newColony( calm ), stock: { ...R.START, cash: 5, steel: 3, ore: 10 } };
		assert.ok( R.stuck( broke ) );
		assert.ok( ! R.stuck( newColony( calm ) ) );
		assert.ok( ! R.stuck( { ...newColony( calm ), stock: { ...R.START, cash: 0, steel: 30 } } ), '20 spare steel sells for $120' );
		const got = R.aid( broke, calm );
		assert.ok( got.ok );
		assert.equal( got.colony.stock.cash, 5 + R.AID.cash );
		assert.equal( got.colony.stock.steel, 3 + R.AID.steel );
		assert.equal( R.aid( got.colony, calm + 1000 ).reason, 'fine' );
		const again = { ...got.colony, stock: { ...got.colony.stock, cash: 0, steel: 0 } };
		assert.equal( R.aid( again, calm + 1000 ).reason, 'soon' );
		assert.ok( R.aid( again, calm + R.AID_EVERY + 1000 ).ok );
		assert.equal( R.readColony( JSON.parse( JSON.stringify( R.tidy( got.colony, calm ) ) ) ).aided, calm, 'kept' );

	} );

	test( 'aid through the Worker', async () => {

		const base = d1();
		const me = player( base );
		await call( postColony, base, me, calm );
		let res = await call( aidColony, base, me, calm + 1000 );
		assert.equal( res.status, 409 );
		assert.equal( res.body.reason, 'fine' );
		const state = { ...newColony( calm ), stock: { ...R.START, cash: 0, steel: 0 } };
		base.db.prepare( 'UPDATE colonies SET state = ?' ).run( JSON.stringify( R.tidy( state, calm ) ) );
		res = await call( aidColony, base, me, calm + 2000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.deepEqual( res.body.sent, R.AID );
		assert.equal( res.body.colony.stock.steel, R.AID.steel );
		res = await call( aidColony, base, me, calm + 3000 );
		assert.equal( res.body.reason, 'fine' );

	} );

} );

test( 'shared edges boost converter yield without raising input costs', () => {

	const colony = newColony( calm );
	Object.assign( colony.stock, { ore: 100, water: 100, steel: 0 } );
	colony.places = [ { k: 'smelter', x: 1, y: 1 }, { k: 'solar', x: 3, y: 3 }, { k: 'depot', x: 2, y: 2 } ];
	assert.ok( Math.abs( R.ratesOf( colony, calm ).steel - 120 ) < 1e-6 );
	colony.places[ 2 ].y = 1;
	const rates = R.ratesOf( colony, calm );
	assert.ok( Math.abs( rates.steel - 144 ) < 1e-6 );
	assert.ok( Math.abs( rates.ore + 240 ) < 1e-6 );
	assert.ok( Math.abs( R.runColony( colony, calm + H / 60 ).stock.steel - 2.4 ) < 1e-6 );

} );

test( 'solar farms boost both arrays and heat affects only the exposed one', () => {

	const colony = newColony( calm );
	colony.places = [ { k: 'solar', x: 1, y: 1 }, { k: 'solar', x: 2, y: 1 } ];
	assert.ok( Math.abs( R.powerOf( colony, calm ).solar - 12.6 ) < 1e-6 );
	colony.places.push( { k: 'smelter', x: 1, y: 2 } );
	assert.ok( Math.abs( R.powerOf( colony, calm ).solar - 11.4 ) < 1e-6 );

} );

test( 'reactor gap works both ways and old neighbours still load and pay adjusted tax', () => {

	const colony = newColony( calm );
	colony.stock.cash = colony.stock.water = colony.stock.steel = 500;
	colony.spent = 600;
	colony.places = [ { k: 'habitat', x: 1, y: 1 } ];
	assert.equal( R.buildBlock( colony, 'reactor', 1, 2 ), 'radiation' );
	colony.places.push( { k: 'smelter', x: 0, y: 0 } );
	assert.equal( R.buildBlock( colony, 'reactor', 2, 2 ), null );
	colony.places.push( { k: 'reactor', x: 1, y: 2 } );
	assert.equal( R.buildBlock( colony, 'habitat', 1, 3 ), 'radiation' );
	colony.people = 6;
	colony.places.push( { k: 'habitat', x: 6, y: 6 }, { k: 'greenhouse', x: 6, y: 7 }, { k: 'smelter', x: 7, y: 6 } );
	const saved = R.readColony( colony );
	assert.deepEqual( saved.places, colony.places );
	assert.ok( Math.abs( R.ratesOf( saved, calm ).cash - 2 * R.TAX * ( 0.6 + 0.95 ) ) < 1e-6 );

} );

test( 'feed buildings gate new construction only, with habitat first', () => {

	const c = grown( 12, { techs: [ 'robots', 'sabatier', 'atmosphere' ] } );
	const block = id => R.buildBlock( c, id, 0, 0 );
	assert.equal( block( 'habitat' ), null );
	for ( const id of [ 'smelter', 'electrolyser', 'greenhouse', 'methane', 'terraformer' ] ) assert.equal( block( id ), 'needs-drill' );
	assert.equal( block( 'silo' ), 'retired' );
	assert.equal( block( 'hauler' ), 'needs-smelter' );
	assert.equal( block( 'spaceport' ), 'needs-methane' );
	c.places.push( { k: 'drill', x: 1, y: 7 } );
	assert.equal( block( 'smelter' ), null );
	assert.equal( block( 'terraformer' ), 'needs-methane' );
	for ( const id of [ 'lab', 'electrolyser', 'greenhouse', 'methane' ] ) assert.equal( block( id ), 'needs-habitat' );
	c.places.push( { k: 'habitat', x: 2, y: 2 } );
	assert.equal( block( 'electrolyser' ), null );
	assert.equal( R.readColony( c ).places.filter( p => p.k === 'silo' ).length, 10 );

} );

describe( 'zoning', () => {

	test( 'atomic paint, land bounds, old saves and erasing', () => {

		const c = { ...newColony( calm ), land: 0 };
		delete c.zones;
		assert.deepEqual( R.readColony( c ).zones, {} );
		for ( const cell of [ [ -1, 0, 'r' ], [ 1.5, 0, 'u' ], [ 4, 4, 'i' ], [ 0, 0, 'bad' ], null ] ) {

			assert.ok( R.paintZones( c, [ [ 3, 2, 'i' ] ], calm ).ok );
			const result = R.paintZones( c, [ [ 3, 2, 'i' ], cell ], calm );
			assert.equal( result.reason, 'zone' );
			assert.equal( R.zoneAt( result.colony, 3, 2 ), '' );

		}
		c.land = 3;
		const cells = R.suggestedZones( c );
		assert.equal( cells.length, 252 );
		const saved = R.readColony( R.tidy( R.paintZones( c, cells, calm ).colony, calm ) );
		assert.equal( R.zoneAt( saved, 1, 0 ), 'u' );
		saved.places.push( { k: 'solar', x: 1, y: 0 } );
		assert.equal( R.zoneAt( saved, 12, -3 ), 'u' );
		assert.equal( R.zoneAt( saved, 12, -2 ), 'i' );
		assert.equal( R.zoneAt( saved, -3, 12 ), 'r' );
		assert.equal( R.paintZones( saved, [ [ 1, 0, 'r' ] ], calm ).ok, false );
		assert.equal( R.zoneAt( R.paintZones( saved, [ [ 1, 0, '' ] ], calm ).colony, 1, 0 ), '' );

	} );

	test( 'suggestions grow around buildings and leave a noise buffer', () => {

		const c = newColony( calm );
		assert.equal( R.suggestedZones( c ).find( ( [ x, y ] ) => x === 8 && y === 6 )[ 2 ], 'i' );
		c.places = [ { k: 'greenhouse', x: 8, y: 6, w: 2, h: 2 }, { k: 'depot', x: 2, y: 6 } ];
		c.zones = { '8,6': 'i', '1,7': 'u' };
		const result = R.paintZones( c, R.suggestedZones( c ), calm );
		assert.ok( result.ok );
		for ( const [ x, y ] of [ [ 8, 6 ], [ 9, 6 ], [ 8, 7 ], [ 9, 7 ], [ 7, 6 ] ] )
			assert.equal( R.zoneAt( result.colony, x, y ), 'r' );
		assert.equal( R.zoneAt( result.colony, 1, 7 ), '' );
		assert.ok( [ 4, 5 ].some( x => ! R.zoneAt( result.colony, x, 6 ) ) );

	} );

	test( 'shots and reactor layouts seed compatible districts regardless of build order', () => {

		for ( const layout of [
			'solar24 solar25 solar36 solar23 drill17 drill27 smelter64 smelter65 depot43 digger63 reactor76 habitat33 habitat56 electrolyser74 greenhouse73',
			'reactor66 solar67 solar76 depot65',
			'reactor66 depot67 smelter76 solar65'
		] ) {

			const c = newColony( calm );
			c.places = layout.split( ' ' ).map( item => ( { k: item.slice( 0, -2 ), x: + item.at( -2 ), y: + item.at( -1 ) } ) );
			const cells = R.suggestedZones( c );
			c.places.reverse();
			assert.deepEqual( R.suggestedZones( c ), cells );
			const result = R.paintZones( c, cells, calm );
			assert.ok( result.ok );
			for ( const { k, x, y } of c.places ) assert.ok( R.ZONES[ R.zoneAt( result.colony, x, y ) ].kinds.includes( k ) );
			if ( layout.startsWith( 'reactor' ) ) assert.equal( R.zoneAt( result.colony, 6, 6 ), layout.includes( 'solar67' ) ? 'u' : 'i' );

		}

	} );

	test( 'Worker persists zones, blocks mismatches and rewards matching power', async () => {

		const base = d1();
		const me = player( base );
		const build = body => call( buildColony, base, { ...me, ...body }, calm );
		assert.equal( ( await build( { kind: 'zones', cells: [ [ 0, 0, 'u' ] ] } ) ).status, 409 );
		assert.equal( ( await build( { kind: 'zones', cells: [ [ 3, 2, 'u' ] ] } ) ).status, 200 );
		assert.equal( ( await build( { kind: 'yard', x: 3, y: 2 } ) ).body.reason, 'plan' );
		const c = ( await build( { kind: 'solar', x: 3, y: 2 } ) ).body.colony;
		assert.equal( R.powerOf( c, calm ).solar, R.kindOf( 'solar' ).power * 1.15 );

	} );

	test( 'Worker accepts a full layout on all three land rings', async () => {

		const base = d1();
		const me = player( base );
		await call( postColony, base, me, calm );
		const state = grown( 12, { land: 3, places: [] } );
		base.db.prepare( 'UPDATE colonies SET state = ?' ).run( JSON.stringify( R.tidy( state, calm ) ) );
		const cells = R.suggestedZones( state );
		const result = await call( buildColony, base, { ...me, kind: 'zones', cells }, calm );
		assert.equal( result.status, 200 );
		assert.equal( Object.keys( result.body.colony.zones ).length, 252 );

	} );

	test( 'industry noise counts once, stacks with fumes and offsets residential tax', () => {

		const home = { k: 'habitat', x: 1, y: 1 };
		const c = grown( 4, { people: 2, places: [ home ] } );
		const tax = colony => R.flowsOf( colony, calm ).flows.cash.people;
		const base = tax( c );
		const noisy = R.paintZones( c, [ [ 1, 0, 'i' ], [ 0, 1, 'i' ] ], calm ).colony;
		assert.ok( Math.abs( tax( noisy ) - base * 0.9 ) < 1e-6 );
		noisy.places.push( { k: 'smelter', x: 1, y: 0 } );
		assert.ok( Math.abs( tax( noisy ) - base * 0.65 ) < 1e-6 );
		assert.ok( Math.abs( tax( R.paintZones( noisy, [ [ 1, 1, 'r' ] ], calm ).colony ) - base * 0.75 ) < 1e-6 );

	} );

} );

test( 'suggested zone patches face overhead and stay inside their grid cells', async () => {

	const { makeZoneLayer } = await import( '../src/drive-app/mars-colony.js' );
	const cells = R.suggestedZones( newColony( T0 ) );
	const zones = Object.fromEntries( cells.map( ( [ x, y, zone ] ) => [ `${ x },${ y }`, zone ] ) );
	const layer = makeZoneLayer( zones, () => 2 );
	assert.equal( layer.children.length, 3 );
	for ( const mesh of layer.children ) {

		const { position, normal } = mesh.geometry.attributes;
		const centres = cells.filter( ( [ , , zone ] ) => R.ZONES[ zone ].color === '#' + mesh.material.color.getHexString() )
			.map( ( [ x, y ] ) => R.cellMiddle( x, y ) );
		assert.ok( position.count > 0 );
		for ( let i = 0; i < position.count; i ++ ) {

			assert.ok( normal.getY( i ) > 0 );
			assert.ok( position.getY( i ) > 2.12 );
			assert.ok( centres.some( ( { east, north } ) =>
				Math.abs( position.getX( i ) - east ) < R.GRID.cell / 2 &&
				Math.abs( position.getZ( i ) + north ) < R.GRID.cell / 2 ) );

		}

	}

} );

describe( 'Siltbell visitors', () => {

	test( 'old saves, layout, seed and slot', () => {

		const c = grown( 2, { places: [] } );
		assert.equal( R.readColony( { ...c, friendship: undefined } ).friendship, 0 );
		assert.equal( R.visitorCount( grown( 1 ) ), 0 );
		assert.equal( R.visitorCount( c ), 2 );
		c.places.push( { k: 'greenhouse', x: 1, y: 1 } );
		assert.equal( R.visitorCount( c ), 3 );
		assert.equal( R.visitorCount( grown( 12, { places: c.places } ) ), 8 );
		c.places.push( { k: 'habitat', x: 2, y: 1 }, { k: 'smelter', x: 3, y: 1 } );
		assert.equal( R.visitorCount( c ), 2 );
		const need = R.martianNeed( c, 1, calm );
		assert.deepEqual( R.martianNeed( R.readColony( R.tidy( c, calm ) ), 1, calm + 1 ), need );
		assert.notDeepEqual( R.martianNeed( { ...c, seed: c.seed + 1 }, 1, calm ), need );
		assert.equal( R.martianNeed( c, 2, calm ), null );

	} );

	test( 'payment, gift, cooldown across slots and permanent milestones', () => {

		const at = calm + H / 3 - 1;
		for ( const [ friendship, bonus ] of [ [ 1, 0 ], [ 5, 5 ], [ 15, 10 ], [ 40, 15 ] ] ) {

			const c = grown( 2, { at, friendship: friendship - 1 } );
			const need = R.martianNeed( c, 0, at );
			const done = R.giveMartian( c, 0, need.slot, at );
			assert.equal( done.milestone, bonus );
			const saved = R.readColony( R.tidy( done.colony, at ) );
			assert.equal( saved.friendship, friendship );
			assert.equal( saved.stock.cash, c.stock.cash + need.cash );
			assert.equal( saved.stock[ need.resource ], c.stock[ need.resource ] - need.amount );
			assert.equal( R.martianNeed( saved, 0, at + H / 3 - 1 ), null );
			assert.ok( R.martianNeed( saved, 0, at + H / 3 ) );
			c.stock[ need.resource ] = 0;
			assert.equal( R.giveMartian( c, 0, need.slot, at ).reason, 'cost' );

		}

	} );

	test( 'Worker rejects invalid, locked, stale and repeated asks and ignores forged gifts', async () => {

		const base = d1();
		const me = player( base );
		const first = await call( postColony, base, me, calm );
		const c = grown( 2, { seed: first.body.colony.seed } );
		const need = R.martianNeed( c, 0, calm );
		const ask = more => call( martianColony, base, { ...me, visitor: 0, slot: need.slot, cash: 9999, ...more }, calm );
		assert.equal( ( await ask( { visitor: '0' } ) ).status, 400 );
		assert.equal( ( await ask() ).status, 409 );
		base.db.prepare( 'UPDATE colonies SET state = ?' ).run( JSON.stringify( R.tidy( c, calm ) ) );
		assert.equal( ( await ask( { slot: need.slot - 1 } ) ).status, 409 );
		const res = await ask();
		assert.equal( res.status, 200 );
		assert.equal( res.body.cash, need.cash );
		assert.equal( res.body.colony.friendship, 1 );
		assert.equal( ( await ask() ).status, 409 );

	} );

} );

test( 'packed Siltbells enter on the road, walk and pause by the greenhouse', async () => {

	const { makeTraffic } = await import( '../src/drive-app/mars-colony.js' );
	const { GLTFLoader } = await import( 'three/addons/loaders/GLTFLoader.js' );
	const { MeshoptDecoder } = await import( 'three/addons/libs/meshopt_decoder.module.js' );
	const { Group } = await import( 'three' );
	const bytes = readFileSync( new URL( '../drive/public/rides/colony-martian.glb', import.meta.url ) );
	const { scene } = await new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).parseAsync( Uint8Array.from( bytes ).buffer, '' );
	for ( const part of [ 'body', 'head', 'glow', 'leg_0', 'leg_1', 'leg_2' ] ) assert.ok( scene.getObjectByName( part ) );
	const c = grown( 7, { places: [ { k: 'greenhouse', x: 7, y: 6 } ] } );
	const traffic = makeTraffic( c, () => 0, async () => scene );
	new Group().add( traffic.group );
	traffic.update( 0, c );
	await Promise.resolve();
	const roads = traffic.group.children[ 0 ];
	let paused = false;
	for ( let step = 0; step < 1000; step ++ ) {

		roads.onBeforeRender();
		traffic.update( 0.1, c );
		assert.equal( traffic.visitors.length, 8 );
		for ( const v of traffic.visitors ) {

			assert.ok( Number.isFinite( v.position.length() ) );
			if ( v.wait > 0 && v.position.z < 0 ) paused = true;

		}

	}
	assert.ok( paused );

} );

test( 'industrial lines feed the fab and stop without imported chips', () => {

	const c = newColony( calm );
	Object.assign( c.stock, { ore: 200, steel: 150, water: 200, chips: 6 } );
	c.places = [ 'reactor', 'glassworks', 'workshop', 'pilot', 'plastics', 'fab' ].map( ( k, i ) => ( { k, x: i % 3 * 3, y: i < 3 ? 0 : 3 } ) );
	const { stock } = R.runColony( c, calm + H );
	for ( const [ id, n ] of Object.entries( { glass: 30, plastics: 24, parts: 9, electronics: 6, chips: 0, fuel: 0, ore: 140, water: 176, steel: 120 } ) ) assert.ok( Math.abs( stock[ id ] - n ) < 1e-6, id );
	assert.equal( R.missingBuilding( newColony( calm ), 'fab' ), 'workshop' );
	assert.ok( R.upgradeCost( 'habitat' ).glass > 0 );
	for ( const kind of R.KINDS.filter( kind => kind.level >= 4 ) ) assert.ok( kind.cost.glass || kind.cost.parts || kind.cost.electronics, kind.id );
	const town = grown( 6 );
	town.places.push( { k: 'habitat', x: 0, y: 0 } );
	town.stock.electronics = 0;
	assert.equal( R.build( town, 'lab', 2, 2, calm ).ok, false );
	town.stock.electronics = 4;
	assert.equal( R.build( town, 'lab', 2, 2, calm ).colony.stock.electronics, 0 );

} );

test( 'Earth imports share a ship cap, survive saves and land once on Worker time', async () => {

	const base = d1(), me = player( base );
	await call( postColony, base, me, calm );
	const buy = ( item, qty, now = calm ) => call( importColony, base, { ...me, item, qty, due: 0 }, now );
	assert.equal( ( await buy( 'chips', 1 ) ).body.reason, 'level' );
	const c = grown( 5 );
	c.stock.chips = c.stock.seeds = 0;
	base.db.prepare( 'UPDATE colonies SET state = ?' ).run( JSON.stringify( R.tidy( c, calm ) ) );
	for ( const qty of [ 0, -1, 0.5, '1' ] ) assert.ok( ( await buy( 'chips', qty ) ).status >= 400 );
	for ( const id of [ 'steel', '__proto__', 'constructor' ] ) assert.equal( ( await buy( id, 1 ) ).status, 409 );
	const due = R.nextShip( calm );
	const first = ( await buy( 'chips', 25 ) ).body.colony;
	assert.equal( first.stock.cash, c.stock.cash - 25 * R.IMPORTS.chips );
	assert.equal( first.stock.chips, 0 );
	assert.equal( ( await buy( 'seeds', 6 ) ).body.reason, 'full' );
	const full = ( await buy( 'seeds', 5, due - 1 ) ).body.colony;
	assert.equal( R.booked( full ), 30 );
	const landed = ( await buy( 'chips', 1, due ) ).body.colony;
	assert.equal( landed.stock.chips, 25 );
	assert.equal( landed.stock.seeds, 5 );
	assert.equal( R.runColony( landed, due + 2 * R.SHIP_EVERY ).stock.chips, 26 );
	c.stock.cash = 0;
	assert.equal( R.orderImport( c, 'chips', 1, calm ).reason, 'cash' );
	delete c.stock.chips;
	assert.equal( R.readColony( c ).stock.chips, 0 );

} );

test( 'one seed adds eight food over a greenhouse hour, then normal growing continues', () => {

	const c = newColony( calm );
	c.people = 2;
	c.places = [ { k: 'greenhouse', x: 1, y: 1 } ];
	Object.assign( c.stock, { water: 100, oxygen: 100, food: 100 } );
	const plain = R.runColony( c, calm + 2 * H );
	c.stock.seeds = 1;
	const boosted = R.runColony( c, calm + 2 * H );
	assert.ok( Math.abs( boosted.stock.food - plain.stock.food - 8 ) < 1e-6 );
	assert.ok( boosted.stock.seeds < 1e-6 );

} );

test( 'Earth pays a premium on every manufactured good and never orders imports', () => {

	const goods = new Set();
	for ( let i = 0; i < 100; i ++ ) for ( const order of R.ordersAt( calm + i * R.ORDER_EVERY, 5 ) ) {

		assert.ok( ! R.IMPORTS[ order.res ] );
		assert.ok( order.pay > order.n * R.PRICES[ order.res ] );
		goods.add( order.res );

	}
	for ( const id of [ 'glass', 'parts', 'plastics', 'electronics' ] ) assert.ok( goods.has( id ) );

} );

test( 'half staffing halves work, spare residents pay half tax', () => {

	const c = grown( 6, { people: 1, places: [ { k: 'habitat', x: 0, y: 0 }, { k: 'electrolyser', x: 2, y: 2 }, { k: 'solar', x: 4, y: 0 } ] } );
	const rate = people => R.flowsOf( { ...c, people }, calm ).flows;
	assert.equal( R.jobText( c, c.places[ 1 ] ), '👷 1/2 jobs' );
	assert.equal( rate( 1 ).oxygen.electrolyser * 2, rate( 2 ).oxygen.electrolyser );
	assert.equal( rate( 3 ).cash.people, R.TAX * 2.5 );

} );

test( 'dig crates require discovery, stock, capacity and travel time', () => {

	const c = grown( 4 );
	const id = 'dig-basalt';
	assert.equal( R.growOutpost( c, id, calm ).reason, 'level' );
	c.found = [ 'basalt' ];
	const pit = R.growOutpost( c, id, calm ).colony;
	assert.equal( R.unload( pit, [ id ], calm + H / 2 ).reason, 'bad' );
	const mined = R.readColony( R.tidy( R.runColony( pit, calm + H ), calm + H ) );
	assert.ok( Math.abs( mined.digs.basalt.stock - 24 ) < 1e-6 );
	assert.equal( R.unload( { ...mined, trip: mined.at }, [ id ], mined.at ).reason, 'fast' );
	assert.equal( R.unload( mined, [ id, id ], mined.at ).reason, 'bad' );
	const result = R.unload( mined, [ id ], mined.at );
	assert.equal( result.ore, 24 );
	assert.equal( R.unload( result.colony, [ id ], mined.at + 60000 ).reason, 'bad' );
	const mk2 = R.growOutpost( result.colony, id, mined.at ).colony;
	const mk3 = R.growOutpost( mk2, id, mined.at ).colony;
	assert.equal( R.growOutpost( mk3, id, mined.at ).reason, 'top' );
	assert.equal( R.runColony( mk3, mined.at + H * 2 ).digs.basalt.stock, 72 );
	mined.places.push( { k: 'hauler', x: 1, y: 1 } );
	assert.ok( R.runColony( mined, mined.at + H / 4 ).digs.basalt.stock < 24 );

} );

test( 'Siltbells reveal, teach, unlock trade and contribute to Mars', () => {

	function reward( n ) {

		const c = grown( 2, { friendship: n - 1 } );
		return R.giveMartian( c, 0, R.martianNeed( c, 0, calm ).slot, calm );

	}
	assert.deepEqual( reward( 10 ).colony.found, [ 'basalt' ] );
	assert.deepEqual( reward( 20 ).colony.techs, [ 'drills' ] );
	assert.equal( R.buildBlock( grown( 2 ), 'exchange', 1, 1 ), 'friendship' );
	assert.ok( R.build( reward( 30 ).colony, 'exchange', 1, 1, calm ).ok );
	assert.equal( reward( 50 ).given, 500 );
	assert.equal( reward( 51 ).given, 0 );

} );

test( 'Worker times dig loads and awards the shared milestone once', async () => {

	const base = d1();
	const me = player( base );
	await call( postColony, base, me, calm );
	const c = grown( 4, { friendship: 49, found: [ 'frost' ] } );
	base.db.prepare( 'UPDATE colonies SET state = ?' ).run( JSON.stringify( R.tidy( c, calm ) ) );
	const gift = { ...me, visitor: 0, slot: R.martianNeed( c, 0, calm ).slot };
	assert.equal( ( await call( martianColony, base, gift, calm ) ).body.terra, 500 );
	assert.equal( ( await call( martianColony, base, gift, calm ) ).status, 409 );
	const id = 'dig-frost';
	assert.equal( ( await call( outpostColony, base, { ...me, outpost: id }, calm ) ).body.mk, 1 );
	const haul = { ...me, rocks: [ id ], smashedAt: [ 0 ] };
	assert.equal( ( await call( unloadColony, base, haul, calm + 1000 ) ).status, 409 );
	const done = await call( unloadColony, base, haul, calm + H );
	assert.equal( done.body.credited.water, 16 );
	assert.equal( done.body.terra, 500 );

} );

test( 'walkers leave home and reverse the commute two minutes later', async () => {

	const { makeTraffic } = await import( '../src/drive-app/mars-colony.js' );
	const c = grown( 1, { people: 1, places: [ { k: 'habitat', x: 0, y: 0 }, { k: 'greenhouse', x: 7, y: 7 } ] } );
	const traffic = makeTraffic( c, () => 0 );
	const [ roads, people ] = traffic.group.children;
	function at( seconds ) {

		roads.onBeforeRender();
		traffic.update( 0, { ...c, at: seconds * 1000 } );
		return people.instanceMatrix.array[ 12 ];

	}
	assert.ok( at( 0 ) < 0 );
	assert.equal( people.count, 1 );
	at( 90 );
	assert.equal( people.count, 0 );
	assert.ok( at( 120 ) > 0 );
	assert.equal( at( 240 ), at( 0 ) );

} );

describe( 'the redesign: light, deposits, scouting, stores by type, the guide', () => {

	test( 'you build only on lit ground; a beacon lights more, and shows what\'s under it', () => {

		let c = newColony( calm );
		c.land = 0;
		c.stock = { ...c.stock, cash: 5000, steel: 500 };
		const far = R.depositOf( 'ore-west' );
		assert.equal( R.foundDeposit( c, far ), false );
		assert.equal( R.buildBlock( c, 'solar', - 1, 5 ), 'dark' );
		assert.equal( R.buildBlock( c, 'beacon', - 1, 5 ), 'dark' );
		// A beacon at the light's edge, then one past it: the base creeps out toward the vein.
		let r = R.build( c, 'beacon', 0, 5, calm );
		assert.ok( r.ok, r.reason );
		c = r.colony;
		assert.equal( R.buildBlock( c, 'solar', - 3, 5 ), null );
		assert.equal( R.foundDeposit( c, far ), false );
		r = R.build( c, 'beacon', - 3, 5, calm );
		assert.ok( r.ok, r.reason );
		c = r.colony;
		assert.ok( R.foundDeposit( c, far ) );
		// Diggers only on a vein, drills only on ice, nothing else on either.
		assert.equal( R.buildBlock( c, 'digger', - 2, 5 ), 'vein' );
		assert.equal( R.buildBlock( c, 'digger', - 5, 5 ), null );
		assert.equal( R.buildBlock( c, 'solar', - 5, 5 ), 'deposit' );
		assert.equal( R.buildBlock( c, 'drill', 7, 7 ), 'ice' );
		// (A beacon goes in any zone.)
		c.zones = { '3,2': 'r' };
		assert.equal( R.buildBlock( c, 'beacon', 3, 2 ), null );
		// What was bought before the redesign, and anything already built, stays lit.
		assert.ok( R.litAt( { ...c, places: [ { k: 'solar', x: 15, y: - 9 } ] }, 15, - 9 ) );
		assert.ok( R.litAt( { ...R.newColony( calm ), land: 1 }, - 1, 10 ) );

	} );

	test( 'the plan: every plot has its building, each place its bonus, and all of it can be built', () => {

		let c = R.newColony( calm );
		// Off the plan, or the wrong building for a plot: no.
		assert.equal( R.buildBlock( c, 'solar', 5, 6 ), 'plan' );
		assert.equal( R.buildBlock( c, 'tank', 3, 3 ), 'plan' );
		assert.equal( R.buildBlock( c, 'solar', 3, 3 ), null );
		// Only the plots of now and the next level show, on lit ground.
		const open = R.openPlots( c );
		assert.ok( open.some( plot => plot.k === 'solar' ) && open.some( plot => plot.k === 'habitat' ) );
		assert.ok( ! open.some( plot => plot.k === 'reactor' || plot.d === 'cut' ) );
		// The place's bonus counts, and the card says what the neighbours to come will add.
		c = R.build( c, 'solar', 3, 3, calm ).colony;
		assert.equal( R.powerOf( c, calm ).solar, 6 * 1.15 );
		const next = R.plotEffects( c, R.plotAt( 4, 3 ) );
		assert.deepEqual( next.now.map( ( [ n ] ) => n ), [ 15, 5 ] );
		assert.ok( next.later.some( ( [ n, , k ] ) => n === 5 && k === 'solar' ) );
		assert.ok( R.plotEffects( c, R.plotAt( 6, 7 ) ).later.some( ( [ n, what, k ] ) => n === 20 && k === 'digger' && /digger/.test( what ) ) );
		// A drill in the big crater makes a quarter more than one at home.
		const rich = { ...R.newColony( calm ), spent: 5e6, friendship: 99, techs: R.TECHS.map( tech => tech.id ), explored: R.DISTRICTS.filter( one => one.far ).map( one => one.id ) };
		for ( const id of Object.keys( rich.stock ) ) rich.stock[ id ] = 1e7;
		let left = [ ...R.PLOTS ];
		for ( let round = 0; round < 30 && left.length; round ++ ) {

			left = left.filter( plot => {

				if ( R.buildBlock( rich, plot.k, plot.x, plot.y ) ) return true;
				rich.places.push( { k: plot.k, x: plot.x, y: plot.y } );
				return false;

			} );

		}
		assert.deepEqual( left.map( plot => plot.id ), [] );
		assert.equal( new Set( R.PLOTS.map( plot => `${ plot.x },${ plot.y }` ) ).size, R.PLOTS.length );
		for ( const plot of R.PLOTS ) assert.ok( R.districtOf( plot.d ) && R.kindOf( plot.k ) && ! R.kindOf( plot.k ).retired, plot.id );
		assert.ok( R.effectsOf( rich, { k: 'drill', x: 4, y: 16 } ).some( ( [ n, what ] ) => n === 25 && /Blue Crater/.test( what ) ) );

	} );

	test( 'scouting: driving out to a deposit finds it, once, for a little money', () => {

		const c = R.newColony( calm );
		const r = R.scout( c, 'ice-dune', calm );
		assert.ok( r.ok );
		assert.equal( r.colony.stock.cash, R.START.cash + R.SCOUT_PAY );
		assert.ok( R.foundDeposit( r.colony, R.depositOf( 'ice-dune' ) ) );
		assert.equal( R.scout( r.colony, 'ice-dune', calm ).reason, 'done' );
		assert.equal( R.scout( c, 'ice-home', calm ).reason, 'done' );
		assert.equal( R.scout( c, 'nope', calm ).reason, 'bad' );
		// Every deposit's middle is on the plain, a drive away (none past the rocks).
		for ( const one of R.DEPOSITS ) assert.ok( Math.hypot( depositEast( one ), depositNorth( one ) ) < 260, one.id );
		assert.deepEqual( R.readColony( R.tidy( r.colony, calm ) ).scouted, [ 'ice-dune' ] );

	} );

	test( 'stores by type: the lander holds a little of each, each store more of its own', () => {

		let c = newColony( calm );
		c.land = 0;
		c.stock = { ...c.stock, cash: 5000, steel: 500 };
		for ( const [ k, x, y ] of [ [ 'drill', 1, 7 ], [ 'solar', 3, 2 ], [ 'yard', 6, 2 ] ] ) c = R.build( c, k, x, y, calm ).colony;
		const store = R.storeOf( c );
		assert.equal( store.water, R.HQ.store );
		assert.equal( store.ore, R.HQ.store + 500 );
		// Water fills to the lander's 300 and stops; a tank lets it fill on.
		assert.equal( R.runColony( c, calm + 10 * H ).stock.water, R.HQ.store );
		c = R.build( c, 'tank', 2, 3, calm ).colony;
		assert.ok( R.runColony( c, calm + 6 * H ).stock.water > R.HQ.store + 200 );
		// An unload leaves on the truck what the ore store can't take.
		const full = { ...c, stock: { ...c.stock, ore: store.ore - 5 }, trip: calm - H };
		assert.equal( R.unload( full, [ R.ROCKS[ 0 ].id ], calm ).reason, 'full' );
		// The types all exist and every stored thing has a store of its own.
		for ( const res of R.RESOURCES ) assert.ok( R.KINDS.some( kind => ! kind.retired && kind.holds?.[ res.id ] ), res.id );

	} );

	test( 'a new colony is shown few buildings, and all of them once the guide is past its first steps', () => {

		const kinds = c => [ ...new Set( R.shownPlots( c ).map( plot => plot.k ) ) ].sort();
		const fresh = R.newColony( calm );
		assert.deepEqual( kinds( fresh ), [ 'solar' ] );
		assert.ok( new Set( R.openPlots( fresh ).map( plot => plot.k ) ).size > 5 );
		assert.deepEqual( kinds( { ...fresh, goals: [ 'solar' ] } ), [ 'drill', 'solar' ] );
		// Every goal's own building is among what's shown while it's asked for.
		for ( let i = 0; i < R.GOALS.length; i ++ ) {

			const c = { ...fresh, goals: R.GOALS.slice( 0, i ).map( goal => goal.id ) };
			const open = new Set( R.openPlots( c ).map( plot => plot.k ) );
			for ( const k of R.goalKinds( c ) ) if ( open.has( k ) ) assert.ok( kinds( c ).includes( k ), `${ R.GOALS[ i ].id }: ${ k }` );

		}
		// Past the store, or with the guide done, or at level 2: everything that's open.
		for ( const c of [ { ...fresh, goals: R.GOALS.map( goal => goal.id ) }, { ...fresh, spent: 5e6, friendship: 99 } ] ) assert.deepEqual( R.shownPlots( c ), R.openPlots( c ) );

	} );

	test( 'where to drive next: rocks, home when loaded, and to what the guide asks for', () => {

		const out = { east: 400, north: 300 };
		const poor = { ...R.newColony( calm ), goals: [ 'solar', 'drill' ], stock: {} };
		const rock = R.driveTo( poor, { at: out, now: calm } );
		assert.equal( rock.icon, '🪨' );
		// The nearest one standing: with it down, another.
		const standing = R.ROCKS.filter( one => ! one.biome ).sort( ( a, b ) => Math.hypot( a.east - 400, a.north - 300 ) - Math.hypot( b.east - 400, b.north - 300 ) );
		assert.deepEqual( [ rock.east, rock.north ], [ standing[ 0 ].east, standing[ 0 ].north ] );
		const other = R.driveTo( poor, { at: out, now: calm, gone: id => id === standing[ 0 ].id } );
		assert.deepEqual( [ other.east, other.north ], [ standing[ 1 ].east, standing[ 1 ].north ] );
		// Facing away from it: one ahead instead.
		const away = R.offsetOf( R.QUARRY_SPOT );
		const ahead = R.driveTo( poor, { at: away, heading: R.QUARRY_SPOT.heading, now: calm } );
		const turn = Math.atan2( ahead.east - away.east, ahead.north - away.north ) * 180 / Math.PI - R.QUARRY_SPOT.heading;
		assert.ok( Math.abs( ( turn % 360 + 540 ) % 360 - 180 ) < 45, `the first rock from the quarry's drop-in is ahead (${ turn })` );
		// A full truck goes home, whatever else there is.
		const home = R.driveTo( poor, { at: out, load: R.TRUCK, now: calm } );
		assert.deepEqual( [ home.east, home.north, /Unload/.test( home.text ) ], [ 0, 0, true ] );
		// Something the guide asks for can be paid for: home to build it.
		assert.equal( R.driveTo( R.newColony( calm ), { at: out, now: calm } ).build, 'solar' );
		assert.equal( R.driveTo( null, { at: out } ), null );

	} );

	test( 'the guide: one goal at a time, paid when done and claimed, in order', () => {

		let c = R.newColony( calm );
		assert.equal( R.goalNow( c ).id, 'solar' );
		assert.equal( R.claimGoal( c, 'solar', calm ).reason, 'not' );
		assert.equal( R.claimGoal( c, 'drill', calm ).reason, 'order' );
		c = R.build( R.build( c, 'solar', 3, 2, calm ).colony, 'drill', 1, 7, calm ).colony;
		let r = R.claimGoal( c, 'solar', calm );
		assert.ok( r.ok );
		assert.equal( r.colony.stock.cash, c.stock.cash + R.GOALS[ 0 ].pay.cash );
		assert.equal( R.claimGoal( r.colony, 'solar', calm ).reason, 'done' );
		assert.equal( R.goalNow( r.colony ).id, 'drill' );
		r = R.claimGoal( r.colony, 'drill', calm );
		assert.ok( r.ok );
		assert.equal( R.goalNow( r.colony ).id, 'haul' );
		assert.deepEqual( R.readColony( R.tidy( r.colony, calm ) ).goals, [ 'solar', 'drill' ] );
		assert.equal( R.goalNow( { ...c, goals: R.GOALS.map( goal => goal.id ) } ), null );
		// What the page opens, bit by bit.
		assert.equal( R.opens( c, 'zones' ), false );
		assert.equal( R.opens( { ...c, spent: R.LEVELS[ 2 ].from }, 'zones' ), true );

	} );

	test( 'the Worker: scouting and the guide\'s goals', async () => {

		const base = d1();
		const me = player( base );
		await call( postColony, base, me, calm );
		let res = await call( scoutColony, base, { ...me, deposit: 'ore-south' }, calm + 1000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.equal( res.body.reward, R.SCOUT_PAY );
		res = await call( scoutColony, base, { ...me, deposit: 'ore-south' }, calm + 2000 );
		assert.equal( res.body.reason, 'done' );
		assert.equal( ( await call( scoutColony, base, { ...me, deposit: 5 }, calm + 2500 ) ).status, 400 );
		res = await call( goalColony, base, { ...me, goal: 'solar' }, calm + 3000 );
		assert.equal( res.body.reason, 'not' );
		await call( buildColony, base, { ...me, kind: 'solar', x: 3, y: 2 }, calm + 4000 );
		res = await call( goalColony, base, { ...me, goal: 'solar' }, calm + 5000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.deepEqual( res.body.colony.goals, [ 'solar' ] );
		res = await call( postColony, base, me, calm + 6000 );
		assert.deepEqual( res.body.colony.scouted, [ 'ore-south' ] );

	} );

} );

const depositEast = one => R.depositMiddle( one ).east;
const depositNorth = one => R.depositMiddle( one ).north;

describe( 'expanding: building sites, expeditions, events, colonists\' wishes, the big projects', () => {

	const rich = ( level = 3 ) => {

		const c = R.newColony( calm );
		c.spent = R.LEVELS[ level - 1 ].from;
		for ( const id of Object.keys( c.stock ) ) c.stock[ id ] = 1e6;
		return c;

	};

	test( 'the bigger buildings go up as sites: done when due, or at once when you drive materials out', () => {

		// (A colony that's only just landed builds everything at once: sites come with a Base.)
		assert.equal( R.build( { ...rich( 1 ), places: [ { k: 'drill', x: 2, y: 7 } ] }, 'smelter', 6, 7, calm ).colony.sites.length, 0 );
		let c = rich( 3 );
		// Small things are still there at once.
		let r = R.build( c, 'drill', 2, 7, calm );
		assert.ok( r.ok && ! r.due && r.colony.places.length === 1 );
		assert.equal( R.buildMs( 'solar' ), 0 );
		assert.equal( R.buildMs( 'beacon' ), 0 );
		assert.equal( R.buildMs( 'smelter' ), 2 * 60000 );
		assert.equal( R.buildMs( 'spaceport' ), 30 * 60000 );
		// A smelter is a site first: it holds its plot, counts for what needs one, and makes nothing.
		r = R.build( r.colony, 'smelter', 6, 7, calm );
		assert.ok( r.ok );
		assert.equal( r.due, calm + 2 * 60000 );
		c = r.colony;
		assert.deepEqual( c.sites, [ { k: 'smelter', x: 6, y: 7, due: calm + 2 * 60000 } ] );
		assert.equal( c.places.length, 1 );
		assert.equal( R.buildBlock( c, 'smelter', 6, 7 ), 'taken' );
		assert.ok( ! R.openPlots( c ).some( plot => plot.x === 6 && plot.y === 7 ) );
		assert.ok( R.litAt( c, 6, 7 ) );
		assert.equal( R.missingBuilding( c, 'workshop' ), undefined );
		assert.deepEqual( R.readColony( R.tidy( c, calm ) ).sites, c.sites );
		const steel = R.runColony( { ...c, stock: { ...c.stock, steel: 0 } }, calm + 60000 ).stock.steel;
		assert.equal( steel, 0 );
		// Left alone, it's built when it's due, and works from then.
		const later = R.runColony( { ...c, stock: { ...c.stock, steel: 0 } }, calm + 4 * 60000 );
		assert.deepEqual( later.sites, [] );
		assert.ok( later.places.some( place => place.k === 'smelter' ) );
		assert.ok( later.stock.steel > 0 && later.stock.steel < R.runColony( { ...c, sites: [], places: [ ...c.places, { k: 'smelter', x: 6, y: 7 } ], stock: { ...c.stock, steel: 0 } }, calm + 4 * 60000 ).stock.steel );
		// Driven out to with materials, it's done there and then, and pays.
		r = R.supply( c, 6, 7, calm + 30000 );
		assert.ok( r.ok );
		assert.equal( r.pay, R.supplyPay( 'smelter' ) );
		assert.equal( r.kind, 'smelter' );
		assert.equal( r.colony.stock.cash, c.stock.cash + r.pay );
		assert.deepEqual( r.colony.sites, [] );
		assert.ok( r.colony.places.some( place => place.k === 'smelter' ) );
		assert.equal( R.supply( r.colony, 6, 7, calm + 40000 ).reason, 'none' );
		// A site taken down gives half back, like a building.
		const down = R.remove( c, 6, 7, calm + 1000 );
		assert.ok( down.ok && down.back.cash === 60 && ! down.colony.sites.length );
		// (The rules from before the plan build at once, as they did.)
		assert.equal( R.build( { ...newColony( calm ), stock: c.stock, places: [ { k: 'drill', x: 2, y: 7 } ] }, 'smelter', 6, 6, calm ).colony.sites.length, 0 );

	} );

	test( 'expeditions: a far place is dark till you drive out to it (or send a survey team)', () => {

		let c = rich( 2 );
		const basin = R.districtOf( 'basin' );
		assert.ok( basin.far && ! R.districtOf( 'flat' ).far );
		assert.equal( R.reached( c, basin ), false );
		assert.equal( R.reached( c, R.districtOf( 'rim' ) ), true );
		assert.ok( ! R.openPlots( c ).some( plot => plot.d === 'basin' ) );
		assert.equal( R.buildBlock( c, 'habitat', 3, 11 ), 'far' );
		// Only the places of your level show a flag.
		assert.deepEqual( R.farOpen( rich( 1 ) ).map( one => one.id ), [ 'pocket' ] );
		assert.ok( R.farOpen( c ).some( one => one.id === 'basin' ) && ! R.farOpen( c ).some( one => one.id === 'pit' ) );
		assert.equal( R.explore( rich( 1 ), 'basin', calm ).reason, 'level' );
		assert.equal( R.explore( c, 'flat', calm ).reason, 'bad' );
		let r = R.explore( c, 'basin', calm );
		assert.ok( r.ok );
		assert.equal( r.reward, R.EXPLORE_PAY );
		assert.equal( r.colony.stock.cash, c.stock.cash + R.EXPLORE_PAY );
		assert.equal( R.explore( r.colony, 'basin', calm ).reason, 'done' );
		c = r.colony;
		// All of it is lit, and its plots open.
		for ( const plot of R.PLOTS.filter( plot => plot.d === 'basin' ) ) assert.ok( R.litAt( c, plot.x, plot.y ), plot.id );
		assert.ok( R.openPlots( c ).some( plot => plot.d === 'basin' && plot.k === 'habitat' ) );
		assert.equal( R.buildBlock( c, 'habitat', 3, 11 ), null );
		assert.deepEqual( R.readColony( R.tidy( c, calm ) ).explored, [ 'basin' ] );
		// A survey team costs, and pays nothing.
		r = R.explore( c, 'works', calm, true );
		assert.ok( r.ok && r.reward === 0 );
		assert.equal( r.colony.stock.cash, c.stock.cash - R.surveyCost( R.districtOf( 'works' ) ) );
		assert.equal( R.explore( { ...c, stock: { ...c.stock, cash: 10 } }, 'works', calm, true ).reason, 'cost' );
		// A colony that built out there before exploring has been there.
		assert.ok( R.reached( { ...rich( 2 ), places: [ { k: 'glassworks', x: 12, y: 4 } ] }, R.districtOf( 'works' ) ) );
		// Every far place can be reached at some level, and every plot of the plan is in a place.
		for ( const one of R.DISTRICTS ) assert.ok( ! one.far || ( one.far >= 1 && one.far <= 12 ), one.id );
		assert.ok( R.GOALS.some( goal => goal.id === 'explore' && goal.done( c ) && ! goal.done( rich( 2 ) ) ) );

	} );

	test( 'things happen out on the plain: one event at a time, paid once for driving to it', () => {

		const fresh = R.newColony( calm );
		assert.equal( R.eventAt( fresh, calm ), null );
		const c = { ...rich( 3 ), hauled: 1, places: [ { k: 'solar', x: 3, y: 3 }, { k: 'drill', x: 2, y: 7 }, { k: 'smelter', x: 6, y: 7 } ] };
		const seen = {};
		let quiet = 0;
		for ( let i = 0; i < 200; i ++ ) {

			const at = calm + i * R.EVENT_EVERY + 1000;
			const event = R.eventAt( c, at );
			if ( ! event ) {

				quiet ++;
				continue;

			}
			seen[ event.k ] = ( seen[ event.k ] ?? 0 ) + 1;
			assert.deepEqual( R.eventAt( c, at + R.EVENT_EVERY / 2 ), event );
			assert.equal( event.until, ( event.id + 1 ) * R.EVENT_EVERY );
			assert.ok( Number.isFinite( event.east ) && Number.isFinite( event.north ) );
			const far = Math.hypot( event.east, event.north );
			if ( event.k === 'repair' ) assert.ok( c.places.some( place => place.x === event.place.x && place.y === event.place.y ) );
			else assert.ok( far >= 259 && far <= 641, String( far ) );
			assert.ok( Object.values( event.pay ).every( n => n > 0 ) );

		}
		assert.deepEqual( Object.keys( seen ).sort(), [ 'meteor', 'pod', 'repair', 'rover' ] );
		assert.ok( quiet > 20 && quiet < 90, String( quiet ) );
		// Claimed once, it's gone till the next.
		const at = calm + [ ...Array( 50 ).keys() ].find( i => R.eventAt( c, calm + i * R.EVENT_EVERY )?.k === 'pod' ) * R.EVENT_EVERY;
		const event = R.eventAt( c, at );
		assert.equal( R.claimEvent( c, event.id + 1, at ).reason, 'gone' );
		const r = R.claimEvent( { ...c, at, stock: { ...c.stock, steel: 0 } }, event.id, at );
		assert.ok( r.ok );
		assert.equal( r.colony.stock.cash, c.stock.cash + event.pay.cash );
		assert.equal( r.colony.stock.steel, event.pay.steel );
		assert.equal( R.eventAt( r.colony, at ), null );
		assert.equal( R.claimEvent( r.colony, event.id, at ).reason, 'gone' );
		assert.deepEqual( R.readColony( R.tidy( r.colony, at ) ).events, [ event.id ] );
		// A bigger colony's events pay more.
		assert.ok( R.eventAt( { ...c, spent: R.LEVELS[ 5 ].from }, at ).pay.cash > event.pay.cash );

	} );

	test( 'colonists ask for things by name, and pay toward them when you build it', () => {

		// (Not till the guide's done and the colony's a Base.)
		assert.equal( R.wishNow( { ...rich( 3 ), people: 4 }, calm ), null );
		assert.equal( R.wishNow( { ...rich( 2 ), people: 4, goals: R.GOALS.map( goal => goal.id ) }, calm ), null );
		let c = { ...rich( 3 ), goals: R.GOALS.map( goal => goal.id ) };
		assert.equal( R.wishNow( c, calm ), null );
		c.people = 4;
		c.stock.oxygen = c.stock.food = 1e6;
		const wish = R.wishNow( c, calm );
		assert.ok( wish && R.FOLK.includes( wish.who ) && wish.why && wish.pay >= 30 );
		assert.ok( R.openPlots( c ).some( plot => plot.k === wish.k ) );
		assert.ok( ( R.kindOf( wish.k ).level ?? 1 ) <= 3 );
		// The same wish while it's open, whatever else you build.
		const other = R.openPlots( c ).find( plot => plot.k !== wish.k && ! R.buildBlock( c, plot.k, plot.x, plot.y ) );
		let r = R.build( c, other.k, other.x, other.y, calm + 1000 );
		assert.ok( r.ok && ! r.wish );
		assert.deepEqual( R.wishNow( r.colony, calm + 2000 ), wish );
		// Build it, and they pay.
		const colony = { ...r.colony, places: [ ...r.colony.places, { k: 'drill', x: 1, y: 8 }, { k: 'habitat', x: 4, y: 8 }, { k: 'digger', x: 7, y: 8 } ] };
		const plot = R.openPlots( colony ).find( one => one.k === wish.k );
		assert.equal( R.buildBlock( colony, plot.k, plot.x, plot.y ), null );
		r = R.build( colony, plot.k, plot.x, plot.y, calm + 3000 );
		assert.ok( r.ok );
		assert.deepEqual( r.wish, wish );
		const before = R.runColony( colony, calm + 3000 ).stock.cash;
		assert.ok( Math.abs( r.colony.stock.cash - ( before - R.kindOf( plot.k ).cost.cash + wish.pay ) ) < 1e-6 );
		assert.equal( R.wishNow( r.colony, calm + 4000 ), null );
		assert.ok( R.wishNow( r.colony, calm + R.WISH_EVERY + 4000 ) );
		assert.deepEqual( R.readColony( R.tidy( r.colony, calm ) ).wishes, [ wish.id ] );
		// Every building a colonist could ask for has its line.
		for ( let i = 0; i < 60; i ++ ) assert.ok( R.wishNow( { ...rich( 6 ), people: 5, goals: R.GOALS.map( goal => goal.id ), explored: [ 'basin', 'works', 'cut', 'pit' ] }, calm + i * R.WISH_EVERY )?.why );

	} );

	test( 'the big projects: a monument, a garden dome, rail stations', () => {

		for ( const id of [ 'monument', 'dome', 'rail' ] ) assert.ok( R.kindOf( id ).cost.cash >= 3000 && R.PLOTS.some( plot => plot.k === id ) );
		assert.equal( R.PLOTS.filter( plot => plot.k === 'rail' ).length, 4 );
		let c = { ...rich( 6 ), explored: [ 'basin', 'works' ] };
		c.places = [ { k: 'habitat', x: 4, y: 8 }, { k: 'digger', x: 13, y: 4 }, { k: 'digger', x: 7, y: 7 }, { k: 'greenhouse', x: 4, y: 11 } ];
		const tax = place => R.effectsOf( c, place ).filter( ( [ , what ] ) => /monument|dome|rail/.test( what ) ).map( ( [ n ] ) => n );
		assert.deepEqual( tax( c.places[ 0 ] ), [] );
		c.places.push( { k: 'monument', x: 6, y: 5 } );
		assert.deepEqual( tax( c.places[ 0 ] ), [ 10 ] );
		c.places.push( { k: 'dome', x: 7, y: 12 } );
		assert.deepEqual( tax( c.places[ 0 ] ), [ 10, 30 ] );
		assert.deepEqual( tax( c.places[ 3 ] ), [ 15 ] );
		// A station helps the diggers of its own place only.
		c.places.push( { k: 'rail', x: 11, y: 4 } );
		assert.deepEqual( tax( c.places[ 1 ] ), [ 25 ] );
		assert.deepEqual( tax( c.places[ 2 ] ), [] );
		const ore = colony => R.runColony( { ...colony, stock: { ...colony.stock, ore: 0, cash: 0 }, places: [ ...colony.places, { k: 'reactor', x: 8, y: 4 }, { k: 'yard', x: 8, y: 6, mk: 10 } ] }, calm + H / 10 ).stock.ore;
		assert.ok( ore( c ) > ore( { ...c, places: c.places.filter( place => place.k !== 'rail' ) } ) * 1.1 );
		// One monument, one dome.
		assert.equal( R.buildBlock( c, 'monument', 6, 5 ), 'taken' );
		assert.ok( ! R.openPlots( c ).some( plot => plot.k === 'dome' || plot.k === 'monument' ) );

	} );

	test( 'a calm game: the new things come one at a time, and an old colony can move onto the plan or start over', () => {

		// One flag at a time, and none till the guide asks for one.
		assert.deepEqual( R.farShown( rich( 2 ) ), [] );
		const asked = { ...rich( 2 ), goals: R.GOALS.slice( 0, R.GOALS.findIndex( goal => goal.id === 'explore' ) ).map( goal => goal.id ) };
		assert.equal( R.farShown( asked ).length, 1 );
		assert.ok( R.farOpen( asked ).length > 1 );
		assert.equal( R.farShown( { ...asked, explored: R.farShown( asked ).map( one => one.id ) } ).length, 1 );
		// Nothing happens on the plain till the colony's a Base.
		for ( let i = 0; i < 20; i ++ ) assert.equal( R.eventAt( { ...rich( 2 ), hauled: 3 }, calm + i * R.EVENT_EVERY ), null );
		// A colony from before the plan: its buildings move to plots of their kind, Mk and all.
		const old = { ...rich( 3 ), zones: { '1,1': 'i' }, places: [ { k: 'solar', x: 6, y: 6, mk: 2 }, { k: 'solar', x: 3, y: 3 }, { k: 'drill', x: 2, y: 8 }, { k: 'depot', x: 7, y: 3 }, { k: 'habitat', x: 0, y: 0 } ] };
		assert.deepEqual( R.offPlan( old ).map( place => place.k ), [ 'solar', 'depot', 'habitat' ] );
		const r = R.replan( old, calm );
		assert.ok( r.ok );
		assert.equal( r.moved, 2 );
		// (A depot has no plot: it stays standing where it was, nothing taken down or refunded.)
		assert.equal( r.stay, 1 );
		assert.deepEqual( R.offPlan( r.colony ).map( place => [ place.k, place.x, place.y ] ), [ [ 'depot', 7, 3 ] ] );
		assert.deepEqual( R.movable( r.colony ), [] );
		assert.deepEqual( r.colony.zones, old.zones );
		assert.ok( r.colony.places.some( place => place.k === 'solar' && place.mk === 2 && R.plotAt( place.x, place.y ).k === 'solar' ) );
		assert.ok( r.colony.places.some( place => place.k === 'solar' && place.x === 3 && place.y === 3 ) );
		assert.equal( new Set( r.colony.places.map( place => `${ place.x },${ place.y }` ) ).size, 5 );
		assert.equal( r.colony.stock.cash, old.stock.cash );
		assert.equal( r.colony.spent, old.spent );
		assert.equal( R.replan( r.colony, calm ).reason, 'none' );
		// Or a clean start.
		const again = R.restart( { ...old, exported: 40 }, calm + 5 ).colony;
		assert.deepEqual( again.places, [] );
		assert.equal( again.stock.cash, R.START.cash );
		assert.equal( again.exported, 40 );

	} );

	test( 'the Worker: exploring, supplying a site, an event', async () => {

		const base = d1();
		const me = player( base );
		await call( postColony, base, me, calm );
		let res = await call( exploreColony, base, { ...me, district: 'pocket' }, calm + 1000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.equal( res.body.reward, R.EXPLORE_PAY );
		assert.deepEqual( res.body.colony.explored, [ 'pocket' ] );
		assert.equal( ( await call( exploreColony, base, { ...me, district: 'pocket' }, calm + 2000 ) ).body.reason, 'done' );
		assert.equal( ( await call( exploreColony, base, { ...me, district: 'basin', paid: true }, calm + 2500 ) ).body.reason, 'level' );
		assert.equal( ( await call( exploreColony, base, { ...me, district: 7 }, calm + 2600 ) ).status, 400 );
		await call( buildColony, base, { ...me, kind: 'drill', x: 2, y: 7 }, calm + 3000 );
		res = await call( buildColony, base, { ...me, kind: 'smelter', x: 6, y: 7 }, calm + 4000 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.deepEqual( res.body.colony.sites, [] );
		assert.equal( ( await call( supplyColony, base, { ...me, x: 6, y: 7 }, calm + 6000 ) ).body.reason, 'none' );
		assert.equal( ( await call( supplyColony, base, { ...me, x: 'a', y: 7 }, calm + 6000 ) ).status, 400 );
		assert.equal( ( await call( eventColony, base, { ...me, event: 1 }, calm + 7000 ) ).body.reason, 'gone' );
		assert.equal( ( await call( eventColony, base, { ...me, event: 'x' }, calm + 7000 ) ).status, 400 );
		assert.equal( ( await call( replanColony, base, me, calm + 8000 ) ).body.reason, 'none' );
		assert.equal( ( await call( restartColony, base, me, calm + 9000 ) ).status, 400 );
		res = await call( restartColony, base, { ...me, sure: true }, calm + 9500 );
		assert.equal( res.status, 200, JSON.stringify( res.body ) );
		assert.deepEqual( res.body.colony.places, [] );

	} );

} );
