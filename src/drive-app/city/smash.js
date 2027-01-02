import { Box3, Color, Group, Matrix4, Mesh, MeshLambertMaterial, Quaternion, Vector3 } from 'three';
import { createCrashFx } from '../crash-fx.js';

// What the city's placed things do when the car drives into them: each is knocked flying (it
// tumbles, bounces and lies there a while), costs the car a little speed, and scores. The things
// are the instanced copies the other files place (district.js's Copies, by `smash` name), the
// parked cars (models.js) and anything else that calls add(); the lamps, signs and hydrants
// (impacts.js) and the traffic score through score() too.
// Nothing here is solid: a thing is hit when the car's box comes over it.

// By model name: [ what it's called, points, how far from its middle it's hit (m), the share of
// the car's speed it costs ]. A model's second, tinted part (a flag, a planter's blooms) goes
// with its first for no points.
export const SMASH = {
	bin: [ 'Bin', 25, 0.45, 0.02 ],
	newsbox: [ 'News box', 25, 0.4, 0.02 ],
	postbox: [ 'Post box', 30, 0.4, 0.03 ],
	mailbox: [ 'Mail box', 30, 0.4, 0.03 ],
	usmail: [ 'Mail box', 30, 0.4, 0.03 ],
	pillarbox: [ 'Post box', 30, 0.4, 0.05 ],
	letterbox: [ 'Post box', 30, 0.4, 0.03 ],
	firehydrant: [ 'Hydrant', 50, 0.3, 0.04 ],
	kerbpost: [ 'Bollard', 20, 0.25, 0.03 ],
	rail: [ 'Railing', 20, 0.8, 0.03 ],
	terrace: [ 'Café table', 40, 0.8, 0.02 ],
	bistro: [ 'Café table', 40, 0.8, 0.02 ],
	trattoria: [ 'Café table', 40, 0.8, 0.02 ],
	parasol: [ 'Parasol', 40, 0.3, 0.02 ],
	// (In the car parks: lot-things.js.)
	'lot-corral': [ 'Cart corral', 60, 1.4, 0.03 ],
	'lot-donate': [ 'Donation bins', 50, 1.2, 0.05 ],
	// (On the golf courses: golf-things.js.)
	'golf-cart': [ 'Golf cart', 90, 1.1, 0.1 ],
	'golf-tee': [ 'Tee sign', 40, 1.6, 0.04 ],
	// (By the roads: road-signs.js.)
	'road-sign': [ 'Road sign', 30, 0.3, 0.03 ],
	// (At the kerb in Canada's suburbs: mail-boxes.js.)
	'mail-boxes': [ 'Community mailbox', 60, 1.4, 0.05 ],
	// (Round the houses: home-yards.js.)
	'home-trampoline': [ 'Trampoline', 60, 1.6, 0.03 ],
	'home-swings': [ 'Swing set', 50, 1.4, 0.03 ],
	'home-pool': [ 'Backyard pool', 90, 2.1, 0.08 ],
	'home-table': [ 'Picnic bench', 30, 0.8, 0.03 ],
	'home-fire': [ 'Garden chairs', 40, 1.5, 0.02 ],
	'home-greenhouse': [ 'Greenhouse', 80, 1.4, 0.04 ],
	'home-line': [ 'Washing line', 40, 1.6, 0.01 ],
	'home-patio': [ 'Garden parasol', 40, 1.2, 0.02 ],
	'home-shed': [ 'Garden shed', 80, 1.3, 0.08 ],
	'home-tub': [ 'Hot tub', 90, 1, 0.1 ],
	'home-gazebo': [ 'Gazebo', 90, 1.6, 0.06 ],
	'home-wood': [ 'Woodpile', 50, 1.1, 0.08 ],
	'home-hoop': [ 'Basketball hoop', 60, 0.6, 0.02 ],
	'home-boat': [ 'Boat on its trailer', 120, 1.6, 0.1 ],
	'home-camper': [ 'Camper trailer', 120, 1.7, 0.14 ],
	'home-carts': [ 'Wheelie bins', 30, 0.8, 0.02 ],
	loungers: [ 'Beach loungers', 40, 1.2, 0.02 ],
	beachbasket: [ 'Beach basket', 50, 0.7, 0.04 ],
	windbreak: [ 'Windbreak', 25, 1.6, 0.01 ],
	guardchair: [ "Lifeguard's chair", 80, 0.9, 0.06 ],
	kayakrack: [ 'Kayak rack', 90, 1.6, 0.08 ],
	stall: [ 'Fruit stall', 50, 0.9, 0.03 ],
	fruitstand: [ 'Fruit stand', 60, 0.95, 0.03 ],
	flowerstand: [ 'Flower stand', 50, 0.85, 0.02 ],
	icebox: [ 'Ice chest', 60, 0.75, 0.07 ],
	drinks: [ 'Drinks machine', 60, 0.6, 0.08 ],
	doortub: [ 'Flower tub', 20, 0.35, 0.02 ],
	board: [ 'Sign board', 15, 0.4, 0.01 ],
	cafe: [ 'Café table', 40, 0.8, 0.02 ],
	umbrella: [ 'Umbrella', 30, 0.5, 0.01 ],
	plazachair: [ 'Café chair', 15, 0.35, 0.005 ],
	plazatable: [ 'Café table', 25, 0.4, 0.01 ],
	plazatub: [ 'Planter', 30, 0.6, 0.05 ],
	stoneblock: [ 'Stone block', 30, 0.6, 0.12 ],
	stonebench: [ 'Stone bench', 50, 1, 0.2 ],
	patiorail: [ 'Patio rail', 20, 0.7, 0.02 ],
	planterbox: [ 'Planter', 30, 0.6, 0.04 ],
	nameblades: [ 'Street sign', 25, 0.3, 0.02 ],
	nameblue: [ 'Street sign', 25, 0.3, 0.02 ],
	bikehoops: [ 'Bike rack', 35, 0.6, 0.03 ],
	barehoop: [ 'Bike rack', 15, 0.4, 0.02 ],
	bikeroof: [ 'Bike shelter', 50, 1.2, 0.05 ],
	scooter: [ 'Motor scooter', 45, 0.6, 0.04 ],
	ticketpost: [ 'Ticket machine', 50, 0.5, 0.06 ],
	parcels: [ 'Parcel lockers', 70, 1, 0.12 ],
	bottlebank: [ 'Recycling bin', 60, 0.9, 0.1 ],
	dumpster: [ 'Dumpster', 60, 1, 0.12 ],
	toiletbox: [ 'Public toilet', 120, 1.6, 0.25 ],
	watertap: [ 'Water fountain', 40, 0.3, 0.04 ],
	trough: [ 'Water fountain', 60, 1, 0.2 ],
	steelpost: [ 'Bollard', 20, 0.22, 0.05 ],
	runpole: [ 'Trail marker', 10, 0.2, 0.02 ],
	runcircle: [ 'Trail marker', 20, 0.3, 0.02 ],
	runsquare: [ 'Trail marker', 20, 0.3, 0.02 ],
	rundiamond: [ 'Trail marker', 20, 0.3, 0.02 ],
	rundiamonds: [ 'Trail marker', 20, 0.3, 0.02 ],
	rundisc: [ 'Trail marker', 20, 0.3, 0.02 ],
	ironpost: [ 'Bollard', 40, 0.22, 0.08 ],
	ironpostwhite: [ 'Bollard', 40, 0.22, 0.08 ],
	stonepost: [ 'Bollard', 25, 0.26, 0.07 ],
	foldpost: [ 'Bollard', 15, 0.2, 0.02 ],
	roadblock: [ 'Road barrier', 40, 0.6, 0.22 ],
	boulder: [ 'Stone block', 40, 0.6, 0.22 ],
	lookrail: [ 'Railing', 30, 0.5, 0.05 ],
	spyglass: [ 'Coin viewer', 50, 0.3, 0.05 ],
	viewboard: [ 'Street map', 30, 0.5, 0.03 ],
	bikehoops2: [ 'Bike rack', 35, 0.6, 0.03 ],
	paypost: [ 'Parking meter', 25, 0.3, 0.02 ],
	recycle: [ 'Bin', 40, 0.8, 0.03 ],
	cabinet: [ 'Power box', 50, 0.6, 0.05 ],
	mapboard: [ 'Sign board', 30, 0.45, 0.03 ],
	infohut: [ 'Sign board', 40, 0.95, 0.06 ],
	guidepost: [ 'Signpost', 30, 0.3, 0.04 ],
	fingerpost: [ 'Signpost', 40, 0.3, 0.05 ],
	phonebox: [ 'Phone box', 80, 0.6, 0.06 ],
	adcolumn: [ 'Poster column', 80, 0.75, 0.07 ],
	newsstand: [ 'Newsstand', 90, 1.1, 0.07 ],
	steamstack: [ 'Steam stack', 40, 0.4, 0.03 ],
	stopsign: [ 'Stop sign', 30, 0.3, 0.03 ],
	giveway: [ 'Give way sign', 30, 0.3, 0.03 ],
	tomare: [ 'Stop sign', 30, 0.3, 0.03 ],
	bench: [ 'Bench', 30, 0.8, 0.03 ],
	picnic: [ 'Picnic table', 40, 1, 0.04 ],
	campTable: [ 'Picnic table', 40, 1, 0.04 ],
	domeTent: [ 'Tent', 60, 1.3, 0.02 ],
	cabinTent: [ 'Tent', 80, 1.7, 0.02 ],
	flowerbed: [ 'Flower bed', 15, 0.8, 0.01 ],
	bollard: [ 'Bollard', 20, 0.3, 0.04 ],
	dockpost: [ 'Dock post', 25, 0.4, 0.02 ],
	dockbox: [ 'Dock locker', 30, 0.7, 0.03 ],
	lifering: [ 'Life ring', 25, 0.4, 0.02 ],
	crabpots: [ 'Crab pots', 50, 0.9, 0.04 ],
	crates: [ 'Fish crates', 40, 0.9, 0.03 ],
	bikes: [ 'Bike rack', 35, 0.9, 0.03 ],
	bikerack: [ 'Bike rack', 35, 0.9, 0.03 ],
	bikeshare: [ 'Bike share dock', 40, 1.1, 0.04 ],
	meter: [ 'Parking meter', 25, 0.3, 0.02 ],
	scooters: [ 'Scooters', 35, 0.8, 0.02 ],
	cart: [ 'Food cart', 60, 1, 0.05 ],
	transformer: [ 'Power box', 50, 0.8, 0.06 ],
	lamp: [ 'Lamp', 40, 0.3, 0.06 ],
	flagpole: [ 'Flagpole', 40, 0.3, 0.04 ],
	flag: [ '', 0, 0.3, 0 ],
	pin: [ 'Golf flag', 15, 0.3, 0 ],
	planter: [ 'Planter', 30, 0.6, 0.04 ],
	blooms: [ '', 0, 0.6, 0 ],
	tub: [ 'Flower tub', 30, 0.6, 0.04 ],
	crown: [ '', 0, 0.6, 0 ],
	seat: [ 'Seat', 25, 0.7, 0.02 ],
	pump: [ 'Gas pump', 60, 0.5, 0.05 ],
	pumpBand: [ '', 0, 0.5, 0 ],
	boomArm: [ 'Boom gate', 30, 2.2, 0.02 ],
	boomRaised: [ '', 0, 0.8, 0 ],
	boomPost: [ 'Gate post', 30, 0.5, 0.06 ],
	heightBar: [ '', 0, 0.8, 0 ],
	heightSign: [ '', 0, 0.2, 0 ],
	heightPost: [ 'Height bar', 40, 0.2, 0.08 ],
	cycleHoop: [ 'Cycle barrier', 30, 0.9, 0.04 ],
	cycleRail: [ 'Cycle barrier', 30, 0.9, 0.04 ],
	swingGate: [ 'Gate', 40, 2.2, 0.05 ],
	swingPost: [ '', 0, 0.3, 0 ],
	tollBooth: [ 'Toll booth', 150, 1.4, 0.2 ],
	priceSign: [ 'Price sign', 50, 0.6, 0.05 ],
	priceBand: [ '', 0, 0.6, 0 ],
	swing: [ 'Swing set', 40, 1.2, 0.03 ],
	slide: [ 'Slide', 40, 1.2, 0.03 ],
	sandbox: [ 'Sandbox', 15, 1, 0.01 ],
	shrubs: [ 'Bush', 10, 0.6, 0.01 ],
	shrub: [ 'Bush', 10, 0.6, 0.01 ],
	wall: [ 'Hedge', 10, 0.8, 0.02 ],
	hedge: [ 'Hedge', 10, 1.1, 0.02 ],
	picket: [ 'Picket fence', 20, 1.2, 0.02 ],
	boards: [ 'Fence', 20, 1.2, 0.03 ],
	slats: [ 'Fence', 20, 1.2, 0.03 ],
	railing: [ 'Railings', 30, 1.2, 0.04 ],
	plotRails: [ 'Iron fence', 20, 1.2, 0.03 ],
	plotWall: [ 'Garden wall', 30, 1.2, 0.12 ],
	plotHedge: [ 'Hedge', 10, 1.2, 0.02 ],
	plotWire: [ 'Fence', 20, 1.2, 0.03 ],
	plotMesh: [ '', 0, 1.2, 0 ],
	plotWood: [ 'Fence', 20, 1.2, 0.03 ],
	plotConcrete: [ 'Garden wall', 30, 1.2, 0.14 ],
	plotBrick: [ 'Garden wall', 30, 1.2, 0.12 ],
	plotJersey: [ 'Road barrier', 40, 1.2, 0.14 ],
	plotGuard: [ 'Guard rail', 40, 1.2, 0.08 ],
	bedLeaves: [ 'Vegetable bed', 20, 1.1, 0.03 ],
	bedMixed: [ 'Vegetable bed', 20, 1.1, 0.03 ],
	bedTall: [ 'Vegetable bed', 20, 1.1, 0.03 ],
	bedFlowers: [ 'Flower bed', 15, 1.1, 0.03 ],
	bedBare: [ 'Vegetable bed', 20, 1.1, 0.03 ],
	stripLeaves: [ '', 0, 0.6, 0 ],
	stripTall: [ '', 0, 0.6, 0 ],
	stripBerries: [ '', 0, 0.6, 0 ],
	stripFlowers: [ '', 0, 0.6, 0 ],
	gardenHut: [ 'Garden shed', 80, 1.4, 0.06 ],
	compost: [ 'Compost bin', 25, 0.6, 0.02 ],
	gardenTap: [ 'Water tap', 20, 0.4, 0.02 ],
	plotSeat: [ 'Bench', 25, 0.8, 0.03 ],
	plotGate: [ 'Gate', 30, 1.3, 0.03 ],
	charger: [ 'Car charger', 60, 0.4, 0.06 ],
	areafence: [ 'Iron fence', 20, 0.7, 0.03 ],
	cans: [ 'Trash cans', 40, 0.9, 0.02 ],
	canopypole: [ 'Canopy', 60, 1.1, 0.05 ],
	billboard: [ 'Billboard', 80, 1, 0.06 ],
	pole: [ 'Power pole', 60, 0.3, 0.1 ],
	...Object.fromEntries( [ [ 'coat', 1 ], [ 'speaks', 1.2 ], [ 'dress', 1 ], [ 'saint', 1 ], [ 'soldier', 1 ], [ 'sits', 1.1 ], [ 'rider', 1.8 ], [ 'lion', 1.5 ], [ 'lionlies', 1.5 ], [ 'bear', 1.3 ], [ 'stag', 1.3 ], [ 'elephant', 1.5 ], [ 'horse', 1.5 ] ].map( ( [ name, r ] ) => [ `statue-${ name }`, [ 'Statue', 150, r, 0.5 ] ] ) ),
	'statue-bust': [ 'Statue', 80, 0.4, 0.25 ],
	'statue-urn': [ 'Stone urn', 60, 0.5, 0.2 ],
	'statue-ring': [ 'Sculpture', 100, 0.8, 0.35 ],
	'statue-blades': [ 'Sculpture', 100, 0.9, 0.35 ],
	'statue-stones': [ 'Sculpture', 100, 0.7, 0.35 ],
	overheadMast: [ 'Power pole', 60, 0.3, 0.12 ],
	dumpster: [ 'Dumpster', 60, 1, 0.08 ],
	forklift: [ 'Forklift', 80, 1.1, 0.1 ],
	// New York's (new-york-kerb.js), by the sort.
	'ny-shed': [ 'Sidewalk shed', 60, 1, 0.05 ],
	'ny-shedcorner': [ 'Sidewalk shed', 60, 1.4, 0.06 ],
	'ny-shedend': [ '', 0, 0.7, 0.01 ],
	'ny-iron': [ 'Subway railing', 80, 0.9, 0.08 ],
	'ny-steel': [ 'Subway railing', 80, 0.9, 0.08 ],
	'ny-station': [ '', 0, 0.9, 0 ],
	'ny-kiosk': [ 'Street kiosk', 70, 0.5, 0.05 ],
	// (The holiday markets', season-kit.js.)
	'ny-winterhut': [ 'Market stall', 90, 1.45, 0.05 ],
	'ny-winterbooth': [ 'Market stall', 90, 1.45, 0.04 ],
	'ny-taverntable': [ 'Long table', 40, 0.95, 0.04 ],
	'ny-tavernbrolly': [ 'Long table', 60, 0.95, 0.04 ],
	// (Round a street tree, tree-kit.js.)
	'ny-treefence': [ 'Iron fence', 20, 0.6, 0.03 ],
	'ny-winterfir': [ 'Christmas tree', 50, 0.5, 0.03 ],
	// (Dyker Heights' front yards at Christmas, yuletide-kit.js.)
	'ny-yulesnowman': [ 'Snowman', 60, 0.55, 0.02 ],
	'ny-yulesoldier': [ 'Toy soldier', 60, 0.4, 0.03 ],
	'ny-yuledeer': [ 'Reindeer', 50, 0.4, 0.02 ],
	'ny-yulesleigh': [ "Santa's sleigh", 120, 1, 0.05 ],
	'ny-yulesanta': [ 'Santa', 80, 0.45, 0.03 ],
	'ny-yulecane': [ 'Candy cane', 25, 0.12, 0.01 ],
	'ny-yulegifts': [ 'Presents', 40, 0.45, 0.02 ],
	'ny-yuletree': [ 'Christmas tree', 50, 0.5, 0.03 ],
	'ny-yulebush': [ 'Bush', 10, 0.45, 0.03 ],
	// (Round the court in the arena, court-kit.js.)
	'ny-hoopstand': [ 'Basket', 250, 0.95, 0.06 ],
	'ny-courtseats': [ 'Courtside seats', 40, 0.75, 0.015 ],
	'ny-scoretable': [ "Scorers' table", 80, 1.05, 0.03 ],
	'ny-ballrack': [ 'Rack of balls', 60, 0.7, 0.02 ],
	'ny-basketball': [ 'Basketball', 10, 0.2, 0 ],
	'ny-popcorn': [ 'Popcorn cart', 80, 0.7, 0.03 ],
	// (In the museum's halls, museum-kit.js.)
	'ny-museumdesk': [ 'Information desk', 150, 1.9, 0.08 ],
	'ny-museumurn': [ 'Urn of flowers', 80, 0.6, 0.03 ],
	'ny-museumrope': [ 'Velvet rope', 20, 0.7, 0 ],
	'ny-museumjar': [ 'Priceless vase', 150, 0.35, 0.01 ],
	'ny-museumarmor': [ 'Suit of armor', 120, 0.45, 0.02 ],
	'ny-museumhippo': [ 'Blue hippo', 250, 0.7, 0.03 ],
	'ny-museumbench': [ 'Bench', 30, 0.8, 0.03 ],
	'ny-museumeasel': [ "Painter's easel", 60, 0.5, 0.01 ],
	// (The United Nations' flags, flags-kit.js.)
	'ny-nationflag': [ 'Flagpole', 40, 0.12, 0.03 ],
	'ny-stand': [ 'Newsstand', 90, 1.1, 0.07 ],
	'ny-stop': [ 'Bus shelter', 70, 1.4, 0.06 ],
	'ny-hotdogs': [ 'Hot dog cart', 80, 1, 0.05 ],
	'ny-sausages': [ 'Hot dog cart', 80, 1, 0.05 ],
	'ny-halal': [ 'Food cart', 90, 1.3, 0.07 ],
	'ny-basket': [ 'Litter basket', 25, 0.4, 0.01 ],
	'ny-papers': [ 'News box', 40, 0.8, 0.03 ],
	'ny-rack': [ 'Bike rack', 30, 0.5, 0.02 ],
	'ny-rackbike': [ 'Parked bike', 35, 0.7, 0.02 ],
	'ny-rackbikes': [ 'Parked bike', 40, 0.7, 0.03 ],
	'ny-bagsA': [ 'Rubbish bags', 30, 1, 0.03 ],
	'ny-bagsB': [ 'Rubbish bags', 30, 1, 0.03 ],
	'ny-bagsC': [ 'Rubbish bags', 40, 1.3, 0.04 ],
	'ny-citybench': [ 'Bench', 30, 0.8, 0.03 ],
	'ny-bollard': [ 'Bollard', 20, 0.25, 0.04 ],
	'ny-blade': [ '', 0, 0.3, 0 ],
	// Paris's (paris-kit.js).
	'ny-guimard': [ 'Metro entrance', 100, 0.9, 0.08 ],
	'ny-dervaux': [ 'Metro entrance', 100, 0.9, 0.1 ],
	'ny-metro': [ '', 0, 0.9, 0 ],
	'ny-wallace': [ 'Drinking fountain', 90, 0.45, 0.08 ],
	'ny-morris': [ 'Poster column', 80, 0.8, 0.06 ],
	'ny-presse': [ 'Newsstand', 90, 1.4, 0.07 ],
	'ny-davioud': [ 'Bench', 30, 1, 0.03 ],
	'ny-poubelle': [ 'Litter bin', 20, 0.3, 0.01 ],
	'ny-potelets': [ 'Bollard', 20, 0.15, 0.02 ],
	'ny-bacs': [ 'Wheelie bins', 40, 0.9, 0.03 ],
	// Tokyo's (tokyo-kit.js).
	'ny-denchu': [ 'Power pole', 60, 0.3, 0.12 ],
	'ny-nobori': [ 'Banner', 20, 0.35, 0.01 ],
	'ny-mirror': [ 'Corner mirror', 40, 0.3, 0.02 ],
	'ny-tomare': [ 'Stop sign', 40, 0.3, 0.02 ],
	'ny-hei': [ 'Garden wall', 40, 1.2, 0.06 ],
	'ny-hachi': [ 'Flower pots', 30, 0.7, 0.01 ],
	'ny-chari': [ 'Parked bicycles', 40, 0.9, 0.03 ],
	'ny-charib': [ 'Parked bicycles', 40, 0.8, 0.03 ],
	'ny-chika': [ 'Subway entrance', 100, 0.9, 0.1 ], 'ny-chikaen': [ 'Subway entrance', 100, 0.9, 0.1 ],
	// (Nothing's won for running into a shrine's gates.)
	'ny-senbon': [ '', 0, 0.9, 0 ],
	// Chicago's, Los Angeles's and Las Vegas's (usa-kit.js).
	'ny-flowerbed': [ 'Flower bed', 40, 1.5, 0.05 ],
	'ny-dockbikes': [ 'Bike share dock', 80, 1.6, 0.05 ],
	'ny-sunbins': [ 'Litter bin', 40, 0.7, 0.04 ],
	'ny-adbench': [ 'Bench', 40, 1, 0.05 ],
	'ny-fruitcart': [ 'Food cart', 60, 0.9, 0.05 ],
	'ny-parkpole': [ 'Street sign', 30, 0.2, 0.02 ],
	'ny-kickscoots': [ 'Scooters', 50, 0.9, 0.02 ],
	'ny-steelposts': [ 'Bollards', 50, 2.8, 0.06 ],
	'ny-cactusbed': [ 'Cactus bed', 50, 1.5, 0.06 ],
	'ny-palmpot': [ 'Potted palm', 40, 0.65, 0.04 ],
	// Miami's (miami-kit.js).
	'ny-parasol': [ 'Café table', 40, 1, 0.02 ],
	'ny-racks': [ 'Newspaper boxes', 40, 0.9, 0.03 ],
	'ny-vespas': [ 'Parked scooters', 60, 1.2, 0.05 ],
	'ny-valet': [ 'Valet stand', 60, 0.6, 0.03 ],
	// Washington's, Boston's, Seattle's and New Orleans' (american-kit.js).
	'ny-bistro': [ 'Café table', 40, 1, 0.02 ],
	'ny-dockbikes': [ 'Hire bikes', 80, 1.5, 0.04 ],
	'ny-chalkboard': [ 'Chalkboard', 20, 0.35, 0.01 ],
	// India's (india-kit.js).
	'ny-thela': [ 'Fruit barrow', 50, 1.05, 0.02 ],
	'ny-chai': [ 'Tea stall', 60, 1, 0.04 ],
	'ny-paan': [ 'Paan shop', 80, 0.8, 0.07 ],
	'ny-bikerow': [ 'Parked motorcycles', 60, 1.1, 0.06 ],
	'ny-kerbblocks': [ 'Kerb blocks', 40, 1.2, 0.07 ],
	'ny-barricade': [ 'Barrier', 30, 0.85, 0.02 ],
	'ny-matka': [ 'Water pots', 40, 0.6, 0.02 ],
	// Rio's, Toronto's, Mexico City's and Buenos Aires's (americas-kit.js).
	'ny-coco': [ 'Coconut cart', 60, 1, 0.03 ],
	'ny-banca': [ 'Newsstand', 90, 1.4, 0.07 ],
	'ny-diarios': [ 'Newsstand', 90, 1.4, 0.07 ],
	'ny-laranja': [ 'Litter bin', 20, 0.3, 0.01 ],
	'ny-fradinhos': [ 'Bollards', 25, 1.2, 0.05 ],
	'ny-puesto': [ 'Taco stand', 80, 1.3, 0.04 ],
	'ny-bolero': [ 'Shoeshine chair', 60, 0.7, 0.03 ],
	'ny-bolardos': [ 'Bollards', 25, 1.2, 0.05 ],
	'ny-flores': [ 'Flower stall', 80, 1.2, 0.05 ],
	'ny-anilla': [ 'Bike stand', 40, 0.7, 0.03 ],
	// Hong Kong's, Singapore's, Seoul's and Dubai's (asia-kit.js).
	'ny-hkstall': [ 'Market stall', 60, 1.2, 0.03 ],
	'ny-hkrail': [ 'Railing', 30, 1.2, 0.04 ],
	'ny-hkbin': [ 'Litter bin', 25, 0.35, 0.02 ],
	'ny-sgbin': [ 'Litter bin', 25, 0.35, 0.02 ],
	'ny-kopi': [ 'Coffee table', 40, 0.9, 0.02 ],
	'ny-sgtrough': [ 'Flower trough', 40, 1.2, 0.08 ],
	'ny-dxbtrough': [ 'Flower trough', 40, 1.2, 0.08 ],
	'ny-pocha': [ 'Street-food tent', 80, 1.5, 0.04 ],
	'ny-bunsik': [ 'Snack cart', 60, 1, 0.04 ],
	'ny-dxbstop': [ 'Bus shelter', 70, 1.8, 0.1 ],
	// Shanghai's, Beijing's, Bangkok's and Cairo's (east-kit.js).
	'ny-sharebikes': [ 'Shared bicycles', 60, 1.1, 0.03 ],
	'ny-escooters': [ 'Parked scooters', 60, 1.1, 0.05 ],
	'ny-jianbing': [ 'Breakfast cart', 80, 0.9, 0.04 ],
	'ny-hulan': [ 'Railing', 20, 0.15, 0.02 ],
	'ny-denglong': [ 'Lantern post', 50, 0.25, 0.03 ],
	'ny-mendun': [ 'Stone drums', 40, 0.9, 0.12 ],
	'ny-noodlecart': [ 'Noodle cart', 80, 1.2, 0.04 ],
	'ny-fruitcart': [ 'Fruit cart', 60, 0.7, 0.03 ],
	'ny-spirithouse': [ 'Spirit house', 60, 0.45, 0.07 ],
	'ny-saofai': [ 'Power pole', 60, 0.3, 0.12 ],
	'ny-breadracks': [ 'Bread stall', 50, 0.8, 0.02 ],
	'ny-coffeechairs': [ 'Café table', 40, 0.9, 0.02 ],
	'ny-canejuice': [ 'Juice cart', 70, 0.85, 0.05 ],
	'ny-waterjars': [ 'Water jars', 40, 0.7, 0.02 ],
	'ny-kerbstripes': [ 'Kerb blocks', 40, 1.2, 0.07 ],
	// Kuala Lumpur's, Jakarta's and Manila's (southeast-kit.js).
	'ny-plastik': [ 'Café table', 40, 0.9, 0.02 ],
	'ny-mamak': [ 'Food stall', 80, 1.4, 0.05 ],
	'ny-bungarampai': [ 'Garland stall', 60, 0.95, 0.03 ],
	'ny-duriancart': [ 'Durian cart', 80, 0.8, 0.05 ],
	'ny-kakilima': [ 'Food cart', 80, 1, 0.04 ],
	'ny-onthel': [ 'Parked bicycles', 60, 1.1, 0.03 ],
	'ny-potbunga': [ 'Flower pots', 40, 0.7, 0.12 ],
	'ny-sorbetes': [ 'Ice-cream cart', 100, 0.9, 0.04 ],
	'ny-ihawan': [ 'Street grill', 80, 1.2, 0.04 ],
	'ny-bukocart': [ 'Coconut cart', 60, 1.2, 0.04 ],
	// London's (london-kit.js).
	'ny-redbox': [ 'Telephone box', 90, 0.55, 0.08 ],
	'ny-redboxes': [ 'Telephone boxes', 140, 1.1, 0.12 ],
	'ny-postbox': [ 'Post box', 50, 0.3, 0.09 ],
	'ny-tubestairs': [ 'Underground entrance', 100, 0.9, 0.09 ],
	'ny-tubestone': [ 'Underground entrance', 100, 0.9, 0.1 ],
	'ny-tube': [ '', 0, 0.9, 0 ],
	'ny-belisha': [ 'Crossing post', 30, 0.15, 0.02 ],
	'ny-cannons': [ 'Bollards', 25, 0.15, 0.03 ],
	'ny-litter': [ 'Litter bin', 25, 0.35, 0.02 ],
	'ny-busflag': [ 'Bus stop', 35, 0.2, 0.02 ],
	'ny-fingerpost': [ 'Signpost', 40, 0.2, 0.03 ],
	'ny-mapslab': [ 'Street map', 45, 0.35, 0.04 ],
	'ny-hirebikes': [ 'Hire bikes', 80, 1.4, 0.04 ],
	'ny-parkbench': [ 'Bench', 30, 0.9, 0.03 ],
	'ny-binsout': [ 'Wheelie bins', 40, 0.9, 0.03 ],
	// Rome's (rome-kit.js).
	'ny-nasone': [ 'Drinking fountain', 80, 0.35, 0.08 ],
	'ny-motorini': [ 'Parked scooters', 80, 1.2, 0.06 ],
	'ny-edicola': [ 'Newsstand', 90, 1.4, 0.07 ],
	// Inside buildings that are broken into (inside-kit.js).
	'in-panel': [ 'Inside wall', 10, 0.35, 0.004 ],
	'in-pillar': [ 'Pillar', 60, 0.3, 0.05 ],
	'in-sofa': [ 'Sofa', 50, 0.75, 0.02 ],
	'in-armchair': [ 'Armchair', 40, 0.45, 0.015 ],
	'in-coffeetable': [ 'Coffee table', 25, 0.45, 0.01 ],
	'in-television': [ 'Television', 60, 0.6, 0.01 ],
	'in-bookshelf': [ 'Bookshelf', 40, 0.4, 0.015 ],
	'in-houseplant': [ 'House plant', 20, 0.25, 0.005 ],
	'in-floorlamp': [ 'Floor lamp', 20, 0.2, 0.002 ],
	'in-fridge': [ 'Fridge', 60, 0.4, 0.03 ],
	'in-counter': [ 'Kitchen counter', 40, 0.5, 0.02 ],
	'in-stove': [ 'Stove', 60, 0.45, 0.03 ],
	'in-diningtable': [ 'Dining table', 40, 0.65, 0.015 ],
	'in-chair': [ 'Chair', 15, 0.2, 0.002 ],
	'in-bed': [ 'Bed', 60, 0.8, 0.02 ],
	'in-nightstand': [ 'Nightstand', 20, 0.2, 0.004 ],
	'in-wardrobe': [ 'Wardrobe', 50, 0.5, 0.02 ],
	'in-bathtub': [ 'Bathtub', 80, 0.6, 0.03 ],
	'in-toilet': [ 'Toilet', 60, 0.25, 0.01 ],
	'in-basin': [ 'Bathroom sink', 40, 0.35, 0.01 ],
	'in-desk': [ 'Desk', 40, 0.65, 0.015 ],
	'in-officechair': [ 'Office chair', 20, 0.25, 0.002 ],
	'in-meetingtable': [ 'Meeting table', 60, 0.8, 0.02 ],
	'in-whiteboard': [ 'Whiteboard', 25, 0.5, 0.004 ],
	'in-filing': [ 'Filing cabinet', 40, 0.4, 0.03 ],
	'in-copier': [ 'Copier', 80, 0.4, 0.02 ],
	'in-watercooler': [ 'Water cooler', 30, 0.2, 0.004 ],
	'in-shelves': [ 'Shop shelves', 40, 0.7, 0.02 ],
	'in-clothesrack': [ 'Clothes rack', 30, 0.6, 0.004 ],
	'in-checkout': [ 'Checkout', 60, 0.7, 0.025 ],
	'in-drinksfridge': [ 'Drinks fridge', 60, 0.5, 0.03 ],
	'in-rack': [ 'Storage rack', 60, 0.9, 0.03 ],
	'in-crates': [ 'Crates', 40, 0.8, 0.02 ],
	'in-barrels': [ 'Barrels', 50, 0.8, 0.03 ],
	shelter: [ 'Bus shelter', 70, 1.4, 0.08 ],
	car: [ 'Parked car', 100, 1, 0.4 ],
	truck: [ 'Parked truck', 200, 1.3, 0.65 ],
	motorcycle: [ 'Motorbike', 60, 0.6, 0.04 ],
};

// What the things the other files knock over are worth (impacts.js, traffic.js).
export const WORTH = {
	lamp: [ 'Street lamp', 40 ], signal: [ 'Traffic light', 60 ], bench: [ 'Bench', 30 ], stop: [ 'Bus stop', 30 ], hydrant: [ 'Hydrant', 50 ],
	traffic: [ 'Car', 150 ], bus: [ 'Bus', 300 ],
	treeStop: [ 'Tree hit', 100 ], treeFelled: [ 'Tree felled', 200 ], sapling: [ 'Sapling', 25 ],
};

const CELL = 12;
const tile = x => Math.floor( x / CELL );
const GRAVITY = 16;
const MIN_SPEED = 2;
// How long a knocked thing lies there (s), and how far off (m) the car is before it's put back.
const LIE = 14, BACK_AFTER = 20, BACK_FROM = 150;
const MOST = 70;
const hidden = new Matrix4().makeScale( 0, 0, 0 );

let current = null;
// The city's, while it's being built and driven (models.js asks).
export const smashing = () => current;

// Runs `build` with what it places going to `smash`, not to the city's own (dress.js: a square past the
// first has its own places, in its own metres).
export function smashWith( smash, build ) {

	const was = current;
	current = smash;
	try { return build(); } finally { current = was; }

}

// district.js's Copies.build() hands every mesh it makes here: its copies are things to hit if
// the Copies has a `smash` name that's in the table.
export function register( copies, mesh, list ) {

	if ( ! current || ! SMASH[ copies.smash ] ) return;
	const source = { mesh, list, geometry: copies.geometry, material: copies.material, name: copies.smash };
	for ( let i = 0; i < list.length; i += 9 ) current.add( { e: list[ i ], n: list[ i + 2 ], y: list[ i + 1 ], name: copies.smash, source, i: i / 9 } );

}

const boxes = new WeakMap();
function boxOf( geometry ) {

	let box = boxes.get( geometry );
	if ( ! box ) {

		geometry.computeBoundingBox();
		box = { centre: geometry.boundingBox.getCenter( new Vector3() ), size: geometry.boundingBox.getSize( new Vector3() ) };
		boxes.set( geometry, box );

	}

	return box;

}

/**
 * @param group where the flying things are drawn
 * @param at ( east, north ) => the ground's height
 * @param onScore ( name, points ) => void, for every thing knocked over that's worth something
 */
export function startSmash( group, at, onScore = () => {} ) {

	const grid = new Map(), flying = new Set(), down = new Set();
	// (Made at the first car hit: every square past a built place's first has a smash of its own.)
	let crash = null;
	// (For the tests and for looking: the things within `reach` m of a spot.)
	const near = ( e, n, reach = 30 ) => {

		const found = [];
		for ( let x = tile( e - reach ); x <= tile( e + reach ); x ++ ) for ( let z = tile( n - reach ); z <= tile( n + reach ); z ++ ) for ( const item of grid.get( `${ x },${ z }` ) ?? [] ) if ( Math.hypot( item.e - e, item.n - n ) < reach ) found.push( { e: item.e, n: item.n, y: item.y, name: item.name, heading: item.heading ?? 0, down: !! item.down } );
		return found;

	};

	const api = { add, update, score, near, samples, isDown: ( e, n ) => down.has( e * 4096 + n ), version: 0, count: 0, hits: 0, kept: null, forget, dispose };
	current = api;

	// A thing to hit: { e, n, y, name } with either `source` and `i` (a Copies mesh's copy) or
	// hide( gone ) and make() => { geometry, material?, own? (a material just for it), hex, matrix }, and maybe
	// `sample` ({ geometry, material }, for samples());
	// `heading` and `long` (m, half its length) for a long one.
	function add( item ) {

		const key = `${ tile( item.e ) },${ tile( item.n ) }`;
		let list = grid.get( key );
		if ( ! list ) grid.set( key, list = [] );
		list.push( item );
		api.count ++;
		api.kept?.push( item );

	}

	// (Those of things put away again: dress.js. kept: while it's a list, whatever's added is put on it too.)
	function forget( items ) {

		const gone = new Set( items );
		for ( const key of new Set( items.map( item => `${ tile( item.e ) },${ tile( item.n ) }` ) ) ) {

			const left = ( grid.get( key ) ?? [] ).filter( item => ! gone.has( item ) );
			if ( left.length ) grid.set( key, left ); else grid.delete( key );

		}

		for ( const piece of flying ) if ( gone.has( piece.item ) ) { clear( piece ); flying.delete( piece ); }
		for ( const item of items ) if ( item.down ) down.delete( item.e * 4096 + item.n );
		api.count -= items.length;

	}

	function score( kind ) {

		const worth = WORTH[ kind ];
		if ( worth ) onScore( worth[ 0 ], worth[ 1 ] ), api.hits ++;

	}

	const m = new Matrix4(), colour = new Color(), size = new Vector3(), quaternion = new Quaternion(), spot = new Vector3();
	function show( item, gone ) {

		if ( item.source ) {

			const { mesh } = item.source;
			if ( gone ) {

				item.matrix = new Matrix4();
				mesh.getMatrixAt( item.i, item.matrix );

			}

			mesh.setMatrixAt( item.i, gone ? hidden : item.matrix );
			mesh.instanceMatrix.needsUpdate = true;

		} else item.hide( gone );
		const key = item.e * 4096 + item.n;
		if ( gone ) down.add( key ); else down.delete( key );
		api.version ++;

	}

	// The mesh of a thing knocked loose.
	function pieceOf( geometry, material, own, hex ) {

		const mesh = new Mesh( geometry, own ?? material?.loose?.( hex ) ?? new MeshLambertMaterial( { color: hex, vertexColors: !! geometry.attributes.color, map: material?.map ?? null, flatShading: !! material?.flatShading } ) );
		mesh.castShadow = true;
		return mesh;

	}

	// One of each sort there is to knock loose, never drawn: their shaders are made from these beforehand
	// (arrivals.js), not at the first hit.
	function samples() {

		const found = new Map();
		for ( const list of grid.values() ) for ( const { sample, source = sample } of list ) if ( source && ! found.has( source.geometry ) ) found.set( source.geometry, pieceOf( source.geometry, source.material, null, 0xffffff ) );
		return [ ...found.values() ];

	}

	function knock( item, car ) {

		const [ label, points, , loss ] = SMASH[ item.name ];
		show( item, true );
		item.down = true;
		let geometry, material, own, hex = 0xffffff, matrix;
		if ( item.source ) {

			( { geometry, material } = item.source );
			matrix = item.matrix;
			if ( item.source.mesh.instanceColor ) item.source.mesh.getColorAt( item.i, colour ), hex = colour.getHex();

		} else ( { geometry, material, own, hex, matrix } = item.make() );

		// The thing itself, turning about its middle.
		const box = boxOf( geometry );
		const body = new Group();
		const mesh = pieceOf( geometry, material, own, hex );
		matrix.decompose( spot, quaternion, size );
		mesh.scale.copy( size );
		mesh.position.copy( box.centre ).multiply( size ).negate();
		body.add( mesh );
		body.quaternion.copy( quaternion );
		body.position.copy( box.centre ).multiply( size ).applyQuaternion( quaternion ).add( spot );
		group.add( body );

		const fast = Math.abs( car.speed ), heavy = loss > 0.1;
		const angle = car.course * Math.PI / 180, sign = Math.sign( car.speed ) || 1;
		const by = fast * ( heavy ? 0.55 : 0.75 + Math.random() * 0.5 ) + 2;
		const velocity = new Vector3( - Math.sin( angle ) * sign * by, ( heavy ? 2 : 3 ) + fast * ( heavy ? 0.12 : 0.22 + Math.random() * 0.1 ), Math.cos( angle ) * sign * by );
		// (Away from the car's middle too: clipped with a corner, it goes off to that side.)
		velocity.x += ( - item.e + car.east ) * fast * 0.12;
		velocity.z += ( item.n - car.north ) * fast * 0.12;
		const spin = new Vector3( Math.random() - 0.5, ( Math.random() - 0.5 ) * 0.6, Math.random() - 0.5 ).normalize().multiplyScalar( heavy ? 1.5 + Math.random() : 4 + Math.random() * 6 );
		const vehicle = item.name === 'car' || item.name === 'truck';
		if ( vehicle ) {

			// A parked car is a ton and more: shoved along and turned about its middle, flat on its
			// wheels, lifted (and rolled) only by a really fast hit.
			const shove = fast * ( item.name === 'truck' ? 0.25 : 0.5 ) + 1;
			velocity.set( - Math.sin( angle ) * sign * shove, fast > 25 ? 1 + ( fast - 25 ) * 0.18 : 0.3, Math.cos( angle ) * sign * shove );
			velocity.x += ( - item.e + car.east ) * fast * 0.06;
			velocity.z += ( item.n - car.north ) * fast * 0.06;
			spin.set( ( Math.random() - 0.5 ) * ( fast > 30 ? 2 : 0.2 ), ( Math.random() < 0.5 ? - 1 : 1 ) * ( 0.6 + Math.random() * 1.4 ), ( Math.random() - 0.5 ) * ( fast > 30 ? 2 : 0.2 ) );
			if ( item.name === 'truck' ) spin.multiplyScalar( 0.5 );

		}
		const rest = Math.max( 0.12, Math.min( box.size.x * size.x, box.size.y * size.y, box.size.z * size.z ) * 0.5 );
		flying.add( { item, body, mesh, velocity, spin, rest, age: 0, lying: false } );
		if ( flying.size > MOST ) for ( const piece of flying ) if ( piece.body ) { clear( piece ); break; }

		if ( vehicle ) ( crash ??= createCrashFx( { parent: group } ) ).burst( { at: body.position.clone(), push: velocity.clone().setY( 0 ), paint: new Color( hex ), floor: spot.y, hard: fast > 40, bus: item.name === 'truck' } );
		if ( Number.isFinite( car.speed ) ) car.speed *= 1 - loss * ( car.power?.loss ?? 1 );
		if ( points ) onScore( label, points ), api.hits ++;

	}

	function clear( piece ) {

		if ( ! piece.body ) return;
		piece.body.removeFromParent();
		piece.mesh.material.dispose();
		piece.body = null;

	}

	function collide( car, east, north ) {

		const angle = car.heading * Math.PI / 180;
		const sin = Math.sin( angle ), cos = Math.cos( angle );
		const reach = Math.hypot( Math.max( car.front, car.rear ), car.width / 2 ) + 3.5;
		for ( let x = tile( east - reach ); x <= tile( east + reach ); x ++ ) for ( let z = tile( north - reach ); z <= tile( north + reach ); z ++ ) {

			const near = grid.get( `${ x },${ z }` );
			if ( ! near ) continue;
			for ( const item of near ) {

				if ( item.down || Math.abs( car.y - item.y ) > 1.6 ) continue;
				const radius = SMASH[ item.name ][ 2 ];
				// (A long thing, a parked car, as three spots along it.)
				for ( let k = item.long ? - 1 : 0; k <= ( item.long ? 1 : 0 ); k ++ ) {

					const de = item.e + ( k ? Math.sin( item.heading ) * item.long * k : 0 ) - east, dn = item.n + ( k ? Math.cos( item.heading ) * item.long * k : 0 ) - north;
					const along = de * sin + dn * cos;
					if ( along < - car.rear - radius || along > car.front + radius || Math.abs( de * cos - dn * sin ) > car.width / 2 + radius ) continue;
					knock( item, car );
					break;

				}

			}

		}

	}

	const turn = new Quaternion(), axis = new Vector3();
	function update( car, dt, east, north ) {

		if ( car.active && Math.abs( car.speed ) > MIN_SPEED && Number.isFinite( car.east + car.north ) ) {

			// Along the way it came this frame (not across town, put back somewhere).
			const distance = Math.hypot( car.east - east, car.north - north );
			const steps = distance > 30 ? 1 : Math.max( 1, Math.ceil( distance / 0.7 ) );
			for ( let i = 1; i <= steps; i ++ ) collide( car, east + ( car.east - east ) * i / steps, north + ( car.north - north ) * i / steps );

		}

		crash?.update?.( dt );
		for ( const piece of flying ) {

			const { item, body, velocity, spin } = piece;
			const age = piece.age += dt;
			if ( age >= BACK_AFTER ) {

				clear( piece );
				if ( Math.hypot( car.east - item.e, car.north - item.n ) > BACK_FROM ) {

					show( item, false );
					item.down = false;
					flying.delete( piece );

				}

				continue;

			}

			if ( ! body ) continue;
			if ( ! piece.lying ) {

				velocity.y -= GRAVITY * dt;
				body.position.addScaledVector( velocity, dt );
				const speed = spin.length();
				if ( speed > 0.01 ) body.quaternion.premultiply( turn.setFromAxisAngle( axis.copy( spin ).divideScalar( speed ), speed * dt ) );
				// (Indoors, on the floor it stood on.)
				const floor = ( item.indoors ? item.y : at( - body.position.x, body.position.z ) ?? item.y ) + piece.rest;
				if ( body.position.y < floor ) {

					body.position.y = floor;
					if ( velocity.y < - 2.5 ) {

						velocity.y *= - 0.35;
						velocity.x *= 0.6;
						velocity.z *= 0.6;
						spin.multiplyScalar( 0.55 );

					} else {

						velocity.y = 0;
						const slow = Math.max( 0, 1 - 5 * dt );
						velocity.x *= slow;
						velocity.z *= slow;
						spin.multiplyScalar( slow );
						if ( velocity.lengthSq() < 0.05 ) piece.lying = true;

					}

				}

			}

			if ( age > LIE ) {

				const material = piece.mesh.material;
				if ( ! material.transparent ) {

					material.transparent = true;
					material.depthWrite = false;
					material.needsUpdate = true;
					piece.mesh.castShadow = false;

				}

				material.opacity = Math.max( 0, 1 - ( age - LIE ) / 2 );
				if ( age > LIE + 2 ) clear( piece );

			}

		}

	}

	function dispose() {

		flying.forEach( clear );
		crash?.clear?.();
		if ( current === api ) current = null;

	}

	return api;

}
