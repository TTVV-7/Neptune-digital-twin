import { ExtrudeGeometry, Matrix4, PlaneGeometry, Shape, Vector2 } from 'three';
import { BLACK, drawn, GALVANISED, GLASS, mat, Parts, RUBBER, STEEL } from './parts.js';

// Baked: these items are served from public/library as .glb files baked from this code and touched
// up in Blender (npm run touchup -- <id>; the library.json entry's `baked` field points back here).
// After changing one of them here, run that again so the library copy matches.
//
// More pieces the library was missing, built in code at real North American sizes (no brands): a
// telescopic belt conveyor truck with its conveyor run out over the cab and a skip loader truck
// carrying a chain-lift skip; a static pile load test under a kentledge of concrete blocks;
// plywood and 2×6 lumber as delivered, in banded units on dunnage; a precast anti-ram planter; a
// survey drone on its landing pad with a ground control target; shared e-scooters in a painted
// parking bay; and a temporary bus stop on a modular boarding platform. Like the other built-in
// pieces each stands on y = 0 with its front facing -Z (+X is its right).

const _m = new Matrix4();
const _r = new Matrix4();

export const CONVEYOR_LOADTEST_STREET_ITEMS = [
	{ id: 'telebelt-conveyor-truck', name: 'Telescopic belt conveyor truck, conveyor run out (28 m, 3-axle, outriggers set)', category: 'Concrete & batching',
		keywords: 'telebelt telescopic conveyor truck belt conveyor placer stone slinger aggregate placing concrete placing conveyor truck mounted conveyor backfill drain rock pea gravel hopper outriggers',
		build: telebeltTruck },
	{ id: 'skip-loader-truck', name: 'Skip loader truck with telescopic arms, carrying an 8 yd³ skip (4×2, 22 ft)', category: 'Waste',
		keywords: 'skip loader skip lorry skip truck chain lift truck dumpster truck lugger truck builders skip carrier arms waste removal chains',
		build: skipLoaderTruck },
	{ id: 'pile-load-test-kentledge', name: 'Static pile load test, kentledge reaction (~280 t of blocks on beams, 8 × 6 m, jack and reference beams)', category: 'Shoring',
		keywords: 'pile load test static load test kentledge maintained load test reaction beam test pile hydraulic jack load cell dial gauges concrete blocks cribbing compression test foundations',
		build: pileLoadTest },
	{ id: 'plywood-units-4x8', name: 'Plywood sheets, 2 banded units stacked on skids (4 × 8 ft, 2 × 45 sheets, ¾ in)', category: 'Materials',
		keywords: 'plywood sheets plywood bundle plywood unit osb sheathing panels formwork ply forming plywood banded stack 4x8 sheets laydown delivery',
		build: plywoodUnits },
	{ id: 'lumber-units-2x6', name: '2×6 lumber, 2 wrapped units on dunnage (16 ft, 2 × 208 pieces)', category: 'Materials',
		keywords: 'lumber unit lumber package 2x6 dimensional lumber framing lumber studs timber bundle wrapped banded lumber pack laydown delivery wood',
		build: lumberUnits },
	{ id: 'planter-precast-antiram', name: 'Precast concrete planter, anti-ram (8 × 4 ft, 32 in high, ~2.5 t, shrubs)', category: 'Barriers & fencing',
		keywords: 'planter precast planter concrete planter anti ram hostile vehicle mitigation hvm security planter street planter traffic calming barrier streetscape shrubs',
		build: precastPlanter },
	{ id: 'survey-drone-pad', name: 'Survey drone on landing pad, with ground control target and case (quadcopter, 0.9 m)', category: 'Site services',
		keywords: 'drone uav quadcopter survey drone aerial survey photogrammetry mapping landing pad helipad ground control point gcp target progress photos inspection',
		build: surveyDrone },
	{ id: 'e-scooter-parking-bay', name: 'Shared e-scooters in a painted parking bay (4 scooters, 3 × 1.5 m)', category: 'Landscaping & site context',
		keywords: 'e scooter electric scooter shared scooters scooter parking micromobility kick scooter dockless parking bay sidewalk street context',
		build: scooterBay },
	{ id: 'temporary-bus-stop-platform', name: 'Temporary bus stop, modular boarding platform with pole sign and bench (6 × 2 m, 7 in high)', category: 'Traffic control',
		keywords: 'temporary bus stop bus stop relocation boarding platform modular platform transit stop bus flag pole sign accessible ramp tactile edge road works traffic management',
		build: tempBusStop },
];

const CONCRETE = () => mat( 0xa8a49c, { roughness: 0.95 } );
const TIMBER = () => mat( 0x6b5238, { roughness: 0.95 } );
const YELLOW = () => mat( 0xf0bc12, { roughness: 0.55, metalness: 0.2 } );
const WHITE = () => mat( 0xf2f2ee, { roughness: 0.3 } );
const BAND = () => mat( 0x2b2d2f, { roughness: 0.5, metalness: 0.5 } );

// A sign of [ w, h ] m drawn by draw( ctx, w, h ) on a [ pw, ph ] px canvas, facing -Z with its
// middle at [ x, y, z ] (or turned by `turn` radians about y).
function sign( parts, key, px, draw, [ w, h ], [ x, y, z ], turn = Math.PI ) {

	parts.add( drawn( key, px, draw ), new PlaneGeometry( w, h ), _m.makeRotationY( turn ).setPosition( x, y, z ) );

}

// A drawn picture of [ w, d ] m lying flat on the ground (or on a surface at height y), its top
// edge away from the front, so it reads from the front.
function flat( parts, key, px, draw, [ w, d ], [ x, y, z ] ) {

	_m.makeRotationY( Math.PI ).multiply( _r.makeRotationX( - Math.PI / 2 ) ).setPosition( x, y, z );
	parts.add( drawn( key, px, draw ), new PlaneGeometry( w, d ), _m );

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

// A profile of points [ x, y ] extruded `depth` along z from z0, for ramps that run along x.
function prismX( parts, material, points, depth, z0 ) {

	const shape = new Shape( points.map( ( [ x, y ] ) => new Vector2( x, y ) ) );
	const geometry = new ExtrudeGeometry( shape, { depth, bevelEnabled: false, curveSegments: 2 } );
	geometry.translate( 0, 0, z0 );
	parts.add( material, geometry );

}

// A truck cab facing -Z with its front at z0: a conventional hood (`hood` m long) or, with hood 0,
// a flat-fronted cab-over, `length` m long overall and `width` wide, in `paint`.
function cab( parts, paint, z0, { hood = 0, length = 2.2, width = 2.4, height = 3.0 } = {} ) {

	const frame = mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );
	const front = z0 + hood;
	if ( hood > 0 ) {

		parts.prism( paint, [ [ z0, 0.6 ], [ z0, 1.5 ], [ z0 + 0.15, 1.75 ], [ front, 1.85 ], [ front, 0.6 ] ], width * 0.72 );
		parts.box( mat( 0x3a3d40, { roughness: 0.6, metalness: 0.4 } ), [ width * 0.6, 0.6, 0.03 ], [ 0, 0.85, z0 - 0.01 ] );
		for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.35, 0.08, hood + 0.2 ], [ s * ( width / 2 - 0.15 ), 1.1, z0 + hood / 2 + 0.25 ] );

	}

	const back = z0 + length;
	parts.prism( paint, [ [ front, 0.6 ], [ front, 1.85 ], [ front + 0.15, 2.85 ], [ front + 0.3, height ], [ back, height ], [ back, 0.6 ] ], width );
	parts.block( GLASS(), [ width - 0.25, 0.9, 0.02 ], [ 0, 2.35, front + 0.06 ], [ Math.atan2( 0.15, 1.0 ), 0, 0 ] );
	parts.box( frame, [ width + 0.05, 0.35, 0.25 ], [ 0, 0.4, z0 - 0.05 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( mat( 0xfaf6e0, { roughness: 0.2, emissive: 0x302a10 } ), [ 0.25, 0.14, 0.03 ], [ s * ( ( hood ? width * 0.36 : width / 2 ) - 0.2 ), hood ? 1.3 : 0.9, z0 - 0.02 ] );
		parts.box( GLASS(), [ 0.02, 0.65, Math.min( 0.9, length - 0.6 ) ], [ s * ( width / 2 + 0.005 ), 2.05, front + 0.3 + Math.min( 0.9, length - 0.6 ) / 2 ] );
		parts.box( frame, [ 0.05, 0.4, 0.18 ], [ s * ( width / 2 + 0.22 ), 1.95, front + 0.25 ] );
		parts.rod( frame, [ s * width / 2, 2.25, front + 0.4 ], [ s * ( width / 2 + 0.22 ), 2.2, front + 0.3 ], 0.015, 6 );
		// A step under the door.
		parts.box( frame, [ 0.25, 0.04, 0.5 ], [ s * ( width / 2 - 0.05 ), 0.55, front + 0.6 ] );

	}

	parts.box( mat( 0xf0a020, { roughness: 0.3, emissive: 0x402800 } ), [ 1.0, 0.1, 0.18 ], [ 0, height, front + 0.6 ] );

}

// --- telescopic belt conveyor truck ---------------------------------------------------------------

// A 3-axle truck 36 ft long with a conventional cab at the front (-Z), its three-section
// telescopic conveyor run out 28 m over the cab at 14° from a turret behind the cab, fed by a
// belt from the hopper at the back. Swing-out outriggers on pads at both ends. The box is the
// conveyor's reach, so place it from the truck at the back.
function telebeltTruck() {

	const parts = new Parts();
	const paint = mat( 0xe9e7e0, { roughness: 0.45, metalness: 0.15 } );
	const boom = mat( 0xf0bc12, { roughness: 0.5, metalness: 0.3 } );
	const frame = mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );
	const belt = mat( 0x151617, { roughness: 0.9 } );
	const ram = mat( 0xc9ccce, { roughness: 0.2, metalness: 0.85 } );
	const pad = mat( 0x1f3f7a, { roughness: 0.7 } );

	// The truck runs from z = 0 (front bumper) to z = 11 at the back.
	const L = 11;
	const W = 2.5;
	const r = 0.53;
	const deck = 1.35;
	for ( const z of [ 1.35, 8.4, 9.8 ] ) {

		for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * ( W / 2 - 0.2 ), z, r, 0.3, s, z > 5 );
		parts.rod( frame, [ - W / 2 + 0.3, r, z ], [ W / 2 - 0.3, r, z ], 0.07, 10 );

	}

	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.16, 0.3, L - 0.6 ], [ s * 0.5, 0.75, L / 2 + 0.1 ] );
	cab( parts, paint, 0.05, { hood: 1.7, length: 3.6, width: 2.45, height: 3.05 } );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.35, 0.5, 1.2 ], [ s * ( W / 2 - 0.2 ), 0.5, 2.4 ] );

	// The subframe, the turret behind the cab, the hopper and the feed belt up to the turret.
	parts.box( boom, [ W - 0.1, 0.3, L - 3.9 ], [ 0, deck - 0.3, 3.9 + ( L - 3.9 ) / 2 ] );
	const turretZ = 4.6;
	parts.box( boom, [ 1.7, 0.6, 1.7 ], [ 0, deck, turretZ ] );
	parts.cylinder( frame, 0.8, 0.15, [ 0, deck + 0.6, turretZ ], 28 );
	parts.cylinder( boom, 0.75, 0.9, [ 0, deck + 0.75, turretZ ], 28 );
	parts.box( boom, [ 1.2, 1.2, 0.6 ], [ 0, deck + 1.65, turretZ + 0.2 ] );
	parts.box( boom, [ 2.0, 0.9, 1.6 ], [ 0, deck, L - 1.1 ] );
	parts.cylinder( boom, 0.5, 0.9, [ 0, deck + 0.9, L - 1.1 ], 4, 1.05 );
	parts.box( frame, [ 1.3, 0.04, 1.3 ], [ 0, deck + 1.82, L - 1.1 ] );
	beamYZ( parts, boom, [ 0.7, 0.35 ], 0, [ deck + 1.0, L - 1.1 ], [ deck + 2.6, turretZ + 0.6 ] );
	beamYZ( parts, belt, [ 0.6, 0.04 ], 0, [ deck + 1.19, L - 1.1 ], [ deck + 2.79, turretZ + 0.6 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( mat( 0x9a9e9f, { roughness: 0.5, metalness: 0.5 } ), [ 0.45, 0.6, 2.2 ], [ s * ( W / 2 - 0.25 ), deck - 0.6, 6.6 ] );
		parts.box( mat( 0xb0201a, { roughness: 0.3, emissive: 0x300808 } ), [ 0.25, 0.12, 0.03 ], [ s * ( W / 2 - 0.2 ), 0.75, L + 0.02 ] );

	}

	parts.box( frame, [ W, 0.15, 0.2 ], [ 0, 0.55, L ] );

	// Outriggers: swung out ahead of the turret and at the back, each a box beam to a jack and a pad.
	const legs = [ [ - 1, turretZ - 0.6, - 3.4, 3.4 ], [ 1, turretZ - 0.6, 3.4, 3.4 ], [ - 1, L - 0.6, - 3.4, L + 0.2 ], [ 1, L - 0.6, 3.4, L + 0.2 ] ];
	for ( const [ s, z0, x1, z1 ] of legs ) {

		const x0 = s * 0.6;
		const y = deck - 0.2;
		const length = Math.hypot( x1 - x0, z1 - z0 );
		const yaw = Math.atan2( x1 - x0, z1 - z0 );
		parts.block( boom, [ 0.22, 0.3, length ], [ ( x0 + x1 ) / 2, y, ( z0 + z1 ) / 2 ], [ 0, yaw, 0 ] );
		parts.box( boom, [ 0.2, y - 0.12, 0.2 ], [ x1, 0.12, z1 ] );
		parts.box( pad, [ 0.6, 0.1, 0.6 ], [ x1, 0, z1 ] );

	}

	// The conveyor: three lattice sections telescoped out over the cab, belt on top, from a pivot on
	// the turret at 14°.
	const e = 14 * Math.PI / 180;
	const base = [ 0, deck + 2.3, turretZ + 0.3 ];
	const at = ( s, dx = 0, dy = 0 ) => [ base[ 0 ] + dx, base[ 1 ] + Math.sin( e ) * s + Math.cos( e ) * dy, base[ 2 ] - Math.cos( e ) * s + Math.sin( e ) * dy ];
	const sections = [ [ 0, 11, 0.45, 0.8 ], [ 10, 10, 0.38, 0.62 ], [ 19, 9, 0.31, 0.48 ] ];
	for ( const [ s0, len, hw, h ] of sections ) {

		const s1 = s0 + len;
		for ( const dx of [ - hw, hw ] ) for ( const dy of [ - h / 2, h / 2 ] ) parts.rod( boom, at( s0, dx, dy ), at( s1, dx, dy ), 0.045, 6 );
		for ( let s = s0; s <= s1 + 1e-6; s += 1 ) {

			for ( const dx of [ - hw, hw ] ) parts.rod( boom, at( s, dx, - h / 2 ), at( s, dx, h / 2 ), 0.03, 6 );
			parts.rod( boom, at( s, - hw, - h / 2 ), at( s, hw, - h / 2 ), 0.03, 6 );
			if ( s + 1 <= s1 + 1e-6 ) for ( const dx of [ - hw, hw ] ) parts.rod( boom, at( s, dx, - h / 2 ), at( s + 1, dx, h / 2 ), 0.022, 6 );

		}

		const mid = at( s0 + len / 2, 0, h / 2 + 0.03 );
		parts.block( belt, [ hw * 2 - 0.1, 0.04, len ], mid, [ e, 0, 0 ] );

	}

	// The discharge hood and its deflector at the tip, and the luff ram from the turret.
	const tip = 28;
	parts.block( boom, [ 0.6, 0.5, 0.5 ], at( tip + 0.1, 0, - 0.1 ), [ e, 0, 0 ] );
	parts.rod( RUBBER(), at( tip + 0.2, 0, - 0.35 ), [ 0, at( tip + 0.2, 0, - 0.35 )[ 1 ] - 1.2, at( tip + 0.2 )[ 2 ] ], 0.18, 12 );
	parts.rod( ram, [ 0, deck + 1.5, turretZ - 0.4 ], at( 4.5, 0, - 0.4 ), 0.12, 12 );
	parts.rod( frame, [ - 0.6, base[ 1 ], base[ 2 ] ], [ 0.6, base[ 1 ], base[ 2 ] ], 0.12, 12 );

	return parts.build();

}

// A beam of section [ w, h ] (w across, h up) from a to b in the y-z plane at x, as a turned box.
function beamYZ( parts, material, [ w, h ], x, [ ya, za ], [ yb, zb ] ) {

	const length = Math.hypot( yb - ya, zb - za );
	const angle = Math.atan2( yb - ya, za - zb );
	parts.block( material, [ w, h, length ], [ x, ( ya + yb ) / 2, ( za + zb ) / 2 ], [ angle, 0, 0 ] );

}

// --- skip loader truck ----------------------------------------------------------------------------

// An 8 yd³ (6 m³) builder's skip: sloped ends, 12 ft at the top, on the bed at [ 0, y, z ].
function skip( parts, paint, y, z ) {

	const [ top, bottom, h, w ] = [ 3.65, 2.6, 1.2, 1.7 ];
	const outline = [ [ z - bottom / 2, y ], [ z + bottom / 2, y ], [ z + top / 2, y + h ], [ z - top / 2, y + h ] ];
	parts.prism( paint, outline, w );
	// Top rim, the chain lugs at each end and the stiffening ribs.
	for ( const s of [ - 1, 1 ] ) parts.box( paint, [ 0.06, 0.08, top ], [ s * ( w / 2 + 0.03 ), y + h - 0.08, z ] );
	for ( const s of [ - 1, 1 ] ) for ( const dz of [ - 1.05, 1.05 ] ) parts.rod( STEEL(), [ s * ( w / 2 ), y + 0.55, z + dz ], [ s * ( w / 2 + 0.12 ), y + 0.55, z + dz ], 0.05, 10 );
	for ( const s of [ - 1, 1 ] ) for ( const dz of [ - 0.5, 0, 0.5 ] ) parts.box( paint, [ 0.04, h - 0.1, 0.08 ], [ s * ( w / 2 + 0.02 ), y, z + dz ] );
	parts.box( mat( 0x3a2e22, { roughness: 1 } ), [ w - 0.12, 0.02, top - 0.2 ], [ 0, y + h - 0.35, z ] );

}

// A 4×2 cab-over truck 22 ft long carrying a chain-lift skip between its two telescopic arms,
// raised forward over the skip with the chains on its lugs, and a stabiliser leg each side at the
// back.
function skipLoaderTruck() {

	const parts = new Parts();
	const paint = mat( 0xe9e7e0, { roughness: 0.45, metalness: 0.15 } );
	const arms = mat( 0x2f6a3a, { roughness: 0.55, metalness: 0.3 } );
	const skipPaint = mat( 0xe06a14, { roughness: 0.7, metalness: 0.2 } );
	const frame = mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );
	const ram = mat( 0xc9ccce, { roughness: 0.2, metalness: 0.85 } );
	const chain = mat( 0x3a3c3e, { roughness: 0.5, metalness: 0.7 } );

	const L = 6.7;
	const W = 2.45;
	const r = 0.5;
	for ( const z of [ 1.2, 5.2 ] ) {

		for ( const s of [ - 1, 1 ] ) roadWheel( parts, s * ( W / 2 - 0.2 ), z, r, 0.28, s, z > 3 );
		parts.rod( frame, [ - W / 2 + 0.3, r, z ], [ W / 2 - 0.3, r, z ], 0.07, 10 );

	}

	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.16, 0.3, L - 0.4 ], [ s * 0.45, 0.7, L / 2 + 0.1 ] );
	cab( parts, paint, 0.05, { length: 2.1, width: 2.35, height: 2.85 } );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.3, 0.45, 0.8 ], [ s * ( W / 2 - 0.2 ), 0.5, 2.8 ] );
	// The bed the skip sits on, its rear crossmember and the arms' pivot bosses.
	for ( const s of [ - 1, 1 ] ) parts.box( arms, [ 0.2, 0.2, 4.2 ], [ s * 0.55, 1.0, 4.4 ] );
	parts.box( arms, [ W - 0.1, 0.35, 0.3 ], [ 0, 0.85, L - 0.15 ] );
	skip( parts, skipPaint, 1.2, 4.3 );

	// The arms: from pivots at the back corners, raised 58° forward over the skip, the outer
	// section telescoped out; a cross tube between their tips and a ram to each.
	const a = 58 * Math.PI / 180;
	const pivotY = 1.25;
	const pivotZ = L - 0.25;
	const len = 3.3;
	for ( const s of [ - 1, 1 ] ) {

		const x = s * 1.12;
		const tip = [ x, pivotY + Math.sin( a ) * len, pivotZ - Math.cos( a ) * len ];
		const mid = [ x, pivotY + Math.sin( a ) * len * 0.55, pivotZ - Math.cos( a ) * len * 0.55 ];
		beamYZ( parts, arms, [ 0.2, 0.26 ], x, [ pivotY, pivotZ ], [ mid[ 1 ], mid[ 2 ] ] );
		beamYZ( parts, arms, [ 0.15, 0.2 ], x, [ mid[ 1 ], mid[ 2 ] ], [ tip[ 1 ], tip[ 2 ] ] );
		parts.rod( frame, [ x - s * 0.15, pivotY, pivotZ ], [ x + s * 0.12, pivotY, pivotZ ], 0.16, 14 );
		parts.rod( ram, [ x, 0.95, 4.2 ], [ x, pivotY + Math.sin( a ) * 1.6, pivotZ - Math.cos( a ) * 1.6 ], 0.08, 10 );
		parts.rod( frame, [ x, 0.95, 4.2 ], [ x, 1.1 + ( pivotY + Math.sin( a ) * 1.6 - 1.1 ) * 0.45, 4.2 + ( pivotZ - Math.cos( a ) * 1.6 - 4.2 ) * 0.45 ], 0.11, 10 );
		// Two chains from the tip to the skip's lugs, front and back.
		for ( const dz of [ - 1.05, 1.05 ] ) parts.rod( chain, [ x - s * 0.02, tip[ 1 ] - 0.1, tip[ 2 ] ], [ s * 0.97, 1.2 + 0.55, 4.3 + dz ], 0.018, 6 );
		// The stabiliser leg at the back, down on its foot.
		parts.box( arms, [ 0.18, 1.1, 0.18 ], [ s * ( W / 2 - 0.05 ), 0.06, L - 0.1 ] );
		parts.box( frame, [ 0.35, 0.06, 0.35 ], [ s * ( W / 2 - 0.05 ), 0, L - 0.1 ] );

	}

	const tipY = pivotY + Math.sin( a ) * len;
	const tipZ = pivotZ - Math.cos( a ) * len;
	parts.rod( arms, [ - 1.12, tipY, tipZ ], [ 1.12, tipY, tipZ ], 0.09, 12 );
	for ( const s of [ - 1, 1 ] ) parts.box( mat( 0xb0201a, { roughness: 0.3, emissive: 0x300808 } ), [ 0.22, 0.12, 0.03 ], [ s * ( W / 2 - 0.35 ), 0.85, L + 0.01 ] );
	// The exhaust stack behind the cab and the fuel tank.
	parts.cylinder( STEEL(), 0.06, 1.6, [ W / 2 - 0.25, 1.3, 2.3 ], 10 );
	parts.rod( mat( 0xb9bcbf, { roughness: 0.3, metalness: 0.8 } ), [ - W / 2 + 0.1, 0.75, 3.0 ], [ - W / 2 + 0.1, 0.75, 3.9 ], 0.25, 16 );

	return parts.build();

}

// --- static pile load test --------------------------------------------------------------------

// A maintained load test on a 24 in pile: a hydraulic jack and load cell on the pile head under a
// plate girder, five cross beams over it resting on timber cribs either side, and 72 concrete
// kentledge blocks (2 × 1 × 0.8 m, ~3.8 t each) stacked three high on the beams. Reference beams
// on stakes either side of the pile carry the dial gauges, and the pump stands to the front.
function pileLoadTest() {

	const parts = new Parts();
	const steel = mat( 0x3f5a73, { roughness: 0.6, metalness: 0.4 } );
	const block = mat( 0xb3afa6, { roughness: 0.95 } );
	const jack = mat( 0xc23a1f, { roughness: 0.4, metalness: 0.4 } );
	const ram = mat( 0xc9ccce, { roughness: 0.2, metalness: 0.85 } );

	// The pile head and the jack stack on it.
	parts.cylinder( CONCRETE(), 0.31, 0.3, [ 0, 0, 0 ], 24 );
	parts.box( STEEL(), [ 0.7, 0.05, 0.7 ], [ 0, 0.3, 0 ] );
	parts.cylinder( jack, 0.26, 0.45, [ 0, 0.35, 0 ], 24 );
	parts.cylinder( ram, 0.2, 0.1, [ 0, 0.8, 0 ], 24 );
	parts.cylinder( mat( 0x2f6a3a, { roughness: 0.5, metalness: 0.4 } ), 0.18, 0.16, [ 0, 0.9, 0 ], 20 );
	parts.box( STEEL(), [ 0.55, 0.06, 0.55 ], [ 0, 1.06, 0 ] );

	// The main girder along z over the jack, and the cribs either side.
	const girderY = 1.12;
	const girderH = 0.9;
	parts.box( steel, [ 0.5, 0.04, 6.2 ], [ 0, girderY, 0 ] );
	parts.box( steel, [ 0.5, 0.04, 6.2 ], [ 0, girderY + girderH - 0.04, 0 ] );
	parts.box( steel, [ 0.03, girderH - 0.08, 6.2 ], [ 0, girderY + 0.04, 0 ] );
	for ( let z = - 3; z <= 3; z += 0.75 ) for ( const s of [ - 1, 1 ] ) parts.box( steel, [ 0.2, girderH - 0.08, 0.02 ], [ s * 0.12, girderY + 0.04, z ] );
	const top = girderY + girderH;
	for ( const x of [ - 3.4, 3.4 ] ) for ( let i = 0; i * 0.2 < top - 0.01; i ++ ) {

		const y = i * 0.2;
		const along = i % 2 === 0;
		for ( const d of [ - 0.4, 0, 0.4 ] ) parts.box( TIMBER(), along ? [ 0.18, 0.2, 6.0 ] : [ 1.1, 0.2, 0.18 ], along ? [ x + d, y, 0 ] : [ x, y, d * 6.5 ] );

	}

	// Cross beams along x over the girder and cribs, and the blocks on them.
	const beamH = 0.6;
	for ( const z of [ - 2.4, - 1.2, 0, 1.2, 2.4 ] ) {

		parts.box( steel, [ 8.0, 0.03, 0.3 ], [ 0, top, z ] );
		parts.box( steel, [ 8.0, 0.03, 0.3 ], [ 0, top + beamH - 0.03, z ] );
		parts.box( steel, [ 8.0, beamH - 0.06, 0.02 ], [ 0, top + 0.03, z ] );

	}

	const base = top + beamH;
	for ( let layer = 0; layer < 3; layer ++ ) for ( let i = 0; i < 4; i ++ ) for ( let j = 0; j < 6; j ++ ) {

		parts.box( block, [ 1.97, 0.78, 0.97 ], [ - 3 + i * 2, base + layer * 0.8, - 2.5 + j * 1.0 ] );
		parts.box( STEEL(), [ 0.12, 0.03, 0.12 ], [ - 3 + i * 2, base + layer * 0.8 + 0.78, - 2.5 + j * 1.0 ] );

	}

	// Reference beams on stakes either side of the pile, with a dial gauge on each to the pile head.
	for ( const s of [ - 1, 1 ] ) {

		const z = s * 0.55;
		for ( const x of [ - 2.6, 2.6 ] ) parts.box( TIMBER(), [ 0.06, 0.6, 0.06 ], [ x, 0, z ] );
		parts.box( GALVANISED(), [ 5.4, 0.08, 0.06 ], [ 0, 0.52, z ] );
		parts.rod( GALVANISED(), [ 0.15 * s, 0.56, z ], [ 0.15 * s, 0.56, s * 0.3 ], 0.012, 6 );
		parts.rod( WHITE(), [ 0.15 * s, 0.6, s * 0.3 ], [ 0.15 * s, 0.64, s * 0.3 ], 0.05, 14 );

	}

	// The hydraulic pump and its hose, to the front.
	parts.box( jack, [ 0.5, 0.45, 0.35 ], [ 1.4, 0, - 3.6 ] );
	parts.box( BLACK(), [ 0.2, 0.15, 0.04 ], [ 1.4, 0.3, - 3.79 ] );
	parts.path( RUBBER(), [ [ 1.2, 0.2, - 3.42 ], [ 0.9, 0.04, - 2.0 ], [ 0.4, 0.04, - 0.6 ], [ 0.2, 0.5, - 0.15 ] ], 0.02, 6 );

	return parts.build();

}

// --- plywood and lumber -----------------------------------------------------------------------

// Plywood as delivered: two units of 45 sheets of ¾ in (23/32) ply, 4 × 8 ft, one on the other,
// each banded twice on three 4×4 skids. The edges show the sheets.
function plywoodUnits() {

	const parts = new Parts();
	const face = mat( 0xd2b07a, { roughness: 0.85 } );
	const [ w, h, l ] = [ 1.22, 0.82, 2.44 ];
	const edges = ( key, sheets ) => drawn( key, [ 64, 512 ], ( ctx, cw, ch ) => {

		ctx.fillStyle = '#cfae78';
		ctx.fillRect( 0, 0, cw, ch );
		for ( let i = 0; i < sheets; i ++ ) {

			const y = ch * i / sheets;
			ctx.fillStyle = '#8a6a3e';
			ctx.fillRect( 0, y, cw, 1.5 );
			ctx.fillStyle = '#b8955e';
			ctx.fillRect( 0, y + ch / sheets * 0.45, cw, 1 );

		}

	} );
	const ply = edges( 'plywood edge', 45 );
	const skid = 0.09;
	for ( const level of [ 0, 1 ] ) {

		const y0 = level * ( skid + h );
		for ( const z of [ - 0.95, 0, 0.95 ] ) parts.box( TIMBER(), [ w, skid, 0.09 ], [ 0, y0, z ] );
		const y = y0 + skid;
		parts.box( face, [ w, h, l ], [ 0, y, 0 ] );
		// The sheet edges on all four sides (a strip of the drawing, stretched along each face).
		for ( const [ turn, x, z, width ] of [ [ Math.PI, 0, - l / 2 - 0.002, w ], [ 0, 0, l / 2 + 0.002, w ], [ Math.PI / 2, w / 2 + 0.002, 0, l ], [ - Math.PI / 2, - w / 2 - 0.002, 0, l ] ] ) {

			parts.add( ply, new PlaneGeometry( width, h ), _m.makeRotationY( turn ).setPosition( x, y + h / 2, z ) );

		}

		for ( const z of [ - 0.75, 0.75 ] ) {

			parts.box( BAND(), [ w + 0.01, 0.004, 0.03 ], [ 0, y + h, z ] );
			for ( const s of [ - 1, 1 ] ) parts.box( BAND(), [ 0.004, h, 0.03 ], [ s * ( w / 2 + 0.004 ), y, z ] );

		}

	}

	return parts.build();

}

// Two units of 2×6 × 16 ft framing lumber, 8 pieces across and 26 high (208 a unit), poly-wrapped
// over the top and sides with the ends showing, banded three times, on 4×4 dunnage.
function lumberUnits() {

	const parts = new Parts();
	const wood = mat( 0xd9bf8c, { roughness: 0.85 } );
	const wrap = mat( 0xe9e7e0, { roughness: 0.5 } );
	const ends = drawn( 'lumber ends 2x6', [ 256, 226 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#7a5f3a';
		ctx.fillRect( 0, 0, w, h );
		const bw = w / 8;
		const bh = h / 26;
		for ( let i = 0; i < 8; i ++ ) for ( let j = 0; j < 26; j ++ ) {

			ctx.fillStyle = ( i * 7 + j * 3 ) % 5 ? '#e0c48e' : '#d4b47a';
			ctx.fillRect( i * bw + 0.8, j * bh + 0.8, bw - 1.6, bh - 1.6 );

		}

	} );

	const [ w, h, l ] = [ 1.12, 0.99, 4.88 ];
	const dunnage = 0.09;
	for ( const z of [ - 1.8, 0, 1.8 ] ) parts.box( TIMBER(), [ 2 * w + 0.4, dunnage, 0.09 ], [ 0, 0, z ] );
	for ( const x of [ - w / 2 - 0.1, w / 2 + 0.1 ] ) {

		parts.box( wood, [ w, h, l ], [ x, dunnage, 0 ] );
		// Stickers between every fourth layer show as darker lines on the ends.
		for ( const [ turn, z ] of [ [ Math.PI, - l / 2 - 0.002 ], [ 0, l / 2 + 0.002 ] ] ) parts.add( ends, new PlaneGeometry( w, h ), _m.makeRotationY( turn ).setPosition( x, dunnage + h / 2, z ) );
		parts.box( wrap, [ w + 0.02, 0.01, l - 0.5 ], [ x, dunnage + h, 0 ] );
		for ( const s of [ - 1, 1 ] ) parts.box( wrap, [ 0.01, h + 0.005, l - 0.5 ], [ x + s * ( w / 2 + 0.005 ), dunnage, 0 ] );
		for ( const z of [ - 2.25, 0, 2.25 ] ) {

			parts.box( BAND(), [ w + 0.03, 0.004, 0.03 ], [ x, dunnage + h + 0.008, z ] );
			for ( const s of [ - 1, 1 ] ) parts.box( BAND(), [ 0.004, h, 0.03 ], [ x + s * ( w / 2 + 0.013 ), dunnage, z ] );

		}

	}

	return parts.build();

}

// --- precast planter --------------------------------------------------------------------------

// An anti-ram precast planter 8 × 4 ft and 32 in high, as set along a kerb to keep vehicles off a
// sidewalk or a site entrance: a heavy reinforced box with a chamfered rim, recessed forklift
// slots at the base, soil and three shrubs. Rows of them run along x.
function precastPlanter() {

	const parts = new Parts();
	const body = mat( 0xbab6ad, { roughness: 0.9 } );
	const rim = mat( 0xc9c5bc, { roughness: 0.85 } );
	const soil = mat( 0x3b2c20, { roughness: 1 } );
	const shrub = mat( 0x3f6b2e, { roughness: 0.9 } );
	const shrubDark = mat( 0x2f5523, { roughness: 0.9 } );

	const [ L, W, H ] = [ 2.44, 1.22, 0.81 ];
	parts.box( body, [ L - 0.06, 0.1, W - 0.06 ], [ 0, 0, 0 ] );
	parts.box( body, [ L, H - 0.18, W ], [ 0, 0.1, 0 ] );
	for ( const x of [ - 0.6, 0.6 ] ) parts.box( mat( 0x2a2a28, { roughness: 1 } ), [ 0.25, 0.08, W + 0.002 ], [ x, 0.01, 0 ] );
	// The rim: four chamfered copings round the soil.
	const t = 0.14;
	for ( const s of [ - 1, 1 ] ) {

		parts.box( rim, [ L + 0.04, 0.08, t ], [ 0, H - 0.08, s * ( W / 2 + 0.02 - t / 2 ) ] );
		parts.box( rim, [ t, 0.08, W + 0.04 - 2 * t ], [ s * ( L / 2 + 0.02 - t / 2 ), H - 0.08, 0 ] );

	}

	parts.box( soil, [ L + 0.04 - 2 * t, 0.06, W + 0.04 - 2 * t ], [ 0, H - 0.1, 0 ] );
	for ( const [ x, r, m ] of [ [ - 0.72, 0.36, shrub ], [ 0, 0.4, shrubDark ], [ 0.72, 0.34, shrub ] ] ) {

		parts.sphere( m, r, [ x, H - 0.04 + r * 0.75, 0 ], [ 14, 10 ], [ 1, 0.85, 1 ] );
		parts.sphere( m, r * 0.6, [ x + r * 0.5, H - 0.04 + r * 0.5, 0.1 ], [ 12, 8 ] );

	}

	return parts.build();

}

// --- survey drone -------------------------------------------------------------------------------

// A mapping quadcopter, 0.9 m motor to motor, on a 1.5 m folding landing pad, its camera facing
// -Z; a black and white ground control target 2 ft square nailed down beside it and the drone's
// hard case.
function surveyDrone() {

	const parts = new Parts();
	const body = mat( 0x3a3d40, { roughness: 0.45, metalness: 0.2 } );
	const arm = mat( 0x24272a, { roughness: 0.5, metalness: 0.2 } );
	const prop = mat( 0x9aa0a6, { roughness: 0.4, transparent: true, opacity: 0.45 } );

	// The pad: a black disc with the orange face and white H drawn on it.
	parts.cylinder( BLACK(), 0.75, 0.01, [ 0, 0, 0 ], 40 );
	flat( parts, 'drone landing pad', [ 256, 256 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#e8601c';
		ctx.beginPath();
		ctx.arc( w / 2, h / 2, w / 2 - 1, 0, Math.PI * 2 );
		ctx.fill();
		ctx.strokeStyle = '#ffffff';
		ctx.lineWidth = 10;
		ctx.beginPath();
		ctx.arc( w / 2, h / 2, w * 0.4, 0, Math.PI * 2 );
		ctx.stroke();
		ctx.fillStyle = '#ffffff';
		ctx.fillRect( w * 0.34, h * 0.3, w * 0.08, h * 0.4 );
		ctx.fillRect( w * 0.58, h * 0.3, w * 0.08, h * 0.4 );
		ctx.fillRect( w * 0.34, h * 0.46, w * 0.32, h * 0.08 );

	}, [ 1.5, 1.5 ], [ 0, 0.011, 0 ] );

	// The drone: body, four arms to the motors, two-blade props, landing skids and the gimbal.
	const y = 0.2;
	parts.box( body, [ 0.22, 0.1, 0.32 ], [ 0, y, 0 ] );
	parts.box( mat( 0x55595c, { roughness: 0.4 } ), [ 0.14, 0.04, 0.2 ], [ 0, y + 0.1, 0.02 ] );
	for ( const [ sx, sz ] of [ [ - 1, - 1 ], [ 1, - 1 ], [ - 1, 1 ], [ 1, 1 ] ] ) {

		const m = [ sx * 0.32, y + 0.08, sz * 0.32 ];
		parts.rod( arm, [ sx * 0.08, y + 0.06, sz * 0.12 ], m, 0.018, 8 );
		parts.cylinder( arm, 0.035, 0.05, [ m[ 0 ], y + 0.06, m[ 2 ] ], 12 );
		const a = sx * sz * 0.6;
		parts.block( prop, [ 0.42, 0.006, 0.04 ], [ m[ 0 ], y + 0.115, m[ 2 ] ], [ 0, a, 0 ] );
		parts.cylinder( prop, 0.012, 0.012, [ m[ 0 ], y + 0.11, m[ 2 ] ], 8 );

	}

	for ( const s of [ - 1, 1 ] ) {

		parts.rod( arm, [ s * 0.17, 0.024, - 0.18 ], [ s * 0.17, 0.024, 0.18 ], 0.012, 8 );
		for ( const z of [ - 0.1, 0.1 ] ) parts.rod( arm, [ s * 0.09, y + 0.01, z ], [ s * 0.17, 0.024, z ], 0.01, 6 );

	}

	parts.box( arm, [ 0.06, 0.04, 0.05 ], [ 0, y - 0.04, - 0.12 ] );
	parts.sphere( body, 0.05, [ 0, y - 0.07, - 0.13 ], [ 14, 10 ] );
	parts.rod( GLASS(), [ 0, y - 0.07, - 0.17 ], [ 0, y - 0.07, - 0.19 ], 0.025, 12 );

	// A ground control target beside the pad, and the hard case.
	parts.box( BLACK(), [ 0.62, 0.006, 0.62 ], [ 1.6, 0, 0.2 ] );
	flat( parts, 'ground control target', [ 128, 128 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#111111';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#ffffff';
		ctx.fillRect( 0, 0, w / 2, h / 2 );
		ctx.fillRect( w / 2, h / 2, w / 2, h / 2 );

	}, [ 0.6, 0.6 ], [ 1.6, 0.008, 0.2 ] );
	parts.box( mat( 0x2b2d2f, { roughness: 0.6 } ), [ 0.75, 0.32, 0.5 ], [ - 1.5, 0, 0.4 ] );
	parts.box( mat( 0x1d1f21, { roughness: 0.6 } ), [ 0.77, 0.03, 0.52 ], [ - 1.5, 0.2, 0.4 ] );
	parts.box( BLACK(), [ 0.2, 0.04, 0.03 ], [ - 1.5, 0.22, 0.13 ] );

	return parts.build();

}

// --- e-scooter parking bay ------------------------------------------------------------------------

// A stand-up e-scooter 1.1 m long, its front at -Z, on its kickstand at [ x, z ].
function scooter( parts, x, z, paint ) {

	const deck = mat( 0x2b2d2f, { roughness: 0.6 } );
	const metal = mat( 0x55595c, { roughness: 0.4, metalness: 0.6 } );
	for ( const wz of [ - 0.44, 0.44 ] ) {

		parts.rod( RUBBER(), [ x - 0.03, 0.125, z + wz ], [ x + 0.03, 0.125, z + wz ], 0.125, 20 );
		parts.rod( metal, [ x - 0.032, 0.125, z + wz ], [ x + 0.032, 0.125, z + wz ], 0.06, 12 );

	}

	parts.box( deck, [ 0.17, 0.06, 0.7 ], [ x, 0.09, z + 0.02 ] );
	parts.box( paint, [ 0.172, 0.03, 0.72 ], [ x, 0.12, z + 0.02 ] );
	parts.box( paint, [ 0.1, 0.03, 0.3 ], [ x, 0.25, z + 0.45 ] );
	parts.rod( paint, [ x, 0.15, z + 0.3 ], [ x, 0.27, z + 0.42 ], 0.02, 8 );
	// The stem and fork, raked back, the bars, grips, display and lamp.
	const head = [ x, 1.12, z - 0.34 ];
	parts.rod( paint, [ x, 0.14, z - 0.3 ], [ x, 0.3, z - 0.44 ], 0.03, 10 );
	parts.rod( metal, [ x, 0.125, z - 0.44 ], [ x, 0.3, z - 0.44 ], 0.02, 8 );
	parts.rod( paint, [ x, 0.3, z - 0.44 ], head, 0.022, 10 );
	parts.rod( deck, [ x - 0.27, 1.12, z - 0.33 ], [ x + 0.27, 1.12, z - 0.33 ], 0.014, 8 );
	for ( const s of [ - 1, 1 ] ) parts.rod( BLACK(), [ x + s * 0.18, 1.12, z - 0.33 ], [ x + s * 0.28, 1.12, z - 0.33 ], 0.02, 8 );
	parts.box( BLACK(), [ 0.09, 0.03, 0.07 ], [ x, 1.13, z - 0.34 ] );
	parts.box( mat( 0xfaf6e0, { roughness: 0.2, emissive: 0x302a10 } ), [ 0.05, 0.04, 0.03 ], [ x, 0.95, z - 0.4 ] );
	parts.rod( metal, [ x + 0.08, 0.09, z + 0.05 ], [ x + 0.17, 0.005, z + 0.15 ], 0.01, 6 );

}

// Four shared e-scooters side by side in a painted bay 3 × 1.5 m on the sidewalk, their fronts
// to -Z, with SCOOTERS painted across the front of the bay.
function scooterBay() {

	const parts = new Parts();
	const line = mat( 0xf2f2ee, { roughness: 0.6 } );
	const [ L, D ] = [ 3.0, 1.5 ];
	for ( const s of [ - 1, 1 ] ) {

		parts.box( line, [ L, 0.004, 0.08 ], [ 0, 0, s * ( D / 2 - 0.04 ) ] );
		parts.box( line, [ 0.08, 0.004, D ], [ s * ( L / 2 - 0.04 ), 0, 0 ] );

	}

	flat( parts, 'scooter bay text', [ 512, 96 ], lettering( [ [ 'SCOOTERS', 80 ] ], { bg: '#00000000', fg: '#f2f2ee' } ), [ 1.4, 0.26 ], [ 0, 0.003, - 0.56 ] );
	const paint = mat( 0x1d9a8a, { roughness: 0.45, metalness: 0.2 } );
	for ( const x of [ - 1.05, - 0.35, 0.35, 1.05 ] ) scooter( parts, x, 0.12, paint );
	return parts.build();

}

// --- temporary bus stop -----------------------------------------------------------------------

// A bus stop moved for road works: a modular plastic boarding platform 6 × 2 m and 7 in high on
// the road at the kerb, its front (the bus side) at -Z with a yellow tactile edge, ramps at both
// ends; a bus stop flag on a pole in a weighted base, with a timetable case and a bench.
function tempBusStop() {

	const parts = new Parts();
	const deck = mat( 0x4a4d50, { roughness: 0.85 } );
	const tactile = drawn( 'bus platform tactile', [ 256, 64 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#e8b81a';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#c89a10';
		for ( let x = 8; x < w; x += 16 ) for ( let y = 8; y < h; y += 16 ) {

			ctx.beginPath();
			ctx.arc( x, y, 5, 0, Math.PI * 2 );
			ctx.fill();

		}

	} );

	const [ L, D, H ] = [ 6.0, 2.0, 0.18 ];
	parts.box( deck, [ L, H, D ], [ 0, 0, 0 ] );
	for ( let x = - L / 2 + 1; x < L / 2 - 0.01; x += 1 ) parts.box( mat( 0x2b2d2f, { roughness: 0.9 } ), [ 0.01, 0.002, D ], [ x, H, 0 ] );
	parts.add( tactile, new PlaneGeometry( L, 0.4 ), _m.makeRotationX( - Math.PI / 2 ).setPosition( 0, H + 0.003, - D / 2 + 0.25 ) );
	parts.box( WHITE(), [ L, 0.12, 0.01 ], [ 0, 0.03, - D / 2 - 0.005 ] );
	const ramp = 1.2;
	prismX( parts, deck, [ [ L / 2, 0 ], [ L / 2 + ramp, 0 ], [ L / 2, H ] ], D, - D / 2 );
	prismX( parts, deck, [ [ - L / 2, 0 ], [ - L / 2, H ], [ - L / 2 - ramp, 0 ] ], D, - D / 2 );

	// The pole in its weighted base, the flag facing along the road both ways, the timetable case.
	const [ px, pz ] = [ 2.0, 0.55 ];
	parts.box( mat( 0x2b2d2f, { roughness: 0.9 } ), [ 0.7, 0.12, 0.7 ], [ px, H, pz ] );
	parts.cylinder( GALVANISED(), 0.04, 3.0, [ px, H + 0.12, pz ], 12 );
	const flag = lettering( [ [ 'BUS', 120 ], [ 'STOP', 96 ] ], { bg: '#1d4f91', fg: '#ffffff', border: '#ffffff' } );
	for ( const turn of [ Math.PI / 2, - Math.PI / 2 ] ) sign( parts, 'bus stop flag', [ 320, 400 ], flag, [ 0.45, 0.56 ], [ px + Math.sin( turn ) * 0.012, H + 2.75, pz - 0.27 ], turn );
	parts.box( mat( 0x2b2d2f, { roughness: 0.6 } ), [ 0.02, 0.58, 0.47 ], [ px, H + 2.46, pz - 0.27 ] );
	for ( const y of [ H + 2.55, H + 2.95 ] ) parts.box( GALVANISED(), [ 0.016, 0.04, 0.07 ], [ px, y, pz - 0.05 ] );
	const temp = lettering( [ [ 'TEMPORARY', 44 ], [ 'BUS STOP', 44 ] ], { bg: '#f0c419', fg: '#111111' } );
	for ( const turn of [ Math.PI / 2, - Math.PI / 2 ] ) sign( parts, 'temporary stop plate', [ 320, 128 ], temp, [ 0.45, 0.18 ], [ px + Math.sin( turn ) * 0.012, H + 2.3, pz - 0.27 ], turn );
	parts.box( mat( 0x2b2d2f, { roughness: 0.6 } ), [ 0.02, 0.2, 0.47 ], [ px, H + 2.2, pz - 0.27 ] );
	parts.box( mat( 0x2b2d2f, { roughness: 0.6 } ), [ 0.34, 0.46, 0.05 ], [ px, H + 1.25, pz - 0.07 ] );
	sign( parts, 'bus timetable', [ 256, 340 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#f4f4f0';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#1d4f91';
		ctx.fillRect( 0, 0, w, h * 0.14 );
		ctx.fillStyle = '#888888';
		for ( let y = h * 0.22; y < h * 0.95; y += h * 0.07 ) ctx.fillRect( w * 0.1, y, w * ( 0.5 + ( y * 7 % 30 ) / 100 ), h * 0.025 );

	}, [ 0.3, 0.4 ], [ px, H + 1.48, pz - 0.096 ] );

	// A bench to the left, on the platform.
	const bx = - 1.2;
	const bz = 0.6;
	for ( const dx of [ - 0.75, 0.75 ] ) parts.box( BLACK(), [ 0.06, 0.42, 0.42 ], [ bx + dx, H, bz ] );
	for ( let i = 0; i < 3; i ++ ) parts.box( TIMBER(), [ 1.8, 0.04, 0.12 ], [ bx, H + 0.42, bz - 0.14 + i * 0.14 ] );
	for ( const dx of [ - 0.75, 0.75 ] ) parts.box( BLACK(), [ 0.05, 0.45, 0.05 ], [ bx + dx, H + 0.42, bz + 0.2 ] );
	for ( let i = 0; i < 2; i ++ ) parts.box( TIMBER(), [ 1.8, 0.1, 0.03 ], [ bx, H + 0.55 + i * 0.16, bz + 0.2 ] );
	// Yellow bollards at the ramp ends so it's seen from the road.
	for ( const x of [ - L / 2 + 0.15, L / 2 - 0.15 ] ) {

		parts.cylinder( YELLOW(), 0.07, 1.0, [ x, H, D / 2 - 0.2 ], 14 );
		parts.cylinder( WHITE(), 0.072, 0.08, [ x, H + 0.85, D / 2 - 0.2 ], 14 );

	}

	return parts.build();

}
