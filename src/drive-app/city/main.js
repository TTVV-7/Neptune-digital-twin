import { BasicShadowMap, Box3, Color, Fog, Frustum, Group, Matrix4, PCFShadowMap, PerspectiveCamera, Raycaster, Scene, Timer, Vector2, Vector3, WebGLRenderer } from 'three';
import { skyEnvironment } from './sky.js';
import { addLights } from '../../world.js';
import { ModelManager } from '../../models.js';
import { Driver } from '../../drive.js';
import { useFastRaycast } from '../../raycast.js';
import { createDriveHud } from '../../drive-hud.js';
import { CITY_FEEL } from '../../drive-feel.js';
import { createSteerStick } from './steer-stick.js';
import { drivesOn } from './driving-side.js';
import { createAfloat, inPond } from './afloat.js';
import { createSubmarine } from './submarine.js';
import { DIVES } from './sub-rules.js';
import { backOnStreet, streetLines, streetWay } from './road-help.js';
import { createMainGame } from './main-game.js';
import { createGamepad } from './gamepad.js';
import { createCoach, createKeysCard } from './coach.js';
import { phoneModels } from '../phone-models.js';
import { loadVehicle, loadVehicles, plainGlass, rideLocked, specOf } from '../vehicles.js';
import { loadHero, replacedBy } from './hero.js';
import { weatherHero } from './surface.js';
import { FEEL, familyOf, gravelRide, onGravel, roughness } from './gravel.js';
import { createInsides } from './insides.js';
import { createDoors } from './doors.js';
import { insideRing } from './inside-plan.js';
import { inHole } from './holes.js';
import { buildDistrict, buildingTest, squareTest } from './district.js';
import { roomFor } from './under-roof.js';
import { buildHarbour } from './harbour.js';
import { buildFerries } from './ferry-boats.js';
import { buildTraffic, switchTraffic, trafficOn } from './traffic.js';
import { buildTrains } from './trains.js';
import { buildYardCars, inTheWay } from './yard-cars.js';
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
import { buildAloft } from './aloft.js';
import { planAloft } from './aloft-plan.js';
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
import { buildMetro } from './metro.js';
import { buildElevated, elevatedRails, elevatedTrains, planElevated } from './elevated.js';
import { overParts, overTrains, planOver, trackTest } from './rail-bridge-parts.js';
import { parkLamps, skyFolk, skyPlants } from './sky-parks.js';
import { shellOf } from './guideway.js';
import { planPlazas } from './plazas.js';
import { kerbParts } from './new-york-kerb.js';
import { KERBS } from './new-york-plan.js';
import { slowly } from './slices.js';
import { loadCrowd } from './crowd.js';
import { buildWalkers } from './walkers.js';
import { buildCyclists } from './cyclists.js';
import { buildSkiers } from './skiers.js';
import { buildStatues, loadStatues } from './statues.js';
import { buildWindmills, loadWindmills } from './windmills.js';
import { landOf, startWildlife, wildCredits } from './wildlife.js';
import { buildNet } from './roadnet.js';
import { buildSignals, kerbside, loneSignals, signalSpots } from './signals.js';
import { asphaltTop, laidTest, strandedTest } from './pavement.js';
import { buildRooftops } from './rooftops.js';
import { coldness, STEAM } from './steam.js';
import { createChill } from './chill.js';
import { createGroundSpray } from './ground-spray.js';
import { createFireworks } from './fireworks.js';
import { buildSports } from './sports.js';
import { buildWorks } from './works.js';
import { buildWorship } from './worship.js';
import { buildStands } from './stands.js';
import { buildPlatforms } from './platforms.js';
import { buildSheds, hallTest } from './sheds.js';
import { buildServices } from './services.js';
import { buildTrades } from './trade.js';
import { tradesOf } from './trades-of.js';
import { rightWalls, forecourts, porchesOf } from './trade-plan.js';
import { serviceZone } from './services-plan.js';
import { buildBreakwaters } from './breakwaters.js';
import { buildWeirs, flowWeirs } from './weirs.js';
import { buildGates } from './gates.js';
import { buildExitSigns } from './exit-signs.js';
import { buildPlots } from './plots.js';
import { buildPoles } from './poles.js';
import { buildCatenary } from './catenary.js';
import { buildOpenRoofs } from './open-roofs.js';
import { lotsOf, planStations, shelterRoofs } from './roofs-plan.js';
import { courseRings, mownRings } from './golf-plan.js';
import { buildBulk } from './bulk.js';
import { buildLandings } from './ferry-landings.js';
import { buildPower } from './power.js';
import { powerTest } from './power-plan.js';
import { buildGrounds } from './grounds.js';
import { groundsTest } from './grounds-plan.js';
import { standsTest } from './stands-plan.js';
import { frontParts } from './street-fronts.js';
import { buildPlazaSigns } from './plaza-signs.js';
import { planPlazaSigns, plazaGrounds } from './plaza-signs-plan.js';
import { entryGlow, entryParts, placeEntries } from './entries.js';
import { waysOf } from './entries-plan.js';
import { buildStreetLife } from './streetlife.js';
import { stairsUnder, stairWatch } from './stairs-plan.js';
import { buildGardens } from './gardens.js';
import { indian, regionAt } from './regions.js';
import { buildParking, roofWays } from './parking.js';
import { holed, openNear } from './parkade.js';
import { GROUND, loadGround } from './ground-materials.js';
import { addHitFilter, blocks } from '../../walk.js';
import { buildBridges } from './bridges.js';
import { lookUnder, startBelow } from './below.js';
import { openingTest } from './tunnels.js';
import { buildPassages, passageTest } from './passages.js';
import { letUnder } from './underground.js';
import { buildFeatures, featureTest } from './features.js';
import { buildStreams, streamTest } from './streams.js';
import { buildDitches, ditchSpots } from './ditches.js';
import { buildModels, loadModels, loadNearModels } from './models.js';
import { buildExtras, loadExtras } from './extras.js';
import { buildShops, loadShops } from './shops.js';
import { placeShops, within } from './place-shops.js';
import { buildFar, cleared, landsEnd, loadFar, movedAt, placeFar } from './far.js';
import { createSoaring, createWideLand, easedFall, heightOn } from './wide-land.js';
import { tileCity } from './tiles.js';
import { fileSquares } from './nearby.js';
import { cityLook } from './look.js';
import { createStyles } from './styles.js';
import { cityTone } from './grade.js';
import { buildCrossings, buildWalks, loadCrossings, loadWalks, walkTest } from './streets.js';
import { buildCity, facadeSun, loadCity, openCityKit, roadGrid, roadIndex, streetGrid, waterTime, openUp } from './build.js';
import { buildProps, loadProps, loadTrees } from './props.js';
import { TREES_CREDIT, realTrees } from './real-trees.js';
import { createFootSolids } from './foot-solids.js';
import { startSmash } from './smash.js';
import { GLASS, HARD, SMASH, startDamage } from './damage.js';
import { startWeather } from './weather.js';
import { MAP_HERE, buildPlace, snowLineAt } from './place.js';
import { loadReady } from './ready-spots.js';
import { askAhead, packed } from './packed.js';
import { buildSigns } from './signs.js';
import { createOutskirts } from './outskirts.js';
import { createFromAbove } from './from-above.js';
import { createSkyline } from './skyline.js';
import { readBlocks, readySkyline } from './skyline-files.js';
import { createFarTowers, famousAt, farCityAt, towersFile } from './far-towers.js';
import { famousView } from './famous-views.js';
import { askBlocks } from './square-maker.js';
import { wrapLon } from './records.js';
import { compile, createArrivals } from './arrivals.js';
import { sendPartsWith } from './part-send.js';
import { makePlace, shapeCity, stopMaking, warmUp } from './square-maker.js';
import { raiseSquare } from './square-shapes.js';
import { buildAirport } from './airport.js';
import { airfieldTest } from './airfields.js';
import { createAirfields } from './airfield-flight.js';
import { evenGround, iconsIn, inYard, paveYards, squareLights } from './icon-places.js';
import { lionYards } from './own-bridges.js';
import { drawnBeyond, floodLies, seaLift, seaMoves, seaWakes } from './water.js';
import { createFlood, wading } from './flood.js';
import { createFarms } from './farms.js';
import { FARMS } from './farm-plan.js';
import { groundHeight as farmHeight, landHeight } from './build.js';
import { carShadows } from './car-shadows.js';
import { startShine } from './ride-shine.js';
import { buildStunts } from './stunts.js';
import { setLaid } from './laid-streets.js';
import { characterOf, loadCharacter } from './street-character.js';
import { createStats } from '../stats.js';
import { CITY_DROVE, LEFT_IDLE, deviceOf, dropinBucket, droveSteps, leftDrove, whyFailed, livedBucket, systemOf } from '../stats-protocol.js';
import { DEFAULT_RIDE } from '../catalog.js';
import { CITY_VISIT, readStored, startTabOf } from '../orrery-first.js';
import { countedHere } from '../visit-counted.js';
import { buildWires, planWires } from './wires.js';
import { buildLandmarks, loadLandmarks } from './landmarks.js';
import { turnThings } from './turning.js';
import { cheer, halls, hallsLight, updateHalls } from './halls.js';
import { AIRPORTS, CITIES } from './cities.js';
import { lookOf, placeLook } from './looks.js';
import { aloft, closing, hazeSun, heightHaze } from './haze.js';
import { buildWonder, loadWonder } from './wonder-land.js';
import { buildDrive } from './drive-build.js';
import { buildSights } from './wonder-sights.js';
import { buildWoods } from './wonder-woods.js';
import { bestStart, heightIn, opened, wonderOf } from './wonders.js';
import { softShadows } from './soft-shadows.js';
import { updateWind } from './wind.js';
import { buildGrass } from './grass.js';
import { lightBeams } from './beams.js';
import { groundMirrored } from './ground-materials.js';
import { AIR, cityLights, movingLights, nightLights, setNight } from './lighting.js';
import { startDaytime } from './daytime.js';
import { startReflections } from './reflections.js';
import { longShade, startShade } from './shade.js';
import { startChase } from './chase.js';
import { createTouchUi, onTouch, tapWord } from './touch-ui.js';
import { createQuality } from './quality.js';
import { carryOn, watchGraphics } from './graphics-lost.js';
import { createFloor, drawRatio, MOST_PIXELS } from './picture-size.js';
import { LIGHT_STEPS, trialArm } from './trial.js';
import { couldNotOpen, createGuard, keepSpot, keepStage, lastSpot, lastStage, watchWait } from './hold-up.js';
import { createYou } from './you.js';
import { spotOfFriend } from '../friend-list.js';
import { createOthers } from './others.js';
import { tyreGround } from './tyre-ground.js';
import { createUncover } from './uncover.js';
import { createPipes } from './pipes.js';
import { PIPES_CREDIT, covers as pipesUnder } from './pipes-data.js';
import { createWorkshop } from './workshop.js';
import { createCrashes } from './crashes.js';
import { createSights } from './sights.js';
import { createTrips } from './trips.js';
import { NEWEST } from '../fetch-again.js';
import { lotTest } from './car-parks.js';

// City Drive (/city/, drive/city/index.html): World Drive's cars in a whole city built from
// OpenStreetMap (build.js, scripts/make-city.py) instead of Google's tiles: nothing to pay per
// visit, no daily cap, no sign-in. Pick a city, where to start and a ride, and drive: the same
// driving as World Drive (drive.js: boost, drift, stunts, R back on the road, T to fly), with Esc
// back to the menu. Rides locked in World Drive stay locked here.

const $ = id => document.getElementById( id );
// (For the page's own watch on its files, city/index.html: they all came.)
window.cityArrived?.();
const SKY = new Color( 0xdde8ef );

// The city's drawn only as far as its fog (tiles.js), nearer on a phone or tablet, and never at more
// than 1.5 pixels a point (a Retina screen's 2 is four times the work of 1 for the walls' shader).
// No logarithmic depth: it stops the graphics card skipping hidden pixels early, and in a city most
// pixels are hidden behind a nearer wall. quality (below) steps down further if it's still slow.
const touch = navigator.maxTouchPoints > 0;
let DRAW_RANGE = touch ? 1100 : 2200;
const renderer = new WebGLRenderer( { antialias: true } );
// (Asking the graphics card if each shader is all right makes the page wait for it. Asked while developing.)
renderer.debug.checkShaderErrors = !! import.meta.env?.DEV;
const ratioOf = ratio => drawRatio( ratio, { device: window.devicePixelRatio, width: window.innerWidth, height: window.innerHeight, most: touch ? MOST_PIXELS : Infinity } );
let drawnAt = 1.5;
const sizeNow = new Vector2();
renderer.setPixelRatio( ratioOf( drawnAt ) );
renderer.setSize( window.innerWidth, window.innerHeight );
renderer.toneMapping = cityTone();
$( 'app' ).append( renderer.domElement );

const scene = new Scene();
scene.background = SKY;
scene.fog = touch ? new Fog( SKY, 450, DRAW_RANGE ) : new Fog( SKY, 800, DRAW_RANGE );
const lights = addLights( scene );
// An afternoon sun, low in the south-southwest (x is west here, z north), warm, so the buildings
// throw long shadows across the streets; a dimmer sky light so the shade reads as shade.
lights.hemisphere.intensity = 0.75;
lights.sun.intensity = 3.4;
lights.sun.color.set( 0xfff0dc );
lights.sun.position.set( 0.32, 0.44, - 0.8 );
// Keep the shadow pass local and leave touch devices their texture budget.
const shadows = ! touch;
// (Whether they're still drawn: quality, below.)
let nearShadows = shadows;
facadeSun.copy( lights.sun.position ).normalize();
const sunOffset = lights.sun.position.clone().normalize().multiplyScalar( 140 );
// Haze that lies low (haze.js), on every device: before anything's drawn, as it changes three.js's
// own fog code. ?haze=0 for the plain fog.
// (Back from a page the browser killed, hold-up.js: at the same spot, before anything reads the address.)
const tabStore = ( () => { try { return globalThis.sessionStorage; } catch { return null; } } )();
const lastPage = lastSpot( { storage: tabStore, href: location.href } );
const lastReached = lastStage( { storage: tabStore } );
if ( lastPage.here ) history.replaceState( null, '', carryOn( new URL( location.href ), lastPage.here, { small: touch && lastPage.killed } ) );
else if ( touch && lastPage.killed && lastPage.waiting ) {

	// (Closed while a whole listed city was opening: the phone can't hold it. A small one, round its first start.)
	const big = CITIES.find( c => c.id === lastPage.waiting );
	if ( big?.near ) history.replaceState( null, '', carryOn( new URL( location.href ), { lat: big.near[ 0 ], lon: big.near[ 1 ], heading: 0, city: big.id, name: big.name }, { small: true } ) );

}
const params = new URLSearchParams( location.search );
if ( params.get( 'haze' ) !== '0' ) heightHaze( { sun: facadeSun, thickness: touch ? 0.55 : 0.75 } );
// The lamps', shopfronts' and headlights' light after dark (lighting.js), on every device too.
nightLights();
// Whole blocks in a tower's shade, and less sky at the bottom of a street of them (shade.js).
longShade();
const shade = startShade( { renderer, toward: facadeSun, near: () => nearShadows ? lights.sun.target.position : null, night: () => daytime.state.night, sunny: () => sky.dome.material.uniforms.sunShare.value } );
// Meshes that cast: the buildings, their roofs, landmarks and street things; not the flat ground.
const FLAT = new Set( [ 'land', 'ponds', 'roads', 'sidewalks', 'plazas', 'lots', 'airfield', 'airfield lines', 'water', 'far', 'crossings', 'lines', 'gutters', 'pitches', 'beds', 'aprons', 'paths', 'tunnel-lining', 'tunnel-roof', 'tunnel-signs', 'tunnel-glare' ] );
if ( shadows ) {

	renderer.shadowMap.enabled = lights.sun.castShadow = true;
	// Soft shadows that harden where they touch (soft-shadows.js), or ?soft=0 for the plain filtered ones.
	renderer.shadowMap.type = params.get( 'soft' ) !== '0' && softShadows( { width: 130, depth: 319 } ) ? BasicShadowMap : PCFShadowMap;
	scene.add( lights.sun.target );
	const shadow = lights.sun.shadow;
	// 2048 over 130 m: about 6 cm a texel, sharp enough for window ledges and lamp posts.
	shadow.mapSize.set( 2048, 2048 );
	Object.assign( shadow.camera, { left: - 65, right: 65, bottom: - 65, top: 65, near: 1, far: 320 } );
	shadow.camera.updateProjectionMatrix();
	shadow.normalBias = 0.12;
	shadow.bias = - 0.0004;
	// (The softest a shadow's edge gets, in texels: PCF's blur, or the least of the soft shadows'.)
	shadow.radius = renderer.shadowMap.type === BasicShadowMap ? 1.5 : 3;

}

// The sky the glass towers (and everything else a little) reflect.
const sky = skyEnvironment( renderer, { horizon: SKY, sun: sunOffset.toArray() } );
scene.environment = sky.texture;
scene.add( sky.dome );
scene.environmentIntensity = 0.55;
// The ride's paint and glass (ride-shine.js), and the dark patches under the other cars (car-shadows.js).
const shine = startShine( { renderer, scene, sky } ), underCars = carShadows();
if ( underCars ) scene.add( underCars.mesh );
const camera = new PerspectiveCamera( 60, window.innerWidth / window.innerHeight, touch ? 1.2 : 1, 30000 );
// The finishing pass (look.js), on a computer, once it's loaded.
let look = null;
let lookOff = false, lookPlain = false;
// How wet the streets look (under a roof, dry).
let wetSeen = 0;
const looking = cityLook( renderer, scene, camera, { small: ! shadows, sun: facadeSun, dark: () => daytime.state.night, wet: () => wetSeen, sunShare: () => daytime.state.sunlit * sky.dome.material.uniforms.sunShare.value } ).then( made => {

	if ( lookOff ) return void ( renderer.toneMapping = cityTone() );
	look = made;
	look?.setSize( window.innerWidth, window.innerHeight );
	if ( lookPlain ) look?.lighter();

} );
// Every material's shader made ready side by side, before the first picture asks for them one after another
// (that held the page for 3 s on an M4 Mac, and far longer on a first visit, with none kept by the browser).
async function readyShaders( most = 15000 ) {

	await Promise.race( [ looking, new Promise( done => setTimeout( done, 4000 ) ) ] );
	const before = renderer.getRenderTarget();
	try {

		renderer.setRenderTarget( look?.target ?? null );
		const ready = Promise.all( [ compile( renderer, scene, camera ), arrivals.shadows( scene ) ] );
		renderer.setRenderTarget( before );
		await Promise.race( [ ready, new Promise( done => setTimeout( done, most ) ) ] );

	} catch ( err ) {

		// (They're made as they're drawn, then.)
		renderer.setRenderTarget( before );
		console.warn( 'City Drive: shaders not readied', err?.message ?? err );

	}

}
// The shaders of what came after that, or isn't there till something happens (things knocked loose, cars seen
// close up), made while driving, a few at a time.
async function readyRest() {

	const of = city;
	await new Promise( done => setTimeout( done, 2500 ) );
	if ( ! touch ) await loadNearModels().catch( () => {} );
	if ( ! of || of !== city ) return;
	const loose = of.smash?.samples() ?? [];
	await arrivals.ready( { traverse( fn ) { scene.traverse( fn ); loose.forEach( fn ); } }, async () => await breath() && of === city, { shadersOnly: true } )
		.catch( err => console.warn( 'City Drive: shaders not readied', err?.message ?? err ) );

}
// What comes into view on the way, a little a frame.
sendPartsWith( renderer );
const breath = async () => { await new Promise( done => setTimeout( done, 60 ) ); return true; };
const arrivals = createArrivals( { renderer, scene, camera, into: () => look?.target ?? null, small: touch } );
// The city in another look altogether, a comic or a poster say (styles.js): the Look chip, or ?style=comic.
const styles = createStyles( { renderer, scene, camera, sun: facadeSun, touch, night: () => daytime.state.night, ride: () => driver.active ? { x: - driver.east, y: driver.y + 0.8, z: driver.north } : null } );
camera.position.set( 0, 400, 600 );
camera.lookAt( 0, 0, 0 );

let city = null; // { spec, group, colliders }
// The play stats, for a visit that came from the game (its token, left in this tab: orrery-first.js's
// CITY_VISIT). One opened straight here gets its own once the robot check's done (you.js).
const cityVisit = () => readStored( CITY_VISIT, globalThis.sessionStorage );
// What the visit has counted here already, at the places before this one (each is a page).
const inCity = countedHere( cityVisit );
const stats = createStats( { visit: cityVisit(), later: true, inCity, startTest: cityVisit() ? startTabOf() : null } );
{

	// What the page was doing as it went out of sight, and back in sight after (the main game's `left`).
	let away = false;
	stats.onLeave( () => {

		if ( away ) return;
		away = true;
		stats.add( 'city_left', window.cityLoad?.active || ( ! city && $( 'menu' ).hidden ) ? 'loading' : game.walking ? 'walking' : ! driver.active ? 'menu' : still > LEFT_IDLE ? 'idle' : 'driving' );
		stats.add( 'city_left_drove', leftDrove( inCity.driven ) );

	} );
	document.addEventListener( 'visibilitychange', () => {

		if ( document.visibilityState !== 'visible' || ! away ) return;
		away = false;
		stats.add( 'city_left', 'back' );

	} );

}

// How long opening the page took, once its cover's lifted (not a wait spent in another tab).
let hiddenWhile = document.hidden;
document.addEventListener( 'visibilitychange', () => { hiddenWhile ||= document.hidden; } );
function countLoad() {

	if ( hiddenWhile ) return;
	stats.once( 'city_load', `${ onWhat() } ${ dropinBucket( performance.now() ) }` );

}

function onWhat() { return deviceOf( { coarse: matchMedia( '(pointer: coarse)' ).matches, width: screen.width, height: screen.height } ); }

// The part of the world the city's in, as the play stats have it: a rebuilt city, or a region of many countries.
function partOf( spec ) {

	const at = spec?.place ?? ( spec?.near ? { lat: spec.near[ 0 ], lon: spec.near[ 1 ] } : null );
	return at ? regionAt( at.lat, at.lon ) : null;

}

// Something going wrong, for the play stats: what, on what kind of device, and in what part of the world.
// (By the address: a page that was killed is heard of before the menu has its city.)
function wentWrong( problem, { once = false } = {} ) {

	const count = once ? stats.once : stats.add, part = partOf( placeSpec() ?? CITIES.find( c => c.id === ( new URLSearchParams( location.search ).get( 'city' ) ?? $( 'city' ).value ) ) );
	count( 'city_problem', problem );
	count( 'city_problem_on', `${ onWhat() } ${ problem }` );
	if ( part ) count( 'city_problem_in', `${ problem } ${ part }` );

}

// Whether there's anything to draw for. Not while a city's being put together: drawing each half of it
// behind the loading cover took longer than building it. Once it's whole a few frames are drawn there
// (the graphics card gets its shaders ready), and no more until the cover's lifted.
const view = {
	opening: false, drawn: 0,
	get hidden() { return this.opening || ( !! window.cityLoad?.active && this.drawn >= 3 ); },
	// Settles when `frames` have been drawn (or after `most` ms: a tab in the background draws none).
	async seen( frames, most = 8000 ) {

		const until = performance.now() + most;
		while ( this.drawn < frames && performance.now() < until ) await new Promise( resolve => setTimeout( resolve, 30 ) );

	},
};
// Past a built place's square: the squares next to it, loaded as the ride nears them (outskirts.js).
let wideLand = null, landFloor = null, fromAbove = null;
const soaring = createSoaring();
let skyline = null, farLand = null, farTowers = null, skylineOff = false;
// A wonder's country (wonder-land.js), and the clear air it's seen through: to the horizon, not the draw range.
let wonder = null;
const viewCone = new Frustum(), viewWay = new Matrix4();
const CLEAR = 46000;
function clearAir( on ) {

	if ( on ) closing.set( 0, CLEAR / DRAW_RANGE ** 2 ); else closing.set( 1, 1 );
	const far = on ? 70000 : 30000;
	if ( camera.far !== far ) { camera.far = far; camera.updateProjectionMatrix(); }

}
// (A made-up flood, flood.js: further down.)
let flood = null;
let outskirts = null, outskirtProps = null, outskirtModels = null, outskirtCrowd = null, hillsFor = null;
const grounds = () => city ? [ city.colliders, ...outskirts ? outskirts.colliders() : [], ...wonder?.sights ? [ wonder.sights.solid ] : [], ...wonder?.drive ? [ wonder.drive.solid ] : [], ...flood?.on ? [ flood.floor ] : [] ] : [];
// And what's only there for some: for a car the floors upstairs in buildings and the rubble it stops at in them; on foot
// their floors, walls and ceilings. (Both are made further down.)
let indoors = null;
const carGrounds = () => indoors ? [ ...grounds(), ...indoors.insides.under( driver.y ), ...indoors.workshop.held() ] : grounds();
const footGrounds = () => indoors ? [ ...grounds(), ...indoors.insides.shells() ] : grounds();
const models = new ModelManager( { getGround: grounds, renderer } );
// (The pickup's paint alone is 96 MB at full size, on a phone.)
if ( touch ) models.loader.register( phoneModels );
plainGlass( models.loader );
packed( models.loader, { small: touch } );
scene.add( models.group );
const hud = createDriveHud( $( 'hud' ) );
// drive.js hands the view back to a walk controller when you get out; there's none here.
const walker = { keys: new Set(), enabled: false, yaw: 0, pitch: 0, setPose() {}, setMode() {} };
// (All the keys, on ?. Before the Driver, whose Esc pauses: the Esc that closes the card is only its own.)
const keysCard = createKeysCard( { keyOpens: () => ! driver.aircraft?.on, handbrake: () => driver.handbrake } );
const driver = new Driver( {
	camera, models, controls: walker, getColliders: carGrounds, hud, onStop: () => { you.stopped(); if ( ! game.stopped() ) showMenu( true ); },
	onScore: run => { you.scored( run ); others.scored( run ); },
	fly: false, booster: true, drift: true, crash: 'launch', walls: 'slide', plane: true, effects: { detail: 1, calm: false },
} );
// (A great flight of steps is driven up, however steep: its risers aren't walls. icon-art.js marks them.)
driver.isWall = hit => ! hit.object.userData.stair && Driver.prototype.isWall.call( driver, hit );

// A touch screen steers by a stick at the bottom left (steer-stick.js), not the HUD's two arrows.
const steerStick = createSteerStick( { hud: $( 'hud' ), driver, driving: () => driver.active && $( 'bigmap' ).hidden } );
// The credits: a small chip at the bottom (the map's own credit always in sight), opened by a click
// into a card that says who made what, with a line of its own each time, and closed again.
const CREDIT_LINES = [
	'Millions of volunteers drew these streets. You just get to crash into them.',
	'The hills were measured by radar from orbit. The potholes are our own.',
	'Every building here was traced by somebody, somewhere, for free. Wave as you pass.',
	'Mapped by the world, modelled by artists, driven badly by you.',
	'No streets were harmed in the making of this city. Yet.',
];
function showCredit( text ) {

	const credit = $( 'credit' );
	const parts = text.split( ' · ' ).map( part => part.trim() ).filter( Boolean );
	const makers = ( text.match( /Models: ([^(]*)/ )?.[ 1 ] ?? '' ).split( ',' ).filter( name => name.trim() ).length;
	const chip = Object.assign( document.createElement( 'button' ), { type: 'button', className: 'credit-chip', textContent: touch ? '© OpenStreetMap · credits' : `© OpenStreetMap${ makers ? ` and ${ makers } model makers` : ' and friends' } · credits` } );
	const all = Object.assign( document.createElement( 'div' ), { className: 'credit-all', hidden: true } );
	all.append( Object.assign( document.createElement( 'b' ), { textContent: 'Who built this world' } ), document.createElement( 'i' ) );
	for ( const part of parts ) {

		const at = part.indexOf( ':' );
		const p = document.createElement( 'p' );
		if ( at > 0 && at < 24 ) p.append( Object.assign( document.createElement( 'span' ), { textContent: part.slice( 0, at + 1 ) } ), part.slice( at + 1 ) );
		else p.textContent = part;
		all.append( p );

	}

	const close = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: 'Hide' } );
	all.append( close );
	const open = on => {

		if ( on ) all.querySelector( 'i' ).textContent = CREDIT_LINES[ Math.floor( Math.random() * CREDIT_LINES.length ) ];
		all.hidden = ! on;
		chip.hidden = on;

	};
	chip.addEventListener( 'click', () => open( true ) );
	close.addEventListener( 'click', () => open( false ) );
	credit.replaceChildren( all, chip );

}

// Hills pull the car.
driver.slopes = true;
// Steering, coasting and the chase view made for city streets (drive-feel.js), with the streets' own
// ways (road-help.js) for the steering help and for R, which puts the car back on the nearest one.
driver.feel = CITY_FEEL;
// Its runways: taken off from and landed on (airfield-flight.js).
driver.airfield = createAirfields( { city: () => city, outskirts: () => outskirts, input: () => document.body.dataset.input ?? ( touch ? 'touch' : 'keys' ) } );
// The streets of the square a spot's on, and the spot in that square's own metres.
function streetsAt( east, north ) {

	const out = outskirts?.under( east, north );
	if ( out ) return { lines: out.tile.lines ??= streetLines( out.tile.roads ), east: out.east, north: out.north };
	return city?.data?.roads ? { lines: city.lines ??= streetLines( city.data.roads ), east, north } : null;

}

driver.streetWay = ( east, north, heading ) => {

	const at = streetsAt( east, north );
	return at && ! float.on ? streetWay( at.lines, at.east, at.north, heading, CITY_FEEL.help.within, !! below.state.zone ) : null;

};
driver.backOnRoad = ( east, north, heading ) => {

	const at = streetsAt( east, north );
	return at ? backOnStreet( at.lines, at.east, at.north, heading, !! below.state.zone && below.state.zone.kind !== 'parkade', undefined, drivesOn( city.data.origin ) ).map( spot => ( { ...spot, east: spot.east + east - at.east, north: spot.north + north - at.north } ) ) : [];

};

// Under the ground (below.js): the tunnel a spot's in, in whichever square it's in.
const zoneAt = ( east, north, height ) => {

	const out = outskirts?.under( east, north );
	return out ? out.tile.under?.zone( out.east, out.north, height ) ?? null : city?.under?.zone( east, north, height ) ?? city?.parking?.parkades.zone( east, north, height ) ?? null;

};
const below = startBelow( { find: zoneAt } );
driver.lookFrom = ( east, north, from, here ) => lookUnder( zoneAt, east, north, from, here );

const state = { vehicle: null, entry: null, start: null };

// The main game's own things (main-game.js): looking round, sounds, music, the horn, getting out to
// walk, boost pads and the switches for them in the menu, kept with the main game's in this browser.
const game = createMainGame( {
	renderer, scene, camera, canvas: renderer.domElement, driver, hud, walker, grounds: footGrounds, showMenu, resumeDrive: () => resume(), solids: createFootSolids( { city: () => city, outskirts: () => outskirts, insides: () => insides } ),
	open: inHole, veils: () => insides.panels(),
	// How loud the rain is (sfx.js): as it's drawn, and none under a roof. (The weather's made further up or down.)
	rain: () => ( weather.state.rain > 0 && ! below.state.zone ? weather.state.shown * Math.min( 1, 0.4 + weather.state.rain / 4000 ) : 0 ),
	ride: () => state,
	onPad: () => you.pad(),
	onHonk: () => others.honk(),
	echo: () => Math.max( below.state.share, halls.ride * 0.8 ),
	crowd: () => halls.crowd,
	hideMenu: () => { $( 'menu' ).hidden = true; },
	free: () => $( 'bigmap' ).hidden && ! keysCard.open && ! document.querySelector( 'dialog[open]' ),
	chased: () => ! $( 'wanted' ).hidden,
	closeMap() {

		const open = ! $( 'bigmap' ).hidden;
		toggleChart( false );
		return open;

	},
	// A street over the water, for a pad; to get out, anywhere the ride isn't a boat.
	dry( east, north, foot ) {

		if ( foot ) return ! float.on;
		return !! city && city.heightAt( east, north ) > 0.5 && !! ( driver.airfield.at( east, north )?.paved || ( outskirts?.under( east, north ) ? outskirts.roadsNear( east, north, - 1 ) : city.roadsNear?.( east, north, - 1 ) ) );

	},
} );

// --- the menu ---------------------------------------------------------------------------

// From here to the first picture: said, with a way on, if nothing's heard for too long (hold-up.js).
const waiting = watchWait( { again: () => location.reload(), told: () => wentWrong( 'load_stuck' ) } );
const everyRide = await loadVehicles();
waiting.stop();
let vehicles = everyRide.filter( v => ! rideLocked( v ) );
// (A trial city is listed only for whoever opens it by its link, ?city=<id>.)
fill( $( 'city' ), CITIES.filter( c => ! c.trial || c.id === new URLSearchParams( location.search ).get( 'city' ) ).map( c => [ c.id, c.name ] ) );
fill( $( 'ride' ), vehicles.map( v => [ v.id, v.name ] ) );
// The ride picked in the main game (panel.js keeps it in this browser), else its first pick for anyone.
const pickRide = () => {

	let picked = null;
	try { picked = localStorage.getItem( 'world-drive.vehicle' ); } catch { /* nowhere kept */ }
	const ride = [ picked, DEFAULT_RIDE ].find( id => vehicles.some( v => v.id === id ) );
	if ( ride ) $( 'ride' ).value = ride;

};
pickRide();
// Till a ride's picked here, that one: it may be one that's only unlocked once they're signed in.
let rideChosen = false;
$( 'ride' ).addEventListener( 'change', () => {

	rideChosen = true;
	// (Kept for the next visit, and the main game, which keeps its own the same way.)
	try { localStorage.setItem( 'world-drive.vehicle', $( 'ride' ).value ); } catch { /* nowhere kept */ }
	// Paused, a ride tapped on a phone is what you drive on in, from where you are. With the list on a
	// computer, the big button does it.
	nameResume();
	if ( onTouch() && swapping() ) swapRide();

} );
// Whether the menu's a pause in a drive, with another ride picked than the one that's out there.
const swapping = () => ! $( 'menu' ).hidden && ! $( 'resume' ).hidden && !! state.entry && $( 'ride' ).value !== state.vehicle?.id;
function nameResume() {

	const ride = swapping() && vehicles.find( v => v.id === $( 'ride' ).value );
	$( 'resume' ).textContent = ride ? `Drive the ${ ride.name }` : game.onFoot.active ? 'Keep walking' : 'Resume';

}
// The picked ride in place of the one out there, where you are (on foot too), and on with the drive.
async function swapRide() {

	const { onFoot } = game, [ east, north, heading ] = onFoot.active ? [ - onFoot.position.x, onFoot.position.z, onFoot.heading ] : [ driver.east, driver.north, driver.heading ];
	$( 'resume' ).textContent = 'Bringing it over…';
	try { await drive( { at: [ east, north ], heading } ); } finally { nameResume(); }

}
// (Those a level or the pass unlocks, once it's known who's driving: you.js.)
function refreshRides() {

	const picked = $( 'ride' ).value;
	vehicles = everyRide.filter( v => ! rideLocked( v ) );
	fill( $( 'ride' ), vehicles.map( v => [ v.id, v.name ] ) );
	if ( vehicles.some( v => v.id === picked ) ) $( 'ride' ).value = picked;
	if ( ! rideChosen && ! driver.active ) pickRide();
	touchUi.showRides( vehicles );

}
// A touch screen's own things: the tray, the rides as pictures, and no zooming by accident.
const touchUi = createTouchUi( { hud, vehicles, toast: game.toast, locked: () => everyRide.filter( v => rideLocked( v ) ), onRide: () => game.pause() } );
game.touchUi = touchUi;
$( 'city' ).addEventListener( 'change', () => openCity( $( 'city' ).value ) );
$( 'go' ).addEventListener( 'click', () => drive() );
$( 'resume' ).addEventListener( 'click', () => swapping() ? swapRide() : resume() );

function fill( select, options ) {

	select.replaceChildren( ...options.map( ( [ value, label ] ) => Object.assign( document.createElement( 'option' ), { value, textContent: label } ) ) );

}

function showMenu( paused = false ) {

	$( 'menu' ).hidden = false;
	$( 'menu' ).classList.toggle( 'paused', paused && !! state.entry );
	$( 'menu' ).scrollTop = 0;
	touchUi.showRide();
	$( 'resume' ).hidden = ! paused || ! state.entry;
	nameResume();
	$( 'go' ).textContent = paused ? 'Start again' : 'Drive';

}

// The weather (weather.js): the main game's skies, rain, snow and fog, picked from the chip top left
// (or N), and a road that holds the tyres less when it's wet or white.
const fogBase = { near: scene.fog.near, far: scene.fog.far, colour: SKY.clone() };
const weather = startWeather( {
	scene, camera, lights, sky, driver, fog: fogBase, small: touch,
	where: () => city?.data?.origin ?? [ 49.28, - 123.12 ],
	onNone() {

		hud.flash?.( 'Live weather comes with the Supporter Pass' );
		weather.pick( 'clear' );
		showWeather();

	},
} );
// The animals (wildlife.js): started once a drive has, so a place opens no slower for them. ?wild=0: none.
let wildlife = null;
function animals( dt, here, tide ) {

	if ( ! city?.data?.ground || ( ! wildlife && ! here ) || params.get( 'wild' ) === '0' ) return;
	if ( ! wildlife ) {

		const [ lat, lon ] = city.data.origin;
		wildlife = startWildlife( { place: { lat, lon, raised: city.data.raised, dry: city.data.dry, farms: ! city.data.wonder }, land: landOf( city, () => outskirts ), small: touch, ready: mesh => arrivals.ready( mesh, breath ).catch( () => {} ), onSpot( name, found, of ) {

			const said = `Spotted: ${ name } · ${ found } of ${ of }`;
			if ( driver.active ) driver.payTricks( [ { name: said, points: 150 } ], { boost: false } );
			else hud.flash?.( said );

		} } );
		scene.add( wildlife.group );
		wildCredits().then( text => { if ( text ) showCredit( city.credit + text ); } );

	}

	wildlife.update( dt, { camera, here, driver, tide, afloat: float.on && ! driver.aircraft?.on, night: daytime.state.night, height: renderer.domElement.height, under: submarine.waters } );

}

// The time of day (daytime.js): the clock runs while driving, or stays at the time picked from the chip
// beside the weather's (or L); ?time=22.5 holds an hour. After dark the city's lights come on.
const daytime = startDaytime( { lights, sky, toward: facadeSun, base: weather.base, fog: fogBase.colour, air: AIR } );
if ( Number.isFinite( parseFloat( params.get( 'time' ) ) ) ) daytime.hold( parseFloat( params.get( 'time' ) ) );
const reflections = startReflections( sky.dome.material.uniforms );
// (New Year's Eve: fireworks over whichever city it is.)
const fireworks = createFireworks( scene );
// (Exhaust and breath on a cold day.)
const chill = createChill( scene );
// What the ride throws up off open ground (ground-spray.js), and which of it it's on just now (gravel.js's familyOf).
const groundSpray = createGroundSpray( scene );
const steamSet = Number.isFinite( parseFloat( params.get( 'steam' ) ) ) ? parseFloat( params.get( 'steam' ) ) : null;
const moving = movingLights();
// And their beams in the rain (beams.js).
const beams = lightBeams();
scene.add( moving.points, beams.mesh );
function showTime() {

	$( 'time' ).replaceChildren( Object.assign( document.createElement( 'span' ), { textContent: 'Time' } ), daytime.name );

}

// Changed by a key or a pad's button, which is easily pressed by mistake: said where the driver's looking.
function sayChip( id ) {

	const [ what, now ] = $( id ).childNodes;
	hud.flash?.( `${ what.textContent }: ${ now.textContent }` );

}

function nextTime() {

	daytime.next();
	showTime();

}

// How the city's drawn (styles.js): the Look chip, or J.
function nextLook( step = true ) {

	if ( step ) styles.next();
	$( 'look' ).replaceChildren( Object.assign( document.createElement( 'span' ), { textContent: 'Look' } ), styles.name );

}

nextLook( false );
$( 'look' ).addEventListener( 'click', e => {

	nextLook();
	e.currentTarget.blur();

} );
window.addEventListener( 'keydown', e => {

	if ( e.code === 'KeyK' && ! e.repeat && game.here() && ! e.metaKey && ! e.ctrlKey ) nextLook();

} );

showTime();
$( 'time' ).addEventListener( 'click', e => {

	nextTime();
	if ( ! e.detail ) sayChip( 'time' );
	e.currentTarget.blur();

} );
window.addEventListener( 'keydown', e => {

	if ( e.code === 'KeyL' && ! e.repeat && game.here() && ! e.metaKey && ! e.ctrlKey ) nextTime(), sayChip( 'time' );

} );

// Each square's tunnels.
const undergrounds = () => [ ...( city?.under ? [ { under: city.under } ] : [] ), ...( outskirts?.ready ?? [] ).map( ( { under, dx, dy } ) => ( { under, dx, dy } ) ) ];

function light( dt ) {

	daytime.update( dt, !! game.here() );
	const mirrored = reflections.update( dt, daytime.state.hour, weather.flashing );
	if ( mirrored.again ) scene.environment = sky.refresh();
	scene.environmentIntensity *= mirrored.share;
	hazeSun( facadeSun, daytime.state.warmth );
	sunOffset.copy( facadeSun ).multiplyScalar( 140 );
	if ( ! nearShadows ) lights.sun.position.copy( lights.sun.target.position ).add( sunOffset );
	// (Lamps come on under a black sky too: a storm's afternoon is half a dusk.)
	// (And in a tunnel.)
	const night = Math.max( daytime.state.night, weather.state.kind === 'storm' ? 0.35 * weather.state.shown : 0, 0.55 * below.state.dark );
	const roofed = weather.sheltered;
	// (Steam off the roofs: by the season and the place, or under snow; ?steam=0 none, ?steam=1 whatever the month.)
	STEAM.amount.value = steamSet ?? Math.max( coldness( city?.data?.origin?.[ 0 ] ?? 0 ), weather.state.kind === 'snow' ? weather.state.shown : 0 );
	STEAM.night.value = night;
	wetSeen = roofed ? Math.max( 0, wetSeen - dt * 1.5 ) : wetSeen < weather.wet ? Math.min( weather.wet, wetSeen + dt * 1.5 ) : weather.wet;
	// (The finishing pass turns this on again, each frame it's run.)
	groundMirrored.value = 0;
	setNight( { night, wet: wetSeen, renderer, reach: scene.fog.far, glowing: [ ...city?.lights?.glowing ?? [], moving.points ] } );
	for ( const material of city?.glowing ?? [] ) material.emissiveIntensity = night * 1.6;
	outskirts?.glow( night * 1.6 );
	moving.begin( camera );
	const inAir = beams.begin( camera, roofed ? 0 : weather.thick, night, dt );
	if ( night > 0.01 ) {

		city?.lights?.update( camera, dt );
		const lit = Math.min( 1, night * 1.6 );
		if ( driver.active ) {

			moving.beams( driver, lit );
			if ( ! float.on && ! driver.aircraft?.on ) moving.car( driver.east, driver.north, driver.y, driver.heading * Math.PI / 180, driver.front ?? 1.5, driver.rear ?? 1.5, driver.width ?? 1.6, driver.pedal < 0, ( driver.length ?? 4 ) < 3 ? 0.55 : 0.7, Math.min( 1, ( driver.height ?? 1.6 ) * 0.36 ) );
			if ( inAir && ! float.on && ! driver.aircraft?.on ) beams.car( driver.east, driver.north, driver.y, driver.heading * Math.PI / 180, driver.pitch ?? 0, driver.front ?? 1.5, driver.width ?? 1.6, Math.min( 1, ( driver.height ?? 1.6 ) * 0.36 ), 1, true );

		} else moving.beams( driver, 0 );
		for ( const other of city?.traffic?.cars ?? [] ) {

			if ( ! other.on || other.knocked || ! Number.isFinite( other.e + other.n + other.y + other.heading ) ) continue;
			moving.car( other.e, other.n, other.y, other.heading, other.length / 2, other.length / 2, other.width ?? 1.9, other.brake ?? other.speed < 0.5, 1 );
			if ( inAir ) beams.car( other.e, other.n, other.y, other.heading, other.pitch ?? 0, other.length / 2, other.width ?? 1.9 );

		}

	}

	if ( inAir ) beams.lamps( city?.lights );
	beams.end();
	chase.light( moving, night );
	moving.end();
	below.light( { lights, scene, base: weather.base, night: daytime.state.night, glare: undergrounds().flatMap( u => u.under?.glare ?? [] ), ride: driver.active ? driver : null } );
	hallsLight( { lights, scene, night: daytime.state.night } );
	insides.light( { lights, scene, night } );

}

// What the tyres find: the weather's road, and off the streets the ground itself (sand, grass,
// fields, a forest floor, marsh, snow: each holds less than asphalt and lets the tail go more).
// Plain town land keeps the road's grip (the map doesn't say a yard from a paved square), but like
// all ground off the road it's bumpy (gravel.js).
const GROUNDS = {
	sand: { grip: 0.55, oversteer: 0.7 }, bare: { grip: 0.65, oversteer: 0.6 }, green: { grip: 0.78, oversteer: 0.4 }, meadow: { grip: 0.75, oversteer: 0.45 },
	scrub: { grip: 0.72, oversteer: 0.5 }, crop: { grip: 0.68, oversteer: 0.55 }, forest: { grip: 0.72, oversteer: 0.5 }, marsh: { grip: 0.5, oversteer: 0.7 },
	snow: { grip: 0.42, oversteer: 0.9 }, frost: { grip: 0.45, oversteer: 0.85 }, tundra: { grip: 0.72, oversteer: 0.5 }, rock: { grip: 0.85, oversteer: 0.3 },
};
let underTyres = null;
// Gravel holds less than asphalt and lets the tail step out, and it's rocky to drive (gravel.js).
const GRAVEL = { grip: 0.82, oversteer: 0.45, kind: 'gravel', rough: 1, grit: 1 };
const gravelStep = gravelRide();
function feelGround() {

	underTyres = null;
	if ( ! city?.data?.ground || ! driver.active || ! driver.grounded || below.state.zone || insides.state.inside ) return;
	// (Past the first square of a built place: the square the car is on, in its own metres.)
	const out = outskirts?.under( driver.east, driver.north );
	const ground = out?.tile.ground ?? city.data.ground, east = out?.east ?? driver.east, at = out?.north ?? driver.north;
	if ( driver.airfield.at( driver.east, driver.north )?.paved ) return;
	const roads = out?.tile.roads ?? city.data.roads, lanes = out ? out.tile.lanes : city.data.lanes;
	// (Not on a bridge or a roof over a gravel road.)
	if ( onGravel( roads, lanes, east, at ) && driver.y - ( outskirts?.heightAt( driver.east, driver.north ) ?? city.heightAt( driver.east, driver.north ) ) < 1.5 ) { underTyres = GRAVEL; return; }
	if ( out ? outskirts.roadsNear( driver.east, driver.north, 2.5 ) : city.roadsNear?.( driver.east, driver.north, 2.5 ) ) return;
	const { columns, rows, spacing, west, north, kinds, kinds_names: names } = ground;
	const kind = names[ kinds[ Math.min( rows - 1, Math.max( 0, Math.round( ( north - at ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( east - west ) / spacing ) ) ) ] ];
	// (Not on a bridge, a pier or a roof.)
	const up = driver.y - ( outskirts?.heightAt( driver.east, driver.north ) ?? city.heightAt( driver.east, driver.north ) ) >= 1.5;
	underTyres = GROUNDS[ kind ] ? { ...GROUNDS[ kind ], kind, ...up ? {} : roughness( kind ) } : up ? null : roughness( kind );

}

driver.gripOf = () => {

	const wet = weather.surface();
	// (Wading, the tyres hardly bite.)
	if ( flooding.depth > 0.25 && ! float.on ) return { grip: 0.45, oversteer: 0.6 };
	if ( ! underTyres?.grip ) return wet;
	return wet ? { grip: wet.grip * underTyres.grip, oversteer: Math.max( wet.oversteer, underTyres.oversteer ) } : underTyres;

};
// The tracks they leave (tyre-ground.js), kept as long as it's the same city, and out of its haze.
driver.trackFade = touch ? 160 : 260;
driver.skidsOf = () => city;
// (No snow on the road under a roof.)
driver.tyreGround = () => tyreGround( { afloat: float.on, white: below.state.zone?.roofed ? 0 : weather.white, kind: underTyres?.kind, above: underTyres ? driver.y - ( outskirts?.heightAt( driver.east, driver.north ) ?? city.heightAt( driver.east, driver.north ) ) : 0 } );
function showWeather() {

	$( 'weather' ).replaceChildren( Object.assign( document.createElement( 'span' ), { textContent: 'Weather' } ), weather.name );

}

function nextWeather() {

	weather.next();
	showWeather();

}

$( 'weather' ).addEventListener( 'click', e => {

	nextWeather();
	if ( ! e.detail ) sayChip( 'weather' );
	e.currentTarget.blur();

} );
window.addEventListener( 'keydown', e => {

	if ( e.code === 'KeyN' && ! e.repeat && game.here() && ! e.metaKey && ! e.ctrlKey ) nextWeather(), sayChip( 'weather' );

} );
showWeather();

// A made-up flood (flood.js): the water raised a few metres from the chip beside the weather's (or Y), running up the
// real streets. ?flood=3 opens with it on. It says it's made up for as long as it's there.
const flooding = { depth: 0, deep: false, tide: 0, said: '', asked: Number( params.get( 'flood' ) ) || 0 };
{

	const tests = new WeakMap(), inBuilding = of => tests.get( of ) ?? tests.set( of, buildingTest( of ) ).get( of );
	flood = createFlood( { scene, small: touch,
		squares: () => city?.data?.ground ? [ { ground: city.data.ground, key: 'own' }, ...( outskirts?.ready ?? [] ).filter( tile => tile.ground ).map( ( { ground, dx, dy } ) => ( { ground, dx, dy, key: `${ dx },${ dy }` } ) ) ] : [],
		built( east, north ) {

			const out = outskirts?.under( east, north );
			return out ? inBuilding( out.tile.footprints )( out.east, out.north ) : inBuilding( city.footprints )( east, north );

		},
		ready: mesh => arrivals.ready( mesh, breath ) } );

}

// The farms round the ride (farms.js): their rows set out close by, each kind named as it's first come to.
let farms = null, farmLooked = 0;
const farmSaid = new Map();
{

	const tests = new WeakMap(), inBuilding = of => tests.get( of ) ?? tests.set( of, buildingTest( of ) ).get( of );
	farms = createFarms( { scene, small: touch, heightIn: farmHeight, ready: mesh => arrivals.ready( mesh, breath ),
		squares: () => city?.data?.ground?.farm || outskirts?.ready.some( tile => tile.ground?.farm ) ? [ { ground: city.data.ground, key: `own ${ city.data.origin }` }, ...( outskirts?.ready ?? [] ).filter( tile => tile.ground ).map( ( { ground, dx, dy } ) => ( { ground, dx, dy, key: `${ city.data.origin } ${ dx },${ dy }` } ) ) ] : [],
		// (Nothing's sown on a street or through a house.)
		clear( east, north, by ) {

			const out = outskirts?.under( east, north );
			if ( out ) return ! inBuilding( out.tile.footprints )( out.east, out.north ) && ! outskirts.roadsNear( east, north, by );
			return ! inBuilding( city.footprints )( east, north ) && ! city.roadsNear?.( east, north, by );

		} } );

}

function farming( dt, here ) {

	if ( ! city?.roadsNear ) return;
	const east = - camera.position.x, north = camera.position.z, floor = outskirts?.heightAt( east, north ) ?? city.heightAt( east, north );
	// (The car, where it's down on the ground: the crop's laid down under it.)
	const rolls = driver.active && ! float.on && Math.abs( driver.y - ( outskirts?.heightAt( driver.east, driver.north ) ?? city.heightAt( driver.east, driver.north ) ) ) < 1.5;
	farms.update( east, north, { high: camera.position.y - floor, way: [ ahead.x, ahead.z ], ride: rolls ? { east: driver.east, north: driver.north, heading: driver.heading } : null } );
	if ( ! here || ( farmLooked += dt ) < 0.5 ) return;
	farmLooked = 0;
	// (Beside the road as much as on it: a little to each side of the way ahead.)
	const h = here.heading * Math.PI / 180, front = [ Math.sin( h ), Math.cos( h ) ];
	const kind = [ [ 0, 0 ], [ 22, 18 ], [ - 22, 18 ] ].map( ( [ side, on ] ) => farms.at( here.east + front[ 0 ] * on + front[ 1 ] * side, here.north + front[ 1 ] * on - front[ 0 ] * side ) ).find( id => id > 1 );
	const now = performance.now();
	// (A plain field's no news; the rest once in a few minutes each, and not on each other's heels.)
	if ( ! kind || now - ( farmSaid.get( kind ) ?? - Infinity ) < 240000 || now - Math.max( 0, ...farmSaid.values() ) < 12000 ) return;
	farmSaid.set( kind, now );
	game.toast( FARMS[ kind ].name );

}

function showFlood() {

	$( 'flood' ).replaceChildren( Object.assign( document.createElement( 'span' ), { textContent: 'Flood' } ), flood.target ? `+${ flood.target } m` : 'Off' );
	$( 'flood' ).setAttribute( 'aria-pressed', String( flood.target > 0 ) );

}

function nextFlood() {

	if ( city?.data?.wonder ) return;
	flood.next();
	if ( flood.target ) stats.once( 'city', 'flood' );
	showFlood();

}

$( 'flood' ).addEventListener( 'click', e => {

	nextFlood();
	if ( ! e.detail ) sayChip( 'flood' );
	e.currentTarget.blur();

} );
window.addEventListener( 'keydown', e => {

	if ( e.code === 'KeyY' && ! e.repeat && game.here() && ! city?.data?.wonder && ! e.metaKey && ! e.ctrlKey ) nextFlood(), sayChip( 'flood' );

} );
showFlood();

function floods( dt, tide, here ) {

	if ( ! city?.data?.ground ) return;
	// (Not at a wonder: its country's seen for miles past where the water would stop.)
	$( 'flood' ).hidden = !! city.data.wonder;
	if ( city.data.wonder ) return;
	if ( flooding.asked && here ) { flood.raise( flooding.asked ); flooding.asked = 0; showFlood(); }
	const at = here ?? driver;
	flood.update( dt, { east: at.east, north: at.north, heightAt: city.heightAt, tide, hidden: !! below.state.eye || uncover.on } );
	const depth = flooding.depth = flood.on && ! below.state.zone ? flood.depthAt( at.east, at.north ) : 0;
	// (Mirrored in at the height it lies at round here.)
	floodLies( flood.on ? flood.surfaceAt( at.east, at.north ) ?? ( flood.inland ? null : flood.sea ) : null );
	// Wading takes the speed off a car on its wheels; the streets empty while the water's deep.
	if ( driver.active && driver.grounded && ! float.on && ! driver.aircraft?.on && driver.y - city.heightAt( driver.east, driver.north ) < depth + 0.5 ) driver.speed *= wading( depth, dt );
	flooding.deep = depth > ( flooding.deep ? 0.25 : 0.5 );
	if ( city.traffic ) city.traffic.drowned = flooding.deep;
	if ( city.walkers ) city.walkers.drowned = flooding.deep;
	// What's said of it, a line at a time and only as it changes.
	const card = $( 'flood-card' );
	card.hidden = ! flood.on || ! here;
	if ( card.hidden ) return;
	const over = flood.level.toFixed( 1 ), where = flood.inland ? 'the lowest ground' : 'the usual sea';
	const now = `${ flood.target ? flood.rising ? 'Rising' : 'Water' : 'Draining' }: ${ over } m over ${ where }`, by = depth > 0.05 ? `${ depth.toFixed( 1 ) } m deep here` : 'Dry here';
	if ( flooding.said === now + by ) return;
	flooding.said = now + by;
	card.querySelector( 'b' ).textContent = now;
	card.querySelector( 'span' ).textContent = by;

}

// What a crash leaves (damage.js): marks on the walls, and the car's own damage, shown top right.
const damage = startDamage();
scene.add( damage.group );
const wallProbe = new Raycaster();
const wallNormal = new Vector3(), wallFrom = new Vector3();
function showDamage() {

	const box = $( 'damage' ), left = 1 - damage.state.car;
	box.hidden = damage.state.car <= 0.01 || ! driver.active;
	box.querySelector( 'b' ).style.width = `${ Math.round( left * 100 ) }%`;
	box.classList.toggle( 'bad', left < 0.6 );
	box.classList.toggle( 'worst', left < 0.3 );

}

// The Repair button, there while the car's hurt or has lost anything (and not while a wreck's being patched up anyway).
const repairable = () => driver.active && damage.state.wrecked <= 0 && ( damage.state.car > 0.01 || crashes.worn.state.shown > 0 && ! crashes.worn.state.mending );
function offerRepair() {

	const button = $( 'repair' ), hidden = ! repairable();
	if ( button.hidden !== hidden ) button.hidden = hidden;
	button.classList.toggle( 'afloat', !! float.on );

}

function repair() {

	if ( ! repairable() ) return false;
	// (Its parts go back on as crashes.js sees it mended; told here too, for a dent that did it no harm.)
	damage.mend();
	crashes.mend();
	hud.flash?.( 'Good as new' );
	showDamage();
	offerRepair();
	return true;

}

$( 'repair' ).addEventListener( 'click', e => {

	repair();
	e.currentTarget.blur();

} );
window.addEventListener( 'keydown', e => {

	// (On the water P dives: submarine.js.)
	if ( e.code === 'KeyP' && ! e.repeat && ! float.on && game.here() && ! e.metaKey && ! e.ctrlKey && ! e.altKey ) repair();

} );

function hurtCar( by ) {

	if ( damage.hurt( by ) ) {

		// Wrecked: blown up (crashes.js), the multiplier gone, mended in a moment.
		crashes.wreck( thrownBack );
		thrownBack = null;
		driver.boost = null;
		driver.mult = 1;
		driver.showScore();
		hud.flash?.( 'Wrecked! Patching it up…', 'crash' );
		game.sfx?.play( 'wreck' );

	}

	showDamage();

}

// A jump come down (more than a hop), and a stunt's tricks landed with it (drive.js's landedAt).
let flying = 0, landed = - Infinity, flashed = false;
function hearJumps() {

	if ( driver.grounded && flying > 0.5 && ! float.on && ! driver.aircraft?.on ) game.sfx?.play( 'landing', Math.min( 1, 0.4 + flying / 3 ) );
	flying = driver.airTime;
	if ( driver.landedAt > landed ) game.sfx?.play( 'trick' );
	landed = driver.landedAt;

}

// Into a steel column of a raised railway (elevated.js), so fast (m/s).
function struckColumn( into ) {

	if ( into <= HARD ) return;
	game.sfx?.play( 'wall', Math.min( 1, 0.35 + into / 25 ) );
	hurtCar( ( into - HARD ) / 85 );

}

let thrownBack = null;
const PLAIN_WALLS = new Set( [ 'tunnels', 'landmarks', 'bridgeworks', 'parkades', 'front steps' ] );
driver.onWall = ( into, wall ) => {

	if ( into < HARD || ! city ) return;
	// Where on the wall: looked for from the car's side of it, so the mark lies on the wall itself.
	wallNormal.set( - wall.east, 0, wall.north );
	const point = driver.contact( wall ).point;
	wallProbe.set( wallFrom.copy( point ).addScaledVector( wallNormal, 1.2 ), wallNormal.clone().negate() );
	wallProbe.far = 4;
	const hit = wallProbe.intersectObject( city.colliders, true )[ 0 ];
	// (A building's wall has windows to break; a tunnel's, a bridge's or a landmark's hasn't.)
	let glass = true;
	for ( let o = hit?.object; o; o = o.parent ) if ( PLAIN_WALLS.has( o.name ) ) glass = false;
	// (Broken into: workshop.js's opened a hole there.)
	if ( ! wall.brokeIn ) damage.wall( hit ? hit.point : point, wallNormal, into, glass );
	// (Into a building: the wall coming down. Else the thud, as hard as it was met, and its window.)
	if ( wall.brokeIn ) game.sfx?.play( 'building' );
	else {

		game.sfx?.play( 'wall', Math.min( 1, 0.35 + into / 25 ) );
		if ( glass && into >= GLASS ) game.sfx?.play( 'window' );

	}

	if ( glass && into >= GLASS ) scoreHit( 'Window smashed', 50 );
	if ( into >= SMASH ) {

		scoreHit( 'Wall smashed', Math.round( into * 4 / 10 ) * 10 );
		// Thrown back off it, if it's met square on and stopped (a glancing hit slides on).
		thrownBack = { east: wall.east, north: wall.north, speed: Math.min( 8, 2 + into * 0.3 ) };

	}

	crashes.hit( point, wallNormal, into, !! wall.brokeIn );
	hurtCar( ( into - HARD ) / 85 );
	// (In through it, it goes on, unless that wrecked it.)
	if ( wall.brokeIn ) thrownBack = null;

};

// A game controller (gamepad.js): after the above, whose onWall it adds its rumble to.
const gamepad = createGamepad( { driver, game, card: keysCard } );

// Smash enough and the police come after you (chase.js), if the menu's switch is on.
const chase = startChase( {
	parent: scene, camera, driver, hud, stars: $( 'wanted' ), small: touch, shadows, hurt: hurtCar,
	ground: ( e, n, from ) => groundAt( e, n, from )?.y ?? null, traffic: () => city?.traffic?.cars ?? [], afloat: () => float.on,
} );
// A hint at a time for somebody new (coach.js). (On the water it's a boat, and off the road is fine.)
const coach = createCoach( {
	driver, card: keysCard, walking: () => game.walking, police: () => chase.state.on,
	diving: () => submarine.on,
	onRoad: ( e, n ) => ! city || float.on || halls.ride > 0 || halls.glazed || !! ( driver.airfield.at( e, n )?.paved || ( outskirts?.under( e, n ) ? outskirts.roadsNear( e, n, 4 ) : city.roadsNear?.( e, n, 4 ) ?? true ) ),
} );
$( 'police' ).checked = chase.on;
$( 'police' ).addEventListener( 'change', e => { chase.on = e.currentTarget.checked; } );
// Other cars on the streets (traffic.js), if they're wanted.
$( 'traffic' ).checked = trafficOn();
$( 'traffic' ).addEventListener( 'change', e => switchTraffic( e.currentTarget.checked ) );

// Things knocked over (smash.js) pay as landed tricks do, a moment's worth together: a row of bins
// is one line, and a bin, a table and a parked car at once are a combo.
const hits = { kinds: new Map(), since: 0 };
function scoreHit( name, points ) {

	if ( hits.kinds.size === 0 ) hits.since = performance.now();
	chase.heat( points );
	stats.once( 'city', 'first_hit' );
	you.hit( name );
	workshop.hit( name );
	// (A window's and a wall's own sounds are played where they're met.)
	if ( name === 'Through a building' ) game.sfx?.play( 'building' );
	else if ( name !== 'Window smashed' && name !== 'Wall smashed' ) game.sfx?.play( 'bins', Math.min( 1, 0.55 + points / 300 ) );
	cheer( Math.min( 1.2, 0.4 + points / 200 ) );
	// (Cars and the heavier things hurt the car a little too.)
	if ( points >= 100 && name !== 'Wall smashed' ) hurtCar( ( points >= 200 ? 0.07 : 0.035 ) * ( driver.power?.hurt ?? 1 ) );
	const kind = hits.kinds.get( name ) ?? { count: 0, points: 0 };
	kind.count ++;
	kind.points += points;
	hits.kinds.set( name, kind );

}

function payHits() {

	if ( hits.kinds.size === 0 || performance.now() - hits.since < 280 ) return;
	const kinds = [ ...hits.kinds ].sort( ( a, b ) => b[ 1 ].points - a[ 1 ].points );
	hits.kinds.clear();
	const tricks = kinds.slice( 0, 3 ).map( ( [ name, { count, points } ] ) => ( { name: count > 1 ? `${ count } × ${ name }` : name, points } ) );
	const rest = kinds.slice( 3 );
	if ( rest.length ) tricks.push( { name: `+ ${ rest.reduce( ( sum, [ , kind ] ) => sum + kind.count, 0 ) } more`, points: rest.reduce( ( sum, [ , kind ] ) => sum + kind.points, 0 ) } );
	if ( driver.active ) driver.payTricks( tricks, { boost: false } );

}

// A place built on the spot (place.js): /city/?place=<lat>,<lon>&name=<what to call it>. A trial of
// building anywhere on demand: the map and the ground only, none of a listed city's side files.
// (&half=500: a smaller square, for quicker pictures of one street.)
// Half the side (m) of the square built after a kill: the usual one is 1,100 at least, and twice the memory or more.
const SMALL_HALF = 800;
// And the widest a phone's gets otherwise: a suburb's or a village's was 3,000, two or three times the memory,
// and what's past it loads as it's driven to anyway.
const PHONE_HALF = 1100;
// (An iPhone's gets SMALL_HALF from the start: its browser closed the page as the picture came up, far more
// than any other's: city_killed_at, 2026-12-29. A ready-made place comes as it was made.)
function placeSpec() {

	const query = new URLSearchParams( location.search );
	const at = query.get( 'place' )?.split( ',' ).map( Number );
	if ( ! at || at.length !== 2 || ! at.every( Number.isFinite ) || Math.abs( at[ 0 ] ) > 85 ) return null;
	// (A link or a reload from a spot picked off a map scrolled round the world: brought back, the address too.)
	const unwrapped = wrapLon( at[ 1 ] ) !== at[ 1 ];
	at[ 1 ] = wrapLon( at[ 1 ] );
	// (A famous sight in the country: from where it's best seen. Not on the way back to a spot left before.)
	const best = ! query.get( 'at' ) && bestStart( at );
	if ( best ) at.splice( 0, 2, ...best );
	// (A district asked for by name: on the street it's known for.)
	const view = ! query.get( 'at' ) && ! best && famousView( query.get( 'name' ), at );
	if ( view ) at.splice( 0, 2, ...view.at );
	const facing = view ? view.heading : query.has( 'facing' ) ? Number( query.get( 'facing' ) ) : null;
	// (The address says where it went, so that going on after a reload is the same place.)
	if ( best || view || unwrapped ) {

		const url = new URL( location.href );
		url.searchParams.set( 'place', at.map( v => v.toFixed( 5 ) ).join() );
		if ( view && facing !== null ) url.searchParams.set( 'facing', facing );
		try { history.replaceState( history.state, '', url ); } catch { /* too often for some browsers */ }

	}

	const name = ( query.get( 'name' ) ?? '' ).slice( 0, 40 ) || `${ at[ 0 ].toFixed( 3 ) }, ${ at[ 1 ].toFixed( 3 ) }`;
	// (A phone or tablet whose browser has closed the page builds a smaller square from then on, or it came
	// back to the very thing that didn't fit and was closed again.)
	const half = Number( query.get( 'half' ) ) >= 200 ? Math.min( 3000, Number( query.get( 'half' ) ) ) : touch && lastPage.kills ? SMALL_HALF : null;
	return { id: 'place', name, blurb: 'Its real streets and buildings, from the open map.', file: 'about:blank#place.json', look: Math.abs( at[ 0 ] ) < 38 ? 'southern-california' : 'pacific-northwest', place: { lat: at[ 0 ], lon: at[ 1 ], ...( facing !== null && Number.isFinite( facing ) ? { facing } : {} ), ...( half ? { half } : onWhat() === 'phone' ? { most: systemOf( { agent: navigator.userAgent, touches: navigator.maxTouchPoints } ) === 'iphone' ? SMALL_HALF : PHONE_HALF } : {} ) } };

}

// The elevation tiles' pictures, read through a canvas.
async function elevationPicture( url ) {

	const res = await fetch( url );
	if ( ! res.ok ) throw new Error( `elevation ${ res.status }` );
	const blob = await res.blob();
	const image = await createImageBitmap( blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } );
	const canvas = new OffscreenCanvas( image.width, image.height );
	const ctx = canvas.getContext( '2d', { willReadFrequently: true } );
	ctx.drawImage( image, 0, 0 );
	return { width: image.width, height: image.height, data: ctx.getImageData( 0, 0, image.width, image.height ).data, bytes: blob.size };

}

// hold: the cover stays up when it's done, with no word that it's ready (the arrival below lifts it once
// the car's there and drawn).
// A phone whose map took longer than this (ms) goes without the shops' real names.
const SLOW_MAP = 9000;
let settling = 0;
async function openCity( id, { hold = false } = {} ) {


	const spec = ( id === 'place' ? placeSpec() : null ) ?? CITIES.find( c => c.id === id ) ?? CITIES[ 0 ];
	// The keep-it-up game (city/index.html) covers the wait where it can; else the small note does.
	const load = window.cityLoad;
	$( 'loading' ).hidden = !! load?.start( spec.name );
	// Tell it how far along we are, and let the page breathe so its taps get through.
	// (Not while it's out of sight, where a browser makes each breath a second long.)
	const breathe = async () => { if ( ! document.hidden ) await new Promise( resolve => setTimeout( resolve, 0 ) ); };
	const reached = step => keepStage( { storage: tabStore, stage: step } );
	clearTimeout( settling );
	const stage = async ( value, label, step ) => { reached( step ); waiting.heard(); load?.progress( value, label ); await breathe(); };
	$( 'go' ).disabled = true;
	stats.add( 'city_asked', onWhat() );
	countTrial( 'opened' );
	waiting.start();
	view.opening = true;
	view.drawn = 0;
	try {

		await stage( 0.04, 'Fetching the map', 'map' );

		// Everything that's fetched, asked for at once and side by side with the map, not one after
		// another as each is come to below (each is kept, so asking here only starts it): the models,
		// and a listed city's own side files, null for one it hasn't got. A built place has none.
		// (A built place's map comes first, alone, with the worker that makes it: nothing starts without them, and the
		// 12 MB of the rest, asked for beside them, held them back for 3 s on a 30 Mbit line. The rest has the time
		// the streets and buildings are being shaped in.)
		const fetchRest = () => {

			// (Going straight in: the ride too, else it's only asked for once everything else is there.)
			const ride = hold && vehicles.find( v => v.id === $( 'ride' ).value )?.item?.file;
			if ( ride ) askAhead( `${ vehicles.find( v => v.id === $( 'ride' ).value ).load ? 'cars' : 'library' }/${ ride }`, { small: touch } );
			for ( const start of [ () => loadModels( { place: !! spec.place } ), loadProps, loadCrowd, ...( GROUND ? [ loadGround ] : [] ), ...( spec.place ? [] : [ loadLandmarks ] ) ] ) start().catch( () => {} );

		};
		if ( spec.place ) warmUp(); else fetchRest();
		const asking = performance.now();
		let shopsComing = null, restAsked = false;
		const askRest = ( { shops = true } = {} ) => {

			if ( restAsked ) return;
			restAsked = true;
			fetchRest();
			// (3 MB more: not on a phone's line this slow, and the shops' names are made up, as past the first square.)
			if ( shops && ! ( touch && performance.now() - asking >= SLOW_MAP ) ) shopsComing = placeShops( spec.place, { small: touch } );

		};
		const side = async name => {

			if ( spec.place ) return null;
			try {

				const res = await fetch( spec.file.replace( /\.json$/, `.${ name }.json` ), NEWEST );
				return res.ok ? await res.json() : null;

			} catch {

				return null;

			}

		};
		const sides = Object.fromEntries( [ 'infill', 'more', 'names', 'lanes', 'passages', 'features', 'wires', 'streams', 'under' ].map( name => [ name, side( name ) ] ) );
		// (loadShops and the rest answer for a missing file themselves.)
		const later = promise => ( promise.catch( () => {} ), promise );
		const asked = spec.place ? null : {
			extras: later( loadExtras( spec.file ) ), shops: later( loadShops( spec.file ) ), walks: later( loadWalks( spec.file ) ),
			crossings: later( loadCrossings( spec.file ) ), far: later( loadFar( spec.file ) ), trees: later( loadTrees( spec.file ) ),
		};

		// (What the background couldn't shape is shaped here.)
		const orHere = shapes => shapes?.catch( err => { console.warn( 'City Drive: shaping it on the page', err?.message ?? err ); if ( touch ) stopMaking(); return null; } ) ?? null;
		let data, from = 'listed', shapes = null;
		if ( spec.place ) {

			// (A famous one's ready ahead of time: one small file. ?ready=0 builds it here all the same.)
			// Its map, streets and buildings are made in the background (square-maker.js), so the page is free to
			// get everything else ready and the loading game never stops; or on the page, where that can't be.
			const place = { ...spec.place, name: spec.name }, progress = ( share, label ) => {

				waiting.heard();
				load?.progress( 0.04 + share * 0.08, label );
				// (The map's all here, and only being worked out now. A phone waits for that too: it hasn't the memory for both.)
				if ( ! touch && share >= MAP_HERE ) askRest();

			};
			// (A ready one is the usual size: not where a smaller square's asked for.)
			let made = params.get( 'ready' ) !== '0' && ! place.half ? await loadReady( place ) : null;
			if ( made ) shapes = shapeCity( { city: made.city, look: placeLook( place.lat, place.lon, made.city.raised, made.city.dry ) } );
			else {

				const make = () => { const making = makePlace( place, progress, city => placeLook( place.lat, place.lon, city.raised, city.dry ) ); shapes = making.shapes; return making.map; };
				made = await make().catch( err => {

					// (The map's servers or the line had a bad moment: all of it once more, before saying it won't open.)
					if ( err.noWorker || err.message === 'stopped' || ! navigator.onLine ) throw err;
					console.warn( 'City Drive: the map again', err.message );
					waiting.heard();
					return make();

				} ).catch( err => {

					if ( ! err.noWorker ) throw err;
					shapes = null;
					return buildPlace( { ...place, decodeElevation: elevationPicture, progress } );

				} );

			}

			askRest( { shops: ! made.counts.ready } );

			shapes = orHere( shapes );
			// (The walls' pictures can be coming meanwhile.)
			openCityKit( made.city );
			spec.blurb = `Its real streets and buildings, from the open map. Drive on past the edge and the next part loads.`;
			from = made.counts.ready ? 'ready' : 'built';
			data = made.city;
			// Its trees and greens by where in the world it is (looks.js).
			spec.lookMade = placeLook( spec.place.lat, spec.place.lon, made.city.raised, made.city.dry );
			console.info( 'City Drive: place', JSON.stringify( { took: made.took, ...made.counts } ) );

		} else {

			data = await loadCity( spec.file );
			openCityKit( data );

		}

		flood.reset();
		showFlood();
		outskirts?.dispose();
		outskirts = null;
		skyline?.dispose();
		farTowers?.dispose();
		skyline = farLand = farTowers = null;
		wideLand?.dispose();
		fromAbove?.dispose();
		wideLand = landFloor = fromAbove = null;
		aloft.set( 0, 0 );
		wonder?.drive?.dispose();
		wonder?.dispose();
		wonder = null;
		clearAir( false );
		// (Its country out to the horizon, asked for now, set round it below.)
		const country = data.wonder && params.get( 'far' ) !== '0' ? loadWonder( wonderOf( data.wonder ), { small: touch } ).catch( err => { console.warn( 'City Drive: no country round it', err ); return null; } ) : null;
		wildlife?.dispose();
		wildlife = null;
		if ( city ) {

			city.smash?.dispose();
			city.props?.dispose();
			city.kerb?.dispose();
			city.grass?.dispose();
			city.lights?.dispose();
			chase.reset();
			scene.remove( city.group );
			driver.clearTracks();
			city.group.traverse( o => o.geometry?.dispose() );

		}

		if ( state.entry ) {

			if ( driver.active ) driver.stop();
			game.leaveFoot();
			models.remove( state.entry );
			state.entry = null;

		}

		// ?trees=0 leaves the parks' trees out (a slow computer, and the tests).
		const trees = new URLSearchParams( location.search ).get( 'trees' ) !== '0';
		await stage( 0.12, 'Reading the streets', 'streets' );
		// What its streets have of their own: canopies, lamp posts, trolley wires, brick (street-character.js).
		const characterComing = loadCharacter( data.region );
		setLaid( characterOf( data ) );
		const hero = await loadHero( data, shadows );
		// Car parks, parkades and piers (OpenStreetMap's), where the city has them.
		// (A place built on the spot has only some of these: empty lists for the rest, so what reads them finds nothing.)
		const extras = spec.place ? Object.fromEntries( [ 'lots', 'parkades', 'rooftops', 'piers', 'pier_lines', 'industrial', 'cranes', 'silos', 'rails', 'boxes', 'sites', 'helipads', 'airgates', 'pitches', 'gardens', 'playgrounds', 'entrances' ].map( key => [ key, /^(rails|entrances|pier_lines|pitches|playgrounds|industrial|cranes)$/.test( key ) ? data[ key ] ?? [] : key === 'piers' ? data.pier_decks ?? [] : [] ] ).concat( [ [ 'banks', data.banks ?? [] ] ] ) ) : await asked.extras;
		// The houses made up along residential streets that OpenStreetMap has no buildings on
		// (scripts/make-infill.py): more of the city's buildings, drawn as the mapped ones are.
		for ( const record of await sides.infill ?? [] ) data.buildings.push( record );
		// The buildings OpenStreetMap hasn't got and other open maps have (Overture Maps: Microsoft's
		// footprints, the city's own; scripts/make-more-buildings.py).
		{

			const more = await sides.more;
			if ( more ) {

				for ( const record of more ) data.buildings.push( record );
				data.moreCredit = ` · More buildings: Overture Maps Foundation (${ spec.moreSources ?? 'Microsoft' }), ODbL`;

			}

		}

		// What the map says of each street's surface, lanes and turn lanes (scripts/make-lanes.py).
		// (Without them, streets as they were: asphalt, lines by their width.)
		data.lanes = await sides.lanes ?? data.lanes;
		// The streets' names, for the signs at the corners (scripts/make-street-names.py; a built place's come with it).
		data.names = await sides.names ?? data.names;
		// The streets that run through buildings and under roofs (scripts/make-passages.py): laid as
		// streets, with the walls they cross left open (build.js) and the way inside lined (passages.js).
		// What's under the city (scripts/make-under.mjs): its tunnels in place of the streets laid across
		// where they run, the ramps let into the streets, and the tracks and stations.
		let passages = await sides.passages;
		const below = params.get( 'under' ) === '0' ? null : await sides.under;
		if ( below ) {

			passages = passages?.filter( ( _, i ) => ! below.instead.includes( i ) );
			data.roads.push( ...below.roads );
			data.lanes = Object.assign( data.lanes ?? {}, below.lanes );
			data.under = letUnder( below, data.roads, extras?.rails ?? [], data.lanes, data.names );
			data.starts = [ ...data.starts, ...below.starts ?? [] ];

		}

		if ( passages ) {

			data.passages = passages;
			data.roads.push( ...passages.map( ( [ flat, width ] ) => [ flat, width, 'minor' ] ) );

		}

		// What else the map has (scripts/make-features.py): squares, fountains, pools, gas stations,
		// golf greens, poles, fences, steps, public art, and courtyards among big buildings.
		// (A place built on the spot has its pools and campgrounds only.)
		const features = await sides.features ?? ( data.pools || data.camps ? { pools: data.pools ?? [], camps: data.camps } : null );
		// (A raised station's shell stands open: its platforms are elevated.js's.)
		if ( data.el ) { const shell = shellOf( data.el.halls ); data.buildings = data.buildings.filter( ( [ ring ] ) => ! shell( ring ) ); }
		// (So does a bus stop's shelter in a ready-made city, whose file has it with walls: `shelters`, scripts/patch-shelters.mjs.)
		if ( data.shelters ) { const theirs = new Set( data.shelters.map( ring => ring.slice( 0, 4 ).join() ) ); data.buildings = data.buildings.filter( ( [ ring ] ) => ! theirs.has( ring.slice( 0, 4 ).join() ) ); }
		// A gas station's canopy the map has as a building is drawn as a canopy (features.js), not as
		// walls: any building wholly under one is left out.
		const canopies = ( features?.fuel ?? [] ).filter( f => f[ 5 ] === 1 );
		if ( canopies.length ) data.buildings = data.buildings.filter( ( [ ring ] ) => ! canopies.some( ( [ e, n, h100, halfL, halfS ] ) => {

			const sn = Math.sin( h100 / 100 ), cs = Math.cos( h100 / 100 );
			if ( Math.abs( ring[ 0 ] - e ) > ( halfL + halfS + 5 ) * 10 ) return false;
			for ( let i = 0; i + 1 < ring.length; i += 2 ) {

				const de = ( ring[ i ] - e ) / 10, dn = ( ring[ i + 1 ] - n ) / 10;
				if ( Math.abs( de * sn + dn * cs ) > halfL + 2.5 || Math.abs( de * cs - dn * sn ) > halfS + 2.5 ) return false;

			}

			return true;

		} ) );
		// Famous buildings modelled since the city's file was made (icon-places.js), in place of its plain ones.
		const icons = spec.place ? null : iconsIn( data );
		if ( icons?.landmarks.length ) data.landmarks = [ ...data.landmarks ?? [], ...icons.landmarks ];
		if ( icons?.landmarks.length && extras?.silos ) extras.silos = extras.silos.filter( ( [ x, y ] ) => ! icons.within( x / 10, y / 10 ) );
		// (Its own ground level, under one that lies on it with a pool and a square: `evened`.)
		for ( const icon of icons?.landmarks ?? [] ) if ( icon.evened && data.ground?.heights ) evenGround( { e: icon.at[ 0 ], n: icon.at[ 1 ], heading: icon.heading, flat: icon.evened, level: icon.level }, data.ground, i => data.ground.kinds?.[ i ] === 1, 0 );
		if ( spec.quays && data.ground ) data.ground.quays = true;
		// (And its own paved ground, where the map has it as a park.)
		if ( icons?.landmarks.length && data.ground ) paveYards( icons.landmarks, data.ground, ( data.ground.kinds_names ?? [ 'land', 'sea', 'green' ] ).indexOf( 'green' ) );
		// The overhead wires the map has (scripts/make-wires.py).
		const wires = await sides.wires;

		// The running water the map has as lines (scripts/make-streams.py).
		// A place built on the spot has its creeks, ditches and drains from its own map (ditches-plan.js).
		const streams = ( await sides.streams )?.streams ?? data.creeks ?? null;
		// What overrides what: a road, then a building, then what the map says a piece of ground is (a
		// pitch, a green, a pool, a courtyard). Nothing loose (a park's tree, a table, a flower bed, a
		// bin) is put on any of those; `claimed` is the last of them, for whatever scatters things.
		const onFeature = featureTest( features );

		await stage( 0.3, 'Raising the buildings', 'buildings' );
		if ( GROUND ) await loadGround();
		if ( ! spec.place ) rightWalls( data );
		const exclude = hero || icons?.replaced.size ? new Set( [ ...hero ? replacedBy( data.buildings ) : [], ...icons?.replaced ?? [] ] ) : undefined;
		// (A listed city's a lot to hold twice over: not on a phone.)
		if ( ! spec.place && ! touch ) shapes = orHere( shapeCity( { city: data, look: lookOf( spec ), exclude, extras } ) );
		const shaped = await shapes;
		// (A phone hasn't the memory to keep the worker's: the next square starts another.)
		if ( touch ) stopMaking();
		const built = shaped ? raiseSquare( data, shaped, { look: lookOf( spec ), sea: true } ) : buildCity( data, { exclude, extras, look: lookOf( spec ) } );
		const onStream = streamTest( [ ...streams ?? [], ...data.ditches ?? [] ] );
		// (Nor over a ramp down to a tunnel.)
		const onCut = openingTest( built.under.openings );
		let onTrade = null;
		const onField = airfieldTest( data.airport ), onPower = powerTest( data.power ), onYard = groundsTest( data.grounds ), onTank = settlerTest( data.settlers ), onWell = wellTest( data.wells ), onQuarry = quarryTest( data.quarries ), onPen = zooTest( data.zoo ), onRace = racingTest( data.racing ), onStand = standsTest( data.stands ), onHillway = groundsTest( data.inclines ), onPlatform = groundsTest( data.platforms ), underShed = groundsTest( data.sheds ), onApron = groundsTest( data.services ), onHeap = groundsTest( data.bulk ), onPlot = groundsTest( data.plots ), underRoof = groundsTest( data.roofs ), onCourse = data.golf ? lotTest( courseRings( data.golf ) ) : null, onMown = data.golf ? lotTest( mownRings( data.golf ) ) : null, taken = ( e, n ) => !! onMown?.( e, n ) || !! onField?.clear( e, n ) || !! onPower?.( e, n ) || !! onYard?.( e, n ) || !! onTank?.( e, n ) || !! onWell?.( e, n ) || !! onQuarry?.( e, n ) || !! onPen?.( e, n ) || !! onRace?.( e, n ) || !! onStand?.( e, n ) || !! onHillway?.( e, n ) || onPlatform?.( e, n ) || underShed?.( e, n ) || onApron?.( e, n ) || onHeap?.( e, n ) || onPlot?.( e, n ) || underRoof?.( e, n ) || onCut( e, n, 0.8 ) || !! built.sports?.on( e, n ) || onFeature( e, n ) || onStream( e, n ) || !! onTrade?.( e, n ),
			// (Trees do grow between a golf course's holes.)
			claimed = ( e, n ) => onCourse?.( e, n ) || taken( e, n );
		if ( hero ) built.colliders.add( hero.scene );
		if ( hero ) weatherHero( hero.scene, built.heightAt );
		// What's knocked flying when it's driven into, and scores (smash.js): the files below hand
		// it their bins, tables, signs and parked cars as they place them.
		const flung = new Group();
		flung.name = 'flung';
		built.smash = startSmash( flung, built.heightAt, scoreHit );
		// Shopfronts with their real names, from OpenStreetMap (not part of what you crash into).
		await stage( 0.5, 'Opening the shops', 'shops' );
		const shopList = await ( asked?.shops ?? data.shops ?? within( shopsComing, 2500 ) );
		await characterComing;
		// (Car dealers, garages, drive-throughs: whole buildings of their own, and no other shop's front goes on those.)
		const trades = tradesOf( spec.place ? shopList?.trades : data.trades, built, data, { shops: shopList, small: touch, big: ! spec.place, taken } );
		onTrade = trades && groundsTest( forecourts( trades ) );
		// (The signs by the road at shopping plazas, with the names of the shops round the car park.)
		const plazaSigns = plazaSignsOf( spec.place ? ( data.lots ?? [] ).map( lot => lot[ 1 ] ) : extras?.lots ?? [], shopList, built, data, { trades, small: touch, taken } );
		if ( plazaSigns.length ) onTrade = groundsTest( { rings: [ ...trades ? forecourts( trades ).rings : [], ...plazaGrounds( plazaSigns ).rings ] } );
		// (And where the ways in to offices and flats go, entries.js: between the real shops, and in place of the made-up ones; ?entries=0 for none.)
		let entries = [];
		const porches = porchesOf( trades ).map( ( { at, wide } ) => ( { at, width: wide } ) ), ways = params.get( 'entries' ) === '0' ? null : shops => {

			try {

				const going = placeEntries( data, built.footprints, built.heightAt, { shops: [ ...shops, ...porches ], skip: taken, small: touch } );
				let step;
				while ( ! ( step = going.next() ).done );
				entries = step.value;

			} catch ( err ) { console.warn( 'City Drive: no ways in', err ); }
			return waysOf( entries );

		};
		built.shops = buildShops( shopList, trades ? Object.assign( built.footprints.filter( f => ! f.trade ), { decks: built.footprints.decks } ) : built.footprints, built.heightAt, { place: spec.place ? data : null, city: data, small: touch, porches: porchesOf( trades ), ways } );
		built.group.add( built.shops.group );
		// Sidewalks a curb above the road, cut round the junctions, in place of the flat strips (not
		// where the Gastown block has its own).
		await stage( 0.56, 'Laying the sidewalks', 'sidewalks' );
		const walkData = built.onWalk ?? await ( asked?.walks ?? null );
		if ( walkData && ! built.onWalk ) {

			const box = hero ? new Box3().setFromObject( hero.scene ).expandByScalar( 2 ) : null;
			const { walks, curbs, gutters } = buildWalks( walkData, built.heightAt, { skip: box ? ( e, n ) => - e > box.min.x && - e < box.max.x && n > box.min.z && n < box.max.z : undefined } );
			const flat = built.colliders.getObjectByName( 'sidewalks' );
			if ( flat ) {

				built.colliders.remove( flat );
				// (One mesh, or a group of squares where it was made in the background.)
				flat.traverse( o => o.geometry?.dispose() );

			}

			built.colliders.add( walks );
			built.group.add( gutters );
			built.group.add( curbs );

		}

		const roadsNear = roadGrid( data );
		// (Kept for checking from outside that nothing's been put on a street. A car park's as good as one to drive on.)
		const onLot = lotTest( data.lots );
		built.roadsNear = onLot ? ( e, n, by ) => roadsNear( e, n, by ) || onLot( e, n ) : roadsNear;
		let skip, block, laid, stations = null;
		{

			const box = hero ? new Box3().setFromObject( hero.scene ).expandByScalar( 2 ) : null;
			block = box ? ( e, n ) => - e > box.min.x && - e < box.max.x && n > box.min.z && n < box.max.z : undefined;
			// (Nothing stands over a ramp down to a tunnel either.)
			skip = built.under.openings.length ? ( e, n ) => !! block?.( e, n ) || onCut( e, n, 1 ) : block;
			// (Nor on the ground that's a landmark's own.)
			// (The tracks run on through a port's.)
			laid = skip;
			const lions = lionYards( data.bridges );
			if ( lions.length ) { const other = skip; skip = ( e, n ) => !! other?.( e, n ) || inYard( lions, e, n ); }
			if ( data.landmarks?.some( l => l.yard || l.bare || l.works ) ) { const other = skip; skip = ( e, n ) => !! other?.( e, n ) || inYard( data.landmarks, e, n ); laid = ( e, n ) => !! other?.( e, n ) || inYard( data.landmarks, e, n, false, true ); }
			if ( onField ) { const other = skip, under = laid; skip = ( e, n ) => !! other?.( e, n ) || onField.on( e, n, 6 ); laid = ( e, n ) => !! under?.( e, n ) || onField.on( e, n, 6 ); }
			// (The ways up to the roofs cars park on come first: no cars where there's none.)
			console.info( 'City Drive: roof car parks', JSON.stringify( roofWays( built.footprints, built.heightAt, { built: buildingTest( built.footprints ), roadsNear, skip } ) ) );
			const skip_ = skip;
			// (What the car parks have standing in some of their stalls: lot-things.js; ?lotthings=0 for none. No car there, then.)
			let lotThings = null;
			if ( data.bays?.length && params.get( 'lotthings' ) !== '0' ) try {

				const soft = lotTest( data.lots?.filter( lot => lot[ 0 ] > 1 ) ), sold = ( trades?.cars ?? [] ).map( q => [ q[ 0 ], q[ 1 ] ] );
				lotThings = planLotThings( data.bays, {
					built: buildingTest( built.footprints ), soft: ( e, n ) => !! soft?.( e, n ), wide: hasDrives( data.origin ), markets: marketsOf( trades ), most: touch ? 1200 : 6000,
					taken: ( e, n ) => !! onTrade?.( e, n ) || !! skip_?.( e, n ) || !! underRoof?.( e, n ) || sold.some( q => Math.hypot( q[ 0 ] - e, q[ 1 ] - n ) < 3 ) || plazaSigns.some( ( { at: [ x, y ] } ) => Math.hypot( x - e, y - n ) < 4 ),
				} );

			} catch ( error ) { console.warn( 'City Drive: nothing in the car parks', error ); }
			built.lotPlan = lotThings;
			built.extras = buildExtras( extras, built.heightAt, built.footprints, { skip: plazaSigns.length ? ( e, n ) => !! skip_?.( e, n ) || plazaSigns.some( ( { at: [ x, y ] } ) => Math.hypot( x - e, y - n ) < 4 ) : skip, bays: data.bays, sale: trades?.cars, out: lotThings ? ( e, n ) => !! onTrade?.( e, n ) || lotThings.on( e, n ) : onTrade, few: touch, shade: underRoof ? { on: underRoof, posts: data.roofs.list.flatMap( roof => roof.posts ) } : null } );
			// (Nor in a car park, from here on: no garden, table or bin among the stalls.)
			if ( onLot ) { const other = skip; skip = ( e, n ) => !! other?.( e, n ) || onLot( e, n ); }
			built.colliders.add( built.extras.colliders );
			built.group.add( built.extras.group );
			await breathe();
			// The port's containers, cranes and silos, the railway, and the houses' front yards.
			// (Tracks run on through works and ports, which are the last of the paved grounds.)
			const onSquare = squareTest( data.hard ), offTracks = data.tracked ? squareTest( data.hard.slice( 0, - data.tracked ) ) : onSquare;
			built.district = buildDistrict( extras, built.heightAt, built.footprints, { crooked: data.crooked, fences: data.yardFences, outdoors: hasDrives( data.origin ), skip: ( e, n ) => !! skip?.( e, n ) || onSquare( e, n ), laid: ( e, n ) => !! laid?.( e, n ) || offTracks( e, n ), roadsNear, nearestRoad: roadIndex( data ), nearestStreet: roadIndex( { roads: data.roads.filter( road => road[ 1 ] > 5.5 ) } ), shop: built.shops?.before, ground: data.ground, modelled: !! data.docks, timber: data.origin[ 1 ] < - 30 && data.origin[ 1 ] > - 170, onWalk: built.onWalk } );
			built.district.yardTrees?.push( ...lotThings?.trees ?? [] );
			built.colliders.add( built.district.colliders );
			built.group.add( built.district.group );
			await breathe();
			// Boats, ships, the piers' handrails and the port's fences.
			built.rooftops = buildRooftops( built.footprints );
			built.sports = buildSports( extras.pitches, built.heightAt, { built: buildingTest( built.footprints ), roadsNear, graded: !! spec.place, stands: data.stands } );
			built.group.add( built.sports.group );
			// (Storage tanks, silos, water towers, masts, lighthouses: where the map has them.)
			built.works = data.works ? buildWorks( data.works, built.heightAt ) : null;
			if ( built.works ) built.group.add( built.works.group );
			built.stands = data.stands ? buildStands( data.stands, built.heightAt ) : null;
			if ( built.stands ) built.group.add( built.stands.group );
			built.platforms = data.platforms ? buildPlatforms( data.platforms ) : null;
			if ( built.platforms ) built.group.add( built.platforms.group );
			built.aloft = data.el ? planElevated( data.el, built.heightAt, streetGrid( data ) ) : null;
			built.sheds = data.sheds ? buildSheds( data.sheds, { rails: built.aloft, roadsNear } ) : null;
			if ( built.sheds ) built.group.add( built.sheds.group );
			// (Roofs on posts; the gas stations' are drawn with their pumps: features.js.)
			stations = spec.place ? planStations( shopList?.fuel ?? [], data.roofs?.list ?? [], { lots: lotsOf( data.roofs ), half: data.size[ 0 ] / 2 - 20 } ) : null;
			if ( data.shelters ) { const { rings = [], list = [], ...rest } = data.roofs ?? {}, more = shelterRoofs( data.shelters, built.heightAt ); data.roofs = { ...rest, rings: [ ...rings, ...more.map( one => one.ring ) ], list: [ ...list, ...more ] }; delete data.shelters; }
			built.openRoofs = data.roofs ? buildOpenRoofs( data.roofs, { but: stations?.taken } ) : null;
			if ( built.openRoofs ) built.group.add( built.openRoofs.group );
			built.gates = data.gates ? buildGates( data.gates, built.heightAt ) : null;
			if ( built.gates ) built.group.add( built.gates.group );
			built.exitSigns = data.exits ? buildExitSigns( data.exits, built.heightAt, { origin: data.origin, hand: drivesOn( data.origin ) } ) : null;
			if ( built.exitSigns ) built.group.add( built.exitSigns.group );
			built.plots = data.plots ? buildPlots( data.plots, built.heightAt, { laid: laidTest( built.onWalk ) } ) : null;
			if ( built.plots ) built.group.add( built.plots.group );
			built.poles = data.poles ? buildPoles( data.poles, built.heightAt ) : null;
			if ( built.poles ) built.group.add( built.poles.group );
			built.catenary = data.catenary ? buildCatenary( data.catenary, built.heightAt, laidTest( built.onWalk ) ) : null;
			if ( built.catenary ) built.group.add( built.catenary.group );
			built.breakwaters = data.ground.mounds || data.breakwaters ? buildBreakwaters( data, { ground: ( e, n ) => landHeight( data.ground, e, n ), half: data.size[ 0 ] / 2, share: touch ? 0.45 : 0.8 } ) : null;
			if ( built.breakwaters ) built.group.add( built.breakwaters.group );
			built.weirs = data.weirs ? buildWeirs( data.weirs, { ground: ( e, n ) => landHeight( data.ground, e, n ) } ) : null;
			if ( built.weirs ) built.group.add( built.weirs.group );
			built.services = data.services ? buildServices( data.services ) : null;
			if ( built.services ) built.group.add( built.services.group );
			built.trades = trades ? buildTrades( trades, built.heightAt ) : null;
			if ( built.trades ) { built.group.add( built.trades.group ); console.info( 'City Drive: trades', JSON.stringify( built.trades.count ) ); }
			built.plazaSigns = plazaSigns.length ? buildPlazaSigns( plazaSigns, built.heightAt ) : null;
			if ( built.plazaSigns ) { built.group.add( built.plazaSigns.group ); console.info( 'City Drive: plaza signs', plazaSigns.length ); }
			built.bulk = data.bulk ? buildBulk( data.bulk ) : null;
			if ( built.bulk ) built.group.add( built.bulk.group );
			built.worship = data.worship ? buildWorship( data.worship, built.heightAt ) : null;
			if ( built.worship ) built.group.add( built.worship.group );
			// (Wind turbines, pylons and their wires, solar farms.)
			built.grounds = data.grounds ? buildGrounds( data.grounds, built.heightAt ) : null;
			if ( built.grounds ) built.group.add( built.grounds.group );
			built.power = data.power ? buildPower( data.power, built.heightAt ) : null;
			if ( built.power ) built.group.add( built.power.group );
			built.group.add( built.rooftops.group );
			built.harbour = buildHarbour( extras, built.heightAt, built.footprints, { skip, nearestRoad: roadIndex( data ), built: buildingTest( built.footprints ), size: data.size, modelled: !! data.docks, origin: data.origin, docks: data.docks } );
			built.group.add( built.harbour.group );
			if ( data.ferries?.length ) try {

				built.ferries = buildFerries( data.ferries );
				built.group.add( built.ferries.group );
				built.landings = buildLandings( data.ferries );
				if ( built.landings ) built.group.add( built.landings.group );

			} catch ( error ) { console.warn( 'City Drive: no ferries', error ); }

		}

		// The steps, fire escapes, cornices and canopies of New York's old street fronts (street-fronts.js); ?fronts=0 for none.
		if ( params.get( 'fronts' ) !== '0' ) try {

			const began = performance.now();
			let walk = null;
			built.colliders.traverse( o => { if ( o.isMesh && o.name === 'sidewalks' ) walk ??= o.material; } );
			built.fronts = await slowly( frontParts( data, built.footprints, built.heightAt, { shops: built.shops.fronts, skip, walk } ), { pause: async () => { await breathe(); return true; } } );
			if ( built.fronts ) {

				built.group.add( built.fronts.group );
				console.info( 'City Drive: old street fronts', JSON.stringify( { ...built.fronts.count, ms: Math.round( performance.now() - began ) } ) );

			}

		} catch ( err ) {

			console.warn( 'City Drive: no steps or fire escapes', err );

		}

		// The ways in at the foot of office blocks and flats (entries.js), as settled with the shops.
		if ( entries.length ) try {

			built.entries = await slowly( entryParts( entries, built.heightAt ), { pause: async () => { await breathe(); return true; } } );
			built.group.add( built.entries.group );
			console.info( 'City Drive: ways in', JSON.stringify( built.entries.count ) );

		} catch ( err ) {

			console.warn( 'City Drive: no ways in', err );

		}

		// Painted crossings where OpenStreetMap maps them.
		const crossings = built.crossings ?? await ( asked?.crossings ?? [] );
		built.group.add( buildCrossings( crossings, built.heightAt, { onWalk: walkTest( walkData ), onStreet: roadGrid( { roads: data.roads.filter( road => road[ 2 ] !== 'path' ) } ) } ) );
		// The streets as the traffic and the people walking use them.
		// (Nobody else is out on a race track.)
		const net = buildNet( data.drive === 'race' ? { ...data, roads: data.roads.filter( road => road[ 6 ] !== 4 ) } : data, crossings );
		// The mountains and shores round it, out to the horizon.
		await stage( 0.66, 'Shaping the mountains', 'mountains' );
		const far = await ( asked?.far ?? null );
		if ( far ) built.group.add( buildFar( far, { haze: AIR } ) );
		drawnBeyond( false );
		hillsFor = built;
		// (A built place's come when they come: nobody waits for them. ?far=0 for none.)
		const land = await country;
		if ( land ) {

			const H = data.size[ 0 ] / 2;
			wonder = buildWonder( land, { city: data, toward: facadeSun, anisotropy: touch ? 2 : 8, range: () => DRAW_RANGE,
				squares: () => [ { dx: 0, dy: 0, half: H }, ...( outskirts?.shown ?? [] ).map( s => ( { dx: s.dx, dy: s.dy, half: outskirts.side / 2 } ) ) ] } );
			wonder.shadeNow();
			built.group.add( wonder.group );
			const { near, wonder: which, more } = land;
			const sphinx = which.id === 'giza' ? await fetch( '/cities/wonders/giza-sphinx.gz' ).then( res => res.arrayBuffer() ).then( opened ).catch( () => null ) : null;
			wonder.sights = buildSights( which, { offset: wonder.offset, heightAt: ( e, n ) => heightIn( near, e, n ), data: { ...more, sphinx } } );
			built.group.add( wonder.sights.group );
			wonder.sights.group.updateMatrixWorld( true );
			if ( which.woods && ! touch ) built.group.add( buildWoods( which, land, wonder ) );
			useFastRaycast( wonder.sights.solid );
			// (The famous road through it: drive-build.js.)
			if ( land.road ) {

				const { east, north, wide } = wonder.offset, inner = built.heightAt;
				const drive = wonder.drive = buildDrive( land.road, which, { origin: data.origin, cos: data.cos, natural: ( e, n ) => heightIn( near, ( e + east ) / wide, n + north ) } );
				built.group.add( drive.group );
				drive.group.updateMatrixWorld( true );
				useFastRaycast( drive.solid );
				built.heightAt = ( e, n ) => drive.heightAt( e, n ) ?? inner( e, n );

			}
			clearAir( true );
			drawnBeyond( true );

		}
		const asLand = { haze: AIR, snowLine: snowLineAt( spec.place?.lat ?? 0, undefined, spec.place?.lon ), levelAt: data.ground?.moved ? movedAt( data ) : null, south: ( spec.place?.lat ?? 0 ) < 0, look: lookOf( spec ),
			squares: () => outskirts && { side: outskirts.side, range: DRAW_RANGE, list: outskirts.shown } };
		if ( ! land && spec.place && data.ground.moved && params.get( 'far' ) !== '0' ) wideLand = createWideLand( { data, scene, decode: elevationPicture, own: () => farLand, small: touch, space: params.get( 'land' ) !== '0', ...asLand } );
		if ( ! land && spec.place && params.get( 'far' ) !== '0' ) placeFar( data, { decode: elevationPicture, space: params.get( 'land' ) !== '0', spacing: touch ? 300 : 200 } ).then( far => {

			if ( ! far || hillsFor !== built ) return;
			built.group.add( buildFar( far, asLand ) );
			landFloor = buildFar( far.floor, { ...asLand, squares: null } );
			landFloor.visible = false;
			built.group.add( landFloor );
			farLand = far;
			drawnBeyond( true );
			standTowers( built, data );

		} ).catch( err => console.warn( 'City Drive: no hills beyond', err?.message ?? err ) );
		built.farCredit = far?.credit;
		if ( shadows ) built.group.traverse( o => {

			if ( o.isMesh ) o.receiveShadow = true;
			if ( o.isMesh && ! FLAT.has( o.name ) && ! o.userData.flat ) o.castShadow = true;

		} );
		// Cut into squares, so only what's in view and near is drawn.
		await stage( 0.72, 'Planting the trees', 'trees' );
		openUp( built.group, built.under.openings );
		built.tiles = tileCity( built.group, { skip: new Set( [ 'far', 'water', 'stand', 'platform', 'shed', 'shed-glass', 'service', 'service-name', 'trade', 'trade-names', 'bulk', 'landing' ] ), purse: arrivals.purse } );
		useFastRaycast( built.colliders );
		// (After the cut, or it'd be cut and shown: it's only there to run into.)
		if ( built.fronts?.solid ) { built.colliders.add( built.fronts.solid ); useFastRaycast( built.fronts.solid ); }
		for ( const { solid } of [ built.stands, built.sports, built.platforms, built.sheds, built.openRoofs, built.services, built.trades, built.plazaSigns, built.bulk, built.landings, built.breakwaters, built.exitSigns ].filter( Boolean ) ) if ( solid ) { built.colliders.add( solid ); useFastRaycast( solid ); }
		if ( built.streetlife?.solid ) { built.colliders.add( built.streetlife.solid ); useFastRaycast( built.streetlife.solid ); }
		built.group.add( flung );
		scene.add( built.group );
		// Trees, lamps, signals and the rest (Blender's models), once they've loaded.
		try {

			// (A built place has its own real trees already: place.js.)
			const [ kinds, streetTrees, woods ] = await Promise.all( [ loadProps(), asked?.trees ?? null, asked && trees ? realTrees( data.region, data ) : null ] );
			if ( woods ) data.woods = woods;
			outskirtProps = kinds;
			// (Stones of the country's own rock: wonders.js.)
			const stone = lookOf( spec ).stone;
			if ( stone ) kinds.rock?.[ 0 ].material.color.setHex( stone );
			// (Nothing tall under a railway up on its structure: elevated.js, above.)
			built.overhead = data.over ? planOver( data.over, built.heightAt ) : null;
			const props = buildProps( data, kinds, { at: built.heightAt, roadsNear: roadGrid( data ), nearestRoad: roadIndex( data ), nearestStreet: roadIndex( { roads: data.roads.filter( road => road[ 2 ] !== 'path' && ! road[ 7 ] && road[ 1 ] > 5.5 ) } ), onWalk: walkTest( walkData ), trees, streetTrees, clear: taken, cut: ( e, n ) => onCut( e, n, 0.6 ) || !! built.aloft?.over( e, n ) || !! built.overhead?.over( e, n ), spots: signalSpots( net, { roadsNear, built: buildingTest( built.footprints ), stranded: strandedTest( walkTest( walkData ) ), laid: laidTest( walkTest( walkData ) ), low: kerbside( data ), twin: KERBS[ data.region ]?.twin } ), lone: loneSignals( net ), look: lookOf( spec ), yards: built.district?.yardTrees, indoors: buildingTest( built.footprints ) } );
			built.group.add( props.group );
			built.signals = buildSignals( props.signals );
			if ( built.signals ) built.group.add( built.signals.mesh );
			built.props = props;
			await breathe();
			// Grass on the lawns, parks and meadows round the camera (grass.js); ?grass=0 for none.
			if ( params.get( 'grass' ) !== '0' ) try {

				built.grass = buildGrass( data, { look: lookOf( spec ), town: built.paving, lots: extras.lots, paving: [ ...ditchSpots( data.ditches ), ...built.district?.paving ?? [], ...built.fronts?.paving ?? [], ...built.entries?.paving ?? [], ...( extras.pitches ?? [] ).map( ( [ e, n, long, wide, turn ] ) => [ e / 10, n / 10, turn / 100, wide * 2, long * 2 ] ) ] } );
				if ( built.grass ) built.group.add( built.grass.mesh );
				if ( built.grass && quality.has( 'grass' ) ) built.grass.mesh.visible = false;

			} catch ( err ) {

				console.warn( 'City Drive: no grass', err );

			}
			built.treeCredit = !! streetTrees;

		} catch ( err ) {

			console.warn( 'City Drive: no trees or street things', err );

		}

		await stage( 0.82, 'Parking the cars', 'cars' );
		// The construction library's models: cars for the parked boxes, the port's
		// machines, trains.
		try {

			const [ models ] = await Promise.all( [ loadModels( { place: !! spec.place } ), data.statues && loadStatues(), data.windmills && loadWindmills() ] );
			outskirtModels = models;
			if ( data.windmills ) { built.windmills = buildWindmills( data.windmills, built.heightAt ); built.group.add( built.windmills.group ); }
			if ( data.statues ) { built.statues = buildStatues( data.statues, built.heightAt ); built.group.add( built.statues.group ); }
			// The docks and roll-up doors of its warehouses (warehouse-doors.js); ?docks=0 for none.
			if ( params.get( 'docks' ) !== '0' ) try {

				const calm = { pause: async () => { await breathe(); return true; } }, list = await slowly( placeWarehouseDoors( data, built.footprints, built.heightAt, { fronts: [ ...built.shops?.fronts ?? [], ...porchesOf( trades ).map( ( { at, wide } ) => ( { at, width: wide } ) ) ], skip: ( e, n ) => claimed( e, n ) || inYard( data.landmarks, e, n ), small: touch } ), calm );
				built.warehouseDoors = await slowly( warehouseDoorParts( list ), calm );
				if ( built.warehouseDoors ) { built.warehouseDoors.before = beforeDoors( list ); built.warehouseDoors.apron = beforeDoors( list, 30 ); built.group.add( built.warehouseDoors.group ); console.info( 'City Drive: warehouse doors', JSON.stringify( built.warehouseDoors.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: no warehouse doors', error ); }
			built.models = buildModels( models, extras, built.heightAt, built.footprints, { skip, roadsNear, nearestRoad: roadIndex( data ), onWalk: walkTest( walkData ), postsBy: built.props?.postsBy, roads: data.roads, stops: data.props?.stop, carCells: [ ...built.extras.carCells, ...built.district.carCells ], lanes: built.district.lanes, claimed, beforeDoor: built.warehouseDoors?.before, packed: !! spec.place, city: data } );
			built.group.add( built.models.group );
			built.traffic = buildTraffic( models.fleet, net, built.heightAt, { region: data.region, standing: built.models.buses } );
			// (The ground paved before New York's houses is as high as the sidewalk it carries on from.)
			const walked = walkTest( walkData ), onWalk = walked && built.fronts ? ( e, n ) => walked( e, n ) || built.fronts.paved( e, n ) : walked;
			built.walkers = buildWalkers( outskirtCrowd = await loadCrowd(), net, built.heightAt, { region: data.region, past: ( e, n ) => built.kerb?.past?.( e, n ) ?? 0, stands: [ ...planPlazas( data, { built: buildingTest( built.footprints ), roadsNear } ).stands, ...skyFolk( data.skyparks, data.size[ 0 ] / 2 ) ], onWalk: onWalk ?? undefined, built: buildingTest( built.footprints ), roadsNear: roadGrid( { roads: data.roads.filter( road => road[ 2 ] !== 'path' ), trams: data.trams } ) } );
			built.group.add( built.walkers.group );
			built.cyclists = buildCyclists( data, net, built.heightAt, { built: buildingTest( built.footprints ), onWalk } );
			built.group.add( built.cyclists.group );
			if ( data.runs?.length ) { built.skiers = buildSkiers( data.runs, built.heightAt ); built.group.add( built.skiers.group ); }
			// Trains on the railways, streetcars where a built place has them.
			built.trains = buildTrains( models, net, built.heightAt, { city: data, rails: extras.rails, trams: data.trams, freight: ! spec.place || spec.place.lon < - 30, built: buildingTest( built.footprints ), skip: block, asphalt: spec.place && data.trams?.length ? built.onWalk?.lay ?? asphaltTop( data.roads, built.heightAt, data.trams ) : null } );
			built.group.add( built.trains.group );
			// (And the cars that only stand there, in a port's yard.)
			built.yardCars = buildYardCars( data, extras.rails, built.heightAt, { busy: built.trains.rails.lines.filter( line => line.kind === 'rail' && built.trains.rails.trains.some( t => t.line === line ) ), free: ( ( walled ) => ( e, n ) => ! roadsNear( e, n, 3.5 ) && ! walled( e, n ) )( buildingTest( built.footprints ) ) } );
			if ( built.yardCars ) { built.colliders.add( built.yardCars.group ); useFastRaycast( built.yardCars.group ); }
			if ( built.lotPlan ) try {

				built.lotThings = await slowly( lotThingParts( built.lotPlan.list, built.heightAt ), { pause: async () => { await breathe(); return true; } } );
				if ( built.lotThings ) { built.group.add( built.lotThings.group ); console.info( 'City Drive: car park things', JSON.stringify( built.lotThings.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: nothing drawn in the car parks', error ); }
			// Speed limits, school zones, crossings, no entry and arrows round bends (road-signs.js; ?roadsigns=0 for none). Not round a race's track.
			if ( data.drive !== 'race' && params.get( 'roadsigns' ) !== '0' ) try {

				const walled = buildingTest( built.footprints ), posts = built.props?.postsBy, houses = new Set( built.footprints.map( f => middleOf( f ).map( v => Math.round( v / 50 ) ).join() ) );
				const lived = ( e, n ) => [ - 1, 0, 1 ].some( a => [ - 1, 0, 1 ].some( b => houses.has( `${ Math.round( e / 50 ) + a },${ Math.round( n / 50 ) + b }` ) ) );
				const list = planRoadSigns( data, net, { half: Math.max( ...data.size ) / 2, most: touch ? 250 : 1400, street: roadsNear, lived, crossings: crossingsOf( net ), free: ( e, n ) => ! walled( e, n ) && ! posts?.( e, n, 0.6 ).length && ! claimed( e, n ) && ! inYard( data.landmarks, e, n ) } );
				built.roadSigns = await slowly( roadSignParts( list, built.heightAt, signsOf( ...data.origin ) ), { pause: async () => { await breathe(); return true; } } );
				if ( built.roadSigns ) { built.group.add( built.roadSigns.group ); console.info( 'City Drive: road signs', JSON.stringify( built.roadSigns.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: no road signs', error ); }
			// Canada's community mailboxes (mail-boxes.js; ?mailboxes=0 for none).
			if ( inCanada( ...data.origin ) && params.get( 'mailboxes' ) !== '0' ) try {

				const walled = buildingTest( built.footprints ), posts = built.props?.postsBy, lot = lotTest( data.lots );
				const list = planMailBoxes( data.roads, built.footprints.filter( f => f.house ).map( middleOf ), { half: Math.max( ...data.size ) / 2, most: touch ? 120 : 500, walk: walkTest( walkData ), street: roadsNear, lie: built.heightAt, free: ( e, n ) => ! walled( e, n ) && ! lot?.( e, n ) && ! posts?.( e, n, 1 ).length && ! claimed( e, n ) && ! inYard( data.landmarks, e, n ) } );
				built.mailBoxes = await slowly( mailBoxParts( list, built.heightAt ), { pause: async () => { await breathe(); return true; } } );
				if ( built.mailBoxes ) { built.group.add( built.mailBoxes.group ); console.info( 'City Drive: community mailboxes', built.mailBoxes.count ); }

			} catch ( error ) { console.warn( 'City Drive: no community mailboxes', error ); }
			// What the households keep outdoors (home-yards.js; ?homeyards=0 for none).
			if ( params.get( 'homeyards' ) !== '0' ) try {

				built.homeYards = await slowly( homeYardParts( built.district.homes ), { pause: async () => { await breathe(); return true; } } );
				if ( built.homeYards ) { built.group.add( built.homeYards.group ); console.info( 'City Drive: home yards', JSON.stringify( built.homeYards.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: no home yards', error ); }
			// What's kept in the open between the works' sheds (truck-yards.js; ?truckyards=0 for none).
			if ( data.tracked && params.get( 'truckyards' ) !== '0' ) try {

				const calm = { pause: async () => { await breathe(); return true; } }, walled = buildingTest( built.footprints ), blocks = inTheWay( data.starts ?? [] ), lot = lotTest( data.lots ), before = built.warehouseDoors?.apron, tracks = trackTest( extras.rails );
				const list = await slowly( planTruckYards( data.hard.slice( - data.tracked ), {
					free: ( e, n ) => ! roadsNear( e, n, 2.5 ) && ! walled( e, n ) && ! lot?.( e, n ) && ! before?.( e, n ) && ! tracks( e, n ) && ! claimed( e, n ) && ! inYard( data.landmarks, e, n ) && ! blocks( e, n ),
					lie: built.heightAt, lat: data.origin[ 0 ], lon: data.origin[ 1 ], most: touch ? 500 : 3600,
				} ), calm );
				built.truckYards = await slowly( truckYardParts( list ), calm );
				if ( built.truckYards ) { built.group.add( built.truckYards.group ); built.colliders.add( built.truckYards.solid ); useFastRaycast( built.truckYards.solid ); console.info( 'City Drive: truck yards', JSON.stringify( built.truckYards.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: no truck yards', error ); }
			// (And those in every other rail yard, wagons.js; ?wagons=0 for none.)
			if ( params.get( 'wagons' ) !== '0' ) try {

				const ports = ( data.landmarks ?? [] ).filter( l => l.works ), walled = buildingTest( built.footprints ), blocks = inTheWay( data.starts ?? [] );
				const list = planWagons( extras.rails ?? [], {
					busy: built.trains.rails.lines.filter( line => line.kind === 'rail' && built.trains.rails.trains.some( t => t.line === line ) ), american: ! spec.place || spec.place.lon < - 50 && spec.place.lat > 14,
					near: ( data.starts ?? [] ).slice( 0, 1 ).map( start => start.at ).concat( [ [ 0, 0 ] ] ).slice( 0, 1 ), most: touch ? 700 : 5200,
					free: ( e, n ) => ! roadsNear( e, n, 3.5 ) && ! walled( e, n ) && ! inYard( ports, e, n ) && ! blocks( e, n ),
				} );
				built.wagons = await slowly( wagonParts( list, built.heightAt ), { pause: async () => { await breathe(); return true; } } );
				if ( built.wagons ) { built.group.add( built.wagons.group ); built.colliders.add( built.wagons.solid ); useFastRaycast( built.wagons.solid ); console.info( 'City Drive: freight cars', JSON.stringify( built.wagons.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: no freight cars', error ); }
			// What's on its beaches (beach.js): logs, parasols, huts, lifeguards' chairs; ?beach=0 for none.
			if ( data.ground && params.get( 'beach' ) !== '0' ) try {

				const walled = buildingTest( built.footprints ), zone = beachZone( ...data.origin ), blocks = inTheWay( data.starts ?? [] );
				const list = planBeach( data.ground, { zone, half: Math.max( ...data.size ) / 2, near: data.starts?.[ 0 ]?.at ?? [ 0, 0 ], most: touch ? 260 : 1800, free: ( e, n, room ) => built.heightAt( e, n ) > 1.05 && ! roadsNear( e, n, room * 0.6 + 1 ) && ! walled( e, n ) && ! claimed( e, n ) && ! inYard( data.landmarks, e, n ) && ! blocks( e, n ) } );
				built.beach = await slowly( beachParts( list, built.heightAt, { lat: data.origin[ 0 ], zone } ), { pause: async () => { await breathe(); return true; } } );
				if ( built.beach ) { built.group.add( built.beach.group ); if ( built.beach.solid ) { built.colliders.add( built.beach.solid ); useFastRaycast( built.beach.solid ); } console.info( 'City Drive: beach', zone, JSON.stringify( built.beach.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: nothing on the beach', error ); }
			// The walls between a motorway and the homes by it (sound-walls.js); ?soundwalls=0 for none.
			if ( params.get( 'soundwalls' ) !== '0' && data.roads.some( road => road[ 7 ] === 1 ) ) try {

				const walled = buildingTest( built.footprints );
				const list = planSoundWalls( data.roads, built.footprints.filter( f => f.house ).map( middleOf ), { half: Math.max( ...data.size ) / 2, most: touch ? 500 : 2400, street: roadsNear, open: ( e, n ) => ! walled( e, n ) && ! claimed( e, n ) && ! inYard( data.landmarks, e, n ), lie: built.heightAt, wet: ( e, n ) => built.heightAt( e, n ) < 0.6 } );
				built.soundWalls = await slowly( soundWallParts( list, built.heightAt, wallSort( ...data.origin ) ), { pause: async () => { await breathe(); return true; } } );
				if ( built.soundWalls ) { built.group.add( built.soundWalls.group ); built.colliders.add( built.soundWalls.solid ); useFastRaycast( built.soundWalls.solid ); console.info( 'City Drive: sound walls', built.soundWalls.count ); }

			} catch ( error ) { console.warn( 'City Drive: no sound walls', error ); }
			// A horse racecourse's dirt, rails, posts and board (racing.js); ?racing=0 for none.
			if ( data.racing && params.get( 'racing' ) !== '0' ) try {

				built.racecourse = await slowly( racingParts( data.racing, built.heightAt ), { pause: async () => { await breathe(); return true; } } );
				if ( built.racecourse ) { built.group.add( built.racecourse.group ); built.colliders.add( built.racecourse.solid ); useFastRaycast( built.racecourse.solid ); console.info( 'City Drive: racecourse', JSON.stringify( built.racecourse.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: no racecourse', error ); }

			// An oil field's pumping jacks (wells.js); ?oilwells=0 for none.
			if ( data.wells && params.get( 'oilwells' ) !== '0' ) try {

				built.oilWells = await slowly( wellParts( data.wells, built.heightAt ), { pause: async () => { await breathe(); return true; } } );
				if ( built.oilWells ) { built.group.add( built.oilWells.group ); built.colliders.add( built.oilWells.solid ); useFastRaycast( built.oilWells.solid ); console.info( 'City Drive: oil wells', JSON.stringify( built.oilWells.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: no oil wells', error ); }

			// A quarry's crusher, belts, heaps and trucks (quarry.js); ?quarries=0 for none.
			if ( data.quarries && params.get( 'quarries' ) !== '0' ) try {

				built.quarries = await slowly( quarryParts( data.quarries, built.heightAt ), { pause: async () => { await breathe(); return true; } } );
				if ( built.quarries ) { built.group.add( built.quarries.group ); built.colliders.add( built.quarries.solid ); useFastRaycast( built.quarries.solid ); console.info( 'City Drive: quarries', JSON.stringify( built.quarries.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: no quarries', error ); }

			// A zoo's pens (zoo.js); ?zoo=0 for none.
			if ( data.zoo && params.get( 'zoo' ) !== '0' ) try {

				built.zoo = await slowly( zooParts( data.zoo, built.heightAt ), { pause: async () => { await breathe(); return true; } } );
				if ( built.zoo ) { built.group.add( built.zoo.group ); built.colliders.add( built.zoo.solid ); useFastRaycast( built.zoo.solid ); console.info( 'City Drive: zoo', JSON.stringify( built.zoo.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: no zoo', error ); }

			// A sewage works' tanks (settlers.js); ?settlers=0 for none.
			if ( data.settlers && params.get( 'settlers' ) !== '0' ) try {

				built.settlers = await slowly( settlerParts( planSettlers( data.settlers, { at: built.heightAt, clear: ( e, n ) => ! inYard( data.landmarks, e, n ) } ) ), { pause: async () => { await breathe(); return true; } } );
				if ( built.settlers ) { built.group.add( built.settlers.group ); built.colliders.add( built.settlers.solid ); useFastRaycast( built.settlers.solid ); console.info( 'City Drive: sewage works', JSON.stringify( built.settlers.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: no sewage works', error ); }
			// Rocks along its wild shores and where the ground's bare rock (rocks.js); ?rocks=0 for none.
			if ( params.get( 'rocks' ) !== '0' ) try {

				const walled = buildingTest( built.footprints ), lat = data.origin[ 0 ], blocks = inTheWay( data.starts ?? [] );
				const list = planRocks( data.ground, { sea: seaDistance( data.ground ), half: Math.max( ...data.size ) / 2, lie: built.heightAt, wooded: Math.abs( lat ) > 44, most: touch ? 900 : 5000, free: ( e, n, room ) => ! roadsNear( e, n, room + 1.5 ) && ! walled( e, n ) && ! claimed( e, n ) && ! inYard( data.landmarks, e, n ) && ! blocks( e, n ) } );
				built.rocks = await slowly( rockParts( list, rockOf( ...data.origin ) ), { pause: async () => { await breathe(); return true; } } );
				if ( built.rocks ) { built.group.add( built.rocks.group ); if ( built.rocks.solid ) { built.colliders.add( built.rocks.solid ); useFastRaycast( built.rocks.solid ); } console.info( 'City Drive: rocks', built.rocks.count ); }

			} catch ( error ) { console.warn( 'City Drive: no rocks', error ); }
			// What's up in the air on a fair day: balloons over open country, paragliders along the hills, kites on the beach (aloft.js); ?aloft=0 for none.
			if ( params.get( 'aloft' ) !== '0' ) try {

				const walled = buildingTest( built.footprints );
				built.balloons = buildAloft( planAloft( data.ground, { sea: seaDistance( data.ground ), lat: data.origin[ 0 ], lon: data.origin[ 1 ], buildings: built.footprints.length, flying: !! ( data.airfields?.length || data.airport ), small: touch, room: ( e, n ) => ! walled( e, n ) && ! roadsNear( e, n, 8 ) && built.heightAt( e, n ) > 0.7 } ), built.heightAt );
				if ( built.balloons ) { built.group.add( built.balloons.group ); console.info( 'City Drive: aloft', JSON.stringify( built.balloons.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: nothing aloft', error ); }
			// What's out on its golf courses: carts, tees' signs and benches, rakes (golf-things.js); ?golf=0 for none.
			if ( data.golf?.laid && params.get( 'golf' ) !== '0' ) try {

				const walled = buildingTest( built.footprints ), posts = built.props?.postsBy, lot = lotTest( data.lots );
				const plan = planGolfThings( data.golf, { half: Math.max( ...data.size ) / 2, most: touch ? 150 : 400, buildings: built.footprints.map( f => f.p.map( v => [ v.x, v.y ] ) ), lie: built.heightAt, free: ( e, n ) => ! walled( e, n ) && ! roadsNear( e, n, 1.2 ) && ! lot?.( e, n ) && ! posts?.( e, n, 1 ).length && ! inYard( data.landmarks, e, n ) && built.heightAt( e, n ) > 0.6 } );
				built.golfThings = await slowly( golfThingParts( plan, built.heightAt ), { pause: async () => { await breathe(); return true; } } );
				if ( built.golfThings ) { built.group.add( built.golfThings.group ); console.info( 'City Drive: golf carts and tees', JSON.stringify( built.golfThings.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: nothing out on the golf courses', error ); }
			// Its golf driving ranges: bays, nets, boards (driving-range.js); ?ranges=0 for none.
			if ( data.golf?.ranges && params.get( 'ranges' ) !== '0' ) try {

				const walled = buildingTest( built.footprints ), sort = rangeSort( ...data.origin );
				const list = planRanges( data.golf.ranges, { sort, built: walled, road: roadsNear, open: ( e, n ) => ! inYard( data.landmarks, e, n ) && built.heightAt( e, n ) > 0.6 } );
				built.ranges = await slowly( drivingRangeParts( list, built.heightAt, sort ), { pause: async () => { await breathe(); return true; } } );
				if ( built.ranges ) { built.group.add( built.ranges.group ); built.colliders.add( built.ranges.solid ); useFastRaycast( built.ranges.solid ); console.info( 'City Drive: driving ranges', JSON.stringify( built.ranges.count ) ); }

			} catch ( error ) { console.warn( 'City Drive: no driving ranges', error ); }
			built.metro = buildMetro( data.under );
			if ( built.metro ) built.group.add( built.metro.group );
			// The railways over the streets, and the trains on them.
			if ( built.aloft ) {

				built.elevated = buildElevated( built.aloft, built.heightAt, { built: buildingTest( built.footprints ), roadsNear, nearestRoad: roadIndex( data ), sheltered: hallTest( data.sheds, built.aloft, roadsNear ) } );
				built.group.add( built.elevated.group );
				built.elevatedTrains = buildMetro( elevatedRails( built.aloft ), elevatedTrains( built.aloft ) );
				if ( built.elevatedTrains ) built.group.add( built.elevatedTrains.group );
				console.info( 'City Drive: elevated', JSON.stringify( built.elevated.count ) );
				await breathe();

			}

			// And the railways' own bridges and viaducts.
			if ( built.overhead ) {

				built.overpasses = await slowly( overParts( built.overhead, built.heightAt, { built: buildingTest( built.footprints ), roadsNear, streetsNear: roadGrid( { roads: data.roads.filter( road => road[ 2 ] !== 'path' ) } ), own: trackTest( data.rails ) } ), { pause: async () => { await breathe(); return true; } } );
				built.group.add( built.overpasses.group );
				const [ lines, look ] = overTrains( built.overhead, { few: touch } ) ?? [];
				built.overTrains = lines ? buildMetro( lines, look ) : null;
				if ( built.overTrains ) built.group.add( built.overTrains.group );
				console.info( 'City Drive: rail bridges', JSON.stringify( built.overpasses.count ) );
				await breathe();

			}

			built.streetlife = buildStreetLife( data, models, built.heightAt, { nearestStreet: roadIndex( { roads: data.roads.filter( road => road[ 2 ] !== 'path' && ! road[ 7 ] && road[ 1 ] > 5.5 ) } ), nearestRoad: roadIndex( data ), roadsNear, onWalk, stranded: laidTest( walked ), built: buildingTest( built.footprints ), shops: shopList ?? [], fronts: spec.place || characterOf( data )?.fill ? built.shops : null, canopies: built.shops.canopies, net, signals: built.props?.signals, skip: ( e, n ) => skip?.( e, n ) || claimed( e, n ) || built.models?.stands( e, n ) } );
			built.group.add( built.streetlife.group );
			await breathe();
			// What's New York's own on its sidewalks (new-york-kerb.js), a part at a time; ?kerb=0 for none.
			if ( params.get( 'kerb' ) !== '0' ) try {

				built.kerb = await slowly( kerbParts( data, built.heightAt, { footprints: built.footprints, net, built: buildingTest( built.footprints ), roadsNear: roadGrid( { roads: data.roads.filter( road => road[ 2 ] !== 'path' ), trams: data.trams } ), skip: ( e, n ) => skip?.( e, n ) || claimed( e, n ) || !! built.fronts?.before( e, n ) || !! built.entries?.before?.( e, n ) || !! built.models?.stands( e, n ), signals: built.props?.signals, lamps: built.props?.lamps, trees: built.props?.kerbTrees, posts: built.elevated || built.overpasses ? [ ...built.elevated?.posts ?? [], ...built.overpasses?.posts ?? [] ] : undefined, life: built.streetlife?.stood, shop: built.shops?.before } ), { pause: async () => { await breathe(); return true; } } );
				if ( built.kerb ) built.group.add( built.kerb.group );

			} catch ( err ) {

				console.warn( 'City Drive: nothing on the sidewalks', err );

			}

			// Gardens: the mapped ones, and beds along the foot of the bigger buildings' walls.
			{

				const { columns, rows, spacing, west, north, kinds, kinds_names: names } = data.ground;
				const kindAt = ( e, n ) => names[ kinds[ Math.min( rows - 1, Math.max( 0, Math.round( ( north - n ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( e - west ) / spacing ) ) ) ] ];
				// (No bed across a car park's way in.)
				const ways = extras?.entrances ?? [];
				built.gardens = buildGardens( extras, built.heightAt, built.footprints, { dusty: indian( data.region ) || data.region === 'cairo', aloft: skyPlants( data.skyparks, data.size[ 0 ] / 2, touch ), built: buildingTest( built.footprints ), roadsNear, onWalk: walkTest( walkData ), kindAt, skip: ( e, n ) => !! data.drive || skip?.( e, n ) || claimed( e, n ) || built.shops.before( e, n ) || !! built.warehouseDoors?.before( e, n ) || !! built.fronts?.before( e, n ) || !! built.entries?.before?.( e, n ) || !! built.models?.stands( e, n ) || ways.some( ( [ x, y ] ) => Math.abs( x - e * 10 ) < 90 && Math.abs( y - n * 10 ) < 90 ) } );
				built.group.add( built.gardens.group );
				await breathe();
				// (No car park shutter across a street that runs through the building.)
				const onPassage = passageTest( data.passages );
				// The ways into the car parks, and the ramps up to the roofs with cars on them.
				built.parking = buildParking( extras, built.heightAt, built.footprints, { built: buildingTest( built.footprints ), roadsNear, nearestRoad: roadIndex( { roads: data.roads.filter( road => road[ 2 ] !== 'path' && ! road[ 3 ] ) } ), onWalk, skip: ( e, n ) => skip?.( e, n ) || onPassage( e, n, 4 ), near: data.starts[ 0 ]?.at ?? [ 0, 0 ], below: built.under.zone } );
				built.group.add( built.parking.group );
				built.colliders.add( built.parking.colliders );
				if ( built.models ) built.parking.parkades.cars( built.models.addCars, built.models.dropCars );
				// (The ground, the walls, modelled buildings among them, and the shopfronts open where the
				// car parks' ramps go down through them.)
				{

					const materials = new Set();
					built.colliders.traverse( o => { if ( o.isMesh && ! Array.isArray( o.material ) && ( o.name === 'land' || o.name === 'buildings' || o.geometry.attributes.above ) ) materials.add( o.material ); } );
					built.shops?.group.traverse( o => { if ( o.isMesh && ! Array.isArray( o.material ) ) materials.add( o.material ); } );
					if ( built.parking.count.parkades ) for ( const material of materials ) holed( material );

				}
				// The squares, courtyards and the rest of what the map has (features.js).
				// Wires between the poles: planned first, so each pole's arm is square to its wires.
				const wirePlan = planWires( wires, features?.poles ?? [] );
				built.wires = buildWires( wirePlan, built.heightAt );
				built.group.add( built.wires.group );
				console.info( 'City Drive: wires', JSON.stringify( built.wires.count ) );
				const fuelled = stations?.fuel.length || data.golf?.pins.length ? { ...features, ...stations?.fuel.length && { fuel: stations.fuel }, ...data.golf?.pins.length && { pins: data.golf.pins, greens: [], tees: [], bunkers: [] } } : features;
				if ( stations?.fuel.length ) built.pumps = stations.fuel.map( ( [ e10, n10 ] ) => [ e10 / 10, n10 / 10 ] );
				if ( fuelled ) {

					built.features = buildFeatures( fuelled, built.heightAt, { built: buildingTest( built.footprints ), walled: buildingTest( built.footprints.filter( f => ! f.raised ) ), roadsNear, nearestRoad: roadIndex( { roads: data.roads.filter( road => road[ 2 ] !== 'path' ) } ), anyRoad: roadIndex( data ), kindAt, skip: ( e, n ) => skip?.( e, n ) || !! built.sports?.on( e, n ) || onPassage( e, n, 1 ), hard: ( e, n ) => skip?.( e, n ) || !! built.sports?.on( e, n ), poleTurn: wirePlan.turn, morePoles: wirePlan.unmapped } );
					built.group.add( built.features.group );

				}

				if ( features && ! spec.place ) {

					// (Where the gas stations are: a hurt car's mended there.)
					built.pumps = ( features.fuel ?? [] ).map( ( [ e10, n10 ] ) => [ e10 / 10, n10 / 10 ] );
					// Stunt spots: ramps to find and jump (stunts.js), solid, with the ones jumped before.
					let foundBefore = [];
					try { foundBefore = JSON.parse( localStorage.getItem( `city-stunts-${ spec.id }` ) ) ?? []; } catch ( err ) { /* none kept */ }
					built.stunts = buildStunts( extras, built.heightAt, data.size, { built: buildingTest( built.footprints ), roadsNear, kindAt, skip: ( e, n ) => skip?.( e, n ) || claimed( e, n ) || onPassage( e, n, 4 ), found: foundBefore } );
					built.group.add( built.stunts.group );
					built.colliders.add( built.stunts.colliders );
					useFastRaycast( built.stunts.colliders );
					console.info( 'City Drive: stunt spots', JSON.stringify( built.stunts.count ) );

				}

				if ( streams?.length ) {

					built.streams = buildStreams( streams, built.heightAt, { built: buildingTest( built.footprints ), roadsNear, kindAt, skip } );
					built.group.add( built.streams.group );

				}

				if ( data.ditches?.length ) {

					built.ditches = buildDitches( data.ditches, built.heightAt, { built: buildingTest( built.footprints ), roadsNear, kindAt, skip, walk: walkTest( built.onWalk ) } );
					built.group.add( built.ditches.group );

				}

				// The lining of the ways through buildings: walls, a ceiling, lights.
				built.passages = buildPassages( data.passages, built.heightAt, buildingTest( built.footprints.filter( f => ! f.raised ) ) );
				built.colliders.add( built.passages.group );
				// What holds the bridges up: piers, arches, trusses, abutments.
				built.bridges = buildBridges( data, built.heightAt, { under: roadGrid( { ...data, roads: data.roads.filter( road => ! road[ 3 ] && road[ 2 ] !== 'path' ) } ), built: buildingTest( built.footprints ) } );
				built.group.add( built.bridges.group );

			}
			built.group.add( built.traffic.group );
			const authors = [ ...new Set( models.credits.filter( c => ! c.own ).map( c => c.author ) ) ];
			built.modelCredit = authors.length ? ` · Models: ${ authors.join( ', ' ) } (Sketchfab, CC BY 4.0)` : '';
			built.modelCredit += ' · People: Microsoft Rocketbox (MIT)';

		} catch ( err ) {

			console.warn( 'City Drive: no street models', err );

		}

		// What's been added since the first cut (squares' paving, car parks, bridges, wires) in squares too.
		openUp( built.group, built.under.openings );
		built.lateTiles = tileCity( built.group, { skip: new Set( [ 'far', 'water', 'grass', 'stand', 'platform', 'shed', 'shed-glass', 'service', 'service-name', 'trade', 'trade-names', 'bulk', 'landing' ] ), purse: arrivals.purse } );
		await stage( 0.92, 'Placing the landmarks', 'landmarks' );
		// The landmarks (Blender's models), solid like the buildings.
		try {

			built.colliders.add( built.marks = buildLandmarks( data, await loadLandmarks( data ), { at: built.heightAt } ) );
			useFastRaycast( built.colliders );

		} catch ( err ) {

			console.warn( 'City Drive: no landmarks', err );

		}
		// An airport's planes, tower, signs and lights.
		if ( data.airport ) try {

			built.airport = await buildAirport( data.airport, built.heightAt, { half: data.size[ 0 ] / 2 } );
			built.group.add( built.airport.group );
			if ( built.airport.solid ) { built.colliders.add( built.airport.solid ); useFastRaycast( built.airport.solid ); }
			console.info( 'City Drive: airport', data.airport.name, JSON.stringify( built.airport.count ) );

		} catch ( err ) {

			console.warn( 'City Drive: a bare airport', err );

		}
		// (Rays from the car ask only the squares they pass over.)
		fileSquares( built.colliders );

		// (The walls' pictures, unless they take too long: then they come in when they do.)
		await Promise.race( [ built.dressed, new Promise( done => setTimeout( done, 12000 ) ) ] );

		// The lit screens of the squares known for them.
		built.signs = buildSigns( data, { footprints: built.footprints, built: buildingTest( built.footprints ), road: roadsNear, small: touch, shops: built.shops } );
		if ( built.signs ) built.group.add( built.signs.group );

		stats.add( 'city_from', from );
		if ( partOf( spec ) ) stats.add( 'city_in', partOf( spec ) );
		city = { spec, data, ...built, glowing: [ ...hero?.glowing ?? [], ...built.trades?.glowing ?? [], ...built.plazaSigns?.glowing ?? [], entryGlow() ] };
		uncover.opened();
		pipes.opened();
		// Its lamps and shopfronts, for after dark.
		city.lights = cityLights( { lamps: [ ...built.props?.lamps ?? [], ...built.bridges?.lamps ?? [], ...hero?.lamps ?? [], ...built.airport?.lamps ?? [], ...squareLights( data.landmarks, built.heightAt ), ...parkLamps( data.skyparks, data.size[ 0 ] / 2 ) ], shops: built.shops?.lights ?? [], at: built.heightAt } );
		if ( city.lights.heads ) built.group.add( city.lights.heads );
		{

			const ground = [];
			built.group.traverse( o => o.isMesh && [ 'roads', 'sidewalks', 'plazas', 'lots', 'airfield', 'land' ].includes( o.name ) && ground.push( o ) );
			weather.ground( ground );
			// A built place carries on past its square: the next ones over load as the ride nears them.
			if ( data.id === 'place' && data.ground.moved && new URLSearchParams( location.search ).get( 'outskirts' ) !== '0' && lastPage.kills < ( touch ? 2 : 3 ) ) {

				// (lastPage: a page this browser has killed already holds less this time, and in the end only its square.)
				const shared = {};
				for ( const mesh of ground ) if ( ! Array.isArray( mesh.material ) ) shared[ mesh.name ] ??= mesh.material;
				const inner = built.heightAt;
				city.heightAt = ( east, north ) => wonder?.drive?.heightAt( east, north ) ?? outskirts?.heightAt( east, north ) ?? inner( east, north );
				outskirts = createOutskirts( { data, scene, look: lookOf( spec ), shared, shadows, flat: FLAT, arrivals, prepare: ( walls, shops ) => workshop.prepare( walls, shops ), onColumn: struckColumn, small: touch, tight: lastPage.kills > 0, decodeElevation: elevationPicture,
					// (The streets' trees, lamps and yards, and near by the parked cars, shops and the rest, as in the first square: dress.js.)
					dress: () => outskirtProps && city?.props ? { kinds: outskirtProps, trees, wild: { thin: city.props.thin, most: { tree: touch ? 5000 : 14000, shrub: 5000, grass: 4000, rock: 2000 } }, models: outskirtModels, crowd: outskirtCrowd, grass: city.grass, lights: city.lights, onHit: scoreHit } : null,
					// (What businesses are there, by name. Not on a phone, nor the middle of a great city, where it's megabytes.)
					places: touch || new URLSearchParams( location.search ).get( 'shops' ) === '0' ? null : ( spot, reach ) => placeShops( spot, { reach, most: 500, megabytes: 1.5 } ) } );
				// Plain blocks for the buildings past where the real ones are drawn, near the places with a file of them
				// ready (skyline-files.js). ?skyline=0 leaves them out; ?skyline=1 has them anywhere on a computer, from
				// the map's own building tiles, megabytes a player isn't asked to load.
				const [ lat0, lon0 ] = data.origin, asked = new URLSearchParams( location.search ).get( 'skyline' );
				const farBlocks = asked === '0' || data.wonder || lastPage.kills ? null : readySkyline( { lat0, lon0, small: touch } );
				const cos = data.cos ?? Math.cos( lat0 * Math.PI / 180 );
				// (And from a plane, the buildings below: from-above.js.)
				if ( asked !== '0' && ! data.wonder && ! lastPage.kills ) fromAbove = createFromAbove( { scene, small: touch, at: { lat0, lon0, cos }, ask: askBlocks, ground: landUnder, skip: famousAt( { lat0, lon0 } ),
					ready: mesh => arrivals.ready( { traverse: fn => fn( mesh ) }, async () => true, { shadersOnly: true } ) } );
				if ( farBlocks || asked === '1' && ! touch ) {

					skyline = createSkyline( { scene, half: data.size[ 0 ] / 2, side: outskirts.side, small: touch, shown: () => outskirts?.shown ?? [],
						ready: them => arrivals.ready( them, async () => true, { shadersOnly: true } ),
						ask: farBlocks ?? ( square => askBlocks( { ...square, lat0, lon0, cos } ) ), skip: famousAt( { lat0, lon0 } ),
						ground( east, north ) {

							if ( ! farLand ) return null;
							const { columns, rows, spacing, west, north: top, heights } = farLand;
							const own = city?.heightAt && Math.max( Math.abs( east ), Math.abs( north ) ) < data.size[ 0 ] / 2 ? city.heightAt( east, north ) : null;
							return own ?? Math.max( 0, heights[ Math.max( 0, Math.min( rows - 1, Math.round( ( top - north ) / spacing ) ) ) * columns + Math.max( 0, Math.min( columns - 1, Math.round( ( east - west ) / spacing ) ) ) ] );

						} } );
					showSkyline( ! skylineOff );

				}

			}

		}

		// (On the water, where there's something under it.)
		if ( DIVES[ data.id ] && ! data.starts.includes( DIVES[ data.id ].start ) ) data.starts = [ ...data.starts, DIVES[ data.id ].start ];
		fill( $( 'start' ), data.starts.map( ( s, i ) => [ i, s.name ] ) );
		$( 'blurb' ).textContent = spec.blurb;
		showCredit( city.credit = data.credit.replace( '(c)', '©' ).replace( ' | ', ' · ' ) + ( city.farCredit ? ' · Mountains: Copernicus DEM, © DLR e.V. 2010-14, © Airbus DS 2014-18, EU/ESA' : '' ) + ( city.treeCredit && data.id === 'vancouver' ? ' · Street trees: City of Vancouver, Open Government Licence – Vancouver' : '' ) + ( data.woods && data.id !== 'place' ? TREES_CREDIT[ data.region ] ?? '' : '' ) + ( data.moreCredit ?? '' ) + ( data.origin && pipesUnder( ...data.origin ) ? ` · ${ PIPES_CREDIT }` : '' ) + ( city.modelCredit ?? '' ) + ( wonder ? ' · Ground colours: contains modified Copernicus Sentinel data 2025-2026' : '' ) );
		document.title = `${ spec.name } · City Drive · World Drive`;
		const query = new URLSearchParams( location.search );
		if ( ! spec.place ) query.set( 'city', spec.id );
		// (In full: the page's <base> is the game's own address, where a reload opened the globe.)
		history.replaceState( null, '', `/city/?${ query }` );
		// A look over the city while the menu's up.
		const [ w, h ] = data.size;
		camera.position.set( w * 0.25, Math.max( w, h ) * 0.3, - h * 0.6 );
		camera.lookAt( 0, 0, 0 );
		// (Going straight in, once the ride's there too: below.)
		if ( ! hold ) { await stage( 0.96, 'Getting the light ready', 'light' ); await readyShaders(); }

	} catch ( err ) {

		wentWrong( 'place_failed' );
		stats.add( 'city_failed_why', whyFailed( err, navigator.onLine ) );
		console.error( 'City Drive: could not open', spec.id, err?.stack ?? err );
		$( 'blurb' ).textContent = `Couldn't load ${ spec.name }. Pick somewhere else, or try it again.`;
		load?.leave?.();
		couldNotOpen( spec.name, { again: () => location.reload(), elsewhere() { showMenu(); $( 'where' ).focus(); } } );

	} finally {

		waiting.stop();
		view.opening = false;
		// (The first pictures are when the graphics take everything in: told apart from driving on.)
		reached( 'first look' );
		settling = setTimeout( () => reached( 'later' ), 10000 );
		$( 'loading' ).hidden = true;
		$( 'go' ).disabled = false;
		if ( ! hold ) load?.ready();

	}

}

// Put the picked ride down at the picked start (or swap rides where the car is), and drive.
// A ride's put down by a ray from high over its spot, on the topmost thing there. On a street that's
// the street itself, not what goes over it (a footbridge, a station's stairs, Fremont Street's roof).
const dropped = { x: 0, z: 0, y: Infinity };
const HIGH = 200; // m: a ray this long is one from the sky, not a wheel's or the camera's
addHitFilter( hit => ! ( hit.distance > HIGH && hit.point.y > dropped.y + 2.5 && Math.hypot( hit.point.x - dropped.x, hit.point.z - dropped.z ) < 6 ) );
function dropOn( east, north ) {

	dropped.y = Infinity;
	const raycaster = new Raycaster( new Vector3( - east, 1000, north ), new Vector3( 0, - 1, 0 ) );
	const street = raycaster.intersectObjects( grounds(), true ).find( hit => hit.object.name === 'roads' && blocks( hit ) );
	if ( street ) Object.assign( dropped, { x: - east, z: north, y: street.point.y } );

}

async function drive( put = null ) {

	if ( ! city ) return;
	let vehicle = vehicles.find( v => v.id === $( 'ride' ).value ) ?? vehicles[ 0 ];
	// (?at=east,north,heading in the address: put down there instead, the first time, for
	// looking at one spot. heading in degrees from north. Counted from the place the address asks for,
	// which isn't the middle of a square made ahead of time: ready-spots.js.)
	const asked = city.data.asked ?? [ 0, 0 ];
	const spot = state.entry ? null : new URLSearchParams( location.search ).get( 'at' )?.split( ',' ).map( Number );
	const start = put ? put : spot?.length >= 2 && spot.every( Number.isFinite ) ? { at: [ spot[ 0 ] + asked[ 0 ], spot[ 1 ] + asked[ 1 ] ], heading: spot[ 2 ] ?? 0 } : city.data.starts[ Number( $( 'start' ).value ) || 0 ];
	const [ east, north ] = start.at;
	$( 'go' ).disabled = true;
	try {

		if ( driver.active ) driver.stop();
		game.leaveFoot();
		// (The boat it turns into on the water is kept for the next ride.)
		float.boat?.mesh.removeFromParent();
		submarine.reset();
		float.reset();
		if ( state.entry ) models.remove( state.entry );
		// (Its height is a ray down on all of this, which may not have been drawn yet.)
		for ( const ground of grounds() ) ground.updateMatrixWorld();
		dropOn( east, north );
		// (Its model not arriving gets another go, then the first ride in its place: never none.)
		state.entry = null;
		const bring = ride => loadVehicle( models, ride, { east, north, heading: start.heading } );
		state.entry = await bring( vehicle ).catch( () => bring( vehicle ) ).catch( err => {

			wentWrong( 'ride_failed' );
			console.error( 'City Drive: no ride', vehicle.id, err?.stack ?? err );
			$( 'ride' ).value = ( vehicle = vehicles.find( v => v.id !== vehicle.id ) ?? vehicle ).id;
			return bring( vehicle );

		} );
		crashes.wear( state.entry.pivot );
		shine.dress( state.entry.pivot, crashes.worn );
		if ( shadows ) state.entry.pivot.traverse( o => {

			if ( o.isMesh ) o.castShadow = true;

		} );
		state.vehicle = vehicle;
		game.put( vehicle );
		you.dropped();
		resume();
		others.dropped();

	} finally {

		$( 'go' ).disabled = false;

	}

}

function resume() {

	if ( ! state.entry || game.resumeWalk() ) return;
	$( 'menu' ).hidden = true;
	// (Back in the ride that's out there, whatever was looked at in the list.)
	$( 'ride' ).value = state.vehicle.id;
	workshop.takeOff();
	crashes.clear();
	// (Nor the boat it turns into on the water, hidden or not: the ride's measured as it starts, boat
	// and all, and the camera would sit farther back each time. afloat() has it back the next frame.)
	float.boat?.mesh.removeFromParent();
	const asItWas = crashes.whole();
	driver.start( state.entry, specOf( state.vehicle ) );
	asItWas();

}

window.addEventListener( 'resize', () => resize() );

// The map, top left while driving: the streets and water around the ride, north up. A click (or M)
// opens the whole city's map, and a click on that puts the ride down on the nearest street there.
const chart = { picture: null, of: null, scale: 1, time: 0, points: null };
// A ground's kinds and streets painted on a canvas, `scale` px to the metre from the ground's top
// left corner. points: filled with where a click can put the ride ([ east, north, heading ] runs).
const CHART_COLOURS = { land: [ 44, 52, 60 ], sea: [ 31, 84, 130 ], lake: [ 31, 84, 130 ], green: [ 47, 78, 56 ], sand: [ 112, 104, 76 ], forest: [ 36, 66, 46 ], scrub: [ 66, 74, 54 ], meadow: [ 58, 84, 56 ], crop: [ 86, 84, 54 ], rock: [ 78, 78, 80 ], snow: [ 150, 158, 166 ], tundra: [ 70, 74, 60 ], marsh: [ 44, 74, 66 ], bare: [ 92, 84, 68 ], frost: [ 130, 144, 150 ] };
function paintChart( g, ground, roads, scale, points = null ) {

	const wide = ( ground.columns - 1 ) * ground.spacing, tall = ( ground.rows - 1 ) * ground.spacing;
	// The ground by its kind, a dot a grid point.
	const small = document.createElement( 'canvas' );
	small.width = ground.columns; small.height = ground.rows;
	const sg = small.getContext( '2d' ), image = sg.createImageData( ground.columns, ground.rows );
	const shades = ground.kinds_names.map( name => CHART_COLOURS[ name ] ?? CHART_COLOURS.land );
	for ( let i = 0; i < ground.kinds.length; i ++ ) { const c = shades[ ground.kinds[ i ] ] ?? CHART_COLOURS.land; image.data[ i * 4 ] = c[ 0 ]; image.data[ i * 4 + 1 ] = c[ 1 ]; image.data[ i * 4 + 2 ] = c[ 2 ]; image.data[ i * 4 + 3 ] = 255; }
	sg.putImageData( image, 0, 0 );
	g.imageSmoothingEnabled = true;
	g.drawImage( small, 0, 0, wide * scale, tall * scale );
	g.lineCap = g.lineJoin = 'round';
	for ( const pass of [ 'minor', 'major' ] ) {

		g.strokeStyle = pass === 'major' ? '#f4f1e6' : '#aeb6bf';
		for ( const [ flat, width, kind, , , , bored ] of roads ) {

			if ( kind !== pass ) continue;
			// (A tunnel's dashed, and no spot to be put down on.)
			g.setLineDash( bored === 1 ? [ 5, 5 ] : [] );
			g.lineWidth = Math.max( pass === 'major' ? 2.4 : 1.2, width * scale );
			g.beginPath();
			for ( let i = 0; i < flat.length; i += 2 ) {

				const x = ( flat[ i ] / 10 - ground.west ) * scale, y = ( ground.north - flat[ i + 1 ] / 10 ) * scale;
				if ( i ) g.lineTo( x, y ); else g.moveTo( x, y );
				// (Where a click can put the ride: a street's points, and which way it runs there.)
				if ( points && width >= 5 && bored !== 1 ) points.push( flat[ i ] / 10, flat[ i + 1 ] / 10, i + 2 < flat.length ? Math.atan2( flat[ i + 2 ] - flat[ i ], flat[ i + 3 ] - flat[ i + 1 ] ) * 180 / Math.PI : 0 );

			}

			g.stroke();

		}

	}

}

function drawChart() {

	const { ground, roads, size } = city.data;
	const side = 2048, canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = side;
	const g = canvas.getContext( '2d' );
	const wide = ( ground.columns - 1 ) * ground.spacing, tall = ( ground.rows - 1 ) * ground.spacing, span = Math.max( wide, tall, size?.[ 0 ] ?? 0 );
	chart.scale = side / span; chart.west = ground.west; chart.north = ground.north;
	g.fillStyle = '#1c232b'; g.fillRect( 0, 0, side, side );
	const points = [];
	paintChart( g, ground, roads, chart.scale, points );
	uncover.onMap( g, chart.west, chart.north, chart.scale );
	chart.picture = canvas; chart.of = city; chart.points = points; chart.span = span;

}

// A square past the first one, painted the same for the small map the first time it's under it.
function squareChart( tile ) {

	if ( tile.chart ) {

		uncover.onSquare( tile, tile.chart.getContext( '2d' ), outskirts.side, tile.chart.width / outskirts.side );
		return tile.chart;

	}

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = Math.max( 64, Math.min( 1024, Math.round( outskirts.side * chart.scale ) ) );
	paintChart( canvas.getContext( '2d' ), tile.ground, tile.roads, canvas.width / outskirts.side );
	return tile.chart = canvas;

}

function showChart( dt ) {

	// (Where you are, in the ride or on foot.)
	const here = game.here();
	const on = !! here && !! city?.data?.ground;
	if ( $( 'map' ).hidden === on ) $( 'map' ).hidden = ! on;
	if ( ! on ) { if ( ! $( 'bigmap' ).hidden && ! here ) $( 'bigmap' ).hidden = true; return; }
	chart.time -= dt;
	if ( chart.time > 0 ) return;
	chart.time = 0.12;
	if ( chart.of !== city ) drawChart();
	const big = ! $( 'bigmap' ).hidden;
	if ( big && world.map ) { world.map.move( { ...whereIs( here.east, here.north ), heading: here.heading } ); return; }
	const canvas = big ? $( 'bigchart' ) : $( 'map' ), g = canvas.getContext( '2d' ), side = canvas.width;
	const px = ( here.east - chart.west ) * chart.scale, py = ( chart.north - here.north ) * chart.scale;
	// The small one shows 700 m across, the ride in the middle; the big one the whole city.
	const reach = big ? chart.picture.width : 700 * chart.scale;
	const left = big ? 0 : px - reach / 2, top = big ? 0 : py - reach / 2;
	g.fillStyle = '#1c232b'; g.fillRect( 0, 0, side, side );
	g.drawImage( chart.picture, left, top, reach, reach, 0, 0, side, side );
	// (Past the first square: the squares loaded since, where the small map reaches them.)
	if ( ! big && outskirts ) for ( const tile of outskirts.ready ) {

		const s = outskirts.side, k = side / reach * chart.scale;
		const x = ( ( tile.dx - s / 2 - chart.west ) * chart.scale - left ) / reach * side, y = ( ( chart.north - tile.dy - s / 2 ) * chart.scale - top ) / reach * side, w = s * k;
		if ( x > side || y > side || x + w < 0 || y + w < 0 ) continue;
		g.drawImage( squareChart( tile ), x, y, w, w );

	}

	// The goal's place, a blue dot: at the edge, on its side, when it's off the map.
	const goal = you.target;
	if ( goal ) {

		const most = side / 2 - 12, x = ( ( goal.east - chart.west ) * chart.scale - left ) / reach * side - side / 2, y = ( ( chart.north - goal.north ) * chart.scale - top ) / reach * side - side / 2;
		const pull = big ? 1 : Math.min( 1, most / Math.max( Math.abs( x ), Math.abs( y ), 1 ) );
		g.beginPath(); g.arc( side / 2 + x * pull, side / 2 + y * pull, 11, 0, Math.PI * 2 );
		g.fillStyle = '#3ec1ff'; g.strokeStyle = '#11161c'; g.lineWidth = 3; g.fill(); g.stroke();

	}

	// The sights, and the way to the one being gone to; and a trip's.
	const put = ( east, north ) => [ ( ( east - chart.west ) * chart.scale - left ) / reach * side, ( ( chart.north - north ) * chart.scale - top ) / reach * side ];
	trips.onMap( g, put, side );
	sights.onMap( g, put, side );

	const cx = ( px - left ) / reach * side, cy = ( py - top ) / reach * side, r = big ? 13 : 15, h = here.heading * Math.PI / 180;
	g.save(); g.translate( cx, cy ); g.rotate( h );
	g.beginPath(); g.moveTo( 0, - r ); g.lineTo( r * 0.72, r * 0.8 ); g.lineTo( 0, r * 0.4 ); g.lineTo( - r * 0.72, r * 0.8 ); g.closePath();
	g.fillStyle = '#ffd60a'; g.strokeStyle = '#11161c'; g.lineWidth = 3; g.stroke(); g.fill();
	g.restore();
	if ( ! big ) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = '700 22px system-ui, sans-serif'; g.fillText( 'N', side - 26, 28 ); }

}

// The simple land's height at a spot (m), wherever it's laid; null where it isn't.
function landUnder( east, north ) {

	if ( ! farLand ) return null;
	const own = heightOn( city?.data?.size && farLand.floor && Math.max( Math.abs( east ), Math.abs( north ) ) < city.data.size[ 0 ] / 2 ? farLand.floor : farLand, east, north );
	return own ?? wideLand?.heightAt( east, north ) ?? null;

}

driver.landUnder = landUnder;

// High up, the ground made simple (wide-land.js): the streets left undrawn and unasked for, and the plain land clear of
// haze and laid out to further off, wherever the ride's got to.
const SEES = { near: camera.near, far: camera.far };
function soar( at, driving, dt ) {

	const falling = !! driver.bailing && ! driver.grounded && ! driver.aircraft?.on;
	const flying = driving && ( !! driver.aircraft?.on || falling ) && ! game.walking && !! farLand && !! outskirts && ! wonder && ! uncover.on && ! sights.on;
	const height = ! flying ? 0 : falling ? Math.max( 0, driver.y - ( landUnder( at.east, at.north ) ?? 0 ) ) : driver.aircraft.height;
	const { high, asking } = soaring.update( { flying, falling, height, speed: at.speed ?? 0, range: DRAW_RANGE, dt } );
	const up = flying ? ( height / DRAW_RANGE - 0.7 ) / 0.35 : 0, clear = Math.min( 1, Math.max( 0, up ) );
	cleared.value = clear * clear * ( 3 - 2 * clear );
	const out = Math.max( Math.abs( at.east ), Math.abs( at.north ) ) > 25000;
	wideLand?.update( { east: at.east, north: at.north, wanted: flying || out } );
	if ( landFloor ) landFloor.visible = high;
	// (Below that height too, going too fast for the streets to be built: past the ones that are.)
	fromAbove?.update( { east: at.east, north: at.north, height, speed: at.speed ?? 0, wanted: flying && ( ! asking || height > DRAW_RANGE * 0.6 ), shown: flying && ( high || ! asking || falling ),
		covered: high ? null : ( east, north, side ) => Math.max( Math.abs( east ), Math.abs( north ) ) < ( city.data.size[ 0 ] + side ) / 2 || outskirts.shown.some( tile => Math.max( Math.abs( tile.dx - east ), Math.abs( tile.dy - north ) ) < ( outskirts.side + side ) / 2 ) } );
	landsEnd.value = wideLand && ( flying || out ) ? wideLand.reach : 1e9;
	// (Under water it's for underwater.js to say how far is seen: the town would show through the sea.)
	if ( wonder || submarine.under ) return;
	// (Nothing's nearer than the ride itself: the depth reaches further for it.)
	const near = high ? 3 : SEES.near, far = high ? wideLand?.reach ?? SEES.far : SEES.far;
	if ( camera.near !== near || camera.far !== far ) { Object.assign( camera, { near, far } ); camera.updateProjectionMatrix(); }

}

// Just for the picture: the first square's own things left out, and the haze out where the land ends, for the sea as for
// the land. (Put back after: other parts go by both.)
const putAway = { things: [], near: 0, far: 0, by: 1 };
function simpler() {

	const { near, far } = scene.fog, by = 1 + cleared.value * Math.max( 0, landsEnd.value / DRAW_RANGE - 1 );
	Object.assign( putAway, { near, far, by: wonder || landsEnd.value > 1e6 ? 1 : by } );
	scene.fog.near *= putAway.by;
	scene.fog.far *= putAway.by;
	if ( ! soaring.state.high || ! city?.group ) return;
	const stays = o => /^(far|water)$/.test( o.name ) || o.children.some( stays );
	( function leave( group ) {

		for ( const o of group.children ) if ( o.visible ) {

			if ( ! stays( o ) ) { o.visible = false; putAway.things.push( o ); } else if ( ! /^(far|water)$/.test( o.name ) ) leave( o );

		}

	} )( city.group );

}

function asBefore() {

	if ( putAway.by !== 1 ) Object.assign( scene.fog, { near: putAway.near, far: putAway.far } );
	putAway.by = 1;
	for ( const o of putAway.things ) o.visible = true;
	putAway.things.length = 0;

}

// Past the built ground before the next square is ready (driven fast at it, or landed on it): held
// at the last spot on built ground, stopped, until it's there.
// (Down from the air on ground that's still to come: held there, on the simple land, not back where it took off.)
const edge = { spot: null, said: 0, aloft: false, down: false };
function holdAtEdge() {

	if ( ! outskirts || ! driver.active || ! city?.data?.size ) return;
	const half = city.data.size[ 0 ] / 2;
	const built = ( Math.abs( driver.east ) < half && Math.abs( driver.north ) < half ) || !! outskirts.under( driver.east, driver.north );
	if ( built && edge.down ) {

		edge.down = false;
		driver.y = Math.max( driver.y, city.heightAt( driver.east, driver.north ) + 0.5 );

	}

	// In the air there's no holding: out of the plane it falls, slower over ground that's still to come, down to that.
	const land = landUnder( driver.east, driver.north ) ?? 0, over = driver.y - land;
	if ( driver.bailing && ! driver.grounded && ! built ) driver.vy = Math.max( driver.vy, - easedFall( over ) );
	if ( built ) { edge.aloft = !! driver.aircraft?.on || edge.aloft && ! driver.grounded; if ( driver.grounded ) edge.spot = { east: driver.east, north: driver.north, y: driver.y }; return; }
	if ( driver.aircraft?.on ) { edge.aloft = true; return; }
	if ( edge.aloft ) {

		if ( over > 1.5 && ! driver.grounded ) return;
		if ( driver.air ) { driver.air = null; hud.setPending?.( null ); }
		Object.assign( driver, { grounded: true, pitch: 0, roll: 0, airTime: 0 } );
		edge.aloft = false;
		edge.down = true;
		edge.spot = { east: driver.east, north: driver.north, y: land };

	}

	if ( ! driver.grounded && ! edge.down || ! edge.spot ) return;
	Object.assign( driver, edge.spot, { speed: 0, vy: 0 } );
	driver.setVelocity?.( 0, 0 );
	const now = performance.now();
	if ( now - edge.said > 4000 ) { edge.said = now; hud.flash?.( 'Loading the next area…' ); }

}

// The big map is a real one where it can be had (worldmap.js: the whole world's streets, to scroll,
// zoom and pick a spot from); the plain chart of the built area stays as what's shown without it.
const world = { map: null, making: null, failed: false, pick: null };
const R_EARTH = 6371008.8;
const whereIs = ( east, north ) => {

	const [ lat0, lon0 ] = city.data.origin, cos = city.data.cos ?? Math.cos( lat0 * Math.PI / 180 );
	// (Flown past the date line, the longitude's brought back.)
	return { lat: lat0 + north / R_EARTH * 180 / Math.PI, lon: wrapLon( lon0 + east / ( R_EARTH * cos ) * 180 / Math.PI ) };

};
const spotOf = ( lat, lon ) => {

	const [ lat0, lon0 ] = city.data.origin, cos = city.data.cos ?? Math.cos( lat0 * Math.PI / 180 );
	// (The short way round from where the place's middle is.)
	return [ wrapLon( lon - lon0 ) * Math.PI / 180 * R_EARTH * cos, ( lat - lat0 ) * Math.PI / 180 * R_EARTH ];

};
// The nearest street point of the built area to a spot, within `reach` m: [ east, north, heading ].
// (Not under a building: the ride would be put on its roof.)
function streetNear( east, north, reach = Infinity ) {

	const clear = roomFor( buildingTest( city?.footprints ) );
	let best = null, least = reach;
	for ( let i = 0; i < ( chart.points?.length ?? 0 ); i += 3 ) {

		const d = Math.hypot( chart.points[ i ] - east, chart.points[ i + 1 ] - north );
		if ( d < least && clear( [ chart.points[ i ], chart.points[ i + 1 ] ], chart.points[ i + 2 ] ) ) { least = d; best = i; }

	}

	return best === null ? null : [ chart.points[ best ], chart.points[ best + 1 ], chart.points[ best + 2 ] ];

}

function showPick( pick ) {

	world.pick = pick;
	$( 'mapgo' ).hidden = ! pick;
	$( 'mapgo' ).textContent = pick ? pick.friend ? `Go to ${ pick.friend }` : ( pick.name ? `Drive here · ${ pick.name }` : 'Drive here' ) : 'Drive here';
	$( 'maphint' ).textContent = world.map ? ( pick ? '' : `${ tapWord() === 'Tap' ? 'Drag' : 'Scroll' } and zoom anywhere · ${ tapWord().toLowerCase() } a spot to pick it` ) : `${ tapWord() } anywhere to go there`;

}

// To the picked spot: put down at once where the ground's already built (on the nearest street if
// one's close), and anywhere else the place is built there.
function goToPick() {

	const pick = world.pick;
	if ( ! pick || ! city ) return;
	toggleChart( false );
	if ( pick.friend ) others.friends.pals.go( pick.friend );
	else goTo( pick );

}

// (reach: how far off a street may be, m. A sight's middle can be a long way into its park.)
// (more: what else its address says, where it's a new place: trips.js's destination.)
function goTo( { lat, lon, name }, reach = 120, more = {} ) {

	const [ east, north ] = spotOf( lat, lon ), half = city.data.size[ 0 ] / 2;
	const inside = Math.abs( east ) < half - 5 && Math.abs( north ) < half - 5;
	if ( inside || outskirts?.under( east, north ) ) {

		// (Not one under a building, where the ride would be put on its roof, unless they all are.)
		const at = streetsAt( east, north ), clear = roomFor( buildingTest( ( outskirts?.under( east, north )?.tile ?? city ).footprints ) );
		const all = at?.lines.around( at.east, at.north, reach ) ?? [], open = all.filter( s => clear( [ s.east, s.north ], s.heading ) ), near = open.length ? open : all, street = near.find( s => s.width >= 5 ) ?? near[ 0 ];
		drive( { at: street ? [ street.east + east - at.east, street.north + north - at.north ] : [ east, north ], heading: street ? street.heading : driver.heading } );
		return;

	}

	buildAt( { lat, lon, name }, more );

}
function buildAt( { lat, lon, name }, more = {} ) {

	hud.flash?.( 'Building it…' );
	const query = new URLSearchParams( { place: `${ lat.toFixed( 5 ) },${ lon.toFixed( 5 ) }`, name: name ? name[ 0 ].toUpperCase() + name.slice( 1 ) : 'Somewhere', go: '1', ride: state.vehicle?.id ?? '', ...more } );
	location.href = `/city/?${ query }`;

}

// A spot picked off the map, or by its latitude and longitude, is called what's round it once that's
// known (sights.js): at the top of the menu, on the board, and in the address, for a link to it.
function named( name ) {

	const { spec } = city;
	if ( ! spec.place || spec.named || ! /^(?:Somewhere|-?[\d.]+, -?[\d.]+)$/.test( spec.name ) ) return;
	spec.named = true;
	spec.name = name.slice( 0, 40 );
	for ( const option of $( 'city' ).options ) if ( option.value === 'place' ) option.textContent = spec.name;
	document.title = `${ spec.name } · City Drive · World Drive`;
	const query = new URLSearchParams( location.search );
	query.set( 'name', spec.name );
	history.replaceState( null, '', `/city/?${ query }` );
	uncover.lit.save();
	uncover.opened();
	hud.flash?.( spec.name );

}

// Your friends driving in City Drive, on the map while it's open (friend-list.js).
let unwatch = null;
function mapFriends() {

	const pals = others.friends?.pals;
	if ( ! world.map || ! pals ) return;
	world.map.friends( pals.friends.map( friend => ( { friend, spot: spotOfFriend( friend, mapFriends ) } ) ).filter( ( { spot } ) => spot?.city ).map( ( { friend, spot } ) => ( { name: friend.name, lat: spot.lat, lon: spot.lon, where: spot.by?.name ?? '' } ) ) );
	// (Picked, and gone since.)
	if ( world.pick?.friend && ! pals.friends.some( friend => friend.name === world.pick.friend && friend.room ) ) showPick( null );

}

function toggleChart( open = $( 'bigmap' ).hidden ) {

	if ( ! game.here() ) open = false;
	$( 'bigmap' ).hidden = ! open;
	chart.time = 0;
	trips.show( false );
	unwatch?.();
	unwatch = open ? others.friends?.pals?.watch( mapFriends ) ?? null : null;
	if ( ! open ) return;
	mapFriends();
	world.map?.clear();
	showPick( null );
	if ( world.failed || ! city?.data?.origin || new URLSearchParams( location.search ).get( 'worldmap' ) === '0' ) return;
	const half = city.data.size[ 0 ] / 2;
	const here = () => ( { ...whereIs( ( game.here() ?? driver ).east, ( game.here() ?? driver ).north ), heading: ( game.here() ?? driver ).heading, area: [ [ - half, - half ], [ half, - half ], [ half, half ], [ - half, half ] ].map( ( [ e, n ] ) => { const at = whereIs( e, n ); return [ at.lon, at.lat ]; } ) } );
	if ( world.map ) { world.map.show( here() ); trips.onOpen(); return; }
	$( 'worldmap' ).hidden = false;
	world.making ??= import( './worldmap.js' ).then( m => m.createWorldMap( { holder: $( 'worldmap' ), onPick: pick => { if ( ! trips.picking ) return showPick( pick ); world.map.clear(); trips.pick( pick ); } } ) ).then( made => {

		world.map = made;
		mapFriends();
		$( 'bigchart' ).hidden = true;
		showPick( null );
		if ( ! $( 'bigmap' ).hidden && city ) { made.show( here() ); trips.onOpen(); }

	} ).catch( err => {

		// No map to be had (offline, or its tiles refused): the plain chart, as before.
		// (Tried again the next time the map is opened, a minute on.)
		world.failed = true;
		world.making = null;
		setTimeout( () => { world.failed = false; }, 60000 );
		$( 'worldmap' ).hidden = true;
		console.warn( 'City Drive: no world map', err?.message ?? err );

	} );

}

$( 'map' ).addEventListener( 'click', () => toggleChart( true ) );
$( 'mapclose' ).addEventListener( 'click', () => toggleChart( false ) );
$( 'mapgo' ).addEventListener( 'click', goToPick );
$( 'maproute' ).addEventListener( 'click', () => { const { pick } = world; world.map?.clear(); showPick( null ); trips.show( true, pick && { ...pick, name: pick.friend ?? ( pick.name ? `Spot ${ /^near /.test( pick.name ) ? '' : 'in ' }${ pick.name }` : 'Spot on the map' ) } ); } );
$( 'bigmap' ).addEventListener( 'click', e => { if ( e.target === $( 'bigmap' ) ) toggleChart( false ); } );
$( 'bigchart' ).addEventListener( 'click', e => {

	const box = e.currentTarget.getBoundingClientRect();
	const east = chart.west + ( e.clientX - box.left ) / box.width * chart.span, north = chart.north - ( e.clientY - box.top ) / box.height * chart.span;
	if ( trips.picking ) return trips.pick( { ...whereIs( east, north ), name: null } );
	const street = streetNear( east, north );
	toggleChart( false );
	if ( street ) drive( { at: [ street[ 0 ], street[ 1 ] ], heading: street[ 2 ] } );

} );
window.addEventListener( 'keydown', e => {

	if ( e.code === 'KeyM' && ! e.repeat && ! e.metaKey && ! e.ctrlKey && game.here() ) toggleChart();
	if ( e.code === 'Escape' && ! $( 'bigmap' ).hidden ) toggleChart( false );
	if ( e.code === 'Enter' && ! $( 'bigmap' ).hidden && world.pick ) goToPick();

} );

// Keeping it smooth (quality.js): what's given up, in order, when the frames come too slowly.
// ?quality=high keeps everything on. A computer takes steps down only (under about 45 frames a
// second); a phone starts one down (1.5 pixels a point), goes both ways and remembers.
const drawTo = ( near, far ) => {

	DRAW_RANGE = far;
	fogBase.near = scene.fog.near = near;
	fogBase.far = scene.fog.far = far;
	if ( wonder ) clearAir( true );

};
// A big city's towers as they show from all round it (far-towers.js), once the land they stand on is known. ?skyline=0: none.
function standTowers( built, data ) {

	const [ lat0, lon0 ] = data.origin, of = farCityAt( lat0, lon0 );
	if ( ! of || data.wonder || lastPage.kills || typeof DecompressionStream === 'undefined' || new URLSearchParams( location.search ).get( 'skyline' ) === '0' ) return;
	readBlocks( towersFile( of.id ) ).then( async ( { blocks } ) => {

		if ( hillsFor !== built || ! farLand ) return;
		const { columns, rows, spacing, west, north: top, heights } = farLand;
		const towers = createFarTowers( { city: of, blocks, lat0, lon0, small: touch, ground: ( east, north ) => Math.max( 0, heights[ Math.max( 0, Math.min( rows - 1, Math.round( ( top - north ) / spacing ) ) ) * columns + Math.max( 0, Math.min( columns - 1, Math.round( ( east - west ) / spacing ) ) ) ] ) } );
		await arrivals.ready( { traverse: fn => towers.meshes.forEach( fn ) }, async () => true, { shadersOnly: true } ).catch( () => {} );
		if ( hillsFor !== built ) return towers.dispose();
		scene.add( ...towers.meshes );
		farTowers = towers;

	} ).catch( err => console.warn( 'City Drive: no far towers', err?.message ?? err ) );

}

// The far city's plain blocks (skyline.js), with the haze that lets them be seen.
function showSkyline( on ) {

	skylineOff = ! on;
	if ( ! skyline || wonder ) return;
	skyline.off = skylineOff;
	if ( on ) closing.set( 0.68, skyline.reach / DRAW_RANGE );
	else closing.set( 1, 1 );

}

const showGrass = on => { if ( city?.grass ) city.grass.mesh.visible = on; };
const COMPUTER_STEPS = [
	{ name: 'pixels', down: () => resize( 1.25 ) },
	// The city mirrored in the water (water.js): the sky alone is left in it.
	// And the finishing pass's dear parts (contact shading, sun rays, the lamps' glow).
	{ name: 'look', down() {

		lookPlain = true;
		look?.lighter();

	} },
	// The grass round the camera.
	{ name: 'grass', down: () => showGrass( false ) },
	{ name: 'plain', down: () => resize( 1 ) },
	// (Not castShadow: without it every material needs another shader, all made at once in one long freeze.
	// None of these steps may change what a material's shader is.)
	{ name: 'shadows', down() {

		nearShadows = false;
		renderer.shadowMap.autoUpdate = false;
		lights.sun.shadow.intensity = 0;

	} },
	{ name: 'skyline', down: () => showSkyline( false ) },
	{ name: 'range', down: () => drawTo( 450, Math.min( DRAW_RANGE, 1200 ) ) },
	// The towers' long shade (shade.js), last: it's cheap, and does the most for the look.
	{ name: 'shade', down: () => shade.lighter() },
];
const PHONE_STEPS = [
	{ name: 'sharp', down: () => resize( 1.5 ), up: () => resize( 2 ) },
	{ name: 'pixels', down: () => resize( 1.25 ), up: () => resize( 1.5 ) },
	{ name: 'grass', down: () => showGrass( false ), up: () => showGrass( true ) },
	{ name: 'skyline', down: () => showSkyline( false ), up: () => showSkyline( true ) },
	{ name: 'range', down: () => drawTo( 300, 750 ), up: () => drawTo( 450, 1100 ) },
	{ name: 'plain', down: () => resize( 1 ), up: () => resize( 1.25 ) },
];
// (A computer's is kept a week, so the next visit starts smooth and a faster one's found out in time.)
const QUALITY_KEPT = touch ? 'world-drive.city-quality' : 'world-drive.city-quality-computer', WEEK = 7 * 86400000;
const keptOnComputer = () => {

	try {

		const { level, at } = JSON.parse( localStorage.getItem( QUALITY_KEPT ) );
		return Date.now() - at < WEEK && level > 0 ? Math.min( COMPUTER_STEPS.length, level ) : 0;

	} catch { return 0; }

};
// (A picture that didn't fit in memory isn't tried again: picture-size.js.)
const floor = touch ? createFloor( { store: { getItem: key => localStorage.getItem( key ), setItem: ( key, value ) => localStorage.setItem( key, value ) }, steps: PHONE_STEPS.length } ) : null;
if ( lastPage.killed && ! lastPage.opening ) floor?.lower();
const plainlyHigh = navigator.webdriver || params.get( 'quality' ) === 'high';
const quality = createQuality( {
	steps: touch ? PHONE_STEPS : COMPUTER_STEPS, up: touch, best: floor?.get() ?? 0, start: touch ? 1 : plainlyHigh ? 0 : keptOnComputer(), fewest: touch ? 50 : 45,
	store: {
		get() { try { return localStorage.getItem( QUALITY_KEPT ); } catch { return null; } },
		set( level ) { try { localStorage.setItem( QUALITY_KEPT, touch ? level : JSON.stringify( { level, at: Date.now() } ) ); } catch { /* private mode */ } },
	},
	say: text => console.info( `City Drive: ${ text }` ),
} );
// (Not for the tests' software renderer, which is slow whatever's drawn.)
quality.off = plainlyHigh;
if ( touch && params.get( 'quality' ) === 'high' ) quality.set( 0 );
else if ( touch && lastPage.killed ) quality.set( Math.max( 3, quality.level ) );
// (Half of iPhones start lighter, as a trial: trial.js.)
const trial = trialArm( { system: systemOf( { agent: navigator.userAgent, touches: navigator.maxTouchPoints } ), storage: ( () => { try { return localStorage; } catch { return null; } } )() } );
const countTrial = what => { if ( trial ) stats.add( 'city_trial', `${ trial } ${ what }` ); };
if ( trial === 'light' && ! plainlyHigh ) quality.set( Math.max( LIGHT_STEPS, quality.level ) );

// Which system, and how long the page had been open (stats-protocol.js's city_crash_after).
function countCrash( what, seconds ) {

	stats.once( 'city_crash_after', `${ systemOf( { agent: navigator.userAgent, touches: navigator.maxTouchPoints } ) } ${ what } ${ livedBucket( seconds ) }` );

}

// The 3D lost (graphics-lost.js): say so, and carry on from the same spot in a fresh page, a step or
// two lighter.
const spotNow = () => {

	const here = game.here();
	if ( ! here || ! city ) return { waiting: city?.spec.id ?? $( 'city' ).value };
	// (east, north: as the address's &at= counts them, from the place it asks for.)
	const asked = city.data.asked ?? [ 0, 0 ];
	return { ...whereIs( here.east, here.north ), east: here.east - asked[ 0 ], north: here.north - asked[ 1 ], heading: here.heading, place: city.data.id === 'place', city: city.spec.id, name: city.spec.name, ride: state.vehicle?.id, inside: Math.max( Math.abs( here.east ), Math.abs( here.north ) ) < city.data.size[ 0 ] / 2 - 60 };

};
keepSpot( { storage: tabStore, where: spotNow } );
if ( lastPage.killed ) {

	wentWrong( 'page_killed', { once: true } );
	if ( lastPage.lived !== null ) countCrash( 'closed', lastPage.lived );
	if ( lastReached ) stats.once( 'city_killed_at', `${ systemOf( { agent: navigator.userAgent, touches: navigator.maxTouchPoints } ) } ${ lastReached }` );
	stats.once( 'city_killed_while', lastPage.opening ? 'opening' : 'driving' );
	countTrial( 'closed' );
	if ( lastReached === 'first look' ) countTrial( 'closed first look' );
	// (Closed a second time in the one tab: the smaller square didn't fit either.)
	if ( lastPage.kills > 1 ) stats.once( 'city_killed_while', 'again' );
	console.warn( 'City Drive: the last page here was closed by the browser', lastPage.kills );

}
watchGraphics( renderer.domElement, {
	where: () => { const here = spotNow(); return here.waiting ? null : here; },
	small: touch,
	lost( away ) {

		wentWrong( 'graphics_lost', { once: true } );
		countCrash( 'graphics', performance.now() / 1000 );
		countTrial( 'lost' );
		stats.once( 'city_lost_while', away ? 'away' : view.opening || window.cityLoad?.active || ! city ? 'opening' : 'driving' );
		if ( ! away ) floor?.lower();

	},
	lighter: () => { if ( touch ) try { localStorage.setItem( QUALITY_KEPT, Math.min( PHONE_STEPS.length, Math.max( 3, quality.level + 1 ) ) ); } catch { /* private mode */ } },
} );

function resize( ratio ) {

	if ( ratio ) drawnAt = ratio;
	// (The same again is left be: setting it would have the browser make a second picture beside the first.)
	const now = ratioOf( drawnAt ), sized = renderer.getSize( sizeNow ).x === window.innerWidth && sizeNow.y === window.innerHeight;
	if ( sized && renderer.getPixelRatio() === now ) return;
	if ( renderer.getPixelRatio() !== now ) renderer.setPixelRatio( now );
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	if ( ! sized ) renderer.setSize( window.innerWidth, window.innerHeight );
	look?.setSize( window.innerWidth, window.innerHeight );

}

// On the water the ride turns into a boat (and back into itself once it's down on dry land:
// afloat.js): its own model is hidden and a cruiser from the harbour's boats rides in its place, with
// a wake by its speed.
const float = Object.assign( createAfloat(), { boat: null, bob: 0 } );
// The water the ride's over: { kind: 'lake' (a lake or pond up where its ground is) or 'sea', level (m), ground: that
// square's, in the city's own metres }.
const shifted = new WeakMap();
function waterAt( east, north ) {

	const out = outskirts?.under( east, north ), own = out ? out.tile.ground : city.data.ground;
	const at = out ?? { east, north };
	const pond = !! own?.kinds && inPond( own, at.east, at.north ) && ! ( out ? outskirts.roadsNear( east, north, - 1 ) : city.roadsNear?.( east, north, - 1 ) );
	let ground = own;
	if ( out && own ) {

		if ( ! shifted.has( own ) ) shifted.set( own, { ...own, west: own.west + out.tile.dx, north: own.north + out.tile.dy } );
		ground = shifted.get( own );

	}

	const land = ( out ? outskirts.heightAt( east, north ) : null ) ?? city.heightAt( east, north );
	return { kind: pond ? 'lake' : 'sea', level: pond ? land : 0, land, ground };

}
function afloat( dt ) {

	const entry = state.entry;
	if ( ! entry || ! driver.active || ! city?.harbour || submarine.on ) return;
	float.boat ??= city.harbour.boat();
	const boat = float.boat;
	if ( ! boat ) return;
	// (Flooded, as high as the flood is: deep enough, and not up on a bridge over it.)
	const { kind, land } = waterAt( driver.east, driver.north ), flooded = flooding.depth > ( float.on ? 0.65 : 0.85 ) && driver.y < land + flooding.depth + 0.6;
	if ( float.update( dt, { grounded: driver.grounded, y: driver.y, ground: land, flooded, under: !! below.state.zone, pond: kind === 'lake' } ) ) {

		hud.flash?.( float.on ? 'Boat mode' : 'Back on land' );
		if ( float.on ) game.sfx?.play( 'splash' );

	}

	if ( boat.mesh.parent !== entry.pivot ) {

		// (The pivot's forward is -z, and it carries the ride's own scale.)
		entry.pivot.add( boat.mesh );
		boat.mesh.rotation.y = Math.PI;

	}

	const content = entry.pivot.children[ 0 ];
	if ( content !== boat.mesh ) content.visible = ! float.on;
	boat.mesh.visible = float.on;
	if ( ! float.on ) return;
	// (Off the water, on a hop or as a plane, it leaves no wake and doesn't bob.)
	const wet = driver.grounded;
	if ( wet ) float.bob += dt;
	const fast = Math.min( 1, Math.abs( driver.speed ) / 30 );
	// (A boat to the ride's own size, so the chase camera frames it as it does the ride.)
	boat.mesh.scale.setScalar( Math.min( 7, Math.max( 3.2, ( driver.length || 4 ) * 1.5 ) ) / boat.long / ( entry.state.scale || 1 ) );
	boat.mesh.position.set( 0, Math.sin( float.bob * 1.6 ) * 0.05, - 0.18 * boat.long * boat.mesh.scale.x );
	boat.mesh.rotation.x = - fast * 0.07;
	// (At sea its wake is in the water itself, water.js: the flat foam is for a lake up at its own height, or a flood.)
	const rolls = kind === 'sea' && ! flooded;
	boat.wake.visible = wet && ! rolls && Math.abs( driver.speed ) > 0.5;
	boat.wake.scale.set( boat.beam * ( 1.6 + fast * 5 ), 1, boat.long * 0.6 + fast * 60 );
	boat.mesh.rotation.z = 0;
	if ( ! rolls || ! wet ) return;
	// It rides the waves, and the wakes of the boats it crosses: up and down, its bow and its side with the water.
	const scale = entry.state.scale || 1;
	const x = - driver.east, z = driver.north, way = entry.pivot.getWorldDirection( bow ).negate();
	const long = Math.max( 2, boat.long * boat.mesh.scale.x * scale * 0.4 ), wide = long * 0.45;
	const at = ( ahead, right ) => seaLift( x + way.x * ahead - way.z * right, z + way.z * ahead + way.x * right, 'ride' );
	const fore = at( long, 0 ), aft = at( - long, 0 ), port = at( 0, - wide ), starboard = at( 0, wide );
	boat.mesh.position.y += ( at( 0, 0 ) * 2 + fore + aft + port + starboard ) / 6 / scale;
	boat.mesh.rotation.x += Math.atan2( fore - aft, long * 2 );
	boat.mesh.rotation.z = - Math.atan2( starboard - port, wide * 2 );

}
const bow = new Vector3();

const stormButton = Object.assign( document.createElement( 'button' ), { type: 'button', id: 'storm', hidden: true, title: 'A storm, and the big sea that comes with it (N changes the weather)' } );
document.body.append( stormButton );
stormButton.addEventListener( 'click', () => { weather.pick( weather.id === 'storm' ? 'clear' : 'storm' ); showWeather(); sayChip( 'weather' ); stormButton.blur(); } );

let heaved = 0;
// The sea's waves with the boats on it (water.js, swell.js): the boats going leave wakes, and all of them ride
// what's there. Big ships hardly stir.
function waves() {

	// (On the water, a button for the storm and its big waves.)
	const offered = float.on && driver.active && ! submarine.on && weather.id !== 'live';
	if ( stormButton.hidden === offered ) stormButton.hidden = ! offered;
	const label = weather.id === 'storm' ? 'Calm the sea' : 'Storm';
	if ( stormButton.textContent !== label ) stormButton.textContent = label;
	if ( ! city?.sea ) return;
	// (The eye rides the waves most of the way with the boat, and stays out of them.)
	if ( float.on && driver.active && ! submarine.on && waterAt( driver.east, driver.north ).kind === 'sea' ) {

		const was = camera.position.y;
		camera.position.y = Math.max( was + seaLift( - driver.east, driver.north, 'ride' ) * 0.6, city.sea.position.y + seaLift( camera.position.x, camera.position.z ) + 1.2 );
		heaved = camera.position.y - was;

	}
	const going = [ ...city.harbour?.movers ?? [], ...city.ferries?.boats ?? [] ].filter( b => b.mesh.visible && b.mesh.parent.visible );
	const boat = float.boat, scale = state.entry?.state.scale || 1;
	const riding = float.on && boat && driver.active && ! submarine.on && ! flooding.deep && waterAt( driver.east, driver.north ).kind === 'sea';
	const ride = riding && driver.grounded ? { x: - driver.east, z: driver.north, speed: driver.speed, beam: boat.beam * boat.mesh.scale.x * scale } : null;
	const inWater = seaWakes( ride, going.map( b => ( { key: b, x: b.mesh.position.x, z: b.mesh.position.z, speed: b.speed, beam: b.beam } ) ), camera.position );
	for ( const b of going ) {

		b.wake.visible = ! inWater.has( b ) && b.speed > 1;
		const { x, z } = b.mesh.position;
		if ( Math.hypot( x - camera.position.x, z - camera.position.z ) > 600 ) continue;
		// (Its bow is +z, turned by its heading.)
		const sin = Math.sin( b.mesh.rotation.y ), cos = Math.cos( b.mesh.rotation.y ), half = b.long * 0.4;
		const fore = seaLift( x + sin * half, z + cos * half, b ), aft = seaLift( x - sin * half, z - cos * half, b );
		const share = Math.min( 1, 18 / b.long );
		b.mesh.position.y += ( fore + aft ) / 2 * share;
		b.mesh.rotation.x -= Math.atan2( fore - aft, half * 2 ) * share;
		b.mesh.updateMatrixWorld( true );

	}

}

// Under the water in it (submarine.js): P, or the Dive button, wherever it's deep enough.
const submarine = createSubmarine( { scene, camera, driver, hud, sky, float, city: () => city, here: () => waterAt( driver.east, driver.north ), loader: models.loader, ready: them => arrivals.ready( them, breath ), small: touch, onDive: () => stats.once( 'city', 'dive' ) } );
game.dive = () => submarine.toggle();

let placed = false, still = 0;
function countDriving( dt ) {

	// (Where, too, as the main game's drop-ins are: its cell about a kilometre across, no closer.)
	if ( ! placed && city?.data.origin ) {

		placed = true;
		const { lat, lon } = whereIs( driver.east, driver.north );
		stats.dropped( 'earth', lat, lon );

	}

	still = Math.abs( driver.speed ) > 0.5 ? 0 : still + dt;
	stats.once( 'city', 'driving' );
	stats.add( 'city', 'play', dt );
	const before = inCity.driven;
	inCity.drove( dt );
	for ( const step of [ ...droveSteps( before, inCity.driven ), ...droveSteps( before, inCity.driven, CITY_DROVE ) ] ) stats.once( 'city', step );

}

// The small things shown only near the camera (yards, parked cars, benches, roof fans...): tens of
// thousands of little squares of them in a big city, so a part of them is looked through each frame,
// in turn, and all of them at once when the camera's jumped (or something's been knocked about).
// The middle of a building, [ east, north ].
function middleOf( { p } ) { return p.reduce( ( sum, v ) => [ sum[ 0 ] + v.x / p.length, sum[ 1 ] + v.y / p.length ], [ 0, 0 ] ); }

// Where a shopping plaza's sign stands, and whose names are on it (plaza-signs-plan.js).
function plazaSignsOf( lots, shops, built, data, { trades, small, taken } ) {

	if ( ! lots.length || ! shops?.length ) return [];
	try {

		const streets = [], inBuilding = buildingTest( built.footprints ), onRoad = roadGrid( data ), tower = buildingTest( Object.assign( built.footprints.filter( f => f.top - f.foot > 13 ), { decks: built.footprints.decks } ) );
		for ( const [ line, wide, kind, over ] of data.roads ) if ( kind !== 'path' && ! Array.isArray( over ) && wide >= 5.5 ) for ( let i = 0; i + 3 < line.length; i += 2 ) streets.push( [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10, wide / 2 ] );
		return planPlazaSigns( lots.map( flat => { const ring = []; for ( let i = 0; i + 1 < flat.length; i += 2 ) ring.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] ); return ring; } ), shops, {
			streets, lie: built.heightAt, half: Math.max( ...data.size ) / 2 - 20, most: small ? 14 : 60, high: ( e, n ) => tower( e, n ) ? 20 : 5,
			free: ( e, n ) => ! inBuilding( e, n ) && ! onRoad( e, n, 0.3 ) && ! taken( e, n ),
			signs: ( trades?.list ?? [] ).filter( one => one.kind === 'market' || one.kind === 'dealer' ).map( ( { at, out, room } ) => [ at[ 0 ] + out[ 0 ] * Math.min( room, 16 ), at[ 1 ] + out[ 1 ] * Math.min( room, 16 ) ] ),
		} );

	} catch ( err ) { console.warn( 'City Drive: no plaza signs', err ); return []; }

}

const NEAR_THINGS = [ [ 'extras', 'district', 'models' ], [ 'streetlife', 'features', 'shops', 'kerb' ], [ 'gardens', 'rooftops', 'fronts', 'entries', 'warehouseDoors', 'wagons', 'truckYards', 'homeYards', 'lotThings', 'mailBoxes', 'roadSigns', 'beach', 'soundWalls', 'ranges', 'rocks', 'golfThings', 'settlers', 'oilWells', 'quarries', 'zoo', 'racecourse', 'works', 'power', 'worship', 'grounds', 'stands', 'platforms', 'sheds', 'services', 'trades', 'plazaSigns', 'openRoofs', 'gates', 'exitSigns', 'plots', 'poles', 'catenary', 'statues', 'windmills', 'bulk', 'landings', 'breakwaters', 'weirs' ], [ 'streams', 'ditches', 'elevated', 'overpasses' ] ];
const nearLast = { of: null, turn: 0, at: new Vector3(), knocked: 0 };
function showNear() {

	if ( ! city ) return;
	const at = camera.position, knocked = city.smash?.version ?? 0;
	const all = nearLast.of !== city || nearLast.at.distanceToSquared( at ) > 20 * 20 || nearLast.knocked !== knocked;
	nearLast.of = city;
	nearLast.knocked = knocked;
	nearLast.at.copy( at );
	const turn = nearLast.turn = ( nearLast.turn + 1 ) % NEAR_THINGS.length;
	for ( const [ i, names ] of NEAR_THINGS.entries() ) if ( all || i === turn ) for ( const name of names ) city[ name ]?.update( at );

}
// Your level, coins, name and account, City Drive's leaderboard, the way back to the globe and the
// goals (you.js): the main game's own, and none of them in the way of driving.
const you = createYou( { scene, camera, driver, hud, chase, game, ride: () => state, city: () => city, vehicles: () => everyRide, whereIs, streets: () => chart.of === city ? chart.points : null, stats, resume: () => resume(), quiet: () => sights.busy || trips.on, workshop: () => workshop, areaNow: () => uncover.area, together: () => others.together, onWho: () => others.rehello(), partyNow: () => others.party } );
you.onRides( refreshRides );
// Uncover the Earth (uncover.js): the streets you've driven stay lit, on the road, on the small map and
// in the city from above (U).
const uncover = createUncover( { renderer, scene, camera, driver, hud, game, small: touch, city: () => city, outskirts: () => outskirts, whereIs, afloat: () => float.on, resume: () => resume(), stats, boards: you.streetBoards, high: () => soaring.state.high } );
// The real pipes under the street, where a city's published them (pipes.js): J, or the Below chip.
const pipes = createPipes( { renderer, scene, camera, driver, game, hud, small: touch, city: () => city, whereIs, spotOf, busy: () => uncover.on || sights.on || !! below.state.eye?.roofed, stats } );
// The insides of the buildings the ram goes into (insides.js).
const insideTests = new WeakMap(), footprintsAt = of => insideTests.get( of ) ?? insideTests.set( of, buildingTest( of ) ).get( of );
const insides = createInsides( { scene, small: touch,
	of( east, north ) {

		const out = outskirts?.under( east, north ), list = out ? out.tile.footprints : city?.footprints;
		return list ? { all: footprintsAt( list ).of( out?.east ?? east, out?.north ?? north ), dx: out?.tile.dx ?? 0, dy: out?.tile.dy ?? 0 } : null;

	},
	heightAt: ( east, north ) => outskirts?.heightAt( east, north ) ?? city.heightAt( east, north ),
	colliders: grounds,
	onStreet: ( east, north ) => outskirts?.under( east, north ) ? outskirts.roadsNear( east, north, 0 ) : !! city.roadsNear?.( east, north, 0 ),
	trades( f, dx, dy ) {

		const [ { x, y } ] = f.p, out = outskirts?.under( x + dx, y + dy ), { fronts = [] } = ( out ? out.tile.near?.shops : city.shops ) ?? {};
		return fronts.some( ( { at: [ e, n ], out: [ oe, on ] } ) => Math.abs( e - x ) < 200 && Math.abs( n - y ) < 200 && insideRing( f.p, e - oe * 0.6, n - on * 0.6 ) );

	},
	onHit: scoreHit,
	ready: meshes => arrivals.ready( { traverse: fn => meshes.forEach( fn ) }, breath, { shadersOnly: true } ).catch( err => console.warn( 'City Drive: shaders not readied', err?.message ?? err ) ),
} );
// The Workshop (workshop.js): what's smashed builds a bull bar, a bulldozer blade, a ram that goes
// through buildings, and ramps.
const workshop = createWorkshop( {
	driver, hud, damage, game, stats, scene, ride: () => state, city: () => city, colliders: grounds, outskirts: () => outskirts, groundAt, afloat: () => float.on, resume: () => resume(),
	built( east, north ) {

		const out = outskirts?.under( east, north );
		return out ? footprintsAt( out.tile.footprints )( out.east, out.north ) : footprintsAt( city.footprints )( east, north );

	},
	insides,
	onBuilt: () => you.built(),
	onWall: () => { stats.once( 'city', 'through' ); scoreHit( 'Through a building', 150 ); },
} );
indoors = { insides, workshop };
// How a bad one looks: wings and bits off it, fireballs, rolling over (crashes.js).
const crashes = createCrashes( {
	scene, driver, small: touch, ride: () => state.entry?.pivot, sfx: ( name, level ) => game.sfx?.play( name, level ), afloat: () => float.on,
	hurt: () => damage.state.wrecked > 0 ? 1 : damage.state.car, ready: object => arrivals.ready( object, breath ),
	calm: () => ! driver.motion || matchMedia( '(prefers-reduced-motion: reduce)' ).matches, indoors: () => !! insides.state.inside,
	floorAt( x, z ) {

		const { inside } = insides.state;
		return inside?.storey && insideRing( inside.p, - x, z ) ? inside.floor : outskirts?.heightAt( - x, z ) ?? city?.heightAt( - x, z ) ?? 0;

	},
} );
// The doors somebody on foot goes in by (doors.js).
const doors = createDoors( { scene, insides, colliders: grounds, small: touch, groundAt: ( e, n, from ) => groundAt( e, n, from )?.y ?? null, toast: text => game.toast( text, 3500 ),
	square( east, north ) {

		const out = outskirts?.under( east, north ), list = out ? out.tile.footprints : city?.footprints;
		return list ? { list, dx: out?.tile.dx ?? 0, dy: out?.tile.dy ?? 0, shops: ( out ? out.tile.near?.shops : city.shops )?.fronts ?? [] } : null;

	},
	blocked: ( east, north ) => { const out = outskirts?.under( east, north ), list = out ? out.tile.footprints : city?.footprints; return !! list && footprintsAt( list )( out?.east ?? east, out?.north ?? north ); },
	road: ( east, north, within ) => outskirts?.under( east, north ) ? outskirts.roadsNear( east, north, within ) : !! city.roadsNear?.( east, north, within ),
} );
// The real places round you, a look at them (I), and the way there (sights.js).
const sights = createSights( { scene, camera, driver, hud, game, city: () => city, outskirts: () => outskirts, whereIs, spotOf, streetsAt, afloat: () => float.on, goTo, named, resume: () => resume(), stats, later: () => workshop.store.lent || trips.on, onGuide: () => trips.stop(), deeds: you.deeds } );
// Directions from one place to another, anywhere (trips.js).
const trips = createTrips( { scene, camera, driver, hud, game, city: () => city, outskirts: () => outskirts, streets: () => sights.ways, whereIs, spotOf, afloat: () => float.on, goTo, buildAt, map: () => world.map, openMap: open => toggleChart( open ), onStart: () => sights.stop(), stats, visit: () => you.visit } );
// The others driving here, their cars, and driving with friends (others.js): once the visit's known.
const others = createOthers( {
	scene, camera, driver, loader: models.loader, vehicles: everyRide, small: touch, whereIs, spotOf, grounds, blocks, stats, drive, buildAt, pickName: you.pickName,
	name: () => city?.spec.name, ride: () => state, mode: () => game.here() ? 'driving' : 'paused',
	groundAt: ( east, north ) => outskirts?.heightAt( east, north ) ?? city?.heightAt( east, north ),
	built: ( east, north ) => Math.max( Math.abs( east ), Math.abs( north ) ) < city.data.size[ 0 ] / 2 - 5 || !! outskirts?.under( east, north ),
	shown: () => !! city && ! view.opening && ! uncover.on && ! sights.on,
	async ready( pivot ) {

		shine.dress( pivot );
		if ( shadows ) pivot.traverse( o => { if ( o.isMesh ) o.castShadow = true; } );
		await arrivals.ready( pivot, breath ).catch( err => console.warn( 'City Drive: shaders not readied', err?.message ?? err ) );

	},
} );
you.start().catch( err => console.warn( 'City Drive: no account', err?.message ?? err ) ).then( () => others.start( { visit: you.visit, config: you.config, player: () => you.board?.player ?? null } ) );

const timer = new Timer();
const ahead = new Vector3();
// The stair under the car, in the first square or one further out: stairs-plan.js finds it in each square's own list.
const stairFinders = new WeakMap(), onStairs = stairWatch();
const stairAt = ( east, north ) => {

	const out = outskirts?.under( east, north ), flights = out ? out.tile.stairs : city?.data.stairs;
	if ( ! flights?.length ) return null;
	if ( ! stairFinders.has( flights ) ) stairFinders.set( flights, stairsUnder( flights ) );
	const on = stairFinders.get( flights )( out?.east ?? east, out?.north ?? north );
	return on && { ...on, flight: flights[ on.flight ] };

};
const onFootAt = () => { const { onFoot } = game; return onFoot.active ? { east: - onFoot.position.x, north: onFoot.position.z, y: onFoot.position.y } : null; };
// (A part that fails is left out of its frame, and the rest go on: hold-up.js.)
const guard = createGuard( name => { wentWrong( 'script_failed', { once: true } ); stats.once( 'city_failed_part', name ); } );
renderer.setAnimationLoop( time => {

	timer.update( time );
	const raw = timer.getDelta();
	// A run of the loading game being finished before the cover's lifted: it all waits.
	if ( window.cityLoad?.holding ) return;
	// (Not while the city's loading or a tab's been away: those aren't the graphics card's doing.)
	quality.watch( raw, ! city || document.hidden || uncover.on || sights.on || pipes.on );
	// (Slowed for a moment in the worst of a crash.)
	const dt = Math.min( raw, 0.1 ) * ( driver.active ? crashes.pace( Math.min( raw, 0.1 ) ) : 1 );
	const { east, north } = driver;
	guard( 'steering stick', () => steerStick.update() );
	guard( 'gamepad', () => gamepad.update( dt ) );
	guard( 'ground', () => feelGround() );
	if ( driver.active ) {

		// (The eye's ride on the waves is taken off again before the chase camera moves on from where it was.)
		camera.position.y -= heaved;
		heaved = 0;
		guard( 'driver', () => driver.update( dt ) );
		guard( 'jumps', hearJumps );
		guard( 'count', () => countDriving( dt ) );

	}

	if ( thrownBack ) {

		if ( driver.active && driver.speed === 0 && driver.grounded && damage.state.wrecked <= 0 ) driver.setVelocity( thrownBack.east * thrownBack.speed, thrownBack.north * thrownBack.speed );
		thrownBack = null;

	}

	guard( 'workshop', () => workshop.update( camera, dt ) );
	guard( 'insides', () => { if ( ! city ) return; insides.update( dt, driver, { east, north }, { ram: !! driver.power?.through, walker: onFootAt() } ); if ( driver.active ) insides.look( camera ); doors.update( dt, onFootAt() ); } );
	guard( 'models', () => models.update( dt ) );
	guard( 'halls', () => { const call = updateHalls( dt, { scene, camera, ride: driver.active ? driver : null } ); if ( call ) hud.flash?.( call ); } );
	guard( 'rides', () => turnThings( dt, scene, camera ) );
	guard( 'below', () => below.update( dt, game.here(), camera, undergrounds(), city?.marks?.children ) );
	guard( 'game', () => game.update( dt ) );
	guard( 'uncover', () => { if ( uncover.on ) uncover.look( dt ); } );
	guard( 'sights', () => { if ( sights.on ) sights.look( dt ); } );
	guard( 'wind', () => updateWind( dt, driver.wind ) );
	guard( 'grass', () => { city?.grass?.over( outskirts?.lawn( - camera.position.x, camera.position.z ) ?? null ); city?.grass?.update( camera ); } );
	guard( 'signs', () => city?.signs?.update( time / 1000 ) );
	guard( 'airport', () => city?.airport?.update( camera.position, driver.wind ) );
	if ( touch && city?.props ) city.props.reach.far = DRAW_RANGE * 0.73;
	guard( 'props', () => city?.props?.update( camera, driver, dt, east, north ) );
	guard( 'smash', () => city?.smash?.update( driver, dt, east, north ) );
	guard( 'hits', () => payHits() );
	camera.getWorldDirection( ahead );
	guard( 'police', () => chase.update( dt, { e: - ahead.x, n: ahead.z } ) );
	guard( 'you', () => you.update( dt ) );
	guard( 'coach', () => coach.update() );
	guard( 'crashes', () => crashes.update( dt ) );
	// Walls scraped along leave scuffs; the car smokes as it's hurt, and a gas station mends it.
	guard( 'damage', () => {

		if ( driver.active && driver.scraping > 0 ) damage.scrape( driver.scrapeAt.at, driver.scrapeAt.normal );
		if ( damage.state.wrecked > 0 ) crashes.slow( dt );
		if ( damage.update( dt, driver, driver.active ? driver.middle( wallFrom ) : wallFrom, city ? ( x, z ) => city.heightAt( - x, z ) : null ) ) { hud.flash?.( 'Good as new' ); showDamage(); }
		if ( damage.state.car > 0.05 && city?.pumps?.some( ( [ e, n ] ) => Math.abs( e - driver.east ) < 14 && Math.abs( n - driver.north ) < 14 ) ) {

			damage.mend();
			hud.flash?.( 'Fixed up at the gas station' );
			showDamage();

		}

		offerRepair();

	} );

	// A stunt spot's ramp jumped: found, the first time, and worth more for it.
	guard( 'stunts', () => {

		const jump = city?.stunts?.update( driver );
		if ( jump ) {

			if ( jump.first ) {

				try { localStorage.setItem( `city-stunts-${ city.spec.id }`, JSON.stringify( city.stunts.keys() ) ); } catch ( err ) { /* private mode */ }
				hud.flash?.( `Stunt spot found · ${ jump.found } of ${ jump.of }` );

			}

			you.stunt();
			if ( jump.first ) game.sfx?.play( 'discovery' );
			driver.payTricks( [ { name: jump.first ? 'Stunt spot found' : 'Stunt spot', points: jump.first ? 500 : 100 } ] );

		}

	} );
	guard( 'near', () => showNear() );
	waterTime.value += dt;
	flowWeirs( waterTime.value );
	// The tide: the sea a little up and down every few minutes, and what floats with it.
	const tide = - 0.05 + 0.2 * Math.sin( waterTime.value * Math.PI * 2 / 200 );
	if ( city ) {

		city.sea ??= city.colliders.getObjectByName( 'water' ) ?? null;
		if ( city.sea?.isMesh ) {

			// (The sea goes along with the camera, out to the horizon: its waves are drawn by where they are.)
			guard( 'sea', () => seaMoves( camera, tide, city, outskirts, driver.wind, dt, sky ) );
			city.sea.visible = ! below.state.eye && ! submarine.under;

		}

	}

	guard( 'flood', () => floods( dt, tide, game.here() ) );
	guard( 'aloft', () => city?.balloons?.update( dt, camera.position, { calm: daytime.state.night < 0.4 && ! /rain|storm|snow/.test( weather.state.kind ) } ) );
	guard( 'farms', () => farming( dt, game.here() ) );
	guard( 'harbour', () => city?.harbour?.update( camera.position, dt, flood.sea ) );
	guard( 'ferries', () => city?.ferries?.update( dt, flood.sea ) );
	guard( 'waves', () => waves() );
	guard( 'boat', () => afloat( dt ) );
	guard( 'submarine', () => submarine.before( { tide: flood.sea } ) );
	guard( 'map', () => showChart( dt ) );
	guard( 'uncover', () => uncover.update( dt ) );
	guard( 'pipes', () => { if ( city ) pipes.update( dt ); } );
	guard( 'sights', () => sights.update( dt ) );
	guard( 'trips', () => trips.update( dt ) );
	guard( 'edge', () => holdAtEdge() );
	const here = game.here();
	guard( 'arrivals', () => arrivals.tick( view.opening || !! window.cityLoad?.active ) );
	guard( 'high up', () => soar( here ?? driver, !! here, dt ) );
	const { high, asking } = soaring.state;
	guard( 'outskirts', () => outskirts?.update( { high, asking, driving: !! here, east: ( here ?? driver ).east, north: ( here ?? driver ).north, heading: ( here ?? driver ).heading, speed: ( here ?? driver ).speed, flying: !! driver.aircraft?.on, camera, range: uncover.range || DRAW_RANGE, driver, dt, from: { east, north }, clock: city?.traffic?.clock ?? 0, reachFar: touch ? DRAW_RANGE * 0.73 : 0 } ) );
	guard( 'wonder', () => { if ( wonder ) { camera.updateMatrixWorld(); wonder.drive?.update( camera ); wonder.update( camera, viewCone.setFromProjectionMatrix( viewWay.multiplyMatrices( camera.projectionMatrix, camera.matrixWorldInverse ) ) ); } } );
	guard( 'fireworks', () => fireworks.update( dt, driver.active ? driver.y : camera.position.y - 3, ! city || !! city.data?.wonder ) );
	guard( 'skyline', () => { if ( ! skyline ) return; if ( ! skylineOff ) closing.y = skyline.reach / DRAW_RANGE; const at = here ?? driver; skyline.update( { east: at.east, north: at.north, heading: at.heading, camera, range: high ? 0 : uncover.range || DRAW_RANGE } ); } );
	guard( 'far towers', () => {

		// (They can be here before the place is.)
		if ( ! farTowers || ! city ) return;
		const shown = ! skylineOff && ! uncover.range;
		farTowers.update( { range: high ? 0 : DRAW_RANGE, half: city.data.size[ 0 ] / 2, side: outskirts?.side, real: () => new Set( ( outskirts?.shown ?? [] ).filter( tile => tile.shown === 1 ).map( tile => `${ tile.i },${ tile.j }` ) ), blocks: key => !! skyline?.has( key ), shown } );
		// (Not in the weather's fog, which brings the far distance in.)
		aloft.x = shown ? 0.8 * Math.min( 1, Math.max( 0, ( scene.fog.far / DRAW_RANGE - 0.4 ) / 0.5 ) ) : 0;

	} );
	guard( 'car park doors', () => { if ( ! city?.parking ) return; const { parkades } = city.parking; parkades.update( - camera.position.x, camera.position.z ); openNear( parkades.cuts, camera.position.x, camera.position.z ); } );
	guard( 'trains', () => city?.trains?.update( camera.position, dt, driver, city.traffic, city.walkers ) );
	driver.rumble = 0;
	guard( 'metro', () => {

		if ( ! city?.metro ) return;
		// (A train going by is felt as well as heard.)
		city.metro.update( camera.position, dt, { below: !! ( below.state.eye || below.state.zone ), ride: here && ! game.walking ? driver : null } );
		driver.rumble = city.metro.state.near * 0.7;

	} );
	guard( 'elevated', () => {

		if ( ! city?.elevated ) return;
		if ( here && ! game.walking && ! driver.aircraft?.on ) struckColumn( city.elevated.hold( driver ) );
		city.elevatedTrains?.update( camera.position, dt, { below: ! below.state.eye } );
		driver.rumble = Math.max( city.metro?.state.near ?? 0, city.elevatedTrains?.state.near ?? 0 ) * 0.7;

	} );
	guard( 'rail bridges', () => {

		if ( ! city?.overpasses ) return;
		if ( here && ! game.walking && ! driver.aircraft?.on ) struckColumn( city.overpasses.hold( driver ) );
		city.overTrains?.update( camera.position, dt, { below: ! below.state.eye } );
		driver.rumble = Math.max( driver.rumble, ( city.overTrains?.state.near ?? 0 ) * 0.7 );

	} );
	// Down a street's stairs: every step's felt, and the whole flight's a trick.
	guard( 'stairs', () => {

		const ridden = onStairs( here && ! game.walking && driver.grounded && ! driver.aircraft?.on ? stairAt( driver.east, driver.north ) : null, driver.speed );
		Object.assign( driver.waveTilt ??= {}, { pitch: ridden.pitch, roll: ridden.roll } );
		driver.rumble = Math.max( driver.rumble, ridden.rumble );
		if ( ridden.down ) driver.payTricks( [ { name: 'All the way down the stairs', points: 150 } ] );

	} );
	// On gravel: the body bounces (on top of any stairs'), the view shakes and the stones crunch.
	guard( 'gravel', () => {

		const rolling = here && ! game.walking && driver.grounded && ! driver.aircraft?.on && ! float.on && ! driver.floats;
		const white = below.state.zone?.roofed || ! rolling ? 0 : weather.white, family = familyOf( underTyres?.kind ?? ( underTyres?.rough ? 'land' : null ), white );
		// (Snow on a street is thin: some of the feel of it.)
		const felt = gravelStep( rolling ? Math.max( underTyres?.rough ?? 0, family === 'snow' ? 0.16 : 0 ) : 0, driver.speed, dt, family ), tilt = driver.waveTilt ??= { pitch: 0, roll: 0 };
		tilt.pitch += felt.pitch;
		tilt.roll += felt.roll;
		tilt.lift = felt.lift;
		driver.rocky = felt.shake;
		driver.soft = felt.rocky - felt.shake;
		if ( family ) driver.tread = FEEL[ family ];
		driver.crunch = felt.rocky * ( family === 'snow' ? 0.7 : Math.max( underTyres?.grit ?? 0, family === 'sod' ? 0.35 : 0 ) );
		// Soft ground is heavy going. (Not under boost, which rides over it.)
		if ( rolling && underTyres?.grip && family && ! driver.firing ) driver.speed -= driver.speed * FEEL[ family ].drag * dt;
		groundSpray.update( dt, { driver: here && ! game.walking && ! driver.aircraft?.on && ! float.on && ! driver.floats && ! submarine.under ? driver : null, family: driver.grounded && driver.tyreGround()?.ground || null, kind: underTyres?.kind ?? null } );

	} );
	guard( 'walkers', () => city?.walkers?.update( camera.position, dt, driver, city.traffic, city.trains ) );
	guard( 'cyclists', () => {

		if ( ! city?.cyclists ) return;
		city.cyclists.update( camera.position, dt, driver, city.traffic?.clock ?? 0 );
		// (Cars wait behind those riding where they drive, as for anyone in the road.)
		city.walkers?.near.push( ...city.cyclists.near );

	} );
	guard( 'skiers', () => city?.skiers?.update( camera.position, dt, driver ) );
	guard( 'traffic', () => city?.traffic?.update( camera.position, dt, driver, city.walkers, city.trains, game.walking ? here : null ) );
	guard( 'chill', () => chill.update( dt, camera.position, {
		driver: submarine.under || float.on || game.walking ? null : driver, vehicle: state.vehicle,
		cars: city?.traffic?.group.visible !== false && ! city?.traffic?.drowned && trafficOn() ? city?.traffic?.cars : null,
		folk: city?.walkers?.folk, drowned: !! city?.walkers?.drowned || submarine.under,
	} ) );
	guard( 'others', () => others.update( dt ) );
	guard( 'signals', () => city?.signals?.update( camera.position, dt, city.traffic?.clock ?? 0 ) );
	guard( 'animals', () => animals( dt, here, flood.sea ) );
	// (Well down a tunnel, only what may be seen at its end.)
	const range = below.state.eye?.roofed && below.state.eye.out > 60 ? Math.min( DRAW_RANGE, below.state.eye.out + 200 ) : DRAW_RANGE;
	guard( 'tiles', () => city?.tiles?.update( camera.position, uncover.range || range ) );
	guard( 'late tiles', () => city?.lateTiles?.update( camera.position, uncover.range || range ) );
	guard( 'weather', () => {

		weather.shelter( !! ( below.state.eye?.roofed || below.state.zone?.roofed || submarine.under || halls.eye > 0.3 || halls.glazed || insides.state.inside ) );
		weather.update( dt );
		// Thunder, a moment after the lightning.
		if ( weather.flashing && ! flashed ) game.sfx?.play( 'thunder', 1, 0.6 + Math.random() );
		flashed = weather.flashing;

	} );
	guard( 'light', () => light( dt ) );
	// (After whatever sets the air's own haze: it's the water's while the camera's in it.)
	guard( 'under water', () => submarine.after( dt, { day: 1 - daytime.state.night, toSun: facadeSun, tall: renderer.domElement.height, busy: uncover.on || sights.on || pipes.on } ) );
	guard( 'shine', () => shine.update() );
	guard( 'car shadows', () => underCars?.update( camera.position, city?.traffic?.cars, city?.models?.parked, outskirts?.parked ) );
	sky.dome.position.copy( camera.position );
	if ( nearShadows ) {

		// The shadow box follows what's in view: around the car when driving, else a little ahead of
		// the camera on the ground, snapped to whole texels so shadow edges don't crawl as it moves.
		const target = lights.sun.target.position;
		if ( here ) target.set( - here.east, here.y, here.north );
		else if ( city ) {

			camera.getWorldDirection( ahead );
			target.copy( camera.position ).addScaledVector( ahead.setY( 0 ).normalize(), 30 );
			target.y = city.heightAt( - target.x, target.z );

		}

		target.multiplyScalar( 16 ).round().divideScalar( 16 );
		lights.sun.position.copy( target ).add( sunOffset );

	}
	if ( view.hidden ) return;
	if ( ! quality.drawing ) return;
	guard( 'shade', () => shade.update( camera, city, outskirts ) );
	guard( 'simpler', () => simpler() );
	if ( uncover.on ) guard( 'uncover', () => uncover.draw( daytime.state.night ) );
	else if ( pipes.drawing && ! guard.failed.has( 'pipes picture' ) && guard( 'pipes picture', () => { pipes.draw(); return true; } ) === true ) { /* drawn */ }
	else if ( styles.on && ! guard.failed.has( 'style' ) && guard( 'style', () => { styles.render(); return true; } ) === true ) { /* drawn */ }
	else if ( look && guard( 'finishing', () => { look.render( game.screenFx ); return true; } ) !== true ) {

		// (The finishing pass can't be drawn here: the plain picture from now on.)
		look = null;
		lookOff = true;
		renderer.toneMapping = cityTone();

	} else if ( ! look ) {

		// (A phone keeping up has the rush too, through a picture of the screen's size made at its first
		// boost. One whose page was killed for memory goes without, and so does one it fails on.)
		const rush = touch && quality.level < 2 && ! lastPage.kills && ! guard.failed.has( 'rush' );
		if ( ! rush || guard( 'rush', () => { game.screenFx.render( scene, camera ); return true; } ) !== true ) guard( 'picture', () => {

			renderer.setRenderTarget( null );
			renderer.render( scene, camera );

		} );

	}
	asBefore();
	view.drawn ++;

} );

// For the tests, and poking around from the console.
window.cityDrive = { guard, crashes, submarine, flood, flooding, below, game, gamepad, coach, you, chase, damage, uncover, pipes, sights, trips, workshop, others, insides, doors, styles, weather, daytime, scene, camera, driver, models, renderer, get city() {

	return city;

}, soaring, get wideLand() { return wideLand; }, get fromAbove() { return fromAbove; }, get skyline() { return skyline; }, get farTowers() { return farTowers; }, get outskirts() {

	return outskirts;

}, get look() {

	return look;

}, get wildlife() {

	return wildlife;

}, sky, lights, shade, drive, driveAt: ( east, north, heading = 0 ) => drive( { at: [ east, north ], heading } ), openCity, groundAt, quality };

// The height of what's driven on at (east, north): the top of a bridge's deck over the water, say.
// (`from`: looked for down from that height, as under a roof or the ground.)
function groundAt( east, north, from = 1000 ) {

	const raycaster = new Raycaster( new Vector3( - east, from, north ), new Vector3( 0, - 1, 0 ) );
	const hit = city && raycaster.intersectObjects( grounds(), true ).find( blocks );
	return hit ? { y: hit.point.y, what: hit.object.name } : null;

}

// ?find=<words>: what someone typed in the box on one of the site's own pages (/drive-anywhere/,
// drive/site/topics.js), looked up here as if typed in the menu.
const finding = placeSpec() ? '' : ( new URLSearchParams( location.search ).get( 'find' ) ?? '' ).trim().slice( 0, 120 );

// "Go anywhere": a place by name (the main game's search) or as "lat, lon", built on the spot.
{

	const say = text => $( 'found' ).replaceChildren( Object.assign( document.createElement( 'p' ), { textContent: text } ) );
	const goTo = ( lat, lon, name ) => { location.href = `/city/?place=${ lat.toFixed( 5 ) },${ lon.toFixed( 5 ) }&name=${ encodeURIComponent( name.slice( 0, 40 ) ) }&go=1`; };
	AIRPORTS.forEach( ( [ name ], i ) => $( 'airport' ).append( new Option( name, i ) ) );
	$( 'airport' ).addEventListener( 'change', () => { const [ name, lat, lon ] = AIRPORTS[ $( 'airport' ).value ] ?? []; if ( name ) goTo( lat, lon, `${ name.split( ',' )[ 0 ] } Airport` ); } );
	// (Typing here isn't driving.)
	for ( const type of [ 'keydown', 'keyup' ] ) $( 'where' ).addEventListener( type, e => e.stopPropagation() );
	$( 'anywhere' ).addEventListener( 'submit', async e => {

		e.preventDefault();
		const text = $( 'where' ).value.trim();
		if ( ! text ) return;
		const pair = text.match( /^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/ );
		if ( pair && Math.abs( + pair[ 1 ] ) <= 85 && Math.abs( + pair[ 2 ] ) <= 180 ) return goTo( + pair[ 1 ], + pair[ 2 ], '' );
		say( 'Looking…' );
		try {

			const res = await fetch( `/api/search?q=${ encodeURIComponent( text ) }`, { headers: { Accept: 'application/json' } } ).catch( () => null );
			const body = res && /json/.test( res.headers.get( 'Content-Type' ) ?? '' ) ? await res.json().catch( () => null ) : null;
			if ( res?.status === 429 ) throw new Error( 'Lots of people are searching. Try again in a moment.' );
			if ( ! res?.ok || ! Array.isArray( body?.results ) ) throw new Error( 'Search isn\'t answering. Try a latitude and longitude, like 38.714, -9.139.' );
			const { results, provider } = body;
			if ( ! results.length ) return say( 'Nothing found by that name. Try a city or a street with its city.' );
			// (Asked for by a page's box, ?find=, and only one place by that name: no need to pick it.)
			if ( results.length === 1 && finding ) { say( 'Building it…' ); return goTo( results[ 0 ].lat, results[ 0 ].lon, String( results[ 0 ].name ).split( ',' )[ 0 ] ); }
			const credit = Object.assign( document.createElement( 'p' ), { textContent: provider === 'google' ? 'Search results from Google Maps' : 'Search © OpenStreetMap contributors' } );
			$( 'found' ).replaceChildren( ...results.slice( 0, 5 ).map( r => {

				const button = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: r.name } );
				button.addEventListener( 'click', () => { say( 'Building it…' ); goTo( r.lat, r.lon, String( r.name ).split( ',' )[ 0 ] ); } );
				return button;

			} ), credit );

		} catch ( error ) { say( error.message ); }

	} );

}

const wanted = new URLSearchParams( location.search ).get( 'city' );
const place = placeSpec();
if ( place ) {

	$( 'city' ).append( new Option( place.name, 'place' ) );
	$( 'city' ).value = 'place';

} else $( 'city' ).value = CITIES.some( c => c.id === wanted ) ? wanted : CITIES[ 0 ].id;
if ( finding ) {

	// The menu with what was found, and no city built behind it: building one takes a minute, and it
	// isn't the one they asked for. Picking a city from the list still builds that.
	const none = new Option( 'Pick a city', '' );
	none.disabled = true;
	$( 'city' ).prepend( none );
	$( 'city' ).value = '';
	$( 'loading' ).hidden = true;
	$( 'where' ).value = finding;
	showMenu();
	$( 'anywhere' ).requestSubmit();

}
// (&go=1: a spot picked on the globe, in the search or at a square's edge goes straight to driving.)
const arriving = new URLSearchParams( location.search );
const straightIn = !! place && arriving.get( 'go' ) === '1';
if ( straightIn && vehicles.some( v => v.id === arriving.get( 'ride' ) ) ) {

	$( 'ride' ).value = arriving.get( 'ride' );
	rideChosen = true;

}

if ( ! finding ) await openCity( $( 'city' ).value, { hold: straightIn } );
if ( straightIn && city?.data?.id === 'place' ) {

	// The cover's lifted on the car standing in a city that's already drawn, not on the first frame's wait.
	window.cityLoad?.progress?.( 0.97, 'Starting the engine' );
	view.opening = true;
	waiting.start();
	await drive().catch( () => wentWrong( 'ride_failed' ) );
	await readyShaders();
	waiting.stop();
	view.opening = false;
	view.drawn = 0;
	await view.seen( 2 );

}

// (In the middle of a run of the loading game, the run's finished first; a tap goes in at once.)
if ( straightIn ) await window.cityLoad?.finish?.();
if ( city ) countLoad();
readyRest();

if ( ! driver.active ) showMenu();
