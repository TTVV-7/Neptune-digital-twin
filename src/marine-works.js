import { CylinderGeometry, Euler, ExtrudeGeometry, IcosahedronGeometry, MathUtils, Matrix4, Path, Shape, TorusGeometry, Vector2, Vector3 } from 'three';
import { BLACK, drawn, FT, GALVANISED, GLASS, IN, mat, Parts, RUBBER, STEEL } from './parts.js';
import { longReach, railing } from './heavy-civil.js';

// Marine works and dredging, built in code at the sizes of the common North American classes (no
// brands): an open hopper barge loaded with stone, a split hull dump scow, a harbour tug, an
// aluminium landing craft, a small cutter suction dredge and its floating discharge pipeline, a
// sectional barge, a long-reach excavator on a spud barge, a timber pile dolphin, a floating work
// dock with its gangway, a lighted work-zone buoy, a wharf edge with a bollard and cone fender, a
// life ring station and a dive control container. They go with the barges, push boat, skiff and
// turbidity curtain in heavy-civil.js. Like the other built-in pieces each stands on y = 0 with its
// front (a vessel's bow) facing -Z, +X on its right. Boats and barges sit on the ground like
// everything else: on the water they'd float lower.

const DEG = MathUtils.DEG2RAD;
const _m = new Matrix4();
const _e = new Euler();

export const MARINE_WORKS_ITEMS = [
	// Vessels and barges.
	{ id: 'hopper-barge-195ft', name: 'Open hopper barge, loaded with stone (195 × 35 ft, 12 ft deep, 3 ft coamings)', category: 'Marine',
		keywords: 'hopper barge jumbo hopper open hopper river barge aggregate barge stone barge rock riprap gravel sand material barge coaming marine',
		build: hopperBarge },
	{ id: 'split-hopper-scow-1500cy', name: 'Split hull dump scow (1,500 yd³, 160 × 44 ft, hydraulic hinged halves) loaded with dredged material', category: 'Marine',
		keywords: 'split hull barge split hopper scow dump scow bottom dump barge disposal barge dredge spoil mud dredged material hydraulic marine',
		build: splitHopperScow },
	{ id: 'tugboat-twin-screw-80ft', name: 'Harbour tug, twin screw (80 × 26 ft, 3,000 hp, bow fender, raised wheelhouse)', category: 'Marine',
		keywords: 'tug tugboat harbor tug harbour tug towboat ship assist twin screw towing winch bow fender pudding marine boat',
		build: tugboat },
	{ id: 'landing-craft-40ft', name: 'Aluminium landing craft with bow ramp (40 × 14 ft, twin outboards)', category: 'Marine',
		keywords: 'landing craft bow ramp crew boat work boat workboat aluminum barge boat ramp boat lct transport supply marine',
		build: landingCraft },
	{ id: 'cutter-suction-dredge-12in', name: 'Cutter suction dredge, portable (12 in pump, 60 × 20 ft hull, 100 ft overall, ladder raised, 2 spuds)', category: 'Marine',
		keywords: 'dredge cutter suction dredge hydraulic dredge cutterhead ladder spud portable dredge pond marina channel dredging swinging',
		build: cutterDredge },
	// A row of them (rows.js) strings the sections end to end from the dredge to the shore.
	{ id: 'dredge-pipeline-floating-100ft', name: 'Floating dredge pipeline (12 in HDPE, 100 ft section on 4 pairs of pontoon floats)', category: 'Marine',
		keywords: 'dredge pipe dredge pipeline discharge line floating pipeline hdpe pontoon floats slurry line dredging marine',
		build: dredgePipeline, rowLength: 100 * FT },
	{ id: 'sectional-barge-40x40', name: 'Sectional modular barge (40 × 40 ft, four 10 × 40 × 5 ft pinned float units)', category: 'Marine',
		keywords: 'sectional barge modular barge flexifloat float units pontoons truckable barge inland work platform crane pad marine',
		build: sectionalBarge },
	{ id: 'excavator-on-spud-barge', name: 'Long-reach excavator on spud barge (60 × 30 ft barge, 2 pipe spuds, 30 t long reach)', category: 'Marine',
		keywords: 'excavator barge spud barge long reach excavator mechanical dredging shoreline dredge clamshell marine work barge',
		build: excavatorBarge },
	// Waterfront structures and safety.
	{ id: 'timber-dolphin-7pile', name: 'Timber pile mooring dolphin (7 × 14 in piles, wire rope wrap, 16 ft above water)', category: 'Marine',
		keywords: 'dolphin pile cluster timber piles wood piles mooring dolphin breasting dolphin pier protection wire wrap marine',
		build: timberDolphin },
	{ id: 'floating-work-dock-gangway', name: 'Floating work dock with aluminium gangway (40 × 10 ft dock, 30 ft gangway, 2 guide piles)', category: 'Marine',
		keywords: 'floating dock work float crew dock gangway ramp brow aluminum gangway pontoon landing access marine',
		build: workDock },
	{ id: 'navigation-buoy-lighted', name: 'Navigation buoy, lighted yellow work-zone marker (4 ft float, 7 ft tall)', category: 'Marine',
		keywords: 'buoy navigation buoy marker buoy lighted buoy special mark yellow work zone exclusion zone dredge cut pipeline marker marine',
		build: buoy },
	{ id: 'dock-bollard-fender-10ft', name: 'Wharf edge section with bollard and cone fender (10 ft long, 10 ft face)', category: 'Marine',
		keywords: 'wharf quay dock edge bollard mooring bollard cone fender fender panel ladder cope marine pier rehabilitation',
		build: wharfEdge },
	{ id: 'life-ring-station', name: 'Life ring station on post (30 in ring with throw line)', category: 'Marine',
		keywords: 'life ring life buoy ring buoy lifebuoy throw ring rescue station throw line water safety marine dock',
		build: lifeRing },
	{ id: 'dive-control-container', name: 'Dive control station (10 ft container, LP air compressor skid, umbilical reel)', category: 'Marine',
		keywords: 'dive control dive station diving container commercial diving air compressor umbilical underwater inspection marine',
		build: diveControl },
];

const paint = color => mat( color, { roughness: 0.5, metalness: 0.2 } );
const HULL = () => mat( 0x2a2d30, { roughness: 0.75, metalness: 0.3 } );
const DECK = () => mat( 0x6e5f52, { roughness: 0.95, metalness: 0.2 } );
const DARK = () => mat( 0x2c2e31, { roughness: 0.7, metalness: 0.2 } );
const RED_HULL = () => mat( 0x7a2a22, { roughness: 0.8, metalness: 0.2 } );
const WHITE = () => paint( 0xe9e8e2 );
const YELLOW = () => paint( 0xe2a41c );
const ALUMINIUM = () => mat( 0xb5bbc0, { roughness: 0.4, metalness: 0.6 } );
const TIMBER = () => mat( 0x8a6a45, { roughness: 0.95 } );
const CONCRETE = () => mat( 0xa8a49c, { roughness: 0.95 } );
const BRIGHT = () => mat( 0xc9ccce, { roughness: 0.35, metalness: 0.3 } );

// --- shared pieces -----------------------------------------------------------------------------

// An outline seen from above (points [ x, z ]) extruded up from y0 to y1, with optional holes.
function plan( parts, material, points, y0, y1, holes = [] ) {

	const shape = new Shape( points.map( ( [ x, z ] ) => new Vector2( x, - z ) ) );
	for ( const hole of holes ) shape.holes.push( new Path( hole.map( ( [ x, z ] ) => new Vector2( x, - z ) ) ) );
	const geometry = new ExtrudeGeometry( shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 6 } );
	geometry.rotateX( - Math.PI / 2 );
	geometry.translate( 0, y0, 0 );
	parts.add( material, geometry );

}

// A double mooring bitt: two short posts on a base plate, at deck height y.
function bitt( parts, [ x, y, z ], alongZ = true ) {

	const [ dx, dz ] = alongZ ? [ 0, 0.3 ] : [ 0.3, 0 ];
	parts.box( DARK(), alongZ ? [ 0.42, 0.04, 0.95 ] : [ 0.95, 0.04, 0.42 ], [ x, y, z ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.cylinder( DARK(), 0.13, 0.45, [ x + s * dx, y, z + s * dz ], 12 );
		parts.cylinder( DARK(), 0.17, 0.05, [ x + s * dx, y + 0.45, z + s * dz ], 12 );

	}

}

// A barge hull L long, W wide and D deep, raked over `bow` metres at -Z and `stern` at +Z (0 for a
// square end), with the deck plate, a low curb, and rub rails along the sides and across the ends.
function bargeHull( parts, L, W, D, bow, stern, x0 = 0, hull = HULL() ) {

	const h = L / 2;
	const profile = [ [ - h + bow, 0 ], [ h - stern, 0 ] ];
	profile.push( ...( stern ? [ [ h, D - 0.6 ], [ h, D ] ] : [ [ h, D ] ] ) );
	profile.push( ...( bow ? [ [ - h, D ], [ - h, D - 0.6 ] ] : [ [ - h, D ] ] ) );
	parts.prism( hull, profile, W, x0 );
	parts.box( DECK(), [ W - 0.02, 0.02, L - 0.02 ], [ x0, D, 0 ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( hull, [ 0.12, 0.15, L ], [ x0 + s * ( W / 2 - 0.06 ), D, 0 ] );
		parts.box( hull, [ W - 0.24, 0.15, 0.12 ], [ x0, D, s * ( h - 0.06 ) ] );
		parts.rod( DARK(), [ x0 + s * ( W / 2 + 0.03 ), D - 0.25, - h ], [ x0 + s * ( W / 2 + 0.03 ), D - 0.25, h ], 0.09, 8 );

	}

	parts.rod( DARK(), [ x0 - W / 2, D - 0.25, - h - 0.03 ], [ x0 + W / 2, D - 0.25, - h - 0.03 ], 0.09, 8 );
	parts.rod( DARK(), [ x0 - W / 2, D - 0.25, h + 0.03 ], [ x0 + W / 2, D - 0.25, h + 0.03 ], 0.09, 8 );

}

// A rectangular wall of `thickness` round [ x0, x1 ] by [ z0, z1 ] from y to y + height, with a
// flat bar flange along its top: a hatch coaming.
function coaming( parts, material, [ x0, x1 ], [ z0, z1 ], y, height, thickness = 0.15 ) {

	const w = x1 - x0;
	const l = z1 - z0;
	const cx = ( x0 + x1 ) / 2;
	const cz = ( z0 + z1 ) / 2;
	for ( const [ x, z, sx, sz ] of [ [ x0, cz, thickness, l ], [ x1, cz, thickness, l ], [ cx, z0, w, thickness ], [ cx, z1, w, thickness ] ] ) {

		parts.box( material, [ sx, height, sz ], [ x, y, z ] );
		parts.box( material, [ sx === thickness ? 0.3 : w + 0.3, 0.03, sz === thickness ? 0.3 : l + 0.3 ], [ x, y + height, z ] );

	}

}

// Stone heaped in a hold [ x0, x1 ] by [ z0, z1 ] from y: a level bed `bed` deep with a ridge of
// overlapping cones along the middle, as a clamshell leaves it. The cones are coarse and knocked
// about a little, and loose rocks lie scattered over the bed, so it reads as broken stone rather
// than a smooth pile; `materials` are a few shades of stone, flat shaded.
function heap( parts, materials, [ x0, x1 ], [ z0, z1 ], y, bed, rise ) {

	const random = seeded( 7 );
	const cx = ( x0 + x1 ) / 2;
	const r = ( x1 - x0 ) / 2 - 0.05;
	parts.box( materials[ 0 ], [ x1 - x0, bed, z1 - z0 ], [ cx, y, ( z0 + z1 ) / 2 ] );
	const pitch = r * 1.5;
	const count = Math.max( 1, Math.floor( ( z1 - z0 - 2 * r ) / pitch ) + 1 );
	const start = ( z0 + z1 ) / 2 - ( count - 1 ) * pitch / 2;
	for ( let i = 0; i < count; i ++ ) {

		// A little variety from cone to cone, the same every time. Each is an eight-sided cone in four
		// tiers whose points are nudged by an amount that depends only on where they are, so the
		// seams stay closed.
		const k = 0.85 + 0.15 * Math.abs( Math.sin( i * 2.3 + 0.7 ) );
		const cone = new CylinderGeometry( 0.25, r * k, rise * k, 8, 4 );
		const p = cone.attributes.position;
		for ( let v = 0; v < p.count; v ++ ) {

			const [ px, py, pz ] = [ p.getX( v ), p.getY( v ), p.getZ( v ) ];
			if ( py <= - rise * k / 2 + 0.01 ) continue;
			const n = Math.sin( px * 12.9 + pz * 78.2 + py * 37.7 + i ) * 43758.5;
			const j = ( n - Math.floor( n ) - 0.5 ) * 0.5;
			p.setXYZ( v, px * ( 1 + j * 0.5 ), py + j * 0.5, pz * ( 1 - j * 0.4 ) );

		}

		cone.rotateY( i * 0.9 );
		parts.add( materials[ i % materials.length ], cone, _m.makeTranslation( cx + 0.25 * Math.sin( i * 1.7 ), y + bed + rise * k / 2, start + i * pitch ) );

	}

	// Loose rocks, 1 to 2½ ft, lying over the bed and the lower slopes of the ridge.
	for ( let i = 0; i < 180; i ++ ) {

		const size = 0.15 + random() * 0.22;
		const rock = new IcosahedronGeometry( 1, 0 );
		_m.makeRotationFromEuler( _e.set( random() * 3, random() * 3, random() * 3 ) );
		rock.applyMatrix4( _m );
		rock.scale( size * ( 0.9 + random() * 0.5 ), size * ( 0.6 + random() * 0.3 ), size * ( 0.9 + random() * 0.4 ) );
		const px = x0 + size + random() * ( x1 - x0 - 2 * size );
		const pz = z0 + size + random() * ( z1 - z0 - 2 * size );
		parts.add( materials[ Math.floor( random() * materials.length ) ], rock, _m.makeTranslation( px, y + bed + size * 0.3, pz ) );

	}

}

// Random numbers that come out the same every time, so an item looks the same in every project.
function seeded( seed ) {

	return () => {

		seed = ( seed + 0x6d2b79f5 ) | 0;
		let t = Math.imul( seed ^ seed >>> 15, 1 | seed );
		t = t + Math.imul( t ^ t >>> 7, 61 | t ) ^ t;
		return ( ( t ^ t >>> 14 ) >>> 0 ) / 4294967296;

	};

}

// A hydraulic cylinder: the barrel for the first 60%, the rod the rest of the way.
function ram( parts, radius, a, b ) {

	const split = new Vector3( ...a ).lerp( new Vector3( ...b ), 0.6 ).toArray();
	parts.rod( DARK(), a, split, radius, 10 );
	parts.rod( BRIGHT(), split, b, radius * 0.6, 8 );

}

// The frames of a glazed band [ w, h, l ] standing at (x, y, z): corner posts, and `panes` panes
// across the front and back.
function mullions( parts, material, [ w, h, l ], [ x, y, z ], panes ) {

	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.box( material, [ 0.12, h, 0.12 ], [ x + sx * ( w / 2 - 0.05 ), y, z + sz * ( l / 2 - 0.05 ) ] );
	for ( let i = 1; i < panes; i ++ ) for ( const sz of [ - 1, 1 ] ) parts.box( material, [ 0.08, h, 0.04 ], [ x - w / 2 + w * i / panes, y, z + sz * ( l / 2 + 0.01 ) ] );
	for ( const sx of [ - 1, 1 ] ) parts.box( material, [ 0.04, h, 0.08 ], [ x + sx * ( w / 2 + 0.01 ), y, z ] );

}

// A torus (ring of radius R, tube r) centred on `centre` and turned by `angles`, its axis along z
// before turning.
function ring( parts, material, R, r, centre, angles = [ 0, 0, 0 ], [ tubular = 24, radial = 8 ] = [] ) {

	_m.makeRotationFromEuler( _e.set( ...angles ) );
	_m.setPosition( ...centre );
	parts.add( material, new TorusGeometry( R, r, radial, tubular ), _m );

}

// --- barges ------------------------------------------------------------------------------------

// A jumbo open hopper barge, 195 x 35 ft and 12 ft deep, raked at the bow (-Z) and square at the
// stern: the hold's 3 ft coamings with 3 ft side decks outside them, timberheads and bitts, rub
// rails, and the hold filled with crushed stone heaped above the coamings as it's loaded.
function hopperBarge() {

	const parts = new Parts();
	const L = 195 * FT;
	const W = 35 * FT;
	const D = 12 * FT;
	const h = L / 2;
	bargeHull( parts, L, W, D, 6.0, 0 );
	const deck = D + 0.02;
	const hold = [ [ - W / 2 + 0.95, W / 2 - 0.95 ], [ - h + 6.6, h - 4.0 ] ];
	coaming( parts, HULL(), ...hold, deck, 0.95 );
	const STONE = [ 0x6b665e, 0x5c5850, 0x7a746a ].map( c => mat( c, { roughness: 1, flatShading: true } ) );
	heap( parts, STONE, [ hold[ 0 ][ 0 ] + 0.08, hold[ 0 ][ 1 ] - 0.08 ], [ hold[ 1 ][ 0 ] + 0.08, hold[ 1 ][ 1 ] - 0.08 ], deck, 0.75, 1.5 );

	// Timberheads along the side decks and a pair of bitts at each corner.
	for ( const s of [ - 1, 1 ] ) {

		for ( let z = - h + 9; z < h - 6; z += 9 ) parts.box( DARK(), [ 0.25, 0.4, 0.25 ], [ s * ( W / 2 - 0.4 ), deck, z ] );
		for ( const z of [ - h + 3.2, h - 2.0 ] ) bitt( parts, [ s * ( W / 2 - 1.6 ), deck, z ], false );

	}

	// A short ladder up the bow rake and the barge's number in white on the headlog.
	parts.box( WHITE(), [ 2.2, 0.35, 0.02 ], [ 0, D - 0.55, h + 0.01 ] );
	return parts.build();

}

// A 1,500 yd³ split hull dump scow, 160 x 44 ft and 13 ft deep, raked at both ends: two hull halves
// joined along the centre line by hinges at the deckhouses at each end, where hydraulic cylinders
// across the top pull the halves together (open, the bottom splits and the load drops). The hold
// between the deckhouses has coamings round it and is full of grey dredged silt.
function splitHopperScow() {

	const parts = new Parts();
	const L = 160 * FT;
	const W = 44 * FT;
	const D = 13 * FT;
	const h = L / 2;
	const gap = 0.06;
	const half = W / 2 - gap / 2;
	const RED = paint( 0x9a2f24 );
	for ( const s of [ - 1, 1 ] ) bargeHull( parts, L, half, D, 4.5, 4.5, s * ( W / 4 + gap / 4 ) );
	const deck = D + 0.02;

	// The hold and its load.
	const hold = [ [ - W / 2 + 1.0, W / 2 - 1.0 ], [ - h + 12.0, h - 12.0 ] ];
	for ( const s of [ - 1, 1 ] ) {

		// Each half's coaming is a U: its side and half of each end.
		const outer = s * ( W / 2 - 1.0 );
		parts.box( HULL(), [ 0.15, 0.95, hold[ 1 ][ 1 ] - hold[ 1 ][ 0 ] ], [ outer, deck, 0 ] );
		parts.box( HULL(), [ 0.3, 0.03, hold[ 1 ][ 1 ] - hold[ 1 ][ 0 ] + 0.3 ], [ outer, deck + 0.95, 0 ] );
		for ( const z of hold[ 1 ] ) {

			parts.box( HULL(), [ W / 2 - 1.0 - gap / 2, 0.95, 0.15 ], [ s * ( W / 4 + gap / 4 - 0.5 ), deck, z ] );
			parts.box( HULL(), [ W / 2 - 0.85 - gap / 2, 0.03, 0.3 ], [ s * ( W / 4 + gap / 4 - 0.42 ), deck + 0.95, z ] );

		}

	}

	const SILT = mat( 0x5d564c, { roughness: 0.9 } );
	parts.box( SILT, [ W - 2.3, 0.7, hold[ 1 ][ 1 ] - hold[ 1 ][ 0 ] - 0.15 ], [ 0, deck, 0 ] );
	parts.sphere( SILT, 1, [ 0, deck + 0.7, 0 ], [ 20, 8 ], [ W / 2 - 1.4, 0.45, ( hold[ 1 ][ 1 ] - hold[ 1 ][ 0 ] ) / 2 - 0.6 ] );

	// Deckhouses at each end, split down the middle with the hinges between them, and the two
	// hydraulic cylinders across the top of each.
	for ( const e of [ - 1, 1 ] ) {

		const z = e * ( h - 8.0 );
		for ( const s of [ - 1, 1 ] ) {

			parts.box( RED, [ 3.6, 2.4, 5.0 ], [ s * ( 1.8 + gap / 2 ), deck, z ] );
			parts.box( DARK(), [ 0.02, 1.1, 0.8 ], [ s * ( 3.6 + gap / 2 + 0.01 ), deck, z - e * 1.2 ] );
			// Hinge knuckles on the centre line, alternating from each half.
			for ( const dz of [ - 1.8, 0, 1.8 ] ) parts.rod( DARK(), [ s * 0.18, deck + 2.4, z + dz - 0.25 * s ], [ s * 0.18, deck + 2.4, z + dz + 0.25 * s ], 0.22, 12 );

		}

		parts.rod( BRIGHT(), [ 0, deck + 2.4, z - 2.3 ], [ 0, deck + 2.4, z + 2.3 ], 0.08, 8 );
		for ( const dz of [ - 1.2, 1.2 ] ) {

			for ( const s of [ - 1, 1 ] ) parts.box( DARK(), [ 0.4, 0.5, 0.35 ], [ s * 2.9, deck + 2.4, z + dz ] );
			ram( parts, 0.16, [ - 2.9, deck + 2.75, z + dz ], [ 2.9, deck + 2.75, z + dz ] );

		}

		// Handrail round the deckhouse roofs.
		railing( parts, [ - 3.55, 3.55 ], [ z - 2.45, z + 2.45 ], deck + 2.4, [ 0, 1, 2, 3 ], paint( 0xd9a01c ) );

	}

	for ( const s of [ - 1, 1 ] ) for ( const z of [ - h + 2.6, h - 2.6 ] ) bitt( parts, [ s * ( W / 2 - 1.3 ), deck, z ], false );
	return parts.build();

}

// A sectional barge of four 10 x 40 x 5 ft float units (the S-50 class) pinned side by side into a
// 40 ft square: grey non-skid decks, black sides, the locking connectors along the top of each
// seam, pad eyes at the corners and bitts at the four outside corners.
function sectionalBarge() {

	const parts = new Parts();
	const unit = [ 10 * FT, 5 * FT, 40 * FT ];
	const W = 4 * unit[ 0 ];
	const h = unit[ 2 ] / 2;
	const D = unit[ 1 ];
	const SIDE = HULL();
	const TOP = mat( 0x7f8184, { roughness: 0.95, metalness: 0.2 } );
	for ( let i = 0; i < 4; i ++ ) {

		const x = - W / 2 + unit[ 0 ] * ( i + 0.5 );
		parts.box( SIDE, [ unit[ 0 ] - 0.03, D - 0.02, unit[ 2 ] ], [ x, 0, 0 ] );
		parts.box( TOP, [ unit[ 0 ] - 0.07, 0.02, unit[ 2 ] - 0.04 ], [ x, D - 0.02, 0 ] );
		// Hatch covers and pad eyes on each unit.
		for ( const z of [ - h + 2.5, h - 2.5 ] ) parts.cylinder( DARK(), 0.3, 0.03, [ x, D, z ], 14 );
		for ( const dx of [ - 1.2, 1.2 ] ) for ( const z of [ - h + 0.5, h - 0.5 ] ) parts.box( DARK(), [ 0.05, 0.12, 0.18 ], [ x + dx, D, z ] );

	}

	// Top connectors across each seam: a latch plate every 10 ft.
	for ( let i = 1; i < 4; i ++ ) {

		const x = - W / 2 + unit[ 0 ] * i;
		for ( let z = - h + 1.5; z < h; z += 3.05 ) parts.box( mat( 0xd9a01c, { roughness: 0.5, metalness: 0.3 } ), [ 0.45, 0.08, 0.3 ], [ x, D, z ] );

	}

	for ( const s of [ - 1, 1 ] ) for ( const z of [ - h + 0.9, h - 0.9 ] ) bitt( parts, [ s * ( W / 2 - 0.6 ), D, z ] );
	return parts.build();

}

// A 60 x 30 ft spud barge, 6 ft deep with a raked bow, with a 30 t class long-reach excavator on
// timber crane mats working over the bow, chained down, and two 16 in pipe spuds 40 ft long in
// keepers on the stern, raised.
function excavatorBarge() {

	const parts = new Parts();
	const L = 60 * FT;
	const W = 30 * FT;
	const D = 6 * FT;
	const h = L / 2;
	bargeHull( parts, L, W, D, 1.5, 0 );
	const deck = D + 0.02;

	// Spud keepers on the stern and the spuds in them, with a hand winch each to raise them.
	const spudR = 8 * IN;
	for ( const s of [ - 1, 1 ] ) {

		const x = s * ( W / 2 - 1.0 );
		const z = h + spudR + 0.12;
		for ( const y of [ 0.5, D - 0.3 ] ) {

			parts.box( YELLOW(), [ 0.7, 0.3, 0.12 ], [ x, y, h + 0.06 ] );
			for ( const dx of [ - 1, 1 ] ) parts.box( YELLOW(), [ 0.1, 0.3, 2 * spudR + 0.24 ], [ x + dx * ( spudR + 0.1 ), y, z - 0.06 ] );
			parts.box( YELLOW(), [ 2 * spudR + 0.3, 0.3, 0.1 ], [ x, y, z + spudR + 0.07 ] );

		}

		parts.cylinder( DARK(), spudR, 40 * FT, [ x, 0.25, z ], 16 );
		parts.cylinder( YELLOW(), spudR + 0.01, 0.3, [ x, 0.25 + 40 * FT - 0.3, z ], 16 );
		parts.box( YELLOW(), [ 0.8, 0.6, 0.6 ], [ x, deck, h - 1.0 ] );
		parts.rod( DARK(), [ x - 0.35, deck + 0.75, h - 1.0 ], [ x + 0.35, deck + 0.75, h - 1.0 ], 0.22, 12 );
		parts.rod( BRIGHT(), [ x, deck + 0.95, h - 0.95 ], [ x, 40 * FT, z ], 0.012, 4 );

	}

	// Crane mats under the tracks, chain binders from the track frames to the deck.
	const mats = deck;
	for ( let i = 0; i < 4; i ++ ) parts.box( TIMBER(), [ 4.8, 0.3, 1.2 ], [ 0, mats, - 4.2 + i * 1.25 ] );
	for ( const s of [ - 1, 1 ] ) for ( const z of [ - 4.5, 0.2 ] ) parts.rod( DARK(), [ s * 1.6, deck + 0.75, z ], [ s * 2.9, deck, z + Math.sign( z + 2 ) * 0.9 ], 0.02, 4 );
	for ( const s of [ - 1, 1 ] ) for ( const z of [ - h + 1.6, - 0.5 ] ) bitt( parts, [ s * ( W / 2 - 0.7 ), deck, z ] );

	const group = parts.build();
	const excavator = longReach();
	excavator.position.set( 0, mats + 0.3, - 2.3 );
	group.add( excavator );
	return group;

}

// --- boats -------------------------------------------------------------------------------------

// An 80 ft harbour tug, 26 ft beam and 11 ft deep: the hull antifouling red below the waterline and
// black above, a pointed bow with a heavy rubber bow fender over the stem, a rubber D fender round
// the sheer and tyres down the sides, a bulwark, the white deckhouse with the raised wheelhouse
// glazed all round, mast and radar, twin stacks, the towing winch and H-bitt on the after deck.
function tugboat() {

	const parts = new Parts();
	const L = 80 * FT;
	const B = 26 * FT;
	const D = 11 * FT;
	const h = L / 2;
	const TRIM = paint( 0xa3262a );
	const CREAM = paint( 0xe9e3cf );

	// Plan of the hull at scale s across: a rounded square stern, parallel sides and a fine bow.
	const outline = ( s, inset = 0 ) => {

		const w = B / 2 * s - inset;
		const pts = [ [ - w + 0.8, h - inset ], [ w - 0.8, h - inset ], [ w, h - 1.2 - inset ], [ w, - h + 8.5 ] ];
		for ( let i = 1; i <= 8; i ++ ) {

			const a = i / 8 * Math.PI / 2;
			pts.push( [ w * Math.cos( a ), - h + 8.5 - ( 8.5 - inset ) * Math.sin( a ) ] );

		}

		for ( let i = 7; i >= 1; i -- ) {

			const a = i / 8 * Math.PI / 2;
			pts.push( [ - w * Math.cos( a ), - h + 8.5 - ( 8.5 - inset ) * Math.sin( a ) ] );

		}

		pts.push( [ - w, - h + 8.5 ], [ - w, h - 1.2 - inset ] );
		return pts;

	};

	plan( parts, RED_HULL(), outline( 0.7, 2.0 ), 0, 0.9 );
	plan( parts, RED_HULL(), outline( 0.92, 0.6 ), 0.9, 2.4 );
	plan( parts, HULL(), outline( 1 ), 2.4, D );
	plan( parts, DECK(), outline( 1, 0.15 ), D, D + 0.02 );
	// Bulwark round the deck, and the sheer fender just below it.
	plan( parts, TRIM, outline( 1 ), D, D + 0.85, [ outline( 1, 0.12 ) ] );
	const sheer = outline( 1.012 ).map( ( [ x, z ] ) => [ x, D - 0.15, z ] );
	parts.path( BLACK(), [ ...sheer, sheer[ 0 ] ], 0.16, 8 );

	// The bow fender over the stem: a thick rubber pudding round the forward 6 m.
	const bow = outline( 1.04 ).filter( ( [ , z ] ) => z < - h + 5.5 ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
	for ( const y of [ D - 0.55, D + 0.15 ] ) parts.path( RUBBER(), bow.map( ( [ x, z ] ) => [ x, y, z ] ), 0.38, 10 );

	// Tyres down the sides and round the stern.
	for ( const s of [ - 1, 1 ] ) {

		for ( const z of [ - 4, - 1, 2, 5, 8 ] ) parts.rod( BLACK(), [ s * ( B / 2 + 0.02 ), D - 1.0, z ], [ s * ( B / 2 + 0.32 ), D - 1.0, z ], 0.42, 14 );
		parts.rod( BLACK(), [ s * 2.2, D - 0.9, h + 0.02 ], [ s * 2.2, D - 0.9, h + 0.32 ], 0.42, 14 );

	}

	// Deckhouse, the boat deck on it, and the raised wheelhouse.
	const house = [ 6.0, 2.6, 10.5 ];
	const hz = - 1.4;
	parts.box( WHITE(), house, [ 0, D, hz ] );
	for ( const s of [ - 1, 1 ] ) for ( const z of [ - 4.5, - 2.2, 0.1, 2.4 ] ) parts.box( GLASS(), [ 0.02, 0.55, 0.9 ], [ s * ( house[ 0 ] / 2 + 0.01 ), D + 1.3, hz + z ] );
	parts.box( DARK(), [ 0.9, 1.9, 0.02 ], [ 2.0, D, hz + house[ 2 ] / 2 + 0.01 ] );
	const boat = D + house[ 1 ];
	parts.box( CREAM, [ house[ 0 ] + 0.6, 0.12, house[ 2 ] + 0.3 ], [ 0, boat, hz ] );
	railing( parts, [ - 3.3, 3.3 ], [ hz - 5.4, hz + 5.4 ], boat + 0.12, [ 1, 2, 3 ], WHITE() );
	const wh = boat + 0.12;
	const whz = hz - 2.6;
	parts.box( WHITE(), [ 5.2, 1.05, 4.2 ], [ 0, wh, whz ] );
	parts.box( GLASS(), [ 5.24, 1.05, 4.24 ], [ 0, wh + 1.05, whz ] );
	mullions( parts, WHITE(), [ 5.24, 1.05, 4.24 ], [ 0, wh + 1.05, whz ], 3 );
	parts.box( WHITE(), [ 5.8, 0.2, 4.8 ], [ 0, wh + 2.1, whz ] );
	const roof = wh + 2.3;

	// Mast with its towing lights and the radar on the wheelhouse roof.
	parts.rod( WHITE(), [ 0, roof, whz + 0.8 ], [ 0, roof + 3.2, whz + 0.8 ], 0.09, 8 );
	parts.rod( WHITE(), [ - 0.9, roof + 2.3, whz + 0.8 ], [ 0.9, roof + 2.3, whz + 0.8 ], 0.05, 6 );
	for ( const y of [ 1.6, 2.0, 2.9 ] ) parts.box( WHITE(), [ 0.16, 0.2, 0.16 ], [ 0, roof + y, whz + 0.62 ] );
	parts.box( DARK(), [ 1.9, 0.12, 0.25 ], [ 0, roof + 0.75, whz - 0.6 ] );
	parts.box( DARK(), [ 0.3, 0.45, 0.3 ], [ 0, roof + 0.3, whz - 0.6 ] );
	parts.sphere( WHITE(), 0.32, [ - 1.6, roof + 0.4, whz ], [ 12, 6 ] );

	// Twin stacks at the after end of the boat deck.
	for ( const x of [ - 1.9, 1.9 ] ) {

		parts.cylinder( CREAM, 0.3, 4.2, [ x, boat, hz + 3.6 ], 14 );
		parts.cylinder( BLACK(), 0.31, 0.5, [ x, boat + 4.2, hz + 3.6 ], 14 );

	}

	// Towing winch and the H-bitt on the after deck, a capstan and bitts on the foredeck.
	parts.box( DARK(), [ 2.8, 1.0, 1.4 ], [ 0, D, 5.9 ] );
	parts.rod( TRIM, [ - 1.1, D + 1.2, 5.9 ], [ 1.1, D + 1.2, 5.9 ], 0.55, 16 );
	parts.rod( BRIGHT(), [ - 1.0, D + 1.2, 5.9 ], [ 1.0, D + 1.2, 5.9 ], 0.42, 16 );
	for ( const x of [ - 0.9, 0.9 ] ) parts.cylinder( DARK(), 0.2, 1.3, [ x, D, 8.6 ], 12 );
	parts.rod( DARK(), [ - 1.3, D + 1.0, 8.6 ], [ 1.3, D + 1.0, 8.6 ], 0.16, 10 );
	parts.cylinder( DARK(), 0.35, 0.6, [ 0, D, - h + 6.0 ], 14 );
	for ( const s of [ - 1, 1 ] ) bitt( parts, [ s * 2.4, D + 0.02, - h + 7.5 ] );
	return parts.build();

}

// A 40 ft aluminium landing craft, 14 ft beam: the hull with a bow ramp, raised and leaning
// forward, on its hinge with the ramp wires from two posts, an open cargo deck, the wheelhouse
// aft glazed all round with a light bar and radar, rub rails, cleats and twin outboards.
function landingCraft() {

	const parts = new Parts();
	const L = 40 * FT;
	const B = 14 * FT;
	const h = L / 2;
	const side = 1.35;
	const floor = 0.5;
	const ALU = ALUMINIUM();
	const PLATE = mat( 0x9fa5aa, { roughness: 0.6, metalness: 0.5 } );
	// The hull's side profile: flat bottom, the forefoot raked up under the ramp.
	const profile = [ [ - h + 1.6, 0 ], [ h, 0 ], [ h, side ], [ - h, side ], [ - h, 0.55 ] ];
	parts.prism( ALU, [ [ - h + 1.6, 0 ], [ h, 0 ], [ h, floor ], [ - h, floor ], [ - h + 0.2, 0.55 * floor ] ], B - 0.1 );
	for ( const s of [ - 1, 1 ] ) parts.prism( ALU, profile, 0.06, s * ( B / 2 - 0.03 ) );
	// The transom across the stern and the cargo deck.
	parts.box( ALU, [ B - 0.1, side - floor, 0.06 ], [ 0, floor, h - 0.03 ] );
	parts.box( PLATE, [ B - 0.12, 0.02, L - 0.3 ], [ 0, floor, 0.1 ] );
	const deck = floor + 0.02;
	// Rub rails round the gunwale and lower down the sides.
	for ( const s of [ - 1, 1 ] ) for ( const y of [ side - 0.05, 0.55 ] ) parts.rod( BLACK(), [ s * ( B / 2 + 0.03 ), y, - h ], [ s * ( B / 2 + 0.03 ), y, h ], 0.05, 6 );
	parts.rod( BLACK(), [ - B / 2, side - 0.05, h + 0.03 ], [ B / 2, side - 0.05, h + 0.03 ], 0.05, 6 );

	// The bow ramp, raised and leaning 15° forward, with stiffeners on its face, and the posts
	// carrying the ramp wires.
	const lean = 15 * DEG;
	const rampL = 2.0;
	const hinge = [ 0, floor + 0.05, - h + 0.05 ];
	const top = [ 0, hinge[ 1 ] + Math.cos( lean ) * rampL, hinge[ 2 ] - Math.sin( lean ) * rampL ];
	const mid = [ 0, ( hinge[ 1 ] + top[ 1 ] ) / 2, ( hinge[ 2 ] + top[ 2 ] ) / 2 ];
	parts.block( ALU, [ B - 0.7, rampL, 0.08 ], mid, [ - lean, 0, 0 ] );
	for ( const x of [ - 1.5, - 0.5, 0.5, 1.5 ] ) parts.block( PLATE, [ 0.08, rampL - 0.1, 0.12 ], [ x, mid[ 1 ], mid[ 2 ] - 0.09 ], [ - lean, 0, 0 ] );
	parts.rod( DARK(), [ - B / 2 + 0.4, hinge[ 1 ], hinge[ 2 ] ], [ B / 2 - 0.4, hinge[ 1 ], hinge[ 2 ] ], 0.07, 8 );
	for ( const s of [ - 1, 1 ] ) {

		const x = s * ( B / 2 - 0.2 );
		parts.box( ALU, [ 0.15, 1.9, 0.15 ], [ x, side, - h + 1.2 ] );
		parts.rod( DARK(), [ x - s * 0.12, side + 1.8, - h + 1.2 ], [ x + s * 0.1, side + 1.8, - h + 1.2 ], 0.1, 10 );
		parts.rod( BRIGHT(), [ x, side + 1.8, - h + 1.1 ], [ s * ( B / 2 - 0.6 ), top[ 1 ] - 0.05, top[ 2 ] + 0.05 ], 0.012, 4 );

	}

	// Wheelhouse aft: glazed band, roof with light bar, radar and a nav light mast.
	const wz = h - 2.9;
	const house = [ B - 1.0, 2.1, 3.4 ];
	parts.box( WHITE(), [ house[ 0 ], 1.0, house[ 2 ] ], [ 0, deck, wz ] );
	parts.box( GLASS(), [ house[ 0 ] + 0.02, 0.85, house[ 2 ] + 0.02 ], [ 0, deck + 1.0, wz ] );
	mullions( parts, WHITE(), [ house[ 0 ] + 0.02, 0.85, house[ 2 ] + 0.02 ], [ 0, deck + 1.0, wz ], 3 );
	parts.box( WHITE(), [ house[ 0 ] + 0.3, 0.15, house[ 2 ] + 0.4 ], [ 0, deck + 1.85, wz ] );
	const roof = deck + 2.0;
	parts.box( DARK(), [ 1.4, 0.12, 0.15 ], [ 0, roof, wz - 1.5 ] );
	parts.cylinder( WHITE(), 0.3, 0.3, [ - 1.2, roof, wz ], 14 );
	parts.rod( WHITE(), [ 1.2, roof, wz + 0.5 ], [ 1.2, roof + 1.3, wz + 0.5 ], 0.04, 6 );
	parts.box( WHITE(), [ 0.12, 0.15, 0.12 ], [ 1.2, roof + 1.3, wz + 0.5 ] );

	// Cleats on the gunwales.
	for ( const s of [ - 1, 1 ] ) for ( const z of [ - h + 2.4, 0, h - 0.5 ] ) parts.box( STEEL(), [ 0.08, 0.06, 0.3 ], [ s * ( B / 2 - 0.12 ), side, z ] );

	// Twin outboards on the transom.
	for ( const x of [ - 0.75, 0.75 ] ) {

		parts.box( DARK(), [ 0.35, 0.3, 0.2 ], [ x, side - 0.35, h + 0.1 ] );
		parts.box( WHITE(), [ 0.55, 0.75, 0.75 ], [ x, side - 0.1, h + 0.42 ] );
		parts.box( BLACK(), [ 0.56, 0.05, 0.76 ], [ x, side - 0.08, h + 0.42 ] );
		parts.box( DARK(), [ 0.2, side - 0.25, 0.32 ], [ x, 0.15, h + 0.38 ] );
		parts.box( DARK(), [ 0.45, 0.03, 0.6 ], [ x, 0.32, h + 0.4 ] );
		parts.rod( DARK(), [ x, 0.18, h + 0.38 ], [ x, 0.18, h + 0.72 ], 0.11, 10 );
		parts.box( DARK(), [ 0.05, 0.14, 0.22 ], [ x, 0, h + 0.45 ] );

	}

	return parts.build();

}

// --- dredging ----------------------------------------------------------------------------------

// A portable 12 in cutter suction dredge, its 60 x 20 ft hull made of pontoons with the ladder well
// at the bow: the ladder raised nearly level with the suction pipe along it and the cutterhead on
// its end, the A-frame and the wires holding it up, the swing winches, the lever room raised on
// the foredeck looking down the ladder, the engine and pump house with its stack, the discharge
// pipe out over the stern to a ball joint, and the two pipe spuds in their keepers at the stern.
function cutterDredge() {

	const parts = new Parts();
	const L = 60 * FT;
	const W = 20 * FT;
	const D = 5 * FT;
	const h = L / 2;
	const well = 1.5;
	const wellEnd = - h + 7.5;
	const BODY = paint( 0xe08a1e );
	const HOUSE = WHITE();

	// Hull: the pontoons either side of the ladder well, the main hull behind it.
	const side = ( W - well ) / 2;
	for ( const s of [ - 1, 1 ] ) {

		parts.box( HULL(), [ side, D, wellEnd + h ], [ s * ( well / 2 + side / 2 ), 0, ( - h + wellEnd ) / 2 ] );
		parts.box( DECK(), [ side - 0.02, 0.02, wellEnd + h - 0.02 ], [ s * ( well / 2 + side / 2 ), D, ( - h + wellEnd ) / 2 ] );

	}

	parts.box( HULL(), [ W, D, h - wellEnd ], [ 0, 0, ( wellEnd + h ) / 2 ] );
	parts.box( DECK(), [ W - 0.02, 0.02, h - wellEnd - 0.02 ], [ 0, D, ( wellEnd + h ) / 2 ] );
	for ( const s of [ - 1, 1 ] ) parts.rod( BLACK(), [ s * ( W / 2 + 0.03 ), D - 0.2, - h ], [ s * ( W / 2 + 0.03 ), D - 0.2, h ], 0.07, 6 );
	const deck = D + 0.02;

	// The ladder: a box girder from its trunnions at the back of the well out past the bow, with the
	// suction pipe along its top, the cutter motor and the cutterhead at its end. It's hoisted for
	// moving, so it rises a few degrees toward the bow and the cutterhead clears the keel.
	const hinge = new Vector3( 0, 1.05, wellEnd - 0.4 );
	const ladderL = 16.0;
	const slope = 3 * DEG;
	const dir = new Vector3( 0, Math.sin( slope ), - Math.cos( slope ) );
	const end = hinge.clone().addScaledVector( dir, ladderL );
	const LADDER = BODY;
	parts.block( LADDER, [ 1.1, 0.75, ladderL ], hinge.clone().addScaledVector( dir, ladderL / 2 ).toArray(), [ slope, 0, 0 ] );
	for ( const s of [ - 1, 1 ] ) parts.rod( DARK(), [ s * 0.75, hinge.y, hinge.z ], [ s * 0.55, hinge.y, hinge.z ], 0.25, 12 );
	const pipeUp = new Vector3( 0, 0.55, 0 );
	parts.rod( DARK(), hinge.clone().add( pipeUp ).toArray(), end.clone().add( pipeUp ).addScaledVector( dir, - 0.8 ).toArray(), 0.17, 12 );
	parts.path( DARK(), [ hinge.clone().add( pipeUp ).toArray(), [ 0, hinge.y + 0.55, hinge.z + 1.0 ], [ 0, deck + 0.4, hinge.z + 2.2 ] ], 0.17, 12 );
	parts.box( DARK(), [ 0.9, 0.7, 1.2 ], [ 0, end.y + 0.3, end.z + 1.1 ] );
	// The cutterhead: a hub and five helical arms closing to the nose, with a ring at the back.
	const nose = end.clone().addScaledVector( dir, 1.4 );
	parts.rod( DARK(), end.toArray(), nose.toArray(), [ 0.18, 0.1 ], 10 );
	parts.rod( BODY, end.clone().addScaledVector( dir, - 0.05 ).toArray(), end.clone().addScaledVector( dir, 0.12 ).toArray(), 0.62, 18 );
	for ( let a = 0; a < 5; a ++ ) {

		const arm = [];
		for ( let i = 0; i <= 6; i ++ ) {

			const t = i / 6;
			const r = 0.6 * ( 1 - t ) + 0.1 * t;
			const angle = a / 5 * Math.PI * 2 + t * 1.1;
			arm.push( end.clone().addScaledVector( dir, t * 1.4 ).add( new Vector3( Math.cos( angle ) * r, Math.sin( angle ) * r, 0 ) ).toArray() );

		}

		parts.path( DARK(), arm, 0.05, 6 );

	}

	// A-frame over the well, its backstays, and the ladder wires down from the sheave at its top.
	const apex = [ 0, deck + 4.2, - h + 2.2 ];
	for ( const s of [ - 1, 1 ] ) {

		parts.rod( BODY, [ s * ( well / 2 + 0.6 ), deck, - h + 0.8 ], [ s * 0.4, apex[ 1 ], apex[ 2 ] ], 0.11, 8 );
		parts.rod( BODY, [ s * ( well / 2 + 0.6 ), deck, - h + 7.0 ], [ s * 0.4, apex[ 1 ], apex[ 2 ] ], 0.09, 8 );

	}

	parts.rod( BODY, [ - 0.5, apex[ 1 ], apex[ 2 ] ], [ 0.5, apex[ 1 ], apex[ 2 ] ], 0.12, 8 );
	parts.rod( DARK(), [ - 0.15, apex[ 1 ] - 0.25, apex[ 2 ] ], [ 0.15, apex[ 1 ] - 0.25, apex[ 2 ] ], 0.3, 14 );
	const lift = hinge.clone().addScaledVector( dir, hinge.z - apex[ 2 ] );
	for ( const x of [ - 0.12, 0.12 ] ) parts.rod( BRIGHT(), [ x, apex[ 1 ] - 0.3, apex[ 2 ] ], [ x, lift.y + 0.75, lift.z ], 0.015, 4 );
	parts.box( DARK(), [ 1.2, 0.15, 0.5 ], [ 0, lift.y + 0.72, lift.z ] );

	// Swing winches either side of the well, their wires led forward to fairleads at the bow.
	for ( const s of [ - 1, 1 ] ) {

		const x = s * ( well / 2 + side / 2 );
		parts.box( BODY, [ 1.2, 0.5, 0.9 ], [ x, deck, - h + 5.0 ] );
		parts.rod( DARK(), [ x - 0.5, deck + 0.75, - h + 5.0 ], [ x + 0.5, deck + 0.75, - h + 5.0 ], 0.3, 12 );
		parts.cylinder( DARK(), 0.18, 0.4, [ x, deck, - h + 0.6 ], 10 );

	}

	// Lever room, raised on its pedestal on the foredeck, looking down the ladder.
	const lz = wellEnd + 1.8;
	parts.box( BODY, [ 2.2, 1.2, 2.2 ], [ 0, deck, lz ] );
	parts.box( HOUSE, [ 2.6, 2.3, 2.6 ], [ 0, deck + 1.2, lz ] );
	parts.box( GLASS(), [ 2.3, 1.0, 0.02 ], [ 0, deck + 2.3, lz - 1.31 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( GLASS(), [ 0.02, 1.0, 2.0 ], [ s * 1.31, deck + 2.3, lz ] );
	parts.box( BODY, [ 2.9, 0.12, 2.9 ], [ 0, deck + 3.5, lz ] );
	railing( parts, [ - 1.3, 1.3 ], [ lz + 1.3, lz + 2.6 ], deck + 1.2, [ 1, 2, 3 ], BODY );

	// Engine and pump house with its stack and vents.
	const ez = 3.2;
	parts.box( HOUSE, [ 4.6, 2.5, 7.0 ], [ 0, deck, ez ] );
	parts.box( BODY, [ 4.7, 0.15, 7.1 ], [ 0, deck + 2.5, ez ] );
	for ( const s of [ - 1, 1 ] ) for ( const z of [ - 2.2, 0, 2.2 ] ) parts.box( DARK(), [ 0.02, 0.8, 1.2 ], [ s * 2.31, deck + 1.0, ez + z ] );
	parts.box( DARK(), [ 1.0, 2.0, 0.02 ], [ 1.4, deck, ez - 3.51 ] );
	parts.cylinder( DARK(), 0.18, 2.8, [ - 1.4, deck + 2.65, ez + 2.0 ], 12 );

	// Discharge pipe out of the pump house aft over the stern to the ball joint.
	const py = deck + 0.5;
	parts.path( DARK(), [ [ 0, py, ez + 3.5 ], [ 0, py, h - 0.2 ], [ 0, py - 0.3, h + 0.6 ] ], 0.17, 12 );
	parts.sphere( DARK(), 0.32, [ 0, py - 0.35, h + 0.75 ], [ 14, 8 ] );
	parts.rod( DARK(), [ 0, py - 0.4, h + 0.9 ], [ 0, py - 0.5, h + 1.5 ], 0.17, 12 );
	for ( const z of [ ez + 4.6, h - 0.6 ] ) parts.box( DARK(), [ 0.5, 0.33, 0.3 ], [ 0, deck, z ] );

	// The spuds in their keepers on the stern corners, raised, with the spud hoist ram beside each.
	const spudR = 7 * IN;
	const spudL = 36 * FT;
	for ( const s of [ - 1, 1 ] ) {

		const x = s * ( W / 2 - 0.8 );
		const z = h + spudR + 0.12;
		for ( const y of [ 0.4, D - 0.3 ] ) {

			for ( const dx of [ - 1, 1 ] ) parts.box( BODY, [ 0.1, 0.3, 2 * spudR + 0.24 ], [ x + dx * ( spudR + 0.1 ), y, z - 0.06 ] );
			parts.box( BODY, [ 2 * spudR + 0.3, 0.3, 0.1 ], [ x, y, z + spudR + 0.07 ] );

		}

		parts.cylinder( DARK(), spudR, spudL, [ x, 0.3, z ], 16 );
		parts.cylinder( BODY, spudR + 0.01, 0.3, [ x, 0.3 + spudL - 0.3, z ], 16 );
		ram( parts, 0.09, [ x - s * 0.5, deck, h - 0.4 ], [ x - s * 0.5, deck + 3.2, h - 0.4 ] );
		parts.box( BODY, [ 0.7, 0.12, 0.15 ], [ x - s * 0.25, deck + 3.2, h - 0.15 ] );

	}

	railing( parts, [ - W / 2 + 0.15, W / 2 - 0.15 ], [ wellEnd + 4.0, h - 0.2 ], deck, [ 1, 3 ], BODY );
	return parts.build();

}

// A 100 ft section of 12 in HDPE dredge discharge pipe (12.75 in outside) afloat on four saddles of
// paired 24 in x 8 ft pontoon floats 25 ft apart, with steel straps over the pipe and a flange
// with its backing ring at each end. It runs along z, so a row strings sections end to end.
function dredgePipeline() {

	const parts = new Parts();
	const L = 100 * FT;
	const r = 12.75 / 2 * IN;
	const floatR = 12 * IN;
	const floatL = 8 * FT;
	const y = floatR;
	const PIPE = mat( 0x1b1c1d, { roughness: 0.55 } );
	const FLOAT = mat( 0xe8721c, { roughness: 0.6 } );
	parts.rod( PIPE, [ 0, y, - L / 2 + 0.06 ], [ 0, y, L / 2 - 0.06 ], r, 24 );
	for ( const s of [ - 1, 1 ] ) {

		parts.rod( PIPE, [ 0, y, s * ( L / 2 - 0.06 ) ], [ 0, y, s * ( L / 2 - 0.02 ) ], r + 0.05, 24 );
		parts.rod( STEEL(), [ 0, y, s * ( L / 2 - 0.1 ) ], [ 0, y, s * ( L / 2 - 0.06 ) ], r + 0.09, 24 );

	}

	for ( const zf of [ - 37.5, - 12.5, 12.5, 37.5 ] ) {

		const z = zf * FT;
		for ( const s of [ - 1, 1 ] ) {

			const x = s * ( r + floatR + 0.03 );
			parts.rod( FLOAT, [ x, y, z - floatL / 2 + 0.15 ], [ x, y, z + floatL / 2 - 0.15 ], floatR, 18 );
			for ( const e of [ - 1, 1 ] ) parts.rod( FLOAT, [ x, y, z + e * ( floatL / 2 - 0.15 ) ], [ x, y, z + e * floatL / 2 ], [ floatR, floatR * 0.6 ], 18 );

		}

		// The saddle: a cross channel over the floats at each end, and a strap over the pipe.
		for ( const dz of [ - 0.9, 0.9 ] ) {

			parts.box( GALVANISED(), [ 2 * ( r + 2 * floatR ) + 0.1, 0.1, 0.12 ], [ 0, 2 * floatR - 0.02, z + dz ] );
			parts.box( GALVANISED(), [ 0.08, 2 * floatR, 0.1 ], [ - r - 2 * floatR - 0.07, 0.08, z + dz ] );
			parts.box( GALVANISED(), [ 0.08, 2 * floatR, 0.1 ], [ r + 2 * floatR + 0.07, 0.08, z + dz ] );

		}

		parts.rod( GALVANISED(), [ 0, y + r + 0.015, z - 0.06 ], [ 0, y + r + 0.015, z + 0.06 ], 0.03, 4 );
		parts.rod( GALVANISED(), [ 0, y, z - 0.06 ], [ 0, y, z + 0.06 ], r + 0.012, 20, true );

	}

	return parts.build();

}

// --- waterfront structures -----------------------------------------------------------------------

// A 7-pile timber dolphin standing 16 ft out of the water: a plumb king pile in the middle and six
// battered piles leaning in to meet it, 14 in creosoted piles, bound together near the top with
// turns of galvanised wire rope, the king pile cut a little higher, and a white dayboard.
function timberDolphin() {

	const parts = new Parts();
	const WOOD = mat( 0x4b3a2b, { roughness: 0.95 } );
	const TOP = mat( 0x7e6448, { roughness: 0.95 } );
	const butt = 7 * IN;
	const tip = 6.2 * IN;
	const king = 16 * FT;
	const outer = king - 0.35;
	const apart = butt + tip - 0.01;
	const batter = 1 / 7;
	const at = ( a, y ) => {

		const r = apart + ( outer - y ) * batter;
		return [ Math.cos( a ) * r, y, Math.sin( a ) * r ];

	};

	parts.rod( WOOD, [ 0, 0, 0 ], [ 0, king, 0 ], [ butt, tip ], 14 );
	parts.cylinder( TOP, tip - 0.005, 0.01, [ 0, king, 0 ], 14 );
	const angles = [ 0, 1, 2, 3, 4, 5 ].map( i => ( i + 0.5 ) / 6 * Math.PI * 2 );
	for ( const a of angles ) {

		parts.rod( WOOD, at( a, 0 ), at( a, outer ), [ butt, tip ], 12 );
		parts.cylinder( TOP, tip - 0.01, 0.01, at( a, outer ), 12 );

	}

	// Turns of wire rope round the outside of the cluster.
	const WIRE = GALVANISED();
	for ( let i = 0; i < 7; i ++ ) {

		const y = outer - 0.7 + i * 0.045;
		const loop = angles.map( a => {

			const [ x, , z ] = at( a, y );
			const k = 1 + ( tip + 0.025 ) / Math.hypot( x, z );
			return [ x * k, y, z * k ];

		} );
		parts.path( WIRE, [ ...loop, loop[ 0 ] ], 0.018, 5, false );

	}

	// A dayboard facing the channel (-Z) on the king pile.
	const board = drawn( 'marine-dayboard', [ 128, 128 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#f2f1ec';
		ctx.fillRect( 0, 0, w, h );
		ctx.strokeStyle = '#1d1f21';
		ctx.lineWidth = 10;
		ctx.strokeRect( 5, 5, w - 10, h - 10 );
		ctx.fillStyle = '#e07b16';
		ctx.beginPath();
		ctx.moveTo( w / 2, 18 );
		ctx.lineTo( w - 18, h / 2 );
		ctx.lineTo( w / 2, h - 18 );
		ctx.lineTo( 18, h / 2 );
		ctx.closePath();
		ctx.fill();

	} );
	const [ , , frontZ ] = at( - Math.PI / 2, king - 2.1 );
	parts.box( board, [ 0.6, 0.6, 0.02 ], [ 0, king - 2.4, frontZ - tip - 0.03 ] );
	return parts.build();

}

// A 40 x 10 ft floating work dock with a 30 ft aluminium gangway down to it from a concrete
// abutment on the bank: the dock's black float drums, timber frame and deck, rubbing strip, cleats
// and the hoops round its two steel guide piles; the gangway's two trusses with handrails, its
// tread deck, hinge at the top and rollers on the dock at the foot.
function workDock() {

	const parts = new Parts();
	const DW = 40 * FT;
	const DL = 10 * FT;
	const dz = - 4.6;
	const freeboard = 0.55;
	const WOOD = mat( 0x9b7b55, { roughness: 0.95 } );
	const FRAME = mat( 0x6e5640, { roughness: 0.95 } );

	// The dock: floats, timber frame, deck boards and the rubbing strip round it.
	for ( let i = 0; i < 6; i ++ ) for ( const z of [ - 0.75, 0.75 ] ) parts.box( BLACK(), [ 1.8, 0.36, 1.2 ], [ - DW / 2 + 1.0 + i * 2.04, 0, dz + z ] );
	parts.box( FRAME, [ DW, 0.2, DL ], [ 0, 0.33, dz ] );
	for ( let x = - DW / 2 + 0.08; x < DW / 2; x += 0.15 ) parts.box( WOOD, [ 0.135, 0.03, DL - 0.02 ], [ x + 0.0675, freeboard - 0.03, dz ] );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( FRAME, [ DW + 0.1, 0.25, 0.05 ], [ 0, 0.3, dz + s * ( DL / 2 + 0.025 ) ] );
		parts.box( FRAME, [ 0.05, 0.25, DL + 0.1 ], [ s * ( DW / 2 + 0.025 ), 0.3, dz ] );
		for ( const x of [ - DW / 2 + 0.5, 0, DW / 2 - 0.5 ] ) parts.box( GALVANISED(), [ 0.3, 0.06, 0.07 ], [ x, freeboard, dz + s * ( DL / 2 - 0.12 ) ] );

	}

	parts.rod( RUBBER(), [ - DW / 2, 0.42, dz - DL / 2 - 0.08 ], [ DW / 2, 0.42, dz - DL / 2 - 0.08 ], 0.06, 8 );

	// Guide piles at the outer corners and the hoops round them.
	const pileR = 6.375 * IN;
	for ( const s of [ - 1, 1 ] ) {

		const p = [ s * ( DW / 2 - 1.5 ), dz - DL / 2 - pileR - 0.12 ];
		parts.cylinder( GALVANISED(), pileR, 4.5, [ p[ 0 ], 0, p[ 1 ] ], 16 );
		parts.cylinder( BLACK(), pileR + 0.005, 0.02, [ p[ 0 ], 4.5, p[ 1 ] ], 16 );
		ring( parts, STEEL(), pileR + 0.08, 0.035, [ p[ 0 ], freeboard - 0.05, p[ 1 ] ], [ Math.PI / 2, 0, 0 ], [ 20, 6 ] );
		for ( const dx of [ - 0.25, 0.25 ] ) parts.box( STEEL(), [ 0.08, 0.12, 0.3 ], [ p[ 0 ] + dx, freeboard - 0.12, p[ 1 ] + pileR + 0.05 ] );

	}

	// Concrete abutment on the bank and the gangway from it down onto the dock.
	const GL = 30 * FT;
	const GW = 4 * FT;
	const footZ = dz + DL / 2 - 1.0;
	const bank = 1.6;
	const run = Math.sqrt( GL * GL - ( bank + 0.15 - freeboard - 0.12 ) ** 2 );
	const topZ = footZ + run;
	parts.box( CONCRETE(), [ GW + 1.2, bank, 1.8 ], [ 0, 0, topZ + 0.6 ] );
	const foot = new Vector3( 0, freeboard + 0.12, footZ );
	const head = new Vector3( 0, bank + 0.15, topZ );
	const along = head.clone().sub( foot ).normalize();
	const pitch = Math.atan2( along.y, along.z );
	const centre = foot.clone().lerp( head, 0.5 );
	parts.block( ALUMINIUM(), [ GW, 0.05, GL ], centre.toArray(), [ - pitch, 0, 0 ] );
	for ( let i = 0; i <= 30; i ++ ) {

		const p = foot.clone().lerp( head, i / 30 );
		parts.block( mat( 0x9fa5aa, { roughness: 0.6, metalness: 0.5 } ), [ GW - 0.1, 0.025, 0.04 ], [ 0, p.y + 0.035, p.z ], [ - pitch, 0, 0 ] );

	}

	for ( const s of [ - 1, 1 ] ) {

		const x = s * GW / 2;
		const lift = y => new Vector3( x, y, 0 );
		const bottom = [ foot.clone().add( lift( 0.1 ) ), head.clone().add( lift( 0.1 ) ) ];
		const rail = [ foot.clone().add( lift( 1.07 ) ), head.clone().add( lift( 1.07 ) ) ];
		parts.rod( ALUMINIUM(), bottom[ 0 ].toArray(), bottom[ 1 ].toArray(), 0.05, 8 );
		parts.rod( ALUMINIUM(), rail[ 0 ].toArray(), rail[ 1 ].toArray(), 0.03, 8 );
		parts.rod( ALUMINIUM(), foot.clone().add( lift( 0.58 ) ).toArray(), head.clone().add( lift( 0.58 ) ).toArray(), 0.02, 6 );
		const bays = 8;
		for ( let i = 0; i <= bays; i ++ ) {

			const a = bottom[ 0 ].clone().lerp( bottom[ 1 ], i / bays );
			parts.rod( ALUMINIUM(), a.toArray(), rail[ 0 ].clone().lerp( rail[ 1 ], i / bays ).toArray(), 0.022, 6 );
			if ( i < bays ) parts.rod( ALUMINIUM(), a.toArray(), rail[ 0 ].clone().lerp( rail[ 1 ], ( i + 1 ) / bays ).addScaledVector( new Vector3( 0, 1, 0 ), - 0.45 ).toArray(), 0.018, 6 );

		}

	}

	// Hinge plates at the top, rollers at the foot on a transition plate on the dock.
	parts.rod( DARK(), [ - GW / 2 - 0.1, head.y + 0.05, head.z ], [ GW / 2 + 0.1, head.y + 0.05, head.z ], 0.07, 8 );
	parts.box( STEEL(), [ GW + 0.4, 0.04, 0.5 ], [ 0, bank, head.z + 0.05 ] );
	for ( const s of [ - 1, 1 ] ) parts.rod( RUBBER(), [ s * ( GW / 2 - 0.15 ), freeboard + 0.08, foot.z ], [ s * ( GW / 2 + 0.05 ), freeboard + 0.08, foot.z ], 0.08, 10 );
	parts.box( STEEL(), [ GW + 0.3, 0.012, 1.3 ], [ 0, freeboard, foot.z - 0.2 ] );
	parts.block( ALUMINIUM(), [ GW, 0.03, 0.6 ], [ 0, freeboard + 0.06, foot.z - 0.3 ], [ 0.17, 0, 0 ] );
	return parts.build();

}

// A lighted yellow special-mark buoy of the foam-filled plastic kind marking a work zone: a 4 ft
// float with a reflective band, the tower on it with the LED lantern and its solar panels on top,
// a yellow X topmark, the radar reflector, and the mooring eye with a length of chain underneath.
function buoy() {

	const parts = new Parts();
	const BODY = paint( 0xf0c21a );
	const r = 2 * FT;
	parts.cylinder( DARK(), 0.18, 0.1, [ 0, 0, 0 ], 12 );
	parts.cylinder( BODY, r, 0.25, [ 0, 0.1, 0 ], 24, r * 0.7 );
	parts.cylinder( BODY, r * 0.7, 0.25, [ 0, 0.1, 0 ], 24, r );
	parts.cylinder( BODY, r, 0.45, [ 0, 0.35, 0 ], 24 );
	parts.cylinder( WHITE(), r + 0.005, 0.08, [ 0, 0.55, 0 ], 24 );
	parts.cylinder( BODY, r - 0.12, 0.05, [ 0, 0.8, 0 ], 24 );
	// Mooring eye under the float and a few links of chain lying out from it.
	parts.rod( DARK(), [ 0, 0.06, - 0.2 ], [ 0, 0.06, 0.2 ], 0.03, 6 );
	for ( let i = 0; i < 6; i ++ ) ring( parts, DARK(), 0.05, 0.012, [ 0, 0.062, 0.25 + i * 0.09 ], [ 0, i % 2 ? Math.PI / 2 : 0, Math.PI / 2 ], [ 10, 4 ] );

	// Tower: four legs closing in, rings round it, the lantern and solar panels on top.
	const base = 0.85;
	const tower = 0.55;
	const legs = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ];
	for ( const [ sx, sz ] of legs ) parts.rod( BODY, [ sx * 0.3, base, sz * 0.3 ], [ sx * 0.14, base + tower, sz * 0.14 ], 0.025, 6 );
	for ( const t of [ 0.35, 1 ] ) {

		const k = 0.3 + ( 0.14 - 0.3 ) * t;
		const pts = legs.map( ( [ sx, sz ] ) => [ sx * k, base + tower * t, sz * k ] );
		parts.path( BODY, [ ...pts, pts[ 0 ] ], 0.02, 5, false );

	}

	const top = base + tower;
	parts.box( BODY, [ 0.36, 0.03, 0.36 ], [ 0, top, 0 ] );
	// The solar panels round the lantern's base, leaning out 30° to the sun; the lantern stands on a
	// short post above them so its amber lens shows all round.
	for ( let i = 0; i < 4; i ++ ) {

		const [ sx, sz ] = [ Math.sin( i * Math.PI / 2 ), - Math.cos( i * Math.PI / 2 ) ];
		_m.makeRotationFromEuler( _e.set( - 30 * DEG, - i * Math.PI / 2, 0, 'YXZ' ) );
		parts.block( mat( 0x1d2c44, { roughness: 0.3, metalness: 0.4 } ), [ 0.22, 0.17, 0.015 ], [ sx * 0.13, top + 0.11, sz * 0.13 ], new Euler().setFromRotationMatrix( _m ).toArray().slice( 0, 3 ) );

	}

	parts.cylinder( BODY, 0.05, 0.2, [ 0, top + 0.03, 0 ], 10 );
	parts.cylinder( DARK(), 0.08, 0.03, [ 0, top + 0.21, 0 ], 12 );
	parts.cylinder( mat( 0xffd25a, { roughness: 0.2, emissive: 0xd9a400, emissiveIntensity: 0.7 } ), 0.07, 0.14, [ 0, top + 0.24, 0 ], 12 );
	parts.cylinder( DARK(), 0.08, 0.03, [ 0, top + 0.38, 0 ], 12 );
	// X topmark on a short staff above the lantern.
	parts.rod( BODY, [ 0, top + 0.41, 0 ], [ 0, top + 0.52, 0 ], 0.015, 5 );
	for ( const a of [ 45, - 45 ] ) parts.block( BODY, [ 0.07, 0.4, 0.02 ], [ 0, top + 0.69, 0 ], [ 0, 0, a * DEG ] );
	// Radar reflector clamped on the tower.
	parts.block( BRIGHT(), [ 0.16, 0.16, 0.16 ], [ 0, base + 0.3, 0 ], [ 0.6, 0.78, 0 ] );
	return parts.build();

}

// A 10 ft length of concrete wharf edge with a 10 ft face to the water: the deck and its cope with
// a steel edge angle and yellow safety line, a 50 t tee-head bollard, and a cone fender on the
// face with its steel frontal panel faced in UHMW pads, weight and tension chains; a galvanised
// ladder recessed in the face beside it.
function wharfEdge() {

	const parts = new Parts();
	const L = 10 * FT;
	const H = 10 * FT;
	const depth = 3.0;
	const BOLLARD = mat( 0x24272a, { roughness: 0.6, metalness: 0.4 } );
	const LINE = paint( 0xe8b51c );
	parts.box( CONCRETE(), [ L, H, depth ], [ 0, 0, depth / 2 ] );
	parts.box( mat( 0x8f8b83, { roughness: 1 } ), [ L, 0.25, depth ], [ 0, H, depth / 2 ] );
	const deck = H + 0.25;
	parts.box( STEEL(), [ L, 0.01, 0.12 ], [ 0, deck, 0.06 ] );
	parts.box( STEEL(), [ L, 0.12, 0.01 ], [ 0, deck - 0.12, - 0.005 ] );
	parts.box( LINE, [ L, 0.006, 0.15 ], [ 0, deck, 0.32 ] );
	// Joint lines at each end of the face.
	for ( const s of [ - 1, 1 ] ) parts.box( DARK(), [ 0.02, H, 0.01 ], [ s * ( L / 2 - 0.01 ), 0, - 0.004 ] );

	// Tee-head bollard set back from the edge.
	const bz = 0.85;
	const bx = - 0.6;
	parts.box( BOLLARD, [ 0.6, 0.04, 0.6 ], [ bx, deck, bz ] );
	parts.cylinder( BOLLARD, 0.17, 0.45, [ bx, deck + 0.04, bz ], 18, 0.15 );
	parts.rod( BOLLARD, [ bx, deck + 0.42, bz - 0.3 ], [ bx, deck + 0.42, bz + 0.3 ], 0.1, 14 );
	parts.cylinder( BOLLARD, 0.2, 0.08, [ bx, deck + 0.44, bz ], 18 );
	for ( let i = 0; i < 4; i ++ ) parts.cylinder( BOLLARD, 0.025, 0.03, [ bx + Math.cos( i * Math.PI / 2 + 0.8 ) * 0.24, deck + 0.04, bz + Math.sin( i * Math.PI / 2 + 0.8 ) * 0.24 ], 6 );

	// The cone fender: base flange on the face, the rubber cone, the steel frontal panel and its pads.
	const fy = 1.9;
	const fx = - 0.3;
	const cone = 0.8;
	parts.rod( DARK(), [ fx, fy, 0 ], [ fx, fy, - 0.05 ], 0.55, 18 );
	parts.rod( RUBBER(), [ fx, fy, - 0.05 ], [ fx, fy, - cone ], [ 0.5, 0.33 ], 18 );
	const PANEL = paint( 0x2f4f7a );
	const panel = [ 1.6, 2.0 ];
	const pz = - cone - 0.12;
	parts.box( PANEL, [ panel[ 0 ], panel[ 1 ], 0.24 ], [ fx, fy - panel[ 1 ] / 2, pz ] );
	for ( let i = 0; i < 3; i ++ ) for ( let j = 0; j < 2; j ++ ) parts.box( mat( 0xe6e3da, { roughness: 0.5 } ), [ 0.6, 0.52, 0.05 ], [ fx - 0.37 + j * 0.74, fy - 0.95 + i * 0.62, pz - 0.145 ] );
	// Weight chains from the top of the panel up to the cope, tension chains down to the face.
	for ( const s of [ - 1, 1 ] ) {

		parts.rod( GALVANISED(), [ fx + s * 0.6, fy + panel[ 1 ] / 2, pz ], [ fx + s * 0.6, H - 0.3, - 0.02 ], 0.025, 5 );
		parts.rod( GALVANISED(), [ fx + s * 0.6, fy - panel[ 1 ] / 2 + 0.05, pz ], [ fx + s * 0.3, fy - 1.6, - 0.02 ], 0.025, 5 );
		parts.box( DARK(), [ 0.12, 0.12, 0.04 ], [ fx + s * 0.6, H - 0.36, - 0.02 ] );

	}

	// Ladder in its recess at the right of the face.
	const lx = 1.05;
	parts.box( mat( 0x8a8680, { roughness: 1 } ), [ 0.6, H, 0.01 ], [ lx, 0, - 0.001 ] );
	for ( const s of [ - 1, 1 ] ) parts.rod( GALVANISED(), [ lx + s * 0.22, 0.2, - 0.1 ], [ lx + s * 0.22, deck + 0.9, - 0.1 ], 0.025, 6 );
	for ( const s of [ - 1, 1 ] ) parts.path( GALVANISED(), [ [ lx + s * 0.22, deck + 0.9, - 0.1 ], [ lx + s * 0.22, deck + 0.9, 0.25 ], [ lx + s * 0.22, deck, 0.25 ] ], 0.025, 6 );
	for ( let y = 0.4; y < H; y += 0.3 ) parts.rod( GALVANISED(), [ lx - 0.22, y, - 0.1 ], [ lx + 0.22, y, - 0.1 ], 0.016, 5 );
	return parts.build();

}

// --- safety and diving ---------------------------------------------------------------------------

// A life ring station: a 4 x 4 post with a sign on top, the 30 in orange ring buoy on its bracket
// with reflective bands, and the coiled throw line hanging on a hook beside it.
function lifeRing() {

	const parts = new Parts();
	const POST = mat( 0x8c6c48, { roughness: 0.95 } );
	const ORANGE = mat( 0xf05a1a, { roughness: 0.6 } );
	const post = 3.5 * IN;
	const height = 2.0;
	parts.box( POST, [ post, height, post ], [ 0, 0, 0 ] );
	parts.box( POST, [ post + 0.02, 0.02, post + 0.02 ], [ 0, height, 0 ] );
	parts.cylinder( CONCRETE(), 0.16, 0.05, [ 0, 0, 0 ], 12 );

	// Sign on the post's front above the ring.
	const sign = drawn( 'life-ring-sign', [ 256, 128 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#f4f3ee';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#c0281f';
		ctx.fillRect( 0, 0, w, 36 );
		ctx.fillStyle = '#ffffff';
		ctx.font = 'bold 26px sans-serif';
		ctx.textAlign = 'center';
		ctx.fillText( 'WATER SAFETY', w / 2, 28 );
		ctx.fillStyle = '#1d1f21';
		ctx.font = 'bold 40px sans-serif';
		ctx.fillText( 'LIFE RING', w / 2, 82 );
		ctx.font = '18px sans-serif';
		ctx.fillText( 'FOR EMERGENCY USE ONLY', w / 2, 112 );

	} );
	parts.box( sign, [ 0.5, 0.25, 0.01 ], [ 0, height - 0.3, - post / 2 - 0.006 ] );

	// The ring on its bracket: a 30 in ring buoy, 18 in inside, with four reflective bands.
	const R = 12 * IN;
	const tube = 3 * IN;
	const cy = 1.15;
	const cz = - post / 2 - tube - 0.03;
	ring( parts, ORANGE, R, tube, [ 0, cy, cz ], [ 0, 0, 0 ], [ 28, 10 ] );
	for ( let i = 0; i < 4; i ++ ) {

		const a = ( i + 0.5 ) * Math.PI / 2;
		const c = [ Math.cos( a ) * R, cy + Math.sin( a ) * R, cz ];
		parts.rod( WHITE(), [ c[ 0 ] - Math.sin( a ) * 0.04, c[ 1 ] + Math.cos( a ) * 0.04, cz ], [ c[ 0 ] + Math.sin( a ) * 0.04, c[ 1 ] - Math.cos( a ) * 0.04, cz ], tube + 0.004, 10 );

	}

	parts.box( GALVANISED(), [ 0.06, 0.04, tube * 2 + 0.06 ], [ 0, cy + R - 0.02, cz + 0.02 ] );
	parts.box( GALVANISED(), [ 0.06, 0.18, 0.02 ], [ 0, cy + R - 0.02, cz - tube - 0.01 ] );
	// The throw line coiled on a hook on the post's right side.
	parts.rod( GALVANISED(), [ post / 2, 1.5, 0 ], [ post / 2 + 0.1, 1.52, 0 ], 0.01, 5 );
	for ( let i = 0; i < 5; i ++ ) ring( parts, mat( 0xf2d21a, { roughness: 0.8 } ), 0.16 - i * 0.008, 0.012, [ post / 2 + 0.06 + i * 0.008, 1.36, 0 ], [ 0, Math.PI / 2, 0 ], [ 18, 4 ] );
	return parts.build();

}

// A dive control station: a 10 ft container fitted out as the dive shack, with a man door and window
// in its front, an air conditioner on its end, the diver-down flag on a pole on the roof; beside it
// on the right the low-pressure dive air compressor skid with its engine, belt guard, volume tank
// and filters, and in front an umbilical reel with the yellow hose coiled on it.
function diveControl() {

	const parts = new Parts();
	const C = [ 9.79 * FT, 8.5 * FT, 8 * FT ];
	const cx = - 1.0;
	const BOX = paint( 0x2c5b8a );
	const FRAME = paint( 0x264d75 );

	// The container: shell, corrugations, corner posts and rails, then the door and window.
	parts.box( BOX, C, [ cx, 0, 0 ] );
	for ( let x = - C[ 0 ] / 2 + 0.2; x < C[ 0 ] / 2 - 0.1; x += 0.28 ) for ( const s of [ - 1, 1 ] ) parts.box( BOX, [ 0.12, C[ 1 ] - 0.3, 0.03 ], [ cx + x, 0.15, s * ( C[ 2 ] / 2 + 0.015 ) ] );
	for ( const sx of [ - 1, 1 ] ) for ( const sz of [ - 1, 1 ] ) parts.box( FRAME, [ 0.16, C[ 1 ], 0.16 ], [ cx + sx * ( C[ 0 ] / 2 - 0.08 ), 0, sz * ( C[ 2 ] / 2 - 0.08 ) ] );
	for ( const y of [ 0, C[ 1 ] - 0.15 ] ) for ( const s of [ - 1, 1 ] ) parts.box( FRAME, [ C[ 0 ], 0.15, 0.16 ], [ cx, y, s * ( C[ 2 ] / 2 - 0.08 ) + s * 0.02 ] );
	const front = - C[ 2 ] / 2 - 0.035;
	parts.box( WHITE(), [ 0.95, 2.05, 0.04 ], [ cx + 0.75, 0.15, front ] );
	parts.box( DARK(), [ 0.04, 0.1, 0.04 ], [ cx + 0.4, 1.1, front - 0.03 ] );
	parts.box( WHITE(), [ 1.1, 0.8, 0.04 ], [ cx - 0.65, 1.15, front ] );
	parts.box( GLASS(), [ 0.95, 0.65, 0.02 ], [ cx - 0.65, 1.225, front - 0.02 ] );
	const sign = drawn( 'dive-control-sign', [ 320, 80 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#f4f3ee';
		ctx.fillRect( 0, 0, w, h );
		ctx.fillStyle = '#1d1f21';
		ctx.font = 'bold 40px sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText( 'DIVE CONTROL', w / 2, h / 2 + 2, w - 24 );

	} );
	parts.box( sign, [ 1.2, 0.3, 0.01 ], [ cx - 0.65, 2.1, front - 0.01 ] );
	// Air conditioner on the left end, hose ports by the door, and the flag pole.
	parts.box( mat( 0xd8d6cf, { roughness: 0.5 } ), [ 0.35, 0.55, 0.7 ], [ cx - C[ 0 ] / 2 - 0.18, 1.3, 0 ] );
	for ( let i = 0; i < 3; i ++ ) parts.rod( DARK(), [ cx + 1.3, 0.7 + i * 0.15, front ], [ cx + 1.3, 0.7 + i * 0.15, front - 0.08 ], 0.03, 8 );
	const pole = [ cx - C[ 0 ] / 2 + 0.2, C[ 1 ], C[ 2 ] / 2 - 0.2 ];
	parts.rod( ALUMINIUM(), pole, [ pole[ 0 ], pole[ 1 ] + 2.0, pole[ 2 ] ], 0.025, 6 );
	const flag = drawn( 'dive-alpha-flag', [ 128, 96 ], ( ctx, w, h ) => {

		ctx.fillStyle = '#f4f3ee';
		ctx.fillRect( 0, 0, w / 2, h );
		ctx.fillStyle = '#1f3f8f';
		ctx.beginPath();
		ctx.moveTo( w / 2, 0 );
		ctx.lineTo( w, 0 );
		ctx.lineTo( w * 0.75, h / 2 );
		ctx.lineTo( w, h );
		ctx.lineTo( w / 2, h );
		ctx.closePath();
		ctx.fill();

	}, { side: 2 } );
	parts.box( flag, [ 0.6, 0.45, 0.005 ], [ pole[ 0 ] + 0.32, pole[ 1 ] + 1.5, pole[ 2 ] ] );

	// The compressor skid on the right: skid base, engine, compressor, belt guard, tank and filters.
	const sx = cx + C[ 0 ] / 2 + 1.15;
	const SKID = paint( 0xc23b22 );
	parts.box( DARK(), [ 1.4, 0.12, 2.0 ], [ sx, 0, 0 ] );
	parts.box( SKID, [ 0.75, 0.7, 0.9 ], [ sx - 0.15, 0.12, - 0.45 ] );
	parts.box( SKID, [ 0.6, 0.55, 0.6 ], [ sx - 0.15, 0.12, 0.45 ] );
	parts.box( mat( 0xe2a41c, { roughness: 0.5 } ), [ 0.08, 0.6, 1.2 ], [ sx + 0.27, 0.2, 0 ] );
	for ( let i = 0; i < 2; i ++ ) parts.cylinder( DARK(), 0.09, 0.3, [ sx - 0.25 + i * 0.22, 0.67, 0.45 ], 10 );
	parts.cylinder( mat( 0xe9e8e2, { roughness: 0.4, metalness: 0.3 } ), 0.22, 1.1, [ sx + 0.4, 0.12, 0.65 ], 16 );
	parts.sphere( mat( 0xe9e8e2, { roughness: 0.4, metalness: 0.3 } ), 0.22, [ sx + 0.4, 1.22, 0.65 ], [ 14, 6 ] );
	for ( const z of [ - 0.2, 0.0 ] ) parts.cylinder( STEEL(), 0.06, 0.5, [ sx + 0.5, 0.12, z ], 10 );
	parts.path( DARK(), [ [ sx + 0.4, 0.9, 0.43 ], [ sx + 0.4, 0.9, 0.1 ], [ cx + C[ 0 ] / 2 + 0.05, 0.9, 0.1 ] ], 0.025, 6 );
	parts.cylinder( DARK(), 0.05, 0.4, [ sx - 0.35, 0.82, - 0.7 ], 8 );

	// Umbilical reel in front of the container, the yellow umbilical coiled on its drum.
	const rx = cx + 0.9;
	const rz = - C[ 2 ] / 2 - 1.0;
	const ry = 0.55;
	for ( const s of [ - 1, 1 ] ) {

		parts.rod( DARK(), [ rx + s * 0.38, 0, rz - 0.35 ], [ rx + s * 0.38, ry, rz ], 0.025, 5 );
		parts.rod( DARK(), [ rx + s * 0.38, 0, rz + 0.35 ], [ rx + s * 0.38, ry, rz ], 0.025, 5 );
		parts.rod( DARK(), [ rx + s * 0.34, ry, rz ], [ rx + s * 0.3, ry, rz ], 0.5, 18 );

	}

	parts.rod( DARK(), [ rx - 0.42, ry, rz ], [ rx + 0.42, ry, rz ], 0.03, 6 );
	parts.rod( mat( 0xf2c21a, { roughness: 0.7 } ), [ rx - 0.3, ry, rz ], [ rx + 0.3, ry, rz ], 0.36, 18 );
	return parts.build();

}
