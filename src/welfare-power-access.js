import { Matrix4, PlaneGeometry } from 'three';
import { BLACK, drawn, FT, GALVANISED, GLASS, IN, mat, Parts, RUBBER, STEEL } from './parts.js';

// Baked: these items are served from public/library as .glb files baked from this code and touched
// up in Blender (npm run touchup -- <id>; the library.json entry's `baked` field points back here).
// After changing one of them here, run that again so the library copy matches.
//
// More pieces the library was missing, built in code at real North American sizes (no brands): two
// site cabins stacked with an outside stair for a tight compound; a hydronic ground thaw heater
// with its hose laid out under blankets and a desiccant dehumidifier with its ducts for winter and
// drying-in work; a towable battery power unit for quiet, hybrid site power; a pedestrian walkway
// over a trench; bundles of scaffold planks; a ground penetrating radar cart with locate marks; and
// a concrete field testing station. Like the other built-in pieces each stands on y = 0 with its
// front facing -Z (+X is its right).

const _m = new Matrix4();

export const WELFARE_POWER_ACCESS_ITEMS = [
	{ id: 'cabin-stack-2-storey', name: 'Site cabins stacked 2-storey with outside stair (2 × 32 × 10 ft)', category: 'Site trailers & containers',
		keywords: 'stacked cabins two storey cabins double stack site cabins anti vandal cabin welfare cabin portable office stacked offices modular office stair landing jackleg cabin compound',
		build: cabinStack },
	{ id: 'ground-thaw-heater', name: 'Ground thaw heater, hydronic trailer with hose loops under blankets (24 × 20 ft area)', category: 'Site services',
		keywords: 'ground thaw heater hydronic heater ground heater frost thaw frozen ground thawing glycol hose insulated blankets curing blankets winter concrete heat frost removal',
		build: groundThaw },
	{ id: 'desiccant-dehumidifier-trailer', name: 'Desiccant dehumidifier, towable (5,000 CFM) with 12 in lay-flat ducts', category: 'Power & air',
		keywords: 'desiccant dehumidifier dehumidification drying out dry in moisture control humidity lay flat duct layflat ducting temporary climate control trailer coatings flooring',
		build: dehumidifier },
	{ id: 'battery-power-trailer', name: 'Battery power unit, towable (90 kWh / 60 kVA, hybrid site power)', category: 'Power & air',
		keywords: 'battery power unit battery energy storage bess mobile battery hybrid power generator hybrid quiet power silent power lithium battery trailer peak shaving temporary power',
		build: batteryTrailer },
	{ id: 'trench-crossing-walkway', name: 'Pedestrian trench crossing, steel walkway with handrails (4 × 10 ft)', category: 'Access & scaffolding',
		keywords: 'trench crossing pedestrian bridge walkway over trench trench bridge footbridge excavation crossing access walkway handrails toe boards steel plate ramps',
		build: trenchWalkway },
	{ id: 'scaffold-plank-stack', name: 'Scaffold planks on dunnage (2 bundles of 30, 2 × 10 in LVL × 13 ft)', category: 'Materials',
		keywords: 'scaffold planks scaffold boards lvl planks walk boards plank bundle scaffold decking laminated veneer lumber dunnage banded laydown',
		build: plankStack },
	{ id: 'gpr-locating-cart', name: 'Ground penetrating radar cart with utility locate marks (8 ft of paint lines, flags)', category: 'Site services',
		keywords: 'ground penetrating radar gpr cart utility locating locate marks paint marks one call locate flags private locate scanning buried utilities apwa colours subsurface',
		build: gprCart },
	{ id: 'concrete-testing-station', name: 'Concrete field testing station (table, slump cone, cylinder moulds, curing box)', category: 'Concrete & batching',
		keywords: 'concrete testing field testing slump test slump cone cylinder moulds molds test cylinders curing box air meter quality control special inspection materials testing',
		build: testingStation },
];

const YELLOW = () => mat( 0xf0bc12, { roughness: 0.55, metalness: 0.2 } );
const TIMBER = () => mat( 0x6b5238, { roughness: 0.95 } );

// A wheel of radius r and tyre width w turning about x, centred at [ x, r, z ], with its rim.
function wheel( parts, x, z, r, w ) {

	parts.rod( RUBBER(), [ x - w / 2, r, z ], [ x + w / 2, r, z ], r, 20 );
	parts.rod( mat( 0xb9bcbf, { roughness: 0.35, metalness: 0.7 } ), [ x - w / 2 - 0.005, r, z ], [ x + w / 2 + 0.005, r, z ], r * 0.55, 16 );

}

// A single-axle trailer frame under a box `width` wide from z = 0 to `length`, its deck at `deck`:
// two rails, the axle and wheels at `axleZ` with fenders, an A-frame tongue to the coupler `tongue`
// ahead of the box, and the jack. Wheels of radius r stand outside the rails.
function trailerFrame( parts, { width, length, deck, axleZ, tongue, r = 0.36 } ) {

	const frame = mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( frame, [ 0.1, 0.15, length ], [ s * ( width / 2 - 0.2 ), deck - 0.15, length / 2 ] );
		wheel( parts, s * ( width / 2 + 0.12 ), axleZ, r, 0.2 );
		parts.box( frame, [ 0.26, 0.03, 0.9 ], [ s * ( width / 2 + 0.12 ), r * 2 + 0.06, axleZ ] );
		parts.box( frame, [ 0.26, 0.25, 0.03 ], [ s * ( width / 2 + 0.12 ), r * 2 - 0.19, axleZ - 0.45 ] );
		parts.rod( frame, [ s * ( width / 2 - 0.2 ), deck - 0.1, 0.05 ], [ 0, deck - 0.1, - tongue + 0.2 ], 0.05, 8 );

	}

	parts.rod( frame, [ - width / 2, r, axleZ ], [ width / 2, r, axleZ ], 0.04, 8 );
	parts.box( frame, [ 0.14, 0.12, 0.3 ], [ 0, deck - 0.16, - tongue + 0.1 ] );
	parts.sphere( STEEL(), 0.05, [ 0, deck - 0.12, - tongue ] );
	parts.cylinder( frame, 0.04, deck - 0.15, [ 0.15, 0.1, - tongue + 0.65 ], 10 );
	parts.box( frame, [ 0.16, 0.1, 0.16 ], [ 0.15, 0, - tongue + 0.65 ] );

}

// Louvres: `rows` dark slats `w` long spaced `pitch` up from y0, on a side face at x (side ±1), or
// with `alongZ` false across x on an end face at z.
function louvres( parts, { side, x = 0, z, y0, rows, pitch, w, alongZ = true } ) {

	const slat = mat( 0x3a3d40, { roughness: 0.7 } );
	for ( let i = 0; i < rows; i ++ ) {

		if ( alongZ ) parts.box( slat, [ 0.02, 0.025, w ], [ x + side * 0.01, y0 + i * pitch, z ] );
		else parts.box( slat, [ w, 0.025, 0.02 ], [ x, y0 + i * pitch, z + side * 0.01 ] );

	}

}

// --- stacked site cabins -----------------------------------------------------------------------------

// Two steel site cabins 32 × 10 ft and 8½ ft high, one on the other on timber sleepers, their long
// fronts (doors, barred windows) facing -Z. A galvanised stair runs up the front to a landing at
// the top cabin's door at the right-hand end, with handrails, mid rails and the landing's
// guardrails; an air conditioner on the top cabin's right end.
function cabinStack() {

	const parts = new Parts();
	const skin = mat( 0x3f6d8c, { roughness: 0.55, metalness: 0.3 } );
	const frame = mat( 0x2c3236, { roughness: 0.6, metalness: 0.4 } );
	const steelDoor = mat( 0x59636a, { roughness: 0.5, metalness: 0.4 } );
	const [ L, D, H ] = [ 32 * FT, 10 * FT, 8.5 * FT ];
	const base = 0.1;

	for ( const x of [ - L / 2 + 0.5, - L / 6, L / 6, L / 2 - 0.5 ] ) parts.box( TIMBER(), [ 0.22, base, D + 0.3 ], [ x, 0, 0 ] );

	for ( const [ level, y0 ] of [ [ 0, base ], [ 1, base + H ] ] ) {

		// Corrugated skin inside a frame of corner posts and rails.
		parts.box( skin, [ L - 0.2, H - 0.2, D - 0.2 ], [ 0, y0 + 0.1, 0 ] );
		for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.box( frame, [ 0.15, H, 0.15 ], [ sx * ( L / 2 - 0.075 ), y0, sz * ( D / 2 - 0.075 ) ] );
		for ( const y of [ y0, y0 + H - 0.15 ] ) {

			for ( const sz of [ - 1, 1 ] ) parts.box( frame, [ L, 0.15, 0.15 ], [ 0, y, sz * ( D / 2 - 0.075 ) ] );
			for ( const sx of [ - 1, 1 ] ) parts.box( frame, [ 0.15, 0.15, D ], [ sx * ( L / 2 - 0.075 ), y, 0 ] );

		}

		for ( let x = - L / 2 + 0.35; x < L / 2 - 0.25; x += 0.3 ) for ( const sz of [ - 1, 1 ] ) parts.box( skin, [ 0.06, H - 0.3, 0.03 ], [ x, y0 + 0.15, sz * ( D / 2 - 0.1 ) ] );
		// Forklift pockets in the lower cabin's base, lifting lugs on the top one's corners.
		if ( level === 0 ) for ( const x of [ - 1.0, 1.0 ] ) parts.box( BLACK(), [ 0.35, 0.1, 0.02 ], [ x, y0 + 0.025, - D / 2 - 0.001 ] );
		else for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.box( frame, [ 0.12, 0.08, 0.12 ], [ sx * ( L / 2 - 0.075 ), y0 + H, sz * ( D / 2 - 0.075 ) ] );

		// Doors and barred windows on the front.
		const doors = level === 0 ? [ - L / 2 + 1.4 ] : [ L / 2 - 1.25 ];
		const windows = level === 0 ? [ - L / 2 + 3.2, - 0.6, 2.2 ] : [ - L / 2 + 1.5, - L / 2 + 4.0, 0.6 ];
		const front = - D / 2 - 0.005;
		for ( const x of doors ) {

			parts.box( steelDoor, [ 0.95, 2.05, 0.03 ], [ x, y0 + 0.15, front ] );
			parts.box( frame, [ 0.06, 0.04, 0.05 ], [ x + 0.35, y0 + 1.15, front - 0.02 ] );

		}

		for ( const x of windows ) {

			parts.box( frame, [ 1.25, 1.0, 0.03 ], [ x, y0 + 1.0, front ] );
			parts.box( GLASS(), [ 1.12, 0.88, 0.02 ], [ x, y0 + 1.06, front - 0.015 ] );
			for ( let i = - 3; i <= 3; i ++ ) parts.rod( GALVANISED(), [ x + i * 0.15, y0 + 1.04, front - 0.05 ], [ x + i * 0.15, y0 + 1.96, front - 0.05 ], 0.008, 6 );

		}

		parts.box( mat( 0xd8d8d2, { roughness: 0.6 } ), [ 0.1, 0.12, 0.1 ], [ - L / 2 + 0.3, y0 + 2.3, front - 0.05 ] );

	}

	// Air conditioner on the top cabin's right end.
	parts.box( mat( 0xe2e2dc, { roughness: 0.5 } ), [ 0.35, 0.55, 0.75 ], [ L / 2 + 0.17, base + H + 1.4, 0.4 ] );
	louvres( parts, { side: 1, x: L / 2 + 0.35, z: 0.4, y0: base + H + 1.48, rows: 8, pitch: 0.055, w: 0.6 } );

	// The stair: 14 risers to a landing at the top cabin's floor, up the front from left to right.
	const landingTop = base + H + 0.05;
	const rise = landingTop / 14;
	const going = 10 * IN;
	const [ zOut, zIn ] = [ - D / 2 - 1.3, - D / 2 - 0.08 ];
	const zMid = ( zOut + zIn ) / 2;
	const xLand = L / 2 - 2.0;
	const xFoot = xLand - 13 * going;
	const tread = mat( 0x8d9296, { roughness: 0.6, metalness: 0.5 } );
	const angle = Math.atan2( landingTop, xLand - xFoot );
	const run = Math.hypot( xLand - xFoot, landingTop );
	for ( const z of [ zOut + 0.03, zIn - 0.03 ] ) {

		parts.block( GALVANISED(), [ run, 0.25, 0.04 ], [ ( xFoot + xLand ) / 2 + 0.06, landingTop / 2, z ], [ 0, 0, angle ] );
		const rail = [ [ xFoot, 0.9, z ], [ xLand, landingTop + 0.9, z ] ];
		parts.rod( GALVANISED(), ...rail, 0.022, 8 );
		parts.rod( GALVANISED(), [ xFoot, 0.45, z ], [ xLand, landingTop + 0.45, z ], 0.018, 8 );
		for ( const t of [ 0, 0.5 ] ) {

			const x = xFoot + 0.05 + t * ( xLand - xFoot );
			const y = t * landingTop + 0.12;
			parts.rod( GALVANISED(), [ x, y, z ], [ x, y + 0.82, z ], 0.022, 8 );

		}

	}

	for ( let k = 1; k <= 13; k ++ ) parts.box( tread, [ going + 0.03, 0.04, zIn - zOut - 0.1 ], [ xFoot + ( k - 0.5 ) * going, k * rise - 0.04, zMid ] );

	// The landing on four posts, with guardrails round its open sides.
	const xR = L / 2 - 0.4;
	parts.box( tread, [ xR - xLand, 0.06, zIn - zOut ], [ ( xLand + xR ) / 2, landingTop - 0.06, zMid ] );
	for ( const x of [ xLand + 0.04, xR - 0.04 ] ) for ( const z of [ zOut + 0.04, zIn - 0.04 ] ) parts.box( GALVANISED(), [ 0.07, landingTop - 0.06, 0.07 ], [ x, 0, z ] );
	for ( const h of [ 0.53, 1.07 ] ) {

		parts.rod( GALVANISED(), [ xLand, landingTop + h, zOut + 0.03 ], [ xR, landingTop + h, zOut + 0.03 ], 0.022, 8 );
		parts.rod( GALVANISED(), [ xR - 0.03, landingTop + h, zOut ], [ xR - 0.03, landingTop + h, zIn ], 0.022, 8 );

	}

	for ( const [ x, z ] of [ [ xR - 0.03, zOut + 0.03 ], [ xLand + 0.03, zOut + 0.03 ] ] ) parts.rod( GALVANISED(), [ x, landingTop, z ], [ x, landingTop + 1.07, z ], 0.022, 8 );
	parts.box( YELLOW(), [ xR - xLand, 0.1, 0.02 ], [ ( xLand + xR ) / 2, landingTop, zOut + 0.01 ] );

	return parts.build();

}

// --- hydronic ground thaw heater ---------------------------------------------------------------------

// A trailer-mounted hydronic heater (a boiler box 12 × 6 ft with its exhaust stack and two hose
// reels on the back) at the front, its tongue to -Z, and behind it a field 24 × 20 ft of 1 in hose
// laid in loops 20 in apart: the front third bare, the rest under two insulated blankets held
// down with sandbags, the supply and return lines running back to the reels.
function groundThaw() {

	const parts = new Parts();
	const shell = mat( 0xd9d5c9, { roughness: 0.5, metalness: 0.2 } );
	const trim = mat( 0x2b2d2f, { roughness: 0.6 } );
	const hose = mat( 0xb8322a, { roughness: 0.6 } );
	const [ bw, bl, deck ] = [ 6 * FT, 12 * FT, 0.78 ];
	trailerFrame( parts, { width: bw, length: bl, deck, axleZ: bl * 0.55, tongue: 1.5 } );
	parts.box( shell, [ bw, 1.75, bl ], [ 0, deck, bl / 2 ] );
	parts.box( trim, [ bw + 0.02, 0.08, bl + 0.02 ], [ 0, deck, bl / 2 ] );
	for ( const s of [ - 1, 1 ] ) {

		for ( const z of [ 0.9, 2.2 ] ) parts.box( trim, [ 0.01, 1.3, 0.02 ], [ s * ( bw / 2 + 0.005 ), deck + 0.25, z + 0.55 ] );
		louvres( parts, { side: s, x: s * bw / 2, z: 3.0, y0: deck + 0.9, rows: 10, pitch: 0.06, w: 0.55 } );
		parts.box( mat( 0xe0661e, { roughness: 0.5 } ), [ 0.012, 0.12, bl - 0.4 ], [ s * ( bw / 2 + 0.006 ), deck + 1.45, bl / 2 ] );

	}

	parts.cylinder( mat( 0x4a4d50, { roughness: 0.5, metalness: 0.6 } ), 0.1, 0.55, [ - 0.5, deck + 1.75, 1.0 ], 12 );
	parts.box( trim, [ 0.6, 0.12, 0.3 ], [ 0.5, deck + 1.75, 0.6 ] );
	// Two hose reels on a rack behind the box.
	const reelZ = bl + 0.45;
	parts.box( trim, [ bw - 0.3, 0.08, 0.7 ], [ 0, deck - 0.1, reelZ ] );
	for ( const x of [ - 0.45, 0.45 ] ) {

		for ( const dx of [ - 0.3, 0.3 ] ) parts.rod( trim, [ x + dx - 0.01, deck + 0.45, reelZ ], [ x + dx + 0.01, deck + 0.45, reelZ ], 0.42, 24 );
		parts.rod( hose, [ x - 0.28, deck + 0.45, reelZ ], [ x + 0.28, deck + 0.45, reelZ ], 0.3, 24 );

	}

	// The field: loops across x, the lanes 20 in apart, joined by half circles at the ends.
	const [ fw, fd ] = [ 24 * FT, 20 * FT ];
	const z0 = bl + 1.4;
	const r = 0.0165;
	const lanes = 12;
	const pitch = ( fd - 0.3 ) / ( lanes - 1 );
	const xEnd = fw / 2 - 0.15;
	const points = [];
	for ( let i = 0; i < lanes; i ++ ) {

		const z = z0 + 0.15 + i * pitch;
		const dir = i % 2 === 0 ? 1 : - 1;
		points.push( [ - dir * xEnd, r, z ], [ dir * xEnd, r, z ] );
		if ( i < lanes - 1 ) for ( let k = 1; k < 6; k ++ ) {

			const a = Math.PI * k / 6;
			points.push( [ dir * ( xEnd + Math.sin( a ) * pitch / 2 ), r, z + pitch / 2 - Math.cos( a ) * pitch / 2 ] );

		}

	}

	parts.path( hose, points, r, 6, false );
	// Supply out of the right reel to the first lane; return from the last lane up the left side.
	const first = points[ 0 ];
	const last = points[ points.length - 1 ];
	parts.path( hose, [ [ 0.45, deck + 0.15, reelZ + 0.3 ], [ 0.45, r, reelZ + 0.8 ], [ first[ 0 ] + 0.3, r, z0 - 0.2 ], first ], r, 6 );
	parts.path( hose, [ [ - 0.45, deck + 0.15, reelZ + 0.3 ], [ - 0.6, r, reelZ + 0.75 ], [ - fw / 2 - 0.15, r, z0 - 0.1 ], [ - fw / 2 - 0.15, r, last[ 2 ] ], last ], r, 6 );

	// Two blankets over the back two thirds, sandbags along their edges.
	const blanket = mat( 0xe0661e, { roughness: 0.75 } );
	const bz = z0 + fd / 3;
	const half = ( fd * 2 / 3 + 0.2 ) / 2;
	for ( const k of [ 0, 1 ] ) parts.box( blanket, [ fw + 0.3, 0.025, half - 0.02 ], [ 0, 2 * r + 0.002, bz + half * ( k + 0.5 ) ] );
	parts.box( mat( 0x2b2d2f, { roughness: 0.8 } ), [ fw + 0.3, 0.027, 0.04 ], [ 0, 2 * r + 0.002, bz + half ] );
	const bag = mat( 0xb39a6c, { roughness: 0.95 } );
	for ( const x of [ - fw / 2, - fw / 6, fw / 6, fw / 2 ] ) for ( const z of [ bz + 0.2, bz + half, bz + 2 * half - 0.2 ] ) parts.box( bag, [ 0.55, 0.12, 0.32 ], [ x, 2 * r + 0.027, z ] );

	return parts.build();

}

// --- desiccant dehumidifier ----------------------------------------------------------------------------

// A towable desiccant dehumidifier: a cabinet 10 × 6 ft and 5½ ft high on a single-axle trailer,
// tongue to -Z, louvred intake on its sides, the control panel on the left, the reactivation
// exhaust stack on its roof. Two 12 in lay-flat ducts run out of its back along the ground, the
// yellow dry-air supply 20 ft and the white return 17 ft.
function dehumidifier() {

	const parts = new Parts();
	const shell = mat( 0xe4e4de, { roughness: 0.5, metalness: 0.2 } );
	const trim = mat( 0x2b2d2f, { roughness: 0.6 } );
	const [ bw, bl, deck, h ] = [ 6 * FT, 10 * FT, 0.62, 5.5 * FT ];
	trailerFrame( parts, { width: bw, length: bl, deck, axleZ: bl * 0.55, tongue: 1.35, r: 0.3 } );
	parts.box( shell, [ bw, h, bl ], [ 0, deck, bl / 2 ] );
	parts.box( mat( 0x2d6fa8, { roughness: 0.5 } ), [ bw + 0.02, 0.1, bl + 0.02 ], [ 0, deck + h - 0.25, bl / 2 ] );
	for ( const s of [ - 1, 1 ] ) louvres( parts, { side: s, x: s * bw / 2, z: bl * 0.35, y0: deck + 0.25, rows: 16, pitch: 0.07, w: 1.1 } );
	parts.box( mat( 0x3a3d40, { roughness: 0.6 } ), [ 0.02, 0.6, 0.5 ], [ - bw / 2 - 0.01, deck + 0.6, bl * 0.75 ] );
	parts.box( mat( 0x2a4a5a, { roughness: 0.2, emissive: 0x0a1a20 } ), [ 0.022, 0.14, 0.22 ], [ - bw / 2 - 0.012, deck + 0.95, bl * 0.75 ] );
	parts.cylinder( mat( 0x7b7f82, { roughness: 0.5, metalness: 0.5 } ), 0.11, 0.45, [ 0.5, deck + h, bl * 0.7 ], 14 );
	parts.box( trim, [ 0.5, 0.08, 0.5 ], [ - 0.4, deck + h, bl * 0.3 ] );

	// The ducts: out of collars on the back, down to the ground and straight back, banded every metre.
	const ducts = [
		[ mat( 0xf2c20f, { roughness: 0.6 } ), 0.4, deck + 1.1, 20 * FT ],
		[ mat( 0xeeeee6, { roughness: 0.6 } ), - 0.45, deck + 0.55, 17 * FT ],
	];
	const rd = 6 * IN;
	for ( const [ m, x, y, length ] of ducts ) {

		parts.rod( trim, [ x, y, bl - 0.02 ], [ x, y, bl + 0.15 ], rd + 0.02, 18 );
		const end = bl + 0.6 + length;
		parts.path( m, [ [ x, y, bl + 0.12 ], [ x, y, bl + 0.35 ], [ x, rd, bl + 1.1 ], [ x, rd, end ] ], rd, 18 );
		for ( let z = bl + 1.6; z < end; z += 1 ) parts.rod( m, [ x, rd, z ], [ x, rd, z + 0.03 ], rd + 0.008, 18 );

	}

	return parts.build();

}

// --- battery power unit -------------------------------------------------------------------------------

// A towable battery unit: a grey cabinet 8 × 5 ft and 5 ft high on a single-axle trailer, tongue to
// -Z, louvred cooling on its sides, a lifting eye on the roof, its name on the left side, and on
// its right side the distribution panel (a display and camlock and socket outlets) behind an open
// door.
function batteryTrailer() {

	const parts = new Parts();
	const shell = mat( 0x9ea3a6, { roughness: 0.45, metalness: 0.3 } );
	const trim = mat( 0x2b2d2f, { roughness: 0.6 } );
	const [ bw, bl, deck, h ] = [ 5 * FT, 8 * FT, 0.6, 5 * FT ];
	trailerFrame( parts, { width: bw, length: bl, deck, axleZ: bl * 0.5, tongue: 1.3, r: 0.3 } );
	parts.box( shell, [ bw, h, bl ], [ 0, deck, bl / 2 ] );
	parts.box( trim, [ bw + 0.04, 0.06, bl + 0.04 ], [ 0, deck + h, bl / 2 ] );
	parts.box( mat( 0x3e9a4a, { roughness: 0.5 } ), [ bw + 0.02, 0.12, bl + 0.02 ], [ 0, deck + h - 0.3, bl / 2 ] );
	for ( const s of [ - 1, 1 ] ) louvres( parts, { side: s, x: s * bw / 2, z: bl * 0.25, y0: deck + 0.3, rows: 12, pitch: 0.07, w: 0.7 } );
	parts.rod( STEEL(), [ 0, deck + h + 0.06, bl / 2 - 0.1 ], [ 0, deck + h + 0.06, bl / 2 + 0.1 ], 0.07, 12 );

	// The panel on the right side and its door swung open forward.
	const x = bw / 2;
	const pz = bl * 0.68;
	parts.box( mat( 0x5e6366, { roughness: 0.6 } ), [ 0.03, 0.95, 0.9 ], [ x + 0.01, deck + 0.3, pz ] );
	parts.box( shell, [ 0.85, 0.95, 0.03 ], [ x + 0.43, deck + 0.3, pz - 0.47 ] );
	const display = drawn( 'battery unit display', [ 256, 128 ], ( ctx, w, hh ) => {

		ctx.fillStyle = '#10221a';
		ctx.fillRect( 0, 0, w, hh );
		ctx.fillStyle = '#5cff8a';
		ctx.font = 'bold 34px sans-serif';
		ctx.fillText( 'SOC 86%', 16, 48 );
		ctx.font = 'bold 26px sans-serif';
		ctx.fillText( '42 kW OUT', 16, 98 );

	} );
	parts.add( display, new PlaneGeometry( 0.3, 0.15 ), _m.makeRotationY( Math.PI / 2 ).setPosition( x + 0.028, deck + 1.05, pz - 0.15 ) );
	const camColours = [ 0x1d1f21, 0xc0392b, 0x2f5aa0, 0xeeeeee, 0x2e8b3a ];
	camColours.forEach( ( c, i ) => parts.rod( mat( c, { roughness: 0.5 } ), [ x + 0.02, deck + 0.6, pz + 0.05 + i * 0.07 ], [ x + 0.07, deck + 0.6, pz + 0.05 + i * 0.07 ], 0.025, 10 ) );
	for ( let i = 0; i < 3; i ++ ) parts.box( mat( 0xf0bc12, { roughness: 0.5 } ), [ 0.05, 0.1, 0.1 ], [ x + 0.02, deck + 0.4, pz - 0.2 + i * 0.15 ] );
	const label = drawn( 'battery unit label', [ 512, 96 ], ( ctx, w, hh ) => {

		ctx.fillStyle = '#9ea3a6';
		ctx.fillRect( 0, 0, w, hh );
		ctx.fillStyle = '#1d1f21';
		ctx.font = 'bold 54px sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText( 'BATTERY POWER', w / 2, hh / 2 );

	} );
	parts.add( label, new PlaneGeometry( 1.2, 0.22 ), _m.makeRotationY( - Math.PI / 2 ).setPosition( - x - 0.012, deck + h - 0.6, bl * 0.62 ) );

	return parts.build();

}

// --- pedestrian trench crossing --------------------------------------------------------------------

// A steel walkway 4 ft wide and 10 ft long, walked along z, to lay across a trench: a chequer
// plate deck 4 in deep with tapered ramps at both ends and yellow nosing, yellow handrails at
// 42 in with mid rails and toe boards on posts at the ends and the middle.
function trenchWalkway() {

	const parts = new Parts();
	const plate = mat( 0x8a8f94, { roughness: 0.55, metalness: 0.55 } );
	const [ w, l, d, ramp ] = [ 4 * FT, 10 * FT, 4 * IN, 0.35 ];
	parts.prism( plate, [ [ - l / 2 - ramp, 0 ], [ l / 2 + ramp, 0 ], [ l / 2 + ramp, 0.01 ], [ l / 2, d ], [ - l / 2, d ], [ - l / 2 - ramp, 0.01 ] ], w );
	for ( let z = - l / 2 + 0.15; z < l / 2; z += 0.15 ) parts.box( mat( 0x7a7f84, { roughness: 0.5, metalness: 0.6 } ), [ w - 0.1, 0.004, 0.02 ], [ 0, d, z ] );
	for ( const s of [ - 1, 1 ] ) parts.box( YELLOW(), [ w, 0.006, 0.08 ], [ 0, d, s * ( l / 2 - 0.04 ) ] );
	for ( const sx of [ - 1, 1 ] ) {

		const x = sx * ( w / 2 - 0.04 );
		for ( const z of [ - l / 2 + 0.06, 0, l / 2 - 0.06 ] ) parts.box( YELLOW(), [ 0.05, 1.07, 0.05 ], [ x, d, z ] );
		parts.rod( YELLOW(), [ x, d + 1.07, - l / 2 + 0.06 ], [ x, d + 1.07, l / 2 - 0.06 ], 0.024, 10 );
		parts.rod( YELLOW(), [ x, d + 0.53, - l / 2 + 0.06 ], [ x, d + 0.53, l / 2 - 0.06 ], 0.02, 10 );
		parts.box( YELLOW(), [ 0.015, 0.1, l - 0.1 ], [ x, d, 0 ] );

	}

	return parts.build();

}

// --- scaffold planks ------------------------------------------------------------------------------------

// Two bundles of 30 LVL scaffold planks (1½ × 9¼ in actual, 13 ft), five layers of six, side by
// side on three 4 × 4 dunnage timbers, each banded twice; the planks run along x, with the steel
// end bands on every plank's ends.
function plankStack() {

	const parts = new Parts();
	const shades = [ 0xcaa46c, 0xc19a62, 0xd0ac76 ].map( c => mat( c, { roughness: 0.85 } ) );
	const band = mat( 0x6d7276, { roughness: 0.5, metalness: 0.6 } );
	const [ t, w, l ] = [ 1.5 * IN, 9.25 * IN, 13 * FT ];
	const bundle = 6 * w;
	const gap = 0.25;
	const dunnage = 3.5 * IN;
	for ( const x of [ - l / 2 + 0.4, 0, l / 2 - 0.4 ] ) parts.box( TIMBER(), [ dunnage, dunnage, 2 * bundle + gap + 0.2 ], [ x, 0, 0 ] );
	for ( const s of [ - 1, 1 ] ) {

		const zc = s * ( bundle + gap ) / 2;
		for ( let layer = 0; layer < 5; layer ++ ) for ( let i = 0; i < 6; i ++ ) {

			const z = zc - bundle / 2 + w * ( i + 0.5 );
			const y = dunnage + layer * t;
			parts.box( shades[ ( layer * 7 + i * 3 + ( s > 0 ? 1 : 0 ) ) % 3 ], [ l - 0.01, t - 0.001, w - 0.003 ], [ 0, y, z ] );
			for ( const e of [ - 1, 1 ] ) parts.box( band, [ 0.006, t - 0.002, w - 0.004 ], [ e * ( l / 2 - 0.003 ), y, z ] );

		}

		const top = dunnage + 5 * t;
		for ( const x of [ - l / 4, l / 4 ] ) {

			parts.box( band, [ 0.032, 0.002, bundle + 0.004 ], [ x, top, zc ] );
			for ( const e of [ - 1, 1 ] ) parts.box( band, [ 0.032, 5 * t, 0.002 ], [ x, dunnage, zc + e * ( bundle / 2 + 0.001 ) ] );

		}

	}

	return parts.build();

}

// --- ground penetrating radar cart ----------------------------------------------------------------------

// A four-wheeled GPR cart (the orange antenna box low between its wheels, the handle up behind it
// to the operator's tablet), facing -Z, ahead of it the locate marks it has found: dashed paint
// lines 8 ft long across its path in the APWA colours (red power, yellow gas, orange telecom,
// blue water) with a pair of matching wire flags on each.
function gprCart() {

	const parts = new Parts();
	const orange = mat( 0xe8601c, { roughness: 0.5 } );
	const frame = mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );
	parts.box( orange, [ 0.5, 0.17, 0.55 ], [ 0, 0.05, 0 ] );
	for ( const sx of [ - 1, 1 ] ) for ( const z of [ - 0.3, 0.3 ] ) wheel( parts, sx * 0.32, z, 0.12, 0.05 );
	for ( const z of [ - 0.3, 0.3 ] ) parts.rod( frame, [ - 0.32, 0.12, z ], [ 0.32, 0.12, z ], 0.012, 8 );
	for ( const sx of [ - 1, 1 ] ) parts.rod( frame, [ sx * 0.2, 0.22, 0.28 ], [ sx * 0.2, 0.98, 0.75 ], 0.014, 8 );
	parts.rod( RUBBER(), [ - 0.26, 0.98, 0.75 ], [ 0.26, 0.98, 0.75 ], 0.02, 10 );
	parts.block( BLACK(), [ 0.28, 0.2, 0.025 ], [ 0, 0.9, 0.66 ], [ - 0.6, 0, 0 ] );
	parts.block( mat( 0x2a4a5a, { roughness: 0.2, emissive: 0x0a1a20 } ), [ 0.24, 0.16, 0.004 ], [ 0, 0.905, 0.648 ], [ - 0.6, 0, 0 ] );
	parts.box( BLACK(), [ 0.18, 0.1, 0.12 ], [ 0, 0.22, 0.12 ] );
	parts.cylinder( mat( 0xb0b4b8, { roughness: 0.4, metalness: 0.6 } ), 0.02, 0.06, [ 0.2, 0.22, - 0.2 ], 10 );

	// The marks: dashes across x, a flag at each end.
	const colours = [ 0xd8231e, 0xf2c20f, 0xe8761c, 0x2a63c8 ];
	colours.forEach( ( c, i ) => {

		const z = - 0.8 - i * 0.5;
		const paint = mat( c, { roughness: 0.7 } );
		for ( let x = - 1.15; x < 1.2; x += 0.35 ) parts.box( paint, [ 0.22, 0.003, 0.05 ], [ x, 0, z ] );
		for ( const x of [ - 1.28, 1.28 ] ) {

			parts.rod( mat( 0x9aa0a4, { roughness: 0.4, metalness: 0.6 } ), [ x, 0, z ], [ x, 0.72, z ], 0.0025, 4 );
			parts.box( paint, [ 0.1, 0.08, 0.002 ], [ x + 0.05, 0.63, z ] );

		}

	} );

	return parts.build();

}

// --- concrete field testing station ---------------------------------------------------------------------

// A technician's station by the pour: a 6 ft folding table with an air meter, a thermometer and a
// clipboard on it; in front of it the slump test on its base plate (the cone lifted off beside the
// slumped concrete, the tamping rod across the plate); a row of six 4 × 8 in cylinder moulds,
// filled and capped; a white curing box with its lid shut; and a bucket.
function testingStation() {

	const parts = new Parts();
	const top = mat( 0xe6e4dc, { roughness: 0.6 } );
	const concrete = mat( 0x9a968e, { roughness: 0.95 } );
	const plastic = mat( 0xf2f2ee, { roughness: 0.45 } );
	const [ tw, td, th ] = [ 6 * FT, 30 * IN, 29 * IN ];
	// The table, at the back.
	const tz = 0.55;
	parts.box( top, [ tw, 0.04, td ], [ 0, th - 0.04, tz ] );
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.rod( GALVANISED(), [ sx * ( tw / 2 - 0.12 ), 0, tz + sz * ( td / 2 - 0.08 ) ], [ sx * ( tw / 2 - 0.12 ), th - 0.04, tz + sz * ( td / 2 - 0.08 ) ], 0.012, 8 );
	for ( const sx of [ - 1, 1 ] ) parts.rod( GALVANISED(), [ sx * ( tw / 2 - 0.12 ), 0.012, tz - td / 2 + 0.08 ], [ sx * ( tw / 2 - 0.12 ), 0.012, tz + td / 2 - 0.08 ], 0.012, 8 );
	// The air meter: a pot, its clamped lid and gauge.
	parts.cylinder( mat( 0x8a8f94, { roughness: 0.4, metalness: 0.6 } ), 0.11, 0.2, [ - 0.5, th, tz ], 18 );
	parts.cylinder( mat( 0x5d6266, { roughness: 0.4, metalness: 0.6 } ), 0.12, 0.05, [ - 0.5, th + 0.2, tz ], 18 );
	parts.cylinder( plastic, 0.045, 0.03, [ - 0.5, th + 0.25, tz ], 14 );
	parts.box( mat( 0xd8d6ce, { roughness: 0.8 } ), [ 0.23, 0.01, 0.3 ], [ 0.3, th, tz ] );
	parts.box( mat( 0x7a5a3a, { roughness: 0.7 } ), [ 0.25, 0.012, 0.33 ], [ 0.3, th - 0.002, tz ] );
	parts.rod( STEEL(), [ 0.65, th + 0.01, tz - 0.05 ], [ 0.85, th + 0.01, tz + 0.08 ], 0.006, 6 );

	// The slump test, in front of the table on the left.
	const sx = - 0.45;
	const sz = - 0.45;
	parts.box( mat( 0x7d8184, { roughness: 0.5, metalness: 0.5 } ), [ 0.5, 0.01, 0.5 ], [ sx, 0, sz ] );
	parts.cylinder( concrete, 0.17, 0.12, [ sx, 0.01, sz ], 16, 0.08 );
	const cone = mat( 0xa9adb0, { roughness: 0.4, metalness: 0.6 } );
	parts.cylinder( cone, 0.1, 12 * IN, [ sx + 0.42, 0, sz + 0.05 ], 18, 0.05 );
	for ( const s of [ - 1, 1 ] ) parts.box( cone, [ 0.04, 0.02, 0.02 ], [ sx + 0.42 + s * 0.085, 0.2, sz + 0.05 ] );
	parts.rod( STEEL(), [ sx - 0.28, 0.022, sz - 0.2 ], [ sx + 0.28, 0.022, sz + 0.2 ], 0.008, 6 );

	// Six filled cylinder moulds in a row, the curing box beside them, and a bucket.
	for ( let i = 0; i < 6; i ++ ) {

		const x = 0.15 + i * 0.12;
		parts.cylinder( plastic, 0.054, 8 * IN, [ x, 0, - 0.35 ], 16 );
		parts.cylinder( mat( 0xd8dde0, { roughness: 0.4 } ), 0.056, 0.012, [ x, 8 * IN, - 0.35 ], 16 );

	}

	parts.box( plastic, [ 0.6, 0.55, 1.1 ], [ 1.35, 0, - 0.2 ] );
	parts.box( mat( 0xdedcd4, { roughness: 0.45 } ), [ 0.62, 0.06, 1.12 ], [ 1.35, 0.55, - 0.2 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( BLACK(), [ 0.03, 0.04, 0.2 ], [ 1.35 + s * 0.31, 0.42, - 0.2 ] );
	parts.cylinder( mat( 0xe8601c, { roughness: 0.5 } ), 0.15, 0.36, [ - 1.1, 0, - 0.3 ], 18, 0.165 );

	return parts.build();

}
