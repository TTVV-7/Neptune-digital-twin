// Sets: a few library items that go together on site, placed in one go and laid out as they'd
// usually stand: a site office compound with its washroom, toilets, pickups and people; a
// concrete pour with the pump and mixers backed up to it; an excavator loading trucks. A set is
// placed like any item (it follows the pointer, R turns it, a click puts it down), and then each
// piece is its own placed item, to move, swap or delete like the rest.
//
// Each member is { item, right, forward, turn }: the library item's id, where it stands in metres
// to the right of and ahead of the set's middle, and how many degrees clockwise it's turned from
// the set's facing (its front faces the set's front at 0). A set is placed facing you, so "ahead"
// is the side nearest you: parking and the way in go there.
// Members whose item isn't in the library are left out, so a set still works without them.

export const SETS = [
	{
		id: 'set-site-office',
		name: 'Site office compound (office, lunchroom, washroom, toilets, parking)',
		keywords: 'site office trailer compound people workers parking',
		members: [
			// The trailers side by side, their stairs to the front, facing the parking.
			{ item: 'lunchroom-trailer-12x40', right: - 13.5, forward: 0, turn: 0 },
			{ item: 'office-trailer-10x40', right: 0, forward: 0, turn: 0 },
			{ item: 'washroom-trailer-8x28', right: 11.5, forward: 0, turn: 0 },
			{ item: 'porta-potty', right: 18, forward: 1, turn: 0 },
			{ item: 'porta-potty', right: 19.6, forward: 1, turn: 0 },
			{ item: 'pickup-truck', right: - 6, forward: 11, turn: 180 },
			{ item: 'pickup-truck', right: - 2, forward: 11, turn: 180 },
			{ item: 'pickup-truck', right: 2, forward: 11, turn: 180 },
			{ item: 'worker-standing', right: - 1.5, forward: 5, turn: 180 },
			{ item: 'worker-walking', right: 3, forward: 6, turn: 150 },
			{ item: 'worker-standing', right: - 0.5, forward: 5.6, turn: 10 },
			{ item: 'light-tower-led', right: - 23, forward: 4, turn: 0 },
			{ item: 'frontload-4yd', right: 19, forward: - 4, turn: 0 },
		],
	},
	{
		id: 'set-small-site-office',
		name: 'Small site office (8 × 32 ft office, toilet, pickup, 2 people)',
		keywords: 'site office trailer people',
		members: [
			{ item: 'office-trailer-8x32', right: 0, forward: 0, turn: 0 },
			{ item: 'porta-potty', right: 7, forward: 1, turn: 0 },
			{ item: 'pickup-truck', right: - 2, forward: 9, turn: 180 },
			{ item: 'worker-standing', right: - 0.5, forward: 4, turn: 180 },
			{ item: 'worker-standing', right: 0.6, forward: 4.3, turn: 20 },
		],
	},
	{
		id: 'set-concrete-pour',
		name: 'Concrete pour (boom pump, 2 mixer trucks, crew)',
		keywords: 'concrete pour pump mixer ready mix crew',
		members: [
			{ item: 'concrete-boom-pump-38m', right: 0, forward: 0, turn: 0 },
			// Backed up to the pump's hopper at its rear, the next one waiting its turn.
			{ item: 'concrete-mixer-truck', right: 0, forward: - 13, turn: 180 },
			{ item: 'concrete-mixer-truck', right: 5, forward: - 18, turn: 180 },
			{ item: 'worker-standing', right: 2.2, forward: - 6.5, turn: 270 },
			{ item: 'worker-walking', right: 3.5, forward: 4, turn: 0 },
			{ item: 'worker-standing', right: 5, forward: 6, turn: 90 },
			{ item: 'wheelbarrow', right: 4.5, forward: 3, turn: 30 },
			{ item: 'light-tower-led', right: - 5, forward: - 4, turn: 0 },
		],
	},
	{
		id: 'set-shotcrete',
		name: 'Shotcrete (line pump, small trailer pump, mixer truck, compressor, nozzle crew)',
		keywords: 'shotcrete gunite spray concrete line pump compressor',
		members: [
			{ item: 'concrete-trailer-pump-small', right: - 7, forward: 2, turn: 0 },
			{ item: 'concrete-line-pump-trailer', right: 0, forward: 0, turn: 0 },
			// Discharging into the pump's hopper at its back.
			{ item: 'concrete-mixer-truck', right: 0, forward: - 11, turn: 180 },
			{ item: 'compressor-towable-twin-axle', right: 5, forward: 1, turn: 0 },
			{ item: 'worker-standing', right: 1, forward: 6, turn: 0 },
			{ item: 'worker-standing', right: - 1, forward: 6.5, turn: 20 },
			{ item: 'worker-walking', right: 2.5, forward: - 4, turn: 270 },
			{ item: 'pallet-concrete-bags', right: 5, forward: - 5, turn: 0 },
		],
	},
	{
		id: 'set-bulk-excavation',
		name: 'Bulk excavation (excavator loading 2 tandem trucks, dozer, skid steer)',
		keywords: 'excavation earthworks excavator dump truck dozer skid steer loading',
		members: [
			{ item: 'excavator-20t', right: 0, forward: 0, turn: 0 },
			{ item: 'dump-truck-tandem', right: 7, forward: 1, turn: 0 },
			{ item: 'dump-truck-tandem', right: 7, forward: - 12, turn: 0 },
			{ item: 'crawler-dozer-d6', right: - 9, forward: - 3, turn: 0 },
			{ item: 'skid-steer-loader', right: - 6, forward: 7, turn: 200 },
			{ item: 'worker-standing', right: 3.5, forward: 7, turn: 180 },
		],
	},
	{
		id: 'set-mass-haul',
		name: 'Mass haul (large excavator, 2 articulated dump trucks, dozer, water truck)',
		keywords: 'mass haul earthworks excavator adt articulated dozer water truck',
		members: [
			{ item: 'excavator-40t', right: 0, forward: 0, turn: 0 },
			{ item: 'articulated-dump-truck', right: 8, forward: 1, turn: 0 },
			{ item: 'articulated-dump-truck-30t', right: 9, forward: - 14, turn: 0 },
			{ item: 'crawler-dozer-d6', right: - 10, forward: - 2, turn: 0 },
			{ item: 'water-truck-4000gal', right: - 8, forward: 12, turn: 90 },
		],
	},
	{
		id: 'set-paving',
		name: 'Grading and paving (grader, rollers, water truck, dump truck)',
		keywords: 'road paving grading gravel base asphalt roller grader compaction',
		members: [
			{ item: 'motor-grader', right: 0, forward: 0, turn: 0 },
			{ item: 'roller-single-drum-84in', right: 4.5, forward: - 4, turn: 0 },
			{ item: 'roller-tandem', right: - 4, forward: - 6, turn: 0 },
			{ item: 'water-truck-4000gal', right: 5, forward: - 16, turn: 0 },
			{ item: 'dump-truck-tandem', right: - 5, forward: - 18, turn: 0 },
			{ item: 'worker-standing', right: 8, forward: 4, turn: 270 },
		],
	},
	{
		id: 'set-paving-train',
		name: 'Asphalt paving train (distributor, trucks, transfer vehicle, paver, rollers)',
		keywords: 'paving train asphalt paving mtv shuttle buggy paver rollers tack distributor dump trucks mainline overlay',
		// In paving order along one lane: the distributor tacking ahead, a truck backed onto the
		// transfer vehicle's hopper with the next one waiting beside it, the transfer vehicle's
		// conveyor over the paver's hopper, a screed hand, then the breakdown, pneumatic and
		// finish rollers behind.
		members: [
			{ item: 'asphalt-distributor-truck', right: 0, forward: 40, turn: 0 },
			{ item: 'dump-truck-tandem', right: 4, forward: 27, turn: 0 },
			{ item: 'dump-truck-tandem', right: 0, forward: 22.3, turn: 0 },
			{ item: 'material-transfer-vehicle', right: 0, forward: 9.7, turn: 0 },
			{ item: 'asphalt-paver-10ft', right: 0, forward: 0, turn: 0 },
			{ item: 'worker-standing', right: 2.2, forward: - 3.6, turn: 270 },
			{ item: 'roller-tandem-67in', right: 0, forward: - 9, turn: 0 },
			{ item: 'roller-pneumatic-9wheel', right: 0.5, forward: - 17, turn: 0 },
			{ item: 'roller-tandem', right: - 0.8, forward: - 24, turn: 0 },
		],
	},
	{
		id: 'set-trucks',
		name: 'Gravel trucks (tandem, tridem, truck and pup, truck and transfer, tri-tri)',
		keywords: 'trucks gravel aggregate dump tandem tridem pup transfer tri-tri haul',
		// Side by side with their fronts lined up, the longer ones reaching further back.
		members: [
			{ item: 'dump-truck-tandem', right: - 9, forward: 1.3, turn: 0 },
			{ item: 'dump-truck-tridem', right: - 4.5, forward: 0.4, turn: 0 },
			{ item: 'truck-and-pup', right: 0, forward: - 3.9, turn: 0 },
			{ item: 'truck-and-transfer', right: 4.5, forward: - 5.1, turn: 0 },
			{ item: 'tri-tri', right: 9, forward: - 5.1, turn: 0 },
		],
	},
	{
		id: 'set-semi-trailers',
		name: 'Semi trailers (end dump, belly dump, lowboy, tanker, with tractors)',
		keywords: 'trucks semi tractor trailer end dump belly dump lowboy lowbed tanker haul highway',
		// Each tractor with its trailer hooked up behind: the trailer's front 2.4 m behind the
		// tractor's middle, so its kingpin sits just ahead of the tractor's rear axles.
		members: [
			{ item: 'semi-tractor-t800', right: - 6.75, forward: 4, turn: 0 },
			{ item: 'end-dump-trailer', right: - 6.75, forward: - 4.35, turn: 0 },
			{ item: 'semi-tractor-w900', right: - 2.25, forward: 4, turn: 0 },
			{ item: 'belly-dump-trailer', right: - 2.25, forward: - 4.55, turn: 0 },
			{ item: 'semi-tractor-t800', right: 2.25, forward: 4, turn: 0 },
			{ item: 'lowboy-trailer', right: 2.25, forward: - 6.5, turn: 0 },
			{ item: 'semi-tractor-w900', right: 6.75, forward: 4, turn: 0 },
			{ item: 'tanker-trailer', right: 6.75, forward: - 4.3, turn: 0 },
		],
	},
	{
		id: 'set-lane-closure',
		name: 'Lane closure (arrow board, 2 flaggers, cones)',
		keywords: 'traffic control lane closure flagger cones arrow board',
		members: [
			{ item: 'arrow-board-trailer', right: 0, forward: - 14, turn: 180 },
			{ item: 'flagger', right: 2.5, forward: - 22, turn: 180 },
			{ item: 'flagger', right: 2.5, forward: 22, turn: 0 },
			...[ - 18, - 12, - 6, 0, 6, 12, 18 ].map( forward => ( { item: 'traffic-cone', right: 1.5, forward, turn: 0 } ) ),
		],
	},
	{
		id: 'set-core-pour',
		name: 'High-rise core pour (tower crane, placing boom, silo, mixers, crew)',
		keywords: 'high rise tower crane core wall pour placing boom concrete silo mixer crew',
		members: [
			// The placing boom on its tower in the core, the crane beside the building, the trucks at
			// the street side discharging into the line pump's hopper.
			{ item: 'concrete-placing-boom-28m', right: 0, forward: 0, turn: 0 },
			{ item: 'tower-crane-luffing', right: - 22, forward: - 6, turn: 0 },
			{ item: 'mortar-silo', right: 10, forward: - 8, turn: 0 },
			{ item: 'concrete-mixer-truck', right: 4, forward: 10, turn: 180 },
			{ item: 'concrete-mixer-truck', right: 9, forward: 16, turn: 180 },
			{ item: 'worker-vest-tool-belt', right: 2, forward: 4, turn: 200 },
			{ item: 'worker-standing', right: - 2, forward: 4.5, turn: 160 },
			{ item: 'light-tower-led', right: - 7, forward: 7, turn: 0 },
		],
	},
	{
		id: 'set-steel-erection',
		name: 'Steel erection (truck crane, steel delivery, boom lift, welders)',
		keywords: 'structural steel erection crane truck delivery flatbed beams boom lift welder ironworkers',
		members: [
			{ item: 'crane-truck-50t', right: 0, forward: 0, turn: 0 },
			// The delivery pulled up alongside, its beams landed beside the trailer to be picked.
			{ item: 'semi-tractor-t800', right: 10, forward: - 6, turn: 0 },
			{ item: 'flatbed-trailer', right: 10, forward: - 17, turn: 0 },
			{ item: 'steel-beam-bundle-w12', right: 15, forward: - 17, turn: 0 },
			{ item: 'boom-lift-45ft-raised', right: - 9, forward: - 12, turn: 90 },
			{ item: 'worker-welder-machine', right: - 4, forward: - 18, turn: 270 },
			{ item: 'worker-welder', right: - 12, forward: - 19, turn: 90 },
			{ item: 'torch-cart-oxy-acetylene', right: - 2, forward: - 14, turn: 0 },
			{ item: 'worker-pointing', right: 5, forward: 7, turn: 200 },
		],
	},
	{
		id: 'set-masonry',
		name: 'Masonry laydown (bricks, block, mortar silo and mixer, telehandler, scaffold)',
		keywords: 'masonry brick block cmu mortar silo mixer telehandler scaffold laydown bricklayer',
		members: [
			{ item: 'pallet-bricks', right: 0, forward: 0, turn: 0 },
			{ item: 'pallet-bricks', right: 1.8, forward: 0, turn: 0 },
			{ item: 'pallet-bricks', right: 3.6, forward: 0, turn: 0 },
			{ item: 'pallet-cmu-blocks', right: 0, forward: 2.2, turn: 0 },
			{ item: 'pallet-cmu-blocks', right: 1.8, forward: 2.2, turn: 0 },
			{ item: 'mortar-silo', right: - 7, forward: - 2, turn: 0 },
			{ item: 'drum-mixer-portable', right: - 3.5, forward: 1, turn: 0 },
			{ item: 'sand-pile-small', right: - 7, forward: 4.5, turn: 0 },
			{ item: 'wheelbarrow', right: - 1.5, forward: 4, turn: 30 },
			{ item: 'pallet-jack', right: 3.6, forward: 3.6, turn: 90 },
			{ item: 'telehandler-10k-stowed', right: 10, forward: 4, turn: 270 },
			{ item: 'scaffold-tower-ringlock-mobile', right: 4, forward: - 5, turn: 0 },
			{ item: 'worker-vest-tool-belt', right: - 2, forward: 5.5, turn: 180 },
		],
	},
	{
		id: 'set-rebar-yard',
		name: 'Rebar and formwork yard (rebar, timber, plywood, tool crib, telehandler)',
		keywords: 'rebar reinforcing steel formwork timber lumber plywood yard tool crib telehandler',
		members: [
			{ item: 'rebar-bundle-ground', right: 0, forward: 0, turn: 0 },
			{ item: 'rebar-bundle-ground', right: 0, forward: 0.8, turn: 0 },
			{ item: 'rebar-bundle-ground', right: 0, forward: 1.6, turn: 0 },
			{ item: 'timber-bundle', right: 0, forward: 5, turn: 0 },
			{ item: 'timber-bundle', right: 0, forward: 7, turn: 0 },
			{ item: 'pallet-plywood', right: 5.5, forward: 6, turn: 0 },
			{ item: 'tool-crib-10', right: 9, forward: 0, turn: 270 },
			{ item: 'telehandler-10k-stowed', right: - 8, forward: 3, turn: 90 },
			{ item: 'worker-welder', right: 4, forward: 1.5, turn: 180 },
			{ item: 'worker-vest-tool-belt', right: 3, forward: 3.8, turn: 200 },
		],
	},
	{
		id: 'set-manhole-install',
		name: 'Storm sewer / manhole install (excavator, trench box, rings, pipe, truck)',
		keywords: 'storm sewer manhole install trench box excavator pipe utilities precast',
		members: [
			{ item: 'excavator-20t', right: 0, forward: 0, turn: 0 },
			{ item: 'trench-box-8x20', right: 7, forward: 0, turn: 0 },
			{ item: 'manhole-ring-precast', right: - 4, forward: 7, turn: 0 },
			{ item: 'manhole-ring-precast', right: - 2.5, forward: 7, turn: 0 },
			{ item: 'manhole-ring-precast', right: - 1, forward: 7, turn: 0 },
			{ item: 'rcp-pipe-stack-24in', right: - 9, forward: 2, turn: 0 },
			{ item: 'dump-truck-tandem', right: 9, forward: 11, turn: 180 },
			{ item: 'worker-standing', right: 4, forward: 5, turn: 270 },
			...[ - 6, - 2, 2, 6 ].map( forward => ( { item: 'traffic-cone', right: 12, forward, turn: 0 } ) ),
		],
	},
	{
		id: 'set-box-culvert-install',
		name: 'Box culvert install (crane, excavator, culvert sections laid and staged, laser)',
		keywords: 'box culvert install precast culvert crossing crane excavator laser storm drain sections',
		members: [
			// Three 8 ft sections laid end to end across the set, three more staged in front for the
			// rough-terrain crane to pick, the excavator trimming the bed at the far end.
			...[ - 2.44, 0, 2.44 ].map( right => ( { item: 'box-culvert-6x4', right, forward: 0, turn: 90 } ) ),
			...[ - 3, 0, 3 ].map( right => ( { item: 'box-culvert-6x4', right, forward: 7, turn: 0 } ) ),
			{ item: 'crane-rough-terrain-40t', right: 11, forward: 5, turn: 270 },
			{ item: 'excavator-20t', right: - 11, forward: - 1, turn: 90 },
			{ item: 'rotating-laser-tripod', right: 1, forward: - 4, turn: 0 },
			{ item: 'worker-pointing', right: 4.5, forward: 2.5, turn: 220 },
			{ item: 'worker-standing', right: - 3.5, forward: 2.8, turn: 180 },
			{ item: 'dump-truck-tandem', right: - 11, forward: 9, turn: 90 },
		],
	},
	{
		id: 'set-site-entrance',
		name: 'Site entrance (20 ft gate, fence, rumble grid, project sign, safety station, muster point)',
		keywords: 'site entrance gate access fence rumble grid track out sign board safety station muster point bins',
		members: [
			// The gate in the fence line, the track-out grid just inside it, the project sign outside
			// facing the road, and a stop sign for trucks leaving.
			{ item: 'fence-gate-20ft', right: 0, forward: 0, turn: 0 },
			...[ - 1, 1 ].flatMap( s => [ 0, 1, 2 ].map( i => ( { item: 'fence-panel', right: s * ( 4.572 + i * 3.048 ), forward: 0, turn: 0 } ) ) ),
			{ item: 'rumble-grid-12x20', right: 0, forward: - 5, turn: 0 },
			{ item: 'site-sign-8x4', right: 8.5, forward: 2.5, turn: 0 },
			{ item: 'stop-sign-portable', right: 3.4, forward: - 2.5, turn: 180 },
			{ item: 'safety-station', right: - 7, forward: - 3.5, turn: 0 },
			{ item: 'wheelie-bin-95', right: - 9.2, forward: - 3.4, turn: 0 },
			{ item: 'recycling-bin-95', right: - 10.1, forward: - 3.4, turn: 0 },
			{ item: 'muster-point-sign', right: 8, forward: - 5, turn: 0 },
			{ item: 'worker-standing', right: - 4.5, forward: - 1.5, turn: 180 },
		],
	},
	{
		id: 'set-batch-plant',
		name: 'Batch plant setup (portable plant, 3 mixer trucks, wheel loader, aggregate piles, office)',
		keywords: 'batch plant ready mix concrete mixer trucks loader aggregate stockpile sand',
		members: [
			// The plant's charging boot is 11.8 m right of its middle. One truck is under it, its
			// hopper at the boot, the next two queued in front to drive through the bay.
			{ item: 'batch-plant-portable', right: 0, forward: 0, turn: 0 },
			{ item: 'concrete-mixer-truck', right: 11.8, forward: - 3.7, turn: 180 },
			{ item: 'concrete-mixer-truck', right: 11.8, forward: 8, turn: 180 },
			{ item: 'concrete-mixer-truck', right: 11.8, forward: 18, turn: 180 },
			// The loader charges the bins from the front, from the stockpiles in front of it.
			{ item: 'wheel-loader', right: - 14.5, forward: 7, turn: 180 },
			{ item: 'sand-pile-small', right: - 23, forward: 14, turn: 0 },
			{ item: 'sand-pile-small', right: - 18.5, forward: 15, turn: 0 },
			{ item: 'sand-pile-small', right: - 14, forward: 14.5, turn: 0 },
			{ item: 'office-trailer-8x32', right: - 1, forward: 13, turn: 0 },
			{ item: 'pickup-truck', right: 3, forward: 18, turn: 180 },
			{ item: 'worker-standing', right: 4.2, forward: 9, turn: 200 },
			{ item: 'worker-walking', right: 9, forward: 2.5, turn: 90 },
			{ item: 'worker-standing', right: 0.5, forward: 10.5, turn: 180 },
		],
	},
	{
		id: 'set-break-area',
		name: 'Crew break area (picnic tables, toilets, bin, light)',
		keywords: 'crew break lunch area picnic tables toilets porta potty bin welfare',
		members: [
			{ item: 'picnic-tables-pair', right: 0, forward: 0, turn: 0 },
			{ item: 'porta-potty', right: 6, forward: - 1, turn: 0 },
			{ item: 'porta-potty', right: 7.6, forward: - 1, turn: 0 },
			{ item: 'frontload-4yd', right: - 5, forward: - 2, turn: 0 },
			{ item: 'worker-standing', right: 1.5, forward: 2.8, turn: 180 },
			{ item: 'worker-vest-tool-belt', right: - 1, forward: 2.6, turn: 160 },
			{ item: 'light-tower-led', right: - 8, forward: 2, turn: 0 },
		],
	},
	{
		id: 'set-dwall-csm',
		name: 'Diaphragm wall / CSM spread (trench cutter, CSM rig, desander, slurry tanks, silo, mixer, cages, crane)',
		keywords: 'diaphragm wall slurry wall d-wall csm cutter soil mixing hydromill trench cutter bentonite desander slurry plant rebar cage crawler crane foundation',
		members: [
			// Guide walls along the wall line, the trench cutter and the CSM rig facing it with their
			// cutters over the trench.
			...[ - 12, - 6, 0, 6, 12 ].map( right => ( { item: 'guide-wall-6m', right, forward: 10, turn: 90 } ) ),
			{ item: 'trench-cutter-bc32', right: - 6, forward: 3.3, turn: 0 },
			{ item: 'csm-rig-bg28', right: 10, forward: 6.3, turn: 0 },
			// The slurry plant behind: desander, two storage tanks, the bentonite silo feeding the
			// mixer, and the pump sending slurry to the wall.
			{ item: 'slurry-desander', right: - 15, forward: - 12, turn: 0 },
			{ item: 'slurry-tank-40m3', right: - 9, forward: - 14, turn: 0 },
			{ item: 'slurry-tank-40m3', right: - 4.5, forward: - 14, turn: 0 },
			{ item: 'bentonite-silo', right: 1.5, forward: - 14, turn: 0 },
			{ item: 'slurry-mixer-skid', right: 6, forward: - 13, turn: 0 },
			{ item: 'grout-pump-skid', right: 9.5, forward: - 12, turn: 0 },
			// Cages waiting on the wall's near side for the service crane to pick, the tremie rack by them.
			{ item: 'rebar-cage-dwall', right: 0, forward: 17, turn: 90 },
			{ item: 'rebar-cage-dwall', right: 0, forward: 20.5, turn: 90 },
			{ item: 'tremie-pipe-rack', right: 11, forward: 18, turn: 0 },
			{ item: 'crane-crawler', right: - 24, forward: 8, turn: 0 },
			{ item: 'excavator-20t', right: 19, forward: 0, turn: 0 },
			{ item: 'light-tower-led', right: - 15, forward: 3, turn: 0 },
			{ item: 'worker-standing', right: - 2, forward: 12.5, turn: 180 },
			{ item: 'worker-pointing', right: 3, forward: 13, turn: 200 },
			{ item: 'worker-vest-tool-belt', right: - 10, forward: - 8.5, turn: 160 },
		],
	},
	{
		id: 'set-marine-piling',
		name: 'Marine piling spread (spud barge crane, pile barge and push boat, skiff, sheet pile template, turbidity curtain)',
		keywords: 'marine piling spread barge crane spud barge material barge tug push boat skiff template turbidity curtain waterfront wharf pier dock bulkhead',
		members: [
			// The crane barge with its boom over the bow and the template ahead of it on the pile line.
			{ item: 'spud-barge-crane-spuds-down', right: 0, forward: 0, turn: 0 },
			{ item: 'sheet-pile-template-40ft', right: 0, forward: 24.5, turn: 0 },
			// The pile barge alongside on the right, the push boat on its stern, the skiff off the left.
			{ item: 'deck-barge-150x40-pipe-piles', right: 14.3, forward: - 2, turn: 0 },
			{ item: 'push-boat-65ft', right: 14.3, forward: - 35.1, turn: 0 },
			{ item: 'work-skiff-24ft', right: - 13, forward: 12, turn: 20 },
			// Turbidity curtain round the work: across the front and down both sides.
			...[ - 22.86, - 7.62, 7.62, 22.86 ].map( right => ( { item: 'turbidity-curtain-50ft', right, forward: 32, turn: 0 } ) ),
			...[ - 1, 1 ].flatMap( s => [ 24.38, 9.14 ].map( forward => ( { item: 'turbidity-curtain-50ft', right: s * 30.48, forward, turn: 90 } ) ) ),
		],
	},
	{
		id: 'set-dredging-spread',
		name: 'Hydraulic dredging spread (cutter suction dredge, floating pipeline to a dewatering bag, tug, skiff, turbidity curtain, buoys)',
		keywords: 'dredging spread dredge cutter suction hydraulic dredging pipeline floating pipe dewatering bag geotube tug skiff turbidity curtain buoy marina pond channel',
		members: [
			// The dredge cutting ahead (its cutterhead at the front), the discharge pipeline floating
			// back from its stern in two sections to the dewatering bag on the bank.
			{ item: 'cutter-suction-dredge-12in', right: 0, forward: 0, turn: 0 },
			{ item: 'dredge-pipeline-floating-100ft', right: 0, forward: - 30.3, turn: 0 },
			{ item: 'dredge-pipeline-floating-100ft', right: 0, forward: - 60.8, turn: 0 },
			{ item: 'dewatering-bag-15x30', right: 0, forward: - 82, turn: 0 },
			// The tug standing by on the right, the skiff on the left.
			{ item: 'tugboat-twin-screw-80ft', right: 15, forward: - 6, turn: 0 },
			{ item: 'work-skiff-24ft', right: - 11, forward: 6, turn: 20 },
			// Turbidity curtain across the front of the cut and down both sides, buoys marking its
			// front corners and the pipeline.
			...[ - 22.86, - 7.62, 7.62, 22.86 ].map( right => ( { item: 'turbidity-curtain-50ft', right, forward: 22, turn: 0 } ) ),
			...[ - 1, 1 ].flatMap( s => [ 14.38, - 0.86 ].map( forward => ( { item: 'turbidity-curtain-50ft', right: s * 30.48, forward, turn: 90 } ) ) ),
			...[ - 1, 1 ].map( s => ( { item: 'navigation-buoy-lighted', right: s * 27, forward: 19.5, turn: 0 } ) ),
			{ item: 'navigation-buoy-lighted', right: 3, forward: - 45, turn: 0 },
		],
	},
	{
		id: 'set-erosion-perimeter',
		name: 'Erosion control perimeter (silt fence, construction entrance, inlet protection, washout, tree protection)',
		keywords: 'erosion sediment control esc swppp silt fence construction entrance inlet protection concrete washout tree protection perimeter',
		members: [
			// The stone entrance from the road (the set's front, downslope) into the site, with silt
			// fence along the front either side of it, its fabric facing upslope into the site.
			{ item: 'construction-entrance-20x50', right: 0, forward: 0, turn: 0 },
			...[ - 1, 1 ].flatMap( s => [ 0, 1, 2, 3, 4, 5 ].map( i => ( { item: 'silt-fence-10ft', right: s * ( 3.6 + 1.524 + i * 3.048 ), forward: 6, turn: 180 } ) ) ),
			// Catch basins inside protected, the washout back from the entrance where mixers can reach it.
			{ item: 'inlet-filter-bag', right: 9, forward: - 2, turn: 0 },
			{ item: 'inlet-gravel-bag-ring', right: - 12, forward: - 6, turn: 0 },
			{ item: 'washout-rolloff', right: - 8, forward: - 14, turn: 90 },
			{ item: 'spill-kit-95gal', right: - 4.5, forward: - 12, turn: 0 },
			// A 20 ft square of tree protection fence round a tree to keep, with its sign at the front.
			...[ - 1, 1 ].flatMap( i => [
				{ item: 'tree-protection-fence-10ft', right: 14 + i * 1.524, forward: - 11, turn: 0 },
				{ item: 'tree-protection-fence-10ft', right: 14 + i * 1.524, forward: - 17.1, turn: 180 },
				{ item: 'tree-protection-fence-10ft', right: 17.05, forward: - 14.05 + i * 1.524, turn: 90 },
				{ item: 'tree-protection-fence-10ft', right: 10.95, forward: - 14.05 + i * 1.524, turn: 270 },
			] ),
			{ item: 'tree-protection-sign', right: 14, forward: - 10.8, turn: 0 },
			{ item: 'worker-standing', right: 4, forward: - 9.5, turn: 180 },
		],
	},
	{
		id: 'set-rail-work-block',
		name: 'Rail work block (tamper, ballast regulator, track panels, hi-rail trucks, crew)',
		keywords: 'rail work block track maintenance tamper regulator hi-rail surfacing gang railroad mow',
		members: [
			// One line of track along the set, 39 ft panels butted to the machines' own track: the
			// tamper working towards the front, the regulator behind it.
			{ item: 'rail-track-39ft', right: 0, forward: 29.72, turn: 0 },
			{ item: 'rail-track-39ft', right: 0, forward: 17.83, turn: 0 },
			{ item: 'production-tamper', right: 0, forward: 0, turn: 0 },
			{ item: 'ballast-regulator', right: 0, forward: - 17.83, turn: 0 },
			{ item: 'rail-track-39ft', right: 0, forward: - 29.72, turn: 0 },
			// The hi-rail trucks set off on the access road beside the track, the crew on the shoulder.
			{ item: 'hi-rail-pickup', right: 6, forward: 20, turn: 0 },
			{ item: 'hi-rail-truck', right: 6, forward: - 14, turn: 0 },
			{ item: 'worker-pointing', right: 2.8, forward: 13, turn: 270 },
			{ item: 'worker-standing', right: 3.2, forward: 4, turn: 300 },
			{ item: 'worker-vest-drawings', right: - 2.8, forward: - 6, turn: 90 },
			{ item: 'worker-walking', right: 3.0, forward: - 24, turn: 0 },
			{ item: 'flagger', right: 3.5, forward: 37, turn: 0 },
		],
	},
	{
		id: 'set-tunnel-shaft',
		name: 'Tunnel shaft work area (gantry over the shaft, segments, vent fan, muck train, grout, office)',
		keywords: 'tunnel shaft launch shaft tbm gantry segments muck train vent fan grout tunnelling',
		members: [
			// The gantry over the shaft in the middle, segments stacked within its reach on the right.
			{ item: 'shaft-gantry-20t', right: 0, forward: 0, turn: 0 },
			{ item: 'tunnel-segment-stack-6m', right: 12, forward: - 4, turn: 0 },
			{ item: 'tunnel-segment-stack-6m', right: 12, forward: - 1.5, turn: 0 },
			{ item: 'tunnel-segment-stack-6m', right: 12, forward: 1, turn: 0 },
			// The vent fan on the left blowing toward the shaft, a spare cutterhead behind it.
			{ item: 'tunnel-vent-fan-48in', right: - 13, forward: 3, turn: 90 },
			{ item: 'tbm-cutterhead-6-5m', right: - 12.5, forward: - 8, turn: 0 },
			// Muck cars waiting on the track behind the shaft, grout beside the segments.
			{ item: 'muck-train-3-car', right: 0, forward: - 14, turn: 90 },
			{ item: 'grout-pump-skid', right: 12, forward: 6, turn: 0 },
			{ item: 'slurry-mixer-skid', right: 12, forward: 9.5, turn: 0 },
			{ item: 'office-trailer-10x40', right: - 10, forward: 15, turn: 0 },
			{ item: 'worker-standing', right: 9.5, forward: 2, turn: 270 },
			{ item: 'worker-standing', right: 5, forward: 9.5, turn: 180 },
		],
	},
	{
		id: 'set-pole-replacement',
		name: 'Pole replacement (digger derrick augering, pole trailer, old pole, lane closure, flagger, crew)',
		keywords: 'pole replacement pole change utility pole power line digger derrick line crew lineman hydro lane closure',
		members: [
			// The digger derrick in the curb lane, outriggers down, augering the new hole on its right
			// beside the old pole; the pole trailer parked behind it, a pickup ahead.
			{ item: 'digger-derrick-47ft-working', right: 0, forward: 0, turn: 0 },
			{ item: 'utility-pole-transformers', right: 9.8, forward: - 2, turn: 90 },
			{ item: 'pole-trailer-loaded', right: 0, forward: - 13.8, turn: 0 },
			{ item: 'pickup-truck', right: 0, forward: 9.5, turn: 0 },
			// The lane closed with a cone taper from the front, the sign and flagger ahead of it.
			{ item: 'traffic-cone', right: 1.2, forward: 22, turn: 0 },
			{ item: 'traffic-cone', right: 0, forward: 18.5, turn: 0 },
			{ item: 'traffic-cone', right: - 1.2, forward: 15, turn: 0 },
			{ item: 'traffic-cone', right: - 2.4, forward: 11.5, turn: 0 },
			{ item: 'traffic-cone', right: - 2.6, forward: 5, turn: 0 },
			{ item: 'traffic-cone', right: - 2.6, forward: - 2, turn: 0 },
			{ item: 'traffic-cone', right: - 2.6, forward: - 9, turn: 0 },
			{ item: 'traffic-cone', right: - 2.6, forward: - 16, turn: 0 },
			{ item: 'traffic-cone', right: - 2.6, forward: - 22, turn: 0 },
			{ item: 'sign-work-zone-stand', right: - 3, forward: 32, turn: 0 },
			{ item: 'flagger', right: - 3.4, forward: 26, turn: 0 },
			// The crew at the hole and the truck's controls.
			{ item: 'worker-pointing', right: 6.8, forward: - 1.2, turn: 120 },
			{ item: 'worker-standing', right: 9.6, forward: - 6, turn: 330 },
			{ item: 'worker-walking', right: 2.2, forward: - 5.5, turn: 90 },
		],
	},
	{
		id: 'set-gate-security',
		name: 'Gate and security (20 ft gate, turnstile, barrier arm, card reader, CCTV tower, PPE and rules signs, parking)',
		keywords: 'gate security access control turnstile barrier arm card reader cctv camera tower ppe sign site rules parking wheel stops entrance',
		members: [
			// The vehicle gate in the fence line with a barrier arm inside it and the card reader on
			// the driver's side ahead of the arm; the turnstile set into the fence to its right.
			{ item: 'fence-gate-20ft', right: 0, forward: 0, turn: 0 },
			...[ 4.572, 7.62, 10.668 ].map( d => ( { item: 'fence-panel', right: - d, forward: 0, turn: 0 } ) ),
			{ item: 'fence-panel', right: 4.572, forward: 0, turn: 0 },
			{ item: 'turnstile-full-height', right: 6.85, forward: 0, turn: 0 },
			{ item: 'fence-panel', right: 9.14, forward: 0, turn: 0 },
			{ item: 'fence-panel', right: 12.19, forward: 0, turn: 0 },
			{ item: 'barrier-arm-12ft', right: 0, forward: - 5, turn: 0 },
			{ item: 'card-reader-pedestal', right: 1.75, forward: - 2.6, turn: 0 },
			// Signs outside facing the way in, the emergency board inside, and the camera tower
			// watching the gate from inside the corner.
			{ item: 'sign-ppe-required', right: 9.2, forward: 2, turn: 0 },
			{ item: 'site-rules-board', right: 11.8, forward: 2, turn: 0 },
			{ item: 'sign-emergency-contacts', right: 8.6, forward: - 2.2, turn: 180 },
			{ item: 'cctv-tower-trailer', right: - 9, forward: - 6, turn: 0 },
			// Parking along the fence outside, to the left of the gate.
			...[ - 6, - 9, - 12 ].map( right => ( { item: 'wheel-stop-6ft', right, forward: 2.5, turn: 0 } ) ),
			{ item: 'worker-standing', right: 6.4, forward: - 2.2, turn: 180 },
		],
	},
	{
		id: 'set-solar-pile-install',
		name: 'Solar pile install (pile driver on the row line, W6 posts and torque tubes ahead, module pallets, telehandler, finished tracker row)',
		keywords: 'solar farm pile driving post driving tracker install pv modules panels telehandler laydown solar construction',
		members: [
			// The driver working up the new row line, bundles of posts and the torque tubes laid out
			// ahead of it, the finished row one 20 ft pitch to its left.
			{ item: 'solar-pile-driver', right: 0, forward: 0, turn: 0 },
			{ item: 'solar-pile-bundle-w6', right: 1.6, forward: 9, turn: 0 },
			{ item: 'solar-pile-bundle-w6', right: 1.6, forward: 22, turn: 0 },
			{ item: 'pv-torque-tube-bundle', right: - 3, forward: 12, turn: 0 },
			{ item: 'pv-tracker-row-300ft', right: - 6.1, forward: - 30, turn: 0 },
			// Module pallets behind on the right with the telehandler picking them, the crew's
			// container and toilet, and the water truck for dust.
			{ item: 'pv-module-pallet-stack', right: 4, forward: - 6, turn: 0 },
			{ item: 'pv-module-pallet-stack', right: 4, forward: - 9, turn: 0 },
			{ item: 'telehandler-10k', right: 10, forward: - 7.5, turn: 270 },
			{ item: 'container-20', right: 16, forward: - 16, turn: 0 },
			{ item: 'porta-potty', right: 16, forward: - 10, turn: 0 },
			{ item: 'water-truck-4000gal', right: 9, forward: 8, turn: 0 },
		],
	},
	{
		id: 'set-wind-turbine-erection',
		name: 'Wind turbine erection pad (300 t crawler crane, tower base, hub, 3 blades on cradles, nacelle and tower section arriving, tailing crane)',
		keywords: 'wind turbine erection wind farm crane pad tower nacelle hub blades rotor lift crawler crane tailing crane laydown',
		members: [
			// The main crane on the pad facing the foundation ahead, its mats beside it.
			{ item: 'crane-crawler-300t-luffing', right: 0, forward: 0, turn: 0 },
			{ item: 'crane-mat-stack-4x16', right: - 9, forward: - 14, turn: 0 },
			// The base section across the front with the tailing crane at its end, the hub on its
			// stand and the three blades side by side on the left, roots towards the foundation.
			{ item: 'wind-tower-base-on-stands', right: 14, forward: 18, turn: 90 },
			{ item: 'crane-rough-terrain-90t', right: 12, forward: 32, turn: 0 },
			{ item: 'wind-hub-on-stand', right: - 10, forward: 16, turn: 0 },
			{ item: 'wind-blade-on-cradles', right: - 20, forward: - 8, turn: 0 },
			{ item: 'wind-blade-on-cradles', right: - 25, forward: - 8, turn: 0 },
			{ item: 'wind-blade-on-cradles', right: - 30, forward: - 8, turn: 0 },
			// The nacelle and the next tower section arriving on their trailers on the right, a
			// tri-tri on the access road.
			{ item: 'wind-nacelle-transport', right: 22, forward: - 12, turn: 0 },
			{ item: 'wind-tower-section-transport', right: 30, forward: - 20, turn: 0 },
			{ item: 'tri-tri', right: 42, forward: 20, turn: 0 },
		],
	},
	{
		id: 'set-pipeline-spread',
		name: 'Pipeline spread (strung 36 in pipe, sidebooms, weld shack, rig welder, bender, stringing truck, vacuum lifter, holiday detector, padder)',
		keywords: 'pipeline spread right of way row mainline line pipe stringing welding sideboom pipelayer bending padding oil gas transmission',
		members: [
			// Six joints strung end to end along the ditch line, the weld shack over the joint in
			// the middle and the rig welder parked beside it on a short run of mats.
			...[ - 2.5, - 1.5, - 0.5, 0.5, 1.5, 2.5 ].map( i => ( { item: 'line-pipe-joint-on-skids', right: 0, forward: i * 24.69, turn: 0 } ) ),
			{ item: 'pipe-welding-shack', right: 0, forward: 0, turn: 0 },
			...[ 14, 18.3, 22.6 ].map( forward => ( { item: 'access-mat-8x14', right: - 6, forward, turn: 0 } ) ),
			{ item: 'welding-rig-truck', right: - 6, forward: 18, turn: 0 },
			// Three sidebooms on the working side, their booms out over the pipe.
			...[ - 22, - 8, 6 ].map( forward => ( { item: 'pipelayer-583', right: 5.8, forward, turn: 0 } ) ),
			// The travel lane: the stringing truck, and the vacuum lifter excavator beside it facing
			// across the line with its pad down on a strung joint, picking it; the bending machine ahead.
			{ item: 'pipe-stringing-trailer', right: 12, forward: 30, turn: 0 },
			{ item: 'pipe-vacuum-lifter-excavator', right: 6.2, forward: 37, turn: 270 },
			{ item: 'pipe-bending-machine-36in', right: 12, forward: - 40, turn: 0 },
			// The holiday detector jeeping the string ahead of lowering in, clear of the skids.
			{ item: 'holiday-detector-ring', right: 0, forward: - 40, turn: 0 },
			// The spoil side: the padder and the carrier.
			{ item: 'padding-machine', right: - 8, forward: 45, turn: 0 },
			{ item: 'tracked-carrier-morooka', right: - 7, forward: - 45, turn: 0 },
		],
	},
	{
		id: 'set-quarry-plant',
		name: 'Quarry and aggregate plant (drill, magazine, 90 t excavator, haul truck, crushers, screen, stacker, wash plant, scale)',
		keywords: 'quarry pit aggregate plant crushing screening wash plant blasting drill haul truck loader scale house gravel',
		members: [
			// The face at the back: the drill on the bench, the haul truck tipping shot rock beside the
			// 90 t excavator, and the excavator feeding the jaw crusher's hopper from the side.
			{ item: 'drill-rig-surface-blasthole', right: - 40, forward: - 32, turn: 0 },
			{ item: 'haul-truck-100t', right: - 42, forward: - 5, turn: 270 },
			{ item: 'excavator-mass-90t', right: - 30.5, forward: - 13, turn: 0 },
			// The explosives magazine well away from the face, the plant and the haul road (over 100 m
			// here; a real one stands at the distance its quantity-distance table sets).
			{ item: 'explosives-magazine-type2', right: - 135, forward: - 75, turn: 0 },
			// The crushing train laid head to tail, the rock moving to the right: the jaw crusher's
			// conveyor drops into the impact crusher's hopper, the impact crusher's into the screen's,
			// the screen's fines conveyor onto the stacker's tail, and the gravel pile under the
			// stacker's head.
			{ item: 'mobile-jaw-crusher', right: - 26, forward: - 5, turn: 90 },
			{ item: 'impact-crusher-tracked', right: - 13.3, forward: - 5, turn: 90 },
			{ item: 'screening-plant-3deck-tracked', right: 2.8, forward: - 5, turn: 90 },
			{ item: 'radial-stacker-100ft', right: 26.9, forward: - 5, turn: 90 },
			{ item: 'gravel-pile', right: 42.5, forward: - 5, turn: 90 },
			// The loader facing the pile, loading the wash plant's feed conveyor behind it; the wash
			// plant turned so its feed end comes towards the loader.
			{ item: 'wheel-loader-large-988', right: 42.5, forward: 8, turn: 180 },
			{ item: 'wash-plant-sand-screw', right: 62, forward: - 8, turn: 180 },
			// The way out: the scale across the front with the scale house beside it, its window to the scale.
			{ item: 'truck-scale-70ft', right: - 10, forward: 22, turn: 90 },
			{ item: 'scale-house', right: - 10, forward: 27, turn: 180 },
		],
	},
	{
		id: 'set-landscape-restoration',
		name: 'Landscape restoration (nursery trees on pallets, mulch pile, straw bales, plantings, skid steer)',
		keywords: 'landscape landscaping restoration planting nursery balled burlapped trees mulch wood chips straw bales seeding ornamental grass shrubs skid steer',
		members: [
			// Deliveries staged at the back: nursery trees on their pallets, the mulch pile and the straw.
			{ item: 'tree-bb-pallet', right: - 7, forward: - 5, turn: 0 },
			{ item: 'tree-bb-pallet', right: - 3.8, forward: - 5.3, turn: 10 },
			{ item: 'wood-chip-pile', right: 1.5, forward: - 5.5, turn: 0 },
			{ item: 'straw-bale-stack', right: 6.5, forward: - 5.5, turn: 0 },
			// The skid steer between the stock and the beds.
			{ item: 'skid-steer-loader', right: - 1, forward: 0, turn: 200 },
			// The new bed along the front: grass clumps and shrubs set out, a worker planting.
			...[ - 6, - 4.5, - 3 ].map( right => ( { item: 'ornamental-grass-clump', right, forward: 5, turn: 0 } ) ),
			{ item: 'shrub-round', right: 0, forward: 5.2, turn: 0 },
			{ item: 'shrub-round', right: 2.5, forward: 5, turn: 40 },
			{ item: 'worker-standing', right: - 1.5, forward: 3.8, turn: 180 },
		],
	},
	{
		id: 'set-tilt-up-erection',
		name: 'Tilt-up erection (3 braced 30 × 40 ft panels, 100 t crawler crane, spreader bar, telehandler, rebar, washout, light tower)',
		keywords: 'tilt up tiltup tilt wall panel erection crane braces warehouse big box distribution center concrete panels',
		members: [
			// Three panels stood up side by side along the wall line a ¾ in joint apart (30 ft ¾ in
			// centres), their braces to the inside (ahead).
			...[ - 9.163, 0, 9.163 ].map( right => ( { item: 'tilt-up-panel-braced', right, forward: 0, turn: 0 } ) ),
			// The crawler on the slab facing the wall to pick the next panel, its spreader bar beside it.
			{ item: 'crane-crawler-100t', right: 0, forward: 20, turn: 180 },
			{ item: 'spreader-bar-slings', right: 9, forward: 12, turn: 0 },
			// The telehandler, rebar staged for the next panels, and the washout and light at the side.
			{ item: 'telehandler-10k', right: - 13, forward: 12, turn: 90 },
			{ item: 'rebar-bundle-dunnage', right: - 13, forward: 22, turn: 0 },
			{ item: 'washout-rolloff', right: 15, forward: 22, turn: 0 },
			{ item: 'light-tower-led', right: 17, forward: 8, turn: 0 },
		],
	},
	{
		id: 'set-girder-erection',
		name: 'Bridge girder erection (300 t all-terrain and 100 t crawler cranes in a tandem pick, 2 falsework bents, girders laid down and arriving, spreader bar)',
		keywords: 'bridge girder erection girder setting tandem pick crawler crane all terrain crane falsework bent precast girder bulb tee haul steerable dolly spreader bar highway bridge',
		members: [
			// The span across the middle: a falsework bent at each end, 130 ft apart, their caps
			// across the girder line.
			{ item: 'falsework-tower-bent', right: - 19.8, forward: 0, turn: 90 },
			{ item: 'falsework-tower-bent', right: 19.8, forward: 0, turn: 90 },
			// Girders laid down just behind the span, between the cranes, so each crane picks its end
			// and sets it on the bent without swinging over the span.
			{ item: 'bridge-girder-laydown', right: 0, forward: - 9, turn: 90 },
			{ item: 'bridge-girder-laydown', right: 0, forward: - 12.5, turn: 90 },
			// A crane outboard of each end for the tandem pick, slewing centres level with the middle
			// of the moves, booms in toward the girder ends: the 300 t all-terrain about 15 to 16 m
			// from its picks and set, the 100 t crawler about 12 to 14 m from its.
			{ item: 'crane-all-terrain-300t-superlift', right: - 32.1, forward: - 6, turn: 90 },
			{ item: 'crane-crawler-100t', right: 26.3, forward: - 6, turn: 270 },
			// The next girder arriving on its dolly along the haul road behind, the spreader bar
			// on its dunnage behind that.
			{ item: 'precast-girder-on-trailer', right: 0, forward: - 18, turn: 90 },
			{ item: 'spreader-bar-slings', right: 0, forward: - 24, turn: 0 },
			// Traffic control on the road in front and a light tower for the night shift.
			{ item: 'jersey-barrier-run-3', right: - 12, forward: 29, turn: 90 },
			{ item: 'arrow-board-trailer', right: 31, forward: 30, turn: 0 },
			{ item: 'light-tower-led', right: - 32, forward: 6, turn: 0 },
		],
	},
	{
		id: 'set-interior-demo-abatement',
		name: 'Interior demolition and abatement (decon trailer, dust walls, negative air machines, demolition robot, grapple excavator, 40 yd roll-off)',
		keywords: 'abatement asbestos lead interior demolition selective demo containment decon negative air hepa brokk robot dumpster grapple',
		members: [
			// The containment line across the work area, the robot and two negative air machines
			// inside it, the machines' ducts run out through the poly and on about a metre past it.
			...[ - 6.1, 0, 6.1 ].map( right => ( { item: 'dust-barrier-zipwall', right, forward: - 6, turn: 0 } ) ),
			{ item: 'demolition-robot', right: - 3, forward: - 11, turn: 180 },
			{ item: 'negative-air-machine', right: 2, forward: - 7.5, turn: 180 },
			{ item: 'negative-air-machine', right: 5, forward: - 7.5, turn: 180 },
			// The decon trailer on the left, its equipment room door nearest the containment, with the
			// generator and a toilet in front of it.
			{ item: 'decon-trailer', right: - 13, forward: 1, turn: 0 },
			{ item: 'generator-60kva', right: - 20, forward: 8, turn: 0 },
			{ item: 'porta-potty', right: - 16, forward: 8, turn: 0 },
			// The roll-off on the right, the grapple excavator behind it loading the debris.
			{ item: 'rolloff-40', right: 13, forward: 0, turn: 0 },
			{ item: 'excavator-demolition-grapple', right: 13, forward: - 10, turn: 0 },
		],
	},
	{
		id: 'set-demolition-yard',
		name: 'Demolition yard (part-demolished building, breaker excavator, rubble and scrap piles, roll-off, jaw crusher, water truck)',
		keywords: 'demolition demo wreck tear down rubble debris concrete rebar brick scrap metal salvage crusher dust hoe ram breaker hammer',
		members: [
			// The building being taken down at the back, the excavator breaking up its front wall with
			// its hammer and the sorted piles in front: concrete with rebar either side, brick to one side, scrap metal to the other.
			{ item: 'partially-demolished-building', right: 0, forward: - 12, turn: 0 },
			{ item: 'excavator-hammer-30t', right: - 4, forward: 1, turn: 180 },
			{ item: 'concrete-rubble-pile-rebar', right: - 12, forward: 1.5, turn: 20 },
			{ item: 'concrete-rubble-pile-rebar', right: 4.5, forward: 0.5, turn: 0 },
			{ item: 'brick-rubble-pile', right: - 19, forward: 2, turn: 90 },
			{ item: 'scrap-metal-pile', right: 14, forward: 3, turn: 0 },
			// Along the front: the roll-off for mixed waste, the jaw crusher for the concrete and the
			// water truck keeping the dust down.
			{ item: 'rolloff-40', right: 2, forward: 9, turn: 90 },
			{ item: 'mobile-jaw-crusher', right: - 14, forward: 10, turn: 90 },
			{ item: 'water-truck-4000gal', right: 16, forward: 13, turn: 270 },
		],
	},
	{
		id: 'set-crane-pick-zone',
		name: 'Crane pick zone (40 t rough-terrain crane, concrete bucket, pallet forks, debris skip, cribbing, outrigger pads, signaller)',
		keywords: 'crane pick zone lifting area laydown rigging concrete bucket crane forks debris skip cribbing outrigger pads swing radius signaller hoisting',
		members: [
			// The crane at the back, its front to the laydown, with the spare outrigger pads beside it
			// and the swing radius sign at its corner.
			{ item: 'crane-rough-terrain-40t', right: 0, forward: - 6, turn: 0 },
			{ item: 'outrigger-pads-4x4', right: 6, forward: - 2, turn: 0 },
			{ item: 'sign-crane-radius', right: - 5.5, forward: 2.5, turn: 0 },
			// The rigging laid down in a row in front, within reach of the hook, cribbing at the end.
			{ item: 'crane-concrete-bucket-2yd', right: - 4.5, forward: 5, turn: 0 },
			{ item: 'crane-pallet-forks', right: - 1.5, forward: 5, turn: 0 },
			{ item: 'crane-debris-skip', right: 1.5, forward: 5, turn: 0 },
			{ item: 'cribbing-stack-timber', right: 4.5, forward: 5, turn: 0 },
			// The signaller in front of it all, facing the operator.
			{ item: 'worker-crane-signaller', right: 0, forward: 9, turn: 180 },
		],
	},
	{
		id: 'set-equipment-delivery',
		name: 'Equipment delivery at the gate (loaded lowboy, gooseneck with track loader, tag trailer with mini excavator, knuckle-boom drywall truck, flagger, cones)',
		keywords: 'equipment delivery mobilization mobilisation lowboy float gooseneck tag trailer boom truck drywall delivery staging gate unloading',
		// Side by side with their fronts lined up towards the gate, the boom truck on the right with
		// its crane reaching out over its right side; a flagger and cones at the gate and a worker
		// guiding the unload at the back.
		members: [
			{ item: 'lowboy-loaded-excavator', right: - 10, forward: 0.2, turn: 0 },
			{ item: 'gooseneck-trailer-ctl', right: - 5.3, forward: 2.5, turn: 0 },
			{ item: 'tag-trailer-mini-excavator', right: - 1, forward: 3.6, turn: 0 },
			// Its middle is out to the right of the truck, as the boom reaches 8 m that way.
			{ item: 'knuckle-boom-delivery-truck', right: 7.2, forward: 4, turn: 0 },
			...[ - 12, - 7.5, - 3, 1.5 ].map( right => ( { item: 'traffic-cone', right, forward: 13, turn: 0 } ) ),
			{ item: 'flagger', right: 6, forward: 14, turn: 0 },
			{ item: 'worker-pointing', right: - 7.5, forward: - 9, turn: 90 },
		],
	},
	{
		id: 'set-geotech-investigation',
		name: 'Geotechnical site investigation (truck drill rig, CPT truck, pickup, water trailer, crew)',
		keywords: 'geotech geotechnical site investigation borehole bore hole soil boring drilling cpt cone test drill rig soils report test pit survey',
		members: [
			// The drill rig and the CPT truck side by side on their holes, their masts and push rods at
			// the back, coned off behind; the driller at the rig's controls.
			{ item: 'geotech-drill-truck', right: - 4, forward: 0, turn: 0 },
			{ item: 'cpt-truck', right: 4, forward: 0.5, turn: 0 },
			{ item: 'worker-standing', right: - 6.1, forward: - 2.8, turn: 90 },
			{ item: 'traffic-cone', right: - 6.5, forward: - 5.5, turn: 0 },
			{ item: 'traffic-cone', right: - 1.5, forward: - 5.5, turn: 0 },
			{ item: 'traffic-cone', right: 1.5, forward: - 5.5, turn: 0 },
			{ item: 'traffic-cone', right: 6.5, forward: - 5.5, turn: 0 },
			// Water for the drilling beside the rig, the pickup parked in front, the surveyor picking
			// up the hole locations and the sign at the way in.
			{ item: 'water-trailer-500gal', right: - 8.5, forward: - 1, turn: 0 },
			{ item: 'pickup-truck', right: - 1, forward: 10, turn: 180 },
			{ item: 'worker-surveyor', right: 7, forward: 8, turn: 200 },
			{ item: 'sign-a-frame-caution', right: 3, forward: 12, turn: 0 },
		],
	},
	{
		id: 'set-land-clearing',
		name: 'Land clearing (feller buncher, forestry mulcher, grapple skidder, excavator feeding a horizontal grinder, logs, slash and chips)',
		keywords: 'land clearing clearing grubbing right of way row tree clearing logging forestry mulcher feller buncher skidder grinder chips slash brush stumps greenfield solar pipeline',
		members: [
			// The tree line at the back: the feller buncher and the mulcher working into it, a faller
			// with his saw and the stumps they've left between them.
			{ item: 'feller-buncher', right: - 11, forward: - 9, turn: 180 },
			{ item: 'forestry-mulcher-tracked', right: 7, forward: - 9, turn: 180 },
			{ item: 'worker-chainsaw', right: - 2, forward: - 8, turn: 180 },
			{ item: 'tree-stump-poplar', right: 0, forward: - 4, turn: 0 },
			{ item: 'tree-stump-poplar', right: 12, forward: - 3, turn: 60 },
			// The skidder dragging stems out to the log deck on the left, and the slash piled in the middle.
			{ item: 'grapple-skidder', right: - 6, forward: 0, turn: 20 },
			{ item: 'log-stack-trunks', right: - 13, forward: 7, turn: 90 },
			{ item: 'brush-pile', right: 0, forward: 6, turn: 0 },
			// The grinder along the front, its infeed apron to the left where the excavator loads it
			// from the slash, its conveyor stacking chips on the right.
			{ item: 'excavator-20t', right: 1, forward: 14, turn: 90 },
			{ item: 'horizontal-grinder', right: 15, forward: 13, turn: 90 },
			{ item: 'wood-chip-pile', right: 27, forward: 13, turn: 0 },
		],
	},
	{
		id: 'set-material-yard',
		name: 'Material yard (RT forklift, yard ramp at a 45 ft trailer, tool crib, hazmat locker, racking, scaffold and insulation laydown, gas cage)',
		keywords: 'material yard laydown yard storage yard stores compound forklift yard ramp trailer dry van unloading tool crib gas cage hazmat racking scaffold material insulation',
		members: [
			// Storage along the back: a 45 ft dry van parked on its landing gear on the left with the
			// yard ramp backed up to its rear doors, the level-off at its floor height (50 in) ready to
			// drop the lip in once the doors are swung open; then the tool crib, the hazmat locker and
			// the racks.
			{ item: 'dry-van-trailer-45', right: - 14, forward: - 4.2, turn: 180 },
			{ item: 'yard-ramp-mobile', right: - 14, forward: 8.45, turn: 180 },
			{ item: 'tool-crib-20', right: - 8.5, forward: - 7, turn: 0 },
			{ item: 'hazmat-storage-locker-8x10', right: - 1, forward: - 8.8, turn: 0 },
			{ item: 'pallet-racking-8ft', right: 3.5, forward: - 9.5, turn: 0 },
			{ item: 'cantilever-rack-double', right: 10, forward: - 8.5, turn: 0 },
			// The laydown in front of them, and the forklift working it.
			{ item: 'scaffold-tube-rack', right: 2, forward: - 2.5, turn: 90 },
			{ item: 'scaffold-frame-pallet', right: 8, forward: - 2.5, turn: 0 },
			{ item: 'insulation-bundle-pallet', right: 11, forward: - 2.5, turn: 0 },
			{ item: 'insulation-bundle-pallet', right: 12.6, forward: - 2.5, turn: 0 },
			{ item: 'rt-forklift-8000lb', right: 3, forward: 4, turn: 180 },
			// The gas cage on its own at the far end, over 20 ft from the hazmat locker and the
			// loaded racks, with its oxygen side (its right) facing away from everything.
			{ item: 'gas-cylinder-cage', right: 20, forward: - 9, turn: 0 },
		],
	},
	{
		id: 'set-substation-build',
		name: 'Substation build (100 MVA transformer, oil processing trailer, 138 kV breaker and switch, bus structure, control house, crane, fence)',
		keywords: 'substation build substation construction transformer install oil fill breaker disconnect switch bus structure control house e-house switchyard utility interconnection collector substation',
		members: [
			// The transformer on its pad in the middle, the oil processing trailer beside it with its
			// hoses run out to the tank.
			{ item: 'power-transformer-100mva', right: 0, forward: 0, turn: 0 },
			{ item: 'transformer-oil-processing-trailer', right: 11, forward: 4, turn: 180 },
			// The 138 kV bay on the left: line entrance structure at the back, then the disconnect
			// switch and the breaker coming forward towards the transformer.
			{ item: 'substation-bus-structure', right: - 14, forward: - 17, turn: 0 },
			{ item: 'disconnect-switch-stand', right: - 14, forward: - 8, turn: 0 },
			{ item: 'dead-tank-breaker-138kv', right: - 14, forward: - 1, turn: 0 },
			// The control house on the right, at the back.
			{ item: 'e-house-control-building', right: 16, forward: - 9, turn: 0 },
			// The crane along the front for setting the bushings and radiators, gravel for the yard
			// surfacing, and the perimeter fence going up at the front.
			{ item: 'crane-all-terrain', right: 0, forward: 16, turn: 90 },
			{ item: 'gravel-pile', right: - 24, forward: 6, turn: 0 },
			{ item: 'fence-run-chainlink-50ft', right: - 8, forward: 25, turn: 0 },
			{ item: 'fence-run-chainlink-50ft', right: 8, forward: 25, turn: 0 },
		],
	},
	{
		id: 'set-site-restoration-planting',
		name: 'Site restoration planting (live oak, street tree, shrub bed, B&B trees, hydroseeder, erosion blanket)',
		keywords: 'site restoration planting landscaping replanting revegetation trees shrubs hydroseeding hydroseeder erosion blanket slope final stabilization closeout',
		members: [
			// The kept and planted trees at the back: the spreading live oak on the left, an autumn street tree on the right.
			{ item: 'tree-live-oak-12m', right: - 12, forward: - 12, turn: 0 },
			{ item: 'tree-street-autumn-14m', right: 8, forward: - 10, turn: 0 },
			// The new planting bed in the middle: hydrangeas and a round shrub, grasses along its front edge.
			{ item: 'shrub-hydrangea-flowering', right: - 2, forward: - 1, turn: 0 },
			{ item: 'shrub-hydrangea-flowering', right: 0, forward: - 1.6, turn: 40 },
			{ item: 'shrub-round', right: 2.2, forward: - 1, turn: 0 },
			{ item: 'ornamental-grass-clump', right: - 3, forward: 1, turn: 0 },
			{ item: 'ornamental-grass-clump', right: - 1.4, forward: 1.2, turn: 70 },
			{ item: 'ornamental-grass-clump', right: 0.2, forward: 1, turn: 150 },
			{ item: 'ornamental-grass-clump', right: 3.4, forward: 0.6, turn: 30 },
			// The slope on the right blanketed, the B&B trees waiting on their pallet on the left, a
			// labourer digging, and the hydroseeder parked across the front.
			{ item: 'erosion-blanket-8ft', right: 13, forward: 2, turn: 0 },
			{ item: 'tree-bb-pallet', right: - 7, forward: 6, turn: 0 },
			{ item: 'worker-shovelling', right: - 3.5, forward: 4.5, turn: 200 },
			{ item: 'hydroseeder-truck', right: 4, forward: 11, turn: 90 },
		],
	},
];

// The sets whose pieces are in the library, with only those pieces, and their sizes worked out
// from the pieces' footprints: { ...set, members, dimensions, names }. A set needs two pieces.
export function availableSets( library ) {

	const byId = new Map( library.map( item => [ item.id, item ] ) );
	const sets = [];
	for ( const set of SETS ) {

		const members = set.members.filter( m => byId.has( m.item ) ).map( m => ( { ...m, libraryItem: byId.get( m.item ) } ) );
		if ( members.length < 2 ) continue;
		let minX = Infinity, maxX = - Infinity, minZ = Infinity, maxZ = - Infinity;
		for ( const m of members ) {

			const d = m.libraryItem.dimensions ?? { length: 1, width: 1 };
			// Turned a quarter, its length runs across the set.
			const across = m.turn % 180 === 90 ? d.length : d.width;
			const along = m.turn % 180 === 90 ? d.width : d.length;
			minX = Math.min( minX, m.right - across / 2 );
			maxX = Math.max( maxX, m.right + across / 2 );
			minZ = Math.min( minZ, m.forward - along / 2 );
			maxZ = Math.max( maxZ, m.forward + along / 2 );

		}

		const names = [ ...new Set( members.map( m => m.libraryItem.name ) ) ];
		sets.push( { ...set, members, names, dimensions: { width: Math.round( maxX - minX ), length: Math.round( maxZ - minZ ) } } );

	}

	return sets;

}

// Where a member stands for a set placed with its middle at (east, north) facing `heading`
// degrees: { east, north, heading }.
export function memberPlacement( member, east, north, heading ) {

	const h = heading * Math.PI / 180;
	return {
		east: east + member.right * Math.cos( h ) + member.forward * Math.sin( h ),
		north: north - member.right * Math.sin( h ) + member.forward * Math.cos( h ),
		heading: ( heading + member.turn + 360 ) % 360,
	};

}
