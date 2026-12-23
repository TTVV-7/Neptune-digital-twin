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
// Chapter 2, colonists (from level 2, an Outpost): habitats house them, and supply ships from Earth
// bring them (every SHIP_EVERY ms, ARRIVE at a time, while there are homes free, each with a kit of
// oxygen and food). Each breathes BREATHE oxygen and eats EAT food an hour, and pays TAX Mars dollars
// an hour: a colony's living income. Short of either, they leave (LEAVE an hour). Electrolysers
// split water into oxygen and greenhouses grow food; both need crew (colonists), and short of crew
// they run at the share there is. Earth posts orders (every ORDER_EVERY ms, the same for everyone):
// deliver so much of something before the next lot for more than the market pays.
//
// Plain data and small functions, nothing of three.js or the browser, so the Worker uses them too
// (worker/drive/colony.js): it keeps each colony, runs it to the moment it's asked, and does every
// build and unload itself, the page only asking.
//
// How it stays fair (stage 1 pays no coins, but it's still the same game on every device):
// - What the colony makes is worked out from the Worker's clock (runColony), in steps, power and
//   storms and stores and all, up to RUN_MOST hours away.
// - A haul of ore is unloaded only if it could have been driven: the rocks named, from the quarry round
//   them all and back, at the fastest a car goes (FASTEST), in no less time than since the last
//   unload; each rock once in REGROW; at most a truck bed's worth.

const RAD = Math.PI / 180;
export const MARS_RADIUS = 3389500;
export const HOUR = 3600 * 1000;

// The colony's middle (its lander, the HQ): the flattest 220 m square within 3 km of the Jezero
// Drift course (arena-rules.js), searched on the game's own heights (body-height.js): no step
// steeper than 1.4°, 2 m from its lowest to highest.
export const COLONY = { world: 'mars', lat: 18.4812, lon: 77.56142 };
// The ride you haul ore in there (mars-colony.js's COLONY_TRUCK). Not one the pickers offer, so not in
// catalog.js: the boards take its runs (worker/drive/scores.js), the rooms show another in its place.
export const ORE_TRUCK = { id: 'colony-ore-truck', name: 'Mars ore hauler' };
// The grid: SIZE cells a side, each CELL m square, the colony's middle at its middle; x counts east,
// y north, from its south-west cell (0, 0).
export const GRID = { size: 10, cell: 14 };
// The HQ (the lander you came in) fills the middle four cells; its unloading bay is round it.
// (`store`: what it holds of each thing, before any store building.)
export const HQ = { x: 4, y: 4, w: 2, h: 2, power: 4, store: 300, reach: 24 };

// The redesign (Tom, 2026-12-19: "more freeform... like you're exploring and you're finding things"):
// the plain round the lander is WORLD's cells a side (still CELL m squares under the hood, never
// drawn but while placing), most of it dark. You build only on lit ground: LIGHT cells round the
// lander, BEACON_LIGHT round each beacon you put up (a beacon goes on lit ground too, so the base
// spreads out from the lander, beacon by beacon), and any land bought before the redesign.
export const WORLD = { lo: - 10, hi: 19 };
export const LIGHT = 4.6;
export const BEACON_LIGHT = 3.6;
// A place explored is lit this far past its edge.
export const EXPLORE_LIGHT = 0.8;
// Under the plain, deposits: buried ice (drills go only on it) and ore veins (diggers go only on
// them). Light shows what's under it; one out in the dark has to be found, by driving out to it
// (within SCOUT_RANGE m of its middle, the page asks the Worker to note it: scout, SCOUT_PAY for each)
// or by lighting it. The first two ice patches and the first ore vein are in the lander's light.
export const DEPOSITS = [
	{ id: 'ice-home', res: 'ice', cells: [ [ 1, 7 ], [ 2, 7 ], [ 1, 8 ], [ 2, 8 ] ] },
	{ id: 'ice-east', res: 'ice', cells: [ [ 7, 1 ], [ 8, 1 ], [ 8, 2 ] ] },
	{ id: 'ore-home', res: 'ore', cells: [ [ 7, 7 ], [ 8, 7 ], [ 7, 8 ] ] },
	{ id: 'ice-crater', res: 'ice', cells: [ [ - 1, - 1 ], [ - 1, 0 ], [ - 2, - 2 ] ] },
	{ id: 'ice-ridge', res: 'ice', cells: [ [ 10, 8 ], [ 10, 9 ], [ 11, 9 ] ] },
	{ id: 'ice-gully', res: 'ice', cells: [ [ - 2, 11 ], [ - 3, 11 ] ] },
	{ id: 'ice-flat', res: 'ice', cells: [ [ 12, - 3 ], [ 11, - 3 ] ] },
	{ id: 'ice-dune', res: 'ice', cells: [ [ - 7, 6 ], [ - 7, 7 ], [ - 6, 7 ], [ - 8, 7 ] ] },
	{ id: 'ice-far', res: 'ice', cells: [ [ 15, 14 ], [ 16, 14 ], [ 16, 15 ] ] },
	{ id: 'ice-north', res: 'ice', cells: [ [ 4, 16 ], [ 5, 16 ], [ 5, 17 ], [ 4, 17 ] ] },
	{ id: 'ice-south', res: 'ice', cells: [ [ - 4, - 8 ], [ - 3, - 8 ], [ - 4, - 7 ] ] },
	{ id: 'ore-mound', res: 'ore', cells: [ [ 13, 3 ], [ 14, 3 ], [ 14, 4 ], [ 13, 4 ] ] },
	{ id: 'ore-west', res: 'ore', cells: [ [ - 4, 4 ], [ - 5, 4 ], [ - 5, 5 ] ] },
	{ id: 'ore-south', res: 'ore', cells: [ [ 3, - 5 ], [ 4, - 5 ], [ 4, - 6 ], [ 3, - 6 ] ] },
	{ id: 'ore-east', res: 'ore', cells: [ [ 17, 10 ], [ 17, 11 ], [ 18, 11 ] ] },
	{ id: 'ore-far', res: 'ore', cells: [ [ - 8, 15 ], [ - 7, 15 ], [ - 7, 16 ] ] },
	{ id: 'ore-cut', res: 'ore', cells: [ [ 10, - 8 ], [ 11, - 8 ], [ 11, - 7 ] ] },
];
export const SCOUT_RANGE = 40;
export const SCOUT_PAY = 25;
const DEPOSIT_AT = new Map( DEPOSITS.flatMap( one => one.cells.map( ( [ x, y ] ) => [ `${ x },${ y }`, one ] ) ) );
export const depositAt = ( x, y ) => DEPOSIT_AT.get( `${ x },${ y }` ) ?? null;
export const depositOf = id => DEPOSITS.find( one => one.id === id ) ?? null;
// All the ice cells (drawn, and where drills go).
export const ICE = DEPOSITS.filter( one => one.res === 'ice' ).flatMap( one => one.cells );
export const isIce = ( x, y ) => depositAt( x, y )?.res === 'ice';
export const isOre = ( x, y ) => depositAt( x, y )?.res === 'ore';
// A deposit's middle, m east and north of the HQ.
export function depositMiddle( one ) {

	const sum = one.cells.reduce( ( at, [ x, y ] ) => ( { x: at.x + x, y: at.y + y } ), { x: 0, y: 0 } );
	return cellMiddle( sum.x / one.cells.length, sum.y / one.cells.length );

}

// What a new colony has: a lander with some steel in its hold, and some Mars dollars.
export const START = { seeds: 0, chips: 0, electronics: 0, plastics: 0, parts: 0, glass: 0, cash: 350, water: 0, ore: 0, steel: 100, oxygen: 0, food: 0, fuel: 0, metals: 0, science: 0, terra: 0 };
// The stored things (not the dollars, which no store holds).
export const RESOURCES = [
	{ id: 'steel', icon: '🔩', name: 'Steel' },
	{ id: 'ore', icon: '🪨', name: 'Ore' },
	{ id: 'water', icon: '💧', name: 'Water' },
	// (From level 2, `from`.)
	{ id: 'oxygen', icon: '🫧', name: 'Oxygen', from: 2 },
	{ id: 'food', icon: '🥬', name: 'Food', from: 2 },
	// (Chapter 3: fuel from the methane plant; chapter 4: rare metals from the canyon mine.)
	{ id: 'fuel', icon: '⛽', name: 'Methane fuel', from: 4 },
	{ id: 'metals', icon: '💎', name: 'Rare metals', from: 10 },
	{ id: 'seeds', icon: '🌱', name: 'Seeds', from: 2, goods: true },
	{ id: 'chips', icon: '💾', name: 'Chips', from: 5, goods: true },
	{ id: 'electronics', icon: '🔌', name: 'Electronics', from: 5, goods: true },
	{ id: 'plastics', icon: '🧪', name: 'Plastics', from: 4, goods: true },
	{ id: 'parts', icon: '⚙️', name: 'Parts', from: 3, goods: true },
	{ id: 'glass', icon: '🪟', name: 'Glass', from: 2, goods: true },
];
// Kept with no store's limit, and never sold: research points (the lab's) and terraforming gas
// (the terraformers', given to the shared meter).
export const POINTS = [
	{ id: 'science', icon: '🔬', name: 'Research', from: 6 },
	{ id: 'terra', icon: '🌍', name: 'Terraforming gas', from: 12 },
];
const UNCAPPED = new Set( POINTS.map( one => one.id ) );
export const MONEY = { id: 'cash', icon: '💵', name: 'Mars dollars' };
// What Earth pays for each (Mars dollars apiece).
export const PRICES = { electronics: 95, plastics: 14, parts: 18, glass: 9, steel: 6, water: 2, ore: 1, oxygen: 2, food: 3, fuel: 4, metals: 25 };
// The most sold at once.
export const SELL_MOST = 10000;

// A cost as words: "$50 🔩10".
export function costText( cost, share = 1 ) {

	const icon = id => [ ...RESOURCES, ...POINTS ].find( res => res.id === id )?.icon ?? id;
	return Object.entries( cost ).map( ( [ id, n ] ) => id === 'cash' ? `$${ Math.floor( n * share ).toLocaleString( 'en-US' ) }` : `${ icon( id ) }${ Math.floor( n * share ).toLocaleString( 'en-US' ) }` ).join( ' ' );

}

// The buildings: cost (Mars dollars, steel, and some water), power made (`power`, solar's cut by storms) or used
// (`use`), what each makes and takes an hour at full power, and how much each store holds more.
export const KINDS = [
	{ id: 'solar', name: 'Solar array', icon: '🔆', cost: { cash: 50, steel: 10 }, power: 6, solar: true, does: 'Makes 6 power. Dust storms cut it' },
	{ id: 'drill', name: 'Ice drill', icon: '🧊', cost: { cash: 45, steel: 10 }, use: 3, makes: { water: 90 }, ice: true, does: '1.5 water/min. Only on ice' },
	{ id: 'beacon', name: 'Beacon', icon: '📡', cost: { cash: 60, steel: 12 }, use: 1, light: true, free: true, does: 'Lights up the ground round it, so you can build there, and shows what\'s under it' },
	{ id: 'smelter', name: 'Smelter', icon: '🏭', cost: { cash: 120, steel: 25 }, use: 5, takes: { ore: 240, water: 60 }, makes: { steel: 120 }, does: 'Turns 4 ore and 1 water into 2 steel/min' },
	{ id: 'digger', name: 'Regolith digger', icon: '⛏️', cost: { cash: 75, steel: 30 }, use: 4, makes: { ore: 120 }, vein: true, does: 'Digs 2 ore/min by itself. Only on an ore vein' },
	// The stores (Tom, 2026-12-19: "storage, you have to do like per type"): each holds more of its own things.
	{ id: 'tank', name: 'Water tank', icon: '🛢️', cost: { cash: 40, steel: 12 }, holds: { water: 500 }, does: 'Holds 500 more water' },
	{ id: 'yard', name: 'Ore yard', icon: '🪨', cost: { cash: 35, steel: 8 }, holds: { ore: 500 }, does: 'Holds 500 more ore' },
	{ id: 'rack', name: 'Steel rack', icon: '🔩', cost: { cash: 45, steel: 15 }, holds: { steel: 400 }, does: 'Holds 400 more steel' },
	{ id: 'gastank', name: 'Gas tanks', icon: '🫧', level: 2, cost: { cash: 70, steel: 20 }, holds: { oxygen: 400, fuel: 300 }, does: 'Holds 400 more oxygen and 300 more fuel' },
	{ id: 'pantry', name: 'Food store', icon: '🥫', level: 2, cost: { cash: 60, steel: 15 }, holds: { food: 400, seeds: 200 }, does: 'Holds 400 more food and 200 more seeds' },
	{ id: 'warehouse', name: 'Warehouse', icon: '🏬', level: 3, cost: { cash: 160, steel: 40 }, holds: { glass: 300, parts: 300, plastics: 300, electronics: 200, chips: 200, metals: 300 }, does: 'Holds 300 more of each made good and rare metals' },
	// (Before the stores, one depot held more of everything; there are still some, but no new ones.)
	{ id: 'depot', name: 'Storage depot', icon: '📦', cost: { cash: 50, steel: 20 }, store: 300, retired: true, does: 'Every store holds 300 more' },
	{ id: 'reactor', name: 'Fission reactor', icon: '☢️', level: 3, cost: { cash: 300, steel: 90, water: 30 }, power: 25, does: 'Makes 25 power, storm or no storm' },
	// Chapter 2 (`level`: from which colony level).
	{ id: 'habitat', name: 'Habitat', icon: '🏠', level: 2, cost: { cash: 120, steel: 25 }, use: 1, homes: 6, does: 'Homes for 6 colonists. Each pays $24/h employed or $12/h between jobs, and breathes and eats' },
	{ id: 'electrolyser', name: 'Oxygen plant', icon: '🫧', level: 2, cost: { cash: 150, steel: 30 }, use: 4, crew: 2, takes: { water: 10 }, makes: { oxygen: 20 }, does: 'Splits 10 water an hour into 20 oxygen. Needs 2 crew' },
	{ id: 'greenhouse', name: 'Greenhouse', icon: '🥬', level: 2, cost: { cash: 140, steel: 25, water: 20 }, use: 3, crew: 2, takes: { water: 6 }, makes: { food: 16 }, does: 'Grows 16 food an hour from 6 water. 2 crew. Optional Earth seeds add 8 food/h per seed' },
	{ id: 'glassworks', name: 'Glassworks', icon: '🪟', level: 2, cost: { cash: 170, steel: 35 }, use: 4, takes: { ore: 60 }, makes: { glass: 30 }, does: '2 ore → 1 glass every 2 min' },
	{ id: 'workshop', name: 'Parts workshop', icon: '⚙️', level: 3, cost: { cash: 250, steel: 50 }, use: 3, takes: { steel: 30 }, makes: { parts: 15 }, does: '2 steel → 1 part every 4 min' },
	{ id: 'pilot', name: 'Methane still', icon: '⛽', level: 4, cost: { cash: 360, steel: 65, glass: 10 }, use: 4, takes: { water: 12 }, makes: { fuel: 6 }, does: '12 water → 6 methane fuel/h' },
	{ id: 'plastics', name: 'Plastics plant', icon: '🧪', level: 4, cost: { cash: 450, steel: 80, parts: 10 }, use: 4, takes: { fuel: 6, water: 12 }, makes: { plastics: 30 }, does: '0.1 fuel + 0.2 water → 0.5 plastics/min' },
	{ id: 'fab', name: 'Electronics fab', icon: '🔌', level: 5, cost: { cash: 750, steel: 110, glass: 20, parts: 15 }, use: 5, takes: { parts: 12, plastics: 12, chips: 12 }, makes: { electronics: 12 }, does: '1 part + 1 plastic + 1 Earth chip → 1 electronics every 5 min' },
	// Chapter 3 (`tech`: needs that research first; `one`: one a colony).
	{ id: 'lab', name: 'Research lab', icon: '🔬', level: 6, cost: { glass: 30, electronics: 4, cash: 900, steel: 140 }, use: 6, crew: 3, makes: { science: 5 }, does: '5 research points an hour, for the research tree. Needs 3 crew' },
	{ id: 'silo', name: 'Big silo', icon: '🛢️', level: 6, cost: { glass: 15, cash: 700, steel: 160 }, store: 600, retired: true, does: 'Every store holds 600 more' },
	{ id: 'methane', name: 'Methane plant', icon: '⛽', level: 6, tech: 'sabatier', cost: { parts: 20, cash: 1200, steel: 180 }, use: 5, crew: 2, takes: { water: 12 }, makes: { fuel: 10 }, does: 'Turns 12 water an hour into 10 rocket fuel. Needs 2 crew' },
	{ id: 'hauler', name: 'Auto-hauler', icon: '🚛', level: 7, tech: 'robots', cost: { parts: 30, electronics: 5, cash: 1500, steel: 220 }, use: 4, makes: { ore: 600 }, does: 'A robot truck that brings 10 ore/min from the quarry' },
	{ id: 'exchange', name: 'Siltbell trading post', icon: '🤝', friendship: 30, cost: { cash: 350, steel: 60 }, use: 2, crew: 2, takes: { ore: 24, water: 12 }, makes: { metals: 2, science: 2 }, does: 'Trades 24 ore and 12 water per hour for 2 crystal metals and 2 science' },
	// Chapter 5.
	{ id: 'spaceport', name: 'Spaceport', icon: '🚀', level: 11, one: true, cost: { glass: 150, parts: 100, electronics: 40, cash: 20000, steel: 2500, metals: 200 }, use: 10, does: 'Launches rare metals to Earth for coins (your account\'s, for the garage), and fuel runs to the outposts cost less' },
	// The big projects (Tom, 2026-12-19: "I kind of want to expand"): somewhere for a rich colony's money to go.
	{ id: 'monument', name: 'Founders\' monument', icon: '🗿', level: 4, one: true, cost: { cash: 4000, steel: 300, glass: 60 }, does: 'A landmark for the first to land here. Every home pays 10% more rent' },
	{ id: 'rail', name: 'Rail station', icon: '🚆', level: 5, cost: { cash: 3000, steel: 500, parts: 40 }, use: 3, does: 'A rail line to the lander. Diggers, drills and smelters in its place make 25% more' },
	{ id: 'dome', name: 'Garden dome', icon: '⛲', level: 5, one: true, cost: { cash: 6000, steel: 700, glass: 150 }, use: 6, does: 'A park under glass. Every home pays 30% more rent, and greenhouses grow 15% more' },
	{ id: 'terraformer', name: 'Terraformer', icon: '🌍', level: 12, tech: 'atmosphere', cost: { parts: 60, electronics: 20, cash: 8000, steel: 900, metals: 120 }, use: 8, takes: { water: 20, fuel: 4 }, makes: { terra: 10 }, does: 'Turns 20 water and 4 fuel an hour into 10 terraforming gas, for the shared meter that warms all of Mars' },
];
// The buildings that turn one thing into another, in the order they get first go at what they take.
const FACTORIES = [ 'glassworks', 'workshop', 'pilot', 'plastics', 'fab' ];
const CONVERTERS = [ 'exchange', 'greenhouse', 'electrolyser', 'methane', 'terraformer', 'smelter', ...FACTORIES ];
const KIND = new Map( KINDS.map( kind => [ kind.id, kind ] ) );
export const kindOf = id => KIND.get( id ) ?? null;
// --- The master plan (Tom, 2026-12-19: "almost have a city planner built in. I don't think you
// should have the option of where things go. It should be kind of preset"). The ground has named
// places (a crater with thick ice, a sunny rim, a sheltered basin), and each has its plots: what
// goes on each is settled, and what the place adds to it. You choose when to build each, and when
// to upgrade it.
export const DISTRICTS = [
	{ id: 'flat', name: 'Landing Flat', icon: '🛬', x: 5, y: 5, r: 2.6, land: 'flat', does: 'Level ground by the lander: stores and workshops' },
	{ id: 'hollow', name: 'Frost Hollow', icon: '🧊', x: 1.5, y: 7.5, r: 2.3, land: 'crater', does: 'A shallow crater with thick ice under it' },
	{ id: 'vein', name: 'Rust Vein', icon: '⛏️', x: 7.5, y: 7.4, r: 2.2, land: 'scarp', does: 'An ore vein at the surface, with the smelter beside it' },
	{ id: 'rim', name: 'Sunrise Rim', icon: '🔆', x: 3.5, y: 2.6, r: 2.4, land: 'ridge', does: 'A low ridge clear of the dust: panels make more here' },
	{ id: 'springs', name: 'Cold Springs', icon: '💧', x: 7.4, y: 1.6, r: 2.2, land: 'crater', does: 'Ice in a small crater: fuel and plastics are made from it' },
	{ id: 'basin', far: 2, name: 'Shelter Basin', icon: '🏠', x: 4.4, y: 11.2, r: 3.4, land: 'basin', does: 'Low ground out of the wind and the radiation: homes and farms' },
	{ id: 'north', far: 3, name: 'Blue Crater', icon: '❄️', x: 4.5, y: 16.4, r: 2.4, land: 'crater', does: 'The biggest ice crater: water and air for the town' },
	{ id: 'works', far: 2, name: 'East Works', icon: '🏭', x: 12.6, y: 4.2, r: 3.2, land: 'flat', does: 'A hard flat beside the ore mound: glass and heavy industry' },
	{ id: 'ridge', far: 3, name: 'High Ridge', icon: '☀️', x: 11.6, y: 7.6, r: 1.9, land: 'ridge', does: 'The highest ground: the best sun of all' },
	{ id: 'cut', far: 2, name: 'West Cut', icon: '🪨', x: - 4.4, y: 4.6, r: 2.2, land: 'scarp', does: 'A rich vein in a dry gully' },
	{ id: 'dune', far: 3, name: 'Dune Hollow', icon: '🧊', x: - 6.8, y: 6.8, r: 2.2, land: 'crater', does: 'Deep ice under the dunes' },
	{ id: 'pit', far: 4, name: 'South Diggings', icon: '⛏️', x: 3.8, y: - 5.2, r: 2.4, land: 'scarp', does: 'Ore you can dig from a broad pit' },
	{ id: 'pocket', far: 1, name: 'Twin Pocket', icon: '🧊', x: - 1, y: - 0.4, r: 1.7, land: 'crater', does: 'Two small ice pockets' },
	{ id: 'plain', far: 6, name: 'Launch Plain', icon: '🚀', x: 14.6, y: 0.4, r: 2.4, land: 'flat', does: 'Wide and empty: the place to launch from' },
	{ id: 'vents', far: 8, name: 'Warm Vents', icon: '🌍', x: 15.4, y: 6.8, r: 2.2, land: 'basin', does: 'Old vents in the ground: the terraformers go here' },
];
// (`far`: out of the lander's light. It's found by driving out to it, from that colony level: explore.)
const DISTRICT = new Map( DISTRICTS.map( one => [ one.id, one ] ) );
export const districtOf = id => DISTRICT.get( id ) ?? null;
// [ district, kind, x, y, the place's bonus in percent ]. A plot's id is its kind and cell.
const plots = ( d, k, perk, ...cells ) => cells.map( ( [ x, y ] ) => ( { id: `${ k }:${ x },${ y }`, d, k, x, y, perk } ) );
export const PLOTS = [
	...plots( 'rim', 'solar', 15, [ 3, 3 ], [ 4, 3 ], [ 2, 3 ], [ 3, 2 ], [ 4, 2 ], [ 5, 3 ] ),
	...plots( 'hollow', 'drill', 10, [ 2, 7 ], [ 1, 7 ], [ 2, 8 ], [ 1, 8 ] ),
	...plots( 'hollow', 'tank', 0, [ 3, 8 ] ),
	...plots( 'hollow', 'electrolyser', 0, [ 3, 7 ] ),
	...plots( 'vein', 'digger', 10, [ 7, 7 ], [ 8, 7 ], [ 7, 8 ] ),
	...plots( 'vein', 'smelter', 0, [ 6, 7 ], [ 7, 6 ] ),
	...plots( 'vein', 'yard', 0, [ 8, 6 ] ),
	...plots( 'vein', 'rack', 0, [ 6, 8 ] ),
	...plots( 'vein', 'hauler', 0, [ 9, 7 ], [ 9, 8 ] ),
	...plots( 'flat', 'beacon', 0, [ 0, 5 ], [ 9, 5 ], [ 4, 9 ], [ 5, 0 ], [ 2, 1 ] ),
	...plots( 'flat', 'workshop', 0, [ 5, 7 ] ),
	...plots( 'flat', 'gastank', 0, [ 3, 6 ] ),
	...plots( 'flat', 'exchange', 0, [ 2, 5 ] ),
	...plots( 'flat', 'habitat', 0, [ 4, 8 ], [ 5, 9 ] ),
	...plots( 'flat', 'greenhouse', 0, [ 5, 8 ] ),
	...plots( 'flat', 'reactor', 0, [ 8, 4 ] ),
	...plots( 'springs', 'drill', 15, [ 7, 1 ], [ 8, 1 ], [ 8, 2 ] ),
	...plots( 'springs', 'pilot', 0, [ 7, 2 ] ),
	...plots( 'springs', 'plastics', 0, [ 6, 2 ] ),
	...plots( 'springs', 'fab', 0, [ 6, 1 ] ),
	...plots( 'springs', 'methane', 0, [ 9, 2 ] ),
	...plots( 'basin', 'habitat', 15, [ 3, 11 ], [ 5, 11 ], [ 3, 13 ], [ 5, 13 ], [ 6, 12 ], [ 2, 12 ] ),
	...plots( 'basin', 'greenhouse', 10, [ 4, 11 ], [ 4, 13 ], [ 6, 11 ], [ 6, 13 ] ),
	...plots( 'basin', 'pantry', 0, [ 4, 10 ], [ 5, 12 ] ),
	...plots( 'basin', 'lab', 0, [ 7, 10 ] ),
	...plots( 'north', 'drill', 25, [ 4, 16 ], [ 5, 16 ], [ 4, 17 ], [ 5, 17 ] ),
	...plots( 'north', 'electrolyser', 0, [ 3, 16 ] ),
	...plots( 'north', 'tank', 0, [ 6, 16 ] ),
	...plots( 'works', 'digger', 20, [ 13, 4 ], [ 13, 3 ], [ 14, 3 ], [ 14, 4 ] ),
	...plots( 'works', 'glassworks', 0, [ 12, 4 ] ),
	...plots( 'works', 'smelter', 0, [ 12, 3 ] ),
	...plots( 'works', 'warehouse', 0, [ 11, 5 ], [ 10, 4 ] ),
	...plots( 'works', 'reactor', 0, [ 11, 2 ] ),
	...plots( 'works', 'yard', 0, [ 14, 5 ] ),
	...plots( 'ridge', 'solar', 30, [ 11, 7 ], [ 12, 7 ], [ 11, 8 ], [ 12, 8 ] ),
	...plots( 'cut', 'digger', 25, [ - 4, 4 ], [ - 5, 4 ], [ - 5, 5 ] ),
	...plots( 'cut', 'smelter', 0, [ - 4, 5 ] ),
	...plots( 'cut', 'yard', 0, [ - 4, 6 ] ),
	...plots( 'dune', 'drill', 25, [ - 7, 6 ], [ - 6, 7 ], [ - 7, 7 ], [ - 8, 7 ] ),
	...plots( 'dune', 'tank', 0, [ - 5, 7 ] ),
	...plots( 'pocket', 'drill', 10, [ - 1, 0 ] ),
	...plots( 'pit', 'digger', 30, [ 3, - 5 ], [ 4, - 5 ], [ 4, - 6 ], [ 3, - 6 ] ),
	...plots( 'pit', 'smelter', 0, [ 5, - 5 ] ),
	...plots( 'pit', 'rack', 0, [ 5, - 4 ] ),
	...plots( 'plain', 'spaceport', 0, [ 14, 0 ] ),
	...plots( 'plain', 'gastank', 0, [ 15, - 1 ] ),
	...plots( 'flat', 'monument', 0, [ 6, 5 ] ),
	...plots( 'basin', 'dome', 0, [ 7, 12 ] ),
	...plots( 'vein', 'rail', 0, [ 8, 8 ] ),
	...plots( 'works', 'rail', 0, [ 11, 4 ] ),
	...plots( 'cut', 'rail', 0, [ - 3, 4 ] ),
	...plots( 'pit', 'rail', 0, [ 5, - 6 ] ),
	...plots( 'vents', 'terraformer', 0, [ 15, 6 ], [ 15, 7 ], [ 16, 7 ], [ 15, 8 ] ),
];
const PLOT_AT = new Map( PLOTS.map( plot => [ `${ plot.x },${ plot.y }`, plot ] ) );
export const plotAt = ( x, y ) => PLOT_AT.get( `${ x },${ y }` ) ?? null;
// Whether `colony` builds to the plan. (Every colony does; `plan: 0` is for the tests of the rules
// from before it, which put things where they like.)
export const planned = colony => colony?.plan !== 0;
// Everything standing or going up: the buildings and the building sites.
const raised = colony => colony.sites?.length ? [ ...colony.places, ...colony.sites ] : colony.places;
// Whether `colony` has been to district `one`: the near ones always, a far one once explored (or
// built in, by a colony from before there was exploring).
export const reached = ( colony, one ) => ! one?.far || ( colony?.explored ?? [] ).includes( one.id ) || ( colony?.places ?? [] ).some( place => PLOT_AT.get( `${ place.x },${ place.y }` )?.d === one.id );
// The plots `colony` could build on now or soon: not built on, and on lit ground.
// The plots `colony` could build on now or soon: on lit ground, not built on, and for a building of
// its level or the next (the later ones stay off the map till then: a calm start).
export function openPlots( colony ) {

	const level = levelOf( colony ).n;
	return PLOTS.filter( plot => {

		const kind = kindOf( plot.k );
		if ( ( kind.level ?? 1 ) > level + 1 || ( kind.tech && ! hasTech( colony, kind.tech ) ) || kind.friendship > ( colony.friendship ?? 0 ) ) return false;
		if ( kind.one && raised( colony ).some( place => place.k === plot.k ) ) return false;
		if ( ! reached( colony, districtOf( plot.d ) ) ) return false;
		return ! raised( colony ).some( place => place.x === plot.x && place.y === plot.y ) && litAt( colony, plot.x, plot.y );

	} );

}
// What a building on `plot` would get there: the place's bonus and its neighbours' now (`now`), and
// what the neighbours the plan still has to come would add (`later`: [ percent, what, the
// neighbour's kind ]).
export function plotEffects( colony, plot ) {

	const place = { k: plot.k, x: plot.x, y: plot.y };
	const now = effectsOf( { ...colony, places: [ ...colony.places, place ] }, place );
	const all = PLOTS.filter( one => adjacent( one, plot ) && ! colony.places.some( built => built.x === one.x && built.y === one.y ) );
	const later = [];
	for ( const one of all ) {

		const with1 = effectsOf( { ...colony, places: [ ...colony.places, place, { k: one.k, x: one.x, y: one.y } ] }, place );
		const total = list => list.reduce( ( sum, [ percent ] ) => sum + percent, 0 );
		const gain = total( with1 ) - total( now );
		if ( gain ) later.push( [ gain, with1.find( ( [ , what ] ) => ! now.some( ( [ , had ] ) => had === what ) )?.[ 1 ] ?? with1.at( - 1 )[ 1 ], one.k ] );

	}
	return { now, later };

}

// A storm's thick at most cuts solar by this share.
export const STORM_CUT = 0.85;
// Taking a building down gives back this share of its cost.
export const REFUND = 0.5;

// The colony's levels, by what's been spent building it (worthOf: steel and water, and a fifth of the
// dollars; a name to grow into, stage 2 opens colonists and orders by them).
// Chapters: 1 to 2 the colony, 2 colonists (from Outpost), 3 research and land (from Settlement),
// 4 the outposts (Polar reach, Canyon reach), 5 the spaceport and terraforming.
export const LEVELS = [
	{ n: 1, name: 'Landing site', icon: '🛬', from: 0 },
	{ n: 2, name: 'Outpost', icon: '⛺', from: 260 },
	{ n: 3, name: 'Base', icon: '🏗️', from: 520 },
	{ n: 4, name: 'Colony', icon: '🏘️', from: 2400 },
	{ n: 5, name: 'Town', icon: '🏙️', from: 8500 },
	{ n: 6, name: 'Settlement', icon: '🔬', from: 30000 },
	{ n: 7, name: 'Township', icon: '🏢', from: 75000 },
	{ n: 8, name: 'City', icon: '🌆', from: 170000 },
	{ n: 9, name: 'Polar reach', icon: '🧊', from: 350000 },
	{ n: 10, name: 'Canyon reach', icon: '🏜️', from: 700000 },
	{ n: 11, name: 'Spaceport', icon: '🚀', from: 1300000 },
	{ n: 12, name: 'Capital of Mars', icon: '👑', from: 2400000 },
];

export const worthOf = cost => Object.entries( cost ).reduce( ( sum, [ id, n ] ) => sum + ( id === 'cash' ? n / 5 : n ), 0 );

export function levelOf( colony ) {

	const spent = colony?.spent ?? 0;
	const at = LEVELS.filter( level => spent >= level.from ).pop();
	return { ...at, spent, next: LEVELS.find( level => level.n === at.n + 1 ) ?? null };

}

// Chapter 3, land: each buy adds a ring of cells all round the grid (10 a side, then 12, 14, 16),
// from the level given.
export const LAND = [
	{ level: 6, cost: { cash: 2500, steel: 300 } },
	{ level: 7, cost: { cash: 5000, steel: 600 } },
	{ level: 8, cost: { cash: 9000, steel: 1000 } },
];
// The cells there are: x and y from lo to hi (the whole plain, lit or not; the land rings bought
// before the redesign are inside it, and stay lit).
export function rangeOf() {

	return { lo: WORLD.lo, hi: WORLD.hi, size: WORLD.hi - WORLD.lo + 1 };

}

export const GRID_MOST = WORLD.hi - WORLD.lo + 1;

// Whether cell ( x, y ) is lit for `colony`: near the lander or a beacon, in land bought, or built on.
const lander = { x: HQ.x + HQ.w / 2, y: HQ.y + HQ.h / 2 };
export function litAt( colony, x, y ) {

	if ( Math.hypot( x + 0.5 - lander.x, y + 0.5 - lander.y ) <= LIGHT ) return true;
	const land = colony?.land ?? 0;
	if ( land > 0 && x >= - land && y >= - land && x <= GRID.size - 1 + land && y <= GRID.size - 1 + land ) return true;
	for ( const place of colony?.places ?? [] ) {

		if ( place.x === x && place.y === y ) return true;
		if ( kindOf( place.k )?.light && Math.hypot( x - place.x, y - place.y ) <= BEACON_LIGHT ) return true;

	}
	for ( const site of colony?.sites ?? [] ) if ( site.x === x && site.y === y ) return true;
	// (A place explored is lit: all of it, and its plots.)
	for ( const id of colony?.explored ?? [] ) {

		const one = DISTRICT.get( id );
		if ( one && ( Math.hypot( x + 0.5 - one.x, y + 0.5 - one.y ) <= one.r + EXPLORE_LIGHT || PLOT_AT.get( `${ x },${ y }` )?.d === id ) ) return true;

	}
	return false;

}

// Whether deposit `one` is known to `colony`: lit (any of it), or found by driving out to it.
export const foundDeposit = ( colony, one ) => ( colony?.scouted ?? [] ).includes( one.id ) || one.cells.some( ( [ x, y ] ) => litAt( colony, x, y ) );

// Notes deposit `id` found, driven out to, at `now`: { ok, colony, reward, reason ('bad', 'done') }.
export function scout( colony, id, now ) {

	const run = runColony( colony, now );
	const one = depositOf( id );
	if ( ! one ) return { ok: false, reason: 'bad', colony: run };
	if ( foundDeposit( run, one ) ) return { ok: false, reason: 'done', colony: run };
	run.scouted = [ ...run.scouted ?? [], id ];
	run.stock.cash += SCOUT_PAY;
	return { ok: true, colony: run, reward: SCOUT_PAY };

}

// --- Expeditions (Tom, 2026-12-19: "I do like the driving around part"). The far places stay dark
// till you drive out to them: each opens its plots, with its own bonus. EXPLORE_PAY for the drive;
// or a survey team goes for you, for surveyCost.
export const EXPLORE_RANGE = 45;
export const EXPLORE_PAY = 40;
export const surveyCost = one => 150 * ( one?.far ?? 1 );
// The far places `colony` could go and find now: of its level, and not been to.
export const farOpen = colony => DISTRICTS.filter( one => one.far && one.far <= levelOf( colony ).n && ! reached( colony, one ) );
// The one the page shows a flag for (Tom, 2026-12-19: "way too complicated"): the nearest, one at a
// time, and none till the guide has got as far as asking for it.
export function farShown( colony ) {

	if ( ! opens( colony, 'far' ) ) return [];
	return farOpen( colony ).sort( ( a, b ) => a.far - b.far || Math.hypot( a.x - 5, a.y - 5 ) - Math.hypot( b.x - 5, b.y - 5 ) ).slice( 0, 1 );

}
// Finds district `id` at `now`, driven to (or `paid`: a survey team sent): { ok, colony, reward,
// reason ('bad', 'done', 'level', 'cost') }.
export function explore( colony, id, now, paid = false ) {

	const run = runColony( colony, now );
	const one = districtOf( id );
	if ( ! one?.far ) return { ok: false, reason: 'bad', colony: run };
	if ( reached( run, one ) ) return { ok: false, reason: 'done', colony: run };
	if ( levelOf( run ).n < one.far ) return { ok: false, reason: 'level', colony: run };
	if ( paid && run.stock.cash < surveyCost( one ) ) return { ok: false, reason: 'cost', colony: run };
	run.stock.cash += paid ? - surveyCost( one ) : EXPLORE_PAY;
	run.explored = [ ...run.explored ?? [], id ];
	return { ok: true, colony: run, reward: paid ? 0 : EXPLORE_PAY, district: one };

}

// Chapter 3, research: the lab's points (and dollars) buy these, each once, from `level`, after
// what it `needs`.
export const TECHS = [
	{ id: 'drills', name: 'Deep drills', icon: '🧊', level: 6, cost: { science: 40, cash: 500 }, does: 'Ice drills make half as much water again' },
	{ id: 'truck', name: 'Big truck bed', icon: '🛻', level: 6, cost: { science: 50, cash: 400 }, does: 'The truck carries 200 ore, not 100' },
	{ id: 'shields', name: 'Dust shields', icon: '🌪️', level: 6, cost: { science: 60, cash: 800 }, does: 'Dust storms cut solar by a third at worst, not 85%' },
	{ id: 'sabatier', name: 'Sabatier process', icon: '⛽', level: 6, cost: { science: 80, cash: 1000 }, does: 'Unlocks the methane plant: rocket fuel from water, for the outposts and the spaceport' },
	{ id: 'hydroponics', name: 'Hydroponics', icon: '🥬', level: 6, cost: { science: 100, cash: 900 }, does: 'Greenhouses grow half as much again' },
	{ id: 'furnaces', name: 'Hot furnaces', icon: '🏭', level: 7, needs: 'drills', cost: { science: 120, cash: 1500 }, does: 'Smelters work half as fast again' },
	{ id: 'robots', name: 'Robot haulers', icon: '🚛', level: 7, needs: 'truck', cost: { science: 150, cash: 1800 }, does: 'Unlocks the auto-hauler, a robot truck bringing quarry ore' },
	{ id: 'stacked', name: 'Stacked habitats', icon: '🏠', level: 7, cost: { science: 160, cash: 1500 }, does: 'Habitats house 10 colonists, not 6' },
	{ id: 'breeders', name: 'Breeder reactors', icon: '☢️', level: 8, needs: 'shields', cost: { science: 220, cash: 2500 }, does: 'Reactors make 40 power, not 25' },
	{ id: 'rovers', name: 'Long-range rovers', icon: '🛰️', level: 8, needs: 'sabatier', cost: { science: 250, cash: 3000 }, does: 'Cargo runs from the outposts take half the time' },
	{ id: 'atmosphere', name: 'Atmosphere engineering', icon: '🌍', level: 11, needs: 'sabatier', cost: { science: 600, cash: 10000 }, does: 'Unlocks the terraformer' },
];
const TECH = new Map( TECHS.map( tech => [ tech.id, tech ] ) );
export const techOf = id => TECH.get( id ) ?? null;
export const hasTech = ( colony, id ) => ( colony?.techs ?? [] ).includes( id );
// What the research changes.
export const truckOf = colony => hasTech( colony, 'truck' ) ? 200 : TRUCK;
const stormCutOf = colony => hasTech( colony, 'shields' ) ? 0.33 : STORM_CUT;
const homesEach = ( colony, kind ) => kind.homes ? ( hasTech( colony, 'stacked' ) ? 10 : kind.homes ) : 0;
const powerEach = ( colony, kind ) => kind.id === 'reactor' && hasTech( colony, 'breeders' ) ? 40 : kind.power ?? 0;
const SPEEDS = { drill: 'drills', smelter: 'furnaces', greenhouse: 'hydroponics' };
const speedOf = ( colony, id ) => SPEEDS[ id ] && hasTech( colony, SPEEDS[ id ] ) ? 1.5 : 1;

// Chapter 4, outposts: far bases at real places, run by themselves, filling their own stores (OUTPOST_STORE
// each, times their Mk), brought home by cargo runs (one at a time from each, CARGO at most, costing
// fuel, taking `hours`). Bought from `level`; Mk 2 and 3 cost MK_COST times the first, and make 2
// and 3 times as much.
export const OUTPOSTS = [
	{ id: 'polar', name: 'Polar ice camp', icon: '🧊', where: 'Planum Boreum, the north polar ice cap', lat: 84.8, lon: 12.0, level: 4, cost: { cash: 600, steel: 100 }, makes: { water: 150 }, fuel: 12, hours: 3 },
	{ id: 'canyon', name: 'Canyon mine', icon: '🏜️', where: 'Candor Chasma, in Valles Marineris', lat: - 6.5, lon: - 73.0, level: 6, cost: { cash: 1800, steel: 260, fuel: 30 }, makes: { ore: 120, metals: 10 }, fuel: 40, hours: 2 },
];
export const MK_COST = [ 1, 0.6, 1.2 ];
export const OUTPOST_STORE = 1500;
export const CARGO = 800;
const OUTPOST = new Map( OUTPOSTS.map( one => [ one.id, one ] ) );
export const outpostOf = id => OUTPOST.get( id ) ?? null;

// Chapter 5, the spaceport: rare metals launched to Earth pay coins, the game's own (the garage's),
// EXPORT_COINS a metal, EXPORT_FUEL fuel a launch, at most EXPORT_DAY coins a day (the Worker counts).
export const EXPORT_COINS = 0.5;
export const EXPORT_FUEL = 30;
export const EXPORT_LEAST = 10;
export const EXPORT_DAY = 250;
// And terraforming: the terraformers' gas, given to one meter for all of Mars (the Worker keeps it),
// through these stages.
export const TERRA_STAGES = [
	{ n: 0, from: 0, name: 'Thin, cold air', does: 'Mars as it is' },
	{ n: 1, from: 20000, name: 'Warmer days', does: 'A haze thickens the sky' },
	{ n: 2, from: 100000, name: 'Pink sky', does: 'The sky turns from butterscotch to pink' },
	{ n: 3, from: 400000, name: 'Blue noon', does: 'A blue sky at noon' },
	{ n: 4, from: 1000000, name: 'Thaw', does: 'Ice melts into pools by the colonies' },
	{ n: 5, from: 2500000, name: 'Green Mars', does: 'Lichen and moss on the plains' },
];
export function terraStage( total ) {

	const at = TERRA_STAGES.filter( stage => total >= stage.from ).pop();
	return { ...at, total, next: TERRA_STAGES[ at.n + 1 ] ?? null };

}

// Upgrades: each building taken up Mks, one at a time, Mk 2 from a Base and one more each level on
// (MKS[ i ].level), each doing `times` as much as Mk 1 (making, using power, housing,
// storing, wanting crew): half as much again a Mk. Each step costs `cost` times its first cost in
// dollars and `stuff` times in the rest, doubling (and nearly so) a step, so they're always worth
// it but ever dearer: the long game's sink.
export const MKS = Array.from( { length: 10 }, ( _, i ) => i === 0 ? { mk: 1, times: 1 } : {
	mk: i + 1,
	times: 1 + 0.5 * i,
	level: i + 2,
	cost: 3 * 2 ** ( i - 1 ),
	stuff: Math.round( 2 * 1.8 ** ( i - 1 ) * 10 ) / 10,
} );
export const timesOf = place => MKS[ ( place?.mk ?? 1 ) - 1 ]?.times ?? 1;
// What taking a building of kind `id` from Mk `mk` to the next costs, or null at the top.
export function upgradeCost( id, mk = 1 ) {

	const kind = kindOf( id ), next = MKS[ mk ];
	if ( ! kind || ! next ) return null;
	return Object.fromEntries( Object.entries( id === 'habitat' ? { ...kind.cost, glass: 5, parts: 2 } : kind.cost ).map( ( [ res, n ] ) => [ res, Math.round( n * ( res === 'cash' ? next.cost : next.stuff ) ) ] ) );

}

// Colonists (chapter 2).
export const BREATHE = 1;
export const EAT = 1;
export const TAX = 24;
export const LEAVE = 1;
export const SHIP_EVERY = HOUR / 3;
export const ARRIVE = 3;
export const KIT = 10;

// Earth's orders: ORDERS at a time, new every ORDER_EVERY, paying ORDER_PAY times the market.
export const ORDER_EVERY = HOUR / 2;
export const ORDERS = 3;
export const ORDER_PAY = 1.8;
export const ORDER_LEVEL = 2;

// The quarry: a field of rocks out on the plain, QUARRY.east and .north m from the HQ, each rock
// broken by driving into it at SMASH m/s or more and giving its ore to the truck bed (TRUCK at most),
// back REGROW after impact.
export const QUARRY = { east: 520, north: - 340, radius: 110, rocks: 36 };
export const SMASH = 6;
export const TRUCK = 100;
export const REGROW = 60 * 60 * 1000;
// Allow 125 m/s for the 108 km/h truck (30 m/s, boost 60, rush 90) and network jitter.
export const FASTEST = 125;
// A colony left alone works this many hours at most (its stores are full long before).
export const RUN_MOST = 48;
// The steps (ms) it's worked out in: storms change over hours, so this is fine enough.
const STEP = 60 * 1000;

function mix( h ) {

	h = Math.imul( h ^ ( h >>> 16 ), 0x7feb352d );
	h = Math.imul( h ^ ( h >>> 15 ), 0x846ca68b );
	return ( h ^ ( h >>> 16 ) ) >>> 0;

}

export const BIOMES = [
	{ id: 'basalt', name: 'Basalt Columns', east: - 1200, north: 0, direction: 'W', resource: 'ore', amount: 24, fact: 'Cooling lava contracts and cracks into polygonal columns.' },
	{ id: 'frost', name: 'Frost Boulders', east: 0, north: 1500, direction: 'N', resource: 'water', amount: 16, fact: 'A layer of dust can protect buried ice from sublimation.' },
	{ id: 'crystal', name: 'Crystal Geodes', east: 1600, north: 1400, direction: 'NE', resource: 'metals', amount: 2, level: 3, fact: 'Crystals grow inward from the walls of a geode.' },
	{ id: 'mesa', name: 'Painted Mesas', east: - 900, north: - 1500, direction: 'SW', resource: 'ore', amount: 15, fact: 'A hard cap protects softer layers below it from erosion.' },
];

export function discover( colony, id, now ) {

	const run = runColony( colony, now );
	if ( ! BIOMES.some( site => site.id === id ) ) return { ok: false, reason: 'bad', colony: run };
	if ( run.found?.includes( id ) ) return { ok: false, reason: 'done', colony: run };
	run.found = [ ...run.found ?? [], id ];
	run.stock.cash += 50;
	return { ok: true, colony: run, reward: 50 };

}

// The quarry and plain rocks, the same for everyone: [ { id, east, north (m from the HQ), size (m across),
// ore, yaw (degrees) } ], none closer than 9 m to another.
export const ROCKS = ( () => {

	const out = [];
	let h = 0x3a11c0de;
	for ( let tries = 0; out.length < QUARRY.rocks + 200 && tries < 2000; tries ++ ) {

		const a = ( h = mix( h ) ) / 0x100000000 * Math.PI * 2;
		// Keep the original quarry sequence first so saved ids still point to the same rocks.
		const patch = out.length < QUARRY.rocks;
		const u = ( h = mix( h ) ) / 0x100000000;
		const r = patch ? Math.sqrt( u ) * QUARRY.radius : 151 + 848 * u;
		const east = Math.round( ( patch ? QUARRY.east : 0 ) + Math.cos( a ) * r );
		const north = Math.round( ( patch ? QUARRY.north : 0 ) + Math.sin( a ) * r );
		if ( ! patch && Math.hypot( east - QUARRY.east, north - QUARRY.north ) < QUARRY.radius + 10 ) continue;
		const grade = ( h = mix( h ) ) / 0x100000000;
		const size = 3.3 + grade * 1.1;
		const yaw = Math.round( ( h = mix( h ) ) / 0x100000000 * 360 );
		if ( out.some( rock => Math.hypot( rock.east - east, rock.north - north ) < 9 ) ) continue;
		out.push( { id: `r${ out.length + 1 }`, east, north, size: Math.round( size * 10 ) / 10, ore: Math.round( ( 2.2 + grade * 2.6 ) * 3.5 ), yaw } );

	}

	for ( const site of BIOMES ) {

		let index = 0;
		while ( index < 28 ) {

			const angle = ( h = mix( h ) ) / 0x100000000 * Math.PI * 2;
			const r = 12 + 128 * Math.sqrt( ( h = mix( h ) ) / 0x100000000 );
			const east = site.east + Math.round( Math.cos( angle ) * r );
			const north = site.north + Math.round( Math.sin( angle ) * r );
			if ( out.some( rock => Math.hypot( rock.east - east, rock.north - north ) < 9 ) ) continue;
			const size = 4 + ( h = mix( h ) ) % 4;
			const science = site.id === 'mesa' && h % 7 === 0;
			out.push( { id: site.id + index, biome: site.id, index, east, north, size, yaw: h % 360,
				level: site.level, weight: site.resource === 'metals' ? 20 : site.amount,
				yield: { [ site.resource ]: site.amount, ...science ? { science: 1 } : {} } } );
			index ++;

		}

	}

	return out;

} )();
export const yieldOf = rock => rock.yield ?? { ore: rock.ore };
const ROCK = new Map( ROCKS.map( rock => [ rock.id, rock ] ) );
// One sealed crate per truck visit. The server debits the site only at HQ.
for ( const site of BIOMES ) {

	const id = 'dig-' + site.id;
	ROCK.set( id, { ...site, id, dig: site.id, weight: 24, yield: { [ site.resource ]: site.amount } } );

}

export const digCost = mk => mk >= 3 ? null : { cash: 180 * ( mk + 1 ), steel: 35 * ( mk + 1 ) };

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

// The cell a point (m from the HQ) is in, or null off the grid (`colony`'s, with its land).
export function cellAt( east, north, colony = null ) {

	const half = GRID.size / 2;
	const { lo, hi } = rangeOf( colony );
	const x = Math.floor( east / GRID.cell + half ), y = Math.floor( north / GRID.cell + half );
	return x >= lo && y >= lo && x <= hi && y <= hi ? { x, y } : null;

}

export const onHQ = ( x, y ) => x >= HQ.x && x < HQ.x + HQ.w && y >= HQ.y && y < HQ.y + HQ.h;

// A new colony at `now`.
export function newColony( now ) {

	return { digs: {}, friendship: 0, visits: {}, seed: now >>> 0, at: now, stock: { ...START }, zones: {}, places: [], spent: 0, trip: now, found: [], scouted: [], goals: [], hauled: 0, rocks: {}, people: 0, filled: [], orders: 0, techs: [], land: 0, outposts: {}, cargo: [], exported: 0, terraformed: 0, sites: [], explored: [], events: [], wishes: [] };

}

// Homes, and the crew the buildings want.
export const bedsOf = ( colony, place ) => Math.floor( homesEach( colony, kindOf( place.k ) ) * timesOf( place ) );
export const homesOf = colony => colony.places.reduce( ( sum, place ) => sum + ( kindOf( place.k ) ? Math.floor( homesEach( colony, kindOf( place.k ) ) * timesOf( place ) ) : 0 ), 0 );
export const crewOf = colony => colony.places.reduce( ( sum, place ) => sum + ( kindOf( place.k )?.crew ?? 0 ) * timesOf( place ), 0 );
// The share of full speed crewed buildings run at.
export function jobText( colony, place ) {

	const jobs = place ? kindOf( place.k ).crew * timesOf( place ) : crewOf( colony );
	return `👷 ${ Number( ( jobs * crewShare( colony ) ).toFixed( 1 ) ) }/${ jobs } jobs`;

}

export function crewShare( colony ) {

	const want = crewOf( colony );
	return want ? Math.min( 1, ( colony.people ?? 0 ) / want ) : 1;

}

const count = ( colony, id ) => colony.places.reduce( ( sum, place ) => sum + ( place.k === id ? timesOf( place ) : 0 ), 0 );

// How much the colony holds of each thing: { steel: n, ore: n, ... }: the lander's HQ.store, and
// what each store building adds of its own things (`holds`), or of everything (the old depots, `store`).
export function storeOf( colony ) {

	const out = Object.fromEntries( RESOURCES.map( res => [ res.id, HQ.store ] ) );
	for ( const place of colony.places ) {

		const kind = kindOf( place.k );
		if ( ! kind?.store && ! kind?.holds ) continue;
		const times = timesOf( place ) * ( zoneAt( colony, place.x, place.y ) === 'i' ? 1.1 : 1 );
		for ( const res of RESOURCES ) out[ res.id ] += Math.round( ( ( kind.holds?.[ res.id ] ?? 0 ) + ( kind.store ?? 0 ) ) * times );

	}
	return out;

}
// What a store (storeOf's) holds of `res`: no limit for the points.
export const capOf = ( store, res ) => UNCAPPED.has( res ) ? Infinity : typeof store === 'number' ? store : store[ res ] ?? HQ.store;

const adjacent = ( a, b ) => Math.abs( a.x - b.x ) + Math.abs( a.y - b.y ) === 1;

export const ZONES = {
	i: { name: 'Industry', icon: '🏭', color: '#ffcf32', kinds: [ ...FACTORIES, 'smelter', 'digger', 'reactor', 'methane', 'silo', 'hauler', 'spaceport', 'depot', 'terraformer', 'yard', 'rack', 'warehouse' ] },
	r: { name: 'Residential', icon: '🏠', color: '#57e887', kinds: [ 'habitat', 'greenhouse', 'electrolyser', 'lab', 'exchange', 'pantry' ] },
	u: { name: 'Utility', icon: '⚡', color: '#49afff', kinds: [ 'solar', 'drill', 'reactor', 'tank', 'gastank' ] }
};

export const zoneAt = ( colony, x, y ) => colony.zones?.[ `${ x },${ y }` ] ?? '';
const matches = ( k, zone ) => ZONES[ zone ]?.kinds.includes( k );
const neighbours = [ [ 1, 0 ], [ -1, 0 ], [ 0, 1 ], [ 0, -1 ] ];

// Manhattan distance between the closest cells of two footprints.
function gridDistance( a, b ) {

	const gap = ( x, w = 1, y, v = 1 ) => Math.max( 0, y - x - w + 1, x - y - v + 1 );
	return gap( a.x, a.w, b.x, b.w ) + gap( a.y, a.h, b.y, b.h );

}

export function canPaint( colony, x, y, zone ) {

	const { lo, hi } = rangeOf( colony );
	if ( ! Number.isInteger( x ) || ! Number.isInteger( y ) || x < lo || y < lo || x > hi || y > hi || onHQ( x, y ) ) return false;
	if ( zone === '' ) return true;
	if ( ! litAt( colony, x, y ) ) return false;
	if ( typeof zone !== 'string' || ! Object.hasOwn( ZONES, zone ) ) return false;
	const place = colony.places.find( one => gridDistance( one, { x, y } ) === 0 );
	return ! place || place.k === 'drill' || matches( place.k, zone );

}

// One atomic stroke. Settle production under the old zoning first.
export function paintZones( colony, cells, now ) {

	const run = runColony( colony, now );
	if ( ! Array.isArray( cells ) || ! cells.length || cells.length > rangeOf( run ).size ** 2 ||
		! cells.every( cell => Array.isArray( cell ) && cell.length === 3 && canPaint( run, ...cell ) ) ) return { ok: false, reason: 'zone', colony: run };
	run.zones = { ...run.zones };
	for ( const [ x, y, zone ] of cells ) {

		const key = `${ x },${ y }`;
		if ( zone ) run.zones[ key ] = zone;
		else delete run.zones[ key ];

	}
	return { ok: true, colony: run };

}

export function suggestedZones( colony ) {

	const cells = [];
	const { lo, hi } = rangeOf( colony );
	const solar = colony.places.filter( one => one.k === 'solar' );
	function preferred( x, y ) {

		const { east, north } = cellMiddle( x, y );
		const toward = ( east * QUARRY.east + north * QUARRY.north ) / Math.hypot( QUARRY.east, QUARRY.north );
		if ( isIce( x, y ) || Math.abs( toward ) < GRID.cell || solar.some( one => adjacent( one, { x, y } ) ) ) return 'u';
		return toward > 0 ? 'i' : 'r';

	}

	// Resolve a whole footprint together. Count compatible neighbours before growing any district.
	const seeds = new Map();
	for ( const place of colony.places ) {

		const choices = Object.keys( ZONES ).filter( id => matches( place.k, id ) );
		const near = colony.places.filter( other => gridDistance( place, other ) === 1 );
		const score = id => 2 * near.filter( other => matches( other.k, id ) ).length + Number( preferred( place.x, place.y ) === id );
		seeds.set( place, choices.sort( ( a, b ) => score( b ) - score( a ) )[ 0 ] ?? '' );

	}

	const grid = new Map();
	for ( let x = lo; x <= hi; x ++ ) for ( let y = lo; y <= hi; y ++ ) {

		if ( onHQ( x, y ) || ! litAt( colony, x, y ) ) continue;
		const old = zoneAt( colony, x, y );
		const fallback = preferred( x, y );
		let zone = fallback;
		let distance = Infinity;
		let occupant;
		for ( const [ place, id ] of seeds ) {

			const d = gridDistance( place, { x, y } );
			const winsTie = zone !== fallback && ( id === fallback || id < zone );
			if ( d < distance || ( d === distance && winsTie ) ) {

				distance = d;
				zone = id;
				if ( d === 0 ) occupant = place;

			}

		}
		if ( seeds.size && isIce( x, y ) && occupant?.k !== 'drill' ) zone = '';
		else if ( ! occupant && old ) zone = old;
		grid.set( `${ x },${ y }`, { x, y, zone, old, fixed: distance === 0 || !! old } );

	}

	// Take the buffer from Industry first, preserving the residential block where possible.
	if ( seeds.size ) for ( const cell of grid.values() ) {

		if ( cell.zone !== 'i' ) continue;
		for ( const [ dx, dy ] of neighbours ) {

			const next = grid.get( `${ cell.x + dx },${ cell.y + dy }` );
			if ( next?.zone !== 'r' ) continue;
			if ( ! cell.fixed ) cell.zone = '';
			else if ( ! next.fixed ) next.zone = '';

		}

	}
	for ( const { x, y, zone, old } of grid.values() ) {

		if ( zone !== old && canPaint( colony, x, y, zone ) ) cells.push( [ x, y, zone ] );

	}
	return cells;

}

const RAILED = [ 'digger', 'drill', 'smelter', 'glassworks' ];
export function effectsOf( colony, place ) {

	const near = colony.places.filter( one => adjacent( one, place ) ).map( one => one.k );
	const effects = [];
	const plot = planned( colony ) ? plotAt( place.x, place.y ) : null;
	if ( plot?.perk && plot.k === place.k ) effects.push( [ plot.perk, ( place.k === 'habitat' ? 'tax' : place.k === 'solar' ? 'power' : 'output' ) + ' (' + districtOf( plot.d ).name + ')' ] );
	if ( plot && RAILED.includes( place.k ) && colony.places.some( one => one.k === 'rail' && plotAt( one.x, one.y )?.d === plot.d ) ) effects.push( [ 25, 'output (rail line)' ] );
	if ( place.k === 'habitat' && colony.places.some( one => one.k === 'monument' ) ) effects.push( [ 10, 'tax (the monument)' ] );
	if ( ( place.k === 'habitat' || place.k === 'greenhouse' ) && colony.places.some( one => one.k === 'dome' ) ) effects.push( [ place.k === 'habitat' ? 30 : 15, ( place.k === 'habitat' ? 'tax' : 'output' ) + ' (the garden dome)' ] );
	const zone = planned( colony ) ? '' : zoneAt( colony, place.x, place.y );
	if ( matches( place.k, zone ) ) {

		const what = place.k === 'spaceport' ? 'launch fuel saved' : place.k === 'habitat' ? 'tax' : kindOf( place.k ).store || kindOf( place.k ).holds ? 'storage' : 'output';
		effects.push( [ 10, what + ' (' + ZONES[ zone ].name + ')' ] );

	}
	if ( FACTORIES.includes( place.k ) && near.some( k => NEEDS[ place.k ].includes( k ) || ( place.k === 'plastics' && [ 'pilot', 'methane' ].includes( k ) ) ) ) effects.push( [ 10, 'output near supplier' ] );
	if ( place.k === 'smelter' && ( near.includes( 'digger' ) || near.includes( 'depot' ) ) ) {

		effects.push( [ 20, near.includes( 'digger' ) ? 'steel near digger' : 'steel near depot' ] );

	}
	if ( place.k === 'electrolyser' && near.includes( 'drill' ) ) effects.push( [ 20, 'oxygen near ice drill' ] );
	if ( place.k === 'solar' ) {

		const panels = near.filter( k => k === 'solar' ).length;
		if ( panels ) effects.push( [ 5 * panels, 'solar farm' ] );
		if ( near.includes( 'reactor' ) || near.includes( 'smelter' ) ) effects.push( [ -20, 'solar from dust/heat' ] );

	}
	if ( place.k === 'habitat' ) {

		if ( neighbours.some( ( [ dx, dy ] ) => zoneAt( colony, place.x + dx, place.y + dy ) === 'i' ) ) effects.push( [ -10, 'tax (industry noise)' ] );
		if ( near.includes( 'greenhouse' ) ) effects.push( [ 20, 'tax (fresh food)' ] );
		if ( near.includes( 'smelter' ) ) effects.push( [ -25, 'tax (fumes)' ] );
		if ( near.includes( 'reactor' ) ) effects.push( [ -40, 'tax (radiation)' ] );

	}
	return effects;

}

// Include changes to existing neighbours, counting a shared bonus only once per building.
export function placementEffects( colony, place ) {

	const after = { ...colony, places: [ ...colony.places, place ] };
	const effects = effectsOf( colony, place );
	for ( const one of colony.places ) {

		if ( ! adjacent( one, place ) ) continue;
		// The new array's farm line already signals the reciprocal benefit.
		if ( one.k === 'solar' && place.k === 'solar' ) continue;
		const before = effectsOf( colony, one );
		for ( const effect of effectsOf( after, one ) ) {

			if ( ! before.some( ( [ percent ] ) => percent === effect[ 0 ] ) ) effects.push( effect );

		}

	}
	return effects;

}

// The layout stays fixed through all the steps of an offline run. Share occupants across
// homes by capacity and inputs across converters of the same kind by work rate.
function layoutOf( colony ) {

	const counts = {}, extra = {};
	for ( const place of colony.places ) {

		const id = place.k;
		const n = id === 'habitat' ? Math.floor( homesEach( colony, kindOf( id ) ) * timesOf( place ) ) : timesOf( place );
		counts[ id ] = ( counts[ id ] ?? 0 ) + n;
		const perk = planned( colony ) && plotAt( place.x, place.y )?.k === id && plotAt( place.x, place.y ).perk;
		if ( ! perk && ! zoneAt( colony, place.x, place.y ) && ! [ 'solar', 'smelter', 'electrolyser', 'habitat', 'greenhouse', ...RAILED, ...FACTORIES ].includes( id ) ) continue;
		for ( const [ percent ] of effectsOf( colony, place ) ) extra[ id ] = ( extra[ id ] ?? 0 ) + n * percent / 100;

	}
	return { counts, factor: id => extra[ id ] ? 1 + extra[ id ] / counts[ id ] : 1 };

}

// The colony's power at `ms`: { made, used, share (of full speed everything runs at, 0 to 1),
// storm (0 to 1), solar (what solar's making) }.
export function powerOf( colony, ms, layout = layoutOf( colony ), sources = null ) {

	const storm = stormAt( COLONY.lat, COLONY.lon, ms );
	if ( sources ) sources.hq = HQ.power;
	let made = HQ.power, used = 0, solar = 0;
	for ( const place of colony.places ) {

		const kind = kindOf( place.k );
		if ( ! kind ) continue;
		const times = timesOf( place );
		if ( kind.solar ) solar += kind.power * times * ( 1 - stormCutOf( colony ) * storm );
		else if ( kind.power ) made += powerEach( colony, kind ) * layout.factor( place.k ) * times;
		if ( kind.use ) used += kind.use * times;
		if ( sources && ! kind.solar ) sources[ place.k ] = ( sources[ place.k ] ?? 0 ) + ( powerEach( colony, kind ) * layout.factor( place.k ) - ( kind.use ?? 0 ) ) * times;

	}

	solar *= layout.factor( 'solar' );
	if ( sources ) sources.solar = solar;
	made += solar;
	return { made, used, share: used ? Math.min( 1, made / used ) : 1, storm, solar };

}

// One step of the colony's work, `dt` ms from `t`, done to `colony` (its stock and people): makers
// make, converters convert as far as what they take and room for what they make go, colonists
// breathe, eat (and leave, short) and pay. Ships aren't here (runColony lands them).
function work( colony, t, dt, store = storeOf( colony ), log = null, layout = layoutOf( colony ) ) {

	const h = dt / HOUR;
	const { share } = powerOf( colony, t + dt / 2, layout );
	const crew = crewShare( colony );
	const stock = colony.stock;
	const { counts, factor } = layout;
	for ( const { id, resource, amount } of BIOMES ) {

		const pit = colony.digs?.[ id ];
		if ( ! pit ) continue;
		pit.stock = Math.min( amount * 3, pit.stock + amount * pit.mk * h );
		if ( counts.hauler && share > 0 ) {

			const moved = Math.max( 0, Math.min( pit.stock, capOf( store, resource ) - stock[ resource ], amount * 4 * share * h ) );
			pit.stock -= moved;
			stock[ resource ] += moved;
			if ( log ) logFlow( log, 'hauler', resource, moved );

		}

	}
	for ( const [ id, n ] of Object.entries( counts ) ) {

		const kind = kindOf( id );
		if ( ! kind?.makes || kind.takes ) continue;
		const crewed = kind.crew ? crew : 1;
		for ( const [ res, m ] of Object.entries( kind.makes ) ) {

			const before = stock[ res ] ?? 0;
			const more = before + m * n * factor( id ) * share * crewed * speedOf( colony, id ) * h;
			stock[ res ] = Math.min( capOf( store, res ), more );
			if ( log ) {

				logFlow( log, id, res, stock[ res ] - before );
				log.limits[ id ] = more > capOf( store, res ) && before >= capOf( store, res ) - 1e-6 ? 'full' : share < 1 ? 'power' : crewed < 1 ? 'crew' : null;

			}

		}

	}

	for ( const id of CONVERTERS ) {

		const n = counts[ id ];
		if ( ! n ) continue;
		const { takes, makes, crew: wants } = kindOf( id );
		const output = Object.entries( makes ).map( ( [ res, m ] ) => [ res, m * factor( id ) * ( id === 'greenhouse' ? 1 + friendshipBonus( colony ) / 100 : 1 ) ] );
		// Hours of one's work this step, as far as power, crew, what it takes and room go.
		let most = n * share * ( wants ? crew : 1 ) * speedOf( colony, id ) * h;
		// (What held it back, for flowsOf: power, crew, one of what it takes run short, or a full store.)
		let limit = share < 1 ? 'power' : wants && crew < 1 ? 'crew' : null;
		for ( const [ res, m ] of Object.entries( takes ) ) if ( stock[ res ] / m < most ) {

			most = stock[ res ] / m;
			limit = res;

		}
		for ( const [ res, m ] of output ) if ( ( capOf( store, res ) - stock[ res ] ) / m < most ) {

			most = ( capOf( store, res ) - stock[ res ] ) / m;
			limit = 'full';

		}
		most = Math.max( 0, most );
		for ( const [ res, m ] of Object.entries( takes ) ) stock[ res ] -= most * m;
		for ( const [ res, m ] of output ) stock[ res ] = Math.min( capOf( store, res ), stock[ res ] + most * m );
		if ( id === 'greenhouse' && stock.seeds > 0 ) {

			const used = Math.min( most, stock.seeds, Math.max( 0, capOf( store, 'food' ) - stock.food ) / 8 );
			stock.food += used * 8;
			stock.seeds -= used;
			if ( log ) {

				logFlow( log, id, 'seeds', - used );
				logFlow( log, id, 'food', used * 8 );

			}

		}
		if ( log ) {

			for ( const [ res, m ] of Object.entries( takes ) ) logFlow( log, id, res, - most * m );
			for ( const [ res, m ] of output ) logFlow( log, id, res, most * m );
			log.limits[ id ] = limit;
			log.running[ id ] = h > 0 ? most / ( n * speedOf( colony, id ) * h ) : 0;

		}

	}

	const people = colony.people ?? 0;
	if ( people > 0 ) {

		const taxable = ( people + Math.min( people, crewOf( colony ) ) ) / 2;
		const air = people * BREATHE * h, meals = people * EAT * h;
		const short = stock.oxygen < air || stock.food < meals;
		if ( log ) {

			logFlow( log, 'people', 'oxygen', - Math.min( stock.oxygen, air ) );
			logFlow( log, 'people', 'food', - Math.min( stock.food, meals ) );
			logFlow( log, 'people', 'cash', taxable * TAX * factor( 'habitat' ) * h );

		}
		stock.oxygen = Math.max( 0, stock.oxygen - air );
		stock.food = Math.max( 0, stock.food - meals );
		stock.cash += taxable * TAX * factor( 'habitat' ) * h;
		if ( short ) colony.people = Math.max( 0, people - LEAVE * h );

	}

}

function logFlow( log, from, res, n ) {

	if ( ! n ) return;
	( log.flows[ res ] ??= {} )[ from ] = ( log.flows[ res ][ from ] ?? 0 ) + n;

}

// Where each thing comes from and goes to an hour now (at `ms`), for the page to explain (Tom,
// 2026-12-18: "there's no way of knowing where your resources are coming from"): { flows: { res:
// { source: n an hour (+ made, - used) } }, limits: { kind: why it's held back ('power', 'crew',
// 'full', or what it takes that's run short: 'ore', 'water'…) or null }, running: { converter: share
// of full speed } }. A source is a building kind's id, or 'people' (colonists: tax, breath and meals).
export function flowsOf( colony, ms ) {

	const probe = { ...colony, digs: copyDigs( colony ), stock: { ...colony.stock }, people: colony.people ?? 0 };
	const dt = 60 * 1000;
	const log = { flows: {}, limits: {}, running: {} };
	work( probe, ms, dt, storeOf( colony ), log );
	for ( const res of Object.values( log.flows ) ) for ( const from of Object.keys( res ) ) res[ from ] /= dt / HOUR;
	return log;

}

// What the colony makes and takes an hour now (at `ms`), with its power: { cash, water, ore, steel,
// oxygen, food } net, the smelters' share of full speed (`smelting`) and why they stand ('ore',
// 'water', 'full' or null), and `crew` (the share crewed buildings run at), `homes`.
export function ratesOf( colony, ms ) {

	const power = powerOf( colony, ms );
	const store = storeOf( colony );
	const probe = { ...colony, digs: copyDigs( colony ), stock: { ...colony.stock }, people: colony.people ?? 0 };
	const dt = 60 * 1000;
	work( probe, ms, dt, store );
	const rates = {};
	for ( const id of Object.keys( colony.stock ) ) rates[ id ] = ( probe.stock[ id ] - colony.stock[ id ] ) / ( dt / HOUR );
	const smelters = count( colony, 'smelter' );
	let why = null;
	const { ore, water, steel } = colony.stock;
	if ( smelters && ore < 1 && rates.ore <= 0 ) why = 'ore';
	else if ( smelters && water < 1 && rates.water <= 0 ) why = 'water';
	else if ( smelters && steel >= capOf( store, 'steel' ) - 0.01 ) why = 'full';
	const smelting = smelters ? Math.min( 1, Math.max( 0, rates.steel ) / ( smelters * kindOf( 'smelter' ).makes.steel * speedOf( colony, 'smelter' ) ) ) : 0;
	return { ...rates, power, smelting, why, store, crew: crewShare( colony ), homes: homesOf( colony ), people: colony.people ?? 0 };

}

export const IMPORTS = { seeds: 12, chips: 45 };
export const SHIP_CAP = 30;
export const booked = colony => Object.values( colony.manifest ?? {} ).reduce( ( sum, n ) => sum + n, 0 );

export function orderImport( colony, item, qty, now ) {

	const run = runColony( colony, now );
	if ( typeof item !== 'string' || ! Object.hasOwn( IMPORTS, item ) || ! Number.isSafeInteger( qty ) || qty < 1 ) return { ok: false, reason: 'kind', colony: run };
	if ( levelOf( run ).n < RESOURCES.find( r => r.id === item ).from ) return { ok: false, reason: 'level', colony: run };
	const total = ( run.manifest?.[ item ] ?? 0 ) + qty;
	if ( booked( run ) + qty > SHIP_CAP || run.stock[ item ] + total > capOf( storeOf( run ), item ) ) return { ok: false, reason: 'full', colony: run };
	const cost = qty * IMPORTS[ item ];
	if ( run.stock.cash < cost ) return { ok: false, reason: 'cash', colony: run };
	run.stock.cash -= cost;
	run.manifest = { ...run.manifest, [ item ]: total };
	return { ok: true, colony: run };

}

// The colony run on to `now` from its clock: what it made, step by step, its stores filling, its
// converters working and its colonists living, ships landing; a copy, its clock at `now`.
function copyDigs( colony ) {

	const digs = {};
	for ( const { id, amount } of BIOMES ) {

		const pit = colony.digs?.[ id ];
		if ( [ 1, 2, 3 ].includes( pit?.mk ) ) digs[ id ] = { mk: pit.mk, stock: Math.max( 0, Math.min( amount * 3, Number( pit.stock ) || 0 ) ) };

	}
	return digs;

}

export function runColony( colony, now ) {

	const out = { ...colony, digs: copyDigs( colony ), stock: { ...colony.stock }, places: colony.places, rocks: { ...colony.rocks }, people: colony.people ?? 0, cargo: [ ...colony.cargo ?? [] ], sites: [ ...colony.sites ?? [] ] };
	let t = Math.max( colony.at, now - RUN_MOST * HOUR );
	let store, homes, layout;
	const settle = () => {

		store = storeOf( out );
		homes = homesOf( out );
		layout = layoutOf( out );

	};
	settle();
	// A building site's done when it's due: it joins the buildings, and starts work.
	const raise = at => {

		if ( ! out.sites.some( site => site.due <= at ) ) return;
		out.places = [ ...out.places, ...out.sites.filter( site => site.due <= at ).map( ( { k, x, y } ) => ( { k, x, y } ) ) ];
		out.sites = out.sites.filter( site => site.due > at );
		settle();

	};
	// The outposts fill their own stores, needing nothing.
	if ( out.outposts && Object.keys( out.outposts ).length ) {

		const h = Math.max( 0, now - t ) / HOUR;
		out.outposts = Object.fromEntries( Object.entries( out.outposts ).map( ( [ id, post ] ) => {

			const site = outpostOf( id );
			const stock = { ...post.stock };
			for ( const [ res, m ] of Object.entries( site?.makes ?? {} ) ) stock[ res ] = Math.min( OUTPOST_STORE * post.mk, ( stock[ res ] ?? 0 ) + m * post.mk * h );
			return [ id, { ...post, stock } ];

		} ) );

	}

	// A manifest always belongs to the first ship after the saved timestamp.
	const landing = nextShip( colony.at );
	function deliver() {

		for ( const [ item, qty ] of Object.entries( out.manifest ) ) out.stock[ item ] += qty;
		delete out.manifest;

	}
	if ( out.manifest && landing <= t ) deliver();
	while ( t < now ) {

		raise( t );
		// Cargo runs land when they're due, as far as the stores hold.
		if ( out.cargo.length && out.cargo.some( run => run.due <= t ) ) {

			for ( const run of out.cargo.filter( one => one.due <= t ) ) for ( const [ res, n ] of Object.entries( run.load ) ) out.stock[ res ] = Math.min( capOf( store, res ), ( out.stock[ res ] ?? 0 ) + n );
			out.cargo = out.cargo.filter( one => one.due > t );

		}

		// Steps end at a ship's landing, so it lands on time.
		const ship = ( Math.floor( t / SHIP_EVERY ) + 1 ) * SHIP_EVERY;
		const due = out.cargo.length ? Math.min( ...out.cargo.map( run => run.due ) ) : Infinity;
		const built = out.sites.length ? Math.min( ...out.sites.map( site => site.due ) ) : Infinity;
		const dt = Math.min( STEP, now - t, ship - t, due > t ? due - t : STEP, built > t ? built - t : STEP );
		work( out, t, dt, store, null, layout );
		t += dt;
		if ( out.manifest && t === landing ) deliver();
		// (A ship lands colonists while there's air and food for them, or for a first crew, with kits.)
		if ( t === ship && homes > out.people && ( out.people < 1 || ( out.stock.oxygen >= 1 && out.stock.food >= 1 ) ) ) {

			const come = Math.min( ARRIVE, Math.floor( homes - out.people ) );
			if ( come > 0 ) {

				out.people += come;
				out.stock.oxygen = Math.min( capOf( store, 'oxygen' ), out.stock.oxygen + come * KIT );
				out.stock.food = Math.min( capOf( store, 'food' ), out.stock.food + come * KIT );

			}

		}

	}

	if ( out.cargo.some( run => run.due <= now ) ) {

		for ( const run of out.cargo.filter( one => one.due <= now ) ) for ( const [ res, n ] of Object.entries( run.load ) ) out.stock[ res ] = Math.min( capOf( store, res ), ( out.stock[ res ] ?? 0 ) + n );
		out.cargo = out.cargo.filter( one => one.due > now );

	}

	raise( now );
	out.at = Math.max( colony.at, now );
	return out;

}

// The next ship's landing after `now`.
export const nextShip = now => ( Math.floor( now / SHIP_EVERY ) + 1 ) * SHIP_EVERY;

// Earth's orders open at `now`: [ { id, res, n, pay, until } ], the same for every colony, a
// colony at `level` or more offered oxygen and food too, and bigger ones as it grows.
export function ordersAt( now, level = ORDER_LEVEL ) {

	const period = Math.floor( now / ORDER_EVERY );
	const pool = [ 'steel', 'water', 'ore', ...level >= 2 ? [ 'oxygen', 'food' ] : [], ...RESOURCES.filter( r => level >= 3 && r.goods && PRICES[ r.id ] && level >= r.from ).map( r => r.id ), ...level >= 7 ? [ 'fuel' ] : [], ...level >= 10 ? [ 'metals' ] : [] ];
	const out = [];
	let h = mix( period ^ 0x51ed27 );
	for ( let i = 0; i < ORDERS; i ++ ) {

		const res = pool[ ( h = mix( h ) ) % pool.length ];
		const size = 40 + ( ( h = mix( h ) ) % 5 ) * 20;
		const n = Math.max( 10, Math.round( size * ( 1 + ( Math.min( level, 8 ) - 2 ) * 0.5 ) / ( res === 'electronics' ? 200 : res === 'metals' ? 50 : 10 ) ) * 10 );
		out.push( { id: `${ period }-${ i }`, res, n, pay: Math.round( n * PRICES[ res ] * ORDER_PAY ), until: ( period + 1 ) * ORDER_EVERY } );

	}

	return out;

}

// Fills Earth's order `id` at `now`: { ok, colony, got, reason ('level', 'gone' (not open now),
// 'done' (filled already), 'short') }.
export function fill( colony, id, now ) {

	const run = runColony( colony, now );
	const level = levelOf( run ).n;
	if ( level < ORDER_LEVEL ) return { ok: false, reason: 'level', colony: run };
	const order = ordersAt( now, level ).find( one => one.id === id );
	if ( ! order ) return { ok: false, reason: 'gone', colony: run };
	if ( run.filled.includes( id ) ) return { ok: false, reason: 'done', colony: run };
	if ( Math.floor( run.stock[ order.res ] + 1e-6 ) < order.n ) return { ok: false, reason: 'short', colony: run };
	run.stock[ order.res ] = Math.max( 0, run.stock[ order.res ] - order.n );
	run.stock.cash += order.pay;
	const period = String( Math.floor( now / ORDER_EVERY ) );
	run.filled = [ ...run.filled.filter( one => one.split( '-' )[ 0 ] === period ), id ];
	run.orders = ( run.orders ?? 0 ) + 1;
	return { ok: true, colony: run, got: order.pay, order };

}

// Whether `colony` can afford `cost`.
export const affords = ( colony, cost ) => Object.entries( cost ).every( ( [ id, n ] ) => ( colony.stock[ id ] ?? 0 ) >= n );

// Placement only. Removing a prerequisite leaves existing buildings intact.
const NEEDS = {
	smelter: [ 'drill' ],
	glassworks: [ 'digger' ],
	workshop: [ 'smelter' ],
	pilot: [ 'drill' ],
	plastics: [ 'drill' ],
	fab: [ 'workshop', 'plastics' ],
	reactor: [ 'smelter' ],
	electrolyser: [ 'drill', 'habitat' ],
	greenhouse: [ 'drill', 'habitat' ],
	lab: [ 'habitat' ],
	silo: [ 'depot' ],
	methane: [ 'drill', 'habitat' ],
	hauler: [ 'smelter' ],
	spaceport: [ 'methane' ],
	terraformer: [ 'drill', 'methane' ],
};

export function missingBuilding( colony, id ) {

	if ( id === 'plastics' && ! raised( colony ).some( p => p.k === 'pilot' || p.k === 'methane' ) ) return 'pilot';
	return NEEDS[ id ]?.find( k => ! raised( colony ).some( place => place.k === k ) );

}

export function buildBlock( colony, id, x, y ) {

	const kind = kindOf( id );
	if ( ! kind ) return 'kind';
	const { lo, hi } = rangeOf( colony );
	if ( ! Number.isInteger( x ) || ! Number.isInteger( y ) || x < lo || y < lo || x > hi || y > hi ) return 'grid';
	if ( onHQ( x, y ) ) return 'hq';
	if ( raised( colony ).some( place => place.x === x && place.y === y ) ) return 'taken';
	if ( kind.retired ) return 'retired';
	if ( planned( colony ) && plotAt( x, y )?.k === id && ! reached( colony, districtOf( plotAt( x, y ).d ) ) ) return 'far';
	if ( ! litAt( colony, x, y ) ) return 'dark';
	if ( planned( colony ) && plotAt( x, y )?.k !== id ) return 'plan';
	const zone = planned( colony ) ? '' : zoneAt( colony, x, y );
	if ( zone && ! kind.ice && ! kind.free && ! matches( id, zone ) ) return 'zone';
	const incompatible = id === 'reactor' ? 'habitat' : id === 'habitat' ? 'reactor' : null;
	if ( incompatible && colony.places.some( one => one.k === incompatible && adjacent( one, { x, y } ) ) ) return 'radiation';
	if ( kind.ice && ! isIce( x, y ) ) return 'ice';
	if ( kind.vein && ! isOre( x, y ) ) return 'vein';
	if ( ! kind.ice && ! kind.vein && depositAt( x, y ) ) return 'deposit';
	if ( kind.level && levelOf( colony ).n < kind.level ) return 'level';
	if ( kind.friendship > ( colony.friendship ?? 0 ) ) return 'friendship';
	if ( kind.tech && ! hasTech( colony, kind.tech ) ) return 'tech';
	if ( kind.one && raised( colony ).some( place => place.k === id ) ) return 'one';
	const missing = missingBuilding( colony, id );
	if ( missing ) return 'needs-' + missing;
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
	// (A colonist who asked for one of these pays for it: wishNow, before it's there.)
	const wish = wishNow( run, now );
	for ( const [ res, n ] of Object.entries( kind.cost ) ) run.stock[ res ] -= n;
	const ms = planned( run ) && opens( run, 'sites' ) ? buildMs( id ) : 0;
	if ( ms ) run.sites = [ ...run.sites ?? [], { k: id, x, y, due: now + ms } ];
	else run.places = [ ...run.places, { k: id, x, y } ];
	run.spent += worthOf( kind.cost );
	if ( wish?.k !== id ) return { ok: true, colony: run, ...ms ? { due: now + ms } : {} };
	run.stock.cash += wish.pay;
	run.wishes = [ ...( run.wishes ?? [] ).slice( - 5 ), wish.id ];
	return { ok: true, colony: run, wish, ...ms ? { due: now + ms } : {} };

}

// --- Building sites (Tom, 2026-12-19: driving jobs that build things). The bigger buildings take a
// while to go up: buildMs, by their price. Till then they're a site, and make nothing. Drive the
// truck out to one with a load of materials and it's done there and then, with a bonus (supply).
export function buildMs( id ) {

	const kind = kindOf( id );
	const cash = kind?.cost?.cash ?? 0;
	if ( ! kind || kind.light || cash <= 75 ) return 0;
	return Math.min( 30, Math.max( 2, Math.round( cash / 60 ) ) ) * 60000;

}
export const SUPPLY_RANGE = 18;
export const supplyPay = id => Math.max( 15, Math.round( ( kindOf( id )?.cost?.cash ?? 0 ) * 0.12 ) );
export const siteAt = ( colony, x, y ) => ( colony?.sites ?? [] ).find( site => site.x === x && site.y === y ) ?? null;
// Finishes the site at ( x, y ) at `now`, the truck there with materials: { ok, colony, pay, kind,
// reason ('none') }.
export function supply( colony, x, y, now ) {

	const run = runColony( colony, now );
	const site = siteAt( run, x, y );
	if ( ! site ) return { ok: false, reason: 'none', colony: run };
	run.sites = run.sites.filter( one => one !== site );
	run.places = [ ...run.places, { k: site.k, x, y } ];
	const pay = supplyPay( site.k );
	run.stock.cash += pay;
	run.supplied = ( run.supplied ?? 0 ) + 1;
	return { ok: true, colony: run, pay, kind: site.k };

}

// --- Things that happen (Tom said yes to "dust storms, meteor strikes, supply ship drops you drive
// out to collect"). One at a time, each for EVENT_EVERY, the same for a colony whoever asks (its
// seed and the clock): eventAt. Drive to it and it pays (claimEvent). Miss it and nothing's lost.
export const EVENT_EVERY = 12 * 60000;
export const EVENT_RANGE = 40;
export const EVENTS = [
	{ k: 'pod', icon: '📦', name: 'Supply pod', text: 'A supply pod from Earth came down off course. Drive out and bring it in.', pay: { cash: 60, steel: 20 } },
	{ k: 'meteor', icon: '☄️', name: 'Meteor strike', text: 'A meteor hit the plain. There\'s good ore in the crater while it\'s warm.', pay: { cash: 20, ore: 60 }, rich: { metals: 3 } },
	{ k: 'rover', icon: '🆘', name: 'Stranded rover', text: 'A survey rover is stuck in the sand. Drive out and tow it free.', pay: { cash: 90 } },
	{ k: 'repair', icon: '🔧', name: 'Storm damage', text: 'The last dust storm left sand in the works. Drive over and clear it.', pay: { cash: 50 } },
];
// The event open for `colony` at `now`: { id, k, icon, name, text, pay, east, north, until, place
// (a repair's building) }, or null (a quiet spell, or it's been done). From the first load hauled.
export function eventAt( colony, now ) {

	if ( ! colony || ! opens( colony, 'events' ) ) return null;
	const id = Math.floor( now / EVENT_EVERY );
	if ( ( colony.events ?? [] ).includes( id ) ) return null;
	let h = mix( ( colony.seed ^ Math.imul( id, 0x9e3779b1 ) ) >>> 0 );
	if ( h % 4 === 0 ) return null;
	const level = levelOf( colony ).n;
	let kind = EVENTS[ ( h = mix( h ) ) % EVENTS.length ];
	if ( kind.k === 'repair' && colony.places.length < 3 ) kind = EVENTS[ 0 ];
	const times = 1 + ( level - 1 ) * 0.5;
	const pay = Object.fromEntries( Object.entries( { ...kind.pay, ...level >= 3 ? kind.rich : {} } ).map( ( [ res, n ] ) => [ res, Math.round( n * times ) ] ) );
	const base = { id, k: kind.k, icon: kind.icon, name: kind.name, text: kind.text, pay, until: ( id + 1 ) * EVENT_EVERY };
	if ( kind.k === 'repair' ) {

		const place = colony.places[ ( h = mix( h ) ) % colony.places.length ];
		return { ...base, ...cellMiddle( place.x, place.y ), place: { k: place.k, x: place.x, y: place.y }, text: `The last dust storm left sand in the ${ kindOf( place.k ).name.toLowerCase() }. Drive over and clear it.` };

	}
	const turn = ( ( h = mix( h ) ) % 360 ) * RAD, far = 260 + ( h = mix( h ) ) % 380;
	return { ...base, east: Math.round( Math.sin( turn ) * far ), north: Math.round( Math.cos( turn ) * far ) };

}
// Does event `id` at `now`, driven to: { ok, colony, pay, event, reason ('gone') }.
export function claimEvent( colony, id, now ) {

	const run = runColony( colony, now );
	const event = eventAt( run, now );
	if ( ! event || event.id !== id ) return { ok: false, reason: 'gone', colony: run };
	const store = storeOf( run );
	for ( const [ res, n ] of Object.entries( event.pay ) ) run.stock[ res ] = res === 'cash' ? run.stock.cash + n : Math.min( capOf( store, res ), ( run.stock[ res ] ?? 0 ) + n );
	run.events = [ ...( run.events ?? [] ).slice( - 5 ), id ];
	return { ok: true, colony: run, pay: event.pay, event };

}

// --- Colonists who matter (Tom said yes to "a few named people with requests that pay well"). One
// of them asks for something the plan has a plot for, each WISH_EVERY: wishNow. Build it while
// they're asking and they pay toward it (build does that).
export const WISH_EVERY = 20 * 60000;
export const FOLK = [ 'Ines Okafor', 'Tavi Lindqvist', 'Maro Benally', 'Suda Achterberg', 'Jun Halloran', 'Petra Voss', 'Dax Ferreira', 'Noor Calloway' ];
const WANTS = {
	solar: 'The lights dim every time the smelter starts.',
	drill: 'We\'re rationing showers again.',
	tank: 'We keep pouring good water on the sand.',
	yard: 'There\'s ore piled up to the airlock.',
	rack: 'I\'m stacking steel in the corridor.',
	gastank: 'I\'d sleep better with more air in reserve.',
	pantry: 'One bad harvest and we\'re on ration bars.',
	habitat: 'My sister\'s on the next ship and there\'s no bunk for her.',
	greenhouse: 'I\'d give a week\'s pay for a fresh tomato.',
	electrolyser: 'The air in here is getting thin.',
	smelter: 'We\'re short of steel for every job going.',
	digger: 'Hauling every rock by truck is wearing the crew out.',
	glassworks: 'I want a window. A real one.',
	workshop: 'I\'m fixing rovers with parts from other rovers.',
	warehouse: 'The goods are stacked outside in the dust.',
	reactor: 'One long storm and we go dark.',
	lab: 'There\'s so much here nobody has studied.',
	monument: 'We should mark where we first landed.',
	dome: 'The children have never walked on grass.',
	rail: 'The trucks can\'t keep up with the diggers.',
};
// The wish open for `colony` at `now`: { id, who, k, pay, why, until }, or null (no colonists yet,
// nothing they could ask for, or this one's granted).
export function wishNow( colony, now ) {

	if ( ! planned( colony ) || ( colony.people ?? 0 ) < 1 || ! opens( colony, 'wishes' ) ) return null;
	const id = Math.floor( now / WISH_EVERY );
	if ( ( colony.wishes ?? [] ).includes( id ) ) return null;
	const level = levelOf( colony ).n;
	const rank = k => mix( ( colony.seed ^ Math.imul( id, 0x85ebca6b ) ^ Math.imul( KINDS.findIndex( kind => kind.id === k ) + 1, 0xc2b2ae35 ) ) >>> 0 );
	// (The same wish all the while it's open, whatever else gets built: the lowest rank of what could be.)
	const kinds = [ ...new Set( openPlots( colony ).map( plot => plot.k ) ) ].filter( k => WANTS[ k ] && ( kindOf( k ).level ?? 1 ) <= level );
	if ( ! kinds.length ) return null;
	const k = kinds.reduce( ( best, one ) => rank( one ) < rank( best ) ? one : best );
	return { id, who: FOLK[ mix( ( colony.seed ^ id ) >>> 0 ) % FOLK.length ], k, why: WANTS[ k ], pay: 30 + Math.round( ( kindOf( k ).cost.cash ?? 0 ) * 0.3 ), until: ( id + 1 ) * WISH_EVERY };

}

// Takes the building at ( x, y ) to its next Mk at `now`: { ok, colony, mk, reason ('none', 'top',
// 'level', 'cost') }.
export function upgrade( colony, x, y, now ) {

	const run = runColony( colony, now );
	const place = run.places.find( one => one.x === x && one.y === y );
	if ( ! place ) return { ok: false, reason: 'none', colony: run };
	const mk = place.mk ?? 1;
	const cost = upgradeCost( place.k, mk );
	if ( ! cost ) return { ok: false, reason: 'top', colony: run };
	if ( levelOf( run ).n < MKS[ mk ].level ) return { ok: false, reason: 'level', colony: run };
	if ( ! affords( run, cost ) ) return { ok: false, reason: 'cost', colony: run };
	for ( const [ res, n ] of Object.entries( cost ) ) run.stock[ res ] -= n;
	run.places = run.places.map( one => one === place ? { ...one, mk: mk + 1 } : one );
	run.spent += worthOf( cost );
	return { ok: true, colony: run, mk: mk + 1 };

}

// What's been spent on the building `place` (its cost and its upgrades').
export function placeCost( place ) {

	const total = { ...kindOf( place.k )?.cost ?? {} };
	for ( let mk = 1; mk < ( place.mk ?? 1 ); mk ++ ) for ( const [ res, n ] of Object.entries( upgradeCost( place.k, mk ) ?? {} ) ) total[ res ] = ( total[ res ] ?? 0 ) + n;
	return total;

}

// Takes down the building at ( x, y ): half its cost back (upgrades and all), as far as the stores hold.
export function remove( colony, x, y, now ) {

	const run = runColony( colony, now );
	const place = run.places.find( one => one.x === x && one.y === y ) ?? siteAt( run, x, y );
	if ( ! place ) return { ok: false, reason: 'none', colony: run };
	run.places = run.places.filter( one => one !== place );
	run.sites = run.sites.filter( one => one !== place );
	const store = storeOf( run );
	const back = {};
	for ( const [ res, n ] of Object.entries( placeCost( place ) ) ) {

		back[ res ] = Math.floor( n * REFUND );
		run.stock[ res ] = res === 'cash' ? run.stock.cash + back.cash : Math.min( capOf( store, res ), run.stock[ res ] + back[ res ] );

	}

	// (A smaller store, with a depot gone, holds no more than it can.)
	for ( const { id } of RESOURCES ) run.stock[ id ] = Math.min( capOf( store, id ), run.stock[ id ] );
	// (Colonists with no home go back to Earth.)
	run.people = Math.min( run.people, homesOf( run ) );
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

// Earth's aid (Tom, 2026-12-18: "you might just fully run out of money and have no water or any of the
// other things to make it work"): a colony that can't build even a solar array, with all it could sell
// sold, can ask Earth for AID once every AID_EVERY: enough for a solar array and an ice drill, or to
// get a smelter going again. (Smashing quarry rocks and selling the ore still works without it.)
export const AID = { cash: 150, steel: 30 };
export const AID_EVERY = HOUR / 2;
const SOLAR_COST = { cash: 50, steel: 10 };

// Whether `colony` (as it is now) is stuck: short of a solar array's steel, or of its dollars even
// with everything else it has sold.
export function stuck( colony ) {

	const stock = colony.stock;
	if ( ( stock.steel ?? 0 ) < SOLAR_COST.steel ) return true;
	const sellable = Object.entries( PRICES ).reduce( ( sum, [ res, price ] ) => sum + Math.floor( Math.max( 0, ( stock[ res ] ?? 0 ) - ( res === 'steel' ? SOLAR_COST.steel : 0 ) ) ) * price, 0 );
	return ( stock.cash ?? 0 ) + sellable < SOLAR_COST.cash;

}

// When the colony can next ask for aid (ms), 0 if it never has.
export const aidFrom = colony => colony?.aided ? colony.aided + AID_EVERY : 0;

// Earth's aid at `now`: { ok, colony, sent: AID, reason ('fine': not stuck, 'soon': aid came less than
// AID_EVERY ago) }.
export function aid( colony, now ) {

	const run = runColony( colony, now );
	if ( ! stuck( run ) ) return { ok: false, reason: 'fine', colony: run };
	if ( now < aidFrom( run ) ) return { ok: false, reason: 'soon', colony: run };
	for ( const [ res, n ] of Object.entries( AID ) ) run.stock[ res ] = ( run.stock[ res ] ?? 0 ) + n;
	run.aided = now;
	return { ok: true, colony: run, sent: { ...AID } };

}

// Whether a rock's been smashed and hauled since REGROW ago.
export const rockDown = ( colony, id, now ) => colony.rocks?.[ id ] != null && now - colony.rocks[ id ] < REGROW;

// A quarry drop-in skips the outward leg. Allow 20 m per contact for the nose,
// rock radius and smash lookahead, and stop at the edge of the unloading bay.
export function haulMs( ids ) {

	if ( ! ids.length ) return 0;
	let at = rockOf( ids[ 0 ] ), metres = 0;
	for ( const id of ids ) {

		const rock = rockOf( id );
		metres += Math.max( 0, Math.hypot( rock.east - at.east, rock.north - at.north ) - 40 );
		at = rock;

	}

	metres += Math.max( 0, Math.hypot( at.east, at.north ) - HQ.reach - 20 );
	return metres / FASTEST * 1000;

}

// Unloads a haul (the rocks smashed, in the order they were) at the HQ at `now`: { ok, colony,
// took (the rocks taken off the truck), ore (what they gave), reason }. Whole rocks only, while the
// ore store has room for them (the rest stay on the truck: build a depot); 'bad' (a rock unknown,
// twice, grown back too soon, or more than a truck holds), 'fast' (no time to have driven it),
// 'full' (no room for one).
export function unload( colony, ids, now, smashedAt = [] ) {

	const run = runColony( colony, now );
	if ( ! Array.isArray( ids ) || ! ids.length ) return { ok: false, reason: 'empty', colony: run };
	if ( new Set( ids ).size !== ids.length || ids.some( id => ! rockOf( id ) || rockDown( run, id, now ) ) ) return { ok: false, reason: 'bad', colony: run };
	if ( ids.some( id => rockOf( id ).level > levelOf( run ).n ) ) return { ok: false, reason: 'level', colony: run };
	if ( ids.some( id => {

		const rock = rockOf( id );
		return rock.dig && ( run.digs[ rock.dig ]?.stock ?? 0 ) + 1e-8 < rock.amount;

	} ) ) return { ok: false, reason: 'bad', colony: run };
	if ( loadOf( ids ) > truckOf( run ) ) return { ok: false, reason: 'bad', colony: run };
	// If the store filled mid-unload, the Worker already timed the rocks left on board.
	const fresh = ids.filter( id => ! run.onBoard?.includes( id ) );
	if ( now - run.trip < haulMs( fresh ) ) return { ok: false, reason: 'fast', colony: run };
	const store = storeOf( run );
	const took = [];
	const credited = {};
	for ( const id of ids ) {

		const goods = Object.entries( yieldOf( rockOf( id ) ) );
		if ( goods.some( ( [ res, amount ] ) => run.stock[ res ] + amount > capOf( store, res ) ) ) continue;
		for ( const [ res, amount ] of goods ) {

			run.stock[ res ] += amount;
			credited[ res ] = ( credited[ res ] ?? 0 ) + amount;

		}
		took.push( id );

	}

	if ( ! took.length ) return { ok: false, reason: 'full', colony: run };
	if ( fresh.length ) run.trip = now;
	run.hauled = ( run.hauled ?? 0 ) + 1;
	run.onBoard = ids.filter( id => ! took.includes( id ) );
	const rocks = {};
	for ( const [ id, at ] of Object.entries( run.rocks ) ) if ( now - at < REGROW ) rocks[ id ] = at;
	// Bound client times to this trip. Older clients only supplied ids.
	took.forEach( id => {

		const rock = rockOf( id );
		if ( rock.dig ) {

			run.digs[ rock.dig ].stock = Math.max( 0, run.digs[ rock.dig ].stock - rock.amount );
			return;

		}
		const at = smashedAt[ ids.indexOf( id ) ];
		const start = colony.onBoard?.includes( id ) ? 0 : colony.trip;
		rocks[ id ] = Number.isFinite( at ) ? Math.max( start, Math.min( now, at ) ) : now;

	} );
	run.rocks = rocks;
	return { ok: true, colony: run, took, ore: credited.ore ?? 0, credited };

}

// The truck's load for a haul's rocks.
const weightOf = rock => rock?.weight ?? rock?.ore ?? 0;
export const loadOf = ids => ids.reduce( ( sum, id ) => sum + weightOf( rockOf( id ) ), 0 );

// Whether a rock can go on the truck now (`truck`, truckOf, at most).
export const fits = ( ids, id, truck = TRUCK ) => loadOf( ids ) + weightOf( rockOf( id ) ) <= truck;

// Researches `id` at `now`: { ok, colony, reason ('kind', 'done', 'level', 'needs', 'cost') }.
export function research( colony, id, now ) {

	const run = runColony( colony, now );
	const tech = techOf( id );
	if ( ! tech ) return { ok: false, reason: 'kind', colony: run };
	if ( hasTech( run, id ) ) return { ok: false, reason: 'done', colony: run };
	if ( levelOf( run ).n < tech.level ) return { ok: false, reason: 'level', colony: run };
	if ( tech.needs && ! hasTech( run, tech.needs ) ) return { ok: false, reason: 'needs', colony: run };
	if ( ! affords( run, tech.cost ) ) return { ok: false, reason: 'cost', colony: run };
	for ( const [ res, n ] of Object.entries( tech.cost ) ) run.stock[ res ] -= n;
	run.techs = [ ...run.techs ?? [], id ];
	run.spent += tech.cost.cash / 5;
	return { ok: true, colony: run, tech: id };

}

// The next ring of land, or null with all bought.
export const nextLand = colony => LAND[ colony?.land ?? 0 ] ?? null;

// Buys the next ring of land at `now`: { ok, colony, reason ('all', 'level', 'cost') }.
export function buyLand( colony, now ) {

	const run = runColony( colony, now );
	const ring = nextLand( run );
	if ( ! ring ) return { ok: false, reason: 'all', colony: run };
	if ( levelOf( run ).n < ring.level ) return { ok: false, reason: 'level', colony: run };
	if ( ! affords( run, ring.cost ) ) return { ok: false, reason: 'cost', colony: run };
	for ( const [ res, n ] of Object.entries( ring.cost ) ) run.stock[ res ] -= n;
	run.land = ( run.land ?? 0 ) + 1;
	run.spent += worthOf( ring.cost );
	return { ok: true, colony: run, land: run.land };

}

// What outpost `id`'s next step costs (setting it up, or its next Mk), or null at Mk 3.
export function outpostCost( colony, id ) {

	const site = outpostOf( id );
	const mk = colony?.outposts?.[ id ]?.mk ?? 0;
	if ( ! site || mk >= MK_COST.length ) return null;
	return Object.fromEntries( Object.entries( site.cost ).map( ( [ res, n ] ) => [ res, Math.round( n * MK_COST[ mk ] ) ] ) );

}

// Sets up outpost `id`, or takes it to its next Mk, at `now`: { ok, colony, mk, reason ('kind',
// 'top', 'level', 'cost') }.
export function growOutpost( colony, id, now ) {

	const run = runColony( colony, now );
	const dig = rockOf( id )?.dig;
	if ( dig ) {

		const pit = run.digs[ dig ] ?? { mk: 0, stock: 0 };
		const cost = digCost( pit.mk );
		if ( ! cost ) return { ok: false, reason: 'top', colony: run };
		if ( ! run.found?.includes( dig ) || rockOf( id ).level > levelOf( run ).n ) return { ok: false, reason: 'level', colony: run };
		if ( ! affords( run, cost ) ) return { ok: false, reason: 'cost', colony: run };
		for ( const [ res, n ] of Object.entries( cost ) ) run.stock[ res ] -= n;
		run.spent += worthOf( cost );
		run.digs[ dig ] = { ...pit, mk: pit.mk + 1 };
		return { ok: true, colony: run, mk: pit.mk + 1, dig };

	}
	const site = outpostOf( id );
	if ( ! site ) return { ok: false, reason: 'kind', colony: run };
	const cost = outpostCost( run, id );
	if ( ! cost ) return { ok: false, reason: 'top', colony: run };
	if ( levelOf( run ).n < site.level ) return { ok: false, reason: 'level', colony: run };
	if ( ! affords( run, cost ) ) return { ok: false, reason: 'cost', colony: run };
	for ( const [ res, n ] of Object.entries( cost ) ) run.stock[ res ] -= n;
	const post = run.outposts?.[ id ] ?? { mk: 0, stock: {} };
	run.outposts = { ...run.outposts, [ id ]: { ...post, mk: post.mk + 1 } };
	run.spent += worthOf( cost );
	return { ok: true, colony: run, mk: post.mk + 1 };

}

// What a cargo run from outpost `id` costs in fuel, and how long (ms) it takes.
export const runFuel = ( colony, id ) => Math.round( ( outpostOf( id )?.fuel ?? 0 ) * ( colony?.places?.some( place => place.k === 'spaceport' ) ? 0.5 : 1 ) );
export const runMs = ( colony, id ) => ( outpostOf( id )?.hours ?? 0 ) * HOUR * ( hasTech( colony, 'rovers' ) ? 0.5 : 1 );

// Sends a cargo run from outpost `id` at `now`: what's in its stores, CARGO at most, comes home
// when it's due. { ok, colony, load, due, reason ('none' (no outpost), 'away' (one on its way),
// 'fuel', 'empty') }.
export function sendCargo( colony, id, now ) {

	const run = runColony( colony, now );
	const post = run.outposts?.[ id ];
	if ( ! post || ! outpostOf( id ) ) return { ok: false, reason: 'none', colony: run };
	if ( run.cargo.some( one => one.from === id ) ) return { ok: false, reason: 'away', colony: run };
	const fuel = runFuel( run, id );
	if ( run.stock.fuel < fuel ) return { ok: false, reason: 'fuel', colony: run };
	const load = {};
	let room = CARGO;
	for ( const res of Object.keys( outpostOf( id ).makes ) ) {

		const n = Math.min( room, Math.floor( post.stock[ res ] ?? 0 ) );
		if ( n > 0 ) load[ res ] = n;
		room -= Math.max( 0, n );

	}

	if ( ! Object.keys( load ).length ) return { ok: false, reason: 'empty', colony: run };
	const stock = { ...post.stock };
	for ( const [ res, n ] of Object.entries( load ) ) stock[ res ] -= n;
	run.outposts = { ...run.outposts, [ id ]: { ...post, stock } };
	run.stock.fuel -= fuel;
	const due = now + runMs( run, id );
	run.cargo = [ ...run.cargo, { from: id, load, due } ];
	return { ok: true, colony: run, load, due };

}

export function launchFuel( colony ) {

	const port = colony.places.find( place => place.k === 'spaceport' );
	return port && zoneAt( colony, port.x, port.y ) === 'i' ? EXPORT_FUEL * 0.9 : EXPORT_FUEL;

}

// Launches `n` rare metals to Earth from the spaceport at `now`, paying at most `most` coins (what's
// left of today's EXPORT_DAY): { ok, colony, coins, sent, reason ('port', 'kind', 'short', 'fuel',
// 'cap') }. (The Worker records the coins.)
export function exportMetals( colony, n, now, most = EXPORT_DAY ) {

	const run = runColony( colony, now );
	if ( ! run.places.some( place => place.k === 'spaceport' ) ) return { ok: false, reason: 'port', colony: run };
	if ( ! Number.isInteger( n ) || n < EXPORT_LEAST || n > SELL_MOST ) return { ok: false, reason: 'kind', colony: run };
	const sent = Math.min( n, Math.floor( most / EXPORT_COINS ) );
	if ( sent < EXPORT_LEAST ) return { ok: false, reason: 'cap', colony: run };
	if ( Math.floor( run.stock.metals + 1e-6 ) < sent ) return { ok: false, reason: 'short', colony: run };
	if ( run.stock.fuel < launchFuel( run ) ) return { ok: false, reason: 'fuel', colony: run };
	const coins = Math.floor( sent * EXPORT_COINS );
	run.stock.metals -= sent;
	run.stock.fuel -= launchFuel( run );
	run.exported = ( run.exported ?? 0 ) + coins;
	return { ok: true, colony: run, coins, sent };

}

// Gives the colony's terraforming gas to the meter for all of Mars at `now`: { ok, colony, given,
// reason ('none') }. (The Worker adds it to the meter.)
export function release( colony, now ) {

	const run = runColony( colony, now );
	const given = Math.floor( run.stock.terra ?? 0 );
	if ( given < 1 ) return { ok: false, reason: 'none', colony: run };
	run.stock.terra -= given;
	run.terraformed = ( run.terraformed ?? 0 ) + given;
	return { ok: true, colony: run, given };

}

// A colony as saved and sent: whole numbers to the hundredth, rocks grown back dropped.
export function tidy( colony, now ) {

	const round = n => Math.round( n * 100 ) / 100;
	const rocks = {};
	for ( const [ id, at ] of Object.entries( colony.rocks ?? {} ) ) if ( now - at < REGROW ) rocks[ id ] = at;
	const stock = Object.fromEntries( [ 'cash', ...RESOURCES.map( res => res.id ), ...POINTS.map( res => res.id ) ].map( id => [ id, round( colony.stock[ id ] ?? 0 ) ] ) );
	const outposts = Object.fromEntries( Object.entries( colony.outposts ?? {} ).map( ( [ id, post ] ) => [ id, { mk: post.mk, stock: Object.fromEntries( Object.entries( post.stock ?? {} ).map( ( [ res, n ] ) => [ res, round( n ) ] ) ) } ] ) );
	return {
		...colony.manifest ? { manifest: { ...colony.manifest } } : {},
		digs: copyDigs( colony ), friendship: colony.friendship ?? 0, visits: { ...colony.visits }, seed: colony.seed,
		zones: { ...colony.zones }, found: colony.found ?? [], scouted: [ ...colony.scouted ?? [] ], goals: [ ...colony.goals ?? [] ], hauled: colony.hauled ?? 0, at: colony.at, stock, places: colony.places.map( ( { k, x, y, mk } ) => mk > 1 ? { k, x, y, mk } : { k, x, y } ), spent: round( colony.spent ), trip: colony.trip, rocks, people: round( colony.people ?? 0 ),
		filled: [ ...colony.filled ?? [] ], orders: colony.orders ?? 0, techs: [ ...colony.techs ?? [] ], land: colony.land ?? 0, outposts,
		cargo: ( colony.cargo ?? [] ).map( ( { from, load, due } ) => ( { from, load: { ...load }, due } ) ), exported: colony.exported ?? 0, terraformed: colony.terraformed ?? 0,
		...colony.onBoard?.length ? { onBoard: [ ...colony.onBoard ] } : {},
		...colony.aided ? { aided: colony.aided } : {},
		sites: ( colony.sites ?? [] ).map( ( { k, x, y, due } ) => ( { k, x, y, due } ) ), explored: [ ...colony.explored ?? [] ], events: [ ...colony.events ?? [] ], wishes: [ ...colony.wishes ?? [] ],
		...colony.supplied ? { supplied: colony.supplied } : {},
		...colony.plan === 0 ? { plan: 0 } : {},
	};

}

// A colony read back (from the database, or the page's own keeping): null if it isn't one.
export function readColony( data ) {

	if ( ! data || typeof data !== 'object' || ! data.stock || ! Array.isArray( data.places ) ) return null;
	const n = v => Number.isFinite( Number( v ) ) ? Number( v ) : 0;
	const colony = {
		digs: copyDigs( data ), friendship: Math.max( 0, Math.floor( n( data.friendship ) ) ), seed: data.seed >>> 0,
		visits: Object.fromEntries( Object.entries( data.visits ?? {} ).filter( ( [ id, at ] ) => /^[0-7]$/.test( id ) && Number.isFinite( at ) ) ),
		found: BIOMES.filter( site => Array.isArray( data.found ) && data.found.includes( site.id ) ).map( site => site.id ),
		scouted: DEPOSITS.filter( one => Array.isArray( data.scouted ) && data.scouted.includes( one.id ) ).map( one => one.id ),
		goals: GOALS.filter( goal => Array.isArray( data.goals ) && data.goals.includes( goal.id ) ).map( goal => goal.id ),
		hauled: Math.max( 0, Math.floor( n( data.hauled ) ) ),
		...data.manifest ? { manifest: Object.fromEntries( Object.keys( IMPORTS ).map( item => [ item, Math.min( SHIP_CAP, Math.max( 0, Math.floor( n( data.manifest[ item ] ) ) ) ) ] ) ) } : {},
		at: n( data.at ), trip: n( data.trip ?? data.at ), spent: n( data.spent ),
		// (A colony from before Mars dollars starts with START's.)
		stock: { cash: data.stock.cash == null ? START.cash : n( data.stock.cash ), ...Object.fromEntries( [ ...RESOURCES, ...POINTS ].map( res => [ res.id, Math.max( 0, n( data.stock[ res.id ] ) ) ] ) ) },
		people: Math.max( 0, n( data.people ) ), orders: n( data.orders ),
		techs: Array.isArray( data.techs ) ? [ ...new Set( data.techs.filter( id => techOf( id ) ) ) ] : [],
		land: Math.max( 0, Math.min( LAND.length, Math.floor( n( data.land ) ) ) ),
		outposts: Object.fromEntries( Object.entries( data.outposts ?? {} ).filter( ( [ id, post ] ) => outpostOf( id ) && Number.isInteger( post?.mk ) && post.mk >= 1 && post.mk <= MK_COST.length ).map( ( [ id, post ] ) => [ id, { mk: post.mk, stock: Object.fromEntries( Object.keys( outpostOf( id ).makes ).map( res => [ res, Math.max( 0, n( post.stock?.[ res ] ) ) ] ) ) } ] ) ),
		cargo: Array.isArray( data.cargo ) ? data.cargo.filter( run => outpostOf( run?.from ) && Number.isFinite( run.due ) && run.load && typeof run.load === 'object' ).map( run => ( { from: run.from, due: run.due, load: Object.fromEntries( Object.keys( outpostOf( run.from ).makes ).filter( res => n( run.load[ res ] ) > 0 ).map( res => [ res, n( run.load[ res ] ) ] ) ) } ) ) : [],
		exported: n( data.exported ), terraformed: n( data.terraformed ),
		...Array.isArray( data.onBoard ) ? { onBoard: data.onBoard.filter( rockOf ) } : {},
		...n( data.aided ) > 0 ? { aided: n( data.aided ) } : {},
		...n( data.supplied ) > 0 ? { supplied: Math.floor( n( data.supplied ) ) } : {},
		sites: Array.isArray( data.sites ) ? data.sites.filter( site => kindOf( site?.k ) && Number.isInteger( site.x ) && Number.isInteger( site.y ) && Number.isFinite( site.due ) ).map( ( { k, x, y, due } ) => ( { k, x, y, due } ) ) : [],
		explored: DISTRICTS.filter( one => one.far && Array.isArray( data.explored ) && data.explored.includes( one.id ) ).map( one => one.id ),
		events: Array.isArray( data.events ) ? data.events.filter( Number.isInteger ).slice( - 6 ) : [],
		wishes: Array.isArray( data.wishes ) ? data.wishes.filter( Number.isInteger ).slice( - 6 ) : [],
		filled: Array.isArray( data.filled ) ? data.filled.filter( id => typeof id === 'string' && /^\d+-\d+$/.test( id ) ).slice( - ORDERS ) : [],
		places: data.places.filter( place => kindOf( place?.k ) && Number.isInteger( place.x ) && Number.isInteger( place.y ) ).map( ( { k, x, y, mk } ) => Number.isInteger( mk ) && mk > 1 && mk <= MKS.length ? { k, x, y, mk } : { k, x, y } ),
		rocks: Object.fromEntries( Object.entries( data.rocks ?? {} ).filter( ( [ id, at ] ) => rockOf( id ) && Number.isFinite( at ) ) ),
	};
	colony.zones = {};
	for ( const [ key, zone ] of Object.entries( data.zones ?? {} ) ) {

		const [ x, y ] = key.split( ',' ).map( Number );
		if ( zone && key === `${ x },${ y }` && canPaint( colony, x, y, zone ) ) colony.zones[ key ] = zone;

	}
	return colony;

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

const INTERVAL = 20 * 60000;
const needs = [
	{ icon: '💧', resource: 'water', amount: 20, likes: 'drill' },
	{ icon: '🌱', resource: 'food', amount: 8, likes: 'greenhouse' },
	{ icon: '🪨', resource: 'ore', amount: 30, likes: 'smelter' },
];

export const friendshipBonus = colony => 5 * [ 5, 15, 40 ].filter( n => colony.friendship >= n ).length;

export function visitorCount( colony ) {

	const level = levelOf( colony ).n;
	if ( level < 2 ) return 0;
	const green = colony.places.some( p => p.k === 'greenhouse' );
	const noisy = colony.places.some( home => home.k === 'habitat' && (
		neighbours.some( ( [ dx, dy ] ) => zoneAt( colony, home.x + dx, home.y + dy ) === 'i' ) ||
		colony.places.some( p => adjacent( home, p ) && ZONES.i.kinds.includes( p.k ) )
	) );
	return Math.min( 8, level + 1 ) - Number( ! green ) - Number( noisy );

}

export function martianNeed( colony, visitor, now, count = visitorCount( colony ) ) {

	if ( ! Number.isInteger( visitor ) || visitor < 0 || visitor >= count ) return null;
	if ( now - colony.visits?.[ visitor ] < INTERVAL ) return null;
	const slot = Math.floor( now / INTERVAL );
	const roll = Math.imul( colony.seed ^ slot, 2654435761 ) >>> 0;
	return { ...needs[ ( roll + visitor ) % needs.length ], slot, cash: 12 + ( roll + visitor * 7 ) % 9 };

}

export function giveMartian( colony, visitor, slot, now ) {

	const run = runColony( colony, now );
	const need = martianNeed( run, visitor, now );
	if ( ! need || need.slot !== slot ) return { ok: false, reason: 'gone', colony: run };
	if ( ! ( run.stock[ need.resource ] >= need.amount ) ) return { ok: false, reason: 'cost', colony: run };
	run.stock[ need.resource ] -= need.amount;
	run.stock.cash += need.cash;
	run.visits = { ...run.visits, [ visitor ]: now };
	run.friendship = ( run.friendship ?? 0 ) + 1;
	const bonus = friendshipBonus( run );
	if ( run.friendship === 10 ) {

		const site = BIOMES.find( site => ! run.found.includes( site.id ) );
		if ( site ) run.found = [ ...run.found, site.id ];

	}
	if ( run.friendship === 20 ) {

		const tech = TECHS.find( tech => ! hasTech( run, tech.id ) && ( ! tech.needs || hasTech( run, tech.needs ) ) );
		if ( tech ) run.techs = [ ...run.techs, tech.id ];

	}
	const given = run.friendship === 50 ? 500 : 0;
	run.terraformed = ( run.terraformed ?? 0 ) + given;
	return { ok: true, colony: run, cash: need.cash, given, milestone: bonus > friendshipBonus( colony ) ? bonus : 0 };

}

// The guide (Tom, 2026-12-19: "it's still very confusing... it also doesn't seem like it matters"): one
// goal at a time, in order, each paying `pay` when done and claimed (claimGoal; the Worker checks it's
// done). `why` says what it's for, `how` what to do. After the last, the colony's yours.
const has = ( colony, ...ids ) => colony.places.some( place => ids.includes( place.k ) );
export const GOALS = [
	{ id: 'solar', icon: '🔆', text: 'Build a solar array', why: 'Everything but your lander needs power.', how: 'Tap a ringed 🔆 plot on Sunrise Rim (or the project along the bottom), then Build.', pay: { cash: 40 }, done: c => has( c, 'solar' ) },
	{ id: 'drill', icon: '🧊', text: 'Put an ice drill on the ice', why: 'Water: for steel, air and food later.', how: 'Frost Hollow is the crater of pale ice by your lander. Tap a 🧊 plot there.', pay: { cash: 40 }, done: c => has( c, 'drill' ) },
	{ id: 'haul', icon: '🛻', text: 'Bring home a load of ore', why: 'Ore makes steel, and steel builds everything.', how: 'Tap Drive, head for the rocks marked on the plain, smash some at speed, then drive into the green ring at the lander.', pay: { cash: 50, steel: 10 }, done: c => ( c.hauled ?? 0 ) > 0 },
	{ id: 'smelter', icon: '🏭', text: 'Build a smelter', why: 'It turns ore and water into steel by itself.', how: 'Its plot is by the Rust Vein, where a digger next door will feed it.', pay: { cash: 60 }, done: c => has( c, 'smelter' ) },
	{ id: 'scout', icon: '🔭', text: 'Scout a ? out on the plain', why: 'More ice and ore lie out in the dark.', how: 'Drive out to one of the ? markers round your base.', pay: { cash: 30 }, done: c => ( c.scouted ?? [] ).length > 0 },
	{ id: 'beacon', icon: '📡', text: 'Put up a beacon', why: 'A beacon lights the ground round it, so your base can spread toward what you found.', how: 'Beacon plots sit at the edge of the light. Tap a 📡 one.', pay: { cash: 40, steel: 10 }, done: c => has( c, 'beacon' ) },
	{ id: 'store', icon: '🛢️', text: 'Build a store', why: 'Your lander holds only 300 of each thing.', how: 'A water tank, ore yard or steel rack: whichever runs full first.', pay: { cash: 40 }, done: c => has( c, 'tank', 'yard', 'rack', 'gastank', 'pantry', 'warehouse', 'depot', 'silo' ) },
	{ id: 'outpost', icon: '⛺', text: 'Grow into an Outpost', why: 'Every building you put up grows the colony. Outposts take colonists.', how: 'Keep building: the bar up top shows how close you are.', pay: { cash: 80 }, done: c => levelOf( c ).n >= 2 },
	{ id: 'explore', icon: '🚩', text: 'Drive out and claim a new place', why: 'Each place has ground that suits something: a basin for homes, a hard flat for industry.', how: 'Flags out on the plain mark places your scouts have seen. Tap Drive and go to one. (Or tap a flag from above and send a survey team.)', pay: { cash: 60 }, done: c => DISTRICTS.some( one => one.far && reached( c, one ) ) },
	{ id: 'habitat', icon: '🏠', text: 'Build a habitat', why: 'Colonists pay rent, but they need homes.', how: 'Supply ships bring colonists for empty homes.', pay: { cash: 60 }, done: c => has( c, 'habitat' ) },
	{ id: 'air', icon: '🫧', text: 'Keep them breathing: an oxygen plant', why: 'Colonists breathe oxygen. Short of it, they leave.', how: 'Its plot is next to an ice drill, for a bonus.', pay: { cash: 60 }, done: c => has( c, 'electrolyser' ) },
	{ id: 'food', icon: '🥬', text: 'And eating: a greenhouse', why: 'Colonists eat food. Short of it, they leave.', how: 'Its plot is next to a habitat: fresh food, more rent.', pay: { cash: 60 }, done: c => has( c, 'greenhouse' ) },
	{ id: 'base', icon: '🏗️', text: 'Grow into a Base', why: 'Bases open factories, the warehouse and the reactor.', how: 'Keep building and upgrading.', pay: { cash: 150 }, done: c => levelOf( c ).n >= 3 },
];
const GOAL = new Map( GOALS.map( goal => [ goal.id, goal ] ) );
// What each building goal asks for, so the page can point at it.
const GOAL_KINDS = { solar: [ 'solar' ], drill: [ 'drill' ], smelter: [ 'smelter' ], beacon: [ 'beacon' ], store: [ 'tank', 'yard', 'rack' ], habitat: [ 'habitat' ], air: [ 'electrolyser' ], food: [ 'greenhouse' ] };
export const goalKinds = colony => GOAL_KINDS[ goalNow( colony )?.id ] ?? [];
// The plots the page shows (Tom, 2026-12-19 and 12-23: "way too complicated"): a new colony met
// fifteen kinds of building at once, most of them locked. Till the guide's asked for its store, only
// the kinds it's asked for so far (and any put up already) are shown; then, or from level 2, all that
// are open. Only what's shown: the rules let any open plot be built on, as ever.
export function shownPlots( colony ) {

	const open = openPlots( colony );
	const at = GOALS.indexOf( goalNow( colony ) );
	const all = GOALS.findIndex( goal => goal.id === 'store' );
	if ( at < 0 || at > all || levelOf( colony ).n > 1 ) return open;
	const kinds = new Set( [ ...GOALS.slice( 0, at + 1 ).flatMap( goal => GOAL_KINDS[ goal.id ] ?? [] ), ...raised( colony ).map( place => place.k ) ] );
	return open.filter( plot => kinds.has( plot.k ) );

}

// Where to drive next, for the arrow while driving: `at` { east, north } the car's, `load` on the
// truck and `truck` what it holds, `gone( id )` whether a rock's down, `materials` whether building
// materials are on; `heading` the way the car faces (degrees), so that of the rocks it's one ahead,
// not one a little nearer behind. Returns { icon, text, east, north } or null (nothing out there to drive to).
export function driveTo( colony, { at, load = 0, truck = TRUCK, heading = null, gone = () => false, materials = false, now = Date.now() } ) {

	if ( ! colony ) return null;
	const near = list => list.reduce( ( best, one ) => {

		const d = Math.hypot( one.east - at.east, one.north - at.north );
		return ! best || d < best.d ? { ...one, d } : best;

	}, null );
	const home = ( icon, text ) => ( { icon, text, east: 0, north: 0 } );
	const goal = goalNow( colony )?.id;
	// A good load goes home (the first one as soon as it's worth the drive).
	if ( load >= truck - 8 || ( goal === 'haul' && load >= truck * 0.4 ) ) return home( '🛬', 'Unload at your lander' );
	if ( colony.sites?.length ) {

		if ( ! materials ) return home( '🚧', 'Load materials at your lander' );
		const site = near( colony.sites.map( one => ( { ...cellMiddle( one.x, one.y ), k: one.k } ) ) );
		return { icon: '🚧', text: `Deliver to the ${ kindOf( site.k ).name.toLowerCase() }`, east: site.east, north: site.north };

	}
	// What the guide asks to be built, once it can be paid for: home, to build it.
	const kind = goalKinds( colony ).map( kindOf ).find( one => affords( colony, one.cost ) );
	if ( kind ) return { ...home( '🏗️', `Go home and build: ${ kind.name.toLowerCase() }` ), build: kind.id };
	if ( goal === 'scout' ) {

		const one = near( DEPOSITS.filter( one => ! foundDeposit( colony, one ) ).map( depositMiddle ) );
		if ( one ) return { icon: '❓', text: 'Something out there', east: one.east, north: one.north };

	}
	const event = eventAt( colony, now );
	if ( event ) return { icon: event.icon, text: event.name, east: event.east, north: event.north };
	const far = near( farShown( colony ).map( one => ( { ...cellMiddle( one.x, one.y ), name: one.name } ) ) );
	if ( far && ! load ) return { icon: '🚩', text: far.name, east: far.east, north: far.north };
	const cost = one => {

		const e = one.east - at.east, n = one.north - at.north;
		const turn = heading === null ? 0 : Math.abs( ( ( Math.atan2( e, n ) * 180 / Math.PI - heading ) % 360 + 540 ) % 360 - 180 );
		return Math.hypot( e, n ) * ( 1 + turn / 90 );

	};
	const rock = ROCKS.filter( one => ! one.biome && ! gone( one.id ) ).reduce( ( best, one ) => ! best || cost( one ) < cost( best ) ? one : best, null );
	return rock ? { icon: '🪨', text: 'Rocks to smash', east: rock.east, north: rock.north } : null;

}

// The goal to show now: the first not claimed, or null with all claimed.
export function goalNow( colony ) {

	return GOALS.find( goal => ! ( colony?.goals ?? [] ).includes( goal.id ) ) ?? null;

}

// Claims goal `id` at `now` (it must be the one showing): { ok, colony, pay, reason ('bad', 'order', 'done' (claimed), 'not') }.
export function claimGoal( colony, id, now ) {

	const run = runColony( colony, now );
	const goal = GOAL.get( id );
	if ( ! goal ) return { ok: false, reason: 'bad', colony: run };
	if ( ( run.goals ?? [] ).includes( id ) ) return { ok: false, reason: 'done', colony: run };
	if ( goalNow( run )?.id !== id ) return { ok: false, reason: 'order', colony: run };
	if ( ! goal.done( run ) ) return { ok: false, reason: 'not', colony: run };
	for ( const [ res, n ] of Object.entries( goal.pay ) ) run.stock[ res ] = res === 'cash' ? run.stock.cash + n : Math.min( capOf( storeOf( run ), res ), run.stock[ res ] + n );
	run.goals = [ ...run.goals ?? [], id ];
	return { ok: true, colony: run, pay: { ...goal.pay } };

}

// --- A colony from before the plan (Tom, 2026-12-19: "it's remaking my whole thing mid-game, which
// is making it more confusing"). Its buildings stand where they were put, off the plan's plots.
export const offPlan = colony => planned( colony ) ? colony.places.filter( place => plotAt( place.x, place.y )?.k !== place.k ) : [];
// Which of them have a free plot of their kind to go to (nearest the lander first): [ { place, plot } ].
export function movable( colony ) {

	const taken = new Set( [ ...colony.places, ...colony.sites ?? [] ].map( place => `${ place.x },${ place.y }` ) );
	const moves = [];
	for ( const place of offPlan( colony ) ) {

		const plot = PLOTS.filter( one => one.k === place.k && ! taken.has( `${ one.x },${ one.y }` ) ).sort( ( a, b ) => Math.hypot( a.x - 5, a.y - 5 ) - Math.hypot( b.x - 5, b.y - 5 ) )[ 0 ];
		if ( ! plot ) continue;
		taken.add( `${ plot.x },${ plot.y }` );
		moves.push( { place, plot } );

	}
	return moves;

}
// Moves those onto their plots, their Mk kept. One with no plot left stays standing and working
// where it is: a tidy-up never costs a building (Tom's own town would have lost 17 of 99 and a fifth
// of its people). Zones painted before the plan stay too: they aren't drawn, and still add to the stores
// built on them. { ok, colony, moved, stay, reason ('none') }.
export function replan( colony, now ) {

	const run = runColony( colony, now );
	const moves = movable( run );
	if ( ! moves.length ) return { ok: false, reason: 'none', colony: run };
	const to = new Map( moves.map( ( { place, plot } ) => [ place, plot ] ) );
	const explored = new Set( run.explored ?? [] );
	for ( const { plot } of moves ) if ( districtOf( plot.d ).far ) explored.add( plot.d );
	run.places = run.places.map( place => to.has( place ) ? { ...place, x: to.get( place ).x, y: to.get( place ).y } : place );
	run.explored = [ ...explored ];
	return { ok: true, colony: run, moved: moves.length, stay: offPlan( run ).length };

}
// A new colony in place of this one (what's been sent to Earth and given to the sky is kept).
export function restart( colony, now ) {

	return { ok: true, colony: { ...newColony( now ), exported: colony.exported ?? 0, terraformed: colony.terraformed ?? 0 } };

}

// What the page shows (UI only, the rules don't care): systems open one at a time so a new colony
// starts calm.
export function opens( colony, what ) {

	const level = levelOf( colony ).n;
	const claimed = ( colony?.goals ?? [] ).length;
	switch ( what ) {

		case 'market': return claimed >= 2 || level >= 2;
		case 'orders': return level >= 2;
		case 'grow': return level >= 3;
		case 'zones': return level >= 3;
		case 'jobs': return has( colony, 'habitat' );
		case 'martians': return level >= 2;
		// (The expansion's, one after another: a far place once the guide asks for one, sites that take
		// time and things happening on the plain from a Base, colonists' wishes once the guide's done.)
		case 'far': return claimed >= GOALS.findIndex( goal => goal.id === 'explore' ) || level >= 3;
		case 'sites': return level >= 3;
		case 'events': return level >= 3;
		case 'wishes': return level >= 3 && claimed >= GOALS.length;
		default: return true;

	}

}
