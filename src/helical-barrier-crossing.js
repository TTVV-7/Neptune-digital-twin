import { CylinderGeometry, Matrix4, PlaneGeometry, TorusGeometry, Vector3 } from 'three';
import { BLACK, drawn, FT, GALVANISED, GLASS, IN, mat, Parts, RUBBER, STEEL } from './parts.js';
import { cab, carrier } from './heavy-civil.js';
import { front } from './earthmoving.js';
import { memberGeometry } from './plant-parts.js';
import { centred, tractor } from './renewables.js';
import { RAIL_TOP, RAIL_X, trackParts } from './site-extras.js';

// Baked: these items are served from public/library as .glb files baked from this code and touched
// up in Blender (npm run touchup -- <id>; the library.json entry's `baked` field points back here).
// After changing one of them here, run that again so the library copy matches.
//
// More pieces the library was missing, built in code at real sizes (no brands): a helical pile
// being screwed in by an 8 t excavator with a torque drive; a steel flying shore across the gap
// between two buildings; a mobile barrier trailer for a work zone; an infrared asphalt heater
// trailer; a walk-behind thermoplastic line striper laying a stripe; a mid-block crosswalk with
// rapid flashing beacons; a bike-share docking station; a rail-bound spike driver on a length of
// track; ductile iron fittings and gate valves staged on pallets; and a road widener placing
// shoulder material off its side conveyor. Like the other built-in pieces each stands on y = 0
// with its front facing -Z (+X is its right).

const _m = new Matrix4();

export const HELICAL_BARRIER_CROSSING_ITEMS = [
	{ id: 'helical-pile-install', name: 'Helical pile install, 8 t excavator with torque drive screwing in a lead section (3½ in shaft, 10 + 12 in helices), extensions on dunnage', category: 'Shoring',
		keywords: 'helical pile helical piles screw pile screw piles helical pier helix anchor torque motor torque drive hydraulic drive head excavator attachment underpinning foundation pile installation lead section extension',
		build: helicalPile },
	{ id: 'flying-shore-steel', name: 'Flying shore between two buildings, steel (2 frames across a 6 m gap, 6 m up, wall plates, rakers and straining pieces)', category: 'Shoring',
		keywords: 'flying shore flying shores horizontal shore shoring between buildings party wall support temporary works demolition gap adjacent building wall plates raking struts needles straining piece infill site',
		build: flyingShore },
	{ id: 'mobile-barrier-trailer', name: 'Mobile barrier trailer, work zone protection (42 ft steel barrier walls both sides, rear attenuator, with tractor, ~31 m)', category: 'Traffic control',
		keywords: 'mobile barrier trailer mbt mobile work zone barrier positive protection work zone protection steel barrier trailer moving barrier crash attenuator tma lane closure bridge deck repair highway work',
		build: mobileBarrier },
	{ id: 'infrared-asphalt-heater', name: 'Infrared asphalt heater, trailer (8 × 10 ft heating hood lowered, 4 propane cylinders, tandem axle)', category: 'Heavy equipment',
		keywords: 'infrared asphalt heater infrared patcher asphalt repair pothole repair seamless patch heat reclaim asphalt recycler heater trailer propane heating hood road repair utility cut patch',
		build: infraredHeater },
	{ id: 'thermoplastic-handliner', name: 'Thermoplastic line striper, walk-behind (300 lb kettle, 6 in screed die, propane) laying a stripe', category: 'Traffic control',
		keywords: 'thermoplastic line striper handliner hand liner walk behind striper pavement marking thermo stripe crosswalk stop bar line painting road marking kettle screed die propane',
		build: handliner },
	{ id: 'rrfb-crosswalk', name: 'Crosswalk with rapid flashing beacons (RRFB), 2 posts with pedestrian signs and push buttons, 24 ft continental crosswalk', category: 'Traffic control',
		keywords: 'rrfb rectangular rapid flashing beacon pedestrian crossing crosswalk beacon school crossing mid block crossing pedestrian sign w11-2 push button solar zebra continental crosswalk street context',
		build: rrfbCrosswalk },
	{ id: 'bike-share-dock', name: 'Bike-share docking station (8 docks, 6 bikes, solar kiosk, 9 m)', category: 'Landscaping & site context',
		keywords: 'bike share bikeshare bike sharing docking station dock bicycles public bikes bike hire city bikes kiosk solar street context sidewalk curb lane station',
		build: bikeShare },
	{ id: 'rail-spike-driver', name: 'Spike driver, rail-bound (self-propelled, 2 spike guns, spike bins, canopy) on 39 ft of track', category: 'Rail',
		keywords: 'spike driver spiker rail spiker gang spiker spiking machine track spikes cut spikes tie plates rail maintenance of way mow track gang rail bound tie renewal',
		build: spikeDriver },
	{ id: 'di-fittings-valves-pallets', name: 'Ductile iron fittings and gate valves staged on 4 pallets (12 in MJ: 2 tees, 2 × 90° and 2 × 45° bends, 2 resilient wedge valves, accessory kits)', category: 'Materials',
		keywords: 'ductile iron fittings di fittings mechanical joint mj tee bend elbow 90 45 gate valve resilient wedge valve water main fittings valves accessory kits glands bolts pallets waterworks',
		build: fittingsPallets },
	{ id: 'road-widener', name: 'Road widener / shoulder machine (front hopper, 8 ft side conveyor and strike-off out to the right, 4WD, 25 ft)', category: 'Heavy equipment',
		keywords: 'road widener shoulder machine shouldering machine widener side discharge conveyor strike off shoulder aggregate trench backfill asphalt widening road shoulder paving',
		build: roadWidener },
];

const YELLOW = () => mat( 0xf0bc12, { roughness: 0.55, metalness: 0.2 } );
const ORANGE = () => mat( 0xe8641b, { roughness: 0.5, metalness: 0.2 } );
const FRAME = () => mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );
const HOSE = () => mat( 0x1b1c1d, { roughness: 0.8 } );
const TIMBER = () => mat( 0x8a6a45, { roughness: 0.95 } );
const BEACON = () => mat( 0xf0a020, { roughness: 0.3, emissive: 0x402800 } );
const WHITE = () => mat( 0xf2f2ee, { roughness: 0.6 } );
const PROPANE = () => mat( 0xe1e2dc, { roughness: 0.45, metalness: 0.2 } );

// A wheel of radius r and tyre width w turning about x at [ x, z ] (on the ground), its rim on the
// side `side` faces.
function roadWheel( parts, x, z, r, w, side, { y = r, rim = 0xb9bcbf } = {} ) {

	parts.rod( RUBBER(), [ x - w / 2, y, z ], [ x + w / 2, y, z ], r, 24 );
	parts.rod( mat( rim, { roughness: 0.35, metalness: 0.6 } ), [ x + side * ( w / 2 - 0.01 ), y, z ], [ x + side * ( w / 2 + 0.005 ), y, z ], r * 0.6, 18 );
	parts.rod( mat( 0x55595c, { roughness: 0.5, metalness: 0.6 } ), [ x + side * ( w / 2 ), y, z ], [ x + side * ( w / 2 + 0.03 ), y, z ], r * 0.2, 10 );

}

// A flat drawn face of [ w, h ] m with its middle at [ x, y, z ], facing -Z (or +Z with back).
function face( parts, material, [ w, h ], [ x, y, z ], back = false ) {

	parts.add( material, new PlaneGeometry( w, h ), _m.makeRotationY( back ? 0 : Math.PI ).setPosition( x, y, z ) );

}

// A propane cylinder of radius r, body height h, standing at [ x, y, z ], with its collar.
function cylinderTank( parts, r, h, [ x, y, z ] ) {

	parts.cylinder( PROPANE(), r, h, [ x, y, z ], 20 );
	parts.sphere( PROPANE(), r, [ x, y + h, z ], [ 16, 8 ], [ 1, 0.4, 1 ] );
	parts.cylinder( PROPANE(), r * 0.55, r * 0.5, [ x, y + h + r * 0.2, z ], 14 );
	parts.cylinder( STEEL(), r * 0.12, r * 0.35, [ x, y + h + r * 0.4, z ], 8 );

}

// --- helical pile install ----------------------------------------------------------------------

// An 8 t excavator with its bucket off and a hydraulic torque drive hung plumb from the stick on
// its drive pin, screwing in a 7 ft lead section of 3½ in round-shaft helical pile (a 10 in and a
// 12 in helix, the tip just in the ground), the hoses down the stick, and three 7 ft extensions on
// timber dunnage to its right.
function helicalPile() {

	const parts = new Parts();
	const body = YELLOW();
	carrier( parts, body, {
		track: { length: 2.9, width: 2.3, shoe: 0.45, height: 0.62 },
		swing: 0.75, width: 2.25, front: - 1.4, tail: 1.7, deck: 0.95, hood: 1.75, counterweight: 1.7,
	} );
	cab( parts, [ 0.85, 1.5, 1.45 ], [ - 0.68, 0.95, - 0.66 ], body );
	for ( const x of [ - 0.1, 0.4 ] ) parts.box( FRAME(), [ 0.08, 0.6, 0.8 ], [ x, 0.95, - 1.0 ] );
	const { end } = front( parts, body, { foot: [ 0.15, 1.45, - 1.0 ], boom: [ 60, 2.4, 25, 2.0 ], stick: [ - 70, 1.4 ], section: [ 0.36, 0.5 ] } );

	// The drive: a dog-bone link on the pin, the motor and gearbox, the output hub and the pile
	// adapter, all hanging plumb under the stick's end.
	const x = end.x;
	const z = end.z;
	const drive = mat( 0x2f4f7a, { roughness: 0.5, metalness: 0.3 } );
	parts.box( FRAME(), [ 0.1, 0.32, 0.12 ], [ x, end.y - 0.28, z ] );
	parts.rod( STEEL(), [ x - 0.2, end.y - 0.22, z ], [ x + 0.2, end.y - 0.22, z ], 0.035, 10 );
	parts.box( FRAME(), [ 0.36, 0.06, 0.2 ], [ x, end.y - 0.32, z ] );
	parts.cylinder( drive, 0.2, 0.42, [ x, end.y - 0.76, z ], 20 );
	parts.cylinder( drive, 0.23, 0.05, [ x, end.y - 0.78, z ], 20 );
	parts.cylinder( FRAME(), 0.1, 0.1, [ x, end.y - 0.88, z ], 12 );
	parts.box( STEEL(), [ 0.12, 0.12, 0.12 ], [ x, end.y - 0.98, z ] );
	const top = end.y - 0.98;

	// The lead section: a 3½ in shaft with its cut tip, a 10 in helix just above the ground and a
	// 12 in one 30 in above that, each a plate at a slight pitch.
	const shaft = GALVANISED();
	parts.rod( shaft, [ x, 0.08, z ], [ x, top, z ], 0.0445, 14 );
	parts.rod( shaft, [ x, 0, z ], [ x, 0.08, z ], [ 0.01, 0.0445 ], 14 );
	for ( const [ r, y ] of [ [ 5 * IN, 0.14 ], [ 6 * IN, 0.14 + 30 * IN ] ] ) {

		parts.add( shaft, new CylinderGeometry( r, r, 0.012, 28 ), _m.makeRotationX( 0.1 ).setPosition( x, y, z ) );

	}

	// Disturbed ground round the shaft.
	parts.cylinder( mat( 0x6b5a45, { roughness: 1 } ), 0.35, 0.03, [ x, 0, z ], 16, 0.25 );

	// Hoses from the stick down to the motor.
	for ( const s of [ - 1, 1 ] ) parts.path( HOSE(), [ [ x + s * 0.12, end.y + 0.5, z + 0.35 ], [ x + s * 0.15, end.y + 0.1, z + 0.32 ], [ x + s * 0.22, end.y - 0.4, z + 0.22 ], [ x + s * 0.18, end.y - 0.6, z + 0.12 ] ], 0.022, 6 );

	// Three extensions on dunnage to the right, and a spare helix plate leaning on them.
	for ( const dz of [ - 1.0, 1.0 ] ) parts.box( TIMBER(), [ 0.6, 0.1, 0.1 ], [ 2.4, 0, - 2.6 + dz ] );
	for ( const dx of [ - 0.15, 0, 0.15 ] ) parts.rod( shaft, [ 2.4 + dx, 0.145, - 3.67 ], [ 2.4 + dx, 0.145, - 1.53 ], 0.0445, 12 );
	for ( const dx of [ - 0.15, 0, 0.15 ] ) parts.rod( shaft, [ 2.4 + dx, 0.145, - 1.53 ], [ 2.4 + dx, 0.145, - 1.38 ], 0.06, 12 );

	return parts.build();

}

// --- flying shore ------------------------------------------------------------------------------

// The flank walls of the two buildings either side of a 6 m demolition gap (shown as 4 m lengths
// of 9 m high brick wall), and two steel flying shore frames 2.4 m apart propping them: timber wall
// plates fixed to each wall, a horizontal steel strut 6 m up between them on needles, a straining
// piece under its middle, and a raker each side from lower on the wall plate up to it, with
// folding wedges at the ends and bracing between the frames.
function flyingShore() {

	const parts = new Parts();
	const brick = mat( 0x8a4b38, { roughness: 0.95 } );
	const coping = mat( 0xa7a39b, { roughness: 0.9 } );
	const steel = mat( 0x2f6db0, { roughness: 0.5, metalness: 0.3 } );
	const timber = TIMBER();
	const wedge = mat( 0x9c7a4c, { roughness: 0.9 } );
	const gap = 6;
	const face0 = gap / 2;
	const height = 9;

	// The two walls, with a little coping on top.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( brick, [ 0.35, height, 4 ], [ s * ( face0 + 0.175 ), 0, 0 ] );
		parts.box( coping, [ 0.45, 0.1, 4.05 ], [ s * ( face0 + 0.175 ), height, 0 ] );

	}

	const strutY = 6;
	const lowY = 3.6;
	const inner = 1.4;
	for ( const fz of [ - 1.2, 1.2 ] ) {

		for ( const s of [ - 1, 1 ] ) {

			// Wall plate (225 × 75 mm) from 3 m to 7 m, with needles into the wall over each joint.
			const px = s * ( face0 - 0.0375 );
			parts.box( timber, [ 0.075, 4.0, 0.225 ], [ px, 3.0, fz ] );
			for ( const ny of [ strutY + 0.22, lowY - 0.08 ] ) parts.box( steel, [ 0.25, 0.1, 0.1 ], [ s * ( face0 - 0.075 ), ny, fz ] );
			// Folding wedges at the strut's and the raker's ends.
			parts.box( wedge, [ 0.08, 0.2, 0.2 ], [ s * ( face0 - 0.115 ), strutY - 0.1, fz ] );

		}

		// The horizontal strut (a 200 mm steel box) on the needles, and the straining piece under its
		// middle third with a cleat at each end.
		parts.box( steel, [ gap - 0.31, 0.2, 0.2 ], [ 0, strutY - 0.1, fz ] );
		parts.box( steel, [ inner * 2, 0.15, 0.18 ], [ 0, strutY - 0.25, fz ] );
		for ( const s of [ - 1, 1 ] ) {

			parts.box( steel, [ 0.08, 0.25, 0.18 ], [ s * ( inner + 0.04 ), strutY - 0.35, fz ] );
			// Raker from the wall plate's foot cleat up to the end of the straining piece.
			const a = new Vector3( s * ( face0 - 0.16 ), lowY, fz );
			const b = new Vector3( s * ( inner + 0.1 ), strutY - 0.3, fz );
			parts.add( steel, memberGeometry( [ 0.15, 0.15 ], a, b ) );
			parts.box( steel, [ 0.12, 0.08, 0.2 ], [ s * ( face0 - 0.135 ), lowY - 0.08, fz ] );

		}

	}

	// Bracing between the two frames: a tie along the top of the struts and crossed diagonals.
	for ( const x of [ - 1.5, 1.5 ] ) {

		parts.rod( GALVANISED(), [ x, strutY + 0.03, - 1.2 ], [ x, strutY + 0.03, 1.2 ], 0.024, 8 );
		parts.rod( GALVANISED(), [ x, strutY - 0.2, - 1.2 ], [ x * 0.4, strutY - 0.2, 1.2 ], 0.024, 8 );

	}

	return parts.build();

}


// --- mobile barrier trailer --------------------------------------------------------------------

// A day-cab tractor pulling a mobile barrier trailer: the gooseneck front section over the fifth
// wheel with its power unit and a light mast, 42 ft of steel barrier wall down both sides with
// nothing between them (the crew works on the road inside), the rear section on its tandem axle
// with the arrow board raised, and a truck-mounted style attenuator folded down off the back.
function mobileBarrier() {

	const parts = new Parts();
	const { fifth } = tractor( parts, 0, { colour: 0xe9e9e4, sleeper: false, drives: 2 } );
	const orange = ORANGE();
	const frame = FRAME();
	const white = WHITE();

	// Front section: gooseneck deck from over the fifth wheel back, the power unit and light mast.
	const f0 = fifth - 1.2;
	const f1 = fifth + 4.5;
	parts.box( orange, [ 2.55, 0.4, f1 - f0 ], [ 0, 1.15, ( f0 + f1 ) / 2 ] );
	parts.box( frame, [ 1.0, 0.2, 1.0 ], [ 0, 0.95, fifth ] );
	parts.box( mat( 0x5c6064, { roughness: 0.6, metalness: 0.3 } ), [ 2.2, 1.1, 2.0 ], [ 0, 1.55, fifth + 0.7 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.02, 0.5, 1.4 ], [ s * 1.11, 1.8, fifth + 0.7 ] );
	parts.cylinder( GALVANISED(), 0.07, 3.4, [ 0.8, 1.55, fifth + 3.4 ], 10 );
	parts.box( frame, [ 1.2, 0.08, 0.1 ], [ 0.8, 4.95, fifth + 3.4 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( mat( 0xfff6d8, { roughness: 0.3, emissive: 0x403a20 } ), [ 0.35, 0.22, 0.12 ], [ 0.8 + s * 0.45, 4.75, fifth + 3.4 ] );

	// The barrier walls, each a 300 mm steel box with reflective sheeting stripes on its outer face.
	const w0 = f1;
	const w1 = w0 + 42 * FT;
	for ( const s of [ - 1, 1 ] ) {

		parts.box( orange, [ 0.3, 1.2, w1 - w0 ], [ s * 1.125, 0.3, ( w0 + w1 ) / 2 ] );
		parts.box( frame, [ 0.32, 0.08, w1 - w0 ], [ s * 1.125, 1.5, ( w0 + w1 ) / 2 ] );
		for ( let z = w0 + 0.6; z < w1 - 0.5; z += 1.2 ) parts.box( white, [ 0.01, 0.15, 0.6 ], [ s * 1.28, 0.95, z + 0.3 ] );
		// Skid shoes along the bottom.
		parts.box( frame, [ 0.34, 0.06, w1 - w0 ], [ s * 1.125, 0.24, ( w0 + w1 ) / 2 ] );

	}

	// Rear section on its tandem axle, with the arrow board raised on its frame.
	const r1 = w1 + 4.0;
	parts.box( orange, [ 2.55, 0.5, r1 - w1 ], [ 0, 0.95, ( w1 + r1 ) / 2 ] );
	for ( const z of [ w1 + 1.6, w1 + 2.95 ] ) {

		parts.rod( frame, [ - 0.95, 0.5, z ], [ 0.95, 0.5, z ], 0.07, 8 );
		for ( const s of [ - 1, 1 ] ) for ( const x of [ 0.78, 1.1 ] ) roadWheel( parts, s * x, z, 0.5, 0.26, s );

	}

	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.08, 1.6, 0.08 ], [ s * 0.9, 1.45, r1 - 0.3 ] );
	parts.box( BLACK(), [ 2.4, 1.2, 0.12 ], [ 0, 2.6, r1 - 0.3 ] );
	face( parts, arrowFace(), [ 2.3, 1.1 ], [ 0, 3.2, r1 - 0.23 ], true );

	// The attenuator, folded down: its frame off the back and the cushion with chevrons on its end.
	const a1 = r1 + 3.6;
	parts.box( frame, [ 1.8, 0.2, 0.5 ], [ 0, 0.75, r1 + 0.25 ] );
	parts.box( mat( 0xf2c200, { roughness: 0.6 } ), [ 2.3, 0.95, a1 - r1 - 0.5 ], [ 0, 0.35, ( r1 + 0.5 + a1 ) / 2 ] );
	face( parts, chevrons(), [ 2.3, 0.95 ], [ 0, 0.825, a1 + 0.005 ], true );

	return centred( parts );

}

// Black-and-yellow chevrons for the back of the attenuator.
function chevrons() {

	return drawn( 'mbt chevrons', [ 512, 192 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#f5c400';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#141414';
		const pitch = 64;
		for ( const s of [ - 1, 1 ] ) {

			ctx.save();
			ctx.beginPath();
			ctx.rect( s < 0 ? 0 : w / 2, 0, w / 2, h );
			ctx.clip();
			for ( let i = - 4; i < 8; i ++ ) {

				const x0 = w / 2 + s * i * pitch;
				ctx.beginPath();
				ctx.moveTo( x0, h );
				ctx.lineTo( x0 + s * pitch / 2, h );
				ctx.lineTo( x0 + s * pitch / 2 + s * h * 0.8, 0 );
				ctx.lineTo( x0 + s * h * 0.8, 0 );
				ctx.closePath();
				ctx.fill();

			}

			ctx.restore();

		}

	} );

}

// An arrow board's face: amber lamps in a right arrow on black.
function arrowFace() {

	return drawn( 'mbt arrow board', [ 256, 128 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#111111';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#ffb31a';
		const lamp = ( x, y ) => {

			ctx.beginPath();
			ctx.arc( x, y, 6, 0, Math.PI * 2 );
			ctx.fill();

		};

		for ( let x = 30; x <= 200; x += 17 ) lamp( x, h / 2 );
		for ( let i = 1; i <= 4; i ++ ) {

			lamp( 200 - i * 14, h / 2 - i * 13 );
			lamp( 200 - i * 14, h / 2 + i * 13 );

		}

	}, { emissive: 0x332200 } );

}

// --- infrared asphalt heater -------------------------------------------------------------------

// A tandem-axle trailer with an 8 × 10 ft infrared heating hood lowered onto the road off its back
// on two lift beams and chains: four 100 lb propane cylinders racked at the front of the deck with
// the regulator manifold, the control cabinet, and the gas hoses back to the hood.
function infraredHeater() {

	const parts = new Parts();
	const frame = FRAME();
	const body = mat( 0xd8a21c, { roughness: 0.55, metalness: 0.2 } );
	const deckY = 0.72;

	// Frame, deck, tongue and coupler, jack stand.
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.1, 0.15, 5.6 ], [ s * 0.55, deckY - 0.17, - 0.4 ] );
	parts.box( frame, [ 2.1, 0.04, 5.0 ], [ 0, deckY - 0.04, - 0.4 ] );
	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ s * 0.55, deckY - 0.1, - 2.9 ], [ 0, deckY - 0.18, - 4.3 ], 0.05, 6 );
	parts.box( frame, [ 0.16, 0.12, 0.3 ], [ 0, deckY - 0.26, - 4.4 ] );
	parts.cylinder( frame, 0.04, deckY - 0.12, [ 0.25, 0.12, - 3.7 ], 8 );
	parts.box( frame, [ 0.2, 0.03, 0.2 ], [ 0.25, 0, - 3.7 ] );

	// Tandem wheels with fenders.
	for ( const z of [ 0.2, 1.0 ] ) for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * 1.18, z, 0.36, 0.22, s );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.3, 0.03, 1.7 ], [ s * 1.18, 0.82, 0.6 ] );

	// Four propane cylinders in their rack at the front, and the manifold over them.
	for ( const x of [ - 0.6, - 0.2, 0.2, 0.6 ] ) cylinderTank( parts, 0.18, 0.95, [ x, deckY, - 2.45 ] );

	for ( const y of [ deckY + 0.3, deckY + 0.8 ] ) parts.box( frame, [ 1.7, 0.05, 0.05 ], [ 0, y, - 2.22 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.05, 1.3, 0.05 ], [ s * 0.85, deckY, - 2.22 ] );
	parts.rod( STEEL(), [ - 0.7, deckY + 1.35, - 2.3 ], [ 0.7, deckY + 1.35, - 2.3 ], 0.025, 8 );

	// The control cabinet.
	parts.box( body, [ 1.6, 1.0, 0.8 ], [ 0, deckY, - 1.3 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.5 } ), [ 0.6, 0.4, 0.02 ], [ 0.3, deckY + 0.45, - 1.71 ] );

	// Lift posts at the back of the deck, two beams out over the hood, their rams and chains.
	const hz0 = 2.35;
	const hz1 = hz0 + 8 * FT;
	for ( const s of [ - 1, 1 ] ) {

		parts.box( body, [ 0.14, 1.5, 0.14 ], [ s * 0.85, deckY, 1.9 ] );
		parts.box( body, [ 0.14, 0.18, hz1 - 1.8 ], [ s * 0.85, deckY + 1.4, ( 1.8 + hz1 ) / 2 ] );
		parts.rod( frame, [ s * 0.85, deckY + 0.3, 1.9 ], [ s * 0.85, deckY + 1.4, 2.9 ], 0.05, 8 );
		for ( const z of [ hz0 + 0.15, hz1 - 0.15 ] ) parts.rod( GALVANISED(), [ s * 0.85, deckY + 1.4, z ], [ s * 1.3, 0.33, z ], 0.012, 5 );

	}

	// The hood: 10 ft across and 8 ft along, its insulated box over the emitters, a skirt round
	// it, the burner manifold along its top and the hoses to it.
	const hood = mat( 0xb9bcbf, { roughness: 0.45, metalness: 0.5 } );
	parts.box( mat( 0x55595c, { roughness: 0.6, metalness: 0.4 } ), [ 10 * FT, 0.06, 8 * FT ], [ 0, 0.02, ( hz0 + hz1 ) / 2 ] );
	parts.box( hood, [ 10 * FT - 0.1, 0.25, 8 * FT - 0.1 ], [ 0, 0.08, ( hz0 + hz1 ) / 2 ] );
	parts.box( mat( 0x3a0e06, { roughness: 0.6, emissive: 0x401006 } ), [ 10 * FT + 0.02, 0.02, 8 * FT + 0.02 ], [ 0, 0.005, ( hz0 + hz1 ) / 2 ] );
	for ( const x of [ - 1.0, 0, 1.0 ] ) parts.rod( STEEL(), [ x, 0.36, hz0 + 0.2 ], [ x, 0.36, hz1 - 0.2 ], 0.03, 8 );
	parts.rod( STEEL(), [ - 1.0, 0.36, hz0 + 0.2 ], [ 1.0, 0.36, hz0 + 0.2 ], 0.03, 8 );
	parts.path( HOSE(), [ [ 0.7, deckY + 1.35, - 2.3 ], [ 0.95, deckY + 1.0, - 2.25 ], [ 0.95, deckY + 0.03, - 1.85 ], [ 0.95, deckY + 0.03, 1.75 ], [ 0.6, 0.75, hz0 - 0.1 ], [ 0, 0.38, hz0 + 0.2 ] ], 0.025, 6 );

	return parts.build();

}

// --- thermoplastic handliner -------------------------------------------------------------------

// A walk-behind thermoplastic striper: the insulated kettle on its frame over the burner, the
// 20 lb propane cylinder behind it, the screed die on the left laying a 6 in stripe behind the
// machine with the bead dispenser just after it, three wheels and the handlebars, and two bags of
// thermoplastic blocks beside it.
function handliner() {

	const parts = new Parts();
	const frame = FRAME();
	const body = YELLOW();

	parts.box( frame, [ 0.7, 0.05, 1.15 ], [ 0, 0.28, - 0.05 ] );
	for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * 0.42, 0.38, 0.2, 0.08, s );
	parts.rod( frame, [ - 0.42, 0.2, 0.38 ], [ 0.42, 0.2, 0.38 ], 0.02, 8 );
	parts.box( frame, [ 0.05, 0.16, 0.05 ], [ 0, 0.14, - 0.58 ] );
	roadWheel( parts, 0, - 0.58, 0.1, 0.06, 1 );

	// Burner ring, kettle and lid with the agitator crank.
	parts.cylinder( BLACK(), 0.27, 0.05, [ 0, 0.33, - 0.08 ], 20 );
	parts.cylinder( body, 0.3, 0.5, [ 0, 0.38, - 0.08 ], 24 );
	parts.cylinder( FRAME(), 0.31, 0.04, [ 0, 0.88, - 0.08 ], 24 );
	parts.cylinder( STEEL(), 0.025, 0.12, [ 0, 0.92, - 0.08 ], 8 );
	parts.rod( STEEL(), [ 0, 1.04, - 0.08 ], [ 0.18, 1.04, - 0.08 ], 0.012, 6 );
	parts.rod( BLACK(), [ 0.18, 1.04, - 0.08 ], [ 0.18, 1.12, - 0.08 ], 0.018, 6 );

	// Propane cylinder behind the kettle, its hose to the burner.
	cylinderTank( parts, 0.155, 0.35, [ 0.18, 0.3, 0.42 ] );
	parts.path( HOSE(), [ [ 0.18, 0.75, 0.42 ], [ 0.35, 0.7, 0.3 ], [ 0.3, 0.36, 0.1 ] ], 0.01, 5 );

	// The screed die at the front left with its chute from the kettle, and the bead dispenser.
	const dx = - 0.3;
	parts.box( STEEL(), [ 0.2, 0.12, 0.26 ], [ dx, 0.01, - 0.45 ] );
	parts.rod( STEEL(), [ - 0.2, 0.45, - 0.3 ], [ dx, 0.13, - 0.45 ], 0.03, 8 );
	parts.box( body, [ 0.14, 0.2, 0.14 ], [ dx, 0.4, - 0.22 ] );
	parts.rod( STEEL(), [ dx, 0.4, - 0.22 ], [ dx, 0.06, - 0.22 ], 0.012, 6 );

	// The handlebars.
	for ( const s of [ - 1, 1 ] ) parts.path( frame, [ [ s * 0.3, 0.31, 0.5 ], [ s * 0.3, 0.6, 0.65 ], [ s * 0.3, 1.0, 0.95 ] ], 0.016, 6 );
	parts.rod( BLACK(), [ - 0.33, 1.0, 0.95 ], [ 0.33, 1.0, 0.95 ], 0.02, 8 );

	// The stripe it has laid behind it.
	parts.box( WHITE(), [ 6 * IN, 0.004, 3.2 ], [ dx, 0, 1.2 ] );

	// Two bags of thermoplastic blocks.
	const bag = mat( 0xd9d3c0, { roughness: 0.9 } );
	parts.box( bag, [ 0.36, 0.14, 0.55 ], [ 0.95, 0, - 0.2 ] );
	parts.block( bag, [ 0.36, 0.14, 0.55 ], [ 0.97, 0.21, - 0.15 ], [ 0, 0.3, 0 ] );

	return parts.build();

}

// --- crosswalk with rapid flashing beacons ------------------------------------------------------

// A mid-block crossing of a 24 ft road: continental crosswalk bars, and a post at each curb with
// the pedestrian crossing sign and its down-arrow plaque facing both ways, the beacon bar between
// them, the push button and its sign facing the crosswalk, and the solar panel on top.
function rrfbCrosswalk() {

	const parts = new Parts();
	const white = WHITE();
	const road = 24 * FT;

	for ( let i = 0; i < 6; i ++ ) parts.box( white, [ 24 * IN, 0.004, 10 * FT ], [ ( i - 2.5 ) * 48 * IN, 0, 0 ] );

	for ( const s of [ - 1, 1 ] ) {

		const x = s * ( road / 2 + 0.6 );
		parts.cylinder( mat( 0xa8a49c, { roughness: 0.95 } ), 0.25, 0.1, [ x, 0, 0 ], 16 );
		parts.cylinder( GALVANISED(), 0.036, 3.7, [ x, 0.1, 0 ], 10 );
		for ( const back of [ false, true ] ) {

			const z = back ? 0.045 : - 0.045;
			face( parts, pedestrianSign(), [ 0.76, 0.76 ], [ x, 3.1, z ], back );
			face( parts, arrowPlaque(), [ 0.61, 0.3 ], [ x, 2.3, z ], back );

		}

		// The beacon bar: two rectangular amber lamps each way.
		parts.box( BLACK(), [ 0.75, 0.16, 0.08 ], [ x, 2.52, 0 ] );
		for ( const lx of [ - 0.2, 0.2 ] ) for ( const lz of [ - 0.041, 0.041 ] ) parts.box( BEACON(), [ 0.18, 0.07, 0.004 ], [ x + lx, 2.565, lz ] );

		// Push button and its sign, facing the crosswalk.
		parts.box( mat( 0xd8b400, { roughness: 0.5 } ), [ 0.06, 0.16, 0.1 ], [ x - s * 0.06, 1.0, 0 ] );
		parts.cylinder( BLACK(), 0.025, 0.01, [ x - s * 0.09, 1.07, 0 ], 10 );
		parts.add( buttonSign(), new PlaneGeometry( 0.23, 0.3 ), _m.makeRotationY( - s * Math.PI / 2 ).setPosition( x - s * 0.045, 1.3, 0 ) );

		// Solar panel on top.
		parts.box( FRAME(), [ 0.12, 0.08, 0.12 ], [ x, 3.8, 0 ] );
		parts.block( mat( 0x1d2a44, { roughness: 0.3, metalness: 0.4 } ), [ 0.5, 0.03, 0.4 ], [ x, 3.95, 0 ], [ 0.6, 0, 0 ] );

	}

	return parts.build();

}

function pedestrianSign() {

	return drawn( 'rrfb pedestrian sign', [ 256, 256 ], ( ctx, w, h ) => {

		const diamond = inset => {

			ctx.beginPath();
			ctx.moveTo( w / 2, inset );
			ctx.lineTo( w - inset, h / 2 );
			ctx.lineTo( w / 2, h - inset );
			ctx.lineTo( inset, h / 2 );
			ctx.closePath();

		};

		ctx.fillStyle = '#111111';
		diamond( 0 );
		ctx.fill();
		ctx.fillStyle = '#c4e60a';
		diamond( 10 );
		ctx.fill();
		ctx.strokeStyle = '#111111';
		ctx.fillStyle = '#111111';
		ctx.lineCap = 'round';
		ctx.lineWidth = 13;
		ctx.beginPath();
		ctx.arc( w * 0.52, h * 0.3, 13, 0, Math.PI * 2 );
		ctx.fill();
		const line = pts => {

			ctx.beginPath();
			ctx.moveTo( pts[ 0 ][ 0 ] * w, pts[ 0 ][ 1 ] * h );
			for ( const [ px, py ] of pts.slice( 1 ) ) ctx.lineTo( px * w, py * h );
			ctx.stroke();

		};

		line( [ [ 0.5, 0.38 ], [ 0.48, 0.58 ] ] );
		line( [ [ 0.48, 0.58 ], [ 0.42, 0.68 ], [ 0.38, 0.78 ] ] );
		line( [ [ 0.48, 0.58 ], [ 0.56, 0.68 ], [ 0.6, 0.78 ] ] );
		line( [ [ 0.5, 0.42 ], [ 0.42, 0.5 ], [ 0.38, 0.56 ] ] );
		line( [ [ 0.5, 0.42 ], [ 0.58, 0.5 ], [ 0.63, 0.53 ] ] );

	} );

}

function arrowPlaque() {

	return drawn( 'rrfb arrow plaque', [ 256, 128 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#111111';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#c4e60a';
		ctx.fillRect( 6, 6, w - 12, h - 12 );
		ctx.strokeStyle = '#111111';
		ctx.fillStyle = '#111111';
		ctx.lineWidth = 12;
		// A straight arrow down and to the left: shaft, then a head along the same line.
		const [ tx, ty ] = [ w * 0.36, h * 0.86 ];
		const [ dx, dy ] = [ - 0.63, 0.776 ];
		const [ bx, by ] = [ tx - dx * 30, ty - dy * 30 ];
		ctx.beginPath();
		ctx.moveTo( w * 0.62, h * 0.22 );
		ctx.lineTo( bx, by );
		ctx.stroke();
		ctx.beginPath();
		ctx.moveTo( tx, ty );
		ctx.lineTo( bx + dy * 16, by - dx * 16 );
		ctx.lineTo( bx - dy * 16, by + dx * 16 );
		ctx.closePath();
		ctx.fill();

	} );

}

function buttonSign() {

	return drawn( 'rrfb button sign', [ 96, 128 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#ffffff';
		ctx.fillRect( 0, 0, w, h );
		ctx.strokeStyle = '#111111';
		ctx.lineWidth = 4;
		ctx.strokeRect( 3, 3, w - 6, h - 6 );
		ctx.fillStyle = '#111111';
		ctx.textAlign = 'center';
		ctx.font = 'bold 15px sans-serif';
		ctx.fillText( 'PUSH', w / 2, 30 );
		ctx.fillText( 'BUTTON', w / 2, 50 );
		ctx.font = 'bold 11px sans-serif';
		ctx.fillText( 'TO TURN ON', w / 2, 72 );
		ctx.fillText( 'WARNING', w / 2, 88 );
		ctx.fillText( 'LIGHTS', w / 2, 104 );

	} );

}

// --- bike-share docking station ----------------------------------------------------------------

// A bike-share station on its base plates: the kiosk with its screen, map panel and solar panel at
// the left end, eight docking points, and six bikes in them (step-through frames, front baskets),
// their front wheels in the docks and their back wheels towards the front of the item.
function bikeShare() {

	const parts = new Parts();
	const base = mat( 0x3f4245, { roughness: 0.8, metalness: 0.2 } );
	const grey = mat( 0x6e7378, { roughness: 0.5, metalness: 0.3 } );

	parts.box( base, [ 9.0, 0.04, 0.7 ], [ 0, 0, 0 ] );

	// Kiosk.
	const kx = - 3.95;
	parts.box( grey, [ 0.55, 1.9, 0.35 ], [ kx, 0.04, 0 ] );
	parts.box( GLASS(), [ 0.36, 0.28, 0.01 ], [ kx, 1.35, - 0.18 ] );
	parts.box( mat( 0xdfe6ea, { roughness: 0.4 } ), [ 0.4, 0.5, 0.01 ], [ kx, 0.6, - 0.18 ] );
	parts.box( BLACK(), [ 0.12, 0.08, 0.02 ], [ kx, 1.15, - 0.18 ] );
	parts.box( grey, [ 0.08, 0.3, 0.08 ], [ kx, 1.94, 0 ] );
	parts.block( mat( 0x1d2a44, { roughness: 0.3, metalness: 0.4 } ), [ 0.8, 0.03, 0.6 ], [ kx, 2.3, 0 ], [ 0.5, 0, 0 ] );

	// Docks and bikes.
	for ( let i = 0; i < 8; i ++ ) {

		const x = - 3.0 + i * 0.85;
		parts.box( grey, [ 0.14, 0.85, 0.22 ], [ x, 0.04, 0.12 ] );
		parts.box( BLACK(), [ 0.1, 0.12, 0.16 ], [ x, 0.6, - 0.05 ] );
		parts.box( mat( 0x2fa84f, { roughness: 0.3, emissive: 0x0a2a10 } ), [ 0.04, 0.04, 0.01 ], [ x, 0.8, 0.005 ] );
		if ( i !== 2 && i !== 6 ) bike( parts, x );

	}

	return parts.build();

}

// A city bike in a dock at x, its front wheel by the dock and pointing +Z.
function bike( parts, x ) {

	const frame = mat( 0x3b6f8f, { roughness: 0.45, metalness: 0.3 } );
	const r = 0.33;
	const fz = - 0.45;
	const rz = - 1.5;
	for ( const z of [ fz, rz ] ) {

		parts.add( RUBBER(), new TorusGeometry( r - 0.02, 0.022, 6, 28 ), _m.makeRotationY( Math.PI / 2 ).setPosition( x, r, z ) );
		parts.rod( STEEL(), [ x - 0.05, r, z ], [ x + 0.05, r, z ], 0.03, 8 );
		for ( let k = 0; k < 6; k ++ ) {

			const a = k * Math.PI / 3;
			parts.rod( STEEL(), [ x, r, z ], [ x, r + Math.sin( a ) * ( r - 0.03 ), z + Math.cos( a ) * ( r - 0.03 ) ], 0.003, 3 );

		}

		// Mudguard over the wheel.
		parts.add( frame, new TorusGeometry( r + 0.02, 0.03, 4, 16, Math.PI * 0.9 ), _m.makeRotationY( Math.PI / 2 ).multiply( new Matrix4().makeRotationZ( Math.PI * 0.05 ) ).setPosition( x, r, z ) );

	}

	// Step-through frame: head tube, the swept down tube to the bottom bracket, seat tube, stays.
	const head = [ x, 0.92, fz - 0.15 ];
	const bb = [ x, 0.3, - 1.05 ];
	const seat = [ x, 0.88, - 1.2 ];
	parts.path( frame, [ head, [ x, 0.55, - 0.75 ], bb ], 0.025, 8 );
	parts.rod( frame, bb, seat, 0.022, 8 );
	parts.rod( frame, bb, [ x, r, rz ], 0.016, 6 );
	parts.rod( frame, seat, [ x, r, rz ], 0.014, 6 );
	parts.rod( frame, head, [ x, r, fz ], 0.018, 6 );
	parts.rod( frame, head, [ x, 1.05, fz - 0.2 ], 0.018, 6 );
	parts.rod( BLACK(), [ x - 0.3, 1.05, fz - 0.24 ], [ x + 0.3, 1.05, fz - 0.24 ], 0.014, 6 );
	parts.box( BLACK(), [ 0.15, 0.06, 0.26 ], [ x, seat[ 1 ] + 0.1, seat[ 2 ] - 0.02 ] );
	parts.rod( STEEL(), seat, [ x, seat[ 1 ] + 0.1, seat[ 2 ] ], 0.012, 6 );
	// Chain guard and the front basket.
	parts.box( frame, [ 0.02, 0.12, 0.5 ], [ x + 0.07, 0.26, - 1.25 ] );
	parts.box( mat( 0x2a2c2e, { roughness: 0.6 } ), [ 0.36, 0.22, 0.28 ], [ x, 0.78, fz + 0.02 ] );

}

// --- rail spike driver -------------------------------------------------------------------------

// A self-propelled rail-bound spike driver on 39 ft of track: its frame on four flanged wheels,
// the engine at the back, the operator's seat and controls under a canopy, two spike guns on a
// carriage over the field side of each rail at the front, and spike bins either side of the seat.
function spikeDriver() {

	const parts = new Parts();
	trackParts( parts, 39 * FT, 24 );
	const body = YELLOW();
	const frame = FRAME();
	const wheelR = 0.2;
	const axleY = RAIL_TOP + wheelR;

	for ( const z of [ - 0.9, 0.9 ] ) {

		parts.rod( frame, [ - RAIL_X, axleY, z ], [ RAIL_X, axleY, z ], 0.04, 8 );
		for ( const s of [ - 1, 1 ] ) {

			// The tread on the rail head, the flange on its gauge side.
			parts.rod( mat( 0x45484b, { roughness: 0.5, metalness: 0.6 } ), [ s * ( RAIL_X - 0.04 ), axleY, z ], [ s * ( RAIL_X + 0.06 ), axleY, z ], wheelR, 20 );
			parts.rod( mat( 0x45484b, { roughness: 0.5, metalness: 0.6 } ), [ s * ( RAIL_X - 0.06 ), axleY, z ], [ s * ( RAIL_X - 0.04 ), axleY, z ], wheelR + 0.025, 20 );

		}

	}

	// Frame and deck.
	const deck = RAIL_TOP + 0.5;
	for ( const s of [ - 1, 1 ] ) parts.box( body, [ 0.12, 0.25, 3.0 ], [ s * 1.0, deck - 0.25, 0 ] );
	for ( const z of [ - 1.45, 1.45 ] ) parts.box( body, [ 2.12, 0.25, 0.12 ], [ 0, deck - 0.25, z ] );
	parts.box( frame, [ 2.1, 0.04, 2.9 ], [ 0, deck, 0 ] );

	// Engine and hood at the back.
	parts.box( body, [ 1.7, 0.8, 0.95 ], [ 0, deck + 0.04, 0.95 ] );
	parts.box( BLACK(), [ 1.2, 0.02, 0.4 ], [ 0, deck + 0.84, 0.95 ] );
	parts.cylinder( BLACK(), 0.04, 0.4, [ 0.6, deck + 0.84, 1.2 ], 8 );

	// Seat and controls, and the canopy on four posts.
	parts.box( BLACK(), [ 0.5, 0.45, 0.45 ], [ 0, deck + 0.04, 0.05 ] );
	parts.box( BLACK(), [ 0.5, 0.5, 0.1 ], [ 0, deck + 0.49, 0.25 ] );
	parts.box( frame, [ 0.6, 0.85, 0.25 ], [ 0, deck + 0.04, - 0.6 ] );
	for ( const sx of [ - 1, 1 ] ) for ( const z of [ - 0.75, 0.45 ] ) parts.box( frame, [ 0.06, 2.0, 0.06 ], [ sx * 0.95, deck, z ] );
	parts.box( body, [ 2.1, 0.08, 1.45 ], [ 0, deck + 2.0, - 0.15 ] );
	parts.cylinder( BEACON(), 0.07, 0.12, [ 0.6, deck + 2.08, - 0.15 ], 12 );

	// Spike bins either side of the seat.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( mat( 0x55585a, { roughness: 0.7, metalness: 0.3 } ), [ 0.45, 0.35, 0.5 ], [ s * 0.68, deck + 0.04, - 0.1 ] );
		parts.box( mat( 0x3a3532, { roughness: 0.8, metalness: 0.3 } ), [ 0.4, 0.02, 0.45 ], [ s * 0.68, deck + 0.36, - 0.1 ] );

	}

	// The spike gun carriage at the front: a beam across on two posts, and a gun hanging over the
	// field side of each rail with its hoses.
	const gz = - 1.75;
	for ( const s of [ - 1, 1 ] ) parts.box( body, [ 0.1, 1.2, 0.1 ], [ s * 1.0, deck - 0.2, - 1.45 ] );
	parts.box( body, [ 2.1, 0.15, 0.45 ], [ 0, deck + 1.0, gz + 0.1 ] );
	for ( const s of [ - 1, 1 ] ) {

		const gx = s * ( RAIL_X + 0.13 );
		parts.box( frame, [ 0.18, 0.2, 0.2 ], [ gx, deck + 0.8, gz ] );
		parts.rod( mat( 0x2f4f7a, { roughness: 0.5, metalness: 0.3 } ), [ gx, deck + 0.8, gz ], [ gx, RAIL_TOP + 0.25, gz ], 0.07, 12 );
		parts.rod( STEEL(), [ gx, RAIL_TOP + 0.25, gz ], [ gx, RAIL_TOP + 0.03, gz ], 0.03, 8 );
		parts.path( HOSE(), [ [ gx + s * 0.05, deck + 1.0, gz + 0.2 ], [ gx + s * 0.12, deck + 0.7, gz + 0.1 ], [ gx + s * 0.1, deck + 0.5, gz ] ], 0.015, 5 );

	}

	return parts.build();

}

// --- ductile iron fittings and valves ----------------------------------------------------------

// Four pallets of 12 in mechanical joint fittings and valves: two tees, two 90° bends, two 45°
// bends (coated black), and two resilient wedge gate valves standing up (blue epoxy) with boxes of
// accessory kits (glands, gaskets, bolts).
function fittingsPallets() {

	const parts = new Parts();
	const iron = mat( 0x333537, { roughness: 0.55, metalness: 0.25 } );
	const blue = mat( 0x1f4f9a, { roughness: 0.45, metalness: 0.2 } );
	const pipeR = 0.168;
	const bellR = 0.235;
	const top = 0.14;
	const y = top + bellR;

	for ( const [ px, pz ] of [ [ - 0.7, - 0.6 ], [ 0.7, - 0.6 ], [ - 0.7, 0.6 ], [ 0.7, 0.6 ] ] ) pallet( parts, px, pz );

	// A run from a to b with an MJ bell at each end (`bells` picks which).
	const run = ( a, b, bells = [ true, true ] ) => {

		const va = new Vector3( ...a );
		const vb = new Vector3( ...b );
		const dir = vb.clone().sub( va ).normalize();
		parts.rod( iron, a, b, pipeR, 20 );
		bells.forEach( ( on, i ) => {

			if ( ! on ) return;
			const p = i ? vb : va;
			const q = p.clone().addScaledVector( dir, i ? - 0.12 : 0.12 );
			parts.rod( iron, p.toArray(), q.toArray(), bellR, 20 );

		} );

	};

	// Two tees, lying with their branches up, on the front left pallet.
	for ( const dz of [ - 0.24, 0.24 ] ) {

		run( [ - 1.13, y, - 0.6 + dz ], [ - 0.27, y, - 0.6 + dz ] );
		run( [ - 0.7, y, - 0.6 + dz ], [ - 0.7, y + 0.43, - 0.6 + dz ], [ false, true ] );

	}

	// Two 90° bends lying flat on the front right pallet, nested.
	for ( const [ cx, cz, sx, sz ] of [ [ 0.32, - 1.0, 1, 1 ], [ 1.08, - 0.2, - 1, - 1 ] ] ) {

		run( [ cx, y, cz ], [ cx + sx * 0.45, y, cz ], [ false, true ] );
		run( [ cx, y, cz ], [ cx, y, cz + sz * 0.45 ], [ false, true ] );
		parts.sphere( iron, pipeR, [ cx, y, cz ], [ 16, 10 ] );

	}

	// Two 45° bends on the back left pallet.
	for ( const [ cx, cz, s ] of [ [ - 1.0, 0.35, 1 ], [ - 0.4, 0.85, - 1 ] ] ) {

		run( [ cx, y, cz ], [ cx + s * 0.4, y, cz ], [ false, true ] );
		const d = [ s * 0.4 * Math.cos( Math.PI * 3 / 4 ), 0, 0.4 * Math.sin( Math.PI * 3 / 4 ) * ( s > 0 ? 1 : - 1 ) ];
		run( [ cx, y, cz ], [ cx + d[ 0 ], y, cz + d[ 2 ] ], [ false, true ] );
		parts.sphere( iron, pipeR, [ cx, y, cz ], [ 16, 10 ] );

	}

	// Two gate valves standing up on the back right pallet, and the accessory kit boxes.
	for ( const vx of [ 0.42, 0.98 ] ) {

		const vz = 0.45;
		const cy = top + bellR;
		run( [ vx, cy, vz - 0.27 ], [ vx, cy, vz + 0.27 ] );
		// The valve's body, epoxy coated blue, its bonnet and the operating nut.
		parts.rod( blue, [ vx, cy, vz - 0.15 ], [ vx, cy, vz + 0.15 ], 0.25, 20 );
		parts.box( blue, [ 0.28, 0.62, 0.36 ], [ vx, cy, vz ] );
		parts.box( blue, [ 0.34, 0.05, 0.42 ], [ vx, cy + 0.62, vz ] );
		parts.cylinder( blue, 0.05, 0.12, [ vx, cy + 0.67, vz ], 10 );
		parts.box( iron, [ 0.05, 0.05, 0.05 ], [ vx, cy + 0.79, vz ] );

	}

	const kit = mat( 0xb58f5c, { roughness: 0.95 } );
	for ( const [ kx, ky ] of [ [ 0.5, top ], [ 0.9, top ], [ 0.7, top + 0.22 ] ] ) parts.box( kit, [ 0.36, 0.22, 0.3 ], [ kx, ky, 0.95 ] );

	return parts.build();

}

// A 48 × 40 in wooden pallet centred on (x, z), its long side along x.
function pallet( parts, x, z ) {

	const wood = mat( 0xa08158, { roughness: 0.95 } );
	for ( const dz of [ - 0.45, 0, 0.45 ] ) parts.box( wood, [ 1.22, 0.09, 0.1 ], [ x, 0, z + dz ] );
	for ( let i = 0; i < 7; i ++ ) parts.box( wood, [ 0.09, 0.02, 1.02 ], [ x - 0.55 + i * 0.1833, 0.09, z ] );
	for ( let i = 0; i < 7; i ++ ) parts.box( wood, [ 0.12, 0.03, 1.02 ], [ x - 0.55 + i * 0.1833, 0.11, z ] );

}

// --- road widener ------------------------------------------------------------------------------

// A road widener working the right-hand shoulder: the receiving hopper at the front (trucks back
// up to its push roller), the chassis on four big tyres, the slat conveyor up out of the hopper
// to the side conveyor that swings out 8 ft to the right, the strike-off at its end, the operator's
// station under a canopy on the right, the engine at the back, and the windrow of shoulder stone
// it has placed behind it.
function roadWidener() {

	const parts = new Parts();
	const body = YELLOW();
	const frame = FRAME();

	// Chassis and tyres.
	parts.box( body, [ 2.3, 0.7, 5.8 ], [ 0, 0.55, - 0.2 ] );
	for ( const z of [ - 1.8, 1.7 ] ) {

		parts.rod( frame, [ - 1.0, 0.65, z ], [ 1.0, 0.65, z ], 0.1, 10 );
		for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * 1.2, z, 0.65, 0.5, s );

	}

	// Hopper and push roller at the front.
	const h0 = - 4.1;
	const h1 = - 2.9;
	parts.box( frame, [ 2.7, 0.08, h1 - h0 ], [ 0, 0.55, ( h0 + h1 ) / 2 ] );
	for ( const s of [ - 1, 1 ] ) parts.block( body, [ 0.06, 0.9, h1 - h0 ], [ s * 1.25, 1.05, ( h0 + h1 ) / 2 ], [ 0, 0, - s * 0.35 ] );
	parts.box( body, [ 2.8, 1.0, 0.08 ], [ 0, 0.55, h1 ] );
	parts.rod( frame, [ - 0.9, 0.45, h0 - 0.12 ], [ 0.9, 0.45, h0 - 0.12 ], 0.17, 16 );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.08, 0.12, 0.6 ], [ s * 0.95, 0.4, h0 + 0.2 ] );

	// Slat conveyor up from the hopper floor, then the side conveyor out to the right.
	const stone = mat( 0x8f8a80, { roughness: 1 } );
	parts.block( frame, [ 1.0, 0.1, 3.0 ], [ 0, 1.0, - 1.9 ], [ - 0.18, 0, 0 ] );
	parts.box( stone, [ 1.6, 0.2, 0.9 ], [ 0, 0.63, - 3.5 ] );
	const sz = - 0.3;
	parts.box( body, [ 1.0, 0.5, 1.0 ], [ 0.4, 1.25, sz ] );
	conveyorRun( parts, [ 0.9, 1.5, sz ], [ 3.75, 1.0, sz ], 0.75, frame );
	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ 1.05, 1.8, sz + s * 0.35 ], [ 3.0, 1.35, sz + s * 0.45 ], 0.04, 6 );

	// Strike-off under the end of the side conveyor, and the windrow behind it.
	parts.box( frame, [ 0.12, 0.45, 1.6 ], [ 4.05, 0.05, sz + 0.2 ] );
	parts.box( frame, [ 0.12, 0.8, 0.12 ], [ 3.9, 0.3, sz + 0.9 ] );
	parts.add( stone, windrow( 1.4, 0.18, 5.0 ), _m.makeTranslation( 3.45, 0, sz + 1.1 + 2.5 ) );

	// Operator's station on the right with the canopy, and the engine at the back.
	parts.box( frame, [ 1.0, 0.05, 1.3 ], [ 0.65, 1.25, 0.9 ] );
	parts.box( BLACK(), [ 0.5, 0.45, 0.45 ], [ 0.75, 1.3, 1.05 ] );
	parts.box( BLACK(), [ 0.5, 0.5, 0.1 ], [ 0.75, 1.75, 1.25 ] );
	parts.box( frame, [ 0.6, 0.9, 0.25 ], [ 0.75, 1.3, 0.35 ] );
	for ( const x of [ 0.2, 1.1 ] ) for ( const z of [ 0.3, 1.5 ] ) parts.box( frame, [ 0.06, 2.0, 0.06 ], [ x, 1.3, z ] );
	parts.box( body, [ 1.15, 0.08, 1.4 ], [ 0.65, 3.3, 0.9 ] );
	parts.cylinder( BEACON(), 0.07, 0.12, [ 0.9, 3.38, 0.9 ], 12 );
	parts.box( body, [ 2.2, 1.0, 1.6 ], [ 0, 1.25, 2.0 ] );
	parts.box( BLACK(), [ 1.6, 0.02, 0.6 ], [ 0, 2.25, 2.1 ] );
	parts.cylinder( BLACK(), 0.06, 0.6, [ - 0.7, 2.25, 2.3 ], 10 );
	parts.box( BLACK(), [ 1.3, 0.6, 0.02 ], [ 0, 1.4, 2.81 ] );

	return parts.build();

}

// A belt conveyor from tail to head (its belt's centre line) with side skirts.
function conveyorRun( parts, tail, head, width, frame ) {

	const a = new Vector3( ...tail );
	const b = new Vector3( ...head );
	parts.add( mat( 0x1b1c1d, { roughness: 0.9 } ), memberGeometry( [ width, 0.05 ], a, b ) );
	for ( const s of [ - 1, 1 ] ) {

		const off = new Vector3( 0, 0.08, s * ( width / 2 + 0.04 ) );
		parts.add( frame, memberGeometry( [ 0.06, 0.25 ], a.clone().add( off ), b.clone().add( off ) ) );

	}

	for ( const p of [ a, b ] ) parts.rod( STEEL(), [ p.x, p.y - 0.12, p.z - width / 2 ], [ p.x, p.y - 0.12, p.z + width / 2 ], 0.12, 12 );

}

// A windrow of stone `width` across and `height` high, `length` long along z, centred on z = 0.
function windrow( width, height, length ) {

	const geometry = new CylinderGeometry( 1, 1, length, 16, 1, false, - Math.PI / 2, Math.PI );
	geometry.rotateX( - Math.PI / 2 );
	geometry.scale( width / 2, height, 1 );
	return geometry;

}
