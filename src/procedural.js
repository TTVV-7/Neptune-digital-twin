import {
	BoxGeometry,
	CylinderGeometry,
	ExtrudeGeometry,
	Group,
	Mesh,
	MeshStandardMaterial,
	Shape,
	Vector2,
} from 'three';
import { buildExcavator, EXCAVATOR_20T, EXCAVATOR_MINI } from './excavator-model.js';
import { hPileBundle, hydraulicShoreItem, sheetPileBundle, trenchBoxItem, trenchPanelItem } from './shoring-models.js';
import { trailer } from './trailers.js';
import { containerCanopy, fabricShelter, plywoodHoarding, popUpCanopy, scaffoldEnclosure, screenedFence } from './covers.js';
import { dewateringBag, fracTank, flocDosingTrailer, sandFilterSkid, trashPump, weirTank } from './water-treatment.js';
import { person, PEOPLE_ITEMS } from './people.js';
import { POWER_ITEMS } from './power-models.js';
import { TEMP_POWER_ITEMS } from './temp-power.js';
import { CRANE_ITEMS } from './crane-models.js';
import { MORE_CRANE_ITEMS } from './more-cranes.js';
import { TRUCK_ITEMS } from './truck-models.js';
import { KART_ITEM } from './kart.js';
import { fencePanel } from './fence-panel.js';
import { EXTRA_ITEMS } from './site-extras.js';
import { FOUNDATION_ITEMS } from './foundation-rigs.js';
import { MORE_PLANT_ITEMS } from './more-plant.js';
import { BATCH_PLANT_ITEMS } from './batch-plant.js';
import { CONTAINER_ITEMS, shippingContainer } from './containers.js';
import { CIVIL_ITEMS } from './civil-pieces.js';
import { ENVIRONMENTAL_ITEMS } from './environmental.js';
import { TOOL_ITEMS } from './tools-attachments.js';
import { HEAVY_CIVIL_ITEMS } from './heavy-civil.js';
import { TUNNEL_FORMWORK_ITEMS } from './tunnel-formwork.js';
import { ROAD_ITEMS } from './road-plant.js';
import { UTILITY_PLANT_ITEMS } from './utility-plant.js';
import { SAFETY_ITEMS } from './site-safety.js';
import { RENEWABLE_ITEMS } from './renewables.js';
import { PIPELINE_ITEMS } from './pipeline.js';
import { EARTHMOVING_ITEMS } from './earthmoving.js';
import { BUILDING_MATERIAL_ITEMS } from './building-materials.js';
import { BRIDGE_HIGHWAY_ITEMS } from './bridge-highway.js';
import { FITOUT_DEMO_ITEMS } from './fitout-demo.js';
import { SITE_LOGISTICS_ITEMS } from './site-logistics.js';
import { TRUCKS_TRAILERS_ITEMS } from './trucks-trailers.js';
import { GROUNDWORKS_ITEMS } from './groundworks-trenchless.js';
import { CLEARING_LANDSCAPING_ITEMS } from './clearing-landscaping.js';
import { YARD_LOGISTICS_ITEMS } from './yard-logistics.js';
import { MARINE_WORKS_ITEMS } from './marine-works.js';
import { GRID_ENERGY_ITEMS } from './grid-energy.js';
import { CIVIL_RAIL_STOCK_ITEMS } from './civil-rail-stock.js';
import { RAIL_SITE_GEAR_ITEMS } from './rail-site-gear.js';
import { WELFARE_CIVIL_RAIL_ITEMS } from './welfare-civil-rail.js';
import { SERVICES_STREET_RAIL_ITEMS } from './services-street-rail.js';
import { UTILITY_YARD_RAIL_ITEMS } from './utility-yard-rail.js';
import { SEWER_STREET_MONITOR_ITEMS } from './sewer-street-monitor.js';
import { WELFARE_POWER_ACCESS_ITEMS } from './welfare-power-access.js';
import { PUMP_RETENTION_RAIL_ITEMS } from './pump-retention-rail.js';
import { CONVEYOR_LOADTEST_STREET_ITEMS } from './conveyor-loadtest-street.js';
import { ROADRAIL_JUMBO_PARKLET_ITEMS } from './roadrail-jumbo-parklet.js';
import { PIGGYBACK_SPMT_WICK_ITEMS } from './piggyback-spmt-wick.js';
import { THERMITE_WIRESAW_PUGMILL_ITEMS } from './thermite-wiresaw-pugmill.js';
import { HELICAL_BARRIER_CROSSING_ITEMS } from './helical-barrier-crossing.js';
import { LAGGING_MAGNET_GLAZING_ITEMS } from './lagging-magnet-glazing.js';

// Common site pieces generated in code at real North American dimensions, in metres. Each builder
// returns a Group standing on y = 0 with its front (door, open side or sloped end) facing -Z, so
// heading 0 points it north. No downloads and no licences to track.

const FT = 0.3048;
const IN = 0.0254;

export const PROCEDURAL_ITEMS = [
	// Weights marked "~" in a name are what a row of them adds up (rows.js): 27 ft³ of concrete in a
	// barrier, 31 ft³ in a block, at 150 lb/ft³.
	{ id: 'jersey-barrier', name: 'Concrete jersey barrier (10 ft, ~1.9 t)', category: 'Barriers & fencing', build: jerseyBarrier },
	{ id: 'lock-block', name: 'Concrete lock block (5 x 2.5 ft, ~2.1 t)', category: 'Barriers & fencing', build: lockBlock },
	{ id: 'bollard-pipe', name: 'Steel pipe bollard (6 in, 4 ft high)', category: 'Barriers & fencing', build: pipeBollard },
	// A row of fence panels (rows.js) has them 10 ft apart, sharing the foot at each joint as on site,
	// rather than their boxes (feet and all) touching.
	{ id: 'fence-panel', name: 'Temporary fence panel (10 x 6 ft)', category: 'Barriers & fencing', build: fencePanel, rowLength: 10 * FT },
	{ id: 'fence-run-screened', name: 'Temporary fence with privacy screen, 9.1 m run (3 × 10 ft panels)', category: 'Barriers & fencing', build: () => screenedFence( 3 ), rowLength: 30 * FT },
	{ id: 'hoarding-plywood-10m', name: 'Plywood hoarding, 10 m run (2.4 m / 8 ft high)', category: 'Barriers & fencing', build: () => plywoodHoarding( 10 ) },
	// Modular trailers (trailers.js); the box size is in the name, the card adds stairs and HVAC.
	{ id: 'office-trailer-8x20', name: 'Site office trailer 2.4 × 6.1 m (8 × 20 ft)', category: 'Site trailers & containers', build: () => trailer( 'office-trailer-8x20' ) },
	{ id: 'office-trailer-8x32', name: 'Site office trailer 2.4 × 9.8 m (8 × 32 ft)', category: 'Site trailers & containers', build: () => trailer( 'office-trailer-8x32' ) },
	{ id: 'office-trailer-10x40', name: 'Site office trailer 3.0 × 12.2 m (10 × 40 ft)', category: 'Site trailers & containers', build: () => trailer( 'office-trailer-10x40' ) },
	{ id: 'site-office-trailer', name: 'Site office trailer 3.7 × 18.3 m (12 × 60 ft)', category: 'Site trailers & containers', build: () => trailer( 'site-office-trailer' ) },
	{ id: 'office-double-wide-24x60', name: 'Site office trailer, double-wide 7.3 × 18.3 m (24 × 60 ft)', category: 'Site trailers & containers', build: () => trailer( 'office-double-wide-24x60' ) },
	{ id: 'washroom-trailer-8x28', name: 'Washroom / shower trailer 2.4 × 8.5 m (8 × 28 ft)', category: 'Site trailers & containers', build: () => trailer( 'washroom-trailer-8x28' ) },
	{ id: 'lunchroom-trailer-12x40', name: 'Lunchroom / dry trailer 3.7 × 12.2 m (12 × 40 ft)', category: 'Site trailers & containers', build: () => trailer( 'lunchroom-trailer-12x40' ) },
	{ id: 'container-20', name: 'Shipping container (20 ft)', category: 'Site trailers & containers', keywords: 'sea can seacan conex iso shipping container storage 20 foot', build: () => shippingContainer( { length: 6.058, color: 0x8e3b2a, pockets: [ - 1.025, 1.025 ] } ) },
	{ id: 'container-40hc', name: 'Shipping container (40 ft high cube)', category: 'Site trailers & containers', keywords: 'sea can seacan conex iso shipping container storage 40 foot high cube hc', build: () => shippingContainer( { length: 12.192, height: 2.896, color: 0x2a4f8e } ) },
	{ id: 'rolloff-20', name: 'Roll-off dumpster (20 yd)', category: 'Waste', build: () => rollOff( 4.5 * FT, 0x2f5f8f ) },
	{ id: 'rolloff-40', name: 'Roll-off dumpster (40 yd)', category: 'Waste', build: () => rollOff( 8 * FT, 0x3d6b3d ) },
	{ id: 'frontload-6yd', name: 'Front-load bin (6 yd)', category: 'Waste', build: frontLoadBin },
	{ id: 'light-tower', name: 'Light tower, towable (9 m mast up)', category: 'Power & air', build: lightTower },
	// Temporary covers (covers.js).
	{ id: 'fabric-shelter-9x18', name: 'Tension fabric shelter 9 × 18 m (30 × 60 ft)', category: 'Temporary covers', build: () => fabricShelter( 9, 18, { legs: 1.5, rise: 3.5, bays: 5, depth: 0.4, door: [ 3.6, 3.6 ] } ) },
	{ id: 'fabric-shelter-15x30', name: 'Tension fabric shelter 15 × 30 m (50 × 100 ft)', category: 'Temporary covers', build: () => fabricShelter( 15, 30, { legs: 2, rise: 5.6, bays: 6, depth: 0.6, door: [ 4.8, 4.8 ] } ) },
	{ id: 'container-canopy-40', name: 'Container canopy, 12.2 m (40 ft) span on two 40 ft containers', category: 'Temporary covers', build: containerShelter },
	{ id: 'popup-canopy-3x3', name: 'Pop-up canopy tent 3 × 3 m (10 × 10 ft)', category: 'Temporary covers', build: popUpCanopy },
	{ id: 'scaffold-enclosure', name: 'Scaffold weather enclosure 7.5 × 5 m (shrink-wrapped, 3 × 2 bays)', category: 'Temporary covers', build: () => scaffoldEnclosure() },
	// Temporary water treatment and dewatering (water-treatment.js); the IBC tote is under Materials.
	{ id: 'frac-tank-21k', name: 'Frac tank 12.2 × 2.4 m (21,000 gal / 500 bbl)', category: 'Dewatering & water treatment', build: fracTank },
	{ id: 'weir-tank-20', name: 'Weir / settling tank, open top 6.1 × 2.4 m (20 ft, 8,000 gal)', category: 'Dewatering & water treatment', build: weirTank },
	{ id: 'sand-filter-skid', name: 'Sand filter skid 3.7 × 1.8 m (12 × 6 ft, 3 × 36 in vessels)', category: 'Dewatering & water treatment', build: sandFilterSkid },
	{ id: 'floc-dosing-trailer', name: 'Flocculant dosing trailer (1,000 L tank)', category: 'Dewatering & water treatment', build: flocDosingTrailer },
	{ id: 'trash-pump-4in', name: 'Trash pump 100 mm (4 in) with suction and discharge hoses', category: 'Dewatering & water treatment', build: trashPump },
	{ id: 'dewatering-bag-15x30', name: 'Dewatering bag, geotextile 4.6 × 9.1 m (15 × 30 ft)', category: 'Dewatering & water treatment', build: () => dewateringBag() },
	// People for scale (people.js).
	{ id: 'worker-standing', name: 'Construction worker, standing (1.75 m)', category: 'People', build: () => person( 'worker-standing' ) },
	{ id: 'worker-walking', name: 'Construction worker, walking (1.75 m)', category: 'People', build: () => person( 'worker-walking' ) },
	{ id: 'flagger', name: 'Traffic control person with STOP/SLOW paddle', category: 'People', build: () => person( 'flagger' ) },
	// Workers at their jobs and a crew of three (people.js).
	...PEOPLE_ITEMS,
	{ id: 'pallet', name: 'Wooden pallet (48 x 40 in)', category: 'Materials', build: pallet },
	// Drivable: "drive" tunes race mode, and type 'excavator' gives them the digging controls (excavator.js).
	{ id: 'excavator-20t', name: 'Excavator (20 t)', category: 'Heavy equipment', build: () => buildExcavator( EXCAVATOR_20T ), drive: { type: 'excavator', topSpeed: 5.5, accel: 1.2, brake: 3, reverse: 5.5 } },
	{ id: 'excavator-mini', name: 'Mini excavator (3.5 t)', category: 'Heavy equipment', build: () => buildExcavator( EXCAVATOR_MINI ), drive: { type: 'excavator', topSpeed: 4.5, accel: 1.2, brake: 3, reverse: 4.5 } },
	// Shoring to stage and lay down; shoring.js lines excavations with the same pieces. Weights are
	// typical for steel boxes with 4 in walls, Z-sheets of 65 kg/m and HP310 x 79 piles.
	{ id: 'trench-box-8x16', name: 'Trench box (8 x 16 ft, ~2.9 t)', category: 'Shoring', build: () => trenchBoxItem( 16 ) },
	{ id: 'trench-box-8x20', name: 'Trench box (8 x 20 ft, ~3.5 t)', category: 'Shoring', build: () => trenchBoxItem( 20 ) },
	{ id: 'trench-box-8x24', name: 'Trench box (8 x 24 ft, ~4.1 t)', category: 'Shoring', build: () => trenchBoxItem( 24 ) },
	{ id: 'trench-box-stacker-4x20', name: 'Trench box stacker (4 x 20 ft, ~1.8 t)', category: 'Shoring', build: () => trenchBoxItem( 20, 4 ) },
	{ id: 'trench-box-panel', name: 'Trench box panel, lying flat (8 x 20 ft, ~1.6 t)', category: 'Shoring', build: trenchPanelItem },
	{ id: 'sheet-pile-bundle', name: 'Sheet piles, bundle of 10 (12 m, ~7.8 t)', category: 'Shoring', build: sheetPileBundle },
	{ id: 'h-pile-bundle', name: 'H-piles, bundle of 7 (HP310, 12 m, ~6.6 t)', category: 'Shoring', build: hPileBundle },
	{ id: 'hydraulic-shore', name: 'Hydraulic shore (8 ft rails, ~40 kg)', category: 'Shoring', build: hydraulicShoreItem },
	{ id: 'jump-ramp', name: 'Jump ramp (1.2 m)', category: 'Race', build: () => jumpRamp( 4, 7, 1.2 ) },
	{ id: 'jump-ramp-big', name: 'Jump ramp (3 m)', category: 'Race', build: () => jumpRamp( 6, 16, 3 ) },
	// Generators, compressors and fuel (power-models.js); mobile and tower cranes and telehandlers
	// (crane-models.js, tower-crane.js).
	...POWER_ITEMS,
	...CRANE_ITEMS,
	// More cranes, aerial work platforms, a material hoist, tower crane parts and rigging (more-cranes.js).
	...MORE_CRANE_ITEMS,
	// Temporary power: service pole, spider box, cord reel, cords and lights on stands (temp-power.js).
	...TEMP_POWER_ITEMS,
	// Tridem dump trucks, pups, transfer, end dump, belly dump and lowboy trailers (truck-models.js).
	...TRUCK_ITEMS,
	// A go-kart with a driver (kart.js), drivable like the other vehicles.
	KART_ITEM,
	// Rail track, an indirect-fired heater with its ducts and stop signs (site-extras.js).
	...EXTRA_ITEMS,
	// CSM rig, trench cutter, bentonite slurry plant, rebar cages, tremie rack, guide walls (foundation-rigs.js).
	...FOUNDATION_ITEMS,
	// Paving, pipeline and HDD plant, a mast climber, compactors, crane mats and road plates, rebar benches (more-plant.js).
	...MORE_PLANT_ITEMS,
	// A portable batch plant, its bin and silo, concrete tools, formwork and shoring frames (batch-plant.js).
	...BATCH_PLANT_ITEMS,
	// More sea cans (10 ft, 40 ft, doors open, colours, stacked, an office conversion), tool cribs,
	// a tool crib trailer, gang boxes and a tool cage (containers.js); the 20 ft and 40 ft high cube
	// above are built there too.
	...CONTAINER_ITEMS,
	// Precast culvert, manhole and pipe, pipe stacks, site entrance pieces, a signal trailer and survey kit (civil-pieces.js).
	...CIVIL_ITEMS,
	// Erosion and sediment control, washouts, spill containment, tree protection, a debris chute and a glass vacuum lifter (environmental.js).
	...ENVIRONMENTAL_ITEMS,
	// Hi-rail trucks, track machines, a turnout and track stops, staged attachments and small site gear (tools-attachments.js).
	...TOOL_ITEMS,
	// Barges, a push boat, skiff, turbidity curtain and sheet pile template; a screener, cone crusher and asphalt plant; high-reach and long-reach excavators and a pile driving rig (heavy-civil.js).
	...HEAVY_CIVIL_ITEMS,
	// Tunnel segments, MSV, muck train, vent fan and duct, shaft gantry, cutterhead; table, climbing, wall and column forms, slab shoring; drywall cart, material lift, tilt truck, mortar mixer, stair tower (tunnel-formwork.js).
	...TUNNEL_FORMWORK_ITEMS,
	// Road building and paving: rollers, the paving train, striping and patching (road-plant.js).
	...ROAD_ITEMS,
	// Digger derricks, pole and wire reel trailers, a puller-tensioner, cable reels, a cable plow, conduit, a handhole, vault and duct bank, a splicing tent, a jetter, a hydrant meter and bypass pumping (utility-plant.js).
	...UTILITY_PLANT_ITEMS,
	// Edge protection, fall arrest anchors, a lifeline, CCTV tower, turnstile, barrier arm, safety signs, wind sock and weather station (site-safety.js).
	...SAFETY_ITEMS,
	// Solar farm, battery storage and wind turbine construction, and a substation transformer haul (renewables.js).
	...RENEWABLE_ITEMS,
	// A transmission pipeline spread: line pipe, stringing truck, wheel ditcher, bender, facing machine, weld shack, rig welder, vacuum lifter, holiday detector, pillows, weights, padder, track carrier, hydrotest skid and test head (pipeline.js).
	...PIPELINE_ITEMS,
	// Scraper, D10 dozer, 90 t and hammer excavators, 988 loader, 100 t haul truck, water wagon; drill rig, magazine, impact crusher, wash plant; truck scale and scale house; VMS, TMA and hydroseeder (earthmoving.js).
	...EARTHMOVING_ITEMS,
	// Building structure and envelope: braced tilt-up panel, precast plank, double tee, wall panels and stairs, joists, girder, deck, trusses, glulam, CLT, curtain wall and windows, rebar and roofing (building-materials.js).
	...BUILDING_MATERIAL_ITEMS,
	// Bridge girders (hauled and laid down), deck finisher, overhang brackets, pier cap falsework, tower bent, cofferdam, panel bridge, MSE panels, wall blocks, gabions, W-beam guardrail, sand barrels and an overhead sign (bridge-highway.js).
	...BRIDGE_HIGHWAY_ITEMS,
	// Interior fit-out (Baker scaffold, drywall lift, studs, duct, pipe cart, wire cart, threader), crated switchgear, RTU and chiller, dust wall, negative air machine, decon trailer, demolition robot, grapple and pulverizer excavators (fitout-demo.js).
	...FITOUT_DEMO_ITEMS,
	// Crane bucket, man basket, pallet forks, debris skip and material cage; cribbing and a cantilever rack; water and holding tanks, first aid trailer, balloon light, internet mast; barrier fence, radar speed trailer, AFAD and rumble strips (site-logistics.js).
	...SITE_LOGISTICS_ITEMS,
	// Knuckle-boom drywall truck, roll-off, pneumatic tanker, volumetric mixer, combo vac, side dump, crew van, 55 ft bucket truck, mechanic's truck; gooseneck, tag, utility, dump and fuel trailers and a loaded lowboy (trucks-trailers.js).
	...TRUCKS_TRAILERS_ITEMS,
	// Geotech drill rigs and a CPT truck, anchor, jet grout and vibro rigs, auger boring and pipe bursting pits, a microtunnel shaft, vac trailer, trench roller, mini dumper, walk-behind trencher, wellpoints and a deep well (groundworks-trenchless.js).
	...GROUNDWORKS_ITEMS,
	// Forestry mulcher and skid steer mulcher, feller buncher, grapple skidder, horizontal grinder, chipper, stump grinder, tree spade, compact TLB, stand-on loader, trommel, sod, bark blower and boom mower (clearing-landscaping.js).
	...CLEARING_LANDSCAPING_ITEMS,
	// RT forklift, yard ramp, gas cylinder cage, hazmat locker, flammables cabinet, trailer ADA ramp and stairs, GNSS base, rollback, front-load refuse, toilet service and counterweight trucks, welding screen, scaffold tubes and frames, insulation (yard-logistics.js).
	...YARD_LOGISTICS_ITEMS,
	// Marine works and dredging: hopper barge, split hull scow, harbour tug, landing craft, cutter suction dredge and floating pipeline, sectional barge, excavator on a spud barge, timber dolphin, work dock and gangway, buoy, wharf edge, life ring and dive station (marine-works.js).
	...MARINE_WORKS_ITEMS,
	// Substation transformer, breaker, bus structure, disconnect switch, control house and oil processing trailer; lattice towers, steel monopoles and a wood H-frame; a finished wind turbine and a guyed met tower (grid-energy.js).
	...GRID_ENERGY_ITEMS,
	// Ductile iron pipe, new rail and concrete ties as stocked, geotextile and geogrid rolls, nested stormwater chambers, a signal controller cabinet and raking shores (civil-rail-stock.js).
	...CIVIL_RAIL_STOCK_ITEMS,
	// An overhead line mast with its cantilever and wires, a colour light signal and a bulkhead flatcar of ties; a retractable loading platform, a chain-lift skip and welded wire mesh (rail-site-gear.js).
	...RAIL_SITE_GEAR_ITEMS,
	// An accessible portable toilet, a forward-tipping site dumper, a precast septic tank, a manhole guard rail and a core drill; a ballast hopper car and a signal instrument house (welfare-civil-rail.js).
	...WELFARE_CIVIL_RAIL_ITEMS,
	// A smoking shelter, a boot wash and an AED post; a lift station and a precast L-wall unit; a tank car and a track trolley; a food truck, a cluster mailbox and a street litter bin (services-street-rail.js).
	...SERVICES_STREET_RAIL_ITEMS,
	// A covered hopper car; a power line goalpost; a butt fusion machine, a gas regulator station and a telecom cabinet; corrugated steel pipe; a noise, dust and vibration monitor and a drinking water station (utility-yard-rail.js).
	...UTILITY_YARD_RAIL_ITEMS,
	// A sewer CCTV van, a CIPP inversion tower and a hot tapping machine; a monitoring total station and inclinometer and piezometer stick-ups; a curb ramp, a pedestrian signal pole and a parking pay station; an abrasive blast pot (sewer-street-monitor.js).
	...SEWER_STREET_MONITOR_ITEMS,
	// Stacked site cabins; a ground thaw heater, a desiccant dehumidifier and a battery power unit; a trench crossing walkway and scaffold planks; a GPR cart with locate marks and a concrete testing station (welfare-power-access.js).
	...WELFARE_POWER_ACCESS_ITEMS,
	// A concrete boom pump with its boom unfolded and a self-loading mixer; facade retention towers on kentledge; a fire department connection and an emergency shower and eyewash; a railway platform section and a level crossing; props in a stillage and H20 beam bundles; a confined space blower at a manhole (pump-retention-rail.js).
	...PUMP_RETENTION_RAIL_ITEMS,
	// A telescopic belt conveyor truck and a skip loader truck; a static pile load test under kentledge; plywood and 2×6 lumber units; a precast anti-ram planter; a survey drone on its landing pad; shared e-scooters in a parking bay and a temporary bus stop platform (conveyor-loadtest-street.js).
	...CONVEYOR_LOADTEST_STREET_ITEMS,
	// A road-rail excavator and a run of cable troughing; a shotcrete sprayer and a two-boom drilling jumbo; a press-in piler on a sheet pile wall; a rotating telehandler and a grab truck; a parklet and waste segregation bays (roadrail-jumbo-parklet.js).
	...ROADRAIL_JUMBO_PARKLET_ITEMS,
	// A flatbed truck with a piggyback forklift and an SPMT; a ring pile breaker and a wick drain rig; acoustic blankets on temporary fence; a centerbeam flatcar of lumber; a trench drain run; a site alarm point; a planetary floor grinder (piggyback-spmt-wick.js).
	...PIGGYBACK_SPMT_WICK_ITEMS,
	// An aluminothermic rail weld being made; a diamond wire saw cutting a pier and a wall saw cutting a door opening; a hydrodemolition robot and its pump container; a masonry saw; a spray-injection pothole patcher; a pugmill plant; a steam vent stack; post-tensioning at a slab edge (thermite-wiresaw-pugmill.js).
	...THERMITE_WIRESAW_PUGMILL_ITEMS,
	// A helical pile screwed in by an excavator; a steel flying shore between two buildings; a mobile barrier trailer; an infrared asphalt heater; a walk-behind thermoplastic striper; a crosswalk with rapid flashing beacons; a bike-share dock; a rail-bound spike driver; ductile iron fittings and valves on pallets; a road widener (helical-barrier-crossing.js).
	...HELICAL_BARRIER_CROSSING_ITEMS,
	// A soldier pile and lagging wall; slide rail trench shoring; a roofing ladder hoist; a street tree pit with grate and guard; an excavator with a scrap magnet; a rail saw and rail drill; a glazing robot; a counterweighted roof edge guardrail; a tower crane base before the pour; a pump jack scaffold (lagging-magnet-glazing.js).
	...LAGGING_MAGNET_GLAZING_ITEMS,
].map( item => ( { ...item, front: '-z', procedural: true } ) );

export function buildProcedural( id ) {

	const item = PROCEDURAL_ITEMS.find( i => i.id === id );
	if ( ! item ) throw new Error( `No built-in item called "${ id }".` );
	const group = item.build();
	group.name = item.name;
	return group;

}

// --- helpers ---------------------------------------------------------------------------------

const materials = new Map();
function mat( color, { roughness = 0.8, metalness = 0, ...rest } = {} ) {

	const key = JSON.stringify( [ color, roughness, metalness, rest ] );
	if ( ! materials.has( key ) ) {

		const material = new MeshStandardMaterial( { color, roughness, metalness, ...rest } );
		material.userData.shared = true;
		materials.set( key, material );

	}

	return materials.get( key );

}

const CONCRETE = () => mat( 0xb5b3ab, { roughness: 0.95 } );
const STEEL = () => mat( 0x8a8f94, { roughness: 0.5, metalness: 0.6 } );
const BLACK = () => mat( 0x1d1f21, { roughness: 0.7 } );

// A box of size [x, y, z] whose base sits at height y0, centred on (x0, z0).
function box( parent, material, [ sx, sy, sz ], [ x0 = 0, y0 = 0, z0 = 0 ] = [] ) {

	const mesh = new Mesh( new BoxGeometry( sx, sy, sz ), material );
	mesh.position.set( x0, y0 + sy / 2, z0 );
	parent.add( mesh );
	return mesh;

}

function cylinder( parent, material, radius, height, [ x0 = 0, y0 = 0, z0 = 0 ] = [], segments = 16 ) {

	const mesh = new Mesh( new CylinderGeometry( radius, radius, height, segments ), material );
	mesh.position.set( x0, y0 + height / 2, z0 );
	parent.add( mesh );
	return mesh;

}

// A side profile (points in [z, y]) extruded across x by `width`, centred on x = 0.
function profile( parent, material, points, width ) {

	const shape = new Shape( points.map( ( [ z, y ] ) => new Vector2( z, y ) ) );
	const geometry = new ExtrudeGeometry( shape, { depth: width, bevelEnabled: false } );
	geometry.rotateY( - Math.PI / 2 );
	geometry.translate( width / 2, 0, 0 );
	const mesh = new Mesh( geometry, material );
	parent.add( mesh );
	return mesh;

}

// --- barriers & fencing ----------------------------------------------------------------------

// New Jersey profile: 24 in base, 3 in lip, 55° slope to 13 in, 84° slope to the 6 in top at 32 in.
function jerseyBarrier() {

	const group = new Group();
	const half = [ [ 12 * IN, 0 ], [ 12 * IN, 3 * IN ], [ 5 * IN, 13 * IN ], [ 3 * IN, 32 * IN ] ];
	const points = [ ...half, ...half.slice().reverse().map( ( [ x, y ] ) => [ - x, y ] ) ];
	// Profile across z here, extruded along x (the barrier's length).
	profile( group, CONCRETE(), points, 10 * FT );
	return group;

}

function lockBlock() {

	const group = new Group();
	const material = mat( 0xa8a59c, { roughness: 0.95 } );
	box( group, material, [ 5 * FT, 2.5 * FT, 2.5 * FT ] );
	for ( const x of [ - 1.25 * FT, 1.25 * FT ] ) cylinder( group, material, 0.15, 0.1, [ x, 2.5 * FT, 0 ], 20 );
	return group;

}

// A 6 in schedule 40 pipe filled with concrete, painted safety yellow, on a plate bolted to the
// slab (a temporary one, rather than one cast in), with a cap on top.
function pipeBollard() {

	const group = new Group();
	const yellow = mat( 0xf2c200, { roughness: 0.55, metalness: 0.2 } );
	box( group, STEEL(), [ 0.3, 0.02, 0.3 ] );
	cylinder( group, yellow, 0.084, 1.2, [ 0, 0.02, 0 ], 20 );
	const cap = cylinder( group, yellow, 0.084, 0.06, [ 0, 1.22, 0 ], 20 );
	cap.scale.set( 0.9, 1, 0.9 );
	return group;

}

// --- site trailers & containers --------------------------------------------------------------

// A fabric canopy over the 40 ft (12.2 m) gap between two 40 ft containers, doors to the front, as
// set up for a covered work or storage area between them (covers.js makes the canopy).
function containerShelter() {

	const group = new Group();
	const clear = 40 * FT;
	const width = 2.438;
	const height = 2.591;
	for ( const [ side, color ] of [ [ - 1, 0x8e3b2a ], [ 1, 0x2a4f8e ] ] ) {

		const box = shippingContainer( { length: 12.192, height, color } );
		box.position.x = side * ( clear / 2 + width / 2 );
		group.add( box );

	}

	group.add( containerCanopy( { clear, length: 12.192, height } ) );
	return group;

}

// --- waste -----------------------------------------------------------------------------------

// Open-top roll-off bin, 22 x 7.5 ft, sloped front end (facing -Z) and rear swing door.
function rollOff( height, color ) {

	const group = new Group();
	const length = 22 * FT;
	const width = 7.5 * FT;
	const paint = mat( color, { roughness: 0.7, metalness: 0.3 } );
	const plate = 0.05;
	const slope = 0.9;
	const z0 = - length / 2;

	// Side walls: a profile with the sloped front, extruded as thin plates.
	const side = [ [ z0 + slope, 0.12 ], [ - z0, 0.12 ], [ - z0, height ], [ z0, height ], [ z0, height * 0.55 ] ];
	for ( const x of [ - width / 2 + plate / 2, width / 2 - plate / 2 ] ) profile( group, paint, side, plate ).position.x += x;

	// Floor, sloped front, back door.
	box( group, paint, [ width, plate, length - slope ], [ 0, 0.12, slope / 2 ] );
	const front = box( group, paint, [ width, plate, Math.hypot( slope, height * 0.55 - 0.12 ) ], [ 0, 0, 0 ] );
	front.rotation.x = Math.atan2( height * 0.55 - 0.12, slope );
	front.position.set( 0, ( 0.12 + height * 0.55 ) / 2, z0 + slope / 2 );
	box( group, paint, [ width, height * 0.45, plate ], [ 0, height * 0.55, z0 + plate / 2 ] );
	box( group, paint, [ width, height - 0.12, plate ], [ 0, 0.12, - z0 - plate / 2 ] );

	// Ribs and top rail.
	for ( let z = z0 + slope + 0.4; z < - z0; z += 0.9 ) {

		for ( const x of [ - width / 2 - 0.04, width / 2 + 0.04 ] ) box( group, paint, [ 0.08, height - 0.12, 0.08 ], [ x, 0.12, z ] );

	}

	for ( const x of [ - width / 2, width / 2 ] ) box( group, paint, [ 0.12, 0.12, length ], [ x, height - 0.12, 0 ] );

	// Long rails and rear rollers underneath.
	for ( const x of [ - 0.5, 0.5 ] ) box( group, BLACK(), [ 0.1, 0.12, length - 0.3 ], [ x, 0, 0 ] );
	for ( const x of [ - 0.7, 0.7 ] ) {

		const roller = cylinder( group, STEEL(), 0.1, 0.15, [ 0, 0, 0 ], 12 );
		roller.rotation.z = Math.PI / 2;
		roller.position.set( x, 0.1, - z0 - 0.3 );

	}

	return group;

}

// 6 yd front-load bin with sloped front (facing -Z), lids and fork pockets.
function frontLoadBin() {

	const group = new Group();
	const width = 6 * FT;
	const depth = 5.5 * FT;
	const height = 5.75 * FT;
	const paint = mat( 0x2e4f35, { roughness: 0.7, metalness: 0.3 } );
	const z0 = - depth / 2;
	profile( group, paint, [ [ z0 + 0.35, 0 ], [ - z0, 0 ], [ - z0, height ], [ z0, height * 0.7 ], [ z0, height * 0.45 ] ], width );

	// Two lids on top, slightly proud of the body.
	const lidLength = Math.hypot( depth, height * 0.3 );
	const tilt = Math.atan2( height * 0.3, depth );
	for ( const x of [ - width / 4, width / 4 ] ) {

		const lid = box( group, BLACK(), [ width / 2 - 0.04, 0.04, lidLength ], [ 0, 0, 0 ] );
		lid.rotation.x = - tilt;
		lid.position.set( x, height * 0.85 + 0.02, 0 );

	}

	// Fork pockets on the sides.
	for ( const x of [ - width / 2 - 0.08, width / 2 + 0.08 ] ) box( group, paint, [ 0.16, 0.2, depth * 0.8 ], [ x, height * 0.55, 0 ] );
	return group;

}

// --- site services ---------------------------------------------------------------------------

// Towable light tower with its mast raised and four lamps facing -Z.
function lightTower() {

	const group = new Group();
	const paint = mat( 0xf2b705, { roughness: 0.6, metalness: 0.2 } );
	box( group, paint, [ 1.4, 1.3, 2.2 ], [ 0, 0.45, 0 ] );
	box( group, STEEL(), [ 0.1, 0.1, 1.3 ], [ 0, 0.55, - 1.7 ] );
	for ( const x of [ - 0.78, 0.78 ] ) {

		const wheel = cylinder( group, BLACK(), 0.33, 0.2, [ 0, 0, 0 ], 16 );
		wheel.rotation.z = Math.PI / 2;
		wheel.position.set( x, 0.33, 0.2 );

	}

	// Outriggers with jack feet.
	for ( const [ x, z ] of [ [ - 1.3, - 0.9 ], [ 1.3, - 0.9 ], [ - 1.3, 0.9 ], [ 1.3, 0.9 ] ] ) {

		box( group, paint, [ Math.abs( x ), 0.08, 0.08 ], [ x / 2, 0.6, z ] );
		cylinder( group, STEEL(), 0.03, 0.6, [ x, 0, z ], 8 );

	}

	const mastHeight = 9;
	cylinder( group, STEEL(), 0.07, mastHeight - 1.75, [ 0, 1.75, 0.6 ], 12 );
	box( group, STEEL(), [ 2.0, 0.08, 0.08 ], [ 0, mastHeight - 0.1, 0.6 ] );
	const lamp = mat( 0xfff6d5, { emissive: 0xfff2c0, emissiveIntensity: 0.6, roughness: 0.2 } );
	for ( const x of [ - 0.75, - 0.25, 0.25, 0.75 ] ) {

		box( group, BLACK(), [ 0.42, 0.34, 0.16 ], [ x, mastHeight - 0.45, 0.55 ] );
		box( group, lamp, [ 0.36, 0.28, 0.02 ], [ x, mastHeight - 0.42, 0.46 ] );

	}

	return group;

}

// --- materials -------------------------------------------------------------------------------

// GMA pallet: 48 x 40 in, three stringers, seven top boards and five bottom boards.
function pallet() {

	const group = new Group();
	const wood = mat( 0xb8935a, { roughness: 0.9 } );
	const length = 48 * IN;
	const width = 40 * IN;
	const board = 5.5 * IN;
	const thickness = 0.016;
	const stringer = 3.5 * IN;
	for ( const z of [ - width / 2 + 0.019, 0, width / 2 - 0.019 ] ) box( group, wood, [ length, stringer, 0.038 ], [ 0, thickness, z ] );
	for ( let i = 0; i < 7; i ++ ) box( group, wood, [ board, thickness, width ], [ - length / 2 + board / 2 + i * ( length - board ) / 6, thickness + stringer, 0 ] );
	for ( let i = 0; i < 5; i ++ ) box( group, wood, [ board, thickness, width ], [ - length / 2 + board / 2 + i * ( length - board ) / 4, 0, 0 ] );
	return group;

}

// --- race ------------------------------------------------------------------------------------

// A wedge to drive up and launch off. You drive up from +Z and take off at the tall end, which
// faces -Z, so the ramp's heading is the direction you jump.
function jumpRamp( width, length, height ) {

	const group = new Group();
	const deck = mat( 0x6d7378, { roughness: 0.6, metalness: 0.5 } );
	profile( group, deck, [ [ length / 2, 0 ], [ - length / 2, height ], [ - length / 2, 0 ] ], width );

	// Yellow and black edges along the deck so it reads from a distance.
	const stripes = 8;
	const slope = Math.atan2( height, length );
	const run = Math.hypot( length, height );
	for ( let i = 0; i < stripes; i ++ ) {

		const t = ( i + 0.5 ) / stripes;
		for ( const x of [ - width / 2 + 0.08, width / 2 - 0.08 ] ) {

			const stripe = box( group, mat( i % 2 ? 0x1d1f21 : 0xf2b705, { roughness: 0.5 } ), [ 0.16, 0.02, run / stripes ], [ 0, 0, 0 ] );
			stripe.rotation.x = slope;
			stripe.position.set( x, t * height + 0.01, length / 2 - t * length );

		}

	}

	return group;

}

