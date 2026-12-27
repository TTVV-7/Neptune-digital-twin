import { Color, MathUtils, Matrix4, PerspectiveCamera, Quaternion, Raycaster, Scene, Timer, Vector3, WebGLRenderer } from 'three';
import { addLights, createGoogleTiles, createPlaceholderGround, recentreTiles } from '../world.js';
import { phoneModels } from './phone-models.js';
import { addressAt, startsAgain } from './lost-3d.js';
import { graphicsLost, keepPage, lastPage, wasAt } from './last-page.js';
import { lightenTile } from './tile-memory.js';
import { ModelManager } from '../models.js';
import { Driver } from '../drive.js';
import { isTyping } from '../walk.js';
import { JET, createOnFoot, dressOf } from './on-foot.js';
import { onCharacterChange } from './character.js';
import { useFastRaycast } from '../raycast.js';
import { enuToLocal, localToEnu, localToLatLon, yawToHeading } from '../geo.js';
import { createDriveHud } from '../drive-hud.js';
import { GlobeView } from './globe.js';
import { Ground } from './spawn.js';
import { createTestGlobe, placeBody, placeEarth } from './test-globe.js';
import { levelFrame, levelled } from './level.js';
import { createBody, LOOKS, setSkyRenderer } from './body.js';
import { EARTH, FALLBACK, FREE_EARTH_DROPS, freeWorlds, MOON, OFF_EARTH, isWorld, listOf, onWorld, TheWorld, WORLD_IDS, WORLDS } from './worlds.js';
import { PLACES_ON, SPOTS_ON, worldSpot } from './world-places.js';
import { named, spotOfFriend, waitFor } from './friend-list.js';
import { CITY_MEET, CITY_PARTY, CITY_VISIT, earthUrl, hadEarth, writeStored } from './orrery-first.js';
import { EARTH_ONCE } from './earth-free.js';
import { createWeather, patchGround } from './weather.js';
import { createDaylight, now as dayNow, patchNight } from './daylight.js';
import { createAtmosphereSky } from './atmosphere-sky.js';
import { createPlanes } from './planes.js';
import { createShips } from './ships.js';
import { createTraffic } from './traffic.js';
import { createSkyPick } from './sky-pick.js';
import { createEarthRoads } from './earth-roads.js';
import { createSatellites } from './satellites.js';
import { createSatelliteSwarm } from './satellite-swarm.js';
import { createAurora } from './aurora.js';
import { createMeteors } from './meteors.js';
import { FIREBALL } from './meteor-rules.js';
import { darkness } from './sky-rules.js';
import { createEvents } from './events.js';
import { STORM_CHASE_COINS, chaseWords } from './events-rules.js';
import { createFires } from './fires.js';
import { createLaunches } from './launches.js';
import { createOrbiters } from './orbiters.js';
import { createWaves } from './waves.js';
import { createTides } from './tides.js';
import { createSeaIce } from './seaice.js';
import { createFlightStick } from './flight-stick.js';
import { createFinds } from './finds.js';
import { RUSH, storedCounts } from './find-rewards.js';
import { rideTuning } from './ride-tuning.js';
import { createWorldHardware } from './world-hardware.js';
import { BOULDERS, createBoulders } from './boulders.js';
import { createMarsWeather, DEVIL } from './mars-weather.js';
import { createMoonStrikes, STRIKE } from './moon-strikes.js';
import { createQuarksFx } from './quarks-fx.js';
import { FINDS_ON } from './finds-data.js';
import { cardOf, destination, distance as sphereDistance } from './finds-rules.js';
import { putIcon } from './icons.js';
import { createLens } from './lens.js';
import { loadVehicle, loadVehicles, lookOf, plainGlass, specOf } from './vehicles.js';
import { createSunShadow, patchTileShadow } from '../drive-sun-shadow.js';
import { setUpPanel } from './panel.js';
import { setUpGarage } from './garage.js';
import { createBoostPads, EARTH_RULES, MOON_RULES } from './pads.js';
import { createScreenFx } from './screen-fx.js';
import { createQuality, multisample } from './quality.js';
import { createWater } from './water.js';
import { createSea, lakeShore, lakesNear, seaLevel, seaLevelNow, waterAt, waterAtNow } from './sea.js';
import { setUpLeaderboard } from './leaderboard.js';
import { BUILD_WHY, DAY_PRICE, buyArea, onPassOpen, openPass } from './pass.js';
import { fillAccountArea, fillBuyArea, linkPlayer, onLinked, setUpSupporter } from './supporter.js';
import { setUpMePanel } from './me-panel.js';
import { createMiniScores } from './mini-scores.js';
import { isPro, onProChange, seenPro } from './pro.js';
import { applyLook } from './paint.js';
import { groundGlow, liftGlow } from './underglow.js';
import { createProgress, onLevelChange } from './progress.js';
import { ACHIEVEMENTS, ridesOf } from './achievement-rules.js';
import { onFeatsChange } from './feats.js';
import { setUpProfile } from './profile.js';
import { cityCan, cityUrl, formatLatLon, LINK_PARAMS, linkedPlace, rememberPlace, SPOTS, storage, worldOf } from './places.js';
import { GAMES, playLink } from './play-links.js';
import { createLive, flagsOf, velocityOf, worldsOf } from './live.js';
import { createStats } from './stats.js';
import { LEFT_IDLE, LEFT_PROBLEM, METRICS, deviceOf, dropinBucket, leftDrove } from './stats-protocol.js';
import { createGhosts, ghostModels } from './ghosts.js';
import { BUDGET_TOAST, budgetToast, setUpFriends } from './friends.js';
import { createOnline } from './online.js';
import { cleanPartyCode, FLAGS, parseRoom, toGeodetic } from './live-protocol.js';
import { send } from './api.js';
import { createMusic } from './music.js';
import { createRideMode } from './ride-mode.js';
import { createFinishArch } from './ride-arch.js';
import { createEngineSound, engineSoundOn, engineVolume, setEngineSoundOn, setEngineVolume } from './engine-sound.js';
import { NO_TUNING } from './levels.js';
import { balance, buy as buyWithCoins, chaseStorm as payChase, drivesWaiting, onCoinsChange, ownedItems, refreshCoins } from './coins.js';
import { DRIVES_HELD, DRIVE_PRICE, EARTH_DRIVE, HOME, HOME_PLACE } from './coins-rules.js';
import { createCoinShop } from './coin-shop.js';
import { createHomeGarage } from './home-garage.js';
import { createArenas } from './arenas.js';
import { createBallRoll } from './ball-roll.js';
import { createMoonBase, nearRoad, onBase } from './moon-base.js';
import { renderBasePanel } from './base-panel.js';
import { createBasePin } from './base-pin.js';
import { createColonyPin } from './colony-pin.js';
import { createBaseCollect } from './base-collect.js';
import { COLONY_CREDITS, COLONY_TRUCK, createMarsColony } from './mars-colony.js';
import { createColonyHud } from './colony-hud.js';
import { watchHudIcons } from './hud-icons.js';
import { createColonyView } from './colony-view.js';
import { createColonyPanel, renderColonySummary, why as colonyWhy } from './colony-panel.js';
import { claimGoal as claimColonyGoal, discover, scoutDeposit, exploreDistrict, supplySite, claimEvent, nowMs as colonyClock, colonyNow, haulNow, loadNow, onColonyChange, refreshColony, rockGone, smashed, terraNow, truckNow, unload as unloadColony } from './colony.js';
import { costText, driveTo, goalNow, kindOf, levelOf, yieldOf, COLONY, COLONY_SPOT, QUARRY, QUARRY_SPOT, metresFromHQ, offsetOf as colonyOffset } from './colony-rules.js';
import { renderFindsGame, renderGaragePanel, renderPageGame } from './garage-panel.js';
import { baseNow, claimGoal, collect as collectBase, onBaseChange, refreshBase, sell as sellBase } from './base.js';
import { CRATERS, LOG, baseItem, logDone, logItem, nextBuild, rankOf } from './base-rules.js';
import { coinWhy } from './coin-words.js';
import { setUpScoring } from './scoring.js';
import * as screens from './screens.js';
import { createLook } from './look.js';
import { setDrawRatio } from './pixels.js';

// World Drive (worlddrive.app, docs/world-drive.md): pick anywhere on Earth from a globe, drop in
// and drive it on Google's photorealistic 3D tiles. The globe a place is picked on is our own
// picture of the Earth (test-globe.js), which costs nothing; Google's tiles, a billed Google Maps
// session, are only asked for when the page first drives on the Earth (openEarth below: boot.js's
// earthVisit, the robot check again and the day's caps), and then kept for the rest of the page:
// one session at most a page load (the root tileset is loaded once), so flying off somewhere else
// never reloads the tiles: the scene is recentred on each new place instead (recentre below).
// boot.js, the page's first script, runs the robot check while this loads, then asks for the visit
// (the globe's, free) and calls start.
//
// How many times Google's tiles' usual screen-space error a plane flying fast makes do with (see
// the frame loop).
const PLANE_TILE_ERROR = 2.5;
// How many of Google's tiles may be unpacked (parsed: Draco meshes, pictures) at once while flying.
// The tiles library's own 5 (shared by every tileset) is plenty on the ground, but a plane passes
// over new ground faster than five at a time keep up with: the tiles were in, waiting to be
// unpacked, while the ground under the plane stayed coarse (about half of what was in view, at
// 300 m and 490 km/h). 25, as many as are downloaded at once, keeps up. The queue takes its most
// needed tiles first (those in view, the coarsest first), so ones flown past wait.
const PLANE_PARSE_JOBS = 25;

// Modes: 'globe' (the globe and its panel), 'dropping' (flying down and waiting for the ground),
// 'driving' and 'paused'. M goes back to the globe from any of the others.
//
// Worlds (worlds.js): the Earth (Google's tiles), and the worlds made in the page from NASA's maps,
// the Moon, Mars, Vesta and Ceres (body.js), picked in the orrery (orrery.js, its own chunk: the
// panel's Worlds button, M on the globe), which shows the Sun, the planets and the belt and how many
// are driving on each world now. On another world the globe is its own, what's driven on is its
// ground, gravity is its own and there's no water. Driving with others is on every world
// (LIVE_WORLDS), each in its own rooms and frame (live.js), and a friend on another world is a Go to
// or a Join away (goBeside turns the globe there first). On a small world
// (Vesta, Ceres: WORLDS' `recentre`), whose ground curves away a few metres in a kilometre, the
// scene's frame is moved to the car as it drives (follow), so the flat frame it drives in is always
// level where it is.

// The worlds with driving with others (live-protocol.js's rooms and frames): all five. One taken out
// again is driven alone (nothing sent to the rooms: away, as on the globe), and its live UI hidden
// (body[data-live='off'], liveHere).
const LIVE_WORLDS = WORLD_IDS;
// A small world's car speed limit (drive.js's `most`): this share of the speed that would put a car
// in orbit round it, so a bump or a boost never flies it off; only on worlds whose orbit is under
// CAR_ORBIT_UNDER (m/s), past any car's top with a rush (215 km/h × 3).
const CAR_ORBIT = 0.75;
const CAR_ORBIT_UNDER = 200;

// (The sky near the ground on the Earth is the time of day's: daylight.js.)
const SPACE = new Color( 0x070c16 );
// Field of view on the globe, and driving; supersonic (drive.js), the view widens by this much more,
// and a jolt (the booster lighting, the sonic boom) punches it wider still for a moment.
const GLOBE_FOV = 50;
// How far (m) the camera flies from a pin: over Google's tiles, close enough to see the streets;
// over our own Earth's picture (a texel about 10 km), far enough that it isn't a blur.
const PIN_DISTANCE = 2200;
const PICTURE_PIN_DISTANCE = 1.2e6;
// Our own Earth's picture (scripts/make-earth.mjs), and how far (m) under the ellipsoid its sphere
// sinks once Google's tiles are there too, so the two don't fight where both are drawn (the coarsest
// tiles from afar, as they load), till the tiles are up and it goes.
const EARTH_PICTURE = '/earth/colour.webp';
const EARTH_SMALL = '/earth/colour-2048.webp';
const PICTURE_SINK = 3000;
// Driving's field of view (degrees, up the screen), but never wider than DRIVE_ACROSS across it: a
// wide screen at 70° up is about 100° across, a fish-eye that blew the car up and shrank the bridge
// towers, mountains and planes behind it, so there it narrows (to about 59° on 16:9) and the chase
// camera stands back to match (driveLens), the car the same size on screen and the world behind it
// bigger, as a longer lens shows it. A phone held upright keeps 70°.
const DRIVE_FOV = 70;
// A phone's tile cache (bytes: where it trims down to, and the most) and its tiles' detail (three.js
// tiles' errorTarget: pixels of error allowed; the library's is 16).
const PHONE_TILE_BYTES = [ 120e6, 180e6 ];
const PHONE_TILE_ERROR = 24;
// After a crash in this tab (the page closed by the browser: last-page.js), this share of what's usual,
// here and on a computer (the library's 300 and 400 MB).
const AFTER_CRASH = 0.6;

// What a page with its 3D lost says (Safari, out of graphics memory, gives a dead context after).
export const LOST_3D = 'Your browser stopped World Drive\'s 3D graphics, usually from running low on memory. Close this tab and open World Drive in a new one (on an iPhone, closing other tabs helps too).';

const DRIVE_ACROSS = 90;
function driveFov( aspect ) {

	const across = 2 * Math.atan( Math.tan( DRIVE_ACROSS * MathUtils.DEG2RAD / 2 ) / aspect ) * MathUtils.RAD2DEG;
	return Math.min( DRIVE_FOV, across );

}

// How much farther back the chase camera stands at `fov` than at DRIVE_FOV, so the car looks as big.
const driveLens = fov => Math.tan( DRIVE_FOV * MathUtils.DEG2RAD / 2 ) / Math.tan( fov * MathUtils.DEG2RAD / 2 );
const SUPERSONIC_FOV = 9;
// How much wider (degrees) the driving view is at speed: none under the first speed (km/h), all of it by the second.
const SPEED_FOV = 7;
const SPEED_FOV_KMH = [ 40, 220 ];
// The sky fades from blue to space between these heights (m); above, the page's stars show.
const SKY_BELOW = [ 15000, 120000 ];
// How long (s) the drop-in waits for the ground at most: while flying down to look round, then
// again once low behind where the vehicle will be.
const GROUND_WAIT = [ 25, 15 ];
// The tiles must have stopped loading this long (s) for the ground to count as there.
const SETTLE = 0.6;
// Or, for the last wait of an Earth drop-in (low behind the car), the ground under it found this long
// (s), however much of the view is still loading: it sharpens as you drive (since 2026-12-09).
const STREET_READY = 3;
// A drop-in slower than this (ms) counts which of its waits took longest (dropin_slow).
const SLOW_DROPIN = 20000;
// Where the ground is looked for (m above the ellipsoid): below the deepest sea floor (the
// Challenger Deep, 10.9 km down) to above Everest. Ground under the pin lower than LOWEST is deeper
// than any land or lake bed (Baikal's is 1.2 km under the ellipsoid), so it's only ever the sea's.
const GROUND_RANGE = [ - 11500, 9500 ];
const LOWEST = - 1500;
// Out past what Google photographs of a coast, its tiles are the sea bed with the sea's picture on
// it, and the same for some deep lakes far from their shores (Lake Baikal's): there the drive
// starts on the water's surface instead (sea.js). That's where the ground under the pin is more
// than BED m under the sea's height and the pin is on the sea or a coast (sea.js's map of them,
// never a lake nor land: not the Dead Sea's shore, 430 m under the sea), or more than BED m under
// the surface of the big lake (lakes.js) it's on, with nothing within RIM m of it more than BED m
// over the water's surface (below); or it's lower than LOWEST anywhere. BED is twice as deep as the
// lowest land along most coasts (the Netherlands' polders, 7 m under the sea), with room for the
// sea's height as sea.js has it (up to 9.5 m low by volcanic islands, 3.9 m high at worst) and for
// Google's own water by a coast with the tide out: those drop in as before, on Google's ground and
// water. The sea is never more than HIGHEST_SEA m over the ellipsoid, so ground higher than that
// less BED, and not by a big lake, needn't ask how high the sea is nor where it is.
const BED = 15;
const HIGHEST_SEA = 86;
// A coast's square on the map takes in land up to 4.6 km from the sea, and land that close can be
// further under the sea than BED: the side of the Assal depression in Djibouti, in the square the
// Ghoubbet's shore crosses, is 28 m under it; so can a dry dock, a pit or a cutting be. Each is
// walled off from the water by ground over the water's height, or the water would be in it (the
// Assal depression's rim is 16 to 40 m over the sea within 150 m of each spot of it in that square),
// and the bed of open water has no such wall. So ground with anything more than BED m over the
// water's surface within RIM m of it (rays down at each of these distances on BEARINGS bearings
// round it) is land, not the bed. (A wide pit by the sea, its middle more than RIM m from its rim,
// still isn't told from the bed.)
const RIM = [ 50, 100, 150 ];
const BEARINGS = 16;
// Driven (or flown) out from a coast. Google draws water at the sea's height only close to a coast:
// past that its tiles are the bed, with the sea's picture on it, sloping down under the sea's
// height (in Santa Monica Bay 7.6 m under it 500 m off the pier and 129 m under it about 9 km off,
// about 1.4 m down in every 100 m between), and so out from a big lake's shore. So while driving on
// the Earth with none of sea.js's water laid, every SEA_EVERY s the ground is looked at under the
// vehicle and ahead of it along its way (as far as it goes in each of SEA_AHEAD's seconds, and at
// least that many metres). Where that's more than SEA_MARGIN m under the sea's height, on the sea or
// a coast on sea.js's map (or more than BED m under a big lake's, as for a drop-in, since Google
// draws some lakes' surfaces several metres from lakes.js's heights; in a square all of which is the
// lake, its shores being land, as below Niagara Falls), with the vehicle no lower than SEA_MARGIN
// under the water's height itself (not in a hollow or a polder under it, where the water would be
// over it, as sea.js's ABOVE has it), and isn't coloured as only dry land is (water.js's land: the
// Assal depression's desert, a polder's fields), and is open to the water round it (OPEN, below),
// the water's surface is laid there (sea.start, as for a drop-in), and the vehicle rolls or comes
// down onto it. Looking 60 m ahead, on a bed sloping down from the water's height 1 in 40 or more
// it's there before the vehicle is under that height; on a gentler one, as off Santa Monica, the
// vehicle can be up to SEA_MARGIN under it first, and is lifted onto it. Google's own water by a
// coast is within a metre or so of the sea's height as sea.js has it (1.0 m under it by Santa
// Monica Pier): within SEA_MARGIN it's driven on as it is. Anywhere, as for a drop-in, ground lower
// than LOWEST is the sea's, and without the map that's all. The sea's height and the map are asked
// for (once a drop-in) only once the ground looked at is lower than any water can be there
// (HIGHEST_SEA, or a big lake whose box it's in) less SEA_MARGIN.
const SEA_EVERY = 0.25;
// Driving on Google's own water by the sea (watchSurf), so the live waves show there too: looked for
// every SURF_EVERY s, under the vehicle and SURF_AHEAD m ahead, only with the live waves' answer of
// a sea there, and only where it's open water SURF_OPEN m round (not a canal or a dock); the sea's
// surface laid SURF_ABOVE m over Google's there.
const SURF_EVERY = 1;
const SURF_AHEAD = [ 0, 30 ];
const SURF_OPEN = 40;
const SURF_ABOVE = 0.3;
// Where else watchSurf looks for the sea's water while there's a tide (tides.js): [ ahead, to the
// right ] (m) of the vehicle.
const SURF_SIDE = [ [ 0, 40 ], [ 0, - 40 ], [ 0, 90 ], [ 0, - 90 ] ];
// The tide never brings the water nearer than this (m) under a vehicle on dry ground (tideSea).
const TIDE_CLEAR = 0.3;
// Riding the live waves (tiltOnWaves): the vehicle leans with their slope under it WAVE_TILT times
// over (a real swell's is under a degree, too little to see), at most WAVE_TILT_MOST rad more, eased
// in at WAVE_TILT_EASE a second. Whether it's on the sea's own surface is looked at every
// WAVE_TILT_EVERY s (a ray at the sea alone); WAVE_TILT_SPAN m either way is where the slope's taken.
const WAVE_TILT = 6;
const WAVE_TILT_MOST = 0.14;
const WAVE_TILT_EASE = 4;
const WAVE_TILT_EVERY = 0.25;
const WAVE_TILT_SPAN = 3;
const SEA_AHEAD = [ [ 1, 15 ], [ 3, 60 ] ];
const SEA_MARGIN = 1.5;
// Open to the water. Ground more than SEA_MARGIN under the sea in a coast's square isn't always its
// bed: a city or a polder under the sea behind its levee or dyke is too (New Orleans' streets, 2 m
// under it behind the levee on Lake Pontchartrain, which is the sea on the map, its lakefront in
// coast squares), in the grey of its streets and roofs, which water.js can't tell from the sea's
// picture. What tells them apart is that the bed of open water is open to it: on the seaward side
// the bed (or Google's water) goes on under the water's surface all the way round a wide arc, while
// ground under the sea in a city or a polder is closed in on most sides by levees, quays, houses,
// roofs and trees standing over the water's height, and a polder's fields and a park's lawns are
// coloured as land. So the water's surface is only laid over ground with OPEN bearings or more one
// after another (of BEARINGS round it: OPEN spans a quarter of the way round) on which nothing at
// any of OPEN_AT's distances (m) stands more than RISE m over the water's surface, nor is coloured
// as only dry land is, nor is missing (rays down from far over it, as for walled; a picture that
// can't be read is taken for land). On a straight coast the beach, a promenade and the houses
// behind it close at most the seven bearings on the land's side, and nine are open; beside a pier
// as well, five or more. Among houses any of a bearing's rays that hits a roof or a tree closes it:
// on the test pad's streets (scripts/test-drive-ui.mjs) no more than two side by side were open,
// down a street, where with only RIM's three rays each five were at some spots. Laid out more
// sparsely (lots 25 to 37 m long, a boulevard 49 or 64 m across, a fifth of the lots empty), a
// quarter of the way round can thread between the houses past every ray down, and over such towns'
// streets, grey all over, it's laid among the houses at some spots (docs/world-drive.md). The rays
// along the bearings and between them that close those beside another driver (see SKIM and FAN)
// aren't cast here: driving out from a harbour they'd close the way out too, past boats moored
// either side of it or between two jetties standing 2 m or more over the water within CLOSE m, and
// the vehicle would drive on down the bed; and each is the first into every tile it passes through.
// (Ground under the sea open and not coloured as land 150 m round on a quarter of the way, a wide
// car park behind a levee, still isn't told from the bed.) It's looked at only for ground that's
// passed everything else, for one spot at a time, and only as far as it needs: a bearing that isn't
// clear rules out every run of OPEN through it. And it's spread over frames. A tile's first ray
// builds its bounding volume hierarchy (src/raycast.js: on a mesh the size of a tile, in Chromium
// here, 3 ms for 10,000 triangles and 29 ms for 80,000), and these rays reach out 150 m round a
// spot up to 60 m ahead, to tiles no other ray has reached (those 3d-tiles-renderer keeps for rays
// out of view too, the siblings of those in it): all 96 in one frame could have held it up for
// seconds just as the vehicle came to the sea. So no frame casts more than OPEN_RAYS of them, nor
// any more once they've taken OPEN_MS (ms) in it: a quarter of a frame at 60 a second, or the one
// ray that took longer, as driving onto a new tile does anyway. Where tiles' bounds don't reach
// past each other, as the test pad's squares' don't, a ray down is the first into one tile at
// most, so no frame builds more than one tile's hierarchy, however small the tiles; one falling on
// two tiles' edge can be the first into both, and on Google's tiles, whose boxes are in each mesh's
// own frame, one near an edge may be the first into more (not tried). The rays under the vehicle
// and ahead that find the spot (bedAt's, outside the share) may build up to two more as a look
// begins, as they always have (docs/world-drive.md). What's known of the spot's bearings is kept
// (seaWatch's spot) and the look round it carried on each frame after till it's known, whatever
// spots the looks in the meantime would find ahead, and the surface is laid as soon as it's known
// to be open. (Begun afresh round each newer spot instead, 7 m on at each look at 100 km/h, its
// rays reached tiles new to them out at its edge every time, and at 20 frames a second it was
// often never done.)
const OPEN = 5;
const OPEN_AT = [ 25, 50, 75, 100, 125, 150 ];
const RISE = 1;
const OPEN_RAYS = 12;
const OPEN_MS = 4;
// Beside another driver out on the water's surface where Google draws the bed (laid by their
// watchSea), or in the air over it (a hop, a trick, flying), Go to or Join puts you on that surface
// with them, not on the bed under them: where they're no more than ALONGSIDE m under the water's
// surface there (the sea's, on the sea or a coast, or a big lake's, in a square all of which is the
// lake), however high over it, as watchSea lays it for a vehicle at any height over it, and the
// ground under them is the bed as watchSea has it (more than SEA_MARGIN, or a lake's BED, under that
// surface, not coloured as dry land and open to the water round it, here with the rays along each
// bearing and between them too, which watchSea's look hasn't: see OPEN, SKIM and FAN), it's laid
// there, and you're put on it beside them.
const ALONGSIDE = 1;
// Those checks are for laying a surface afresh. With yours laid already, beside someone flying over
// that water you're put on it under them, as you'd drive on it there: it covers whatever of that
// water's ground is under it, a big lake's shelf less than BED under it, a bed coloured as sand, or
// one closed in farther off, in an inlet or between a harbour's moles. Yours laid is in this scene;
// or, for a drop-in beside them (goBeside's `laid`), over the same big lake when you left, or over
// the sea within reach of yours as it's laid now (sea.js's reaches: not a sea laid on another
// coast, which says nothing of a field under the sea's height on this one). That water is, on the
// map, a square of the sea or a coast for the sea's; for a big lake's, one of its squares or one
// its shore crosses (sea.js's lakeShore), where most of a lake's shelf is, and where yours is kept
// as you drive there too (sea.js's REACH). Only not where the ground under them is built up, as a
// city's streets under the water behind a levee are: closed in close by on every quarter of the way
// round, with no OPEN bearings one after another on which nothing at OPEN_AT's distances up to
// CLOSE m stands more than RISE m over the surface (or is missing), nor anything along them or
// between them within CLOSE m SKIM m over it (see FAN). By heights alone, as a sandy bed's colour
// is a polder's fields' too. Houses either side of a street close all but the bearings along it
// that near; a channel's banks, 130 m or more apart, don't, out over its water (narrower, they
// close some of it: docs/world-drive.md). Beside another driver the look for laying it afresh
// (above) has the same rays along and between bearings, and its rays down go as far and farther, so
// where it lays a surface there the ground isn't built up either.
const CLOSE = 75;
// The rays down see three points of a bearing, and a bearing can thread between houses past all
// three: down a crossing street, through a gap between two houses or over the yards behind them,
// and on into the next street. Among the test pad's houses (scripts/test-drive-ui.mjs) that left a
// quarter of the way round open at 60 of the 3,546 spots under the sea inside its town, every 5 m;
// laid out a little differently (the houses' fronts 20 m apart across a street, not 16; 6 m between
// houses; yards 20 m deep; blocks 50 m across), at 18 to 31 % of the spots looked at along its
// streets and yards; and a fourth ray down, at 100 m, still left 170 to 576 of those open. So
// beside another driver (the look for laying a surface afresh there, and built up: see CLOSE), a
// ray along each bearing too, out to CLOSE: anything it meets SKIM m over the water's surface
// closes the bearing, and that closes all of them, in each of those towns. How high: over what open
// water has standing on it, and under houses' roofs. Google's own water stands within a metre or so
// of the sea's height as it's worked out here by most coasts (see SEA_MARGIN), and up to several
// metres over it by some (see BED: up to 9.5 m by volcanic islands); where it stands more than
// RISE m over it the rays down already close the bearings toward it, so the ray only needs to clear
// water drawn up to a metre over it, which isn't quite flat: over water drawn 1 m up with bumps of
// a quarter of a metre, a ray 1 m up met it on all 16 bearings, one 1.5 m up or more on none. Boats
// moored in a row 25 m off standing up to 2 m over the water, or a jetty's deck 15 m off less than
// 2 m over it, aren't met; boats standing 2.2 m or more over it moored either side of a fairway
// 50 m wide, or two jetties 2.5 m over it 80 m apart, close it in, as a street's houses do (so
// watchSea's look, driving out, has no rays along: see OPEN). A beach rising 1 in 10 from the water
// 40 m off closes three bearings toward it (as the rays down do), and a bridge's deck 5 m up isn't
// met, only its piers. The test pad's roofs stand 3.5 m over the water, and with them 2.5 m over it
// every spot is still closed; roofs lower than SKIM over it (lower houses, or a town deeper under
// the water) are told by the rays down alone, as before (with them 1.5 m over it, 50 of 3,546 spots
// open, as without this ray). It runs along the water's level there (see skims): the water curves
// away from the scene's middle under its flat frame, 1 in 640 at 10 km off, so a ray level in the
// frame comes 12 cm nearer it in 75 m toward the middle (over water drawn 1 m up, 10 km off, one
// 1 m up met it on 7 or 8 bearings); the Earth's own curve in 75 m is under half a millimetre.
const SKIM = 2;
// A run of OPEN clear bearings is OPEN lines 22.5° apart, and they can thread between houses
// standing farther apart than the test pad's: from where a street meets a crossing or a boulevard
// 45 m or more across, down the street, across the crossing and along the yards behind back-to-back
// rows, with houses between them. In the test pad's town with a boulevard across it, the houses'
// fronts either side 49 m apart, that left a quarter of the way round open by its edges at 42 of
// 5,272 spots (with them 64 m apart, 942 of 5,648), and in suburbs with a crossing 46 to 56 m
// across every 6th to 11th lot at 61 to 79 of 6,650 to 7,122. Over open water the whole quarter is
// clear, not five lines of it. So a run is only open where FAN more rays along between each two of
// its bearings, as along one (SKIM m up, out to CLOSE), meet nothing either: 5.6° apart, 7.4 m
// apart at CLOSE. That closed every spot in those towns, though not where a run threads farther:
// along a diagonal boulevard 40 to 50 m wide, where two boulevards cross, or by a lot left empty
// either side of a street at a boulevard or a crossing (docs/world-drive.md). Between two clear
// bearings over open water, a channel or an inlet, the rays between are clear too, so there it's as
// before. Each gap's rays are cast once a look, as its run comes to it: at most 48 more rays, and
// 12 where it's open.
const FAN = 3;
// And with none of it laid where you are, beside someone riding on that water's surface (their
// wheels on it: live.js's FLAGS.grounded, or where they dropped in) at its height, to within
// AT_SURFACE m, with the ground under their car and under the spot beside them more than SEA_MARGIN
// under it, it's laid for you there, as you'd see them on it, where the look for laying it afresh
// wouldn't (a big lake's shelf, a bed coloured as sand, an inlet): with Google's ground that far
// under them, what they're riding on can only be a surface of their own. Someone on ground at about
// the water's height (a levee, a quay, a beach, a bridge's deck) has that ground under their car,
// and someone in the air isn't riding. Only on that water's squares of the map, as above, and not
// where the ground round them is built up (see CLOSE): not a polder's streets someone rides over on
// a surface of theirs laid within its reach. AT_SURFACE takes in what their height can be off the
// surface's as it's worked out here, from the same table and the same lakes: a state's centimetre
// (a dropped-in place's 5 cm), their body leaning on its springs (its pivot a few centimetres over
// its wheels as most rides corner or brake, up to about half a metre for the bus braking flat out),
// and their scene's frame curving away as a sphere where the Earth is an ellipsoid, as sea.js lays
// the surface (within 10 km of where they dropped in, 5 cm at most; 0.2 m at 20 km; more than
// AT_SURFACE only past 34 km, by the equator, or 45 km at mid-latitudes, where they're missed). It's
// well under SEA_MARGIN, so they're a metre or more clear of the ground under them.
const AT_SURFACE = 0.5;
// How far down (m) the ground is looked for there: from just over the vehicle to past the deepest
// sea floor, so that flying high over the deep sea it finds the bed.
const SEA_DEPTH = 12000;
// On the test pad (no Google tiles), its sea, 2 m under its land, is at the water's height as it's
// driven on: Google's water by a coast, as the tests have it. (A drop-in instead takes the pad for
// ground at the water's surface wherever it's put: waterOver.)
const PAD_SEA = 2;
const EARTH_RADIUS = 6371000;
// Room (px) the pin's card takes over the panel when the panel is a sheet along the bottom.
const PIN_CARD = 84;
// What a place's name may hold on the leaderboard (as worker/drive/names.js takes it), and how long.
const PLACE_TEXT = /[^\p{L}\p{M}\p{N} .,'’\-#&/()°]+/gu;
const PLACE_LENGTH = 60;
// Driving with others: "Go to" someone this near (m) drives you to them in this scene; farther
// off, it's a drop-in where they are. Either way you start this far (m) to their side.
const GO_NEAR = 10000;
const GO_BESIDE = 5;
// The other worlds (worlds.js, body.js's LOOKS): each one's gravity as a share of the Earth's (the
// Moon's 1.62 m/s², Mars's 3.71), where its globe first shows it, the heights its ground can be at
// (m over its sphere, made-up craters in), and its sun while driving, fixed in the scene, low enough
// that every crater rim and rock has its light and shade (the Moon's from the south-west, 20° up).
// On a small world whose scene's frame follows the car (follow), that's fixed to the frame: as high
// over the ground wherever it's driven, and never jumping as the frame moves, while the stars turn
// with the world. On its globe the sun is over the viewer's left shoulder instead, so the side in
// view is lit. The sunlight and the light from its sky on the vehicles are its look's.
const SUNS = Object.fromEntries( OFF_EARTH.map( id => [ id, enuToLocal( ...LOOKS[ id ].sun ).normalize() ] ) );
// The longest air (s) a run may post: the Worker's limit (worker/drive/scores.js, MAX_AIR), which
// the Moon's slow jumps could pass.
const MAX_AIR = 120;
// Only the dev server: a test (scripts/test-drive-live-ui.mjs) can hand the page a visit's token,
// { visit }, for driving with others on the test pad, which has no visit of its own, and make who's
// driving now ask more often and go idle sooner, online: { poll, idle } (ms). Whether it's on is
// still the Worker's to say. import.meta.env.DEV is false in the build, so the built site has no
// such way in.
const LIVE_TEST = import.meta.env.DEV ? window.worldDriveLiveTest ?? null : null;
// Only the dev server too: a test (scripts/test-drive-levels-ui.mjs) can hand the page a visit's
// token, { visit }, for the leaderboard and levels on the test pad, as if it were a visit on
// Google's map.
const VISIT_TEST = import.meta.env.DEV ? window.worldDriveVisitTest ?? null : null;
// And a visit's token for the play stats alone, { visit } (scripts/test-drive-ui.mjs, which answers
// their posts itself), so what the page counts can be seen on the test pad.
const STATS_TEST = import.meta.env.DEV ? window.worldDriveStatsTest ?? null : null;
// The challenges' word to a visit that's driving (challengeNudge): after this many seconds of a
// visit's driving (a minute is when most visits end), this week's challenge on that world, with a button
// to the challenges. On the dev server only when a test asks for it, { after } (s), as
// scripts/test-drive-ui.mjs does: the other tests drive longer than that, and look at what the toast
// says.
const NUDGE_AFTER = import.meta.env.DEV ? window.worldDriveNudgeTest?.after ?? null : 40;
// After that, how often (s of driving) it looks again for a challenge's start nearby, and how near
// (m) one has to be to be told of it (since 2026-12-17: told anywhere, about 1 in 20 opened it).
const NUDGE_EVERY = 5;
const NUDGE_NEAR = 2000;
// The pass's word to a free player enjoying the Earth (passNudge): after this many seconds of driving
// on the Earth this page (about 4 in 10 drivers get that far), or as they go back to the globe after
// PASS_NUDGE_LEAVING s of it, once a day (PASS_NUDGE_KEY keeps the day, UTC as the free drives' is).
// Before 2026-12-17 the pass was only shown once the free drop-ins were used up, which most new
// visitors leave before. On the dev server only when a test asks for it, { after, leaving, metered }
// (metered: count the test pad's drive as a metered free Earth drive, which it otherwise isn't).
const PASS_NUDGE_TEST = import.meta.env.DEV ? window.worldDrivePassNudgeTest ?? null : null;
const PASS_NUDGE_AFTER = import.meta.env.DEV ? PASS_NUDGE_TEST?.after ?? null : 180;
const PASS_NUDGE_LEAVING = import.meta.env.DEV ? PASS_NUDGE_TEST?.leaving ?? null : 60;
const PASS_NUDGE_KEY = 'world-drive.pass-nudge';
// The music (music.js). On the dev server only when a test asks for it (window.worldDriveMusicTest),
// so the other tests' browsers fetch and play nothing.
const MUSIC = import.meta.env.DEV ? !! window.worldDriveMusicTest : true;
// The one-time "get out and walk" hint (walkHint). On the dev server only when a test asks for it
// (window.worldDriveWalkHintTest), as the other tests look at what the toast says.
const WALK_HINT = import.meta.env.DEV ? !! window.worldDriveWalkHintTest : true;
// The orrery opens on its own on a plain load (boot.js says so: start's orreryFirst, orrery-first.js),
// and with ?worlds=1 in the address; on the dev server, a test's browser gets the plain Earth load
// instead unless it asks, { first: true } (boot.js reads that), and { onLoad: true } opens it over
// whatever the load was, as ?worlds=1 does (scripts/test-drive-orrery-ui.mjs).
const ORRERY_TEST = import.meta.env.DEV ? window.worldDriveOrreryTest ?? null : null;
// A drop-in on a Discovery not yet found starts the car APPROACH from it (finds-rules.js's
// approachFor). Always in the build; on the dev server only when a test asks, { approach: true }
// (scripts/test-drive-finds-ui.mjs), since the other tests drop in on those same places (Tranquility
// Base, Bradbury Landing, Occator...) and look for the car on them.
const FINDS_APPROACH = import.meta.env.DEV ? !! window.worldDriveFindsTest?.approach : true;
// How far (m) from a lander already found its drop-in is, east of it and facing it.
const LANDER_CLEAR = 40;

const $ = id => document.getElementById( id );
const frame = () => new Promise( resolve => requestAnimationFrame( resolve ) );
// How far (m) the Earth curves away under the scene's flat frame ( east, north ) m from its middle.
const curve = ( east, north ) => ( east * east + north * north ) / ( 2 * EARTH_RADIUS );
// How far over the sea's height the water is where sea.js's waterAt says `at`: a big lake's height
// in a square all of which is the lake, 0 on the sea or a coast, and null on land or without the map.
const riseOf = at => at?.kind === 'lake' ? at.lake.height : at?.kind === 'sea' || at?.kind === 'coast' ? 0 : null;
// Whether sea.js's waterAt says `at` is `lake`'s water (lakes.js's; null for the sea's): a square all
// of which is that lake, or the sea or a coast.
const isWater = ( at, lake ) => riseOf( at ) !== null && ( at.lake ?? null ) === lake;
// Whose water ( lat, lon ) in degrees is beside another driver, where a surface of it is yours or
// they're riding on it (see CLOSE and AT_SURFACE), from the map as it is now: { over, lake } as
// riseOf and waterAt say on the sea, a coast or a big lake's square, or on land a big lake's whose
// shore crosses its square (sea.js's lakeShore); else null.
function waterBy( lat, lon ) {

	const at = waterAtNow( lat, lon );
	const shore = at?.kind === 'land' ? lakeShore( lat, lon ) : null;
	if ( shore ) return { over: shore.height, lake: shore };
	return riseOf( at ) === null ? null : { over: riseOf( at ), lake: at.lake ?? null };

}
const _p = new Vector3();
const _inverse = new Matrix4();
const _q = new Quaternion();
const _skyTurn = new Quaternion();
const _side = new Vector3();
const _ahead = new Vector3();
const _velocity = new Vector3();
const _skim = new Vector3();
const _skimFrom = new Vector3();
const _focus = new Vector3();
const _sun = new Vector3();
const _before = new Matrix4();
const _carAt = new Vector3();
const _trafficAt = new Vector3();
// The car in the shade on the Earth (sunShadows): how much of the sun's light still reaches it there
// (the sky's all round does), how often (s) it's looked for, and how far (m) toward the sun.
const IN_SHADE = 0.22;
const SHADE_LOOK = 0.12;
const SHADE_REACH = 220;
const _sunWay = new Vector3();
const _shadeFrom = new Vector3();
const _shadeUp = new Vector3();
const _shadeSide = new Vector3();
const _shadeAt = new Vector3();
const _carAhead = new Vector3();

// key: the Maps key (none: our own globe of the Earth, and with no earthVisit either, the test pad);
// left: free drives left today; visit: the visit's token, for posting scores; earthVisit: boot.js's
// way to the Earth's drive, asked for only when the page first drives there (openEarth): a promise
// of { key, left, visit } (the robot check again, and one of the day's Earth drives), or of null
// when there's none (boot.js has said why: the used-up notice, or a word on the robot check); none
// without a Worker, or with maps off (the test pad); opensOn: the world the globe opens on (a
// page opened on a link to another world: worlds.js's id), the Earth unless it's said;
// worker: whether there's a Worker (not on the dev server alone);
// googleClientId: the sign-in button's, for the Supporter Pass ('' when there's no signing in with
// Google); passwords: whether there are usernames and passwords, turnstileSiteKey their robot
// checks' (supporter.js, account.js);
// live: whether the Worker has driving with others on (its /api/config says), and liveReason why
// not when it's off for the rest of the day; liveMoon: whether it's on on the Moon (its rooms have a
// budget of their own: null when the Worker doesn't say), and liveMoonReason why not the same way
// (none when it's switched off there); liveWorlds: every world's at once, { earth, moon, mars,
// vesta, ceres: { open, reason } } (null from a Worker from before: the Earth's and the Moon's are
// then the keys before, and the rest are off: live.js's worldsOf);
// earthClosed: { onEarth, world, usedUp } when there's no Earth this visit: used up for today, a page
// turned away as it loaded by a Worker from before the globe's visit (usedUp: picking it shows
// boot.js's notice). The globe opens on `world` (a place's link flies there itself), or else the Moon
// (FALLBACK), never limited, and picking the Earth calls onEarth( at ) instead; orreryFirst: a plain
// load, which opens on the orrery with nothing shown behind it (no world's ground fetched until one's
// picked, or it's closed: then the Moon; the Earth picked turns the page to its own globe, in place);
// challengeLink: a "challenge a friend" link's ({ link: { challenge, vs }, answer }, boot.js), or a
// promise of it (or of null: no link), opened once the globe is up and it's here (challenges.js);
// adsense: /api/config's { client, slot } while Google's ads are on (ads.js), else null.
export async function start( { key, left = null, visit: token = null, earthVisit = null, opensOn = null, worker = true, googleClientId = '', passwords = false, turnstileSiteKey = '', live: liveOn = false, liveReason = '', liveMoon = null, liveMoonReason = '', liveWorlds = null, earthClosed = null, orreryFirst = false, challengeLink = null, adsense = null, startTest = null } ) {

	// (The globe's visit to begin with; the Earth's once the page has its Earth drive: setVisit.)
	let visit = token ?? VISIT_TEST?.visit ?? null;
	// The Earth shut for the whole visit (today's drives used up): it's left out of "who's driving" and
	// an Earth challenge's Start says it needs an Earth drive.
	const earthShut = !! earthClosed?.usedUp;
	// The Earth's globe not shown yet: a plain load's, behind its orrery, till the Earth's picked
	// (setWorld turns to it then as to any other world).
	let earthHidden = orreryFirst;
	// Play stats for the owner's admin page (stats.js): only a real visit's, counts with nothing of who.
	// (With the start test's half this page is in, if any: orrery-first.js.)
	const stats = createStats( { visit: token ?? STATS_TEST?.visit ?? null, startTest } );
	// When a problem was last counted (for how the visit ended: leftAs).
	let problemAt = - Infinity;
	for ( const name of [ 'add', 'once' ] ) {

		const count = stats[ name ];
		stats[ name ] = ( metric, ...rest ) => {

			if ( metric === 'problem' ) problemAt = performance.now();
			return count( metric, ...rest );

		};

	}

	stats.onLeave( leftAs );
	const onWhat = deviceOf( { coarse: matchMedia( '(pointer: coarse)' ).matches, width: screen.width, height: screen.height } );
	if ( lastPage.killed ) {

		stats.once( 'crash', `${ wasAt( lastPage ) } ${ onWhat } page_killed` );
		console.warn( 'World Drive: the last page here was closed by the browser', lastPage.kills );

	}
	const vehicles = await loadVehicles();
	screens.hideSplash();

	// A phone draws at 1.5 pixels a point at most (a 3x iPhone's full 3 is 4 times the pixels, and
	// what runs Safari out of graphics memory).
	const phoneScreen = !! window.matchMedia?.( '(pointer: coarse)' ).matches;
	const topRatio = Math.min( window.devicePixelRatio, phoneScreen ? 1.5 : 2 );
	// No antialiasing on a screen fine enough not to need it (a Retina one's 2 pixels a point: its
	// multisampled canvas was 4 times the screen's pixels drawn and resolved every frame, quality.js).
	const renderer = new WebGLRenderer( { antialias: multisample( topRatio ), alpha: true, logarithmicDepthBuffer: true } );
	renderer.setPixelRatio( topRatio );
	setDrawRatio( () => renderer.getPixelRatio() );
	// The 3D lost while playing (the phone out of graphics memory): say so, rather than a frozen page.
	renderer.domElement.addEventListener( 'webglcontextlost', event => {

		event.preventDefault();
		console.warn( 'World Drive: the 3D graphics were lost' );
		stopFrames();
		stats.once( 'crash', `${ wasAt( whereNow() ) } ${ onWhat } graphics_lost` );
		// (Back to where it was driving, pinned on the globe: lost-3d.js.)
		const again = () => {

			const to = addressAt( location.href, drivingAt() );
			if ( to === location.href ) location.reload();
			else location.replace( to );

		};

		// Lost behind another tab or app: started again as it's back in sight, with no notice to press.
		if ( startsAgain( { hidden: document.hidden, back: backAt } ) ) {

			if ( ! document.hidden ) return again();
			return document.addEventListener( 'visibilitychange', again, { once: true } );

		}

		graphicsLost();
		screens.notice( 'error', { message: LOST_3D, onRetry: again } );

	} );
	let backAt = - Infinity;
	document.addEventListener( 'visibilitychange', () => {

		if ( ! document.hidden ) backAt = Date.now();

	} );
	// (Nothing more to draw with; and where the drive is, once there can be one: both set below.)
	const stopFrames = () => renderer.setAnimationLoop( null );
	let drivingAt = () => null;
	// For the next page, should the browser close this one.
	let whereNow = () => ( { waiting: 'globe' } );
	keepPage( () => whereNow() );
	renderer.setSize( window.innerWidth, window.innerHeight );
	$( 'app' ).appendChild( renderer.domElement );
	const canvas = renderer.domElement;
	// The vehicle's shadow, cast by the sun on the ground round it (drive-sun-shadow.js).
	const sunShadow = createSunShadow( { renderer, phone: !! window.matchMedia?.( '(pointer: coarse)' ).matches } );

	const scene = new Scene();
	const camera = new PerspectiveCamera( GLOBE_FOV, window.innerWidth / window.innerHeight, 1, 1e8 );
	const lights = addLights( scene );
	const earthLight = { sun: lights.sun.position.clone(), intensity: lights.sun.intensity, sky: lights.hemisphere.intensity, colours: [ lights.hemisphere.color.clone(), lights.hemisphere.groundColor.clone() ] };
	// The Earth's light as the time of day has it (daylight.js sets it every frame there), which the
	// weather dims (weather.js): the sun's, the sky's, and how bright the day is.
	const lightBase = { sun: earthLight.intensity, sky: earthLight.sky, shade: 1 };
	// Space shows the page's starry background through the canvas; near the ground, the sky.
	scene.background = null;

	// The globe opens facing your part of the world, going by your clock.
	const home = { lat: 25, lon: MathUtils.clamp( - new Date().getTimezoneOffset() / 4, - 170, 170 ) };
	// The Earth: our own globe of it (test-globe.js, NASA's Blue Marble), whose group is the Earth's
	// frame from start to end (its world matrix takes Earth-centred positions into the scene: the
	// globe's, the rooms', the dots'); and Google's tiles (`tiles`, made by useTiles) once the page has
	// its Earth drive (with a key from the start, at once), kept in step with that frame (frameOn).
	// Until then a drop-in on the Earth asks for them first (openEarth). With no way to them at all
	// (no Worker, or maps off) the test pad is driven instead: flat ground at whatever place you drop in.
	let tiles = null;
	// (Its picture's fetched the first time it's shown: not for a plain load whose orrery picks another
	// world. The test pad's globe, with no way to Google's tiles, keeps the drawn one.)
	const { group: earth, mesh: testEarth, ellipsoid, showPicture, letGo: letGoPicture } = createTestGlobe( { picture: key || earthVisit ? EARTH_PICTURE : null, small: EARTH_SMALL, thrifty: phoneScreen } );
	placeEarth( earth, ellipsoid, home );
	// Where the Earth's frame is now (placeEarth's place), where Google's tiles are centred as they come.
	let earthAt = home;
	useFastRaycast( earth );
	scene.add( earth );
	// Day and night on the Earth by the real sun (daylight.js): its night side, and its cities' lights,
	// on our own Earth and (useTiles) on each of Google's tiles; the sky and the light while driving.
	patchNight( testEarth.material );
	const daylight = createDaylight( { earth, lights, base: lightBase, earthLight, toggle: $( 'pause' ).querySelector( '.daylight-toggle' ), thrifty: phoneScreen } );
	// The real sky while on the Earth's ground (atmosphere-sky.js, Takram's three-geospatial).
	const realSky = createAtmosphereSky( { renderer, earth } );
	scene.add( realSky.mesh );
	// Once Google's tiles are up (their first loads all in), our own Earth goes (see the frame loop).
	let tilesUp = false;
	// (The tiles' usual error target, which a plane flying fast raises: see the frame loop.)
	let usualTileError = 0;
	let usualParseJobs = 0;
	let pad = null;
	if ( ! key && ! earthVisit ) {

		pad = createPlaceholderGround();
		// (Its night too: daylight.js.)
		pad.traverse( part => part.material && [ part.material ].flat().forEach( patchNight ) );
		pad.visible = false;
		scene.add( pad );
		// On worlddrive.app there's always a Worker, so none answering means its settings didn't
		// come (or a crawler kept off /api/ by robots.txt): a word for a visitor, not the developer's.
		// (Only on the other worlds this visit: nothing to say of the Earth's test pad.)
		if ( ! earthClosed && ! orreryFirst ) screens.toast( ! worker && location.hostname === 'worlddrive.app'
			? 'Couldn\'t reach World Drive\'s server, so this is only a preview globe. Reload the page to drive on the 3D map.'
			: 'No Google 3D tiles here: a test globe, and a flat test pad wherever you drop in.', 6000 );

	}

	// Only on the other worlds this visit, or not yet (behind a plain load's orrery): out of sight.
	if ( earthClosed || earthHidden ) earth.visible = false;

	// What's driven on: Google's tiles (or the test pad), and out at sea the sea's own surface.
	const sea = createSea( { scene } );
	// Out from a coast (watchSea): when the ground's next looked at, and whether the sea's height and
	// the map have been asked for since the drop-in, and have come (or failed to); and the spot it's
	// looking round to see that it's open to the water (see OPEN_RAYS), or null.
	const seaWatch = { in: 0, asked: false, ready: false, spot: null };
	// watchSurf's next look (s).
	const surfWatch = { in: 0 };
	const tiltWatch = { in: 0, on: false, ray: new Raycaster( new Vector3(), new Vector3( 0, - 1, 0 ), 0, 4 ) };
	// And the other worlds (body.js), each shown when it's picked: its ground, what hangs in its sky
	// and its own sky (Mars's). Nothing of their files is fetched until then. Which world it is:
	// worlds.js's id, 'earth', 'moon', 'mars', 'vesta', 'ceres', 'mercury', 'venus', 'phobos', 'pluto', 'charon', 'enceladus', 'deimos' or 'bennu'.
	// (Their stars are baked with the page's renderer the first time a world needs them: sky.js.)
	setSkyRenderer( renderer );
	const bodies = Object.fromEntries( OFF_EARTH.map( id => [ id, createBody( id ) ] ) );
	for ( const body of Object.values( bodies ) ) {

		body.group.visible = false;
		scene.add( body.group, ...[ body.inSky, body.sky, body.sunSky, body.twinkles ].filter( Boolean ) );

	}

	const moon = bodies[ MOON ];
	let world = EARTH;
	const offEarth = () => world !== EARTH;
	// Whether driving with others is on the world being shown (LIVE_WORLDS: every world now); on one
	// without, you'd drive on your own, away as far as the room knows, and its live UI is hidden
	// (body[data-live], style.css). Set again on every turn to another world (setWorld).
	const liveHere = () => LIVE_WORLDS.includes( world );
	const markLive = () => {

		document.body.dataset.live = liveHere() ? 'on' : 'off';

	};
	markLive();
	// Whether the visitor asks for less motion (the orrery stands still, a world's globe comes in
	// without its fly-in), as it is now.
	const lessMotion = window.matchMedia?.( '(prefers-reduced-motion: reduce)' ) ?? null;
	const reducedMotion = () => !! lessMotion?.matches;
	// The world being driven's ground (body.js), or null on the Earth.
	const body = () => bodies[ world ] ?? null;
	// Where the globe was looking on each world when it last left it, and a turn to another world
	// waiting for it to load (setWorld).
	const lastLook = {};
	let switching = null;
	// What's driven on: the world's own ground, or Google's tiles (or the test pad) and the sea's
	// surface where it's round the vehicle, unless that's left out for a moment (`bare`: underSea).
	let bare = false;
	// (On the Earth before its tiles, with no test pad either, nothing: nothing's driven there then.)
	// (On the worlds made in the page, the landers and rovers people left there are hit too: hardware's
	// boxes, world-hardware.js.)
	// (On the Earth, its stunt ramps too: earth-tour.js, once it's come.)
	let earthTour = null;
	const grounds = () => offEarth() ? [ body().terrain, ...hardware ? [ hardware.colliders ] : [], ...boulders ? [ boulders.colliders ] : [], ...homeGarage ? [ homeGarage.colliders ] : [], ...moonBase ? [ moonBase.colliders ] : [], ...marsColony && world === COLONY.world ? [ marsColony.colliders ] : [], ...arenas ? [ arenas.colliders ] : [], ...ballRoll ? [ ballRoll.colliders ] : [] ] : [ tiles ? tiles.group : pad, ...sea.shown && ! bare ? [ sea.mesh ] : [], earthTour?.colliders ].filter( Boolean );
	const globe = new GlobeView( { camera, canvas, earth, surface: earth, ellipsoid, pin: $( 'pin' ) } );
	scene.add( globe.air );
	// The globe as each world has it (GlobeView.setBody): the Earth's, and each other world's, its
	// size, its air (the Moon none, Mars a thin dusty glow), the heights its ground can be at, its
	// heights worked out and, for a small world far from round, its level (level.js).
	const earthBody = { earth, surface: earth, ellipsoid };
	const globeBodies = Object.fromEntries( OFF_EARTH.map( id => {

		const { group, terrain, ellipsoid: shape, radius } = bodies[ id ];
		const { lowest, highest } = WORLDS[ id ];
		return [ id, { earth: group, surface: terrain, ellipsoid: shape, radius, air: LOOKS[ id ].air ?? false, lowest, highest, heightAt: ( lat, lon ) => bodies[ id ].heightAt( lat, lon ), level: levelled( id ) ? id : null } ];

	} ) );
	globe.place( globe.orbit( home.lat, home.lon ) );
	globe.capture();
	// A key from the start (a Worker from before the globe's visit, which hands one out as the page
	// loads): Google's tiles at once.
	if ( key ) useTiles( key );

	// Google's tiles, from `key` (the one session this page has): centred where the Earth's frame is
	// (ReorientationPlugin puts them there as their root arrives, and frameOn keeps them there, so
	// nothing moves under the camera as it comes), what a tap or the globe's height checks hit from
	// now on, our own Earth sunk under them till they're up.
	// Google's tiles are as sharp as the screen at its top step, whatever step quality.js has the view
	// drawn at (fewer pixels a point is a cheaper frame, not coarser buildings).
	function tileResolution() {

		tiles?.setResolution( camera, window.innerWidth * topRatio, window.innerHeight * topRatio );

	}

	function useTiles( key ) {

		tiles = createGoogleTiles( { apiKey: key, camera, renderer, site: earthAt, autoRefreshToken: false, onError: tileError } );
		stats.earthOpened();
		stats.once( 'earth_on', onWhat );
		// A phone keeps far fewer tiles than the library's 300-400 MB, and draws them a little coarser:
		// past about that, iPhones' browsers drop the page's 3D a few moments into an Earth drive.
		if ( phoneScreen ) {

			tiles.lruCache.minBytesSize = PHONE_TILE_BYTES[ 0 ];
			tiles.lruCache.maxBytesSize = PHONE_TILE_BYTES[ 1 ];
			tiles.errorTarget = PHONE_TILE_ERROR;

		}
		if ( lastPage.kills ) {

			tiles.lruCache.minBytesSize *= AFTER_CRASH;
			tiles.lruCache.maxBytesSize *= AFTER_CRASH;

		}
		tileResolution();
		tiles.group.visible = earth.visible && world === EARTH;
		scene.add( tiles.group );
		usualTileError = tiles.errorTarget;
		usualParseJobs = tiles.parseQueue.maxJobs;
		// Each tile's material takes the live weather's shading (weather.js): a no-op with no weather.
		// And the day and night (daylight.js).
		tiles.addEventListener( 'load-model', ( { scene: model } ) => {

			model.traverse( part => [ part.material ].flat().forEach( material => {

				patchGround( material );
				patchNight( material );
				patchTileShadow( material );

			} ) );
			// Each tile gets three-mesh-bvh's bounds tree the first time a ray (or the walker's body,
			// on-foot.js) comes near it, so only the triangles near it are tested (raycast.js).
			useFastRaycast( model );

		} );
		// And lets go of what it needn't hold once it's drawn (tile-memory.js).
		tiles.addEventListener( 'load-model', lightenTile );
		tiles.addEventListener( 'tiles-load-end', () => tilesUp ||= !! tiles.root && tiles.visibleTiles.size > 0 );
		testEarth.scale.multiplyScalar( 1 - PICTURE_SINK / ellipsoid.radius.x );
		earthBody.surface = tiles.group;
		if ( world === EARTH ) globe.setSurface( tiles.group );

	}

	const models = new ModelManager( { getGround: grounds, renderer } );
	if ( phoneScreen ) models.loader.register( phoneModels );
	plainGlass( models.loader );
	scene.add( models.group );
	const ground = new Ground( grounds );
	const hud = createDriveHud( $( 'hud' ) );
	// Google's mesh doesn't say what's water: water.js tells it from the ground by how it looks.
	const water = createWater( ground );
	// drive.js hands the view back to the construction app's walk controller when you get out:
	// here it only keeps where it put you, for on-foot.js (getOut).
	const walker = { keys: new Set(), enabled: false, yaw: 0, pitch: 0, pose: null, setPose( at, heading ) {

		this.pose = { at: at.clone(), heading };

	}, setMode() {} };
	const driver = new Driver( {
		camera, models, controls: walker, getColliders: grounds, hud, onStop: stopped,
		// Each landed jump, for the leaderboard: where, and in what; and for levels.
		onScore: run => {

			board.onScore( { ...run, airTime: Math.min( run.airTime, MAX_AIR ), place: placeLabel( state.place ), vehicle: state.vehicle?.id } );
			progress.landed( run, state.entry );
			landed( run );

		},
		// What World Drive drives with: F flies, Shift (or B) boosts, the kart drifts, hitting something
		// throws you into the air for stunts, and the hovercraft throws up spray on water (which every
		// ride drives on as on the ground). Its effects (bursts, fewer on a phone and calmer for those
		// asking for less motion) as screen-fx.js sets them.
		fly: false, booster: true, drift: true, crash: 'launch', water, effects: { detail: 1, calm: false },
		// T: plane mode (plane.js): not during a challenge's run (but a hoop run's), and its distance not counted for
		// levels (driven). Its rolls and loops score through payTricks as a jump's tricks do (bounded:
		// plane-tricks.js), and its run carries on once it's down, so runScore isn't touched here:
		// landed() works out each pass's points from the run's score as for any jump.
		plane: true,
		// (A hoop run, the Moon's, is flown: challenges.js makes the ride a plane for it.)
		canPlane: () => challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ) && challenges.run.challenge.kind !== 'hoops' ? 'No plane during a challenge run' : null,
		// The far worlds' loose ground (worlds.js's `surface`, drive-surface.js): not the Earth's, and not
		// during a challenge's run, whose times were set on the handling as it was.
		// (On a planet course, the course's own: arenas.js.)
		surfaceOf: () => offEarth() && ! ( challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ) ) ? arenas?.surface() ?? WORLDS[ world ].surface ?? null : null,
		// Skid marks on the Earth's roads (drive-tracks.js's `skid`): kept while the scene's frame is
		// the same place's (a pause, a new ride, R), cleared when it's moved to a new one.
		skidsOf: () => offEarth() ? null : origin ?? EARTH,
	} );
	// The rush at full boost, overdrive's flashing edges and the camera's jolts and shakes, with their
	// switch in the pause menu (screen-fx.js), which draws the world through the rush.
	const screenFx = createScreenFx( { renderer, driver, toggle: $( 'pause' ).querySelector( '.camera-toggle' ), touch: () => document.body.classList.contains( 'touch' ) } );
	// How much the view costs to draw, kept to what this computer draws smoothly (quality.js): fewer
	// pixels a point, then no contact shading, then no glow, as a slow frame rate asks.
	// (A phone has no glow or contact shading to give up: screen-fx.js.)
	const quality = createQuality( { renderer, top: topRatio, effects: ! phoneScreen, apply: step => screenFx.setQuality( step ) } );
	// Trick mode (the pause menu's switch, kept in this browser): walls bounce the car off and throw it
	// up, for stunts. Off (the default), it slides along walls; jumps off ramps, spins and flips still
	// score either way (drive.js's walls).
	{

		const TRICKS_KEY = 'world-drive.tricks';
		const toggle = $( 'pause' ).querySelector( '.tricks-toggle' );
		const on = storage( () => localStorage.getItem( TRICKS_KEY ) ) === 'on';
		driver.walls = on ? 'bounce' : 'slide';
		toggle.checked = on;
		toggle.addEventListener( 'change', () => {

			driver.walls = toggle.checked ? 'bounce' : 'slide';
			storage( () => localStorage.setItem( TRICKS_KEY, toggle.checked ? 'on' : 'off' ) );

		} );

	}

	// Realistic driving (the pause menu's switch, kept in this browser, off unless turned on): steering
	// by the turning circle, a limit to the tyres' grip, rolling on when let go of, and Space a
	// handbrake (drive.js's REAL). Never in a challenge's run (see the frame).
	let realistic = false;
	{

		const REALISTIC_KEY = 'world-drive.realistic';
		const toggle = $( 'pause' ).querySelector( '.realistic-toggle' );
		realistic = storage( () => localStorage.getItem( REALISTIC_KEY ) ) === 'on';
		toggle.checked = realistic;
		toggle.addEventListener( 'change', () => {

			realistic = toggle.checked;
			storage( () => localStorage.setItem( REALISTIC_KEY, realistic ? 'on' : 'off' ) );

		} );

	}

	// Real physics (the pause menu's switch, kept in this browser, off unless turned on): the car in
	// Rapier, on sprung wheels, with weight, skids and tumbling crashes (drive-physics.js). Rapier is a
	// 1.7 MB download, fetched only once it's on. Never in a challenge's run (see the frame).
	let physics = false;
	let handbrakeShown = false;
	{

		const PHYSICS_KEY = 'world-drive.physics';
		const toggle = $( 'pause' ).querySelector( '.physics-toggle' );
		physics = storage( () => localStorage.getItem( PHYSICS_KEY ) ) === 'on';
		toggle.checked = physics;
		toggle.addEventListener( 'change', () => {

			physics = toggle.checked;
			storage( () => localStorage.setItem( PHYSICS_KEY, physics ? 'on' : 'off' ) );

		} );

	}

	const state = { mode: 'globe', place: null, entry: null, vehicle: null, drop: null, leaving: false, gettingOut: false, walkPaused: false, sighting: false };
	// In the scene with a ride: driving it, paused, or out of it on foot.
	const inScene = () => state.mode === 'driving' || state.mode === 'paused' || state.mode === 'walking';
	// On foot (on-foot.js): out of the ride (G), walking, running, the jetpack (its tank bigger with
	// the Supporter Pass) and parkour, on what the ride drives on, in the world's gravity.
	const footMoves = new Set();
	const onFoot = createOnFoot( {
		scene, camera, canvas, root: $( 'drive-ui' ), getColliders: grounds,
		gravity: () => offEarth() ? WORLDS[ world ].gravity ?? 1 : 1,
		fuel: () => isPro() ? JET.pass : JET.free,
		onGetIn: () => state.mode === 'walking' && drive(),
		onPause: () => pauseWalk(),
		onMove: kind => {

			if ( footMoves.has( kind ) ) return;
			footMoves.add( kind );
			stats.add( 'on_foot', kind );

		},
		toast: ( text, ms ) => screens.toast( text, ms ),
	} );
	// Dressed again when the Garage's "You" tab changes what you wear.
	onCharacterChange( () => onFoot.redress() );
	// Where the scene's frame is now ({ lat, lon, height }: degrees, and m over the world's ellipsoid
	// or sphere), which on a small world moves with the car (follow), as `state.place` (where you
	// dropped in, the leaderboard's place and the challenges') doesn't; and how many times it has
	// moved with it (for the tests).
	let origin = null;
	let recentres = 0;
	// Boost pads on the ground as you drive (pads.js), never on water, with their switch in the
	// pause menu.
	// The music, and its switches (the pause menu's, with its volume, and the globe panel's).
	const music = createMusic( { enabled: MUSIC } );
	{

		const toggles = document.querySelectorAll( '.music-toggle' );
		const level = $( 'pause' ).querySelector( '.music-level' );
		const show = ( { on, volume } ) => {

			for ( const toggle of toggles ) toggle.checked = on;
			level.value = String( Math.round( volume * 100 ) );
			level.disabled = ! on;

		};

		show( music );
		for ( const toggle of toggles ) toggle.addEventListener( 'change', () => music.setOn( toggle.checked ) );
		level.addEventListener( 'input', () => music.setVolume( Number( level.value ) / 100 ) );
		music.onChange( show );
		if ( import.meta.env.DEV ) window.worldDriveMusic = music;

	}

	// The ride's engine, tyres, road and wind (engine-sound.js), and its switch in the pause menu.
	const engineSound = createEngineSound( { enabled: MUSIC } );
	{

		const toggle = $( 'pause' ).querySelector( '.engine-toggle' );
		const level = $( 'pause' ).querySelector( '.engine-level' );
		toggle.checked = engineSoundOn();
		level.value = String( Math.round( engineVolume() * 100 ) );
		level.disabled = ! toggle.checked;
		toggle.addEventListener( 'change', () => {

			setEngineSoundOn( toggle.checked );
			level.disabled = ! toggle.checked;

		} );
		level.addEventListener( 'input', () => setEngineVolume( Number( level.value ) / 100 ) );
		if ( import.meta.env.DEV ) window.worldDriveEngine = engineSound;

	}

	const pads = createBoostPads( { scene, driver, ground, water, toggle: $( 'pause' ).querySelector( '.pads-toggle' ), onPad: () => progress.pad() } );

	const panel = setUpPanel( {
		root: $( 'globe-ui' ),
		vehicles,
		flyTo: place => flyToPlace( place ),
		onDrive: place => dropIn( place ),
		onClearPin: () => pinAt( null ),
		// Its Worlds button: the orrery, to pick a world from.
		onWorlds: opener => openOrrery( opener ),
		// (Its kind only, for the play stats: never what was typed.)
		onSearch: kind => stats.add( 'search', kind ),
		onQuick: kind => stats.add( 'quick', kind ),
		// A mini game's picture under the quick row: to its own page, or its world, dropped in at its spot.
		onPlay: game => {

			if ( playPage( game ) ) return;
			const place = worldSpot( game.spot );
			stats.add( 'game_bubble', game.id );
			flyToPlace( place ).then( () => state.mode === 'globe' && globe.pin?.id === place.id && dropIn( place ) );

		},
		onAchievements: () => openAchievements(),
		// The Earth shut this whole visit. (Not once the real Earth's free try is had: City Drive is
		// there on the Earth as often as you like, so the dice go on landing there.)
		earthOut: () => !! earthClosed,
		// The real 3D Earth for the pin's card (panel.js): the pass's (or the owner's, or a page with no
		// Worker to ask), the free try had on this page, one to have, or had.
		realEarth: () => isPro() || seenPro() || tiles && ! earthMetered ? 'mine'
			: earthMetered && earthDrops < FREE_EARTH_DROPS ? 'open'
				: earthMetered || earthVisit?.refused?.() || hadEarth() ? 'pass' : 'try',
		// Off to City Drive: counted, and this visit's token left for its page to count its driving with.
		onCity: () => {

			stats.openedCity();
			leaveForCity();

		},
		// Surprise me's dice on another world: the play stats, and (from a used-up Earth) a word why.
		onSurprise: ( spot, { from, earthOut: out } ) => {

			stats.add( 'quick', out ? 'surprise_earth_out' : 'surprise_away' );
			if ( out && from === EARTH ) screens.toast( `The Earth is shut for this visit, so here's ${ TheWorld( spot.world ) } instead: free to drive.`, 6000 );

		},
	} );
	panel.vehiclePicker( $( 'pause' ).querySelector( '.vehicles' ), vehicle => swapVehicle( vehicle ) );
	globe.onPick = place => {

		stayPut();
		pinAt( { ...place, name: 'Dropped pin', region: '', ...offEarth() ? { world } : {} } );
		stats.once( 'funnel', 'pin' );

	};
	// The Garage and the Supporter Pass, by both ride pickers (garage.js, pass.js).
	const garage = setUpGarage( {
		vehicles, panel, models, current: () => state.entry && { entry: state.entry, vehicle: state.vehicle },
		onLook: () => live?.setRide( state.vehicle.id, lookOf( state.vehicle ) ),
		onOpen: () => stats.add( 'garage_open', 'all' ),
		onEdit: ( part, changed ) => {

			stats.add( 'garage_edit', part );
			// A look changed (not the same choice picked again), for the achievements (progress.js).
			if ( changed ) progress.look();

		},
		// Its ▶ Boost as driving's: no flare for a visitor asking for less motion, fewer sparks on a phone.
		effects: driver.effects,
		// The "You" tab's "Your ride's": as the ride being driven (or parked) has its driver dressed.
		characterDress: () => dressOf( state.entry ),
		// The pause menu's Garage, out walking: on the "You" tab.
		walking: () => state.mode === 'walking' || state.walkPaused,
		// A level's look bought early with coins (coins.js).
		coins: {
			balance: () => coinsNow(),
			buy: async ( id, kind = 'look' ) => {

				const result = await buyWithCoins( board.player, id, coinsNow() );
				stats.add( 'coins', result.ok ? `buy_${ kind }` : 'poor' );
				return result;

			},
		},
	} );

	// The leaderboard, from the trophy on the globe and in the pause menu. "Only here" is the place
	// being driven, or on the globe the one pinned.
	const board = setUpLeaderboard( {
		dialog: $( 'leaderboard' ),
		card: $( 'best-card' ),
		vehicles,
		worker,
		getPlace: () => placeLabel( state.mode === 'globe' ? panel.pinned : state.place ),
		// A new player: linked to the account signed in here, then the XP driven before it claimed
		// (after the link, so a supporter's claim counts with the pass; linkPlayer never throws, and
		// once linked, onLinked below has sent the claim already).
		onPlayer: async () => {

			miniScores.changed();
			refreshCoins( board.player );
			stats.add( 'board', 'named' );
			await linkPlayer();
			progress.report();

		},
		onName: () => {

			live?.rehello();
			miniScores.changed();

		},
		onOpen: () => stats.add( 'board', 'open' ),
	} );
	board.setVisit( visit );
	// The Ceres ball's bests, up to their boards (mini-scores.js; ball-roll.js tells of them).
	const miniScores = createMiniScores( { board, visit: () => visit } );
	miniScores.changed();

	// Levels (progress.js, profile.js): XP for what's driven, kept with the leaderboard player (or
	// in this browser until there's one), the bar and pop-ups while driving, a level-up's burst, and
	// the profile card on the globe's panel. A level reached unlocks Garage looks (paint.js asks
	// getLevel). The others in a room see it at the page's next hello there (the room looks it up):
	// saying hello again for each level would have the room see the driver leave and join.
	let profile = null;
	// Discoveries (finds.js): made just below, once progress is (it sends what's collected).
	let finds = null;
	let hardware = null;
	let boulders = null;
	let homeGarage = null;
	let moonBase = null;
	let arenas = null;
	let ballRoll = null;
	let basePin = null;
	let colonyPin = null;
	let marsColony = null;
	let colonyHud = null;
	let colonyPanel = null;
	let colonyView = null;
	// Into the overhead view once the car's down at the colony (a drop-in at "Your Mars colony").
	let colonyViewNext = false;
	let baseCollect = null;
	const progress = createProgress( {
		worker,
		visit: () => visit,
		player: () => board.player,
		onChange: () => profile?.render(),
		onPop: event => profile?.pop( event ),
		onLevelUp: event => {

			stats.add( 'level_up', 'all' );
			profile?.levelUp( event );

		},
		onAchievement: event => notifyAchievements( event ),
		// The Worker's list of the player's Discoveries: those found on another device go in this
		// browser's book; those this browser has that the list lacks are sent again.
		onFinds: ids => finds?.applyServer( ids ) ?? [],
	} );
	// The data lens (lens.js, docs/world-drive.md "Data lens"): the "Heights" button and L, colouring a
	// far world's ground by its measured heights. Its own button, bar and key; told the world and mode.
	const lens = createLens( { root: document.body, body, car: () => inScene() ? carOnWorld() : null } );
	// Discoveries (finds.js, docs/world-drive.md "Discoveries"): real, named places on the other worlds,
	// each a glowing beacon to drive or fly to; collecting one shows a card of true facts with its
	// height in the very data the ground is built from. Pins on the globe, a pointer to the nearest
	// while driving, a book per world; they count for XP and achievements (progress.js sends them).
	finds = createFinds( {
		root: document.body,
		camera,
		bodyOf: id => bodies[ id ] ?? null,
		progress,
		// The card's "See the heights": the data lens on.
		onLens: () => lens.set( true ),
		onShowPlace: place => flyToPlace( place ),
		// The book's "Drive to it": back to the globe if driving, then a drop-in on its place (which
		// starts the car 2.5 km out, facing it: dropIn, below).
		onDriveTo: find => {

			const place = worldSpot( find.id );
			if ( ! place ) return;
			if ( state.mode !== 'globe' ) toGlobe();
			dropIn( place );

		},
		toast: text => screens.toast( text ),
		pause: () => pauseDrive(),
		menu: $( 'pause' ),
		// A find collected outside a challenge's run: the boost rush (find-rewards.js).
		onCollect: () => driver.rush( RUSH ),
		// Tom (Dec 18): no beam of light standing in the middle of the Ceres ball's dome.
		hidden: ( lat, lon ) => ballRoll?.covers( lat, lon ) ?? false,
	} );
	finds.setWorld( world );
	// The hardware people left on these worlds (world-hardware.js): landers, rovers and crash sites, set
	// down where they are, near the car.
	hardware = createWorldHardware( { bodyOf: id => bodies[ id ] ?? null, toast: ( text, ms ) => screens.toast( text, ms ) } );
	hardware.setWorld( offEarth() ? world : null );
	// Your garage on the Moon (home-garage.js, coins-rules.js's HOME): built near the car there with
	// what's bought for it; driving in opens the coin shop.
	homeGarage = createHomeGarage( {
		bodyOf: id => bodies[ id ] ?? null,
		owned: () => ownedItems(),
		name: () => board.player?.name ?? '',
		level: () => progress.level,
		carAt: target => state.entry && inScene() ? state.entry.pivot.getWorldPosition( target ) : null,
		onArrive: () => {

			stats.add( 'coins', 'arrive' );
			screens.toast( 'Welcome home! Spend your coins on your garage here.', 5000 );
			coinShop.open();

		},
	} );
	homeGarage.setWorld( offEarth() ? world : null );
	// Your Moon base round the garage (moon-base.js, base.js; docs/world-drive.md "Your Moon base"):
	// what's built of it, the drills out in their craters, and driving up to collect: the Worker says
	// what each pays.
	moonBase = createMoonBase( {
		bodyOf: id => bodies[ id ] ?? null,
		owned: () => ownedItems(),
		base: () => baseNow(),
		carObject: () => state.entry && inScene() ? state.entry.pivot : null,
		// The gold statue's ride: the one being driven.
		car: () => state.entry && state.vehicle ? { id: state.vehicle.id, model: state.entry.pivot } : null,
		onReach: id => reachBase( id ),
		coins: () => coinsNow() ?? 0,
		// (For the long shadows its buildings throw, base-ground.js.)
		sun: () => bodies[ HOME.world ]?.material.uniforms.sun.value ?? null,
		renderer, garage: () => homeGarage?.model ?? null, phone: phoneScreen,
	} );
	moonBase.setWorld( offEarth() ? world : null );
	// The planet courses (arenas.js, arena-rules.js; docs/world-drive.md "Planet courses"): drift and
	// jump courses on Mars, the Moon and Enceladus, built near the car there, scored on style, with
	// all-time boards; listed in Challenges.
	arenas = createArenas( {
		bodyOf: id => bodies[ id ] ?? null,
		driver, root: $( 'drive-ui' ),
		player: () => board.player, pickName: ( ...args ) => board.pickName( ...args ),
		visit: () => visit, vehicle: () => state.vehicle?.id ?? 'go-kart', worker,
		busy: () => !! challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ),
		// A course's Go (or Run it again): back to the globe if driving, then a drop-in at its start.
		onGo: place => {

			stats.add( 'arena', 'go' );
			if ( state.mode !== 'globe' ) toGlobe();
			dropIn( place );

		},
		toast: ( text, ms ) => screens.toast( text, ms ),
		stats,
	} );
	arenas.setWorld( offEarth() ? world : null );
	// The ball arena on Ceres (ball-roll.js, ball-arena.js, ball-rules.js; docs/world-drive.md "The
	// ball arena on Ceres"): a closed arena put down with the car in it on every Ceres drop-in, where
	// the car drives on its floor, walls and ceiling by its own rules (driver.arena) and pushes a giant
	// ball into goals; its hits, kicks and goals are stunt tricks. All in the page: nothing to the Worker.
	ballRoll = createBallRoll( {
		bodyOf: id => bodies[ id ] ?? null,
		driver, root: $( 'drive-ui' ),
		toast: ( text, ms ) => screens.toast( text, ms ),
		stats,
		busy: () => !! challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ),
		onBest: ( game, score ) => miniScores.noted( game, score ),
	} );
	ballRoll.setWorld( offEarth() ? world : null );
	// Its Collect button and "ready" chip while driving there.
	baseCollect = createBaseCollect( {
		root: $( 'drive-ui' ), offer: () => moonBase.offer(), collectNow: () => moonBase.collectNow(),
		heading: () => driver.heading ?? 0,
		// (By the base only, not over a drive somewhere else on the Moon.)
		next: () => state.mode === 'driving' && baseNow() && ( moonBase.away() ?? Infinity ) < 350 ? nextBuild( ownedItems(), coinsNow() ) : null,
		onNext: () => {

			stats.add( 'base', 'next' );
			coinShop.open();
			document.querySelector( '#coin-shop .base-part' )?.scrollIntoView();

		},
		plan: () => state.mode === 'driving' ? moonBase.plan() : null,
		// Built where its plan stands: bought as in the coin shop, and up it comes (moon-base.js's rise).
		onBuild: async item => {

			stats.add( 'base', 'build_here' );
			const here = carOnWorld();
			const back = here && moonBase.stepBack( here );
			const { ok, words } = await coinShop.buyNow( item );
			// (Put back from under it, facing it.)
			if ( ok && back && state.mode === 'driving' ) {

				driver.speed = 0;
				driver.moveBy( back.de, back.dn, back.heading );

			}

			if ( ok ) coinPop( `${ item.icon } ${ item.name }!` );
			if ( words ) screens.toast( words, 5000 );

		},
	} );
	// Your Mars colony (mars-colony.js, colony.js, colony-panel.js; docs/world-drive.md "Your Mars
	// colony"): your own grid of buildings by Jezero, the quarry's rocks to smash for ore, the truck's
	// load, unloading at the lander, and the planner.
	let nextDiscovery = 0;
	// One driving job asked of the Worker at a time (the car sits in range for a while).
	const colonyJob = async job => {

		if ( performance.now() < nextDiscovery ) return;
		nextDiscovery = Infinity;
		try {

			await job();
			marsColony?.refresh();

		} finally {

			nextDiscovery = performance.now() + 2500;

		}

	};
	const cargoText = goods => Object.entries( goods ).map( ( [ res, amount ] ) => amount + ' ' + res ).join( ', ' );
	marsColony = createMarsColony( {
		onDiscover: async site => {

			if ( performance.now() < nextDiscovery ) return;
			nextDiscovery = Infinity;
			try {

				const result = await discover( board.player, site.id );
				if ( result.ok ) screens.toast( `You found the ${ site.name }! ${ site.fact } +$${ result.reward }`, 7500 );

			} finally {

				nextDiscovery = performance.now() + 5000;

			}

		},
		clock: () => colonyClock(),
		// The driving jobs (Tom, 2026-12-19: "I do like the driving around part"): a far place found,
		// materials loaded at the lander and driven to a building site, an event out on the plain.
		onExplore: one => colonyJob( async () => {

			const result = await exploreDistrict( board.player, one.id );
			if ( ! result.ok ) return;
			stats.add( 'colony', 'explore' );
			screens.toast( `🚩 You found ${ one.name }! ${ one.does }. New plots are open there. +$${ result.reward }`, 8000 );

		} ),
		onLoad: n => screens.toast( n > 1 ? `🚧 Building materials loaded for ${ n } sites. Drive to an orange beam to finish one.` : '🚧 Building materials loaded. Drive to the orange beam to finish the site.', 6000 ),
		onSupply: site => colonyJob( async () => {

			const result = await supplySite( board.player, site.x, site.y );
			if ( ! result.ok ) return;
			stats.add( 'colony', 'supply' );
			screens.toast( `🏗️ Delivered! The ${ kindOf( site.k ).name.toLowerCase() } is built. +$${ result.pay }`, 6000 );

		} ),
		onEvent: event => colonyJob( async () => {

			const result = await claimEvent( board.player, event.id );
			if ( ! result.ok ) return;
			stats.add( 'colony', 'event' );
			screens.toast( `${ event.icon } ${ event.name }: done! +${ Object.entries( result.pay ).map( ( [ res, n ] ) => res === 'cash' ? '$' + n : `${ n } ${ res }` ).join( ', +' ) }`, 7000 );

		} ),
		// A deposit out in the dark, driven out to (the redesign's scouting).
		onScout: async one => {

			if ( performance.now() < nextDiscovery ) return;
			nextDiscovery = Infinity;
			try {

				const result = await scoutDeposit( board.player, one.id );
				if ( result.ok ) {

					stats.add( 'colony', 'scout' );
					screens.toast( one.res === 'ice' ? `🧊 You found buried ice! Put up a beacon near it to build drills there. +$${ result.reward }` : `🪨 You found an ore vein! Put up a beacon near it to dig it. +$${ result.reward }`, 7000 );
					marsColony?.refresh();

				}

			} finally {

				nextDiscovery = performance.now() + 3000;

			}

		},
		bodyOf: id => bodies[ id ] ?? null,
		colony: () => colonyNow(),
		gone: id => rockGone( id ),
		load: () => loadNow(),
		carObject: () => state.entry && inScene() ? state.entry.pivot : null,
		onSmash: rock => {

			if ( rock.level > levelOf( colonyNow() ).n || ! smashed( rock.id ) ) return false;
			stats.add( 'colony', 'smash' );
			// Breaking through a rock costs a little speed (0.82 till 2026-12-23: a row of them stopped the
			// truck dead), and kicks the view.
			driver.speed *= 0.93;
			driver.jolt?.( - 2.5, 0.12 );
			if ( driver.motion && document.body.classList.contains( 'touch' ) ) navigator.vibrate?.( 30 );
			const row = marsColony?.nextChain() ?? 1;
			coinPop( `+${ cargoText( yieldOf( rock ) ) }${ row > 1 ? ` ×${ row }` : '' }` );
			if ( haulNow().length === 1 ) screens.toast( `🚚 Cargo on the truck! Smash more (it holds ${ truckNow() }), then drive into the green ring round your lander to unload.`, 6000 );
			return true;

		},
		onRefused: rock => {

			if ( rock.level > levelOf( colonyNow() ).n ) {

				screens.toast( 'Reach level 3 to mine rare metals.', 4000 );
				return;

			}

			stats.add( 'colony', 'full' );
			screens.toast( `🚚 Your truck's full (${ loadNow() } cargo). Take it to your lander (the green beam) to unload.`, 5000 );

		},
		onUnload: () => unloadHaul(),
		terra: () => terraNow(),
		// (For its shadows, colony-ground.js.)
		sun: () => bodies[ COLONY.world ]?.material.uniforms.sun.value ?? null,
		renderer, phone: phoneScreen,
	} );
	marsColony.setWorld( offEarth() ? world : null );
	let wayAt = 0, wayTo = null;
	colonyHud = createColonyHud( {
		root: $( 'drive-ui' ),
		offer: () => marsColony.offer(),
		unloadNow: () => marsColony.unloadNow(),
		load: () => loadNow(),
		near: () => world === COLONY.world && state.mode === 'driving' && !! carOnWorld() && metresFromHQ( carOnWorld() ) < 250,
		plan: () => openColonyView(),
		truck: () => truckNow(),
		next: () => {

			const car = world === COLONY.world && state.mode === 'driving' && carOnWorld();
			const colony = car && colonyNow();
			if ( ! colony ) return null;
			const at = colonyOffset( car );
			// (Out for a drive somewhere else on Mars: nothing.)
			if ( Math.hypot( at.east, at.north ) > 3000 ) return null;
			// (Where to: looked at a few times a second. The arrow turns every frame.)
			if ( performance.now() > wayAt ) {

				wayAt = performance.now() + 300;
				wayTo = driveTo( colony, { at, heading: driver.heading ?? 0, load: loadNow(), truck: truckNow(), gone: rockGone, materials: marsColony.carrying(), now: colonyClock() } );

			}
			const to = wayTo;
			if ( ! to ) return null;
			const de = to.east - at.east, dn = to.north - at.north;
			return { ...to, d: Math.hypot( de, dn ), turn: Math.atan2( de, dn ) * MathUtils.RAD2DEG - ( driver.heading ?? 0 ) };

		},
	} );
	// The guide's goal, once done: its pay comes by itself, said big, and the next one's named (on
	// Collect it was one more tap, and driving, a done goal went unnoticed). Looked at now and then.
	let claimAt = 0;
	let claiming = false;
	function claimDone() {

		if ( claiming || performance.now() < claimAt ) return;
		claimAt = performance.now() + 800;
		if ( world !== COLONY.world || ! ( colonyView?.isOpen || state.mode === 'driving' ) ) return;
		const colony = colonyNow();
		const goal = colony && goalNow( colony );
		if ( ! goal?.done( colony ) ) return;
		claiming = true;
		// (A moment to see what was just built first.)
		setTimeout( async () => {

			const result = await claimColonyGoal( board.player, goal.id ).catch( () => ( { ok: false } ) );
			claiming = false;
			if ( ! result.ok ) {

				claimAt = performance.now() + 15000;
				return;

			}
			stats.add( 'colony', 'goal' );
			coinPop( `✅ +${ costText( result.pay ) }` );
			const next = goalNow( colonyNow() );
			if ( ! colonyView.isOpen ) screens.toast( `${ goal.icon } ${ goal.text }: done!${ next ? ` Next: ${ next.icon } ${ next.text }.` : ' That\'s the whole guide: the colony\'s yours.' }`, 7000 );

		}, 900 );

	}

	colonyPanel = createColonyPanel( {
		player: () => board.player,
		go: where => goToColony( where ),
		count: key => stats.add( 'colony', key ),
		toast: text => screens.toast( text, 3000 ),
		onBuilt: () => marsColony?.refresh(),
	} );
	// The colony from above, the way a city builder's played (colony-view.js): the drive paused under it.
	colonyView = createColonyView( {
		camera,
		canvas,
		colony3d: marsColony,
		player: () => board.player,
		onDrive: where => {

			if ( where !== 'quarry' ) return leaveColonyView();
			colonyView.close();
			goToColony( 'quarry' );
			setTimeout( () => screens.toast( '🪨 Drive into the rocks fast to smash them. Then head for the green beam at your lander to unload.', 9000 ), 5000 );

		},
		openPlan: () => colonyPanel.open( { near: true } ),
		count: key => stats.add( 'colony', key ),
		onBuilt: () => marsColony?.refresh(),
	} );
	onColonyChange( () => marsColony?.rocksChanged() );
	let colonyAsked = 0;
	function openColonyView() {

		if ( world !== COLONY.world || colonyView.isOpen ) return;
		if ( state.mode === 'driving' ) pauseDrive();
		if ( state.mode !== 'paused' ) return;
		screens.pause( false );
		colonyView.open();

	}

	function leaveColonyView() {

		colonyView.close();
		if ( state.vehicle !== COLONY_TRUCK && state.mode === 'paused' ) return swapVehicle( COLONY_TRUCK );
		if ( state.mode === 'paused' ) resume();

	}

	function openColonyPanel( near = false ) {

		if ( state.mode === 'driving' ) pauseDrive();
		colonyPanel.open( { near } );

	}

	// "Go to my colony" (and to its quarry): back to the globe if driving, then a drop-in there.
	function goToColony( where ) {

		const spot = where === 'quarry' ? { ...QUARRY_SPOT, id: 'mars-colony-quarry', name: 'Your quarry', region: 'Smash rocks for ore · by Jezero crater', world: COLONY.world }
			: ( SPOTS_ON[ COLONY.world ] ?? [] ).find( one => one.id === 'mars-colony' ) ?? { ...COLONY_SPOT, id: 'mars-colony', name: 'Your Mars colony', world: COLONY.world };
		if ( state.mode !== 'globe' ) toGlobe();
		dropIn( spot );
		colonyViewNext = where === 'colony';

	}

	async function unloadHaul() {

		const result = await unloadColony( board.player );
		if ( result.ok ) {

			stats.add( 'colony', 'unload' );
			const goods = cargoText( result.credited ?? { ore: result.ore } );
			coinPop( `+${ goods }` );
			const left = loadNow();
			screens.toast( `Unloaded ${ goods }.${ left ? ' Storage full. Cargo left on truck: ' + left : '' }`, 6000 );

		} else if ( result.reason === 'fast' ) screens.toast( 'That haul came back too fast to be real. Drive it home again in a moment.', 5000 );
		else if ( result.reason === 'full' ) screens.toast( '🪨 Your ore store is full. Build an ore yard (🏗️ Build, P) or let the smelter use some.', 6000 );
		else if ( result.reason === 'bad' ) screens.toast( 'Those rocks had grown back already. Smash some more.', 5000 );
		else if ( result.reason !== 'empty' ) screens.toast( colonyWhy( result.reason ), 5000 );

	}

	// Whether a place is on the colony's grid or in its quarry (boulders are kept off both).
	function nearColony( lat, lon, clear ) {

		const { east, north } = colonyOffset( { lat, lon } );
		return Math.max( Math.abs( east ), Math.abs( north ) ) < 100 + clear || Math.hypot( east - QUARRY.east, north - QUARRY.north ) < QUARRY.radius + 30 + clear;

	}

	// Its mark on the Moon's globe: a click flies there with the "Your Moon base" spot's card.
	basePin = createBasePin( {
		camera,
		bodyOf: id => bodies[ id ] ?? null,
		owned: () => ownedItems(),
		covered: () => globe.pin?.id === 'moon-base',
		onPick: () => {

			stats.add( 'base', 'globe_pin' );
			const spot = ( SPOTS_ON[ HOME.world ] ?? [] ).find( one => one.id === 'moon-base' );
			if ( spot ) flyToPlace( spot );

		},
	} );
	basePin.setWorld( world );
	basePin.setMode( state.mode );
	// The Mars colony's mark on the Mars globe: a click goes there and opens the overhead view.
	colonyPin = createColonyPin( {
		camera,
		bodyOf: id => bodies[ id ] ?? null,
		colony: () => colonyNow(),
		covered: () => globe.pin?.id === 'mars-colony',
		onPick: () => {

			stats.add( 'colony', 'globe_pin' );
			goToColony( 'colony' );

		},
	} );
	colonyPin.setWorld( world );
	colonyPin.setMode( state.mode );
	onBaseChange( () => moonBase?.setCarrying( ( baseNow()?.producers ?? [] ).filter( one => one.carrying ).map( one => one.id ) ) );
	let baseAsked = 0;
	// What a collection got, big in the middle of the screen for a moment (coin-shop.css's .coin-pop).
	function coinPop( text ) {

		const pop = document.createElement( 'div' );
		pop.className = 'coin-pop';
		pop.textContent = text;
		document.body.append( pop );
		setTimeout( () => pop.remove(), 1800 );

	}

	// The base log (base-rules.js's LOG; base-panel.js): a goal's reward claimed, from the base panel
	// or the coin shop. Counted for the play stats (base: log_claim).
	async function claimBaseGoal( goal ) {

		const result = await claimGoal( board.player, goal );
		const one = logItem( goal );
		if ( result.ok ) {

			stats.add( 'base', 'log_claim' );
			coinPop( `+${ result.got.coins } 🪙` );
			const rank = rankOf( baseNow()?.log?.claimed.length ?? 0 );
			screens.toast( `${ one.icon } ${ one.name }: 🪙 +${ result.got.coins }. Your rank: ${ rank.icon } ${ rank.name }`, 5000 );

		} else screens.toast( result.reason === 'early' ? 'That goal isn\'t done yet.' : result.reason === 'claimed' ? 'You have that one already.' : coinWhy( result.reason ), 4000 );
		return result;

	}

	// A base log goal just met (after a collection or a sale): said once a visit.
	const goalsSaid = new Set();
	function sayGoals() {

		const base = baseNow();
		if ( ! base?.log ) return;
		const owned = ownedItems();
		const fresh = LOG.filter( one => ! base.log.claimed.includes( one.id ) && ! goalsSaid.has( one.id ) && logDone( one, owned, base.log ) );
		for ( const one of LOG ) if ( logDone( one, owned, base.log ) ) goalsSaid.add( one.id );
		if ( fresh.length ) setTimeout( () => screens.toast( `🎖️ Base log goal done: ${ fresh[ 0 ].icon } ${ fresh[ 0 ].name }! Claim 🪙 ${ fresh[ 0 ].coins } in the coin shop's Moon base part.`, 7000 ), 4500 );

	}

	// Storm chaser (events.js: the car's driven into a real storm's eyewall): its coins, once a storm
	// for an account (worker/drive/storm-chase.js), and its toast. Counted for the play stats (storm:
	// chase, paid).
	async function chaseStorm( storm ) {

		stats.add( 'storm', 'chase' );
		const result = await payChase( board.player, storm, carto.lat * MathUtils.RAD2DEG, carto.lon * MathUtils.RAD2DEG, STORM_CHASE_COINS );
		if ( result.ok ) {

			stats.add( 'storm', 'paid' );
			coinPop( `+${ result.coins } 🪙` );
			screens.toast( chaseWords( storm, result.coins ), 7000 );

		} else if ( result.reason === 'nickname' ) screens.toast( `${ chaseWords( storm, 0 ) }. Pick a nickname to earn 🪙 ${ STORM_CHASE_COINS } for the next storm you chase.`, 8000 );
		else if ( result.reason !== 'chased' ) screens.toast( `${ chaseWords( storm, 0 ) }. ${ coinWhy( result.reason ) }`, 6000 );

	}

	// A run round the Moon base: the stops made and the coins in one go, said once nothing's left that's
	// ready (a while between two stops: a new run; Shackleton's drill, 1,700 km off, isn't on it).
	const RUN_GAP = 4 * 60000;
	let baseRun = null;
	function ranBase( coins ) {

		const now = Date.now();
		if ( ! baseRun || now - baseRun.last > RUN_GAP ) baseRun = { from: now, stops: 0, coins: 0 };
		baseRun.last = now;
		baseRun.stops ++;
		baseRun.coins += coins;
		if ( baseRun.stops < 2 || ( baseNow()?.producers ?? [] ).some( one => one.id !== 'base-shackleton' && ( one.carrying || one.stock >= 1 ) ) ) return;
		const { stops, from } = baseRun;
		const total = baseRun.coins;
		baseRun = null;
		const seconds = Math.round( ( now - from ) / 1000 );
		setTimeout( () => screens.toast( `✨ Everything collected! 🪙 ${ total } from ${ stops } stops in ${ Math.floor( seconds / 60 ) }:${ String( seconds % 60 ).padStart( 2, '0' ) }`, 6000 ), 1800 );

	}

	async function reachBase( id ) {

		const player = board.player;
		if ( id === 'sell' ) {

			for ( const one of ( baseNow()?.producers ?? [] ).filter( producer => producer.carrying ) ) {

				const result = await sellBase( player, one.id );
				if ( result.ok ) {

					stats.add( 'base', 'sell' );
					sayGoals();
					ranBase( result.got.coins );
					moonBase?.pop( 'sell', `+${ result.got.coins } 🪙`, { coins: 16 } );
					coinPop( `+${ result.got.coins } 🪙` );
					screens.toast( `🧊 Ice sold: 🪙 +${ result.got.coins }`, 4000 );

				} else {

					if ( result.reason === 'cap' ) stats.add( 'base', 'cap' );
					screens.toast( coinWhy( result.reason ), 5000 );

				}

			}

			return;

		}

		const item = baseItem( id );
		const result = await collectBase( player, id );
		if ( result.ok && item.makes === 'ice' ) {

			stats.add( 'base', 'pickup' );
			moonBase?.pop( id, '+1 🧊 tank', { coins: 0 } );
			coinPop( '+1 🧊 tank' );
			const pays = baseNow()?.producers.find( producer => producer.id === id )?.pays ?? item.pays;
			screens.toast( item.crater === 'pole'
				? `🧭 Shackleton ice loaded! Take it home (🚀 rocket, or Go to my garage) and drive into your garage's yard to sell it (🪙 ${ pays }).`
				: `🧊 Tank of ice loaded! Drive it home to your garage to sell it (🪙 ${ pays }).`, 7000 );

		} else if ( result.ok ) {

			stats.add( 'base', 'harvest' );
			sayGoals();
			ranBase( result.got.coins );
			moonBase?.pop( id, `+${ result.got.coins } 🪙`, { coins: Math.max( 8, Math.min( 24, Math.round( result.got.coins / 3 ) ) ) } );
			coinPop( `+${ result.got.coins } 🪙` );
			screens.toast( `${ item.icon } ${ item.makes === 'potatoes' ? 'Harvested' : item.hauls ? 'Ice the robo-hauler brought home' : 'Helium-3 collected' }: 🪙 +${ result.got.coins }`, 4000 );

		} else if ( result.reason !== 'empty' ) {

			if ( result.reason === 'cap' ) stats.add( 'base', 'cap' );
			screens.toast( coinWhy( result.reason ), 5000 );

		} else {

			const one = baseNow()?.producers.find( producer => producer.id === id );
			screens.toast( one?.drill ? `${ item.icon } No tank full yet.` : `${ item.icon } Nothing to collect yet.`, 3000 );

		}

	}

	// Boulders on the far worlds (boulders.js), round the car, solid: thickest on steep ground (crater
	// walls and rims), none on a start spot, a searched place, hardware, or where it was put down.
	{

		const RAD = Math.PI / 180;
		const near = ( a, lat, lon, within ) => {

			const radius = WORLDS[ world ].radius;
			return Math.hypot( ( a.lat - lat ) * RAD * radius, ( a.lon - lon ) * RAD * radius * Math.cos( lat * RAD ) ) < within;

		};
		const clear = BOULDERS.clear + BOULDERS.size[ 1 ];
		const blocked = ( lat, lon ) => [ ...SPOTS_ON[ world ] ?? [], ...PLACES_ON[ world ] ?? [] ].some( spot => near( spot, lat, lon, clear ) )
			|| ( world === HOME.world && near( HOME, lat, lon, clear + 110 ) )
			|| ( world === HOME.world && Object.values( CRATERS ).some( crater => near( crater, lat, lon, clear + 30 ) ) )
			|| ( world === HOME.world && ownedItems().has( 'base-road' ) && nearRoad( lat, lon, clear + 6 ) )
			|| ( world === HOME.world && onBase( lat, lon, ownedItems(), clear ) )
			|| ( world === COLONY.world && nearColony( lat, lon, clear ) )
			|| hardware.sitesOn( world ).some( site => near( site, lat, lon, clear + 60 ) )
			|| ( state.place && near( state.place, lat, lon, clear ) );
		// How steep the ground is there (0 flat to 1 at a slope of about 1 in 2.5).
		const freshness = ( lat, lon ) => {

			const b = body(), step = 4 / WORLDS[ world ].radius / RAD;
			const here = b.heightAt( lat, lon );
			if ( here == null ) return 0;
			const north = ( b.heightAt( lat + step, lon ) ?? here ) - here;
			const east = ( b.heightAt( lat, lon + step / Math.cos( lat * RAD ) ) ?? here ) - here;
			return MathUtils.clamp( ( Math.hypot( north, east ) / 4 - 0.08 ) / 0.32, 0, 1 );

		};
		boulders = createBoulders( {
			bodyOf: id => bodies[ id ] ?? null, blocked, freshness,
			detail: () => driver.effects?.detail ?? 1,
			colourOf: id => new Color( LOOKS[ id ]?.dust ?? 0x8a857c ).multiplyScalar( 0.75 ).getHex(),
		} );
		boulders.setWorld( offEarth() ? world : null );

	}

	profile = setUpProfile( {
		progress,
		player: () => board.player,
		canName: () => worker && !! visit,
		mode: () => state.mode,
		// A look to try on the ride being driven, or a ride (levels.js's ride rewards) to see.
		onGarage: reward => {

			pauseDrive();
			garage.open( ( reward?.kind === 'ride' && vehicles.find( v => v.id === reward.id ) ) || state.vehicle || panel.vehicle );

		},
		onNickname: () => {

			pauseDrive();
			board.open();

		},
		onTitle: () => live?.rehello(),
		onAchievements: () => openAchievements(),
		onDiscoveries: () => finds.openBook( offEarth() ? world : undefined ),
		// Your map (my-map.js, its own chunk): the Earth's areas and start spots this player has driven.
		onMap: () => openMap(),
		// Coins (coins.js): the balance by the XP bar, and the shop from the card.
		coins: () => coinsNow(),
		onCoins: () => coinShop.open(),
		discoveries: () => {

			const worlds = Object.keys( FINDS_ON ).map( id => finds.countOf( id ) );
			return { have: worlds.reduce( ( n, w ) => n + w.have, 0 ), of: worlds.reduce( ( n, w ) => n + w.of, 0 ) };

		},
	} );
	// Coins (coins-rules.js, coins.js; docs/world-drive.md "Coins and your garage"): the coins of the XP
	// shown less what's spent, and the shop: a bonus Earth drive, your garage's decorations, a level's
	// looks early. "Go to my garage" drops in at it on the Moon, from wherever the page is.
	function coinsNow() {

		return balance( progress.progress.xp, board.player?.id ?? '' );

	}

	const coinShop = createCoinShop( {
		coins: () => coinsNow(),
		player: () => board.player,
		supporter: () => isPro(),
		level: () => progress.level,
		// A pet adopted, renamed or dressed: the garage has it at once (home-garage.js).
		onPets: () => homeGarage?.refresh(),
		count: key => stats.add( 'coins', key ),
		onClaim: goal => claimBaseGoal( goal ),
		// The base reached a new level: said big, at the base and in the middle of the screen.
		onLevelUp: level => {

			coinPop( `${ level.icon } ${ level.name }!` );
			moonBase?.pop( 'sell', `Base level ${ level.n }`, { coins: 30 } );

		},
		beforeOpen: () => {

			if ( state.mode === 'driving' ) pauseDrive();

		},
		atHome: () => world === HOME.world && ( state.place?.name === HOME_PLACE.name || state.place?.id === 'moon-base' ) && inScene(),
		onHome: () => goHome(),
		onGarage: () => {

			if ( state.mode === 'driving' ) pauseDrive();
			garage.open( state.vehicle || panel.vehicle );

		},
		onNickname: () => {

			if ( state.mode === 'driving' ) pauseDrive();
			board.open();

		},
	} );

	function goHome() {

		if ( state.mode !== 'globe' ) toGlobe();
		dropIn( HOME_PLACE );

	}

	$( 'pause' ).querySelector( '.coins-open' )?.addEventListener( 'click', () => coinShop.open() );

	// Ride mode (ride-mode.js): the rider's own bike on a smart trainer, power meter and heart rate
	// strap, pedalling the road bike (rides/bike.js) round whatever world this is. Opened from the
	// pause; the pass's.
	// A set route's finish arch (ride-arch.js), made the first time one's ridden.
	let finishArch = null;
	const rideMode = createRideMode( {
		driver, isPro, openPass,
		onRoute: ( route, lift ) => {

			if ( ! route ) return finishArch?.hide();
			finishArch ??= createFinishArch( { scene, globe, ground } );
			finishArch.show( route, lift );

		},
		stats,
		// Where the bike is, for the ride's .FIT file: lat, lon and height over the ellipsoid.
		spot: () => {

			if ( ! state.entry ) return null;
			const { group, shape } = frameOf( world );
			group.updateWorldMatrix( true, false );
			state.entry.pivot.getWorldPosition( _p ).applyMatrix4( _inverse.copy( group.matrixWorld ).invert() );
			const at = shape.getPositionToCartographic( _p, {} );
			return { lat: at.lat * MathUtils.RAD2DEG, lon: at.lon * MathUtils.RAD2DEG, alt: at.height };

		},
		// Onto the bike (from the pause, where the sheet was opened) and riding.
		startBike: async () => {

			const bike = vehicles.find( v => v.id === 'road-bike' );
			if ( state.mode === 'paused' && state.vehicle?.id !== 'road-bike' && bike ) await swapVehicle( bike );
			else if ( state.mode === 'paused' ) resume();

		},
		leaveBike: () => {},
		// To a set route's start (ride-route.js), on the bike: by way of the globe, as a drop-in is.
		// Whether it's driving there now.
		goTo: async place => {

			const bike = vehicles.find( v => v.id === 'road-bike' );
			if ( state.mode !== 'globe' ) toGlobe();
			await dropIn( { ...place, recent: false, ride: bike } );
			return state.mode === 'driving';

		},
	} );
	const rideStar = $( 'pause' ).querySelector( '.ride-star' );
	const showRideStar = () => rideStar && ( rideStar.hidden = isPro() );
	showRideStar();
	onProChange( showRideStar );
	$( 'pause' ).querySelector( '.ride-open' )?.addEventListener( 'click', () => rideMode.open() );
	// What's bought shows: on the car (a look), on the garage, and in the balance.
	onCoinsChange( () => {

		homeGarage?.refresh();
		baseAsked = 0;
		profile?.render();
		if ( ! state.entry ) return;
		applyLook( state.entry.pivot, lookOf( state.vehicle ), state.vehicle );
		live?.setRide( state.vehicle.id, lookOf( state.vehicle ) );

	} );
	refreshCoins( board.player );

	// The look on the ride being driven, with what's unlocked now (a level can lock nothing, but a
	// look chosen on a test page waits for its level).
	onLevelChange( () => {

		if ( ! state.entry ) return;
		applyLook( state.entry.pivot, lookOf( state.vehicle ), state.vehicle );
		live?.setRide( state.vehicle.id, lookOf( state.vehicle ) );

	} );
	// A construction ride just unlocked: the room hears it at a fresh hello (it looks the player's
	// achievements up then, and shows a ride they don't have as the default one), as for a new title.
	onFeatsChange( ( _, added ) => {

		if ( added.some( id => ridesOf( id ).length ) ) live?.rehello();

	} );
	// Achievements (achievement-rules.js; the grid is achievements.js, its own chunk, loaded the first
	// time it's opened): a toast as one is earned ("Achievement: 100 km driven"), and for one that
	// unlocks a construction ride, "Unlocked: Vac truck" with the Garage a tap away, as a level-up's
	// ride is. Never over a challenge's countdown or run: they wait for its end, one after another.
	const notices = [];
	let noticeUntil = 0;
	function notifyAchievements( { ids, local } ) {

		for ( const id of ids ) {

			const feat = ACHIEVEMENTS.find( a => a.id === id );
			if ( ! feat ) continue;
			notices.push( { text: `Achievement: ${ feat.name }${ local ? ' · pick a nickname to keep it' : '' }`, ms: 4500, action: local && worker && visit ? { label: 'Pick one', onClick: () => {

				pauseDrive();
				board.open();

			} } : null } );
			if ( local ) continue;
			for ( const ride of ridesOf( id ) ) {

				const vehicle = vehicles.find( v => v.id === ride );
				if ( vehicle ) notices.push( { text: `Unlocked: ${ vehicle.name }`, ms: 7000, action: { label: 'Garage', onClick: () => {

					pauseDrive();
					garage.open( vehicle );

				} } } );

			}

		}

		showNotices();

	}

	let noticeShown = null;
	function showNotices() {

		const run = challenges?.run;
		const busy = !! run && ( run.phase === 'countdown' || run.phase === 'racing' );
		if ( ! notices.length || performance.now() < noticeUntil ) return;
		if ( busy ) return void setTimeout( showNotices, 1000 );
		// Another toast up (the challenge nudge, a level-up's, a problem): after it, not over it, as the
		// nudge waits for others.
		const toast = $( 'toast' );
		if ( ! toast.hidden && toast.textContent !== noticeShown ) return void setTimeout( showNotices, 1000 );
		// (One with a button stays its whole time, for the tap; the others four seconds before the next.)
		const { text, ms, action } = notices.shift();
		screens.toast( text, ms, action );
		noticeShown = toast.textContent;
		const hold = action ? ms : Math.min( ms, 4000 );
		noticeUntil = performance.now() + hold;
		setTimeout( showNotices, hold + 50 );

	}

	// The grid of achievements (achievements.js): its chunk the first time it's opened.
	let achievementsLoading = null;
	// Your map (my-map.js, its own chunk): the Earth's areas and start spots this player has driven.
	function openMap() {

		pauseDrive();
		import( './my-map.js' ).then( module => module.openMyMap( progress ) ).catch( err => console.error( err ) );

	}

	async function openAchievements() {

		achievementsLoading ??= import( './achievements.js' );
		try {

			const module = await achievementsLoading;
			module.openAchievements( {
				progress, vehicles, worker: !! worker, player: () => board.player,
				// The account's Discoveries (the grid's answer has them): into this browser's book.
				onFinds: ids => finds.applyServer( ids ),
				onRide: vehicle => {

					pauseDrive();
					garage.open( vehicle );

				},
				onNickname: () => {

					pauseDrive();
					board.open();

				},
			} );

		} catch ( err ) {

			achievementsLoading = null;
			screens.toast( `The achievements didn't load (${ err.message }). Try again in a moment.`, 6000 );

		}

	}

	// Linked to an account (whose players' XP counts together), or the pass bought (+50% XP): where
	// the player stands now.
	onLinked( () => progress.refresh() );
	onProChange( () => progress.refresh() );
	for ( const button of document.querySelectorAll( '.board-open' ) ) {

		button.hidden = ! worker;
		button.addEventListener( 'click', () => board.open() );

	}

	// Challenges (challenges.js, its own chunk, loaded the first time they're opened: nothing of them
	// is in the page until then): a weekly and a monthly one on each world, from the globe's
	// panel and the pause menu. Once loaded, it's told of each drop-in, arrival, pause, resumption and
	// leaving, and its frame runs after the car's.
	let challenges = null;
	let challengesLoading = null;
	// Whether the keys card has been shown this visit: a challenge's drop-in shows it over its
	// countdown instead (a longer one, to read it by), the visit's first time only (a first drive may
	// well start as a challenge), and it's put away at GO, so nothing covers the road while the clock
	// runs.
	let keysShown = false;
	// What ghosts are drawn with (ghosts.js): the others' cars, and a challenge's ghost, sharing the
	// models read from a file.
	const ghostShapes = ghostModels( models.loader );
	// The challenges' chunk, loaded and set up the first time: whether it's here.
	async function loadChallenges() {

		if ( challenges ) return true;
		challengesLoading ??= import( './challenges.js' ).then( module => module.setUpChallenges( {
			visit: () => visit, player: () => board.player, pickName: board.pickName,
			world: () => world, earthClosed, earthShut, mode: () => state.mode, place: () => state.place, vehicle: () => state.vehicle,
			driver, ground, camera, scene, globe, bodies, vehicles, stats,
			startAt: place => startChallenge( place ), placeCar, toGlobe,
			// On a small world, how far (m) the car goes before the scene's frame follows it (null on
			// the others), and the frame moved to a place as it does (shiftTo: a Retry back at a run's
			// start, before the car's put there); either way, the challenges are told (recentred).
			get recentring() {

				return recentring();

			},
			shiftTo,
			// (Gone by itself after 10 s too, for a run left before its GO.)
			keys: () => ! keysShown && showKeys( 10000 ),
			go: () => screens.hideKeys(),
			// Your car as drawn (a run's ghost is recorded from it), your ride's look (drawn with it), and
			// what a ghost to race is drawn with.
			pivot: () => state.entry?.pivot ?? null, look: () => lookOf( state.vehicle ), ghostModels: ghostShapes,
			driveUi: $( 'drive-ui' ), pauseCard: $( 'pause' ),
			// A time posted: where the player stands (a first finish may be an achievement).
			onPosted: () => progress.refresh(),
		} ) );
		try {

			challenges = await challengesLoading;
			return true;

		} catch ( err ) {

			challengesLoading = null;
			screens.toast( `The challenges didn't load (${ err.message }). Try again in a moment.`, 6000 );
			return false;

		}

	}

	async function openChallenges() {

		if ( ! await loadChallenges() ) return;
		pauseDrive();
		challenges.open();
		arenas?.attach( $( 'challenges' ) );

	}

	// A page opened on a "challenge a friend" link (boot.js's challengeLink, which may still be on its
	// way: a slow answer opens its card when it comes, over whatever's going on, the drive paused as
	// Challenges does): out of the address, back to the home page's (/c is the link's own path, for
	// its preview card), so a reload doesn't open it again; and its card over the list.
	async function openChallengeLink( opening ) {

		const opened = await opening;
		if ( ! opened ) return;
		const { link, answer } = opened;
		const url = new URL( location.href );
		url.pathname = '/';
		for ( const name of [ 'challenge', 'vs' ] ) url.searchParams.delete( name );
		history.replaceState( history.state, '', url );
		if ( ! await loadChallenges() ) return;
		pauseDrive();
		challenges.openLink( answer, { named: !! link.vs, handle: link.vs ?? null } );

	}

	for ( const button of document.querySelectorAll( '.challenges-open' ) ) {

		button.hidden = ! worker;
		button.addEventListener( 'click', openChallenges );

	}

	// A challenge's start, from wherever the page is: back to the globe (a run going is left), on to
	// the challenge's world, and a drop-in at its start (challenges.js knows it by place.challenge).
	async function startChallenge( place ) {

		if ( state.mode !== 'globe' ) toGlobe();
		await dropIn( place );

	}

	// The keys card, on a keyboard (a touch screen has its labelled buttons instead), for `ms` (7 s
	// unless said): whether it's shown.
	function showKeys( ms ) {

		if ( document.body.classList.contains( 'touch' ) ) return false;
		keysShown = true;
		screens.showKeys( ms );
		return true;

	}

	// How the visit ended, for the play stats (stats-protocol.js's LEFT): counted as the page goes out
	// of sight (stats.onLeave), with how long it had driven by then; and 'back' when it comes back
	// into sight after that (a tab switched away from and back), so the owner can take those off.
	// stillFor: the seconds driving without moving (watchStill), for 'idle'.
	let stillFor = 0;
	let wentAway = false;
	function watchStill( dt ) {

		stillFor = state.mode === 'driving' && Math.abs( driver.speed ) < 1 ? stillFor + dt : 0;

	}

	function leavingAs() {

		if ( document.getElementById( 'pass' )?.open ) return 'pass';
		if ( document.querySelector( 'dialog[open]' ) ) return 'dialog';
		if ( performance.now() - problemAt < LEFT_PROBLEM * 1000 ) return 'problem';
		const mode = state.mode;
		if ( mode === 'globe' ) return earthShut ? 'globe_used_up' : 'globe';
		if ( mode === 'dropping' ) return 'dropping';
		if ( mode === 'paused' ) return 'paused';
		if ( mode === 'walking' ) return 'walking';
		if ( mode !== 'driving' ) return 'other';
		if ( challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ) ) return 'challenge';
		if ( driver.aircraft?.on && driver.aircraft.phase !== 'dropping' ) return 'flying';
		return stillFor >= LEFT_IDLE ? 'idle' : 'driving';

	}

	function leftAs() {

		if ( wentAway ) return;
		wentAway = true;
		stats.add( 'left', leavingAs() );
		stats.add( 'left_drove', leftDrove( stats.driven ) );

	}

	document.addEventListener( 'visibilitychange', () => {

		if ( document.visibilityState !== 'visible' || ! wentAway ) return;
		wentAway = false;
		stats.add( 'left', 'back' );

	} );

	// The challenges' word while driving, only near one's start (since 2026-12-17: said to everyone
	// after NUDGE_AFTER, wherever they were, about 1 in 20 opened it, and a run elsewhere is a drive
	// away from the place they picked): from NUDGE_AFTER s of driving, every NUDGE_EVERY s, whether a
	// live challenge on the world being driven (the week's run, a flying course) starts within
	// NUDGE_NEAR m of the car; told of the nearest once a visit, with a button to the challenges.
	// nudgeLeft is the seconds of driving till the next look, or null once it's had its say (or isn't
	// to have one: no Worker, or the challenges opened already, a run among them). The Worker's list
	// is asked for once. Both counted for the play stats (challenge: nudge, nudge_open).
	let nudgeLeft = worker ? NUDGE_AFTER : null;
	let nudgeList = null;
	function challengeNudge( dt ) {

		if ( nudgeLeft === null || state.mode !== 'driving' ) return;
		if ( challenges ) return nudgeLeft = null;
		nudgeLeft -= dt;
		if ( nudgeLeft > 0 ) return;
		nudgeLeft = NUDGE_EVERY;
		if ( ! $( 'toast' ).hidden ) return;
		const here = world;
		const at = offEarth() ? carOnWorld() : carWhere();
		if ( ! Number.isFinite( at?.lat ) || ! Number.isFinite( at?.lon ) ) return;
		nudgeList ??= send( 'GET', '/api/challenges' ).then( answer => answer.ok && Array.isArray( answer.body?.challenges ) ? answer.body.challenges : [] ).catch( () => [] );
		nudgeList.then( found => {

			if ( nudgeLeft === null || challenges || world !== here || state.mode !== 'driving' || ! $( 'toast' ).hidden ) return;
			const now = Date.now();
			let near = null;
			for ( const challenge of found ) {

				if ( challenge.world !== here || ! ( challenge.endsAt > now ) ) continue;
				let route = challenge.route;
				if ( typeof route === 'string' ) try { route = JSON.parse( route ); } catch { continue; }
				const start = route?.start;
				if ( ! Number.isFinite( start?.lat ) || ! Number.isFinite( start?.lon ) ) continue;
				const metres = sphereDistance( at, start, WORLDS[ here ]?.radius ?? EARTH_RADIUS );
				if ( metres <= NUDGE_NEAR && ( ! near || metres < near.metres ) ) near = { challenge, metres };

			}

			if ( ! near ) return;
			nudgeLeft = null;
			const { challenge, metres } = near;
			const what = challenge.period === 'course' ? `The ${ challenge.place } flying course` : { day: 'Today\'s run', week: 'This week\'s run', month: 'This month\'s run' }[ challenge.period ] ?? 'A challenge';
			const away = metres < 150 ? 'right here' : `${ metres < 1000 ? `${ Math.round( metres / 50 ) * 50 } m` : `${ ( metres / 1000 ).toFixed( 1 ) } km` } from you`;
			stats.add( 'challenge', 'nudge' );
			screens.toast( `${ what } starts ${ away }${ challenge.period === 'course' ? '' : `, at ${ challenge.place }` }. A timed run with its own board.`, 10000, { label: 'Challenges', onClick: () => {

				stats.add( 'challenge', 'nudge_open' );
				openChallenges();

			} } );

		} );

	}

	// The pass's word to a free player enjoying the Earth (PASS_NUDGE_AFTER): a toast with a button to
	// the pass's sheet, once a day, only to a page with a metered free Earth drive (not a supporter, not
	// in a challenge's run), and only while buying is open. Shown (pass: nudge), its button pressed
	// (nudge_open), and a Buy after that (nudge_buy) are counted for the play stats.
	let passNudgeDriven = 0;
	let passNudged = false;
	let passFromNudge = false;
	const nudgeDay = () => new Date().toISOString().slice( 0, 10 );
	function passNudgeDue() {

		if ( passNudged || isPro() || ! ( earthMetered || PASS_NUDGE_TEST?.metered ) ) return false;
		if ( ! supporter?.me?.purchase?.enabled ) return false;
		try {

			if ( localStorage.getItem( PASS_NUDGE_KEY ) === nudgeDay() ) return passNudged = true, false;

		} catch {

			// Storage blocked: once this page.

		}

		return true;

	}

	function showPassNudge() {

		passNudged = true;
		try {

			localStorage.setItem( PASS_NUDGE_KEY, nudgeDay() );

		} catch {

			// Storage blocked: once this page.

		}

		const day = supporter.me?.purchase?.day;
		// (A pass's Earth drives a day: PER_VISITOR_DAILY_SUPPORTER, 30, a day pass's too.)
		const offer = day ? `30 a day for ${ day.price || DAY_PRICE }` : '30 a day with the Supporter Pass';
		stats.add( 'pass', 'nudge' );
		screens.toast( `Want more of the real Earth? ${ offer }.`, 12000, { label: 'Get more', onClick: () => {

			stats.add( 'pass', 'nudge_open' );
			passFromNudge = true;
			openPass();

		} } );

	}

	// Each frame: the Earth's driving this page, counted while a free player drives it.
	function passNudge( dt ) {

		if ( PASS_NUDGE_AFTER === null || passNudged || state.mode !== 'driving' || world !== EARTH ) return;
		if ( document.body.classList.contains( 'ch-running' ) ) return;
		passNudgeDriven += dt;
		if ( passNudgeDriven < PASS_NUDGE_AFTER || ! $( 'toast' ).hidden ) return;
		if ( passNudgeDue() ) showPassNudge();

	}

	// Going back to the globe from the Earth after a good while of it, before the word's been said.
	function passNudgeLeaving() {

		if ( PASS_NUDGE_LEAVING === null || passNudged || world !== EARTH || passNudgeDriven < PASS_NUDGE_LEAVING ) return;
		if ( passNudgeDue() ) showPassNudge();

	}

	// Buying the Supporter Pass in its sheet, and signing in for it there and in the pause menu
	// (supporter.js). Without sign-in set up the sheet just says "Coming soon". Its sheet opened, and
	// Buy followed to Stripe, are counted for the play stats.
	// Signed in, the account's player is this browser's too (one player on every device): taken in
	// place of the one made here, which the Worker has folded into it.
	const supporter = setUpSupporter( {
		worker, googleClientId, passwords, turnstileSiteKey, player: () => board.player, onBuy: kind => {

			stats.add( 'pass', { day: 'buy_day', month: 'buy_month', ask: 'ask_signin', guest: 'guest' }[ kind ] ?? 'buy' );
			// Bought after the pass's word to a free player (passNudge) opened the sheet.
			if ( passFromNudge && kind !== 'ask' && kind !== 'guest' ) stats.add( 'pass', 'nudge_buy' );

		},
		adopt: ( player, { merged = false, from = null } = {} ) => {

			board.adopt( player );
			if ( player ) screens.toast( merged && from ? `Signed in as ${ player.name }: ${ from.name }'s progress here is now ${ player.name }'s` : `Signed in as ${ player.name }`, 6000 );

		},
	} );
	onPassOpen( () => stats.add( 'pass', 'open' ) );
	// The plane's stick on a touch screen, and tilt to fly (flight-stick.js).
	const flightStick = createFlightStick( { root: $( 'drive-ui' ), hud: $( 'hud' ), driver, pause: $( 'pause' ), isPlane: () => !! driver.aircraft?.on && driver.aircraft.phase !== 'dropping' } );
	// Live weather on the Earth, for supporters (weather.js): its look round the camera, its chip, the
	// pause menu's two switches, and its wind for the Driver (never in a challenge's run).
	const weather = createWeather( {
		scene, camera, renderer, driver, lights, base: lightBase, supporter,
		challengeRunning: () => !! challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ),
		pause: $( 'pause' ), chip: $( 'drive-ui' ).querySelector( '.weather-chip' ), openPass,
	} );
	// The time of day and the weather picked in the pause menu, for supporters (sky-pick.js).
	const skyPick = createSkyPick( {
		before: $( 'pause' ).querySelector( '.settings' ), allowed: () => isPro() || weather.theirs, openPass: () => openPass( 'Pick the time of day and the weather anywhere on the real 3D Earth with the Supporter Pass.' ),
		running: () => inRun(), stats,
	} );
	// Live planes on the Earth, for supporters (planes.js: the aircraft really flying near the car,
	// their lights at night), and the open sea's live waves, for everyone (waves.js: the real sea's
	// height, period and way there this hour, which the vehicle rides).
	// Mars's dust devils and dust storms, for everyone (mars-weather.js): the same for everyone there,
	// from the date and the place; a devil driven into gives a boost rush (speed only), never in a
	// challenge's run.
	// Particles made with three.quarks (quarks-fx.js): the devils' debris and the strikes' molten
	// droplets, fetched the first time the Moon or Mars is driven.
	const particles = createQuarksFx( { scene, detail: () => driver.effects?.detail ?? 1 } );
	const marsWeather = createMarsWeather( {
		particles,
		scene,
		bodyOf: id => bodies[ id ] ?? null,
		lights,
		base: () => offEarth() ? LOOKS[ world ]?.lights : null,
		dustColour: id => LOOKS[ id ]?.dust ?? 0xb87a55,
		detail: () => driver.effects?.detail ?? 1,
		still: reducedMotion,
		challengeRunning: () => !! challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ),
		onCatch: () => {

			driver.rush( DEVIL.rush );
			screens.toast( `🌪️ You drove into a dust devil! Boost rush: free, faster boost for ${ DEVIL.rush } s`, 4000 );
			stats.add( 'mars', 'devil' );

		},
		chip: $( 'drive-ui' ).querySelector( '.mars-chip' ),
		pause: $( 'pause' ),
	} );
	// Meteorite strikes on the Moon, for everyone (moon-strikes.js): the same for everyone there, more
	// in the Earth's meteor showers; a fresh crater reached gives a boost rush, never in a challenge's run.
	const moonStrikes = createMoonStrikes( {
		particles,
		bodyOf: id => bodies[ id ] ?? null,
		// None on your Moon base or the landers.
		blocked: ( lat, lon ) => {

			const radius = WORLDS.moon.radius, RAD = Math.PI / 180;
			const near = ( a, within ) => Math.hypot( ( a.lat - lat ) * RAD * radius, ( a.lon - lon ) * RAD * radius * Math.cos( lat * RAD ) ) < within;
			return near( HOME, 600 ) || ( hardware?.sitesOn( 'moon' ) ?? [] ).some( site => near( site, 200 ) );

		},
		dustColour: id => LOOKS[ id ]?.dust ?? 0xcfc8bc,
		detail: () => driver.effects?.detail ?? 1,
		still: reducedMotion,
		challengeRunning: () => !! challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ),
		onReach: () => {

			driver.rush( STRIKE.rush );
			screens.toast( `☄️ You reached a fresh meteorite crater! Boost rush: free, faster boost for ${ STRIKE.rush } s`, 4000 );
			stats.add( 'moon', 'strike' );

		},
		chip: $( 'drive-ui' ).querySelector( '.moon-chip' ),
		pause: $( 'pause' ),
	} );
	const livePlanes = createPlanes( {
		scene, earth, ellipsoid, camera, daylight, supporter, pause: $( 'pause' ), openPass,
		chip: $( 'drive-ui' ).querySelector( '.planes-chip' ),
	} );
	// Real ships on the Earth, for everyone (ships.js: the ships AIS hears near the car now, where
	// Finland's Digitraffic reaches: the Gulf of Finland, the Åland Sea and the Gulf of Bothnia).
	const realShips = createShips( {
		scene, earth, ellipsoid, camera, daylight, pause: $( 'pause' ),
		chip: $( 'drive-ui' ).querySelector( '.ships-chip' ),
	} );
	// Made-up traffic on the Earth's roads round the car, for everyone (traffic.js): bump one hard and
	// it's knocked flying. Not in a challenge's run.
	const earthRoads = createEarthRoads();
	const traffic = createTraffic( {
		roads: earthRoads,
		scene, earth: globe.earth, ellipsoid: globe.ellipsoid, ground,
		toggle: $( 'pause' ).querySelector( '.traffic-toggle' ),
		detail: () => driver.effects?.detail ?? 1,
		challengeRunning: () => !! challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ),
		onSmash: ( kind, hard ) => {

			driver.speed *= kind === 'bus' ? 0.5 : 0.85;
			// A jolt through the camera (not with reduced motion).
			if ( driver.motion !== false ) driver.shake = Math.max( driver.shake ?? 0, hard || kind === 'bus' ? 0.3 : 0.15 );
			stats.add( 'earth', kind === 'bus' ? 'smash_bus' : 'smash' );
			earthTour?.smashed( kind );

		},
	} );
	// The sights round the car and the goals to go for on the Earth, for everyone (earth-tour.js), as
	// in City Drive: its own chunk, fetched the first time the Earth's driven. Not in a challenge's run.
	let earthTourLoading = false;
	const inRun = () => !! challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase );
	function loadEarthTour() {

		if ( earthTourLoading ) return;
		earthTourLoading = true;
		import( './earth-tour.js' ).then( module => {

			earthTour = module.createEarthTour( {
				scene, camera, driver, hud, ground, water, roads: earthRoads, stats, earth, ellipsoid,
				frame: () => offEarth() ? null : origin,
				mode: () => state.mode,
				walker: () => onFoot.active ? onFoot.position : null,
				name: () => state.place?.near || state.place?.name || '',
				quiet: () => inRun() || !! rocket || !! liftoff,
				busy: () => !! rideMode.riding,
				pause: () => {

					state.sighting = true;
					pauseDrive();
					state.sighting = false;

				},
				resume: () => resume(),
				// A free Earth drive's drop-ins are counted: with none left, the pass's sheet, staying here.
				mayGo: () => ! earthMetered || isPro() || earthDrops < FREE_EARTH_DROPS || earthDropAllowed( {} ),
				goTo: place => {

					toGlobe( { moving: true } );
					dropIn( place );

				},
				player: () => board.player,
				visit: () => visit,
				place: () => placeLabel( state.place ),
				traffic: () => $( 'pause' ).querySelector( '.traffic-toggle' ).checked,
				toggle: $( 'pause' ).querySelector( '.goals-toggle' ),
				police: $( 'pause' ).querySelector( '.police-toggle' ),
				gold: { chip: $( 'drive-ui' ).querySelector( '.gold-chip' ), toggle: $( 'pause' ).querySelector( '.gold-toggle' ) },
				cars: () => traffic.near,
				say: ( ...word ) => screens.toast( ...word ),
				small: () => phoneScreen,
			} );

		} ).catch( err => {

			// (The drive's no different without it; asked for again in a minute.)
			setTimeout( () => earthTourLoading = false, 60000 );
			console.warn( 'The sights didn\'t load', err?.message ?? err );

		} );

	}

	// The live night sky on the Earth, for everyone (satellites.js: the satellites and space stations
	// really going over, lit by the sun up there in a dark sky; aurora.js: NOAA's forecast of the aurora,
	// drawn in its real layer), and the pause menu's switch for the sky (kept in this browser). The
	// satellites have their own switch: on the globe's corner and in the pause menu.
	const skyBox = $( 'pause' ).querySelector( '.sky-toggle' );
	let skyWanted = ( () => {

		try {

			return localStorage.getItem( 'world-drive.sky' ) !== 'off';

		} catch {

			return true;

		}

	} )();
	if ( skyBox ) {

		skyBox.checked = skyWanted;
		skyBox.addEventListener( 'change', () => {

			skyWanted = skyBox.checked;
			try {

				localStorage.setItem( 'world-drive.sky', skyWanted ? 'on' : 'off' );

			} catch {

				// (Kept for this visit only.)

			}

		} );

	}

	// The satellites' own switch. Never set: as the night sky's switch was left, which turned them off too.
	const satButton = $( 'globe-ui' ).querySelector( '.satellites-switch' );
	const satBox = $( 'pause' ).querySelector( '.satellites-toggle' );
	const satRow = $( 'globe-ui' ).querySelector( '.live-legend .sat-row' );
	let satellitesWanted = ( () => {

		try {

			const kept = localStorage.getItem( 'world-drive.satellites' );
			return kept ? kept !== 'off' : skyWanted;

		} catch {

			return true;

		}

	} )();
	function showSatelliteSwitch() {

		satButton.setAttribute( 'aria-checked', String( satellitesWanted ) );
		satButton.title = satellitesWanted ? 'Hide satellites' : 'Show satellites';
		satBox.checked = satellitesWanted;
		satRow.hidden = ! satellitesWanted;

	}

	function setSatellites( wanted ) {

		satellitesWanted = wanted;
		try {

			localStorage.setItem( 'world-drive.satellites', wanted ? 'on' : 'off' );

		} catch {

			// (Kept for this visit only.)

		}

		showSatelliteSwitch();

	}

	showSatelliteSwitch();
	satButton.addEventListener( 'click', () => setSatellites( ! satellitesWanted ) );
	satBox.addEventListener( 'change', () => setSatellites( satBox.checked ) );

	const satellites = createSatellites( { scene, earth, camera, chip: $( 'drive-ui' ).querySelector( '.sky-chip' ), labels: $( 'globe-ui' ).querySelector( '.event-marks' ) } );
	// Every other working satellite, on the globe only (satellite-swarm.js: ~17,000 faint lights).
	const satelliteSwarm = createSatelliteSwarm( { scene, earth, camera, legend: $( 'globe-ui' ).querySelector( '.live-legend .sat-words' ) } );
	// The spacecraft round Mars and the Moon, on their globes (orbiters.js).
	const orbiters = createOrbiters( { scene, camera, labels: $( 'globe-ui' ).querySelector( '.event-marks' ), material: satellites.points.material } );
	const aurora = createAurora( { scene, earth, camera, chip: $( 'drive-ui' ).querySelector( '.aurora-chip' ) } );
	// Meteors, for everyone (meteors.js): the real showers' (the Geminids in mid December...) from their
	// radiants where they are tonight, and the sporadic ones, in the dark; a shower's fireball seen while
	// driving gives a boost rush (speed only), never in a challenge's run.
	const meteors = createMeteors( {
		scene, earth, camera, chip: $( 'drive-ui' ).querySelector( '.meteor-chip' ),
		challengeRunning: () => !! challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ),
		onFireball: name => {

			driver.rush( FIREBALL.rush );
			screens.toast( `☄️ A ${ name ? name.replace( /s$/, '' ) : 'meteor' } fireball! Boost rush: free, faster boost for ${ FIREBALL.rush } s`, 4000 );
			stats.add( 'meteor', 'fireball' );

		},
	} );
	// What's happening on the Earth now, for everyone (events.js: the past day's earthquakes and the
	// tropical storms and the coming rocket launches, marked on the globe and told of while driving;
	// fires.js: wildfires' smoke near the car; launches.js: a launch flown up the sky at its time).
	const earthEvents = createEvents( {
		camera, earth, ellipsoid, driver, onPick: place => flyToPlace( place ),
		layer: $( 'globe-ui' ).querySelector( '.event-marks' ),
		covers: [ $( 'globe-ui' ).querySelector( '.panel' ), $( 'globe-ui' ).querySelector( '.pin-card' ) ],
		chips: { quake: $( 'drive-ui' ).querySelector( '.quake-chip' ), storm: $( 'drive-ui' ).querySelector( '.storm-chip' ), launch: $( 'drive-ui' ).querySelector( '.launch-chip' ) },
		challengeRunning: () => !! challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ),
		onChase: storm => chaseStorm( storm ),
	} );
	const wildfires = createFires( { scene, earth, ellipsoid, daylight, chip: $( 'drive-ui' ).querySelector( '.fire-chip' ) } );
	const rocketLaunches = createLaunches( { scene, earth, ellipsoid, camera, daylight } );
	const liveWaves = createWaves( {
		sea, lights, daylight, chip: $( 'drive-ui' ).querySelector( '.sea-chip' ), extremeBox: $( 'pause' ).querySelector( '.extreme-waves-toggle' ),
		api: ( lat, lon ) => fetch( `/api/waves?lat=${ lat.toFixed( 3 ) }&lon=${ lon.toFixed( 3 ) }`, { credentials: 'same-origin' } ).then( res => res.status === 200 ? res.json() : null ),
	} );
	// Real tides (tides.js): the sea's water rises and falls with them (tideSea).
	const tides = createTides( { chip: $( 'drive-ui' ).querySelector( '.tide-chip' ) } );
	// Real sea ice (seaice.js): on the globe, and as floes on the sea round the vehicle.
	const seaIce = createSeaIce( { earth, testEarth, patch: patchNight, chip: $( 'drive-ui' ).querySelector( '.ice-chip' ) } );
	if ( supporter.on ) {

		fillBuyArea( buyArea() );
		fillAccountArea( $( 'pause' ).querySelector( '.account' ) );

	}

	// The corner button (me-panel.js): account and settings, from the globe or while driving (which
	// pauses first).
	setUpMePanel( {
		buttons: [ ...document.querySelectorAll( '.me-open' ) ], pause: $( 'pause' ), accounts: supporter.on, openPass,
		openAchievements: () => openAchievements(), openMap: () => openMap(),
		openDiscoveries: () => {

			if ( state.mode === 'driving' ) pauseDrive();
			finds.openBook( offEarth() ? world : undefined );

		},
		// Your garage (garage-panel.js): the coins, the building, its pets and looks, and ways in.
		garage: {
			render( root, close ) {

				const draw = () => renderGaragePanel( root, {
					coins: coinsNow(), owned: ownedItems(), ride: ( state.vehicle || panel.vehicle )?.name ?? '',
					looks: () => {

						stats.add( 'coins', 'panel_garage' );
						close();
						garage.open( state.vehicle || panel.vehicle );

					},
					shop: () => {

						stats.add( 'coins', 'panel_shop' );
						close();
						coinShop.open();

					},
					go: () => {

						stats.add( 'coins', 'panel_home' );
						close();
						goHome();

					},
				} );
				draw();
				refreshCoins( board.player ).then( () => root.isConnected && draw() ).catch( () => {} );

			},
		},
		// The Mini games: a card each (Tom, 2026-12-11: one game per world in time; for now the Moon
		// base tycoon and the planets' Discoveries, the two that pay coins of their own).
		games: [
			...GAMES.filter( game => game.href ).map( game => ( { id: game.id, icon: game.icon, name: game.title, where: '2D', board: () => board.open( { kind: 'mini', mini: game.id } ), render: root => renderPageGame( root, { text: game.blurb, go: () => playPage( game ) } ) } ) ),
			{
				id: 'moon-base', icon: '🌕', name: 'Moon base tycoon', where: 'Moon',
				board: () => board.open( { kind: 'mini', mini: 'moon-base' } ),
				// base-panel.js: drawn now from what's known, again once the Worker answers.
				render( root, close ) {

					root.classList.add( 'base-summary' );
					const draw = () => renderBasePanel( root, {
						owned: ownedItems(), base: baseNow(),
						go: () => {

							stats.add( 'base', 'panel_go' );
							close();
							goHome();

						},
						shop: () => {

							stats.add( 'base', 'panel_shop' );
							close();
							coinShop.open();

						},
						claim: goal => claimBaseGoal( goal ).then( () => root.isConnected && draw() ),
					} );
					draw();
					refreshBase( board.player ).then( () => root.isConnected && draw() ).catch( () => {} );

				},
			},
			{
				id: 'mars-colony', icon: '🔴', name: 'Mars colony tycoon', where: 'Mars',
				board: () => board.open( { kind: 'mini', mini: 'mars-colony' } ),
				// colony-panel.js: drawn now from what's known, again once the Worker answers.
				render( root, close ) {

					root.classList.add( 'base-summary' );
					const draw = () => renderColonySummary( root, {
						colony: colonyNow(),
						go: () => {

							stats.add( 'colony', 'panel_go' );
							close();
							goToColony( 'colony' );

						},
						plan: () => {

							stats.add( 'colony', 'panel_plan' );
							close();
							colonyPanel?.open();

						},
					} );
					draw();
					refreshColony( board.player ).then( () => root.isConnected && draw() ).catch( () => {} );

				},
			},
			{
				id: 'finds', icon: '🔭', name: 'Discoveries hunt', where: 'Every world',
				board: () => board.open( { kind: 'mini', mini: 'finds' } ),
				render( root, close ) {

					const worlds = Object.keys( FINDS_ON ).map( id => finds.countOf( id ) );
					renderFindsGame( root, {
						have: worlds.reduce( ( n, w ) => n + w.have, 0 ), of: worlds.reduce( ( n, w ) => n + w.of, 0 ),
						open: () => {

							stats.add( 'coins', 'panel_finds' );
							close();
							if ( state.mode === 'driving' ) pauseDrive();
							finds.openBook( offEarth() ? world : undefined );

						},
					} );

				},
			},
		],
		beforeOpen: () => state.mode === 'driving' && pauseDrive(),
	} );

	// About, with the credits the vehicle models' licences ask for.
	const about = $( 'about' );
	const link = ( href, text ) => Object.assign( document.createElement( 'a' ), { href, textContent: text, target: '_blank', rel: 'noopener' } );
	about.querySelector( '.credits' ).replaceChildren( ...[ ...vehicles.filter( v => v.credit ), ...COLONY_CREDITS ].map( ( { name, credit, changes = 'compressed and rescaled' } ) => {

		const li = document.createElement( 'li' );
		li.append( `${ name }: `, link( credit.url, credit.title ), ` by ${ credit.author }, `, link( credit.licenseUrl, credit.license ), `. Modified: ${ changes }.` );
		return li;

	} ) );
	$( 'globe-ui' ).querySelector( '.about-open' ).addEventListener( 'click', () => about.showModal() );
	// The places under the panel's words, each world's, link to their pages (for crawlers, and to
	// open in a new tab), but a plain tap there flies the globe to the place, as a start spot does (a
	// Moon place's turns the globe to the Moon first): leaving the page would end this visit, and its
	// Drive here would spend another.
	$( 'globe-ui' ).querySelector( '.site-info' ).addEventListener( 'click', event => {

		const link = event.target.closest( 'a[data-play]' );
		if ( ! link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ) return;
		const place = linkedPlace( new URL( link.dataset.play, location.href ).search );
		if ( ! place ) return;
		event.preventDefault();
		if ( state.mode === 'globe' ) flyToPlace( place );

	} );
	// (The free worlds by name: "the Moon, Mars, Vesta and Ceres".) A free Earth drive's drop-ins are
	// counted from here (earthDropAllowed).
	let earthMetered = false;
	let earthDrops = 0;
	// (Surprise me's words, now whether the Earth's out can be asked.)
	panel.earthChanged();
	drivesLeft( left );

	// The orrery (see openOrrery), once it's loaded: told of new counts and party changes from here on.
	let orrery = null;
	let orreryLoading = null;
	let orreryOpening = false;
	let orreryOpener = null;
	// Whether the open orrery is a plain load's first (closing it without a pick turns to the Moon), and
	// whether something was picked in it.
	let firstOrrery = false;
	let orreryPicked = false;
	// Rocket mode (rocket.js, its own chunk): the flight while one's on (drawn in the world's place,
	// the frame below), and its "Launch to…" picker while that's open.
	let rocket = null;
	let rocketLoading = null;
	let rocketPicker = null;
	// The orrery's and the rocket's code, fetched once the page has settled (warmChunks), so a page
	// left open over a deploy can still open them: a deploy takes the old build's files away, and
	// fetching one then fails ("Failed to fetch dynamically imported module"). Their pictures are
	// still fetched only when they're first opened.
	let orreryModule = null;
	const orreryCode = () => ( orreryModule ??= import( './orrery.js' ).catch( err => {

		orreryModule = null;
		throw err;

	} ) );
	const rocketCode = () => import( './rocket.js' );
	const later = fn => window.requestIdleCallback ? requestIdleCallback( fn, { timeout: 5000 } ) : setTimeout( fn, 3000 );
	setTimeout( () => later( () => {

		orreryCode().catch( () => {} );
		rocketLoading ??= rocketCode().catch( err => {

			rocketLoading = null;
			throw err;

		} );
		rocketLoading.catch( () => {} );

	} ), 15000 );
	// A chunk that didn't load because the site was updated since this page opened: say so, with a
	// way to the new one, in place of "try again" (which would fail the same way).
	const chunkMessage = ( what, err ) => /dynamically imported module|Importing a module script failed|error loading dynamically/i.test( err?.message ?? '' )
		? `World Drive was just updated, so ${ what } needs a reload. Reload the page to get the new version.`
		: `${ what[ 0 ].toUpperCase() + what.slice( 1 ) } didn't load (${ err?.message }). Try again in a moment.`;
	const launchButton = $( 'drive-ui' ).querySelector( '.rocket-launch' );

	// Driving with others (live.js, ghosts.js, friends.js): only when the Worker has it on (on any
	// world) and this visit has a token to show the room. Without it, nothing of it is made. When the
	// Worker couldn't say ('unknown': DriveLimits didn't answer, as for a few minutes after a deploy
	// while it still runs its old code) it's made anyway: turned away at the door, it tries again as a
	// dropped connection does, so the visit isn't left without it for hours over a moment's hiccup.
	// A world whose budget for the day is spent starts closed: alone there, with others on the rest.
	// Each world's as /api/config said (live.js's worldsOf: its liveWorlds, or from a Worker from
	// before, the Earth's and the Moon's keys and the rest off): 'open', 'spent', 'off' or 'unknown'.
	const liveVisit = LIVE_TEST?.visit ?? visit;
	const liveStates = worldsOf( { live: liveOn, liveReason, liveMoon, liveMoonReason, ...( liveWorlds && typeof liveWorlds === 'object' ? { liveWorlds } : {} ) } );
	const closedWorlds = LIVE_WORLDS.filter( id => liveStates[ id ] === 'spent' || liveStates[ id ] === 'off' );
	// (Of those, the ones whose budget is spent, for the toast below: a world only switched off says
	// nothing of lots of drivers.)
	const spentWorlds = LIVE_WORLDS.filter( id => liveStates[ id ] === 'spent' );
	// Each other world's frame (body.js's group, the one a recentre moves, and its sphere), for the
	// rooms (live.js) and the dots (online.js).
	const liveBodies = Object.fromEntries( OFF_EARTH.map( id => [ id, { group: bodies[ id ].group, ellipsoid: bodies[ id ].ellipsoid } ] ) );
	const live = LIVE_WORLDS.some( id => liveStates[ id ] === 'open' || liveStates[ id ] === 'unknown' ) && typeof liveVisit === 'string' && liveVisit
		? createLive( {
			earth, ellipsoid, bodies: liveBodies, world: () => world, liveWorlds: LIVE_WORLDS, closed: closedWorlds,
			visit: liveVisit, player: () => board.player, ride: { vehicle: panel.vehicle.id, look: lookOf( panel.vehicle ) },
		} )
		: null;
	// The others' cars, through the frame of the world this page is on (drawn only for those on it,
	// and only while its rooms are this page's: ghosts.js).
	const ghosts = live && createGhosts( {
		scene, earth, frame: () => world === EARTH ? earth : bodies[ world ].group, camera, vehicles, models: ghostShapes, live, tags: $( 'live-tags' ), own: () => state.entry?.pivot ?? null,
		effects: driver.effects,
	} );
	// (On a world without driving with others, they're told it's that world's, as if not on the
	// globe or driving: nothing of who's driving is for there.)
	const liveMode = () => liveHere() ? state.mode : world;
	const friends = live && setUpFriends( { live, ghosts, vehicles, mode: liveMode, goTo, onInvite: () => stats.add( 'party', 'made' ),
		people: { player: () => board.player, pickName: ( ...args ) => board.pickName( ...args ), goTo: goToFriend, stats } } );
	// Where people are driving now, on the globe (online.js): with driving with others, and nothing
	// of it without; on each world's globe, that world's. Its row for drivers on two or more other
	// worlds opens the orrery (onOthers), and each world's count (onCounts, null without) goes on the
	// panel's Worlds button and into the orrery.
	const globeUi = $( 'globe-ui' );
	const online = live && createOnline( {
		camera, earth, ellipsoid, bodies: liveBodies, world: () => world, onWorld: next => setWorld( next ),
		onOthers: row => openOrrery( row ),
		onCounts: worlds => {

			panel.setWorldCount( worlds?.[ world ]?.total ?? null );
			orrery?.update();

		},
		canvas, live, panel, mode: liveMode, onPick: flyToPlace, onZoom: zoomTo, earthless: earthShut,
		// The Garage covers the globe (the whole screen on a phone): nothing's asked while it's open.
		paused: () => garage.isOpen,
		layer: globeUi.querySelector( '.online-dots' ),
		covers: [ globeUi.querySelector( '.panel' ), globeUi.querySelector( '.pin-card' ), globeUi.querySelector( '.party-banner' ) ],
		poll: LIVE_TEST?.online?.poll, idle: LIVE_TEST?.online?.idle,
	} );
	// A tap on one of its dots goes there rather than dropping a pin.
	globe.onTap = ( x, y ) => !! online?.tap( x, y );
	// A party's link (?party=CODE): its room, from the globe on. With driving with others off for
	// the rest of the day (its budget spent), a word on why nothing comes of the link.
	const partyCode = cleanPartyCode( new URLSearchParams( location.search ).get( 'party' ) );
	if ( friends && partyCode ) {

		friends.joinParty( partyCode );
		stats.add( 'party', 'joined' );
		// (Its rooms on this world are spent today: why nothing comes of it here; on the worlds still
		// open, it does, the party's room going on through one of them (live.js's here).)
		if ( live.closedHere && spentWorlds.includes( world ) ) screens.toast( budgetToast( world, live.openWorlds() ), 10000 );

	}
	else if ( partyCode && spentWorlds.length ) screens.toast( BUDGET_TOAST, 10000 );
	// Levels show from here on (a level-up says hello again in the room, so after that's made).
	progress.start();
	// The points of each landed jump: the run's score less what it was at the last, in this ride at
	// this place (a run of its own, see drive.js).
	let runScore = 0;
	let runEntry = null;

	// How far above the middle of the view a pin flown to should show (see GlobeView.lifted): on a
	// phone the panel is a sheet along the bottom with the pin's card over it, so the pin goes in the
	// middle of what's left between them and the title. Beside a panel down the side, the middle.
	function pinLift() {

		const sheet = $( 'globe-ui' ).querySelector( '.panel' ).getBoundingClientRect();
		const height = window.innerHeight;
		// (On a phone on its side the pin's card takes the lower half beside the panel: over it.)
		if ( sheet.top < height * 0.3 ) return height <= 420 ? 0.3 : 0;
		const top = $( 'globe-ui' ).querySelector( '.intro' ).getBoundingClientRect().bottom;
		// (An ad over the sheet (ads.js) is part of it here: the pin's card is above that.)
		const ad = $( 'globe-ui' ).querySelector( '.ad-slot' )?.getBoundingClientRect();
		const middle = ( top + Math.min( sheet.top, ad?.height ? ad.top : Infinity ) - PIN_CARD ) / 2;
		return MathUtils.clamp( 1 - 2 * middle / height, 0, 0.8 );

	}

	function pinAt( place ) {

		globe.setPin( place );
		panel.setPin( place );

	}

	// A spot, a search result or where people are driving: the globe flies there, pinned (on its own
	// world, turned to first).
	async function flyToPlace( place ) {

		// (An Earth place with no Earth this visit goes through setWorld too, even with the Earth's hidden
		// globe "current" behind a plain load's orrery: it reloads there, or says it's used up.)
		const away = worldOf( place ) !== world || ( earthClosed || earthHidden ) && worldOf( place ) === EARTH;
		if ( away && ! await setWorld( worldOf( place ), { at: place } ) ) return;
		stayPut();
		const height = globe.surfaceHeight( place.lat, place.lon );
		const pin = { ...place, height };
		globe.setPin( pin );
		panel.setPin( pin );
		stats.once( 'funnel', 'pin' );
		// (Over our own Earth's picture, with a Worker to ask for the tiles, from further up.)
		const distance = world === EARTH && ! tiles && earthVisit ? PICTURE_PIN_DISTANCE : PIN_DISTANCE;
		const view = { lat: place.lat, lon: place.lon, height: height ?? 0, distance, heading: place.heading ?? 0, pitch: - 50 };
		globe.flyTo( globe.lifted( view, pinLift(), GLOBE_FOV ) ).then( arrived => {

			// Sharper tiles have loaded on the way down: sit the pin on them.
			if ( arrived && globe.pin === pin ) pin.height = globe.surfaceHeight( pin.lat, pin.lon ) ?? pin.height;

		} );

	}

	// Straight down over a spot from `distance` (m) up, unpinned: where several areas of people
	// driving are, so they come apart.
	function zoomTo( { lat, lon, distance } ) {

		globe.flyTo( globe.lifted( { lat, lon, height: 0, distance, heading: globe.pose().heading, pitch: - 90 }, pinLift(), GLOBE_FOV ) );

	}

	// A place's name as the leaderboard has it: a dropped pin by where it is (to about a kilometre,
	// so pins near each other are one place), and only the characters the Worker takes.
	// On another world it says so ("Tycho crater (Moon)", "Mars, 4.59° S, 137.44° E"), so it's never
	// the board of the place on the Earth with the same name or at the same latitude and longitude:
	// a long name is cut short to leave room for its world, never its world cut off.
	// The top bar's place name, after a Discovery's hi3D icon (icons.js; its emoji if the picture won't
	// load) when it's one of them (since 2026-12-06).
	function showPlaceName( place, text ) {

		const holder = $( 'drive-ui' ).querySelector( '.place' );
		const card = place.id ? cardOf( place.id ) : null;
		if ( ! card ) {

			holder.textContent = text;
			return;

		}

		const icon = putIcon( document.createElement( 'span' ), 'finds', card.kindId, card.icon );
		icon.className = 'place-icon';
		holder.replaceChildren( icon, text );

	}

	function placeLabel( place ) {

		if ( ! place ) return null;
		const on = worldOf( place );
		if ( ! on ) return null;
		const other = on === EARTH ? null : WORLDS[ on ].name;
		const pin = place.name === 'Dropped pin';
		const clean = ( text, most = PLACE_LENGTH ) => [ ...String( text ).replace( /[–—]/g, '-' ).replace( PLACE_TEXT, ' ' ).replace( /\s+/g, ' ' ).trim() ].slice( 0, most ).join( '' ).trim();
		const named = ( text, most = PLACE_LENGTH ) => {

			if ( ! other ) return clean( text );
			// (A name that says so already, as one beside a friend there is theirs, isn't said twice.)
			if ( String( text ).startsWith( `${ other }, ` ) || String( text ).endsWith( ` (${ other })` ) ) return clean( text );
			if ( pin ) return clean( `${ other }, ${ text }` );
			const room = most - ` (${ other })`.length;
			const short = clean( text, room );
			return short ? `${ short } (${ other })` : '';

		};

		const name = pin ? formatLatLon( place.lat, place.lon ).replace( /(\.\d\d)\d+/g, '$1' ) : place.name;
		return named( name ) || clean( `${ other ? `${ other }, ` : '' }${ formatLatLon( place.lat, place.lon ) }` );

	}

	function setMode( mode ) {

		// Anything that leaves the globe (a drop-in, Join, a challenge's start) closes the orrery first.
		if ( mode !== 'globe' && orrery?.isOpen ) orrery.close();
		// Out of walking (but for its pause), off your feet: back in the ride, or gone with it.
		if ( mode !== 'paused' ) state.walkPaused = false;
		if ( onFoot?.active && mode !== 'walking' && ! ( mode === 'paused' && state.walkPaused ) ) onFoot.stop();
		state.mode = mode;
		document.body.dataset.mode = mode;
		music.update( { mode, world } );
		if ( mode !== 'paused' && colonyView?.isOpen ) colonyView.close();
		finds?.setMode( mode );
		basePin?.setMode( mode );
		colonyPin?.setMode( mode );
		lens?.setMode( mode );
		// A level-up waiting shows as the drive starts, and one showing goes as it pauses or ends.
		if ( mode === 'driving' ) profile.driving();
		else profile.hideLevelUp();
		globe.setEnabled( mode === 'globe' );
		$( 'globe-ui' ).hidden = mode !== 'globe';
		$( 'drive-ui' ).hidden = mode !== 'driving' && mode !== 'paused' && mode !== 'walking';
		if ( pad ) pad.visible = mode !== 'globe' && ! offEarth();

	}

	setMode( 'globe' );
	// How long from asking for the page to the globe, from where, and on what (the funnel's first step).
	stats.loaded( performance.now() );

	// Google's ad (ads.js, docs/world-drive.md "Ads") is on the splash now, put up by boot.js; it's
	// counted here, once a visit, as stats are only kept once the visit is: shown, blocked, or missed
	// (the splash went first). None on the globe since 2026-12-09 (the owner found it in the way), and
	// none on the drop-in's card (WAIT_AD, off while AdSense reviews the site). To bring either back,
	// set its flag true; never for a supporter: they're only asked for once the Worker has said
	// whether the pass is here, and then when the browser is next idle.
	if ( adsense ) {

		const GLOBE_AD = false;
		const WAIT_AD = false;
		if ( document.body.dataset.splashAd ) import( './ads.js' ).then( ads => ( ads.outcome( 'splash' ) ?? Promise.resolve( 'missed' ) ).then( how => stats.once( 'ad', how ) ), () => {} );
		if ( GLOBE_AD || WAIT_AD ) supporter.known.then( () => later( () => isPro() || import( './ads.js' ).then( ads => {

			if ( GLOBE_AD ) ads.showAds( { ...adsense, root: $( 'globe-ui' ), onShown: () => stats.once( 'ad', 'globe_shown' ), onBlocked: () => stats.once( 'ad', 'globe_blocked' ) } );
			if ( WAIT_AD ) ads.showAds( { ...adsense, root: $( 'loading' ), place: 'wait', onShown: () => stats.once( 'ad', 'wait_shown' ), onBlocked: () => stats.once( 'ad', 'wait_blocked' ) } );

		}, err => console.warn( 'Ads didn\'t load', err?.message ) ) ) );

	}

	// A place's link (?spot= or ?at=, its "Drive here" on the places' pages, drive/site/): the
	// globe flies there and pins it, so Drive here is one more tap; it never drops in by itself.
	// Only once the panel shows (the pin is lifted clear of it), and on Google's tiles (a page given
	// its key as it loaded, from a Worker from before the globe's visit) once their root has arrived.
	// Then it's out of the address (a ?party= stays), so a reload doesn't fly there again; not before,
	// so the reload the root's error screen asks for still goes there. On our own globe of the Earth,
	// at once: a link asks for no Earth drive till Drive here.
	// (With the Earth closed this visit, a link to the Earth's left in the address for later.)
	// A mini game's link (?play=mars-tycoon, or its short address worlddrive.app/mars-tycoon:
	// play-links.js) is the one that drops in by itself once the globe's there: it's on another world,
	// which costs nothing, and its game is what the link was opened for.
	const linked = linkedPlace( location.search );
	const playing = linked ? playLink( location.search ) : null;
	if ( linked && ! ( earthClosed && worldOf( linked ) === EARTH ) ) {

		let flown = false;
		const flyToLinked = () => {

			if ( flown ) return;
			flown = true;
			const url = new URL( location.href );
			for ( const name of LINK_PARAMS ) url.searchParams.delete( name );
			history.replaceState( history.state, '', url );
			if ( state.mode !== 'globe' || panel.pinned ) return;
			const flying = flyToPlace( linked );
			if ( playing ) flying.then( () => state.mode === 'globe' && globe.pin?.id === linked.id && dropIn( linked ) );

		};

		if ( tiles && ! tiles.root && worldOf( linked ) === EARTH ) tiles.addEventListener( 'load-root-tileset', flyToLinked );
		else flyToLinked();

	}

	// The world the globe opens on, but for a place's link elsewhere: with no Earth this visit, the
	// link's world or the Moon; a page opened on a link to another world (a challenge's there) on that.
	// (Not on a plain load: its orrery opens over nothing shown, so no world's ground is fetched for
	// anyone who picks another; closing it without a pick turns to the Moon then, orreryClosed.)
	const firstWorld = earthClosed ? earthClosed.world ?? FALLBACK : opensOn;
	if ( firstWorld && firstWorld !== EARTH && worldOf( linked ) === EARTH && ! orreryFirst ) setWorld( firstWorld );
	// A "challenge a friend" link: its card, over the challenges' list.
	if ( challengeLink ) openChallengeLink( challengeLink );
	// ?worlds=1 (and on the dev server a test's word): the orrery, open from the start; then it's out
	// of the address, so a reload is a plain one. Not over a challenge's card. ?worlds=0 (the Earth's
	// address, from a plain load's orrery) is taken out the same way.
	const worldsLink = new URLSearchParams( location.search ).get( 'worlds' );
	if ( worldsLink !== null ) {

		const url = new URL( location.href );
		url.searchParams.delete( 'worlds' );
		history.replaceState( history.state, '', url );

	}

	// ?pass (World Drive Build's links to the pass: ?pass=build): the Supporter Pass's sheet, open
	// from the start, saying it unlocks Build when Build sent them; then it's out of the address.
	const passLink = new URLSearchParams( location.search ).get( 'pass' );
	if ( passLink !== null ) {

		const url = new URL( location.href );
		url.searchParams.delete( 'pass' );
		history.replaceState( history.state, '', url );
		openPass( passLink === 'build' ? BUILD_WHY : '' );

	}

	// (challengeLink is boot.js's promise, of null for no link: it's what it comes to that counts.)
	// A plain load's (orreryFirst) opens with the world last picked there, if any, already chosen. Should
	// it not open at all (its chunk didn't load: a toast says so), the page turns to the Moon rather
	// than sit on a hidden globe.
	if ( worldsLink === '1' || orreryFirst || ORRERY_TEST?.onLoad === true ) {

		const first = () => openOrrery( null, { first: orreryFirst } ).then( opened => opened || ! orreryFirst || setWorld( FALLBACK ) );
		Promise.resolve( challengeLink ).then( link => link || first(), () => first() );

	}

	// --- rocket mode (rocket.js, its own chunk, its CSS: nothing of it fetched until it's first asked
	// for; docs/world-drive.md, "Rocket mode") ---

	// The way in while driving: its button (J), any time but a challenge's run; pulsing while flying a
	// plane at least this high (m over the ground; half its ceiling on a world whose ceiling is lower).
	const ROCKET_HEIGHT = 2000;
	function rocketReady() {

		return state.mode === 'driving' && driver.active && ! liftoff && ! ( challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ) );

	}

	function rocketHigh() {

		const plane = driver.aircraft;
		return !! plane?.on && plane.phase === 'flying' && plane.height >= Math.min( ROCKET_HEIGHT, ( driver.planeCeiling ?? 12000 ) * 0.5 );

	}

	// Taking off from where the car is (picked from driving or the pause menu): the drive stops (no
	// pause menu), a flame lights under the car and it goes straight up, the camera rising after it
	// and looking up at it, the ground falling away; LIFTOFF s on, the screen goes white and the
	// flight starts (launched: no launch of its own). Not with reduced motion: straight to the flight.
	const LIFTOFF = 2.8;
	const LIFT_RUMBLE = 0.45;
	const LIFT_PULL = 320;
	const _liftAt = new Vector3();
	let liftoff = null;

	function startLiftoff( module, to, spot ) {

		const pivot = state.entry.pivot;
		state.leaving = true;
		if ( driver.active ) driver.stop();
		state.leaving = false;
		screens.pause( false );
		screens.hideKeys();
		document.body.dataset.rocket = 'on';
		pivot.updateWorldMatrix( true, false );
		const thruster = module.makeThruster( MathUtils.clamp( ( driver.width ?? 2 ) / 2.2, 0.6, 2.5 ) );
		pivot.add( thruster.group );
		const veil = document.createElement( 'div' );
		veil.className = 'rocket-hud';
		const fade = document.createElement( 'div' );
		fade.className = 'rocket-fade';
		veil.append( fade );
		document.body.append( veil );
		liftoff = {
			module, from: world, to, spot, time: 0, pivot, thruster, veil, fade,
			up: new Vector3( 0, 1, 0 ).transformDirection( pivot.parent.matrixWorld ),
			start: pivot.getWorldPosition( new Vector3() ),
			camera: camera.position.clone(),
			cameraUp: camera.up.clone(),
		};

	}

	function stepLiftoff( dt ) {

		const lift = liftoff;
		lift.time += dt;
		const rising = Math.max( 0, lift.time - LIFT_RUMBLE );
		const height = 0.5 * LIFT_PULL * rising * rising;
		_liftAt.copy( lift.start ).addScaledVector( lift.up, height );
		lift.pivot.position.copy( lift.pivot.parent.worldToLocal( _p.copy( _liftAt ) ) );
		const shake = reducedMotion() ? 0 : ( lift.time < LIFT_RUMBLE ? 0.12 : 0.05 );
		// (The camera keeps its place behind the car, dropping back a little as it speeds up: the car
		// stays in view and the ground falls away under both.)
		camera.position.copy( lift.camera ).sub( lift.start ).multiplyScalar( 1 + rising * 0.5 ).add( _liftAt );
		if ( shake ) camera.position.add( _p.set( Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5 ).multiplyScalar( shake ) );
		camera.up.copy( lift.up );
		camera.lookAt( _p.copy( lift.up ).multiplyScalar( 1.5 ).add( _liftAt ) );
		lift.thruster.set( lift.time < LIFT_RUMBLE ? 0.45 : 1.3 );
		if ( lift.time > LIFTOFF - 0.6 ) lift.fade.classList.add( 'on' );
		if ( lift.time < LIFTOFF ) return;
		liftoff = null;
		lift.thruster.dispose();
		camera.up.copy( lift.cameraUp );
		beginFlight( lift.module, lift.from, lift.to, lift.spot, { launched: true } );
		// (The flight's own white is up by now: this one can go.)
		setTimeout( () => lift.veil.remove(), 300 );

	}

	function beginFlight( module, from, to, spot, { launched = false } = {} ) {

		if ( state.mode !== 'globe' ) toGlobe();
		if ( orrery?.isOpen ) orrery.close();
		globe.setEnabled( false );
		pinAt( null );
		// (The world flown to loads behind the flight, so the drop-in at the end has no wait.)
		if ( bodies[ to ] && ! bodies[ to ].ready ) bodies[ to ].load().catch( () => {} );
		rocket = module.createFlight( {
			renderer,
			from,
			to,
			launched,
			reducedMotion,
			touch: document.body.classList.contains( 'touch' ),
			onArrive: () => rocketDone( spot ),
			onAbort: () => rocketDone( null ),
		} );

	}

	async function loadRocket() {

		rocketLoading ??= rocketCode();
		try {

			return await rocketLoading;

		} catch ( err ) {

			rocketLoading = null;
			screens.toast( chunkMessage( 'the rocket', err ), 8000 );
			return null;

		}

	}

	// Its picker, from driving (the launch button, J: the drive paused under it, and driving on if
	// it's closed with nothing picked) or the pause menu (staying paused).
	async function openRocket() {

		if ( rocket || rocketPicker || ( state.mode !== 'driving' && state.mode !== 'paused' ) ) return;
		const paused = state.mode === 'paused';
		if ( ! paused ) pauseDrive();
		stats.add( 'rocket', 'open' );
		const module = await loadRocket();
		if ( ! module || rocket || rocketPicker || state.mode !== 'paused' ) return;
		rocketPicker = module.openPicker( {
			from: world,
			pro: isPro(),
			onPick: id => {

				rocketPicker = null;
				launchRocket( id );

			},
			onClose: () => {

				rocketPicker = null;
				if ( ! paused ) resume();

			},
		} );

	}

	// Fly to `to`: from driving (the car goes, as Back to the globe takes it), the pause menu or the
	// orrery. A Supporter Pass world without the pass is the pass's sheet instead, as the orrery's
	// Drive is; no Earth this visit is its word (boot.js). It lands at one of that world's first
	// start spots, as a drop-in there (whose world is loaded while the flight's on).
	async function launchRocket( to ) {

		if ( rocket || liftoff || ! WORLDS[ to ] || ( to === world && ! ( to === EARTH && earthHidden ) ) ) return false;
		if ( WORLDS[ to ].pass && ! isPro() ) await supporter?.known;
		if ( WORLDS[ to ].pass && ! isPro() ) {

			stats.add( 'pass', 'pitch' );
			openPass( `${ TheWorld( to ) } is for supporters: get the Supporter Pass to fly there.` );
			return false;

		}

		const spots = ( to === EARTH ? SPOTS : SPOTS_ON[ to ] ?? [] ).slice( 0, 4 );
		const spot = spots[ Math.floor( Math.random() * spots.length ) ];
		if ( ! spot ) return false;
		if ( earthClosed && to === EARTH ) {

			earthClosed.onEarth( spot );
			return false;

		}

		const module = await loadRocket();
		if ( ! module || rocket || liftoff ) return false;
		stats.add( 'rocket', 'launch' );
		stats.add( 'rocket_to', to );
		// From the car (driving, or the pause menu over it): it takes off first.
		if ( ( state.mode === 'driving' || state.mode === 'paused' ) && state.entry?.pivot?.parent && ! reducedMotion() ) startLiftoff( module, to, spot );
		else beginFlight( module, world, to, spot );
		return true;

	}

	// The flight over: flown (the drop-in on the world come to) or given up (the globe of the world
	// left, as it was).
	function rocketDone( spot ) {

		if ( ! rocket ) return;
		rocket.dispose();
		rocket = null;
		stats.add( 'rocket', spot ? 'arrive' : 'abort' );
		globe.setEnabled( state.mode === 'globe' );
		if ( spot ) dropIn( spot );

	}

	launchButton.addEventListener( 'click', () => openRocket() );
	$( 'pause' ).querySelector( '.rocket-open' ).addEventListener( 'click', () => openRocket() );

	// --- the orrery (orrery.js, its own chunk, its CSS and pictures under /orrery/: nothing of it is
	// fetched until it's first opened) ---

	// It's a modal <dialog> (#orrery) over the globe, drawn by this page's renderer into its canvas
	// in place of the scene while it's open (the frame below), so there's no second WebGL context.
	// Picking a world there turns the globe to it (setWorld).
	async function loadOrrery() {

		if ( orrery ) return true;
		orreryLoading ??= orreryCode().then( module => module.createOrrery( {
			dialog: $( 'orrery' ),
			renderer,
			// (None yet behind a plain load's orrery: the Earth's globe is hidden, nothing's loaded.)
			current: () => world === EARTH && ( earthClosed || earthHidden ) ? null : world,
			counts: () => online?.worlds ?? null,
			party: () => live?.party ? [ ...live.players.values() ].map( ( { pid, name, world: on, away, globe: looking } ) => ( { pid, name, world: on, away, globe: looking ?? null } ) ) : [],
			spots: id => ( id === EARTH ? SPOTS : SPOTS_ON[ id ] ?? [] ).slice( 0, 4 ).map( spot => ( { id: spot.id, name: spot.name, place: spot } ) ),
			// The Earth's sheet: a reload away (with the word that it may be used up), or used up.
			earthClosed: () => earthClosed ? { later: ! earthClosed.usedUp, usedUp: !! earthClosed.usedUp, hint: !! earthClosed.usedUpHint } : null,
			// Each world's sheet: what its ground is built from and how many of its Discoveries are found,
			// with its book a tap away; the Earth's says where they are.
			sheetExtra: id => {

				// (Any world but the one the game's on can be flown to by rocket instead: rocket.js.)
				const flyTo = id !== world || earthHidden ? { label: '🚀 Fly there', run: () => launchRocket( id ) } : null;
				if ( id === EARTH ) return { text: `Discoveries are on ${ listOf( Object.keys( FINDS_ON ) ) }.`, rocket: flyTo };
				const { have, of } = finds.countOf( id );
				return of ? { data: finds.dataOf( id ), text: `${ have } / ${ of } discovered`, action: { label: 'Collection', run: () => finds.openBook( id ) }, rocket: flyTo } : flyTo && { rocket: flyTo };

			},
			reducedMotion,
			// (Each a pick: a plain load's orrery closed by one doesn't turn to the Moon, orreryClosed.)
			onDrive: id => ( orreryPicked = true, setWorld( id ) ),
			onPlace: place => ( orreryPicked = true, flyToPlace( place ) ),
			onJoin: pid => ( orreryPicked = true, goTo( pid ) ),
			// A mini game's picture bubble: straight in, as its short link goes (play-links.js): fly to
			// its spot and drop in there by itself (Mars Tycoon then opens the colony's overhead view).
			onPlay: game => {

				if ( playPage( game ) ) return;
				const place = worldSpot( game.spot );
				if ( ! place ) return;
				orreryPicked = true;
				stats.add( 'game_bubble', game.id );
				flyToPlace( place ).then( () => state.mode === 'globe' && globe.pin?.id === place.id && dropIn( place ) );

			},
			// A rebuilt city's picture card: straight to driving there, in City Drive.
			onCity: card => {

				stats.add( 'city_card', card.id );
				toCity( card.place );

			},
			onClose: orreryClosed,
		} ) );
		try {

			orrery = await orreryLoading;
			return true;

		} catch ( err ) {

			orreryLoading = null;
			screens.toast( chunkMessage( 'the worlds', err ), 8000 );
			return false;

		}

	}

	// Open it, from the globe only, and not over another dialog (the Garage, the leaderboard...).
	// `opener`: what opened it, which has the focus back when it closes (else the Worlds button).
	async function openOrrery( opener = null, { first = false } = {} ) {

		if ( orreryOpening || orrery?.isOpen || state.mode !== 'globe' ) return false;
		orreryOpening = true;
		try {

			if ( ! await loadOrrery() ) return false;
			if ( state.mode !== 'globe' || orrery.isOpen || document.querySelector( 'dialog[open]:not( #orrery )' ) ) return false;
			orreryOpener = opener instanceof Element ? opener : document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
			document.body.dataset.orrery = 'open';
			globe.setEnabled( false );
			firstOrrery = first;
			orreryPicked = false;
			orrery.open( orreryOpener, { last: first } );
			return true;

		} finally {

			orreryOpening = false;

		}

	}

	// Its onClose (before any Drive, spot or Join it closed for): the globe back as it was, and the
	// focus back where it came from.
	function orreryClosed() {

		delete document.body.dataset.orrery;
		globe.setEnabled( state.mode === 'globe' );
		const back = orreryOpener?.isConnected && orreryOpener.getClientRects().length ? orreryOpener : globeUi.querySelector( '.worlds-open' );
		orreryOpener = null;
		back?.focus( { preventScroll: true } );
		// A plain load's orrery closed with nothing picked (Esc, ✕, M): the page turns to the Moon, the
		// fallback world (free, never limited), and says how to pick another, once. Looked at after the
		// close has finished, as a Drive, spot or Join closes it before it acts (orreryPicked).
		if ( firstOrrery ) {

			firstOrrery = false;
			setTimeout( () => {

				if ( orreryPicked || world !== EARTH || state.mode !== 'globe' ) return;
				setWorld( FALLBACK );
				screens.toast( matchMedia( '(pointer: coarse)' ).matches ? 'You\'re on the Moon. Tap Worlds to pick another.' : 'You\'re on the Moon. Worlds (M) to pick another.', 6000 );

			}, 0 );

		}

	}

	// The party's changes (who's in it, where they are) into the orrery's sheet while it's open.
	if ( live ) for ( const type of [ 'welcome', 'join', 'leave', 'place', 'away', 'party', 'clear', 'closed', 'ended' ] ) live.on( type, () => orrery?.isOpen && orrery.update() );

	// --- moving the scene to a new place, without loading anything again ---

	function recentre( place ) {

		frameOn( place );
		origin = { lat: place.lat, lon: place.lon, height: place.height ?? 0 };

	}

	// The scene's frame on `place`, the camera staying where it is on the world: on a small world far
	// from round, level with its level there (placeBody), else as the sphere or the Earth has it.
	function frameOn( place ) {

		globe.capture();
		if ( offEarth() ) placeFrame( place );
		else {

			// Our own Earth is the frame; Google's tiles, if they're here, centred the same way.
			placeEarth( earth, ellipsoid, place );
			earthAt = { lat: place.lat, lon: place.lon, height: place.height ?? 0 };
			if ( tiles ) recentreTiles( tiles, place );

		}

		globe.restore();

	}

	function placeFrame( place ) {

		if ( levelled( world ) ) placeBody( body().group, world, place );
		else placeEarth( body().group, body().ellipsoid, place );

	}

	// On a small world (WORLDS' `recentre`), how far (m) the car goes from the scene's middle before
	// the frame follows it; null on the others, whose frame stays where it was dropped in.
	function recentring() {

		return offEarth() ? WORLDS[ world ].recentre ?? null : null;

	}

	// While driving on a small world, the car farther than `recentring` from the scene's middle
	// (along the ground): the frame moved to it (shiftTo), so its flat frame is level where it is.
	// Before its update, so the whole frame (the car, the challenges, the camera, the ground made
	// sharp round it) is in the new one. The ground's curve under the flat frame stays within a
	// third of a degree (Vesta's 1 km over its level's sharpest curve, 184 km across).
	// Where the car is on the world being driven: { lat, lon, above (m over the ground there) }, or
	// null on the Earth or with no car. (As follow() finds it: its pivot in the world's frame.) For
	// the Discoveries (finds.js) every frame, and the data lens's "Here:" line (lens.js).
	function carOnWorld() {

		if ( ! offEarth() || ! state.entry ) return null;
		const here = body();
		// The group's own matrix and its parents' only, not its whole tree of terrain squares (the
		// renderer does that each frame): this runs every frame.
		here.group.updateWorldMatrix( true, false );
		state.entry.pivot.getWorldPosition( _p ).applyMatrix4( _inverse.copy( here.group.matrixWorld ).invert() );
		const at = here.ellipsoid.getPositionToCartographic( _p, {} );
		const [ lat, lon ] = [ at.lat * MathUtils.RAD2DEG, at.lon * MathUtils.RAD2DEG ];
		return { lat, lon, above: at.height - ( here.heightAt( lat, lon ) ?? at.height ) };

	}

	function follow() {

		const most = recentring();
		// (On foot, the frame follows the walker as it does the car.)
		const walking = state.mode === 'walking' && onFoot.active;
		if ( walking && most && Math.hypot( onFoot.position.x, onFoot.position.z ) > most ) {

			_p.copy( onFoot.position );

		} else {

			if ( ! most || state.mode !== 'driving' || ! driver.active || Math.hypot( driver.east, driver.north ) <= most ) return;
			state.entry.pivot.getWorldPosition( _p );

		}

		// Where the car (or the walker) stands, on the world's sphere; the frame's middle on the
		// ground there, as for a drop-in.
		_p.applyMatrix4( _inverse.copy( body().group.matrixWorld ).invert() );
		const at = body().ellipsoid.getPositionToCartographic( _p, {} );
		const [ lat, lon ] = [ at.lat * MathUtils.RAD2DEG, at.lon * MathUtils.RAD2DEG ];
		shiftTo( { lat, lon, height: body().heightAt( lat, lon ) ?? at.height } );

	}

	// The scene's frame moved to `place` ({ lat, lon, height }) on a small world, everything in it
	// carried: the car (and its effects), the pads, a parked car, a challenge's run (challenges.js's
	// recentred) and the camera, by the frame's move M (a Matrix4: the scene before to the scene
	// after), so nothing is seen to jump. M, or null where the frame doesn't move (the Earth, the
	// Moon, Mars).
	function shiftTo( place ) {

		if ( ! recentring() ) return null;
		const { group } = body();
		_before.copy( group.matrixWorld );
		frameOn( place );
		const move = new Matrix4().multiplyMatrices( group.matrixWorld, _before.invert() );
		driver.transform( move );
		pads.transform( move );
		if ( ! driver.active && state.entry ) carryParked( state.entry, move );
		onFoot.transform( move );
		challenges?.recentred?.( move );
		// The others' cars' effects and what's worked out of them in the scene (their snaps, in the
		// world's own frame, are read through the frame's new matrixWorld anyway).
		ghosts?.transform?.( move );
		origin = { lat: place.lat, lon: place.lon, height: place.height ?? 0 };
		recentres ++;
		return move;

	}

	// A parked car (paused) carried by `move`: where it stands and how it's turned, as models.apply
	// puts it (its saved state and how it was parked kept in step, so it stays parked as it was).
	function carryParked( entry, move ) {

		const { pivot, state: saved, parked } = entry;
		pivot.updateMatrix();
		pivot.matrix.premultiply( move ).decompose( pivot.position, pivot.quaternion, _p );
		pivot.rotation.setFromQuaternion( pivot.quaternion, 'YXZ' );
		pivot.updateMatrixWorld( true );
		const { east, north, up } = localToEnu( pivot.position );
		const heading = yawToHeading( pivot.rotation.y );
		Object.assign( saved, { east, north, up, heading } );
		if ( parked ) Object.assign( parked, { east, north, up, heading, pitch: pivot.rotation.x * MathUtils.RAD2DEG, roll: pivot.rotation.z * MathUtils.RAD2DEG } );

	}

	// --- the Earth or another world ---

	// Turn the globe to another world (only from the globe), the first time to one made in the page
	// once it has loaded. `at`: a place to look at there (else where it was looking when it left).
	// Resolves true once it's turned, false if it didn't (it didn't load, or another turn took over).
	async function setWorld( next, { at = null } = {} ) {

		if ( state.mode !== 'globe' || ! WORLDS[ next ] ) return false;
		// A world only the Supporter Pass drives on (worlds.js's PASS_WORLDS): its sheet, saying so.
		// (Whether this is a supporter is known once their account's been asked: a link straight to one
		// of these worlds waits for that, so a supporter's isn't turned away as it starts.)
		if ( WORLDS[ next ].pass && ! isPro() ) await supporter?.known;
		if ( WORLDS[ next ].pass && ! isPro() ) {

			panel.setWorld( world );
			stats.add( 'pass', 'pitch' );
			openPass( `${ TheWorld( next ) } is for supporters: get the Supporter Pass to drive there.` );
			return false;

		}

		// No Earth this visit (earthClosed): boot.js says why, or reloads the page there (a plain load's
		// orrery, another world's link), taking `at` (a place, or a challenge) with it.
		if ( earthClosed && next === EARTH ) {

			panel.setWorld( world );
			earthClosed.onEarth( at );
			return false;

		}

		// (The Earth's hidden globe, behind a plain load's orrery, isn't one to stay on: it's turned to.)
		if ( next === world && ! ( next === EARTH && earthHidden ) ) {

			switching = null;
			panel.setWorld( world );
			return true;

		}

		const ticket = switching = {};
		const coming = bodies[ next ];
		if ( coming && ! coming.ready ) {

			panel.setWorld( world, { busy: next } );
			try {

				await coming.load();

			} catch ( err ) {

				if ( switching === ticket ) {

					switching = null;
					panel.setWorld( world );
					screens.toast( `${ TheWorld( next ) } didn't load (${ err.message }). Try again in a moment.`, 7000 );
					stats.add( 'problem', `${ next }_failed` );

				}

				return false;

			}

		}

		// Something else since (back to the Earth, a place or a drop-in on it): staying.
		if ( switching !== ticket || state.mode !== 'globe' ) {

			if ( switching === ticket ) stayPut();
			return false;

		}

		switching = null;
		const pose = globe.pose();
		lastLook[ world ] = { lat: pose.lat, lon: pose.lon };
		// The world left lets go of all but its coarsest ground (built again when it's back).
		body()?.release();
		if ( phoneScreen ) body()?.letGo();
		world = next;
		screens.setLoadingWorld( world );
		music.update( { mode: state.mode, world } );
		// The world's Discoveries (its beacons on its ground, its pins on its globe; none on the Earth),
		// and the data lens's heights for it.
		finds.setWorld( world );
		hardware?.setWorld( offEarth() ? world : null );
		boulders?.setWorld( offEarth() ? world : null );
		marsWeather.setWorld( offEarth() ? world : null );
		moonStrikes.setWorld( offEarth() ? world : null );
		homeGarage?.setWorld( offEarth() ? world : null );
		moonBase?.setWorld( offEarth() ? world : null );
		marsColony?.setWorld( offEarth() ? world : null );
		arenas?.setWorld( offEarth() ? world : null );
		ballRoll?.setWorld( offEarth() ? world : null );
		basePin?.setWorld( world );
		colonyPin?.setWorld( world );
		lens.setWorld( world, body() );
		if ( offEarth() ) stats.add( 'world', world );
		for ( const [ id, other ] of Object.entries( bodies ) ) other.group.visible = id === world;
		earth.visible = ! offEarth();
		if ( ! offEarth() ) earthHidden = false;
		if ( tiles ) tiles.group.visible = ! offEarth();
		pinAt( null );
		globe.setBody( globeBodies[ world ] ?? earthBody );
		panel.setWorld( world );
		panel.setWorldCount( online?.worlds?.[ world ]?.total ?? null );
		markLive();
		// A party is told which world's globe this is; an area's room of the world left goes. (On a
		// world whose rooms are closed today, live.js keeps a party in another world's still open,
		// away, looking at this one's globe.)
		live?.worldChanged();
		const look = at ?? lastLook[ world ] ?? WORLDS[ world ].first ?? home;
		// The world's frame on the place looked at, as the Earth's is on the last place driven.
		if ( offEarth() ) placeFrame( { lat: look.lat, lon: look.lon, height: 0 } );
		// In from further out, as if arriving (and the light by where the camera now is); for a
		// visitor asking for less motion, straight there.
		const orbit = globe.orbit( look.lat, look.lon );
		const still = ! at && reducedMotion();
		globe.place( still ? orbit : { ...orbit, distance: orbit.distance * 2.4 } );
		globe.capture();
		lightFor();
		if ( ! at && ! still ) globe.flyTo( orbit, { duration: 2.2 } );
		return true;

	}

	// Stay on this world: a turn to the other still waiting for it to load is dropped, and the panel
	// says so (a place picked or a drop-in on this world meanwhile is what's wanted).
	function stayPut() {

		if ( ! switching ) return;
		switching = null;
		panel.setWorld( world );

	}

	// --- the Earth's drive ---

	// Google's tiles for this page, the first time it drives on the Earth: boot.js's earthVisit (the
	// robot check again, then one of the day's Earth drives, counted against the caps), and with its
	// key the tiles (useTiles), its Earth visit's token from then on (setVisit). Resolves whether the
	// tiles are here. Asked once at a time (two drop-ins at once share it), and once answered with a
	// key never again: one Google session a page, kept for good, the globe and every drop-in on it.
	// A drop-in given up on meanwhile (Back to the globe) still has its tiles made, paid for as they
	// are, for the next one.
	let earthOpening = null;
	let earthAsked = 0;
	function openEarth() {

		if ( tiles ) return Promise.resolve( true );
		if ( ! earthVisit ) return Promise.resolve( false );
		earthOpening ??= ( async () => {

			earthAsked ++;
			let outcome = null;
			try {

				outcome = await earthVisit();

			} catch ( err ) {

				console.error( err );
				screens.toast( 'The 3D Earth didn\'t open. Try again in a moment.', 7000 );

			}

			panel.earthChanged();
			if ( ! outcome?.key ) return false;
			if ( ! tiles ) useTiles( outcome.key );
			setVisit( outcome.visit );
			drivesLeft( outcome.left ?? null );
			return true;

		} )().finally( () => earthOpening = null );
		return earthOpening;

	}

	// The Earth visit's token in place of the globe's, for what's posted from now on: scores, levels,
	// challenge times (an Earth challenge's needs an Earth visit's), the play stats (and the Earth's
	// drop-in places, which only an Earth visit posts) and the rooms connected to from now on.
	function setVisit( next ) {

		if ( typeof next !== 'string' || ! next || VISIT_TEST?.visit ) return;
		visit = next;
		board.setVisit( visit );
		miniScores.changed();
		if ( ! STATS_TEST?.visit ) stats.setVisit( visit );
		if ( ! LIVE_TEST?.visit ) live?.setVisit( visit );

	}

	// The day's Earth drives left after this one (the Worker's `left`, null for a supporter's
	// or the owner's, uncounted), said when there are only a couple.
	function drivesLeft( left ) {

		if ( left !== null ) earthMetered = true;
		if ( left !== null && left <= 2 ) screens.toast( left === 0 ? `This is ${ EARTH_ONCE ? 'your free try of' : 'today\'s free drive on' } the real 3D Earth: ${ FREE_EARTH_DROPS } drop-ins while this page stays open. ${ EARTH_ONCE ? 'After that it comes with the Supporter Pass' : 'You get another tomorrow, or 30 a day with the Supporter Pass' }, and City Drive stays free.` : `${ left } more Earth drive${ left === 1 ? '' : 's' } today after this one.`, left === 0 ? 8000 : 5000 );

	}

	// --- dropping in ---

	// A free Earth drive (one the Worker counted: its `left` wasn't null) has FREE_EARTH_DROPS drop-ins
	// on the Earth this page; the Supporter Pass's and the owner's (null) as many as they like. Google
	// bills each drop-in's tiles, so the page's one free drive isn't a whole day's tour of the Earth.
	// Whether this drop-in on the Earth may go: counted if so, else the pass's sheet saying why. A
	// challenge's start (and its retries) isn't counted: it's at a place of its own, not a tour.
	function earthDropAllowed( place ) {

		if ( ! earthMetered || isPro() || place.challenge ) return true;
		if ( earthDrops < FREE_EARTH_DROPS ) {

			earthDrops ++;
			panel.earthChanged();
			const left = FREE_EARTH_DROPS - earthDrops;
			if ( left <= 1 ) screens.toast( left === 0 ? 'Your last free drop-in on the real 3D Earth.' : '1 free drop-in on the real 3D Earth left.', 5000 );
			return true;

		}

		stats.add( 'pass', 'pitch' );
		stats.add( 'problem', 'drops_used' );
		openPass( `You've used your ${ FREE_EARTH_DROPS } free drop-ins on the real 3D Earth. Keep driving it with the Supporter Pass. City Drive, ${ freeWorlds() } are free.` );
		return false;

	}

	async function dropIn( place ) {

		if ( state.mode !== 'globe' ) return;
		// When Drive here was pressed, for how long the drop-in takes (the play stats).
		const began = performance.now();
		// (A place on another world: Join, from the Moon, to someone driving on the Earth.)
		if ( ! worldOf( place ) ) return;
		if ( worldOf( place ) !== world && ! await setWorld( worldOf( place ) ) ) return;
		// A Discovery not yet found (finds.js): the car starts 2.5 km from it, facing it, the beacon
		// ahead, rather than on top of it (where it wouldn't count yet). One already found: on it.
		const approach = place.id && FINDS_APPROACH ? finds.approachFor( place.id ) : null;
		if ( approach ) place = { ...place, lat: approach.lat, lon: approach.lon, heading: approach.heading, near: `Near ${ place.name }` };
		// One found before, with a lander on it: LANDER_CLEAR m off, facing it, not jammed against its leg.
		else if ( place.id && FINDS_APPROACH && cardOf( place.id )?.kindId === 'landing' ) place = { ...place, ...destination( place, 90, LANDER_CLEAR, WORLDS[ place.world ].radius ), heading: 270 };
		stayPut();
		stats.once( 'funnel', 'dropin' );
		// (A drop-in anywhere but a challenge's start ends a run that's going, if there's one.)
		challenges?.dropping( place );
		if ( ! place.arena ) arenas?.dropping();
		ballRoll?.dropping();
		if ( offEarth() ) return dropInBody( place, began );
		const drop = state.drop = { cancelled: false, began, at: began, phases: {} };
		const gone = () => drop.cancelled || state.drop !== drop;
		// No Google tiles yet this page: the Earth's drive first (the loading card up meanwhile, its
		// Back to the globe there to give up on it). Turned away (over a cap: boot.js shows the used-up
		// notice), back on the globe as it was, the pin still there.
		const opening = ! tiles && !! earthVisit;
		if ( opening ) {

			const before = state.place;
			state.place = place;
			setMode( 'dropping' );
			screens.loading( 'Opening the 3D Earth...' );
			const opened = await openEarth();
			if ( gone() ) return;
			phase( drop, 'earth' );
			if ( ! opened ) {

				state.drop = null;
				state.place = before;
				screens.hideLoading();
				setMode( 'globe' );
				return;

			}

		}

		const counted = earthDrops;
		if ( ! earthDropAllowed( place ) ) {

			state.drop = null;
			if ( opening ) screens.hideLoading();
			setMode( 'globe' );
			return;

		}

		// Counted against the free drop-ins: given back if there turns out to be no ground there.
		drop.counted = earthDrops > counted;
		let { lat, lon } = place;
		state.place = place;
		// (Not a place picked, as a landmark challenge's start isn't: recent: false.)
		if ( place.recent !== false ) rememberPlace( place );
		panel.refreshRecent();
		pinAt( null );
		pads.clear();
		sea.clear();
		Object.assign( seaWatch, { in: 0, asked: false, ready: false, spot: null } );
		setMode( 'dropping' );
		// (Where people are driving is a pin, or a start spot's own place, with the spot it's near.)
		const shown = place.near || place.name;
		showPlaceName( place, shown );
		screens.loading( `Dropping in: ${ shown }` );

		// Centre the scene on the pin, at about the height of the ground there. (A pin's height on our
		// own Earth says nothing of the ground: only a driver's, beside them, does then.)
		const estimate = ( opening && ! place.beside ? null : place.height ) ?? globe.surfaceHeight( lat, lon ) ?? 0;
		recentre( { lat, lon, height: estimate } );
		removeVehicle();
		// (Ride mode's route starts on the bike, whatever's picked: place.ride.)
		const vehicle = place.ride ?? panel.vehicle;
		const vehicleLoading = loadVehicle( models, vehicle ).then( entry => {

			entry.pivot.visible = false;
			return entry;

		} );
		vehicleLoading.catch( () => {} );

		// Down to a few hundred metres, looking round, and wait for the ground to load.
		await globe.flyTo( { lat, lon, height: estimate, distance: 320, heading: place.heading ?? globe.pose().heading, pitch: - 40 } );
		if ( gone() ) return;
		screens.loading( 'Loading the ground...', 0 );
		// Looking for it anywhere from above the highest mountain to below the deepest sea floor,
		// whatever the estimate was.
		const { y, settled } = await settle( drop, GROUND_RANGE[ 1 ] - estimate, GROUND_RANGE[ 1 ] - GROUND_RANGE[ 0 ], GROUND_WAIT[ 0 ] );
		if ( gone() ) return;
		phase( drop, 'look' );
		// The bed of the sea or a lake (with the tiles done loading, not a coarse tile cutting under
		// the curve of the Earth): the open water, started on its surface; and beside another driver
		// out on that surface over a shallower bed, or in the air over it (see ALONGSIDE, CLOSE and
		// AT_SURFACE), on it with them.
		const floor = y === null ? null : estimate + y;
		const water = floor !== null && settled ? await waterOver( lat, lon, floor, y ) ?? ( place.beside ? await waterBeside( lat, lon, place.height, floor, y, place.laid, place.riding ) : null ) : null;
		const open = water !== null;
		if ( gone() ) return;
		if ( floor === null || ( ! open && floor < LOWEST ) ) {

			// Nothing to drive there: a free drop-in it took is given back. Why, for the owner's stats:
			// no ground came at all in the wait, or only ground too deep to be land (the sea floor).
			if ( drop.counted ) {

				earthDrops = Math.max( 0, earthDrops - 1 );
				panel.earthChanged();

			}

			stats.add( 'no_ground_why', floor === null ? 'nothing' : 'deep' );
			noGround( drop.counted ? 'There\'s no 3D map at this spot yet, so that drop-in didn\'t count.' : 'There\'s no 3D map at this spot yet.', 'no_ground', { city: floor === null ? place : null } );
			return;

		}

		// A spot on a bridge starts on its deck, if its pin is a little off it, over the water; a pin
		// on a roof (or anything else raised) starts on the street below it.
		let height = open ? water.height : floor;
		const start = open ? null : place.deck ? ground.deck( y ) : ground.street( y );
		if ( start ) {

			( { lat, lon } = localToLatLon( enuToLocal( start.east, start.north, 0 ), { lat, lon } ) );
			height = estimate + start.y;

		}

		// Now the ground (or the sea) is at y = 0, and the street can be seen: down behind where
		// you'll start.
		recentre( { lat, lon, height } );
		if ( open ) sea.start( { lat, lon, height, over: water.over, lake: water.lake } );
		state.place = { ...place, lat, lon, height };
		const heading = ground.heading( 0, place.heading );
		await globe.flyTo( { lat, lon, height, distance: 16, heading, pitch: - 15 }, { duration: 1.8, ground: ! open } );
		if ( gone() ) return;
		screens.loading( 'Loading the ground...', 0 );
		await settle( drop, 300, 600, GROUND_WAIT[ 1 ], { ready: STREET_READY } );
		if ( gone() ) return;
		phase( drop, 'street' );
		await arrive( drop, vehicle, vehicleLoading, heading );

	}

	// On another world: no tiles to wait for, no sea and no streets. Its ground's height is known
	// before any of it is built (body-height.js), so the scene is centred on the ground at the pin at
	// once; then the squares round it are built on the way down (body.js, faster while the loading
	// screen is up). Facing the way with the most open ground (ground.heading), and you're off.
	async function dropInBody( place, began ) {

		const here = body();

		const drop = state.drop = { cancelled: false, began };
		const gone = () => drop.cancelled || state.drop !== drop;
		const { lat, lon } = place;
		state.place = place;
		if ( place.recent !== false ) rememberPlace( place );
		panel.refreshRecent();
		pinAt( null );
		pads.clear();
		sea.clear();
		setMode( 'dropping' );
		const shown = place.near || place.name;
		showPlaceName( place, shown );
		screens.loading( `Dropping in: ${ shown }` );
		const height = here.heightAt( lat, lon ) ?? 0;
		recentre( { lat, lon, height } );
		state.place = { ...place, height };
		removeVehicle();
		const colony = world === COLONY.world && ( place.id === 'mars-colony' || place.id === 'mars-colony-quarry' );
		const vehicle = colony ? COLONY_TRUCK : panel.vehicle;
		const vehicleLoading = loadVehicle( models, vehicle ).then( entry => {

			entry.pivot.visible = false;
			return entry;

		} );
		vehicleLoading.catch( () => {} );
		here.rush = true;
		try {

			await globe.flyTo( { lat, lon, height, distance: 320, heading: place.heading ?? globe.pose().heading, pitch: - 40 } );
			if ( gone() ) return;
			screens.loading( 'Loading the ground...', 0 );
			await settle( drop, 300, 600, GROUND_WAIT[ 0 ] );
			if ( gone() ) return;
			const heading = ground.heading( 0, place.heading );
			await globe.flyTo( { lat, lon, height, distance: 16, heading, pitch: - 15 }, { duration: 1.8 } );
			if ( gone() ) return;
			screens.loading( 'Loading the ground...', 0 );
			const { y } = await settle( drop, 300, 600, GROUND_WAIT[ 1 ] );
			if ( gone() ) return;
			if ( y === null ) {

				noGround( `${ TheWorld( world ) }'s ground didn't load here. Try again, or somewhere else.` );
				return;

			}

			await arrive( drop, vehicle, vehicleLoading, heading );

		} finally {

			// (Unless a newer drop-in has it now.)
			if ( ! state.drop || state.drop === drop ) here.rush = false;

		}

	}

	// The end of a drop-in, the camera down by where you'll start: the vehicle on the ground (out of
	// the way of anything in front), and driving.
	async function arrive( drop, vehicle, vehicleLoading, heading ) {

		const gone = () => drop.cancelled || state.drop !== drop;
		let entry;
		try {

			entry = await vehicleLoading;
			phase( drop, 'ride' );

		} catch ( err ) {

			// A model that didn't come (the pickup is 2.8 MB): the go-kart instead, which is drawn here and
			// can't fail to load, rather than no drive at all. A problem for the play stats either way.
			stats.add( 'problem', 'ride_failed' );
			const kart = vehicles.find( v => v.id === 'go-kart' ) ?? null;
			if ( ! kart || kart === vehicle ) {

				noGround( `The ${ vehicle.name.toLowerCase() } didn't load (${ err.message }). Try again or pick another ride.`, null );
				return;

			}

			screens.toast( `The ${ vehicle.name.toLowerCase() } didn't load (${ err.message }), so here's the ${ kart.name.toLowerCase() }.`, 7000 );
			vehicle = kart;
			entry = await loadVehicle( models, kart );

		}

		if ( gone() ) return models.remove( entry );
		// Something right in front (a car parked in Google's photo, a bollard): start across the
		// road from it, where there's a clear lane.
		const size = entry.footprint.getSize( _p );
		const halfWidth = Math.max( 0.6, Math.min( size.x, size.z ) * entry.state.scale / 2 );
		const step = ground.sideStep( heading, ground.heightAt( 0, 0, 30, 60 ) ?? 0, halfWidth );
		Object.assign( entry.state, { east: step?.east ?? 0, north: step?.north ?? 0, heading } );
		models.apply( entry );
		entry.pivot.visible = true;
		state.drop = null;
		state.entry = entry;
		state.vehicle = vehicle;
		// (The go-kart, if the ride picked didn't load: the pickers show what's driven.)
		panel.setDriven( vehicle );
		screens.hideLoading();
		progress.dropped( { world } );
		drive( { placed: true } );
		stats.add( 'dropin', offEarth() ? world : METRICS.dropin.key( state.place?.id ) ?? 'other' );
		// And where, to about a kilometre (the cell it's in, never where in it), for the owner's map
		// of where people drop in.
		stats.dropped( world, state.place.lat, state.place.lon );
		stats.add( 'ride', vehicle.id );
		stats.add( 'dropin_time', dropinBucket( performance.now() - drop.began ) );
		// A slow Earth drop-in (over SLOW_DROPIN): which of its waits took longest, so the owner's
		// stats say where the time goes (dropin_slow).
		if ( drop.phases && performance.now() - drop.began > SLOW_DROPIN ) {

			const [ slowest ] = Object.entries( drop.phases ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] );
			if ( slowest ) stats.add( 'dropin_slow', slowest[ 0 ] );

		}
		stats.once( 'funnel', 'driving' );
		live?.setRide( vehicle.id, lookOf( vehicle ) );
		// Where you dropped in, on its world: each has its own rooms, and a place off the Earth says
		// which. (On a world without driving with others nobody's told: you're on the globe as far as
		// they know.)
		if ( ! liveHere() ) live?.setAway();
		else live?.setPlace( { name: placeLabel( state.place ), lat: state.place.lat, lon: state.place.lon, height: state.place.height, ...( offEarth() ? { world } : {} ) } );
		// A challenge's start: its gates or items and its countdown (challenges.js), which shows the keys
		// over it if they haven't been this visit.
		const started = challenges?.arrived( state.place ) ?? false;
		// The keys, on a keyboard; a touch screen has its labelled buttons instead.
		if ( ! started ) showKeys();

	}

	// The water's surface to start on if the ground under the pin at ( lat, lon ), `floor` m over the
	// ellipsoid and `y` in the scene, is the bed of the sea or a big lake: { height } over the
	// ellipsoid, { over } how far that is over the sea's height (a lake's height, 0 for the sea) and
	// { lake } (lakes.js's, or null for the sea); or else null. The test pad stands for ground at the
	// water's surface wherever it's put (the test globe under it is the ellipsoid drawn with few
	// faces, which sag hundreds of metres under it), lowered as far as a test lowers it.
	async function waterOver( lat, lon, floor, y ) {

		const highest = Math.max( 0, ...lakesNear( lat, lon ).map( lake => lake.height ) ) + HIGHEST_SEA - BED;
		if ( tiles ? floor > highest : y > - BED ) return null;
		const [ level, at ] = await Promise.all( [ seaLevel( lat, lon ), waterAt( lat, lon ) ] );
		// How far over the sea's height the water is there: none on land (or without the map).
		const over = riseOf( at );
		const surface = level + ( over ?? 0 );
		const bed = tiles ? floor : surface + y;
		// (The water's surface in the scene is as far over y as it's over the bed.)
		if ( over !== null && bed < surface - BED && ! walled( y + surface - bed ) ) return { height: surface, over, lake: at.lake ?? null };
		return bed < LOWEST ? { height: level, over: 0, lake: null } : null;

	}

	// The same for a drop-in beside another driver (goBeside's), `height` m over the ellipsoid being
	// theirs: the water's surface to start on with them where they're out on it, or in the air over
	// it, over a bed less deep than that, as the look for laying it afresh has it (see ALONGSIDE); or
	// else null. With `laid` (goBeside's: { lake }, the water whose surface is yours, a big lake of
	// lakes.js's or null for the sea) and that their water too, it's as moveCar has it with yours laid
	// in the scene (see CLOSE): over any of that water's ground more than SEA_MARGIN under it that
	// isn't built up. And so with `riding` (goBeside's: where their car is from the pin,
	// [ east, north ] m, its wheels on something) where they're riding on that water's surface (see
	// AT_SURFACE).
	async function waterBeside( lat, lon, height, floor, y, laid = null, riding = null ) {

		if ( ! Number.isFinite( height ) ) return null;
		const [ level, at ] = await Promise.all( [ seaLevel( lat, lon ), waterAt( lat, lon ) ] );
		const by = waterBy( lat, lon );
		if ( by === null ) return null;
		const surface = level + by.over;
		const bed = tiles ? floor : surface + y;
		// (The water's surface in the scene is as far over y as it's over the bed.)
		const top = y + surface - bed;
		if ( bed >= surface - SEA_MARGIN ) return null;
		const found = { height: surface, over: by.over, lake: by.lake };
		// Over yours (see CLOSE), or theirs that they're riding on (see AT_SURFACE): unless built up.
		// (The look below lays it nowhere built up, so beside a rider this comes to what besideWater
		// does in your scene, asking that look first.)
		const yours = laid !== null && laid.lake === by.lake && height >= surface - ALONGSIDE;
		if ( yours || riding !== null && rides( riding[ 0 ], riding[ 1 ], top + height - surface, top ) ) return builtUp( 0, 0, top ) ? null : found;
		// Else as it's laid afresh (see ALONGSIDE): only on the water's own squares (not a big lake's
		// shore's).
		if ( ! isWater( at, by.lake ) || height < surface - ALONGSIDE || by.lake !== null && bed >= surface - BED ) return null;
		return water.land( 0, 0, y + 1, 2 ) || ! opensOut( 0, 0, top ) ? null : found;

	}

	// Whether another driver whose car is at ( east, north, y ) in the scene, its wheels on something,
	// is riding on the water's surface whose height is `surface` there (m, in the scene), a surface of
	// their own (see AT_SURFACE): at that height, with the ground under their car (Google's, or the
	// test pad: none of the sea's laid here) more than SEA_MARGIN under it.
	function rides( east, north, y, surface ) {

		if ( Math.abs( y - surface ) > AT_SURFACE ) return false;
		const under = ground.heightBelow( east, north, y + 4, SEA_DEPTH );
		return under !== null && under < surface - SEA_MARGIN;

	}

	// Whether anything round the pin within RIM m stands more than BED m over `surface`, the water's
	// surface (m, in the scene): looked for down from far over that to it (see RIM).
	function walled( surface ) {

		const top = surface + BED;
		for ( const distance of RIM ) {

			for ( let i = 0; i < BEARINGS; i ++ ) {

				const angle = i / BEARINGS * Math.PI * 2;
				if ( ground.heightBelow( Math.sin( angle ) * distance, Math.cos( angle ) * distance, top + GROUND_RANGE[ 1 ], GROUND_RANGE[ 1 ] ) !== null ) return true;

			}

		}

		return false;

	}

	// Whether the ground round ( east, north ) in the scene is open to the water whose surface is
	// `surface` there (m, in the scene), as the bed of open water is (see OPEN): OPEN of BEARINGS one
	// after another with nothing at any of OPEN_AT's distances along them more than RISE m over that
	// surface, coloured as only dry land is or missing. Each bearing is looked along only when a run of
	// OPEN that might be clear comes to it, from the run's far end back. With `round` (watchSea's:
	// what's known so far of the bearings, carried on from frame to frame), no more rays than a
	// frame's share (see OPEN_RAYS), and null if that isn't enough to know yet. Without it (beside
	// another driver), all the rays it needs, now, with a ray along each bearing too, and FAN between
	// each two of a run's once they're all clear, that nothing SKIM m over the surface meets (see SKIM
	// and FAN). With `close`, only OPEN_AT's distances up to CLOSE m, and by heights alone: whether it
	// isn't built up (see CLOSE).
	function opensOut( east, north, surface, round = null, close = false ) {

		const top = surface + RISE;
		const reach = close ? OPEN_AT.filter( distance => distance <= CLOSE ) : OPEN_AT;
		const beside = round === null;
		round ??= { clear: [], along: [], first: 0, spread: false };
		const { clear, along } = round;
		const gaps = [];
		const until = round.spread ? performance.now() + OPEN_MS : Infinity;
		let cast = 0;
		// Whether bearing i is clear (true or false), or null where this frame's rays ran out on it,
		// to go on from there next time.
		const isClear = i => {

			const bearing = i % BEARINGS;
			if ( clear[ bearing ] !== undefined ) return clear[ bearing ];
			const angle = bearing / BEARINGS * Math.PI * 2;
			// (Beside another driver, first the ray along it, SKIM m up: among houses that closes most
			// bearings, each with that one ray.)
			if ( beside && skims( east, north, surface, angle ) ) return clear[ bearing ] = false;
			for ( let k = along[ bearing ] ?? 0; k < reach.length; k ++ ) {

				if ( round.spread && ( cast >= OPEN_RAYS || ( cast && performance.now() > until ) ) ) {

					along[ bearing ] = k;
					return null;

				}

				cast ++;
				const distance = reach[ k ];
				const at = water.under( east + Math.sin( angle ) * distance, north + Math.cos( angle ) * distance, top + GROUND_RANGE[ 1 ], GROUND_RANGE[ 1 ] + SEA_DEPTH );
				if ( at === null || at.y > top || ( at.land && ! close ) ) return clear[ bearing ] = false;

			}

			return clear[ bearing ] = true;

		};
		// Beside another driver, whether nothing stands SKIM m over the surface between bearing i and the
		// next: FAN rays along between them, as along a bearing, cast once a look.
		const isOpen = i => {

			const gap = i % BEARINGS;
			for ( let j = 1; gaps[ gap ] === undefined && j <= FAN; j ++ ) if ( skims( east, north, surface, ( gap + j / ( FAN + 1 ) ) / BEARINGS * Math.PI * 2 ) ) gaps[ gap ] = false;
			return gaps[ gap ] ??= true;

		};
		while ( round.first < BEARINGS ) {

			// A bearing that isn't clear rules out every run through it: the next run starts past it.
			// And beside another driver, so does a gap between two that isn't, once all the run's are.
			let shut = - 1;
			for ( let i = round.first + OPEN - 1; i >= round.first && shut < 0; i -- ) {

				const known = isClear( i );
				if ( known === null ) return null;
				if ( ! known ) shut = i;

			}

			for ( let i = round.first + OPEN - 2; beside && i >= round.first && shut < 0; i -- ) if ( ! isOpen( i ) ) shut = i;
			if ( shut < 0 ) return true;
			round.first = shut + 1;

		}

		return false;

	}

	// Whether something stands SKIM m over the water's surface at `surface` (m, in the scene) along
	// the bearing `angle` (radians east of north) from ( east, north ) in the scene, within CLOSE m of
	// it: a ray along the bearing that high, level with the water there (see SKIM).
	function skims( east, north, surface, angle ) {

		const [ e, n ] = [ Math.sin( angle ), Math.cos( angle ) ];
		// (The water curves away from the scene's middle under its flat frame, as curve has it: so
		// the ray slopes as the water's surface does there, down away from the middle.)
		_skim.set( - e, - ( east * e + north * n ) / EARTH_RADIUS, n ).normalize();
		return ground.cast( enuToLocal( east, north, surface + SKIM, _skimFrom ), _skim, CLOSE ) !== null;

	}

	// Whether the ground round ( east, north ) in the scene, under the water's surface at `surface`
	// there (m, in the scene), is built up, as a city's streets under it are (see CLOSE): looked at
	// with the sea's own surface left out, so that ground missing there counts as closing it.
	function builtUp( east, north, surface ) {

		return underSea( () => ! opensOut( east, north, surface, null, true ) );

	}

	// Each frame while driving on the Earth with none of sea.js's water round the vehicle: every
	// SEA_EVERY s, whether the ground under it or ahead of it along its way is the bed of the sea or a
	// big lake, out past where Google draws the water's surface, and if so the surface laid there
	// (see SEA_MARGIN and OPEN); and while the look round the spot found isn't done, that carried on
	// in each frame instead (see OPEN_RAYS). The other worlds have no water.
	function watchSea( dt ) {

		if ( offEarth() || ! driver.active || sea.shown || ! state.place ) {

			seaWatch.spot = null;
			return;

		}

		seaWatch.in -= dt;
		// Till it's known whether the spot found is open to the water (or the vehicle's gone too far
		// down under that water for it), it's looked round and nothing else is looked at. Looks in the
		// meantime would find newer spots farther on, but those are the bed of the same water, some
		// metres along the way, and laid round the first the surface is the same one: sea.js lays it
		// kilometres round, and again round the vehicle as it goes. Then the next look, at once if
		// it's due.
		if ( seaWatch.spot?.open === null ) {

			lookRound();
			return;

		}

		if ( seaWatch.in > 0 ) return;
		seaWatch.in = SEA_EVERY;
		const d = driver;
		// Under it, and ahead along its way: forward, or back while it reverses.
		const rad = d.course * MathUtils.DEG2RAD;
		const way = d.speed < 0 ? - 1 : 1;
		for ( const ahead of [ 0, ...SEA_AHEAD.map( ( [ seconds, least ] ) => Math.max( Math.abs( d.speed ) * seconds, least ) * way ) ] ) {

			const east = d.east + Math.sin( rad ) * ahead;
			const north = d.north + Math.cos( rad ) * ahead;
			const bed = bedAt( east, north, d.y + 4 );
			// Not with the vehicle in a hollow or a polder under the water's height itself, where the
			// water would be over it; nor over ground coloured as dry land (its colour only now: a ray
			// more, and a tile's picture copied the first time).
			if ( ! bed || bed.height + d.y + curve( d.east, d.north ) < bed.level - SEA_MARGIN || water.land( east, north, bed.y + 1, 2 ) ) continue;
			// Last, and for this spot alone, as it can take dozens of rays: open to the water (a spot
			// found closed is looked round afresh, as Google's tiles may have come in round it since).
			seaWatch.spot = { bed, round: { clear: [], along: [], first: 0, spread: true }, open: null };
			lookRound();
			return;

		}

		seaWatch.spot = null;

	}

	// Each frame while driving on the Earth with none of sea.js's water round the vehicle: every
	// SURF_EVERY s, whether it's on Google's own water by the sea, or about to be (SURF_AHEAD), and if
	// so the sea's surface laid SURF_ABOVE m over that water, so that the live waves (waves.js) are
	// there to ride and see as they are out on the open sea. Google draws the water by a coast flat
	// as a table, at its own height, which can be metres from the sea's height as sea.js has it
	// (see sea.js), so it's laid over Google's water there rather than at that height: everywhere
	// else round about, the land is over it and hides it. Only on the sea's squares and its coasts'
	// on sea.js's map (not a lake's, nor a river's far inland): a harbour or a bay out of the swell's
	// way is sheltered from it (feeds-rules.js's shelterOf).
	function watchSurf( dt ) {

		if ( offEarth() || ! driver.active || sea.shown || ! state.place || bare || ( ! liveWaves.sea && ! tides.felt ) ) return;
		if ( ( surfWatch.in -= dt ) > 0 ) return;
		surfWatch.in = SURF_EVERY;
		const d = driver;
		const rad = d.course * MathUtils.DEG2RAD;
		// (With a tide to see, the water beside the way too: a seawall, a beach driven along.)
		for ( const [ ahead, side ] of tides.felt ? [ ...SURF_AHEAD.map( a => [ a, 0 ] ), ...SURF_SIDE ] : SURF_AHEAD.map( a => [ a, 0 ] ) ) {

			const east = d.east + Math.sin( rad ) * ahead + Math.cos( rad ) * side;
			const north = d.north + Math.cos( rad ) * ahead - Math.sin( rad ) * side;
			const level = water.at( east, north, d.y + 2 );
			if ( level === null || level === undefined ) continue;
			const open = [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ].every( ( [ e, n ] ) => {

				const there = water.at( east + e * SURF_OPEN, north + n * SURF_OPEN, d.y + 2 );
				return there !== null && there !== undefined && Math.abs( there - level ) < 0.5;

			} );
			if ( ! open ) continue;
			const { lat, lon } = localToLatLon( enuToLocal( east, north, 0 ), state.place );
			const here = waterAtNow( lat, lon );
			// (The map's fetched the first time it's wanted: looked at again next time.)
			if ( ! here ) waterAt( lat, lon );
			if ( here?.kind !== 'sea' && here?.kind !== 'coast' ) continue;
			// (The sea's height there: its table's fetched the first time too.)
			const place = state.place;
			surfWatch.in = Infinity;
			seaLevel( lat, lon ).then( geoid => {

				surfWatch.in = SURF_EVERY;
				if ( state.place !== place || sea.shown || ! driver.active || offEarth() ) return;
				const over = level + SURF_ABOVE + curve( east, north ) + place.height - geoid;
				sea.start( { lat: place.lat, lon: place.lon, height: place.height, over, east, north, onGoogle: true } );

			} );
			return;

		}

	}

	// Each frame: sea.js's water lifted or lowered by the real tide where the vehicle is (tides.js),
	// eased so it creeps up a beach rather than jumps. Google's ground under the water's new height
	// (a beach, a low street behind a dyke Google's tiles don't show) would come under it, so a
	// vehicle on dry ground keeps TIDE_CLEAR m over it: there the water stops short (a vehicle on the
	// water rides it up and down, and one driven up out of it is on dry ground again).
	function tideSea( dt ) {

		if ( ! sea.shown || offEarth() || bare ) {

			if ( sea.tide !== 0 ) sea.setTide( 0 );
			return;

		}

		let target = tides.height;
		const d = driver;
		const level = d.active ? sea.levelAt( d.east, d.north ) : null;
		if ( level !== null && d.grounded && ! d.flying ) {

			const still = level - sea.tide;
			const onWater = Math.abs( d.y - level ) < 0.6 + ( liveWaves.sea?.height ?? 0 );
			// (Holding back a high tide, never lowering the water under its mean for it: a vehicle down
			// in a hollow under the sea's height is the polder sea.js keeps its water out of.)
			if ( ! onWater ) target = Math.min( target, Math.max( d.y - still - TIDE_CLEAR, Math.min( 0, target ) ) );

		}

		const next = tides.ease( sea.tide, target, dt );
		if ( next !== sea.tide ) sea.setTide( next );

	}

	// The vehicle on the live waves leans with them (WAVE_TILT): their slope under it, front to back
	// and side to side, from waves.js's own sum, while it's on the sea's surface.
	function tiltOnWaves( dt ) {

		const d = driver;
		const tilt = d.waveTilt ??= { pitch: 0, roll: 0 };
		const riding = d.active && d.grounded && ! d.flying && ! d.air && sea.shown && ( !! liveWaves.sea || liveWaves.extreme || liveWaves.stormy );
		if ( riding && ( tiltWatch.in -= dt ) <= 0 ) {

			tiltWatch.in = WAVE_TILT_EVERY;
			tiltWatch.ray.ray.origin.copy( enuToLocal( d.east, d.north, d.y + 2 ) );
			tiltWatch.on = tiltWatch.ray.intersectObject( sea.mesh, false ).some( hit => Math.abs( hit.point.y - d.y ) < 0.3 );

		}
		let pitch = 0, roll = 0;
		// (Extreme waves are steep enough to lean it by themselves: no more lean then.)
		if ( riding && tiltWatch.on && ! liveWaves.extreme ) {

			const rad = d.heading * MathUtils.DEG2RAD;
			const fx = Math.sin( rad ), fz = Math.cos( rad );
			const at = ( east, north ) => liveWaves.heightAt( - east, north );
			const s = WAVE_TILT_SPAN;
			const ahead = ( at( d.east + fx * s, d.north + fz * s ) - at( d.east - fx * s, d.north - fz * s ) ) / ( 2 * s );
			const side = ( at( d.east + fz * s, d.north - fx * s ) - at( d.east - fz * s, d.north + fx * s ) ) / ( 2 * s );
			pitch = MathUtils.clamp( Math.atan( ahead ) * ( WAVE_TILT - 1 ), - WAVE_TILT_MOST, WAVE_TILT_MOST );
			roll = MathUtils.clamp( Math.atan( side ) * ( WAVE_TILT - 1 ), - WAVE_TILT_MOST, WAVE_TILT_MOST );

		}
		const ease = Math.min( 1, dt * WAVE_TILT_EASE );
		const base = tiltWatch.base ??= { pitch: 0, roll: 0 };
		base.pitch += ( pitch - base.pitch ) * ease;
		base.roll += ( roll - base.roll ) * ease;
		// And rocked on its wheels by the ground rumbling after a quake (events.js), on the ground only.
		const wobble = d.active && d.grounded && ! d.flying && ! d.air ? d.quakeWobble : null;
		tilt.pitch = base.pitch + ( wobble?.pitch ?? 0 );
		tilt.roll = base.roll + ( wobble?.roll ?? 0 );

	}

	// watchSea's look round its spot (seaWatch's), for this frame: the water's surface laid there once
	// it's known to be open to the water, with the vehicle still no lower than SEA_MARGIN under it (it
	// may have gone on down a bed in the frames since).
	function lookRound() {

		const spot = seaWatch.spot;
		const { bed } = spot;
		const d = driver;
		if ( bed.height + d.y + curve( d.east, d.north ) < bed.level - SEA_MARGIN ) {

			seaWatch.spot = null;
			return;

		}

		spot.open = opensOut( bed.east, bed.north, bed.surface, spot.round );
		if ( spot.open ) sea.start( bed );

	}

	// Whether the ground at ( east, north ) in the scene, looked for down from `from` (m, in the scene),
	// is deep enough under the water's surface there to be the bed of the sea or a big lake (see
	// SEA_MARGIN): sea.start's { lat, lon, height, over, lake, east, north } for that water, the scene
	// as it's centred, with { y } the ground's height and { surface } the water's (m, in the scene),
	// and { level } the water's over the ellipsoid; or null, as it is till the sea's height and the
	// map have come (asked for the first time the ground's low enough to need them). With `shallow`
	// (beside someone riding on the water's surface: see AT_SURFACE), a square a big lake's shore
	// crosses is that lake's water too (waterBy), and any of its ground more than SEA_MARGIN under it
	// is deep enough; only ground on the water's squares.
	function bedAt( east, north, from, shallow = false ) {

		const y = ground.heightBelow( east, north, from, SEA_DEPTH );
		if ( y === null ) return null;
		const place = state.place;
		const { lat, lon } = localToLatLon( enuToLocal( east, north, 0 ), place );
		// Nothing to ask while the ground's higher than any water can be there.
		if ( tiles && place.height + y + curve( east, north ) > HIGHEST_SEA + Math.max( 0, ...lakesNear( lat, lon ).map( lake => lake.height ) ) - SEA_MARGIN ) return null;
		if ( ! seaWatch.ready ) {

			askSea( lat, lon );
			return null;

		}

		// The scene's y = 0 over the ellipsoid: where it was centred; on the test pad, PAD_SEA m over
		// the water's height at the place.
		const base = tiles ? place.height : seaLevelNow( place.lat, place.lon ) + ( riseOf( waterAtNow( place.lat, place.lon ) ) ?? 0 ) + PAD_SEA;
		const at = shallow ? waterBy( lat, lon ) : waterAtNow( lat, lon );
		// How far over the sea's height the water is there: none on land (or without the map), where
		// only ground deeper than any land or lake bed is the sea's.
		const over = shallow ? at?.over ?? null : riseOf( at );
		const level = seaLevelNow( lat, lon ) + ( over ?? 0 );
		const bed = base + y + curve( east, north );
		if ( over === null ? shallow || bed >= LOWEST : bed >= level - ( ! shallow && at.kind === 'lake' ? BED : SEA_MARGIN ) ) return null;
		return { lat: place.lat, lon: place.lon, height: base, over: over ?? 0, lake: at?.lake ?? null, east, north, y, level, surface: level - base - curve( east, north ) };

	}

	// The sea's height and the map, for watchSea: asked for once a drop-in, with seaWatch.ready once
	// they've come (or failed to). A promise of that.
	function askSea( lat, lon ) {

		if ( ! seaWatch.asked ) {

			const asked = seaWatch.asked = Promise.all( [ seaLevel( lat, lon ), waterAt( lat, lon ) ] );
			asked.then( () => {

				if ( seaWatch.asked === asked ) seaWatch.ready = true;

			} );

		}

		return seaWatch.asked;

	}

	// Beside another driver whose car is at ( east, north, y ) in the scene (moveCar's): bedAt's
	// { ... } there, for sea.start, where they're out on the water's surface over its bed as watchSea
	// lays it, or in the air over it (see ALONGSIDE), so that it's laid there for you too; and with
	// `riding` (besideOf's: their car's own spot from there, [ east, north ] m, its wheels on
	// something), where they're riding on that water's surface (see AT_SURFACE); or null. (Asked only
	// with none of it round you here: with yours laid, see CLOSE.) The look for laying it afresh is
	// asked first, and where it lays it the ground isn't built up either (see CLOSE), so beside a
	// rider it comes to what the drop-in beside them does (waterBeside, which asks whether it's built
	// up first).
	function besideWater( east, north, y, riding = null ) {

		if ( offEarth() || ! state.place ) return null;
		const bed = bedAt( east, north, y + 4 );
		if ( bed && bed.height + y + curve( east, north ) >= bed.level - ALONGSIDE && ! water.land( east, north, bed.y + 1, 2 ) && opensOut( east, north, bed.surface ) ) return bed;
		const shallow = riding && bedAt( east, north, y + 4, true );
		return shallow && rides( east + riding[ 0 ], north + riding[ 1 ], y, shallow.surface ) && ! builtUp( east, north, shallow.surface ) ? shallow : null;

	}

	// What `look` finds with the sea's surface round the vehicle left out of the ground: the ground
	// itself under it (Google's tiles, or the test pad).
	function underSea( look ) {

		bare = true;
		try {

			return look();

		} finally {

			bare = false;

		}

	}

	// Wait for ground under the pin with the tiles done loading for a moment: { y } its height (m, in
	// the scene), or null if there's still none after `timeout` seconds, and whether the tiles had
	// settled (not still loading when the time ran out).
	// ready (s): with it, the ground found under the car this long counts too, even with tiles still
	// loading round it: the last wait of an Earth drop-in, low over the street, where the rest of the
	// view sharpens as it's driven (most drop-ins waited 10-40 s for every tile in sight before).
	// How long (ms) a drop-in's wait `name` took since the last one ended (dropin_slow).
	function phase( drop, name ) {

		if ( ! drop.phases ) return;
		const now = performance.now();
		drop.phases[ name ] = now - drop.at;
		drop.at = now;

	}

	async function settle( drop, top, depth, timeout, { ready = Infinity } = {} ) {

		const begun = performance.now();
		let quiet = 0;
		let found = 0;
		let last = begun;
		for ( ;; ) {

			await frame();
			if ( drop.cancelled ) return { y: null, settled: false };
			const now = performance.now();
			const y = ground.heightAt( 0, 0, top, depth );
			// (On another world, its squares still to build.)
			const loading = offEarth() ? body().pending > 0 : !! tiles?.isLoading;
			quiet = y !== null && ! loading ? quiet + ( now - last ) / 1000 : 0;
			found = y !== null ? found + ( now - last ) / 1000 : 0;
			last = now;
			screens.setProgress( offEarth() ? body().progress : tiles ? tiles.loadProgress : 1 );
			if ( quiet >= SETTLE || found >= ready || now - begun > timeout * 1000 ) return { y, settled: quiet >= SETTLE };

		}

	}

	// A drop-in that can't go on: back to the globe, saying why, and counted as `problem` (none when
	// it's counted already) for the play stats.
	function noGround( message, problem = 'no_ground', { city = null } = {} ) {

		if ( problem ) stats.add( 'problem', problem );
		state.drop = null;
		removeVehicle();
		screens.hideLoading();
		if ( cityCan( city ) ) {

			// City Drive builds its ground from the open map, which is there where Google's 3D isn't.
			stats.add( 'city', 'offer' );
			screens.toast( message, 20000, { label: 'Drive here in City Drive, free', onClick: () => { stats.add( 'city', 'offer_open' ); toCity( city ); } } );

		} else screens.toast( message, 7000 );
		toGlobe( { fromHere: true } );

	}

	// A mini game with a page of its own (play-links.js's href, the 2D heists): off to it, counted, and
	// this visit's token left for its page to count its runs with. Says whether it was one.
	function playPage( game ) {

		if ( ! game.href ) return false;
		stats.add( 'game_bubble', game.id );
		if ( visit ) writeStored( CITY_VISIT, visit, globalThis.sessionStorage );
		location.assign( game.href );
		return true;

	}

	// Off to City Drive at `place` (its own menu without one), to be put beside the driver `whom`
	// there, counted, this visit's token left for its page to count its driving with.
	function toCity( place, whom = null ) {

		stats.openedCity();
		leaveForCity();
		writeStored( CITY_MEET, whom && JSON.stringify( { name: whom, at: Date.now() } ), globalThis.sessionStorage );
		location.assign( cityUrl( place ) );

	}

	// What's left in the tab for City Drive's page: this visit's token, and the party you're in.
	function leaveForCity() {

		if ( visit ) writeStored( CITY_VISIT, visit, globalThis.sessionStorage );
		writeStored( CITY_PARTY, live?.party ?? null, globalThis.sessionStorage );

	}

	// --- driving, pausing, changing ride ---

	// `placed`: the car has just been put down somewhere new (a drop-in, or placeCar's Go-beside and
	// Retry), not driven on from a pause or a change of ride where it stood still.
	function drive( { placed = false } = {} ) {

		setMode( 'driving' );
		walkHint();
		if ( placed && state.place?.id === 'mars-colony' ) colonyViewNext = true;
		// Another world's gravity, and no water there (which its grey or red dust would look like to
		// water.js); its boost pads by the Moon's rules (open ground, no roofs or banks), and the dust a
		// landing throws up its colour.
		const other = offEarth();
		driver.gravity = WORLDS[ world ].gravity ?? 1;
		// How much faster its plane may go up high, its sights being far apart (Mars's 4.5: plane.js).
		driver.planeReach = WORLDS[ world ].planeReach ?? 1;
		// And on a world too small for the plane's own (Phobos's `plane`), its lower ceiling and top speed.
		driver.planeCeiling = WORLDS[ world ].plane?.ceiling ?? null;
		driver.planeTop = WORLDS[ world ].plane?.top ?? null;
		// On a small world, no faster than CAR_ORBIT of the speed that would put a car in orbit round it
		// in the game's gravity (√(g r)): Bennu's 54 km/h, Deimos's 270, Phobos's 360. The big ones'
		// orbits are far past any car's.
		const orbit = Math.sqrt( 9.81 * driver.gravity * WORLDS[ world ].radius );
		driver.most = other && orbit < CAR_ORBIT_UNDER ? orbit * CAR_ORBIT : null;
		// How steep it drives up before the ground's a wall (60°, or a world's `steepest`).
		driver.wallNormal = Math.cos( ( WORLDS[ world ].steepest ?? 60 ) * MathUtils.DEG2RAD );
		// Off Earth, ground growing finer up over the car is stood on (drive.js's skinUp).
		driver.skinUp = other ? 6 : 0;
		// Its effects told too, as the others' cars' share them: a world with no air (the Moon, Vesta,
		// Ceres: no glow round them in body.js's LOOKS) has none for a boom's vapour, smoke or billowing
		// dust (regolith thrown up instead), and the bursts' embers and the crash's sparks fall in its
		// gravity. (Mars's thin air still carries its dust.)
		driver.effects.air = ! other || !! LOOKS[ world ].air;
		driver.effects.gravity = driver.gravity;
		driver.water = other ? null : water;
		water.none = other;
		pads.rules = other ? MOON_RULES : EARTH_RULES;
		driver.dust = other ? LOOKS[ world ].dust : null;
		// Others' cars here throw up the same dust (ghosts.js reads it as each one's effects are made).
		driver.effects.dust = driver.dust;
		// Put down somewhere new: no boulder already built near here left on the spot (boulders.js).
		if ( placed ) boulders?.refresh();
		driver.start( state.entry, specOf( state.vehicle ) );
		// Put down here: Discoveries within a kilometre count only once it's been that far from them.
		// Only on a real placement: not a resume from a pause or a change of ride (the car hasn't
		// moved, so a find it was driving towards still counts), and not R's respawn, which moves the
		// car a few metres (a car parked by one still collects it).
		const here = placed ? carOnWorld() : null;
		if ( here ) finds.placed( here );

	}

	// drive.js stopped driving (Esc or V, or the pause button): that's a pause here.
	function stopped() {

		// What was driven goes to the Worker as the drive pauses (or ends: toGlobe).
		progress.report();
		if ( state.leaving ) return;
		// G: out of the ride and walking (getOut), not a pause.
		if ( state.gettingOut ) {

			state.gettingOut = false;
			startWalking();
			return;

		}

		// A pause ends a challenge's run (challenges.js: none of it counts, and nothing can be had by it).
		challenges?.paused();
		setMode( 'paused' );
		// (Looking round at the sights, earth-tour.js's own view: no menu.)
		if ( state.sighting ) return;
		screens.pause( true );
		// The rides scroll sideways there: the one being driven in view.
		$( 'pause' ).querySelector( '.vehicle.picked' )?.scrollIntoView( { block: 'nearest', inline: 'nearest' } );

	}

	function pauseDrive() {

		if ( state.mode === 'walking' ) pauseWalk();
		else if ( driver.active ) driver.stop();

	}

	// --- on foot (on-foot.js) ---

	// G or GET OUT while driving: out on foot, the ride parked. Not flying, in the air, going fast,
	// in a challenge's run, or taking off for a rocket's flight.
	// Once, on the first drive since walking came in: how to get out (players missed the button).
	function walkHint() {

		if ( ! WALK_HINT ) return;
		try {

			if ( localStorage.getItem( 'world-drive.walk-hint' ) ) return;
			localStorage.setItem( 'world-drive.walk-hint', '1' );

		} catch { return; }
		setTimeout( () => state.mode === 'driving' && screens.toast( document.body.classList.contains( 'touch' ) ? 'New: tap Get out (top left) to walk, with a jetpack and parkour' : 'New: press G (or Get out, top left) to walk, with a jetpack and parkour', 6000 ), 2500 );

	}

	function getOut() {

		if ( state.mode !== 'driving' || ! driver.active || liftoff || ! state.entry ) return;
		// In the ball arena on Ceres, G's the way out of it (as its Exit arena button is).
		if ( ballRoll?.inArena() ) return ballRoll.leave();
		if ( challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ) ) return screens.toast( 'No getting out during a challenge run', 2500 );
		if ( driver.aircraft?.on || driver.flying || ! driver.grounded ) return screens.toast( 'Land first to get out', 2500 );
		if ( rideMode.riding ) return screens.toast( 'Finish your ride first to get off and walk', 2500 );
		if ( Math.abs( driver.speed ) > 4 ) return screens.toast( 'Slow down to get out', 2000 );
		walker.pose = null;
		state.gettingOut = true;
		driver.stop();
		state.gettingOut = false;

	}

	function startWalking() {

		if ( ! state.entry || ! walker.pose ) return stopped();
		setMode( 'walking' );
		onFoot.start( { ride: state.entry, at: walker.pose.at, facing: walker.pose.heading, dressed: dressOf( state.entry ) } );
		stats.add( 'on_foot', 'out' );
		screens.hideKeys?.();

	}

	function pauseWalk() {

		if ( state.mode !== 'walking' ) return;
		progress.report();
		state.walkPaused = true;
		onFoot.pause( true );
		setMode( 'paused' );
		if ( state.sighting ) return;
		screens.pause( true );
		$( 'pause' ).querySelector( '.resume' ).textContent = 'Keep walking';

	}

	function resume() {

		if ( state.mode !== 'paused' || ! state.entry ) return;
		$( 'pause' ).querySelector( '.resume' ).textContent = 'Keep driving';
		if ( state.walkPaused ) {

			screens.pause( false );
			setMode( 'walking' );
			onFoot.pause( false );
			return;

		}

		// (Driving on: a challenge's run the pause stopped is over for good.)
		challenges?.resumed();
		screens.pause( false );
		drive();

	}

	async function swapVehicle( vehicle ) {

		const old = state.entry;
		if ( ! old || state.mode !== 'paused' ) return;
		// Off the bike: the ride's over (its summary shows).
		if ( vehicle.id !== 'road-bike' && rideMode.riding ) rideMode.finish();
		// (Another ride: a challenge's run is left.)
		challenges?.left();
		const { east, north, heading } = old.state;
		try {

			const entry = await loadVehicle( models, vehicle, { east, north, heading } );
			if ( state.entry !== old ) return models.remove( entry );
			models.remove( old );
			state.entry = entry;
			state.vehicle = vehicle;
			panel.setDriven( vehicle );
			live?.setRide( vehicle.id, lookOf( vehicle ) );
			// (Picked on foot: in it, driving.)
			state.walkPaused = false;
			resume();

		} catch ( err ) {

			screens.toast( `The ${ vehicle.name.toLowerCase() } didn't load: ${ err.message }` );
			if ( vehicle === COLONY_TRUCK && state.mode === 'paused' ) resume();

		}

	}

	function removeVehicle() {

		if ( state.entry ) models.remove( state.entry );
		state.entry = null;

	}

	// --- back to the globe ---

	// (`moving`: on the way to another place on it, at once.)
	function toGlobe( { fromHere = false, moving = false } = {} ) {

		if ( state.mode === 'globe' && ! fromHere ) return;
		const was = carSpot();
		const leavingEarth = state.mode === 'driving' || state.mode === 'paused';
		// A drop-in left before it was driving (noGround has ended its own, so isn't one).
		if ( state.mode === 'dropping' && state.drop ) stats.add( 'problem', 'drop_abandoned' );
		// What was driven goes to the Worker (or, before a nickname, is kept here).
		progress.report();
		challenges?.left();
		// Back to the globe ends a ride (its summary shows over the globe).
		if ( rideMode.riding ) rideMode.finish();
		if ( state.drop ) state.drop.cancelled = true;
		state.drop = null;
		for ( const other of Object.values( bodies ) ) other.rush = false;
		panel.setDriven( null );
		state.leaving = true;
		if ( driver.active ) driver.stop();
		state.leaving = false;
		removeVehicle();
		pads.clear();
		sea.clear();
		screens.pause( false );
		screens.hideLoading();
		screens.hideKeys();
		globe.cancelFlight();
		setMode( 'globe' );
		live?.setAway();
		if ( was ) online?.left( was );
		// (Over where the scene's frame last followed the car to, on a small world: the car may have
		// driven a long way from where it dropped in.)
		const { lat, lon } = ( recentring() && origin ) || state.place || globe.pose();
		globe.flyTo( globe.orbit( lat, lon ) );
		if ( leavingEarth && ! moving ) passNudgeLeaving();

	}

	// --- driving with others ---

	// Where the car is ({ lat, lon }, on the world it's on), or null without one.
	function carSpot() {

		if ( ! state.entry || ! liveHere() ) return null;
		const { group, shape } = frameOf( world );
		group.updateWorldMatrix( true, false );
		state.entry.pivot.getWorldPosition( _p ).applyMatrix4( _inverse.copy( group.matrixWorld ).invert() );
		const spot = shape.getPositionToCartographic( _p, {} );
		return { lat: spot.lat * MathUtils.RAD2DEG, lon: spot.lon * MathUtils.RAD2DEG };

	}

	// A world's frame: its group, whose matrixWorld takes positions in it (Earth-centred, or the
	// other world's own, body-fixed) into the scene, and its shape (the Earth's for anything else).
	function frameOf( which ) {

		return which !== EARTH && bodies[ which ] ? { group: bodies[ which ].group, shape: bodies[ which ].ellipsoid } : { group: earth, shape: ellipsoid };

	}

	// A landed jump's points, for the others to see over your car.
	function landed( run ) {

		if ( state.entry !== runEntry ) {

			runEntry = state.entry;
			runScore = 0;

		}

		const gained = run.score - runScore;
		runScore = run.score;
		if ( gained >= 1 && liveHere() ) live?.trick( gained );

	}

	// Whether others in the room are driving on this page's world (not on the globe, and not a party
	// friend on another world): what levels count as together, and the play stats as with others.
	// (Nobody is while this world's rooms are closed today and a party's room is another world's.)
	function withOthers() {

		return !! live && liveHere() && live.world === world && [ ...live.players.values() ].some( p => ! p.away && p.world === world && live.alike( p ) );

	}

	// What levels count each frame of driving (progress.js's drive).
	function driven() {

		const d = driver;
		// As a plane, nothing counts: not its distance, nor its air, nor the areas it flies over.
		if ( d.aircraft?.on ) return { speed: 0, air: false, boost: null, together: withOthers(), where: nowhere, vehicle: state.vehicle?.id ?? null };
		return {
			speed: velocityOf( d, _velocity ).length(),
			air: ! d.grounded && ! d.flying,
			boost: d.boost,
			// (With others driving on this world, the Moon's too; another world's ground is none of the
			// Earth's areas or spots.)
			together: withOthers(),
			where: offEarth() ? nowhere : carWhere,
			vehicle: state.vehicle?.id ?? null,
		};

	}

	function nowhere() {

		return {};

	}

	// Where the car is: { lat, lon } (degrees).
	function carWhere() {

		if ( ! state.entry ) return {};
		earth.updateWorldMatrix( true, false );
		state.entry.pivot.getWorldPosition( _p ).applyMatrix4( _inverse.copy( earth.matrixWorld ).invert() );
		const at = {};
		ellipsoid.getPositionToCartographic( _p, at );
		return { lat: at.lat * MathUtils.RAD2DEG, lon: at.lon * MathUtils.RAD2DEG };

	}

	// The car, for live.js to send: where it is, how fast it's going and what it's doing.
	function car() {

		if ( ! inScene() || ! state.entry || ! liveHere() ) return null;
		// (On foot, the ride's sent as parked.)
		if ( state.mode !== 'driving' ) return { pivot: state.entry.pivot, velocity: _velocity.set( 0, 0, 0 ), flags: flagsOf( driver, true ) };
		return { pivot: state.entry.pivot, velocity: velocityOf( driver, _velocity ), flags: flagsOf( driver, false ) };

	}

	// To another driver (the list's "Go to", the party's "Join"): next to them, facing their way. In
	// this scene if they're near, straight there; anywhere else, a drop-in, in your own ride. Out on
	// the water's surface where Google draws the bed, on that surface with them (see ALONGSIDE).
	async function goTo( pid ) {

		const other = live.players.get( pid );
		if ( ! other || other.away ) return;
		// (In City Drive, whose page is another: there, with the party.)
		if ( other.place?.city ) {

			const { lat, lon } = other.s ? toGeodetic( ...other.s ) : other.place;
			toCity( { lat, lon, name: other.place.name }, other.name );
			return;

		}

		await goBeside( other );

	}

	// To a friend (friend-list.js), who needn't be in this page's room: into their party, if that's where
	// they are; else to where they're driving, whichever game or world that's in.
	async function goToFriend( friend ) {

		const inRoom = named( friend.name );
		const here = inRoom( [ ...live.players.values() ] );
		if ( here && ! here.away ) return goTo( here.pid );
		const room = parseRoom( friend.room );
		if ( room?.kind === 'party' ) {

			const was = live.party;
			live.joinParty( room.code );
			const p = await waitFor( live, inRoom );
			if ( p && ! p.away ) return goTo( p.pid );
			screens.toast( p ? `You're in ${ friend.name }'s party. They're on the globe just now.` : `${ friend.name } has just stopped driving.`, 7000 );
			if ( ! p ) if ( was ) live.joinParty( was ); else live.leaveParty();
			return;

		}

		const spot = spotOfFriend( friend );
		if ( ! spot ) return;
		// (Theirs is an area's room: in a party, this page wouldn't be in it.)
		live.leaveParty();
		if ( spot.city ) return toCity( { lat: spot.lat, lon: spot.lon, name: spot.name }, friend.name );
		await goBeside( { world: spot.world, s: friend.at?.s ?? null, place: { name: spot.name, lat: spot.lat, lon: spot.lon, height: spot.height } } );

	}

	// goTo's, beside `other` (live.js's: { s } their car's last state, or { place } where they
	// dropped in). With your own water's surface laid, a drop-in beside them over that water has it
	// as this scene would, laid (`laid`: see CLOSE): a big lake's wherever you are, the sea's only
	// where it reaches them as it's laid now. And beside them riding on a surface of their own, the
	// drop-in lays it for you too (`riding`: see AT_SURFACE).
	async function goBeside( other ) {

		const spot = besideOf( other );
		if ( ! spot ) return;
		const theirs = isWorld( other.world ) ? other.world : EARTH;
		const laid = theirs === world && sea.active && ( sea.lake !== null || sea.reaches( - spot.local.x, spot.local.z ) ) ? { lake: sea.lake } : null;
		const beside = {
			name: other.place?.name || 'Dropped pin', lat: spot.lat, lon: spot.lon, height: spot.height, heading: spot.heading, beside: true, laid, riding: spot.riding,
			...( theirs !== EARTH ? { world: theirs } : {} ),
		};
		// On another world: there (the globe turned to it, loading it the first time, or from a page
		// with no Earth this visit the way boot.js has to it), and a drop-in beside them.
		if ( theirs !== world ) {

			if ( state.mode !== 'globe' ) toGlobe();
			dropIn( beside );
			return;

		}

		const here = () => inScene() && !! state.entry;
		// On another world, near enough: straight there, on its ground under them (no water there). On
		// a small world whose frame follows the car (WORLDS' recentre), only within that of the scene's
		// middle, where its ground is sharp already; farther, a drop-in, which settles the ground.
		if ( offEarth() && here() && spot.local.length() < Math.min( GO_NEAR, WORLDS[ world ].recentre ?? Infinity ) ) {

			const y = ground.heightAt( spot.local.x, spot.local.z, spot.local.y + 3, 6 );
			if ( y !== null ) {

				challenges?.left();
				if ( placeCar( { east: - spot.local.x, north: spot.local.z, heading: spot.heading, up: y } ) ) return;

			}

		}

		if ( world === EARTH && here() && spot.local.length() < GO_NEAR ) {

			// (Whether they're out on the water, or over it however high, needs the sea's height and
			// the map, where the ground under them, under any of the sea laid here, is low enough to be
			// its bed: bedAt asks for them.)
			underSea( () => bedAt( - spot.local.x, spot.local.z, spot.local.y + 4 ) );
			if ( seaWatch.asked ) await seaWatch.asked;
			if ( here() && moveCar( spot ) ) return;

		}

		if ( state.mode !== 'globe' ) toGlobe();
		dropIn( beside );

	}

	// GO_BESIDE m to the right of another driver's car, from the last word of it (or where they
	// dropped in), level with it: { lat, lon, height, heading, local: in this scene }, and { riding }
	// where their car is from there ([ east, north ] m) while its wheels are on something (FLAGS'
	// grounded; where they dropped in, they started on it), else null.
	function besideOf( other ) {

		// (In their world's frame: the Earth's, or their other world's own. `local` is only of use on
		// that world.)
		const theirs = isWorld( other.world ) ? other.world : EARTH;
		const { group, shape: ellipsoid } = frameOf( theirs );
		group.updateWorldMatrix( true, false );
		if ( ! other.s ) {

			const { lat, lon, height } = other.place ?? {};
			if ( ! Number.isFinite( lat ) ) return null;
			ellipsoid.getCartographicToPosition( lat * MathUtils.DEG2RAD, lon * MathUtils.DEG2RAD, height, _p );
			return { lat, lon, height, heading: 0, local: _p.clone().applyMatrix4( group.matrixWorld ), riding: [ 0, 0 ] };

		}

		const [ x, y, z, qx, qy, qz, qw ] = other.s;
		const flags = other.s[ 10 ];
		_q.set( qx, qy, qz, qw );
		_p.set( x, y, z );
		const carto = {};
		ellipsoid.getPositionToCartographic( _p, carto );
		// Their heading, from the way they face along the ground there (east and north).
		const [ sinLat, cosLat, sinLon, cosLon ] = [ Math.sin( carto.lat ), Math.cos( carto.lat ), Math.sin( carto.lon ), Math.cos( carto.lon ) ];
		_ahead.set( 0, 0, - 1 ).applyQuaternion( _q );
		const east = - sinLon * _ahead.x + cosLon * _ahead.y;
		// (North along the ground: on a small world far from round, along its level there (level.js),
		// which a car on it is level with; the step beside them stays along the sphere's.)
		const level = levelled( theirs ) ? levelFrame( theirs, carto.lat * MathUtils.RAD2DEG, carto.lon * MathUtils.RAD2DEG ).north : null;
		const north = level ? level[ 0 ] * _ahead.x + level[ 1 ] * _ahead.y + level[ 2 ] * _ahead.z
			: - sinLat * cosLon * _ahead.x - sinLat * sinLon * _ahead.y + cosLat * _ahead.z;
		const turn = Math.atan2( east, north );
		const heading = MathUtils.euclideanModulo( turn * MathUtils.RAD2DEG, 360 );
		// To the right of that heading along the ground (east and north there), at their height: not
		// along their car's own side, which in a barrel roll points down (at the bed, under the water
		// they're over) or up.
		const [ right, ahead ] = [ Math.cos( turn ) * GO_BESIDE, - Math.sin( turn ) * GO_BESIDE ];
		_p.x += - sinLon * right - sinLat * cosLon * ahead;
		_p.y += cosLon * right - sinLat * sinLon * ahead;
		_p.z += cosLat * ahead;
		ellipsoid.getPositionToCartographic( _p, carto );
		const lat = carto.lat * MathUtils.RAD2DEG;
		const lon = carto.lon * MathUtils.RAD2DEG;
		// (Their car is as far back the other way: right and ahead are that step east and north.)
		return { lat, lon, height: carto.height, heading, local: _p.clone().applyMatrix4( group.matrixWorld ), riding: flags & FLAGS.grounded ? [ - right, - ahead ] : null };

	}

	// Your car to `spot` (besideOf's) in this scene, on the ground there (or the water: every ride
	// drives on it), driving on. Only ground within 3 m of their car's height, as R takes (not a
	// roof, a tree or a deck over them); false otherwise, or where there's no ground loaded there to
	// put it on, and it's a drop-in instead (which finds the street). Out on the water's surface where
	// Google draws the bed, or in the air over it, or riding on a surface of their own (`riding`:
	// besideOf's), with none of it laid here, it's laid there first (see ALONGSIDE and AT_SURFACE);
	// where it isn't (built up round them, or in a channel too narrow: see CLOSE), it's the ground
	// within 3 m of them as anywhere, so beside a rider over a bed less than about 3 m under them
	// you're put on that bed, under their water, and over a deeper one it's a drop-in, which starts
	// on the bed as a pin there would (less than BED under the water);
	// and with them higher over the water's surface laid here than that (a hop, a trick, flying), it's
	// on that surface under them, where nothing's between (not a bridge's deck), they're over that
	// water on the map (see waterBy: a big lake's shore's square too) and the ground under them isn't
	// built up (see CLOSE): not a city's streets under the water within the reach of a surface laid
	// before, which it would be over too.
	function moveCar( { local, heading, riding = null } ) {

		// (A look round a spot where the car was is no longer of any use.)
		seaWatch.spot = null;
		const out = sea.shown ? null : besideWater( - local.x, local.z, local.y, riding );
		if ( out ) sea.start( out );
		let y = ground.heightAt( local.x, local.z, local.y + 3, 6 );
		if ( y === null && sea.shown ) {

			const hit = ground.cast( _p.set( local.x, local.y + 3, local.z ), _side.set( 0, - 1, 0 ), SEA_DEPTH );
			const { lat, lon } = localToLatLon( enuToLocal( - local.x, local.z, 0 ), state.place );
			if ( hit?.object === sea.mesh && ( out || waterBy( lat, lon )?.lake === sea.lake && ! builtUp( - local.x, local.z, hit.point.y ) ) ) y = hit.point.y;

		}

		if ( y === null ) return false;
		// (Put somewhere else: a challenge's run is left.)
		challenges?.left();
		return placeCar( { east: - local.x, north: local.z, heading, up: y } );

	}

	// Your car put at `east`, `north` (m in this scene), `up` its height there, facing `heading`, at a
	// standstill, and driving on: Go to beside someone (moveCar), and a challenge's Retry back at its
	// start (challenges.js).
	function placeCar( { east, north, heading, up } ) {

		const { entry } = state;
		if ( ! entry ) return false;
		state.leaving = true;
		if ( driver.active ) driver.stop();
		state.leaving = false;
		Object.assign( entry.state, { east, north, heading, up } );
		entry.parked = null;
		// At that height: not snapped as a placed model is, from high above onto the first thing in
		// the way, which under a roof is the roof. (While it's driven, nothing snaps it.)
		const { snap } = entry.state;
		entry.state.snap = false;
		models.apply( entry );
		entry.state.snap = snap;
		screens.pause( false );
		drive( { placed: true } );
		return true;

	}

	// --- input ---

	$( 'drive-ui' ).querySelector( '.to-globe' ).addEventListener( 'click', () => toGlobe() );
	$( 'drive-ui' ).querySelector( '.pause-open' ).addEventListener( 'click', pauseDrive );
	$( 'drive-ui' ).querySelector( '.get-out' ).addEventListener( 'click', getOut );
	$( 'drive-ui' ).querySelector( '.keys-toggle' ).addEventListener( 'click', () => screens.toggleKeys() );
	// How scoring works: from the keys card (pausing first, so the car isn't left driving under it)
	// and from the pause menu.
	setUpScoring( $( 'scoring' ), [ $( 'drive-ui' ).querySelector( '.scoring-open' ), $( 'pause' ).querySelector( '.scoring-open' ) ], { onOpen: () => {

		screens.hideKeys();
		pauseDrive();

	} } );
	$( 'pause' ).querySelector( '.resume' ).addEventListener( 'click', resume );
	$( 'pause' ).querySelector( '.to-globe' ).addEventListener( 'click', () => toGlobe() );
	$( 'loading' ).querySelector( '.cancel' ).addEventListener( 'click', () => toGlobe() );

	window.addEventListener( 'keydown', e => {

		// The leaderboard (or the challenges, or the orrery, or that coming up) over everything: its
		// own keys (Esc closes it; the orrery's M too).
		if ( rocket || rocketPicker || liftoff || board.isOpen || challenges?.isOpen || orreryOpening || orrery?.isOpen || isTyping( e ) || e.ctrlKey || e.metaKey || e.altKey ) return;
		// The colony's overhead view: its own keys first (held ones repeat there).
		if ( colonyView?.isOpen && ! colonyPanel?.isOpen && colonyView.key( e ) ) {

			e.preventDefault();
			return;

		}

		if ( e.repeat ) return;
		// J: the rocket's picker, while driving (rocketReady).
		if ( e.code === 'KeyJ' && rocketReady() ) {

			e.preventDefault();
			openRocket();
			return;

		}

		// M: out a level, from driving to the globe, and from the globe to the orrery.
		if ( e.code === 'KeyM' && state.mode !== 'globe' ) toGlobe();
		else if ( e.code === 'KeyM' && ! garage.isOpen ) openOrrery();
		else if ( e.code === 'KeyH' && state.mode === 'driving' && friends ) friends.honk();
		else if ( e.code === 'KeyG' && state.mode === 'driving' ) getOut();
		else if ( state.mode === 'driving' && baseCollect?.key( e ) ) e.preventDefault();
		else if ( state.mode === 'driving' && colonyHud?.key( e ) ) e.preventDefault();
		else if ( state.mode === 'paused' && ( e.code === 'Escape' || e.code === 'Enter' ) ) {

			e.preventDefault();
			resume();

		} else if ( state.mode === 'dropping' && e.code === 'Escape' ) toGlobe();
		else if ( state.mode === 'globe' && e.code === 'Escape' && ! panel.closeResults() ) pinAt( null );
		else if ( state.mode === 'globe' && e.code === 'Slash' ) {

			e.preventDefault();
			panel.focusSearch();

		} else if ( state.mode === 'globe' && e.code === 'Enter' && panel.pinned && e.target === document.body ) dropIn( panel.pinned );

	} );

	// The wheel moves the chase camera while driving (GlobeControls has it on the globe).
	canvas.addEventListener( 'wheel', e => {

		if ( ! driver.active ) return;
		e.preventDefault();
		driver.zoomChase( MathUtils.clamp( e.deltaY / 100, - 3, 3 ) );

	}, { passive: false } );

	// A drag over the view (a swipe on a phone) looks round without steering (look.js).
	createLook( { canvas, driver, driving: () => state.mode === 'driving' && driver.active && ! liftoff } );

	// Touch screens get the HUD's driving buttons (drive-hud.js), and no keys card.
	const coarse = window.matchMedia( '(pointer: coarse)' );
	const showTouch = on => document.body.classList.toggle( 'touch', on );
	showTouch( coarse.matches );
	window.addEventListener( 'touchstart', () => showTouch( true ), { once: true, passive: true } );

	// The HUD buttons' vector icons in place of their emoji, on the page now and added later (hud-icons.js).
	watchHudIcons();

	window.addEventListener( 'resize', () => {

		camera.aspect = window.innerWidth / window.innerHeight;
		camera.updateProjectionMatrix();
		renderer.setSize( window.innerWidth, window.innerHeight );
		tileResolution();
		aside.wait = 0;
		aside.jump = 1.5;

	} );

	// --- Google's tiles going wrong ---

	let tileErrors = 0;
	function tileError( { tile, error } ) {

		const message = error?.message ?? 'unknown error';
		const refused = /error code 40[013]\b/.test( message );
		if ( ! tile ) {

			screens.notice( 'error', { message: `Google's 3D map didn't load (${ message }). Reload the page to try again.`, onRetry: () => window.location.assign( earthUrl( null, location.href ) ) } );
			stats.once( 'problem', 'map_failed' );
			return;

		}

		// After a few hours the visit's Google session runs out; a new one is a new visit. (Each tile
		// refused says so: counted once.)
		if ( refused ) {

			screens.toast( 'This drive\'s map session has ended. Reload the page for a fresh one.', 15000 );
			stats.once( 'problem', 'map_session_ended' );
			return;

		}

		if ( ++ tileErrors >= 3 && tiles.visibleTiles.size === 0 ) screens.toast( `Google's 3D tiles are having trouble loading (${ message }).`, 8000 );

	}

	// --- every frame ---

	const timer = new Timer();
	timer.connect( document );
	// The field of view as eased toward the globe's or driving's (the camera's has a jolt on top).
	const view = { fov: camera.fov };
	// The globe in the middle of what the panel leaves, where it's down the left of a phone on its side
	// or a tablet: how far right (px) the view is shifted now and how far the panel wants it,
	// measured twice a second. Eased away as a drop-in starts; at once for `jump` seconds
	// after the page opens or the phone is turned.
	const aside = { now: 0, panel: 0, wait: 0, jump: 1.5 };
	function setAside( dt ) {

		if ( state.mode === 'globe' && ( aside.wait -= dt ) <= 0 ) {

			const box = $( 'globe-ui' ).querySelector( '.panel' ).getBoundingClientRect();
			const beside = window.innerWidth <= 1180 && box.top < window.innerHeight * 0.3;
			aside.wait = 0.5;
			aside.panel = beside ? Math.min( box.right / 2, window.innerWidth * 0.3 ) : 0;

		}

		const to = state.mode === 'globe' ? aside.panel : 0;
		aside.now = aside.jump > 0 ? to : aside.now + ( to - aside.now ) * Math.min( 1, dt * 4 );
		aside.jump -= dt;
		if ( Math.abs( to - aside.now ) < 0.5 ) aside.now = to;
		const { innerWidth: w, innerHeight: h } = window;
		const { view: shifted } = camera;
		if ( ! aside.now ) return shifted?.enabled && camera.clearViewOffset();
		if ( ! shifted?.enabled || shifted.offsetX !== - aside.now || shifted.fullWidth !== w || shifted.fullHeight !== h ) camera.setViewOffset( w, h, - aside.now, 0, w, h );

	}

	let slow = 0;
	const carto = {};
	const sky = new Color();
	drivingAt = () => {

		if ( ! [ 'driving', 'paused', 'walking' ].includes( state.mode ) || ! Number.isFinite( carto.lat ) ) return null;
		const { name, region } = state.place ?? {};
		return { lat: carto.lat * MathUtils.RAD2DEG, lon: carto.lon * MathUtils.RAD2DEG, heading: driver.heading, world, name, region };

	};

	whereNow = () => {

		const here = drivingAt();
		return here ?? { waiting: state.mode === 'globe' ? 'globe' : world === EARTH ? 'earth' : 'world' };

	};

	renderer.setAnimationLoop( time => {

		timer.update( time );
		const frameDt = timer.getDelta();
		const dt = Math.min( frameDt, 0.1 );
		// A car taking off for a rocket's flight (startLiftoff): its climb, and the camera after it.
		if ( liftoff ) stepLiftoff( dt );
		// On a small world, the scene's frame to the car first, if it's driven far enough from its
		// middle (follow).
		follow();
		if ( driver.active ) driver.update( dt );
		if ( onFoot.active ) onFoot.update( dt );
		// The colony's overhead view places the camera (the drive paused under it).
		colonyView?.update( dt );
		engineSound.setVehicle( state.vehicle );
		engineSound.update( dt, driver, { heard: state.mode === 'driving' && ! liftoff, air: driver.effects.air === false ? 0 : 1 } );
		// A challenge's run: its clock (the same steps the car was driven by), its gates and its HUD; and
		// the challenges' word to a visit driving a while.
		challenges?.frame( dt );
		finishArch?.frame( dt, driver );
		challengeNudge( dt );
		passNudge( dt );
		watchStill( dt );
		const run = challenges?.run;
		// (A planet course's run too: arenas.js.)
		const running = ( !! run && ( run.phase === 'countdown' || run.phase === 'racing' ) ) || !! arenas?.running;
		music.setActivity( running ? 'challenge' : null );
		// The level track's upgrades and the planet buff worn on every ride, but none in a challenge's
		// run: its boards are a test of driving, the same car for everyone (levels.js's UPGRADES,
		// planet-buffs.js).
		driver.setTuning( running ? NO_TUNING : rideTuning( progress.level, dt ) );
		// Realistic driving, but never in a challenge's run (the boards are the same car for everyone).
		if ( driver.realistic !== ( realistic && ! running ) ) {

			driver.realistic = realistic && ! running;

		}
		// Hills slowing it going up and speeding it going down (drive.js's SLOPE), likewise never in a
		// challenge's run: its boards were set on the level, before hills pulled.
		driver.slopes = ! running;
		// Real physics, likewise never in a challenge's run; said while it loads, and if it can't.
		if ( driver.physicsWanted !== ( physics && ! running ) ) {

			const was = driver.physicsState;
			driver.setPhysics( physics && ! running ).then( on => {

				if ( on && was !== 'ready' ) hud.flash?.( 'Real physics on' );
				else if ( physics && driver.physicsState === 'failed' ) hud.flash?.( 'Real physics could not load' );

			} );

		}
		// The HUD's Space button: a handbrake with either.
		if ( handbrakeShown !== driver.handbrake ) {

			handbrakeShown = driver.handbrake;
			hud.setRealistic?.( handbrakeShown );

		}
		// The underglow lies on the ground under the car (not leaning with its body), dimming as the
		// ground falls away (a jump, flying) and coming back on it.
		if ( state.entry ) {

			const flags = flagsOf( driver, state.mode !== 'driving' );
			if ( driver.entry === state.entry ) groundGlow( state.entry.pivot, driver, flags, dt );
			else liftGlow( state.entry.pivot, flags, dt );

		}
		screenFx.update( dt, inScene() );
		// The open sea's surface stays round the vehicle; and driven out from a coast onto Google's
		// bed of the sea, it's laid there.
		if ( driver.active ) sea.follow( driver.east, driver.north, driver.y );
		watchSea( dt );
		watchSurf( dt );
		if ( state.mode === 'driving' && driver.active ) {

			progress.drive( dt, driven() );
			// Play time by ride and world, with others or not, and the funnel's minutes driven.
			stats.drove( state.vehicle.id, world, dt, withOthers() );

		}

		// Discoveries: collected as the car reaches one (tested along this frame's step), their beacons
		// and the pointer kept up; on the globe, their pins placed. In the air (a plane, a jump, falling,
		// a parachute) the reach is wider and has a ceiling; in a challenge's run the card is small.
		const onWorld = state.mode === 'driving' && driver.active ? carOnWorld() : null;
		finds.update( dt, onWorld && { ...onWorld, flying: !! driver.flying || ! driver.grounded, compact: document.body.classList.contains( 'ch-running' ) } );
		hardware?.update( dt, onWorld );
		homeGarage?.update( dt, onWorld, driver.speed ?? 0 );
		moonBase?.update( dt, onWorld, driver.speed ?? 0 );
		arenas?.update( dt, onWorld, { paused: state.mode === 'paused' } );
		ballRoll?.update( dt, onWorld, { paused: state.mode === 'paused' } );
		// The world's gravity (ballRoll.gravity() is null: in the ball arena its own rules drive the car).
		if ( offEarth() && state.mode === 'driving' ) {

			const g = ballRoll?.gravity() ?? WORLDS[ world ].gravity ?? 1;
			if ( driver.gravity !== g ) {

				driver.gravity = g;
				driver.effects.gravity = g;

			}

		}
		baseCollect?.update();
		basePin?.update();
		colonyPin?.update();
		marsColony?.update( dt, onWorld, driver.speed ?? 0, colonyView?.focus() );
		colonyHud?.update();
		claimDone();
		// Just down at the colony by its drop-in: up into the overhead view (once settled).
		if ( colonyViewNext && onWorld && world === COLONY.world && driver.grounded && Math.abs( driver.speed ) < 1 ) {

			colonyViewNext = false;
			if ( metresFromHQ( onWorld ) < 400 ) {

				openColonyView();
				// (A touch screen has no right button or wheel: colony-view.js's help line says pinch and twist.)
				screens.toast( document.body.classList.contains( 'touch' )
					? '🔴 Your colony from above: drag to move, pinch to zoom, twist two fingers to turn. 🚗 Drive to take the truck out.'
					: '🔴 Your colony from above: drag to move, right-drag to turn, wheel to zoom. 🚗 Drive to take the truck out.', 6000 );

			}

		}
		// The colony's state from the Worker: on Mars within 3 km of it, once a minute.
		if ( onWorld && world === COLONY.world && metresFromHQ( onWorld ) < 3000 && performance.now() - colonyAsked > 60000 ) {

			colonyAsked = performance.now();
			refreshColony( board.player ).catch( () => {} );

		}
		// The base's state from the Worker: on the Moon, once a minute.
		if ( onWorld && world === HOME.world && performance.now() - baseAsked > 60000 ) {

			baseAsked = performance.now();
			refreshBase( board.player );

		}
		boulders?.update( dt, onWorld );
		// Mars's weather: round the car while driving or paused there.
		{

			const car = ( state.mode === 'driving' || state.mode === 'paused' ) && driver.active ? carOnWorld() : null;
			const driving = state.mode === 'driving' && driver.active;
			marsWeather.update( dt, { car, driving, camera } );
			// Meteorite strikes on the Moon round the car.
			moonStrikes.update( dt, { car, driving } );
			particles.update( dt );

		}

		live?.update( car() );
		pads.update( dt );
		{

			const pivot = ( state.mode === 'driving' || state.mode === 'paused' ) && driver.active && ! offEarth() ? state.entry?.pivot : null;
			traffic.update( dt, { player: pivot ? { position: pivot.getWorldPosition( _trafficAt ), speed: state.mode === 'driving' ? Math.abs( driver.speed ) : 0, heading: driver.heading } : null } );

		}
		if ( ! offEarth() && state.mode === 'driving' ) loadEarthTour();
		earthTour?.update( dt );
		globe.update( dt );

		// How high the camera is (over the world it's on) decides the sky, the field of view and, while
		// driving, clipping. The other worlds' stars are turned with them; the Moon has no sky over
		// them, and Mars its own, fading out on the way up (bodySky). Over the place dropped in at; on a
		// small world, whose ground goes tens of kilometres up and down from one place to the next, over
		// the ground under the camera (else, driven 20 km up a Vesta scarp, the near plane would be 20 m
		// out, cutting the car off).
		camera.updateMatrixWorld();
		_p.copy( camera.position ).applyMatrix4( _inverse.copy( globe.earth.matrixWorld ).invert() );
		globe.ellipsoid.getPositionToCartographic( _p, carto );
		const under = recentring() ? body().heightAt( carto.lat * MathUtils.RAD2DEG, carto.lon * MathUtils.RAD2DEG ) : null;
		const altitude = carto.height - ( under ?? state.place?.height ?? 0 );
		let daySky = null;
		if ( offEarth() ) {

			scene.background = body().stars;
			// Turned with the world, and NASA's real sky (in its own frame) by the world's pole first.
			const turn = body().skyTurn;
			scene.backgroundRotation.setFromQuaternion( turn ? _skyTurn.multiplyQuaternions( body().group.quaternion, turn ) : body().group.quaternion );
			bodySky( altitude );
			realSky.update( { on: false } );
			daylight.off();
			globe.air.material.uniforms.lit.value = 0;

		} else {

			// The sky's colour by the time of day where the camera is (daylight.js: none at night, the
			// stars showing), fading to space on the way up; the headlights on the road ahead of the car.
			const space = MathUtils.smoothstep( altitude, ...SKY_BELOW );
			const pivot = ( state.mode === 'driving' || state.mode === 'paused' ) && driver.active ? state.entry?.pivot : null;
			const car = pivot ? { position: pivot.getWorldPosition( _carAt ), ahead: enuToLocal( Math.sin( driver.heading * MathUtils.DEG2RAD ), Math.cos( driver.heading * MathUtils.DEG2RAD ), 0, _carAhead ) } : null;
			const picks = [ 'driving', 'paused', 'walking' ].includes( state.mode ) ? skyPick.time : null;
			daySky = daylight.update( { camera, altitude, car, pick: picks && { id: picks, lat: carto.lat * MathUtils.RAD2DEG, lon: carto.lon * MathUtils.RAD2DEG } } );
			// The real sky, near the ground with the day and night on; else (and till its tables are
			// worked out) the time of day's flat colour.
			const near = ( state.mode === 'driving' || state.mode === 'walking' || state.mode === 'paused' ) && daylight.on && space < 1;
			const real = realSky.update( { on: near, sun: daylight.way, fade: 1 - space } );
			scene.background = ! real && daySky && space < 1 ? sky.lerpColors( daySky, SPACE, space ) : null;
			globe.air.material.uniforms.sun.value.copy( daylight.way );
			globe.air.material.uniforms.lit.value = daylight.on ? 1 : 0;

		}

		flightStick.update();
		// Live weather, where the camera is while driving on the Earth, paused too, its switches being
		// in the pause menu (weather.js): none elsewhere.
		const onEarth = ( state.mode === 'driving' && driver.active || state.mode === 'paused' || state.mode === 'walking' ) && ! offEarth() ? { lat: carto.lat * MathUtils.RAD2DEG, lon: carto.lon * MathUtils.RAD2DEG } : null;
		// (A real tropical storm round the car, events.js's, brings its own weather, sea and wind.)
		const stormy = onEarth ? earthEvents.felt.storm : null;
		skyPick.update( !! onEarth );
		weather.update( dt, { car: onEarth, altitude, storm: stormy, pick: skyPick.weather } );
		// Live planes round the camera, and the open sea's waves round the vehicle (its place: the
		// camera's lat and lon, its scene x and z).
		livePlanes.update( dt, { car: onEarth } );
		realShips.update( dt, { car: onEarth } );
		earthEvents.update( dt, { onEarth: ! offEarth(), globe: state.mode === 'globe', car: onEarth } );
		wildfires.update( dt, { car: onEarth && { ...onEarth, height: carto.height } } );
		rocketLaunches.update( dt, { launches: earthEvents.launches, car: onEarth && { ...onEarth, height: carto.height } } );
		// The night sky: on the Earth, on its globe too; how dark it is where the camera is, and in
		// space, dark whatever the sun.
		{

			const earthHere = ! offEarth() && skyWanted && daylight.on;
			const satellitesHere = ! offEarth() && satellitesWanted && daylight.on;
			const space = MathUtils.smoothstep( altitude, ...SKY_BELOW );
			const dark = satellitesHere ? darkness( daylight.sun.day, space ) : 0;
			// The glow's night (screen-fx.js): the Earth's, or night on a world with no air to light its sky.
			screenFx.dark = offEarth() ? 0.6 : daylight.on ? 1 - daylight.sun.day : 0;
			const counting = !! onEarth && state.mode === 'driving';
			satelliteSwarm.update( dt, { on: satellitesHere && state.mode === 'globe' } );
			satellites.update( dt, { on: satellitesHere, dark, counting, globe: state.mode === 'globe', crowd: satelliteSwarm.drawn > 0 } );
			orbiters.update( dt, { world, body: body(), globe: state.mode === 'globe' && offEarth() && skyWanted } );
			aurora.update( dt, { on: earthHere, dark: earthHere ? darkness( daylight.sun.day, 0 ) : 0, space: earthHere ? space : 0, place: { lat: carto.lat * MathUtils.RAD2DEG, lon: carto.lon * MathUtils.RAD2DEG, height: carto.height }, counting } );
			meteors.update( dt, { on: earthHere && state.mode !== 'globe', dark: earthHere ? darkness( daylight.sun.day, 0 ) : 0, space: earthHere ? space : 0, place: { lat: carto.lat * MathUtils.RAD2DEG, lon: carto.lon * MathUtils.RAD2DEG }, counting } );

		}

		seaIce.update( dt, { globe: ! offEarth() && testEarth.visible, car: onEarth && driver.active ? onEarth : null, onSea: sea.shown && ! sea.lake, show: state.mode === 'driving' && ! bare } );
		liveWaves.update( dt, { car: onEarth && driver.active ? { ...onEarth, x: - driver.east, z: driver.north } : null, sky: daySky, storm: stormy, ice: sea.shown && ! sea.lake ? seaIce.cover : 0 } );
		tiltOnWaves( dt );
		tides.update( dt, { place: onEarth, now: dayNow(), show: state.mode === 'driving' && ! bare } );
		tideSea( dt );

		// Our own Earth: on the globe, and from high up; never once Google's tiles are up.
		testEarth.visible = ! offEarth() && ! tilesUp && ( state.mode === 'globe' || altitude > 20000 );
		if ( testEarth.visible && earth.visible ) showPicture( 2 * altitude * Math.tan( view.fov * MathUtils.DEG2RAD / 2 ) / ( window.innerHeight * topRatio ) );
		// (On a phone, its picture's memory goes to the world, or the tiles, up in its place.)
		else if ( phoneScreen && ( offEarth() || tilesUp ) ) letGoPicture();
		const driving = inScene();
		setAside( dt );
		// Driving, the view a little wider the faster it goes (with Camera effects), as speed feels.
		const fast = driving && driver.active && driver.motion ? MathUtils.smoothstep( Math.abs( driver.speed ) * 3.6, ...SPEED_FOV_KMH ) : 0;
		const baseFov = driveFov( camera.aspect );
		driver.lens = driveLens( baseFov );
		const fov = driving ? baseFov + SPEED_FOV * fast + SUPERSONIC_FOV * driver.warp : GLOBE_FOV;
		if ( Math.abs( view.fov - fov ) > 0.01 ) view.fov += ( fov - view.fov ) * Math.min( 1, dt * 3 );
		// A jolt's punch on top, at once rather than eased in.
		const punched = view.fov + ( driving ? driver.punch : 0 );
		if ( Math.abs( camera.fov - punched ) > 1e-3 ) {

			camera.fov = punched;
			camera.updateProjectionMatrix();

		}

		// (And while dropping in on another world, whose heights over its sphere go up to 10 km on the
		// Moon and 21 on Mars: a flight clips by the height over that, which so high leaves the near
		// plane metres out, cutting into the ground in front of the camera as it comes down to it.)
		if ( inScene() || ( state.mode === 'dropping' && offEarth() ) ) globe.clip( altitude );

		camera.updateMatrixWorld();
		// On another world, Google's tiles are left as they are (none load under the hidden Earth),
		// and its ground is made sharp round the camera and the vehicle.
		if ( offEarth() ) {

			body().update( camera, onFoot.active ? _focus.copy( onFoot.position ) : state.entry ? state.entry.pivot.getWorldPosition( _focus ) : null );
			bodyLight( dt );

		} else if ( tiles ) {

			// As a plane going fast, coarser tiles are good enough (they're gone past in a moment):
			// fewer to fetch and draw. Driving, Google's tiles as sharp as ever.
			const flying = driving && !! driver.aircraft?.on;
			const fast = flying ? MathUtils.smoothstep( Math.abs( driver.speed ), 30, 250 ) : 0;
			tiles.errorTarget = usualTileError * ( 1 + fast * ( PLANE_TILE_ERROR - 1 ) );
			// And flying, more of them unpacked at once (PLANE_PARSE_JOBS).
			tiles.parseQueue.maxJobs = flying ? PLANE_PARSE_JOBS : usualParseJobs;
			tiles.update();

		}
		models.update( dt );
		sunShadows( dt );
		ghosts?.update( dt, liveHere() && inScene() );
		online?.update();
		// Not while the Garage is open: its turntable draws instead, and on a phone it covers the
		// screen, so drawing the world behind it as well would only halve the frame rate. While the
		// orrery's open, it draws in the world's place (into this canvas, under its dialog), and only
		// when something there has changed.
		// A rocket's flight draws in the world's place too, every frame.
		const launchable = ! rocket && rocketReady();
		if ( launchButton.hidden === launchable ) launchButton.hidden = ! launchable;
		if ( launchable ) launchButton.classList.toggle( 'ready', rocketHigh() );
		if ( rocket ) rocket.render( dt );
		else if ( orrery?.isOpen ) orrery.render( dt );
		else {

			if ( ! garage.isOpen ) {

				quality.begin();
				sunShadow.draw();
				screenFx.render( scene, camera );
				quality.end();

			}

			globe.capture();

		}

		// (Watched only as you play: not on the globe, nor with the Garage, a rocket or the orrery up.)
		quality.frame( frameDt, inScene() && ! garage.isOpen && ! rocket && ! orrery?.isOpen );
		slow -= dt;
		if ( slow <= 0 ) {

			slow = 0.25;
			updateAttribution();

		}

	} );

	// The vehicle's shadow from the sun (drive-sun-shadow.js), while it's driven: on another world as
	// strong as its sun; on the Earth as the time of day and the clouds over the car let the sun
	// through, and none while the car's in the shade itself. That's looked for on the Earth (a
	// building's, a tree's, a hill's: one ray toward the sun now and then): Google's tiles are
	// photographed with their shadows in them, so a car driven into a building's shade kept the full
	// sun on it and its own shadow on the shaded road. In the shade the sun's light on it is turned
	// down (the sky's is left) and its shadow goes, both eased.
	// (2026-12-15: on foot, the figure and the ride parked by it cast it too, and the shade is looked
	// for where the figure is. A single ray flickered the car dark and light under a tree, a lamp post
	// or the Golden Gate's cables: three now, across the car, and the share of them blocked is how
	// much it's in the shade, eased more slowly.)
	const shade = { lit: 1, in: 0, blocked: 0, ray: new Raycaster(), hits: [] };
	shade.ray.firstHitOnly = true;
	const casters = [];
	function sunShadows( dt ) {

		const walking = state.mode === 'walking' || ( state.mode === 'paused' && state.walkPaused );
		const riding = ( state.mode === 'driving' || state.mode === 'paused' ) && driver.active;
		const pivot = riding || walking ? state.entry?.pivot ?? null : null;
		const figure = walking && onFoot.active ? onFoot.figure : null;
		// What's in the shade: the figure on foot, else the ride.
		const subject = figure ?? pivot;
		casters.length = 0;
		if ( figure ) casters.push( figure );
		if ( pivot ) casters.push( pivot );
		_sunWay.copy( lights.sun.position ).normalize();
		let on = 0;
		if ( subject && offEarth() ) on = 1;
		else if ( subject ) {

			on = ( daylight.on ? daylight.sun.day : 1 ) * weather.direct;
			shade.in -= dt;
			if ( shade.in <= 0 ) {

				shade.in = SHADE_LOOK;
				shade.blocked = 0;
				const world = tiles?.group;
				if ( world?.visible && on > 0.01 ) {

					subject.getWorldPosition( _shadeFrom );
					_shadeUp.copy( _shadeFrom ).sub( _p.setFromMatrixPosition( earth.matrixWorld ) ).normalize();
					_shadeFrom.addScaledVector( _shadeUp, figure ? 1.0 : 1.2 );
					// Across it, square to the sun's way and level: its middle and a step to either side.
					_shadeSide.crossVectors( _sunWay, _shadeUp );
					if ( _shadeSide.lengthSq() < 1e-6 ) _shadeSide.set( 1, 0, 0 );
					_shadeSide.normalize().multiplyScalar( figure ? 0.3 : 0.9 );
					for ( const side of [ 0, 1, - 1 ] ) {

						shade.ray.set( _shadeAt.copy( _shadeFrom ).addScaledVector( _shadeSide, side ), _sunWay );
						shade.ray.near = 0.5;
						shade.ray.far = SHADE_REACH;
						shade.hits.length = 0;
						shade.ray.intersectObject( world, true, shade.hits );
						if ( shade.hits.length ) shade.blocked += 1 / 3;

					}

				}

			}

			shade.lit += ( 1 - shade.blocked - shade.lit ) * Math.min( 1, dt * 2.5 );
			on *= shade.lit;
			lights.sun.intensity *= MathUtils.lerp( IN_SHADE, 1, shade.lit );

		}

		if ( ! subject ) shade.lit = 1;
		sunShadow.update( { casters, sun: _sunWay, on } );

	}

	// Another world's sun: over the viewer's shoulder on the globe, so the side in view is lit, and
	// fixed in the scene while dropping in and driving (SUNS), easing from one to the other; on the
	// ground (body.js) and the vehicles alike. What hangs in its sky with it, off the globe (the Earth
	// over the Moon, Phobos over Mars).
	const bodySun = SUNS[ MOON ].clone();
	function bodyLight( dt ) {

		const here = body();
		if ( state.mode === 'globe' ) globeSun( _sun );
		else _sun.copy( SUNS[ world ] );
		bodySun.lerp( _sun, Math.min( 1, dt * 1.5 ) ).normalize();
		here.setSun( bodySun );
		lights.sun.position.copy( bodySun ).multiplyScalar( 1000 );
		if ( ! here.inSky ) return;
		here.inSky.visible = state.mode !== 'globe' && ! here.inSky.userData.stormHidden;
		// (By your Moon base the Earth's low over it, and climbs back to its place as you drive off.)
		const off = moonBase?.away() ?? null;
		if ( here.inSky.visible ) here.placeInSky( camera, camera.far * 0.6, state.place?.lat ?? 0, off == null ? 0 : 1 - MathUtils.smoothstep( off, 600, 1900 ) );

	}

	// A world with air's own sky (Mars's), and the haze on its ground: all of it near the ground,
	// fading out between the heights its look says on the way up (none on the globe), round the
	// camera, over the stars.
	function bodySky( altitude ) {

		const { sky } = body().look;
		const day = sky && state.mode !== 'globe' ? 1 - MathUtils.smoothstep( altitude, ...sky.below ) : 0;
		_up.set( 0, 1, 0 );
		body().placeSky( camera, _up, day );

	}

	// The sun on another world's globe: from space, over the viewer's left shoulder (the side in view
	// lit, as a Moon nearly full); coming down to the ground, low across it from the left and ahead (30° up),
	// as head-on light would show none of its craters.
	const _up = new Vector3();
	const _left = new Vector3();
	function globeSun( target ) {

		const high = MathUtils.smoothstep( globe.altitude(), 40000, 400000 );
		target.set( - 0.45, 0.55, 0.7 ).transformDirection( camera.matrixWorld );
		if ( high >= 1 ) return target;
		_up.setFromMatrixPosition( camera.matrixWorld ).sub( _p.setFromMatrixPosition( body().group.matrixWorld ) ).normalize();
		_left.set( - 1, 0, - 0.6 ).transformDirection( camera.matrixWorld ).addScaledVector( _up, - _left.dot( _up ) ).normalize();
		_left.multiplyScalar( Math.cos( 30 * MathUtils.DEG2RAD ) ).addScaledVector( _up, Math.sin( 30 * MathUtils.DEG2RAD ) );
		return target.lerp( _left, 1 - high ).normalize();

	}

	// The lights for the world: the Earth's as addLights made them, or another world's (its look's):
	// the Moon's harsh sun and dark sky, Mars's softer sun and dusty sky.
	function lightFor() {

		for ( const other of Object.values( bodies ) ) {

			if ( other.inSky ) other.inSky.visible = false;
			if ( other.sky ) other.sky.visible = false;
			if ( other.sunSky ) other.sunSky.visible = false;
			if ( other.twinkles ) other.twinkles.visible = false;

		}

		if ( offEarth() ) {

			const { sun, sky, colours } = LOOKS[ world ].lights;
			lights.sun.intensity = sun;
			lights.hemisphere.intensity = sky;
			lights.hemisphere.color.set( colours?.[ 0 ] ?? earthLight.colours[ 0 ] );
			lights.hemisphere.groundColor.set( colours?.[ 1 ] ?? earthLight.colours[ 1 ] );
			if ( state.mode === 'globe' ) globeSun( bodySun );

		} else {

			lights.sun.position.copy( earthLight.sun );
			lights.sun.intensity = earthLight.intensity;
			lights.hemisphere.intensity = earthLight.sky;
			lights.hemisphere.color.copy( earthLight.colours[ 0 ] );
			lights.hemisphere.groundColor.copy( earthLight.colours[ 1 ] );

		}

	}

	// Google's terms: the Google Maps logo and the data providers whenever the tiles are on screen;
	// on another world, NASA's credit for its maps instead (each world's own: #moon-credit,
	// #mars-credit).
	function updateAttribution() {

		for ( const id of OFF_EARTH ) $( `${ id }-credit` ).hidden = world !== id;
		// Our own Earth's picture, NASA's, while it's what's shown (not the test globe's drawn one).
		$( 'earth-credit' ).hidden = offEarth() || ! testEarth.visible || ! testEarth.userData.picture;
		const root = $( 'attribution' );
		root.hidden = offEarth() || ! tiles || tiles.visibleTiles.size === 0;
		if ( root.hidden ) return;
		root.querySelector( '.credits' ).textContent = tiles.getAttributions()
			.filter( a => a.type === 'string' && a.value )
			.map( a => a.value )
			.join( ' · ' );

	}

	// For poking around from the browser console, and for the tests.
	window.drive = {
		scene, camera, renderer, globe,
		// On foot (on-foot.js).
		onFoot, grounds,
		// Ride mode (ride-mode.js), and a set route's finish arch (ride-arch.js) once one's ridden.
		rideMode,
		// The real sky on the Earth (atmosphere-sky.js).
		realSky,
		get finishArch() {

			return finishArch;

		},
		// Day and night on the Earth (daylight.js).
		daylight,
		// Mars's dust devils and dust storms (mars-weather.js), the Moon's meteorite strikes (moon-strikes.js).
		marsWeather,
		moonStrikes,
		// The vehicle's shadow from the sun (drive-sun-shadow.js), and how much the car's in the shade.
		sunShadow,
		get inShade() {
			return 1 - shade.lit;
		},
		// Live planes and the open sea's live waves (planes.js, waves.js).
		// The sights and goals on the Earth (earth-tour.js), once it's been driven.
		get earthTour() {

			return earthTour;

		},
		skyPick, livePlanes, liveWaves, realShips, traffic, tides, seaIce,
		// The live night sky (satellites.js, aurora.js).
		satellites, satelliteSwarm, aurora, meteors,
		// Earthquakes, storms, wildfires and rocket launches (events.js, fires.js, launches.js).
		earthEvents, wildfires, rocketLaunches, orbiters,
		// Rocket mode's flight while one's on (rocket.js), its picker, and the way to launch one.
		get rocket() {

			return rocket;

		},
		get rocketPicker() {

			return rocketPicker;

		},
		launchRocket: to => launchRocket( to ),
		openRocket: () => openRocket(),
		// Google's tiles, once the page has its Earth drive (null till then), and how many times it has
		// asked boot.js for that drive (never more than once with an answer: openEarth).
		get tiles() {

			return tiles;

		},
		get earthAsked() {

			return earthAsked;

		},
		models, driver, ground, panel, leaderboard: board, quality,
		garage, supporter, pads, water, sea, live, ghosts, friends, online, progress, profile, screenFx, particles, stats, hardware, boulders, weather,
		// Coins and your garage on the Moon (coin-shop.js, home-garage.js): the shop, the garage, the
		// balance shown, and the drop-in at it.
		coinShop, homeGarage, moonBase, baseNow: () => baseNow(), goHome: () => goHome(),
		marsColony, colonyPanel, colonyView, openColonyView: () => openColonyView(), colonyNow: () => colonyNow(), goToColony: where => goToColony( where ),
		// The planet courses (arenas.js).
		arenas,
		// The giant ball on Ceres (ball-roll.js).
		ballRoll,
		get coins() {

			return coinsNow();

		},
		get mode() {

			return state.mode;

		},
		get place() {

			return state.place;

		},
		// Where the scene's frame is now (see origin), how many times it has followed the car on a small
		// world, and how far the car goes there before it does (see shiftTo).
		get origin() {

			return origin;

		},
		get recentres() {

			return recentres;

		},
		get recentring() {

			return recentring();

		},
		get entry() {

			return state.entry;

		},
		get world() {

			return world;

		},
		// The car's { lat, lon, above } on the world being driven, or null (carOnWorld).
		get carLatLon() {

			return carOnWorld();

		},
		get challenges() {

			return challenges;

		},
		openChallenges, openAchievements,
		// The orrery: open() (resolves whether it opened), close() and whether it's open.
		orrery: {
			open: () => openOrrery(),
			close: () => orrery?.isOpen && orrery.close(),
			get isOpen() {

				return !! orrery?.isOpen;

			},
		},
		// The achievements' notices waiting to be shown (a challenge's run holds them).
		get notices() {

			return notices.map( notice => notice.text );

		},
		moon, bodies, setWorld, lens, finds,
		// The world being driven's ground (body.js), or null on the Earth.
		get body() {

			return body();

		},
		dropIn, toGlobe, resume, recentre, shiftTo, waterOver, watchSea, moveCar, besideOf, goBeside,
		// This page's free Earth drive's drop-ins: whether they're counted (the Worker said how many
		// drives were left, not null) and how many are used (earthDropAllowed).
		get earthDrops() {

			return { metered: earthMetered, used: earthDrops };

		},
		// City Drive at the pin (or its own menu), for the used-up notice (boot.js).
		goCity: () => {

			toCity( globe.pin && ! offEarth() ? globe.pin : null );

		},
		// The pass's sheet, opened from the used-up notice's pitch (boot.js), counted as that.
		pitchPass: () => {

			stats.add( 'pass', 'pitch' );
			openPass();

		},
		// The used-up notice's coins (screens.js's coinPart): what's had toward a bonus Earth drive,
		// and its buy, counted as the shop's are.
		noticeCoins: () => ( {
			have: coinsNow(), price: DRIVE_PRICE, held: drivesWaiting(), most: DRIVES_HELD,
			buy: async () => {

				const result = await buyWithCoins( board.player, EARTH_DRIVE, coinsNow() );
				stats.add( 'coins', result.ok ? 'notice_drive' : 'poor' );
				return { ok: result.ok, why: result.ok ? '' : coinWhy( result.reason ) };

			},
		} ),
		where: () => formatLatLon( carto.lat * MathUtils.RAD2DEG, carto.lon * MathUtils.RAD2DEG ),
	};
	// The same, for boot.js (which world the globe is on, once it's up).
	return window.drive;

}
