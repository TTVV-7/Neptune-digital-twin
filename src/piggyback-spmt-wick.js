import { Matrix4, PlaneGeometry } from 'three';
import { BLACK, drawn, FT, GALVANISED, IN, mat, Parts, RUBBER, STEEL } from './parts.js';
import { cab, tracks } from './heavy-civil.js';
import { truck } from './road-plant.js';
import { freightTrucks } from './services-street-rail.js';

// Baked: these items are served from public/library as .glb files baked from this code and touched
// up in Blender (npm run touchup -- <id>; the library.json entry's `baked` field points back here).
// After changing one of them here, run that again so the library copy matches.
// Still built from this code at load time: acoustic-barrier-fence-3, trench-drain-10m.
//
// More pieces the library was missing, built in code at real sizes (no brands): a flatbed truck
// with a piggyback forklift hung on its tail; a hydraulic ring pile breaker cropping a group of
// bored piles; acoustic blankets on a run of temporary fence; a centerbeam flatcar loaded with
// lumber; a precast trench drain run with its sump; a self-propelled modular transporter of two
// six-axle lines with its power pack; a wick drain rig with its 25 m mast; a site alarm point;
// and a planetary floor grinder with its dust extractor. Like the other built-in pieces each
// stands on y = 0 with its front facing -Z (+X is its right).

const _m = new Matrix4();

export const PIGGYBACK_SPMT_WICK_ITEMS = [
	{ id: 'truck-piggyback-forklift', name: 'Flatbed truck with piggyback forklift on the tail (24 ft bed, 2.5 t truck-mounted forklift, 3 pallets)', category: 'Vehicles',
		keywords: 'piggyback forklift truck mounted forklift truck-mounted forklift moffett type kooi type rear mounted forklift flatbed delivery truck builders merchant delivery self unloading pallets blocks',
		build: piggybackTruck },
	{ id: 'pile-breaker-ring-600', name: 'Pile breaker, hydraulic ring cropper on a 4-pile group (600 mm / 24 in bored piles, power pack)', category: 'Shoring',
		keywords: 'pile breaker pile cropper hydraulic pile cutter pile head breaking pile trimming cut off level bored piles cfa piles pile group pile cap starter bars cropping ring power pack',
		build: pileBreaker },
	{ id: 'acoustic-barrier-fence-3', name: 'Acoustic barrier, sound blankets on temporary fence (9.1 m run, 3 × 10 ft panels, 1.8 m high)', category: 'Barriers & fencing',
		keywords: 'acoustic barrier noise barrier sound blanket acoustic blanket noise curtain temporary noise fence sound attenuation acoustic panel quilted noise control hoarding neighbours',
		build: () => acousticFence( 3 ), rowLength: 30 * FT },
	{ id: 'centerbeam-flatcar-lumber', name: 'Centerbeam flatcar loaded with lumber (73 ft, 40 wrapped units)', category: 'Rail',
		keywords: 'centerbeam flatcar center beam flat car centre beam lumber car bulkhead flatcar lumber delivery by rail wrapped lumber units wallboard rail car freight car rolling stock',
		build: centerbeamFlatcar },
	{ id: 'trench-drain-10m', name: 'Trench drain, precast channel with ductile iron grates (10 m run, 6 in / 150 mm, sump unit)', category: 'Utilities',
		keywords: 'trench drain channel drain linear drain slot drain grated channel polymer concrete channel catch drain ductile iron grating driveway drain yard drainage surface water sump outlet',
		build: trenchDrain },
	{ id: 'spmt-2x6-axle', name: 'SPMT, self-propelled modular transporter (2 × 6 axle lines, 16.8 m, power pack, cribbing)', category: 'Material handling',
		keywords: 'spmt self propelled modular transporter heavy haul modular trailer axle lines bridge move heavy lift transport module transporter power pack unit ppu cribbing roll in',
		build: spmt },
	{ id: 'wick-drain-rig-25m', name: 'Wick drain rig, prefabricated vertical drains (25 m mast on a 30 t crawler, wick reel)', category: 'Shoring',
		keywords: 'wick drain rig wick drains pvd prefabricated vertical drains band drains mandrel stitcher ground improvement soft clay consolidation preload surcharge vertical drain installation',
		build: wickDrainRig },
	{ id: 'site-alarm-point', name: 'Site alarm point, call point with siren and beacon on a post (3 m to the beacon, weighted base)', category: 'Site services',
		keywords: 'site alarm fire alarm call point break glass siren beacon wireless site alarm emergency alarm evacuation alarm fire point sounder temporary fire alarm',
		build: alarmPoint },
	{ id: 'floor-grinder-planetary', name: 'Concrete floor grinder, walk-behind planetary (32 in) with dust extractor', category: 'Concrete & batching',
		keywords: 'floor grinder concrete grinder planetary grinder diamond grinding polishing floor prep surface preparation dust extractor hepa vacuum polished concrete coating removal',
		build: floorGrinder },
];

const YELLOW = () => mat( 0xf0bc12, { roughness: 0.55, metalness: 0.2 } );
const FRAME = () => mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );
const RAM = () => mat( 0xc9ccce, { roughness: 0.2, metalness: 0.85 } );
const CONCRETE = () => mat( 0xa8a49c, { roughness: 0.95 } );
const TIMBER = () => mat( 0x6b5238, { roughness: 0.95 } );
const BEACON = () => mat( 0xf0a020, { roughness: 0.3, emissive: 0x402800 } );
const LAMP = () => mat( 0xfaf6e0, { roughness: 0.2, emissive: 0x302a10 } );
const TAIL = () => mat( 0xb0201a, { roughness: 0.3, emissive: 0x300808 } );
const HOSE = () => mat( 0x1b1c1d, { roughness: 0.8 } );

// A repeatable scatter: the same numbers on every build.
function random( seed ) {

	let s = seed >>> 0;
	return () => {

		s = ( s * 1664525 + 1013904223 ) >>> 0;
		return s / 4294967296;

	};

}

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

// A 48 × 40 in pallet with a shrink-wrapped load of [ w, h, l ] on it, standing at [ x, y, z ].
function palletLoad( parts, load, [ w, h, l ], [ x, y, z ] ) {

	const pw = 40 * IN;
	const pl = 48 * IN;
	for ( const dx of [ - 1, 0, 1 ] ) parts.box( TIMBER(), [ 0.09, 0.09, pl ], [ x + dx * ( pw / 2 - 0.045 ), y, z ] );
	parts.box( TIMBER(), [ pw, 0.03, pl ], [ x, y + 0.09, z ] );
	parts.box( load, [ w, h, l ], [ x, y + 0.12, z ] );

}

// --- flatbed truck with a piggyback forklift ------------------------------------------------------

// A tandem-axle conventional truck with a 24 ft steel flatbed carrying three pallets of blocks, and
// a 2.5 t truck-mounted forklift hung on its tail the way it travels: its forks in the pockets under
// the back of the bed, its mast up against the tail and its three wheels lifted clear of the road.
function piggybackTruck() {

	const parts = new Parts();
	const frame = FRAME();
	const front = - 6.3;
	const back = 2.9;
	const { cabBack, frameTop } = truck( parts, { colour: 0xe6e4de, front, rear: 1.05, back, axles: 2 } );

	// The bed: a steel deck on crossmembers, a headboard behind the cab, rub rails and stake pockets.
	const b0 = cabBack + 0.15;
	const b1 = back + 0.15;
	const deck = frameTop + 0.14;
	const bed = mat( 0x3b3e41, { roughness: 0.7, metalness: 0.4 } );
	parts.box( frame, [ 2.4, 0.14, b1 - b0 ], [ 0, frameTop, ( b0 + b1 ) / 2 ] );
	parts.box( mat( 0x6b5238, { roughness: 0.9 } ), [ 2.36, 0.04, b1 - b0 - 0.04 ], [ 0, deck, ( b0 + b1 ) / 2 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( bed, [ 0.06, 0.16, b1 - b0 ], [ s * 1.22, frameTop, ( b0 + b1 ) / 2 ] );
		for ( let z = b0 + 0.4; z < b1 - 0.2; z += 0.9 ) parts.box( bed, [ 0.05, 0.12, 0.08 ], [ s * 1.26, frameTop + 0.02, z ] );

	}

	parts.box( bed, [ 2.44, 0.18, 0.08 ], [ 0, frameTop - 0.04, b1 - 0.04 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( TAIL(), [ 0.18, 0.08, 0.03 ], [ s * 1.05, frameTop + 0.02, b1 + 0.005 ] );
	// Headboard: a frame of tube with mesh-like bars.
	const hb = b0 + 0.05;
	for ( const s of [ - 1, 1 ] ) parts.box( bed, [ 0.08, 1.35, 0.08 ], [ s * 1.16, deck, hb ] );
	parts.box( bed, [ 2.4, 0.08, 0.08 ], [ 0, deck + 1.3, hb ] );
	for ( let i = 1; i < 8; i ++ ) parts.box( bed, [ 0.03, 1.3, 0.03 ], [ - 1.16 + i * 0.29, deck, hb ] );

	// Three pallets of concrete blocks on the bed.
	const block = mat( 0x9d9b95, { roughness: 0.95 } );
	[ b0 + 0.95, b0 + 2.45, b0 + 3.95 ].forEach( z => palletLoad( parts, block, [ 1.0, 0.85, 1.2 ], [ 0, deck + 0.04, z ] ) );

	// Fork pockets under the back of the bed, either side of the frame rails.
	const pocketY = frameTop - 0.2;
	for ( const s of [ - 1, 1 ] ) parts.box( bed, [ 0.22, 0.2, 1.3 ], [ s * 0.62, pocketY, b1 - 0.7 ] );

	// The forklift, hung on the tail: mast against the back of the bed, chassis behind it.
	const paint = mat( 0xd8461b, { roughness: 0.5, metalness: 0.2 } );
	const lift = 0.28; // its tyres clear of the road
	const mz = b1 + 0.18;
	// Mast: two uprights, cross ties, the carriage and the forks running forward into the pockets.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( frame, [ 0.12, 2.15, 0.16 ], [ s * 0.55, lift + 0.12, mz ] );
		parts.box( STEEL(), [ 0.12, 0.06, 1.25 ], [ s * 0.62, pocketY + 0.05, b1 - 0.62 ] );
		parts.box( STEEL(), [ 0.12, 0.6, 0.06 ], [ s * 0.62, pocketY + 0.05, b1 + 0.05 ] );

	}

	for ( const y of [ lift + 0.25, lift + 1.2, lift + 2.2 ] ) parts.box( frame, [ 1.22, 0.1, 0.12 ], [ 0, y, mz ] );
	parts.box( frame, [ 1.4, 0.45, 0.08 ], [ 0, pocketY - 0.1, b1 + 0.07 ] );
	parts.rod( RAM(), [ 0, lift + 0.3, mz + 0.1 ], [ 0, lift + 1.9, mz + 0.1 ], 0.05, 10 );
	// Chassis: the U frame round the mast, the front wheels either side of it, the rear steer wheel.
	const c0 = mz + 0.1;
	const c1 = c0 + 1.6;
	const W = 2.1;
	for ( const s of [ - 1, 1 ] ) parts.box( paint, [ 0.22, 0.42, c1 - c0 ], [ s * ( W / 2 - 0.21 ), lift + 0.4, ( c0 + c1 ) / 2 ] );
	parts.box( paint, [ W - 0.2, 0.4, 0.45 ], [ 0, lift + 0.42, c1 - 0.25 ] );
	for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * ( W / 2 - 0.13 ), c0 + 0.3, 0.32, 0.26, s, { y: lift + 0.32 } );
	parts.box( frame, [ 0.3, 0.3, 0.35 ], [ 0, lift + 0.55, c1 - 0.15 ] );
	roadWheel( parts, 0, c1 - 0.1, 0.28, 0.24, 1, { y: lift + 0.28 } );
	// The engine cover on the right, the operator's seat and controls on the left, an overhead guard.
	parts.box( paint, [ 0.55, 0.65, 1.0 ], [ 0.62, lift + 0.82, c0 + 0.6 ] );
	parts.box( mat( 0x2b2d2f, { roughness: 0.5 } ), [ 0.3, 0.2, 0.02 ], [ 0.62, lift + 1.15, c0 + 0.09 ] );
	parts.box( BLACK(), [ 0.48, 0.1, 0.45 ], [ - 0.45, lift + 0.95, c0 + 0.85 ] );
	parts.box( BLACK(), [ 0.48, 0.5, 0.08 ], [ - 0.45, lift + 1.0, c0 + 1.1 ] );
	parts.box( paint, [ 0.5, 0.45, 0.4 ], [ - 0.45, lift + 0.82, c0 + 0.32 ] );
	parts.rod( BLACK(), [ - 0.45, lift + 1.27, c0 + 0.4 ], [ - 0.45, lift + 1.45, c0 + 0.6 ], 0.02, 6 );
	parts.rod( BLACK(), [ - 0.6, lift + 1.45, c0 + 0.6 ], [ - 0.3, lift + 1.45, c0 + 0.6 ], 0.025, 8 );
	const roof = lift + 2.3;
	for ( const s of [ - 1, 1 ] ) for ( const z of [ c0 + 0.25, c1 - 0.15 ] ) parts.box( frame, [ 0.06, roof - lift - 0.82, 0.06 ], [ s * 0.85, lift + 0.82, z ] );
	parts.box( frame, [ 1.8, 0.06, c1 - c0 - 0.3 ], [ 0, roof, ( c0 + c1 ) / 2 + 0.05 ] );
	parts.cylinder( BEACON(), 0.07, 0.14, [ 0.75, roof + 0.06, c1 - 0.3 ], 12 );
	for ( const s of [ - 1, 1 ] ) parts.box( LAMP(), [ 0.15, 0.1, 0.04 ], [ s * 0.75, roof - 0.1, c0 + 0.22 ] );

	return parts.build();

}

// --- pile breaker --------------------------------------------------------------------------------

// Four 600 mm bored piles at 1.8 m centres, poured high and standing 1.2 m out of the working
// platform: two still whole, one with the ring cropper clamped round it (eight hydraulic segments,
// each pushing a chisel in), and one already cropped to cut-off with its starter bars showing. The
// cropped head lies on its side, and the power pack stands beside, its hoses to the ring.
function pileBreaker() {

	const parts = new Parts();
	const pile = CONCRETE();
	const r = 0.3;
	const c = 0.9;
	const bar = mat( 0x6b4a32, { roughness: 0.6, metalness: 0.5 } );

	// The whole piles (front left, back right), the one in the cropper (front right).
	for ( const [ x, z ] of [ [ - c, - c ], [ c, c ], [ c, - c ] ] ) parts.cylinder( pile, r, 1.2, [ x, 0, z ], 24 );
	// The cropped pile (back left): at cut-off, its cage's bars standing out.
	parts.cylinder( pile, r, 0.25, [ - c, 0, c ], 24 );
	parts.cylinder( mat( 0xbab6ad, { roughness: 1 } ), r - 0.01, 0.01, [ - c, 0.25, c ], 24 );
	for ( let i = 0; i < 10; i ++ ) {

		const a = i / 10 * Math.PI * 2;
		parts.rod( bar, [ - c + Math.cos( a ) * 0.22, 0.25, c + Math.sin( a ) * 0.22 ], [ - c + Math.cos( a ) * 0.22, 1.25, c + Math.sin( a ) * 0.22 ], 0.0125, 6 );

	}

	// The broken-off head on its side, rough at the bottom, with bar ends where it was cut.
	parts.rod( pile, [ - 2.6, r, 0.2 ], [ - 2.6, r, 1.15 ], r, 20 );
	parts.rod( mat( 0xbab6ad, { roughness: 1 } ), [ - 2.6, r, 0.19 ], [ - 2.6, r, 0.2 ], r - 0.02, 20 );

	// The cropper: eight segments in a ring round the front right pile, linked, with lifting eyes.
	const paint = YELLOW();
	const frame = FRAME();
	const [ px, pz ] = [ c, - c ];
	const y0 = 0.62;
	const segments = 8;
	for ( let i = 0; i < segments; i ++ ) {

		const a = ( i + 0.5 ) / segments * Math.PI * 2;
		const [ ca, sa ] = [ Math.cos( a ), Math.sin( a ) ];
		const ry = - a;
		parts.block( paint, [ 0.42, 0.42, 0.34 ], [ px + ca * 0.55, y0 + 0.21, pz + sa * 0.55 ], [ 0, ry, 0 ] );
		parts.block( frame, [ 0.12, 0.1, 0.36 ], [ px + ca * 0.29, y0 + 0.21, pz + sa * 0.29 ], [ 0, ry, 0 ] );
		parts.block( frame, [ 0.1, 0.3, 0.12 ], [ px + ca * 0.79, y0 + 0.21, pz + sa * 0.79 ], [ 0, ry, 0 ] );
		parts.rod( STEEL(), [ px + ca * 0.55, y0 + 0.42, pz + sa * 0.55 ], [ px + ca * 0.55, y0 + 0.5, pz + sa * 0.55 ], 0.03, 6 );
		// The link pins between neighbouring segments.
		const b = ( i + 1 ) / segments * Math.PI * 2;
		parts.cylinder( frame, 0.05, 0.46, [ px + Math.cos( b ) * 0.66, y0 - 0.02, pz + Math.sin( b ) * 0.66 ], 10 );

	}

	// The power pack, with its hoses looping over to the ring.
	const pack = mat( 0x2f6db0, { roughness: 0.5, metalness: 0.2 } );
	const pkx = 2.9;
	const pkz = - 0.2;
	parts.box( frame, [ 1.0, 0.1, 1.4 ], [ pkx, 0, pkz ] );
	parts.box( pack, [ 0.9, 0.9, 1.3 ], [ pkx, 0.1, pkz ] );
	parts.box( mat( 0x1d1f21, { roughness: 0.6 } ), [ 0.02, 0.5, 0.7 ], [ pkx - 0.46, 0.3, pkz ] );
	parts.rod( frame, [ pkx + 0.2, 1.0, pkz + 0.4 ], [ pkx + 0.2, 1.35, pkz + 0.4 ], 0.04, 8 );
	parts.box( frame, [ 0.8, 0.06, 0.06 ], [ pkx, 1.15, pkz - 0.6 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.05, 0.15, 0.05 ], [ pkx + s * 0.38, 1.0, pkz - 0.6 ] );
	for ( const dz of [ - 0.08, 0.08 ] ) parts.path( HOSE(), [ [ pkx - 0.45, 0.7, pkz + dz ], [ pkx - 0.8, 0.5, pkz + dz ], [ 2.1, 0.03, - 0.6 + dz ], [ 1.65, 0.03, - 0.85 + dz ], [ px + 0.78, y0 + 0.1, pz + dz ] ], 0.025, 8 );

	return parts.build();

}

// --- acoustic barrier ----------------------------------------------------------------------------

// A run of 10 × 6 ft temporary fence panels on rubber feet with braces behind, each faced with a
// quilted acoustic blanket hung on the front (-Z) from eyelets along the top rail, its seams
// stitched in squares, and a printed warning panel in the middle of the run.
function acousticFence( panels = 3 ) {

	const parts = new Parts();
	const width = 10 * FT;
	const height = 6 * FT;
	const lift = 0.08;
	const length = panels * width;
	const tube = GALVANISED();
	const x0 = - length / 2;
	const blanket = mat( 0x3f4a3a, { roughness: 0.95 } );
	const seam = mat( 0x2c3429, { roughness: 0.95 } );

	for ( let i = 0; i < panels; i ++ ) {

		const a = x0 + i * width + 0.03;
		const b = a + width - 0.06;
		for ( const x of [ a, b ] ) parts.rod( tube, [ x, lift, 0 ], [ x, lift + height, 0 ], 0.02, 8 );
		for ( const y of [ lift, lift + height ] ) parts.rod( tube, [ a, y, 0 ], [ b, y, 0 ], 0.02, 8 );

		// The blanket, 40 mm thick, hung just in front of the mesh, its quilting lines and eyelets.
		const bx = ( a + b ) / 2;
		const bw = width - 0.04;
		const bh = height - 0.04;
		const front = - 0.065;
		parts.box( blanket, [ bw, bh, 0.04 ], [ bx, lift + 0.02, front + 0.02 ] );
		for ( let k = 1; k < 4; k ++ ) parts.box( seam, [ 0.012, bh, 0.004 ], [ a + 0.02 + k * bw / 4, lift + 0.02, front - 0.001 ] );
		for ( let k = 1; k < 3; k ++ ) parts.box( seam, [ bw, 0.012, 0.004 ], [ bx, lift + 0.02 + k * bh / 3, front - 0.001 ] );
		for ( let t = 0; t < 7; t ++ ) {

			const x = a + 0.12 + t * ( width - 0.3 ) / 6;
			parts.rod( STEEL(), [ x, lift + height - 0.06, front - 0.002 ], [ x, lift + height - 0.06, front - 0.006 ], 0.018, 8 );
			parts.box( BLACK(), [ 0.01, 0.1, 0.07 ], [ x, lift + height - 0.08, - 0.03 ] );

		}

	}

	// The warning panel on the middle blanket.
	sign( parts, 'acoustic-barrier-sign', [ 512, 256 ], lettering( [ [ 'ACOUSTIC BARRIER', 42 ], [ 'NOISE CONTROL', 38 ] ], { bg: '#f3f1ea', fg: '#1d3a2a' } ), [ 1.0, 0.5 ], [ x0 + length / 2, lift + 1.1, - 0.071 ] );

	// Feet and clamps at each joint; a brace stay behind every joint, on a foot of its own.
	for ( let i = 0; i <= panels; i ++ ) {

		const x = x0 + i * width;
		parts.box( RUBBER(), [ 0.2, 0.12, 0.6 ], [ x, 0, 0 ] );
		for ( const y of [ 0.5, lift + height - 0.3 ] ) parts.box( STEEL(), [ 0.12, 0.06, 0.06 ], [ x, y, 0 ] );
		parts.rod( tube, [ x, lift + height - 0.25, 0.03 ], [ x, 0.12, 1.2 ], 0.017, 6 );
		parts.rod( tube, [ x, 0.12, 0.25 ], [ x, 0.12, 1.2 ], 0.017, 6 );
		parts.box( RUBBER(), [ 0.2, 0.12, 0.6 ], [ x, 0, 1.0 ] );

	}

	return parts.build();

}

// --- centerbeam flatcar --------------------------------------------------------------------------

// A 73 ft centerbeam flatcar, about 80 ft over the couplers: a deck 10 ft wide 41 in over the rail,
// full-height bulkheads at the ends and the open centre beam truss along the middle, 15 ft high,
// with wrapped lumber units stacked five high either side of it, leaning in on the sloped deck,
// held by straps from the top chord. On the freight trucks the other cars use.
function centerbeamFlatcar() {

	const parts = new Parts();
	const steel = mat( 0x5d3a2c, { roughness: 0.7, metalness: 0.35 } );
	const dark = mat( 0x2a2c2e, { roughness: 0.75, metalness: 0.3 } );
	const wrap = mat( 0xeeeeea, { roughness: 0.55 } );
	const stripe = mat( 0x2f5d8a, { roughness: 0.55 } );
	const end = mat( 0xc8a878, { roughness: 0.9 } );
	const deckLen = 73 * FT;
	const half = deckLen / 2;
	const deckY = 41 * IN;
	const W = 10 * FT;
	const beamTop = deckY + 14.5 * FT;

	freightTrucks( parts, 30.5 * FT );

	// Centre sill and the deck with its side sills; couplers and end platforms.
	parts.box( dark, [ 0.6, 0.55, deckLen ], [ 0, deckY - 0.7, 0 ] );
	parts.box( steel, [ W, 0.12, deckLen ], [ 0, deckY - 0.12, 0 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( steel, [ 0.1, 0.35, deckLen ], [ s * ( W / 2 - 0.05 ), deckY - 0.35, 0 ] );
	for ( const s of [ - 1, 1 ] ) {

		const z = s * ( half + 0.45 );
		parts.box( dark, [ 0.3, 0.3, 0.9 ], [ 0, 0.75, z ] );
		parts.box( dark, [ 0.36, 0.34, 0.22 ], [ 0, 0.73, s * ( half + 0.95 ) ] );
		parts.box( mat( 0x55595c, { roughness: 0.6, metalness: 0.5 } ), [ W - 0.3, 0.05, 0.6 ], [ 0, deckY - 0.17, s * ( half + 0.2 ) ] );

	}

	// Bulkheads: posts and plate at each end, as high as the beam.
	for ( const s of [ - 1, 1 ] ) {

		const z = s * ( half - 0.1 );
		parts.box( steel, [ W, beamTop - deckY, 0.12 ], [ 0, deckY, z ] );
		for ( const x of [ - W / 2 + 0.1, - 0.25, 0.25, W / 2 - 0.1 ] ) parts.box( dark, [ 0.18, beamTop - deckY + 0.05, 0.2 ], [ x, deckY, z + s * 0.1 ] );
		for ( let k = 1; k < 5; k ++ ) parts.box( dark, [ W, 0.1, 0.15 ], [ 0, deckY + k * ( beamTop - deckY ) / 5, z + s * 0.08 ] );

	}

	// The centre beam: a top chord and a deep truss of posts and diagonals down to the deck.
	parts.box( steel, [ 0.5, 0.35, deckLen - 0.2 ], [ 0, beamTop - 0.35, 0 ] );
	const bays = 12;
	const step = ( deckLen - 0.2 ) / bays;
	for ( let i = 0; i <= bays; i ++ ) {

		const z = - half + 0.1 + i * step;
		parts.box( dark, [ 0.25, beamTop - deckY - 0.35, 0.2 ], [ 0, deckY, z ] );
		if ( i < bays ) {

			const [ za, zb ] = i % 2 ? [ z, z + step ] : [ z + step, z ];
			parts.rod( dark, [ 0, deckY + 0.1, za ], [ 0, beamTop - 0.4, zb ], 0.08, 6 );

		}

	}

	// The lumber: four units long and five high each side, white wrap with a blue band, end grain
	// showing at the open ends; tilted 2° in towards the beam.
	const unitL = 16 * FT;
	const unitW = W / 2 - 0.25;
	const unitH = 30 * IN;
	const gap = ( deckLen - 0.3 - 4 * unitL ) / 3;
	for ( const s of [ - 1, 1 ] ) {

		const tilt = s * 0.035;
		const xc = s * ( 0.15 + unitW / 2 + 0.02 );
		for ( let row = 0; row < 4; row ++ ) {

			const z = - half + 0.15 + unitL / 2 + row * ( unitL + gap );
			for ( let level = 0; level < 5; level ++ ) {

				const y = deckY + 0.1 + level * ( unitH + 0.1 ) + unitH / 2;
				const x = xc - s * ( y - deckY ) * 0.035;
				parts.block( wrap, [ unitW, unitH, unitL - 0.4 ], [ x, y, z ], [ 0, 0, tilt ] );
				parts.block( end, [ unitW - 0.04, unitH - 0.04, 0.2 ], [ x, y, z - unitL / 2 + 0.1 ], [ 0, 0, tilt ] );
				parts.block( end, [ unitW - 0.04, unitH - 0.04, 0.2 ], [ x, y, z + unitL / 2 - 0.1 ], [ 0, 0, tilt ] );
				parts.block( stripe, [ unitW + 0.004, 0.08, unitL - 0.42 ], [ x, y + unitH * 0.2, z ], [ 0, 0, tilt ] );
				// Dunnage between the levels.
				for ( const dz of [ - unitL / 3, 0, unitL / 3 ] ) parts.block( TIMBER(), [ unitW, 0.1, 0.1 ], [ x + s * 0.002, y - unitH / 2 - 0.05, z + dz ], [ 0, 0, tilt ] );

			}

			// Straps from the top chord down over the stack to the winches on the side sill.
			for ( const dz of [ - unitL / 4, unitL / 4 ] ) {

				const top = [ s * 0.26, beamTop - 0.3, z + dz ];
				const corner = [ s * ( 0.15 + unitW + 0.06 ), deckY + 0.1 + 4 * ( unitH + 0.1 ), z + dz ];
				const foot = [ s * ( W / 2 + 0.02 ), deckY - 0.2, z + dz ];
				parts.path( mat( 0xd8a020, { roughness: 0.7 } ), [ top, [ s * 0.3, corner[ 1 ] + 0.02, z + dz ], corner, foot ], 0.02, 4 );
				parts.box( dark, [ 0.12, 0.2, 0.2 ], [ s * ( W / 2 + 0.04 ), deckY - 0.45, z + dz ] );

			}

		}

	}

	// Made-up reporting marks on the side sills.
	for ( const s of [ - 1, 1 ] ) {

		const sx = s * ( W / 2 + 0.003 );
		parts.add( drawn( 'centerbeam-marks', [ 512, 64 ], lettering( [ [ 'XCBX 70512', 40 ] ], { bg: '#5d3a2c', fg: '#f2efe6' } ) ), new PlaneGeometry( 1.8, 0.24 ), _m.makeRotationY( s * Math.PI / 2 ).setPosition( sx, deckY - 0.2, - half + 2.5 ) );

	}

	return parts.build();

}

// --- trench drain --------------------------------------------------------------------------------

// A 10 m run of precast channel along x, 6 in clear, in its concrete surround finished level with
// the paving: one-metre units with ductile iron slotted grates, a sump unit with a silt bucket at
// the right-hand end and an end cap at the left; one more unit lies beside, its grate off on the
// ground, showing the channel's sloped invert.
function trenchDrain() {

	const parts = new Parts();
	const surround = mat( 0xb3afa6, { roughness: 0.95 } );
	const channel = mat( 0x6f7275, { roughness: 0.8 } );
	const grate = mat( 0x1f2122, { roughness: 0.6, metalness: 0.6 } );
	const length = 10;
	const x0 = - length / 2;
	const w = 0.25; // channel's outer width
	const top = 0.06;

	// The concrete surround strip and the channel's top edges along it.
	parts.box( surround, [ length + 0.8, top, 0.7 ], [ 0.2, 0, 0 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( mat( 0x8c9093, { roughness: 0.4, metalness: 0.7 } ), [ length, 0.006, 0.02 ], [ 0, top, s * ( w / 2 - 0.01 ) ] );
	// Grates, one per metre, with their slots and the joints between.
	for ( let i = 0; i < length; i ++ ) {

		const cx = x0 + i + 0.5;
		parts.box( grate, [ 0.995, 0.006, w - 0.04 ], [ cx, top, 0 ] );
		for ( let k = 0; k < 10; k ++ ) parts.box( mat( 0x0b0c0c, { roughness: 1 } ), [ 0.06, 0.002, 0.13 ], [ cx - 0.43 + k * 0.096, top + 0.006, 0 ] );

	}

	// End cap at the left, the sump at the right: a square cover over a larger box.
	parts.box( channel, [ 0.05, 0.004, w ], [ x0 - 0.025, top, 0 ] );
	const sx = length / 2 + 0.25;
	parts.box( channel, [ 0.5, 0.01, 0.5 ], [ sx, top, 0 ] );
	parts.box( grate, [ 0.42, 0.008, 0.42 ], [ sx, top + 0.01, 0 ] );
	for ( let k = 0; k < 6; k ++ ) parts.box( mat( 0x0b0c0c, { roughness: 1 } ), [ 0.04, 0.002, 0.3 ], [ sx - 0.17 + k * 0.068, top + 0.018, 0 ] );

	// The spare unit beside the run: its U section with sloped invert, the grate leaning on it.
	const ux = 1.5;
	const uz = - 0.9;
	parts.box( channel, [ 1.0, 0.04, w ], [ ux, 0, uz ] );
	for ( const s of [ - 1, 1 ] ) parts.box( channel, [ 1.0, 0.3, 0.035 ], [ ux, 0, uz + s * ( w / 2 - 0.0175 ) ] );
	parts.block( channel, [ 1.0, 0.03, w - 0.07 ], [ ux, 0.07, uz ], [ 0, 0, - 0.04 ] );
	parts.box( grate, [ 0.995, 0.012, w - 0.04 ], [ ux + 0.1, 0, uz - 0.4 ] );
	for ( let k = 0; k < 10; k ++ ) parts.box( mat( 0x0b0c0c, { roughness: 1 } ), [ 0.06, 0.002, 0.13 ], [ ux - 0.33 + k * 0.096, 0.012, uz - 0.4 ] );

	return parts.build();

}

// --- self-propelled modular transporter ----------------------------------------------------------

// Two six-axle-line modules coupled end to end, 16.8 m long and 2.43 m wide, the deck at its 1.5 m
// travel height: under every axle line two pendulum bogies on their turntables and suspension
// cylinders, four tyres each. The power pack unit hangs on the back end with its handrail; four
// timber crib stacks and two spreader beams on the deck wait for the load.
function spmt() {

	const parts = new Parts();
	const paint = mat( 0xe8781e, { roughness: 0.5, metalness: 0.25 } );
	const frame = FRAME();
	const ram = RAM();
	const W = 2.43;
	const deck = 1.5;
	const pitch = 1.4;
	const lines = 12;
	const length = lines * pitch;
	const half = length / 2;
	const r = 0.36;

	// Deck: two module boxes with the coupling joint between them, and lashing points along the sides.
	for ( const s of [ - 1, 1 ] ) {

		const zc = s * half / 2;
		parts.box( paint, [ W, 0.6, half - 0.04 ], [ 0, deck - 0.6, zc ] );
		parts.box( mat( 0x3b3e41, { roughness: 0.6, metalness: 0.5 } ), [ W - 0.04, 0.012, half - 0.08 ], [ 0, deck, zc ] );

	}

	parts.box( frame, [ W - 0.3, 0.4, 0.1 ], [ 0, deck - 0.5, 0 ] );
	for ( let i = 0; i < 12; i ++ ) for ( const s of [ - 1, 1 ] ) parts.rod( STEEL(), [ s * ( W / 2 + 0.005 ), deck - 0.15, - half + 0.7 + i * pitch ], [ s * ( W / 2 + 0.04 ), deck - 0.15, - half + 0.7 + i * pitch ], 0.04, 8 );

	// Axle lines: a turntable and suspension cylinder down to each bogie, its beam and four tyres.
	for ( let i = 0; i < lines; i ++ ) {

		const z = - half + pitch / 2 + i * pitch;
		for ( const bx of [ - 0.6, 0.6 ] ) {

			parts.cylinder( frame, 0.32, 0.08, [ bx, deck - 0.68, z ], 20 );
			parts.cylinder( frame, 0.13, 0.25, [ bx, deck - 0.93, z ], 14 );
			parts.cylinder( ram, 0.09, 0.1, [ bx, deck - 1.03, z ], 12 );
			parts.box( frame, [ 0.95, 0.18, 0.36 ], [ bx, r - 0.05, z ] );
			parts.box( frame, [ 0.3, 0.12, 0.3 ], [ bx, r + 0.13, z ] );
			for ( const dx of [ - 0.33, - 0.11, 0.11, 0.33 ] ) roadWheel( parts, bx + dx, z, r, 0.2, Math.sign( bx + dx ), { rim: 0x8e9194 } );

		}

	}

	// Power pack at the back end: frame, enclosure with grilles, exhaust, handrail and lamps.
	const p0 = half + 0.1;
	const p1 = p0 + 2.0;
	parts.box( frame, [ W, 0.2, p1 - p0 + 0.1 ], [ 0, 0.55, ( p0 + p1 ) / 2 - 0.05 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.15, 0.6, 0.4 ], [ s * 0.9, 0.75, p0 ] );
	parts.box( paint, [ W - 0.1, 1.5, p1 - p0 - 0.3 ], [ 0, 0.75, ( p0 + p1 ) / 2 + 0.05 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( mat( 0x1d1f21, { roughness: 0.6 } ), [ 0.02, 0.8, 1.0 ], [ s * ( W / 2 - 0.04 ), 1.0, ( p0 + p1 ) / 2 + 0.05 ] );
		parts.box( TAIL(), [ 0.2, 0.1, 0.03 ], [ s * 0.95, 0.85, p1 - 0.08 ] );
		parts.box( LAMP(), [ 0.15, 0.1, 0.03 ], [ s * 0.95, 1.05, p1 - 0.08 ] );

	}

	parts.rod( frame, [ 0.8, 2.25, p0 + 1.2 ], [ 0.8, 2.65, p0 + 1.2 ], 0.05, 8 );
	for ( const s of [ - 1, 1 ] ) parts.path( GALVANISED(), [ [ s * 1.15, 2.25, p0 + 0.2 ], [ s * 1.15, 2.85, p0 + 0.2 ], [ s * 1.15, 2.85, p1 - 0.3 ], [ s * 1.15, 2.25, p1 - 0.3 ] ], 0.02, 6 );
	parts.cylinder( BEACON(), 0.07, 0.14, [ - 0.8, 2.25, p1 - 0.5 ], 12 );
	// The remote control box on its cable, hung on the handrail.
	parts.box( mat( 0xf2b200, { roughness: 0.5 } ), [ 0.25, 0.3, 0.12 ], [ 1.25, 2.3, p0 + 1.0 ] );

	// Cribbing: four stacks of 6 × 6 in timbers, alternate layers crossed, and two spreader beams.
	const crib = 6 * IN;
	for ( const z of [ - 5.6, - 2.4, 2.4, 5.6 ] ) {

		for ( let layer = 0; layer < 4; layer ++ ) {

			const y = deck + 0.012 + layer * crib;
			if ( layer % 2 ) for ( const dz of [ - 0.45, - 0.15, 0.15, 0.45 ] ) parts.box( TIMBER(), [ 1.6, crib, crib ], [ 0, y, z + dz ] );
			else for ( const dx of [ - 0.6, - 0.2, 0.2, 0.6 ] ) parts.box( TIMBER(), [ crib, crib, 1.2 ], [ dx, y, z ] );

		}

	}

	for ( const z of [ - 4.0, 4.0 ] ) {

		const y = deck + 0.012 + 4 * crib;
		parts.box( frame, [ 0.3, 0.6, 4.5 ], [ - 0.5, y, z ] );
		parts.box( frame, [ 0.3, 0.6, 4.5 ], [ 0.5, y, z ] );

	}

	return parts.build();

}

// --- wick drain rig ------------------------------------------------------------------------------

// A 30 t crawler carrier with the wick drain mast hung off its front: a 25 m box lattice with the
// mandrel down its middle, driven by a winch and chains, the top sheave carrying the wick over from
// the reel on the side of the mast; the mast's foot plate on the ground, a boom from the front of
// the house and two side stays holding it plumb.
function wickDrainRig() {

	const parts = new Parts();
	const paint = YELLOW();
	const frame = FRAME();
	const mastPaint = mat( 0x2f6db0, { roughness: 0.55, metalness: 0.3 } );

	// Carrier: tracks, the house with the counterweight, the cab on the left front.
	tracks( parts, { length: 4.9, width: 3.4, shoe: 0.7, height: 1.0 }, 0, 0.6 );
	parts.cylinder( frame, 1.0, 0.15, [ 0, 1.0, 0.6 ], 28 );
	const base = 1.15;
	parts.box( paint, [ 3.0, 0.3, 3.9 ], [ 0, base, 0.85 ] );
	parts.box( paint, [ 1.7, 1.15, 2.6 ], [ 0.62, base + 0.3, 1.45 ] );
	parts.box( paint, [ 3.0, 1.1, 0.7 ], [ 0, base + 0.05, 2.6 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.7 } ), [ 1.4, 0.02, 1.0 ], [ 0.62, base + 1.45, 1.6 ] );
	parts.cylinder( STEEL(), 0.06, 0.7, [ 1.25, base + 1.45, 0.7 ], 10 );
	parts.cylinder( BEACON(), 0.08, 0.15, [ 1.0, base + 1.15, 2.6 ], 12 );
	cab( parts, [ 1.0, 1.7, 1.8 ], [ - 0.9, base + 0.3, - 0.05 ], paint );
	parts.box( LAMP(), [ 0.2, 0.12, 0.05 ], [ - 0.9, base + 2.05, - 0.98 ] );

	// The mast: four chords on a 0.7 m square, laced, its foot plate on the ground at z = mz.
	const mz = - 3.2;
	const h = 25;
	const a = 0.35;
	parts.box( frame, [ 1.3, 0.12, 1.3 ], [ 0, 0, mz ] );
	parts.box( mastPaint, [ 0.9, 0.35, 0.9 ], [ 0, 0.12, mz ] );
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.box( mastPaint, [ 0.09, h - 0.45, 0.09 ], [ sx * a, 0.45, mz + sz * a ] );
	for ( let y = 0.45, k = 0; y < h; y += 0.7, k ++ ) {

		for ( const sx of [ - 1, 1 ] ) {

			parts.box( mastPaint, [ 0.05, 0.05, 2 * a ], [ sx * a, y, mz ] );
			parts.rod( mastPaint, [ sx * a, y, mz + ( k % 2 ? - a : a ) ], [ sx * a, Math.min( h, y + 0.7 ), mz + ( k % 2 ? a : - a ) ], 0.022, 5 );

		}

		for ( const sz of [ - 1, 1 ] ) {

			parts.box( mastPaint, [ 2 * a, 0.05, 0.05 ], [ 0, y, mz + sz * a ] );
			parts.rod( mastPaint, [ k % 2 ? - a : a, y, mz + sz * a ], [ k % 2 ? a : - a, Math.min( h, y + 0.7 ), mz + sz * a ], 0.022, 5 );

		}

	}

	// Mast head: the winch, the top sheave and its guard.
	parts.box( mastPaint, [ 0.95, 0.4, 0.95 ], [ 0, h - 0.1, mz ] );
	parts.rod( frame, [ - 0.15, h + 0.75, mz ], [ 0.15, h + 0.75, mz ], 0.45, 20 );
	parts.box( mastPaint, [ 0.06, 0.6, 1.0 ], [ 0.2, h + 0.3, mz ] );
	parts.box( mastPaint, [ 0.06, 0.6, 1.0 ], [ - 0.2, h + 0.3, mz ] );
	parts.box( frame, [ 0.8, 0.6, 0.7 ], [ 0, h - 1.6, mz + 0.75 ] );
	// The mandrel, its drive chains and the anchor plate under it.
	parts.box( STEEL(), [ 0.06, h - 1.6, 0.14 ], [ 0, 0.47, mz ] );
	for ( const sx of [ - 0.12, 0.12 ] ) parts.box( BLACK(), [ 0.03, h - 2.0, 0.03 ], [ sx, 0.47, mz - 0.1 ] );
	parts.box( frame, [ 0.25, 0.25, 0.2 ], [ 0, 8.0, mz ] );

	// The wick reel on its arm on the left of the mast, and the strip up to the top sheave.
	const reelY = 2.0;
	parts.box( frame, [ 0.7, 0.1, 0.1 ], [ - a - 0.35, reelY, mz ] );
	parts.rod( mat( 0x24272a, { roughness: 0.6 } ), [ - a - 0.85, reelY, mz ], [ - a - 0.55, reelY, mz ], 0.65, 24 );
	for ( const dx of [ - 0.87, - 0.53 ] ) parts.rod( frame, [ - a + dx - 0.02, reelY, mz ], [ - a + dx + 0.02, reelY, mz ], 0.7, 24 );
	parts.rod( frame, [ - a - 0.9, reelY, mz ], [ - a - 0.2, reelY, mz ], 0.05, 8 );
	parts.box( mat( 0x24272a, { roughness: 0.6 } ), [ 0.1, h + 0.75 - reelY - 0.6, 0.008 ], [ - a - 0.06, reelY + 0.6, mz - a - 0.08 ] );

	// Boom from the front of the house to the mast at 7 m, and two side stays to it at 12 m.
	const footY = base + 0.7;
	const footZ = - 0.9;
	const headY = 7.0;
	const len = Math.hypot( headY - footY, mz + a - footZ );
	parts.block( paint, [ 0.5, 0.6, len ], [ 0, ( footY + headY ) / 2, ( footZ + mz + a ) / 2 ], [ Math.atan2( headY - footY, footZ - ( mz + a ) ), 0, 0 ] );
	parts.box( paint, [ 1.0, 0.5, 0.4 ], [ 0, headY - 0.25, mz + a + 0.2 ] );
	// The boom's rams either side of it, from the front of the house to its middle.
	const mid = ( - 1.8 - footZ ) / ( mz + a - footZ );
	for ( const s of [ - 1, 1 ] ) {

		const top = [ s * 0.36, footY + mid * ( headY - footY ), - 1.8 ];
		parts.rod( RAM(), [ s * 0.36, base + 0.35, - 0.6 ], top, 0.07, 10 );
		parts.rod( frame, [ s * 0.36, base + 0.35, - 0.6 ], [ s * 0.36, base + 1.3, - 1.0 ], 0.1, 10 );
		parts.box( frame, [ 0.12, 0.25, 0.25 ], [ s * 0.31, top[ 1 ] - 0.12, - 1.8 ] );

	}

	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ s * 1.3, base + 1.0, 1.9 ], [ s * a, 12, mz + a ], 0.08, 8 );

	return parts.build();

}

// --- site alarm point ----------------------------------------------------------------------------

// A battery-powered site alarm on a 2.5 m galvanised post in a weighted base: the red call point
// cabinet with its break-glass button at chest height, the siren horn and red beacon on top, a
// battery box low down and the fire point sign.
function alarmPoint() {

	const parts = new Parts();
	const red = mat( 0xc21d1d, { roughness: 0.45 } );
	const post = GALVANISED();

	// Base: a black weighted plastic base with the post socket.
	parts.cylinder( mat( 0x1d1f21, { roughness: 0.8 } ), 0.32, 0.12, [ 0, 0, 0 ], 24, 0.28 );
	parts.box( mat( 0x1d1f21, { roughness: 0.8 } ), [ 0.22, 0.2, 0.22 ], [ 0, 0.12, 0 ] );
	parts.cylinder( post, 0.03, 2.5, [ 0, 0.12, 0 ], 12 );

	// The call point cabinet, its button, and the sign above it.
	parts.box( red, [ 0.26, 0.3, 0.1 ], [ 0, 1.3, - 0.08 ] );
	parts.box( mat( 0xf3f1ea, { roughness: 0.4 } ), [ 0.12, 0.12, 0.01 ], [ 0, 1.39, - 0.135 ] );
	parts.cylinder( red, 0.025, 0.01, [ 0, 1.45, - 0.14 ], 12 );
	parts.box( red, [ 0.3, 0.12, 0.12 ], [ 0, 1.62, - 0.08 ] );
	sign( parts, 'site-alarm-sign', [ 256, 256 ], lettering( [ [ 'FIRE', 60 ], [ 'ALARM', 50 ], [ 'CALL POINT', 32 ] ], { bg: '#c21d1d', fg: '#ffffff' } ), [ 0.36, 0.36 ], [ 0, 1.95, - 0.047 ] );
	parts.box( mat( 0xc21d1d, { roughness: 0.45 } ), [ 0.38, 0.38, 0.01 ], [ 0, 1.76, - 0.04 ] );

	// Battery box low on the post.
	parts.box( mat( 0x2d2f31, { roughness: 0.6 } ), [ 0.3, 0.35, 0.22 ], [ 0, 0.4, - 0.14 ] );

	// Siren horn and beacon on the top.
	parts.box( post, [ 0.12, 0.06, 0.12 ], [ 0, 2.6, 0 ] );
	parts.cylinder( red, 0.09, 0.14, [ 0, 2.66, 0 ], 16 );
	parts.rod( red, [ 0, 2.72, - 0.05 ], [ 0, 2.72, - 0.24 ], [ 0.06, 0.13 ], 16, true );
	parts.cylinder( mat( 0xe0261b, { roughness: 0.25, emissive: 0x500808, transparent: true, opacity: 0.9 } ), 0.07, 0.16, [ 0, 2.8, 0.02 ], 16 );
	parts.cylinder( mat( 0x1d1f21, { roughness: 0.6 } ), 0.075, 0.02, [ 0, 2.96, 0.02 ], 16 );

	return parts.build();

}

// --- floor grinder -------------------------------------------------------------------------------

// A 32 in planetary floor grinder (about 2 m long with its handle and 0.85 m wide): the round
// shroud over its three grinding heads, the motor on top, the weight plates, the wheels behind and
// the folding handle bar with its control panel; and beside it a cyclone dust extractor on wheels
// with its pre-separator bin, the hose between the two.
function floorGrinder() {

	const parts = new Parts();
	const paint = mat( 0x2f6db0, { roughness: 0.5, metalness: 0.2 } );
	const frame = FRAME();
	const grey = mat( 0xb8bbbe, { roughness: 0.4, metalness: 0.5 } );

	// The grinder: shroud and skirt, motor, weights, wheels, handle and panel.
	const zg = - 0.35;
	parts.cylinder( BLACK(), 0.42, 0.05, [ 0, 0.02, zg ], 32 );
	parts.cylinder( paint, 0.41, 0.2, [ 0, 0.07, zg ], 32 );
	parts.cylinder( paint, 0.3, 0.06, [ 0, 0.27, zg ], 28 );
	parts.cylinder( grey, 0.18, 0.42, [ 0, 0.33, zg ], 20 );
	parts.cylinder( frame, 0.2, 0.06, [ 0, 0.75, zg ], 20 );
	for ( const y of [ 0.27, 0.32 ] ) parts.box( frame, [ 0.5, 0.05, 0.15 ], [ 0, y, zg - 0.3 ] );
	parts.box( frame, [ 0.55, 0.12, 0.6 ], [ 0, 0.2, zg + 0.55 ] );
	for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * 0.3, zg + 0.7, 0.13, 0.07, s );
	parts.rod( frame, [ - 0.3, 0.13, zg + 0.7 ], [ 0.3, 0.13, zg + 0.7 ], 0.025, 8 );
	parts.rod( HOSE(), [ 0.3, 0.2, zg + 0.1 ], [ 0.45, 0.25, zg + 0.4 ], 0.05, 10 );
	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ s * 0.2, 0.3, zg + 0.75 ], [ s * 0.24, 1.0, zg + 1.45 ], 0.022, 8 );
	parts.rod( frame, [ - 0.32, 1.0, zg + 1.45 ], [ 0.32, 1.0, zg + 1.45 ], 0.022, 8 );
	for ( const s of [ - 1, 1 ] ) parts.rod( BLACK(), [ s * 0.32, 1.0, zg + 1.45 ], [ s * 0.22, 1.0, zg + 1.45 ], 0.03, 8 );
	parts.block( mat( 0x3a3d40, { roughness: 0.5 } ), [ 0.32, 0.22, 0.1 ], [ 0, 0.9, zg + 1.35 ], [ 0.6, 0, 0 ] );
	parts.block( mat( 0xe0261b, { roughness: 0.4 } ), [ 0.04, 0.02, 0.04 ], [ 0.1, 0.98, zg + 1.33 ], [ 0.6, 0, 0 ] );

	// The dust extractor to the right: a tall cylinder of filters over a bin, on a wheeled frame.
	const ex = 1.15;
	const ez = 0.3;
	parts.box( frame, [ 0.65, 0.08, 0.8 ], [ ex, 0.12, ez ] );
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) roadWheel( parts, ex + sx * 0.28, ez + sz * 0.32, 0.08, 0.05, sx );
	parts.cylinder( grey, 0.28, 0.45, [ ex, 0.2, ez ], 24 );
	parts.box( BLACK(), [ 0.6, 0.04, 0.6 ], [ ex, 0.65, ez ] );
	parts.cylinder( paint, 0.27, 0.8, [ ex, 0.69, ez ], 24 );
	parts.cylinder( frame, 0.29, 0.25, [ ex, 1.49, ez ], 24 );
	parts.rod( frame, [ ex - 0.2, 1.6, ez + 0.36 ], [ ex + 0.2, 1.6, ez + 0.36 ], 0.02, 8 );
	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ ex + s * 0.2, 1.6, ez + 0.36 ], [ ex + s * 0.2, 1.4, ez + 0.28 ], 0.02, 8 );
	parts.box( mat( 0x3a3d40, { roughness: 0.5 } ), [ 0.18, 0.12, 0.03 ], [ ex, 1.55, ez - 0.29 ] );
	// The hose from the shroud's port to the bin, lying in a loop on the floor.
	parts.path( HOSE(), [ [ 0.45, 0.25, zg + 0.4 ], [ 0.6, 0.06, zg + 0.6 ], [ 0.85, 0.06, zg + 0.1 ], [ ex - 0.32, 0.35, ez - 0.05 ] ], 0.05, 10 );

	return parts.build();

}
