import { ExtrudeGeometry, Matrix4, PlaneGeometry, Shape, Vector2 } from 'three';
import { BLACK, drawn, FT, GALVANISED, GLASS, mat, Parts, RUBBER, STEEL } from './parts.js';

// Baked: these items are served from public/library as .glb files baked from this code and touched
// up in Blender (npm run touchup -- <id>; the library.json entry's `baked` field points back here).
// After changing one of them here, run that again so the library copy matches.
//
// More pieces the library was missing, built in code at real North American sizes (no brands): a
// concrete boom pump truck with its boom unfolded over the front and outriggers set, and a
// self-loading concrete mixer; steel facade retention towers on kentledge holding a three-storey
// brick facade; a freestanding fire department connection and an emergency shower and eyewash;
// a railway platform edge section and a level crossing with rubber panels; adjustable steel props
// in a stillage and bundles of H20 formwork beams; and a confined space blower ventilating an
// open manhole. Like the other built-in pieces each stands on y = 0 with its front facing -Z (+X
// is its right).

const _m = new Matrix4();

export const PUMP_RETENTION_RAIL_ITEMS = [
	{ id: 'concrete-boom-pump-deployed', name: 'Concrete boom pump truck, boom unfolded (36 m class, 4-section, outriggers set)', category: 'Concrete & batching',
		keywords: 'concrete pump truck boom pump unfolded deployed placing boom z fold outriggers set pumping concrete pour end hose hopper 36 m 38 m 4 section reach',
		build: boomPumpDeployed },
	{ id: 'self-loading-mixer-35', name: 'Self-loading concrete mixer, 4WD (3.5 m³ drum, loading shovel)', category: 'Concrete & batching',
		keywords: 'self loading concrete mixer self loader mobile mixer 4wd mixer loading shovel drum batching on site small pours remote sites dumper mixer',
		build: selfLoadingMixer },
	{ id: 'facade-retention-towers', name: 'Facade retention, steel towers on kentledge holding a 3-storey facade (12 m run, 11 m high)', category: 'Shoring',
		keywords: 'facade retention facade retention system retained facade kentledge towers walers through ties needles temporary works heritage facade demolition behind facade propping',
		build: facadeRetention },
	{ id: 'fire-department-connection', name: 'Fire department connection, freestanding (2-way 2½ in Siamese, 3 ft, bollards and sign)', category: 'Site services',
		keywords: 'fire department connection fdc siamese connection standpipe sprinkler inlet fire service inlet breeching inlet freestanding fire protection bollards hydrant',
		build: fireDeptConnection },
	{ id: 'emergency-shower-eyewash', name: 'Emergency shower and eyewash, freestanding combination (plumbed, 7.5 ft)', category: 'Site services',
		keywords: 'emergency shower eyewash eye wash safety shower combination drench shower decontamination first aid ansi z358 chemical splash pull rod',
		build: emergencyShower },
	{ id: 'rail-platform-section-20m', name: 'Railway platform section, precast edge (20 m × 3 m, 3 ft high, tactile strip, sloped end)', category: 'Rail',
		keywords: 'railway platform rail platform station platform passenger platform precast platform coping edge tactile strip yellow line ramp lamp posts bench transit station',
		build: railPlatform },
	{ id: 'rail-level-crossing-panels', name: 'Rail level crossing, rubber crossing panels with road approaches (24 ft road, 39 ft track)', category: 'Rail',
		keywords: 'level crossing grade crossing railroad crossing rubber crossing panels crossing surface road rail crossing at grade track panel stop bars approach asphalt',
		build: levelCrossing },
	{ id: 'props-stillage-30', name: 'Adjustable steel props in a stillage (30 props, 1.8–3.1 m)', category: 'Materials',
		keywords: 'acrow props steel props adjustable props shores post shores stillage props stillage formwork props back propping crate stacking frame laydown',
		build: propsStillage },
	{ id: 'h20-beam-bundles', name: 'H20 timber formwork beams, 2 banded bundles on dunnage (80 × 3.9 m)', category: 'Materials',
		keywords: 'h20 beams timber beams formwork beams i joists timber i beams slab formwork bundle banded dunnage laydown wall formwork walers',
		build: h20Bundles },
	{ id: 'confined-space-blower', name: 'Confined space ventilation blower with 8 in duct down an open manhole', category: 'Site services',
		keywords: 'confined space blower ventilation blower air mover manhole ventilation duct saddle vent fan forced air permit space sewer vault fresh air',
		build: confinedSpaceBlower },
];

const CONCRETE = () => mat( 0xa8a49c, { roughness: 0.95 } );
const YELLOW = () => mat( 0xf0bc12, { roughness: 0.55, metalness: 0.2 } );
const ORANGE = () => mat( 0xe8601c, { roughness: 0.6 } );
const TIMBER = () => mat( 0x6b5238, { roughness: 0.95 } );
const CAST = () => mat( 0x3b3d3f, { roughness: 0.75, metalness: 0.4 } );
const HOLE = () => mat( 0x0b0b0b, { roughness: 1 } );
const WHITE = () => mat( 0xf2f2ee, { roughness: 0.3 } );

// A sign of [ w, h ] m drawn by draw( ctx, w, h ) on a [ pw, ph ] px canvas, facing -Z with its
// middle at [ x, y, z ] (or turned by `turn` radians about y).
function sign( parts, key, px, draw, [ w, h ], [ x, y, z ], turn = Math.PI ) {

	parts.add( drawn( key, px, draw ), new PlaneGeometry( w, h ), _m.makeRotationY( turn ).setPosition( x, y, z ) );

}

// Lines of text centred on a coloured board, for the simple signs.
function lettering( lines, { bg = '#ffffff', fg = '#111111', border = null } = {} ) {

	return ( ctx, w, h ) => {

		ctx.fillStyle = bg;
		ctx.fillRect( 0, 0, w, h );
		if ( border ) {

			ctx.strokeStyle = border;
			ctx.lineWidth = Math.max( 4, h * 0.05 );
			ctx.strokeRect( ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth );

		}

		ctx.fillStyle = fg;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		lines.forEach( ( [ text, size ], i ) => {

			ctx.font = `bold ${ size }px sans-serif`;
			ctx.fillText( text, w / 2, h * ( i + 0.5 ) / lines.length );

		} );

	};

}

// A road wheel of radius r and tyre width w turning about x at [ x, r, z ]; `dual` adds a second tyre inboard.
function roadWheel( parts, x, z, r, w, side, dual = false ) {

	const rim = mat( 0xb9bcbf, { roughness: 0.35, metalness: 0.7 } );
	const tyres = dual ? [ x, x - side * ( w + 0.02 ) ] : [ x ];
	for ( const tx of tyres ) parts.rod( RUBBER(), [ tx - w / 2, r, z ], [ tx + w / 2, r, z ], r, 24 );
	parts.rod( rim, [ x + side * ( w / 2 - 0.01 ), r, z ], [ x + side * ( w / 2 + 0.005 ), r, z ], r * 0.6, 18 );
	parts.rod( mat( 0x55595c, { roughness: 0.5, metalness: 0.6 } ), [ x + side * ( w / 2 ), r, z ], [ x + side * ( w / 2 + 0.03 ), r, z ], r * 0.2, 10 );

}

// A traffic cone 28 in high with its reflective collars, standing at [ x, z ].
function cone( parts, x, z ) {

	parts.box( ORANGE(), [ 0.36, 0.03, 0.36 ], [ x, 0, z ] );
	parts.cylinder( ORANGE(), 0.15, 0.68, [ x, 0.03, z ], 14, 0.025 );
	for ( const [ y, r ] of [ [ 0.38, 0.085 ], [ 0.52, 0.06 ] ] ) parts.cylinder( WHITE(), r + 0.004, 0.06, [ x, y, z ], 14, r - 0.008 );

}

// A steel bollard 4 ft high, painted yellow with a reflective band, at [ x, z ].
function bollard( parts, x, z ) {

	parts.cylinder( YELLOW(), 0.085, 1.2, [ x, 0, z ], 16 );
	parts.sphere( YELLOW(), 0.085, [ x, 1.2, z ], [ 16, 8 ], [ 1, 0.5, 1 ] );
	parts.cylinder( WHITE(), 0.087, 0.08, [ x, 1.0, z ], 16 );

}

// A beam of section [ w, h ] (w across, h up) from a to b in the y-z plane at x, as a turned box.
function beamYZ( parts, material, [ w, h ], x, [ ya, za ], [ yb, zb ] ) {

	const length = Math.hypot( yb - ya, zb - za );
	const angle = Math.atan2( yb - ya, za - zb );
	parts.block( material, [ w, h, length ], [ x, ( ya + yb ) / 2, ( za + zb ) / 2 ], [ angle, 0, 0 ] );

}

// A profile of points [ x, y ] extruded `depth` along z from z0, for ramps that run along x.
function prismX( parts, material, points, depth, z0 ) {

	const shape = new Shape( points.map( ( [ x, y ] ) => new Vector2( x, y ) ) );
	const geometry = new ExtrudeGeometry( shape, { depth, bevelEnabled: false, curveSegments: 2 } );
	geometry.translate( 0, 0, z0 );
	parts.add( material, geometry );

}

// --- concrete boom pump, deployed -----------------------------------------------------------------

// A 4-axle pump truck 40 ft long and 8.2 ft wide, cab at the front (-Z), with its four-section
// boom unfolded over the cab in a Z-fold reaching about 23 m out and the end hose hanging to a
// pour 25 m ahead of the turret. Swing-out outriggers on X legs at the front and rear, set on
// pads 7.6 m apart; the hopper and its grille at the back, water tank and pipe racks along the
// sides. The box is the boom's reach, so place it from the truck at the back.
function boomPumpDeployed() {

	const parts = new Parts();
	const cab = mat( 0xeeeeea, { roughness: 0.45, metalness: 0.15 } );
	const boom = mat( 0xd9dad6, { roughness: 0.45, metalness: 0.3 } );
	const frame = mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );
	const pipe = mat( 0x5d6266, { roughness: 0.5, metalness: 0.5 } );
	const ram = mat( 0xc9ccce, { roughness: 0.2, metalness: 0.85 } );
	const pad = mat( 0x1f3f7a, { roughness: 0.7 } );

	// The truck runs from z = 0 (front bumper) to z = 12.2 at the back, so the boom reaches -Z.
	const L = 12.2;
	const W = 2.5;
	const r = 0.53;
	const deck = 1.35;

	// Axles: two steer axles under the cab and a tandem at the back.
	for ( const z of [ 1.3, 2.75, 8.6, 10.0 ] ) {

		const rear = z > 5;
		for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * ( W / 2 - 0.2 ), z, r, 0.3, s, rear );
		parts.rod( frame, [ - W / 2 + 0.3, r, z ], [ W / 2 - 0.3, r, z ], 0.07, 10 );

	}

	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.16, 0.3, L - 0.6 ], [ s * 0.5, 0.85, L / 2 + 0.2 ] );

	// The cab: a side profile across its width, the windscreen and doors.
	const cabW = W - 0.05;
	parts.prism( cab, [ [ 0.05, 0.55 ], [ 0.05, 1.5 ], [ 0.25, 2.2 ], [ 0.55, 2.95 ], [ 2.25, 3.0 ], [ 2.25, 0.55 ] ], cabW );
	parts.block( GLASS(), [ cabW - 0.25, 0.65, 0.02 ], [ 0, 2.55, 0.39 ], [ Math.atan2( 0.3, 0.75 ), 0, 0 ] );
	parts.box( frame, [ cabW + 0.05, 0.4, 0.25 ], [ 0, 0.45, 0.05 ] );
	parts.box( mat( 0x3a3d40, { roughness: 0.6, metalness: 0.4 } ), [ 1.1, 0.55, 0.03 ], [ 0, 0.95, 0.04 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( mat( 0xfaf6e0, { roughness: 0.2, emissive: 0x302a10 } ), [ 0.28, 0.14, 0.03 ], [ s * 0.95, 0.72, 0.02 ] );
		parts.box( GLASS(), [ 0.02, 0.6, 0.85 ], [ s * ( cabW / 2 + 0.005 ), 2.1, 1.3 ] );
		parts.box( frame, [ 0.05, 0.35, 0.18 ], [ s * ( cabW / 2 + 0.22 ), 2.05, 0.6 ] );
		parts.rod( frame, [ s * cabW / 2, 2.3, 0.75 ], [ s * ( cabW / 2 + 0.22 ), 2.25, 0.65 ], 0.015, 6 );

	}

	parts.box( mat( 0xf0a020, { roughness: 0.3, emissive: 0x402800 } ), [ 1.2, 0.1, 0.2 ], [ 0, 3.0, 1.6 ] );

	// The subframe: a deck behind the cab, the turret's pedestal, the rear hopper, the side boxes.
	parts.box( boom, [ W - 0.1, 0.35, L - 2.6 ], [ 0, deck - 0.35, 2.4 + ( L - 2.6 ) / 2 ] );
	const turretZ = 3.3;
	parts.box( boom, [ 1.8, 0.7, 1.8 ], [ 0, deck, turretZ ] );
	parts.cylinder( frame, 0.75, 0.15, [ 0, deck + 0.7, turretZ ], 28 );
	parts.cylinder( boom, 0.7, 0.75, [ 0, deck + 0.85, turretZ ], 28 );
	// The folded-pipe tank and toolboxes along the sides.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( mat( 0x9a9e9f, { roughness: 0.5, metalness: 0.5 } ), [ 0.45, 0.55, 2.8 ], [ s * ( W / 2 - 0.25 ), deck, 6.0 ] );
		for ( let i = 0; i < 3; i ++ ) parts.rod( pipe, [ s * ( W / 2 - 0.12 ), deck + 0.7 + i * 0.16, 4.6 ], [ s * ( W / 2 - 0.12 ), deck + 0.7 + i * 0.16, 7.6 ], 0.065, 10 );
		parts.box( frame, [ 0.08, 0.6, 0.08 ], [ s * ( W / 2 - 0.12 ), deck, 4.5 ] );
		parts.box( frame, [ 0.08, 0.6, 0.08 ], [ s * ( W / 2 - 0.12 ), deck, 7.7 ] );

	}

	parts.rod( mat( 0xe4e4de, { roughness: 0.4 } ), [ 0, deck + 0.45, 8.0 ], [ 0, deck + 0.45, 10.4 ], 0.5, 22 );
	// The hopper: a box at the back, low, with its grille and the S-valve housing.
	parts.box( boom, [ 1.7, 0.75, 1.0 ], [ 0, 0.75, L - 0.6 ] );
	parts.box( mat( 0x4a4d50, { roughness: 0.6, metalness: 0.5 } ), [ 1.5, 0.03, 0.85 ], [ 0, 1.5, L - 0.6 ] );
	for ( let i = - 5; i <= 5; i ++ ) parts.box( frame, [ 0.02, 0.04, 0.85 ], [ i * 0.13, 1.52, L - 0.6 ] );
	parts.box( frame, [ W, 0.15, 0.2 ], [ 0, 0.55, L + 0.05 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( mat( 0xb0201a, { roughness: 0.3, emissive: 0x300808 } ), [ 0.25, 0.12, 0.03 ], [ s * ( W / 2 - 0.2 ), 0.75, L + 0.15 ] );

	// Outriggers: X legs swung out at the front (ahead of the turret) and straight out at the back,
	// each a box beam down to a jack and a pad.
	const legs = [ [ - 1, turretZ - 0.2, - 3.8, 0.6 ], [ 1, turretZ - 0.2, 3.8, 0.6 ], [ - 1, 8.0, - 3.6, 9.6 ], [ 1, 8.0, 3.6, 9.6 ] ];
	for ( const [ s, z0, x1, z1 ] of legs ) {

		const x0 = s * 0.6;
		const y = deck - 0.2;
		const length = Math.hypot( x1 - x0, z1 - z0 );
		const yaw = Math.atan2( x1 - x0, z1 - z0 );
		parts.block( boom, [ 0.22, 0.3, length ], [ ( x0 + x1 ) / 2, y, ( z0 + z1 ) / 2 ], [ 0, yaw, 0 ] );
		parts.box( boom, [ 0.2, y, 0.2 ], [ x1, 0.12, z1 ] );
		parts.rod( ram, [ x1, 0.12, z1 ], [ x1, y - 0.15, z1 ], 0.06, 10 );
		parts.box( pad, [ 0.6, 0.1, 0.6 ], [ x1, 0, z1 ] );
		parts.box( mat( 0xf0a020, { roughness: 0.4 } ), [ 0.23, 0.06, 0.3 ], [ x1, y + 0.05, z1 ] );

	}

	// The boom: four box sections in a Z-fold over the front, each with its delivery pipe on top,
	// and a ram at each knuckle.
	const pivot = [ deck + 1.25, turretZ - 0.3 ];
	const sections = [ [ 9.0, 75, [ 0.6, 0.75 ] ], [ 8.5, 10, [ 0.5, 0.6 ] ], [ 8.0, - 20, [ 0.42, 0.5 ] ], [ 7.5, - 50, [ 0.34, 0.4 ] ] ];
	let [ y, z ] = pivot;
	const joints = [ [ y, z ] ];
	for ( const [ length, angle, [ w, h ] ] of sections ) {

		const a = angle * Math.PI / 180;
		const end = [ y + Math.sin( a ) * length, z - Math.cos( a ) * length ];
		beamYZ( parts, boom, [ w, h ], 0, [ y, z ], end );
		// The pipe along the section's right-hand side.
		parts.rod( pipe, [ w / 2 + 0.08, y, z ], [ w / 2 + 0.08, end[ 0 ], end[ 1 ] ], 0.065, 10 );
		parts.rod( frame, [ - w / 2 - 0.02, y, z ], [ w / 2 + 0.02, y, z ], h * 0.45, 16 );
		[ y, z ] = end;
		joints.push( end );

	}

	parts.rod( frame, [ - 0.2, y, z ], [ 0.2, y, z ], 0.14, 12 );
	// Rams: the first from the turret to under the first section, then one over each knuckle.
	const along = ( i, t ) => [ joints[ i ][ 0 ] + ( joints[ i + 1 ][ 0 ] - joints[ i ][ 0 ] ) * t, joints[ i ][ 1 ] + ( joints[ i + 1 ][ 1 ] - joints[ i ][ 1 ] ) * t ];
	const ramYZ = ( a, b ) => parts.rod( ram, [ 0, a[ 0 ], a[ 1 ] ], [ 0, b[ 0 ], b[ 1 ] ], 0.11, 12 );
	ramYZ( [ deck + 0.9, turretZ + 0.5 ], along( 0, 0.35 ) );
	for ( let i = 1; i < 4; i ++ ) ramYZ( along( i - 1, 0.75 ), along( i, 0.2 ) );
	// The end hose: a rubber hose 4 m long hanging from the tip to just off the ground.
	parts.rod( RUBBER(), [ 0, y, z ], [ 0, y - 3.5, z ], 0.075, 12 );
	parts.rod( STEEL(), [ 0, y - 0.05, z ], [ 0, y + 0.15, z ], 0.09, 12 );

	// Centre the truck and boom along the item's length.
	const group = parts.build();
	group.children.forEach( m => m.geometry.translate( 0, 0, - ( z + L ) / 2 ) );
	return group;

}

// --- self-loading concrete mixer ------------------------------------------------------------------

// A 4WD self-loading mixer 6.3 m long and 2.3 m wide: the loading shovel on its arms at the front
// (-Z), lowered to the ground; the operator's cab with a ROPS roof at the front left; the 3.5 m³
// drum behind, its mouth raised toward the front over a feed hopper, its back on rollers; the
// water tank and the swing chute.
function selfLoadingMixer() {

	const parts = new Parts();
	const body = mat( 0xe9a11c, { roughness: 0.5, metalness: 0.25 } );
	const drum = mat( 0xeeeeea, { roughness: 0.4, metalness: 0.2 } );
	const stripe = mat( 0xd85a1a, { roughness: 0.45, metalness: 0.2 } );
	const frame = mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );

	const r = 0.62;
	for ( const z of [ - 1.45, 1.55 ] ) for ( const s of [ - 1, 1 ] ) {

		roadWheel( parts, s * 0.88, z, r, 0.45, s );
		parts.box( body, [ 0.55, 0.05, 1.3 ], [ s * 0.88, r * 2 + 0.06, z ] );

	}

	parts.box( body, [ 1.3, 0.55, 4.6 ], [ 0, 0.55, 0.1 ] );
	parts.box( frame, [ 1.9, 0.12, 0.25 ], [ 0, 0.62, - 1.45 ] );
	parts.box( frame, [ 1.9, 0.12, 0.25 ], [ 0, 0.62, 1.55 ] );
	parts.box( body, [ 2.2, 0.12, 3.6 ], [ 0, 1.1, 0.5 ] );

	// The cab: frame posts, glass, the roof and a seat, front left.
	const cab = [ - 0.62, - 1.75 ];
	const [ cw, cd, ch ] = [ 0.95, 1.25, 1.55 ];
	parts.box( body, [ cw, 0.3, cd ], [ cab[ 0 ], 1.22, cab[ 1 ] ] );
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.box( frame, [ 0.06, ch, 0.06 ], [ cab[ 0 ] + sx * ( cw / 2 - 0.03 ), 1.52, cab[ 1 ] + sz * ( cd / 2 - 0.03 ) ] );
	parts.box( body, [ cw + 0.1, 0.08, cd + 0.1 ], [ cab[ 0 ], 1.52 + ch, cab[ 1 ] ] );
	parts.box( GLASS(), [ cw - 0.1, ch - 0.25, 0.02 ], [ cab[ 0 ], 1.62, cab[ 1 ] - cd / 2 ] );
	parts.box( GLASS(), [ 0.02, ch - 0.6, cd - 0.15 ], [ cab[ 0 ] - cw / 2, 1.95, cab[ 1 ] ] );
	parts.box( BLACK(), [ 0.5, 0.45, 0.5 ], [ cab[ 0 ], 1.52, cab[ 1 ] + 0.15 ] );
	parts.rod( BLACK(), [ cab[ 0 ], 1.75, cab[ 1 ] - 0.35 ], [ cab[ 0 ], 2.1, cab[ 1 ] - 0.25 ], 0.02, 6 );
	parts.rod( BLACK(), [ cab[ 0 ] - 0.15, 2.1, cab[ 1 ] - 0.25 ], [ cab[ 0 ] + 0.15, 2.1, cab[ 1 ] - 0.25 ], 0.18, 16 );
	parts.box( mat( 0xf0a020, { roughness: 0.3, emissive: 0x402800 } ), [ 0.12, 0.12, 0.12 ], [ cab[ 0 ] + 0.3, 1.6 + ch, cab[ 1 ] + 0.4 ] );

	// The drum: barrel and cones, tilted up to the front, with the orange spiral bands and the
	// roller ring; its frame on the chassis.
	const back = [ 2.0, 2.35 ];
	const front = [ 2.65, - 0.1 ];
	const x = 0.28;
	parts.rod( drum, [ x, back[ 0 ], back[ 1 ] ], [ x, front[ 0 ], front[ 1 ] ], [ 0.75, 0.95 ], 28 );
	parts.rod( drum, [ x, front[ 0 ], front[ 1 ] ], [ x, front[ 0 ] + 0.25, front[ 1 ] - 0.75 ], [ 0.95, 0.42 ], 28 );
	parts.rod( drum, [ x, back[ 0 ], back[ 1 ] ], [ x, back[ 0 ] - 0.1, back[ 1 ] + 0.4 ], [ 0.75, 0.3 ], 24 );
	for ( const t of [ 0.15, 0.45, 0.75 ] ) {

		const p = [ back[ 0 ] + ( front[ 0 ] - back[ 0 ] ) * t, back[ 1 ] + ( front[ 1 ] - back[ 1 ] ) * t ];
		const rr = 0.75 + 0.2 * t + 0.012;
		const dy = ( front[ 0 ] - back[ 0 ] ) / 2.5 * 0.09;
		parts.rod( stripe, [ x, p[ 0 ] - dy, p[ 1 ] + 0.09 ], [ x, p[ 0 ] + dy, p[ 1 ] - 0.09 ], rr, 28 );

	}

	parts.rod( frame, [ x, back[ 0 ] - 0.02, back[ 1 ] - 0.05 ], [ x, back[ 0 ] + 0.04, back[ 1 ] - 0.25 ], 0.8, 28 );
	for ( const s of [ - 1, 1 ] ) {

		parts.rod( frame, [ x + s * 0.55, 1.15, back[ 1 ] - 0.1 ], [ x + s * 0.55, back[ 0 ] - 0.55, back[ 1 ] - 0.1 ], 0.06, 8 );
		parts.rod( frame, [ x + s * 0.6, 1.15, 0.2 ], [ x + s * 0.6, front[ 0 ] - 0.75, 0.2 ], 0.07, 8 );

	}

	// The feed hopper at the drum's mouth and the swing chute under it.
	const mouth = [ front[ 0 ] + 0.25, front[ 1 ] - 0.75 ];
	parts.box( body, [ 0.9, 0.45, 0.6 ], [ x + 0.07, mouth[ 0 ] - 0.1, mouth[ 1 ] - 0.25 ] );
	parts.rod( frame, [ x, mouth[ 0 ] - 0.3, mouth[ 1 ] - 0.1 ], [ x + 0.9, 1.4, mouth[ 1 ] - 0.25 ], 0.12, 10 );
	// The water tank behind the cab on the left and the ladder to the hopper.
	parts.box( mat( 0x3b6fa8, { roughness: 0.5, metalness: 0.2 } ), [ 0.55, 0.7, 1.2 ], [ - 0.78, 1.22, 1.6 ] );
	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ 1.05, 0.6, 0.65 + s * 0.2 ], [ 1.05, 2.0, 0.65 + s * 0.2 ], 0.02, 6 );
	for ( let i = 0; i < 5; i ++ ) parts.rod( frame, [ 1.05, 0.75 + i * 0.28, 0.45 ], [ 1.05, 0.75 + i * 0.28, 0.85 ], 0.015, 6 );

	// The shovel: two arms from the chassis to the bucket on the ground ahead, the rams.
	const bucketZ = - 3.25;
	for ( const s of [ - 1, 1 ] ) {

		parts.path( body, [ [ s * 0.75, 1.15, - 1.9 ], [ s * 0.75, 0.95, - 2.6 ], [ s * 0.75, 0.45, bucketZ + 0.2 ] ], 0.09, 10 );
		parts.rod( mat( 0xc9ccce, { roughness: 0.2, metalness: 0.85 } ), [ s * 0.6, 0.7, - 2.0 ], [ s * 0.6, 0.75, - 2.75 ], 0.05, 8 );

	}

	parts.prism( body, [ [ bucketZ - 0.5, 0.02 ], [ bucketZ + 0.3, 0.02 ], [ bucketZ + 0.3, 0.75 ], [ bucketZ + 0.15, 0.75 ], [ bucketZ + 0.1, 0.25 ], [ bucketZ - 0.45, 0.12 ] ], 1.9 );
	parts.box( frame, [ 1.9, 0.04, 0.12 ], [ 0, 0, bucketZ - 0.48 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.04, 0.7, 0.8 ], [ s * 0.96, 0.03, bucketZ - 0.08 ] );

	return parts.build();

}

// --- facade retention ----------------------------------------------------------------------------

// A three-storey brick facade 12 m long, 11 m high and 350 mm thick, with four windows a floor,
// the building behind it gone. On the street side (-Z) two steel towers 2 m square stand on
// kentledge of stacked precast blocks, braced on every face; at mid-window height on each floor a
// pair of walers runs the facade's length in front, tied through each window to a needle behind,
// with struts from the towers to the walers.
function facadeRetention() {

	const parts = new Parts();
	const brick = mat( 0x9c5a3c, { roughness: 0.95 } );
	const stone = mat( 0xcfc6b4, { roughness: 0.9 } );
	const steel = mat( 0x2f5f8f, { roughness: 0.55, metalness: 0.4 } );
	const ties = mat( 0x8a8f94, { roughness: 0.4, metalness: 0.7 } );

	const L = 12;
	const T = 0.35;
	const zf = 0;
	const floors = [ 0, 3.6, 7.2 ];
	const windows = [ - 4.5, - 1.5, 1.5, 4.5 ];
	const [ ww, wh, sill ] = [ 1.4, 1.8, 0.9 ];

	// The facade: a band below the windows, piers between them and a band above, each floor; a
	// parapet with a stone coping on top; stone sills and lintels.
	for ( const f of floors ) {

		parts.box( brick, [ L, sill, T ], [ 0, f, zf + T / 2 ] );
		parts.box( brick, [ L, 3.6 - sill - wh, T ], [ 0, f + sill + wh, zf + T / 2 ] );
		const edges = [ - L / 2, ...windows.flatMap( x => [ x - ww / 2, x + ww / 2 ] ), L / 2 ];
		for ( let i = 0; i < edges.length; i += 2 ) parts.box( brick, [ edges[ i + 1 ] - edges[ i ], wh, T ], [ ( edges[ i ] + edges[ i + 1 ] ) / 2, f + sill, zf + T / 2 ] );
		for ( const x of windows ) {

			parts.box( stone, [ ww + 0.2, 0.08, T + 0.06 ], [ x, f + sill - 0.08, zf + T / 2 - 0.03 ] );
			parts.box( stone, [ ww + 0.2, 0.2, T + 0.02 ], [ x, f + sill + wh, zf + T / 2 - 0.01 ] );

		}

		parts.box( stone, [ L, 0.12, T + 0.06 ], [ 0, f + 3.45, zf + T / 2 - 0.03 ] );

	}

	parts.box( brick, [ L, 0.6, T ], [ 0, 10.8, zf + T / 2 ] );
	parts.box( stone, [ L + 0.1, 0.12, T + 0.1 ], [ 0, 11.4, zf + T / 2 ] );
	// The torn ends of the side walls behind, a metre of each.
	for ( const s of [ - 1, 1 ] ) parts.box( brick, [ T, 10.5, 1.0 ], [ s * ( L / 2 - T / 2 ), 0, zf + T + 0.5 ] );

	// Walers in front and needles behind at mid-window height, and ties through each window.
	const levels = floors.map( f => f + sill + wh / 2 );
	for ( const y of levels ) {

		for ( const dy of [ - 0.2, 0.2 ] ) parts.box( steel, [ L + 0.6, 0.3, 0.18 ], [ 0, y + dy - 0.15, zf - 0.15 ] );
		for ( const x of windows ) {

			parts.box( steel, [ 0.2, 0.8, 0.2 ], [ x, y - 0.4, zf + T + 0.15 ] );
			for ( const dx of [ - 0.25, 0.25 ] ) parts.rod( ties, [ x + dx, y, zf - 0.3 ], [ x + dx, y, zf + T + 0.3 ], 0.02, 6 );
			parts.box( steel, [ 0.7, 0.2, 0.15 ], [ x, y - 0.1, zf + T + 0.3 ] );

		}

	}

	// Kentledge and the towers on it, 2 m square, 1.2 m in front of the facade.
	const towerZ = zf - 2.3;
	const top = 11.2;
	for ( const tx of [ - 3, 3 ] ) {

		// Three courses of 1.5 × 0.75 × 0.75 m blocks, laid crossways each course.
		for ( let c = 0; c < 3; c ++ ) {

			for ( let i = 0; i < 4; i ++ ) {

				const off = - 1.125 + i * 0.75;
				if ( c % 2 === 0 ) for ( const h of [ - 0.75, 0.75 ] ) parts.box( CONCRETE(), [ 1.48, 0.74, 0.73 ], [ tx + h, c * 0.75, towerZ + off ] );
				else for ( const h of [ - 0.75, 0.75 ] ) parts.box( CONCRETE(), [ 0.73, 0.74, 1.48 ], [ tx + off, c * 0.75, towerZ + h ] );

			}

		}

		const base = 2.25;
		const corners = [ [ - 1, - 1 ], [ 1, - 1 ], [ - 1, 1 ], [ 1, 1 ] ].map( ( [ sx, sz ] ) => [ tx + sx * 0.9, towerZ + sz * 0.9 ] );
		for ( const [ cx, cz ] of corners ) parts.box( steel, [ 0.25, top - base, 0.25 ], [ cx, base, cz ] );
		parts.box( steel, [ 2.2, 0.25, 2.2 ], [ tx, base, towerZ ] );
		// Horizontals every 2.25 m and a diagonal across each face in each lift.
		for ( let y = base + 2.25; y < top + 0.1; y += 2.25 ) {

			for ( const sz of [ - 1, 1 ] ) parts.box( steel, [ 1.8, 0.15, 0.12 ], [ tx, y - 0.15, towerZ + sz * 0.9 ] );
			for ( const sx of [ - 1, 1 ] ) parts.box( steel, [ 0.12, 0.15, 1.8 ], [ tx + sx * 0.9, y - 0.15, towerZ ] );
			const y0 = y - 2.25;
			for ( const sz of [ - 1, 1 ] ) parts.rod( steel, [ tx - 0.9, y0 + 0.2, towerZ + sz * 0.9 ], [ tx + 0.9, y - 0.2, towerZ + sz * 0.9 ], 0.05, 8 );
			for ( const sx of [ - 1, 1 ] ) parts.rod( steel, [ tx + sx * 0.9, y0 + 0.2, towerZ - 0.9 ], [ tx + sx * 0.9, y - 0.2, towerZ + 0.9 ], 0.05, 8 );

		}

		// Struts from the tower's back corners (or, below the tower, the kentledge) to the walers.
		const waler = zf - 0.24;
		for ( const y of levels ) {

			const from = y < base ? towerZ + 1.5 : towerZ + 1.025;
			for ( const sx of [ - 1, 1 ] ) parts.box( steel, [ 0.2, 0.25, waler - from ], [ tx + sx * 0.9, y - 0.12, ( from + waler ) / 2 ] );

		}

	}

	return parts.build();

}

// --- fire department connection -------------------------------------------------------------------

// A freestanding 2-way Siamese inlet 3 ft up on a 4 in riser from a small concrete pad: the brass
// body with two 2½ in inlets angled down to the front, their caps on chains; a red sign on a post
// behind, and two yellow bollards guarding the front corners.
function fireDeptConnection() {

	const parts = new Parts();
	const red = mat( 0xb3261e, { roughness: 0.45, metalness: 0.3 } );
	const brass = mat( 0xc9a24a, { roughness: 0.3, metalness: 0.85 } );

	parts.box( CONCRETE(), [ 1.0, 0.1, 0.9 ], [ 0, 0, 0.1 ] );
	parts.cylinder( red, 0.06, 0.82, [ 0, 0.1, 0.15 ], 18 );
	parts.cylinder( red, 0.1, 0.04, [ 0, 0.1, 0.15 ], 18 );
	// The body: a short horizontal header and the two inlets angled 45° down and forward.
	parts.rod( brass, [ - 0.12, 0.92, 0.15 ], [ 0.12, 0.92, 0.15 ], 0.07, 16 );
	parts.sphere( brass, 0.08, [ 0, 0.92, 0.15 ], [ 16, 10 ] );
	for ( const s of [ - 1, 1 ] ) {

		const a = [ s * 0.12, 0.92, 0.15 ];
		const b = [ s * 0.17, 0.86, - 0.04 ];
		parts.rod( brass, a, b, 0.045, 14 );
		parts.rod( brass, b, [ s * 0.18, 0.84, - 0.09 ], 0.065, 16 );
		parts.rod( mat( 0x8c6c2c, { roughness: 0.35, metalness: 0.85 } ), [ s * 0.18, 0.84, - 0.09 ], [ s * 0.185, 0.835, - 0.11 ], 0.07, 8 );
		parts.path( mat( 0x7a7e82, { roughness: 0.4, metalness: 0.7 } ), [ [ s * 0.24, 0.84, - 0.1 ], [ s * 0.26, 0.72, - 0.05 ], [ s * 0.14, 0.86, 0.05 ] ], 0.005, 4, false );

	}

	// The sign on its post behind, facing the street.
	parts.cylinder( GALVANISED(), 0.025, 1.85, [ 0, 0.1, 0.45 ], 10 );
	parts.box( mat( 0x2b2d2f, { roughness: 0.6 } ), [ 0.62, 0.42, 0.01 ], [ 0, 1.48, 0.43 ] );
	sign( parts, 'fdc sign', [ 512, 340 ], lettering( [ [ 'FIRE DEPT', 72 ], [ 'CONNECTION', 62 ], [ 'STANDPIPE', 52 ] ], { bg: '#b3261e', fg: '#ffffff', border: '#ffffff' } ), [ 0.6, 0.4 ], [ 0, 1.69, 0.42 ] );
	for ( const s of [ - 1, 1 ] ) bollard( parts, s * 0.6, - 0.45 );
	return parts.build();

}

// --- emergency shower and eyewash -----------------------------------------------------------------

// A plumbed combination unit 7.5 ft high: a floor flange and a yellow 1¼ in riser; the shower
// arm forward to a green drench head at 7 ft with a pull rod and triangle handle; the eyewash bowl
// at 3 ft on its arm with the push flag; the green sign on top, and a grated mat underneath.
function emergencyShower() {

	const parts = new Parts();
	const yellow = mat( 0xf2c418, { roughness: 0.45, metalness: 0.2 } );
	const green = mat( 0x1f8a4c, { roughness: 0.45, metalness: 0.15 } );

	parts.box( mat( 0x2a2c2e, { roughness: 0.8 } ), [ 1.0, 0.03, 1.0 ], [ 0, 0, - 0.25 ] );
	for ( let i = - 4; i <= 4; i ++ ) parts.box( mat( 0x45484b, { roughness: 0.7 } ), [ 0.96, 0.005, 0.02 ], [ 0, 0.03, - 0.25 + i * 0.11 ] );
	parts.cylinder( yellow, 0.12, 0.03, [ 0, 0.03, 0.15 ], 18 );
	parts.cylinder( yellow, 0.021, 2.2, [ 0, 0.06, 0.15 ], 12 );
	parts.box( mat( 0x7a7e82, { roughness: 0.4, metalness: 0.7 } ), [ 0.08, 0.12, 0.08 ], [ 0, 0.9, 0.15 ] );
	// The shower: arm, head and the pull rod.
	parts.path( yellow, [ [ 0, 2.25, 0.15 ], [ 0, 2.25, - 0.45 ] ], 0.021, 10 );
	parts.sphere( yellow, 0.03, [ 0, 2.25, 0.15 ], [ 10, 6 ] );
	parts.cylinder( green, 0.06, 0.06, [ 0, 2.12, - 0.45 ], 20, 0.02 );
	parts.cylinder( green, 0.16, 0.06, [ 0, 2.06, - 0.45 ], 24, 0.06 );
	parts.rod( GALVANISED(), [ 0, 2.25, - 0.2 ], [ 0, 1.6, - 0.2 ], 0.006, 6 );
	parts.path( GALVANISED(), [ [ 0, 1.6, - 0.2 ], [ - 0.08, 1.48, - 0.2 ], [ 0.08, 1.48, - 0.2 ], [ 0, 1.6, - 0.2 ] ], 0.008, 6 );
	// The eyewash: arm, bowl, the two nozzles and the push flag.
	parts.rod( yellow, [ 0, 0.95, 0.15 ], [ 0, 0.95, - 0.2 ], 0.018, 10 );
	parts.cylinder( mat( 0xe8e8e4, { roughness: 0.3, metalness: 0.4 } ), 0.04, 0.1, [ 0, 0.88, - 0.3 ], 18, 0.17 );
	for ( const s of [ - 1, 1 ] ) parts.cylinder( green, 0.02, 0.05, [ s * 0.05, 0.98, - 0.3 ], 10 );
	parts.box( green, [ 0.18, 0.12, 0.02 ], [ 0, 0.88, - 0.48 ] );
	// The sign on top, on a short post from the riser's tee.
	parts.rod( yellow, [ 0, 2.25, 0.15 ], [ 0, 2.32, 0.15 ], 0.015, 8 );
	parts.box( mat( 0x2b2d2f, { roughness: 0.6 } ), [ 0.5, 0.19, 0.02 ], [ 0, 2.305, 0.15 ] );
	sign( parts, 'eyewash shower sign', [ 512, 192 ], lettering( [ [ 'EMERGENCY SHOWER', 40 ], [ 'EYE WASH', 44 ] ], { bg: '#1f8a4c', fg: '#ffffff' } ), [ 0.5, 0.19 ], [ 0, 2.4, 0.135 ] );
	sign( parts, 'eyewash shower sign', [ 512, 192 ], lettering( [ [ 'EMERGENCY SHOWER', 40 ], [ 'EYE WASH', 44 ] ], { bg: '#1f8a4c', fg: '#ffffff' } ), [ 0.5, 0.19 ], [ 0, 2.4, 0.165 ], 0 );
	return parts.build();

}

// --- railway platform section ---------------------------------------------------------------------

// A passenger platform 20 m long and 3 m deep, 3 ft high, its track edge at the front (-Z): a
// recessed precast face under a coping that overhangs it, the yellow safety line and a strip of
// tactile paving behind, a ramp down at the right-hand end, a guardrail along the back, two lamp
// posts, a bench and a station name board.
function railPlatform() {

	const parts = new Parts();
	const slab = mat( 0xb5b1a8, { roughness: 0.9 } );
	const coping = mat( 0xd0ccc2, { roughness: 0.8 } );
	const tactile = drawn( 'platform tactile', [ 256, 64 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#e8b81a';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#c89a10';
		for ( let x = 8; x < w; x += 16 ) for ( let y = 8; y < h; y += 16 ) {

			ctx.beginPath();
			ctx.arc( x, y, 5, 0, Math.PI * 2 );
			ctx.fill();

		}

	} );
	const black = mat( 0x24272a, { roughness: 0.5, metalness: 0.4 } );

	const [ L, D, H ] = [ 20, 3, 0.92 ];
	const zf = - D / 2;
	// The body, its face set back under the coping, and the coping slabs with their joints.
	parts.box( slab, [ L, H - 0.15, D - 0.15 ], [ 0, 0, 0.075 ] );
	for ( let i = 0; i < 20; i ++ ) {

		parts.box( coping, [ 0.98, 0.15, 0.6 ], [ - L / 2 + 0.5 + i, H - 0.15, zf + 0.3 ] );

	}

	parts.box( slab, [ L, 0.15, D - 0.6 ], [ 0, H - 0.15, zf + 0.6 + ( D - 0.6 ) / 2 ] );
	parts.box( mat( 0xf0c419, { roughness: 0.5 } ), [ L, 0.004, 0.1 ], [ 0, H, zf + 0.68 ] );
	parts.add( tactile, new PlaneGeometry( L, 0.6 ), _m.makeRotationX( - Math.PI / 2 ).setPosition( 0, H + 0.003, zf + 1.05 ) );
	// The sloped end at the right, the width of the platform.
	const rampLen = 4;
	prismX( parts, slab, [ [ L / 2, 0 ], [ L / 2 + rampLen, 0 ], [ L / 2, H ] ], D - 0.15, zf + 0.15 );
	// The guardrail along the back, and lamp posts and a bench.
	for ( let x = - L / 2 + 0.2; x <= L / 2 + 0.01; x += 2.4 ) parts.box( black, [ 0.05, 1.1, 0.05 ], [ x, H, D / 2 - 0.1 ] );
	for ( const y of [ H + 0.5, H + 1.07 ] ) parts.box( black, [ L - 0.2, 0.04, 0.04 ], [ 0, y, D / 2 - 0.1 ] );
	for ( const x of [ - 6, 6 ] ) {

		parts.cylinder( black, 0.07, 4.2, [ x, H, D / 2 - 0.5 ], 12, 0.05 );
		parts.rod( black, [ x, H + 4.15, D / 2 - 0.5 ], [ x, H + 4.15, D / 2 - 1.1 ], 0.03, 6 );
		parts.box( mat( 0xf6f2dc, { roughness: 0.2, emissive: 0x403a20 } ), [ 0.22, 0.08, 0.55 ], [ x, H + 4.05, D / 2 - 1.15 ] );

	}

	const bx = - 2;
	for ( const dx of [ - 0.75, 0.75 ] ) parts.box( black, [ 0.06, 0.42, 0.45 ], [ bx + dx, H, D / 2 - 0.7 ] );
	for ( let i = 0; i < 4; i ++ ) parts.box( TIMBER(), [ 1.8, 0.04, 0.09 ], [ bx, H + 0.42, D / 2 - 0.88 + i * 0.11 ] );
	for ( let i = 0; i < 3; i ++ ) parts.box( TIMBER(), [ 1.8, 0.09, 0.03 ], [ bx, H + 0.5 + i * 0.12, D / 2 - 0.47 ] );
	for ( const dx of [ - 1.1, 1.1 ] ) parts.box( black, [ 0.08, 2.4, 0.08 ], [ 2 + dx, H, D / 2 - 0.6 ] );
	parts.box( black, [ 2.4, 0.5, 0.06 ], [ 2, H + 2.0, D / 2 - 0.6 ] );
	sign( parts, 'platform name board', [ 512, 96 ], lettering( [ [ 'PLATFORM 1', 64 ] ], { bg: '#1d3a6e', fg: '#ffffff' } ), [ 2.3, 0.42 ], [ 2, H + 2.25, D / 2 - 0.64 ] );
	return parts.build();

}

// --- rail level crossing ------------------------------------------------------------------------

// A 39 ft standard-gauge track panel on ballast running across (along x), with a road 24 ft wide
// crossing it (along z): full-depth rubber panels between the rails and outside them level with
// the rail heads, the asphalt approaches graded up to them, and white stop bars 15 ft back.
function levelCrossing() {

	const parts = new Parts();
	const ballast = mat( 0x7d7a74, { roughness: 1 } );
	const tie = mat( 0x4a3a2c, { roughness: 0.95 } );
	const rail = mat( 0x6d6a66, { roughness: 0.45, metalness: 0.7 } );
	const rubber = mat( 0x26282a, { roughness: 0.85 } );
	const asphalt = mat( 0x3d3e40, { roughness: 0.95 } );

	const L = 39 * FT;
	const road = 24 * FT;
	const head = 0.55;
	const gauge = 1.435;
	// Ballast shoulder, ties and the rails (head, web, foot).
	parts.prism( ballast, [ [ - 2.4, 0 ], [ 2.4, 0 ], [ 1.6, 0.35 ], [ - 1.6, 0.35 ] ], L );
	for ( let x = - L / 2 + 0.25; x < L / 2; x += 0.5 ) parts.box( tie, [ 0.23, 0.18, 2.6 ], [ x, 0.2, 0 ] );
	for ( const s of [ - 1, 1 ] ) {

		const z = s * ( gauge / 2 + 0.035 );
		parts.box( rail, [ L, 0.015, 0.15 ], [ 0, 0.38, z ] );
		parts.box( rail, [ L, 0.11, 0.018 ], [ 0, 0.395, z ] );
		parts.box( rail, [ L, 0.045, 0.074 ], [ 0, head - 0.045, z ] );

	}

	// The crossing panels: gauge panels between the rails and field panels outside, in sections
	// of 8 ft across the road.
	const sections = Math.round( road / ( 8 * FT ) );
	for ( let i = 0; i < sections; i ++ ) {

		const x = - road / 2 + ( i + 0.5 ) * road / sections;
		parts.box( rubber, [ road / sections - 0.02, head - 0.38, gauge - 0.08 ], [ x, 0.38, 0 ] );
		for ( const s of [ - 1, 1 ] ) parts.box( rubber, [ road / sections - 0.02, head - 0.38, 0.9 ], [ x, 0.38, s * ( gauge / 2 + 0.12 + 0.45 ) ] );
		for ( let k = - 4; k <= 4; k ++ ) parts.box( mat( 0x1a1b1c, { roughness: 0.9 } ), [ road / sections - 0.12, 0.004, 0.03 ], [ x, head, k * 0.15 ] );

	}

	// The asphalt approaches each side, graded from the panels down to the road at ground level,
	// with a stop bar on the near lane of each.
	const edge = gauge / 2 + 0.12 + 0.9;
	for ( const s of [ - 1, 1 ] ) {

		const pts = s < 0
			? [ [ - edge, head ], [ - edge - 1.2, head - 0.05 ], [ - edge - 6, 0.08 ], [ - edge - 6, 0 ], [ - edge, 0 ] ]
			: [ [ edge, 0 ], [ edge + 6, 0 ], [ edge + 6, 0.08 ], [ edge + 1.2, head - 0.05 ], [ edge, head ] ];
		parts.prism( asphalt, pts, road );
		// Markings follow the 4.8 m slope from 1.2 m out to the road.
		const slope = Math.atan2( head - 0.13, 4.8 );
		const at = d => 0.08 + ( head - 0.13 ) * ( 6 - d ) / 4.8 + 0.004;
		parts.block( WHITE(), [ road / 2 - 0.3, 0.006, 0.45 ], [ s * road / 4, at( 4.6 ), s * ( edge + 4.6 ) ], [ s * slope, 0, 0 ] );
		parts.block( mat( 0xf0c419, { roughness: 0.5 } ), [ 0.1, 0.006, 4.8 / Math.cos( slope ) ], [ 0, at( 3.6 ), s * ( edge + 3.6 ) ], [ s * slope, 0, 0 ] );

	}

	return parts.build();

}

// --- adjustable props in a stillage -------------------------------------------------------------

// A galvanised stacking stillage 1.9 m long, 1.1 m wide and 1 m high, with corner posts, side
// rails and fork pockets, holding 30 adjustable steel props closed to 1.8 m: painted outer tubes,
// galvanised inner tubes, base and head plates, laid along it six across in five layers.
function propsStillage() {

	const parts = new Parts();
	const outer = mat( 0xd0461b, { roughness: 0.55, metalness: 0.3 } );
	const plate = mat( 0x6d7175, { roughness: 0.6, metalness: 0.5 } );

	const [ L, W, H ] = [ 1.95, 1.1, 1.0 ];
	// The base frame with fork pockets, the corner posts with their stacking cones, side rails.
	for ( const s of [ - 1, 1 ] ) parts.box( GALVANISED(), [ 0.08, 0.1, L ], [ s * ( W / 2 - 0.04 ), 0.05, 0 ] );
	for ( const z of [ - L / 2 + 0.05, - 0.3, 0.3, L / 2 - 0.05 ] ) parts.box( GALVANISED(), [ W, 0.06, 0.08 ], [ 0, 0.09, z ] );
	for ( const z of [ - 0.45, 0.45 ] ) parts.box( GALVANISED(), [ W, 0.1, 0.2 ], [ 0, 0.0, z ] );
	for ( const z of [ - 0.45, 0.45 ] ) parts.box( BLACK(), [ W + 0.004, 0.06, 0.16 ], [ 0, 0.02, z ] );
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) {

		parts.box( GALVANISED(), [ 0.06, H, 0.06 ], [ sx * ( W / 2 - 0.03 ), 0.1, sz * ( L / 2 - 0.03 ) ] );
		parts.cylinder( GALVANISED(), 0.025, 0.06, [ sx * ( W / 2 - 0.03 ), H + 0.1, sz * ( L / 2 - 0.03 ) ], 8, 0.01 );

	}

	for ( const sx of [ - 1, 1 ] ) for ( const y of [ 0.5, H + 0.05 ] ) parts.box( GALVANISED(), [ 0.04, 0.04, L ], [ sx * ( W / 2 - 0.03 ), y, 0 ] );

	// The props, alternating end for end as they're stacked.
	const across = 6;
	const pitch = ( W - 0.16 ) / across;
	for ( let row = 0; row < 5; row ++ ) for ( let i = 0; i < across; i ++ ) {

		const x = - W / 2 + 0.08 + pitch * ( i + 0.5 );
		const y = 0.2 + 0.075 + row * 0.15;
		const d = ( i + row ) % 2 ? 1 : - 1;
		const z0 = - d * 0.9;
		const z1 = d * 0.9;
		const zm = z0 + ( z1 - z0 ) * 0.6;
		parts.rod( outer, [ x, y, z0 ], [ x, y, zm ], 0.03, 10 );
		parts.rod( GALVANISED(), [ x, y, zm ], [ x, y, z1 ], 0.024, 10 );
		parts.box( outer, [ 0.06, 0.05, 0.06 ], [ x, y - 0.025, zm ] );
		parts.box( plate, [ 0.15, 0.15, 0.01 ], [ x, y - 0.075, z0 - d * 0.005 ] );
		parts.box( plate, [ 0.15, 0.15, 0.01 ], [ x, y - 0.075, z1 + d * 0.005 ] );

	}

	return parts.build();

}

// --- H20 beam bundles -----------------------------------------------------------------------------

// Two banded bundles of H20 timber beams 3.9 m long, each 8 beams across and 5 high, the beams
// upright (200 mm deep, 80 mm flanges, a 28 mm web), their ends painted yellow; on three
// dunnage timbers.
function h20Bundles() {

	const parts = new Parts();
	const flange = mat( 0xd9b26f, { roughness: 0.85 } );
	const web = mat( 0xc49a5c, { roughness: 0.9 } );
	const end = mat( 0xe2b119, { roughness: 0.7 } );
	const band = mat( 0x2b2d2f, { roughness: 0.5, metalness: 0.5 } );

	const len = 3.9;
	const dunnage = 0.1;
	for ( const z of [ - 1.6, 0, 1.6 ] ) parts.box( TIMBER(), [ 1.9, dunnage, 0.1 ], [ 0, 0, z ] );
	for ( const bx of [ - 0.4, 0.4 ] ) {

		for ( let row = 0; row < 5; row ++ ) for ( let i = 0; i < 8; i ++ ) {

			const x = bx - 0.32 + 0.04 + i * 0.08;
			const y = dunnage + row * 0.2;
			for ( const fy of [ y, y + 0.16 ] ) parts.box( flange, [ 0.078, 0.04, len - 0.1 ], [ x, fy, 0 ] );
			parts.box( web, [ 0.028, 0.12, len - 0.1 ], [ x, y + 0.04, 0 ] );
			for ( const s of [ - 1, 1 ] ) {

				for ( const fy of [ y, y + 0.16 ] ) parts.box( end, [ 0.078, 0.04, 0.05 ], [ x, fy, s * ( len / 2 - 0.025 ) ] );
				parts.box( end, [ 0.028, 0.12, 0.05 ], [ x, y + 0.04, s * ( len / 2 - 0.025 ) ] );

			}

		}

		// Two steel bands round each bundle.
		for ( const z of [ - 1.0, 1.0 ] ) {

			for ( const y of [ dunnage - 0.002, dunnage + 1.0 ] ) parts.box( band, [ 0.66, 0.004, 0.03 ], [ bx, y, z ] );
			for ( const s of [ - 1, 1 ] ) parts.box( band, [ 0.004, 1.0, 0.03 ], [ bx + s * 0.322, dunnage, z ] );

		}

	}

	return parts.build();

}

// --- confined space blower ------------------------------------------------------------------------

// An open 24 in manhole with its lid laid aside; a yellow axial blower on its tubular stand a
// metre and a half in front of it (-Z), its 8 in duct curving over the frame and down the shaft,
// the cord to a GFCI pigtail; a gas monitor on the frame and four cones round it.
function confinedSpaceBlower() {

	const parts = new Parts();
	const duct = mat( 0xf2c418, { roughness: 0.7 } );
	const wire = mat( 0x2b2d2f, { roughness: 0.5 } );

	// The manhole at the origin, its lid off to the right.
	const mz = 0.6;
	parts.cylinder( CAST(), 0.38, 0.03, [ 0, 0, mz ], 28 );
	parts.cylinder( HOLE(), 0.3, 0.032, [ 0, 0, mz ], 28 );
	parts.cylinder( CAST(), 0.31, 0.04, [ 0.95, 0, mz + 0.2 ], 28 );
	for ( let i = - 2; i <= 2; i ++ ) parts.box( mat( 0x2c2e30, { roughness: 0.8, metalness: 0.4 } ), [ 0.5 - Math.abs( i ) * 0.08, 0.008, 0.025 ], [ 0.95, 0.04, mz + 0.2 + i * 0.1 ] );

	// The blower: a short drum on a tubular cradle, its intake guard facing front.
	const bz = - 0.9;
	const by = 0.42;
	for ( const s of [ - 1, 1 ] ) {

		parts.path( wire, [ [ s * 0.22, 0.02, bz - 0.25 ], [ s * 0.22, by - 0.05, bz - 0.25 ], [ s * 0.22, by - 0.05, bz + 0.25 ], [ s * 0.22, 0.02, bz + 0.25 ] ], 0.014, 6 );
		parts.rod( wire, [ s * 0.22, 0.02, bz - 0.3 ], [ s * 0.22, 0.02, bz + 0.3 ], 0.014, 6 );

	}

	parts.rod( YELLOW(), [ 0, by + 0.1, bz - 0.2 ], [ 0, by + 0.1, bz + 0.2 ], 0.2, 24 );
	parts.rod( mat( 0x3a3d40, { roughness: 0.5, metalness: 0.5 } ), [ 0, by + 0.1, bz - 0.22 ], [ 0, by + 0.1, bz - 0.2 ], 0.19, 24 );
	for ( let k = - 3; k <= 3; k ++ ) parts.box( wire, [ 0.36 - Math.abs( k ) * 0.03, 0.006, 0.006 ], [ 0, by + 0.1 + k * 0.05 - 0.003, bz - 0.225 ] );
	parts.rod( YELLOW(), [ 0, by + 0.1, bz + 0.2 ], [ 0, by + 0.1, bz + 0.28 ], [ 0.2, 0.11 ], 20 );
	parts.box( BLACK(), [ 0.12, 0.08, 0.1 ], [ 0.17, by + 0.24, bz ] );
	parts.box( wire, [ 0.24, 0.02, 0.04 ], [ 0, by + 0.31, bz ] );
	// The duct: rings of a corrugated 8 in hose curving up over the frame and down the hole.
	const pts = [ [ 0, by + 0.1, bz + 0.28 ], [ 0, by + 0.15, bz + 0.6 ], [ 0, 0.55, mz - 0.35 ], [ 0, 0.5, mz - 0.1 ], [ 0, 0.3, mz ], [ 0, - 0.05, mz ] ];
	parts.path( duct, pts, 0.1, 14 );
	for ( let i = 0; i < pts.length - 1; i ++ ) {

		const [ a, b ] = [ pts[ i ], pts[ i + 1 ] ];
		const n = Math.max( 1, Math.round( Math.hypot( b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ) / 0.07 ) );
		for ( let k = 0; k < n; k ++ ) {

			const t0 = k / n;
			const t1 = ( k + 0.35 ) / n;
			const p0 = a.map( ( v, j ) => v + ( b[ j ] - v ) * t0 );
			const p1 = a.map( ( v, j ) => v + ( b[ j ] - v ) * t1 );
			parts.rod( mat( 0xd8ad12, { roughness: 0.7 } ), p0, p1, 0.106, 14 );

		}

	}

	// The cord to its GFCI pigtail, the gas monitor on the frame.
	parts.path( wire, [ [ 0.17, by + 0.2, bz + 0.05 ], [ 0.4, 0.02, bz + 0.2 ], [ 0.9, 0.02, bz - 0.6 ] ], 0.008, 6, false );
	parts.box( mat( 0xd8d9d6, { roughness: 0.5 } ), [ 0.12, 0.08, 0.06 ], [ 0.9, 0.0, bz - 0.65 ] );
	parts.box( mat( 0xf0a020, { roughness: 0.5 } ), [ 0.07, 0.11, 0.035 ], [ - 0.32, 0.03, mz - 0.18 ] );
	for ( const [ x, z ] of [ [ - 1.1, bz - 0.6 ], [ 1.1, bz - 0.6 ], [ - 1.1, mz + 0.9 ], [ 1.1, mz + 0.9 ] ] ) cone( parts, x, z );
	return parts.build();

}
