import { Matrix4, Vector3 } from 'three';
import { BLACK, FT, GALVANISED, IN, mat, Parts, RUBBER } from './parts.js';
import { memberGeometry, roundedTop } from './plant-parts.js';
import { blade, centred } from './renewables.js';
import { extruded } from './site-extras.js';

// Substations, transmission lines and the finished wind turbine, built in code at the sizes of the
// common North American classes (no brands): a substation's power transformer, dead-tank breaker,
// bus structure, disconnect switch and control house, with the oil processing trailer used to fill
// the transformer; lattice towers (erected and as sections in the assembly yard), steel monopoles
// (erected and laid down) and a wood H-frame; a completed 3 MW class wind turbine and a guyed met
// tower. Like the other built-in pieces each stands on y = 0 with its front facing -Z (+X on its
// right). Lines run front to back (along z), so crossarms reach across x.

const DEG = Math.PI / 180;
const _m = new Matrix4();
const _r = new Matrix4();

export const GRID_ENERGY_ITEMS = [
	// Substation.
	{ id: 'power-transformer-100mva', name: 'Substation power transformer on pad (100 MVA, 138/13.8 kV, radiators, bushings, oil containment)', category: 'Utilities',
		keywords: 'power transformer substation transformer gsu step down transformer 138 kv bushings radiators conservator oil containment curb pad mva',
		build: powerTransformer },
	{ id: 'dead-tank-breaker-138kv', name: 'Dead-tank SF6 circuit breaker on steel frame (138 kV, 3-phase)', category: 'Utilities',
		keywords: 'circuit breaker dead tank breaker sf6 gas breaker hv breaker substation 138 kv power circuit breaker pcb',
		build: deadTankBreaker },
	{ id: 'substation-bus-structure', name: 'Substation dead-end bus structure, A-frame (138 kV line entrance bay, 50 ft span, 45 ft high, insulators and bus supports)', category: 'Utilities',
		keywords: 'substation structure dead end structure a-frame bus structure rack box structure strain bus line entrance steel structure 138 kv bay insulators jumpers incoming line',
		build: busStructure },
	{ id: 'disconnect-switch-stand', name: 'Group-operated disconnect switch on steel stand (138 kV, 3-pole vertical break)', category: 'Utilities',
		keywords: 'disconnect switch air break switch gang operated switch isolator gos substation switch stand 138 kv vertical break',
		build: disconnectSwitch },
	{ id: 'e-house-control-building', name: 'Prefabricated control house / E-house on piers (12 × 40 ft, 2 doors, stairs)', category: 'Utilities',
		keywords: 'e-house control house control building protection and control enclosure pce relay house substation building prefab electrical house skid',
		build: eHouse },
	{ id: 'transformer-oil-processing-trailer', name: 'Transformer oil processing / vacuum dehydration trailer (40 ft, hoses run out to the tank)', category: 'Utilities',
		keywords: 'oil processing trailer transformer oil filter vacuum dehydration degasifier oil filling hot oil vacuum fill transformer dry out',
		build: oilTrailer },

	// Transmission lines.
	{ id: 'lattice-tower-230kv', name: 'Lattice steel transmission tower, erected (230 kV double circuit, 120 ft)', category: 'Utilities',
		keywords: 'transmission tower lattice tower steel tower hydro tower pylon high voltage double circuit 230 kv suspension tower insulators',
		build: latticeTower },
	{ id: 'lattice-tower-sections-laydown', name: 'Lattice tower sections and members on dunnage (230 kV, assembly yard)', category: 'Materials',
		keywords: 'tower steel lattice tower members angle iron bundles tower assembly yard pre-assembly laydown transmission line crossarm panel bolts',
		build: towerLaydown },
	{ id: 'steel-monopole-138kv', name: 'Tubular steel monopole transmission structure, erected (138 kV, 100 ft, on drilled pier)', category: 'Utilities',
		keywords: 'steel pole monopole tubular steel pole transmission pole weathering steel davit arms 138 kv drilled pier anchor bolts',
		build: steelMonopole },
	{ id: 'steel-monopole-sections', name: 'Steel monopole sections on cribbing (3 sections, 100 ft pole, 3 davit arms)', category: 'Materials',
		keywords: 'steel pole sections monopole sections pole laydown slip joint davit arms cribbing transmission pole delivery',
		build: monopoleSections },
	{ id: 'wood-h-frame-69kv', name: 'Wood H-frame transmission structure (69 kV, 2 × 70 ft poles, 28 ft crossarm, X-brace)', category: 'Utilities',
		keywords: 'h-frame wood pole structure transmission line sub-transmission 69 kv crossarm x-brace wood poles rural line',
		build: woodHFrame },

	// Wind farm.
	{ id: 'wind-turbine-3mw-complete', name: 'Wind turbine, completed (3 MW class, 100 m hub, 143 m rotor)', category: 'Utilities',
		keywords: 'wind turbine windmill wtg wind tower nacelle rotor blades wind farm finished erected commissioned',
		build: windTurbine },
	{ id: 'met-tower-guyed-60m', name: 'Meteorological tower, guyed lattice (60 m, 4 guy levels, anemometers and vanes)', category: 'Utilities',
		keywords: 'met tower met mast meteorological tower wind measurement anemometer wind vane guyed mast wind resource assessment solar met station',
		build: metTower },
];

// --- materials and small helpers -------------------------------------------------------------

const paint = color => mat( color, { roughness: 0.5, metalness: 0.2 } );
const DARK = () => mat( 0x2c2e31, { roughness: 0.7, metalness: 0.2 } );
const STEEL = () => mat( 0x7d8287, { roughness: 0.5, metalness: 0.6 } );
const BRIGHT = () => mat( 0xc9ccce, { roughness: 0.35, metalness: 0.5 } );
const CONCRETE = () => mat( 0xa3a19b, { roughness: 0.95 } );
const GRAVEL = () => mat( 0x8c877e, { roughness: 1 } );
const TIMBER = () => mat( 0x9c7a50, { roughness: 0.95 } );
// ANSI 70 grey, the colour of substation apparatus.
const ANSI70 = () => paint( 0x8f979b );
// Brown glazed porcelain, and the grey silicone sheds of a polymer insulator.
const PORCELAIN = () => mat( 0x6b3a22, { roughness: 0.3, metalness: 0.1 } );
const POLYMER = () => mat( 0x8a8f8c, { roughness: 0.6 } );
const WHITE = () => mat( 0xeeeeea, { roughness: 0.45 } );
const RED_LAMP = () => mat( 0xb3141b, { roughness: 0.3, emissive: 0x7a0a0e, emissiveIntensity: 0.6 } );
const WEATHERING = () => mat( 0x6a3f2a, { roughness: 0.85, metalness: 0.2 } );

// A square bar (an angle or a tube, near enough at this size) of side s from a to b.
function bar( parts, material, s, a, b ) {

	parts.add( material, memberGeometry( Array.isArray( s ) ? s : [ s, s ], a, b ) );

}

// A string of insulators from a to b: the steel pin through them and a shed every `pitch`, of
// radius r. Porcelain bells for the big lines, silicone sheds for a polymer insulator.
function insulatorString( parts, a, b, { r = 0.127, pitch = 0.146, shed = 0.03, material = PORCELAIN(), segments = 12 } = {} ) {

	const d = b.map( ( v, i ) => v - a[ i ] );
	const length = Math.hypot( ...d );
	const u = d.map( v => v / length );
	const at = t => a.map( ( v, i ) => v + u[ i ] * t );
	parts.rod( DARK(), a, b, Math.min( 0.025, r * 0.3 ), 6 );
	const n = Math.floor( ( length - 0.12 ) / pitch );
	const start = ( length - ( n - 1 ) * pitch ) / 2;
	for ( let i = 0; i < n; i ++ ) {

		const t = start + i * pitch;
		parts.rod( material, at( t - shed / 2 ), at( t + shed / 2 ), r, segments );

	}

}

// An upright station post insulator `height` tall standing on [ x, y, z ]: a metal base and cap,
// and the core between with sheds alternating large and small.
function postInsulator( parts, [ x, y, z ], height, r = 0.13, material = PORCELAIN() ) {

	const metal = GALVANISED();
	parts.cylinder( metal, r * 0.9, 0.08, [ x, y, z ], 12 );
	parts.cylinder( material, r * 0.5, height - 0.16, [ x, y + 0.08, z ], 10 );
	const n = Math.floor( ( height - 0.3 ) / 0.075 );
	for ( let i = 0; i < n; i ++ ) parts.cylinder( material, i % 2 ? r * 0.8 : r, 0.025, [ x, y + 0.15 + i * 0.075, z ], 12 );
	parts.cylinder( metal, r * 0.75, 0.08, [ x, y + height - 0.08, z ], 12 );

}

// A flight of steel stairs whose top tread is level with `top`, against a landing edge at
// [ x, z0 ], going down `dir` (±1) along z, with stringers and handrails both sides.
function stairs( parts, [ x, z0 ], width, top, dir ) {

	const steel = GALVANISED();
	const n = Math.max( 2, Math.round( top / 0.18 ) );
	const rise = top / n;
	const going = 0.27;
	for ( let i = 1; i < n; i ++ ) parts.box( steel, [ width, 0.04, going ], [ x, top - i * rise - 0.04, z0 + dir * ( ( i - 0.5 ) * going ) ] );
	const end = z0 + dir * ( n - 1 ) * going;
	for ( const s of [ - 1, 1 ] ) {

		const sx = x + s * ( width / 2 + 0.03 );
		bar( parts, steel, [ 0.04, 0.2 ], [ sx, top - 0.1, z0 ], [ sx, 0.1, end ] );
		parts.box( steel, [ 0.04, 0.01, 0.2 ], [ sx, 0, end - dir * 0.1 ] );
		bar( parts, steel, 0.04, [ sx, top + 0.9, z0 ], [ sx, 0.9, end ] );
		bar( parts, steel, 0.04, [ sx, 0, end ], [ sx, 0.92, end ] );
		bar( parts, steel, 0.04, [ sx, top - 0.1, z0 ], [ sx, top + 0.92, z0 ] );

	}

	return end;

}

// A guardrail round a landing: posts and a top and mid rail along each of `sides` ([ [ x0, z0 ],
// [ x1, z1 ] ] runs) at height y.
function railing( parts, runs, y ) {

	const steel = GALVANISED();
	for ( const [ a, b ] of runs ) {

		for ( const h of [ 0.5, 1.05 ] ) bar( parts, steel, 0.04, [ a[ 0 ], y + h, a[ 1 ] ], [ b[ 0 ], y + h, b[ 1 ] ] );
		for ( const p of [ a, b ] ) bar( parts, steel, 0.045, [ p[ 0 ], y, p[ 1 ] ], [ p[ 0 ], y + 1.07, p[ 1 ] ] );

	}

}

// A tyre on its rim, axle across x, centred on [ x, y, z ].
function tyre( parts, radius, width, [ x, y, z ] ) {

	parts.rod( RUBBER(), [ x - width / 2, y, z ], [ x + width / 2, y, z ], radius, 18 );
	parts.rod( STEEL(), [ x - width / 2 - 0.004, y, z ], [ x + width / 2 + 0.004, y, z ], radius * 0.55, 10 );

}

// Gives `build` a scratch Parts and copies what it adds into `parts`, moved by `matrix`: for a
// piece made along z (a blade) that has to stand some other way.
function transplant( parts, build, matrix ) {

	const scratch = new Parts();
	build( scratch );
	for ( const [ material, geometries ] of scratch.lists ) for ( const geometry of geometries ) parts.add( material, geometry, matrix );

}

// --- power transformer -----------------------------------------------------------------------

// A 100 MVA, 138/13.8 kV transformer as it stands in service: the main tank (about 6.2 × 2.8 ×
// 3.6 m) on its concrete pad inside an oil containment curb filled with crushed stone, a bank of
// radiators on each end with fans under them, the 138 kV bushings and neutral along the back of
// the cover, the 13.8 kV bushings along the front, the conservator on legs over the left end, and
// the load tap changer and control cabinet on the front.
function powerTransformer() {

	const parts = new Parts();
	const grey = ANSI70();
	const fins = paint( 0x7f878b );
	const concrete = CONCRETE();

	// Containment: a 12 × 9.4 m curb 0.45 m high, crushed stone inside, and the pad the tank sits on.
	const [ cw, cl, ch ] = [ 12.0, 9.4, 0.45 ];
	for ( const s of [ - 1, 1 ] ) {

		parts.box( concrete, [ cw, ch, 0.3 ], [ 0, 0, s * ( cl / 2 - 0.15 ) ] );
		parts.box( concrete, [ 0.3, ch, cl - 0.6 ], [ s * ( cw / 2 - 0.15 ), 0, 0 ] );

	}

	parts.box( GRAVEL(), [ cw - 0.6, ch - 0.1, cl - 0.6 ], [ 0, 0, 0 ] );
	const pad = ch + 0.05;
	parts.box( concrete, [ 7.4, pad, 3.8 ], [ 0, 0, 0 ] );

	// Main tank on its base, with a lip round the cover and stiffeners up the long sides.
	const [ tw, th, tl ] = [ 6.2, 3.6, 2.8 ];
	parts.box( DARK(), [ tw + 0.1, 0.2, tl + 0.1 ], [ 0, pad, 0 ] );
	const base = pad + 0.2;
	parts.box( grey, [ tw, th, tl ], [ 0, base, 0 ] );
	parts.box( grey, [ tw + 0.14, 0.12, tl + 0.14 ], [ 0, base + th - 0.3, 0 ] );
	const top = base + th;
	for ( let i = 0; i < 7; i ++ ) {

		const x = - tw / 2 + 0.4 + i * ( tw - 0.8 ) / 6;
		for ( const s of [ - 1, 1 ] ) parts.box( grey, [ 0.14, th - 0.5, 0.1 ], [ x, base + 0.1, s * ( tl / 2 + 0.05 ) ] );

	}

	// Lifting lugs at the top corners and jacking pads at the bottom.
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) {

		parts.box( grey, [ 0.12, 0.35, 0.3 ], [ sx * ( tw / 2 - 0.3 ), top - 0.6, sz * ( tl / 2 + 0.15 ) ] );
		parts.box( DARK(), [ 0.4, 0.3, 0.35 ], [ sx * ( tw / 2 - 0.3 ), base, sz * ( tl / 2 + 0.17 ) ] );

	}

	// Radiators on each end: a row of fins between top and bottom headers, two fans under each bank.
	for ( const s of [ - 1, 1 ] ) {

		const x0 = s * tw / 2;
		const out = 1.1;
		const xc = x0 + s * ( 0.2 + out / 2 );
		for ( const y of [ base + 0.9, top - 0.45 ] ) for ( const z of [ - 0.7, 0.7 ] ) parts.rod( grey, [ x0, y, z ], [ x0 + s * 0.3, y, z ], 0.1, 10 );
		// Two radiators a side, each a row of thin fins on headers, with a gap between them.
		for ( const zc of [ - 0.7, 0.7 ] ) {

			for ( let i = 0; i < 6; i ++ ) parts.box( fins, [ out, th - 1.05, 0.035 ], [ xc, base + 0.75, zc - 0.5 + i * 0.2 ] );
			for ( const y of [ base + 0.82, top - 0.37 ] ) parts.rod( grey, [ xc, y, zc - 0.58 ], [ xc, y, zc + 0.58 ], 0.07, 8 );

		}
		for ( const z of [ - 0.65, 0.65 ] ) {

			parts.cylinder( DARK(), 0.48, 0.3, [ xc, base + 0.4, z ], 18 );
			parts.cylinder( STEEL(), 0.1, 0.32, [ xc, base + 0.39, z ], 8 );

		}

	}

	// 138 kV bushings along the back on their turrets, with the neutral bushing at the right end.
	const hvZ = 0.65;
	for ( const x of [ - 1.4, 0.1, 1.6 ] ) {

		parts.cylinder( grey, 0.36, 0.55, [ x, top, hvZ ], 18 );
		bushing( parts, [ x, top + 0.55, hvZ ], 2.55, 0.24 );

	}

	parts.cylinder( grey, 0.22, 0.3, [ 2.7, top, hvZ ], 14 );
	bushing( parts, [ 2.7, top + 0.3, hvZ ], 0.9, 0.12 );

	// 13.8 kV bushings along the front of the cover.
	for ( const x of [ - 0.9, 0, 0.9, 1.8 ] ) {

		parts.cylinder( grey, 0.18, 0.2, [ x, top, - 0.85 ], 12 );
		bushing( parts, [ x, top + 0.2, - 0.85 ], 0.75, 0.11 );

	}

	// Surge arresters on brackets behind the 138 kV bushings.
	for ( const x of [ - 1.4, 0.1, 1.6 ] ) {

		parts.box( grey, [ 0.3, 0.1, 0.5 ], [ x, top - 0.05, tl / 2 + 0.2 ] );
		parts.cylinder( grey, 0.12, 0.25, [ x, top + 0.05, tl / 2 + 0.3 ], 10 );
		bushing( parts, [ x, top + 0.3, tl / 2 + 0.3 ], 1.4, 0.13, POLYMER() );

	}

	// Conservator on two legs over the left end, its pipe to the cover and the silica gel breather.
	const cx = - 2.55;
	const cy = top + 1.35;
	for ( const z of [ - 0.9, 0.9 ] ) parts.rod( grey, [ cx, top, z ], [ cx, cy - 0.3, z ], 0.07, 8 );
	parts.rod( grey, [ cx, cy, - 1.3 ], [ cx, cy, 1.3 ], 0.45, 20 );
	for ( const z of [ - 1.3, 1.3 ] ) parts.sphere( grey, 0.45, [ cx, cy, z ], [ 20, 8 ], [ 1, 1, 0.3 ] );
	parts.path( grey, [ [ cx + 0.35, cy - 0.25, 0.2 ], [ cx + 0.9, cy - 0.7, 0.2 ], [ cx + 0.9, top, 0.2 ] ], 0.05 );
	parts.box( DARK(), [ 0.18, 0.18, 0.18 ], [ cx + 0.9, cy - 0.85, 0.2 ] );
	parts.rod( grey, [ cx, cy - 0.45, - 0.6 ], [ cx, cy - 1.0, - 0.6 ], 0.025, 6 );
	parts.cylinder( mat( 0x3d7ab8, { roughness: 0.3, transparent: true, opacity: 0.8 } ), 0.08, 0.35, [ cx, cy - 1.35, - 0.6 ], 12 );

	// Front: the load tap changer compartment, the control cabinet and the conduit down to the pad.
	const front = - tl / 2;
	parts.box( grey, [ 1.3, 2.0, 0.7 ], [ - 1.6, base + 0.9, front - 0.35 ] );
	parts.box( DARK(), [ 0.8, 0.04, 0.02 ], [ - 1.6, base + 2.3, front - 0.71 ] );
	parts.box( grey, [ 1.1, 1.6, 0.5 ], [ 1.4, base + 0.7, front - 0.25 ] );
	parts.box( DARK(), [ 0.02, 1.4, 0.02 ], [ 1.4, base + 0.8, front - 0.51 ] );
	parts.rod( STEEL(), [ 1.2, base + 0.7, front - 0.3 ], [ 1.2, pad, front - 0.3 ], 0.04, 8 );
	parts.rod( STEEL(), [ 1.6, base + 0.7, front - 0.3 ], [ 1.6, pad, front - 0.3 ], 0.04, 8 );

	// Ground leads from two corners of the tank down to the pad.
	for ( const s of [ - 1, 1 ] ) parts.rod( mat( 0xb06a3a, { roughness: 0.4, metalness: 0.7 } ), [ s * ( tw / 2 - 0.1 ), base + 0.3, front - 0.05 ], [ s * ( tw / 2 - 0.1 ), pad, front - 0.3 ], 0.012, 6 );

	return parts.build();

}

// A bushing standing on [ x, y, z ]: a tapering shedded insulator `height` tall, of base radius r,
// with its terminal on top.
function bushing( parts, [ x, y, z ], height, r, material = PORCELAIN() ) {

	parts.cylinder( material, r * 0.55, height - 0.1, [ x, y, z ], 12, r * 0.4 );
	const n = Math.floor( ( height - 0.2 ) / 0.09 );
	for ( let i = 0; i < n; i ++ ) {

		const t = i / Math.max( 1, n - 1 );
		parts.cylinder( material, r * ( 1 - 0.3 * t ) * ( i % 2 ? 0.85 : 1 ), 0.03, [ x, y + 0.08 + i * 0.09, z ], 12 );

	}

	parts.cylinder( BRIGHT(), r * 0.5, 0.1, [ x, y + height - 0.1, z ], 10 );
	parts.box( BRIGHT(), [ 0.1, 0.12, 0.02 ], [ x, y + height, z ] );

}

// --- dead-tank breaker -----------------------------------------------------------------------

// A 138 kV, 3-pole dead-tank SF6 breaker: three grounded tanks side by side (one per phase, each
// lying front to back) on a galvanised frame on its pad, each with two bushings rising out of its
// current transformer housings in a V, the operating mechanism cabinet on the front and the
// linkage tying the poles together.
function deadTankBreaker() {

	const parts = new Parts();
	const steel = GALVANISED();
	const grey = ANSI70();

	parts.box( CONCRETE(), [ 6.0, 0.25, 2.6 ], [ 0, 0, 0 ] );
	const floor = 0.25;
	const frameTop = floor + 2.2;

	// Frame: four legs, beams round the top under the tanks and braces between the legs.
	for ( const sx of [ - 1, 1 ] ) {

		for ( const sz of [ - 1, 1 ] ) {

			bar( parts, steel, 0.2, [ sx * 2.55, floor, sz * 0.75 ], [ sx * 2.55, frameTop, sz * 0.75 ] );
			parts.box( steel, [ 0.4, 0.03, 0.4 ], [ sx * 2.55, floor, sz * 0.75 ] );

		}

		bar( parts, steel, [ 0.12, 0.25 ], [ sx * 2.55, frameTop - 0.12, - 0.85 ], [ sx * 2.55, frameTop - 0.12, 0.85 ] );
		bar( parts, steel, 0.08, [ sx * 2.55, floor + 0.3, - 0.75 ], [ sx * 2.55, frameTop - 0.3, 0.75 ] );

	}

	for ( const sz of [ - 1, 1 ] ) {

		bar( parts, steel, [ 0.25, 0.12 ], [ - 2.65, frameTop - 0.12, sz * 0.75 ], [ 2.65, frameTop - 0.12, sz * 0.75 ] );
		bar( parts, steel, 0.08, [ - 2.55, floor + 0.3, sz * 0.75 ], [ 0, frameTop - 0.3, sz * 0.75 ] );
		bar( parts, steel, 0.08, [ 2.55, floor + 0.3, sz * 0.75 ], [ 0, frameTop - 0.3, sz * 0.75 ] );

	}

	// The three tanks on their saddles, each with two CT housings and bushings leaning out in a V.
	const r = 0.4;
	const axis = frameTop + 0.12 + r;
	const lean = 22 * DEG;
	for ( const x of [ - 2.1, 0, 2.1 ] ) {

		for ( const z of [ - 0.55, 0.55 ] ) parts.box( steel, [ 0.6, 0.25, 0.2 ], [ x, frameTop, z ] );
		parts.rod( grey, [ x, axis, - 1.0 ], [ x, axis, 1.0 ], r, 20 );
		for ( const z of [ - 1.0, 1.0 ] ) parts.sphere( grey, r, [ x, axis, z ], [ 20, 8 ], [ 1, 1, 0.35 ] );
		for ( const s of [ - 1, 1 ] ) {

			const foot = [ x, axis + r * 0.7, s * 0.55 ];
			const d = [ 0, Math.cos( lean ), s * Math.sin( lean ) ];
			const at = k => foot.map( ( v, i ) => v + d[ i ] * k );
			parts.rod( grey, foot, at( 0.6 ), 0.3, 16 );
			parts.rod( grey, at( 0.6 ), at( 0.65 ), 0.34, 16 );
			// The bushing, built upright and leaned out from the CT housing.
			transplant( parts, p => bushing( p, [ 0, 0, 0 ], 2.3, 0.17 ), _m.makeRotationX( s * lean ).setPosition( ...at( 0.65 ) ) );

		}

		// Gas density monitor and the fill valve on the front end of the tank.
		parts.box( DARK(), [ 0.14, 0.14, 0.08 ], [ x + 0.2, axis + 0.05, - 1.15 ] );

	}

	// Mechanism cabinet hung on the front of the frame at the right, the linkage across the poles.
	parts.box( grey, [ 1.0, 1.5, 0.55 ], [ 1.9, frameTop - 1.75, - 1.08 ] );
	parts.box( DARK(), [ 0.02, 1.3, 0.02 ], [ 1.9, frameTop - 1.65, - 1.36 ] );
	parts.box( grey, [ 0.7, 0.45, 0.5 ], [ 1.9, frameTop - 0.25, - 1.05 ] );
	parts.rod( STEEL(), [ - 2.1, frameTop + 0.05, - 1.05 ], [ 2.1, frameTop + 0.05, - 1.05 ], 0.05, 10 );
	for ( const x of [ - 2.1, 0, 2.1 ] ) parts.box( grey, [ 0.3, 0.35, 0.3 ], [ x, frameTop - 0.1, - 1.05 ] );
	parts.rod( STEEL(), [ 1.9, frameTop - 0.25, - 1.05 ], [ 1.9, floor, - 1.05 ], 0.04, 8 );

	return parts.build();

}

// --- bus structure ---------------------------------------------------------------------------

// A 138 kV line entrance bay: two tubular A-frame columns 50 ft apart on concrete piers, a
// triangular lattice beam across their tops at 45 ft, shield wire peaks above, the incoming line's
// three dead-end strings off the back (line side) of the beam, and the jumpers looping down under
// the beam to post insulators on bus support stands in front (station side).
function busStructure() {

	const parts = new Parts();
	const steel = GALVANISED();
	const span = 50 * FT;
	const xc = span / 2;
	const height = 45 * FT;
	const spread = 2.2;

	// Columns: two legs each, splayed front and back, laced together, on piers.
	for ( const s of [ - 1, 1 ] ) {

		const x = s * xc;
		for ( const z of [ - spread, spread ] ) {

			parts.cylinder( CONCRETE(), 0.45, 0.3, [ x, 0, z ], 16 );
			parts.box( steel, [ 0.7, 0.04, 0.7 ], [ x, 0.3, z ] );
			parts.rod( steel, [ x, 0.32, z ], [ x, height - 1.2, Math.sign( z ) * 0.2 ], [ 0.2, 0.14 ], 12 );

		}

		for ( const y of [ 3.4, 6.8, 10.2 ] ) {

			const z = spread - ( spread - 0.2 ) * ( y - 0.32 ) / ( height - 1.52 );
			parts.rod( steel, [ x, y, - z ], [ x, y, z ], 0.07, 8 );

		}

		// The shield wire peak above the beam, with its clamp.
		parts.rod( steel, [ x, height - 1.25, 0 ], [ x, height + 3.0, 0 ], [ 0.14, 0.09 ], 12 );
		parts.box( DARK(), [ 0.14, 0.2, 0.14 ], [ x, height + 3.0, 0 ] );

	}

	// Beam: two bottom chords and a top chord with zig-zag lacing on its three faces.
	const yb = height - 1.2;
	const yt = height;
	const zb = 0.45;
	const chord = ( a, b ) => bar( parts, steel, 0.12, a, b );
	chord( [ - xc, yt, 0 ], [ xc, yt, 0 ] );
	for ( const z of [ - zb, zb ] ) chord( [ - xc, yb, z ], [ xc, yb, z ] );
	const bays = 12;
	for ( let i = 0; i < bays; i ++ ) {

		const [ x0, x1 ] = [ - xc + i * span / bays, - xc + ( i + 1 ) * span / bays ];
		for ( const z of [ - zb, zb ] ) bar( parts, steel, 0.06, [ i % 2 ? x1 : x0, yb, z ], [ i % 2 ? x0 : x1, yt, 0 ] );
		bar( parts, steel, 0.06, [ x0, yb, - zb ], [ x1, yb, zb ] );

	}

	// The incoming line dead-ends on porcelain strings off the back of the beam; each jumper leaves
	// its dead-end clamp, loops down under the beam and drops to the bus support in front.
	const standZ = - 5.0;
	const standTop = 4.6;
	const postTop = standTop + 1.5;
	const length = 1.8;
	for ( const x of [ - 10 * FT, 0, 10 * FT ] ) {

		parts.box( steel, [ 0.24, 0.24, 0.18 ], [ x, yb - 0.12, zb + 0.09 ] );
		const a = [ x, yb - 0.1, zb + 0.18 ];
		const b = [ x, yb - 0.1, zb + 0.18 + length ];
		insulatorString( parts, a, b );
		const clamp = [ x, yb - 0.16, b[ 2 ] + 0.15 ];
		parts.box( DARK(), [ 0.12, 0.14, 0.3 ], clamp );

		// The jumper: a cubic curve from under the clamp, hanging straight down at first and
		// arriving straight down on the post's terminal pad.
		const p0 = [ x, clamp[ 1 ], clamp[ 2 ] ];
		const p1 = [ x, yb - 3.0, clamp[ 2 ] ];
		const p2 = [ x, postTop + 2.5, standZ ];
		const p3 = [ x, postTop + 0.1, standZ ];
		const points = [];
		for ( let i = 0; i <= 20; i ++ ) {

			const t = i / 20;
			const w = [ ( 1 - t ) ** 3, 3 * t * ( 1 - t ) ** 2, 3 * t * t * ( 1 - t ), t ** 3 ];
			points.push( [ 0, 1, 2 ].map( k => w[ 0 ] * p0[ k ] + w[ 1 ] * p1[ k ] + w[ 2 ] * p2[ k ] + w[ 3 ] * p3[ k ] ) );

		}

		parts.path( BRIGHT(), points, 0.022, 6, false );

		// Bus support: a pipe stand on a pier with the post insulator and terminal pad on top.
		parts.cylinder( CONCRETE(), 0.35, 0.3, [ x, 0, standZ ], 14 );
		parts.box( steel, [ 0.5, 0.03, 0.5 ], [ x, 0.3, standZ ] );
		parts.cylinder( steel, 0.16, standTop - 0.33, [ x, 0.33, standZ ], 12 );
		parts.box( steel, [ 0.45, 0.03, 0.45 ], [ x, standTop - 0.03, standZ ] );
		postInsulator( parts, [ x, standTop, standZ ], 1.5, 0.14 );
		parts.box( BRIGHT(), [ 0.14, 0.1, 0.14 ], [ x, postTop, standZ ] );

	}

	return parts.build();

}

// --- disconnect switch -----------------------------------------------------------------------

// A 138 kV group-operated vertical break switch on its stand: four galvanised columns on piers,
// two beams along the top, three poles 10 ft apart each with two fixed and one rotating post
// insulator and the blade closed across them, the interphase linkage and the operating pipe down
// to the hand crank, with the operator's grounding mat in front of it.
function disconnectSwitch() {

	const parts = new Parts();
	const steel = GALVANISED();
	const top = 4.6;
	const [ cx, cz ] = [ 3.9, 0.9 ];

	for ( const sx of [ - 1, 1 ] ) {

		for ( const sz of [ - 1, 1 ] ) {

			parts.cylinder( CONCRETE(), 0.35, 0.3, [ sx * cx, 0, sz * cz ], 14 );
			parts.box( steel, [ 0.4, 0.03, 0.4 ], [ sx * cx, 0.3, sz * cz ] );
			bar( parts, steel, 0.2, [ sx * cx, 0.33, sz * cz ], [ sx * cx, top - 0.3, sz * cz ] );

		}

		// X bracing between each end's pair of columns.
		bar( parts, steel, 0.06, [ sx * cx, 0.8, - cz ], [ sx * cx, top - 0.6, cz ] );
		bar( parts, steel, 0.06, [ sx * cx, 0.8, cz ], [ sx * cx, top - 0.6, - cz ] );

	}

	for ( const sz of [ - 1, 1 ] ) bar( parts, steel, [ 0.2, 0.3 ], [ - cx - 0.4, top - 0.15, sz * cz ], [ cx + 0.4, top - 0.15, sz * cz ] );

	// The three poles.
	const post = 1.5;
	const blade = top + 0.15 + post + 0.12;
	for ( const x of [ - 10 * FT, 0, 10 * FT ] ) {

		parts.box( steel, [ 0.22, 0.15, 3.1 ], [ x, top, 0 ] );
		for ( const z of [ - 1.3, 0, 1.3 ] ) postInsulator( parts, [ x, top + 0.15, z ], post, 0.14 );
		for ( const z of [ - 1.3, 1.3 ] ) {

			parts.box( BRIGHT(), [ 0.2, 0.12, 0.3 ], [ x, top + 0.15 + post, z ] );
			parts.box( BRIGHT(), [ 0.12, 0.1, 0.02 ], [ x, top + 0.15 + post + 0.02, z + Math.sign( z ) * 0.22 ] );

		}

		// The blade closed into the jaw, its crank on the middle insulator, the arcing horns at the jaw.
		parts.rod( BRIGHT(), [ x, blade, - 1.35 ], [ x, blade, 1.35 ], 0.045, 10 );
		parts.box( BRIGHT(), [ 0.16, 0.12, 0.16 ], [ x, top + 0.15 + post, 0 ] );
		parts.rod( BRIGHT(), [ x, top + 0.15 + post + 0.1, 0 ], [ x, blade, - 0.25 ], 0.03, 6 );
		parts.rod( BRIGHT(), [ x - 0.08, blade, 1.3 ], [ x - 0.12, blade + 0.45, 1.15 ], 0.012, 6 );
		parts.rod( BRIGHT(), [ x + 0.08, blade, 1.3 ], [ x + 0.12, blade + 0.45, 1.15 ], 0.012, 6 );

		// The rotating insulator's bearing and crank under the beam.
		parts.cylinder( steel, 0.12, 0.25, [ x, top - 0.4, 0 ], 10 );
		bar( parts, steel, 0.05, [ x, top - 0.35, 0 ], [ x, top - 0.35, - 0.35 ] );

	}

	// Interphase linkage and the operating pipe down the right-hand front column to the crank.
	const lz = - 0.35;
	parts.rod( steel, [ - 10 * FT, top - 0.35, lz ], [ cx - 0.2, top - 0.35, lz ], 0.03, 8 );
	const px = cx - 0.2;
	parts.rod( steel, [ px, top - 0.35, lz ], [ px, top - 0.35, - cz - 0.2 ], 0.03, 8 );
	parts.rod( steel, [ px, top - 0.35, - cz - 0.2 ], [ px, 1.0, - cz - 0.2 ], 0.04, 8 );
	parts.box( ANSI70(), [ 0.3, 0.35, 0.25 ], [ px, 0.75, - cz - 0.2 ] );
	parts.rod( STEEL(), [ px, 0.95, - cz - 0.33 ], [ px, 0.95, - cz - 0.6 ], 0.02, 6 );
	parts.rod( BLACK(), [ px, 0.95, - cz - 0.6 ], [ px - 0.3, 0.95, - cz - 0.6 ], 0.02, 6 );
	parts.box( mat( 0x5a5d60, { roughness: 0.6, metalness: 0.5 } ), [ 1.2, 0.05, 0.9 ], [ px - 0.2, 0, - cz - 1.2 ] );

	return parts.build();

}

// --- control house ---------------------------------------------------------------------------

// A 12 × 40 ft prefabricated steel control house (relays, RTU, batteries) on concrete piers with
// its floor about 4 ft up: ribbed walls, a low gable roof with overhangs, a double equipment door
// with a landing and stairs at the front, an exit door with a landing and stairs along the back,
// a wall-mount HVAC unit on each end, lights over the doors and the cable entry under the floor.
function eHouse() {

	const parts = new Parts();
	const [ w, d ] = [ 40 * FT, 12 * FT ];
	const floor = 1.2;
	const wall = 3.0;
	const body = paint( 0xd8d3c2 );
	const trim = paint( 0x6f7a72 );

	// Piers and the steel skid base.
	for ( let i = 0; i < 5; i ++ ) for ( const sz of [ - 1, 1 ] ) parts.cylinder( CONCRETE(), 0.25, floor - 0.3, [ - w / 2 + 0.5 + i * ( w - 1 ) / 4, 0, sz * ( d / 2 - 0.3 ) ], 12 );
	parts.box( DARK(), [ w, 0.3, d ], [ 0, floor - 0.3, 0 ] );

	// Walls with vertical ribs on the long sides, trim at the eaves, and the roof.
	parts.box( body, [ w, wall, d ], [ 0, floor, 0 ] );
	for ( let i = 1; i < 20; i ++ ) for ( const sz of [ - 1, 1 ] ) parts.box( body, [ 0.05, wall - 0.1, 0.03 ], [ - w / 2 + i * w / 20, floor + 0.05, sz * ( d / 2 + 0.015 ) ] );
	parts.box( trim, [ w + 0.06, 0.12, d + 0.06 ], [ 0, floor + wall - 0.12, 0 ] );
	const eave = floor + wall;
	parts.prism( trim, [ [ - d / 2 - 0.25, eave ], [ d / 2 + 0.25, eave ], [ d / 2 + 0.25, eave + 0.1 ], [ 0, eave + 0.3 ], [ - d / 2 - 0.25, eave + 0.1 ] ], w + 0.5 );

	// Front: the double equipment door with its landing, stairs down to the front and a light.
	const door = mat( 0x5d6660, { roughness: 0.5, metalness: 0.3 } );
	const front = - d / 2;
	const dx = - 3.4;
	parts.box( door, [ 1.85, 2.2, 0.05 ], [ dx, floor + 0.05, front - 0.02 ] );
	parts.box( DARK(), [ 0.02, 2.2, 0.06 ], [ dx, floor + 0.05, front - 0.03 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( STEEL(), [ 0.04, 0.3, 0.05 ], [ dx + s * 0.12, floor + 1.0, front - 0.06 ] );
	parts.box( mat( 0xfff3c9, { roughness: 0.3, emissive: 0x6b6040 } ), [ 0.3, 0.12, 0.15 ], [ dx, floor + 2.45, front - 0.08 ] );
	const landing = 1.5;
	parts.box( GALVANISED(), [ 2.4, 0.06, landing ], [ dx, floor - 0.06, front - landing / 2 ] );
	for ( const s of [ - 1, 1 ] ) bar( parts, GALVANISED(), 0.08, [ dx + s * 1.15, 0, front - landing + 0.05 ], [ dx + s * 1.15, floor - 0.06, front - landing + 0.05 ] );
	const stairWidth = 1.1;
	stairs( parts, [ dx, front - landing ], stairWidth, floor, - 1 );
	const edge = front - landing;
	railing( parts, [
		[ [ dx - 1.2, front ], [ dx - 1.2, edge ] ], [ [ dx + 1.2, front ], [ dx + 1.2, edge ] ],
		[ [ dx - 1.2, edge ], [ dx - stairWidth / 2 - 0.03, edge ] ], [ [ dx + stairWidth / 2 + 0.03, edge ], [ dx + 1.2, edge ] ],
	], floor );

	// Back: the exit door, its landing, and stairs down along the wall towards the middle.
	const back = d / 2;
	const bx = 4.3;
	parts.box( door, [ 0.95, 2.15, 0.05 ], [ bx, floor + 0.05, back + 0.02 ] );
	parts.box( STEEL(), [ 0.15, 0.04, 0.05 ], [ bx - 0.3, floor + 1.0, back + 0.06 ] );
	parts.box( mat( 0xfff3c9, { roughness: 0.3, emissive: 0x6b6040 } ), [ 0.3, 0.12, 0.15 ], [ bx, floor + 2.4, back + 0.08 ] );
	const bl = [ 1.5, 1.2 ];
	parts.box( GALVANISED(), [ bl[ 0 ], 0.06, bl[ 1 ] ], [ bx, floor - 0.06, back + bl[ 1 ] / 2 ] );
	for ( const sx of [ - 1, 1 ] ) bar( parts, GALVANISED(), 0.08, [ bx + sx * 0.7, 0, back + bl[ 1 ] - 0.05 ], [ bx + sx * 0.7, floor - 0.06, back + bl[ 1 ] - 0.05 ] );
	// Built front to back and turned to run along the wall (-X) from the landing's left edge.
	transplant( parts, p => stairs( p, [ 0, 0 ], 1.0, floor, 1 ), _m.makeRotationY( - Math.PI / 2 ).setPosition( bx - bl[ 0 ] / 2, 0, back + 0.6 ) );
	railing( parts, [
		[ [ bx - bl[ 0 ] / 2, back + bl[ 1 ] ], [ bx + bl[ 0 ] / 2, back + bl[ 1 ] ] ], [ [ bx + bl[ 0 ] / 2, back ], [ bx + bl[ 0 ] / 2, back + bl[ 1 ] ] ],
	], floor );

	// Wall-mount HVAC units on the ends, with their grilles.
	for ( const s of [ - 1, 1 ] ) {

		const x = s * ( w / 2 + 0.24 );
		parts.box( paint( 0xc9c6bc ), [ 0.48, 1.9, 1.05 ], [ x, floor + 0.6, 0.6 ] );
		for ( let i = 0; i < 8; i ++ ) parts.box( DARK(), [ 0.02, 0.03, 0.85 ], [ x + s * 0.24, floor + 0.85 + i * 0.12, 0.6 ] );

	}

	// Cable entry: conduits rising out of the ground into the floor at the left end.
	for ( let i = 0; i < 6; i ++ ) parts.rod( mat( 0x4a5560, { roughness: 0.6 } ), [ - 5.2 + i * 0.18, 0, - 0.4 ], [ - 5.2 + i * 0.18, floor - 0.3, - 0.4 ], 0.05, 8 );

	return parts.build();

}

// --- oil processing trailer ------------------------------------------------------------------

// A 40 ft enclosed oil processing trailer (vacuum pumps, heaters, filters and degassing column
// inside): the van body on a tandem axle with landing legs and kingpin at the front, a louvred
// generator end, the condenser and vacuum exhaust on the roof, and on the right side an open
// hose cabinet with two 2 in hoses (oil to and from the transformer) run out across the ground to
// their valves on drip pans.
function oilTrailer() {

	const parts = new Parts();
	const body = paint( 0xe6e6e1 );
	const blue = paint( 0x1f4f8a );
	const [ l, w ] = [ 40 * FT, 8.5 * FT ];
	const deck = 1.25;
	const height = 2.75;

	// Chassis, landing legs at the front and the tandem axle at the back.
	for ( const s of [ - 1, 1 ] ) bar( parts, DARK(), [ 0.12, 0.3 ], [ s * 0.5, deck - 0.15, - l / 2 + 0.4 ], [ s * 0.5, deck - 0.15, l / 2 - 0.3 ] );
	for ( const s of [ - 1, 1 ] ) {

		bar( parts, DARK(), 0.12, [ s * 0.6, 0.15, - l / 2 + 2.2 ], [ s * 0.6, deck - 0.3, - l / 2 + 2.2 ] );
		parts.box( DARK(), [ 0.3, 0.06, 0.3 ], [ s * 0.6, 0, - l / 2 + 2.2 ] );

	}

	const wheelR = 0.5;
	for ( const z of [ l / 2 - 3.3, l / 2 - 2.05 ] ) {

		parts.rod( DARK(), [ - 1.0, wheelR, z ], [ 1.0, wheelR, z ], 0.07, 8 );
		for ( const s of [ - 1, 1 ] ) for ( const k of [ 0.75, 1.03 ] ) tyre( parts, wheelR, 0.26, [ s * k, wheelR, z ] );
		for ( const s of [ - 1, 1 ] ) parts.box( DARK(), [ 0.6, 0.04, 1.0 ], [ s * 0.9, wheelR * 2 + 0.06, z ] );

	}

	parts.box( DARK(), [ w - 0.1, 0.15, 0.15 ], [ 0, deck - 0.45, l / 2 - 0.15 ] );

	// The van body, a blue stripe round it, and rear doors.
	parts.box( body, [ w, height, l ], [ 0, deck, 0 ] );
	parts.box( blue, [ w + 0.02, 0.25, l + 0.02 ], [ 0, deck + 0.35, 0 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( mat( 0xbfc1bd, { roughness: 0.5 } ), [ w / 2 - 0.08, height - 0.2, 0.03 ], [ s * w / 4, deck + 0.1, l / 2 + 0.01 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( STEEL(), [ 0.03, height - 0.4, 0.04 ], [ s * 0.15, deck + 0.2, l / 2 + 0.04 ] );

	// Generator end: louvres on both sides near the front and the radiator grille on the nose.
	for ( const s of [ - 1, 1 ] ) for ( let i = 0; i < 10; i ++ ) parts.box( DARK(), [ 0.02, 0.04, 1.6 ], [ s * ( w / 2 + 0.01 ), deck + 0.9 + i * 0.13, - l / 2 + 1.4 ] );
	parts.box( DARK(), [ 1.8, 1.4, 0.03 ], [ 0, deck + 0.9, - l / 2 - 0.015 ] );

	// Roof: the condenser unit and the vacuum pump exhaust stack.
	const roof = deck + height;
	parts.box( paint( 0xb9bcb8 ), [ 1.6, 0.55, 1.3 ], [ 0, roof, 1.5 ] );
	parts.cylinder( DARK(), 0.35, 0.05, [ 0, roof + 0.55, 1.5 ], 18 );
	parts.cylinder( STEEL(), 0.06, 0.6, [ 0.7, roof, - 3.0 ], 10 );

	// Hose cabinet on the right side with its door folded open, the hose reels and valves inside.
	const side = w / 2;
	const hz = 0.2;
	parts.box( DARK(), [ 0.04, 1.5, 2.0 ], [ side - 0.01, deck + 0.35, hz ] );
	parts.box( body, [ 0.6, 1.5, 0.04 ], [ side + 0.3, deck + 0.35, hz - 1.02 ] );
	for ( const z of [ hz - 0.5, hz + 0.5 ] ) {

		parts.rod( mat( 0xb3262a, { roughness: 0.5 } ), [ side - 0.02, deck + 1.1, z ], [ side + 0.12, deck + 1.1, z ], 0.45, 18 );
		parts.rod( BLACK(), [ side + 0.12, deck + 1.1, z ], [ side + 0.3, deck + 1.1, z ], 0.32, 18 );

	}

	// The two hoses from the cabinet down to the ground and out to the right, ending at their valves.
	const hose = BLACK();
	const r = 0.04;
	for ( const [ i, z ] of [ hz - 0.5, hz + 0.5 ].entries() ) {

		const out = 5.5 + i * 0.4;
		const end = z - 2.2 - i * 0.5;
		parts.path( hose, [
			[ side + 0.3, deck + 0.8, z ],
			[ side + 0.55, deck * 0.5, z ],
			[ side + 0.8, r, z - 0.2 ],
			[ side + 2.5, r, z - 0.9 - i * 0.2 ],
			[ side + out - 0.6, r, end + 0.3 ],
			[ side + out, r, end ],
		], r, 10 );
		parts.box( mat( 0xe0a21b, { roughness: 0.6 } ), [ 0.7, 0.08, 0.5 ], [ side + out + 0.3, 0, end ] );
		parts.rod( BRIGHT(), [ side + out, r + 0.04, end ], [ side + out + 0.35, r + 0.04, end ], 0.05, 10 );
		parts.rod( mat( 0xb3262a, { roughness: 0.5 } ), [ side + out + 0.2, r + 0.04, end ], [ side + out + 0.2, r + 0.22, end ], 0.012, 6 );

	}

	// Kingpin plate.
	parts.box( DARK(), [ 1.2, 0.05, 1.0 ], [ 0, deck - 0.05, - l / 2 + 0.7 ] );

	return centred( parts );

}

// --- lattice tower ---------------------------------------------------------------------------

// A square lattice body from y0 (half-width h0) to y1 (h1): four corner legs, a strut round each
// panel point and X bracing in every panel on each face. Panels shrink with the width, so they
// stay about square.
function latticeBody( parts, steel, [ y0, h0 ], [ y1, h1 ], panels, { leg = 0.15, brace = 0.07 } = {} ) {

	const levels = [];
	for ( let i = 0; i <= panels; i ++ ) {

		const t = h0 === h1 ? i / panels : ( h0 * ( h1 / h0 ) ** ( i / panels ) - h0 ) / ( h1 - h0 );
		levels.push( [ y0 + ( y1 - y0 ) * t, h0 + ( h1 - h0 ) * t ] );

	}

	const corner = ( [ y, h ], sx, sz ) => [ sx * h, y, sz * h ];
	const faces = [ [ [ - 1, - 1 ], [ 1, - 1 ] ], [ [ 1, - 1 ], [ 1, 1 ] ], [ [ 1, 1 ], [ - 1, 1 ] ], [ [ - 1, 1 ], [ - 1, - 1 ] ] ];
	for ( let i = 0; i < panels; i ++ ) {

		const [ a, b ] = [ levels[ i ], levels[ i + 1 ] ];
		for ( const [ p, q ] of faces ) {

			bar( parts, steel, leg, corner( a, ...p ), corner( b, ...p ) );
			bar( parts, steel, brace, corner( a, ...p ), corner( b, ...q ) );
			bar( parts, steel, brace, corner( a, ...q ), corner( b, ...p ) );
			bar( parts, steel, brace * 0.8, corner( b, ...p ), corner( b, ...q ) );

		}

	}

	return levels;

}

// A crossarm off the body (half-width `root` at height y) reaching to x = side * tip: two bottom
// chords and two top chords from `depth` higher converging on the tip, laced in between.
function crossarm( parts, steel, side, y, root, tip, depth ) {

	const end = [ side * tip, y, 0 ];
	const at = ( from, t ) => from.map( ( v, i ) => v + ( end[ i ] - v ) * t );
	const lows = [ - 1, 1 ].map( sz => [ side * root, y, sz * root ] );
	const highs = [ - 1, 1 ].map( sz => [ side * root, y + depth, sz * root ] );
	const tipEnds = [ - 1, 1 ].map( sz => [ side * tip, y, sz * 0.12 ] );
	const tipTop = [ side * tip, y + 0.35, 0 ];
	for ( let k = 0; k < 2; k ++ ) {

		bar( parts, steel, 0.1, lows[ k ], tipEnds[ k ] );
		bar( parts, steel, 0.08, highs[ k ], tipTop );

	}

	bar( parts, steel, 0.06, tipEnds[ 0 ], tipEnds[ 1 ] );
	for ( const t of [ 0.35, 0.68 ] ) {

		const [ l0, l1 ] = lows.map( ( p, k ) => p.map( ( v, i ) => v + ( tipEnds[ k ][ i ] - v ) * t ) );
		const [ h0, h1 ] = highs.map( p => p.map( ( v, i ) => v + ( tipTop[ i ] - v ) * t ) );
		bar( parts, steel, 0.05, l0, l1 );
		bar( parts, steel, 0.05, l0, h0 );
		bar( parts, steel, 0.05, l1, h1 );
		bar( parts, steel, 0.045, l0, at( highs[ 1 ], t - 0.3 ) );
		bar( parts, steel, 0.045, l1, at( highs[ 0 ], t - 0.3 ) );

	}

	return end;

}

// A 230 kV double-circuit suspension tower 120 ft high: the body tapers from a 26 ft square base
// on four concrete piers to its waist at the bottom arms, three crossarms a side carry the six
// I-strings of porcelain bells with their clamps, and the peak carries two shield wire arms.
function latticeTower() {

	const parts = new Parts();
	const steel = GALVANISED();
	const base = 4.0;

	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.cylinder( CONCRETE(), 0.45, 0.3, [ sx * base, 0, sz * base ], 16 );

	const arms = [ [ 21.0, 6.4 ], [ 26.6, 7.4 ], [ 32.2, 6.4 ] ];
	latticeBody( parts, steel, [ 0.3, base ], [ 21.0, 1.3 ], 6, { leg: 0.17 } );
	latticeBody( parts, steel, [ 21.0, 1.3 ], [ 26.6, 1.15 ], 2 );
	latticeBody( parts, steel, [ 26.6, 1.15 ], [ 32.2, 1.0 ], 2 );
	latticeBody( parts, steel, [ 32.2, 1.0 ], [ 35.9, 0.55 ], 2, { leg: 0.12, brace: 0.06 } );

	// Leg stubs out of the piers.
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.box( DARK(), [ 0.3, 0.04, 0.3 ], [ sx * base, 0.3, sz * base ] );

	// Crossarms and their insulator strings with clamp and yoke at the bottom.
	for ( const [ i, [ y, tip ] ] of arms.entries() ) {

		const root = i === 0 ? 1.3 : i === 1 ? 1.15 : 1.0;
		const depth = i === 2 ? 2.2 : 2.8;
		for ( const side of [ - 1, 1 ] ) {

			const [ x ] = crossarm( parts, steel, side, y, root, tip, depth );
			insulatorString( parts, [ x, y - 0.05, 0 ], [ x, y - 2.45, 0 ] );
			parts.box( DARK(), [ 0.08, 0.06, 0.5 ], [ x, y - 2.55, 0 ] );
			for ( const z of [ - 0.22, 0.22 ] ) parts.box( DARK(), [ 0.08, 0.12, 0.12 ], [ x, y - 2.68, z ] );

		}

	}

	// The peak's shield wire arms and their clamps.
	for ( const side of [ - 1, 1 ] ) {

		const [ x, y ] = [ side * 4.4, 36.3 ];
		for ( const sz of [ - 1, 1 ] ) {

			bar( parts, steel, 0.07, [ side * 0.55, 35.9, sz * 0.55 ], [ x, y, sz * 0.08 ] );
			bar( parts, steel, 0.06, [ side * 0.75, 34.2, sz * 0.75 ], [ x, y - 0.1, sz * 0.08 ] );

		}

		parts.box( DARK(), [ 0.12, 0.25, 0.14 ], [ x, y, 0 ] );

	}

	// Danger sign on the front leg.
	// The leg's centre line runs from 4.0 out at y = 0.3 to 1.3 at y = 21; the sign sits on its
	// front face, just inside the corner.
	const h = base - 2.7 * ( 3.0 - 0.3 ) / 20.7;
	parts.box( mat( 0xd8d8d2, { roughness: 0.5 } ), [ 0.45, 0.3, 0.02 ], [ - h + 0.2, 3.0, - h - 0.1 ] );
	parts.box( mat( 0xb3262a, { roughness: 0.5 } ), [ 0.45, 0.09, 0.025 ], [ - h + 0.2, 3.2, - h - 0.1 ] );

	return parts.build();

}

// --- tower laydown ---------------------------------------------------------------------------

// An L angle (legs a, thickness t) lying along x from x0 to x1, its heel at [ y, z ] and its legs
// up and towards +z or -z.
function angle( parts, material, [ a, t ], [ x0, x1 ], [ y, z ], flip = 1 ) {

	const points = [ [ 0, 0 ], [ a, 0 ], [ a, t ], [ t, t ], [ t, a ], [ 0, a ] ].map( ( [ u, v ] ) => [ u * flip, v ] );
	const geometry = extruded( points, x1 - x0 );
	parts.add( material, geometry, _m.makeRotationY( Math.PI / 2 ).setPosition( ( x0 + x1 ) / 2, y, z ) );

}

// A lattice face lying flat at height y: legs from (x0, ±w0/2) to (x1, ±w1/2) about z = zc, with
// struts and X bracing in `panels` panels.
function flatFace( parts, steel, [ x0, x1 ], [ w0, w1 ], zc, y, panels ) {

	const leg = 0.15;
	const corner = ( t, s ) => [ x0 + ( x1 - x0 ) * t, y + leg / 2, zc + s * ( w0 + ( w1 - w0 ) * t ) / 2 ];
	for ( const s of [ - 1, 1 ] ) bar( parts, steel, leg, corner( 0, s ), corner( 1, s ) );
	for ( let i = 0; i <= panels; i ++ ) {

		const t = i / panels;
		bar( parts, steel, [ 0.06, 0.06 ], corner( t, - 1 ), corner( t, 1 ) );
		if ( i < panels ) {

			const u = ( i + 1 ) / panels;
			bar( parts, steel, [ 0.07, 0.07 ], corner( t, - 1 ), corner( u, 1 ) );
			bar( parts, steel, [ 0.07, 0.07 ], corner( t, 1 ), corner( u, - 1 ) );

		}

	}

}

// The steel for one tower at its site, being pre-assembled: a lower body face bolted up and
// lying on dunnage, a crossarm assembled beside it, bundles of loose angles banded on timbers,
// and a crate of bolts.
function towerLaydown() {

	const parts = new Parts();
	const steel = GALVANISED();
	const timber = TIMBER();
	const dunnage = 0.15;

	// The assembled face, tapering from 26 ft to 13 ft over 30 ft, on four timbers.
	const zc = - 1.2;
	for ( const x of [ - 4.0, - 1.4, 1.4, 4.0 ] ) parts.box( timber, [ 0.15, dunnage, 8.4 - ( x + 4.0 ) * 0.5 ], [ x, 0, zc ] );
	flatFace( parts, steel, [ - 4.6, 4.6 ], [ 8.0, 4.0 ], zc, dunnage, 4 );

	// A crossarm, assembled and lying on its side on two timbers.
	const az = 4.3;
	for ( const x of [ - 2.4, 1.6 ] ) parts.box( timber, [ 0.15, dunnage, 2.6 ], [ x, 0, az ] );
	const ay = dunnage + 0.05;
	for ( const s of [ - 1, 1 ] ) {

		bar( parts, steel, 0.1, [ - 3.0, ay, az + s * 1.1 ], [ 3.2, ay, az + s * 0.12 ] );
		bar( parts, steel, 0.08, [ - 3.0, ay + 1.0, az + s * 1.1 ], [ 3.2, ay + 0.2, az ] );
		bar( parts, steel, 0.05, [ - 3.0, ay, az + s * 1.1 ], [ - 3.0, ay + 1.0, az + s * 1.1 ] );

	}

	for ( const t of [ 0.35, 0.7 ] ) {

		const x = - 3.0 + 6.2 * t;
		const zw = 1.1 + ( 0.12 - 1.1 ) * t;
		const yh = 1.0 + ( 0.2 - 1.0 ) * t;
		bar( parts, steel, 0.05, [ x, ay, az - zw ], [ x, ay, az + zw ] );
		for ( const s of [ - 1, 1 ] ) bar( parts, steel, 0.05, [ x, ay, az + s * zw ], [ x, ay + yh, az + s * zw * 0.95 ] );

	}

	// Bundles of loose angles on timbers, banded, the longest at the back.
	const bundles = [ [ - 4.4, 1.6, 6.9, 5 ], [ - 4.4, 0.9, 6.1, 4 ], [ 2.0, 4.5, 6.6, 3 ] ];
	for ( const [ x0, x1, z, rows ] of bundles ) {

		const len = x1 - x0;
		for ( const x of [ x0 + 0.5, x1 - 0.5 ] ) parts.box( timber, [ 0.15, dunnage, 1.0 ], [ x, 0, z ] );
		const a = 0.1;
		for ( let layer = 0; layer < 3; layer ++ ) {

			for ( let i = 0; i < rows; i ++ ) angle( parts, steel, [ a, 0.012 ], [ x0, x1 ], [ dunnage + layer * 0.1, z - rows * 0.06 + i * 0.12 ] );

		}

		for ( const x of [ x0 + len * 0.25, x1 - len * 0.25 ] ) parts.box( DARK(), [ 0.03, 0.33, rows * 0.12 + 0.06 ], [ x, dunnage - 0.01, z - 0.06 ] );

	}

	// Crate of bolts, nuts and step bolts.
	parts.box( TIMBER(), [ 1.0, 0.12, 1.0 ], [ 3.3, 0, 5.2 ] );
	parts.box( mat( 0xb89a6a, { roughness: 0.9 } ), [ 0.9, 0.6, 0.9 ], [ 3.3, 0.12, 5.2 ] );

	return centred( parts );

}

// --- steel monopole --------------------------------------------------------------------------

const POLE_R = [ 0.68, 0.24 ];

// A 138 kV tangent monopole 100 ft high in weathering steel, twelve-sided and tapering, on a 7 ft
// drilled pier with its base plate and anchor bolts; three davit arms (two on the left, one on the
// right) each with a polymer I-string and clamp, and the shield wire peak on top.
function steelMonopole() {

	const parts = new Parts();
	const pole = WEATHERING();
	const pier = 0.6;
	parts.cylinder( CONCRETE(), 1.07, pier, [ 0, 0, 0 ], 24 );
	parts.cylinder( pole, 1.0, 0.07, [ 0, pier, 0 ], 12 );
	for ( let i = 0; i < 16; i ++ ) {

		const a = i / 16 * Math.PI * 2;
		parts.cylinder( DARK(), 0.04, 0.16, [ Math.cos( a ) * 0.86, pier, Math.sin( a ) * 0.86 ], 6 );

	}

	// The shaft, with the slip joints showing as a step where each section sleeves over the next.
	const y0 = pier + 0.07;
	const top = 29.9;
	const radius = y => POLE_R[ 0 ] + ( POLE_R[ 1 ] - POLE_R[ 0 ] ) * ( y - y0 ) / ( top - y0 );
	parts.cylinder( pole, POLE_R[ 0 ], top - y0, [ 0, y0, 0 ], 12, POLE_R[ 1 ] );
	for ( const y of [ 11.0, 21.0 ] ) parts.cylinder( pole, radius( y ) + 0.015, 1.4, [ 0, y - 1.4, 0 ], 12, radius( y ) + 0.012 );
	parts.box( DARK(), [ 0.04, 0.6, 0.02 ], [ 0, 2.2, - radius( 2.5 ) - 0.01 ] );

	// Davit arms: tapered tubes curving up from a bracket on the shaft.
	for ( const [ side, y ] of [ [ - 1, 23.0 ], [ 1, 25.2 ], [ - 1, 27.4 ] ] ) {

		const r = radius( y );
		const from = [ side * ( r - 0.05 ), y, 0 ];
		const bend = [ side * ( r + 1.6 ), y + 0.22, 0 ];
		const tip = [ side * ( r + 2.9 ), y + 0.5, 0 ];
		parts.box( pole, [ 0.08, 0.9, 0.5 ], [ side * ( r + 0.03 ), y - 0.45, 0 ] );
		parts.rod( pole, from, bend, [ 0.17, 0.12 ], 12 );
		parts.rod( pole, bend, tip, [ 0.12, 0.08 ], 12 );
		parts.sphere( pole, 0.12, bend, [ 12, 6 ] );
		parts.box( DARK(), [ 0.04, 0.2, 0.12 ], [ tip[ 0 ], tip[ 1 ] - 0.25, 0 ] );
		insulatorString( parts, [ tip[ 0 ], tip[ 1 ] - 0.25, 0 ], [ tip[ 0 ], tip[ 1 ] - 1.95, 0 ], { r: 0.06, pitch: 0.055, shed: 0.012, material: POLYMER(), segments: 10 } );
		parts.box( DARK(), [ 0.08, 0.14, 0.4 ], [ tip[ 0 ], tip[ 1 ] - 2.1, 0 ] );

	}

	// Pole cap and the shield wire peak with its clamp.
	parts.cylinder( pole, POLE_R[ 1 ] + 0.01, 0.05, [ 0, top, 0 ], 12 );
	parts.rod( pole, [ 0, top, 0 ], [ 0, 30.4, 0 ], [ 0.08, 0.05 ], 8 );
	parts.box( DARK(), [ 0.1, 0.08, 0.16 ], [ 0, 30.4, 0 ] );

	return parts.build();

}

// The same pole as delivered: three sections lying side by side on timber cribbing (the base
// section with its plate, the middle, and the top with its arm brackets and cap), the three davit
// arms on dunnage beside them.
function monopoleSections() {

	const parts = new Parts();
	const pole = WEATHERING();
	const crib = 0.45;
	const sections = [
		[ - 1.6, 11.0, 0.68, 0.53, true ],
		[ 0.15, 11.6, 0.55, 0.39, false ],
		[ 1.6, 10.4, 0.41, 0.24, false ],
	];
	for ( const [ z, length, r0, r1, plate ] of sections ) {

		const [ x0, x1 ] = [ - length / 2, length / 2 ];
		// Cribbing near each end: three crossed layers of 6 × 6 timbers, packed up under the narrow
		// end so the taper lies level along its underside.
		for ( const x of [ x0 + 1.5, x1 - 1.5 ] ) {

			parts.box( TIMBER(), [ 0.15, 0.15, 1.4 ], [ x - 0.25, 0, z ] );
			parts.box( TIMBER(), [ 0.15, 0.15, 1.4 ], [ x + 0.25, 0, z ] );
			parts.box( TIMBER(), [ 0.8, 0.15, 0.15 ], [ x, 0.15, z - 0.3 ] );
			parts.box( TIMBER(), [ 0.8, 0.15, 0.15 ], [ x, 0.15, z + 0.3 ] );
			parts.box( TIMBER(), [ 0.15, 0.15, 1.4 ], [ x, 0.3, z ] );
			const gap = ( r0 - r1 ) * ( x - x0 ) / length;
			if ( gap > 0.02 ) parts.box( TIMBER(), [ 0.15, gap, 0.6 ], [ x, crib, z ] );

		}

		parts.add( pole, poleGeometry( r0, r1, length ), _m.makeRotationZ( - Math.PI / 2 ).setPosition( x0, crib + r0, z ) );
		if ( plate ) parts.rod( pole, [ x0 - 0.07, crib + r0, z ], [ x0, crib + r0, z ], 1.0, 12 );
		else parts.rod( DARK(), [ x0 - 0.01, crib + r0, z ], [ x0, crib + r0, z ], r0 - 0.03, 12 );

	}

	// The top section's cap, then the davit arms on dunnage.
	const az = 2.85;
	for ( const x of [ - 2.5, 1.5 ] ) parts.box( TIMBER(), [ 0.15, 0.1, 1.6 ], [ x, 0, az ] );
	for ( let i = 0; i < 3; i ++ ) {

		const z = az - 0.5 + i * 0.5;
		const y = 0.1 + 0.17;
		parts.rod( pole, [ - 3.2, y, z ], [ - 1.6, y, z ], [ 0.17, 0.12 ], 12 );
		parts.rod( pole, [ - 1.6, y, z ], [ 1.9, y, z ], [ 0.12, 0.08 ], 12 );
		parts.box( pole, [ 0.08, 0.5, 0.45 ], [ - 3.24, 0.1, z ] );

	}

	return centred( parts );

}

// A twelve-sided tapering shaft from r0 at y = 0 to r1 at y = length (laid down by the caller).
function poleGeometry( r0, r1, length ) {

	const scratch = new Parts();
	scratch.cylinder( WEATHERING(), r0, length, [ 0, 0, 0 ], 12, r1 );
	return scratch.lists.get( WEATHERING() )[ 0 ];

}

// --- wood H-frame ----------------------------------------------------------------------------

// A 69 kV H-frame: two 70 ft class 1 poles set 9 ft deep (61 ft out of the ground) 11 ft apart, a
// double 28 ft wood crossarm bolted through them 6 ft from the top with steel braces, an X-brace
// between the poles below, three suspension strings of porcelain bells, the shield wire clamps on
// the pole tops and a ground wire down one pole.
function woodHFrame() {

	const parts = new Parts();
	const wood = mat( 0x6b5338, { roughness: 0.95 } );
	const arm = mat( 0x7a6448, { roughness: 0.95 } );
	const height = 61 * FT;
	const px = 5.5 * FT;
	const armY = height - 6 * FT;

	for ( const s of [ - 1, 1 ] ) {

		parts.cylinder( wood, 0.19, height, [ s * px, 0, 0 ], 14, 0.115 );
		parts.cylinder( DARK(), 0.13, 0.04, [ s * px, height, 0 ], 10 );
		parts.box( DARK(), [ 0.1, 0.14, 0.12 ], [ s * px, height + 0.02, 0 ] );

	}

	// The crossarm: a timber each side of the poles, with bolts through and braces down to the poles.
	const along = 28 * FT;
	for ( const sz of [ - 1, 1 ] ) parts.box( arm, [ along, 0.24, 0.14 ], [ 0, armY - 0.12, sz * 0.21 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.rod( STEEL(), [ s * px, armY, - 0.32 ], [ s * px, armY, 0.32 ], 0.012, 6 );
		for ( const sz of [ - 1, 1 ] ) bar( parts, STEEL(), [ 0.06, 0.012 ], [ s * px, armY - 1.4, sz * 0.15 ], [ s * ( px + 1.5 ), armY - 0.12, sz * 0.21 ] );

	}

	// X-brace on the front face of the poles.
	const xb = [ armY - 0.8, armY - 6.5 ];
	const z = - 0.18;
	bar( parts, arm, [ 0.14, 0.09 ], [ - px, xb[ 0 ], z ], [ px, xb[ 1 ], z ] );
	bar( parts, arm, [ 0.14, 0.09 ], [ px, xb[ 0 ], z - 0.1 ], [ - px, xb[ 1 ], z - 0.1 ] );

	// Suspension strings of six bells and their clamps.
	for ( const x of [ - 11 * FT, 0, 11 * FT ] ) {

		parts.box( DARK(), [ 0.1, 0.05, 0.56 ], [ x, armY, 0 ] );
		insulatorString( parts, [ x, armY - 0.24, 0 ], [ x, armY - 1.25, 0 ] );
		parts.box( DARK(), [ 0.08, 0.1, 0.35 ], [ x, armY - 1.35, 0 ] );

	}

	// Ground wire stapled down the right pole.
	parts.rod( mat( 0xb06a3a, { roughness: 0.4, metalness: 0.7 } ), [ px + 0.12, 0, - 0.04 ], [ px + 0.12, height, - 0.04 ], 0.006, 4 );
	return parts.build();

}

// --- wind turbine ----------------------------------------------------------------------------

// A finished 3 MW class turbine at 100 m hub height: a tapering four-section steel tower (14 ft at
// the base) on the foundation pedestal with its door and steps, the nacelle on the yaw bearing,
// the hub and nose cone, and three of the 230 ft blades (the same blade as the transport and
// laydown pieces), one straight up. The rotor faces the front.
function windTurbine() {

	const parts = new Parts();
	const white = WHITE();
	const hubY = 100;
	const towerTop = hubY - 2.1;
	const [ r0, r1 ] = [ 7 * FT, 1.55 ];

	// Pedestal, tower, the flanges between sections and the door with its steps.
	parts.cylinder( CONCRETE(), 3.0, 0.4, [ 0, 0, 0 ], 32 );
	parts.cylinder( white, r0, towerTop - 0.4, [ 0, 0.4, 0 ], 32, r1 );
	const radius = y => r0 + ( r1 - r0 ) * ( y - 0.4 ) / ( towerTop - 0.4 );
	for ( const y of [ 0.4, 24, 48, 72 ] ) parts.cylinder( mat( 0xdcdcd7, { roughness: 0.5 } ), radius( y ) + 0.04, 0.12, [ 0, y, 0 ], 32 );
	const doorZ = - r0 + 0.08;
	parts.box( mat( 0xc8cac6, { roughness: 0.5 } ), [ 0.9, 2.1, 0.12 ], [ 0, 1.3, doorZ - 0.05 ] );
	parts.box( GALVANISED(), [ 1.6, 0.06, 1.0 ], [ 0, 1.2, - r0 - 0.4 ] );
	for ( const s of [ - 1, 1 ] ) bar( parts, GALVANISED(), 0.07, [ s * 0.75, 0.4, - r0 - 0.85 ], [ s * 0.75, 1.2, - r0 - 0.85 ] );
	stairs( parts, [ 0, - r0 - 0.9 ], 1.0, 1.2, - 1 );

	// Yaw bearing and the nacelle, set back so the rotor clears the tower.
	parts.cylinder( DARK(), r1 + 0.1, 0.25, [ 0, towerTop, 0 ], 32 );
	const nb = towerTop + 0.25;
	const [ nl, nw, nh ] = [ 11.0, 3.9, 3.4 ];
	const nz = 1.6;
	parts.add( white, extruded( roundedTop( nw, nh, 0.7 ), nl ), _m.makeTranslation( 0, nb, nz ) );
	for ( let i = 1; i < 6; i ++ ) parts.add( mat( 0xd0d2ce, { roughness: 0.5 } ), extruded( roundedTop( nw + 0.02, nh + 0.01, 0.7 ), 0.03 ), _m.makeTranslation( 0, nb, nz - nl / 2 + i * nl / 6 ) );
	const back = nz + nl / 2;
	parts.box( DARK(), [ 2.6, 1.8, 0.04 ], [ 0, nb + 0.8, back + 0.02 ] );
	// Wind sensors and the aviation lights on the roof at the back.
	parts.rod( STEEL(), [ 0, nb + nh, back - 1.2 ], [ 0, nb + nh + 1.2, back - 1.2 ], 0.04, 6 );
	parts.rod( STEEL(), [ - 0.6, nb + nh + 1.2, back - 1.2 ], [ 0.6, nb + nh + 1.2, back - 1.2 ], 0.03, 6 );
	for ( const s of [ - 1, 1 ] ) {

		parts.cylinder( STEEL(), 0.06, 0.25, [ s * 0.6, nb + nh + 1.2, back - 1.2 ], 8 );
		parts.cylinder( RED_LAMP(), 0.14, 0.18, [ s * 1.0, nb + nh - 0.05, back - 0.6 ], 10 );

	}

	// Hub and nose cone ahead of the nacelle.
	const hz = nz - nl / 2 - 1.6;
	parts.rod( white, [ 0, hubY, nz - nl / 2 + 0.05 ], [ 0, hubY, hz + 0.5 ], [ 1.6, 1.9 ], 32 );
	parts.rod( white, [ 0, hubY, hz + 0.5 ], [ 0, hubY, hz - 2.4 ], [ 1.9, 0.55 ], 32 );
	parts.sphere( white, 0.55, [ 0, hubY, hz - 2.4 ], [ 16, 8 ], [ 1, 1, 0.8 ] );

	// Three blades, built along z by the laydown pieces' blade() and turned out from the hub.
	const root = 2.0;
	for ( const a of [ 90, 210, 330 ] ) {

		const th = a * DEG;
		_m.makeRotationZ( th - Math.PI / 2 ).multiply( _r.makeRotationX( - Math.PI / 2 ) );
		_m.setPosition( Math.cos( th ) * root, hubY + Math.sin( th ) * root, hz );
		transplant( parts, p => blade( p, [ 0, 0, 0 ], { roll: 12 * DEG } ), _m );

	}

	return parts.build();

}

// --- met tower -------------------------------------------------------------------------------

// A 60 m guyed met mast: an 18 in triangular lattice of tubes on a pinned base, guyed at four
// levels to three anchors 36 m out (one straight ahead), with yellow guards on the lower guys. Cup anemometers on
// booms at 60, 58, 50, 40 and 30 m, wind vanes at 57 and 38 m, a lightning rod on top, and the
// data logger box with its solar panel near the bottom.
function metTower() {

	const parts = new Parts();
	const steel = GALVANISED();
	const height = 60;
	const R = 0.46 / Math.sqrt( 3 );
	const corner = ( k, y ) => [ R * Math.cos( k * 2 * Math.PI / 3 - Math.PI / 2 ), y, R * Math.sin( k * 2 * Math.PI / 3 - Math.PI / 2 ) ];

	// Base pad, pinned base plate and the three legs with zig-zag lacing on each face.
	parts.box( CONCRETE(), [ 1.2, 0.3, 1.2 ], [ 0, 0, 0 ] );
	parts.cylinder( steel, 0.35, 0.03, [ 0, 0.3, 0 ], 12 );
	const y0 = 0.33;
	for ( let k = 0; k < 3; k ++ ) parts.rod( steel, corner( k, y0 ), corner( k, height ), 0.022, 6 );
	const pitch = 0.6;
	const n = Math.floor( ( height - y0 ) / pitch );
	for ( let i = 0; i < n; i ++ ) {

		const [ ya, yb ] = [ y0 + i * pitch, y0 + ( i + 1 ) * pitch ];
		for ( let k = 0; k < 3; k ++ ) parts.rod( steel, corner( k, i % 2 ? yb : ya ), corner( ( k + 1 ) % 3, i % 2 ? ya : yb ), 0.008, 4 );

	}

	// Guys: four levels to each of three anchors, the anchor rods and blocks, and the guy guards.
	const anchorR = 36;
	const levels = [ 15, 30, 45, 58 ];
	for ( let k = 0; k < 3; k ++ ) {

		// Each anchor straight out from a leg, the guys made off to that leg.
		const a = k * 120 - 90;
		const d = [ Math.cos( a * DEG ), Math.sin( a * DEG ) ];
		const anchor = [ d[ 0 ] * anchorR, 0.35, d[ 1 ] * anchorR ];
		parts.box( CONCRETE(), [ 0.7, 0.2, 0.7 ], [ anchor[ 0 ], 0, anchor[ 2 ] ] );
		const rodTop = [ anchor[ 0 ] - d[ 0 ] * 0.3, 0.6, anchor[ 2 ] - d[ 1 ] * 0.3 ];
		parts.rod( steel, [ anchor[ 0 ], 0.2, anchor[ 2 ] ], rodTop, 0.025, 6 );
		for ( const y of levels ) {

			const from = corner( k, y );
			parts.rod( STEEL(), from, rodTop, 0.022, 4 );
			// A yellow guard sleeve on the bottom 2.5 m of each guy.
			const t = 2.5 / Math.hypot( from[ 0 ] - rodTop[ 0 ], from[ 1 ] - rodTop[ 1 ], from[ 2 ] - rodTop[ 2 ] );
			parts.rod( mat( 0xf2c418, { roughness: 0.5 } ), rodTop, rodTop.map( ( v, i ) => v + ( from[ i ] - v ) * t ), 0.045, 6 );

		}

	}

	// Instrument booms pointing out to the left and right, each with a cup anemometer or a vane.
	const booms = [ [ 58, - 1, 'cups' ], [ 57, 1, 'vane' ], [ 50, - 1, 'cups' ], [ 40, 1, 'cups' ], [ 38, - 1, 'vane' ], [ 30, - 1, 'cups' ] ];
	for ( const [ y, side, kind ] of booms ) {

		const tip = [ side * 2.4, y, 0 ];
		parts.rod( steel, [ side * R * 0.5, y, 0 ], tip, 0.02, 6 );
		parts.rod( steel, [ side * R * 0.5, y - 0.6, 0 ], [ side * 1.0, y, 0 ], 0.01, 4 );
		parts.rod( steel, tip, [ tip[ 0 ], y + 0.4, 0 ], 0.012, 6 );
		if ( kind === 'cups' ) cups( parts, [ tip[ 0 ], y + 0.4, 0 ] );
		else vane( parts, [ tip[ 0 ], y + 0.4, 0 ] );

	}

	// The top anemometer on its mast and the lightning rod.
	parts.rod( steel, [ 0, height, 0 ], [ 0, height + 0.6, 0 ], 0.02, 6 );
	cups( parts, [ 0, height + 0.6, 0 ] );
	parts.rod( BRIGHT(), [ corner( 1, 0 )[ 0 ], height, corner( 1, 0 )[ 2 ] ], [ corner( 1, 0 )[ 0 ], height + 1.5, corner( 1, 0 )[ 2 ] ], 0.008, 4 );

	// Logger box and its solar panel facing the front.
	parts.box( mat( 0xd8d8d2, { roughness: 0.5 } ), [ 0.4, 0.5, 0.2 ], [ 0, 1.6, - R - 0.12 ] );
	parts.block( mat( 0x1b2840, { roughness: 0.25, metalness: 0.35 } ), [ 0.5, 0.03, 0.6 ], [ 0, 2.6, - R - 0.3 ], [ 50 * DEG, 0, 0 ] );
	parts.rod( steel, [ 0, 2.4, - R ], [ 0, 2.55, - R - 0.25 ], 0.015, 4 );

	return parts.build();

}

// A cup anemometer whose hub sits on top of `at`: three cups on arms round a short spindle.
function cups( parts, [ x, y, z ] ) {

	const black = BLACK();
	parts.cylinder( black, 0.03, 0.12, [ x, y, z ], 8 );
	for ( let i = 0; i < 3; i ++ ) {

		const a = i * 2 * Math.PI / 3;
		const end = [ x + Math.cos( a ) * 0.14, y + 0.1, z + Math.sin( a ) * 0.14 ];
		parts.rod( black, [ x, y + 0.1, z ], end, 0.005, 4 );
		parts.sphere( black, 0.035, end, [ 8, 4 ] );

	}

}

// A wind vane on top of `at`: a body on a spindle, a tail fin behind and a counterweight ahead.
function vane( parts, [ x, y, z ] ) {

	const black = BLACK();
	parts.cylinder( black, 0.025, 0.1, [ x, y, z ], 8 );
	parts.rod( black, [ x, y + 0.12, z - 0.15 ], [ x, y + 0.12, z + 0.3 ], 0.008, 4 );
	parts.box( black, [ 0.005, 0.12, 0.14 ], [ x, y + 0.06, z + 0.25 ] );
	parts.sphere( black, 0.025, [ x, y + 0.12, z - 0.15 ], [ 8, 4 ] );

}
