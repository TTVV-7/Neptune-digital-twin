// What stands along the streets of a square past a built place's first one (outskirts.js): the same
// things main.js sets out in the first, by the same files, so the city goes on past its edge instead of
// turning into bare streets and houses. In two goes, each a part at a time with a breath between
// (`pause`), so the drive it's done under doesn't stall:
// - plantSquare(), as the square's built: what's seen from far off. Its trees (the streets', the yards'
//   and the wild ones), lamps, signals, benches and stops, the houses' yards, and its bridges' piers.
// - furnishSquare(), as the ride comes near it, and let go again once it's left behind: parked cars,
//   stop signs, bins and tables, shopfronts, flower beds, what's on the roofs, grass, people.
// Every place here is in the square's own metres (its middle at 0, 0), and its groups hang in the
// square's own.
// Left out: the made-up traffic and police, the trains, car parks underground, and real shops' names
// (a few MB a square to fetch: the names are made up here).
import { Group } from 'three';
import { bridgeParts } from './bridges.js';
import { landHeight, roadGrid, roadIndex, streetGrid } from './build.js';
import { buildingTest, districtParts, squareTest } from './district.js';
import { elevatedParts, planElevated } from './elevated.js';
import { overParts, planOver, trackTest } from './rail-bridge-parts.js';
import { buildGardens } from './gardens.js';
import { buildSports } from './sports.js';
import { parkLamps, skyFolk, skyPlants } from './sky-parks.js';
import { buildModels } from './models.js';
import { KERBS, hasThings } from './new-york-plan.js';
import { kerbParts } from './new-york-kerb.js';
import { buildAirport } from './airport.js';
import { airfieldTest } from './airfields.js';
import { inYard, squareLights } from './icon-places.js';
import { lionYards } from './own-bridges.js';
import { propsParts } from './props.js';
import { indian } from './regions.js';
import { buildNet } from './roadnet.js';
import { buildRooftops } from './rooftops.js';
import { buildWorks } from './works.js';
import { buildWorship } from './worship.js';
import { buildStands } from './stands.js';
import { buildPlatforms } from './platforms.js';
import { buildSheds, hallTest } from './sheds.js';
import { buildServices } from './services.js';
import { courseRings } from './golf-plan.js';
import { buildPins } from './features.js';
import { buildBreakwaters } from './breakwaters.js';
import { buildWeirs } from './weirs.js';
import { buildStreams, streamTest } from './streams.js';
import { buildDitches, ditchSpots } from './ditches.js';
import { buildGates } from './gates.js';
import { buildExitSigns } from './exit-signs.js';
import { drivesOn as handOf } from './driving-side.js';
import { buildPlots } from './plots.js';
import { buildPoles } from './poles.js';
import { buildCatenary } from './catenary.js';
import { buildTracks } from './tracks.js';
import { buildOpenRoofs } from './open-roofs.js';
import { buildBulk } from './bulk.js';
import { planBooms } from './booms-plan.js';
import { buildMoored, towAt } from './tows.js';
import { planWagons } from './wagons-plan.js';
import { wagonParts } from './wagons.js';
import { planTruckYards } from './truck-yards-plan.js';
import { truckYardParts } from './truck-yards.js';
import { hasDrives, homeYardParts } from './home-yards.js';
import { marketsOf, planLotThings } from './lot-things-plan.js';
import { lotThingParts } from './lot-things.js';
import { beachZone, planBeach } from './beach-plan.js';
import { beachParts } from './beach.js';
import { planSoundWalls, wallSort } from './sound-walls-plan.js';
import { soundWallParts } from './sound-walls.js';
import { inCanada, planMailBoxes } from './mail-boxes-plan.js';
import { mailBoxParts } from './mail-boxes.js';
import { crossingsOf, planRoadSigns, signsOf } from './road-signs-plan.js';
import { roadSignParts } from './road-signs.js';
import { placeWarehouseDoors, warehouseDoorParts } from './warehouse-doors.js';
import { beforeDoors } from './warehouse-doors-plan.js';
import { planRanges, rangeSort } from './driving-range-plan.js';
import { seaDistance } from './shore.js';
import { planRocks, rockOf } from './rocks-plan.js';
import { rockParts } from './rocks.js';
import { planSettlers, settlerTest } from './settlers-plan.js';
import { planGolfThings } from './golf-things-plan.js';
import { golfThingParts } from './golf-things.js';
import { settlerParts } from './settlers.js';
import { wellParts } from './wells.js';
import { wellTest } from './wells-plan.js';
import { quarryParts } from './quarry.js';
import { zooParts } from './zoo.js';
import { zooTest } from './zoo-plan.js';
import { quarryTest } from './quarry-plan.js';
import { racingParts } from './racing.js';
import { racingTest } from './racing-plan.js';
import { drivingRangeParts } from './driving-range.js';
import { buildLandings } from './ferry-landings.js';
import { buildPower } from './power.js';
import { powerTest } from './power-plan.js';
import { buildGrounds } from './grounds.js';
import { groundsTest } from './grounds-plan.js';
import { standsTest } from './stands-plan.js';
import { within } from './place-shops.js';
import { shopParts } from './shops.js';
import { buildTrades } from './trade.js';
import { forecourts, porchesOf } from './trade-plan.js';
import { tradesOf } from './trades-of.js';
import { buildSignals, kerbside, loneSignals, signalSpots } from './signals.js';
import { laidTest, strandedTest } from './pavement.js';
import { slowly } from './slices.js';
import { smashWith, startSmash } from './smash.js';
import { frontParts } from './street-fronts.js';
import { entryParts, placeEntries } from './entries.js';
import { waysOf } from './entries-plan.js';
import { buildStreetLife } from './streetlife.js';
import { walkTest } from './streets.js';
import { openingTest } from './tunnels.js';
import { planPlazas } from './plazas.js';
import { buildWalkers } from './walkers.js';
import { buildCyclists } from './cyclists.js';
import { buildSkiers } from './skiers.js';
import { buildStatues, loadStatues } from './statues.js';
import { buildWindmills, loadWindmills } from './windmills.js';
import { lotTest } from './car-parks.js';

// The ground's kind at (east, north).
const kinded = ( { columns, rows, spacing, west, north, kinds, kinds_names: names } ) => ( e, n ) => names[ kinds[ Math.min( rows - 1, Math.max( 0, Math.round( ( north - n ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( e - west ) / spacing ) ) ) ] ];
// (A pitch as grass.js has what's paved: its middle, its turn, how wide and long.)
const pitchSpot = ( [ e, n, long, wide, turn ] ) => [ e / 10, n / 10, turn / 100, wide * 2, long * 2 ];
// The lists make-extras.py makes for a listed city, which a built place hasn't got.
const NONE = Object.fromEntries( [ 'lots', 'parkades', 'rooftops', 'piers', 'pier_lines', 'industrial', 'cranes', 'silos', 'rails', 'boxes', 'sites', 'helipads', 'airgates', 'pitches', 'gardens', 'playgrounds', 'entrances' ].map( key => [ key, [] ] ) );

// The ride, as a square with its middle dx east and dy north sees it: what's asked of it and changed on
// it (a knocked lamp slows it, a tree stops it) go to the ride itself.
export function rideIn( driver, dx, dy ) {

	const own = name => ( { get: () => driver[ name ], set: value => { driver[ name ] = value; } } );
	return Object.defineProperties( {}, {
		...Object.fromEntries( [ 'active', 'speed', 'heading', 'course', 'front', 'rear', 'width', 'length', 'y', 'grounded', 'aircraft', 'power' ].map( name => [ name, own( name ) ] ) ),
		east: { get: () => driver.east - dx, set: value => { driver.east = value + dx; } },
		north: { get: () => driver.north - dy, set: value => { driver.north = value + dy; } },
	} );

}

// What's drawn of it that never moves: no matrices to walk every frame (set once, from the square's own).
function settle( group, parent, shadows ) {

	if ( shadows ) group.traverse( o => { if ( o.isMesh && ! o.isInstancedMesh ) { o.receiveShadow = true; o.castShadow = ! o.userData.flat; } } );
	parent.add( group );
	group.traverse( o => o.updateWorldMatrix( false, false ) );

}

// A square's own tests and streets, made once for both goes.
function* groundwork( { city, footprints, onWalk, crossings, under, roadsNear } ) {

	const streets = city.roads.filter( road => road[ 2 ] !== 'path' && road[ 1 ] > 5.5 ), cut = openingTest( under?.openings ?? [] );
	const built = buildingTest( footprints );
	yield;
	const nearestRoad = roadIndex( city );
	yield;
	const nearestStreet = roadIndex( { roads: streets.filter( road => ! road[ 7 ] ) } );
	const field = airfieldTest( city.airport ), onLot = lotTest( city.lots ), lions = lionYards( city.bridges );
	yield;
	return {
		built, onWalk: walkTest( onWalk ), roadsNear, nearestRoad, nearestStreet,
		// (Nothing stands over a ramp down to a tunnel.)
		cut, skip: field || onLot || under?.openings?.length || lions.length || city.landmarks?.some( l => l.yard || l.bare || l.works ) ? ( e, n ) => !! field?.on( e, n, 6 ) || !! onLot?.( e, n ) || !! under?.openings?.length && cut( e, n, 1 ) || inYard( city.landmarks, e, n ) || inYard( lions, e, n ) : null,
		net: buildNet( city, crossings ?? [] ),
	};

}

/**
 * @param square outskirts.js's: { city, footprints, at, onWalk, crossings, under, roadsNear }
 * @param kinds loadProps()'s; look looks.js's; wild how thinly the first square's wild was planted
 * @param pause a breath: resolves to false if the square's gone meanwhile
 * @param places a promise of the businesses there (place-shops.js), or null
 * @param parent the square's group; onHit( name, points ) for what's knocked over
 */
export async function plantSquare( square, { kinds, look, wild, trees = true, shadows = false, pause, parent, onHit, places = null } ) {

	const { city, footprints, at } = square, took = {}, step = stopwatch( took );
	// (Each a few milliseconds at a time: slices.js.)
	const slow = ( name, parts, run = work => work() ) => slowly( parts, { run: work => step( name, () => run( work ) ), pause } );
	const work = await slow( 'streets', groundwork( square ) );
	if ( ! work ) return null;
	const flung = new Group();
	flung.name = 'flung';
	parent.add( flung );
	// (The city's own goes on being the one that's handed things.)
	let smash;
	smashWith( null, () => { smash = startSmash( flung, at, onHit ); } );
	const listed = work => smashWith( smash, work );
	if ( ! await pause() ) return null;
	// (Its sports pitches first: nothing else is put down on one.)
	for ( const onYard of [ settlerTest( city.settlers ), wellTest( city.wells ), quarryTest( city.quarries ), zooTest( city.zoo ), racingTest( city.racing ), groundsTest( city.grounds ), standsTest( city.stands ), groundsTest( city.inclines ), groundsTest( city.platforms ), groundsTest( city.sheds ), groundsTest( city.services ), groundsTest( city.bulk ), groundsTest( city.plots ), groundsTest( city.roofs ), city.golf ? lotTest( courseRings( city.golf ) ) : null ] ) if ( onYard ) { const others = work.skip; work.skip = ( e, n ) => onYard( e, n ) || !! others?.( e, n ); }
	const onPower = powerTest( city.power );
	// (Nor in a creek or a ditch.)
	if ( city.creeks || city.ditches ) { const wet = streamTest( [ ...city.creeks ?? [], ...city.ditches ?? [] ] ), others = work.skip; work.skip = ( e, n ) => wet( e, n ) || !! others?.( e, n ); }
	if ( onPower ) { const others = work.skip; work.skip = ( e, n ) => onPower( e, n ) || !! others?.( e, n ); }
	// (Its dealers, garages, libraries and the rest have their own fronts, and nothing's planted on what they have out.)
	let trades = null, onTrade = null;
	const known = places && await within( places, 4000 );
	if ( ! await pause() ) return null;
	if ( known?.trades?.length ) try {

		trades = step( 'trades', () => tradesOf( known.trades, { footprints, heightAt: at }, city, { shops: known, taken: ( e, n ) => !! work.skip?.( e, n ), limits: { most: 60, cars: 220 } } ) );
		onTrade = trades && groundsTest( forecourts( trades ) );
		const others = work.skip;
		if ( onTrade ) work.skip = ( e, n ) => onTrade( e, n ) || !! others?.( e, n );

	} catch ( err ) { console.warn( 'City Drive: no trades in the next area', err?.message ?? err ); }

	const sports = city.pitches ? step( 'sports', () => buildSports( city.pitches, at, { built: work.built, roadsNear: work.roadsNear, graded: true, stands: city.stands } ) ) : null;
	if ( sports ) {

		const others = work.skip;
		work.skip = ( e, n ) => sports.on( e, n ) || !! others?.( e, n );
		settle( sports.group, parent, false );
		if ( ! await pause() ) return null;

	}

	const onSquare = squareTest( city.hard );
	const yards = await slow( 'yards', districtParts( city.docks || city.industrial ? { ...NONE, industrial: city.industrial, cranes: city.cranes ?? [] } : NONE, at, footprints, { crooked: city.crooked, fences: city.yardFences, outdoors: hasDrives( city.origin ), skip: ( e, n ) => !! work.skip?.( e, n ) || onSquare( e, n ), roadsNear: work.roadsNear, nearestRoad: work.nearestRoad, nearestStreet: work.nearestStreet, ground: city.industrial ? city.ground : undefined, modelled: true } ), listed );
	if ( ! yards ) return null;
	// (Its car parks' beds, bays by the door and the rest; the young trees in them are planted with the yards'.)
	let lotThings = null;
	if ( city.bays?.length ) {

		const soft = lotTest( city.lots?.filter( lot => lot[ 0 ] > 1 ) );
		lotThings = step( 'car park plan', () => planLotThings( city.bays, { built: work.built, soft: ( e, n ) => !! soft?.( e, n ), wide: hasDrives( city.origin ), markets: marketsOf( trades ), most: 1500, taken: ( e, n ) => !! onTrade?.( e, n ) || inYard( city.landmarks, e, n ) || ( trades?.cars ?? [] ).some( q => Math.hypot( q[ 0 ] - e, q[ 1 ] - n ) < 3 ) } ) );
		yards.yardTrees?.push( ...lotThings.trees );

	}
	settle( yards.group, parent, false );
	if ( ! await pause() ) return null;
	// (Nothing tall under a railway up on its structure.)
	const aloft = city.el ? planElevated( city.el, at, streetGrid( city ) ) : null, overhead = city.over ? planOver( city.over, at ) : null;
	const props = await slow( 'props', propsParts( city, kinds, { indoors: work.built,
		at, roadsNear: work.roadsNear, nearestRoad: work.nearestRoad, nearestStreet: work.nearestStreet, onWalk: work.onWalk, trees, cut: ( e, n ) => work.cut( e, n, 0.6 ) || !! aloft?.over( e, n ) || !! overhead?.over( e, n ),
		spots: signalSpots( work.net, { roadsNear: work.roadsNear, built: work.built, stranded: strandedTest( work.onWalk ), laid: laidTest( work.onWalk ), low: kerbside( city ), twin: KERBS[ city.region ]?.twin } ), lone: loneSignals( work.net ), look, wild, yards: yards.yardTrees, clear: sports?.on || onPower ? ( e, n ) => !! sports?.on( e, n ) || !! onPower?.( e, n ) : undefined,
	} ), listed );
	if ( ! props ) return null;
	const signals = buildSignals( props.signals );
	if ( signals ) props.group.add( signals.mesh );
	settle( props.group, parent, false );
	if ( ! await pause() ) return null;
	const bridges = await slow( 'bridges', bridgeParts( city, at, { under: roadGrid( { ...city, roads: city.roads.filter( road => ! road[ 3 ] && road[ 2 ] !== 'path' ) } ), built: work.built } ) );
	if ( ! bridges ) return null;
	settle( bridges.group, parent, shadows );
	const elevated = aloft && await slow( 'elevated', elevatedParts( aloft, at, { built: work.built, roadsNear: work.roadsNear, nearestRoad: work.nearestRoad, sheltered: hallTest( city.sheds, aloft, work.roadsNear ) } ) );
	if ( aloft && ! elevated ) return null;
	if ( elevated ) settle( elevated.group, parent, shadows );
	const overpasses = overhead && await slow( 'rail bridges', overParts( overhead, at, { built: work.built, roadsNear: work.roadsNear, streetsNear: roadGrid( { roads: city.roads.filter( road => road[ 2 ] !== 'path' ) } ), own: trackTest( city.rails ) } ) );
	if ( overhead && ! overpasses ) return null;
	if ( overpasses ) settle( overpasses.group, parent, shadows );
	// (An airport's planes, tower and lights: seen from far off.)
	const airport = city.airport ? await buildAirport( city.airport, at, { half: city.size[ 0 ] / 2 } ) : null;
	if ( airport ) settle( airport.group, parent, shadows );
	if ( ! await pause() ) { airport?.dispose(); return null; }
	return {
		work, smash, sports, yards, lotThings, props, signals, trades, aloft, elevated, overpasses, airport, took, lamps: [ ...props.lamps, ...bridges.lamps, ...airport?.lamps ?? [], ...squareLights( city.landmarks, at ), ...parkLamps( city.skyparks, city.size[ 0 ] / 2 ) ],
		dispose() { smash.dispose(); props.dispose(); airport?.dispose(); },
	};

}

/**
 * The rest, by the ride (see the top). `planted` is plantSquare()'s.
 * @param models loadModels()'s, crowd loadCrowd()'s; small a phone; grass the first square's (grass.js), or null; walk what the sidewalks are made of
 */
export async function furnishSquare( square, planted, { models, crowd, look, small = false, shadows = false, pause, parent, grass = null, walk = null, dx = 0, dy = 0 } ) {

	const { city, footprints, at, town } = square, { work, smash, yards } = planted, took = {}, step = stopwatch( took );
	const group = new Group();
	group.name = 'furnished';
	const made = { group, took }, things = [];
	// (The driveways' cars are the yards' own: its record of them starts afresh each time they're set out.)
	const cars = yards.carCells.map( ( { cell, x, z, half, list } ) => ( { cell, x, z, half, list } ) );
	const put = ( name, part, shade = false ) => { made[ name ] = part; settle( part.group, group, shade ); };
	const { built, onWalk, roadsNear, nearestRoad, nearestStreet, skip, net } = work;
	// (On the sidewalk, or as high: what's paved before New York's houses.)
	const raised = onWalk && ( ( e, n ) => onWalk( e, n ) || !! made.fronts?.paved( e, n ) );
	parent.add( group );
	const { trades, lotThings } = planted, porches = porchesOf( trades ).map( ( { at: spot, wide } ) => ( { at: spot, width: wide } ) );
	const steps = [
		[ 'trades', () => { if ( trades ) put( 'trades', buildTrades( trades, at, { small: true } ), shadows ); } ],
		// (The docks and doors of its warehouses.)
		[ 'warehouse doors', function* () {

			const list = yield* placeWarehouseDoors( city, footprints, at, { fronts: porches, skip, small } ), doors = yield* warehouseDoorParts( list );
			if ( doors ) put( 'warehouseDoors', Object.assign( doors, { before: beforeDoors( list ), apron: beforeDoors( list, 30 ) } ) );

		} ],
		[ 'models', () => put( 'models', buildModels( models, NONE, at, footprints, { skip, roadsNear, nearestRoad, onWalk, postsBy: planted.props?.postsBy, roads: city.roads, stops: city.props?.stop, carCells: cars, lanes: [], packed: true, city, beforeDoor: made.warehouseDoors?.before, dx, dy } ) ) ],
		// (The ways in to its offices and flats, and its shops between them.)
		[ 'entries', function* () {

			const list = yield* placeEntries( city, footprints, at, { shops: porches, skip, small } ), entries = yield* entryParts( list, at );
			if ( entries ) put( 'entries', Object.assign( entries, { ways: waysOf( list ) } ) );

		} ],
		[ 'shops', function* () { put( 'shops', yield* shopParts( null, trades ? Object.assign( footprints.filter( f => ! f.trade ), { decks: footprints.decks } ) : footprints, at, { place: city, small, porches: [ ...porches, ...made.entries?.ways ?? [] ] } ), shadows ); } ],
		// (Steps, fire escapes and the rest of old street fronts, in New York: a part at a time, it's a good deal.)
		[ 'fronts', function* () {

			const fronts = yield* frontParts( city, footprints, at, { shops: made.shops?.fronts, skip, walk } );
			if ( fronts ) put( 'fronts', fronts );

		} ],
		[ 'streetlife', () => put( 'streetlife', buildStreetLife( city, models, at, { nearestStreet, nearestRoad, roadsNear, onWalk: raised, stranded: laidTest( onWalk ), built, shops: [], fronts: made.shops, canopies: made.shops?.canopies, net, signals: planted.props.signals, skip: ( e, n ) => skip?.( e, n ) || made.models?.stands( e, n ) } ) ) ],
		// (Sheds, stairs down to the subway and the rest, in New York: a part at a time, it's a good deal.)
		...hasThings( city ) ? [ [ 'kerb', function* () {

			const kerb = yield* kerbParts( city, at, { footprints, net, built, roadsNear: roadGrid( { roads: city.roads.filter( road => road[ 2 ] !== 'path' ), trams: city.trams } ), skip: ( e, n ) => skip?.( e, n ) || !! made.fronts?.before( e, n ) || !! made.models?.stands( e, n ), signals: planted.props.signals, lamps: planted.props.lamps, trees: planted.props.kerbTrees, posts: planted.elevated?.posts, life: made.streetlife?.stood, shop: made.shops?.before } );
			if ( kerb ) put( 'kerb', kerb );

		} ] ] : [],
		[ 'rooftops', () => put( 'rooftops', buildRooftops( footprints ) ) ],
		[ 'power', () => { if ( city.power ) put( 'power', buildPower( city.power, at ), shadows ); } ],
		[ 'works', () => { if ( city.works ) put( 'works', buildWorks( city.works, at ), shadows ); } ],
		[ 'grounds', () => { if ( city.grounds ) put( 'grounds', buildGrounds( city.grounds, at ), shadows ); } ],
		[ 'pins', () => { if ( city.golf?.pins.length ) put( 'pins', buildPins( city.golf.pins, at ), shadows ); } ],
		[ 'gates', () => { if ( city.gates ) put( 'gates', buildGates( city.gates, at ), shadows ); } ],
		[ 'exitSigns', () => { if ( city.exits ) put( 'exitSigns', buildExitSigns( city.exits, at, { origin: city.origin, hand: handOf( city.origin ) } ), shadows ); } ],
		[ 'plots', () => { if ( city.plots ) put( 'plots', buildPlots( city.plots, at, { laid: laidTest( onWalk ) } ), shadows ); } ],
		[ 'windmills', () => { if ( city.windmills ) put( 'windmills', buildWindmills( city.windmills, at ), shadows ); } ],
		[ 'statues', () => { if ( city.statues ) put( 'statues', buildStatues( city.statues, at ), shadows ); } ],
		[ 'poles', () => { if ( city.poles ) put( 'poles', buildPoles( city.poles, at ), shadows ); } ],
		[ 'tracks', () => { const made = city.rails?.length ? buildTracks( city.rails, at, { timber: city.origin[ 1 ] < - 30 && city.origin[ 1 ] > - 170, skip: ( e, n ) => built( e, n ), street: roadsNear, walk: onWalk } ) : null; if ( made ) put( 'tracks', made, shadows ); } ],
		// (The freight cars standing in its yards, and the booms and barges tied up along its works.)
		[ 'wagons', function* () {

			const wagons = city.rails?.length ? yield* wagonParts( planWagons( city.rails, { american: city.origin[ 1 ] < - 50 && city.origin[ 0 ] > 14, most: small ? 160 : 700, free: ( e, n ) => ! roadsNear( e, n, 3.5 ) && ! built( e, n ) && ! inYard( city.landmarks, e, n ) } ), at ) : null;
			if ( wagons ) put( 'wagons', wagons );

		} ],
		[ 'home yards', function* () { const made = yield* homeYardParts( planted.yards?.homes ); if ( made ) put( 'homeYards', made ); } ],
		[ 'car park things', function* () { const made = lotThings && ( yield* lotThingParts( lotThings.list, at ) ); if ( made ) put( 'lotThings', made ); } ],
		[ 'truck yards', function* () {

			if ( ! city.tracked ) return;
			const lot = lotTest( city.lots ), before = made.warehouseDoors?.apron, tracks = trackTest( city.rails ?? [] );
			const goods = yield* truckYardParts( yield* planTruckYards( city.hard.slice( - city.tracked ), { free: ( e, n ) => ! roadsNear( e, n, 2.5 ) && ! built( e, n ) && ! lot?.( e, n ) && ! before?.( e, n ) && ! tracks( e, n ) && ! skip?.( e, n ) && ! inYard( city.landmarks, e, n ), lie: at, lat: city.origin[ 0 ], lon: city.origin[ 1 ], most: small ? 200 : 1800 } ) );
			if ( goods ) put( 'truckYards', goods );

		} ],
		[ 'beach', function* () {

			const zone = beachZone( ...city.origin ), list = planBeach( city.ground, { zone, half: city.size[ 0 ] / 2, most: small ? 80 : 500, free: ( e, n, room ) => at( e, n ) > 1.05 && ! roadsNear( e, n, room * 0.6 + 1 ) && ! built( e, n ) && ! skip?.( e, n ) } ), beach = yield* beachParts( list, at, { lat: city.origin[ 0 ], zone } );
			if ( beach ) put( 'beach', beach );

		} ],
		[ 'roadSigns', function* () {

			const houses = new Set( footprints.map( ( { p } ) => `${ Math.round( p[ 0 ].x / 50 ) },${ Math.round( p[ 0 ].y / 50 ) }` ) ), lived = ( e, n ) => [ - 1, 0, 1 ].some( a => [ - 1, 0, 1 ].some( b => houses.has( `${ Math.round( e / 50 ) + a },${ Math.round( n / 50 ) + b }` ) ) );
			const made = yield* roadSignParts( planRoadSigns( city, net, { half: city.size[ 0 ] / 2, most: small ? 60 : 300, street: roadsNear, lived, crossings: crossingsOf( net ), free: ( e, n ) => ! built( e, n ) && ! skip?.( e, n ) && ! planted.props?.postsBy?.( e, n, 0.6 ).length } ), at, signsOf( ...city.origin ) );
			if ( made ) put( 'roadSigns', made );

		} ],
		[ 'mailBoxes', function* () {

			if ( ! inCanada( ...city.origin ) ) return;
			const homes = footprints.filter( f => f.house ).map( ( { p } ) => p.reduce( ( sum, v ) => [ sum[ 0 ] + v.x / p.length, sum[ 1 ] + v.y / p.length ], [ 0, 0 ] ) );
			const made = yield* mailBoxParts( planMailBoxes( city.roads, homes, { half: city.size[ 0 ] / 2, most: small ? 30 : 120, walk: onWalk, street: roadsNear, lie: at, free: ( e, n ) => ! built( e, n ) && ! skip?.( e, n ) && ! planted.props?.postsBy?.( e, n, 1 ).length } ), at );
			if ( made ) put( 'mailBoxes', made );

		} ],
		[ 'soundWalls', function* () {

			if ( ! city.roads.some( road => road[ 7 ] === 1 ) ) return;
			const homes = footprints.filter( f => f.house ).map( ( { p } ) => p.reduce( ( sum, v ) => [ sum[ 0 ] + v.x / p.length, sum[ 1 ] + v.y / p.length ], [ 0, 0 ] ) );
			const walls = yield* soundWallParts( planSoundWalls( city.roads, homes, { half: city.size[ 0 ] / 2, most: small ? 150 : 700, street: roadsNear, open: ( e, n ) => ! built( e, n ) && ! skip?.( e, n ), lie: at, wet: ( e, n ) => at( e, n ) < 0.6 } ), at, wallSort( ...city.origin ) );
			if ( walls ) put( 'soundWalls', walls );

		} ],
		[ 'rocks', function* () {

			const list = planRocks( city.ground, { sea: seaDistance( city.ground ), half: city.size[ 0 ] / 2, lie: at, wooded: Math.abs( city.origin[ 0 ] ) > 44, most: small ? 200 : 1500, free: ( e, n, room ) => ! roadsNear( e, n, room + 1.5 ) && ! built( e, n ) && ! skip?.( e, n ) && ! inYard( city.landmarks, e, n ) } );
			const made = yield* rockParts( list, rockOf( ...city.origin ) );
			if ( made ) put( 'rocks', made );

		} ],
		[ 'golfThings', function* () {

			if ( ! city.golf?.laid ) return;
			const posts = planted.props?.postsBy, plan = planGolfThings( city.golf, { half: city.size[ 0 ] / 2, most: small ? 40 : 200, buildings: footprints.map( f => f.p.map( v => [ v.x, v.y ] ) ), lie: at, free: ( e, n ) => ! built( e, n ) && ! roadsNear( e, n, 1.2 ) && ! posts?.( e, n, 1 ).length && ! inYard( city.landmarks, e, n ) && at( e, n ) > 0.6 } );
			const made = yield* golfThingParts( plan, at );
			if ( made ) put( 'golfThings', made );

		} ],
		[ 'racecourse', function* () {

			const made = city.racing ? yield* racingParts( city.racing, at ) : null;
			if ( made ) put( 'racecourse', made );

		} ],
		[ 'oil wells', function* () {

			const made = city.wells ? yield* wellParts( city.wells, at ) : null;
			if ( made ) put( 'oilWells', made );

		} ],
		[ 'quarries', function* () {

			const made = city.quarries ? yield* quarryParts( city.quarries, at ) : null;
			if ( made ) put( 'quarries', made );

		} ],
		[ 'zoo', function* () {

			const made = city.zoo ? yield* zooParts( city.zoo, at ) : null;
			if ( made ) put( 'zoo', made );

		} ],
		[ 'settlers', function* () {

			const made = city.settlers ? yield* settlerParts( planSettlers( city.settlers, { at, clear: ( e, n ) => ! inYard( city.landmarks, e, n ) } ) ) : null;
			if ( made ) put( 'settlers', made );

		} ],
		[ 'ranges', function* () {

			if ( ! city.golf?.ranges ) return;
			const sort = rangeSort( ...city.origin ), ranges = yield* drivingRangeParts( planRanges( city.golf.ranges, { sort, built, road: roadsNear, open: ( e, n ) => ! skip?.( e, n ) } ), at, sort );
			if ( ranges ) put( 'ranges', ranges );

		} ],
		[ 'booms', () => { const booms = city.banks?.length ? planBooms( city.banks, { wet: ( e, n ) => at( e, n ) < 1, logs: towAt( ...city.origin ) !== 'gravel', half: city.size[ 0 ] / 2, most: small ? 6 : 16, clear: ( e, n ) => ! skip?.( e, n ) } ) : []; if ( booms.length ) put( 'booms', { group: buildMoored( booms ) }, shadows ); } ],
		[ 'catenary', () => { if ( city.catenary ) put( 'catenary', buildCatenary( city.catenary, at, laidTest( onWalk ) ), shadows ); } ],
		[ 'breakwaters', () => { if ( city.ground.mounds || city.breakwaters ) put( 'breakwaters', buildBreakwaters( city, { ground: ( e, n ) => landHeight( city.ground, e, n ), half: city.size[ 0 ] / 2, share: small ? 0.45 : 0.8 } ), shadows ); } ],
		[ 'weirs', () => { if ( city.weirs ) put( 'weirs', buildWeirs( city.weirs, { ground: ( e, n ) => landHeight( city.ground, e, n ) } ) ); } ],
		[ 'streams', () => { if ( city.creeks ) put( 'streams', buildStreams( city.creeks, at, { built, roadsNear, kindAt: kinded( city.ground ) } ) ); } ],
		[ 'ditches', () => { if ( city.ditches ) put( 'ditches', buildDitches( city.ditches, at, { built, roadsNear, kindAt: kinded( city.ground ), walk: onWalk } ) ); } ],
		[ 'openRoofs', () => { if ( city.roofs?.list.length ) put( 'openRoofs', buildOpenRoofs( city.roofs ), shadows ); } ],
		[ 'services', () => { if ( city.services ) put( 'services', buildServices( city.services ), shadows ); } ],
		[ 'landings', () => { const made = city.ferries?.length ? buildLandings( city.ferries ) : null; if ( made ) put( 'landings', made, shadows ); } ],
		[ 'bulk', () => { if ( city.bulk ) put( 'bulk', buildBulk( city.bulk ), shadows ); } ],
		[ 'sheds', () => { if ( city.sheds ) put( 'sheds', buildSheds( city.sheds, { rails: planted.aloft, roadsNear: work.roadsNear } ), shadows ); } ],
		[ 'platforms', () => { if ( city.platforms ) put( 'platforms', buildPlatforms( city.platforms ), shadows ); } ],
		[ 'stands', () => { if ( city.stands ) put( 'stands', buildStands( city.stands, at ), shadows ); } ],
		[ 'worship', () => { if ( city.worship ) put( 'worship', buildWorship( city.worship, at ), shadows ); } ],
		[ 'gardens', () => {

			const kindAt = kinded( city.ground );
			put( 'gardens', buildGardens( NONE, at, footprints, { dusty: indian( city.region ) || city.region === 'cairo', aloft: skyPlants( city.skyparks, city.size[ 0 ] / 2, small ), built, roadsNear, onWalk, kindAt, skip: ( e, n ) => skip?.( e, n ) || made.shops.before( e, n ) || !! made.warehouseDoors?.before( e, n ) || !! made.entries?.before?.( e, n ) || !! made.fronts?.before( e, n ) || !! made.models?.stands( e, n ) } ) );

		} ],
		[ 'walkers', () => { if ( crowd ) put( 'walkers', buildWalkers( crowd, net, at, { region: city.region, past: made.kerb?.past, stands: [ ...planPlazas( city, { built, roadsNear } ).stands, ...skyFolk( city.skyparks, city.size[ 0 ] / 2 ) ], onWalk: raised ?? undefined, built, roadsNear: roadGrid( { roads: city.roads.filter( road => road[ 2 ] !== 'path' ), trams: city.trams } ) } ) ); } ],
		[ 'cyclists', () => { if ( crowd ) put( 'cyclists', buildCyclists( city, net, at, { built, onWalk: raised } ) ); } ],
		[ 'skiers', () => { if ( crowd && city.runs?.length ) put( 'skiers', buildSkiers( city.runs, at ) ); } ],
		[ 'grass', () => { made.lawn = grass?.plot( city, { look, town, paving: [ ...ditchSpots( city.ditches ), ...yards.paving ?? [], ...made.fronts?.paving ?? [], ...made.entries?.paving ?? [], ...( city.pitches ?? [] ).map( pitchSpot ) ], dx, dy } ) ?? null; } ],
	];
	made.dispose = () => {

		made.lawn?.dispose();
		// (Any that were knocked over stand again, and the driveways' cars are the yards' plain ones.)
		for ( const item of things ) if ( item.down ) item.hide?.( false );
		smash.forget( things );
		for ( const car of cars ) car.cell.swapped = false;
		group.removeFromParent();
		made.shops?.dispose();
		made.trades?.dispose();
		made.walkers?.dispose();
		made.cyclists?.dispose();
		made.skiers?.dispose();
		// (Shapes set out many times over are the kits' own, shared: only their lists of places go.)
		group.traverse( o => o.isInstancedMesh || o.isBatchedMesh ? o.dispose() : o.geometry?.dispose() );

	};
	if ( city.statues ) await loadStatues();
	if ( city.windmills ) await loadWindmills();
	for ( const [ name, build ] of steps ) {

		// (One that fails is left out, and the rest go on. One that's a generator is worked out a few milliseconds at a time.)
		const run = work => { smash.kept = things; try { return step( name, () => smashWith( smash, work ) ); } finally { smash.kept = null; } };
		let here = true;
		try {

			const parts = run( build );
			if ( parts?.next ) here = await slowly( parts, { run, pause } ) !== null;

		} catch ( err ) { console.warn( 'City Drive: no', name, 'in the next area', err?.message ?? err ); }
		if ( ! here || ! await pause() ) { made.dispose(); return null; }

	}

	return made;

}

const stopwatch = took => ( name, fn ) => { const began = performance.now(); try { return fn(); } finally { took[ name ] = Math.round( ( took[ name ] ?? 0 ) + performance.now() - began ); } };
