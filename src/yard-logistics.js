import { CylinderGeometry, DoubleSide, MathUtils, Matrix4, PlaneGeometry, RepeatWrapping, SphereGeometry } from 'three';
import { drawn, FT, IN, mat, Parts } from './parts.js';
import { memberGeometry } from './plant-parts.js';
import { truck } from './road-plant.js';
import { centred, tractor } from './renewables.js';

// Yard logistics, deliveries and site storage built in code at real North American sizes: a
// rough-terrain forklift and a mobile yard ramp for the laydown yard; a gas cylinder cage, a walk-in
// hazmat locker and a flammables cabinet for the stores; an ADA ramp and a stair unit for the
// office trailers; a GNSS base station; the trucks that come through the gate (a rollback with a
// scissor lift, a front-load refuse truck, a toilet service truck and crane counterweights on a
// lowboy); a welding screen; and scaffold tubes, scaffold frames and insulation as delivered. Like
// the other built-in pieces each stands on y = 0 with its front facing -Z (+X is its right).

const DEG = MathUtils.DEG2RAD;

export const YARD_LOGISTICS_ITEMS = [
	// Material handling.
	{ id: 'rt-forklift-8000lb', name: 'Rough-terrain forklift, straight mast (8,000 lb, 4WD, 21 ft lift, forks lowered)', category: 'Material handling',
		keywords: 'rough terrain forklift rt forklift all terrain forklift straight mast forklift masted forklift yard forklift lumber yard 4x4 4wd pneumatic tire forks',
		build: rtForklift },
	{ id: 'yard-ramp-mobile', name: 'Mobile yard ramp (30 ft incline + 6 ft level-off, 84 in wide, 16,000 lb, steel grating)', category: 'Material handling',
		keywords: 'yard ramp mobile ramp forklift ramp container ramp loading ramp dock ramp portable dock trailer ramp truck loading ramp no dock unloading',
		build: yardRamp },

	// Site stores.
	{ id: 'gas-cylinder-cage', name: 'Gas cylinder storage cage, fuel gas and oxygen separated (6 × 4 × 7 ft, mesh, roof)', category: 'Site services',
		keywords: 'gas cage cylinder cage propane cage bottle cage oxygen acetylene storage gas bottles cylinder storage lockable welding gas compressed gas',
		build: gasCage },
	{ id: 'hazmat-storage-locker-8x10', name: 'Hazmat / flammables storage building, walk-in (10 × 8 ft, containment sump, vents)', category: 'Site services',
		keywords: 'hazmat locker chemical storage building flammable storage paint locker dangerous goods shed whmis containment sump fuel storage haz mat',
		build: hazmatLocker },
	{ id: 'flammables-cabinet-45gal', name: 'Flammable liquids safety cabinet (45 gal, 43 × 18 × 65 in, yellow)', category: 'Site services',
		keywords: 'flammable cabinet safety cabinet flammables cabinet fuel cabinet paint cabinet yellow cabinet gas cans storage justrite',
		build: flammablesCabinet },

	// Office trailer access.
	{ id: 'trailer-ramp-ada-30ft', name: 'Aluminum access ramp to office trailer, ADA switchback (30 ft of ramp, 30 in rise, 5 × 5 ft top landing)', category: 'Site trailers & containers',
		keywords: 'ada ramp wheelchair ramp accessible ramp trailer ramp aluminum ramp modular ramp switchback handicap ramp office trailer access',
		build: adaRamp },
	{ id: 'trailer-stairs-landing', name: 'Office trailer steel stairs with landing (4 risers, 5 × 5 ft landing, handrails)', category: 'Site trailers & containers',
		keywords: 'trailer stairs office trailer steps stair unit landing osha stairs galvanized steps porch steps mobile office stairs',
		build: trailerStairs },

	// Survey.
	{ id: 'gnss-base-station-tripod', name: 'GNSS / RTK base station on tripod with UHF radio mast (14 ft), battery and case', category: 'Site services',
		keywords: 'gnss base station gps base rtk base radio repeater survey base machine control base station tripod antenna surveyor',
		build: gnssBase },

	// Deliveries and service trucks.
	{ id: 'rollback-truck-21ft', name: 'Rollback tilt-deck truck carrying a scissor lift (21 ft deck)', category: 'Vehicles',
		keywords: 'rollback truck tilt deck car carrier flatbed tow truck landoll equipment delivery rental delivery scissor lift delivery slide back',
		build: rollbackTruck },
	{ id: 'frontload-refuse-truck', name: 'Front-load refuse truck (40 yd³ body, tandem, forks lowered)', category: 'Vehicles',
		keywords: 'front loader garbage truck refuse truck front load waste truck commercial garbage truck dumpster truck bin truck trash truck packer',
		build: frontLoadTruck },
	{ id: 'septic-service-truck', name: 'Portable toilet service truck (1,500 gal waste / 500 gal fresh water, carrier deck with 2 toilets)', category: 'Vehicles',
		keywords: 'porta potty truck toilet service truck honey wagon pump truck vacuum truck septic truck sanitation truck restroom service portable toilet delivery',
		build: septicTruck },
	{ id: 'crane-counterweight-lowboy', name: 'Crane counterweight slabs on lowboy with tractor (4 × 10 t, tri-axle)', category: 'Vehicles',
		keywords: 'crane counterweight counter weight crane ballast slabs lowboy load crane support truck assist truck crane rigging delivery heavy haul',
		build: counterweightLowboy },

	// Hot work.
	{ id: 'welding-screen-3panel', name: 'Welding screen, 3-panel on castors (6 × 6 ft panels, amber curtains)', category: 'Site services',
		keywords: 'welding screen welding curtain weld screen arc flash screen hot work screen welding booth amber curtain spark screen',
		build: weldingScreen },

	// Materials as delivered.
	{ id: 'scaffold-tube-rack', name: 'Scaffold tubes on stacking racks (21 ft tubes, 2 racks of 160) and a stillage of fittings', category: 'Materials',
		keywords: 'scaffold tube scaffold pipe tube and clamp tube and coupler scaffold material couplers clamps fittings stillage rack laydown 48 mm',
		build: scaffoldTubeRack },
	{ id: 'scaffold-frame-pallet', name: 'Scaffold frames and cross braces on dunnage (20 walk-thru frames 5 × 6.5 ft, 20 braces)', category: 'Materials',
		keywords: 'scaffold frames frame scaffold walk through frames cross braces scaffold material bundle laydown delivery mason frames',
		build: scaffoldFramePallet },
	{ id: 'insulation-bundle-pallet', name: 'Mineral wool batt insulation, poly-wrapped bags on pallet (4 × 4 × 8 ft, 18 bags)', category: 'Materials',
		keywords: 'insulation batts batt insulation mineral wool rockwool stone wool fiberglass bags pallet bundle envelope safe n sound delivery',
		build: insulationPallet },
];

// --- shared colours and pieces -------------------------------------------------------------------

const paint = color => mat( color, { roughness: 0.5, metalness: 0.2 } );
const YELLOW = () => paint( 0xf2b200 );
const DARK = () => mat( 0x2c2e31, { roughness: 0.7, metalness: 0.2 } );
const BLACK = () => mat( 0x18191b, { roughness: 0.85 } );
const RUBBER = () => mat( 0x161718, { roughness: 0.9 } );
const STEEL = () => mat( 0x7d8287, { roughness: 0.5, metalness: 0.6 } );
const BRIGHT = () => mat( 0xc9ccce, { roughness: 0.35, metalness: 0.3 } );
const GALV = () => mat( 0xa9adb0, { roughness: 0.45, metalness: 0.65 } );
const ALU = () => mat( 0xc3c7ca, { roughness: 0.35, metalness: 0.65 } );
const GLASS = () => mat( 0x2b3d48, { roughness: 0.1, metalness: 0.3 } );
const TIMBER = () => mat( 0x9c7a50, { roughness: 0.95 } );
const LAMP = () => mat( 0xfff3c9, { roughness: 0.3, emissive: 0x6b6040 } );
const AMBER = () => mat( 0xff9a1a, { roughness: 0.3, emissive: 0xc76a00, emissiveIntensity: 0.6 } );
const RED_LAMP = () => mat( 0xb3141b, { roughness: 0.3, emissive: 0x7a0a0e, emissiveIntensity: 0.6 } );

// A tyre on its rim with the axle across, standing on the ground at (x, z).
function tyre( parts, radius, width, [ x, z ], rim = BRIGHT() ) {

	parts.rod( RUBBER(), [ x - width / 2, radius, z ], [ x + width / 2, radius, z ], radius, 20 );
	parts.rod( rim, [ x - width / 2 - 0.005, radius, z ], [ x + width / 2 + 0.005, radius, z ], radius * 0.55, 14 );

}

// An axle across at z with dual tyres each side, `x` out from the middle.
function dualAxle( parts, z, r = 0.42, x = 0.93 ) {

	parts.rod( DARK(), [ - x, r, z ], [ x, r, z ], 0.07, 8 );
	for ( const s of [ - 1, 1 ] ) for ( const d of [ - 0.14, 0.14 ] ) tyre( parts, r, 0.26, [ s * x + d, z ] );

}

// A hydraulic cylinder from its base to its rod end: the barrel for the first 60%, the rod after.
function ram( parts, radius, a, b ) {

	const split = a.map( ( v, i ) => v + ( b[ i ] - v ) * 0.6 );
	parts.rod( DARK(), a, split, radius, 10 );
	parts.rod( BRIGHT(), split, b, radius * 0.6, 8 );

}

// A box of cross-section [ w, h ] from point a to point b.
function member( parts, material, section, a, b ) {

	parts.add( material, memberGeometry( section, a, b ) );

}

// A flat sign or panel of [ w, h ] centred on `centre`, facing -Z (or +Z with `turn` π, or a side).
function panel( parts, material, [ w, h ], centre, turn = Math.PI ) {

	parts.add( material, new PlaneGeometry( w, h ), new Matrix4().makeRotationY( turn ).setPosition( ...centre ) );

}

// The parts of `from` moved by `matrix` into `parts`.
function moveInto( parts, from, matrix ) {

	for ( const [ material, geometries ] of from.lists ) for ( const geometry of geometries ) parts.add( material, geometry, matrix );
	from.lists.clear();

}

// A chain from a to b with a binder half way, for a load tied down on a deck.
function chain( parts, a, b ) {

	parts.rod( STEEL(), a, b, 0.012, 5 );
	const m = a.map( ( v, i ) => ( v + b[ i ] ) / 2 );
	parts.box( DARK(), [ 0.06, 0.06, 0.06 ], [ m[ 0 ], m[ 1 ] - 0.03, m[ 2 ] ] );

}

// Welded wire mesh (2 in squares), drawn once and repeated; see-through between the wires.
function weldMesh() {

	const material = drawn( 'weld mesh 2 in', [ 64, 64 ], ( ctx, w, h ) => {

		ctx.strokeStyle = '#b4b8bb';
		ctx.lineWidth = 7;
		ctx.strokeRect( 0, 0, w, h );

	}, { side: DoubleSide, metalness: 0.4 } );
	material.map.wrapS = material.map.wrapT = RepeatWrapping;
	return material;

}

// A mesh panel of [ w, h ] centred on `centre`, turned `turn` about the vertical.
function meshPanel( parts, [ w, h ], centre, turn = 0 ) {

	const geometry = new PlaneGeometry( w, h );
	const uv = geometry.attributes.uv;
	for ( let i = 0; i < uv.count; i ++ ) uv.setXY( i, uv.getX( i ) * w / ( 2 * IN ), uv.getY( i ) * h / ( 2 * IN ) );
	parts.add( weldMesh(), geometry, new Matrix4().makeRotationY( turn ).setPosition( ...centre ) );

}

// Lines of text, centred, on a sign of the given colours.
function textSign( key, [ w, h ], lines, { bg = '#ffffff', fg = '#141414', border = null } = {} ) {

	return drawn( key, [ w, h ], ( ctx ) => {

		ctx.fillStyle = bg;
		ctx.fillRect( 0, 0, w, h );
		if ( border ) {

			ctx.strokeStyle = border;
			ctx.lineWidth = h * 0.06;
			ctx.strokeRect( h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1 );

		}

		ctx.fillStyle = fg;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		lines.forEach( ( [ text, size ], i ) => {

			ctx.font = `bold ${ size }px sans-serif`;
			ctx.fillText( text, w / 2, h * ( i + 0.5 ) / lines.length + 2 );

		} );

	} );

}

// The NFPA 704 fire diamond: health (blue), flammability (red), instability (yellow), special.
function fireDiamond( health, fire, instability ) {

	return drawn( `nfpa 704 ${ health }${ fire }${ instability }`, [ 256, 256 ], ( ctx ) => {

		const quads = [
			[ '#d9241c', [ [ 128, 4 ], [ 190, 66 ], [ 128, 128 ], [ 66, 66 ] ], fire, [ 128, 70 ] ],
			[ '#1d5fb4', [ [ 66, 66 ], [ 128, 128 ], [ 66, 190 ], [ 4, 128 ] ], health, [ 68, 130 ] ],
			[ '#f4d10c', [ [ 190, 66 ], [ 252, 128 ], [ 190, 190 ], [ 128, 128 ] ], instability, [ 188, 130 ] ],
			[ '#ffffff', [ [ 128, 128 ], [ 190, 190 ], [ 128, 252 ], [ 66, 190 ] ], '', [ 128, 190 ] ],
		];
		ctx.lineWidth = 6;
		ctx.strokeStyle = '#111';
		ctx.font = 'bold 56px sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		for ( const [ colour, points, text, [ tx, ty ] ] of quads ) {

			ctx.beginPath();
			points.forEach( ( [ x, y ], i ) => i ? ctx.lineTo( x, y ) : ctx.moveTo( x, y ) );
			ctx.closePath();
			ctx.fillStyle = colour;
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = '#111';
			ctx.fillText( String( text ), tx, ty );

		}

	} );

}

// A hazard class placard (a diamond in one colour with its name and class number).
function placard( key, colour, text, number, fg = '#ffffff' ) {

	return drawn( key, [ 256, 256 ], ( ctx ) => {

		ctx.beginPath();
		ctx.moveTo( 128, 4 );
		ctx.lineTo( 252, 128 );
		ctx.lineTo( 128, 252 );
		ctx.lineTo( 4, 128 );
		ctx.closePath();
		ctx.fillStyle = colour;
		ctx.fill();
		ctx.lineWidth = 5;
		ctx.strokeStyle = fg;
		ctx.beginPath();
		ctx.moveTo( 128, 16 );
		ctx.lineTo( 240, 128 );
		ctx.lineTo( 128, 240 );
		ctx.lineTo( 16, 128 );
		ctx.closePath();
		ctx.stroke();
		ctx.fillStyle = fg;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.font = 'bold 30px sans-serif';
		ctx.fillText( text, 128, 128 );
		ctx.font = 'bold 34px sans-serif';
		ctx.fillText( number, 128, 205 );

	} );

}

// --- rough-terrain forklift ----------------------------------------------------------------------

// An 8,000 lb straight-mast rough-terrain forklift, 4WD on four 1.16 m lugged tyres (2.35 m
// wheelbase, 2.05 m wide), as rental fleets and lumber yards run them: the mast lowered (2.9 m, for
// about a 21 ft lift) with its tilt rams and lift cylinder, the carriage and load backrest down
// and 48 in forks flat on the ground; the operator under an open overhead guard, the engine
// behind, the counterweight at the back. About 5.5 m to the fork tips.
function rtForklift() {

	const parts = new Parts();
	const body = YELLOW();
	const dark = DARK();
	const black = BLACK();
	const steel = STEEL();
	const r = 0.58;
	const tw = 0.43;
	const tx = 0.8;
	const rear = 2.35;

	// Lugged tyres on yellow rims and the axles between them.
	for ( const z of [ 0, rear ] ) {

		parts.box( dark, [ 1.2, 0.22, 0.3 ], [ 0, r - 0.11, z ] );
		for ( const s of [ - 1, 1 ] ) lugTyre( parts, r, tw, [ s * tx, z ], body );

	}

	// Frame between the tyres with the nose the mast pivots on, the fenders, the operator's deck and
	// steps, the engine hood with its louvres, and the counterweight with lamps and a tow pin.
	parts.box( body, [ 1.1, 0.78, 3.15 ], [ 0, 0.42, 1.38 ] );
	parts.box( dark, [ 0.8, 0.4, 0.5 ], [ 0, 0.45, - 0.45 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( body, [ 0.56, 0.06, 1.3 ], [ s * tx, 1.2, 0 ] );
		parts.box( body, [ 0.56, 0.06, 1.3 ], [ s * tx, 1.2, rear ] );

	}

	parts.box( body, [ 2.0, 0.1, 1.05 ], [ 0, 1.18, 1.08 ] );
	for ( const y of [ 0.45, 0.85 ] ) parts.box( dark, [ 0.42, 0.04, 0.22 ], [ - 0.76, y, 1.17 ] );
	parts.box( dark, [ 0.04, 0.8, 0.04 ], [ - 0.95, 0.45, 1.06 ] );
	parts.box( body, [ 1.7, 0.52, 1.33 ], [ 0, 1.2, 2.29 ] );
	for ( const s of [ - 1, 1 ] ) for ( let i = 0; i < 5; i ++ ) parts.box( dark, [ 0.012, 0.035, 0.7 ], [ s * 0.855, 1.3 + i * 0.07, 2.4 ] );
	parts.box( body, [ 2.0, 1.2, 0.36 ], [ 0, 0.45, 3.13 ] );
	parts.box( body, [ 1.9, 0.1, 0.3 ], [ 0, 1.65, 3.1 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( RED_LAMP(), [ 0.14, 0.09, 0.02 ], [ s * 0.75, 1.35, 3.315 ] );
		parts.box( LAMP(), [ 0.14, 0.09, 0.02 ], [ s * 0.55, 1.35, 3.315 ] );

	}

	parts.rod( steel, [ 0, 0.62, 3.3 ], [ 0, 0.62, 3.42 ], 0.05, 10 );
	parts.rod( black, [ 0.6, 1.7, 2.7 ], [ 0.6, 2.25, 2.7 ], 0.04, 8 );

	// The operator's station: seat, steering column and wheel, joystick and dash.
	parts.box( black, [ 0.5, 0.12, 0.48 ], [ 0, 1.42, 1.35 ] );
	parts.block( black, [ 0.5, 0.62, 0.1 ], [ 0, 1.82, 1.62 ], [ - 0.15, 0, 0 ] );
	parts.box( dark, [ 0.5, 0.18, 0.4 ], [ 0, 1.28, 1.35 ] );
	parts.block( dark, [ 0.9, 0.5, 0.25 ], [ 0, 1.5, 0.72 ], [ 0.3, 0, 0 ] );
	parts.rod( dark, [ 0, 1.6, 0.8 ], [ 0, 1.85, 1.02 ], 0.035, 8 );
	parts.rod( black, [ - 0.18, 1.86, 1.02 ], [ 0.18, 1.86, 1.02 ], 0.012, 6 );
	parts.add( black, new CylinderGeometry( 0.18, 0.18, 0.03, 18, 1, true ), new Matrix4().makeRotationX( - 0.6 ).setPosition( 0, 1.87, 1.04 ) );
	parts.rod( black, [ 0.35, 1.45, 1.2 ], [ 0.35, 1.65, 1.15 ], 0.015, 6 );

	// Open overhead guard: four posts, the roof frame and its bars, work lamps and a beacon.
	const guardTop = 2.4;
	for ( const z of [ 0.5, 1.68 ] ) for ( const s of [ - 1, 1 ] ) parts.box( dark, [ 0.07, guardTop - 1.26, 0.07 ], [ s * 0.9, 1.26, z ] );
	for ( const z of [ 0.5, 1.68 ] ) parts.box( dark, [ 1.87, 0.08, 0.08 ], [ 0, guardTop, z ] );
	for ( const s of [ - 1, 1 ] ) parts.box( dark, [ 0.08, 0.08, 1.26 ], [ s * 0.9, guardTop, 1.09 ] );
	for ( let i = 1; i < 7; i ++ ) parts.box( dark, [ 0.04, 0.05, 1.18 ], [ - 0.9 + i * 1.8 / 7, guardTop + 0.02, 1.09 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( LAMP(), [ 0.14, 0.1, 0.05 ], [ s * 0.75, guardTop - 0.1, 0.44 ] );
	parts.cylinder( AMBER(), 0.06, 0.12, [ 0.7, guardTop + 0.08, 1.6 ], 12 );

	// The mast, lowered: outer and inner channels, cross ties, the lift cylinder up the middle with
	// its chain sheave, and tilt rams from the frame each side.
	const mz = - 0.78;
	for ( const s of [ - 1, 1 ] ) {

		parts.box( dark, [ 0.1, 2.75, 0.16 ], [ s * 0.42, 0.15, mz ] );
		parts.box( steel, [ 0.08, 2.72, 0.12 ], [ s * 0.32, 0.2, mz - 0.02 ] );
		ram( parts, 0.05, [ s * 0.55, 0.95, - 0.3 ], [ s * 0.52, 1.3, mz + 0.04 ] );

	}

	for ( const y of [ 0.15, 1.45, 2.78 ] ) parts.box( dark, [ 0.96, 0.12, 0.12 ], [ 0, y, mz + 0.03 ] );
	parts.rod( dark, [ 0, 0.27, mz + 0.06 ], [ 0, 1.9, mz + 0.06 ], 0.06, 12 );
	parts.rod( BRIGHT(), [ 0, 1.9, mz + 0.06 ], [ 0, 2.6, mz + 0.06 ], 0.035, 10 );
	parts.rod( dark, [ - 0.08, 2.65, mz + 0.06 ], [ 0.08, 2.65, mz + 0.06 ], 0.08, 12 );
	for ( const s of [ - 1, 1 ] ) parts.box( black, [ 0.03, 2.4, 0.03 ], [ s * 0.1, 0.3, mz - 0.07 ] );

	// Carriage and load backrest down at the bottom, and the forks: shanks up the carriage and
	// 48 in tines flat on the ground.
	const cz = mz - 0.15;
	for ( const y of [ 0.08, 0.5 ] ) parts.box( dark, [ 1.5, 0.11, 0.08 ], [ 0, y, cz ] );
	for ( const s of [ - 1, 1 ] ) parts.box( dark, [ 0.08, 1.4, 0.06 ], [ s * 0.72, 0.08, cz + 0.02 ] );
	for ( let i = 0; i < 6; i ++ ) parts.box( dark, [ 0.03, 0.85, 0.03 ], [ - 0.6 + i * 0.24, 0.61, cz ] );
	parts.box( dark, [ 1.5, 0.06, 0.06 ], [ 0, 1.44, cz ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( steel, [ 0.15, 0.6, 0.055 ], [ s * 0.5, 0, cz - 0.07 ] );
		parts.box( steel, [ 0.15, 0.055, 1.22 ], [ s * 0.5, 0, cz - 0.07 - 0.61 ] );
		parts.box( steel, [ 0.15, 0.06, 0.08 ], [ s * 0.5, 0.5, cz - 0.03 ] );

	}

	return centred( parts );

}

// A lugged tyre on its rim, standing on the ground at (x, z): lugs round the tread, staggered left
// and right so they read as a bar tread.
function lugTyre( parts, r, w, [ x, z ], rim ) {

	const core = r - 0.04;
	parts.rod( RUBBER(), [ x - w / 2, r, z ], [ x + w / 2, r, z ], core, 20 );
	parts.rod( rim, [ x - w / 2 - 0.005, r, z ], [ x + w / 2 + 0.005, r, z ], r * 0.5, 14 );
	const lugs = 18;
	for ( let i = 0; i < lugs; i ++ ) {

		for ( const s of [ - 1, 1 ] ) {

			const a = ( i + ( s > 0 ? 0.5 : 0 ) ) / lugs * Math.PI * 2;
			parts.block( RUBBER(), [ w * 0.47, 0.04, 0.1 ], [ x + s * w * 0.25, r + Math.sin( a ) * ( core + 0.02 ), z + Math.cos( a ) * ( core + 0.02 ) ], [ Math.PI / 2 - a, 0, 0 ] );

		}

	}

}

// --- mobile yard ramp ----------------------------------------------------------------------------

// A mobile yard ramp of the 16,000 lb class: a 6 ft level-off at dock height (50 in) with its
// hinged lip at the front to rest on a trailer or container floor, then a 30 ft incline down to
// the ground. 84 in between the curbs, a serrated grating deck, deep side beams, the wheel and
// hydraulic lift gear under the level-off and safety legs behind the lip. About 11.4 m long.
function yardRamp() {

	const parts = new Parts();
	const frame = paint( 0xe0b11a );
	const dark = DARK();
	const galv = GALV();
	const W = 84 * IN;
	const H = 50 * IN;
	const lip = 0.45;
	const level = 6 * FT;
	const incline = 30 * FT;
	const z1 = lip + level;
	const z2 = z1 + incline;
	const foot = 0.07;
	const slope = Math.atan2( H - foot, incline );
	const along = Math.hypot( incline, H - foot );

	// Deck plates: the lip tipped down a little to the front, the level-off and the incline.
	parts.block( galv, [ W - 0.1, 0.025, lip + 0.02 ], [ 0, H - 0.04, lip / 2 ], [ - 0.08, 0, 0 ] );
	parts.box( dark, [ W, 0.06, level ], [ 0, H - 0.06, lip + level / 2 ] );
	parts.block( dark, [ W, 0.06, along ], [ 0, ( H + foot ) / 2 - 0.03, ( z1 + z2 ) / 2 ], [ slope, 0, 0 ] );

	// Serrated grating bars across the deck, every 9 cm.
	for ( let z = lip + 0.05; z < z1; z += 0.09 ) parts.box( galv, [ W - 0.02, 0.02, 0.03 ], [ 0, H, z ] );
	for ( let t = 0.05; t < along; t += 0.09 ) {

		const k = t / along;
		parts.block( galv, [ W - 0.02, 0.02, 0.03 ], [ 0, H + ( foot - H ) * k + 0.01, z1 + incline * k ], [ slope, 0, 0 ] );

	}

	// Side beams with the curbs along their tops, and cross members under the level-off.
	const tan = ( H - foot ) / incline;
	const bottomEnd = z1 + ( H - 0.4 ) / tan;
	for ( const s of [ - 1, 1 ] ) {

		parts.prism( frame, [ [ lip, H + 0.15 ], [ z1, H + 0.15 ], [ z2, foot + 0.12 ], [ z2, 0.0 ], [ bottomEnd, 0.0 ], [ z1, H - 0.4 ], [ lip, H - 0.4 ] ], 0.08, s * ( W / 2 + 0.04 ) );
		parts.box( frame, [ 0.06, 0.05, 0.4 ], [ s * ( W / 2 + 0.04 ), H - 0.1, lip - 0.15 ] );

	}

	for ( const z of [ lip + 0.1, lip + level * 0.5, z1 - 0.05 ] ) parts.box( frame, [ W, 0.2, 0.1 ], [ 0, H - 0.26, z ] );

	// Undercarriage: an axle with dual tyres each side under the level-off, the legs down to it and
	// the hydraulic lift cylinders, with the hand pump on the left beam.
	const wz = lip + level - 0.5;
	const wr = 0.38;
	parts.rod( dark, [ - 0.85, wr, wz ], [ 0.85, wr, wz ], 0.06, 8 );
	for ( const s of [ - 1, 1 ] ) {

		for ( const d of [ - 0.13, 0.13 ] ) tyre( parts, wr, 0.2, [ s * 0.75 + d, wz ] );
		parts.box( frame, [ 0.12, H - 0.4 - wr, 0.12 ], [ s * 0.45, wr, wz ] );
		ram( parts, 0.045, [ s * 0.45, wr + 0.1, wz + 0.35 ], [ s * 0.45, H - 0.42, wz + 0.15 ] );

	}

	parts.box( dark, [ 0.12, 0.25, 0.2 ], [ - W / 2 - 0.15, H - 0.45, wz - 0.4 ] );
	parts.rod( dark, [ - W / 2 - 0.15, H - 0.2, wz - 0.4 ], [ - W / 2 - 0.15, H + 0.4, wz - 0.65 ], 0.015, 6 );

	// Safety legs behind the lip, pinned in their sleeves, on foot pads; and the tow ring at the foot.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( frame, [ 0.12, 0.35, 0.12 ], [ s * ( W / 2 - 0.15 ), H - 0.75, lip + 0.3 ] );
		parts.box( galv, [ 0.08, H - 0.4, 0.08 ], [ s * ( W / 2 - 0.15 ), 0.02, lip + 0.3 ] );
		parts.box( dark, [ 0.25, 0.02, 0.25 ], [ s * ( W / 2 - 0.15 ), 0, lip + 0.3 ] );
		parts.rod( BRIGHT(), [ s * ( W / 2 - 0.25 ), H - 0.6, lip + 0.3 ], [ s * ( W / 2 - 0.05 ), H - 0.6, lip + 0.3 ], 0.012, 6 );

	}

	parts.box( dark, [ 0.3, 0.06, 0.25 ], [ 0, 0.02, z2 + 0.05 ] );
	return centred( parts );

}

// --- gas cylinder cage ---------------------------------------------------------------------------

// A 6 x 4 x 7 ft galvanized cylinder cage on a pad, split in two by a solid steel wall so the
// fuel gases (propane and acetylene, on the left) are kept apart from the oxygen (right), each side
// with its own mesh door, a sloped roof against the weather, signs, and the cylinders chained in.
function gasCage() {

	const parts = new Parts();
	const galv = GALV();
	const dark = DARK();
	const W = 6 * FT;
	const D = 4 * FT;
	const front = 7 * FT;
	const back = front - 0.15;
	const [ hx, hz ] = [ W / 2, D / 2 ];

	// Base angle, posts at the corners and in the middle, top rails and a centre door post each side.
	for ( const z of [ - hz, hz ] ) parts.box( galv, [ W, 0.05, 0.05 ], [ 0, 0, z ] );
	for ( const x of [ - hx, 0, hx ] ) parts.box( galv, [ 0.05, 0.05, D ], [ x, 0, 0 ] );
	for ( const x of [ - hx, 0, hx ] ) {

		parts.box( galv, [ 0.05, front, 0.05 ], [ x, 0, - hz ] );
		parts.box( galv, [ 0.05, back, 0.05 ], [ x, 0, hz ] );

	}

	parts.box( galv, [ W, 0.05, 0.05 ], [ 0, front - 0.05, - hz ] );
	parts.box( galv, [ W, 0.05, 0.05 ], [ 0, back - 0.05, hz ] );
	for ( const x of [ - hx, hx ] ) parts.block( galv, [ 0.05, 0.05, D ], [ x, ( front + back ) / 2 - 0.025, 0 ], [ Math.atan2( front - back, D ), 0, 0 ] );

	// Mesh on the back and ends, the solid steel wall between the two sides, and the roof.
	const meshH = back - 0.1;
	meshPanel( parts, [ W - 0.05, meshH ], [ 0, 0.05 + meshH / 2, hz ] );
	for ( const x of [ - hx, hx ] ) meshPanel( parts, [ D - 0.05, meshH ], [ x, 0.05 + meshH / 2, 0 ], Math.PI / 2 );
	parts.box( paint( 0x9da2a5 ), [ 0.006, back - 0.05, D - 0.05 ], [ 0, 0.05, 0 ] );
	parts.block( galv, [ W + 0.12, 0.02, D + 0.16 ], [ 0, ( front + back ) / 2 + 0.01, 0 ], [ Math.atan2( front - back, D ), 0, 0 ] );

	// A door each side: its frame, mesh, hinges on the outside, and a hasp with a padlock.
	const doorW = hx - 0.08;
	for ( const s of [ - 1, 1 ] ) {

		const cx = s * hx / 2;
		const z = - hz - 0.03;
		for ( const y of [ 0.1, front - 0.15 ] ) parts.box( galv, [ doorW, 0.04, 0.03 ], [ cx, y, z ] );
		for ( const x of [ cx - doorW / 2, cx + doorW / 2 ] ) parts.box( galv, [ 0.04, front - 0.21, 0.03 ], [ x, 0.1, z ] );
		meshPanel( parts, [ doorW - 0.04, front - 0.29 ], [ cx, 0.14 + ( front - 0.29 ) / 2, z ] );
		for ( const y of [ 0.4, front - 0.5 ] ) parts.rod( dark, [ s * hx - s * 0.04, y, z - 0.01 ], [ s * hx - s * 0.04, y + 0.1, z - 0.01 ], 0.015, 6 );
		parts.box( dark, [ 0.05, 0.08, 0.03 ], [ s * 0.07, 1.05, z - 0.02 ] );
		parts.box( mat( 0xb08a2a, { roughness: 0.4, metalness: 0.6 } ), [ 0.04, 0.05, 0.02 ], [ s * 0.07, 0.98, z - 0.04 ] );

	}

	// Signs on the doors and a NO SMOKING band across the top.
	panel( parts, placard( 'placard flammable gas', '#d9241c', 'FLAMMABLE GAS', '2' ), [ 0.28, 0.28 ], [ - hx / 2, 1.45, - hz - 0.05 ] );
	panel( parts, placard( 'placard oxidizer', '#f4d10c', 'OXIDIZER', '5.1', '#141414' ), [ 0.28, 0.28 ], [ hx / 2, 1.45, - hz - 0.05 ] );
	panel( parts, textSign( 'sign propane acetylene', [ 256, 96 ], [ [ 'PROPANE', 34 ], [ 'ACETYLENE', 30 ] ], { bg: '#d9241c', fg: '#ffffff' } ), [ 0.36, 0.135 ], [ - hx / 2, 1.13, - hz - 0.05 ] );
	panel( parts, textSign( 'sign oxygen', [ 256, 96 ], [ [ 'OXYGEN', 44 ] ], { bg: '#2d7a3a', fg: '#ffffff' } ), [ 0.36, 0.135 ], [ hx / 2, 1.13, - hz - 0.05 ] );
	panel( parts, textSign( 'sign no smoking open flame', [ 640, 64 ], [ [ 'NO SMOKING  ·  NO OPEN FLAMES', 36 ] ], { bg: '#ffffff', fg: '#c81e1e', border: '#c81e1e' } ), [ 1.2, 0.12 ], [ 0, front - 0.3, - hz - 0.06 ] );

	// The cylinders: on the left two 100 lb propane bottles and two 33 lb forklift bottles in front,
	// an acetylene bottle; on the right four oxygen bottles; each side chained to the wall.
	const white = paint( 0xe8e8e2 );
	cylinderBottle( parts, white, 14.5 * IN, 48 * IN, [ - 0.7, 0.3 ], 'propane' );
	cylinderBottle( parts, white, 14.5 * IN, 48 * IN, [ - 0.3, 0.3 ], 'propane' );
	cylinderBottle( parts, paint( 0xa7aaa8 ), 12 * IN, 30 * IN, [ - 0.72, - 0.2 ], 'propane' );
	cylinderBottle( parts, paint( 0xa7aaa8 ), 12 * IN, 30 * IN, [ - 0.4, - 0.25 ], 'propane' );
	cylinderBottle( parts, paint( 0x5e5f5c ), 12 * IN, 44 * IN, [ - 0.15, - 0.15 ], 'acetylene' );
	const green = paint( 0x2d7a3a );
	for ( const [ x, z ] of [ [ 0.18, 0.35 ], [ 0.45, 0.35 ], [ 0.72, 0.35 ], [ 0.3, - 0.05 ] ] ) cylinderBottle( parts, green, 9 * IN, 55 * IN, [ x, z ], 'oxygen' );
	for ( const [ x0, x1, z ] of [ [ - 0.88, - 0.08, 0.15 ], [ 0.05, 0.88, 0.2 ] ] ) parts.rod( STEEL(), [ x0, 0.95, z ], [ x1, 0.95, z ], 0.008, 5 );

	return centred( parts );

}

// A gas cylinder standing at (x, z): its body, domed shoulder, and the valve with a collar
// (propane) or a cap (oxygen, acetylene).
function cylinderBottle( parts, material, d, h, [ x, z ], kind ) {

	const r = d / 2;
	parts.cylinder( material, r, h - r, [ x, 0.02, z ], 16 );
	parts.sphere( material, r, [ x, 0.02 + h - r, z ], [ 16, 6 ], [ 1, kind === 'propane' ? 0.5 : 0.75, 1 ] );
	if ( kind === 'propane' ) {

		parts.cylinder( material, r * 0.55, 0.16, [ x, h - r * 0.5, z ], 12, r * 0.6 );
		parts.cylinder( BRIGHT(), 0.025, 0.08, [ x, h - r * 0.5, z ], 8 );
		parts.cylinder( material, r * 0.98, 0.04, [ x, 0.0, z ], 16 );

	} else {

		parts.cylinder( kind === 'oxygen' ? paint( 0xd8d8d2 ) : paint( 0x8a2525 ), 0.055, 0.12, [ x, h - r * 0.3, z ], 10 );

	}

}

// --- hazmat storage locker -----------------------------------------------------------------------

// A prefab walk-in steel hazmat building of the 10 x 8 ft class: a containment sump with fork
// pockets and a grated floor, ribbed steel walls about 8.5 ft high, double doors at the front with
// a short ramp over the sump, louvred vents low and high on the ends, an exhaust fan, an
// explosion-proof lamp, and the NFPA diamond and hazard signs on the doors.
function hazmatLocker() {

	const parts = new Parts();
	const wall = paint( 0xdcddd8 );
	const trim = paint( 0x8b9094 );
	const dark = DARK();
	const W = 10 * FT;
	const D = 8 * FT;
	const sump = 0.25;
	const top = 2.6;
	const [ hx, hz ] = [ W / 2, D / 2 ];

	// The sump base, fork pockets through it from the ends, and the walls.
	parts.box( trim, [ W, sump, D ], [ 0, 0, 0 ] );
	for ( const s of [ - 1, 1 ] ) for ( const z of [ - 0.6, 0.6 ] ) parts.box( BLACK(), [ 0.02, 0.12, 0.3 ], [ s * ( hx + 0.005 ), 0.05, z ] );
	parts.box( wall, [ W - 0.04, top - sump - 0.1, D - 0.04 ], [ 0, sump, 0 ] );
	parts.box( trim, [ W + 0.1, 0.1, D + 0.1 ], [ 0, top - 0.1, 0 ] );

	// Vertical ribs on the ends and back.
	for ( let x = - hx + 0.3; x < hx - 0.1; x += 0.4 ) parts.box( wall, [ 0.04, top - sump - 0.15, 0.03 ], [ x, sump + 0.02, hz - 0.01 ] );
	for ( const s of [ - 1, 1 ] ) for ( let z = - hz + 0.3; z < hz - 0.1; z += 0.4 ) parts.box( wall, [ 0.03, top - sump - 0.15, 0.04 ], [ s * ( hx - 0.01 ), sump + 0.02, z ] );

	// Louvred vents low and high on each end, and the exhaust fan housing high on the right.
	for ( const s of [ - 1, 1 ] ) {

		for ( const [ y, z ] of [ [ sump + 0.15, - 0.6 ], [ top - 0.6, 0.6 ] ] ) {

			parts.box( trim, [ 0.04, 0.32, 0.5 ], [ s * ( hx + 0.01 ), y, z ] );
			for ( let i = 0; i < 5; i ++ ) parts.block( dark, [ 0.01, 0.025, 0.44 ], [ s * ( hx + 0.035 ), y + 0.04 + i * 0.06, z ], [ 0, 0, s * 0.6 ] );

		}

	}

	parts.box( trim, [ 0.18, 0.42, 0.42 ], [ hx + 0.09, top - 0.75, - 0.4 ] );
	parts.rod( dark, [ hx + 0.181, top - 0.54, - 0.4 ], [ hx + 0.19, top - 0.54, - 0.4 ], 0.17, 16 );

	// Double doors with their seams, hinges, lever handle; the ramp over the sump; a lamp above.
	const fz = - hz - 0.01;
	const doorW = 5 * FT;
	const doorH = 7 * FT;
	parts.box( trim, [ doorW + 0.1, doorH + 0.05, 0.03 ], [ 0, sump, fz ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( wall, [ doorW / 2 - 0.02, doorH - 0.02, 0.03 ], [ s * doorW / 4, sump + 0.01, fz - 0.02 ] );
		for ( const y of [ 0.5, 1.3, 2.0 ] ) parts.box( dark, [ 0.03, 0.1, 0.03 ], [ s * ( doorW / 2 + 0.02 ), y, fz - 0.02 ] );

	}

	parts.box( dark, [ 0.012, doorH - 0.02, 0.035 ], [ 0, sump + 0.01, fz - 0.025 ] );
	parts.box( BRIGHT(), [ 0.16, 0.03, 0.04 ], [ 0.12, sump + 1.0, fz - 0.06 ] );
	parts.prism( trim, [ [ fz, sump ], [ fz - 0.9, 0.01 ], [ fz - 0.9, 0 ], [ fz, 0 ] ], doorW, 0 );
	parts.box( dark, [ 0.18, 0.22, 0.12 ], [ 0, sump + doorH + 0.08, fz - 0.06 ] );
	parts.box( LAMP(), [ 0.12, 0.1, 0.02 ], [ 0, sump + doorH + 0.12, fz - 0.125 ] );

	// Signs: the fire diamond, a flammable liquid placard and DANGER / NO SMOKING.
	panel( parts, fireDiamond( 2, 3, 1 ), [ 0.38, 0.38 ], [ - doorW / 4, 1.7, fz - 0.04 ] );
	panel( parts, placard( 'placard flammable liquid', '#d9241c', 'FLAMMABLE', '3' ), [ 0.36, 0.36 ], [ doorW / 4, 1.7, fz - 0.04 ] );
	panel( parts, textSign( 'sign danger flammables no smoking', [ 256, 192 ], [ [ 'DANGER', 46 ], [ 'FLAMMABLES', 30 ], [ 'NO SMOKING', 30 ] ], { bg: '#ffffff', fg: '#c81e1e', border: '#c81e1e' } ), [ 0.45, 0.34 ], [ hx - 0.5, 1.6, - hz - 0.025 ] );

	return centred( parts );

}

// --- flammables cabinet --------------------------------------------------------------------------

// A 45 gal flammable liquids safety cabinet (43 x 18 x 65 in): double-walled yellow steel on
// levelling feet, two doors with a lever handle, a vent bung on each end, and the red FLAMMABLE /
// KEEP FIRE AWAY lettering across the doors.
function flammablesCabinet() {

	const parts = new Parts();
	const body = paint( 0xf1c21b );
	const dark = DARK();
	const W = 43 * IN;
	const D = 18 * IN;
	const H = 65 * IN;
	const feet = 0.03;

	for ( const x of [ - W / 2 + 0.06, W / 2 - 0.06 ] ) for ( const z of [ - D / 2 + 0.06, D / 2 - 0.06 ] ) parts.cylinder( dark, 0.02, feet, [ x, 0, z ], 8 );
	parts.box( body, [ W, H - feet, D - 0.02 ], [ 0, feet, 0.01 ] );
	parts.box( body, [ W - 0.04, 0.03, 0.03 ], [ 0, H - 0.08, - D / 2 + 0.005 ] );

	// The doors, their seam and hinges, the handle and the three-point latch rod.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( body, [ W / 2 - 0.02, H - feet - 0.12, 0.02 ], [ s * W / 4, feet + 0.05, - D / 2 + 0.005 ] );
		for ( const y of [ 0.3, H - 0.35 ] ) parts.box( dark, [ 0.02, 0.1, 0.02 ], [ s * ( W / 2 - 0.005 ), y, - D / 2 ] );

	}

	parts.box( dark, [ 0.008, H - feet - 0.12, 0.025 ], [ 0, feet + 0.05, - D / 2 - 0.004 ] );
	parts.box( dark, [ 0.04, 0.14, 0.03 ], [ 0.07, 0.85, - D / 2 - 0.02 ] );
	parts.box( BRIGHT(), [ 0.12, 0.025, 0.03 ], [ 0.12, 0.88, - D / 2 - 0.045 ] );

	// Vent bungs with their flame arrestors on the ends.
	for ( const [ s, y ] of [ [ - 1, H - 0.3 ], [ 1, 0.3 ] ] ) parts.rod( paint( 0xc0281e ), [ s * W / 2, y, 0 ], [ s * ( W / 2 + 0.025 ), y, 0 ], 0.03, 10 );

	// The lettering.
	const words = textSign( 'flammable cabinet lettering', [ 512, 192 ], [ [ 'FLAMMABLE', 80 ], [ 'KEEP FIRE AWAY', 52 ] ], { bg: '#f1c21b', fg: '#c81e1e' } );
	panel( parts, words, [ W - 0.12, 0.34 ], [ 0, H - 0.42, - D / 2 - 0.007 ] );

	return parts.build();

}

// --- ADA ramp to an office trailer ---------------------------------------------------------------

// An aluminium modular wheelchair ramp at an office trailer door: a 5 x 5 ft top landing at 30 in,
// two 15 ft runs at 1 : 12 in a switchback with a 5 ft turning landing between them, 4 ft wide,
// with 2 in curbs, handrails both sides at 36 in and guards round the landings, on adjustable legs.
// The trailer is behind it (+Z); you come at it from the front left. About 25 x 9 ft.
function adaRamp() {

	const parts = new Parts();
	const alu = ALU();
	const deck = mat( 0xa8acae, { roughness: 0.8, metalness: 0.4 } );
	const dark = DARK();
	const f = v => v * FT;
	const top = 30 * IN;
	const mid = top / 2;
	const low = 0.03;

	// The deck pieces: [ x0, x1 ], [ z0, z1 ] (ft) and the deck top at x0 and x1.
	const sections = [
		[ [ 0, 5 ], [ - 5, 0 ], [ top, top ] ],
		[ [ 5, 20 ], [ - 4, 0 ], [ top, mid ] ],
		[ [ 20, 25 ], [ - 9, 0 ], [ mid, mid ] ],
		[ [ 5, 20 ], [ - 9, - 5 ], [ low, mid ] ],
	];
	for ( const [ [ x0, x1 ], [ z0, z1 ], [ y0, y1 ] ] of sections ) {

		slab( parts, deck, [ f( x0 ), f( x1 ) ], [ f( z0 ), f( z1 ) ], [ y0, y1 ], 0.06 );

		// Legs at the corners and every 5 ft along each side, on foot pads.
		for ( let x = x0; x <= x1 + 1e-6; x += 5 ) {

			const y = y0 + ( y1 - y0 ) * ( x - x0 ) / ( x1 - x0 );
			if ( y < 0.15 ) continue;
			for ( const z of [ z0, z1 ] ) {

				const lx = f( Math.min( Math.max( x, x0 + 0.25 ), x1 - 0.25 ) );
				const lz = f( z ) + ( z === z0 ? 0.08 : - 0.08 );
				parts.box( alu, [ 0.05, y - 0.06, 0.05 ], [ lx, 0, lz ] );
				parts.box( dark, [ 0.15, 0.012, 0.15 ], [ lx, 0, lz ] );

			}

		}

	}

	// A toe plate at the bottom of the lower run.
	parts.block( deck, [ 0.25, 0.012, f( 4 ) ], [ f( 5 ) - 0.12, 0.012, f( - 7 ) ], [ 0, 0, 0.1 ] );

	// Guards and handrails along the open edges: from [ x, z, deck top ] to [ x, z, deck top ] (ft),
	// and which way the deck lies from the edge (the rail is set in from the edge that way).
	const edges = [
		[ [ 0, - 5, top ], [ 0, 0, top ], [ 1, 0 ] ],
		[ [ 0, - 5, top ], [ 5, - 5, top ], [ 0, 1 ] ],
		[ [ 5, - 5, top ], [ 5, - 4, top ], [ - 1, 0 ] ],
		[ [ 5, 0, top ], [ 20, 0, mid ], [ 0, - 1 ] ],
		[ [ 5, - 4, top ], [ 20, - 4, mid ], [ 0, 1 ] ],
		[ [ 20, 0, mid ], [ 25, 0, mid ], [ 0, - 1 ] ],
		[ [ 25, 0, mid ], [ 25, - 9, mid ], [ - 1, 0 ] ],
		[ [ 25, - 9, mid ], [ 20, - 9, mid ], [ 0, 1 ] ],
		[ [ 20, - 5, mid ], [ 20, - 4, mid ], [ 1, 0 ] ],
		[ [ 5, - 5, low ], [ 20, - 5, mid ], [ 0, - 1 ] ],
		[ [ 5, - 9, low ], [ 20, - 9, mid ], [ 0, 1 ] ],
	];
	for ( const [ [ x0, z0, y0 ], [ x1, z1, y1 ], [ ix, iz ] ] of edges ) {

		const a = [ f( x0 ) + ix * 0.04, y0, f( z0 ) + iz * 0.04 ];
		const b = [ f( x1 ) + ix * 0.04, y1, f( z1 ) + iz * 0.04 ];
		const at = ( t, h ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t + h, a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t ];
		const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 2 ] - a[ 2 ] );
		const posts = Math.max( 1, Math.ceil( length / 1.5 ) );
		for ( let i = 0; i <= posts; i ++ ) {

			const p = at( i / posts, 0 );
			parts.box( alu, [ 0.045, 0.91, 0.045 ], [ p[ 0 ], p[ 1 ], p[ 2 ] ] );

		}

		parts.rod( alu, at( 0, 0.91 ), at( 1, 0.91 ), 0.021, 8 );
		parts.rod( alu, at( 0, 0.46 ), at( 1, 0.46 ), 0.018, 8 );
		parts.rod( alu, at( 0, 0.03 ), at( 1, 0.03 ), 0.025, 4 );

	}

	return centred( parts );

}

// A slab `t` thick from x0 to x1 and z0 to z1, its top running from y0 (at x0) to y1 (at x1).
function slab( parts, material, [ x0, x1 ], [ z0, z1 ], [ y0, y1 ], t ) {

	const length = Math.hypot( x1 - x0, y1 - y0 );
	const angle = Math.atan2( y1 - y0, x1 - x0 );
	parts.block( material, [ length, t, z1 - z0 ], [ ( x0 + x1 ) / 2, ( y0 + y1 ) / 2 - t / 2, ( z0 + z1 ) / 2 ], [ 0, 0, angle ] );

}

// --- office trailer stairs -----------------------------------------------------------------------

// A galvanized steel stair unit set at an office trailer door: a 5 x 5 ft grated landing at 30 in
// on four legs, three 4 ft treads down to the ground (four 7.5 in risers, 11 in goings) between
// channel stringers, handrails both sides at 36 in and 42 in guards round the landing. The trailer
// door is behind it (+Z).
function trailerStairs() {

	const parts = new Parts();
	const galv = GALV();
	const dark = DARK();
	const H = 30 * IN;
	const L = 5 * FT;
	const W = 4 * FT;
	const riser = 7.5 * IN;
	const going = 11 * IN;
	const zb = - L - 3 * going - 0.03;

	// Landing and treads, grated.
	grating( parts, [ L, 0.05, L ], [ 0, H - 0.05, - L / 2 ] );
	for ( let k = 1; k <= 3; k ++ ) grating( parts, [ W, 0.04, going + 0.02 ], [ 0, k * riser - 0.04, - L - ( 3.5 - k ) * going ] );

	// Stringers from the ground up to the landing, and the landing's legs and braces.
	for ( const s of [ - 1, 1 ] ) parts.prism( galv, [ [ zb, 0 ], [ zb, riser + 0.04 ], [ - L, H + 0.02 ], [ - L, H - 0.25 ], [ zb + 0.45, 0 ] ], 0.04, s * ( W / 2 + 0.02 ) );
	for ( const sx of [ - 1, 1 ] ) for ( const z of [ - L + 0.05, - 0.05 ] ) {

		parts.box( galv, [ 0.07, H - 0.05, 0.07 ], [ sx * ( L / 2 - 0.05 ), 0, z ] );
		parts.box( dark, [ 0.18, 0.012, 0.18 ], [ sx * ( L / 2 - 0.05 ), 0, z ] );

	}

	for ( const sx of [ - 1, 1 ] ) parts.rod( galv, [ sx * ( L / 2 - 0.05 ), 0.1, - L + 0.05 ], [ sx * ( L / 2 - 0.05 ), H - 0.1, - 0.05 ], 0.02, 6 );

	// Stair handrails from the bottom post to the landing, and the landing guards.
	const rail = H + 42 * IN;
	for ( const s of [ - 1, 1 ] ) {

		const x = s * ( W / 2 + 0.03 );
		const bottom = [ x, 0, zb + 0.06 ];
		parts.box( galv, [ 0.045, riser + 0.91, 0.045 ], bottom );
		for ( const h of [ 0.91, 0.46 ] ) parts.rod( galv, [ x, riser + h, zb + 0.06 ], [ x, H + h, - L ], 0.021, 8 );

		const lx = s * ( L / 2 - 0.03 );
		for ( const z of [ - L + 0.03, - 0.03 ] ) parts.box( galv, [ 0.05, rail - H, 0.05 ], [ lx, H, z ] );
		for ( const h of [ rail, H + 21 * IN ] ) parts.rod( galv, [ lx, h, - L + 0.03 ], [ lx, h, - 0.03 ], 0.021, 8 );
		parts.box( galv, [ 0.05, rail - H, 0.05 ], [ x, H, - L + 0.03 ] );
		parts.rod( galv, [ x, H + 0.91, - L + 0.03 ], [ x, rail, - L + 0.03 ], 0.021, 8 );
		for ( const h of [ rail, H + 21 * IN ] ) parts.rod( galv, [ x, h, - L + 0.03 ], [ lx, h, - L + 0.03 ], 0.021, 8 );

	}

	return centred( parts );

}

// A grated deck of [ x, y, z ] with its base at y, centred on (x, z): a galvanized frame with dark
// slots across the top every 5 cm.
function grating( parts, [ sx, sy, sz ], [ x, y, z ] ) {

	parts.box( GALV(), [ sx, sy, sz ], [ x, y, z ] );
	const n = Math.floor( sz / 0.05 );
	for ( let i = 0; i < n; i ++ ) parts.box( DARK(), [ sx - 0.05, 0.003, 0.018 ], [ x, y + sy, z - sz / 2 + ( i + 0.5 ) * sz / n ] );

}

// --- GNSS base station ---------------------------------------------------------------------------

// A GNSS / RTK base station as a surveyor sets it up for machine control: the receiver on a
// tribrach on a survey tripod, a UHF radio on its own tripod with a telescopic mast (to about
// 14 ft) and whip antenna, the cable down to the radio, a battery box on the ground and the
// hard case the kit travels in.
function gnssBase() {

	const parts = new Parts();
	const dark = DARK();
	const yellow = paint( 0xe3b21c );

	// Survey tripod with the tribrach, adapter and the receiver's body and dome.
	surveyTripod( parts, [ - 0.7, 0 ], 1.45, 0.55, yellow );
	parts.cylinder( paint( 0x2f5a8a ), 0.07, 0.05, [ - 0.7, 1.49, 0 ], 12 );
	parts.cylinder( BRIGHT(), 0.02, 0.1, [ - 0.7, 1.54, 0 ], 8 );
	parts.cylinder( mat( 0x3c4046, { roughness: 0.5 } ), 0.1, 0.07, [ - 0.7, 1.64, 0 ], 20 );
	parts.sphere( mat( 0xe9e9e4, { roughness: 0.4 } ), 0.1, [ - 0.7, 1.71, 0 ], [ 20, 8 ], [ 1, 0.4, 1 ] );

	// Radio mast: a heavier tripod, three telescopic sections, the whip antenna and the radio.
	const mx = 0.9;
	const mz = 0.3;
	surveyTripod( parts, [ mx, mz ], 1.1, 0.85, dark );
	const sections = [ [ 0.035, 0.6, 1.9 ], [ 0.028, 1.85, 3.1 ], [ 0.022, 3.05, 3.85 ] ];
	for ( const [ r, y0, y1 ] of sections ) parts.rod( ALU(), [ mx, y0, mz ], [ mx, y1, mz ], r, 10 );
	parts.rod( BLACK(), [ mx, 3.85, mz ], [ mx, 4.35, mz ], 0.008, 6 );
	parts.cylinder( BLACK(), 0.02, 0.06, [ mx, 3.82, mz ], 8 );
	parts.box( dark, [ 0.2, 0.26, 0.1 ], [ mx, 0.95, mz - 0.08 ] );
	parts.path( BLACK(), [ [ mx + 0.04, 3.8, mz ], [ mx + 0.05, 1.3, mz - 0.03 ], [ mx + 0.04, 1.2, mz - 0.1 ] ], 0.006, 5 );

	// Battery box on the ground and its lead to the radio, and the hard case closed beside it.
	parts.box( BLACK(), [ 0.33, 0.22, 0.2 ], [ 0.2, 0, - 0.35 ] );
	parts.box( paint( 0xb3262a ), [ 0.05, 0.03, 0.05 ], [ 0.1, 0.22, - 0.35 ] );
	parts.path( BLACK(), [ [ 0.1, 0.25, - 0.35 ], [ 0.4, 0.05, - 0.3 ], [ mx, 0.05, - 0.0 ], [ mx, 0.95, mz - 0.13 ] ], 0.006, 5 );
	parts.box( paint( 0xe2a41c ), [ 0.62, 0.24, 0.45 ], [ - 0.1, 0, - 0.85 ] );
	parts.box( dark, [ 0.64, 0.03, 0.47 ], [ - 0.1, 0.12, - 0.85 ] );
	parts.box( dark, [ 0.18, 0.03, 0.04 ], [ - 0.1, 0.25, - 0.85 ] );
	parts.box( dark, [ 0.12, 0.03, 0.2 ], [ - 0.3, 0.24, - 0.85 ] );

	return centred( parts );

}

// A survey tripod with its head at `head`, the feet `spread` out, legs in `material` with steel shoes.
function surveyTripod( parts, [ x, z ], head, spread, material ) {

	for ( let i = 0; i < 3; i ++ ) {

		const a = Math.PI / 2 + i * Math.PI * 2 / 3;
		const foot = [ x + Math.cos( a ) * spread, 0.06, z + Math.sin( a ) * spread ];
		const knee = [ x + Math.cos( a ) * spread * 0.45, head * 0.55, z + Math.sin( a ) * spread * 0.45 ];
		const top = [ x + Math.cos( a ) * 0.07, head - 0.02, z + Math.sin( a ) * 0.07 ];
		parts.rod( material, top, knee, 0.022, 6 );
		parts.rod( ALU(), knee, foot, 0.016, 6 );
		parts.rod( STEEL(), foot, [ foot[ 0 ] + Math.cos( a ) * 0.02, 0.01, foot[ 2 ] + Math.sin( a ) * 0.02 ], 0.01, 5 );

	}

	parts.cylinder( mat( 0xb8bcc0, { roughness: 0.4, metalness: 0.6 } ), 0.09, 0.04, [ x, head - 0.04, z ], 16 );

}

// --- rollback truck ------------------------------------------------------------------------------

// A Class 7 rollback (tilt and slide) truck of the kind rental yards deliver small equipment with:
// a single drive axle, a 21 ft x 102 in steel deck level on the frame (its top about 1.45 m up),
// the headboard with a light bar, the winch, tilt rams and the wheel lift stowed at the back, and a
// 32 ft electric scissor lift chained down on the deck. About 10.6 m long and 3.8 m high.
function rollbackTruck() {

	const parts = new Parts();
	const dark = DARK();
	const front = - 4.6;
	const back = 6.0;
	const { cabBack, frameTop } = truck( parts, { colour: 0xeceeea, front, rear: 2.8, back, axles: 1 } );

	// The subframe and the deck on it, its rub rails and stake pockets, and the tapered tail.
	const d0 = cabBack + 0.25;
	const L = 21 * FT;
	const d1 = d0 + L;
	const W = 102 * IN;
	const deckY = frameTop + 0.22;
	const deckTop = deckY + 0.14;
	const deck = mat( 0x24272a, { roughness: 0.6, metalness: 0.4 } );
	for ( const s of [ - 1, 1 ] ) parts.box( dark, [ 0.16, 0.22, back - d0 ], [ s * 0.45, frameTop, ( d0 + back ) / 2 ] );
	parts.box( deck, [ W, 0.14, L - 0.6 ], [ 0, deckY, d0 + ( L - 0.6 ) / 2 ] );
	parts.prism( deck, [ [ d1 - 0.6, deckY ], [ d1 - 0.6, deckTop ], [ d1, deckTop - 0.06 ], [ d1, deckTop - 0.1 ] ], W, 0 );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( dark, [ 0.08, 0.16, L - 0.6 ], [ s * ( W / 2 - 0.04 ), deckY - 0.02, d0 + ( L - 0.6 ) / 2 ] );
		for ( let i = 0; i < 7; i ++ ) parts.box( BLACK(), [ 0.05, 0.08, 0.08 ], [ s * ( W / 2 + 0.01 ), deckY, d0 + 0.6 + i * 0.85 ] );

	}

	for ( let z = d0 + 0.2; z < d1 - 0.7; z += 0.35 ) parts.box( mat( 0x34383b, { roughness: 0.7, metalness: 0.4 } ), [ W - 0.2, 0.004, 0.05 ], [ 0, deckTop, z ] );

	// Headboard: posts, rails and mesh-like bars, with the light bar on top; the winch at its foot.
	const hb = d0 + 0.08;
	for ( const x of [ - 1.1, 1.1 ] ) parts.box( dark, [ 0.1, 1.2, 0.1 ], [ x, deckTop, hb ] );
	for ( const y of [ 0.4, 0.8, 1.15 ] ) parts.box( dark, [ 2.3, 0.08, 0.08 ], [ 0, deckTop + y, hb ] );
	for ( let i = 0; i < 9; i ++ ) parts.box( dark, [ 0.03, 1.15, 0.03 ], [ - 1.0 + i * 0.25, deckTop, hb ] );
	parts.box( AMBER(), [ 1.4, 0.09, 0.15 ], [ 0, deckTop + 1.23, hb ] );
	parts.box( dark, [ 0.6, 0.3, 0.35 ], [ 0, deckTop, hb + 0.3 ] );
	parts.rod( STEEL(), [ - 0.22, deckTop + 0.18, hb + 0.3 ], [ 0.22, deckTop + 0.18, hb + 0.3 ], 0.12, 12 );

	// Tilt rams under the front of the deck, the control levers on the left, toolboxes each side.
	for ( const s of [ - 1, 1 ] ) {

		ram( parts, 0.06, [ s * 0.6, frameTop - 0.15, d0 + 0.6 ], [ s * 0.6, deckY - 0.02, d0 + 1.8 ] );
		parts.box( paint( 0xc9ccce ), [ 0.55, 0.55, 1.1 ], [ s * ( W / 2 - 0.3 ), deckY - 0.6, d0 + 1.35 ] );

	}

	for ( let i = 0; i < 3; i ++ ) parts.rod( BLACK(), [ - W / 2 - 0.02, deckY - 0.25, d0 + 0.2 + i * 0.08 ], [ - W / 2 - 0.12, deckY + 0.05, d0 + 0.2 + i * 0.08 ], 0.012, 5 );

	// Wheel lift stowed under the tail, the tail lamps and a light bar across the back.
	parts.box( dark, [ 0.3, 0.22, 0.8 ], [ 0, 0.55, d1 - 0.3 ] );
	parts.box( dark, [ 1.8, 0.14, 0.18 ], [ 0, 0.5, d1 + 0.05 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( YELLOW(), [ 0.12, 0.12, 0.35 ], [ s * 0.7, 0.64, d1 + 0.05 ] );
		parts.box( RED_LAMP(), [ 0.16, 0.08, 0.02 ], [ s * 1.1, deckY + 0.02, d1 + 0.005 ] );

	}

	// The scissor lift chained down over the axle, and its chains to the stake pockets.
	const sz = d0 + 3.6;
	scissorLift( parts, [ 0, deckTop, sz ] );
	for ( const s of [ - 1, 1 ] ) for ( const e of [ - 1, 1 ] ) chain( parts, [ s * 0.5, deckTop + 0.3, sz + e * 1.0 ], [ s * ( W / 2 - 0.05 ), deckTop, sz + e * 1.6 ] );

	return centred( parts );

}

// A 32 ft electric slab scissor lift (46 in wide, 8 ft long) stowed, standing on y with its middle
// at (x, z): the chassis on four small wheels with pothole guards, the scissor stack folded, the
// platform with its guardrails up and the control box at the front.
function scissorLift( parts, [ x, y, z ] ) {

	const body = paint( 0x2f63a8 );
	const dark = DARK();
	const galv = GALV();
	const L = 2.44;
	const W = 1.17;
	const r = 0.2;

	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) tyreAt( parts, r, 0.13, [ x + sx * ( W / 2 - 0.1 ), y, z + sz * 0.85 ] );
	parts.box( body, [ W - 0.3, 0.32, L - 0.2 ], [ x, y + 0.12, z ] );
	for ( const s of [ - 1, 1 ] ) parts.box( body, [ 0.12, 0.25, 1.1 ], [ x + s * ( W / 2 - 0.08 ), y + 0.18, z ] );
	parts.box( dark, [ W - 0.32, 0.04, L - 0.4 ], [ x, y + 0.44, z ] );

	// The folded scissor arms: four levels each side, crossing shallowly.
	for ( let i = 0; i < 4; i ++ ) for ( const s of [ - 1, 1 ] ) {

		const ya = y + 0.5 + i * 0.13;
		member( parts, body, [ 0.06, 0.09 ], [ x + s * 0.42, ya, z - 1.0 ], [ x + s * 0.42, ya + 0.13, z + 1.0 ] );
		member( parts, body, [ 0.06, 0.09 ], [ x + s * 0.5, ya + 0.13, z - 1.0 ], [ x + s * 0.5, ya, z + 1.0 ] );

	}

	// Platform with its kick plates, rails and posts, and the control box.
	const p = y + 1.05;
	parts.box( body, [ W, 0.12, L ], [ x, p, z ] );
	for ( const s of [ - 1, 1 ] ) parts.box( body, [ W, 0.12, 0.02 ], [ x, p + 0.12, z + s * ( L / 2 - 0.01 ) ] );
	for ( const s of [ - 1, 1 ] ) parts.box( body, [ 0.02, 0.12, L ], [ x + s * ( W / 2 - 0.01 ), p + 0.12, z ] );
	const posts = [ - L / 2, - L / 6, L / 6, L / 2 ];
	for ( const s of [ - 1, 1 ] ) for ( const dz of posts ) parts.box( galv, [ 0.04, 1.1, 0.04 ], [ x + s * ( W / 2 - 0.03 ), p + 0.12, z + dz - Math.sign( dz ) * 0.03 ] );
	for ( const h of [ 0.6, 1.2 ] ) {

		for ( const s of [ - 1, 1 ] ) parts.box( galv, [ 0.04, 0.04, L - 0.04 ], [ x + s * ( W / 2 - 0.03 ), p + h, z ] );
		for ( const s of [ - 1, 1 ] ) parts.box( galv, [ W - 0.04, 0.04, 0.04 ], [ x, p + h, z + s * ( L / 2 - 0.03 ) ] );

	}

	parts.box( dark, [ 0.3, 0.2, 0.12 ], [ x, p + 1.0, z - L / 2 + 0.12 ] );

}

// A tyre on its rim standing at y, the axle across, centred on (x, z).
function tyreAt( parts, radius, width, [ x, y, z ] ) {

	parts.rod( RUBBER(), [ x - width / 2, y + radius, z ], [ x + width / 2, y + radius, z ], radius, 16 );
	parts.rod( BRIGHT(), [ x - width / 2 - 0.005, y + radius, z ], [ x + width / 2 + 0.005, y + radius, z ], radius * 0.55, 10 );

}

// --- front-load refuse truck ---------------------------------------------------------------------

// A front-load refuse truck (40 yd³ body) on a low-entry cab-forward chassis with a set-back steer
// axle and tandem drives: the arms over the cab down to the forks, lowered and reaching out ahead
// as they'd go into a bin's pockets; the hopper at the top front of the body, the packer body and
// the tailgate. About 11.3 m to the fork tips, 3.9 m high.
function frontLoadTruck() {

	const parts = new Parts();
	const cabPaint = paint( 0xeceeea );
	const body = paint( 0x2e6a3d );
	const dark = DARK();
	const steel = STEEL();
	const r = 0.53;

	// Frame, steer axle set back under the cab, tandem drives.
	for ( const s of [ - 1, 1 ] ) parts.box( dark, [ 0.1, 0.3, 8.6 ], [ s * 0.43, 0.7, 4.6 ] );
	const steer = 1.5;
	parts.rod( dark, [ - 0.95, r, steer ], [ 0.95, r, steer ], 0.07, 8 );
	for ( const s of [ - 1, 1 ] ) tyre( parts, r, 0.3, [ s * 1.1, steer ] );
	for ( const z of [ 6.3, 7.67 ] ) {

		parts.rod( dark, [ - 0.95, r, z ], [ 0.95, r, z ], 0.07, 8 );
		for ( const s of [ - 1, 1 ] ) for ( const d of [ - 0.14, 0.14 ] ) tyre( parts, r, 0.26, [ s * 0.97 + d, z ] );

	}

	for ( const s of [ - 1, 1 ] ) parts.box( BLACK(), [ 0.6, 0.55, 0.02 ], [ s * 0.95, 0.15, 8.5 ] );

	// The cab: profile with the steer wheel arches, windscreen, side glass, bumper, lamps, steps.
	parts.prism( cabPaint, [ [ 0.1, 0.5 ], [ 0.05, 1.35 ], [ 0.22, 2.85 ], [ 0.45, 2.98 ], [ 2.4, 2.98 ], [ 2.4, 0.55 ], [ 2.15, 0.55 ], [ 2.15, 1.15 ], [ 0.85, 1.15 ], [ 0.85, 0.5 ] ], 2.4, 0 );
	const screen = Math.atan2( 0.17, 1.5 );
	parts.block( GLASS(), [ 2.2, 1.1, 0.02 ], [ 0, 2.2, 0.13 - 0.012 ], [ screen, 0, 0 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( GLASS(), [ 0.01, 0.85, 1.55 ], [ s * 1.205, 1.85, 1.3 ] );
		parts.box( GLASS(), [ 0.01, 0.55, 0.45 ], [ s * 1.205, 1.05, 0.5 ] );
		parts.box( LAMP(), [ 0.25, 0.14, 0.03 ], [ s * 0.85, 0.85, 0.06 ] );
		parts.box( dark, [ 0.04, 0.4, 0.22 ], [ s * 1.32, 2.2, 0.35 ] );
		parts.rod( dark, [ s * 1.2, 2.45, 0.35 ], [ s * 1.32, 2.45, 0.35 ], 0.015, 5 );

	}

	parts.box( dark, [ 2.45, 0.3, 0.22 ], [ 0, 0.3, 0.05 ] );
	parts.box( dark, [ 1.6, 0.4, 0.03 ], [ 0, 1.1, 0.06 ] );
	for ( const x of [ - 0.5, 0.5 ] ) parts.cylinder( AMBER(), 0.06, 0.12, [ x, 2.98, 2.2 ], 12 );

	// The body: the packer box with ribs and a top rail, the hopper at the front of its top with a
	// sliding cover half over it, and the tailgate hinged at the top.
	const b0 = 2.6;
	const b1 = 8.9;
	const y0 = 1.15;
	const y1 = 3.6;
	parts.box( body, [ 2.3, y1 - y0, b1 - b0 ], [ 0, y0, ( b0 + b1 ) / 2 ] );
	for ( const s of [ - 1, 1 ] ) {

		for ( let z = b0 + 1.6; z < b1 - 0.2; z += 0.6 ) parts.box( body, [ 0.04, y1 - y0 - 0.1, 0.08 ], [ s * 1.17, y0 + 0.05, z ] );
		parts.box( body, [ 0.06, 0.1, b1 - b0 ], [ s * 1.16, y1 - 0.12, ( b0 + b1 ) / 2 ] );

	}

	const h1 = b0 + 1.4;
	for ( const s of [ - 1, 1 ] ) parts.box( body, [ 0.06, 0.3, h1 - b0 ], [ s * 1.12, y1, ( b0 + h1 ) / 2 ] );
	for ( const z of [ b0 + 0.03, h1 - 0.03 ] ) parts.box( body, [ 2.3, 0.3, 0.06 ], [ 0, y1, z ] );
	parts.box( BLACK(), [ 2.16, 0.01, h1 - b0 - 0.1 ], [ 0, y1 + 0.005, ( b0 + h1 ) / 2 ] );
	parts.box( dark, [ 2.2, 0.04, 0.7 ], [ 0, y1 + 0.3, h1 - 0.38 ] );
	parts.prism( body, [ [ b1, y0 + 0.05 ], [ b1, y1 ], [ b1 + 0.3, y1 - 0.15 ], [ b1 + 0.4, y0 + 0.6 ], [ b1 + 0.2, y0 + 0.05 ] ], 2.26, 0 );
	parts.rod( steel, [ - 1.15, y1 - 0.05, b1 + 0.02 ], [ 1.15, y1 - 0.05, b1 + 0.02 ], 0.06, 10 );
	for ( const s of [ - 1, 1 ] ) {

		ram( parts, 0.06, [ s * 1.2, y0 + 0.3, b1 - 0.6 ], [ s * 1.2, y1 - 0.4, b1 + 0.15 ] );
		parts.box( RED_LAMP(), [ 0.16, 0.1, 0.03 ], [ s * 0.95, y0 + 0.4, b1 + 0.37 ] );

	}

	parts.cylinder( AMBER(), 0.06, 0.12, [ 0, y1 + 0.02, b1 - 0.2 ], 12 );
	parts.rod( BRIGHT(), [ 1.0, 1.2, b0 - 0.1 ], [ 1.0, 3.3, b0 - 0.1 ], 0.06, 10 );

	// The arms: from their pivots on the body down past the cab sides to the fork tube in front
	// of the bumper, with the lift rams; the forks out ahead with their tilt rams.
	const ax = 1.25;
	const pivot = [ 3.55, 3.3 ];
	const elbow = [ 3.2, 0.9 ];
	const tip = [ 1.25, - 0.3 ];
	for ( const s of [ - 1, 1 ] ) {

		parts.box( dark, [ 0.1, 0.4, 0.4 ], [ s * 1.2, y1 - 0.4, pivot[ 1 ] ] );
		member( parts, body, [ 0.12, 0.3 ], [ s * ax, pivot[ 0 ], pivot[ 1 ] ], [ s * ax, elbow[ 0 ], elbow[ 1 ] ] );
		member( parts, body, [ 0.12, 0.3 ], [ s * ax, elbow[ 0 ], elbow[ 1 ] ], [ s * ax, tip[ 0 ], tip[ 1 ] ] );
		parts.sphere( body, 0.09, [ s * ax, elbow[ 0 ], elbow[ 1 ] ], [ 10, 6 ] );
		ram( parts, 0.06, [ s * 1.26, y0 + 0.35, b0 + 0.3 ], [ s * 1.26, 3.0, 1.9 ] );

	}

	parts.rod( dark, [ - ax, tip[ 0 ], tip[ 1 ] ], [ ax, tip[ 0 ], tip[ 1 ] ], 0.08, 12 );
	for ( const s of [ - 1, 1 ] ) {

		const fx = s * 0.95;
		parts.box( dark, [ 0.16, 0.45, 0.14 ], [ fx, tip[ 0 ] - 0.2, tip[ 1 ] ] );
		parts.box( steel, [ 0.16, 0.12, 1.65 ], [ fx, tip[ 0 ] - 0.2, tip[ 1 ] - 0.82 ] );
		ram( parts, 0.04, [ s * ax, tip[ 0 ] + 0.55, 0.0 ], [ fx, tip[ 0 ] + 0.2, tip[ 1 ] - 0.02 ] );

	}

	return centred( parts );

}

// --- portable toilet service truck ---------------------------------------------------------------

// A portable toilet service truck on a single-axle Class 7 chassis: a 2,000 gal elliptical steel
// tank split 1,500 gal waste and 500 gal fresh water (the bulkhead banded), its manway, vacuum
// pump, hose trays and reel, ladder and sight gauge, and a carrier deck behind it with two toilets
// strapped on for delivery. About 10 m long and 3.7 m high.
function septicTruck() {

	const parts = new Parts();
	const dark = DARK();
	const steel = STEEL();
	const front = - 4.6;
	const back = 4.9;
	const { cabBack, frameTop } = truck( parts, { colour: 0x1f4f8f, front, rear: 2.0, back, axles: 1 } );

	// Tank on its saddles: elliptical shell, dished heads, the fresh water band, manway and valves.
	const t0 = cabBack + 0.3;
	const length = 3.75;
	const t1 = t0 + length;
	const [ rx, ry ] = [ 0.925, 0.675 ];
	const cy = frameTop + 0.15 + ry;
	const tank = paint( 0xdfe1df );
	const shell = new CylinderGeometry( 1, 1, length, 28, 1, true );
	shell.rotateX( Math.PI / 2 );
	shell.scale( rx, ry, 1 );
	shell.translate( 0, cy, ( t0 + t1 ) / 2 );
	parts.add( tank, shell );
	for ( const [ z, s ] of [ [ t0, - 1 ], [ t1, 1 ] ] ) {

		const head = new SphereGeometry( 1, 28, 8, 0, Math.PI * 2, s < 0 ? Math.PI / 2 : 0, Math.PI / 2 );
		head.rotateX( Math.PI / 2 );
		head.scale( rx, ry, 0.22 );
		head.translate( 0, cy, z );
		parts.add( tank, head );

	}

	const band = t0 + length * 0.25;
	const ring = new CylinderGeometry( 1, 1, 0.08, 28, 1, true );
	ring.rotateX( Math.PI / 2 );
	ring.scale( rx + 0.01, ry + 0.01, 1 );
	ring.translate( 0, cy, band );
	parts.add( paint( 0x1f4f8f ), ring );
	for ( const z of [ t0 + 0.4, ( t0 + t1 ) / 2, t1 - 0.4 ] ) parts.box( dark, [ 1.4, 0.3, 0.15 ], [ 0, frameTop, z ] );
	parts.cylinder( steel, 0.25, 0.12, [ 0, cy + ry - 0.03, t1 - 0.9 ], 16 );
	parts.cylinder( steel, 0.15, 0.1, [ 0, cy + ry - 0.03, t0 + 0.5 ], 12 );
	parts.cylinder( dark, 0.06, 0.25, [ - 0.4, cy + ry - 0.08, t1 - 1.6 ], 10 );

	// Vacuum pump hung off the left frame rail between the fuel tank and the drive wheels, on its
	// bracket, with its drive pulley at the back; its suction hose runs forward over the fuel tank
	// and up the front head to the tank top. The hose trays along both sides with hose in them,
	// the hose reel and ladder at the back of the tank, and the sight gauge on its rear head.
	const pz = cabBack + 1.5;
	parts.box( dark, [ 0.45, 0.42, 0.5 ], [ - 0.95, frameTop - 0.47, pz ] );
	parts.box( dark, [ 0.3, 0.08, 0.4 ], [ - 0.6, frameTop - 0.3, pz ] );
	parts.rod( steel, [ - 0.95, frameTop - 0.26, pz + 0.25 ], [ - 0.95, frameTop - 0.26, pz + 0.33 ], 0.13, 12 );
	parts.path( BLACK(), [ [ - 0.95, frameTop - 0.05, pz ], [ - 0.85, frameTop + 0.02, cabBack + 1.0 ], [ - 0.6, frameTop + 0.05, cabBack + 0.2 ], [ - 0.5, cy, cabBack + 0.04 ], [ - 0.5, cy + ry + 0.05, cabBack + 0.15 ], [ - 0.55, cy + ry - 0.06, t0 + 0.3 ] ], 0.04, 8 );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( steel, [ 0.3, 0.02, length - 0.4 ], [ s * 1.12, frameTop + 0.2, ( t0 + t1 ) / 2 ] );
		parts.box( steel, [ 0.02, 0.18, length - 0.4 ], [ s * 1.27, frameTop + 0.2, ( t0 + t1 ) / 2 ] );
		for ( const d of [ - 0.06, 0.06 ] ) parts.rod( BLACK(), [ s * 1.12 + d, frameTop + 0.27, t0 + 0.3 ], [ s * 1.12 + d, frameTop + 0.27, t1 - 0.3 ], 0.045, 8 );

	}

	parts.rod( dark, [ - 0.7, cy + 0.15, t1 + 0.12 ], [ 0.7, cy + 0.15, t1 + 0.12 ], 0.05, 8 );
	parts.rod( BLACK(), [ - 0.55, cy + 0.15, t1 + 0.12 ], [ 0.55, cy + 0.15, t1 + 0.12 ], 0.3, 18 );
	for ( const s of [ - 1, 1 ] ) parts.rod( dark, [ s * 0.6, cy + 0.15, t1 + 0.12 ], [ s * 0.6, cy + 0.15, t1 + 0.12 + 0.01 ], 0.36, 18 );
	parts.rod( BRIGHT(), [ 0.35, cy - 0.45, t1 + 0.21 ], [ 0.35, cy + 0.45, t1 + 0.21 ], 0.025, 8 );
	for ( const x of [ - 1.0, - 0.75 ] ) parts.rod( steel, [ x, frameTop + 0.2, t1 + 0.05 ], [ x, cy + ry + 0.25, t1 - 0.2 ], 0.018, 6 );
	for ( let y = frameTop + 0.45; y < cy + ry; y += 0.3 ) parts.rod( steel, [ - 1.0, y, t1 + 0.05 - ( y - frameTop ) * 0.18 ], [ - 0.75, y, t1 + 0.05 - ( y - frameTop ) * 0.18 ], 0.014, 5 );

	// Carrier deck behind the tank with rails and tail lamps, and two toilets strapped on.
	const c0 = t1 + 0.4;
	const c1 = back + 0.1;
	const deckY = frameTop + 0.05;
	const top = deckY + 0.1;
	parts.box( dark, [ 2.5, 0.1, c1 - c0 ], [ 0, deckY, ( c0 + c1 ) / 2 ] );
	for ( const s of [ - 1, 1 ] ) {

		for ( const z of [ c0 + 0.03, c1 - 0.03 ] ) parts.box( steel, [ 0.05, 0.9, 0.05 ], [ s * 1.22, top, z ] );
		parts.box( steel, [ 0.05, 0.05, c1 - c0 ], [ s * 1.22, top + 0.85, ( c0 + c1 ) / 2 ] );
		parts.box( RED_LAMP(), [ 0.16, 0.08, 0.02 ], [ s * 1.0, deckY, c1 + 0.005 ] );

	}

	parts.box( steel, [ 2.5, 0.05, 0.05 ], [ 0, top + 0.85, c1 - 0.03 ] );
	const tz = ( c0 + c1 ) / 2;
	for ( const x of [ - 0.6, 0.6 ] ) portaPotty( parts, [ x, top, tz ] );
	for ( const z of [ tz - 0.3, tz + 0.3 ] ) parts.box( mat( 0xd9a21b, { roughness: 0.8 } ), [ 2.42, 0.03, 0.05 ], [ 0, top + 1.5, z ] );

	return centred( parts );

}

// A portable toilet standing at y with its middle at (x, z), its door facing +Z: the moulded shell,
// the white translucent roof, the door with its latch, and the vent stack.
function portaPotty( parts, [ x, y, z ] ) {

	const shell = paint( 0x2c6fb0 );
	parts.box( shell, [ 1.1, 2.0, 1.1 ], [ x, y, z ] );
	parts.box( mat( 0xe8e8e2, { roughness: 0.6 } ), [ 1.14, 0.25, 1.14 ], [ x, y + 2.0, z ] );
	parts.box( paint( 0x245d95 ), [ 0.75, 1.85, 0.02 ], [ x, y + 0.08, z + 0.56 ] );
	parts.box( DARK(), [ 0.08, 0.05, 0.03 ], [ x + 0.28, y + 1.1, z + 0.57 ] );
	parts.cylinder( paint( 0x245d95 ), 0.05, 0.4, [ x - 0.4, y + 1.95, z - 0.4 ], 8 );

}


// --- crane counterweights on a lowboy ------------------------------------------------------------

// Four 10 t steel counterweight slabs (2.4 x 1.6 m x 0.33 m) for a large all-terrain or crawler
// crane, stacked two high on timbers in the well of a tri-axle detachable-gooseneck lowboy behind
// a tri-drive day cab, chained down; a 40 t support load, one of several that follow a big crane.
function counterweightLowboy() {

	const parts = new Parts();
	const frame = paint( 0x1f2328 );
	const { fifth } = tractor( parts, - 10.5, { colour: 0x2b4c7e, sleeper: false, drives: 3 } );
	const T = fifth - 1.0;
	const W = 2.59;
	const neckEnd = T + 4.0;
	const well0 = T + 4.6;
	const well1 = T + 12.2;
	const end = T + 16.15;
	const wellY = 0.6;
	const rearY = 1.2;

	// Gooseneck, its drop to the well, the well with its side beams and wood deck, the rear deck
	// over the axles, the axles, flaps and lamps.
	parts.box( frame, [ W - 0.3, 0.5, neckEnd - T ], [ 0, 1.1, ( T + neckEnd ) / 2 ] );
	parts.prism( frame, [ [ neckEnd, 1.6 ], [ neckEnd, 1.1 ], [ well0, 0.2 ], [ well0 + 0.3, 0.2 ], [ well0 + 0.3, wellY ] ], W - 0.1, 0 );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.22, 0.45, well1 - well0 ], [ s * ( W / 2 - 0.11 ), wellY - 0.4, ( well0 + well1 ) / 2 ] );
	parts.box( TIMBER(), [ W - 0.44, 0.06, well1 - well0 ], [ 0, wellY - 0.06, ( well0 + well1 ) / 2 ] );
	parts.box( frame, [ W - 0.44, 0.3, well1 - well0 ], [ 0, wellY - 0.36, ( well0 + well1 ) / 2 ] );
	parts.prism( frame, [ [ well1 - 0.3, 0.2 ], [ well1 - 0.3, wellY ], [ well1, rearY ], [ end, rearY ], [ end, 0.85 ], [ well1 + 0.4, 0.85 ] ], W, 0 );
	parts.box( TIMBER(), [ W - 0.3, 0.02, end - well1 - 0.1 ], [ 0, rearY, ( well1 + end ) / 2 + 0.05 ] );
	for ( const z of [ T + 12.93, T + 14.3, T + 15.67 ] ) dualAxle( parts, z );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( BLACK(), [ 0.6, 0.5, 0.02 ], [ s * 0.95, 0.15, end - 0.08 ] );
		parts.box( RED_LAMP(), [ 0.16, 0.09, 0.03 ], [ s * 1.2, rearY - 0.15, end + 0.01 ] );

	}

	// The slabs: two stacks of two on timbers, with lifting lugs on the top ones and "10 t" on the
	// sides, and chains from the top corners to the well's side beams.
	const slabPaint = paint( 0xd8a91a );
	const tag = drawn( 'counterweight 10 t', [ 256, 96 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#151515';
		ctx.font = 'bold 72px sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText( '10 t', w / 2, h / 2 + 4 );

	} );
	const [ sx, sy, sl ] = [ 2.4, 0.33, 1.6 ];
	for ( const zc of [ well0 + 1.9, well1 - 1.9 ] ) {

		for ( const z of [ zc - 0.5, zc + 0.5 ] ) parts.box( TIMBER(), [ sx, 0.15, 0.15 ], [ 0, wellY, z ] );
		for ( let i = 0; i < 2; i ++ ) {

			const y = wellY + 0.15 + i * ( sy + 0.01 );
			parts.box( slabPaint, [ sx, sy, sl ], [ 0, y, zc ] );
			parts.box( BLACK(), [ sx + 0.004, 0.03, sl + 0.004 ], [ 0, y + sy - 0.09, zc ] );
			for ( const s of [ - 1, 1 ] ) panel( parts, tag, [ 0.5, 0.19 ], [ s * ( sx / 2 + 0.003 ), y + sy / 2, zc ], s * Math.PI / 2 );

		}

		const ty = wellY + 0.15 + 2 * sy + 0.01;
		for ( const sxx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) {

			parts.box( DARK(), [ 0.12, 0.1, 0.04 ], [ sxx * 0.8, ty, zc + sz * 0.55 ] );
			chain( parts, [ sxx * ( sx / 2 - 0.05 ), ty, zc + sz * ( sl / 2 - 0.05 ) ], [ sxx * ( W / 2 - 0.05 ), wellY, zc + sz * 1.3 ] );

		}

	}

	return centred( parts );

}

// --- welding screen ------------------------------------------------------------------------------

// A three-panel welding screen: three 6 x 6 ft yellow tube frames with amber vinyl curtains on
// rings, hinged together with the two wings swung back 30°, each on a pair of feet with castors.
// The screen's outside faces the front; the welder works behind it.
function weldingScreen() {

	const parts = new Parts();
	const w = 6 * FT;
	const hinge = w / 2;
	const a = 30 * DEG;
	const layout = [
		[ 0, 0, 0 ],
		[ - hinge - hinge * Math.cos( a ), hinge * Math.sin( a ), a ],
		[ hinge + hinge * Math.cos( a ), hinge * Math.sin( a ), - a ],
	];
	for ( const [ x, z, turn ] of layout ) {

		const one = new Parts();
		screenPanel( one, w );
		moveInto( parts, one, new Matrix4().makeRotationY( turn ).setPosition( x, 0, z ) );

	}

	return centred( parts );

}

// One screen panel, w wide and 6 ft of curtain, centred on the origin and facing -Z.
function screenPanel( parts, w ) {

	const frame = YELLOW();
	const dark = DARK();
	const curtain = mat( 0xf08a1c, { roughness: 0.55, transparent: true, opacity: 0.72, side: DoubleSide } );
	const bottom = 0.15;
	const top = bottom + 6 * FT;
	const half = w / 2 - 0.02;

	for ( const s of [ - 1, 1 ] ) {

		parts.box( frame, [ 0.03, top - 0.09, 0.03 ], [ s * half, 0.09, 0 ] );
		parts.box( frame, [ 0.04, 0.04, 0.6 ], [ s * half, 0.08, 0 ] );
		for ( const z of [ - 0.27, 0.27 ] ) {

			parts.cylinder( dark, 0.008, 0.04, [ s * half, 0.05, z ], 6 );
			parts.rod( BLACK(), [ s * half - 0.015, 0.035, z ], [ s * half + 0.015, 0.035, z ], 0.035, 10 );

		}

	}

	for ( const y of [ bottom, top - 0.03 ] ) parts.box( frame, [ w - 0.04, 0.03, 0.03 ], [ 0, y, 0 ] );
	panel( parts, curtain, [ w - 0.12, top - bottom - 0.12 ], [ 0, ( top + bottom ) / 2 - 0.02, 0 ] );
	for ( let i = 0; i < 9; i ++ ) parts.box( dark, [ 0.02, 0.05, 0.035 ], [ - half + 0.1 + i * ( 2 * half - 0.2 ) / 8, top - 0.08, 0 ] );

}

// --- scaffold tubes and fittings -----------------------------------------------------------------

// Two steel stacking racks of 21 ft (6.4 m) galvanized scaffold tube (48.3 mm), 160 tubes each, the
// top rack stood on the bottom one's posts, and beside them a mesh stillage heaped with couplers
// and fittings. As a scaffold supplier drops them in a laydown.
function scaffoldTubeRack() {

	const parts = new Parts();
	const frame = paint( 0x3a5f8c );
	const galv = GALV();
	const tube = 6.4;
	const r = 0.0242;
	const pitch = 0.049;
	const rackH = 0.62;

	for ( const y0 of [ 0, rackH + 0.01 ] ) {

		// Bearers with their posts and stacking cones.
		for ( const z of [ - 2.5, 0, 2.5 ] ) {

			parts.box( frame, [ 1.2, 0.1, 0.1 ], [ 0, y0, z ] );
			for ( const s of [ - 1, 1 ] ) {

				parts.box( frame, [ 0.08, rackH - 0.1, 0.08 ], [ s * 0.56, y0 + 0.1, z ] );
				parts.cylinder( frame, 0.02, 0.03, [ s * 0.56, y0 + rackH, z ], 6, 0.005 );

			}

		}

		// The tubes, 20 across in eight nested layers.
		for ( let j = 0; j < 8; j ++ ) {

			const shift = j % 2 ? pitch / 2 : 0;
			const count = j % 2 ? 19 : 20;
			for ( let i = 0; i < count; i ++ ) {

				const x = - ( 19 * pitch ) / 2 + i * pitch + shift;
				const y = y0 + 0.1 + r + j * pitch * 0.866;
				const dz = ( ( i * 7 + j * 3 ) % 5 ) * 0.01;
				parts.rod( galv, [ x, y, - tube / 2 + dz ], [ x, y, tube / 2 + dz ], r, 8 );

			}

		}

	}

	// The fittings stillage: a mesh box on feet at the front right, heaped with couplers.
	const [ bx, bz ] = [ 1.35, - 2.6 ];
	const [ bw, bd, bh ] = [ 0.8, 1.0, 0.75 ];
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.box( frame, [ 0.05, bh + 0.1, 0.05 ], [ bx + sx * bw / 2, 0, bz + sz * bd / 2 ] );
	parts.box( frame, [ bw, 0.04, bd ], [ bx, 0.1, bz ] );
	for ( const sz of [ - 1, 1 ] ) meshPanel( parts, [ bw, bh - 0.05 ], [ bx, 0.12 + ( bh - 0.05 ) / 2, bz + sz * bd / 2 ] );
	for ( const sx of [ - 1, 1 ] ) meshPanel( parts, [ bd, bh - 0.05 ], [ bx + sx * bw / 2, 0.12 + ( bh - 0.05 ) / 2, bz ], Math.PI / 2 );
	const fitting = mat( 0x6f7376, { roughness: 0.55, metalness: 0.6 } );
	let seed = 7;
	const rand = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	for ( let k = 0; k < 6; k ++ ) for ( let i = 0; i < 6; i ++ ) for ( let j = 0; j < 8; j ++ ) {

		// A heap: full at the bottom, narrowing to a mound on top.
		const u = ( i + 0.5 ) / 6 - 0.5;
		const v = ( j + 0.5 ) / 8 - 0.5;
		if ( Math.hypot( u, v * 0.9 ) > 0.75 - k * 0.11 ) continue;
		const x = bx + u * ( bw - 0.14 ) + ( rand() - 0.5 ) * 0.04;
		const z = bz + v * ( bd - 0.14 ) + ( rand() - 0.5 ) * 0.04;
		parts.block( fitting, [ 0.1, 0.05, 0.07 ], [ x, 0.17 + k * 0.065, z ], [ ( rand() - 0.5 ) * 1.2, rand() * 3, ( rand() - 0.5 ) * 1.2 ] );

	}

	return centred( parts );

}

// --- scaffold frames and braces ------------------------------------------------------------------

// Twenty 5 x 6.5 ft walk-thru scaffold frames as delivered, laid flat on three 4 x 4 dunnage
// timbers and banded, with two bundles of 7 ft cross braces on top.
function scaffoldFramePallet() {

	const parts = new Parts();
	const paintRed = paint( 0xb8321f );
	const dark = DARK();
	const wide = 5 * FT;
	const long = 6.5 * FT;
	const leg = 0.0215;
	const layer = 0.046;
	const hx = wide / 2 - leg;
	const hz = long / 2;

	for ( const z of [ - 0.75, 0, 0.75 ] ) parts.box( TIMBER(), [ 1.7, 0.09, 0.09 ], [ 0, 0, z ] );

	// The frames: legs along the stack, the top and bottom ledgers, the walk-thru arch and its
	// ledger. They lie with their tops to the front.
	for ( let i = 0; i < 20; i ++ ) {

		const y = 0.09 + leg + i * layer;
		for ( const s of [ - 1, 1 ] ) {

			parts.rod( paintRed, [ s * hx, y, - hz ], [ s * hx, y, hz ], leg, 8 );
			parts.rod( paintRed, [ s * hx, y, - hz + 0.65 ], [ s * 0.42, y, - hz + 0.03 ], 0.015, 6 );

		}

		for ( const z of [ - hz + 0.02, - hz + 0.65, hz - 0.02 ] ) parts.rod( paintRed, [ - hx, y, z ], [ hx, y, z ], 0.0165, 6 );

	}

	// Bands round the stack.
	const stackTop = 0.09 + 20 * layer;
	for ( const z of [ - 0.5, 0.5 ] ) {

		parts.box( dark, [ wide + 0.01, 0.004, 0.03 ], [ 0, stackTop, z ] );
		for ( const s of [ - 1, 1 ] ) parts.box( dark, [ 0.004, stackTop - 0.09, 0.03 ], [ s * ( wide / 2 + 0.005 ), 0.09, z ] );

	}

	// The cross braces: folded flat, ten to a bundle, each a pair of flat bars crossed at its pin.
	const brace = 2.46;
	for ( const bx of [ - 0.35, 0.35 ] ) {

		for ( let i = 0; i < 10; i ++ ) {

			const y = stackTop + 0.005 + i * 0.013;
			for ( const t of [ - 1, 1 ] ) parts.block( GALV(), [ 0.032, 0.006, brace ], [ bx, y + ( t > 0 ? 0.006 : 0 ), 0 ], [ 0, t * 0.035, 0 ] );

		}

		parts.cylinder( dark, 0.012, 0.14, [ bx, stackTop, 0 ], 8 );
		for ( const z of [ - 0.8, 0.8 ] ) parts.box( dark, [ 0.16, 0.14, 0.03 ], [ bx, stackTop, z ] );

	}

	return centred( parts );

}

// --- insulation on a pallet ----------------------------------------------------------------------

// Eighteen poly bags of mineral wool batts (48 x 16 x 16 in) stacked six high on a 48 x 48 in
// pallet, the layers crossed, each bag with its printed band, all stretch-wrapped. About 8.5 ft.
function insulationPallet() {

	const parts = new Parts();
	const bag = mat( 0xe6e3d6, { roughness: 0.55 } );
	const band = mat( 0x3d7f4b, { roughness: 0.55 } );
	const P = 48 * IN;
	const L = 48 * IN;
	const S = 16 * IN;

	pallet( parts, P );
	const base = 0.14;
	for ( let j = 0; j < 6; j ++ ) {

		const y = base + j * S;
		for ( let i = 0; i < 3; i ++ ) {

			const o = ( i - 1 ) * S;
			if ( j % 2 ) {

				parts.box( bag, [ S - 0.01, S - 0.01, L - 0.01 ], [ o, y, 0 ] );
				parts.box( band, [ S - 0.004, S - 0.004, L * 0.3 ], [ o, y + 0.003, 0 ] );

			} else {

				parts.box( bag, [ L - 0.01, S - 0.01, S - 0.01 ], [ 0, y, o ] );
				parts.box( band, [ L * 0.3, S - 0.004, S - 0.004 ], [ 0, y + 0.003, o ] );

			}

		}

	}

	// Labels on the front and the stretch wrap round the lot.
	const label = textSign( 'insulation bag label', [ 512, 160 ], [ [ 'MINERAL WOOL', 64 ], [ 'R-15 · 15 in · 59.7 ft²', 40 ] ], { bg: '#f3f1e8', fg: '#2c5e38' } );
	for ( const j of [ 0, 2, 4 ] ) panel( parts, label, [ 0.6, 0.19 ], [ 0, base + j * S + S / 2, - L / 2 - 0.004 ] );
	const wrap = mat( 0xf4f6f8, { roughness: 0.25, transparent: true, opacity: 0.22 } );
	parts.box( wrap, [ P + 0.02, 6 * S + 0.01, P + 0.02 ], [ 0, base, 0 ] );

	return parts.build();

}

// A 48 x 48 in wooden pallet: three stringers, seven top boards and three bottom boards.
function pallet( parts, size ) {

	const wood = mat( 0xb08a5a, { roughness: 0.9 } );
	for ( let i = 0; i < 3; i ++ ) parts.box( wood, [ size, 0.02, 0.09 ], [ 0, 0, - size / 2 + 0.045 + i * ( size - 0.09 ) / 2 ] );
	for ( let i = 0; i < 3; i ++ ) parts.box( wood, [ 0.04, 0.1, size ], [ - size / 2 + 0.02 + i * ( size - 0.04 ) / 2, 0.02, 0 ] );
	for ( let i = 0; i < 7; i ++ ) parts.box( wood, [ size, 0.02, 0.09 ], [ 0, 0.12, - size / 2 + 0.045 + i * ( size - 0.09 ) / 6 ] );

}
