import { CylinderGeometry, Matrix4, PlaneGeometry } from 'three';
import { BLACK, drawn, FT, GALVANISED, IN, mat, Parts, RUBBER, STEEL } from './parts.js';
import { conveyor, tracks } from './heavy-civil.js';
import { truck } from './road-plant.js';
import { RAIL_TOP, RAIL_X, trackParts } from './site-extras.js';

// Baked: these items are served from public/library as .glb files baked from this code and touched
// up in Blender (npm run touchup -- <id>; the library.json entry's `baked` field points back here).
// After changing one of them here, run that again so the library copy matches.
//
// More pieces the library was missing, built in code at real sizes (no brands): an aluminothermic
// rail weld being made on a length of track; a diamond wire saw cutting a concrete pier and a wall
// saw on its track cutting a door opening; a hydrodemolition robot with its pump container; a
// masonry saw on its stand; a spray-injection pothole patcher truck; a pugmill mixing plant for
// soil-cement; a striped steam vent stack over a street manhole; and post-tensioning at a slab
// edge with the stressing jack and pump. Like the other built-in pieces each stands on y = 0 with
// its front facing -Z (+X is its right).

const _m = new Matrix4();

export const THERMITE_WIRESAW_PUGMILL_ITEMS = [
	{ id: 'rail-thermite-weld', name: 'Rail weld in progress, aluminothermic (crucible over the moulds, preheat burner, gas cylinders on a cart, 20 ft of track)', category: 'Rail',
		keywords: 'thermite weld thermit welding aluminothermic weld rail welding field weld crucible mould mold preheat burner cwr continuous welded rail rail joint track maintenance oxy propane cylinders',
		build: thermiteWeld },
	{ id: 'wire-saw-pier-cut', name: 'Diamond wire saw cutting a concrete pier (1.2 m square, drive unit on its rail, guide pulleys, power pack)', category: 'Concrete & batching',
		keywords: 'wire saw diamond wire saw wire sawing concrete cutting demolition pier column cut bridge demolition sawing flywheel drive wheel guide pulley hydraulic power pack controlled demolition',
		build: wireSaw },
	{ id: 'wall-saw-opening', name: 'Wall saw on its track cutting a door opening (1 m blade, 3.6 m × 3 m wall, 300 mm thick, power pack)', category: 'Concrete & batching',
		keywords: 'wall saw track saw concrete wall sawing door opening cut opening penetration diamond blade track mounted saw concrete cutting sawing contractor high frequency power pack',
		build: wallSaw },
	{ id: 'hydrodemolition-robot', name: 'Hydrodemolition robot on a deck (tracked, 2.4 m traverse beam) with its high-pressure pump container (20 ft)', category: 'Heavy equipment',
		keywords: 'hydrodemolition hydro demolition water jetting robot concrete removal bridge deck repair high pressure water uhp pump unit lance concrete repair rebar exposed scarifying',
		build: hydrodemolition },
	{ id: 'masonry-saw-14in', name: 'Masonry saw, 14 in on its stand (water tray, rolling cart, cutting a block)', category: 'Concrete & batching',
		keywords: 'masonry saw brick saw block saw tile saw paver saw wet saw stone saw cutting blocks bricks pavers bricklayer mason diamond blade stand cart water tray',
		build: masonrySaw },
	{ id: 'pothole-patcher-truck', name: 'Pothole patcher truck, spray-injection (aggregate hopper, emulsion tank, rear boom, single axle, 27 ft)', category: 'Vehicles',
		keywords: 'pothole patcher spray injection patcher pothole repair truck road repair patching truck asphalt emulsion aggregate hopper patch truck municipal road maintenance velocity patcher',
		build: potholePatcher },
	{ id: 'pugmill-soil-cement', name: 'Pugmill plant, continuous mixing for soil-cement and CTB (feed bin, cement silo and screw, twin-shaft mixer, loadout conveyor)', category: 'Concrete & batching',
		keywords: 'pugmill pug mill continuous mixer soil cement cement treated base ctb roller compacted concrete rcc stabilised base twin shaft mixer feed bin cement silo screw conveyor water tank mixing plant',
		build: pugmill },
	{ id: 'steam-vent-stack', name: 'Steam vent stack over a street manhole, orange and white striped (8 ft / 2.45 m, 20 in)', category: 'Utilities',
		keywords: 'steam stack steam vent chimney steam pipe manhole steam district steam orange white striped stack street steam utility vent new york city street context',
		build: steamStack },
	{ id: 'pt-stressing-slab-edge', name: 'Post-tensioning at a slab edge (monostrand stressing jack and pump, 5 tendon tails, 6 m of 250 mm slab)', category: 'Concrete & batching',
		keywords: 'post tensioning post-tensioned pt slab stressing jack monostrand jack tendon strand stressing pump anchor pocket live end slab edge pt crew elongation',
		build: ptStressing },
];

const YELLOW = () => mat( 0xf0bc12, { roughness: 0.55, metalness: 0.2 } );
const FRAME = () => mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );
const CONCRETE = () => mat( 0xa8a49c, { roughness: 0.95 } );
const BEACON = () => mat( 0xf0a020, { roughness: 0.3, emissive: 0x402800 } );
const TAIL = () => mat( 0xb0201a, { roughness: 0.3, emissive: 0x300808 } );
const HOSE = () => mat( 0x1b1c1d, { roughness: 0.8 } );
const WATER_HOSE = () => mat( 0x2a5fa8, { roughness: 0.7 } );
const KERF = () => mat( 0x2c2a27, { roughness: 1 } );

// A wheel of radius r and tyre width w turning about x at [ x, y, z ] (y = r on the ground), its
// rim on the side `side` faces.
function roadWheel( parts, x, z, r, w, side, { y = r, rim = 0xb9bcbf } = {} ) {

	parts.rod( RUBBER(), [ x - w / 2, y, z ], [ x + w / 2, y, z ], r, 24 );
	parts.rod( mat( rim, { roughness: 0.35, metalness: 0.6 } ), [ x + side * ( w / 2 - 0.01 ), y, z ], [ x + side * ( w / 2 + 0.005 ), y, z ], r * 0.6, 18 );
	parts.rod( mat( 0x55595c, { roughness: 0.5, metalness: 0.6 } ), [ x + side * ( w / 2 ), y, z ], [ x + side * ( w / 2 + 0.03 ), y, z ], r * 0.2, 10 );

}

// A sign of [ w, h ] m drawn by draw( ctx, w, h ) on a [ pw, ph ] px canvas, facing -Z with its
// middle at [ x, y, z ].
function sign( parts, key, px, draw, [ w, h ], [ x, y, z ] ) {

	parts.add( drawn( key, px, draw ), new PlaneGeometry( w, h ), _m.makeRotationY( Math.PI ).setPosition( x, y, z ) );

}

// Lines of text centred on a coloured board.
function lettering( lines, { bg = '#ffffff', fg = '#111111' } = {} ) {

	return ( ctx, w, h ) => {

		ctx.fillStyle = bg;
		ctx.fillRect( 0, 0, w, h );
		ctx.strokeStyle = fg;
		ctx.lineWidth = Math.max( 4, h * 0.04 );
		ctx.strokeRect( ctx.lineWidth, ctx.lineWidth, w - ctx.lineWidth * 2, h - ctx.lineWidth * 2 );
		ctx.fillStyle = fg;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		lines.forEach( ( [ text, size ], i ) => {

			ctx.font = `bold ${ size }px sans-serif`;
			ctx.fillText( text, w / 2, h * ( i + 0.5 ) / lines.length );

		} );

	};

}

// Half a disc (the half towards -Z) of radius r and thickness h lying flat, its middle at [ x, y, z ],
// for blade guards.
function halfDisc( parts, material, r, h, [ x, y, z ] ) {

	parts.add( material, new CylinderGeometry( r, r, h, 24, 1, false, Math.PI / 2, Math.PI ), _m.makeTranslation( x, y, z ) );

}

// --- aluminothermic rail weld ------------------------------------------------------------------

// Twenty feet of standard track with a field weld being made in the right-hand rail between two
// ties: the sand moulds clamped round the gap in their shoes, luted at the foot, with the slag
// bowls hung either side; the crucible on its swing arm over the pouring basin; the preheat burner
// parked on its rail clamp; the oxygen and propane cylinders on a hand cart off the shoulder with
// their hoses up to the burner; a box of weld portions on the ballast and an extinguisher.
function thermiteWeld() {

	const parts = new Parts();
	trackParts( parts, 20 * FT, 12 );
	const frame = FRAME();
	const steel = STEEL();
	const sand = mat( 0xcbb48a, { roughness: 1 } );
	const x = RAIL_X;
	const railBase = RAIL_TOP - 7.31 * IN;
	const ballastTop = 18 * IN;

	// Moulds: two halves either side of the rail, the pouring basin on top, the shoes and clamp.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( sand, [ 0.09, 0.3, 0.16 ], [ x + s * 0.121, railBase - 0.06, 0 ] );
		parts.box( frame, [ 0.03, 0.22, 0.22 ], [ x + s * 0.18, railBase - 0.02, 0 ] );
		parts.sphere( sand, 0.07, [ x + s * 0.17, railBase - 0.04, 0.1 ], [ 10, 6 ], [ 1, 0.5, 1 ] );
		parts.sphere( sand, 0.07, [ x + s * 0.17, railBase - 0.04, - 0.1 ], [ 10, 6 ], [ 1, 0.5, 1 ] );
		// Slag bowl hung off the mould.
		parts.box( mat( 0x55585a, { roughness: 0.7, metalness: 0.3 } ), [ 0.1, 0.09, 0.14 ], [ x + s * 0.25, railBase + 0.06, 0 ] );

	}

	parts.box( sand, [ 0.34, 0.05, 0.16 ], [ x, railBase + 0.24, 0 ] );
	parts.box( frame, [ 0.42, 0.03, 0.04 ], [ x, railBase + 0.18, 0 ] );

	// The crucible on its swing arm from a post clamped on the rail head.
	const cb = railBase + 0.33;
	parts.box( frame, [ 0.14, 0.07, 0.18 ], [ x, RAIL_TOP, 0.42 ] );
	parts.cylinder( steel, 0.025, cb + 0.22 - RAIL_TOP, [ x, RAIL_TOP + 0.07, 0.42 ], 10 );
	parts.rod( steel, [ x, cb + 0.2, 0.42 ], [ x, cb + 0.2, 0.14 ], 0.02, 8 );
	parts.cylinder( steel, 0.155, 0.03, [ x, cb + 0.19, 0 ], 24 );
	parts.cylinder( mat( 0x45484b, { roughness: 0.6, metalness: 0.4 } ), 0.1, 0.3, [ x, cb, 0 ], 24, 0.16 );
	parts.cylinder( mat( 0x2a2b2c, { roughness: 0.7 } ), 0.168, 0.03, [ x, cb + 0.3, 0 ], 24 );
	parts.cylinder( mat( 0x8a5a3a, { roughness: 0.8 } ), 0.03, 0.05, [ x, cb - 0.05, 0 ], 10 );

	// The preheat burner parked on its stand clamped to the rail ahead of the weld.
	const bz = - 0.75;
	parts.box( frame, [ 0.14, 0.07, 0.16 ], [ x, RAIL_TOP, bz ] );
	parts.cylinder( steel, 0.02, 0.45, [ x, RAIL_TOP + 0.07, bz ], 8 );
	parts.rod( steel, [ x, RAIL_TOP + 0.5, bz ], [ x, RAIL_TOP + 0.5, bz + 0.32 ], 0.018, 8 );
	parts.rod( mat( 0xb08a3a, { roughness: 0.4, metalness: 0.7 } ), [ x, RAIL_TOP + 0.5, bz + 0.32 ], [ x, RAIL_TOP + 0.32, bz + 0.32 ], 0.016, 8 );
	parts.cylinder( mat( 0xb08a3a, { roughness: 0.4, metalness: 0.7 } ), 0.028, 0.06, [ x, RAIL_TOP + 0.27, bz + 0.32 ], 10 );

	// Gas cylinders on a hand cart past the shoulder, and their hoses to the burner.
	const cx = 2.9;
	const cz = - 0.6;
	for ( const s of [ - 1, 1 ] ) {

		roadWheel( parts, cx + s * 0.36, cz + 0.2, 0.13, 0.06, s );
		parts.rod( frame, [ cx + s * 0.3, 0.05, cz + 0.12 ], [ cx + s * 0.3, 1.25, cz + 0.2 ], 0.018, 8 );

	}

	parts.rod( frame, [ cx - 0.36, 0.13, cz + 0.2 ], [ cx + 0.36, 0.13, cz + 0.2 ], 0.02, 8 );
	parts.rod( frame, [ cx - 0.3, 1.25, cz + 0.2 ], [ cx + 0.3, 1.25, cz + 0.2 ], 0.018, 8 );
	parts.rod( frame, [ cx - 0.3, 0.8, cz + 0.17 ], [ cx + 0.3, 0.8, cz + 0.17 ], 0.015, 8 );
	parts.box( frame, [ 0.65, 0.03, 0.3 ], [ cx, 0, cz - 0.02 ] );
	const oxygen = mat( 0x2f7a36, { roughness: 0.45, metalness: 0.3 } );
	const propane = mat( 0xe1e2dc, { roughness: 0.45, metalness: 0.2 } );
	parts.cylinder( oxygen, 0.115, 1.25, [ cx - 0.15, 0.03, cz - 0.03 ], 20 );
	parts.sphere( oxygen, 0.115, [ cx - 0.15, 1.28, cz - 0.03 ], [ 16, 8 ] );
	parts.cylinder( steel, 0.03, 0.1, [ cx - 0.15, 1.36, cz - 0.03 ], 8 );
	parts.cylinder( propane, 0.15, 0.62, [ cx + 0.16, 0.03, cz - 0.03 ], 20 );
	parts.sphere( propane, 0.15, [ cx + 0.16, 0.65, cz - 0.03 ], [ 16, 8 ], [ 1, 0.5, 1 ] );
	parts.cylinder( steel, 0.08, 0.12, [ cx + 0.16, 0.7, cz - 0.03 ], 10 );
	parts.path( mat( 0x2f7a36, { roughness: 0.7 } ), [ [ cx - 0.15, 1.42, cz - 0.03 ], [ cx - 0.35, 0.6, cz - 0.3 ], [ 2.45, 0.04, - 1.0 ], [ 1.6, 0.47, - 1.0 ], [ x + 0.25, RAIL_TOP + 0.05, - 1.0 ], [ x + 0.04, RAIL_TOP + 0.5, bz + 0.06 ] ], 0.011, 6 );
	parts.path( mat( 0xb3262a, { roughness: 0.7 } ), [ [ cx + 0.16, 0.82, cz - 0.03 ], [ cx + 0.05, 0.35, cz - 0.35 ], [ 2.45, 0.04, - 1.05 ], [ 1.6, 0.47, - 1.05 ], [ x + 0.27, RAIL_TOP + 0.05, - 1.05 ], [ x - 0.04, RAIL_TOP + 0.5, bz + 0.06 ] ], 0.011, 6 );

	// A box of weld portions on the left shoulder, and an extinguisher by the cart.
	parts.box( mat( 0xa27c4c, { roughness: 0.9 } ), [ 0.22, 0.28, 0.42 ], [ - 1.45, ballastTop, 0.35 ] );
	parts.cylinder( mat( 0xc21d1d, { roughness: 0.45 } ), 0.08, 0.45, [ 2.55, 0, 0.25 ], 16 );
	parts.cylinder( BLACK(), 0.03, 0.08, [ 2.55, 0.45, 0.25 ], 8 );

	return parts.build();

}

// --- diamond wire saw ---------------------------------------------------------------------------

// A concrete pier 1.2 m square being cut through 0.9 m above the ground: the diamond wire runs
// round the back of it, back over two guide pulleys on stands to the flywheel of the drive unit,
// turned flat, which backs away along its 2.6 m rail to keep the wire tight; the hydraulic power
// pack beside it with its hoses, and the cooling water hose to the cut.
function wireSaw() {

	const parts = new Parts();
	const frame = FRAME();
	const paint = mat( 0x2f6db0, { roughness: 0.5, metalness: 0.2 } );
	const y = 0.9;

	// The pier and the kerf round it.
	parts.box( CONCRETE(), [ 1.2, 2.4, 1.2 ], [ 0, 0, 1.6 ] );
	parts.box( KERF(), [ 1.21, 0.012, 1.21 ], [ 0, y - 0.006, 1.6 ] );

	// The rail, the carriage, its motor and the flywheel on its column.
	const dz = - 2.4;
	for ( const s of [ - 1, 1 ] ) parts.box( GALVANISED(), [ 0.08, 0.08, 2.6 ], [ s * 0.25, 0.03, - 2.3 ] );
	for ( const z of [ - 3.5, - 2.3, - 1.1 ] ) parts.box( frame, [ 0.7, 0.03, 0.12 ], [ 0, 0, z ] );
	parts.box( paint, [ 0.7, 0.42, 0.9 ], [ 0, 0.11, dz ] );
	parts.rod( frame, [ 0.35, 0.33, dz + 0.1 ], [ 0.6, 0.33, dz + 0.1 ], 0.13, 16 );
	parts.box( frame, [ 0.3, 0.2, 0.2 ], [ - 0.2, 0.53, dz + 0.3 ] );
	parts.cylinder( frame, 0.08, y - 0.04 - 0.53, [ 0, 0.53, dz ], 12 );
	parts.cylinder( mat( 0x55595c, { roughness: 0.4, metalness: 0.7 } ), 0.4, 0.08, [ 0, y - 0.04, dz ], 32 );
	parts.cylinder( frame, 0.1, 0.1, [ 0, y + 0.04, dz ], 16 );
	// A mesh guard over the front of the flywheel.
	halfDisc( parts, YELLOW(), 0.46, 0.02, [ 0, y + 0.08, dz ] );

	// Guide pulleys on stands at the pier's front corners.
	const pulleys = [ - 0.75, 0.75 ].map( px => [ px, 0.75 ] );
	for ( const [ px, pz ] of pulleys ) {

		parts.box( frame, [ 0.32, 0.02, 0.32 ], [ px, 0, pz ] );
		parts.cylinder( frame, 0.03, y - 0.05, [ px, 0.02, pz ], 10 );
		parts.cylinder( mat( 0x55595c, { roughness: 0.4, metalness: 0.7 } ), 0.12, 0.05, [ px, y - 0.025, pz ], 20 );

	}

	// The wire: from the flywheel round the pulleys and the back of the pier.
	parts.path( mat( 0x6a6d70, { roughness: 0.4, metalness: 0.8 } ), [
		[ - 0.4, y, dz ], [ - 0.87, y, 0.75 ], [ - 0.615, y, 2.215 ], [ 0.615, y, 2.215 ], [ 0.87, y, 0.75 ], [ 0.4, y, dz ],
	], 0.008, 5 );

	// The power pack on its skid to the right, with hoses to the drive and water to the cut.
	const px = 2.3;
	const pz = - 2.4;
	parts.box( frame, [ 1.1, 0.1, 1.6 ], [ px, 0, pz ] );
	parts.box( paint, [ 1.0, 0.95, 1.45 ], [ px, 0.1, pz ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.5 } ), [ 0.5, 0.35, 0.04 ], [ px, 0.6, pz - 0.745 ] );
	parts.box( mat( 0xe0261b, { roughness: 0.4 } ), [ 0.06, 0.06, 0.03 ], [ px + 0.15, 0.85, pz - 0.77 ] );
	for ( const s of [ - 1, 1 ] ) parts.path( frame, [ [ px + s * 0.45, 1.05, pz - 0.7 ], [ px + s * 0.45, 1.35, pz - 0.7 ], [ px + s * 0.45, 1.35, pz + 0.7 ], [ px + s * 0.45, 1.05, pz + 0.7 ] ], 0.025, 6 );
	parts.cylinder( frame, 0.04, 0.3, [ px + 0.3, 1.05, pz + 0.5 ], 8 );
	for ( const d of [ - 0.06, 0.06 ] ) parts.path( HOSE(), [ [ px - 0.5, 0.4, pz + d ], [ 1.2, 0.04, pz + 0.3 + d ], [ 0.65, 0.04, dz + 0.4 + d ], [ 0.45, 0.25, dz + 0.3 + d ] ], 0.025, 8 );
	parts.path( WATER_HOSE(), [ [ px - 0.3, 0.3, pz + 0.73 ], [ 1.6, 0.03, - 0.5 ], [ 1.0, 0.03, 0.6 ], [ 0.7, y, 1.0 ] ], 0.02, 8 );

	return parts.build();

}

// --- wall saw -----------------------------------------------------------------------------------

// A 3.6 m length of 300 mm concrete wall on its footing with a 1 × 2.1 m door opening being cut:
// both sides sawn, the head part done. The track is bolted to the wall above the opening on its
// anchor feet, the saw head hangs on it with a 1 m blade turned flat into the wall under its guard,
// and the power pack stands to the right with its cable and water hose.
function wallSaw() {

	const parts = new Parts();
	const frame = FRAME();
	const paint = mat( 0x2f6db0, { roughness: 0.5, metalness: 0.2 } );
	const alu = mat( 0xc4c8cc, { roughness: 0.35, metalness: 0.7 } );
	const face = 0.45;

	// Wall, footing and the kerfs on the face.
	parts.box( CONCRETE(), [ 3.8, 0.3, 0.7 ], [ 0, 0, 0.6 ] );
	parts.box( CONCRETE(), [ 3.6, 2.7, 0.3 ], [ 0, 0.3, 0.6 ] );
	const kerf = KERF();
	for ( const s of [ - 1, 1 ] ) parts.box( kerf, [ 0.008, 2.1, 0.006 ], [ s * 0.5, 0.3, face - 0.002 ] );
	parts.box( kerf, [ 0.75, 0.008, 0.006 ], [ - 0.125, 2.396, face - 0.002 ] );

	// The track on three anchor feet, and its end stops.
	const ty = 2.69;
	for ( const fx of [ - 1.1, 0, 1.1 ] ) {

		parts.box( alu, [ 0.12, 0.24, 0.09 ], [ fx, ty - 0.06, face - 0.045 ] );
		parts.rod( STEEL(), [ fx, ty + 0.06, face - 0.06 ], [ fx, ty + 0.06, face ], 0.012, 6 );

	}

	parts.box( alu, [ 2.6, 0.12, 0.06 ], [ 0, ty, face - 0.12 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.04, 0.16, 0.08 ], [ s * 1.3, ty - 0.02, face - 0.12 ] );

	// The saw head on the track, its gear motor, and the blade under its guard.
	const hx = 0.25;
	const bz = 0.27;
	parts.box( paint, [ 0.42, 0.4, 0.3 ], [ hx, 2.5, 0.15 ] );
	parts.rod( frame, [ hx - 0.15, 2.95, 0.12 ], [ hx + 0.2, 2.95, 0.12 ], 0.09, 14 );
	parts.box( frame, [ 0.3, 0.06, 0.06 ], [ hx, 2.9, 0.12 ] );
	parts.cylinder( frame, 0.07, 0.1, [ hx, 2.403, bz ], 14 );
	parts.cylinder( mat( 0x6b6e70, { roughness: 0.4, metalness: 0.75 } ), 0.5, 0.006, [ hx, 2.397, bz ], 40 );
	halfDisc( parts, paint, 0.53, 0.06, [ hx, 2.44, bz ] );

	// The power pack on wheels, with the cable and the water hose to the head.
	const px = 2.5;
	const pz = - 0.9;
	parts.box( paint, [ 0.6, 0.75, 0.9 ], [ px, 0.15, pz ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.5 } ), [ 0.35, 0.25, 0.03 ], [ px, 0.55, pz - 0.46 ] );
	for ( const s of [ - 1, 1 ] ) roadWheel( parts, px + s * 0.34, pz + 0.3, 0.15, 0.06, s );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.06, 0.15, 0.06 ], [ px + s * 0.22, 0, pz - 0.35 ] );
	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ px + s * 0.25, 0.85, pz + 0.45 ], [ px + s * 0.25, 1.1, pz + 0.6 ], 0.02, 8 );
	parts.rod( frame, [ px - 0.25, 1.1, pz + 0.6 ], [ px + 0.25, 1.1, pz + 0.6 ], 0.02, 8 );
	parts.path( HOSE(), [ [ px - 0.3, 0.6, pz ], [ 1.8, 0.03, - 0.4 ], [ 0.9, 0.03, 0.2 ], [ 0.8, 1.5, 0.3 ], [ hx + 0.21, 2.7, 0.15 ] ], 0.02, 8 );
	parts.path( WATER_HOSE(), [ [ px - 0.3, 0.4, pz + 0.3 ], [ 1.9, 0.03, - 0.2 ], [ 1.0, 0.03, 0.3 ], [ 0.95, 1.4, 0.38 ], [ hx + 0.2, 2.55, 0.3 ] ], 0.015, 8 );

	return parts.build();

}

// --- hydrodemolition robot ----------------------------------------------------------------------

// A hydrodemolition robot on a deck being repaired: its tracked base with the power unit, the boom
// out in front carrying the 2.4 m traverse beam, the lance carriage on the beam and the rubber
// shroud round the nozzle at the deck, the patch already cleared down to the top mat; behind it
// the high-pressure hose back to the pump unit in a 20 ft container, its exhaust stack on the roof.
function hydrodemolition() {

	const parts = new Parts();
	const frame = FRAME();
	const paint = mat( 0xe0671c, { roughness: 0.5, metalness: 0.2 } );
	const rz = - 0.6;

	// The cleared patch in front, with the top mat of rebar showing.
	parts.box( mat( 0x7d7a72, { roughness: 1 } ), [ 2.6, 0.006, 1.6 ], [ 0, 0, - 3.3 ] );
	const bar = mat( 0x6a4a36, { roughness: 0.8, metalness: 0.3 } );
	for ( let x = - 1.15; x <= 1.16; x += 0.23 ) parts.rod( bar, [ x, 0.02, - 4.0 ], [ x, 0.02, - 2.6 ], 0.008, 6 );
	for ( let z = - 3.95; z <= - 2.6; z += 0.23 ) parts.rod( bar, [ - 1.2, 0.036, z ], [ 1.2, 0.036, z ], 0.008, 6 );

	// The base: tracks, body, power unit, and the control box.
	tracks( parts, { length: 2.1, width: 1.4, shoe: 0.3, height: 0.45 }, 0, rz );
	parts.box( paint, [ 1.3, 0.55, 2.0 ], [ 0, 0.45, rz ] );
	parts.box( paint, [ 1.1, 0.5, 0.9 ], [ 0, 1.0, rz + 0.45 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.6 } ), [ 1.0, 0.04, 0.6 ], [ 0, 1.5, rz + 0.45 ] );
	parts.box( frame, [ 0.35, 0.3, 0.15 ], [ - 0.4, 1.0, rz - 0.1 ] );
	parts.cylinder( BEACON(), 0.06, 0.12, [ 0.45, 1.5, rz + 0.75 ], 12 );

	// The boom forward to the traverse beam, a ram under it, and the beam's end legs.
	const beamZ = - 3.1;
	const beamY = 0.85;
	parts.rod( paint, [ 0, 1.05, rz - 0.8 ], [ 0, beamY + 0.12, beamZ + 0.15 ], 0.11, 10 );
	parts.rod( mat( 0xc9ccce, { roughness: 0.2, metalness: 0.85 } ), [ 0, 0.6, rz - 0.95 ], [ 0, beamY + 0.05, beamZ + 0.9 ], 0.04, 8 );
	parts.box( frame, [ 0.3, 0.3, 0.3 ], [ 0, beamY - 0.05, beamZ + 0.15 ] );
	parts.box( paint, [ 2.4, 0.18, 0.22 ], [ 0, beamY, beamZ ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( frame, [ 0.08, beamY - 0.1, 0.08 ], [ s * 1.15, 0.1, beamZ ] );
		parts.cylinder( RUBBER(), 0.1, 0.1, [ s * 1.15, 0, beamZ ], 14 );

	}

	// The lance carriage on the beam, the lance down to the shroud at the deck.
	const lx = 0.45;
	parts.box( frame, [ 0.32, 0.32, 0.34 ], [ lx, beamY - 0.07, beamZ - 0.05 ] );
	parts.cylinder( STEEL(), 0.03, 0.62, [ lx, 0.36, beamZ - 0.1 ], 10 );
	parts.box( mat( 0x1d1f21, { roughness: 0.85 } ), [ 0.4, 0.34, 0.4 ], [ lx, 0.02, beamZ - 0.1 ] );

	// The pump container behind, with the high-pressure and water hoses.
	const c0 = 3.4;
	const cl = 20 * FT - 0.04;
	const cz = c0 + cl / 2;
	const box = mat( 0x8f9aa1, { roughness: 0.6, metalness: 0.3 } );
	parts.box( box, [ 8 * FT, 2.591, cl ], [ 0, 0, cz ] );
	for ( const s of [ - 1, 1 ] ) {

		for ( let z = c0 + 0.25; z < c0 + cl - 0.2; z += 0.28 ) parts.box( box, [ 0.04, 2.35, 0.1 ], [ s * 1.23, 0.12, z ] );
		for ( const z of [ c0 + 0.08, c0 + cl - 0.08 ] ) parts.box( frame, [ 0.16, 2.591, 0.16 ], [ s * 1.17, 0, z ] );

	}

	parts.box( frame, [ 1.6, 0.9, 0.04 ], [ 0.2, 1.3, c0 - 0.02 ] );
	for ( let y = 1.4; y < 2.15; y += 0.12 ) parts.box( mat( 0x55595c, { roughness: 0.6 } ), [ 1.5, 0.04, 0.05 ], [ 0.2, y, c0 - 0.05 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.5 } ), [ 0.9, 1.9, 0.03 ], [ - 0.4, 0.2, c0 + cl + 0.015 ] );
	parts.cylinder( frame, 0.09, 0.9, [ 0.7, 2.591, cz + 1.5 ], 12 );
	sign( parts, 'hydrodemo-hp-sign', [ 512, 256 ], lettering( [ [ 'DANGER', 72 ], [ 'HIGH PRESSURE WATER', 40 ], [ 'KEEP CLEAR', 40 ] ], { bg: '#ffd21a' } ), [ 0.8, 0.4 ], [ - 0.75, 0.7, c0 - 0.025 ] );
	parts.path( HOSE(), [ [ 0.7, 0.5, c0 - 0.03 ], [ 0.8, 0.04, c0 - 0.6 ], [ 1.0, 0.04, 1.6 ], [ 0.5, 0.04, 0.9 ], [ 0.3, 0.9, rz + 0.9 ] ], 0.03, 8 );
	parts.path( HOSE(), [ [ 0.3, 1.0, rz - 0.6 ], [ 0.3, 1.25, beamZ + 0.6 ], [ lx, beamY + 0.25, beamZ ] ], 0.025, 8 );
	parts.path( WATER_HOSE(), [ [ - 0.8, 0.3, c0 - 0.03 ], [ - 1.0, 0.03, c0 - 0.5 ], [ - 2.2, 0.03, c0 + 1.0 ], [ - 2.2, 0.03, c0 + 4.0 ] ], 0.035, 8 );

	return parts.build();

}

// --- masonry saw ---------------------------------------------------------------------------------

// A 14 in masonry saw on its folding stand (about 1.2 m high): the steel water tray on the stand,
// the cart on its two rails with a block on it being cut, the blade under its guard on the arm
// that pivots at the back with the motor on its right, the handle at the front for the mason, and
// two wheels at the back for wheeling it.
function masonrySaw() {

	const parts = new Parts();
	const frame = FRAME();
	const paint = mat( 0xc8381f, { roughness: 0.5, metalness: 0.2 } );
	const tray = GALVANISED();

	// Stand: four splayed legs, top rails and wheels at the back.
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.rod( frame, [ sx * 0.42, 0.02, sz * 0.36 ], [ sx * 0.36, 0.62, sz * 0.28 ], 0.018, 8 );
	for ( const sz of [ - 1, 1 ] ) parts.box( frame, [ 0.8, 0.04, 0.04 ], [ 0, 0.6, sz * 0.28 ] );
	for ( const sx of [ - 1, 1 ] ) parts.box( frame, [ 0.04, 0.04, 0.6 ], [ sx * 0.38, 0.6, 0 ] );
	for ( const sx of [ - 1, 1 ] ) roadWheel( parts, sx * 0.47, 0.37, 0.08, 0.04, sx );

	// The water tray, the cart rails and the cart with the block.
	parts.box( tray, [ 0.72, 0.14, 0.62 ], [ 0, 0.64, 0 ] );
	for ( const sx of [ - 0.22, 0.22 ] ) parts.rod( STEEL(), [ sx, 0.8, - 0.32 ], [ sx, 0.8, 0.32 ], 0.012, 8 );
	parts.box( frame, [ 0.55, 0.03, 0.42 ], [ 0, 0.81, - 0.05 ] );
	parts.box( frame, [ 0.55, 0.06, 0.02 ], [ 0, 0.84, 0.15 ] );
	parts.box( mat( 0x9d9b95, { roughness: 0.95 } ), [ 0.4, 0.2, 0.2 ], [ - 0.02, 0.84, - 0.08 ] );

	// The arm from the pivot post at the back, the guard, blade, motor and handle.
	const bx = 0.05;
	const by = 0.95;
	const bzc = 0.02;
	parts.box( frame, [ 0.08, 0.28, 0.06 ], [ bx, 0.78, 0.33 ] );
	parts.block( paint, [ 0.06, 0.06, 0.32 ], [ bx, 1.07, 0.2 ], [ - 0.15, 0, 0 ] );
	parts.rod( mat( 0x6b6e70, { roughness: 0.4, metalness: 0.75 } ), [ bx - 0.003, by, bzc ], [ bx + 0.003, by, bzc ], 0.178, 32 );
	parts.box( paint, [ 0.07, 0.12, 0.42 ], [ bx, by + 0.09, bzc ] );
	parts.block( paint, [ 0.07, 0.12, 0.12 ], [ bx, by + 0.04, bzc - 0.21 ], [ - 0.7, 0, 0 ] );
	parts.rod( paint, [ bx + 0.06, by + 0.08, bzc + 0.08 ], [ bx + 0.34, by + 0.08, bzc + 0.08 ], 0.1, 16 );
	parts.rod( frame, [ bx + 0.34, by + 0.08, bzc + 0.08 ], [ bx + 0.37, by + 0.08, bzc + 0.08 ], 0.08, 16 );
	parts.rod( frame, [ bx, by + 0.15, bzc - 0.2 ], [ bx, by + 0.18, bzc - 0.4 ], 0.015, 8 );
	parts.rod( BLACK(), [ bx - 0.1, by + 0.18, bzc - 0.4 ], [ bx + 0.1, by + 0.18, bzc - 0.4 ], 0.018, 8 );

	// The water pump's hose from the tray to the guard.
	parts.path( mat( 0x2c2e31, { roughness: 0.7 } ), [ [ 0.3, 0.7, 0.25 ], [ 0.3, 1.0, 0.22 ], [ bx + 0.04, by + 0.15, bzc + 0.1 ] ], 0.008, 6 );

	return parts.build();

}

// --- pothole patcher -----------------------------------------------------------------------------

// A single-axle spray-injection patcher (about 8.2 m from bumper to tail, 27 ft): behind the cab
// the aggregate hopper with its tarp roll, the heated emulsion tank behind that, the blower and
// engine box on the right, and the boom at the right rear corner swung out with the nozzle and its
// hose down at the road, worked by the operator on the platform; an arrow board on its mast.
function potholePatcher() {

	const parts = new Parts();
	const frame = FRAME();
	const front = - 5.0;
	const back = 3.2;
	const colour = 0xe2721f;
	const { cabBack, frameTop } = truck( parts, { colour, front, rear: 1.75, back, axles: 1 } );
	const paint = mat( colour, { roughness: 0.5, metalness: 0.2 } );
	const deck = frameTop + 0.12;

	// Subframe, the hopper and its tarp roll.
	const h0 = cabBack + 0.4;
	const h1 = h0 + 2.2;
	parts.box( frame, [ 2.3, 0.12, back - h0 ], [ 0, frameTop, ( h0 + back ) / 2 ] );
	parts.box( paint, [ 2.3, 1.15, h1 - h0 ], [ 0, deck, ( h0 + h1 ) / 2 ] );
	parts.box( paint, [ 2.4, 0.08, h1 - h0 + 0.1 ], [ 0, deck + 1.15, ( h0 + h1 ) / 2 ] );
	parts.rod( mat( 0x2b4a2e, { roughness: 0.8 } ), [ - 1.1, deck + 1.3, h0 + 0.1 ], [ 1.1, deck + 1.3, h0 + 0.1 ], 0.08, 12 );
	for ( const z of [ h0 + 0.5, h0 + 1.1, h0 + 1.7 ] ) for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.04, 1.0, 0.06 ], [ s * 1.17, deck + 0.05, z ] );

	// The emulsion tank on its saddles behind the hopper, insulated and clad.
	const t0 = h1 + 0.1;
	const tr = 0.55;
	for ( const z of [ t0 + 0.2, back - 0.2 ] ) parts.box( frame, [ 1.2, 0.3, 0.12 ], [ 0, deck, z ] );
	parts.rod( mat( 0xc4c8cc, { roughness: 0.35, metalness: 0.7 } ), [ 0, deck + 0.3 + tr, t0 ], [ 0, deck + 0.3 + tr, back - 0.05 ], tr, 24 );
	parts.cylinder( frame, 0.1, 0.12, [ 0, deck + 0.3 + 2 * tr, ( t0 + back ) / 2 ], 12 );

	// The blower and engine box on the right, and the operator's platform at the back.
	parts.box( paint, [ 0.6, 0.75, 1.1 ], [ 0.95, deck + 0.3, t0 + 0.55 ] );
	for ( let y = deck + 0.45; y < deck + 0.95; y += 0.1 ) parts.box( frame, [ 0.02, 0.04, 0.9 ], [ 1.26, y, t0 + 0.55 ] );
	parts.box( frame, [ 2.3, 0.05, 0.55 ], [ 0, 0.55, back + 0.28 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.08, 0.3, 0.5 ], [ s * 0.43, 0.6, back + 0.15 ] );
	for ( const s of [ - 1, 1 ] ) parts.path( GALVANISED(), [ [ s * 1.1, 0.6, back + 0.55 ], [ s * 1.1, 1.55, back + 0.55 ], [ s * 1.1, 1.55, back + 0.05 ] ], 0.02, 6 );
	parts.rod( GALVANISED(), [ - 1.1, 1.55, back + 0.55 ], [ 1.1, 1.55, back + 0.55 ], 0.02, 6 );
	for ( const s of [ - 1, 1 ] ) parts.box( TAIL(), [ 0.2, 0.1, 0.03 ], [ s * 1.0, 0.75, back + 0.57 ] );

	// The boom: a post at the right rear corner, the arm swung out behind, the hose and nozzle.
	const bx = 1.0;
	const bz = back + 0.2;
	parts.cylinder( paint, 0.09, 2.2, [ bx, 0.6, bz ], 12 );
	const tip = [ 1.9, 1.5, back + 1.9 ];
	parts.rod( paint, [ bx, 2.7, bz ], tip, 0.07, 10 );
	parts.rod( mat( 0xc9ccce, { roughness: 0.2, metalness: 0.85 } ), [ bx, 1.7, bz ], [ 1.45, 2.05, back + 1.05 ], 0.03, 8 );
	parts.path( HOSE(), [ [ bx + 0.1, 2.7, bz ], [ tip[ 0 ] + 0.1, tip[ 1 ], tip[ 2 ] ], [ tip[ 0 ], 0.45, tip[ 2 ] ] ], 0.05, 10 );
	parts.cylinder( STEEL(), 0.07, 0.35, [ tip[ 0 ], 0.08, tip[ 2 ] ], 12 );
	parts.box( BLACK(), [ 0.3, 0.06, 0.12 ], [ tip[ 0 ], 0.4, tip[ 2 ] ] );

	// The arrow board on its mast over the tank, facing the traffic behind, an arrow to the right.
	const ay = deck + 0.3 + 2 * tr;
	parts.box( frame, [ 0.1, 0.2, 0.1 ], [ 0, ay, back - 0.25 ] );
	parts.box( BLACK(), [ 1.8, 0.9, 0.08 ], [ 0, ay + 0.15, back - 0.15 ] );
	const amber = BEACON();
	const lamps = [ [ 0.3, 0.15 ], [ 0.3, - 0.15 ], [ 0.15, 0.3 ], [ 0.15, - 0.3 ] ];
	for ( let i = 0; i < 7; i ++ ) lamps.push( [ - 0.7 + i * 0.2, 0 ] );
	for ( const [ lx, ly ] of lamps ) parts.rod( amber, [ lx, ay + 0.6 + ly, back - 0.11 ], [ lx, ay + 0.6 + ly, back - 0.08 ], 0.05, 10 );

	return parts.build();

}

// --- pugmill plant -------------------------------------------------------------------------------

// A portable continuous pugmill set up on its chassis (about 14 m long with its loadout conveyor):
// the aggregate feed bin at the back over the belt feeder, the inclined feed conveyor up to the
// twin-shaft pugmill, the loadout conveyor out of its front end high enough for a dump truck; a
// cement silo on legs on the right with its screw conveyor to the mixer, a water tank on the left
// with its pump and line, and the control cabin. The chassis' rear wheels are on the ground and its
// front on a pair of jack stands.
function pugmill() {

	const parts = new Parts();
	const frame = FRAME();
	const paint = mat( 0x2f6db0, { roughness: 0.5, metalness: 0.2 } );
	const grey = mat( 0xd8dad6, { roughness: 0.5, metalness: 0.3 } );
	const cy = 0.85;

	// The chassis on its wheels and jack stands.
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.25, 0.4, 11.5 ], [ s * 0.95, cy, 0.25 ] );
	for ( let z = - 5.0; z <= 5.8; z += 1.35 ) parts.box( frame, [ 1.9, 0.15, 0.12 ], [ 0, cy + 0.1, z ] );
	for ( const z of [ 4.4, 5.6 ] ) {

		parts.rod( frame, [ - 1.5, 0.5, z ], [ 1.5, 0.5, z ], 0.07, 8 );
		for ( const s of [ - 1, 1 ] ) for ( const d of [ 0, 0.3 ] ) roadWheel( parts, s * ( 1.25 + d ), z, 0.5, 0.27, s );

	}

	for ( const s of [ - 1, 1 ] ) {

		parts.box( frame, [ 0.15, cy, 0.15 ], [ s * 0.95, 0, - 5.2 ] );
		parts.box( frame, [ 0.4, 0.04, 0.4 ], [ s * 0.95, 0, - 5.2 ] );

	}

	// The feed bin with its flared top extension and the belt feeder under it.
	const binZ = 3.9;
	parts.box( paint, [ 2.6, 1.5, 3.0 ], [ 0, cy + 0.8, binZ ] );
	for ( const s of [ - 1, 1 ] ) parts.block( paint, [ 0.06, 0.7, 3.0 ], [ s * 1.45, cy + 2.6, binZ ], [ 0, 0, s * - 0.45 ] );
	for ( const s of [ - 1, 1 ] ) parts.block( paint, [ 3.0, 0.7, 0.06 ], [ 0, cy + 2.6, binZ + s * 1.65 ], [ s * 0.45, 0, 0 ] );
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.box( frame, [ 0.12, 0.4, 0.12 ], [ sx * 0.95, cy + 0.4, binZ + sz * 1.4 ] );
	parts.box( mat( 0x1d1f21, { roughness: 0.85 } ), [ 0.9, 0.12, 3.4 ], [ 0, cy + 0.45, binZ - 0.1 ] );

	// The inclined feed conveyor up to the pugmill.
	const mixZ = - 2.0;
	const mixY = 2.8;
	conveyor( parts, [ 0, cy + 0.75, 2.2 ], [ 0, mixY + 1.15, mixZ + 0.9 ], 0.75, frame );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.1, 1.7, 0.1 ], [ s * 0.55, cy + 0.25, 0.4 ] );

	// The pugmill on its legs: the trough, the lid and the drive at the back end.
	parts.box( frame, [ 2.15, 0.05, 2.8 ], [ 0, cy + 0.4, mixZ ] );
	parts.box( paint, [ 1.5, 0.9, 2.6 ], [ 0, mixY, mixZ ] );
	parts.box( grey, [ 1.55, 0.08, 2.65 ], [ 0, mixY + 0.9, mixZ ] );
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.box( frame, [ 0.14, mixY - cy - 0.45, 0.14 ], [ sx * 0.65, cy + 0.45, mixZ + sz * 1.1 ] );
	// Its drive: the gearbox and motor on a bracket on the right side at the back end.
	parts.box( frame, [ 0.5, 0.6, 0.6 ], [ 1.0, mixY + 0.1, mixZ + 0.9 ] );
	parts.rod( frame, [ 1.0, mixY + 0.4, mixZ + 0.6 ], [ 1.0, mixY + 0.4, mixZ - 0.2 ], 0.2, 16 );
	parts.box( frame, [ 0.5, 0.06, 1.3 ], [ 1.0, mixY + 0.04, mixZ + 0.4 ] );
	// The surge hopper under its front end and the loadout conveyor up and out to the front.
	parts.box( paint, [ 1.0, 0.6, 0.9 ], [ 0, mixY - 0.6, mixZ - 1.6 ] );
	conveyor( parts, [ 0, mixY - 0.8, mixZ - 1.9 ], [ 0, 4.3, - 9.0 ], 0.75, frame );
	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ s * 0.9, 0, - 7.4 ], [ s * 0.5, 3.5, - 7.4 ], 0.06, 8 );
	parts.rod( frame, [ - 0.9, 0.6, - 7.4 ], [ 0.9, 0.6, - 7.4 ], 0.04, 6 );

	// The cement silo on its legs to the right, its ladder, filter and the screw to the mixer.
	const sx = 3.6;
	const sz = - 1.0;
	const sr = 1.2;
	const cone = 2.4;
	for ( const dx of [ - 1, 1 ] ) for ( const dz of [ - 1, 1 ] ) parts.box( frame, [ 0.16, cone + 0.4, 0.16 ], [ sx + dx * 0.85, 0, sz + dz * 0.85 ] );
	parts.cylinder( grey, 0.15, 1.6, [ sx, cone - 1.6 + 0.4, sz ], 24, sr );
	parts.cylinder( grey, sr, 6.0, [ sx, cone + 0.4, sz ], 28 );
	parts.cylinder( frame, 0.35, 0.6, [ sx, cone + 6.4, sz ], 16 );
	railingBox( parts, [ sx - 1.25, sx + 1.25 ], [ sz - 1.25, sz + 1.25 ], cone + 6.4 );
	for ( const d of [ - 0.22, 0.22 ] ) parts.box( frame, [ 0.04, cone + 6.9, 0.04 ], [ sx + sr + 0.15, 0, sz + d ] );
	for ( let y = 0.3; y < cone + 6.6; y += 0.3 ) parts.box( frame, [ 0.03, 0.03, 0.44 ], [ sx + sr + 0.15, y, sz ] );
	parts.rod( grey, [ sx, 1.15, sz ], [ 0.55, mixY + 0.95, mixZ - 0.3 ], 0.13, 12 );
	parts.box( frame, [ 0.4, 0.4, 0.5 ], [ sx - 0.2, 0.75, sz ] );

	// The water tank on its saddles on the left, the pump and the line to the mixer.
	const wx = - 3.2;
	const wz = 0.5;
	for ( const z of [ wz - 1.1, wz + 1.1 ] ) parts.box( frame, [ 1.4, 0.35, 0.2 ], [ wx, 0, z ] );
	parts.rod( mat( 0xe6e4de, { roughness: 0.5 } ), [ wx, 1.2, wz - 1.6 ], [ wx, 1.2, wz + 1.6 ], 0.9, 24 );
	parts.box( paint, [ 0.6, 0.5, 0.5 ], [ wx + 0.5, 0, wz - 2.1 ] );
	parts.path( WATER_HOSE(), [ [ wx + 0.2, 0.5, wz - 1.4 ], [ wx + 0.5, 0.3, wz - 1.9 ], [ - 1.2, 0.3, mixZ ], [ - 0.75, mixY + 0.7, mixZ + 0.3 ] ], 0.035, 8 );

	// The control cabin, front left, with its door, window and steps.
	const kx = - 2.9;
	const kz = - 4.2;
	parts.box( mat( 0xe6e4de, { roughness: 0.5, metalness: 0.2 } ), [ 2.2, 2.3, 1.8 ], [ kx, 0.3, kz ] );
	parts.box( frame, [ 2.3, 0.3, 1.9 ], [ kx, 0, kz ] );
	parts.box( mat( 0x23313b, { roughness: 0.15, metalness: 0.3 } ), [ 1.0, 0.7, 0.02 ], [ kx + 0.4, 1.6, kz - 0.91 ] );
	parts.box( mat( 0x55595c, { roughness: 0.6 } ), [ 0.8, 1.95, 0.02 ], [ kx - 0.55, 0.32, kz - 0.91 ] );
	parts.box( frame, [ 0.9, 0.15, 0.5 ], [ kx - 0.55, 0, kz - 1.15 ] );
	parts.rod( HOSE(), [ kx + 1.1, 0.4, kz + 0.5 ], [ - 1.0, 0.4, - 3.5 ], 0.03, 6 );

	return parts.build();

}

// Handrails round a rectangle at height y: posts and two rails.
function railingBox( parts, [ x0, x1 ], [ z0, z1 ], y ) {

	const rail = YELLOW();
	const corners = [ [ x0, z0 ], [ x1, z0 ], [ x1, z1 ], [ x0, z1 ], [ x0, z0 ] ];
	for ( const h of [ 0.5, 1.05 ] ) parts.path( rail, corners.map( ( [ x, z ] ) => [ x, y + h, z ] ), 0.022, 6 );
	for ( let i = 0; i < 4; i ++ ) parts.rod( rail, [ corners[ i ][ 0 ], y, corners[ i ][ 1 ] ], [ corners[ i ][ 0 ], y + 1.05, corners[ i ][ 1 ] ], 0.025, 6 );

}

// --- steam vent stack ---------------------------------------------------------------------------

// The striped chimney a steam utility stands over a manhole to carry vented steam above the
// street: a flared hood over the cover's frame, then a 20 in stack 8 ft to its rim in bands of
// orange and reflective white, two lifting handles on the hood.
function steamStack() {

	const parts = new Parts();
	const orange = mat( 0xf07a12, { roughness: 0.55 } );
	const white = mat( 0xf2f2ee, { roughness: 0.4 } );
	const r = 10 * IN;

	// The manhole frame in the road and the flared hood over it.
	parts.cylinder( mat( 0x2c2e31, { roughness: 0.6, metalness: 0.5 } ), 0.46, 0.02, [ 0, 0, 0 ], 32 );
	parts.cylinder( orange, 0.44, 0.35, [ 0, 0.02, 0 ], 32, r + 0.02 );
	for ( const s of [ - 1, 1 ] ) parts.path( mat( 0x2c2e31, { roughness: 0.6, metalness: 0.5 } ), [ [ s * 0.36, 0.1, 0 ], [ s * 0.46, 0.18, 0 ], [ s * 0.36, 0.26, 0 ] ], 0.015, 6 );

	// The stack in bands to 2.45 m, and its rim.
	const y0 = 0.37;
	const top = 2.45;
	const bands = 7;
	const band = ( top - y0 ) / bands;
	for ( let i = 0; i < bands; i ++ ) parts.cylinder( i % 2 ? white : orange, r, band, [ 0, y0 + i * band, 0 ], 28 );
	parts.cylinder( mat( 0x2c2e31, { roughness: 0.6, metalness: 0.5 } ), r + 0.01, 0.03, [ 0, top - 0.03, 0 ], 28 );
	parts.cylinder( mat( 0x111213, { roughness: 1 } ), r - 0.01, 0.005, [ 0, top - 0.004, 0 ], 28 );

	return parts.build();

}

// --- post-tensioning at a slab edge -------------------------------------------------------------

// Six metres of a 250 mm post-tensioned slab with its edge form stripped, five monostrand tendon
// tails sticking out of their anchor pockets at 1.2 m centres (the first two stressed and marked);
// the stressing jack on the middle one, nose in the pocket, resting on its stand, its hoses back
// to the electric pump on its trolley; and the stressing warning sign on an A-frame.
function ptStressing() {

	const parts = new Parts();
	const frame = FRAME();
	const strand = mat( 0x9fa29e, { roughness: 0.4, metalness: 0.7 } );
	const t = 0.25;
	const ay = t / 2;

	parts.box( CONCRETE(), [ 6.0, t, 3.0 ], [ 0, 0, 1.5 ] );
	const tails = [ - 2.4, - 1.2, 0, 1.2, 2.4 ];
	tails.forEach( ( x, i ) => {

		parts.box( mat( 0x4a4844, { roughness: 1 } ), [ 0.12, 0.12, 0.006 ], [ x, ay - 0.06, - 0.002 ] );
		parts.box( mat( 0x3a3633, { roughness: 0.6, metalness: 0.5 } ), [ 0.07, 0.07, 0.01 ], [ x, ay - 0.035, - 0.008 ] );
		parts.rod( strand, [ x, ay, - 0.01 ], [ x, ay, - 0.8 ], 0.0064, 6 );
		if ( i < 2 ) parts.rod( mat( 0xe0261b, { roughness: 0.5 } ), [ x, ay, - 0.12 ], [ x, ay, - 0.16 ], 0.009, 6 );

	} );

	// The jack on the middle tail, on its stand.
	const jx = 0;
	parts.rod( mat( 0x2f6db0, { roughness: 0.4, metalness: 0.4 } ), [ jx, ay, - 0.04 ], [ jx, ay, - 0.55 ], 0.065, 16 );
	parts.rod( frame, [ jx, ay, - 0.015 ], [ jx, ay, - 0.04 ], 0.04, 12 );
	parts.rod( STEEL(), [ jx, ay, - 0.55 ], [ jx, ay, - 0.72 ], 0.045, 12 );
	parts.rod( frame, [ jx, ay + 0.065, - 0.3 ], [ jx, ay + 0.13, - 0.3 ], 0.012, 6 );
	parts.rod( frame, [ jx, ay + 0.13, - 0.2 ], [ jx, ay + 0.13, - 0.4 ], 0.015, 6 );
	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ jx + s * 0.12, 0, - 0.35 ], [ jx, ay - 0.065, - 0.35 ], 0.012, 6 );

	// The pump on its trolley in front, with the gauge and hoses.
	const px = 1.0;
	const pz = - 1.5;
	parts.box( frame, [ 0.5, 0.04, 0.45 ], [ px, 0.12, pz ] );
	for ( const s of [ - 1, 1 ] ) roadWheel( parts, px + s * 0.28, pz + 0.15, 0.1, 0.05, s );
	parts.box( frame, [ 0.06, 0.12, 0.06 ], [ px, 0, pz - 0.18 ] );
	parts.box( mat( 0x2f6db0, { roughness: 0.4, metalness: 0.3 } ), [ 0.45, 0.32, 0.4 ], [ px, 0.16, pz ] );
	parts.rod( frame, [ px - 0.15, 0.56, pz + 0.05 ], [ px + 0.15, 0.56, pz + 0.05 ], 0.09, 14 );
	parts.rod( frame, [ px, 0.48, pz - 0.15 ], [ px, 0.62, pz - 0.2 ], 0.01, 6 );
	parts.rod( mat( 0xf3f1ea, { roughness: 0.4 } ), [ px, 0.66, pz - 0.2 ], [ px, 0.66, pz - 0.23 ], 0.06, 16 );
	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ px + s * 0.2, 0.16, pz + 0.22 ], [ px + s * 0.2, 0.9, pz + 0.3 ], 0.015, 8 );
	parts.rod( frame, [ px - 0.2, 0.9, pz + 0.3 ], [ px + 0.2, 0.9, pz + 0.3 ], 0.015, 8 );
	for ( const d of [ - 0.03, 0.03 ] ) parts.path( HOSE(), [ [ px - 0.22, 0.3, pz + d ], [ 0.5, 0.02, - 1.1 + d ], [ jx + 0.1, 0.02, - 0.7 + d ], [ jx + 0.03, ay, - 0.6 + d ] ], 0.012, 6 );

	// The warning sign on its A-frame.
	const ax = - 1.8;
	const az = - 1.5;
	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ ax + s * 0.32, 0, az + 0.18 ], [ ax + s * 0.32, 1.0, az ], 0.015, 6 );
	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ ax + s * 0.32, 0, az - 0.18 ], [ ax + s * 0.32, 1.0, az ], 0.015, 6 );
	parts.block( mat( 0xffd21a, { roughness: 0.5 } ), [ 0.6, 0.45, 0.01 ], [ ax, 0.72, az - 0.06 ], [ 0.18, 0, 0 ] );
	parts.add( drawn( 'pt-stressing-sign', [ 512, 384 ], lettering( [ [ 'DANGER', 80 ], [ 'STRESSING', 70 ], [ 'KEEP CLEAR', 56 ] ], { bg: '#ffd21a' } ) ), new PlaneGeometry( 0.58, 0.43 ),
		_m.makeRotationY( Math.PI ).multiply( new Matrix4().makeRotationX( - 0.18 ) ).setPosition( ax, 0.72, az - 0.068 ) );

	return parts.build();

}
