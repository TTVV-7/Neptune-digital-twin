// The Workshop's rules (workshop.js shows it, Tom 2026-12-22: "a bulldozer kind of upgrade... collect
// a certain amount of trees and then it builds you something"): what each thing smashed in City Drive
// gives, what that builds, and what the car can go through with it on. Plain data and small functions,
// nothing of the page or three.js, so the tests run them in node.

export const MATERIALS = [
	{ id: 'wood', name: 'Wood', from: 'trees, fences and benches' },
	{ id: 'metal', name: 'Metal', from: 'cars, lamps and signs' },
	{ id: 'stone', name: 'Stone', from: 'walls, planters and bollards' },
];

// What a hit gives, by the name it scores under (smash.js, impacts.js, main.js): [ material, how many ].
const GIVES = Object.create( null );
const give = ( material, many, names ) => { for ( const name of names ) GIVES[ name ] = [ material, many ]; };
give( 'wood', 8, [ 'Tree felled' ] );
give( 'wood', 3, [ 'Sapling' ] );
give( 'wood', 2, [ 'Garden shed', "Lifeguard's chair", 'Kayak rack', 'Picnic table', 'Fish crates', 'Fruit stall', 'Dock locker', 'Food cart', 'Popcorn cart', "Scorers' table", 'Information desk', 'Power pole', 'Newsstand', 'Sidewalk shed' ] );
give( 'wood', 1, [ 'Picnic bench', 'Tee sign', 'Garden chairs', 'Gazebo', 'Woodpile', 'Greenhouse', 'Washing line', 'Vegetable bed', 'Beach loungers', 'Beach basket', 'Windbreak', 'Compost bin', "Painter's easel", 'Fruit barrow', 'Tea stall', 'Bread stall', 'Garland stall', 'Durian cart', 'Bench', 'Fence', 'Picket fence', 'Hedge', 'Café table', 'Sign board', 'Dock post', 'Seat', 'Signpost' ] );
give( 'metal', 12, [ 'Bus' ] );
give( 'metal', 8, [ 'Parked truck' ] );
give( 'metal', 5, [ 'Car', 'Parked car' ] );
give( 'metal', 3, [ 'Cart corral', 'Donation bins', 'Community mailbox', 'Golf cart', 'Camper trailer', 'Boat on its trailer', 'Telephone boxes', 'Forklift', 'Dumpster', 'Billboard', 'Bus shelter', 'Motorbike' ] );
give( 'metal', 2, [ 'Ticket machine', 'Coin viewer', 'Parcel lockers', 'Recycling bin', 'Dumpster', 'Public toilet', 'Bike shelter', 'Motor scooter', 'Car charger', 'Suit of armor', 'Street lamp', 'Traffic light', 'Lamp', 'Flagpole', 'Gas pump', 'Boom gate', 'Gate post', 'Gate', 'Toll booth', 'Price sign', 'Power box', 'Drinks machine', 'Bus stop', 'Swing set', 'Slide', 'Phone box', 'Basket', 'Subway railing', 'Street kiosk', 'Hot dog cart', 'Metro entrance', 'Drinking fountain', 'Subway entrance', 'Parked bicycles', 'Telephone box', 'Underground entrance', 'Hire bikes' ] );
give( 'metal', 1, [ 'Trampoline', 'Road sign', 'Backyard pool', 'Garden parasol', 'Hot tub', 'Basketball hoop', 'Guard rail', 'Height bar', 'Cycle barrier', 'Water fountain', 'Water tap', 'Velvet rope', 'Bin', 'News box', 'Post box', 'Mail box', 'Hydrant', 'Stop sign', 'Give way sign', 'Trail marker', 'Parking meter', 'Bike rack', 'Bike share dock', 'Scooters', 'Railing', 'Railings', 'Patio rail', 'Street sign', 'Steam stack', 'Café chair', 'Ice chest', 'Iron fence', 'Trash cans', 'Canopy', 'Litter basket', 'Parked bike', 'Litter bin', 'Wheelie bins', 'Corner mirror', 'Newspaper boxes', 'Parked scooters', 'Parked motorcycles', 'Barrier', 'Paan shop', 'Crossing post', 'Bollards', 'Signpost', 'Street map', 'Courtside seats', 'Rack of balls' ] );
give( 'stone', 6, [ 'Through a building' ] );
give( 'stone', 4, [ 'Wall smashed' ] );
give( 'stone', 2, [ 'Stone bench' ] );
give( 'stone', 1, [ 'Road barrier', 'Urn of flowers', 'Priceless vase', 'Blue hippo', 'Planter', 'Bollard', 'Flower tub', 'Stone block', 'Garden wall', 'Statue', 'Sculpture', 'Stone urn', 'Flower pots', 'Kerb blocks', 'Water pots', 'Flower bed', 'Cactus bed', 'Potted palm' ] );

// (Inside buildings.)
give( 'wood', 1, [ 'Sofa', 'Armchair', 'Coffee table', 'Bookshelf', 'Dining table', 'Chair', 'Bed', 'Nightstand', 'Wardrobe', 'Kitchen counter', 'Desk', 'Meeting table', 'Checkout', 'Crates' ] );
give( 'metal', 1, [ 'Television', 'Fridge', 'Stove', 'Filing cabinet', 'Copier', 'Water cooler', 'Shop shelves', 'Clothes rack', 'Drinks fridge', 'Storage rack', 'Barrels' ] );
give( 'stone', 1, [ 'Pillar', 'Bathtub', 'Toilet', 'Bathroom sink' ] );

export const givenBy = name => GIVES[ name ] ?? null;

// The fittings for the front of the car, each needing the one before and taking its place. Its
// `power` is what the car's hits go by (impacts.js, smash.js, traffic.js, main.js):
//   loss: the share of the speed a hit usually costs that it still does
//   fell: the speed (m/s) that brings a grown tree down (25 with none)
//   hurt: the share of the damage a hit usually does the car that it still does
//   through: goes through buildings' walls
//   into: without that, how far a hard crash breaks into one, in lengths of the car (BREAK_IN with none on)
export const BREAK_IN = 1.5;
export const FITTINGS = [
	{ id: 'bar', name: 'Bull bar', does: 'Knock small things flying without slowing down, and bring trees down at 50 km/h. You break further into buildings.', cost: { wood: 10, metal: 20 }, power: { loss: 0.5, fell: 13, hurt: 0.5, through: false, into: 2.5 } },
	{ id: 'blade', name: 'Bulldozer blade', does: 'Plow through trees, parked cars and traffic at almost any speed, and deep into buildings.', cost: { wood: 40, metal: 50 }, power: { loss: 0.12, fell: 2.5, hurt: 0.2, through: false, into: 4 } },
	{ id: 'ram', name: 'Wrecking ram', does: 'Drive right through buildings and out the other side.', cost: { wood: 40, metal: 80, stone: 40 }, power: { loss: 0.08, fell: 2, hurt: 0.1, through: true } },
];
// What's put down in the street, as often as there's the stuff for it.
export const RAMP = { id: 'ramp', name: 'Jump ramp', does: 'A wooden ramp, built on the ground ahead of you.', cost: { wood: 15 } };

// The ram's lent to everybody new, for this many seconds of driving, once: what
// it's all for, before anybody's asked to collect for it.
export const LOAN = { id: 'ram', seconds: 60 };

// The most of one kind kept.
const MOST = 9999;
const count = n => Math.min( MOST, Math.max( 0, Math.floor( Number( n ) || 0 ) ) );

// saved: what save() gave, from an earlier visit; lend: whether there's the ram on loan.
export function createStore( saved = null, { lend = false } = {} ) {

	const have = {};
	for ( const { id } of MATERIALS ) have[ id ] = count( saved?.have?.[ id ] );
	// How many fittings are built (they come in order), and whether the best one's on the car.
	let built = Math.min( FITTINGS.length, count( saved?.built ) ), on = saved?.on !== false;
	// Seconds of the loan left.
	const left = Number( saved?.loan ?? LOAN.seconds );
	let loan = Number.isFinite( left ) ? Math.min( LOAN.seconds, Math.max( 0, left ) ) : 0;
	const lent = () => lend && loan > 0;

	const covers = cost => Object.entries( cost ).every( ( [ id, n ] ) => have[ id ] >= n );
	const spend = cost => { for ( const [ id, n ] of Object.entries( cost ) ) have[ id ] -= n; };

	return {
		have,
		// Something smashed, by name: { id, many } gained, or null.
		gain( name ) {

			const given = givenBy( name );
			if ( ! given ) return null;
			const [ id, many ] = given;
			have[ id ] = count( have[ id ] + many );
			return { id, many };

		},
		// The next fitting to build, or null with them all built.
		get next() { return FITTINGS[ built ] ?? null; },
		get built() { return built; },
		get on() { return on; },
		// The fitting on the car now, or null.
		get fitted() { return lent() ? FITTINGS.find( item => item.id === LOAN.id ) : on ? FITTINGS[ built - 1 ] ?? null : null; },
		// The loan: whether it's on, what's left of it (s), and driven on with. use() is true as it ends;
		// `hold` keeps the last of it (inside a building, with walls all round).
		get lent() { return lent(); },
		get loan() { return lent() ? loan : 0; },
		use( dt, hold = false ) {

			if ( ! lent() ) return false;
			loan = Math.max( hold ? 0.01 : 0, loan - dt );
			return loan === 0;

		},
		// How much of what the next fitting takes there is: { name, have, need, ready, short }, or null.
		get toward() {

			const next = FITTINGS[ built ];
			if ( ! next ) return null;
			const parts = Object.entries( next.cost );
			return {
				name: next.name, need: parts.reduce( ( sum, [ , n ] ) => sum + n, 0 ), have: parts.reduce( ( sum, [ id, n ] ) => sum + Math.min( n, have[ id ] ), 0 ),
				ready: covers( next.cost ), short: parts.filter( ( [ id, n ] ) => have[ id ] < n ).map( ( [ id ] ) => id ),
			};

		},
		canBuild: item => covers( item.cost ) && ( item === RAMP || item === FITTINGS[ built ] ),
		build( item ) {

			if ( ! this.canBuild( item ) ) return false;
			spend( item.cost );
			if ( item !== RAMP ) { built ++; on = true; }
			return true;

		},
		fit( wanted ) { on = !! wanted; },
		save: () => ( { have: { ...have }, built, on, loan } ),
	};

}
