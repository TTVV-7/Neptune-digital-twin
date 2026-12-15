import { Matrix4, TorusGeometry, Vector3 } from 'three';
import { BLACK, FT, GALVANISED, IN, mat, Parts, RUBBER, STEEL } from './parts.js';
import { cab, carrier, tracks } from './heavy-civil.js';
import { front } from './earthmoving.js';
import { memberGeometry } from './plant-parts.js';
import { RAIL_TOP, RAIL_X, trackParts } from './site-extras.js';

// Baked: these items are served from public/library as .glb files baked from this code and touched
// up in Blender (npm run touchup -- <id>; the library.json entry's `baked` field points back here).
// After changing one of them here, run that again so the library copy matches.
// Except the glazing robot and the tower crane foundation, which are now modelled in Blender
// (scripts/blender/library/<id>.py, npm run blender-model -- <id>): their builders here are no
// longer what the library shows.
//
// More pieces the library was missing, built in code at real sizes (no brands): a soldier pile and
// timber lagging wall with its waler and tieback heads; a linear slide rail trench shoring system;
// a roofing ladder hoist up to an eave; a street tree pit with its grate and tree guard; an
// excavator handling scrap with a lifting magnet; a rail saw and rail drill at work on a length of
// track; a compact glazing robot holding a pane; a freestanding counterweighted roof edge
// guardrail; a tower crane foundation before the pour with its anchor legs; and a pump jack
// scaffold on a sheathed wall. Like the other built-in pieces each stands on y = 0 with its front
// facing -Z (+X is its right).

const _m = new Matrix4();

export const LAGGING_MAGNET_GLAZING_ITEMS = [
	{ id: 'soldier-pile-lagging', name: 'Soldier pile and lagging wall, exposed face (3 W14 piles at 8 ft, 3 × 12 in timber lagging, 12 ft cut, waler with 2 tiebacks, 18 ft run)', category: 'Shoring',
		keywords: 'soldier pile soldier piles lagging timber lagging soldier pile and lagging wall h pile wall berlin wall excavation support earth retention tieback tie back anchor waler shoring wall cut face basement excavation temporary works',
		build: soldierPileLagging },
	{ id: 'slide-rail-shoring', name: 'Slide rail shoring, linear (2 bays of 11.5 ft panels, 3 post pairs with spreaders, 12 ft deep, 6 ft clear trench)', category: 'Shoring',
		keywords: 'slide rail slide rail system slide rail shoring linear slide rail trench shoring rail posts panels spreaders roller struts trench support deep trench pipe laying excavation shoring system',
		build: slideRail },
	{ id: 'ladder-hoist-roofing', name: 'Ladder hoist for roofing materials (24 ft track up to a 2-storey eave, gas winch, carriage with 3 bundles of shingles; wall and eave shown)', category: 'Material handling',
		keywords: 'ladder hoist roofing hoist shingle hoist material hoist ladder lift ladder conveyor roofer shingles bundles roof loading inclined hoist winch platform carriage eave residential roofing',
		build: ladderHoist },
	{ id: 'street-tree-pit-grate', name: 'Street tree pit, cast iron grate and steel tree guard (5 × 5 ft grate in 8 ft of paving, young linden 16 ft)', category: 'Landscaping & site context',
		keywords: 'tree pit tree grate tree guard street tree sidewalk tree cast iron grate tree well planting pit streetscape public realm young tree linden urban tree street context sidewalk paving',
		build: treePit },
	{ id: 'excavator-lifting-magnet', name: 'Excavator with scrap lifting magnet (25 t class, 54 in electromagnet on chains, generator on the house) over a scrap pile', category: 'Material handling',
		keywords: 'lifting magnet scrap magnet electromagnet excavator magnet material handler scrap handling scrap yard metal recycling demolition steel sorting rebar pickup generator magnet chains',
		build: magnetExcavator },
	{ id: 'rail-saw-drill', name: 'Rail saw and rail drill at work on 20 ft of track (abrasive cut-off saw clamped mid-cut, drill on the web, joint bars on the shoulder)', category: 'Rail',
		keywords: 'rail saw abrasive rail saw rail cutter cut off saw rail drill rail drilling bolt holes joint bars angle bars track maintenance rail cutting rail renewal maintenance of way mow rail clamp',
		build: railSawDrill },
	{ id: 'glazing-robot', name: 'Glazing robot, compact tracked (600 kg vacuum lifter, 4-pad head, outriggers set) holding a 10 × 5 ft pane', category: 'Cranes & lifts',
		keywords: 'glazing robot glass robot glazing manipulator vacuum lifter glass installation curtain wall glazier window install panel lifter compact tracked lifter suction pads pane glass handling',
		build: glazingRobot },
	{ id: 'roof-edge-guardrail', name: 'Roof edge guardrail, freestanding counterweighted (non-penetrating, 30 ft run, 42 in, 4 bases)', category: 'Access & scaffolding',
		keywords: 'roof edge guardrail roof guardrail freestanding guardrail counterweighted guardrail non penetrating guardrail roof edge protection fall protection collective protection flat roof perimeter rail weights',
		build: roofGuardrail },
	{ id: 'tower-crane-base-prepour', name: 'Tower crane foundation before the pour (20 × 20 ft, 5 ft deep: formwork, top and bottom rebar mats, 4 cast-in anchor legs on their setting frame)', category: 'Cranes & lifts',
		keywords: 'tower crane foundation tower crane base crane base anchor frame fixing angles cast in anchors expendable legs setting frame template rebar mat footing pad foundation before pour crane footing',
		build: craneBase },
	{ id: 'pump-jack-scaffold', name: 'Pump jack scaffold on a sheathed wall (2 × 20 ft poles, jacks at 8 ft, 20 ft plank platform, guardrail; 24 ft wall shown)', category: 'Access & scaffolding',
		keywords: 'pump jack pump jacks pump jack scaffold pole scaffold siding scaffold residential scaffold wood poles platform planks guardrail wall brackets sheathing siding installation framing',
		build: pumpJack },
];

const YELLOW = () => mat( 0xf0bc12, { roughness: 0.55, metalness: 0.2 } );
const ORANGE = () => mat( 0xe8641b, { roughness: 0.5, metalness: 0.2 } );
const FRAME = () => mat( 0x2b2d2f, { roughness: 0.6, metalness: 0.4 } );
const TIMBER = () => mat( 0x8a6a45, { roughness: 0.95 } );
const LUMBER = () => mat( 0xc9a46c, { roughness: 0.9 } );
const SOIL = () => mat( 0x7a6248, { roughness: 1 } );
const CONCRETE = () => mat( 0xa8a49c, { roughness: 0.95 } );
const REBAR = () => mat( 0x6b4a32, { roughness: 0.8, metalness: 0.3 } );
const ALUMINIUM = () => mat( 0xc3c7cb, { roughness: 0.4, metalness: 0.6 } );
const IRON = () => mat( 0x2e2c2a, { roughness: 0.7, metalness: 0.4 } );
const HOSE = () => mat( 0x1b1c1d, { roughness: 0.8 } );

// A flat ring of radius r and bar radius t lying level at [ x, y, z ].
function ring( parts, material, r, t, [ x, y, z ], segments = 24 ) {

	parts.add( material, new TorusGeometry( r, t, 6, segments ), _m.makeRotationX( Math.PI / 2 ).setPosition( x, y, z ) );

}

// --- soldier pile and lagging -----------------------------------------------------------------

// Eighteen feet of a soldier pile and lagging wall seen from the excavation: three W14 piles at
// 8 ft centres standing a foot proud of the ground above, 3 × 12 in timber lagging set behind
// their front flanges down to the last lift (the soil still bare under it), the retained ground
// behind, and a double-channel waler a third of the way down with a tieback anchor head through
// it in each bay.
function soldierPileLagging() {

	const parts = new Parts();
	const steel = mat( 0x5a5d60, { roughness: 0.65, metalness: 0.5 } );
	const timber = TIMBER();
	const cut = 12 * FT;
	const pitch = 8 * FT;
	const flange = [ 0.37, 0.02 ];
	const depth = 0.36;
	const length = 2 * pitch + 2 * FT;

	// The ground behind: up to the top of the cut, its face showing below the lagging.
	parts.box( SOIL(), [ length, cut, 1.6 ], [ 0, 0, - depth / 2 + 0.06 + 0.8 ] );

	for ( const x of [ - pitch, 0, pitch ] ) {

		for ( const z of [ - depth / 2, depth / 2 ] ) parts.box( steel, [ flange[ 0 ], cut + 0.3, flange[ 1 ] ], [ x, 0, z + ( z < 0 ? flange[ 1 ] / 2 : - flange[ 1 ] / 2 ) ] );
		parts.box( steel, [ 0.013, cut + 0.3, depth - 2 * flange[ 1 ] ], [ x, 0, 0 ] );

	}

	// Lagging boards (3 in × 12 in) from the top down, behind the front flanges, the bottom 1.5 ft
	// not yet lagged.
	const boardZ = - depth / 2 + flange[ 1 ] + 0.0375 + 0.005;
	for ( const x of [ - pitch / 2, pitch / 2 ] ) {

		for ( let y = cut - 0.3; y > 0.45; y -= 0.305 ) parts.box( timber, [ pitch - 0.04, 0.295, 0.075 ], [ x, y, boardZ ] );

	}

	// Waler: two C12 channels toe to toe with a gap for the tendons, a third down the cut.
	const waler = mat( 0x3f4347, { roughness: 0.6, metalness: 0.5 } );
	const wy = cut - 1.4;
	const wz = - depth / 2 - 0.045;
	for ( const y of [ wy - 0.36, wy + 0.06 ] ) parts.box( waler, [ length - 0.2, 0.3, 0.09 ], [ 0, y, wz ] );
	for ( const x of [ - pitch, 0, pitch ] ) parts.box( steel, [ 0.25, 0.75, 0.012 ], [ x, wy - 0.42, - depth / 2 - 0.006 ] );

	// A tieback in each bay: bearing plate on the waler, the anchor head and its strand tails.
	for ( const x of [ - pitch / 2, pitch / 2 ] ) {

		parts.box( steel, [ 0.36, 0.36, 0.04 ], [ x, wy - 0.18, wz - 0.065 ] );
		parts.rod( steel, [ x, wy, wz - 0.085 ], [ x, wy + 0.03, wz - 0.17 ], 0.08, 16 );
		for ( const [ dx, dy ] of [ [ - 0.03, - 0.02 ], [ 0.03, - 0.02 ], [ 0, 0.03 ], [ - 0.03, 0.05 ], [ 0.03, 0.05 ] ] ) {

			parts.rod( GALVANISED(), [ x + dx, wy + dy, wz - 0.17 ], [ x + dx, wy + dy + 0.03, wz - 0.32 ], 0.008, 6 );

		}

	}

	// A little fallen soil along the foot of the face.
	parts.prism( SOIL(), [ [ - depth / 2 - 0.25, 0 ], [ - depth / 2 + 0.06, 0 ], [ - depth / 2 + 0.06, 0.3 ] ], length - 0.6 );
	return parts.build();

}

// --- slide rail shoring ------------------------------------------------------------------------

// A linear slide rail system set up for a 6 ft wide, 12 ft deep trench running across the front:
// three pairs of rail posts, the steel panels slid into their guides on both sides in two bays
// (an 8 ft base panel with a 4 ft top panel on it), and a roller-strut spreader across between
// each pair of posts, shown standing as it stands in the ground.
function slideRail() {

	const parts = new Parts();
	const post = mat( 0x2f62a8, { roughness: 0.5, metalness: 0.3 } );
	const panel = mat( 0x8d9296, { roughness: 0.55, metalness: 0.5 } );
	const clear = 6 * FT;
	const bay = 11.5 * FT;
	const postW = 0.26;
	const postD = 0.3;
	const thick = 0.12;
	const depth = 12 * FT;
	const height = depth + 0.6;

	for ( const s of [ - 1, 1 ] ) {

		const zPanel = s * ( clear / 2 + thick / 2 );
		const zPost = s * ( clear / 2 + postD / 2 );
		for ( const i of [ - 1, 0, 1 ] ) {

			const x = i * ( bay + postW );
			parts.box( post, [ postW, height, postD ], [ x, 0, zPost ] );
			// The guide channels down the post's faces either side, and the lifting eye on top.
			for ( const g of [ - 1, 1 ] ) parts.box( FRAME(), [ 0.03, height - 0.1, postD * 0.6 ], [ x + g * ( postW / 2 + 0.015 ), 0, zPost ] );
			parts.box( FRAME(), [ 0.06, 0.18, 0.12 ], [ x, height, zPost ] );

		}

		// Panels: a base panel and a top panel in each bay, with their stiffening ribs and lugs.
		for ( const i of [ - 0.5, 0.5 ] ) {

			const x = i * ( bay + postW );
			for ( const [ y, h ] of [ [ 0, 8 * FT ], [ 8 * FT, 4 * FT ] ] ) {

				parts.box( panel, [ bay + 0.06, h - 0.02, thick ], [ x, y, zPanel ] );
				for ( const dx of [ - bay / 3, 0, bay / 3 ] ) parts.box( panel, [ 0.08, h - 0.08, 0.02 ], [ x + dx, y + 0.03, zPanel - s * ( thick / 2 + 0.01 ) ] );
				for ( const dx of [ - bay / 4, bay / 4 ] ) parts.box( FRAME(), [ 0.1, 0.12, 0.04 ], [ x + dx, y + h - 0.02, zPanel ] );

			}

		}

	}

	// Spreaders: a roller-strut pipe across between each pair of posts, its screw collars at the ends.
	for ( const i of [ - 1, 0, 1 ] ) {

		const x = i * ( bay + postW );
		for ( const y of [ 1.1, depth - 1.0 ] ) {

			parts.rod( YELLOW(), [ x, y, - clear / 2 + 0.02 ], [ x, y, clear / 2 - 0.02 ], 0.08, 14 );
			for ( const s of [ - 1, 1 ] ) {

				parts.rod( STEEL(), [ x, y, s * ( clear / 2 - 0.02 ) ], [ x, y, s * ( clear / 2 - 0.35 ) ], 0.1, 14 );
				parts.box( FRAME(), [ 0.24, 0.3, 0.06 ], [ x, y - 0.15, s * ( clear / 2 - 0.02 ) ] );

			}

		}

	}

	return parts.build();

}

// --- ladder hoist ------------------------------------------------------------------------------

// A roofer's ladder hoist set up against the eave of a two-storey house (a 12 ft wide, 10 ft deep
// piece of it and its roof shown): aluminium track rails from base plates on the ground up to the eave, a
// hinged top section bent over onto the roof, the gas winch at the foot with its cable up to the
// top pulley, and the carriage partway up with three bundles of shingles on its level platform.
function ladderHoist() {

	const parts = new Parts();
	const alu = ALUMINIUM();
	const siding = mat( 0xd8d3c4, { roughness: 0.85 } );
	const trim = mat( 0xf2f0ea, { roughness: 0.7 } );
	const shingle = mat( 0x3b3a3a, { roughness: 0.95 } );
	const eave = 5.5;
	const wide = 12 * FT;

	// Wall and roof: the wall's face on z = 0, the roof rising back at 6 in 12 from a 16 in overhang.
	parts.box( siding, [ wide, eave, 3.0 ], [ 0, 0, 1.5 ] );
	const roofAt = z => eave + 0.12 + ( z + 0.4 ) * 0.5;
	parts.prism( shingle, [ [ - 0.4, eave ], [ - 0.4, eave + 0.12 ], [ 3.0, roofAt( 3.0 ) ], [ 3.0, eave ] ], wide + 0.4 );
	parts.box( trim, [ wide + 0.4, 0.2, 0.03 ], [ 0, eave - 0.06, - 0.415 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( trim, [ 0.1, eave, 0.03 ], [ s * ( wide / 2 - 0.05 ), 0, - 0.015 ] );

	// Track: two rails 16 in apart from the foot to the eave, rungs every foot.
	const foot = new Vector3( 0, 0.05, - 2.45 );
	const top = new Vector3( 0, eave + 0.18, - 0.45 );
	const along = top.clone().sub( foot );
	const at = t => foot.clone().addScaledVector( along, t );
	const span = 0.2;
	for ( const s of [ - 1, 1 ] ) {

		parts.add( alu, memberGeometry( [ 0.035, 0.075 ], [ s * span, foot.y, foot.z ], [ s * span, top.y, top.z ] ) );
		parts.box( FRAME(), [ 0.16, 0.02, 0.22 ], [ s * span, 0, foot.z ] );

	}

	for ( let t = 0.04; t < 1; t += 0.3048 / along.length() ) {

		const p = at( t );
		parts.rod( alu, [ - span, p.y, p.z ], [ span, p.y, p.z ], 0.014, 8 );

	}

	// Top section: hinged at the eave and laid up the roof, with the standoffs on the fascia and
	// the head pulley.
	const roofEnd = new Vector3( 0, roofAt( 1.3 ) + 0.06, 1.3 );
	for ( const s of [ - 1, 1 ] ) {

		parts.add( alu, memberGeometry( [ 0.035, 0.075 ], [ s * span, top.y, top.z ], [ s * span, roofEnd.y, roofEnd.z ] ) );
		parts.add( alu, memberGeometry( [ 0.03, 0.03 ], [ s * span, eave - 0.2, - 0.43 ], [ s * span, eave - 0.2, at( 0.96 ).z ] ) );

	}

	for ( let t = 0.15; t < 1; t += 0.3 ) {

		const p = top.clone().lerp( roofEnd, t );
		parts.rod( alu, [ - span, p.y, p.z ], [ span, p.y, p.z ], 0.014, 8 );

	}

	parts.rod( FRAME(), [ - 0.08, roofEnd.y + 0.06, roofEnd.z - 0.05 ], [ 0.08, roofEnd.y + 0.06, roofEnd.z - 0.05 ], 0.09, 14 );

	// The winch at the foot: engine, drum and frame clamped across the rails.
	const w = at( 0.06 );
	parts.box( FRAME(), [ 0.52, 0.06, 0.4 ], [ 0, w.y - 0.03, w.z - 0.2 ] );
	parts.box( mat( 0xc23b22, { roughness: 0.5, metalness: 0.2 } ), [ 0.34, 0.3, 0.3 ], [ 0.12, w.y + 0.03, w.z - 0.22 ] );
	parts.box( BLACK(), [ 0.14, 0.2, 0.2 ], [ - 0.22, w.y + 0.03, w.z - 0.22 ] );
	parts.rod( STEEL(), [ - 0.15, w.y + 0.2, w.z - 0.05 ], [ 0.15, w.y + 0.2, w.z - 0.05 ], 0.07, 14 );

	// Cable from the drum up the middle of the track to the head pulley and back down to the carriage.
	const c = at( 0.5 );
	parts.rod( BLACK(), [ 0, w.y + 0.25, w.z - 0.03 ], [ 0, top.y + 0.04, top.z ], 0.005, 4 );
	parts.rod( BLACK(), [ 0, top.y + 0.04, top.z ], [ 0, roofEnd.y + 0.1, roofEnd.z - 0.05 ], 0.005, 4 );

	// Carriage at half height: a frame riding the rails on rollers with a level platform and shingles.
	for ( const s of [ - 1, 1 ] ) {

		for ( const d of [ - 0.3, 0.3 ] ) {

			const p = c.clone().addScaledVector( along.clone().normalize(), d );
			parts.rod( FRAME(), [ s * ( span + 0.02 ), p.y, p.z - 0.05 ], [ s * ( span + 0.08 ), p.y, p.z - 0.05 ], 0.04, 10 );

		}

		const lo = c.clone().addScaledVector( along.clone().normalize(), - 0.35 );
		const hi = c.clone().addScaledVector( along.clone().normalize(), 0.35 );
		parts.add( FRAME(), memberGeometry( [ 0.04, 0.04 ], [ s * ( span + 0.1 ), lo.y, lo.z - 0.06 ], [ s * ( span + 0.1 ), hi.y, hi.z - 0.06 ] ) );
		parts.add( FRAME(), memberGeometry( [ 0.04, 0.04 ], [ s * ( span + 0.1 ), lo.y, lo.z - 0.06 ], [ s * ( span + 0.1 ), lo.y, lo.z - 0.75 ] ) );
		parts.add( FRAME(), memberGeometry( [ 0.03, 0.03 ], [ s * ( span + 0.1 ), hi.y, hi.z - 0.06 ], [ s * ( span + 0.1 ), lo.y, lo.z - 0.75 ] ) );

	}

	const lo = c.clone().addScaledVector( along.clone().normalize(), - 0.35 );
	parts.box( FRAME(), [ 0.62, 0.04, 0.72 ], [ 0, lo.y - 0.02, lo.z - 0.42 ] );
	for ( let i = 0; i < 3; i ++ ) parts.box( mat( 0x4a4644, { roughness: 0.95 } ), [ 0.36, 0.08, 0.62 ], [ 0, lo.y + 0.02 + i * 0.085, lo.z - 0.42 ] );
	for ( let i = 0; i < 3; i ++ ) parts.box( mat( 0x6a5c4e, { roughness: 0.9 } ), [ 0.37, 0.01, 0.2 ], [ 0, lo.y + 0.095 + i * 0.085, lo.z - 0.42 ] );
	return parts.build();

}

// --- street tree pit ---------------------------------------------------------------------------

// A young linden in an 8 ft square of sidewalk: a 5 ft cast iron tree grate flush with the paving
// over mulch, slotted in rings round a 20 in trunk opening, and a black steel tree guard of
// vertical bars on three rings round the trunk.
function treePit() {

	const parts = new Parts();
	const paving = mat( 0xb9b6ae, { roughness: 0.9 } );
	const iron = IRON();
	const side = 8 * FT;
	const grate = 5 * FT;
	const top = 0.1;
	const band = ( side - grate ) / 2;

	// Paving round the opening, scored into 4 ft squares.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( paving, [ side, top, band ], [ 0, 0, s * ( grate / 2 + band / 2 ) ] );
		parts.box( paving, [ band, top, grate ], [ s * ( grate / 2 + band / 2 ), 0, 0 ] );

	}

	const joint = mat( 0x7d7a74, { roughness: 1 } );
	for ( const s of [ - 1, 1 ] ) {

		parts.box( joint, [ side, 0.002, 0.012 ], [ 0, top, s * side / 2 * 0.999 - s * 0.006 ] );
		parts.box( joint, [ 0.012, 0.002, side ], [ s * side / 2 * 0.999 - s * 0.006, top, 0 ] );

	}

	// Mulch under the grate.
	parts.box( mat( 0x4a3424, { roughness: 1 } ), [ grate, top - 0.04, grate ], [ 0, 0, 0 ] );

	// The grate: a frame and bars in two halves, cut back round the trunk opening.
	const hole = 10 * IN;
	parts.box( iron, [ grate, 0.03, 0.05 ], [ 0, top - 0.03, - grate / 2 + 0.025 ] );
	parts.box( iron, [ grate, 0.03, 0.05 ], [ 0, top - 0.03, grate / 2 - 0.025 ] );
	parts.box( iron, [ 0.05, 0.03, grate ], [ - grate / 2 + 0.025, top - 0.03, 0 ] );
	parts.box( iron, [ 0.05, 0.03, grate ], [ grate / 2 - 0.025, top - 0.03, 0 ] );
	parts.box( iron, [ grate - 0.1, 0.03, 0.03 ], [ 0, top - 0.03, 0 ] );
	for ( let z = - grate / 2 + 0.09; z < grate / 2 - 0.05; z += 0.065 ) {

		if ( Math.abs( z ) < 0.03 ) continue;
		const half = Math.abs( z ) < hole ? Math.sqrt( hole * hole - z * z ) : 0;
		if ( half > 0 ) {

			for ( const s of [ - 1, 1 ] ) {

				const a = s * half;
				const b = s * ( grate / 2 - 0.05 );
				parts.box( iron, [ Math.abs( b - a ), 0.03, 0.025 ], [ ( a + b ) / 2, top - 0.03, z ] );

			}

		} else {

			parts.box( iron, [ grate - 0.1, 0.03, 0.025 ], [ 0, top - 0.03, z ] );

		}

	}

	ring( parts, iron, hole, 0.02, [ 0, top - 0.015, 0 ], 28 );

	// The tree: a straight trunk, a few limbs and a rounded crown.
	const bark = mat( 0x5b4a3c, { roughness: 0.95 } );
	parts.cylinder( bark, 0.075, 2.6, [ 0, 0.05, 0 ], 12, 0.05 );
	for ( const [ x, z ] of [ [ 0.45, - 0.2 ], [ - 0.4, - 0.25 ], [ 0.1, 0.45 ], [ - 0.2, 0.3 ] ] ) parts.rod( bark, [ 0, 2.4, 0 ], [ x, 3.3, z ], [ 0.04, 0.02 ], 6 );
	parts.rod( bark, [ 0, 2.6, 0 ], [ 0, 4.0, 0 ], [ 0.05, 0.02 ], 8 );
	const leaves = [ mat( 0x4f7a32, { roughness: 0.9 } ), mat( 0x5e8a3a, { roughness: 0.9 } ) ];
	const crown = [ [ 0, 3.8, 0, 1.15 ], [ 0.55, 3.4, - 0.25, 0.8 ], [ - 0.6, 3.45, - 0.2, 0.8 ], [ 0.15, 3.5, 0.6, 0.8 ], [ - 0.3, 3.4, 0.45, 0.75 ], [ 0.1, 4.4, 0.05, 0.75 ] ];
	crown.forEach( ( [ x, y, z, r ], i ) => parts.sphere( leaves[ i % 2 ], r, [ x, y, z ], [ 12, 8 ], [ 1, 0.85, 1 ] ) );

	// The tree guard: 12 flat bars on 3 rings, 5.5 ft high, flared out a little at the top.
	const guard = BLACK();
	const g = 0.32;
	for ( let i = 0; i < 12; i ++ ) {

		const a = i / 12 * Math.PI * 2;
		parts.rod( guard, [ Math.cos( a ) * g, top - 0.03, Math.sin( a ) * g ], [ Math.cos( a ) * ( g + 0.05 ), 1.7, Math.sin( a ) * ( g + 0.05 ) ], 0.01, 5 );

	}

	for ( const [ y, r ] of [ [ 0.4, g + 0.008 ], [ 1.05, g + 0.03 ], [ 1.68, g + 0.05 ] ] ) ring( parts, guard, r, 0.012, [ 0, y, 0 ], 28 );
	return parts.build();

}

// --- excavator with lifting magnet -------------------------------------------------------------

// A 25 t excavator with its bucket off and a 54 in electromagnet hung from the stick's pin on three
// chains and a swivel, its power cable looped down the stick from the generator set on the house,
// picking from a heap of scrap steel with a few pieces stuck to the magnet's face.
function magnetExcavator() {

	const parts = new Parts();
	const body = YELLOW();
	carrier( parts, body, {
		track: { length: 4.45, width: 3.19, shoe: 0.6, height: 0.92 },
		swing: 1.05, width: 2.99, front: - 2.0, tail: 2.9, deck: 1.3, hood: 2.45, counterweight: 2.4,
	} );
	cab( parts, [ 1.0, 1.7, 1.9 ], [ - 0.95, 1.3, - 1.05 ], body );
	const { foot, knee, tip, end } = front( parts, body, { foot: [ 0.2, 2.1, - 1.35 ], boom: [ 48, 3.0, 6, 2.9 ], stick: [ - 40, 2.6 ], section: [ 0.55, 0.8 ] } );

	// Generator set on the house behind the cab.
	const gen = mat( 0x2d4f7a, { roughness: 0.5, metalness: 0.2 } );
	parts.box( gen, [ 1.0, 0.75, 1.0 ], [ 0.85, 2.45, 1.2 ] );
	parts.box( FRAME(), [ 0.9, 0.04, 0.9 ], [ 0.85, 3.2, 1.2 ] );
	parts.cylinder( BLACK(), 0.05, 0.3, [ 1.15, 3.2, 1.45 ], 8 );

	// The magnet: link and swivel on the pin, three chains to the lugs, the case and its top.
	const x = end.x;
	const z = end.z;
	const swivel = end.y - 0.35;
	const magTop = end.y - 1.2;
	const r = 27 * IN;
	parts.box( FRAME(), [ 0.12, 0.3, 0.16 ], [ x, end.y - 0.3, z ] );
	parts.cylinder( STEEL(), 0.07, 0.12, [ x, swivel - 0.12, z ], 12 );
	const chain = mat( 0x3a3835, { roughness: 0.6, metalness: 0.5 } );
	for ( let i = 0; i < 3; i ++ ) {

		const a = i / 3 * Math.PI * 2 + Math.PI / 2;
		const lug = [ x + Math.cos( a ) * r * 0.7, magTop + 0.08, z + Math.sin( a ) * r * 0.7 ];
		parts.rod( chain, [ x, swivel - 0.12, z ], lug, 0.022, 6 );
		parts.box( FRAME(), [ 0.1, 0.12, 0.04 ], [ lug[ 0 ], magTop, lug[ 2 ] ] );

	}

	const magnet = mat( 0x3d4144, { roughness: 0.55, metalness: 0.5 } );
	parts.cylinder( magnet, r, 0.42, [ x, magTop - 0.42, z ], 32 );
	parts.cylinder( mat( 0x55595c, { roughness: 0.5, metalness: 0.5 } ), r * 0.55, 0.06, [ x, magTop, z ], 24 );
	parts.box( FRAME(), [ 0.22, 0.14, 0.18 ], [ x + r * 0.45, magTop, z + r * 0.35 ] );
	ring( parts, magnet, r + 0.005, 0.03, [ x, magTop - 0.06, z ], 32 );
	ring( parts, magnet, r + 0.005, 0.03, [ x, magTop - 0.36, z ], 32 );

	// Power cable from the generator along the boom and stick, then a loop down to the magnet.
	const off = new Vector3( 0.33, 0.48, 0 );
	parts.path( HOSE(), [ [ 0.85, 2.9, 0.65 ], [ 0.6, 2.75, - 0.6 ], foot.clone().add( off ).toArray(), knee.clone().add( off ).toArray(), tip.clone().add( off ).toArray(), end.clone().add( new Vector3( 0.33, 0.2, 0.25 ) ).toArray(), [ x + 0.4, end.y - 0.6, z + 0.35 ], [ x + r * 0.45, magTop + 0.14, z + r * 0.35 ] ], 0.03, 6 );

	// The scrap heap under it: plate, beams, rebar and pipe, and a few pieces held on the magnet.
	const rust = mat( 0x7a4a2e, { roughness: 0.85, metalness: 0.3 } );
	const grey = mat( 0x5d5953, { roughness: 0.75, metalness: 0.4 } );
	parts.cylinder( rust, 1.6, 0.4, [ x, 0, z ], 14, 0.7 );
	const heap = [
		[ 0, 0, 1.4, 0.05, 1.0, 0.3, grey ], [ 0.5, 0.3, 1.8, 0.15, 0.2, 0.6, grey ], [ - 0.7, - 0.4, 1.6, 0.2, 0.25, - 0.5, rust ],
		[ - 0.2, 0.7, 1.2, 0.25, 0.3, 1.2, grey ], [ 0.9, - 0.5, 1.1, 0.06, 0.7, 0.3, rust ], [ - 1.0, 0.5, 1.5, 0.15, 0.15, 2.0, grey ],
		[ 0.2, - 0.9, 1.3, 0.1, 0.6, - 1.1, rust ], [ - 0.4, 0.1, 0.9, 0.3, 0.3, 0.8, grey ], [ 0.7, 0.8, 1.0, 0.18, 0.5, - 0.4, rust ],
		[ - 1.2, - 0.6, 1.2, 0.08, 0.5, 0.9, grey ], [ 1.3, 0.2, 0.8, 0.2, 0.2, 1.5, rust ],
	];
	for ( const [ hx, hz, l, h, w, turn, m ] of heap ) {

		const y = 0.4 * Math.max( 0, 1 - Math.hypot( hx, hz ) / 1.6 ) + 0.02;
		parts.block( m, [ w, h, l ], [ x + hx, y + h / 2, z + hz ], [ 0.15 * Math.sin( turn * 3 ), turn, 0.12 * Math.cos( turn * 2 ) ] );

	}

	for ( let i = 0; i < 5; i ++ ) parts.rod( REBAR(), [ x - 1.1 + i * 0.45, 0.3, z - 0.8 + i * 0.2 ], [ x - 0.5 + i * 0.4, 0.5, z + 0.9 - i * 0.15 ], 0.014, 5 );
	for ( const [ hx, hz, turn ] of [ [ 0.1, 0.0, 0.3 ], [ - 0.25, 0.15, - 0.8 ] ] ) parts.block( grey, [ 0.08, 0.05, 1.3 ], [ x + hx, magTop - 0.45, z + hz ], [ 0, turn, 0 ] );
	for ( let i = 0; i < 4; i ++ ) parts.rod( REBAR(), [ x - 0.5 + i * 0.3, magTop - 0.44, z - 0.4 ], [ x - 0.3 + i * 0.25, magTop - 0.6 - i * 0.05, z + 0.5 ], 0.012, 5 );
	return parts.build();

}

// --- rail saw and drill ------------------------------------------------------------------------

// Twenty feet of track with a cut being made in the right-hand rail: an abrasive rail saw on its
// clamp over the rail head, the 14 in wheel part way through under its guard, the engine out over
// the shoulder; further along, a rail drill clamped to the rail drilling a bolt hole through the
// web; a pair of new joint bars and their bolts on the shoulder.
function railSawDrill() {

	const parts = new Parts();
	trackParts( parts, 20 * FT, 12 );
	const frame = FRAME();
	const red = mat( 0xc23b22, { roughness: 0.5, metalness: 0.2 } );
	const x = RAIL_X;
	const web = RAIL_TOP - 3.6 * IN;

	// Saw: clamp yoke round the head at z = -0.6, pivot arm out to the right, engine, wheel, guard.
	const zc = - 0.6;
	parts.box( frame, [ 0.24, 0.05, 0.3 ], [ x, RAIL_TOP, zc + 0.3 ] );
	for ( const s of [ - 1, 1 ] ) parts.box( frame, [ 0.03, 0.18, 0.3 ], [ x + s * 0.1, RAIL_TOP - 0.13, zc + 0.3 ] );
	parts.rod( STEEL(), [ x + 0.12, RAIL_TOP + 0.09, zc + 0.35 ], [ x + 0.42, RAIL_TOP + 0.12, zc + 0.35 ], 0.025, 8 );
	parts.box( red, [ 0.34, 0.3, 0.38 ], [ x + 0.55, RAIL_TOP + 0.02, zc + 0.2 ] );
	parts.box( BLACK(), [ 0.2, 0.12, 0.16 ], [ x + 0.55, RAIL_TOP + 0.32, zc + 0.25 ] );
	parts.rod( STEEL(), [ x + 0.42, RAIL_TOP + 0.2, zc ], [ x + 0.02, RAIL_TOP + 0.2, zc ], 0.02, 8 );
	// The wheel in the cut, in the x-y plane, with its guard over the top half.
	const wheelY = RAIL_TOP + 0.08;
	parts.rod( mat( 0x3b3632, { roughness: 0.9 } ), [ x, wheelY, zc - 0.003 ], [ x, wheelY, zc + 0.003 ], 7 * IN, 32 );
	parts.rod( STEEL(), [ x, wheelY, zc - 0.03 ], [ x, wheelY, zc + 0.03 ], 0.03, 10 );
	parts.rod( red, [ x, wheelY, zc - 0.03 ], [ x, wheelY, zc - 0.035 ], 7.5 * IN, 24 );
	parts.add( red, memberGeometry( [ 0.02, 0.06 ], [ x - 0.19, wheelY + 0.02, zc ], [ x + 0.19, wheelY + 0.02, zc ] ) );
	for ( const s of [ - 1, 1 ] ) parts.rod( frame, [ x + 0.45, RAIL_TOP + 0.3, zc + s * 0.18 ], [ x + 0.75, RAIL_TOP + 0.45, zc + s * 0.18 ], 0.015, 6 );
	parts.rod( frame, [ x + 0.75, RAIL_TOP + 0.45, zc - 0.18 ], [ x + 0.75, RAIL_TOP + 0.45, zc + 0.18 ], 0.016, 6 );
	// Sparks and grit: a little dark fan on the ballast past the cut.
	parts.box( mat( 0x2c2a27, { roughness: 1 } ), [ 0.4, 0.005, 0.25 ], [ x - 0.35, RAIL_TOP - 7.31 * IN - 0.12, zc ] );

	// Drill: a clamp on the rail base, the motor body and a bit into the web, on the outside.
	const zd = 1.4;
	parts.box( frame, [ 0.32, 0.06, 0.22 ], [ x + 0.04, RAIL_TOP - 7.31 * IN - 0.01, zd ] );
	parts.box( frame, [ 0.04, 0.2, 0.22 ], [ x - 0.12, RAIL_TOP - 7.31 * IN, zd ] );
	parts.box( mat( 0x2f62a8, { roughness: 0.5, metalness: 0.3 } ), [ 0.36, 0.22, 0.24 ], [ x + 0.32, web - 0.11, zd ] );
	parts.box( BLACK(), [ 0.16, 0.12, 0.18 ], [ x + 0.32, web + 0.11, zd ] );
	parts.rod( STEEL(), [ x + 0.14, web, zd ], [ x + 0.01, web, zd ], 0.012, 8 );
	parts.rod( frame, [ x + 0.5, web + 0.05, zd ], [ x + 0.72, web + 0.18, zd ], 0.018, 6 );

	// New joint bars (36 in) and a bag of bolts on the shoulder.
	const shoulder = 18 * IN;
	for ( const dx of [ - 0.09, 0.09 ] ) parts.box( mat( 0x3e3b38, { roughness: 0.6, metalness: 0.5 } ), [ 0.12, 0.09, 36 * IN ], [ 1.38 + dx, shoulder, - 2.0 ] );
	parts.box( mat( 0x6a6255, { roughness: 0.9 } ), [ 0.22, 0.14, 0.18 ], [ 1.4, shoulder, - 1.3 ] );
	return parts.build();

}

// --- glazing robot -----------------------------------------------------------------------------

// A compact tracked glazing robot with its four outriggers down, a short mast and a reach arm out
// front ending in a four-pad vacuum head, holding a 10 × 5 ft pane upright just off the ground,
// with the walk-behind controls at the back.
function glazingRobot() {

	const parts = new Parts();
	const body = ORANGE();
	tracks( parts, { length: 1.7, width: 0.95, shoe: 0.22, height: 0.36 } );
	parts.box( body, [ 0.86, 0.48, 1.5 ], [ 0, 0.36, 0.1 ] );
	parts.box( FRAME(), [ 0.8, 0.42, 0.34 ], [ 0, 0.84, 0.64 ] );
	parts.box( mat( 0x3a3c3f, { roughness: 0.6 } ), [ 0.82, 0.04, 0.5 ], [ 0, 0.84, 0.2 ] );

	// Outriggers from the corners, down on pads.
	for ( const s of [ - 1, 1 ] ) {

		for ( const zz of [ - 0.55, 0.75 ] ) {

			const a = [ s * 0.4, 0.7, zz ];
			const b = [ s * 0.95, 0.45, zz + ( zz < 0 ? - 0.35 : 0.35 ) ];
			parts.add( body, memberGeometry( [ 0.08, 0.08 ], a, b ) );
			parts.rod( STEEL(), b, [ b[ 0 ], 0.05, b[ 2 ] ], 0.03, 8 );
			parts.cylinder( RUBBER(), 0.1, 0.05, [ b[ 0 ], 0, b[ 2 ] ], 14 );

		}

	}

	// Mast, reach arm and its ram.
	const mastTop = [ 0, 1.75, - 0.3 ];
	parts.add( body, memberGeometry( [ 0.24, 0.24 ], [ 0, 0.84, - 0.3 ], mastTop ) );
	const head = [ 0, 1.3, - 1.35 ];
	parts.add( body, memberGeometry( [ 0.2, 0.22 ], mastTop, head ) );
	parts.rod( STEEL(), [ 0, 1.0, - 0.45 ], [ 0, 1.45, - 0.95 ], 0.04, 10 );
	parts.rod( FRAME(), [ 0, 1.0, - 0.45 ], [ 0, 1.2, - 0.67 ], 0.055, 10 );

	// Vacuum head: tilt yoke, an H frame and four pads on the back of the pane.
	const zf = - 1.48;
	parts.box( FRAME(), [ 0.3, 0.3, 0.12 ], [ 0, head[ 1 ] - 0.15, - 1.4 ] );
	parts.box( FRAME(), [ 1.4, 0.08, 0.08 ], [ 0, 1.11, zf ] );
	for ( const s of [ - 1, 1 ] ) parts.box( FRAME(), [ 0.08, 0.8, 0.08 ], [ s * 0.65, 0.75, zf ] );
	for ( const s of [ - 1, 1 ] ) {

		for ( const y of [ 0.85, 1.45 ] ) {

			parts.rod( BLACK(), [ s * 0.65, y, zf - 0.02 ], [ s * 0.65, y, zf - 0.07 ], 0.15, 20 );
			parts.rod( FRAME(), [ s * 0.65, y, zf + 0.04 ], [ s * 0.65, y, zf - 0.03 ], 0.04, 8 );

		}

	}

	parts.box( mat( 0x1f3f75, { roughness: 0.5 } ), [ 0.2, 0.25, 0.12 ], [ 0.3, 1.2, - 1.38 ] );

	// The pane, 10 × 5 ft, its bottom 0.4 m up.
	const glass = mat( 0x8fb8c2, { roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.45 } );
	parts.box( glass, [ 10 * FT, 5 * FT, 0.012 ], [ 0, 0.38, zf - 0.077 ] );
	parts.box( mat( 0x4d5257, { roughness: 0.6, metalness: 0.3 } ), [ 10 * FT, 0.015, 0.016 ], [ 0, 0.37, zf - 0.077 ] );

	// Walk-behind controls at the back.
	parts.rod( FRAME(), [ - 0.3, 0.8, 0.85 ], [ - 0.3, 1.05, 1.15 ], 0.02, 8 );
	parts.rod( FRAME(), [ 0.3, 0.8, 0.85 ], [ 0.3, 1.05, 1.15 ], 0.02, 8 );
	parts.rod( FRAME(), [ - 0.3, 1.05, 1.15 ], [ 0.3, 1.05, 1.15 ], 0.02, 8 );
	parts.box( mat( 0x26282b, { roughness: 0.6 } ), [ 0.3, 0.12, 0.16 ], [ 0, 1.0, 1.08 ] );
	return parts.build();

}

// --- roof edge guardrail -----------------------------------------------------------------------

// Thirty feet of freestanding guardrail along a roof edge (the edge on z = 0, the roof behind):
// four counterweighted bases with their arms back across the roof on rubber pads, each carrying
// a stack of cast weights, an upright post at the edge with its brace, and galvanised top and
// mid rails with a toe board.
function roofGuardrail() {

	const parts = new Parts();
	const base = YELLOW();
	const galv = GALVANISED();
	const run = 30 * FT;
	const xs = [ - 1.5, - 0.5, 0.5, 1.5 ].map( i => i * 10 * FT * 0.98 );

	for ( const x of xs ) {

		// Arm back 1.6 m across the roof, pads under it, weights at the back.
		parts.box( base, [ 0.08, 0.08, 1.6 ], [ x, 0.03, 0.85 ] );
		for ( const z of [ 0.2, 1.5 ] ) parts.box( RUBBER(), [ 0.25, 0.03, 0.25 ], [ x, 0, z ] );
		for ( let i = 0; i < 3; i ++ ) parts.cylinder( mat( 0x34363a, { roughness: 0.7, metalness: 0.3 } ), 0.2, 0.07, [ x, 0.11 + i * 0.075, 1.45 ], 20 );
		parts.cylinder( base, 0.03, 0.35, [ x, 0.11, 1.45 ], 8 );
		// Post near the edge and its brace back to the arm.
		parts.box( base, [ 0.05, 1.07, 0.05 ], [ x, 0.03, 0.1 ] );
		parts.add( base, memberGeometry( [ 0.04, 0.04 ], [ x, 0.75, 0.1 ], [ x, 0.1, 0.8 ] ) );

	}

	for ( const y of [ 1.07, 0.53 ] ) parts.rod( galv, [ - run / 2, y, 0.07 ], [ run / 2, y, 0.07 ], 0.024, 8 );
	parts.box( galv, [ run, 0.15, 0.02 ], [ 0, 0.04, 0.06 ] );
	for ( const s of [ - 1, 1 ] ) parts.sphere( galv, 0.03, [ s * run / 2, 1.07, 0.07 ], [ 8, 6 ] );
	return parts.build();

}

// --- tower crane foundation before the pour ----------------------------------------------------

// A 20 ft square, 5 ft deep tower crane base ready for concrete: lean blinding, plywood edge forms
// braced from outside, a bottom mat and a top mat of #8 bars both ways on stools, and the four
// cast-in anchor legs for a 2 m mast held square and level by their steel setting frame on top.
function craneBase() {

	const parts = new Parts();
	const side = 20 * FT;
	const deep = 5 * FT;
	const rebar = REBAR();
	const ply = mat( 0xb8935b, { roughness: 0.85 } );

	parts.box( CONCRETE(), [ side + 0.4, 0.075, side + 0.4 ], [ 0, 0, 0 ] );
	const y0 = 0.075;

	// Edge forms with studs and kickers outside.
	for ( const s of [ - 1, 1 ] ) {

		parts.box( ply, [ side + 0.04, deep, 0.02 ], [ 0, y0, s * ( side / 2 + 0.01 ) ] );
		parts.box( ply, [ 0.02, deep, side + 0.04 ], [ s * ( side / 2 + 0.01 ), y0, 0 ] );
		for ( let t = - side / 2 + 0.3; t <= side / 2 - 0.29; t += 0.6 ) {

			parts.box( LUMBER(), [ 0.04, deep, 0.09 ], [ t, y0, s * ( side / 2 + 0.065 ) ] );
			parts.box( LUMBER(), [ 0.09, deep, 0.04 ], [ s * ( side / 2 + 0.065 ), y0, t ] );

		}

		for ( let t = - side / 2 + 0.6; t <= side / 2 - 0.5; t += 1.8 ) {

			parts.add( LUMBER(), memberGeometry( [ 0.04, 0.09 ], [ t, deep - 0.2, s * ( side / 2 + 0.12 ) ], [ t, y0, s * ( side / 2 + 1.0 ) ] ) );
			parts.add( LUMBER(), memberGeometry( [ 0.09, 0.04 ], [ s * ( side / 2 + 0.12 ), deep - 0.2, t ], [ s * ( side / 2 + 1.0 ), y0, t ] ) );

		}

	}

	// Mats: bars at 8 in both ways, 3 in cover, a bottom mat and a top mat.
	const r = 0.0127;
	const inner = side / 2 - 0.075;
	const count = Math.round( ( side - 0.15 ) / ( 8 * IN ) );
	for ( const [ ya, yb ] of [ [ y0 + 0.075 + r, y0 + 0.075 + 3 * r ], [ y0 + deep - 0.075 - 3 * r, y0 + deep - 0.075 - r ] ] ) {

		for ( let i = 0; i <= count; i ++ ) {

			const t = - inner + i * 2 * inner / count;
			parts.rod( rebar, [ - inner, ya, t ], [ inner, ya, t ], r, 5 );
			parts.rod( rebar, [ t, yb, - inner ], [ t, yb, inner ], r, 5 );

		}

	}

	// Stools holding the top mat up.
	for ( let i = - 3; i <= 3; i += 2 ) {

		for ( let j = - 3; j <= 3; j += 2 ) parts.rod( rebar, [ i * 0.8, y0 + 0.1, j * 0.8 ], [ i * 0.8, y0 + deep - 0.12, j * 0.8 ], 0.016, 5 );

	}

	// Anchor legs: four box-section stubs on base plates, their tops standing a foot and a half
	// out of the concrete, on a 2 m square, and the setting frame bolted across their tops.
	const legs = mat( 0x7e8286, { roughness: 0.55, metalness: 0.5 } );
	const setting = mat( 0xb02a1f, { roughness: 0.55, metalness: 0.3 } );
	const h = 1.0;
	const top = y0 + deep + 0.45;
	for ( const sx of [ - 1, 1 ] ) {

		for ( const sz of [ - 1, 1 ] ) {

			const px = sx * h;
			const pz = sz * h;
			parts.box( legs, [ 0.45, 0.04, 0.45 ], [ px, y0 + 0.3, pz ] );
			parts.box( legs, [ 0.22, top - y0 - 0.34, 0.22 ], [ px, y0 + 0.34, pz ] );
			parts.box( legs, [ 0.3, 0.03, 0.3 ], [ px, top, pz ] );

		}

	}

	for ( const s of [ - 1, 1 ] ) {

		parts.box( setting, [ 2 * h + 0.6, 0.25, 0.15 ], [ 0, top + 0.03, s * h ] );
		parts.box( setting, [ 0.15, 0.25, 2 * h - 0.15 ], [ s * h, top + 0.03, 0 ] );

	}

	parts.add( setting, memberGeometry( [ 0.12, 0.15 ], [ - h, top + 0.18, - h ], [ h, top + 0.18, h ] ) );
	return parts.build();

}

// --- pump jack scaffold ------------------------------------------------------------------------

// Two 20 ft pump jack poles (doubled 2 × 4s) standing 30 in out from a 24 ft run of sheathed
// two-storey wall, braced to it at the top, with the pump jacks raised to 8 ft carrying two planks
// on their arms towards the wall, and a guardrail on the outside of the poles.
function pumpJack() {

	const parts = new Parts();
	const osb = mat( 0xc7a56e, { roughness: 0.9 } );
	const wrap = mat( 0xe9eaec, { roughness: 0.8 } );
	const lumber = LUMBER();
	const jack = mat( 0x8a8f94, { roughness: 0.5, metalness: 0.6 } );
	const wall = 24 * FT;
	const wallH = 5.9;
	const poleZ = - 0.76;
	const poleH = 20 * FT;
	const deck = 8 * FT;

	// Wall: framing behind, sheathing on the front, house wrap on the lower half already.
	parts.box( lumber, [ wall, wallH, 0.14 ], [ 0, 0, 0.09 ] );
	parts.box( osb, [ wall, wallH, 0.012 ], [ 0, 0, 0.014 ] );
	parts.box( wrap, [ wall - 0.4, 2.4, 0.004 ], [ 0, 0.3, 0.005 ] );
	parts.box( lumber, [ wall, 0.08, 0.16 ], [ 0, wallH, 0.09 ] );

	for ( const x of [ - 2.8, 2.8 ] ) {

		// Pole on its foot, the top bracket back to the wall.
		parts.box( lumber, [ 0.09, poleH, 0.14 ], [ x, 0.04, poleZ ] );
		parts.box( jack, [ 0.2, 0.04, 0.24 ], [ x, 0, poleZ ] );
		parts.add( jack, memberGeometry( [ 0.04, 0.04 ], [ x, wallH - 0.3, poleZ + 0.07 ], [ x, wallH - 0.3, 0.0 ] ) );
		parts.add( jack, memberGeometry( [ 0.03, 0.03 ], [ x, wallH - 0.3, - 0.1 ], [ x + 0.6, wallH - 0.3, 0.0 ] ) );
		parts.add( jack, memberGeometry( [ 0.03, 0.03 ], [ x, wallH - 0.3, - 0.1 ], [ x - 0.6, wallH - 0.3, 0.0 ] ) );

		// The jack round the pole, its platform arm towards the wall and its foot pedal.
		parts.box( jack, [ 0.16, 0.36, 0.22 ], [ x, deck - 0.3, poleZ ] );
		parts.add( jack, memberGeometry( [ 0.05, 0.06 ], [ x, deck - 0.03, poleZ + 0.1 ], [ x, deck - 0.03, - 0.12 ] ) );
		parts.add( jack, memberGeometry( [ 0.04, 0.04 ], [ x, deck - 0.03, - 0.14 ], [ x, deck - 0.4, poleZ + 0.1 ] ) );
		parts.rod( jack, [ x + 0.08, deck - 0.2, poleZ ], [ x + 0.35, deck - 0.3, poleZ - 0.1 ], 0.015, 6 );

		// Guardrail brackets on the outside.
		parts.add( jack, memberGeometry( [ 0.04, 0.04 ], [ x, deck + 0.95, poleZ - 0.07 ], [ x, deck + 0.95, poleZ - 0.2 ] ) );
		parts.add( jack, memberGeometry( [ 0.04, 0.04 ], [ x, deck + 0.5, poleZ - 0.07 ], [ x, deck + 0.5, poleZ - 0.2 ] ) );

	}

	// Two planks on the arms, and the guardrail and midrail (2 × 4s) outside.
	for ( const z of [ poleZ + 0.24, poleZ + 0.5 ] ) parts.box( mat( 0xb48f5a, { roughness: 0.9 } ), [ 20 * FT, 0.05, 0.24 ], [ 0, deck, z ] );
	for ( const y of [ deck + 0.95, deck + 0.5 ] ) parts.box( lumber, [ 6.2, 0.09, 0.04 ], [ 0, y - 0.045, poleZ - 0.22 ] );
	return parts.build();

}
