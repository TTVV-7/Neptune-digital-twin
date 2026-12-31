// The construction rides (docs/world-drive.md, "Achievements and rewards"): models from the
// construction app's library (public/library/, catalog.js's WORKS_RIDES), driven as the pickup is
// (vehicles.js loads them as library items: models.js stands each on the ground, its lowest point
// on y = 0, at the size the library made it, its real one), each unlocked by an achievement
// (achievement-rules.js's RIDE_FEATS). What World Drive makes of them is here: a name, a word on
// each, and how each handles (drive.js's specFor and HANDLING). All heavier and slower than the
// pickup (160 km/h, 0 to 100 in 4.6 s): low top speeds, slow away, wide turns, barely thrown up by a
// hit, squashing and shaking when they hit something. Those on tracks or skid-steered (the dozer,
// the skid steer) turn on the spot (pivot, °/s at a standstill), as tracks do.
//
// The first eight are unlocked by an achievement; after them come everyday vehicles a level unlocks
// (levels.js's ride rewards, which the pass gives at once), then the pass's own (pro: true).
//
// Nothing here is loaded until a ride is driven or looked at: only these few words are in the page.

export const WORKS = [
	{
		id: 'skid-steer-loader-cad', name: 'Skid steer', blurb: 'Tiny, turns on the spot',
		drive: {
			topSpeed: 30, accel: 3.5, brake: 8, reverse: 18,
			// Skid-steered: each side's wheels driven on their own, so it spins round where it stands.
			handling: { grip: 12, slip: 2, driftYaw: [ 40, 100 ], turn: [ 150, 90 ], lock: 40, pivot: 110, launch: 0.85, kick: 0.9, squash: 1.1, rebound: 0.1 },
		},
	},
	{
		id: 'telehandler-10k-stowed', name: 'Telehandler', blurb: 'Long boom, steady',
		drive: {
			topSpeed: 40, accel: 2.6, brake: 7, reverse: 18,
			handling: { grip: 11, slip: 2, driftYaw: [ 34, 90 ], turn: [ 110, 60 ], lock: 38, launch: 0.75, kick: 0.8, squash: 1.15, shake: 1.1 },
		},
	},
	{
		id: 'concrete-mixer-truck', name: 'Concrete mixer', blurb: 'Heavy, rolls on',
		drive: {
			topSpeed: 90, accel: 2.2, brake: 6, reverse: 15,
			handling: { grip: 9, slip: 2, driftYaw: [ 30, 84 ], turn: [ 90, 40 ], lock: 32, drag: 0.7, launch: 0.65, kick: 0.7, squash: 1.3, shake: 1.25 },
		},
	},
	{
		id: 'roller-single-drum-84in', name: 'Road roller', blurb: 'Slowest of all, flattens',
		drive: {
			topSpeed: 22, accel: 1.8, brake: 6, reverse: 15,
			handling: { grip: 12, slip: 2, driftYaw: [ 30, 80 ], turn: [ 90, 60 ], lock: 36, launch: 0.6, kick: 0.6, squash: 1.2, shake: 1.2 },
		},
	},
	{
		id: 'wheel-loader', name: 'Wheel loader', blurb: 'Big bucket, bends in the middle',
		drive: {
			topSpeed: 45, accel: 2.4, brake: 7, reverse: 20,
			// Articulated: it bends in the middle, so it turns tighter than its length would.
			handling: { grip: 10, slip: 2, driftYaw: [ 32, 88 ], turn: [ 115, 60 ], lock: 42, launch: 0.7, kick: 0.75, squash: 1.2, shake: 1.15 },
		},
	},
	{
		id: 'articulated-dump-truck', name: 'Dump truck', blurb: 'Six wheels, bends, hauls',
		drive: {
			topSpeed: 55, accel: 2, brake: 6, reverse: 15,
			handling: { grip: 9, slip: 2, driftYaw: [ 30, 84 ], turn: [ 95, 48 ], lock: 40, drag: 0.8, launch: 0.6, kick: 0.65, squash: 1.3, shake: 1.3 },
		},
	},
	{
		id: 'crawler-dozer-20t', name: 'Bulldozer', blurb: 'Tracks, pushes, pivots',
		drive: {
			topSpeed: 20, accel: 1.6, brake: 8, reverse: 14,
			// Tracks: one side forward and the other back turns it on the spot.
			handling: { grip: 16, slip: 2, driftYaw: [ 24, 60 ], turn: [ 70, 50 ], lock: 30, pivot: 45, launch: 0.5, kick: 0.5, squash: 1.1, shake: 1.3 },
		},
	},
	{
		id: 'hydrovac-truck', name: 'Vac truck', blurb: 'Big, red, sucks up the road',
		drive: {
			topSpeed: 95, accel: 2.3, brake: 6, reverse: 15,
			handling: { grip: 9, slip: 2, driftYaw: [ 30, 84 ], turn: [ 85, 38 ], lock: 30, drag: 0.7, launch: 0.6, kick: 0.65, squash: 1.35, shake: 1.3 },
		},
	},	// Those that come with levels (levels.js's ride rewards; the pass gives them at once), quickest
	// first: everyday vehicles from the library, no achievement needed.
	{
		id: 'car-sedan', name: 'Sedan', blurb: 'Comfy, quick for a car',
		drive: {
			topSpeed: 140, accel: 5.5, brake: 11, reverse: 25,
			handling: { grip: 11, slip: 2, driftYaw: [ 40, 110 ], turn: [ 130, 60 ], lock: 36, launch: 0.85, kick: 0.85, squash: 1.05 },
		},
	},
	{
		id: 'mini-excavator-cad', name: 'Mini excavator', blurb: 'Little tracks, spins round',
		drive: {
			topSpeed: 18, accel: 2.2, brake: 9, reverse: 14,
			// Tracks: it turns on the spot.
			handling: { grip: 15, slip: 2, driftYaw: [ 26, 70 ], turn: [ 90, 60 ], lock: 34, pivot: 80, launch: 0.6, kick: 0.6, squash: 1.1, shake: 1.2 },
		},
	},
	{
		id: 'forklift-5000lb', name: 'Forklift', blurb: 'Twitchy, steers from the back',
		drive: {
			topSpeed: 25, accel: 3.2, brake: 9, reverse: 20,
			// Steered by its back wheels: very tight, very twitchy.
			handling: { grip: 12, slip: 2, driftYaw: [ 44, 120 ], turn: [ 170, 110 ], lock: 48, launch: 0.8, kick: 0.85, squash: 1.1 },
		},
	},
	{
		id: 'water-truck-4000gal', name: 'Water truck', blurb: 'Sloshes along',
		drive: {
			topSpeed: 90, accel: 2.3, brake: 6, reverse: 15,
			handling: { grip: 9, slip: 2, driftYaw: [ 30, 84 ], turn: [ 90, 40 ], lock: 32, drag: 0.7, launch: 0.65, kick: 0.7, squash: 1.3, shake: 1.25 },
		},
	},
	{
		id: 'box-truck-16ft', name: 'Box truck', blurb: 'Tall, easy to drive',
		drive: {
			topSpeed: 110, accel: 3, brake: 7, reverse: 18,
			handling: { grip: 10, slip: 2, driftYaw: [ 34, 96 ], turn: [ 110, 50 ], lock: 34, launch: 0.75, kick: 0.8, squash: 1.15, shake: 1.05 },
		},
	},
	{
		id: 'backhoe-loader-cad', name: 'Backhoe', blurb: 'Digger at both ends',
		drive: {
			topSpeed: 40, accel: 2.6, brake: 8, reverse: 18,
			handling: { grip: 11, slip: 2, driftYaw: [ 32, 88 ], turn: [ 110, 60 ], lock: 38, launch: 0.7, kick: 0.75, squash: 1.15, shake: 1.15 },
		},
	},
	{
		id: 'step-van', name: 'Delivery van', blurb: 'Stop, start, deliver',
		drive: {
			topSpeed: 105, accel: 3.2, brake: 8, reverse: 18,
			handling: { grip: 10, slip: 2, driftYaw: [ 34, 96 ], turn: [ 110, 50 ], lock: 34, launch: 0.75, kick: 0.8, squash: 1.15, shake: 1.05 },
		},
	},
	{
		id: 'flatbed-truck-loaded', name: 'Flatbed truck', blurb: 'Loaded up, takes its time',
		drive: {
			topSpeed: 95, accel: 2.1, brake: 6, reverse: 15,
			handling: { grip: 9, slip: 2, driftYaw: [ 30, 84 ], turn: [ 90, 40 ], lock: 32, drag: 0.7, launch: 0.65, kick: 0.7, squash: 1.3, shake: 1.25 },
		},
	},
	{
		id: 'compact-track-loader', name: 'Track loader', blurb: 'Small, grippy, spins',
		drive: {
			topSpeed: 30, accel: 3.2, brake: 9, reverse: 18,
			// Tracks: it turns on the spot.
			handling: { grip: 15, slip: 2, driftYaw: [ 34, 90 ], turn: [ 140, 90 ], lock: 40, pivot: 100, launch: 0.8, kick: 0.85, squash: 1.1, rebound: 0.1 },
		},
	},
	{
		id: 'fuel-lube-truck', name: 'Fuel truck', blurb: 'Heavy, steady',
		drive: {
			topSpeed: 90, accel: 2.2, brake: 6, reverse: 15,
			handling: { grip: 9, slip: 2, driftYaw: [ 30, 84 ], turn: [ 90, 40 ], lock: 32, drag: 0.7, launch: 0.65, kick: 0.7, squash: 1.3, shake: 1.25 },
		},
	},
	{
		id: 'excavator-wheeled-13t', name: 'Wheeled excavator', blurb: 'An excavator on tyres',
		drive: {
			topSpeed: 35, accel: 2.2, brake: 7, reverse: 15,
			handling: { grip: 10, slip: 2, driftYaw: [ 30, 80 ], turn: [ 95, 50 ], lock: 34, launch: 0.6, kick: 0.6, squash: 1.2, shake: 1.2 },
		},
	},
	{
		id: 'container-handler-empty', name: 'Container handler', blurb: 'Tall mast, mind the wires',
		drive: {
			topSpeed: 35, accel: 2, brake: 7, reverse: 15,
			// Steered by its back wheels, as a forklift is: tight for its size.
			handling: { grip: 10, slip: 2, driftYaw: [ 30, 80 ], turn: [ 120, 70 ], lock: 42, launch: 0.6, kick: 0.6, squash: 1.25, shake: 1.2 },
		},
	},
	{
		id: 'railcar-mover', name: 'Railcar mover', blurb: 'Road or rail, it goes',
		drive: {
			topSpeed: 30, accel: 1.9, brake: 7, reverse: 15,
			handling: { grip: 12, slip: 2, driftYaw: [ 28, 76 ], turn: [ 85, 50 ], lock: 32, launch: 0.55, kick: 0.55, squash: 1.2, shake: 1.25 },
		},
	},
	// The Supporter Pass's (pro): the showpieces, which only the pass unlocks.
	{
		id: 'fire-engine-pumper', name: 'Fire engine', blurb: 'Lights, ladders, long', pro: true,
		drive: {
			topSpeed: 105, accel: 2.6, brake: 7, reverse: 15,
			handling: { grip: 9, slip: 2, driftYaw: [ 28, 80 ], turn: [ 80, 34 ], lock: 30, drag: 0.75, launch: 0.6, kick: 0.6, squash: 1.35, shake: 1.3 },
		},
	},
	{
		id: 'ambulance-type-3', name: 'Ambulance', blurb: 'Quick for its size', pro: true,
		drive: {
			topSpeed: 125, accel: 3.6, brake: 8, reverse: 18,
			handling: { grip: 10, slip: 2, driftYaw: [ 34, 96 ], turn: [ 110, 50 ], lock: 34, launch: 0.75, kick: 0.8, squash: 1.15, shake: 1.05 },
		},
	},
	{
		id: 'school-bus', name: 'School bus', blurb: 'Long, yellow, wide turns', pro: true,
		drive: {
			topSpeed: 95, accel: 2.1, brake: 6, reverse: 14,
			handling: { grip: 9, slip: 2, driftYaw: [ 26, 76 ], turn: [ 75, 32 ], lock: 30, drag: 0.75, launch: 0.6, kick: 0.6, squash: 1.35, shake: 1.25 },
		},
	},
	{
		id: 'semi-tractor-t800', name: 'Semi truck', blurb: 'Big rig, no trailer', pro: true,
		drive: {
			topSpeed: 115, accel: 2.6, brake: 6, reverse: 15,
			handling: { grip: 9, slip: 2, driftYaw: [ 28, 80 ], turn: [ 80, 34 ], lock: 30, drag: 0.75, launch: 0.6, kick: 0.6, squash: 1.35, shake: 1.3 },
		},
	},
	{
		id: 'excavator-40t', name: 'Big excavator', blurb: 'Huge tracks, slow, pivots', pro: true,
		drive: {
			topSpeed: 16, accel: 1.4, brake: 8, reverse: 12,
			// Tracks: it turns on the spot, slowly.
			handling: { grip: 16, slip: 2, driftYaw: [ 22, 56 ], turn: [ 60, 40 ], lock: 28, pivot: 40, launch: 0.45, kick: 0.45, squash: 1.1, shake: 1.35 },
		},
	},
	{
		id: 'atv-utility-4x4', name: 'Quad bike', blurb: 'Small, quick, jumpy', pro: true,
		drive: {
			topSpeed: 120, accel: 8, brake: 12, reverse: 22,
			handling: { grip: 12, slip: 2.3, driftYaw: [ 46, 124 ], turn: [ 170, 90 ], lock: 40, launch: 0.95, kick: 1.15 },
		},
	},
	{
		id: 'suv-compact-crossover', name: 'Crossover SUV', blurb: 'Family car, surprisingly keen', pro: true,
		drive: {
			topSpeed: 180, accel: 7.5, brake: 14, reverse: 25,
			handling: { grip: 13, slip: 2.1, driftYaw: [ 40, 110 ], turn: [ 140, 62 ], lock: 36, launch: 0.9, kick: 0.85, squash: 1.05 },
		},
	},
	{
		id: 'road-sweeper', name: 'Road sweeper', blurb: 'Little, round, spins tight', pro: true,
		drive: {
			topSpeed: 45, accel: 2.4, brake: 7, reverse: 15,
			handling: { grip: 11, slip: 2, driftYaw: [ 34, 96 ], turn: [ 140, 80 ], lock: 46, launch: 0.7, kick: 0.75, squash: 1.2, shake: 1.15 },
		},
	},
	{
		id: 'tow-truck-light-duty', name: 'Tow truck', blurb: 'Hook on the back, pulls hard', pro: true,
		drive: {
			topSpeed: 130, accel: 4.2, brake: 8, reverse: 18,
			handling: { grip: 10, slip: 2, driftYaw: [ 34, 96 ], turn: [ 110, 48 ], lock: 34, launch: 0.8, kick: 0.8, squash: 1.15, shake: 1.05 },
		},
	},
	{
		id: 'motor-grader', name: 'Road grader', blurb: 'Very long, bends to turn', pro: true,
		drive: {
			topSpeed: 45, accel: 1.9, brake: 6, reverse: 20,
			handling: { grip: 10, slip: 2, driftYaw: [ 28, 76 ], turn: [ 90, 50 ], lock: 42, launch: 0.6, kick: 0.6, squash: 1.2, shake: 1.2 },
		},
	},
	{
		id: 'semi-tractor-w900', name: 'Long-nose semi', blurb: 'The classic big rig', pro: true,
		drive: {
			topSpeed: 125, accel: 2.8, brake: 6, reverse: 15,
			handling: { grip: 9, slip: 2, driftYaw: [ 28, 80 ], turn: [ 80, 34 ], lock: 30, drag: 0.75, launch: 0.6, kick: 0.6, squash: 1.35, shake: 1.3 },
		},
	},
	{
		id: 'haul-truck-hd465', name: 'Mine haul truck', blurb: 'The biggest thing on the road', pro: true,
		drive: {
			topSpeed: 70, accel: 1.7, brake: 6, reverse: 14,
			handling: { grip: 10, slip: 2, driftYaw: [ 24, 62 ], turn: [ 70, 34 ], lock: 34, launch: 0.5, kick: 0.4, squash: 1.4, shake: 1.4 },
		},
	},
];
