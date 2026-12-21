// How much smaller than its model each ride is driven (and drawn as a ghost). Dec 16, players and
// Tom found the cars too big beside Google's world: each model is baked to its real length, but
// many came out wider and taller than the real thing (a cartoon police car 2.3 m wide and tall), and
// even a true-length pickup read big on the road. So the cars are made smaller, each to about a
// real car's width (1.8-2 m) and height. Bikes, scooters, the kart, the bus, the saucer and the
// construction rides stay as they are: they're the size of the real thing already, riders and all.
// Collisions and the cameras follow, as drive.js measures what it drives. (The Garage's showroom
// fits each to its frame, so it doesn't need this.)
export const RIDE_FIT = {
	'pickup-truck': 0.85,
	'muscle-car': 0.88,
	'retro-wedge': 0.9,
	'formula-racer': 0.85,
	'neon-racer': 0.8,
	'night-cruiser': 0.88,
	'dune-buggy': 0.7,
	'farm-truck': 0.8,
	'police-cruiser': 0.75,
	'hypercar': 0.88,
	'cyber-muscle': 0.8,
	'ice-cream-van': 0.8,
	'golf-cart': 0.9,
	'tuk-tuk': 0.9,
	'sports-coupe': 0.9,
	'monster-truck': 0.85,
	'hovercraft': 0.9,
	'lunar-rover': 0.9,
	'rocket-dragster': 0.9,
};

export function rideFit( vehicle ) {

	return RIDE_FIT[ vehicle?.id ] ?? 1;

}
