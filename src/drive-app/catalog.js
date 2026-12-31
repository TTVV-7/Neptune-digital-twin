// The library vehicles World Drive offers, by their id in public/library/library.json, besides
// the go-kart (src/kart.js). Kept apart, with no imports, because vite.drive.config.js reads it
// too: only these models and their pictures are published with the World Drive site. Not the semi
// (semi-tractor-w900): the model has a pin-up decal and maker's logos, fine on a work site but not
// in a public game. Nor the haul truck (haul-truck-hd465): it's a real maker's machine, named in
// its credit. A model whose credit names a maker may be a ride as long as no maker's badge or name
// can be read on it and the game's name for it is a plain one (docs/world-drive.md, "The
// construction rides").
export const LIBRARY_VEHICLES = [ 'pickup-truck' ];
// The ride a new visitor starts in (panel.js), and the one a room shows for a ride its driver can't
// show (worker/drive/live.js).
export const DEFAULT_RIDE = 'pickup-truck';

// The construction rides (works.js), also library vehicles: the first eight each unlocked by an
// achievement (achievement-rules.js's RIDE_FEATS), the rest by a level or the Supporter Pass: published with the World Drive site as the pickup is, and
// loaded only when one is driven or looked at in the Garage. The project's own CAD models and three
// of doty_aecom's (CC BY, credited in public/library/CREDITS.md and under the picker), the smaller
// of each kind: none named after a maker.
export const WORKS_RIDES = [
	'skid-steer-loader-cad', 'telehandler-10k-stowed', 'concrete-mixer-truck', 'roller-single-drum-84in',
	'wheel-loader', 'articulated-dump-truck', 'crawler-dozer-20t', 'hydrovac-truck',
	// With levels (levels.js's ride rewards) or the pass:
	'car-sedan', 'mini-excavator-cad', 'forklift-5000lb', 'water-truck-4000gal', 'box-truck-16ft', 'backhoe-loader-cad', 'step-van',
	'flatbed-truck-loaded', 'compact-track-loader', 'fuel-lube-truck', 'excavator-wheeled-13t', 'container-handler-empty', 'railcar-mover',
	// With the pass alone (works.js's pro):
	'fire-engine-pumper', 'ambulance-type-3', 'school-bus', 'semi-tractor-t800', 'excavator-40t',
	// More of the Supporter Pass's (2026-12-31).
	'atv-utility-4x4', 'suv-compact-crossover', 'road-sweeper', 'tow-truck-light-duty', 'motor-grader', 'semi-tractor-w900', 'haul-truck-hd465',
];

// The Supporter Pass rides (src/drive-app/rides/), by id. Here too so the Worker can accept their
// runs on the leaderboard without importing the models.
export const PASS_RIDES = [ 'sports-coupe', 'monster-truck', 'city-bus', 'hovercraft', 'lunar-rover', 'flying-saucer', 'rocket-dragster', 'road-bike' ];

// World Drive's own cars (cars.js, models in drive/public/cars/), by id: the muscle car and the electric dirt bike are free, eight
// come with levels (levels.js's ride rewards) or the Supporter Pass, and the rest with the pass.
// Here too so the Worker can accept their runs, and the rooms their rides.
export const DRIVE_CARS = [
	'muscle-car', 'electric-dirt-bike', 'golf-cart', 'tuk-tuk', 'e-scooter', 'ice-cream-van', 'dirt-bike', 'lawn-tractor', 'retro-wedge', 'formula-racer',
	'neon-racer', 'night-cruiser', 'dune-buggy', 'farm-truck', 'police-cruiser', 'hypercar', 'cyber-muscle',
	'sport-bike', 'chopper', 'delivery-moped', 'trail-scooter',
];

// A ride's picture: a construction ride's is drawn for World Drive into works/ (scripts/drive-car-thumbs.mjs
// --works), a car's into cars/thumbs/. A path, from the page's base.
export function rideThumb( id ) {

	return WORKS_RIDES.includes( id ) ? `works/${ id }.webp` : `cars/thumbs/${ id }.webp`;

}
