import { Matrix4, PlaneGeometry } from 'three';
import { BLACK, drawn, GLASS, mat, Parts, RUBBER, STEEL } from './parts.js';
import { RAIL_X } from './site-extras.js';

// Baked: these items are served from public/library as .glb files baked from this code and touched
// up in Blender (npm run touchup -- <id>; the library.json entry's `baked` field points back here).
// After changing one of them here, run that again so the library copy matches.
// Still built from this code at load time: cable-troughing-20m, waste-segregation-bays-4.
//
// More pieces the library was missing, built in code at real sizes (no brands): a road-rail
// excavator with its rail guide wheels down; a wet-mix shotcrete sprayer and a two-boom drilling
// jumbo for a tunnel heading; a press-in piler working its way along a sheet pile wall; a rotating
// telehandler on its outriggers; a grab truck with its crane folded over the body; a lineside run
// of precast cable troughing; a parklet in a parking lane; and waste segregation bays built of
// interlocking concrete blocks. Like the other built-in pieces each stands on y = 0 with its front
// facing -Z (+X is its right).

const _m = new Matrix4();

export const ROADRAIL_JUMBO_PARKLET_ITEMS = [
	{ id: 'road-rail-excavator-16t', name: 'Road-rail excavator, wheeled (16 t, rail guide wheels down, boom out)', category: 'Rail',
		keywords: 'road rail excavator rrv road-rail vehicle rail excavator hi-rail excavator hy-rail rail gear guide wheels track maintenance rail digger on track plant possession wheeled excavator',
		build: roadRailExcavator },
	{ id: 'shotcrete-sprayer-carrier', name: 'Shotcrete sprayer, wet-mix on articulated carrier (boom raised to 6.5 m, accelerator tank)', category: 'Tunnelling',
		keywords: 'shotcrete sprayer spraying machine sprayed concrete wet mix shotcrete manipulator spraymec nozzle boom tunnel lining ground support accelerator rock support shotcrete rig',
		build: shotcreteSprayer },
	{ id: 'drill-jumbo-2-boom', name: 'Drilling jumbo, 2-boom face drill rig (tunnel heading, 15 ft feeds)', category: 'Tunnelling',
		keywords: 'drilling jumbo drill jumbo face drill twin boom jumbo two boom rock drill rig drill and blast tunnel heading development drilling rock bolting hydraulic drifter mining drill',
		build: drillJumbo },
	{ id: 'press-in-piler-sheet', name: 'Press-in piler on a sheet pile wall (silent, vibration-free; 24 in U piles, power unit)', category: 'Shoring',
		keywords: 'press-in piler silent piler hydraulic pile press jacked sheet piles vibration free piling noise free piling sheet pile press pile jacking machine reaction clamps power pack',
		build: pressInPiler },
	{ id: 'telehandler-rotating-6t', name: 'Rotating telehandler, outriggers set (6 t, 25 m class, boom raised to 13 m)', category: 'Material handling',
		keywords: 'rotating telehandler roto telehandler 360 telehandler slewing telehandler telescopic handler on outriggers rotary telehandler mobile crane forks pallet lifting',
		build: rotatingTelehandler },
	{ id: 'grab-truck-8x4', name: 'Grab truck, tipper with rear grab crane (8×4, 33 ft, ~18 yd³ body)', category: 'Vehicles',
		keywords: 'grab truck grab lorry grab wagon muck away muckaway tipper with grab crane clamshell bucket spoil removal aggregate delivery 8 wheeler 4 axle dump truck loader crane',
		build: grabTruck },
	{ id: 'cable-troughing-20m', name: 'Cable troughing route, precast lineside troughs with lids (20 m run, spares stacked)', category: 'Rail',
		keywords: 'cable troughing cable trough concrete troughing lineside cable route rail cable route trough lids signalling cables ground level troughing precast cable duct',
		build: cableTroughing },
	{ id: 'parklet-20x7', name: 'Street parklet, decked platform in a parking lane (20 × 7 ft, planters, café seating)', category: 'Landscaping & site context',
		keywords: 'parklet street parklet curbside seating parking lane platform outdoor dining streatery deck planters cafe seating flexible delineators public realm street context',
		build: parklet },
	{ id: 'waste-segregation-bays-4', name: 'Waste segregation bays, interlocking concrete blocks (4 bays, 10 × 10 ft each, signed)', category: 'Waste',
		keywords: 'waste segregation bays recycling bays waste bays lego blocks interlocking concrete blocks storage bays timber metal rubble mixed waste site waste management skip alternative',
		build: segregationBays },
];

const YELLOW = () => mat( 0xf0bc12, { roughness: 0.55, metalness: 0.2 } );
const FRAME = () => mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );
const RAM = () => mat( 0xc9ccce, { roughness: 0.2, metalness: 0.85 } );
const CONCRETE = () => mat( 0xa8a49c, { roughness: 0.95 } );
const TIMBER = () => mat( 0x6b5238, { roughness: 0.95 } );
const BEACON = () => mat( 0xf0a020, { roughness: 0.3, emissive: 0x402800 } );
const LAMP = () => mat( 0xfaf6e0, { roughness: 0.2, emissive: 0x302a10 } );
const TAIL = () => mat( 0xb0201a, { roughness: 0.3, emissive: 0x300808 } );

// A repeatable scatter: the same numbers on every build.
function random( seed ) {

	let s = seed >>> 0;
	return () => {

		s = ( s * 1664525 + 1013904223 ) >>> 0;
		return s / 4294967296;

	};

}

// A wheel of radius r and tyre width w turning about x at [ x, y, z ] (y = r on the ground), its
// rim on the side `side` faces; `dual` adds a second tyre inboard.
function roadWheel( parts, x, z, r, w, side, { dual = false, y = r } = {} ) {

	const rim = mat( 0xb9bcbf, { roughness: 0.35, metalness: 0.7 } );
	const tyres = dual ? [ x, x - side * ( w + 0.02 ) ] : [ x ];
	for ( const tx of tyres ) parts.rod( RUBBER(), [ tx - w / 2, y, z ], [ tx + w / 2, y, z ], r, 24 );
	parts.rod( rim, [ x + side * ( w / 2 - 0.01 ), y, z ], [ x + side * ( w / 2 + 0.005 ), y, z ], r * 0.6, 18 );
	parts.rod( mat( 0x55595c, { roughness: 0.5, metalness: 0.6 } ), [ x + side * ( w / 2 ), y, z ], [ x + side * ( w / 2 + 0.03 ), y, z ], r * 0.2, 10 );

}

// A beam of section [ w, h ] (w across, h up) from a to b in the y-z plane at x, as a turned box.
function beamYZ( parts, material, [ w, h ], x, [ ya, za ], [ yb, zb ] ) {

	const length = Math.hypot( yb - ya, zb - za );
	const angle = Math.atan2( yb - ya, za - zb );
	parts.block( material, [ w, h, length ], [ x, ( ya + yb ) / 2, ( za + zb ) / 2 ], [ angle, 0, 0 ] );

}

// A level beam of section [ w, h ] from [ xa, za ] to [ xb, zb ] at height y (its middle).
function beamXZ( parts, material, [ w, h ], y, [ xa, za ], [ xb, zb ] ) {

	const length = Math.hypot( xb - xa, zb - za );
	parts.block( material, [ w, h, length ], [ ( xa + xb ) / 2, y, ( za + zb ) / 2 ], [ 0, Math.atan2( xb - xa, zb - za ), 0 ] );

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

// A plain operator's cab of [ w, h, l ] with its floor at [ x, y ] and its front at z0, glazed on
// the front and both sides, a roof and a beacon.
function glazedCab( parts, paint, [ w, h, l ], [ x, y, z0 ] ) {

	const frame = FRAME();
	parts.box( paint, [ w, 0.35, l ], [ x, y, z0 + l / 2 ] );
	parts.box( paint, [ w, 0.08, l ], [ x, y + h - 0.08, z0 + l / 2 ] );
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ 0, 1 ] ) parts.box( frame, [ 0.07, h - 0.4, 0.07 ], [ x + sx * ( w / 2 - 0.035 ), y + 0.35, z0 + 0.035 + sz * ( l - 0.07 ) ] );
	parts.box( paint, [ w, h - 0.4, 0.05 ], [ x, y + 0.35, z0 + l - 0.025 ] );
	parts.box( GLASS(), [ w - 0.12, h - 0.45, 0.02 ], [ x, y + 0.37, z0 + 0.01 ] );
	for ( const sx of [ - 1, 1 ] ) parts.box( GLASS(), [ 0.02, h - 0.45, l - 0.14 ], [ x + sx * ( w / 2 - 0.01 ), y + 0.37, z0 + l / 2 ] );
	parts.cylinder( BEACON(), 0.07, 0.14, [ x, y + h, z0 + l * 0.6 ], 12 );

}

// --- road-rail excavator ------------------------------------------------------------------------

// A 16 t wheeled excavator converted for rail: its road tyres lifted clear and the hydraulic rail
// gear at both ends of the chassis down, its flanged guide wheels at the rails' spacing (so it sits
// on a track panel the way the hi-rail trucks do). The cab on the left, the boom out over the front
// with the bucket curled, a beacon on the cab and on the counterweight.
function roadRailExcavator() {

	const parts = new Parts();
	const paint = YELLOW();
	const frame = FRAME();
	const ram = RAM();
	const gear = mat( 0xc8231c, { roughness: 0.55, metalness: 0.3 } );
	const flanged = mat( 0x6d7174, { roughness: 0.4, metalness: 0.8 } );
	const W = 2.5;

	// The chassis, the axles and the road wheels, lifted 10 cm clear of the rails.
	parts.box( frame, [ 1.1, 0.55, 4.4 ], [ 0, 0.6, 0 ] );
	parts.box( paint, [ 2.1, 0.2, 2.2 ], [ 0, 0.95, 0 ] );
	const r = 0.5;
	for ( const z of [ - 1.3, 1.3 ] ) {

		parts.rod( frame, [ - 0.85, r + 0.1, z ], [ 0.85, r + 0.1, z ], 0.09, 10 );
		for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * ( W / 2 - 0.16 ), z, r, 0.3, s, { dual: true, y: r + 0.1 } );

	}

	// The rail gear at each end: a crossbeam, two swing arms and the flanged wheels on the rails.
	for ( const sz of [ - 1, 1 ] ) {

		const z = sz * 2.45;
		parts.box( gear, [ 2.0, 0.3, 0.35 ], [ 0, 0.55, z ] );
		for ( const s of [ - 1, 1 ] ) {

			const x = s * RAIL_X;
			parts.box( gear, [ 0.14, 0.45, 0.25 ], [ x - s * 0.15, 0.25, z ] );
			parts.rod( flanged, [ x - 0.065, 0.24, z ], [ x + 0.065, 0.24, z ], 0.24, 20 );
			parts.rod( flanged, [ x - s * 0.065, 0.24, z ], [ x - s * 0.095, 0.24, z ], 0.28, 20 );
			parts.rod( frame, [ x - s * 0.2, 0.24, z ], [ x - s * 0.08, 0.24, z ], 0.06, 10 );

		}

		parts.rod( ram, [ 0, 0.75, z - sz * 0.15 ], [ 0, 0.9, sz * 2.05 ], 0.06, 10 );
		parts.box( mat( 0xf2f2ee, { roughness: 0.4 } ), [ 1.6, 0.12, 0.02 ], [ 0, 0.62, z + sz * 0.18 ] );

	}

	// The slewing ring and the upper: the house, the counterweight, the cab on the left.
	parts.cylinder( frame, 0.95, 0.15, [ 0, 1.15, 0.3 ], 32 );
	const base = 1.3;
	parts.box( paint, [ W, 0.35, 3.3 ], [ 0, base, 0.55 ] );
	parts.box( paint, [ 1.45, 1.0, 2.3 ], [ 0.52, base + 0.35, 1.05 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.7 } ), [ 1.2, 0.02, 0.9 ], [ 0.52, base + 1.35, 1.2 ] );
	parts.box( paint, [ W, 1.05, 0.55 ], [ 0, base + 0.05, 2.45 ] );
	parts.box( frame, [ W - 0.2, 0.08, 0.04 ], [ 0, base + 0.45, 2.74 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( TAIL(), [ 0.2, 0.1, 0.03 ], [ s * ( W / 2 - 0.2 ), base + 0.75, 2.735 ] );
	parts.cylinder( BEACON(), 0.08, 0.15, [ 0.9, base + 1.1, 2.4 ], 12 );
	parts.cylinder( STEEL(), 0.05, 0.6, [ 0.95, base + 1.35, 0.4 ], 10 );
	glazedCab( parts, paint, [ 0.95, 1.65, 1.85 ], [ - 0.75, base + 0.35, - 0.95 ] );
	parts.box( LAMP(), [ 0.2, 0.12, 0.05 ], [ - 0.75, base + 1.9, - 0.98 ] );

	// The boom from its foot at the front of the house, the arm down over the front and the bucket.
	const x = 0.35;
	const foot = [ base + 0.6, - 0.65 ];
	const knee = [ base + 3.0, - 2.8 ];
	const head = [ base + 2.7, - 4.7 ];
	const wrist = [ base - 0.1, - 5.3 ];
	beamYZ( parts, paint, [ 0.42, 0.55 ], x, foot, knee );
	beamYZ( parts, paint, [ 0.38, 0.48 ], x, knee, head );
	beamYZ( parts, paint, [ 0.32, 0.4 ], x, [ head[ 0 ] + 0.25, head[ 1 ] + 0.1 ], wrist );
	parts.box( paint, [ 0.6, 0.55, 0.6 ], [ x, foot[ 0 ] - 0.35, foot[ 1 ] ] );
	parts.rod( frame, [ x - 0.3, foot[ 0 ], foot[ 1 ] ], [ x + 0.3, foot[ 0 ], foot[ 1 ] ], 0.12, 12 );
	parts.rod( frame, [ x - 0.25, head[ 0 ], head[ 1 ] ], [ x + 0.25, head[ 0 ], head[ 1 ] ], 0.1, 12 );
	// Boom, arm and bucket rams.
	parts.rod( ram, [ x, base + 0.4, - 1.25 ], [ x, base + 2.1, - 2.4 ], 0.08, 10 );
	parts.rod( frame, [ x, base + 0.4, - 1.25 ], [ x, base + 1.2, - 1.79 ], 0.11, 10 );
	// The arm ram on lugs along the top of the boom, to the top of the arm behind the head.
	const armRam = [ [ x, knee[ 0 ] + 0.32, knee[ 1 ] + 0.5 ], [ x, head[ 0 ] + 0.55, head[ 1 ] + 0.15 ] ];
	parts.rod( ram, ...armRam, 0.07, 10 );
	parts.rod( frame, armRam[ 0 ], [ x, knee[ 0 ] + 0.37, knee[ 1 ] - 0.6 ], 0.1, 10 );
	parts.box( paint, [ 0.2, 0.3, 0.25 ], [ x, knee[ 0 ] + 0.05, knee[ 1 ] + 0.5 ] );
	parts.box( paint, [ 0.2, 0.35, 0.25 ], [ x, head[ 0 ] + 0.25, head[ 1 ] + 0.15 ] );
	// The bucket ram down the front of the arm.
	parts.rod( ram, [ x, head[ 0 ] - 0.1, head[ 1 ] - 0.25 ], [ x, wrist[ 0 ] + 0.5, wrist[ 1 ] - 0.25 ], 0.06, 10 );

	// The bucket, curled in under the arm: a back, two sides, a cutting edge and teeth.
	const by = wrist[ 0 ];
	const bz = wrist[ 1 ];
	parts.prism( frame, [ [ bz + 0.1, by + 0.15 ], [ bz - 0.6, by + 0.05 ], [ bz - 0.75, by - 0.5 ], [ bz - 0.35, by - 0.85 ], [ bz + 0.2, by - 0.75 ] ], 0.95, x );
	for ( let i = - 2; i <= 2; i ++ ) parts.box( STEEL(), [ 0.08, 0.08, 0.15 ], [ x + i * 0.2, by - 0.8, bz + 0.25 ] );

	return parts.build();

}

// --- shotcrete sprayer --------------------------------------------------------------------------

// A wet-mix spraying machine on a four-wheel articulated carrier 8.6 m long: the boom on a turret
// at the front, raised and telescoped out to the nozzle 6.5 m up, the concrete hose along it, two
// stabiliser legs down at the front; the operator's canopy, the accelerator tank, the engine and
// the concrete pump with its hopper on the rear unit.
function shotcreteSprayer() {

	const parts = new Parts();
	const paint = YELLOW();
	const frame = FRAME();
	const ram = RAM();
	const W = 2.3;
	const r = 0.6;

	for ( const z of [ - 2.5, 2.5 ] ) for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * ( W / 2 - 0.22 ), z, r, 0.45, s );
	// The two halves and the articulation joint between them.
	parts.box( paint, [ 1.9, 0.75, 4.0 ], [ 0, 0.5, - 2.25 ] );
	parts.box( paint, [ 1.9, 0.75, 4.0 ], [ 0, 0.5, 2.25 ] );
	parts.box( frame, [ 0.6, 0.45, 0.6 ], [ 0, 0.6, 0 ] );
	for ( const z of [ - 2.5, 2.5 ] ) for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.5, 0.08, 1.4 ], [ s * ( W / 2 - 0.22 ), 1.24, z ] );

	// Stabiliser legs at the front corners, down on their pads.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( paint, [ 0.6, 0.25, 0.3 ], [ s * 1.1, 0.9, - 4.0 ] );
		parts.box( frame, [ 0.18, 0.9, 0.18 ], [ s * 1.3, 0.08, - 4.0 ] );
		parts.box( frame, [ 0.45, 0.08, 0.45 ], [ s * 1.3, 0, - 4.0 ] );

	}

	// The turret and the boom: a base section and an extension in the y-z plane, its ram, the hose
	// along its right side and the nozzle head at the tip pointing down and forward.
	const deck = 1.25;
	parts.cylinder( frame, 0.5, 0.2, [ 0, deck, - 3.55 ], 24 );
	parts.box( paint, [ 0.7, 0.6, 0.8 ], [ 0, deck + 0.2, - 3.55 ] );
	const foot = [ deck + 0.6, - 3.4 ];
	const mid = [ deck + 3.6, - 6.6 ];
	const tip = [ deck + 5.2, - 8.3 ];
	beamYZ( parts, paint, [ 0.36, 0.42 ], 0, foot, mid );
	beamYZ( parts, mat( 0xd8d4c8, { roughness: 0.5, metalness: 0.3 } ), [ 0.26, 0.3 ], 0, [ mid[ 0 ] - 0.25, mid[ 1 ] + 0.27 ], tip );
	parts.rod( ram, [ 0, deck + 0.3, - 2.9 ], [ 0, deck + 2.0, - 5.0 ], 0.08, 10 );
	parts.rod( frame, [ 0, deck + 0.3, - 2.9 ], [ 0, deck + 1.0, - 3.8 ], 0.11, 10 );
	parts.path( RUBBER(), [ [ 0.2, deck + 0.3, 3.0 ], [ 0.75, deck + 1.0, 2.9 ], [ 0.75, deck + 1.0, 0.3 ], [ 0.3, deck + 0.9, - 2.0 ], [ 0.3, foot[ 0 ] + 0.2, foot[ 1 ] - 0.1 ], [ 0.3, mid[ 0 ] + 0.2, mid[ 1 ] ], [ 0.25, tip[ 0 ] + 0.15, tip[ 1 ] ] ], 0.065, 8 );
	parts.box( frame, [ 0.45, 0.4, 0.45 ], [ 0, tip[ 0 ] - 0.2, tip[ 1 ] - 0.1 ] );
	parts.rod( STEEL(), [ 0, tip[ 0 ] - 0.1, tip[ 1 ] - 0.3 ], [ 0, tip[ 0 ] - 0.65, tip[ 1 ] - 0.95 ], 0.06, 10 );
	parts.rod( RUBBER(), [ 0, tip[ 0 ] - 0.65, tip[ 1 ] - 0.95 ], [ 0, tip[ 0 ] - 0.75, tip[ 1 ] - 1.07 ], 0.08, 10 );

	// The operator's canopy on the left of the rear unit, open sided with a seat and a console.
	const cx = - 0.55;
	for ( const dx of [ - 0.35, 0.35 ] ) for ( const z of [ 0.5, 1.8 ] ) parts.box( frame, [ 0.08, 1.6, 0.08 ], [ cx + dx, deck, z ] );
	parts.box( paint, [ 0.95, 0.1, 1.5 ], [ cx, deck + 1.6, 1.15 ] );
	parts.box( BLACK(), [ 0.5, 0.45, 0.5 ], [ cx, deck, 1.35 ] );
	parts.box( BLACK(), [ 0.5, 0.6, 0.1 ], [ cx, deck + 0.45, 1.6 ] );
	parts.box( frame, [ 0.6, 0.9, 0.2 ], [ cx, deck, 0.7 ] );
	parts.cylinder( BEACON(), 0.07, 0.14, [ cx, deck + 1.7, 1.15 ], 12 );

	// The accelerator tank in its cage, the engine cover and the pump with its hopper at the back.
	parts.box( mat( 0xe8e6dc, { roughness: 0.4, transparent: true, opacity: 0.85 } ), [ 0.75, 0.85, 0.9 ], [ 0.5, deck, 0.95 ] );
	for ( const dx of [ - 0.4, 0.4 ] ) for ( const dz of [ - 0.47, 0.47 ] ) parts.box( STEEL(), [ 0.04, 0.9, 0.04 ], [ 0.5 + dx, deck, 0.95 + dz ] );
	parts.box( paint, [ 1.9, 0.85, 1.4 ], [ 0, deck, 2.3 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.7 } ), [ 1.0, 0.02, 0.8 ], [ 0, deck + 0.85, 2.3 ] );
	for ( const s of [ - 0.2, 0.2 ] ) parts.rod( RAM(), [ s, deck + 0.3, 3.0 ], [ s, deck + 0.3, 3.7 ], 0.11, 12 );
	parts.box( frame, [ 1.1, 0.5, 0.6 ], [ 0, deck, 3.95 ] );
	parts.cylinder( paint, 0.45, 0.45, [ 0, deck + 0.5, 3.95 ], 4, 0.75 );
	parts.box( STEEL(), [ 0.9, 0.03, 0.9 ], [ 0, deck + 0.95, 3.95 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( TAIL(), [ 0.18, 0.1, 0.03 ], [ s * 0.8, 0.95, 4.26 ] );

	return parts.build();

}

// --- drilling jumbo -----------------------------------------------------------------------------

// A two-boom face drilling rig on an articulated carrier: two booms from the front frame, each to
// a 15 ft feed beam held level with its rock drill (drifter) and drill steel, the left feed high,
// the right low; the operator's canopy on the front unit; the engine, the electrical cabinet and
// the cable reel and water hose reel on the rear unit.
function drillJumbo() {

	const parts = new Parts();
	const paint = YELLOW();
	const frame = FRAME();
	const ram = RAM();
	const feedPaint = mat( 0x3a3d40, { roughness: 0.5, metalness: 0.5 } );
	const drifter = mat( 0xc23a1f, { roughness: 0.45, metalness: 0.4 } );
	const W = 2.4;
	const r = 0.62;

	for ( const z of [ - 2.6, 3.6 ] ) for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * ( W / 2 - 0.25 ), z, r, 0.5, s );
	parts.box( paint, [ 2.0, 0.9, 4.6 ], [ 0, 0.45, - 2.6 ] );
	parts.box( paint, [ 2.0, 0.9, 4.4 ], [ 0, 0.45, 3.4 ] );
	parts.box( frame, [ 0.6, 0.5, 0.8 ], [ 0, 0.6, 0.6 ] );
	for ( const z of [ - 2.6, 3.6 ] ) for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.55, 0.08, 1.5 ], [ s * ( W / 2 - 0.25 ), 1.34, z ] );
	const deck = 1.35;

	// The boom bracket across the front and the stabiliser jacks under it.
	parts.box( paint, [ 2.2, 1.1, 0.6 ], [ 0, deck - 0.2, - 4.75 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( frame, [ 0.2, 0.8, 0.2 ], [ s * 1.0, 0.08, - 4.75 ] );
		parts.box( frame, [ 0.45, 0.08, 0.45 ], [ s * 1.0, 0, - 4.75 ] );

	}

	// The booms and their feeds: [ x, height of the feed ].
	for ( const [ x, feedY ] of [ [ - 0.75, 3.1 ], [ 0.75, 1.85 ] ] ) {

		const root = [ deck + 0.5, - 4.9 ];
		const end = [ feedY - 0.3, - 7.4 ];
		beamYZ( parts, paint, [ 0.3, 0.36 ], x, root, end );
		parts.box( frame, [ 0.4, 0.4, 0.4 ], [ x, root[ 0 ] - 0.2, root[ 1 ] ] );
		parts.rod( ram, [ x, deck + 0.1, - 5.0 ], [ x, ( root[ 0 ] + end[ 0 ] ) / 2 - 0.15, ( root[ 1 ] + end[ 1 ] ) / 2 ], 0.06, 10 );
		// The feed holder at the boom's end, the feed beam, the drifter and the drill steel.
		parts.box( frame, [ 0.35, 0.35, 0.4 ], [ x, end[ 0 ] - 0.15, end[ 1 ] ] );
		const z0 = - 6.9;
		const z1 = z0 - 4.6;
		parts.box( feedPaint, [ 0.24, 0.2, z0 - z1 ], [ x, feedY, ( z0 + z1 ) / 2 ] );
		parts.box( drifter, [ 0.34, 0.32, 0.85 ], [ x, feedY + 0.2, z0 - 0.7 ] );
		parts.rod( STEEL(), [ x, feedY + 0.35, z0 - 1.12 ], [ x, feedY + 0.35, z1 - 0.15 ], 0.022, 8 );
		parts.box( frame, [ 0.3, 0.3, 0.15 ], [ x, feedY + 0.1, z1 + 0.1 ] );
		parts.path( RUBBER(), [ [ x + 0.1, feedY + 0.36, z0 - 0.3 ], [ x + 0.15, feedY + 0.6, z0 + 0.3 ], [ x + 0.15, root[ 0 ] + 0.3, root[ 1 ] + 0.3 ] ], 0.03, 6 );

	}

	// The operator's canopy (falling object protection) on the front unit.
	for ( const dx of [ - 0.85, 0.85 ] ) for ( const z of [ - 3.9, - 2.1 ] ) parts.box( frame, [ 0.1, 1.75, 0.1 ], [ dx, deck, z ] );
	parts.box( paint, [ 1.95, 0.12, 2.1 ], [ 0, deck + 1.75, - 3.0 ] );
	parts.box( BLACK(), [ 0.55, 0.45, 0.5 ], [ 0.2, deck, - 2.6 ] );
	parts.box( BLACK(), [ 0.55, 0.6, 0.1 ], [ 0.2, deck + 0.45, - 2.3 ] );
	parts.box( frame, [ 1.6, 0.95, 0.25 ], [ 0, deck, - 3.75 ] );
	parts.box( LAMP(), [ 0.22, 0.14, 0.05 ], [ - 0.75, deck + 1.65, - 4.08 ] );
	parts.box( LAMP(), [ 0.22, 0.14, 0.05 ], [ 0.75, deck + 1.65, - 4.08 ] );
	parts.cylinder( BEACON(), 0.07, 0.14, [ 0.8, deck + 1.87, - 2.3 ], 12 );

	// The rear unit: the electrical cabinet, the engine cover, the hose reel and the cable reel.
	parts.box( mat( 0x5d6468, { roughness: 0.5, metalness: 0.4 } ), [ 1.9, 1.1, 1.1 ], [ 0, deck, 1.85 ] );
	parts.box( paint, [ 1.9, 0.8, 1.4 ], [ 0, deck, 3.2 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.7 } ), [ 1.0, 0.02, 0.8 ], [ 0, deck + 0.8, 3.2 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.12, 1.2, 0.3 ], [ s * 0.85, deck, 4.75 ] );
	parts.rod( mat( 0x1f3f7a, { roughness: 0.6 } ), [ - 0.75, deck + 1.0, 4.75 ], [ 0.75, deck + 1.0, 4.75 ], 0.75, 28 );
	parts.rod( mat( 0x111213, { roughness: 0.9 } ), [ - 0.7, deck + 1.0, 4.75 ], [ 0.7, deck + 1.0, 4.75 ], 0.6, 24 );
	parts.rod( frame, [ - 0.9, deck + 1.0, 4.75 ], [ 0.9, deck + 1.0, 4.75 ], 0.12, 12 );
	parts.rod( mat( 0x2f6a3a, { roughness: 0.6 } ), [ - 0.5, deck + 0.35, 4.1 ], [ 0.5, deck + 0.35, 4.1 ], 0.32, 20 );
	for ( const s of [ - 1, 1 ] ) parts.box( TAIL(), [ 0.18, 0.1, 0.03 ], [ s * 0.8, 0.8, 5.61 ] );

	return parts.build();

}

// --- press-in piler -----------------------------------------------------------------------------

// A plan line of sheet pile wall from x0 for `periods` pairs of 24 in U piles (1.2 m a pair, 0.36 m
// deep, front flanges on z = -d/2), `h` high from y0; a half period more with `half`.
function sheetWall( parts, material, x0, periods, h, y0 = 0, half = false ) {

	const d = 0.36;
	const plan = [ [ 0, - d / 2 ], [ 0.35, - d / 2 ], [ 0.6, d / 2 ], [ 0.95, d / 2 ], [ 1.2, - d / 2 ] ];
	const segment = ( x, i ) => {

		const [ xa, za ] = plan[ i ];
		const [ xb, zb ] = plan[ i + 1 ];
		const length = Math.hypot( xb - xa, zb - za );
		parts.block( material, [ length + 0.01, h, 0.025 ], [ x + ( xa + xb ) / 2, y0 + h / 2, ( za + zb ) / 2 ], [ 0, Math.atan2( - ( zb - za ), xb - xa ), 0 ] );

	};

	for ( let p = 0; p < periods; p ++ ) for ( let i = 0; i < 4; i ++ ) segment( x0 + p * 1.2, i );
	if ( half ) for ( let i = 0; i < 2; i ++ ) segment( x0 + periods * 1.2, i );

}

// A press-in piler gripping the tops of the last four piles of a sheet pile wall (standing 1 m out
// of the ground along x), its saddle on them, the slide and chuck run forward pressing the next
// pile down into the ground beside them; the hydraulic power unit behind, its hoses to the saddle.
function pressInPiler() {

	const parts = new Parts();
	const pile = mat( 0x5b4a3c, { roughness: 0.75, metalness: 0.4 } );
	const blue = mat( 0x2f62a8, { roughness: 0.5, metalness: 0.3 } );
	const white = mat( 0xe8e8e2, { roughness: 0.45, metalness: 0.2 } );
	const frame = FRAME();
	const ram = RAM();

	// The wall: five pairs pressed (from x = -4.8 to 1.2), the next pile half way in.
	const top = 1.0;
	sheetWall( parts, pile, - 4.8, 5, top );
	sheetWall( parts, pile, 1.2, 0, 4.4, 0, true );

	// The clamps on the last piles and the saddle over them.
	for ( const x of [ - 2.1, - 0.9, 0.3 ] ) {

		parts.box( blue, [ 0.5, 0.55, 0.8 ], [ x, top - 0.25, 0 ] );
		parts.rod( ram, [ x - 0.15, top + 0.05, - 0.42 ], [ x - 0.15, top + 0.05, 0.42 ], 0.07, 10 );

	}

	parts.box( blue, [ 3.4, 0.55, 1.05 ], [ - 0.9, top + 0.3, 0 ] );
	parts.box( white, [ 3.0, 0.08, 0.9 ], [ - 0.9, top + 0.85, 0 ] );
	parts.box( frame, [ 0.9, 0.25, 0.7 ], [ - 1.7, top + 0.85, 0 ] );
	// The slide running forward over the new pile, and the mast with the chuck gripping it.
	parts.box( white, [ 1.6, 0.4, 0.8 ], [ 1.0, top + 0.5, 0 ] );
	parts.box( blue, [ 0.75, 2.5, 0.95 ], [ 1.55, top + 0.4, 0.05 ] );
	parts.box( white, [ 0.8, 0.12, 1.0 ], [ 1.55, top + 2.9, 0.05 ] );
	for ( const dz of [ - 0.42, 0.52 ] ) parts.rod( ram, [ 1.55, top + 0.9, dz ], [ 1.55, top + 2.9, dz ], 0.08, 10 );
	parts.box( frame, [ 0.85, 0.45, 1.05 ], [ 1.55, top + 1.6, 0.05 ] );
	parts.cylinder( BEACON(), 0.06, 0.12, [ - 2.3, top + 0.85, 0.3 ], 12 );

	// The power unit behind the wall and its bundle of hoses.
	parts.box( white, [ 2.2, 1.5, 1.1 ], [ - 1.6, 0, 3.0 ] );
	parts.box( blue, [ 2.25, 0.15, 1.15 ], [ - 1.6, 0, 3.0 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.7 } ), [ 0.02, 0.8, 0.8 ], [ - 0.49, 0.4, 3.0 ] );
	parts.cylinder( STEEL(), 0.06, 0.5, [ - 2.3, 1.5, 3.2 ], 10 );
	for ( const dx of [ - 0.12, 0, 0.12 ] ) parts.path( RUBBER(), [ [ - 1.2 + dx, 1.2, 2.45 ], [ - 1.2 + dx, 0.04, 1.6 ], [ - 1.0 + dx, 0.04, 0.6 ], [ - 1.0 + dx, top + 0.55, 0.53 ] ], 0.025, 6 );

	return parts.build();

}

// --- rotating telehandler -----------------------------------------------------------------------

// A 6 t rotating telehandler set up on its four outriggers (pads 4.4 m apart across), its upper
// slewed to the front with the cab on the left and the counterweight at the back, the three-section
// boom raised 50° and run out to the fork carriage 13 m up, a pallet of blocks on the forks.
function rotatingTelehandler() {

	const parts = new Parts();
	const paint = mat( 0xd8d4c8, { roughness: 0.5, metalness: 0.25 } );
	const boomPaint = YELLOW();
	const frame = FRAME();
	const ram = RAM();
	const W = 2.45;
	const r = 0.62;

	// Chassis, wheels just clear of the ground, and the outriggers out to the corners.
	for ( const z of [ - 1.55, 1.55 ] ) for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * ( W / 2 - 0.25 ), z, r, 0.5, s, { y: r + 0.04 } );
	parts.box( paint, [ 1.6, 0.7, 5.6 ], [ 0, 0.55, 0 ] );
	for ( const sz of [ - 1, 1 ] ) for ( const s of [ - 1, 1 ] ) {

		const [ x0, z0 ] = [ s * 0.7, sz * 2.6 ];
		const [ x1, z1 ] = [ s * 2.2, sz * 2.85 ];
		parts.box( paint, [ 0.5, 0.45, 0.6 ], [ x0, 0.65, z0 ] );
		beamXZ( parts, frame, [ 0.25, 0.25 ], 0.95, [ x0, z0 ], [ x1, z1 ] );
		parts.box( frame, [ 0.2, 0.85, 0.2 ], [ x1, 0.1, z1 ] );
		parts.box( mat( 0x1f3f7a, { roughness: 0.7 } ), [ 0.55, 0.1, 0.55 ], [ x1, 0, z1 ] );

	}

	// The slewing ring, the upper frame, the counterweight and the cab on the left.
	const base = 1.25;
	parts.cylinder( frame, 0.95, 0.2, [ 0, base, 0.2 ], 32 );
	parts.box( paint, [ 2.3, 0.35, 4.0 ], [ 0, base + 0.2, 0.6 ] );
	parts.box( paint, [ 2.3, 1.0, 0.8 ], [ 0, base + 0.55, 2.3 ] );
	parts.box( paint, [ 0.8, 0.8, 1.6 ], [ 0.75, base + 0.55, 1.1 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( TAIL(), [ 0.2, 0.1, 0.03 ], [ s * 0.9, base + 1.2, 2.715 ] );
	parts.cylinder( BEACON(), 0.08, 0.15, [ - 0.9, base + 1.55, 2.3 ], 12 );
	glazedCab( parts, paint, [ 0.9, 1.6, 2.0 ], [ - 0.7, base + 0.55, - 1.25 ] );

	// The boom: pivot at the back of the upper, raised 50°, three sections run out; its ram.
	const a = 50 * Math.PI / 180;
	const px = 0.35;
	const pivot = [ base + 1.6, 2.2 ];
	const at = ( s, up = 0 ) => [ pivot[ 0 ] + Math.sin( a ) * s + Math.cos( a ) * up, pivot[ 1 ] - Math.cos( a ) * s + Math.sin( a ) * up ];
	parts.box( paint, [ 0.8, 1.0, 0.8 ], [ px, base + 0.55, 2.2 ] );
	beamYZ( parts, boomPaint, [ 0.55, 0.65 ], px, at( - 0.3 ), at( 6.5 ) );
	beamYZ( parts, boomPaint, [ 0.44, 0.52 ], px, at( 6.2 ), at( 10.8 ) );
	beamYZ( parts, boomPaint, [ 0.34, 0.42 ], px, at( 10.5 ), at( 14.0 ) );
	parts.rod( frame, [ px - 0.45, pivot[ 0 ], pivot[ 1 ] ], [ px + 0.45, pivot[ 0 ], pivot[ 1 ] ], 0.14, 12 );
	const [ ry, rz ] = at( 4.6, - 0.35 );
	parts.rod( ram, [ px, base + 0.6, - 0.6 ], [ px, ry, rz ], 0.1, 12 );
	parts.rod( frame, [ px, base + 0.6, - 0.6 ], [ px, base + 0.6 + ( ry - base - 0.6 ) * 0.45, - 0.6 + ( rz + 0.6 ) * 0.45 ], 0.14, 12 );

	// The fork carriage hanging level at the head, the forks and a pallet of blocks on them.
	const [ hy, hz ] = at( 14.0 );
	parts.rod( frame, [ px - 0.3, hy, hz ], [ px + 0.3, hy, hz ], 0.1, 10 );
	parts.box( frame, [ 1.3, 1.0, 0.12 ], [ px, hy - 1.0, hz - 0.15 ] );
	for ( const dx of [ - 0.4, 0.4 ] ) {

		parts.box( STEEL(), [ 0.12, 0.05, 1.2 ], [ px + dx, hy - 1.0, hz - 0.81 ] );
		parts.box( STEEL(), [ 0.12, 0.5, 0.05 ], [ px + dx, hy - 1.0, hz - 0.23 ] );

	}

	parts.box( TIMBER(), [ 1.1, 0.14, 1.1 ], [ px, hy - 0.95, hz - 0.85 ] );
	parts.box( mat( 0x9a958c, { roughness: 0.95 } ), [ 1.05, 0.7, 1.05 ], [ px, hy - 0.81, hz - 0.85 ] );

	return parts.build();

}

// --- grab truck ---------------------------------------------------------------------------------

// A truck cab-over 2.2 m long and 2.5 wide facing -Z with its front at z0.
function cabOver( parts, paint, z0, { length = 2.2, width = 2.5, height = 3.1 } = {} ) {

	const frame = FRAME();
	const back = z0 + length;
	parts.prism( paint, [ [ z0, 0.6 ], [ z0, 1.85 ], [ z0 + 0.15, 2.85 ], [ z0 + 0.3, height ], [ back, height ], [ back, 0.6 ] ], width );
	parts.block( GLASS(), [ width - 0.25, 0.9, 0.02 ], [ 0, 2.35, z0 + 0.06 ], [ Math.atan2( 0.15, 1.0 ), 0, 0 ] );
	parts.box( frame, [ width + 0.05, 0.35, 0.25 ], [ 0, 0.4, z0 - 0.05 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.6, metalness: 0.4 } ), [ width * 0.6, 0.5, 0.03 ], [ 0, 1.05, z0 - 0.01 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( LAMP(), [ 0.25, 0.14, 0.03 ], [ s * ( width / 2 - 0.2 ), 0.9, z0 - 0.02 ] );
		parts.box( GLASS(), [ 0.02, 0.65, 0.9 ], [ s * ( width / 2 + 0.005 ), 2.05, z0 + 0.75 ] );
		parts.box( frame, [ 0.05, 0.4, 0.18 ], [ s * ( width / 2 + 0.22 ), 1.95, z0 + 0.25 ] );
		parts.rod( frame, [ s * width / 2, 2.25, z0 + 0.4 ], [ s * ( width / 2 + 0.22 ), 2.2, z0 + 0.3 ], 0.015, 6 );
		parts.box( frame, [ 0.25, 0.04, 0.5 ], [ s * ( width / 2 - 0.05 ), 0.55, z0 + 0.6 ] );

	}

	parts.box( BEACON(), [ 1.0, 0.1, 0.18 ], [ 0, height, z0 + 0.6 ] );

}

// An 8×4 tipper 10 m long: two steered axles under a cab-over, two driven axles at the back; a
// steel tipping body; and a grab crane on a pedestal at the very back, its booms folded forward
// over the body with the clamshell grab resting in it, stabiliser legs down either side.
function grabTruck() {

	const parts = new Parts();
	const paint = mat( 0x1f3f7a, { roughness: 0.45, metalness: 0.2 } );
	const body = mat( 0x9a9e9f, { roughness: 0.55, metalness: 0.45 } );
	const crane = YELLOW();
	const frame = FRAME();
	const ram = RAM();
	const L = 10.0;
	const W = 2.5;
	const r = 0.53;

	for ( const [ z, dual ] of [ [ 1.3, false ], [ 3.0, false ], [ 7.2, true ], [ 8.6, true ] ] ) {

		for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * ( W / 2 - 0.2 ), z, r, 0.32, s, { dual } );
		parts.rod( frame, [ - W / 2 + 0.35, r, z ], [ W / 2 - 0.35, r, z ], 0.07, 10 );

	}

	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.16, 0.3, L - 0.6 ], [ s * 0.45, 0.75, L / 2 + 0.1 ] );
	cabOver( parts, paint, 0.05 );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( frame, [ 0.3, 0.45, 0.9 ], [ s * ( W / 2 - 0.2 ), 0.5, 4.6 ] );
		parts.box( frame, [ 0.06, 0.4, 0.9 ], [ s * ( W / 2 - 0.02 ), 1.0, 2.15 ] );

	}

	// The tipping body, its subframe, the ribbed sides and the tailgate.
	const floor = 1.35;
	const [ b0, b1 ] = [ 2.55, 8.65 ];
	parts.box( frame, [ 1.2, 0.3, b1 - b0 ], [ 0, floor - 0.3, ( b0 + b1 ) / 2 ] );
	parts.box( body, [ W - 0.1, 0.08, b1 - b0 ], [ 0, floor, ( b0 + b1 ) / 2 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( body, [ 0.06, 1.1, b1 - b0 ], [ s * ( W / 2 - 0.08 ), floor, ( b0 + b1 ) / 2 ] );
		for ( let z = b0 + 0.6; z < b1 - 0.3; z += 0.9 ) parts.box( body, [ 0.06, 1.1, 0.08 ], [ s * ( W / 2 - 0.03 ), floor, z ] );
		parts.box( body, [ 0.1, 0.1, b1 - b0 ], [ s * ( W / 2 - 0.05 ), floor + 1.05, ( b0 + b1 ) / 2 ] );

	}

	parts.box( body, [ W - 0.1, 1.5, 0.08 ], [ 0, floor, b0 + 0.04 ] );
	parts.box( body, [ W - 0.1, 1.1, 0.08 ], [ 0, floor, b1 - 0.04 ] );
	parts.box( mat( 0x5a4632, { roughness: 1 } ), [ W - 0.3, 0.02, b1 - b0 - 0.3 ], [ 0, floor + 0.4, ( b0 + b1 ) / 2 ] );

	// The crane pedestal at the back, its stabiliser legs, the column and the booms folded forward.
	parts.box( crane, [ 1.0, 1.4, 0.85 ], [ 0, 0.9, 9.3 ] );
	parts.box( crane, [ W + 1.3, 0.22, 0.3 ], [ 0, 1.05, 9.35 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( crane, [ 0.2, 1.1, 0.2 ], [ s * 1.85, 0.08, 9.35 ] );
		parts.box( frame, [ 0.45, 0.08, 0.45 ], [ s * 1.85, 0, 9.35 ] );
		parts.box( TAIL(), [ 0.2, 0.1, 0.03 ], [ s * ( W / 2 - 0.25 ), 0.85, 9.74 ] );

	}

	parts.cylinder( crane, 0.35, 1.2, [ 0, 2.3, 9.3 ], 20 );
	parts.box( frame, [ 0.5, 0.3, 0.5 ], [ 0, 3.2, 9.3 ] );
	const knee = [ 3.95, 4.6 ];
	beamYZ( parts, crane, [ 0.32, 0.42 ], 0, [ 3.45, 9.4 ], knee );
	beamYZ( parts, crane, [ 0.26, 0.34 ], 0, knee, [ 3.0, 6.2 ] );
	parts.rod( frame, [ - 0.25, knee[ 0 ], knee[ 1 ] ], [ 0.25, knee[ 0 ], knee[ 1 ] ], 0.1, 10 );
	parts.rod( ram, [ 0, 2.6, 9.0 ], [ 0, 3.4, 7.6 ], 0.08, 10 );
	parts.rod( ram, [ 0, 3.98, 8.6 ], [ 0, 4.3, 5.2 ], 0.06, 10 );
	for ( const [ y, z ] of [ [ 3.75, 8.6 ], [ 4.05, 5.2 ] ] ) parts.box( crane, [ 0.18, 0.25, 0.2 ], [ 0, y, z ] );
	// The rotator and the clamshell grab resting in the body.
	parts.rod( frame, [ 0, 3.0, 6.2 ], [ 0, 2.55, 6.2 ], 0.1, 10 );
	parts.box( crane, [ 0.6, 0.3, 0.5 ], [ 0, 2.25, 6.2 ] );
	for ( const s of [ - 1, 1 ] ) parts.prism( mat( 0x3a3c3e, { roughness: 0.6, metalness: 0.5 } ), [ [ 6.2, 2.25 ], [ 6.2 + s * 0.65, 2.15 ], [ 6.2 + s * 0.5, floor + 0.5 ], [ 6.2, floor + 0.42 ] ], 1.0 );

	parts.cylinder( STEEL(), 0.06, 1.5, [ W / 2 - 0.25, 1.4, 2.4 ], 10 );
	parts.rod( mat( 0xb9bcbf, { roughness: 0.3, metalness: 0.8 } ), [ - W / 2 + 0.1, 0.75, 5.4 ], [ - W / 2 + 0.1, 0.75, 6.3 ], 0.25, 16 );

	return parts.build();

}

// --- cable troughing ----------------------------------------------------------------------------

// One precast trough 1 m long, 440 mm wide and 240 mm high along x from x0, at [ z, y ], with its
// lid on or off.
function trough( parts, x0, z, y, lid ) {

	const c = CONCRETE();
	const [ len, w, h, t ] = [ 0.98, 0.44, 0.24, 0.05 ];
	const x = x0 + len / 2;
	parts.box( c, [ len, t, w ], [ x, y, z ] );
	for ( const s of [ - 1, 1 ] ) parts.box( c, [ len, h - t, t ], [ x, y + t, z + s * ( w / 2 - t / 2 ) ] );
	if ( lid ) parts.box( mat( 0xb8b4ab, { roughness: 0.95 } ), [ len - 0.01, 0.04, w - 0.02 ], [ x, y + h, z ] );

}

// Twenty troughs laid end to end along x (the route runs along the track, beside it), three lids
// lifted and laid beside them showing the cables, and six spares stacked on dunnage behind.
function cableTroughing() {

	const parts = new Parts();
	const open = [ 11, 12, 13 ];
	for ( let i = 0; i < 20; i ++ ) trough( parts, - 10 + i, 0, 0, ! open.includes( i ) );
	for ( const i of open ) parts.block( mat( 0xb8b4ab, { roughness: 0.95 } ), [ 0.97, 0.04, 0.42 ], [ - 10 + i + 0.5, 0.06, - 0.5 ], [ 0.12, 0, 0 ] );
	// The cables along the bottom.
	const colours = [ 0x111213, 0x1d1f21, 0x8a2a1a, 0x1a2a6a ];
	colours.forEach( ( c, i ) => parts.rod( mat( c, { roughness: 0.7 } ), [ - 9.98, 0.08 + ( i % 2 ) * 0.04, - 0.1 + i * 0.065 ], [ 9.98, 0.08 + ( i % 2 ) * 0.04, - 0.1 + i * 0.065 ], 0.022, 8 ) );
	// Spares on dunnage behind: two across, three high.
	for ( const x of [ 5.65, 6.35 ] ) parts.box( TIMBER(), [ 0.08, 0.08, 1.2 ], [ x, 0, 0.95 ] );
	for ( let layer = 0; layer < 3; layer ++ ) for ( const z of [ 0.7, 1.2 ] ) trough( parts, 5.51, z, 0.08 + layer * 0.29, true );
	// Marker posts at the ends of the run.
	for ( const x of [ - 10.2, 10.2 ] ) {

		parts.box( mat( 0xf2f2ee, { roughness: 0.5 } ), [ 0.08, 0.9, 0.08 ], [ x, 0, 0 ] );
		parts.box( mat( 0xd0281e, { roughness: 0.5 } ), [ 0.085, 0.12, 0.085 ], [ x, 0.7, 0 ] );

	}

	return parts.build();

}

// --- parklet ------------------------------------------------------------------------------------

// A 20 × 7 ft parklet in the parking lane against the curb (behind, +Z): a timber deck on pedestals
// level with the curb, Corten planters with shrubs along the traffic side (front) and the ends, two
// café tables with chairs, and a flexible delineator post and a wheel stop at each end.
function parklet() {

	const parts = new Parts();
	const [ L, D ] = [ 6.1, 2.1 ];
	const deck = 0.15;
	const corten = mat( 0x8a4a2a, { roughness: 0.85, metalness: 0.2 } );
	const soil = mat( 0x3b2b1f, { roughness: 1 } );
	const leaf = mat( 0x3d6b2f, { roughness: 0.9 } );
	const boards = mat( 0x9a7350, { roughness: 0.85 } );
	const seat = mat( 0x2f5d3a, { roughness: 0.5, metalness: 0.4 } );

	// The deck frame and boards (running front to back).
	parts.box( mat( 0x55595c, { roughness: 0.7 } ), [ L, deck - 0.03, D ], [ 0, 0, 0 ] );
	for ( let x = - L / 2 + 0.075; x < L / 2; x += 0.152 ) parts.box( boards, [ 0.14, 0.03, D ], [ x, deck - 0.03, 0 ] );

	// Planters: two long ones along the front, one at each end.
	const plant = ( x, z, w, d ) => {

		parts.box( corten, [ w, 0.75, d ], [ x, deck, z ] );
		parts.box( soil, [ w - 0.06, 0.02, d - 0.06 ], [ x, deck + 0.72, z ] );
		for ( let i = 0; i < Math.round( w / 0.45 ); i ++ ) for ( let j = 0; j < Math.max( 1, Math.round( d / 0.45 ) ); j ++ ) {

			const px = x - w / 2 + ( i + 0.5 ) * w / Math.round( w / 0.45 );
			const pz = z - d / 2 + ( j + 0.5 ) * d / Math.max( 1, Math.round( d / 0.45 ) );
			parts.sphere( leaf, 0.24, [ px, deck + 0.92, pz ], [ 10, 7 ], [ 1, 0.8, 1 ] );

		}

	};

	plant( - 1.5, - D / 2 + 0.22, 2.9, 0.44 );
	plant( 1.5, - D / 2 + 0.22, 2.9, 0.44 );
	for ( const s of [ - 1, 1 ] ) plant( s * ( L / 2 - 0.22 ), 0.05, 0.44, 1.1 );

	// Two café tables, two chairs each.
	for ( const tx of [ - 1.35, 1.35 ] ) {

		parts.cylinder( seat, 0.035, 0.72, [ tx, deck, 0.25 ], 10 );
		parts.cylinder( seat, 0.25, 0.02, [ tx, deck, 0.25 ], 18 );
		parts.cylinder( mat( 0xd8d4c8, { roughness: 0.4 } ), 0.35, 0.03, [ tx, deck + 0.72, 0.25 ], 24 );
		for ( const s of [ - 1, 1 ] ) {

			const cx = tx + s * 0.62;
			for ( const dx of [ - 0.18, 0.18 ] ) for ( const dz of [ - 0.18, 0.18 ] ) parts.box( seat, [ 0.03, 0.45, 0.03 ], [ cx + dx, deck, 0.25 + dz ] );
			parts.box( seat, [ 0.42, 0.03, 0.42 ], [ cx, deck + 0.45, 0.25 ] );
			parts.box( seat, [ 0.03, 0.4, 0.42 ], [ cx + s * 0.2, deck + 0.48, 0.25 ] );

		}

	}

	// Delineator posts and wheel stops just beyond each end.
	for ( const s of [ - 1, 1 ] ) {

		parts.cylinder( mat( 0xf2f2ee, { roughness: 0.4 } ), 0.04, 0.9, [ s * ( L / 2 + 0.35 ), 0.05, - D / 2 + 0.25 ], 12 );
		parts.cylinder( BLACK(), 0.1, 0.05, [ s * ( L / 2 + 0.35 ), 0, - D / 2 + 0.25 ], 14 );
		for ( const y of [ 0.65, 0.8 ] ) parts.cylinder( mat( 0xe0e4e8, { roughness: 0.2, metalness: 0.6 } ), 0.043, 0.06, [ s * ( L / 2 + 0.35 ), y, - D / 2 + 0.25 ], 12 );
		parts.box( mat( 0xd9c21f, { roughness: 0.7 } ), [ 0.15, 0.1, 1.8 ], [ s * ( L / 2 + 0.7 ), 0, 0 ] );

	}

	return parts.build();

}

// --- waste segregation bays ---------------------------------------------------------------------

// One interlocking concrete block [ l, h, w ] at [ x, y, z ], `along` x or z, with its two nubs on
// top and its lifting loop.
function legoBlock( parts, [ l, h, w ], [ x, y, z ], along, top ) {

	const c = CONCRETE();
	parts.box( c, along ? [ l - 0.02, h - 0.01, w ] : [ w, h - 0.01, l - 0.02 ], [ x, y, z ] );
	if ( ! top ) return;
	const n = Math.round( l / 0.8 );
	for ( let i = 0; i < n; i ++ ) {

		const d = - l / 2 + ( i + 0.5 ) * l / n;
		parts.cylinder( c, 0.15, 0.08, along ? [ x + d, y + h - 0.01, z ] : [ x, y + h - 0.01, z + d ], 16 );

	}

	parts.rod( STEEL(), along ? [ x - 0.1, y + h + 0.06, z ] : [ x, y + h + 0.06, z - 0.1 ], along ? [ x + 0.1, y + h + 0.06, z ] : [ x, y + h + 0.06, z + 0.1 ], 0.02, 6 );

}

// Four bays 3.2 m wide and 3.2 m deep, open at the front, walled two blocks high (1.6 × 0.8 ×
// 0.8 m blocks, the back wall's courses staggered), each signed on its back wall and holding what
// it's for: timber, metal, rubble and mixed waste.
function segregationBays() {

	const parts = new Parts();
	const B = 0.8;
	const bay = 3.2;
	const total = 5 * B + 4 * bay;
	const x0 = - total / 2;
	const back = bay / 2 + B / 2;

	// The back wall: courses of 1.6 m blocks, the second offset by half a block.
	for ( let course = 0; course < 2; course ++ ) {

		let x = x0;
		const pieces = course === 0 ? [ ...Array( 10 ).fill( 2 * B ), B ] : [ B, ...Array( 10 ).fill( 2 * B ) ];
		for ( const l of pieces ) {

			legoBlock( parts, [ l, B, B ], [ x + l / 2, course * B, back ], true, course === 1 );
			x += l;

		}

	}

	// The divider walls, front to back, two blocks long and two high.
	for ( let i = 0; i < 5; i ++ ) {

		const x = x0 + B / 2 + i * ( B + bay );
		for ( let course = 0; course < 2; course ++ ) for ( const z of [ - B, B ] ) legoBlock( parts, [ 2 * B, B, B ], [ x, course * B, z ], false, course === 1 );

	}

	// What each bay holds, and its sign.
	const bays = [
		[ 'TIMBER', '#2f7a3a' ], [ 'METAL', '#1f4f9a' ], [ 'INERT / RUBBLE', '#6b6b6b' ], [ 'MIXED WASTE', '#c0571a' ],
	];
	const rand = random( 4242 );
	bays.forEach( ( [ label, colour ], i ) => {

		const cx = x0 + B + bay / 2 + i * ( B + bay );
		sign( parts, `segregation-sign-${ i }`, [ 512, 192 ], lettering( [ [ label, label.length > 8 ? 62 : 84 ] ], { bg: colour, fg: '#ffffff' } ), [ 2.2, 0.8 ], [ cx, 1.15, back - B / 2 - 0.01 ] );
		if ( i === 0 ) {

			for ( let k = 0; k < 26; k ++ ) parts.block( mat( k % 3 ? 0x8a6a48 : 0xb08a5c, { roughness: 0.95 } ), [ 1.6 + rand() * 1.0, 0.05, 0.15 ], [ cx + ( rand() - 0.5 ) * 1.2, 0.12 + rand() * 0.5, 0.2 + ( rand() - 0.5 ) * 1.6 ], [ ( rand() - 0.5 ) * 0.5, rand() * Math.PI, ( rand() - 0.5 ) * 0.1 ] );
			parts.box( TIMBER(), [ 1.2, 0.14, 1.0 ], [ cx + 0.7, 0, - 0.9 ] );

		} else if ( i === 1 ) {

			for ( let k = 0; k < 18; k ++ ) {

				const a = [ cx + ( rand() - 0.5 ) * 1.6, 0.07 + rand() * 0.35, ( rand() - 0.5 ) * 1.6 ];
				const t = rand() * Math.PI;
				const l = 0.8 + rand() * 1.4;
				parts.rod( mat( k % 2 ? 0x6b4a32 : 0x7d8287, { roughness: 0.6, metalness: 0.6 } ), a, [ a[ 0 ] + Math.cos( t ) * l, a[ 1 ] + rand() * 0.2, a[ 2 ] + Math.sin( t ) * l ], k % 3 ? 0.02 : 0.05, 8 );

			}

			for ( let k = 0; k < 4; k ++ ) parts.block( mat( 0x6b5a4a, { roughness: 0.7, metalness: 0.5 } ), [ 0.9, 0.02, 0.6 ], [ cx + ( rand() - 0.5 ) * 1.6, 0.2 + k * 0.08, ( rand() - 0.5 ) * 1.6 ], [ ( rand() - 0.5 ) * 0.4, rand() * Math.PI, ( rand() - 0.5 ) * 0.3 ] );

		} else if ( i === 2 ) {

			parts.cylinder( mat( 0x8f8b82, { roughness: 1 } ), 1.25, 0.75, [ cx, 0, 0.35 ], 14, 0.25 );
			for ( let k = 0; k < 22; k ++ ) {

				const a = rand() * Math.PI * 2;
				const d = rand() * 1.1;
				const y = Math.max( 0.15, 0.75 - d * 0.55 );
				parts.block( mat( k % 2 ? 0xb5b3ab : 0x9a5a44, { roughness: 0.95 } ), [ 0.2 + rand() * 0.25, 0.12 + rand() * 0.15, 0.2 + rand() * 0.2 ], [ cx + Math.cos( a ) * d, y, 0.35 + Math.sin( a ) * d ], [ rand(), rand() * 3, rand() ] );

			}

		} else {

			for ( let k = 0; k < 6; k ++ ) parts.sphere( mat( k % 2 ? 0x1d1f21 : 0x3a4a5a, { roughness: 0.6 } ), 0.35, [ cx + ( rand() - 0.5 ) * 1.8, 0.3, ( rand() - 0.5 ) * 1.8 ], [ 10, 7 ], [ 1, 0.85, 1.1 ] );
			for ( let k = 0; k < 8; k ++ ) parts.block( mat( k % 2 ? 0xe8e4da : 0x8a6a48, { roughness: 0.9 } ), [ 0.9 + rand() * 0.6, 0.03, 0.5 ], [ cx + ( rand() - 0.5 ) * 1.6, 0.15 + rand() * 0.4, ( rand() - 0.5 ) * 1.6 ], [ ( rand() - 0.5 ) * 0.3, rand() * Math.PI, ( rand() - 0.5 ) * 0.15 ] );

		}

	} );

	return parts.build();

}
