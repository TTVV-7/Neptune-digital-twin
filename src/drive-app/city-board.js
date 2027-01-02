// City Drive's board (docs/world-drive.md, "City Drive"): what a run there is called and what it says
// it did, the way the leaderboard takes them. Shared by the page (city/you.js) and the Worker
// (worker/drive/scores.js), so what one writes the other takes; nothing is imported.

// The tricks of a run's best jump, as drive.js names them (tricksOf), joined with " + "; and a
// plane's (src/plane-tricks.js): its rolls are barrel rolls, and its loops "Loop!" or "Outside
// loop!", two at most in a pass (×2), which is all the page scores. (Its other limits, three rolls
// a pass, repeats worth less and height worth less, are the page's: a plane's barrel roll can't be
// told from a car's here, the same trust as every car trick.) And the giant ball's on Ceres (src/
// drive-app/ball-rules.js's TRICKS): a hit, an air touch, a big kick, a goal.
export const TRICK = /^(?:(\d{3,5}) Spin!|(?:Back|Front)flip(?:!| ×\d{1,3})|Barrel roll(?:!| ×\d{1,3})|(?:Outside loop|Loop)(?:!| ×2)|Dash(?:!| ×2)|Wall bounce(?: ×\d{1,3})?|Big air \d{1,3}\.\d s|Ball hit|Air touch|Big kick|Goal)$/;

// A run's place is written "Vancouver (City Drive)", as another world's is "Tycho crater (Moon)":
// worker/drive/names.js's worldOfPlace tells its board by that ending.
export const CITY_BOARD = 'city';
export const CITY_ENDING = ' (City Drive)';

// The city's place as its board takes it (names.js's cleanPlace): letters, numbers and an address's
// punctuation, 60 characters at most with the ending.
export function boardPlace( name ) {

	const clean = [ ...String( name ?? '' ).normalize( 'NFC' ).replace( /[^\p{L}\p{M}\p{N} .,'’\-#&/()°]+/gu, ' ' ).replace( /\s+/g, ' ' ).trim() ];
	return `${ clean.slice( 0, 60 - CITY_ENDING.length ).join( '' ).trim() || 'Somewhere' }${ CITY_ENDING }`;

}

// What can be knocked over, wrecked or done there, by the names it's scored under (city/smash.js,
// main.js, chase.js, goals.js). One that isn't here goes on the board as OTHER, so a new kind of
// thing to hit never keeps a score off it.
export const OTHER = 'Smash';
export const CITY_HITS = new Set( [
	OTHER, 'Cart corral', 'Donation bins', 'Community mailbox', 'Golf cart', 'Tee sign', 'Road sign', 'Trampoline', 'Backyard pool', 'Picnic bench', 'Garden chairs', 'Greenhouse', 'Washing line', 'Garden parasol', 'Hot tub', 'Gazebo', 'Woodpile', 'Basketball hoop', 'Boat on its trailer', 'Camper trailer', 'Bin', 'Beach loungers', 'Beach basket', 'Windbreak', "Lifeguard's chair", 'Kayak rack', 'News box', 'Post box', 'Mail box', 'Sign board', 'Café table', 'Umbrella', 'Patio rail', 'Planter', 'Stop sign', 'Give way sign', 'Trail marker', 'Statue', 'Sculpture', 'Stone urn', 'Bench', 'Picnic table', 'Flower bed', 'Bollard',
	'Dock post', 'Dock locker', 'Life ring', 'Crab pots', 'Fish crates', 'Bike rack', 'Bike shelter', 'Motor scooter', 'Ticket machine', 'Coin viewer', 'Parcel lockers', 'Recycling bin', 'Dumpster', 'Public toilet', 'Water fountain', 'Bike share dock', 'Parking meter', 'Scooters', 'Food cart', 'Power box', 'Lamp', 'Flagpole', 'Golf flag',
	'Road barrier', 'Guard rail', 'Signpost', 'Height bar', 'Cycle barrier', 'Vegetable bed', 'Garden shed', 'Compost bin', 'Water tap', 'Car charger',
	'Flower tub', 'Seat', 'Gas pump', 'Boom gate', 'Gate post', 'Gate', 'Toll booth', 'Tent', 'Price sign', 'Swing set', 'Slide', 'Sandbox', 'Bush', 'Hedge', 'Picket fence', 'Fence', 'Railings', 'Railing', 'Iron fence', 'Trash cans', 'Canopy', 'Fruit stall', 'Drinks machine', 'Street sign', 'Phone box', 'Poster column', 'Newsstand', 'Steam stack', 'Billboard', 'Power pole', 'Dumpster', 'Forklift',
	'Bus shelter', 'Parked car', 'Parked truck', 'Motorbike', 'Street lamp', 'Traffic light', 'Bus stop', 'Hydrant', 'Car', 'Bus', 'Tree hit', 'Tree felled', 'Sapling', 'Window smashed',
	'Wall smashed', 'Through a building', 'Police car wrecked', 'Lost the police', 'Stunt spot', 'Stunt spot found', 'Goal done', 'Streets uncovered', 'Café chair', 'Stone bench', 'Stone block',
	'Fruit stand', 'Flower stand', 'Ice chest', 'Christmas tree',
	'Sidewalk shed', 'Subway railing', 'Street kiosk', 'Hot dog cart', 'Litter basket', 'Parked bike', 'Rubbish bags',
	'Metro entrance', 'Drinking fountain', 'Litter bin', 'Cactus bed', 'Potted palm', 'Wheelie bins',
	'Banner', 'Corner mirror', 'Garden wall', 'Flower pots', 'Parked bicycles', 'Subway entrance',
	'Newspaper boxes', 'Parked scooters', 'Valet stand', 'Chalkboard', 'Parasol',
	'Market stall', 'Long table', 'Snowman', 'Toy soldier', 'Reindeer', "Santa's sleigh", 'Santa', 'Candy cane', 'Presents', 'Coffee table', 'Flower trough', 'Street-food tent', 'Snack cart',
	'Shared bicycles', 'Breakfast cart', 'Railing', 'Lantern post', 'Stone drums', 'Noodle cart', 'Fruit cart', 'Spirit house', 'Bread stall', 'Juice cart', 'Water jars',
	'Food stall', 'Garland stall', 'Durian cart', 'Ice-cream cart', 'Street grill',
	'Fruit barrow', 'Tea stall', 'Paan shop', 'Parked motorcycles', 'Kerb blocks', 'Barrier', 'Water pots',
	'Coconut cart', 'Taco stand', 'Shoeshine chair', 'Flower stall', 'Bike stand',
	'Telephone box', 'Telephone boxes', 'Underground entrance', 'Crossing post', 'Bollards', 'Signpost', 'Street map', 'Hire bikes',
	'Information desk', 'Urn of flowers', 'Velvet rope', 'Priceless vase', 'Suit of armor', 'Blue hippo', "Painter's easel",
	'Basket', 'Courtside seats', "Scorers' table", 'Rack of balls', 'Basketball', 'Popcorn cart',
	'Inside wall', 'Pillar', 'Sofa', 'Armchair', 'Television', 'Bookshelf', 'House plant', 'Floor lamp', 'Fridge', 'Kitchen counter', 'Stove', 'Dining table', 'Chair', 'Bed', 'Nightstand', 'Wardrobe', 'Bathtub', 'Toilet', 'Bathroom sink',
	'Desk', 'Office chair', 'Meeting table', 'Whiteboard', 'Filing cabinet', 'Copier', 'Water cooler', 'Shop shelves', 'Clothes rack', 'Checkout', 'Drinks fridge', 'Storage rack', 'Crates', 'Barrels',
] );
const HIT = /^(?:(\d{1,3}) × )?(.+?)(?: ★{1,3})?$/;
const MOST = 5, LONG = 120;

// Whether `part`, one of a run's tricks, is one of the city's: "12 × Parked car", "Lost the police ★★".
export function isCityTrick( part ) {

	const match = String( part ).match( HIT );
	return !! match && CITY_HITS.has( match[ 2 ] );

}

// A run's tricks as the board takes them, from the driver's own ("3 × Bin + Parked car + + 2 more"):
// a kind of hit the board doesn't know as OTHER, how many more there were left out, and no more than
// the board has room for.
export function boardTricks( tricks ) {

	const parts = [];
	for ( const part of String( tricks ?? '' ).split( ' + ' ) ) {

		if ( ! part || part.startsWith( '+' ) || parts.length === MOST ) continue;
		const known = TRICK.test( part ) || isCityTrick( part );
		const next = known ? part : part.match( /^\d{1,3} × / ) ? `${ part.match( /^\d{1,3} × / )[ 0 ] }${ OTHER }` : OTHER;
		if ( parts.includes( next ) ) continue;
		if ( [ ...parts, next ].join( ' + ' ).length > LONG ) break;
		parts.push( next );

	}

	return parts.join( ' + ' ) || OTHER;

}
