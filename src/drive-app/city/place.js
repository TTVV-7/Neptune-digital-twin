import { easeBends, sharedSpots } from './bends.js';
import { CLEAR, deckHeights, dense } from './decks.js';
import { pathsOnBridges } from './bridge-paths.js';
import { coveredStreets } from './covered-streets.js';
import { levelJoints, levelMouths } from './deck-mouths.js';
import { ontoDecks, trackDecks } from './tram-decks.js';
import { boxRound, gradePitches, pitchTest, planSlides, planSports } from './sports-plan.js';
import { bulkGrounds, bulkRings, conveyorsOf, planHeaps, planQuays } from './bulk-plan.js';
import { levelDocks, planDocks } from './docks-plan.js';
import { planPower } from './power-plan.js';
import { planGraves, planSubstations } from './grounds-plan.js';
import { isIncline, planInclines, stripRound } from './inclines-plan.js';
import { planStands, standZone } from './stands-plan.js';
import { levelSheds, outlineOf, planShed } from './sheds-plan.js';
import { OPEN_ROOF, planRoof } from './roofs-plan.js';
import { planCamps } from './camps-plan.js';
import { oilOf, planWells } from './wells-plan.js';
import { planQuarries, quarryOf } from './quarry-plan.js';
import { pennedIn, planZoo, zooOf } from './zoo-plan.js';
import { planRacing } from './racing-plan.js';
import { planGolf } from './golf-plan.js';
import { heapRings, moundHeight, planBreakwaters } from './breakwaters-plan.js';
import { planWeirs } from './weirs-plan.js';
import { planDitches } from './ditches-plan.js';
import { isDutch, planDrawbridges } from './drawbridges-plan.js';
import { planRows } from './tree-rows-plan.js';
import { markersOf, outside, planPistes, skiing } from './pistes-plan.js';
import { BOOTH, highOf, isGate, planCanopies, planGates } from './gates-plan.js';
import { planExits } from './exits-plan.js';
import { bedHeight, bedsOf, roadProfiles } from './road-profiles.js';
import { MARGIN as TOWN_MARGIN, townGround } from './town-ground.js';
import { planDropRails } from './drop-rails-plan.js';
import { planYards, yardRings } from './schoolyard-plan.js';
import { HEDGE, onPathOf, pathThrough, planPlots, wayTo } from './plots-plan.js';
import { planPoles } from './poles-plan.js';
import { planVillagePoles, planYardFences, twins } from './village-plan.js';
import { electric as electrified, planCatenary } from './catenary-plan.js';
import { armsOf, barredBy, planFinds, postOf } from './kerb-finds-plan.js';
import { planStatues } from './statues-plan.js';
import { MILLS, millOf, millsRecord } from './windmills-plan.js';
import { limitOf } from './road-signs-plan.js';
import { settlerOf } from './settlers-plan.js';
import { apronOf, isCampus, planServices, serviceZone } from './services-plan.js';
import { planPlatforms, platformZone, ringOf } from './platforms-plan.js';
import { faithOf, planPart, planWorship, wallOf, zoneOf } from './worship-plan.js';
import { planPierDecks, pleasurePiers } from './pier-decks-plan.js';
import { planTankers } from './tankers-plan.js';
import { drumOf, isOilYard, isRefinery, planRefineries, SOLIDS, UNITS } from './refinery-plan.js';
import { isLighthouse, paintOf, planWorks, siloOf, stackOf } from './works-plan.js';
import { OWN_BRIDGES, layBridge, layWay, sectionOn, walksOn } from './own-bridges.js';
import { infill, keepsOff } from './city-infill.js';
import { joinPieces, jointSpots, sharesOf } from './flag-spans.js';
import { liftOverStreets, mainStreets } from './street-spans.js';
import { cityWalls } from './city-walls.js';
import { VIADUCTS, layViaduct, raiseViaduct } from './viaducts.js';
import { SKY_PARKS, banked, clearWay, layPark, onPark, openGround, parkRecord, passUnder } from './sky-parks.js';
import { isCableway, planCableways } from './cableways.js';
import { dockTest, isFerry, planFerries, planHoppers } from './ferries.js';
import { coasterNamed, joinTracks } from './coasters.js';
import { basinOf } from './basins.js';
import { boatsAfloat } from './river-boats.js';
import { riverSpans, spanHeight } from './river-bridges.js';
import { PARK_BRIDGES, parkSpan, walkLine } from './park-bridges.js';
import { ICON_PLACES, deckLevel, evenGround, inPit, inYard, isleGround, isleHeight, onOwn, ownAxes, partOf, rampAt, standOf, throughArch, throughShut, upNow, viewOf, yardOf } from './icon-places.js';
import { archiveOf, layersOf, release, reopen, steadily } from './archive.js';
import { FARMS, farmOf, sow, turnOf } from './farm-plan.js';
import { cropMap } from './crop-map.js';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import { deckGrid } from './deck-joints.js';
import { inStreet } from './rails.js';
import { groundCredit, lumpsNear, realGround } from './real-ground.js';
import { finder, letUnder, planUnderground, underRecord } from './underground.js';
import { LOOKS_CREDIT, matchLooks, realLooks, spotter } from './real-looks.js';
import { RECORDS_CREDIT, cityRecords, readSite } from './records.js';
import { TREES_CREDIT, realTrees } from './real-trees.js';
import { listedTrees } from './listed-trees.js';
import * as SPACE from './land-cover.js';
import { carParks, layStalls, lotTest } from './car-parks.js';
import { calmed } from './calmed.js';
import { STREETS_CREDIT, THINGS, TREES, cityStreets } from './street-records.js';
import { sectionFor, surfaceOf, widthFor } from './street-section.js';
import { streetLanes } from './lane-records.js';
import { besides, driveRoad, layRoad, piecesOf, setLand } from './drive-roads.js';
import { cutLedges, inTown, offsetOf, viewsOf, wonderAt, wonderOf, wonderHeights, wonderStart } from './wonders.js';
import { eastern, european, indian, japanese, lookOf, ownCity, pullIn, REGIONS, regionAt, setbacks, elevatedAt } from './regions.js';
import { KNOWN_RAILS, pinRails, railHeights } from './rail-bridges.js';
import { STAYED, fade, laySpan, onSpan, pinSpan } from './stayed-spans.js';
import { frontStyles } from './front-walls.js';
import { guidewayAt, longEnough } from './guideway.js';
import { GLASSES } from './walls-names.js';
import { KERBS } from './new-york-plan.js';
import { drivesOn } from './driving-side.js';
import { banksOf, narrowWaters, shoreFromRings, withNarrows } from './shore-line.js';
import { flatLand } from './flats.js';
import { airfieldTest, hasAirfield, LEVEL_MARGIN, levelGround, levelShare, parkPlanes, readAirfield, runwayStart, slender, tilesPast, joinRunways, towerSpot } from './airfields.js';
import { openStart } from './under-roof.js';
import { stairWidth, stairsOf, streetUnder } from './stairs-plan.js';
import { asItIs } from './as-it-lies.js';
import { peaked } from './peaks.js';
import { DEEP, snowOn, whiteFrom } from './snow.js';
import { HIGHWAY, LINKS, SLIP, highwayProfiles, highwayWidth } from './highways.js';

export { archiveOf, layersOf, release, steadily };

// A place built where it's asked for, in the browser, from open map tiles: what scripts/make-city.py
// makes ahead of time for a listed city (the same record: buildings, roads, the ground and what each
// spot of it is, trees and street furniture), for a square round any latitude and longitude. The map
// is Overture Maps' own tiles (OpenStreetMap's roads, land and water, and its buildings with
// Microsoft's and others' where OSM has none), read a tile at a time by range request; the ground's
// heights are the open Terrarium elevation tiles. Nothing here needs a server of ours.
// Plain JS but for the elevation picture's decoding, which the caller hands in (a canvas in the
// browser, a PNG reader in node: scripts/make-place.mjs), so the same code is tested in node.

const R = 6371008.8;
// (A square flown to past the date line: the map's tiles go round.)
const wrapX = ( x, z ) => ( x % 2 ** z + 2 ** z ) % 2 ** z;
const FLOOR = 3.2;
const ELEVATION = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
// How far along ( progress ) a place is once its map's all fetched, and only being worked out.
export const MAP_HERE = 0.5;
export const PLACE_CREDIT = 'Map data © OpenStreetMap contributors, Overture Maps Foundation (ODbL, CDLA) · Elevation: Mapzen Terrain Tiles (SRTM, NED and others)';
const KINDS = [ 'land', 'sea', 'green', 'sand', 'lake', 'forest', 'scrub', 'meadow', 'crop', 'rock', 'snow', 'tundra', 'marsh', 'bare', 'frost' ];
const FLOWS = /^(canal|river|water)$/;
const LAND = 0, SEA = 1, GREEN = 2, SAND = 3, LAKE = 4, FOREST = 5, SCRUB = 6, MEADOW = 7, CROP = 8, ROCK = 9, SNOW = 10, TUNDRA = 11, MARSH = 12, BARE = 13, FROST = 14;
// The open map's land cover (its `land_cover` layer, read from satellite pictures: what grows on
// the ground where nobody has drawn a park or a wood), as the ground's kinds.
const COVER = { forest: FOREST, mangrove: FOREST, shrub: SCRUB, grass: MEADOW, crop: CROP, barren: BARE, snow: SNOW, moss: TUNDRA, wetland: MARSH };
// (What the middle of a city on the list, with `even` streets, hasn't got, whatever its squares look like from space.)
const NO_FIELD = new Set( [ SNOW, BARE, CROP, TUNDRA ] );
// The satellites' own classes (land-cover.js), finer than that: as the ground's kinds.
const SEEN = { [ SPACE.TREES ]: FOREST, [ SPACE.MANGROVE ]: FOREST, [ SPACE.SHRUBS ]: SCRUB, [ SPACE.GRASS ]: MEADOW, [ SPACE.CROPS ]: CROP, [ SPACE.EARTH ]: BARE, [ SPACE.ICE ]: SNOW, [ SPACE.REEDS ]: MARSH, [ SPACE.MOSS ]: TUNDRA };
// ?land=0: by the open map alone (a worker's told: place-worker.js).
const NO_LAND = globalThis.noLand === true || /[?&]land=0/.test( globalThis.location?.search ?? '' );
const SEA_BED = - 3;
// Hung bridges' paint by name, where it's known (most are grey); place.js's hang().
const PAINT = [ [ /golden gate/i, 0xc0362c ], [ /lions gate/i, 0x4f7f62 ], [ /tsing ma|akashi|storeb|humber|great belt/i, 0xc8c9c4 ], [ /25 de abril|ponte 25/i, 0xb2362a ], [ /bay bridge|verrazz|george washington|brooklyn|manhattan/i, 0x8f9a9e ] ];
// How high (m) the best-known bridges' roadways are over the water at their highest (from the clearance they
// keep for ships); any other's is worked out from its length (decks.js).
const RISES = [ [ /golden gate/i, 67 ], [ /lions gate/i, 61 ], [ /ironworkers/i, 48 ], [ /granville (street )?bridge/i, 29 ], [ /burrard (street )?bridge/i, 29 ], [ /verrazz/i, 69 ], [ /george washington bridge/i, 65 ], [ /sydney harbour bridge/i, 52 ], [ /brooklyn bridge/i, 41 ], [ /manhattan bridge/i, 41 ], [ /tower bridge/i, 9 ], [ /zakim/i, 13 ], [ /^story bridge/i, 32 ], [ /crescent city connection/i, 46 ], [ /erasmus ?(brug|bridge)/i, 13 ], [ /willems ?(brug|bridge)/i, 11.5 ], [ /galata k[oö]pr/i, 7 ], [ /(atat[uü]rk|unkapan[ıi]) k[oö]pr/i, 8 ], [ /hali[cç] (metro )?k[oö]pr/i, 13 ], [ /temmuz|bo[gğ]azi[cç]i k[oö]pr/i, 64 ], [ /fatih sultan mehmet k/i, 64 ], [ /k[oö]hlbrand/i, 53 ], [ /vasco da gama/i, 30 ], [ /forth road bridge/i, 44 ], [ /queensferry crossing/i, 48 ], [ /humber bridge/i, 30 ], [ /pont-passerelle|platelage ouest/i, 2.5 ], [ /william r\.? bennett/i, 6 ], [ /evergreen point|lacey v\.? murrow/i, 6 ] ];
// Whether a piece of the map's ground is paved, however few buildings stand on it: a square, a fairground, New York's round its shops and works.
export const isPaved = ( p, region ) => p.class === 'theme_park' || p.class === 'plaza' || p.subtype === 'pedestrian' || /^(nyc|boroughs)$/.test( region ) && /^(commercial|retail|industrial)$/.test( p.class ) || region === 'vancouver' && p.class === 'industrial';
// Whether it's a works' or a port's: gravel, coal and rails, bare from space whatever the climate.
export const isWorks = p => /^(industrial|port|railway|depot|construction|landfill|quarry|brownfield)$/.test( p.class ) || p.subtype === 'resource_extraction';
export const riseOf = name => RISES.find( ( [ test ] ) => test.test( name ) )?.[ 1 ] ?? 0;
// Hung bridges whose towers' places, height over the water and model we know.
// (`own`: drawn by a file of its own, in every square that has some of it.)
const TOWERS = OWN_BRIDGES;
const colourOf = name => PAINT.find( ( [ test ] ) => test.test( name ) )?.[ 1 ] ?? 0x8f9a9e;

// How high the snow starts (m above the sea) at a latitude, today: the year-round snow line (about
// 5,000 m in the tropics, 2,900 m at the Alps' 46°, 500 m at 70°), and in that hemisphere's winter
// up to 1,300 m lower outside the tropics, half that in the months either side. A rule of thumb.
// (`lon`: from Iceland to Norway's coast the sea keeps winter off the shore, 300 m up: Bergen's quay is wet, not white.)
// (The Coast Mountains and the Alps get far more of it than most at their latitude: skiing at Whistler goes down to 675 m. 0 to 1, over half a degree at the edges.)
const SNOWY = [ [ 49.3, - 124, 52, - 121 ], [ 44, 5.8, 47.6, 15 ] ];
const snowy = ( lat, lon ) => lon === undefined ? 0 : Math.max( ...SNOWY.map( ( [ s, w, n, e ] ) => Math.max( 0, Math.min( 1, 2 * Math.min( lat - s, n - lat, lon - w, e - lon ) + 1 ) ) ) );

export function snowLineAt( lat, date = new Date(), lon = undefined ) {

	const far = Math.abs( lat );
	const always = far <= 25 ? 5000 : far <= 70 ? 5000 - ( far - 25 ) * 100 : Math.max( 0, 500 - ( far - 70 ) * 50 );
	const month = ( date.getMonth() + ( lat < 0 ? 6 : 0 ) ) % 12;
	const season = month === 11 || month <= 1 ? 1 : month === 10 || month === 2 ? 0.75 : month === 9 || month === 3 ? 0.35 : 0;
	const mild = lat > 55 && lat < 68 && lon > - 25 && lon < 9 ? 300 * season : 0;
	return always + mild - 400 * season * snowy( lat, lon ) - 1300 * season * Math.max( 0, Math.min( 1, ( far - 15 ) / 25 ) );

}

// As make-city.py: widths (m), typical heights, styles and colours.
const ROADS = { motorway: 14, trunk: 13, primary: 12, secondary: 11, tertiary: 10, unclassified: 8, residential: 8, living_street: 6, service: 5, pedestrian: 7, track: 4, unknown: 6 };
// (And out of town: two lanes and their edges, in Europe and most of the world; North America's and Australia's are broader.)
const COUNTRY = { trunk: 8, primary: 7.5, secondary: 7, tertiary: 6.5, unclassified: 6 };
// (The ones a city's own record of a street's width goes for.)
const SURVEYED = new Set( [ 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street' ] );
const PATHS = { footway: 2.5, cycleway: 3, path: 2.5, bridleway: 2.5, steps: 2.5 };
const TYPICAL = { house: 7, detached: 7, semidetached_house: 7, terrace: 8, garage: 3, garages: 3, shed: 3, hut: 3, kiosk: 3, cabin: 4, roof: 0, carport: 0, canopy: 0, shelter: 0, apartments: 12, commercial: 12, retail: 8, office: 20, hotel: 25, industrial: 9, warehouse: 9, church: 15, school: 10 };
const STYLES = [ 'glass_teal', 'glass_blue', 'glass_dark', 'balcony_tower', 'concrete_office', 'stucco_apartments', 'brick_red', 'brick_brown', 'shopfront', 'house_siding', 'house_stucco', 'industrial', 'civic', 'shed', 'plain' ];
// ?walls=0: buildings as they were before the world's parts had their own (regions.js).
// Theme parks to the map that are a village kept as it was, with no fair in it.
export const NO_RIDES = /museum|railway|schans|skansen|freilicht|openlucht|heritage|pioneer|folk|vill(age|aggio)|zoo\b/i;
// The Aegean's white islands, where the law keeps every house to two floors: what the map has no height for there is that.
const TWO_FLOORS = ( lat, lon ) => lat > 36.2 && lat < 38 && lon > 24.2 && lon < 26.15;
// ?under=0: nothing under the ground.
const UNDER = /[?&]under=0/.test( globalThis.location?.search ?? '' );
const PLAIN = /[?&]walls=0/.test( globalThis.location?.search ?? '' );
// ('plain': bare stone or steel with no windows, a bridge's towers: pylons; or concrete, a port's silos.)
const SILOS = [ '#cdc9be', '#c4c1b8', '#d5d2c8' ];
const TINTS = {
	house_siding: [ '#f1efe8', '#d9dcd6', '#9fb0b8', '#7d8f86', '#c9c09a', '#3f4f5f', '#b9a58a', '#e6dcc4', '#8a6f5a', '#5d6b74' ],
	house_stucco: [ '#efe8da', '#e4dccb', '#d8d4cc', '#f3efe6', '#cfc3ad' ],
	stucco_apartments: [ '#efe9dc', '#e2dccf', '#d9d3c6', '#f2efe8', '#cdbfa8', '#bfc5c6' ],
	concrete_office: [ '#d6d4cf', '#c8c6c1', '#bdbab3', '#e0ddd6', '#aeb0b0' ],
	shopfront: [ '#e9e2d3', '#c7b9a0', '#9fb1ad', '#d8c3a5', '#b8846e', '#efece6', '#7f8c8d' ],
	civic: [ '#d9cfbd', '#cbbfa8', '#e3dccd' ],
	industrial: [ '#b9bdbf', '#9ea7a9', '#c4c0b6', '#7f8c8a' ],
	shed: [ '#d8d2c4', '#a99b86', '#b8c0bf', '#8c7462' ],
	balcony_tower: [ '#f2f2ef', '#e6e7e4', '#d9dcdc' ],
};
const ROOF_TINTS = [ '#4a4d52', '#3d3f43', '#5a554f', '#6b5a4c', '#3f4a45', '#7a4a3a', '#55595e' ];
const LOW = [ '#b9b2a6', '#a89f92', '#c8c1b4', '#9c8f80', '#8f7f70', '#b5a48c', '#a06a52', '#c4b49a', '#9fa3a6' ];
const TALL = [ '#7f99a8', '#6f8a99', '#8ea3ad', '#5f7684', '#9aaab2', '#a3adb3', '#b6bcbf' ];
const HOUSES = new Set( [ 'house', 'detached', 'semidetached_house', 'terrace', 'townhouse', 'bungalow', 'cabin', 'houseboat', 'static_caravan', 'farm' ] );
const SHEDS = new Set( [ 'garage', 'garages', 'shed', 'carport', 'hut', 'kiosk', 'greenhouse', 'service', 'storage_tank', 'container', 'barn', 'farm_auxiliary' ] );
const INDUSTRY = new Set( [ 'industrial', 'warehouse', 'hangar', 'manufacture', 'boathouse', 'parking', 'transportation' ] );
const CIVIC = new Set( [ 'church', 'school', 'civic', 'university', 'college', 'hospital', 'public', 'government', 'train_station', 'museum', 'cathedral', 'chapel', 'fire_station', 'library' ] );
const ROOF_SHAPES = { gabled: 'gabled', hipped: 'hipped', half_hipped: 'hipped', pyramidal: 'pyramidal', saltbox: 'gabled', gambrel: 'gabled', mansard: 'hipped', skillion: 'skillion', dome: 'dome', onion: 'dome', round: 'dome' };
// Paths by name that are far wider than a path, and where their middle is from the line the map has (m east, north): Coney Island's boardwalk.
// (Its boards: street-character.js. Lamps and benches stand along it.)
const BOARDWALKS = [ { name: /riegelmann|coney island board/i, wide: 19, shift: [ 0, - 3.5 ] } ];
// Piers by name whose deck is wider than a path's (m between its railings).
const PIERS = [ [ /^white rock pier$/i, 4.8 ] ];
const GREEN_USE = new Set( [ 'park', 'recreation', 'golf', 'cemetery', 'horticulture', 'agriculture' ] );
// (Somebody mows these; the rest of the green is country, and what grows there is seen from space.)
const TENDED = new Set( [ 'park', 'recreation', 'golf', 'cemetery' ] );
// The waters the map has as lines, and how wide (m) they're drawn: no less than the ground's points can hold.
const NARROW = { river: 14, canal: 13 };
// (A park this big, m², is country too: a national one, a moor.)
const WILD_PARK = 5e6;
const GREEN_LAND = new Set( [ 'forest', 'grass', 'shrub', 'wetland', 'crater' ] );

function hash( text ) {

	let h = 2166136261;
	for ( let i = 0; i < text.length; i ++ ) h = Math.imul( h ^ text.charCodeAt( i ), 16777619 );
	return h >>> 0;

}

// The facade kit's style for a building, from what it is, how tall and how big (make-city.py's).
function styleOf( kind, subtype, material, top, area, h ) {

	if ( SHEDS.has( kind ) || subtype === 'outbuilding' ) return 'shed';
	if ( HOUSES.has( kind ) || ( ( ! kind || kind === 'residential' ) && top <= 11 && area < 260 ) ) return h % 10 < 3 ? 'house_stucco' : 'house_siding';
	if ( material === 'brick' ) return h % 3 === 0 ? 'brick_brown' : 'brick_red';
	if ( material === 'glass' ) return h % 4 === 0 ? 'glass_dark' : h % 2 ? 'glass_teal' : 'glass_blue';
	if ( material === 'stone' ) return 'civic';
	if ( material === 'metal' ) return 'industrial';
	if ( material === 'wood' ) return 'house_siding';
	if ( CIVIC.has( kind ) || subtype === 'civic' || subtype === 'religious' || subtype === 'education' ) return 'civic';
	if ( INDUSTRY.has( kind ) || subtype === 'industrial' ) return 'industrial';
	const lives = kind === 'apartments' || kind === 'dormitory' || subtype === 'residential';
	const works = kind === 'office' || kind === 'commercial' || kind === 'hotel';
	if ( top >= 40 ) {

		if ( works ) return [ 'glass_teal', 'glass_blue', 'glass_dark', 'glass_teal', 'glass_blue' ][ h % 5 ];
		if ( lives ) return 'balcony_tower';
		return [ 'balcony_tower', 'glass_teal', 'balcony_tower', 'glass_blue', 'balcony_tower', 'glass_dark' ][ h % 6 ];

	}

	if ( ( kind === 'retail' || kind === 'supermarket' || subtype === 'commercial' ) && top <= 16 ) return 'shopfront';
	if ( lives || kind === 'hotel' ) return top < 24 || h % 3 ? 'stucco_apartments' : 'balcony_tower';
	if ( kind === 'office' ) return h % 2 ? 'concrete_office' : 'glass_blue';
	if ( top <= 14 ) return [ 'shopfront', 'stucco_apartments', 'concrete_office', 'shopfront' ][ h % 4 ];
	return [ 'concrete_office', 'stucco_apartments', 'balcony_tower', 'glass_blue' ][ h % 4 ];

}

const area2 = ring => {

	let a = 0;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) a += ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( ring[ j ][ 1 ] + ring[ i ][ 1 ] );
	return a / 2;

};

// A ring cut to a box (Sutherland–Hodgman).
function clipRing( ring, x0, y0, x1, y1 ) {

	const edges = [ [ 0, x0, 1 ], [ 0, x1, - 1 ], [ 1, y0, 1 ], [ 1, y1, - 1 ] ];
	let out = ring;
	for ( const [ axis, at, sign ] of edges ) {

		const from = out;
		out = [];
		for ( let i = 0; i < from.length; i ++ ) {

			const a = from[ i ], b = from[ ( i + 1 ) % from.length ];
			const ina = ( a[ axis ] - at ) * sign >= 0, inb = ( b[ axis ] - at ) * sign >= 0;
			if ( ina ) out.push( a );
			if ( ina !== inb ) {

				const t = ( at - a[ axis ] ) / ( b[ axis ] - a[ axis ] );
				out.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ] );

			}

		}

		if ( out.length < 3 ) return [];

	}

	return out;

}

// The footways up in the air that nothing leads to: the climb over the arch of Sydney's bridge, a catwalk
// under a deck. Drawn, they lay across the lanes. (One that runs out of the square may join something there; and
// one that keeps clear of every bridge's lanes is a walkway between two buildings.)
export function strays( roads, half ) {

	const walks = roads.filter( ( [ line, , kind, heights ] ) => kind === 'path' && heights && line.length > 3 ), of = new Map(), up = new Map();
	if ( ! walks.length ) return [];
	const root = k => { while ( up.get( k ) !== k ) { up.set( k, up.get( up.get( k ) ) ); k = up.get( k ); } return k; };
	const points = function* ( [ line ] ) { for ( let i = 0; i < line.length; i += 2 ) yield `${ line[ i ] },${ line[ i + 1 ] }`; };
	for ( const walk of walks ) {

		up.set( walk, walk );
		for ( const key of points( walk ) ) if ( of.has( key ) ) up.set( root( walk ), root( of.get( key ) ) ); else of.set( key, walk );

	}

	const led = new Set();
	for ( const road of roads ) if ( ! up.has( road ) ) for ( const key of points( road ) ) if ( of.has( key ) ) led.add( root( of.get( key ) ) );
	const edge = half * 10 - 20;
	for ( const walk of walks ) if ( walk[ 0 ].some( v => Math.abs( v ) > edge ) ) led.add( root( walk ) );
	const decks = deckGrid( roads ), across = new Set();
	for ( const walk of walks ) if ( ! led.has( root( walk ) ) && ! across.has( root( walk ) ) ) {

		const [ line, , , heights ] = walk;
		for ( let i = 0; i + 3 < line.length; i += 2 ) for ( const t of [ 0, 0.25, 0.5, 0.75, 1 ] ) if ( decks.among( ( line[ i ] + ( line[ i + 2 ] - line[ i ] ) * t ) / 10, ( line[ i + 1 ] + ( line[ i + 3 ] - line[ i + 1 ] ) * t ) / 10, ( heights[ i / 2 ] + ( heights[ i / 2 + 1 ] - heights[ i / 2 ] ) * t ) / 10 ) ) across.add( root( walk ) );

	}

	return walks.filter( walk => across.has( root( walk ) ) );

}

// How wide a piece of street is drawn (m): as the map has its kind (`mapped`) or the city measured it (`wide`),
// or what the nearest wall, `free` m from its middle, leaves. A bridge keeps its width all the way over: its
// towers are buildings on the map, and squeezed between them the Golden Gate's roadway was 3 m of 14, open to
// the water either side.
export function fits( { mapped, wide = mapped, free, path = false, bridge = false, highway = 0 } ) {

	if ( bridge ) return mapped;
	// (A highway has no sidewalks to leave room for, and never narrows to a lane.)
	if ( highway ) return Math.max( 6, Math.min( mapped, Math.floor( 2 * ( free - 0.4 ) * 2 ) / 2 ) );
	if ( path ) return Math.max( 1.4, Math.min( mapped, 2 * ( free - 0.2 ) ) );
	if ( wide >= 6 && wide / 2 + 2.7 > free ) return 2 * ( free - 2.7 ) >= 6 ? Math.floor( 2 * ( free - 2.7 ) * 2 ) / 2 : Math.max( 3, Math.min( 5.5, Math.floor( 2 * ( free - 0.3 ) * 2 ) / 2 ) );
	if ( mapped < 6 ) return Math.max( 3, Math.min( mapped, Math.floor( 2 * ( free - 0.3 ) * 2 ) / 2 ) );
	return wide;

}

// A line cut to a box: its pieces inside.
function clipLine( line, x0, y0, x1, y1 ) {

	const pieces = [];
	let piece = null;
	for ( let i = 0; i < line.length - 1; i ++ ) {

		let [ ax, ay ] = line[ i ], [ bx, by ] = line[ i + 1 ];
		let t0 = 0, t1 = 1;
		const dx = bx - ax, dy = by - ay;
		let ok = true;
		for ( const [ p, q ] of [ [ - dx, ax - x0 ], [ dx, x1 - ax ], [ - dy, ay - y0 ], [ dy, y1 - ay ] ] ) {

			if ( p === 0 ) { if ( q < 0 ) ok = false; continue; }
			const r = q / p;
			if ( p < 0 ) { if ( r > t1 ) ok = false; else if ( r > t0 ) t0 = r; } else if ( r < t0 ) ok = false; else if ( r < t1 ) t1 = r;

		}

		if ( ! ok ) { piece = null; continue; }
		const a = [ ax + dx * t0, ay + dy * t0 ], b = [ ax + dx * t1, ay + dy * t1 ];
		if ( ! piece || t0 > 0 ) pieces.push( piece = [ a ] );
		piece.push( b );
		if ( t1 < 1 ) piece = null;

	}

	return pieces.filter( p => p.length >= 2 );

}

const dm = points => points.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] );

const inside = ( ring, x, y ) => {

	let hit = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

		const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ];
		if ( ( ay > y ) !== ( by > y ) && x < ax + ( y - ay ) / ( by - ay ) * ( bx - ax ) ) hit = ! hit;

	}

	return hit;

};

// How high a building is, or a part of one, as the map says (null: it doesn't). Its height is often measured from the
// air, and that can be from before it stood there: a tower of 35 floors 24 m high is as high as its floors then.
export function heightOf( p ) {

	const floors = Number.isFinite( p.num_floors ) ? p.num_floors * FLOOR + ( p.num_floors >= 1 ? 1 : 0 ) : null;
	if ( ! Number.isFinite( p.height ) ) return floors;
	return p.num_floors >= 8 && p.num_floors < 170 && p.height < p.num_floors * 2.2 ? floors : p.height;

}

// Whether a building, or a part of one, is a bridge's tower or pier.
const ofBridge = p => /^bridge/.test( p.class ?? '' ) || /\b(pylon|anchorage)s?\b/i.test( p[ '@name' ] ?? '' );

// A building mapped as parts is drawn as its parts, but mappers often draw only some of it that way: a
// tower's lift room, or two towers and not the three floors they stand on. What to draw of the
// whole outline then ({ ring, p, under: whether parts stand up out of it }), or null where its
// parts fill it. ( p: the building's, `parts`: [ ring, its own ] of each.)
export function leftOver( ring, p, parts ) {

	if ( ! parts.length ) return { ring, p, under: false };
	const area = Math.abs( area2( ring ) );
	const base = q => Number.isFinite( q.min_height ) ? q.min_height : Number.isFinite( q.min_floor ) ? q.min_floor * FLOOR : 0;
	const low = parts.filter( ( [ , q ] ) => base( q ) < 4 && ! q.is_underground && TYPICAL[ q.class ] !== 0 );
	let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
	for ( const [ x, y ] of ring ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
	const step = Math.max( 1.5, Math.sqrt( area / 500 ) );
	let all = 0, bare = 0;
	for ( let x = x0 + step / 2; x < x1; x += step ) for ( let y = y0 + step / 2; y < y1; y += step ) {

		if ( ! inside( ring, x, y ) ) continue;
		all ++;
		if ( ! low.some( ( [ r ] ) => inside( r, x, y ) ) ) bare ++;

	}

	const share = all ? bare / all : 0;
	if ( share < 0.1 || share * area < 25 ) return null;
	// How high: as the outline itself says. But that is often the whole building's highest point, and
	// where a good part of it is mapped the rest is the lower floors round it.
	const tops = low.map( ( [ , q ] ) => heightOf( q ) ).filter( v => v !== null ), highest = Math.max( 0, ...parts.map( ( [ , q ] ) => heightOf( q ) ?? 0 ) );
	const said = heightOf( p );
	let top = said;
	if ( said === null ? tops.length : share < 0.7 && said > 20 && said >= highest * 0.8 ) top = Math.min( 14, ...tops );
	// (A bridge's pylons rise off one block, as Sydney's do: it's as high as where they start.)
	const starts = parts.map( ( [ , q ] ) => base( q ) );
	if ( top !== null && ofBridge( p ) && Math.min( ...starts ) > 4 ) top = Math.min( top, ...starts );
	const rest = { ...p, height: top ?? undefined, num_floors: undefined };
	if ( top !== null && top < highest ) delete rest.roof_shape;
	// (A hand's width inside its outline: a part's wall along the same line isn't fought over.)
	return { ring: pullIn( ring, 0.12 ) ?? ring, p: rest, under: highest > ( top ?? 0 ) };

}

// Corners nearer than `least` m to the one before go, so a wall isn't cut into slivers.
function tidy( ring, least = 0.15 ) {

	const out = [];
	for ( const p of ring ) {

		const last = out[ out.length - 1 ];
		if ( ! last || Math.hypot( p[ 0 ] - last[ 0 ], p[ 1 ] - last[ 1 ] ) >= least ) out.push( p );

	}

	while ( out.length > 3 && Math.hypot( out[ 0 ][ 0 ] - out[ out.length - 1 ][ 0 ], out[ 0 ][ 1 ] - out[ out.length - 1 ][ 1 ] ) < least ) out.pop();
	return out;

}

// The map's layers a place is made from, and how far past its square (m) their shapes still count for anything.
const LAYERS = new Set( [ 'building', 'building_part', 'segment', 'infrastructure', 'land', 'land_cover', 'land_use', 'water' ] );
const PAST = { building: 10, building_part: 400, land: 100, land_use: 100 };
const STATION = /^(subway_station|railway_station|railway_halt)$/;
const TOWER = 'pylon';	// (a cableway's)

// lat, lon: the middle; half: the square's half side (m), or with none asked, `most` at the widest; decodeElevation( url ) -> { width, height,
// data } (RGBA bytes); progress( share, label ). Answers the city as loadCity gives it (the ground
// read: heights in m and each spot's kind), and how long each part took.
// For an area joined to one already built (the next square over, main.js's outskirts): `cos`, the
// first one's own east-west scale, so both lie on one flat map and their streets meet; and `shift`,
// how far the first one's ground was moved down ({ columns, rows, spacing, half, values, dx, dy }:
// its grid, and where its middle is from this one's, m), so the heights meet at the join.
// `facing`: the drive begins in the very middle, looking this way (degrees from north): famous-views.js.
// `region`: which part of the world its buildings are like (regions.js); null, as the first cities' are.
// `asItLies`: the ground keeps its own slopes, for work that's measured on it.
export async function buildPlace( { lat, lon, half: asked, most = Infinity, name = 'Somewhere', facing = null, decodeElevation, progress = () => {}, fetcher = fetch, cos = null, shift = null, region = PLAIN ? null : regionAt( lat, lon ), mapped = null, looks = null, site = readSite, asItLies = false } ) {

	const began = Date.now();
	const cos0 = cos ?? Math.cos( lat * Math.PI / 180 );
	// (A famous natural place's own country round it: wonders.js.)
	const wonder = shift && shift.wonder !== undefined ? wonderOf( shift.wonder ) : wonderAt( lat, lon, shift ? 3 : 1 ), town = inTown( wonder, lat, lon );
	const project = ( la, lo ) => [ ( lo - lon ) * Math.PI / 180 * R * cos0, ( la - lat ) * Math.PI / 180 * R ];
	// (Its streets are brought down out of the roofs the height map has: town-ground.js.)
	const radar = !! REGIONS[ region ]?.roofs && ! asItLies && ! wonder;
	const unproject = ( x, y ) => [ lat + y / R * 180 / Math.PI, lon + x / ( R * cos0 ) * 180 / Math.PI ];
	const parks = SKY_PARKS.filter( ( { from } ) => { const [ x, y ] = project( ...from ); return Math.hypot( x, y ) < ( asked ?? 1100 ) * 1.42 + 2600; } ).map( entry => layPark( entry, project ) );
	// The square's half side: as asked, or (below) by how built-up the place is.
	let half = asked ?? ( wonder?.drive ? 1400 : 1100 ), south, north, west, east;
	const frame = () => {

		south = lat - half / R * 180 / Math.PI; north = lat + half / R * 180 / Math.PI;
		west = lon - half / ( R * cos0 ) * 180 / Math.PI; east = lon + half / ( R * cos0 ) * 180 / Math.PI;

	};

	frame();
	const tileX = ( lo, z ) => ( lo + 180 ) / 360 * 2 ** z;
	const tileY = ( la, z ) => ( 1 - Math.asinh( Math.tan( la * Math.PI / 180 ) ) / Math.PI ) / 2 * 2 ** z;
	const lonOf = ( x, z ) => x / 2 ** z * 360 - 180;
	const latOf = ( y, z ) => Math.atan( Math.sinh( Math.PI * ( 1 - 2 * y / 2 ** z ) ) ) * 180 / Math.PI;
	// (`more`: so many metres further out on every side.)
	const tilesOver = ( z, more = 0 ) => {

		const list = [], dy = more / R * 180 / Math.PI, dx = dy / cos0;
		for ( let x = Math.floor( tileX( west - dx, z ) ); x <= Math.floor( tileX( east + dx, z ) ); x ++ ) for ( let y = Math.floor( tileY( north + dy, z ) ); y <= Math.floor( tileY( south - dy, z ) ); y ++ ) list.push( [ z, x, y ] );
		return list;

	};

	progress( 0.02, 'Finding the map' );
	const version = await release( fetcher );
	// A map tile, asked for once a build: the ones the buildings were counted on below are the same
	// ones they're read from.
	const tiles = new Map();
	const tileOf = ( theme, z, x, y ) => {

		const key = `${ theme }/${ z }/${ x }/${ y }`;
		if ( ! tiles.has( key ) ) tiles.set( key, steadily( () => archiveOf( version, theme ).getZxy( z, wrapX( x, z ), y ), { again: () => reopen( version, theme ) } ) );
		return tiles.get( key );

	};
	// (The other themes' directories, read while the buildings are counted.)
	for ( const theme of [ 'transportation', 'base' ] ) archiveOf( version, theme ).getHeader().catch( () => {} );
	// A small town gets a wider square than a city's middle: about 5,500 buildings' worth, from
	// 2.2 to 6 km across, by the most built-up of the nine map tiles around the spot. (Twice that took a
	// computer up to 20 s to shape in a suburb, before anyone could drive; the squares past its edge load as they're neared.)
	if ( ! asked && ! wonder?.drive ) try {

		const z = 14, x = Math.floor( tileX( lon, z ) ), y = Math.floor( tileY( lat, z ) );
		const counts = await Promise.all( [ - 1, 0, 1 ].flatMap( dx => [ - 1, 0, 1 ].map( async dy => {

			const tile = await tileOf( 'buildings', z, x + dx, y + dy );
			return tile?.data ? new VectorTile( new Pbf( new Uint8Array( tile.data ) ) ).layers.building?.length ?? 0 : 0;

		} ) ) );
		const side = 2 * Math.PI * R * cos0 / 2 ** z / 1000;
		const density = Math.max( 1, Math.max( ...counts ) / ( side * side ) );
		half = Math.min( most, Math.round( Math.max( 1100, Math.min( REGIONS[ region ]?.square ?? 3000, Math.sqrt( 5500 / density ) * 500 ) ) / 100 ) * 100 );
		frame();

	} catch { /* the usual size */ }

	// What of a map tile is kept: only what's looked at below. (A tile reaches far past the square, and a city's
	// trees, benches and houses out there, kept while it was built, took a phone's page to its limit.)
	const near = ( [ x, y ], by ) => Math.abs( x ) <= half + by && Math.abs( y ) <= half + by;
	const reaches = ( ring, by ) => {

		let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
		for ( const [ x, y ] of ring ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
		return x0 <= half + by && x1 >= - half - by && y0 <= half + by && y1 >= - half - by;

	};
	// (All the water, for its shores; a building past the edge only for its parts, and the parts of one that crosses it.)
	const wanted = ( layer, ring, p ) => PAST[ layer ] === undefined || !! p.has_parts || reaches( ring, PAST[ layer ] );
	// (Stations out there too, where a line in a tunnel goes, and a cableway's towers: it's drawn whole.)
	const wantedSpot = ( layer, at, p ) => layer === 'land' ? p.class === 'tree' && near( at, 1 ) : layer !== 'infrastructure' || near( at, 1 ) || p.class === TOWER || p.class === 'power_tower' && near( at, 900 ) || STATION.test( p.class ?? '' );
	// Each theme's layers, a tile at a time: features as [ kind of shape, rings or lines in m, properties ],
	// polygons cut to their own tile so the halves of one that crosses a tile's edge meet without overlap.
	async function read( theme, most, only = null ) {

		const header = await steadily( () => archiveOf( version, theme ).getHeader(), { again: () => reopen( version, theme ) } );
		const z = Math.min( header.maxZoom, most );
		const layers = {};
		let bytes = 0;
		// (Put together in the tiles' own order, not the one they came in: the same place each time.)
		const each = await Promise.all( ( only ?? tilesOver( z ) ).map( async ( [ , x, y ] ) => {

			const tile = await tileOf( theme, z, x, y ), layers = {};
			if ( ! tile?.data ) return layers;
			bytes += tile.data.byteLength;
			const vt = new VectorTile( new Pbf( new Uint8Array( tile.data ) ) );
			for ( const layer in vt.layers ) {

				if ( ! LAYERS.has( layer ) ) continue;
				const L = vt.layers[ layer ], E = L.extent;
				const toMetres = p => project( latOf( y + p.y / E, z ), lonOf( x + p.x / E, z ) );
				const [ bx0, by1 ] = project( latOf( y, z ), lonOf( x, z ) ), [ bx1, by0 ] = project( latOf( y + 1, z ), lonOf( x + 1, z ) );
				const into = layers[ layer ] ??= [];
				for ( let i = 0; i < L.length; i ++ ) {

					const f = L.feature( i );
					const shapes = f.loadGeometry().map( ring => ring.map( toMetres ) );
					if ( f.type === 3 ) {

						let last = null;
						for ( const ring of shapes ) {

							// (Closed rings come with their first point again. A hole is positive here, and comes after the ring it's
							// in: kept beside it, for a river's islands.)
							ring.pop();
							if ( ring.length < 3 ) continue;
							const hole = area2( ring ) > 0, cut = clipRing( ring, bx0, by0, bx1, by1 );
							if ( hole ) { if ( last && cut.length >= 3 ) ( last[ 3 ] ??= [] ).push( cut ); continue; }
							last = cut.length >= 3 && wanted( layer, cut, f.properties ) ? [ 3, cut, f.properties ] : null;
							if ( last ) into.push( last );

						}

					} else if ( f.type === 2 ) for ( const line of shapes ) for ( const piece of clipLine( line, bx0, by0, bx1, by1 ) ) into.push( [ 2, piece, f.properties ] );
					else for ( const [ p ] of shapes ) if ( p[ 0 ] >= bx0 && p[ 0 ] < bx1 && p[ 1 ] >= by0 && p[ 1 ] < by1 && wantedSpot( layer, p, f.properties ) ) into.push( [ 1, p, f.properties ] );

				}

			}

			return layers;

		} ) );
		for ( const own of each ) for ( const layer in own ) { const into = layers[ layer ] ??= []; for ( const feature of own[ layer ] ) into.push( feature ); }
		return { layers, bytes };

	}

	progress( 0.06, 'Reading the map' );
	const t0 = Date.now();
	const [ built, ways, base, elevation, photographed, recorded, kept, woods, laneOf, land, listed, crops ] = await Promise.all( [ read( 'buildings', 14 ), read( 'transportation', 14 ), read( 'base', 13 ), readElevation(), region ? realLooks( region, { south, north, west, east }, looks, site ) : null, region ? cityRecords( region, tilesOver( 14 ), site ) : null, region ? cityStreets( region, tilesOver( 14 ), site ) : null, region ? realTrees( region, { origin: [ lat, lon ], cos: cos0, size: [ 2 * half, 2 * half ] }, site ) : null, streetLanes( tilesOver( 14 ), site ), NO_LAND || mapped || wonder ? null : landHere(), wonder ? null : listedTrees( lat, lon, tilesOver( 14 ), site ), NO_LAND || mapped || wonder ? null : cropsHere() ] );
	const fetched = Date.now() - t0;
	if ( wonder?.own ) { const own = await wonderHeights( wonder, site ); elevation.at = own.at; }
	// (The famous road through it, drawn whole by drive-build.js: drive-roads.js.)
	const drive = wonder?.drive ? layRoad( await driveRoad( wonder, site ), wonder, [ lat, lon ], cos0 ) : null;
	// The airport, if there's one: its runways whole, and the lie of the land there (airfields.js).
	const airfield = hasAirfield( base.layers.infrastructure ) && ! wonder ? await findAirfield() : null;
	if ( airfield ) clearAirfield();
	// (The tiles themselves have been read.)
	tiles.clear();
	progress( MAP_HERE, 'Raising the buildings' );
	const inFrame = ( x, y ) => Math.abs( x ) <= half && Math.abs( y ) <= half;
	// The city's own records of the buildings here (records.js): which is whose, the height of one the map measured before
	// it stood there, and the ones it hasn't got.
	// (A building small enough to be only the canopy over a border's or a toll plaza's booths is one: a roof on posts, the lanes through under it.)
	const manned = ( base.layers.infrastructure ?? [] ).filter( ( [ type, , p ] ) => type === 1 && /^(border_control|toll_booth)$/.test( p.class ) ).map( ( [ , at ] ) => at );
	if ( manned.length > 2 ) for ( const [ type, ring, p ] of built.layers.building ?? [] ) if ( type === 3 && p.class !== 'roof' ) {

		const under = manned.filter( ( [ x, y ] ) => inside( ring, x, y ) ).length;
		if ( under > 2 && Math.abs( area2( ring ) ) < under * 220 ) p.class = 'roof';

	}

	const whole = photographed || recorded ? spotter( ( built.layers.building ?? [] ).map( ( [ , ring, p ] ) => [ ring, p.id ] ) ) : null, onRecord = new Map(), higher = new Map();
	for ( const r of recorded ?? [] ) {

		const at = ( [ x, y ] ) => project( latOf( y, 14 ), lonOf( x, 14 ) );
		if ( r.ring ) {

			const ring = r.ring.map( at ), id = `record:${ r.x.toFixed( 4 ) },${ r.y.toFixed( 4 ) }`;
			if ( area2( ring ) > 0 ) ring.reverse();
			( built.layers.building ??= [] ).push( [ 3, ring, { id, height: r.height } ] );
			onRecord.set( id, r );
			continue;

		}

		for ( const id of whole( ...at( [ r.x, r.y ] ) ) ) if ( ! onRecord.has( id ) ) { onRecord.set( id, r ); if ( r.height ) higher.set( id, r.height ); }

	}

	if ( higher.size ) for ( const [ , , p ] of built.layers.building ) if ( higher.has( p.id ) ) { p.height = higher.get( p.id ); delete p.num_floors; }

	// The famous landmarks here (icon-places.js): icons.js draws them, in place of what's mapped there.
	const icons = ICON_PLACES.filter( icon => upNow( icon ) ).map( icon => { const [ e, n ] = project( icon.lat, icon.lon ); return { ...icon, e, n }; } )
	// (Those just past the edge too: a building of theirs can have its middle in here.)
	// (A port's or a works' own ground goes on past its `reach`.)
	const landmarks = icons.filter( icon => Math.max( Math.abs( icon.e ), Math.abs( icon.n ) ) < half + Math.max( 300, icon.reach, ...( icon.works ?? [] ).flat().map( Math.abs ) ) );
	icons.splice( 0, icons.length, ...icons.filter( icon => inFrame( icon.e, icon.n ) ) );
	// (The houses the map hasn't got, in a town where whole blocks come empty: city-infill.js.)
	if ( REGIONS[ region ]?.infill ) {

		const own = icons_ => icons_.flatMap( icon => { const h = icon.heading * Math.PI / 180, to = ( x, z ) => [ icon.e + x * Math.sin( h ) + z * Math.cos( h ), icon.n + x * Math.cos( h ) - z * Math.sin( h ) ]; return [ ...Array.isArray( icon.clear?.[ 0 ] ) ? icon.clear : [ icon.clear ], ...icon.also ?? [], ...Array.isArray( icon.bare?.[ 0 ] ) ? icon.bare : [ icon.bare ] ].filter( Array.isArray ).map( ( [ x0, z0, x1, z1 ] ) => [ to( x0, z0 ), to( x1, z0 ), to( x1, z1 ), to( x0, z1 ) ] ); } );
		const sheets = layer => ( base.layers[ layer ] ?? [] ).filter( ( [ type, , p ] ) => type === 3 && ( layer === 'water' || keepsOff( p ) ) ).map( ( [ , ring ] ) => ring );
		const made = infill( {
			half, buildings: ( built.layers.building ?? [] ).map( ( [ , ring ] ) => ring ), open: [ ...sheets( 'land_use' ), ...sheets( 'water' ), ...sheets( 'infrastructure' ), ...own( landmarks ) ],
			roads: ( ways.layers.segment ?? [] ).filter( ( [ type, , p ] ) => type === 2 && p.subtype === 'road' && ! /is_tunnel/.test( p.road_flags ?? '' ) ).map( ( [ , line, p ] ) => [ line, p.class ] ),
			walls: ( base.layers.infrastructure ?? [] ).filter( ( [ type, , p ] ) => type === 2 && p.class === 'city_wall' ).map( ( [ , line ] ) => [ line, 2 ] ),
		}, REGIONS[ region ].infill );
		for ( const ring of made ) ( built.layers.building ??= [] ).push( [ 3, ring, { id: `infill:${ Math.round( ring[ 0 ][ 0 ] ) },${ Math.round( ring[ 0 ][ 1 ] ) }` } ] );

	}

	// Buildings: a building mapped as parts is drawn as its parts.
	const buildings = [], styles = region ? [] : STYLES, part_ = REGIONS[ region ];
	// (Whether houses of a style stand gable end to the street: where rows' ridges run along it, only the styles that say so.)
	const gableTo = style => part_.gables && ( ! part_.rows || part_.gables[ style ] );
	const styleIndex = name => { const i = styles.indexOf( name ); return i < 0 ? styles.push( name ) - 1 : i; };
	const records = new Map();	// a building's, by its entry: what the map said of it (pylons() wants to know)
	const homes = [];	// the houses' numbers: which way they face is worked out when the streets are in
	const walkups = [], fronted = frontStyles( region );	// and other old buildings', where their fronts have something on them (front-walls.js)
	// Where there are photos or records to go by: a building's own walls, a well-known one's own shape, what kind of
	// building each other one is, and its neighbourhood's ways for the rest.
	const known = photographed ? matchLooks( photographed, whole, project ) : null;
	const hoodAt = known?.hoodAt;	// (What a spot's neighbourhood does its own way: real-looks.js.)
	// (`yards`: a city, and `wharf`: a dock, whose port and works have buildings the map gives no use: sheds, and the tall ones silos, not flats.)
	// (And anywhere the open map has a works' or a port's ground: a nameless building there is a shed, not a house.)
	const grounds = part_?.yards || region ? ( base.layers.land_use ?? [] ).filter( ( [ type, , p ] ) => type === 3 && /^(industrial|port)$/.test( p.class ) ).map( ( [ , ring ] ) => [ ring, Math.min( ...ring.map( c => c[ 0 ] ) ), Math.max( ...ring.map( c => c[ 0 ] ) ) ] ) : [];
	for ( const icon of landmarks ) for ( const yard of icon.wharf ? icon.works : [] ) { const ring = yardOf( { heading: icon.heading, yard }, icon.e, icon.n ), east = ring.map( c => c[ 0 ] ); grounds.push( [ ring, Math.min( ...east ), Math.max( ...east ) ] ); }
	// (Its sports fields first: the hut in the middle of a running track, or a dugout on a pitch, isn't somebody's house.)
	const sports = playing(), onPlay = pitchTest( sports.pitches );
	const inWorks = grounds.length ? ( x, y ) => grounds.some( ( [ ring, west, east ] ) => x > west && x < east && inside( ring, x, y ) ) : null;
	// (And a school's or a hospital's ground: a nameless block there is more of it, not a row of shops or somebody's house.)
	const campuses = ( base.layers.land_use ?? [] ).filter( ( [ type, , p ] ) => type === 3 && isCampus( p ) ).map( ( [ , ring ] ) => Array.isArray( ring[ 0 ]?.[ 0 ] ) ? ring[ 0 ] : ring ).map( ring => [ ring, Math.min( ...ring.map( c => c[ 0 ] ) ), Math.max( ...ring.map( c => c[ 0 ] ) ) ] );
	const onCampus = ( x, y ) => campuses.some( ( [ ring, west, east ] ) => x > west && x < east && inside( ring, x, y ) );
	// (And the allotments: what stands on one is somebody's garden hut, whatever the map calls it or doesn't.)
	const plotted = region ? ( base.layers.land_use ?? [] ).filter( ( [ type, , p ] ) => type === 3 && p.class === 'allotments' ).map( ( [ , ring ] ) => [ ring, Math.min( ...ring.map( p => p[ 0 ] ) ), Math.max( ...ring.map( p => p[ 0 ] ) ) ] ) : [];
	const inPlots = plotted.length ? ( x, y ) => plotted.some( ( [ ring, west, east ] ) => x > west && x < east && inside( ring, x, y ) ) : null;
	// (And the pleasure piers: what's on one is a pavilion, an arcade or a kiosk, not flats.)
	const pleasure = region ? pleasurePiers( base.layers.infrastructure ?? [] ) : [];
	const low = TWO_FLOORS( lat, lon ), zaan = Math.abs( lat - 52.4735 ) < 0.03 && Math.abs( lon - 4.818 ) < 0.05 ? ( la, lo ) => la > 52.4695 && la < 52.4785 && lo > 4.8145 && lo < 4.8245 : null;
	const push = ( ring, p, part ) => {

		let cx = 0, cy = 0;
		for ( const q of ring ) { cx += q[ 0 ]; cy += q[ 1 ]; }
		cx /= ring.length; cy /= ring.length;
		if ( ! inFrame( cx, cy ) ) return;
		if ( landmarks.some( icon => partOf( icon, cx - icon.e, cy - icon.n, Math.abs( area2( ring ) ) ) ) ) return;
		ring = tidy( ring );
		const area = Math.abs( area2( ring ) );
		if ( ring.length < 3 || area < 4 ) return;
		if ( p.is_underground || area < 260 && ! p.class && onPlay( cx, cy ) ) return;
		let kind = p.class ?? '';
		const h = hash( String( p.id ?? `${ cx.toFixed( 1 ) },${ cy.toFixed( 1 ) }` ) );
		// (Where the map has no height: what's usual there for a building in town, and for one as big as a palace: `palaces`. A shop in an old town has the town's floors over it.)
		const common = kind === 'retail' && part_?.houses && part_.inTown ? undefined : TYPICAL[ kind ];
		const usual = part_?.typical && ! common && area > 45 && ( area > 260 || part_.inTown ) ? ( hoodAt?.( cx, cy )?.typical ?? part_.typical ) * ( area > 260 ? hoodAt?.( cx, cy )?.broad ?? part_.broad ?? 1 : 1 ) * ( part_.palaces && area > 2500 ? part_.palaces : 0.75 + ( h >>> 9 ) % 11 * 0.05 ) : null;
		// (`houses`: how tall a city's own houses are, where they're not the two floors usual elsewhere.)
		let top = heightOf( p ) ?? ( part_?.houses && area > 60 && /^(house|terrace|semidetached_house|detached|residential)$/.test( kind ) ? part_.houses * ( 0.85 + ( h >>> 9 ) % 7 * 0.05 ) : null ) ?? ( kind === 'school' ? part_?.schools : null ) ?? common ?? usual ?? TYPICAL[ kind ] ?? ( area < 60 ? 4 : area < 260 ? 7 : 10 );
		// (One the size of a kiosk, whatever it's called: a ticket booth or a carousel, not flats one room wide.)
		if ( ! part && area < 30 && heightOf( p ) === null ) top = Math.min( top, 4 );
		if ( ! part && area < 130 && ! OPEN_ROOF.test( kind ) && inPlots?.( cx, cy ) ) { kind = 'garden_hut'; top = Math.min( heightOf( p ) ?? 9, 2.3 + ( h >>> 9 ) % 5 * 0.12 + ( area > 40 ? 0.3 : 0 ) ); }
		// (Heights a computer guessed from above, which come with many decimals, make a city of terraces a storey or two too low: `short`.)
		if ( part_?.short && ! part && usual && top > 5.5 && top < usual && area > 60 && Math.abs( top * 20 - Math.round( top * 20 ) ) > 1e-3 ) top = usual;
		let floor = Number.isFinite( p.min_height ) ? p.min_height : Number.isFinite( p.min_floor ) ? p.min_floor * FLOOR : 0;
		const fact = known?.factOf( p.building_id ?? p.id ) ?? null;
		if ( fact?.h && ! part ) top = fact.h;
		else if ( ! part && heightOf( p ) === null ) top = known?.lookOf( p.id )?.[ 9 ] || top;
		// (In the close round a temple or a mosque they're low: icon-places.js's `low`.)
		const near = ! part && ! fact?.h && heightOf( p ) === null && landmarks.find( icon => icon.low && Math.hypot( cx - icon.e, cy - icon.n ) < icon.low[ 0 ] );
		if ( near ) top = Math.min( top, near.low[ 1 ] );
		// (And the roofs under a famous viewpoint stay under it.)
		const under = ! part && landmarks.find( icon => { if ( ! icon.below ) return false; const [ x, z ] = ownAxes( icon, cx - icon.e, cy - icon.n ), [ x0, z0, x1, z1 ] = icon.below; return x > x0 && x < x1 && z > z0 && z < z1; } );
		if ( under ) top = Math.min( top, floor + under.below[ 4 ] );
		if ( under?.cabins ) kind = 'lodge';
		const pier = pleasure.length && ! fact && ! OPEN_ROOF.test( kind ) ? pleasure.find( one => inside( one, cx, cy ) ) : null;
		if ( pier ) {

			// (The pier's own deck, where the map has that as a building: pier-decks-plan.js lays it, lower, and what stands on it comes down with it.)
			if ( area > 1500 && area > Math.abs( area2( pier ) ) * 0.5 ) return;
			const down = Math.min( floor, 7 );
			top = Math.min( floor - down + 11, heightOf( p ) === null ? floor - down + ( area < 60 ? 3.2 : area < 300 ? 5 : 7.5 ) : top - down );
			floor -= down;
			if ( floor < 0.5 ) { floor = 0; part = false; kind = 'pier_hall'; }

		}
		// (A roof on posts, with no walls: roofs-plan.js. One the map has a height for goes the way of the rest first: a station's hall may want it.)
		if ( region && ! part && top <= 0 && floor < 2.5 && OPEN_ROOF.test( kind ) ) { roofed.push( { ring, h, high: null } ); return; }
		if ( low && ! part && heightOf( p ) === null ) top = Math.min( top, 6 + h % 5 * 0.35 );
		if ( top <= 0 || top <= floor + 0.5 ) return;
		top = Math.min( top, 830 );
		const material = { brick: 'brick', glass: 'glass', stone: 'stone', metal: 'metal', wood: 'wood', concrete: '' }[ p.facade_material ] ?? '';
		const yard = ! part && ! kind && ! p.subtype && area > ( part_?.yards ? 60 : 12 ) && !! inWorks?.( cx, cy ), style = yard ? 'industrial' : styleOf( kind, p.subtype ?? ( ! part && ! kind && area > 90 && onCampus( cx, cy ) ? 'education' : '' ), material, top, area, h );
		if ( yard && top - floor > 24 && ( part_?.yards || area < 1200 ) ) kind = 'silo';
		else if ( yard && ! part_?.yards ) kind = 'industrial';
		if ( region ) { found.push( { ring, area, kind, subtype: p.subtype ?? '', material, top, floor, h, made: style, part, p, fact } ); return; }
		const tints = TINTS[ style ];
		const fill = /^#[0-9a-f]{6}$/i.test( p.facade_color ?? '' ) ? p.facade_color.toLowerCase() : tints ? tints[ h % tints.length ] : ( top > 40 ? TALL : LOW )[ h % ( top > 40 ? TALL : LOW ).length ];
		// A pitched roof where it's mapped, or on a house whose footprint is near enough a rectangle.
		let roof = 0;
		let shape = ROOF_SHAPES[ p.roof_shape ];
		if ( ! shape && p.roof_shape !== 'flat' && ( style === 'house_siding' || style === 'house_stucco' || ( style === 'shed' && h % 3 === 0 ) ) ) shape = ( h >>> 4 ) % 20 < 9 ? 'hipped' : 'gabled';
		// (A part's roof only as it's mapped: a church's spire, an old hotel's copper top.)
		if ( part ) shape = ROOF_SHAPES[ p.roof_shape ];
		if ( shape ) {

			const [ long, short, box ] = bounds( ring );
			if ( shape === 'dome' || area >= 0.72 * box ) {

				let high = Number.isFinite( p.roof_height ) ? p.roof_height : shape === 'dome' ? short * 0.5 : shape === 'skillion' ? Math.min( 2.5, short * 0.2 ) : Math.min( 4.5, short * 0.34 );
				high = Math.min( high, ( top - floor ) * ( part && Number.isFinite( p.roof_height ) ? 1 : 0.6 ) );
				roof = [ shape, Math.round( high * 10 ), /^#[0-9a-f]{6}$/i.test( p.roof_color ?? '' ) ? p.roof_color.toLowerCase() : ROOF_TINTS[ ( h >>> 8 ) % ROOF_TINTS.length ] ];
				void long;

			}

		}

		buildings.push( [ dm( ring ), Math.round( floor * 10 ), Math.round( top * 10 ), fill, STYLES.indexOf( style ), roof ] );
		records.set( buildings[ buildings.length - 1 ], { ring, area, top, p } );

	};

	const found = [], roofed = [];
	const partsOf = new Map();
	for ( const [ , ring, p ] of built.layers.building_part ?? [] ) {

		push( ring, p, true );
		if ( ! partsOf.has( p.building_id ) ) partsOf.set( p.building_id, [] );
		partsOf.get( p.building_id ).push( [ ring, p ] );

	}

	for ( const [ , ring, p ] of built.layers.building ?? [] ) {

		if ( ! p.has_parts ) { push( ring, p, false ); continue; }
		const rest = leftOver( ring, p, partsOf.get( p.id ) ?? [] );
		// (A palace's wings between its pavilions, `palaces`: as high as such buildings are there, not as its lowest porch.)
		if ( rest?.under && part_?.palaces && Math.abs( area2( ring ) ) > 2500 ) rest.p.height = Math.max( rest.p.height ?? 0, part_.typical * part_.palaces );
		if ( rest ) push( rest.ring, rest.p, rest.under );

	}

	// How much of a way a flag covers (0 to 1), from Overture's road_flags ([ { values, between } ]).
	const share = ( flags, flag ) => {

		if ( ! flags || ! flags.includes( flag ) ) return 0;
		try {

			let sum = 0;
			for ( const rule of JSON.parse( flags ) ) if ( rule.values?.includes( flag ) ) sum += rule.between ? rule.between[ 1 ] - rule.between[ 0 ] : 1;
			return Math.min( 1, sum );

		} catch { return 1; }

	};

	// (Those services-plan.js makes known for what they are: fire stations, schools, hospitals.)
	const serving = region && ! drive ? ( built.layers.building ?? [] ).filter( ( [ , , p ] ) => /^(fire_station|school|kindergarten|hospital)$/.test( p.class ?? '' ) && ! known?.replaced( p.id ) ).map( ( [ , ring, p ] ) => found.find( f => f.p.id === p.id && ! f.part ) ).filter( Boolean ).map( f => ( { ring: f.ring, area: f.area, top: f.top, p: f.p } ) ) : [];

	// Train sheds (sheds-plan.js): a station's outline with tracks through it is a roof on columns, and only what's round them a building.
	function overTheTracks() {

		const tracks = ( ways.layers.segment ?? [] ).filter( ( [ type, line, p ] ) => type === 2 && p.subtype === 'rail' && ! isIncline( p ) && ! /is_abandoned|is_disused/.test( p.rail_flags ?? '' ) && share( p.rail_flags, 'is_tunnel' ) < 0.3 && line.some( ( [ x, y ] ) => Math.abs( x ) < half + 300 && Math.abs( y ) < half + 300 ) );
		const upOn = p => share( p.rail_flags, 'is_bridge' ) >= 0.3, lines = tracks.filter( t => ! upOn( t[ 2 ] ) ).map( t => t[ 1 ] );
		// (Those up on a viaduct: their hall stands up there too, over a storey of arches. New York's and Chicago's have their own.)
		const lofty = elevatedAt( lat, lon ) ? [] : tracks.filter( t => upOn( t[ 2 ] ) && ! /tram|unknown/.test( t[ 2 ].class ?? '' ) ).map( t => t[ 1 ] );
		if ( ! lines.length && ! lofty.length ) return [];
		const stations = new Set( ( built.layers.building ?? [] ).filter( ( [ , , p ] ) => p.class === 'train_station' || p.class === 'transportation' || p.class === 'roof' ).map( ( [ , , p ] ) => p.id ) ), out = [], middle = ring => [ 0, 1 ].map( k => ring.reduce( ( sum, q ) => sum + q[ k ], 0 ) / ring.length );
		const plans = new Map();
		for ( const f of found ) if ( f.area >= 900 && ( /^(train_station|transportation|roof)$/.test( f.kind ) || stations.has( f.p.building_id ?? f.p.id ) ) && ! known?.replaced( f.p.id ) ) { const shape = f.p.roof_shape ?? '', high = heightOf( f.p ), up = lofty.length ? planShed( f.ring, lofty, { shape, high: high ? Math.max( 7, high - 7 ) : null } ) : null, low = lines.length ? planShed( f.ring, lines, { shape, high } ) : null, plan = up && ( ! low || up.left + up.right > low.left + low.right ) ? { ...up, raised: true } : low; if ( plan ) plans.set( f, { ...plan, outline: outlineOf( plan, 1 ) } ); }
		const of = f => f.p.building_id ?? f.p.id, wide = plan => Math.abs( area2( plan.outline ) );
		// (A whole one before its pieces, which it then has under it, unless they're each a hall and between them all of it.)
		for ( const f of [ ...plans.keys() ].sort( ( a, b ) => a.part - b.part || b.area - a.area ) ) {

			if ( ! found.includes( f ) ) continue;
			const plan = plans.get( f ), { outline } = plan, under = g => inside( outline, ...middle( g.ring ) );
			if ( plan.spots.filter( q => out.some( shed => inside( shed.outline, q[ 0 ], q[ 1 ] ) ) ).length > plan.spots.length * 0.4 ) { found.splice( found.indexOf( f ), 1 ); continue; }
			const own = found.filter( g => g !== f && of( g ) === of( f ) && g.area < f.area ), halls = own.filter( g => plans.has( g ) && inside( f.ring, ...middle( g.ring ) ) );
			const split = halls.reduce( ( sum, g ) => sum + wide( plans.get( g ) ), 0 ) > wide( plan ) * 0.6 && ! own.some( g => g.floor > 4 && g.area > 900 && under( g ) && ! halls.includes( g ) );
			// (Where the map has the rest of it in pieces, they're better than what's left of the outline.)
			const pieces = own.filter( g => g.floor < 3 && ! under( g ) );
			const solids = plan.solids.filter( ring => { const m = middle( ring ), at = [ m, ...ring.map( q => [ q[ 0 ] * 0.7 + m[ 0 ] * 0.3, q[ 1 ] * 0.7 + m[ 1 ] * 0.3 ] ) ]; return at.filter( q => pieces.some( g => inside( g.ring, ...q ) ) ).length < at.length * 0.5 && ! ( split && at.some( q => halls.some( g => inside( plans.get( g ).outline, ...q ) ) ) ); } );
			const more = solids.map( ring => ( { ...f, ring, area: Math.abs( area2( ring ) ), part: false, floor: 0, kind: 'train_station', top: Math.max( 9, Math.min( f.top, 22 ) ) } ) );
			found.splice( found.indexOf( f ), 1, ...more );
			if ( split ) continue;
			// (And the bits of roof the map has over it.)
			for ( let i = found.length - 1; i >= 0; i -- ) { const g = found[ i ]; if ( ( g.part || g.kind === 'roof' || g.kind === 'train_station' && ! solids.includes( g.ring ) ) && under( g ) && g.area < f.area ) found.splice( i, 1 ); }
			out.push( plan );
			// (And where its tracks run on through what's left, a lower roof over them.)
			if ( ! plan.raised ) for ( const g of more ) { const next = planShed( g.ring, lines, { shape: 'flat' } ); if ( ! next ) continue; found.splice( found.indexOf( g ), 1, ...next.solids.map( ring => ( { ...g, ring, area: Math.abs( area2( ring ) ) } ) ) ); out.push( { ...next, outline: outlineOf( next, 1 ) } ); }

		}
		// (No wall between two halls side by side.)
		for ( const shed of out ) { const [ x, y, ux, uy ] = shed.spots[ shed.spots.length >> 1 ]; shed.walls = [ shed.left + 5, - shed.right - 5 ].map( ( off, k ) => shed.walls[ k ] && ! out.some( other => other !== shed && inside( other.outline, x - uy * off, y + ux * off ) ) ); }
		return out;

	}

	// Stadiums and grandstands (stands-plan.js): rows of seats round their pitch, in place of a solid block over it.
	const stands = region && sports.pitches && ! drive ? seated() : [], sheds = region && ! drive ? overTheTracks() : [];
	for ( let i = found.length - 1; i >= 0; i -- ) { const f = found[ i ]; if ( ! f.part && f.floor < 2.5 && f.top < 17 && OPEN_ROOF.test( f.kind ) && ! known?.replaced( f.p.id ) ) { found.splice( i, 1 ); roofed.push( { ring: f.ring, h: f.h, high: f.top } ); } }
	function seated() {

		const middleOf = ring => ring.reduce( ( [ x, y ], q ) => [ x + q[ 0 ] / ring.length, y + q[ 1 ] / ring.length ], [ 0, 0 ] );
		const shapes = ( built.layers.building ?? [] ).filter( ( [ , ring, p ] ) => { const area = Math.abs( area2( ring ) ); if ( ! ( /^(stadium|grandstand|bleachers)$/.test( p.class ) || ! p.class && area > 9000 ) || p.is_underground || known?.replaced( p.id ) ) return false; const [ x, y ] = middleOf( ring ); return inFrame( x, y ) && ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n, area ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ); } )
			.map( ( [ , ring, p ] ) => ( { ring: tidy( ring ), id: p.id, kind: p.class ?? '', high: heightOf( p ), dome: p.roof_shape === 'dome' } ) );
		const list = planStands( shapes, sports.pitches, standZone( lat, lon ) ), ids = new Set( list.map( one => one.id ) );
		if ( ! list.length ) return list;
		for ( let i = found.length - 1; i >= 0; i -- ) {

			const f = found[ i ];
			if ( ids.has( f.p.id ) || ids.has( f.p.building_id ) ) { found.splice( i, 1 ); continue; }
			// (And the kiosks and boxes the map has in under its seats.)
			const [ x, y ] = middleOf( f.ring );
			if ( list.some( one => inside( one.ring, x, y ) && f.area < Math.abs( area2( one.ring ) ) * 0.3 ) ) found.splice( i, 1 );

		}
		return list;

	}

	// The storage tanks, silos, water towers, masts and lighthouses (works-plan.js), which works.js draws; what's thick enough to drive into
	// is a plain round building inside the model besides.
	const zone = zoneOf( lat, lon ), hallowed = region ? sacred() : [], worship = { shapes: [], list: [] };
	// (Those it has in parts: which building, and whose faith.)
	const holy = new Map();
	if ( region ) for ( const [ , , p ] of built.layers.building ?? [] ) if ( p.has_parts || partsOf.has( p.id ) ) { const faith = faithOf( p, zone ); if ( ( faith === 'church' || faith === 'mosque' ) && zone[ faith ] ) holy.set( p.id, [ faith, p ] ); }
	const mills = region ? milled() : [], standalone = region ? upright() : [], power = region ? electric() : null, station = region ? switchyards() : null;
	// Whether a spot's open ground: no landmark, runway or building there, or within `by` metres of it.
	function openGround() {

		const C = 40, cells = new Map(), key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C );
		for ( const { ring } of found ) {

			let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
			for ( const [ x, y ] of ring ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
			for ( let x = Math.floor( ( x0 - 2 ) / C ); x <= Math.floor( ( x1 + 2 ) / C ); x ++ ) for ( let y = Math.floor( ( y0 - 2 ) / C ); y <= Math.floor( ( y1 + 2 ) / C ); y ++ ) { const k = x * 65536 + y, list = cells.get( k ); if ( list ) list.push( ring ); else cells.set( k, [ ring ] ); }

		}

		const built = ( x, y ) => cells.get( key( x, y ) )?.some( ring => inside( ring, x, y ) );
		return ( x, y, by = 1 ) => ! built( x, y ) && ! built( x - by, y ) && ! built( x + by, y ) && ! built( x, y - by ) && ! built( x, y + by )
			&& ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ) && ! airfield?.test.on( x, y, 9 );

	}

	// (The old windmills, windmills-plan.js: each taken out of the buildings, and a plain round one put inside the model for a car to run into.)
	function milled() {

		const list = [], middleOf = ring => ring.reduce( ( [ x, y ], q ) => [ x + q[ 0 ] / ring.length, y + q[ 1 ] / ring.length ], [ 0, 0 ] );
		for ( let i = found.length - 1; i >= 0; i -- ) {

			const f = found[ i ];
			if ( f.part || f.floor > 0 || f.area > 420 || known?.replaced( f.p.id ) ) continue;
			const mill = millOf( f.ring, f.p, { lat, lon, high: heightOf( f.p ) } );
			if ( ! mill || Math.abs( mill.x ) > half || Math.abs( mill.y ) > half || landmarks.some( icon => partOf( icon, mill.x - icon.e, mill.y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], mill.x, mill.y ) ) ) continue;
			list.push( mill );
			if ( mill.keeps ) continue;
			found.splice( i, 1 );
			if ( f.p.has_parts || partsOf.has( f.p.id ) ) { for ( let k = found.length - 1; k >= 0; k -- ) if ( found[ k ].part && inside( f.ring, ...middleOf( found[ k ].ring ) ) ) { found.splice( k, 1 ); if ( k < i ) i --; } }

		}

		for ( const { kind, x, y, size, keeps } of list ) {

			const [ r, h ] = MILLS[ kind ].solid;
			if ( ! keeps ) push( Array.from( { length: 12 }, ( _, i ) => [ x + Math.cos( i / 6 * Math.PI ) * r * size, y - Math.sin( i / 6 * Math.PI ) * r * size ] ), { id: `windmill:${ Math.round( x ) },${ Math.round( y ) }`, class: 'tank', height: Math.round( h * size * 10 ) / 10, paint: 0x8a8272 }, false );

		}

		return list;

	}

	// (Electricity substations: grounds-plan.js. Their transformers are solid.)
	function switchyards() {

		if ( ! base.layers.infrastructure?.some( ( [ , , p ] ) => p.subtype === 'power' && p.class === 'substation' ) ) return null;
		const plan = planSubstations( base.layers.infrastructure, { half, free: openGround() } );
		for ( const [ ring, high ] of plan?.solids ?? [] ) push( ring, { id: `transformer:${ Math.round( ring[ 0 ][ 0 ] ) },${ Math.round( ring[ 0 ][ 1 ] ) }`, class: 'tank', height: high, paint: 0x8b9692 }, false );
		return plan;

	}

	// (Gravestones, off the paths and out of the ponds.)
	function bury( roads ) {

		if ( ! base.layers.land_use?.some( ( [ , , p ] ) => p.subtype === 'cemetery' || p.class === 'cemetery' || p.class === 'grave_yard' ) ) return [];
		const C = 12, cells = new Map(), clear = openGround(), { wet } = groundOf();
		for ( const [ line, width ] of roads ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

			const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, bx = line[ i + 2 ] / 10, by = line[ i + 3 ] / 10, n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 1.5 ) );
			for ( let k = 0; k <= n; k ++ ) { const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n, key = Math.floor( x / C ) * 65536 + Math.floor( y / C ), list = cells.get( key ); if ( list ) list.push( x, y, width / 2 ); else cells.set( key, [ x, y, width / 2 ] ); }

		}
		const paved = ( x, y, by ) => { const cx = Math.floor( x / C ), cy = Math.floor( y / C ); for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) { const list = cells.get( ( cx + a ) * 65536 + cy + b ); if ( list ) for ( let i = 0; i < list.length; i += 3 ) if ( Math.hypot( list[ i ] - x, list[ i + 1 ] - y ) < list[ i + 2 ] + by ) return true; } return false; };
		return planGraves( base.layers.land_use, { half, lat, lon, free: ( x, y, by ) => ! paved( x, y, by ) && ! wet( x, y ) && clear( x, y, by ) } );

	}

	// (Wind turbines, pylons and solar farms: power-plan.js.)
	function electric() {

		const plan = planPower( base.layers.infrastructure, { half, south: lat < 0, free: ( x, y ) => ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ) && ! airfield?.test.on( x, y, 9 ) } );
		if ( ! plan ) return null;
		// (A turbine's tower is solid.)
		for ( const [ x, y, hub, rotor ] of plan.turbines ) push( Array.from( { length: 8 }, ( _, i ) => [ x + Math.cos( i / 4 * Math.PI ) * rotor / 82 * 1.1, y - Math.sin( i / 4 * Math.PI ) * rotor / 82 * 1.1 ] ), { id: `turbine:${ Math.round( x ) },${ Math.round( y ) }`, class: 'tank', height: Math.round( hub * 0.8 ), paint: 0xf1f3f3 }, false );
		const dm = v => Math.round( v * 10 ), rad = v => Math.round( v * 100 ), pylon = ( [ x, y, high, turn ] ) => [ dm( x ), dm( y ), Math.round( high * 10 ) / 10, rad( turn ) ];
		return { turbines: plan.turbines.map( ( [ x, y, hub, rotor, pick ] ) => [ dm( x ), dm( y ), Math.round( hub ), Math.round( rotor ), pick % 997 ] ), pylons: plan.pylons.map( pylon ), spans: plan.spans.map( ( [ a, b ] ) => [ ...pylon( a ), ...pylon( b ) ] ), panels: plan.panels.flatMap( ( [ x, y ] ) => [ dm( x ), dm( y ) ] ), facing: rad( plan.panels[ 0 ]?.[ 2 ] ?? 0 ) };

	}

	// Churches, mosques and temples (worship-plan.js), each built its region's own way: taken out of the ordinary buildings here, and put
	// up once the streets are known (consecrate), so their fronts are on them. (One the map has in parts is as it's mapped.)
	function sacred() {

		const list = [];
		for ( let i = found.length - 1; i >= 0; i -- ) {

			const f = found[ i ];
			if ( f.part || f.floor > 0 || f.p.has_parts || partsOf.has( f.p.id ) || known?.replaced( f.p.id ) || ! ( f.p.subtype === 'religious' || /^(church|chapel|cathedral|mosque|temple|shrine|pagoda)$/.test( f.kind ) ) ) continue;
			if ( ! planWorship( f.ring, f.p, zone, { high: heightOf( f.p ) } ) ) continue;
			list.push( f ); found.splice( i, 1 );

		}
		// (One the map has twice stands once, where it was measured, under its name.)
		const pairs = twins( list ), gone = new Set( pairs.map( ( [ , other ] ) => other ) );
		for ( const [ keep, other ] of pairs ) list[ keep ] = { ...list[ keep ], p: { ...list[ other ].p, id: list[ other ].p.id } };
		return gone.size ? list.filter( ( f, i ) => ! gone.has( i ) ) : list;

	}

	// A part of a cathedral: its own stone, its windows, its bells, a dome where it has one.
	function blessed( { ring, top, floor, p }, [ faith, whole ], hex, roofHex ) {

		const r = Math.round, shape = ROOF_SHAPES[ p.roof_shape ] ?? null, [ , short ] = bounds( ring ), cap = p.roof_shape === 'onion' ? 'onion' : shape;
		const rise = ! shape ? 0 : Math.min( Number.isFinite( p.roof_height ) ? p.roof_height : shape === 'dome' ? short * 0.5 : short * 0.45, ( top - floor ) * ( Number.isFinite( p.roof_height ) ? 1 : 0.6 ) );
		const plan = planPart( ring, faith, zone, { id: hash( String( whole.id ) ), floor, top, rise, cap } );
		if ( ! plan ) return false;
		const text = c => `#${ c.toString( 16 ).padStart( 6, '0' ) }`, fill = hex( p.facade_color ) ?? hex( whole.facade_color ) ?? text( plan.wall ), own = roofHex( p.roof_color ) ?? roofHex( whole.roof_color ), eave = plan.bare ? Math.max( floor + 0.6, top - rise ) : top;
		buildings.push( [ dm( ring ), r( floor * 10 ), r( eave * 10 ), fill, styleIndex( 'plain' ), shape && ! plan.bare ? [ shape, r( rise * 10 ), own?.[ 0 ] === '#' ? own : text( plan.roof ), 0 ] : 0, - 1, { c: 1, k: wallOf( parseInt( fill.slice( 1 ), 16 ), faith, zone[ faith ] ) } ] );
		records.set( buildings[ buildings.length - 1 ], { ring, area: Math.abs( area2( ring ) ), top: eave, p } );
		if ( plan.bare && own?.[ 0 ] === '#' ) plan.things[ 0 ][ 8 ] = parseInt( own.slice( 1 ), 16 );
		if ( plan.things.length ) furnish( ring, plan.things );
		return true;

	}

	function furnish( ring, things ) {

		const r = Math.round;
		worship.list.push( [ dm( ring ), things.flatMap( ( [ shape, x, y, up, turn, sx, sy, sz, paint ] ) => {

			let k = worship.shapes.indexOf( shape );
			if ( k < 0 ) k = worship.shapes.push( shape ) - 1;
			return [ k, r( x * 10 ), r( y * 10 ), r( up * 100 ), r( turn * 1000 ), r( sx * 100 ), r( sy * 100 ), r( sz * 100 ), paint ];

		} ) ] );

	}

	function standsRecord() {

		const d = v => Math.round( v * 10 );
		return { rings: stands.map( one => dm( one.ring ) ), list: stands.map( ( { columns, high, depth, roof, colour, middle, ground, round } ) => ( { columns: columns.map( c => c && [ ...c.slice( 0, 8 ).map( d ), c[ 8 ] ] ), high: d( high ) / 10, depth: d( depth ) / 10, roof, colour, middle: middle.map( d ), ground: ground && ground.map( d ), round } ) ) };

	}

	function groundsRecord() {

		const d = v => Math.round( v * 10 ), h = v => Math.round( v * 100 );
		return { ...graves.length && { graves: graves.map( ( { style, list } ) => ( { style, list: list.map( ( v, i ) => i % 4 < 2 ? d( v ) : i % 4 === 2 ? h( v ) : v ) } ) ) }, ...station && { parts: station.parts.map( ( [ kind, x, y, turn, size ] ) => [ kind, d( x ), d( y ), h( turn ), h( size ) ] ), fences: station.fences.flatMap( ( [ x, y, turn, long ] ) => [ d( x ), d( y ), h( turn ), d( long ) ] ), rings: station.rings.map( dm ) } };

	}

	function consecrate( roads ) {

		const C = 50, cells = new Map();
		for ( const [ line, , cls ] of roads ) if ( cls !== 'path' ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

			const [ ax, ay, bx, by ] = [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10 ], n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 12 ) );
			for ( let k = 0; k <= n; k ++ ) { const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n, key = Math.floor( x / C ) * 65536 + Math.floor( y / C ), list = cells.get( key ); if ( list ) list.push( [ x, y ] ); else cells.set( key, [ [ x, y ] ] ); }

		}
		const street = ( x, y ) => { let best = 999; const cx = Math.floor( x / C ), cy = Math.floor( y / C ); for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const q of cells.get( ( cx + a ) * 65536 + cy + b ) ?? [] ) best = Math.min( best, Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) ); return best; };
		const hex = c => `#${ c.toString( 16 ).padStart( 6, '0' ) }`, r = Math.round;
		for ( const { ring, area, top, p } of hallowed ) {

			const plan = planWorship( ring, p, zone, { high: heightOf( p ), street } );
			if ( ! plan ) continue;
			plan.masses.forEach( ( [ ring_, floor, high, paint, roof ], i ) => {

				buildings.push( [ dm( ring_ ), i ? Math.max( 1, r( floor * 10 ) ) : 0, r( high * 10 ), hex( paint ), styleIndex( 'plain' ), roof ? [ roof[ 0 ], r( roof[ 1 ] * 10 ), hex( roof[ 2 ] ), 0 ] : 0, - 1, { c: roof?.[ 3 ] ? roof[ 3 ].map( v => r( v * 1000 ) / 1000 ) : 1, k: wallOf( paint, plan.kind, plan.style ) } ] );
				if ( ! i ) records.set( buildings[ buildings.length - 1 ], { ring, area, top, p } );

			} );
			furnish( ring, plan.things );

		}

	}

	function upright() {

		const cells = new Map(), CELL = 60;
		found.forEach( f => {

			let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
			for ( const [ x, y ] of f.ring ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
			for ( let x = Math.floor( x0 / CELL ); x <= Math.floor( x1 / CELL ); x ++ ) for ( let y = Math.floor( y0 / CELL ); y <= Math.floor( y1 / CELL ); y ++ ) { const key = x * 65536 + y, list = cells.get( key ); if ( list ) list.push( f ); else cells.set( key, [ f ] ); }

		} );
		const under = ( x, y ) => cells.get( Math.floor( x / CELL ) * 65536 + Math.floor( y / CELL ) )?.find( f => inside( f.ring, x, y ) ) ?? null;
		const free = ( x, y ) => ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ) && ! airfield?.test.on( x, y, 9 );
		const list = planWorks( base.layers.infrastructure, { half, americas: lon < - 30 && lon > - 170, free, bySight: ( x, y ) => landmarks.some( icon => Math.hypot( x - icon.e, y - icon.n ) < 250 ), inside: ( x, y ) => { const f = under( x, y ); return f && { area: f.area, high: f.top - f.floor }; } } );
		// (A lighthouse the map has as a building: the model stands in its place.)
		for ( let i = found.length - 1; i >= 0; i -- ) {

			const { ring, area, part, p, top } = found[ i ];
			if ( part || ! isLighthouse( p, area ) ) continue;
			const x = ring.reduce( ( sum, c ) => sum + c[ 0 ], 0 ) / ring.length, y = ring.reduce( ( sum, c ) => sum + c[ 1 ], 0 ) / ring.length, near = list.findIndex( w => w[ 0 ] === 'lighthouse' && Math.hypot( w[ 1 ] - x, w[ 2 ] - y ) < 40 );
			if ( near >= 0 ) list.splice( near, 1 );
			list.push( [ 'lighthouse', x, y, 3, Math.max( 8, Math.min( 75, heightOf( p ) ?? Math.max( 12, top ) ) ), hash( String( p.id ) ) ] );
			found.splice( i, 1 );

		}

		// (And a chimney: not a tower of windows.)
		for ( let i = found.length - 1; i >= 0; i -- ) {

			const { ring, area, part, p, top, floor } = found[ i ], tall = heightOf( p ) ?? 0;
			if ( part || floor > 0 || tall < 18 ) continue;
			const r = stackOf( ring, area, { ...p, '@name': p[ '@name' ] ?? ( /"primary":"[^"]/.test( p.names ?? '' ) ? 'named' : '' ) }, tall );
			if ( ! r ) continue;
			list.push( [ 'chimney', ring.reduce( ( sum, c ) => sum + c[ 0 ], 0 ) / ring.length, ring.reduce( ( sum, c ) => sum + c[ 1 ], 0 ) / ring.length, r, Math.min( 420, Math.max( tall, top ) ), hash( String( p.id ) ) ] );
			found.splice( i, 1 );

		}

		// (And silos: on a works' ground, or two and more side by side in the new world, where a round tower's nothing older.)
		{

			const drums = [], modern = lon < - 30 || lat < 0 && lon > 110;
			found.forEach( f => {

				if ( f.part || f.floor > 0 ) return;
				const tall = heightOf( f.p ) ?? 0, r = siloOf( f.ring, f.area, { ...f.p, '@name': f.p[ '@name' ] ?? ( /"primary":"[^"]/.test( f.p.names ?? '' ) ? 'named' : '' ) }, tall );
				if ( r ) drums.push( { f, r, tall, x: f.ring.reduce( ( sum, c ) => sum + c[ 0 ], 0 ) / f.ring.length, y: f.ring.reduce( ( sum, c ) => sum + c[ 1 ], 0 ) / f.ring.length } );

			} );
			for ( const d of drums ) {

				if ( ! inWorks?.( d.x, d.y ) && ! ( modern && drums.some( q => q !== d && Math.hypot( q.x - d.x, q.y - d.y ) < 45 ) ) ) continue;
				if ( ! list.some( w => Math.hypot( w[ 1 ] - d.x, w[ 2 ] - d.y ) < d.r ) ) list.push( [ 'silo', d.x, d.y, d.r, d.tall, hash( String( d.f.p.id ) ) ] );
				found.splice( found.indexOf( d.f ), 1 );

			}
			// (The plant's own tower beside them: bare walls, not somebody's windows.)
			const silos = list.filter( w => w[ 0 ] === 'silo' );
			for ( const f of silos.length ? found : [] ) if ( ! f.part && /^(|silo)$/.test( f.kind ?? '' ) && ! f.subtype && ! ( f.p.num_floors > 0 ) && f.area < 160 && f.top - f.floor > 12 && f.top - f.floor > Math.sqrt( f.area ) * 1.6 && silos.some( w => Math.hypot( w[ 1 ] - f.ring[ 0 ][ 0 ], w[ 2 ] - f.ring[ 0 ][ 1 ] ) < 45 ) ) { f.kind = 'industrial'; f.made = 'industrial'; }

		}

		// (And a fair's helter-skelter, which is a tower with a slide round it.)
		for ( let i = found.length - 1; i >= 0; i -- ) {

			const { ring, area, p } = found[ i ];
			if ( area > 220 || ! /helter[ -]?skelter/i.test( `${ p[ '@name' ] ?? '' } ${ p.names ?? '' }` ) ) continue;
			list.push( [ 'helter', ring.reduce( ( sum, c ) => sum + c[ 0 ], 0 ) / ring.length, ring.reduce( ( sum, c ) => sum + c[ 1 ], 0 ) / ring.length, 4.4, 15, hash( String( p.id ) ) ] );
			found.splice( i, 1 );

		}

		const round = ( x, y, r ) => Array.from( { length: 16 }, ( _, i ) => [ x + Math.cos( i / 8 * Math.PI ) * r, y - Math.sin( i / 8 * Math.PI ) * r ] );
		for ( const [ kind, x, y, r, h, pick ] of list ) {

			const wide = Math.min( 1.5, Math.max( 0.6, ( h / 36 ) ** 0.6 ) ), solid = { tank: [ r - 0.04, h ], silo: [ r - 0.04, h ], waterball: [ 1.5 * wide, h * 0.68 ], waterbowl: [ 2.2 * wide, h * 0.62 ], cooling: [ r * 0.5, h * 0.86 ], gasholder: [ r * 0.93, h * 0.42 ], helter: [ 2.3, h * 0.72 ], lookoutstone: [ 1.6, h * 0.8 ], lookoutwood: [ 2.6 * Math.min( 1.5, Math.max( 0.6, ( h / 12 ) ** 0.6 ) ), 0.4 ], lookoutsteel: [ 3 * Math.min( 1.5, Math.max( 0.6, ( h / 28 ) ** 0.6 ) ), 0.4 ], chimney: [ r * 0.6, h * 0.97 ], lighthouse: [ 1.65 * Math.min( 1.5, Math.max( 0.6, ( h / 18 ) ** 0.6 ) ), h * 0.76 ] }[ kind ];
			if ( ! solid ) continue;
			let own = under( x, y );
			// (A cooling tower or a gasholder the map has as a building: the model stands in its place.)
			if ( own && /^(cooling|gasholder)$/.test( kind ) ) { found.splice( found.indexOf( own ), 1 ); own = null; }
			// (One that's a building on the map already goes on being it, painted as the model is.)
			if ( own && kind !== 'lighthouse' ) { own.kind = 'tank'; own.p = { ...own.p, paint: paintOf( kind, x, y, pick ) }; continue; }
			push( round( x, y, solid[ 0 ] ), { id: `works:${ Math.round( x ) },${ Math.round( y ) }`, class: 'tank', height: Math.round( solid[ 1 ] * 10 ) / 10, paint: kind === 'cooling' ? 0x77756e : kind === 'gasholder' ? 0x5c7468 : kind === 'helter' ? 0xc8372c : /^(waterbowl|chimney|lookout\w+)$/.test( kind ) ? 0xc9c5ba : paintOf( kind, x, y, pick ) }, false );

		}

		// (An oil refinery's towers and pipes, refinery-plan.js: on open ground, or where the map has only a nameless block.)
		const nameless = f => ! f.part && ! f.p[ '@name' ] && ! /"primary":"[^"]/.test( f.p.names ?? '' ) && /^(|industrial|outbuilding|service)$/.test( f.p.class ?? '' );
		const oilYards = ( base.layers.land_use ?? [] ).filter( ( [ type, , p ] ) => type === 3 && isOilYard( p ) ).map( ( [ , ring ] ) => ring );
		// (Its round buildings are tanks too, and its sheds aren't houses.)
		if ( oilYards.length ) for ( const f of found ) {

			if ( f.kind === 'tank' || ! nameless( f ) ) continue;
			const x = f.ring.reduce( ( sum, c ) => sum + c[ 0 ], 0 ) / f.ring.length, y = f.ring.reduce( ( sum, c ) => sum + c[ 1 ], 0 ) / f.ring.length;
			if ( ! oilYards.some( ring => inside( ring, x, y ) ) ) continue;
			const r = siloOf( f.ring, f.area ), pick = hash( String( f.p.id ) );
			if ( r ) { const h = heightOf( f.p ) ?? Math.max( 5, Math.min( 15, r * 0.95 ) ); f.kind = 'tank'; f.top = f.floor + h; f.p = { ...f.p, height: h, paint: paintOf( 'tank', x, y, pick ) }; list.push( [ 'tank', x, y, r, h, pick ] ); } else if ( f.area < 2500 ) { f.kind = f.made = 'industrial'; f.p = { ...f.p, class: 'industrial' }; }

		}

		const refineries = ( base.layers.land_use ?? [] ).filter( ( [ type, ring, p ] ) => type === 3 && isRefinery( p ) && ring.some( q => Math.abs( q[ 0 ] ) < half * 3 && Math.abs( q[ 1 ] ) < half * 3 ) ).map( ( [ , ring ] ) => ring );
		if ( refineries.length ) {

			const lakes = ( base.layers.water ?? [] ).filter( ( [ type, ring ] ) => type === 3 && ring.length > 2 ).map( ( [ , ring ] ) => ring );
			const { units, gone } = planRefineries( refineries, {
				half, lines: ( ways.layers.segment ?? [] ).filter( ( [ type, , p ] ) => type === 2 && ( p.subtype === 'rail' || ! /^(footway|path|steps|cycleway|bridleway)$/.test( p.class ?? '' ) ) ).map( ( [ , line ] ) => line ),
				tanks: list.filter( w => ! /^(floodlight|beacon|siren)$/.test( w[ 0 ] ) ).map( ( [ , x, y, r ] ) => [ x, y, r ] ), free: ( x, y ) => free( x, y ) && ! lakes.some( ring => inside( ring, x, y ) ),
				buildings: found.map( f => ( { f, ring: f.ring, area: f.area, plain: f.kind !== 'tank' && nameless( f ) } ) ),
			} );
			for ( const { f } of gone ) found.splice( found.indexOf( f ), 1 );
			for ( const { kind, x, y, heading, pick } of units ) {

				const [ long, broad, h ] = UNITS[ kind ], s = Math.sin( heading ), c = Math.cos( heading ), id = `works:${ Math.round( x ) },${ Math.round( y ) }`;
				// (Its own measures: along it, and to its left, which is the model's x.)
				const at = ( along, left ) => [ x + s * along - c * left, y + c * along + s * left ];
				list.push( [ kind, x, y, 1, h, pick, Math.round( heading * 100 ) ] );
				push( [ [ 1, 1 ], [ 1, - 1 ], [ - 1, - 1 ], [ - 1, 1 ] ].map( ( [ a, b ] ) => at( a * ( long / 2 - 0.1 ), b * ( broad / 2 - 0.1 ) ) ), { id, class: 'tank', height: 0.4, paint: 0xb3afa4 }, false );
				SOLIDS[ kind ].forEach( ( [ left, along, r, tall ], i ) => push( round( ...at( along, left ), r ), { id: `${ id }:${ i }`, class: 'tank', height: tall, paint: 0xc3c9cb }, false ) );

			}

		}

		return list;

	}

	if ( region ) dress();

	// Each building's look, for its part of the world: houses that share a wall are a row (a terrace),
	// alike where rows there are, their roofs' ridges along the street and not into the wall next door.
	function dress() {

		const C = 20, cells = new Map(), row = found.map( ( _, i ) => i ), party = found.map( () => null );
		const root = i => row[ i ] === i ? i : row[ i ] = root( row[ i ] );
		found.forEach( ( { ring, area, part, floor }, i ) => {

			if ( part || floor > 0 || area > 900 ) return;
			for ( let k = 0; k < ring.length; k ++ ) {

				const a = ring[ k ], b = ring[ ( k + 1 ) % ring.length ], length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
				if ( length < 2.5 ) continue;
				const edge = { i, a, b, length, ux: ( b[ 0 ] - a[ 0 ] ) / length, uy: ( b[ 1 ] - a[ 1 ] ) / length };
				const cx = Math.floor( ( a[ 0 ] + b[ 0 ] ) / 2 / C ), cy = Math.floor( ( a[ 1 ] + b[ 1 ] ) / 2 / C );
				for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const o of cells.get( ( cx + dx ) * 4096 + cy + dy ) ?? [] ) {

					if ( o.i === i || edge.ux * o.ux + edge.uy * o.uy > - 0.985 ) continue;
					if ( Math.abs( ( o.a[ 0 ] - a[ 0 ] ) * edge.uy - ( o.a[ 1 ] - a[ 1 ] ) * edge.ux ) > 0.5 || Math.abs( ( o.b[ 0 ] - a[ 0 ] ) * edge.uy - ( o.b[ 1 ] - a[ 1 ] ) * edge.ux ) > 0.5 ) continue;
					const s = ( o.b[ 0 ] - a[ 0 ] ) * edge.ux + ( o.b[ 1 ] - a[ 1 ] ) * edge.uy, e = ( o.a[ 0 ] - a[ 0 ] ) * edge.ux + ( o.a[ 1 ] - a[ 1 ] ) * edge.uy;
					const shared = Math.min( length, Math.max( s, e ) ) - Math.max( 0, Math.min( s, e ) );
					if ( shared < Math.min( 2.5, length * 0.5 ) ) continue;
					row[ root( i ) ] = root( o.i );
					for ( const [ n, t ] of [ [ i, edge ], [ o.i, o ] ] ) if ( ! party[ n ] || party[ n ].length < t.length ) party[ n ] = t;

				}

				const key = cx * 4096 + cy;
				if ( ! cells.has( key ) ) cells.set( key, [] );
				cells.get( key ).push( edge );

			}

		} );
		const hex = c => /^#[0-9a-f]{6}$/i.test( c ?? '' ) ? calmed( c.toLowerCase() ) : null;
		// (A French roof mapped as blue is slate or zinc; one mapped as green, anywhere in Europe, is old copper.)
		const roofHex = c => {

			const own = hex( c );
			if ( ! own || ! european( region ) ) return own;
			const [ r, g, b ] = [ 1, 3, 5 ].map( i => parseInt( own.slice( i, i + 2 ), 16 ) );
			if ( g > r + 24 && g > b + 14 ) return '#86a898';
			// (And one mapped as plain red is clay tiles.)
			if ( r > 120 && g < r * 0.45 && b < r * 0.45 ) return [ '#a65f45', '#b06a4c', '#9c5a45' ][ ( r + g + b ) % 3 ];
			return /^(paris|france)$/.test( region ) && b > g + 20 && b > r + 20 ? '#59626c' : own;

		};
		const ofRow = new Map();
		if ( onRecord.size ) found.forEach( ( { p }, i ) => { const record = party[ i ] && onRecord.get( p.building_id ?? p.id ); if ( record?.style && ! ofRow.has( root( i ) ) ) ofRow.set( root( i ), { ...record, roof: 1 } ); } );
		found.forEach( ( { ring, area, kind, subtype, material, top, floor, h, made, part, p, fact }, i ) => {

			const whose = p.building_id ?? p.id, mine = known?.lookOf( whose ) ?? null;
			if ( known?.replaced( whose ) ) return;
			if ( mine || known && part && floor > 60 && area < 30 ) {

				ownLook( { ring, area, top, floor, h, part, p, hex, roofHex, fact }, mine );
				return;

			}

			// (What nobody keeps a record of, in a city that keeps them: a wing at the back of a row, as the row is; or a yard's shed.)
			const wall = party[ i ], record = onRecord.get( whose ) ?? ( wall && ofRow.get( root( i ) ) || null );
			// (But not in the middle of Tokyo, where it's a kiosk, a station's way in or a small shop.)
			const local = fact?.look ?? known?.hoodAt( ring[ 0 ][ 0 ], ring[ 0 ][ 1 ] ) ?? null;
			if ( recorded?.length && ! record && ! part && area < 60 && top < 6 && ! ( japanese( region ) && local?.homes === false ) ) made = 'shed';
			const look = lookOf( region, { record, local, made, kind, subtype, material, top, area, h, row: found[ root( i ) ].h, colour: hex( p.facade_color ), seen: known?.colourOf( whose ) ?? null, joined: !! wall } );
			if ( ! record && ! mine ) Object.assign( look, airside( ring, area, h ) );
			// (A canyon park's shops and cafés: dark boards under a green roof.)
			if ( kind === 'lodge' ) Object.assign( look, { style: 'house_siding', house: true, sheen: null, colour: [ '#6b4d35', '#77573c', '#5f4531' ][ h % 3 ], pitched: [ 'gabled', 0.5, '#46574a' ] } );
			// (A pleasure pier's pavilions: white and ice-cream colours, a dome on a small square one, a low roof of green copper or lead round the rest.)
			if ( kind === 'pier_hall' ) {

				const [ long_, short_, box_ ] = bounds( ring );
				Object.assign( look, { style: 'house_siding', house: false, sheen: null, colour: hex( p.facade_color ) ?? [ '#f4f1e8', '#f1e8d2', '#dfeaea', '#f3dcd4', '#f4f1e8', '#e3ecd9' ][ ( h >>> 3 ) % 6 ], pitched: [ area < 420 && area > 14 && long_ < short_ * 1.35 && area > box_ * 0.7 ? 'dome' : 'hipped', 0.5, [ '#7fa596', '#8a9aa0', '#a4553a', '#7fa596' ][ ( h >>> 7 ) % 4 ] ] } );

			}

			// (An allotment's hut: boards in the colours people paint them, under felt or tiles.)
			if ( kind === 'garden_hut' ) Object.assign( look, { style: 'house_siding', house: true, sheen: null, colour: hex( p.facade_color ) ?? [ '#7a5a3c', '#8a6a48', '#4f6a4a', '#8c3f30', '#d8cfb8', '#b9b4a4', '#5d6f7c', '#a98a5e' ][ ( h >>> 3 ) % 8 ], pitched: [ 'gabled', 0.42, [ '#4a4a4c', '#8a4634', '#5b5349', '#3f4a40' ][ ( h >>> 7 ) % 4 ] ] } );
			// (The Zaan's old villages, workshops under the mills and all: boards painted green, white along the edges, under orange tiles.)
			if ( zaan && ! part && area < 900 && top < 13 && zaan( ...unproject( ring[ 0 ][ 0 ], ring[ 0 ][ 1 ] ) ) ) Object.assign( look, { style: 'house_siding', house: true, sheen: null, colour: hex( p.facade_color ) ?? [ '#547f70', '#466f60', '#5f8a79', '#3f6156', '#58785f', '#4a4843' ][ ( h >>> 3 ) % 6 ], pitched: [ 'gabled', 0.75, [ '#a4553a', '#b0603f', '#8f4a36' ][ ( h >>> 7 ) % 3 ] ] } );
			// (The parts of a palace there, its corner tower too, are all of one stone, and none a tower block.)
			if ( region === 'paris' && part && top < 60 && /^(tower_white|slabs|concrete_office|haussmann|shuttered)$/.test( look.style ) ) { look.style = 'haussmann'; look.colour = hex( p.facade_color ) ?? [ '#e8dcc3', '#e3d5b9', '#e6dac6' ][ hash( String( p.building_id ?? '' ) ) % 3 ]; }
			// (Tall, thin and on its own, in Paris: a monument's pillar, the Alexandre III bridge's, not a house one room wide.)
			if ( region === 'paris' && ! part && ! wall && area < 80 && top - floor > 13 ) { look.style = 'plain'; look.colour = '#d8ccb2'; look.pitched = null; }
			// (And in any old town of Europe's: a church's tower or a gate's, not a block of flats.)
			else if ( european( region ) && region !== 'london' && ( ! wall || top - floor > 32 ) && area < 170 && top - floor > 20 && top - floor > 2.2 * Math.sqrt( area ) && /^(glass|tower|slabs|balcony|concrete|ribbon|mies)/.test( look.style ) ) { look.style = 'plain'; look.colour = hex( p.facade_color ) ?? [ '#cbbd9d', '#bbae92', '#d4c8ad' ][ hash( String( whose ) ) % 3 ]; look.pitched = null; }
			// (Little and by itself beside one of its great buildings: a lodge or a ticket office of the same stone, not a cottage.)
			else if ( european( region ) && ! part_.attics && ! part_.cottages && ( look.house || /^house_/.test( look.style ) ) && ! part && area < ( wall ? 60 : 200 ) && top < 8.5 && landmarks.some( icon => Math.hypot( ring[ 0 ][ 0 ] - icon.e, ring[ 0 ][ 1 ] - icon.n ) < 90 + Math.max( ...icon.size ?? [ 60 ] ) / 2 ) ) { look.style = 'plain'; look.colour = hex( p.facade_color ) ?? [ '#cfc4a8', '#c4bca8', '#d6cdb6' ][ h % 3 ]; look.pitched = [ 'hipped', 0.42, '#6a6f73' ]; look.house = false; top = floor + Math.min( top - floor, 4.4 ); }
			// (Round a race track: pits, garages, stands and stores, whatever its villages' houses are like.)
			if ( wonder?.drive === 'race' && ( area > 350 || drive.near( ring[ 0 ][ 0 ], ring[ 0 ][ 1 ], 70 ) ) ) { look.style = 'industrial'; look.house = false; look.pitched = null; look.colour = [ '#d9dbdb', '#c9cdce', '#e4e4e0', '#b9bfc2' ][ hash( String( whose ) ) % 4 ]; }
			// (A grain elevator's silos and its headhouse: bare concrete, however high.)
			if ( kind === 'tank' ) Object.assign( look, { style: 'plain', house: false, pitched: null, sheen: null, colour: `#${ ( p.paint ?? 0xe4e5e1 ).toString( 16 ).padStart( 6, '0' ) }` } );
			if ( kind === 'silo' && ! record && ! mine ) Object.assign( look, { style: 'plain', house: false, pitched: null, sheen: null, colour: SILOS[ hash( String( Math.round( ring[ 0 ][ 0 ] / 200 ) ) ) % SILOS.length ] } );
			// (A village's school: white plaster under a low tin roof, `schools`.)
			if ( part_?.schools && kind === 'school' && ! part && ! mine ) Object.assign( look, { style: 'house_stucco', house: false, pitched: [ 'hipped', 0.42, '#9a5a45' ], sheen: null, colour: '#f3efe6' } );
			if ( holy.has( whose ) && blessed( { ring, top, floor, p }, holy.get( whose ), hex, roofHex ) ) return;
			const tints = TINTS[ look.style ];
			const fill = look.colour ?? hex( p.facade_color ) ?? ( tints ? tints[ h % tints.length ] : ( top > 40 ? TALL : LOW )[ h % ( top > 40 ? TALL : LOW ).length ] );
			// (Its glass, and its floors as many as it has.)
			const own = kind === 'pier_hall' ? { y: 1 } : look.sheen || record?.floor ? { ...look.sheen && { g: Object.keys( GLASSES ).indexOf( look.sheen ) + 1 }, ...record?.floor && { f: record.floor, r: 1 } } : null;
			let roof = 0, crown = top;
			let shape = p.roof_shape === 'mansard' ? 'mansard' : ROOF_SHAPES[ p.roof_shape ], pitch = 0.7, colour = roofHex( p.roof_color ) ?? ROOF_TINTS[ ( h >>> 8 ) % ROOF_TINTS.length ];
			if ( look.pitched && p.roof_shape !== 'flat' ) { shape ??= look.pitched[ 0 ]; pitch = look.pitched[ 1 ]; colour = roofHex( p.roof_color ) ?? look.pitched[ 2 ]; }
			if ( ! look.pitched && ! shape && made === 'shed' && h % 3 === 0 ) shape = 'gabled';
			if ( part && shape !== 'mansard' ) shape = ROOF_SHAPES[ p.roof_shape ];
			// (As it's been measured: flat, or its ridge along the building or across it, or a hip, and how far it rises.)
			const measured = ! part && Array.isArray( fact?.roof ) ? fact.roof : null;
			if ( measured && ( look.house || shape || area < 260 ) ) { shape = measured[ 1 ] ? 'hipped' : 'gabled'; if ( ! look.pitched ) colour = ROOF_TINTS[ ( h >>> 8 ) % ROOF_TINTS.length ]; }
			else if ( ! part && fact?.roof === 1 && ! ROOF_SHAPES[ p.roof_shape ] ) shape = null;
			if ( shape ) {

				let [ , short, box ] = bounds( ring ), turn = measured?.[ 0 ] ?? 0;
				if ( shape === 'gabled' || shape === 'hipped' ) {

					// (A row's: across from party wall to party wall, so the span is front to back.)
					if ( wall && area < 320 && ! gableTo( look.style ) ) {

						let u0 = Infinity, u1 = - Infinity, v0 = Infinity, v1 = - Infinity;
						for ( const [ x, y ] of ring ) { const u = x * wall.ux + y * wall.uy, v = - x * wall.uy + y * wall.ux; u0 = Math.min( u0, u ); u1 = Math.max( u1, u ); v0 = Math.min( v0, v ); v1 = Math.max( v1, v ); }
						turn = u1 - u0 > v1 - v0 ? 2 : 1;
						short = u1 - u0;
						shape = 'gabled';

					}
					// (A hip over a whole block's courtyards would be a great tent: it goes round the edge.)
					if ( area < 0.72 * box || short > 17 && ! part ) shape = part ? null : 'skirt'; else if ( shape === 'hipped' && short > 55 ) shape = 'tent';

				}
				// (Too wide for a roof of tiles round it to be more than a rim: flat, as such blocks are.)
				// (`lodges`: a mountain village pitches even its wide hotels round the edge.)
				if ( shape === 'skirt' && short > 26 && ! part_.lodges && kind !== 'pier_hall' && ! ROOF_SHAPES[ p.roof_shape ] ) shape = null;
				const tent = shape === 'tent';
				if ( tent ) shape = 'skirt';
				if ( shape === 'mansard' && ( top - floor < 9 || colour[ 0 ] === '#' && ! roofHex( p.roof_color ) && region !== 'paris' && region !== 'france' ) ) { shape = 'hipped'; if ( area < 0.72 * box ) shape = 'skirt'; }
				let high = ! shape ? 0 : shape === 'mansard' ? 3 : shape === 'skirt' ? Math.min( part_.lodges ? 6 : 3.8, pitch * Math.min( part_.lodges ? 9 : 5, short * 0.42 ) ) : Number.isFinite( p.roof_height ) ? p.roof_height : shape === 'dome' ? short * 0.5 : shape === 'skillion' ? Math.min( 2.5, short * 0.2 ) : Math.min( 6, short * 0.5 * pitch );
				if ( tent ) high = Math.min( 7, p.roof_height || 5 );
				if ( measured && ( shape === 'gabled' || shape === 'hipped' ) ) high = measured[ 2 ];
				// (`attics`: an old town of tall steep roofs, whose floors on the map are those under the eaves.)
				if ( part_.attics && ! part && ! fact?.h && ! Number.isFinite( p.height ) && Number.isFinite( p.num_floors ) && ( shape === 'gabled' || shape === 'hipped' ) && area >= 0.72 * box ) { high = Math.min( 9, short * 0.5 * pitch ); crown = top + high; }
				else high = Math.min( high, ( top - floor ) * ( part && Number.isFinite( p.roof_height ) ? 1 : 0.55 ) );
				if ( shape && ( shape === 'dome' || shape === 'skirt' || shape === 'mansard' || area >= 0.72 * box ) ) roof = [ shape, Math.round( high * 10 ), shape === 'mansard' ? ( colour === 'zinc' || colour === 'slate' ? colour : h % 3 ? 'zinc' : 'slate' ) : colour[ 0 ] === '#' ? colour : '#5a5f66', turn, pitch ];

			}

			if ( look.house && ! part ) homes.push( buildings.length );
			else if ( fronted.has( look.style ) && ! part && ! ( floor > 0 ) ) walkups.push( buildings.length );
			if ( stepped( fact, { ring, area, top, p, part, floor }, fill, styleIndex( look.style ), own ) ) return;
			// A tall block of the old rules, stepped in toward its top.
			const steps = part || roof || floor > 0 ? null : setbacks( region, look.style, top, area, h );
			if ( steps ) {

				const pieces = steps.map( ( [ by, from, to ] ) => [ by ? pullIn( ring, by ) : ring, from, to ] );
				if ( pieces.every( piece => piece[ 0 ] ) ) {

					for ( const [ shape_, from, to ] of pieces ) buildings.push( [ dm( shape_ ), Math.round( from * top * 10 ), Math.round( to * top * 10 ), fill, styleIndex( look.style ), 0, ...own ? [ - 1, own ] : [] ] );
					return;

				}

			}

			const outline = kind === 'silo' && look.style === 'plain' && area > 200 ? fluted( ring ) : ring;
			buildings.push( [ dm( outline ), Math.round( floor * 10 ), Math.round( crown * 10 ), fill, styleIndex( look.style ), roof, ...own ? [ - 1, own ] : [] ] );
			records.set( buildings[ buildings.length - 1 ], { ring, area, top: crown, p } );

		} );
		// (Not one that has a model of its own since.)
		const shaped = ( known?.shapes ?? [] ).filter( ( { x, y } ) => ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) ) );
		for ( const { x, y, pieces } of shaped ) for ( const [ ring, floor10, top10, colour, style, g, f, b, m, t, o, d ] of pieces ) {

			const place = flat => flat.map( ( v, k ) => v + Math.round( ( k % 2 ? y : x ) * 10 ) );
			buildings.push( [ place( ring ), floor10, top10, colour, styleIndex( style ), 0, - 1, { g, f, b, n: 1, ...m && { m }, ...t && { t: place( t ) }, ...o && { o: place( [ 0, 0 ] ) }, ...d && { d: 1 } } ] );

		}

	}

	// A grain elevator's walls: a row of round silos, side by side, along each of its long sides.
	function fluted( ring ) {

		let turn = 0;
		ring.forEach( ( [ x, y ], i ) => { const [ u, v ] = ring[ ( i + 1 ) % ring.length ]; turn += x * v - u * y; } );
		return ring.flatMap( ( a, i ) => {

			const b = ring[ ( i + 1 ) % ring.length ], dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], long = Math.hypot( dx, dy );
			if ( long < 16 ) return [ a ];
			const n = Math.round( long / 9 ), out = Math.sign( turn ) * 0.36 / n;
			return Array.from( { length: n }, ( _, k ) => [ [ 0, 0 ], [ 0.15, 0.71 ], [ 0.5, 1 ], [ 0.85, 0.71 ] ].map( ( [ t, up ] ) => [ a[ 0 ] + dx * ( k + t ) / n + dy * out * up, a[ 1 ] + dy * ( k + t ) / n - dx * out * up ] ) ).flat();

		} );

	}

	// A big building the map has as one block, in the steps the lidar found: what it stands on, its tower, the plant on top.
	function stepped( fact, { ring, area, top, p, part, floor }, fill, style, own = null ) {

		if ( ! fact?.steps || part || floor > 0 ) return false;
		const [ x, y ] = fact.at, k = top * 10 / Math.max( ...fact.steps.map( s => s[ 2 ] ) );
		for ( const [ flat, from, to ] of fact.steps ) {

			buildings.push( [ flat.map( ( v, i ) => v + Math.round( ( i % 2 ? y : x ) * 10 ) ), Math.round( from * k ), Math.round( to * k ), fill, style, 0, ...own ? [ - 1, own ] : [] ] );
			records.set( buildings[ buildings.length - 1 ], { ring, area, top, p } );

		}

		return true;

	}

	// One of the buildings there are photos of: [ lat, lon, style, colour, glass, floor, bay, tiers, roof ]. And a mapped
	// building's thin tops (masts, spires), which have no windows, whether or not there are.
	function ownLook( { ring, area, top, floor, h, part, p, hex, roofHex, fact }, mine ) {

		const entry = ( ring_, from, to, roof, own ) => {

			buildings.push( [ dm( ring_ ), Math.round( from * 10 ), Math.round( to * 10 ), mine?.[ 3 ] ?? hex( p.facade_color ) ?? '#9a9c9c', styleIndex( mine ? photographed.styles[ mine[ 2 ] ] : 'metal_panel' ), roof, - 1, own ] );
			if ( mine && ! from && ! part && fronted.has( photographed.styles[ mine[ 2 ] ] ) ) walkups.push( buildings.length - 1 );
			records.set( buildings[ buildings.length - 1 ], { ring, area, top, p } );

		};

		if ( part && floor > 60 && area < 30 ) { entry( ring, floor, top, 0, { m: 10 } ); return; }
		const own = { g: mine[ 4 ], f: mine[ 5 ], b: mine[ 6 ] };
		const pieces = part || floor > 0 || ! mine[ 7 ] ? null : mine[ 7 ].map( ( [ by, to ], i, all ) => [ by ? pullIn( ring, by ) : ring, i ? all[ i - 1 ][ 1 ] * top : 0, to * top ] );
		if ( pieces?.every( piece => piece[ 0 ] ) ) { for ( const [ ring_, from, to ] of pieces ) entry( ring_, from, to, 0, own ); return; }
		if ( stepped( fact, { ring, area, top, p, part, floor }, mine[ 3 ], styleIndex( photographed.styles[ mine[ 2 ] ] ), own ) ) return;
		// (Its roof as it's mapped, if that's a sloped one.)
		const shape = ROOF_SHAPES[ p.roof_shape ];
		let roof = 0;
		if ( shape ) {

			const [ , short, box ] = bounds( ring );
			// (A whole block's goes round its edge, as below.)
			const tent = shape === 'hipped' && short > 55, high = Math.min( Number.isFinite( p.roof_height ) ? p.roof_height : short * 0.3, ( top - floor ) * ( part ? 1 : 0.55 ), tent ? 7 : Infinity );
			if ( shape === 'dome' || area >= 0.72 * box ) roof = [ tent ? 'skirt' : shape, Math.round( high * 10 ), mine[ 8 ] ?? roofHex( p.roof_color ) ?? ROOF_TINTS[ ( h >>> 8 ) % ROOF_TINTS.length ], 0, 0.7 ];

		}

		entry( ring, floor, top, roof, own );

	}

	// Which of each house's walls faces its street (the seventh of its record): its front, with the door.
	function faceStreet() {

		const C = 40, cells = new Map();
		for ( const [ line, width, cls ] of roads ) {

			if ( cls === 'path' ) continue;
			for ( let i = 0; i + 3 < line.length; i += 2 ) {

				const seg = [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10, width / 2, cls === 'major' ];
				for ( let x = Math.floor( Math.min( seg[ 0 ], seg[ 2 ] ) / C ); x <= Math.floor( Math.max( seg[ 0 ], seg[ 2 ] ) / C ); x ++ ) for ( let y = Math.floor( Math.min( seg[ 1 ], seg[ 3 ] ) / C ); y <= Math.floor( Math.max( seg[ 1 ], seg[ 3 ] ) / C ); y ++ ) {

					const key = x * 4096 + y;
					if ( ! cells.has( key ) ) cells.set( key, [] );
					cells.get( key ).push( seg );

				}

			}

		}

		for ( const n of homes ) {

			const ring = buildings[ n ][ 0 ], count = ring.length / 2;
			let cx = 0, cy = 0, twice = 0;
			for ( let i = 0; i < ring.length; i += 2 ) { cx += ring[ i ] / 10 / count; cy += ring[ i + 1 ] / 10 / count; const j = ( i + 2 ) % ring.length; twice += ring[ i ] * ring[ j + 1 ] - ring[ j ] * ring[ i + 1 ]; }
			let best = Infinity, tx = 0, ty = 0;
			const gx = Math.floor( cx / C ), gy = Math.floor( cy / C );
			for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const [ x0, y0, x1, y1 ] of cells.get( ( gx + dx ) * 4096 + gy + dy ) ?? [] ) {

				const ex = x1 - x0, ey = y1 - y0, t = Math.max( 0, Math.min( 1, ( ( cx - x0 ) * ex + ( cy - y0 ) * ey ) / ( ex * ex + ey * ey || 1 ) ) );
				const d = Math.hypot( x0 + ex * t - cx, y0 + ey * t - cy );
				if ( d < best ) { best = d; tx = ( x0 + ex * t - cx ) / ( d || 1 ); ty = ( y0 + ey * t - cy ) / ( d || 1 ); }

			}

			let front = 0, most = - Infinity;
			for ( let i = 0; i < ring.length; i += 2 ) {

				const j = ( i + 2 ) % ring.length, ex = ( ring[ j ] - ring[ i ] ) / 10, ey = ( ring[ j + 1 ] - ring[ i + 1 ] ) / 10;
				const out = best < 60 ? ( ey * tx - ex * ty ) * Math.sign( twice || 1 ) : Math.hypot( ex, ey );
				if ( out > most ) { most = out; front = i / 2; }

			}

			buildings[ n ][ 6 ] = front;

		}

		// The others: the wall right on a street, the nearest; a big apartment house's by a small one, if it has
		// both. One with none (at the back of a yard) hasn't a front.
		for ( const n of walkups ) {

			const [ ring, , , , style ] = buildings[ n ], count = ring.length / 2, flats = /^(prewar|white_brick)$/.test( styles[ style ] );
			let twice = 0, front = - 1, least = 17;
			for ( let i = 0; i < ring.length; i += 2 ) { const j = ( i + 2 ) % ring.length; twice += ring[ i ] * ring[ j + 1 ] - ring[ j ] * ring[ i + 1 ]; }
			for ( let i = 0; i < count; i ++ ) {

				const j = ( i + 1 ) % count, ax = ring[ i * 2 ] / 10, ay = ring[ i * 2 + 1 ] / 10, ex = ring[ j * 2 ] / 10 - ax, ey = ring[ j * 2 + 1 ] / 10 - ay, long = Math.hypot( ex, ey );
				if ( long < 3.4 ) continue;
				const mx = ax + ex / 2, my = ay + ey / 2, ox = ey / long * Math.sign( twice || 1 ), oy = - ex / long * Math.sign( twice || 1 );
				const gx = Math.floor( mx / C ), gy = Math.floor( my / C );
				for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const [ x0, y0, x1, y1, half, big ] of cells.get( ( gx + dx ) * 4096 + gy + dy ) ?? [] ) {

					const sx = x1 - x0, sy = y1 - y0, t = Math.max( 0, Math.min( 1, ( ( mx - x0 ) * sx + ( my - y0 ) * sy ) / ( sx * sx + sy * sy || 1 ) ) );
					const wx = x0 + sx * t - mx, wy = y0 + sy * t - my, far = Math.hypot( wx, wy );
					if ( far > 40 || ( wx * ox + wy * oy ) < 0.75 * far ) continue;
					// (A longer wall before a shorter one as near.)
					const score = far - half + ( flats && big ? 8 : 0 ) - Math.min( long, 20 ) * 0.1;
					if ( far - half < 17 && score < least ) { least = score; front = i; }

				}

			}
			buildings[ n ][ 6 ] = front;

		}

	}

	// Which walls of each building stand on a street (the ninth of its record): [ which, how far from the wall to the back of
	// the sidewalk (dm), 1 where there are shops along it, ... ]. fronts.js builds those out.
	function findFronts() {

		const C = 40, cells = new Map();
		roads.forEach( ( [ line, width, cls, , , deck, depth ], n ) => {

			if ( /^(path|service|track|motorway)$/.test( cls ) || gone.has( roads[ n ] ) || deck || depth ) return;
			for ( let i = 0; i + 3 < line.length; i += 2 ) {

				const seg = [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10, width / 2 + ( cls === 'pedestrian' ? 0 : 2.5 ), shopRoads.has( n ) ];
				for ( let x = Math.floor( Math.min( seg[ 0 ], seg[ 2 ] ) / C ); x <= Math.floor( Math.max( seg[ 0 ], seg[ 2 ] ) / C ); x ++ ) for ( let y = Math.floor( Math.min( seg[ 1 ], seg[ 3 ] ) / C ); y <= Math.floor( Math.max( seg[ 1 ], seg[ 3 ] ) / C ); y ++ ) {

					const key = x * 4096 + y;
					if ( ! cells.has( key ) ) cells.set( key, [] );
					cells.get( key ).push( seg );

				}

			}

		} );
		// (A wall in the way of the view from one spot to another.)
		const hidden = ( x0, y0, x1, y1 ) => {

			const steps = Math.ceil( Math.hypot( x1 - x0, y1 - y0 ) / CELL ) + 1, asked = new Set();
			for ( let s = 0; s <= steps; s ++ ) {

				const key = Math.floor( ( x0 + ( x1 - x0 ) * s / steps ) / CELL ) * 4096 + Math.floor( ( y0 + ( y1 - y0 ) * s / steps ) / CELL );
				if ( asked.has( key ) ) continue;
				asked.add( key );
				for ( const [ ax, ay, bx, by ] of walls.get( key ) ?? [] ) {

					const d1 = ( bx - ax ) * ( y0 - ay ) - ( by - ay ) * ( x0 - ax ), d2 = ( bx - ax ) * ( y1 - ay ) - ( by - ay ) * ( x1 - ax );
					if ( d1 > 0 === d2 > 0 ) continue;
					const d3 = ( x1 - x0 ) * ( ay - y0 ) - ( y1 - y0 ) * ( ax - x0 ), d4 = ( x1 - x0 ) * ( by - y0 ) - ( y1 - y0 ) * ( bx - x0 );
					if ( d3 > 0 !== d4 > 0 ) return true;

				}

			}

			return false;

		};

		for ( const b of buildings ) {

			const [ ring, floor, top, , style ] = b;
			if ( floor > 0 || top < 35 || ! part_.fronts.includes( styles[ style ] ) ) continue;
			let twice = 0;
			for ( let i = 0; i < ring.length; i += 2 ) { const j = ( i + 2 ) % ring.length; twice += ring[ i ] * ring[ j + 1 ] - ring[ j ] * ring[ i + 1 ]; }
			const turn = Math.sign( twice || 1 ), fronts = [], hood = hoodAt?.( ring[ 0 ] / 10, ring[ 1 ] / 10 ), shops = hood?.shops;	// (Some parts of a city have them on every street.)
			for ( let i = 0; i < ring.length; i += 2 ) {

				const j = ( i + 2 ) % ring.length, ax = ring[ i ] / 10, ay = ring[ i + 1 ] / 10, ex = ring[ j ] / 10 - ax, ey = ring[ j + 1 ] / 10 - ay, l = Math.hypot( ex, ey );
				if ( l < 2.9 ) continue;
				const nx = ey / l * turn, ny = - ex / l * turn, x = ax + ex / 2, y = ay + ey / 2;
				let best = 24, found_ = null;
				const gx = Math.floor( x / C ), gy = Math.floor( y / C );
				for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const seg of cells.get( ( gx + dx ) * 4096 + gy + dy ) ?? [] ) {

					const [ x0, y0, x1, y1, half_ ] = seg, sx = x1 - x0, sy = y1 - y0, t = Math.max( 0, Math.min( 1, ( ( x - x0 ) * sx + ( y - y0 ) * sy ) / ( sx * sx + sy * sy || 1 ) ) );
					const qx = x0 + sx * t, qy = y0 + sy * t, d = Math.hypot( qx - x, qy - y ), room_ = d - half_;
					if ( room_ > best || ( qx - x ) * nx + ( qy - y ) * ny < 0.8 * d ) continue;
					best = room_; found_ = [ qx, qy, seg ];

				}

				if ( ! found_ || best > 14 || hidden( x + nx * 0.4, y + ny * 0.4, found_[ 0 ], found_[ 1 ] ) ) continue;
				fronts.push( i / 2, Math.round( best * 10 ), hood?.busy ? 2 : hood?.quiet ? 3 : found_[ 2 ][ 5 ] || shops ? 1 : 0 );

			}

			if ( ! fronts.length ) continue;
			while ( b.length < 8 ) b.push( b.length === 6 ? - 1 : null );
			b[ 8 ] = fronts;
			// A gable belongs at the street: with the ridge along the street instead, this house has a flat roof behind a false front.
			if ( b[ 5 ] && b[ 5 ][ 0 ] === 'gabled' && gableTo( styles[ b[ 4 ] ] ) ) {

				const i = ( b[ 6 ] >= 0 && fronts.some( ( v, k ) => k % 3 === 0 && v === b[ 6 ] ) ? b[ 6 ] : fronts[ 0 ] ) * 2, j = ( i + 2 ) % ring.length;
				const l = Math.hypot( ring[ j ] - ring[ i ], ring[ j + 1 ] - ring[ i + 1 ] ), ux = ( ring[ j ] - ring[ i ] ) / l, uy = ( ring[ j + 1 ] - ring[ i + 1 ] ) / l;
				let u0 = Infinity, u1 = - Infinity, v0 = Infinity, v1 = - Infinity;
				for ( let k = 0; k < ring.length; k += 2 ) { const u = ring[ k ] * ux + ring[ k + 1 ] * uy, v = ring[ k ] * uy - ring[ k + 1 ] * ux; u0 = Math.min( u0, u ); u1 = Math.max( u1, u ); v0 = Math.min( v0, v ); v1 = Math.max( v1, v ); }
				if ( u1 - u0 > ( v1 - v0 ) * 0.95 || l < ( u1 - u0 ) * 0.8 || fronts.length > 3 ) { if ( ! part_.attics ) b[ 5 ] = 0; }

			}

		}

	}

	// (Those over a main street up off it: street-spans.js.)
	const overStreets = drive ? 0 : liftOverStreets( buildings, mainStreets( ways.layers.segment ?? [] ) );
	// The walls that stand on the ground, by 20 m squares, to ask how far a street's middle is from the nearest.
	const CELL = 20, walls = new Map();
	for ( const [ ring, floor ] of buildings ) {

		if ( floor > 30 ) continue;
		for ( let i = 0; i < ring.length; i += 2 ) {

			const j = ( i + 2 ) % ring.length;
			const x0 = ring[ i ] / 10, y0 = ring[ i + 1 ] / 10, x1 = ring[ j ] / 10, y1 = ring[ j + 1 ] / 10;
			const edge = [ x0, y0, x1, y1 ];
			for ( let cx = Math.floor( Math.min( x0, x1 ) / CELL ); cx <= Math.floor( Math.max( x0, x1 ) / CELL ); cx ++ ) for ( let cy = Math.floor( Math.min( y0, y1 ) / CELL ); cy <= Math.floor( Math.max( y0, y1 ) / CELL ); cy ++ ) {

				const key = cx * 4096 + cy;
				let list = walls.get( key );
				if ( ! list ) walls.set( key, list = [] );
				list.push( edge );

			}

		}

	}

	// How far ( x, y ) is from the nearest wall, up to 20 m.
	const clear = ( x, y ) => {

		let best = CELL;
		const cx = Math.floor( x / CELL ), cy = Math.floor( y / CELL );
		for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const [ x0, y0, x1, y1 ] of walls.get( ( cx + dx ) * 4096 + cy + dy ) ?? [] ) {

			const ex = x1 - x0, ey = y1 - y0, l2 = ex * ex + ey * ey;
			const t = l2 ? Math.max( 0, Math.min( 1, ( ( x - x0 ) * ex + ( y - y0 ) * ey ) / l2 ) ) : 0;
			const d = Math.hypot( x - x0 - ex * t, y - y0 - ey * t );
			if ( d < best ) best = d;

		}

		return best;

	};

	// A line with a point at least every `step` m.
	const densify = ( line, step ) => {

		const out = [ line[ 0 ] ];
		for ( let i = 1; i < line.length; i ++ ) {

			const [ x0, y0 ] = line[ i - 1 ], [ x1, y1 ] = line[ i ], n = Math.ceil( Math.hypot( x1 - x0, y1 - y0 ) / step );
			for ( let k = 1; k <= n; k ++ ) out.push( [ x0 + ( x1 - x0 ) * k / n, y0 + ( y1 - y0 ) * k / n ] );

		}

		return out;

	};

	// A street cut into runs of about 50 m, so a pinch between two houses narrows only its own run.
	const runs = line => {

		const out = [];
		let run = [ line[ 0 ] ], length = 0;
		for ( let i = 1; i < line.length; i ++ ) {

			run.push( line[ i ] );
			length += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] );
			if ( length >= 50 && i < line.length - 1 ) { out.push( run ); run = [ line[ i ] ]; length = 0; }

		}

		out.push( run );
		return out;

	};

	// The least room along a run: its middle's distance to a wall, asked every 5 m or so.
	const room = run => {

		let least = CELL;
		for ( let i = 1; i < run.length; i ++ ) {

			const [ x0, y0 ] = run[ i - 1 ], [ x1, y1 ] = run[ i ];
			const steps = Math.max( 1, Math.ceil( Math.hypot( x1 - x0, y1 - y0 ) / 5 ) );
			for ( let k = 0; k <= steps; k ++ ) least = Math.min( least, clear( x0 + ( x1 - x0 ) * k / steps, y0 + ( y1 - y0 ) * k / steps ) );

		}

		return least;

	};

	// Out of town a road's its two lanes and little more: a town street's width is with its parking and turning lanes.
	// How much of that a piece of road is: 0 among houses, 1 with next to none within 70 m or so, by how much wall's there.
	const broadRoads = lon < - 50 && lat > 24 || lat < - 10 && lon > 112;
	const HOMES = 45, homesBy = new Map();
	for ( const list of walls.values() ) for ( const wall of list ) homesBy.set( wall, true );
	const homeWalls = new Map(), blockWalls = new Map();
	for ( const [ x0, y0, x1, y1 ] of homesBy.keys() ) { const key = Math.floor( ( x0 + x1 ) / 2 / HOMES ) * 4096 + Math.floor( ( y0 + y1 ) / 2 / HOMES ); homeWalls.set( key, ( homeWalls.get( key ) ?? 0 ) + Math.hypot( x1 - x0, y1 - y0 ) ); const block = Math.floor( ( x0 + x1 ) / 450 ) * 4096 + Math.floor( ( y0 + y1 ) / 450 ); blockWalls.set( block, ( blockWalls.get( block ) ?? 0 ) + Math.hypot( x1 - x0, y1 - y0 ) ); }
	const countryside = run => {

		let most = 0;
		for ( const [ x, y ] of densify( run, 25 ) ) {

			let sum = 0, about = 0;
			// (Nor by a town's water or park, with houses a street away.)
			for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) about += blockWalls.get( ( Math.floor( x / 225 ) + a ) * 4096 + Math.floor( y / 225 ) + b ) ?? 0;
			if ( about > 2500 ) return 0;
			for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) sum += homeWalls.get( ( Math.floor( x / HOMES ) + a ) * 4096 + Math.floor( y / HOMES ) + b ) ?? 0;
			most = Math.max( most, sum );

		}

		return most < 120 ? 1 : most < 260 ? 0.5 : 0;

	};

	// The city's own records of its streets (street-records.js), by where they are: the one a piece of street is, how wide it is between
	// its kerbs, and whether the two are drawn the same way.
	const surveyed = new Map(), SURVEY = 30;
	for ( const line of kept?.lines ?? [] ) {

		const [ x, y ] = project( latOf( line.y, 14 ), lonOf( line.x, 14 ) ), key = Math.floor( x / SURVEY ) * 4096 + Math.floor( y / SURVEY );
		if ( ! surveyed.has( key ) ) surveyed.set( key, [] );
		surveyed.get( key ).push( { x, y, line } );

	}

	// The squares it's made out of street (plazas.js), and whether a line runs on one: what the map has as a street there is walked, not driven.
	const walks = [];		// (Boardwalks: { line, wide, shift }.)
	const plazas = ( kept?.plazas ?? [] ).map( ring => ring.map( ( [ la, lo ] ) => project( la, lo ) ) ).filter( ring => ring.some( ( [ x, y ] ) => Math.abs( x ) < half && Math.abs( y ) < half ) );
	const onPlaza = line => { let on = 0, all = 0; for ( let i = 1; i < line.length; i ++ ) for ( const t of [ 0.2, 0.5, 0.8 ] ) { const long = Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ), x = line[ i - 1 ][ 0 ] + ( line[ i ][ 0 ] - line[ i - 1 ][ 0 ] ) * t, y = line[ i - 1 ][ 1 ] + ( line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) * t; all += long; if ( plazas.some( ring => inside( ring, x, y ) ) ) on += long; } return on > all * 0.4; };

	const surveyOf = piece => {

		if ( ! surveyed.size ) return null;
		// (Asked in a few spots along it, each street's mark there once: a crossing's own is another street's.)
		const votes = new Map();
		for ( let i = 1; i < piece.length; i ++ ) {

			const [ x0, y0 ] = piece[ i - 1 ], [ x1, y1 ] = piece[ i ], long = Math.hypot( x1 - x0, y1 - y0 );
			if ( long < 0.5 ) continue;
			const way = Math.atan2( x1 - x0, y1 - y0 ), steps = Math.ceil( long / 20 );
			for ( let k = 0; k < steps; k ++ ) {

				const x = x0 + ( x1 - x0 ) * ( k + 0.5 ) / steps, y = y0 + ( y1 - y0 ) * ( k + 0.5 ) / steps, cx = Math.floor( x / SURVEY ), cy = Math.floor( y / SURVEY );
				let best = null, least = Infinity;
				for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const o of surveyed.get( ( cx + dx ) * 4096 + cy + dy ) ?? [] ) {

					const cos = Math.cos( o.line.way - way );
					if ( Math.abs( cos ) < 0.9 ) continue;
					// (How far off to its side, and less so how far on.)
					const ex = x - o.x, ey = y - o.y, side = Math.abs( ex * Math.cos( way ) - ey * Math.sin( way ) ), on = Math.abs( ex * Math.sin( way ) + ey * Math.cos( way ) ), d = side + on * 0.15;
					if ( side < 7 && on < 32 && d < least ) { least = d; best = { line: o.line, along: cos > 0 }; }

				}

				if ( ! best ) continue;
				const key = `${ best.line.width.toFixed( 1 ) },${ best.along }`, vote = votes.get( key ) ?? { ...best, count: 0 };
				vote.count += long / steps;
				votes.set( key, vote );

			}

		}

		let best = null;
		for ( const vote of votes.values() ) if ( ! best || vote.count > best.count ) best = vote;
		return best;

	};

	progress( 0.62, 'Laying the streets' );
	const crooked = [];	// (A street that winds between flowerbeds: regions.js's `crooked`.)
	const winds = ( p, piece ) => {

		if ( ! part_?.crooked || nameOf( p ) !== part_.crooked.name ) return false;
		const [ s, w, n, e ] = part_.crooked.in, [ lat, lon ] = unproject( ...piece[ piece.length >> 1 ] );
		return lat > s && lat < n && lon > w && lon < e;

	};
	const shopRoads = new Set();	// (Those with shops along them, by regions.js's shopStreets.)
	const ownRoads = new Map();	// (The pieces on a bridge drawn in shapes of its own.)
	let snowed = null, whiteAt = null;
	const roads = [], gone = new Set(), decked = [], tunnels = [], passages = [], deckNames = new Map(), suspended = [], streetNames = new Map(), piered = new Set();
	const nameOf = p => { try { return JSON.parse( p.names ?? '{}' ).primary ?? ''; } catch { return ''; } };
	const startSpots = [];
	// The landmark asked for, if it's one: the start looks at it. (Not Times Square's steps, in its middle.)
	// (Where they stand close together, the nearest: Westminster Abbey's is next to Parliament.)
	const sight = icons.filter( icon => ( icon.reach > 10 || icon.stand ) && Math.hypot( icon.e, icon.n ) < Math.max( 110, icon.reach * 1.5 ) ).sort( ( a, b ) => Math.hypot( a.e, a.n ) - Math.hypot( b.e, b.n ) )[ 0 ];
	// The bridges among them, whose models have their own sides, footways and railings (icon-places.js's `deck`).
	const spans = landmarks.filter( icon => icon.deck );
	// (And the ramps of a ferry terminal, roads up in the air at heights that are known, among walkways and floors its model has.)
	const terminals = landmarks.filter( icon => icon.ramps );
	let streetsAt = null;  // where the streets that aren't on a bridge have their corners (partDeck)
	// A way flagged a tunnel or a bridge for only part of its length (a motorway with a tunnel in
	// the middle): its tiles' pieces joined back up by id, then cut where the flags start and stop,
	// so each part comes as its own way with { tunnel, bridge } set.
	const segments = [], parted = new Map();
	const seen = new Set( tilesOver( 14 ).map( t => t.join() ) );
	await followBridges();
	for ( const s of ways.layers.segment ?? [] ) {

		const p = s[ 2 ];
		if ( s[ 0 ] === 2 && p.id && /is_tunnel|is_bridge/.test( p.road_flags ?? p.rail_flags ?? '' ) ) {

			if ( ! parted.has( p.id ) ) parted.set( p.id, { p, pieces: [] } );
			parted.get( p.id ).pieces.push( s[ 1 ] );

		} else segments.push( s );

	}

	// (Where a line stops at its tile's edge: the tile past it.)
	const tileEnd = ( [ x, y ], [ bx, by ] ) => {

		const l = Math.hypot( x - bx, y - by ) || 1;
		const [ back, on ] = [ - 2, 2 ].map( d => { const [ la, lo ] = unproject( x + ( x - bx ) / l * d, y + ( y - by ) / l * d ); return [ 14, Math.floor( tileX( lo, 14 ) ), Math.floor( tileY( la, 14 ) ) ].join(); } );
		return back === on ? null : on;

	};
	let joints = parted.size ? jointSpots( ways.layers.segment ?? [], tileEnd ) : null;
	const rulesOf = p => { try { const rules = JSON.parse( p.road_flags ?? p.rail_flags ); return Array.isArray( rules ) ? rules : null; } catch { return null; } };
	// (Its own start and end, not where the tiles stop: known by the tile past it being here with nothing of it in there.)
	const traced = new Map();	// (id => the tiles it's been followed into, by followRails)
	const ownEnds = ( line, alone, id ) => [ tileEnd( line[ 0 ], line[ 1 ] ), tileEnd( line[ line.length - 1 ], line[ line.length - 2 ] ) ].map( tile => ! tile || alone && ( seen.has( tile ) || !! traced.get( id )?.has( tile ) ) );
	await followRails();
	for ( const { p, pieces } of parted.values() ) {

		const rules = rulesOf( p );
		const lines = joinPieces( pieces );
		for ( const line of lines ) {

			const own = ownEnds( line, lines.length === 1, p.id );
			// (Part of a road, with nothing to tell which part: as if it were all of it. A railway, as most of it is.)
			const shares = rules ? sharesOf( line, own, p, joints ) ?? ( p.subtype === 'road' && lines.length === 1 ? sharesOf( line, [ true, true ], p, joints ) : null ) : null;
			if ( ! shares ) { segments.push( [ 2, line, p ] ); continue; }

			// Lengths along the joined line, and its cuts at every flag's start and end.
			const along = [ 0 ];
			for ( let i = 1; i < line.length; i ++ ) along.push( along[ i - 1 ] + Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) );
			const cuts = new Set( [ shares.from, shares.to ] );
			for ( const rule of rules ) if ( rule.between ) { cuts.add( rule.between[ 0 ] ); cuts.add( rule.between[ 1 ] ); }
			const sorted = [ ...cuts ].filter( f => f >= shares.from && f <= shares.to ).sort( ( a, b ) => a - b );
			const at = d => {

				let i = 1;
				while ( i < along.length - 1 && along[ i ] < d ) i ++;
				const t = along[ i ] > along[ i - 1 ] ? ( d - along[ i - 1 ] ) / ( along[ i ] - along[ i - 1 ] ) : 0;
				return [ line[ i - 1 ][ 0 ] + ( line[ i ][ 0 ] - line[ i - 1 ][ 0 ] ) * t, line[ i - 1 ][ 1 ] + ( line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) * t ];

			};
			for ( let k = 1; k < sorted.length; k ++ ) {

				const f0 = sorted[ k - 1 ], f1 = sorted[ k ], mid = ( f0 + f1 ) / 2;
				const d0 = shares.at( f0 ), d1 = shares.at( f1 );
				if ( d1 - d0 < 1 ) continue;
				const has = flag => rules.some( rule => rule.values?.includes( flag ) && ( ! rule.between || ( rule.between[ 0 ] <= mid && mid <= rule.between[ 1 ] ) ) );
				const part = [ at( d0 ) ];
				for ( let i = 0; i < line.length; i ++ ) if ( along[ i ] > d0 && along[ i ] < d1 ) part.push( line[ i ] );
				part.push( at( d1 ) );
				segments.push( [ 2, part, p, { tunnel: has( 'is_tunnel' ), bridge: has( 'is_bridge' ), mid } ] );

			}

		}

	}

	// The railways on the ground and the streetcar lines (not underground, over a bridge, disused, or
	// a yard's), and the streets driven one way: as make-lanes.py's files have them.
	const wiredRails = [], wiredTrams = [];	// (Those on the ground with wires over them: catenary-plan.js.)
	const rails = [], trams = [], bridged = [], lanes = {}, limits = {}, crosswalks = [], hillways = [];
	// (The ones up on a structure over the street, where the city has them: elevated.js. And where the tracks on the ground and in the tunnels end.)
	const steel = elevatedAt( lat, lon ), aloft = steel ?? guidewayAt( lat, lon ), above = [], endings = [], overs = [];
	// What decks.js works the bridges' heights out from: every street and path, whole, and the railways;
	// and which of them each road here is a piece of.
	const net = [], pieceOf = [];
	const levelOf = ( p, mid ) => {

		if ( ! p.level_rules ) return null;
		try { return JSON.parse( p.level_rules ).find( r => ! r.between || r.between[ 0 ] <= mid && mid <= r.between[ 1 ] )?.value ?? null; } catch { return null; }

	};
	// (A tunnel's own name, where its road has a name as well.)
	const tunnelName = p => {

		try { return JSON.parse( p.names ?? '{}' ).rules?.map( rule => rule.value ).find( v => /tunnel|underpass|unterführung/i.test( v ?? '' ) ) ?? nameOf( p ); } catch { return nameOf( p ); }

	};
	const onlyOneWay = p => {

		if ( ! p.access_restrictions?.includes( 'denied' ) ) return 0;
		try {

			for ( const { access_type: access, when } of JSON.parse( p.access_restrictions ) ) if ( access === 'denied' && when?.heading && ! when.mode && ! when.during && ! when.vehicle ) return when.heading === 'backward' ? 1 : - 1;

		} catch { /* both ways */ }

		return 0;

	};

	throughTowers();
	stayUp();
	alongBridges();
	if ( drive ) giveWay();
	// The bridges near here that are drawn in shapes of their own, and the ways the map has on those laid where they have them.
	const ours = OWN_BRIDGES.map( entry => layBridge( entry, project ) ).filter( b => { const [ from, to ] = b.within( half + 400 ); return to > from; } ), onOurs = new Map(), byOurs = new Map();
	for ( const b of ours ) if ( b.lanes ) takeOver( b );
	// (A railway on one of the bridges whose heights are known is on it wherever that's well over the ground, however the map flags it.)
	const stays = STAYED.map( entry => laySpan( entry, project ) );
	const knownRails = [ ...KNOWN_RAILS.map( entry => pinRails( entry, project ) ), ...stays.filter( b => b.rail ).map( pinSpan ) ];
	const onKnown = ( line, p, among = knownRails ) => among.some( k => {

		if ( ! k.test.test( nameOf( p ) ?? '' ) ) return false;
		const [ x, y ] = line.length > 2 ? line[ line.length >> 1 ] : [ ( line[ 0 ][ 0 ] + line[ 1 ][ 0 ] ) / 2, ( line[ 0 ][ 1 ] + line[ 1 ][ 1 ] ) / 2 ], h = k.pin( x, y );
		return h !== null && h - Math.max( 0, elevation.at( ...unproject( x, y ) ) ) > 3;

	} );
	// (Nor does a track come down to the ground in a station that's up there, where the map leaves its bridge out between two others.)
	const halls = sheds.filter( shed => shed.raised ).map( shed => shed.outline );
	const upstairs = line => {

		if ( ! halls.length ) return false;
		let long = 0, within = 0;
		for ( let i = 1; i < line.length; i ++ ) { const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], d = Math.hypot( bx - ax, by - ay ), n = Math.max( 1, Math.ceil( d / 10 ) ); long += d; for ( let k = 0; k < n; k ++ ) { const t = ( k + 0.5 ) / n; if ( halls.some( ring => inside( ring, ax + ( bx - ax ) * t, ay + ( by - ay ) * t ) ) ) within += d / n; } }
		return within > long * 0.18;

	};
	const climbs = [];	// the mapped stairs
	const slopes = wonder || ! ( base.layers.land_use ?? [] ).some( ( [ , , p ] ) => p.class === 'downhill' ) ? null : planPistes( base.layers.land_use ), pistes = slopes?.runs.length || slopes?.fields.length ? slopes : null;
	const courses = ( base.layers.land_use ?? [] ).filter( ( [ type, , p ] ) => type === 3 && p.class === 'golf_course' ).map( ( [ , ring ] ) => ring );
	// The bends of the streets and the railways, eased. (Not where ways meet, nor on a bridge or a famous road that's laid by its own shape.)
	if ( ! drive ) {

		const joins = sharedSpots( segments.filter( ( [ type ] ) => type === 2 ).map( ( [ , line ] ) => line ) );
		for ( const s of segments ) if ( s[ 0 ] === 2 && ! PATHS[ s[ 2 ].class ] && ! onOurs.has( s[ 1 ] ) && ! byOurs.has( s[ 1 ] ) ) s[ 1 ] = easeBends( s[ 1 ], joins );

	}

	for ( const [ type, line, p, flags ] of segments ) {

		// (Half on land, half a pier up in the air: cut where a terminal says, so its first part keeps to the ground.)
		const cut = type === 2 ? terminals.find( icon => icon.ramps.split && cutAt( line, icon ) ) : null;
		if ( cut ) { segments.push( ...cutAt( line, cut ).map( piece => [ type, piece, p, flags ] ) ); continue; }
		if ( type === 2 && p.subtype === 'rail' ) {

			const kind = p.class ?? 'unknown', own = p.rail_flags ?? '';
			// (A hill railway: inclines.js.)
			if ( isIncline( p ) ) { hillways.push( { name: nameOf( p ) ?? '', line, tunnel: flags ? flags.tunnel : share( own, 'is_tunnel' ) > 0.3, bridge: flags ? flags.bridge : share( own, 'is_bridge' ) > 0.3 } ); continue; }
			if ( ! ( kind === 'tram' || kind === 'subway' || kind === 'standard_gauge' || kind === 'light_rail' || kind === 'narrow_gauge' || kind === 'unknown' ) ) continue;
			if ( /is_abandoned|is_disused|is_under_construction/.test( own ) ) continue;
			// (Underground: underground.js. Not a freight yard's or a mine's nameless sidings.)
			const pinned = onKnown( line, p );
			const raised = pinned || ( flags ? ! flags.tunnel && ( flags.bridge || kind !== 'tram' && upstairs( line ) ) : share( own, 'is_bridge' ) > 0.3 );
			if ( ! raised ) endings.push( line[ 0 ], line[ line.length - 1 ] );
			if ( ! pinned && ( flags ? flags.tunnel : share( own, 'is_tunnel' ) > 0.3 ) ) { tunnels.push( { line, kind: 'rail', level: - ( levelOf( p, flags?.mid ?? 0.5 ) ?? - 1 ), name: nameOf( p ), metro: kind === 'subway' || kind === 'light_rail' } ); continue; }
			// (A railway's bridge that's a landmark carries it, not a guideway's piers.)
			const landmark = pinned && onKnown( line, p, knownRails.filter( k => ! k.stayed ) );
			// (A streetcar's over a bridge: laid on the street's deck there, once it's known how high that is.)
			if ( raised && kind === 'tram' && ! landmark && ! steel ) { for ( const piece of clipLine( line, - half, - half, half, half ) ) if ( piece.length > 1 ) bridged.push( dm( piece ) ); continue; }
			if ( raised ) { if ( ! landmark && ( kind === 'subway' || kind === 'light_rail' || ! steel && kind !== 'tram' && kind !== 'unknown' ) ) above.push( { line, level: levelOf( p, flags?.mid ?? 0.5 ) ?? 2, name: nameOf( p ) ?? '' } ); else if ( steel || landmark ) overs.push( { line, level: levelOf( p, flags?.mid ?? 0.5 ) ?? 1, name: nameOf( p ) ?? '', kind } ); continue; }
			net.push( { line, deck: false, level: 0, path: false, rail: true, tram: kind === 'tram', width: 3 } );
			for ( const piece of clipLine( line, - half, - half, half, half ) ) if ( piece.length > 1 ) { ( kind === 'tram' ? trams : rails ).push( dm( piece ) ); if ( kind === 'tram' || kind === 'light_rail' ) wiredTrams.push( dm( piece ) ); else if ( kind === 'standard_gauge' || kind === 'narrow_gauge' ) wiredRails.push( dm( piece ) ); }
			continue;

		}

		if ( type !== 2 || p.subtype !== 'road' ) continue;
		const kind = p.class ?? 'unknown';
		const boards = region === 'boroughs' && PATHS[ kind ] ? BOARDWALKS.find( b => b.name.test( nameOf( p ) ?? '' ) ) : null;
		const own = onOurs.get( line );
		// (A lane that keeps within a golf course is its carts'.)
		const carts = kind === 'service' && ! p.subclass && ! nameOf( p ) && courses.some( ring => line.every( q => inside( ring, ...q ) ) );
		let path = PATHS[ kind ] ?? ( own?.path || carts ? 3 : undefined );
		const pier = path && PIERS.find( ( [ test ] ) => test.test( nameOf( p ) ) );
		if ( pier ) path = pier[ 1 ];
		const link = ! path && /is_link/.test( p.road_flags ?? '' ) && LINKS[ kind ], highway = kind !== 'motorway' ? 0 : link ? SLIP : HIGHWAY;
		let width = path ?? ( part_?.wide && ! link && ! onlyOneWay( p ) && part_.wide.find( ( [ name ] ) => name.test( nameOf( p ) ) )?.[ 1 ] || ROADS[ kind ] && ( link || ( highway ? highwayWidth( lat, lon ) : ROADS[ kind ] ) ) );
		if ( ! width ) continue;
		if ( link && ! onlyOneWay( p ) ) width += 2;
		// (Just off one of those: a step nearer the bridge's own width.)
		const by = byOurs.get( line );
		if ( by ) width = Math.round( ( by.wide + ( width - by.wide ) * by.t ) * 10 ) / 10;
		if ( /is_under_construction|is_indoor/.test( p.road_flags ?? '' ) ) continue;
		// A tunnel (most of it flagged so): through the hill, straight from portal to portal.
		// (A footway through a landmark's own arch is a tunnel to the map too: the Arc du Carrousel's three were
		// dug under it, with ramps down to them.)
		const tunnel = ( flags ? flags.tunnel : share( p.road_flags, 'is_tunnel' ) > 0.5 ) && ! ( path && icons.some( icon => throughArch( icon, line.map( q => [ q[ 0 ] - icon.e, q[ 1 ] - icon.n ] ) ) ) );
		// A bridge (most of its length flagged so): on a deck at heights worked out once the ground's
		// final, with points every 20 m so a long span can rise and fall.
		const low = path && ! ( levelOf( p, flags?.mid ?? 0.5 ) > 0 ) && icons.some( icon => icon.boards && line.every( q => Math.hypot( q[ 0 ] - icon.e, q[ 1 ] - icon.n ) < icon.boards ) );
		const bridge = ! boards && ! low && ( flags ? flags.bridge && ! flags.tunnel : share( p.road_flags, 'is_bridge' ) > 0.3 || ! path && ! tunnel && terminals.some( icon => icon.ramps.piers && line.every( q => onOwn( icon.ramps, ownAxes( icon, q[ 0 ] - icon.e, q[ 1 ] - icon.n ) ) ) ) );
		if ( plazas.length && ( kind === 'pedestrian' || path ) && onPlaza( line ) ) continue;
		// (A footway up in a park of its own, or a stair to it: sky-parks.js has them.)
		if ( path && parks.length && ( bridge || levelOf( p, flags?.mid ?? 0.5 ) > 0 || parks.some( park => park.entry.name.test( nameOf( p ) ?? '' ) ) ) && parks.some( park => onPark( park, line ) ) ) continue;
		// (A footway along one of those, or high up between its towers: the model has it.)
		const off = ( icon, q ) => { const [ x, z ] = ownAxes( icon, q[ 0 ] - icon.e, q[ 1 ] - icon.n ); return Math.abs( x ) >= icon.deck[ 0 ] + ( icon.deck[ 3 ] ? 4 : 0 ) || Math.abs( z ) >= ( icon.deck[ 2 ] ?? 12 ); };
		// (A bridge's arcade's a tunnel to the map too: Berlin's Oberbaum.)
		const over = path && ( bridge || flags?.bridge );
		const on = over ? spans.find( icon => ! line.some( q => off( icon, q ) ) ) : null;
		// (Only what goes on past its ends, of a longer one.)
		const part = over && ! on ? spans.find( icon => icon.deck[ 3 ] && densify( line, 5 ).filter( q => ! off( icon, q ) ).length > 3 ) : null;
		if ( part ) {

			let run = [];
			for ( const q of [ ...densify( line, 5 ), null ] ) if ( q && off( part, q ) ) run.push( q ); else { if ( run.length > 1 ) segments.push( [ type, run, p, flags ] ); run = []; }
			continue;

		}

		if ( on && ! on.way ) continue;
		if ( on ) { path = undefined; width = on.way; }
		const dock = terminals.length ? terminals.find( icon => line.every( q => onOwn( icon.ramps, ownAxes( icon, q[ 0 ] - icon.e, q[ 1 ] - icon.n ) ) ) ) : null;
		if ( dock?.ramps.gone?.some( ( [ x, z ] ) => [ line[ 0 ], line[ line.length - 1 ] ].some( q => { const at = ownAxes( dock, q[ 0 ] - dock.e, q[ 1 ] - dock.n ); return Math.hypot( at[ 0 ] - x, at[ 1 ] - z ) < 3; } ) ) ) continue;
		if ( dock && ( path || tunnel && dock.ramps.dug || ! bridge && dock.ramps.off?.some( ( [ x, z ] ) => [ line[ 0 ], line[ line.length - 1 ] ].some( q => { const at = ownAxes( dock, q[ 0 ] - dock.e, q[ 1 ] - dock.n ); return Math.hypot( at[ 0 ] - x, at[ 1 ] - z ) < 3; } ) ) ) ) continue;
		const ramp = dock && bridge ? rampAt( dock ) : null;
		if ( ramp ) width = dock.ramps.wide;
		// (A sidewalk or a crossing mapped as its own line: the street already brings its own.)
		if ( p.subclass === 'crosswalk' ) for ( const piece of clipLine( line, - half, - half, half, half ) ) crosswalks.push( dm( piece ) );
		if ( p.subclass === 'sidewalk' || p.subclass === 'crosswalk' || p.subclass === 'cycle_crossing' ) continue;
		const town = width;
		// (Not a footway's under a great building's own square, whose ramps would cut it up: Notre-Dame's crypt.)
		if ( tunnel && path && icons.some( icon => ( icon.flat || icon.street ) && line.some( q => Math.hypot( q[ 0 ] - icon.e, q[ 1 ] - icon.n ) < icon.reach + 110 ) ) ) continue;
		if ( tunnel ) { tunnels.push( { line, kind: path ? 'path' : 'road', half: path ? 2 : width / 2 + 1.2, width, cls: path ? 'path' : /^(motorway|trunk|primary|secondary)$/.test( kind ) ? 'major' : 'minor', oneway: path || kind === 'service' ? 0 : onlyOneWay( p ), as: flags?.dug, level: flags?.dug ? 1 : - ( levelOf( p, flags?.mid ?? 0.5 ) ?? - 1 ), name: tunnelName( p ) } ); continue; }
		if ( own ) width = own.wide;
		net.push( { line, deck: bridge, level: levelOf( p, flags?.mid ?? 0.5 ) ?? ( bridge ? 1 : 0 ), path: !! path, rail: false, pier: !! pier, width, rise: bridge ? riseOf( nameOf( p ) ) : 0, most: part_?.clearance, quay: !! part_?.bank && !! path !== !! bridge, ...own && { pin: own.rise }, ...ramp && { pin: ramp } } );
		const way = net.length - 1;
		let last = 0;
		for ( const whole of clipLine( bridge ? densify( line, 20 ) : line, - half, - half, half, half ) ) for ( const piece of runs( whole ) ) {

			// An old town's lane is as wide as its houses leave it, whatever its class says: with
			// sidewalks (2.5 m a side from 6 m up) where they fit, without where they don't.
			// (As wide as the city says it is between its kerbs, where it says: not a lane's or a motorway's.)
			const survey = path || bridge || ! SURVEYED.has( kind ) ? null : surveyOf( piece );
			const lanesWide = COUNTRY[ kind ], rural = survey || path || highway || link || own || dock || ! lanesWide || drive || part_?.canals ? 0 : countryside( piece );
			const mapped = rural ? Math.round( ( town - ( town - Math.min( town, lanesWide + ( broadRoads ? 1.4 : 0 ) ) ) * rural ) * 2 ) / 2 : town;
			let wide = mapped;
			// (Else its bike and bus lanes, as OpenStreetMap has them: lane-records.js.)
			const said = survey || path || highway || link || own ? null : laneOf?.( p );
			if ( said && ! bridge ) wide = widthFor( said, mapped, !! onlyOneWay( p ) );
			if ( survey ) { wide = Math.round( Math.min( 34, Math.max( 6, survey.line.width ) ) * 2 ) / 2; if ( Math.abs( wide - last ) < 1.1 ) wide = last; last = wide; }
			width = own?.wide ?? boards?.wide ?? fits( { mapped, wide, free: room( piece ), path, bridge, highway } );
			// (A street on to a bridge with lanes of its own has the same ones.)
			const leads = path || own || onlyOneWay( p ) ? null : ours.find( b => b.approach?.test( nameOf( p ) ) );
			if ( leads ) width = leads.wide( {}, 0 );
			if ( boards ) { piece.forEach( ( q, i ) => { piece[ i ] = [ q[ 0 ] + boards.shift[ 0 ], q[ 1 ] + boards.shift[ 1 ] ]; } ); walks.push( { line: piece, wide: boards.wide, shift: boards.shift } ); }

			let length = 0;
			for ( let i = 1; i < piece.length; i ++ ) length += Math.hypot( piece[ i ][ 0 ] - piece[ i - 1 ][ 0 ], piece[ i ][ 1 ] - piece[ i - 1 ][ 1 ] );
			if ( length < 1 ) continue;
			const cls = path ? 'path' : kind === 'motorway' || kind === 'trunk' || kind === 'primary' || kind === 'secondary' ? 'major' : 'minor';
			if ( bridge ) { decked.push( roads.length ); deckNames.set( roads.length, nameOf( p ) ); }
			// (A motorway's two sides are one-way whether the map says so or not, as it often doesn't: the Bayonne Bridge's.)
			const oneway = path || kind === 'service' ? 0 : onlyOneWay( p ) || ( own && kind === 'motorway' ? 1 : 0 );
			if ( oneway < 0 ) piece.reverse();
			pieceOf[ roads.length ] = way;
			if ( part_?.shopStreets?.test( `${ nameOf( p ) } ` ) ) shopRoads.add( roads.length );
			if ( winds( p, piece ) ) { width = part_.crooked.width; crooked.push( dm( piece ) ); }
			// (An outdoor stair, not one down to a station or up to a footbridge: which are real flights is known once the ground is, stairs-plan.js.)
			if ( kind === 'steps' && ! bridge && ( levelOf( p, flags?.mid ?? 0.5 ) ?? 0 ) === 0 ) { width = stairWidth( room( piece ), !! nameOf( p ) ); climbs.push( { line: piece, wide: width, named: !! nameOf( p ) } ); }
			roads.push( highway ? [ dm( piece ), width, cls, null, null, 0, 0, highway ] : [ dm( piece ), width, cls ] );
			if ( own ) ownRoads.set( roads[ roads.length - 1 ], own );
			if ( pier && bridge ) piered.add( roads[ roads.length - 1 ] );
			// (Its name, for the signs at the corners: corner-names.js, new-york-kerb.js.)
			if ( ! path && kind !== 'service' ) { const said = nameOf( p ); if ( said ) streetNames.set( roads[ roads.length - 1 ], said ); }
			// (What runs along it: street-section.js. Its line's been turned round to run with a one-way street's traffic.)
			const section = own?.section ? own.section( piece ) : leads ? sectionOn( leads, piece ) : survey && width >= 6 ? sectionFor( survey.line, width, { along: oneway < 0 ? ! survey.along : survey.along, oneway: !! oneway } ) : said && width >= 6 ? sectionFor( said, width, { along: oneway >= 0, oneway: !! oneway, hand: drivesOn( [ lat, lon ] ) } ) : null;
			// (Nothing painted on a dirt road, or on a small street of stone.)
			const surface = path ? 0 : surfaceOf( p );
			// (32: a cycleway, lane-marks.js and cyclists.js.)
			const cycles = path && ! boards && kind === 'cycleway' && ! own;
			if ( oneway || section || surface || cycles ) lanes[ roads[ roads.length - 1 ][ 0 ].slice( 0, 4 ).join() ] = [ surface, 0, 0, ( oneway ? 16 : 0 ) + ( cycles ? 32 : 0 ) + ( surface === 3 || surface === 2 && cls === 'minor' ? 1 : 0 ), ...section ? [ '', '', section ] : [] ];
			// (What its speed limit signs say: road-signs-plan.js.)
			const limit = path || kind === 'service' ? 0 : limitOf( p );
			if ( limit ) limits[ roads[ roads.length - 1 ][ 0 ].slice( 0, 4 ).join() ] = limit;
			// Where a drive could start: on the street nearest the middle, in the open (openStart, below).
			if ( ! path && kind !== 'motorway' && kind !== 'service' ) for ( let i = 1; i < piece.length; i ++ ) {

				const mx = ( piece[ i ][ 0 ] + piece[ i - 1 ][ 0 ] ) / 2, my = ( piece[ i ][ 1 ] + piece[ i - 1 ][ 1 ] ) / 2;
				let d = Math.hypot( mx, my ) + ( kind === 'unknown' ? 60 : 0 );
				let heading = Math.round( Math.atan2( piece[ i ][ 0 ] - piece[ i - 1 ][ 0 ], piece[ i ][ 1 ] - piece[ i - 1 ][ 1 ] ) * 180 / Math.PI );
				// By a landmark: on a street that leads up to it, far enough off to see it whole.
				if ( sight ) {

					const away = Math.hypot( sight.e - mx, sight.n - my ), toward = Math.atan2( sight.e - mx, sight.n - my ), cos = Math.cos( toward - heading * Math.PI / 180 );
					if ( ! oneway && cos < 0 ) heading += heading > 0 ? - 180 : 180;
					d = 1.5 * Math.abs( away - Math.max( 70, sight.far ?? sight.reach * 3.4 ) ) + 300 * ( 1 - ( oneway ? cos : Math.abs( cos ) ) ) + ( mapped >= 6 ? 0 : 150 );

				}
				startSpots.push( { d, at: [ + mx.toFixed( 1 ), + my.toFixed( 1 ) ], heading } );

			}

		}

	}

	const el = above.length ? aloftRecord() : null;

	// The stations of the trains (underground.js).
	const stations = [];
	for ( const [ type, at, p ] of base.layers.infrastructure ?? [] ) if ( type === 1 && STATION.test( p.class ?? '' ) ) stations.push( { x: at[ 0 ], y: at[ 1 ], name: nameOf( p ) } );
	// (All a listed city wants of this: scripts/make-under.mjs.)
	if ( mapped ) return mapped( { tunnels, stations, streets: net, read: read14 } );
	// (A track along in a street is a streetcar's, whatever it's called.)
	const paved = inStreet( rails, roads );
	trams.push( ...rails.filter( ( _, i ) => paved[ i ] ) );
	progress( 0.72, 'Shaping the ground' );
	// The ground: a height every `spacing` m, rows from the north, and what each spot is.
	// (Finer round a famous road: its bends lie closer than that above one another.)
	const spacing = drive ? 5 : 10;
	const columns = Math.round( 2 * half / spacing ) + 1, rows = columns;
	const heights = new Float32Array( columns * rows ), kinds = new Uint8Array( columns * rows );
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const [ la, lo ] = unproject( - half + c * spacing, half - r * spacing );
		heights[ r * columns + c ] = elevation.at( la, lo );

	}

	// How high the place is (m above the sea), before its waters are brought to 0: for its climate.
	let raised = 0;
	for ( let i = 0; i < heights.length; i ++ ) raised += ( Number.isFinite( heights[ i ] ) ? heights[ i ] : 0 ) / heights.length;
	// Each spot's real height above the sea (the ground is moved down to its waters further on): the snow's.
	const real = heights.slice();

	// A row or column of the model that's far off both its neighbours 30 m either side, which agree
	// with each other, is a fault in it: it takes their middle.
	for ( const [ dr, dc ] of [ [ 3, 0 ], [ 0, 3 ] ] ) {

		const from = heights.slice();
		for ( let r = dr; r < rows - dr; r ++ ) for ( let c = dc; c < columns - dc; c ++ ) {

			const a = from[ ( r - dr ) * columns + c - dc ], b = from[ ( r + dr ) * columns + c + dc ], mid = ( a + b ) / 2;
			if ( Math.abs( from[ r * columns + c ] - mid ) > 60 + Math.abs( a - b ) * 1.5 ) heights[ r * columns + c ] = mid;

		}

	}

	// (The model's steps and the roofs it sometimes keeps, smoothed a little.)
	for ( let pass = 0; pass < 2; pass ++ ) {

		const from = heights.slice();
		for ( let r = 1; r < rows - 1; r ++ ) for ( let c = 1; c < columns - 1; c ++ ) {

			const i = r * columns + c;
			heights[ i ] = ( from[ i ] * 4 + from[ i - 1 ] + from[ i + 1 ] + from[ i - columns ] + from[ i + columns ] ) / 8;

		}

	}

	const counts = { overStreets };
	const wood = new Uint8Array( columns * rows ), tended = new Uint8Array( columns * rows ), linksAt = new Uint8Array( columns * rows );
	// (Farms by what's grown, and which way each one's rows run: farm-plan.js.)
	const farm = new Uint8Array( columns * rows ), farmTurn = new Uint8Array( columns * rows );
	const paint = ( ring, kind, into = kinds, holes = [] ) => {

		let y0 = Infinity, y1 = - Infinity;
		for ( const p of ring ) { y0 = Math.min( y0, p[ 1 ] ); y1 = Math.max( y1, p[ 1 ] ); }
		const r0 = Math.max( 0, Math.ceil( ( half - y1 ) / spacing ) ), r1 = Math.min( rows - 1, Math.floor( ( half - y0 ) / spacing ) );
		for ( let r = r0; r <= r1; r ++ ) {

			const y = half - r * spacing;
			const xs = [];
			for ( const edge of [ ring, ...holes ] ) for ( let i = 0, j = edge.length - 1; i < edge.length; j = i ++ ) {

				const a = edge[ i ], b = edge[ j ];
				if ( ( a[ 1 ] > y ) !== ( b[ 1 ] > y ) ) xs.push( a[ 0 ] + ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) * ( b[ 0 ] - a[ 0 ] ) );

			}

			xs.sort( ( a, b ) => a - b );
			for ( let k = 0; k + 1 < xs.length; k += 2 ) {

				const c0 = Math.max( 0, Math.ceil( ( xs[ k ] + half ) / spacing ) ), c1 = Math.min( columns - 1, Math.floor( ( xs[ k + 1 ] + half ) / spacing ) );
				for ( let c = c0; c <= c1; c ++ ) into[ r * columns + c ] = kind;

			}

		}

	};

	// (The waters' own outlines, for where exactly the shore runs: shore.js.)
	const outlines = [], canals = [], dug = new Set();
	const polygons = ( layer, test ) => ( base.layers[ layer ] ?? [] ).filter( ( [ type, , p ] ) => type === 3 && test( p ) );
	for ( const [ , ring ] of polygons( 'land_use', p => GREEN_USE.has( p.subtype ) && p.class !== 'beach_resort' || p.class === 'grass' || p.class === 'meadow' || p.class === 'garden' ) ) if ( ! parks.some( park => onPark( park, ring, 0.6, 3 ) ) ) paint( ring, GREEN );
	for ( const [ , ring ] of polygons( 'land', p => GREEN_LAND.has( p.subtype ) ) ) paint( ring, GREEN );
	for ( const [ , ring ] of polygons( 'land_use', p => TENDED.has( p.subtype ) && p.class !== 'beach_resort' || p.class === 'garden' || p.class === 'allotments' ) ) if ( Math.abs( area2( ring ) ) < WILD_PARK ) paint( ring, 1, tended );
	for ( const ring of courses ) paint( ring, 1, linksAt );
	for ( const [ , ring ] of polygons( 'land_use', p => /^(fairway|green|tee|bunker|driving_range)$/.test( p.class ) ) ) paint( ring, 2, linksAt );
	// (Bare rock and scree, where the map has them: rocks.js.)
	for ( const [ , ring ] of polygons( 'land', p => p.subtype === 'rock' && /^(bare_rock|scree|rock|stone)$/.test( p.class ) ) ) paint( ring, ROCK );
	for ( const [ , ring ] of polygons( 'land', p => p.subtype === 'sand' ) ) paint( ring, SAND );
	for ( const [ , ring ] of polygons( 'land_use', p => p.class === 'beach' || p.class === 'beach_resort' ) ) paint( ring, SAND );
	for ( const ring of station?.rings ?? [] ) paint( ring, LAND );
	// (A landmark's own paved ground, whatever park it's in.)
	const yards = icons.filter( icon => icon.yard ).flatMap( icon => ( Array.isArray( icon.yard[ 0 ] ) ? icon.yard : [ icon.yard ] ).map( yard => ( { ...icon, yard, bare: undefined, at: [ icon.e, icon.n ] } ) ) );
	for ( const icon of yards ) paint( yardOf( icon, icon.e, icon.n ), LAND );
	// (A port's, whichever square its middle's in.)
	const ports = landmarks.filter( icon => icon.works ).map( icon => ( { ...icon, at: [ icon.e, icon.n ] } ) );
	for ( const icon of ports ) for ( const yard of icon.works ) paint( yardOf( { heading: icon.heading, yard }, icon.e, icon.n ), LAND );
	// (Gravel and dust round a landmark, and the lawns laid in it: icon-places.js's `grit`.)
	const gravel = icons.filter( icon => icon.grit && Math.hypot( icon.e, icon.n ) < half + 1200 );
	for ( const icon of gravel ) for ( const yard of icon.grit ) paint( yardOf( { heading: icon.heading, yard }, icon.e, icon.n ), BARE );
	if ( gravel.length ) for ( const [ , ring ] of polygons( 'land_use', p => p.class === 'grass' ) ) paint( ring, GREEN );
	// (An island is a hole in its river: Notre-Dame's stands in the Seine's, not under it.)
	// (But a city river's smallest are its bridges' piers, which river-bridges.js builds.)
	const islands = part_?.bank ? holes => holes.filter( hole => Math.abs( area2( hole ) ) > 700 ) : holes => holes;
	// (`canals`: a city at sea level, all whose canals are the sea's own water, however narrow.)
	// (A pool on a square is centimetres deep, not a pit with walls: a city says how small, m², it leaves them out from.)
	const shallow = ring => !! part_?.pools && Math.abs( area2( ring ) ) < part_.pools;
	const asBasin = ( ring, q ) => {

		if ( ! ring.length || ring.length > 80 ) return null;
		const m = ring.reduce( ( sum, c ) => [ sum[ 0 ] + c[ 0 ] / ring.length, sum[ 1 ] + c[ 1 ] / ring.length ], [ 0, 0 ] ), near = inFrame( ...m );
		const under = near ? kinds[ Math.round( ( half - m[ 1 ] ) / spacing ) * columns + Math.round( ( m[ 0 ] + half ) / spacing ) ] : LAND;
		const outline = basinOf( ring, { kind: q.class, paved: under === LAND } );
		if ( ! outline ) return null;
		// (Its neighbour's to build; there already; or in a landmark's model.)
		if ( ! near || basins.some( b => Math.hypot( b.at[ 0 ] - m[ 0 ], b.at[ 1 ] - m[ 1 ] ) < 4 ) ) return [];
		if ( icons.some( icon => { const a = icon.heading * Math.PI / 180, dx = m[ 0 ] - icon.e, dy = m[ 1 ] - icon.n; return icon.size && Math.abs( dx * Math.sin( a ) + dy * Math.cos( a ) ) < icon.size[ 0 ] / 2 && Math.abs( dx * Math.cos( a ) - dy * Math.sin( a ) ) < icon.size[ 1 ] / 2; } ) ) return [];
		// (Nor under a street's wheels: what the map puts there is a roundabout's, a little off.)
		if ( roads.some( ( [ line, , cls ] ) => { if ( cls === 'path' ) return false; for ( let i = 0; i + 3 < line.length; i += 2 ) { const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, dx = line[ i + 2 ] / 10 - ax, dy = line[ i + 3 ] / 10 - ay, t = Math.max( 0, Math.min( 1, ( ( m[ 0 ] - ax ) * dx + ( m[ 1 ] - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); if ( Math.hypot( ax + dx * t - m[ 0 ], ay + dy * t - m[ 1 ] ) < Math.sqrt( Math.abs( area2( ring ) ) / Math.PI ) ) return true; } return false; } ) ) return [];
		return Object.assign( outline.flatMap( c => [ Math.round( c[ 0 ] * 100 ), Math.round( c[ 1 ] * 100 ) ] ), { at: m } );

	};
	// (`basins`: the fountains and formal pools, in stone: basins.js. Each once, though two squares or two tiles of the map have it.)
	const basins = [], settlers = [];
	for ( const [ , ring, q, holes = [] ] of polygons( 'water', p => p.subtype !== 'ocean' && p.class !== 'swimming_pool' ) ) {

		// (Not a landmark's own basin: it's in its model.)
		const middle = ring.length < 60 && [ 0, 1 ].map( k => ring.reduce( ( sum, c ) => sum + c[ k ], 0 ) / ring.length );
		if ( middle && ( inYard( yards, ...middle ) || inPit( icons, ...middle ) ) ) continue;
		if ( shallow( ring ) ) continue;
		// (A sewage works' tanks stand on the ground: settlers.js. Its lagoons are ponds.)
		const tank = region && q.class === 'wastewater' ? settlerOf( ring ) : null;
		if ( tank ) { if ( inFrame( tank[ 0 ] / 10, tank[ 1 ] / 10 ) && ! settlers.some( t => Math.hypot( t[ 0 ] - tank[ 0 ], t[ 1 ] - tank[ 1 ] ) < 20 ) ) settlers.push( tank ); continue; }
		const basin = asBasin( ring, q );
		if ( basin ) { if ( basin.length ) basins.push( basin ); continue; }
		if ( q.class === 'fountain' ) continue;
		const land = islands( holes );
		paint( ring, part_?.canals && FLOWS.test( q.subtype ) ? SEA : LAKE, kinds, land );
		outlines.push( ring, ...land );
		if ( part_?.canals && FLOWS.test( q.subtype ) ) canals.push( [ ring, land ] );

	}
	for ( const [ , ring, , holes = [] ] of polygons( 'water', p => p.subtype === 'ocean' ) ) { const land = islands( holes ); paint( ring, SEA, kinds, land ); outlines.push( ring, ...land ); }
	// (A port's quay that the map has as a pier over the water: `wharf`.)
	for ( const icon of landmarks ) for ( const yard of icon.wharf ?? [] ) { const ring = yardOf( { heading: icon.heading, yard }, icon.e, icon.n ); paint( ring, LAND ); outlines.push( ring ); }
	// (An island of a landmark's own, out in the water: `isle`.)
	for ( const icon of landmarks ) if ( icon.isle ) {

		const a = icon.heading * Math.PI / 180;
		const ring = isleGround( icon.isle ).map( ( [ x, z ] ) => [ icon.e + x * Math.sin( a ) + z * Math.cos( a ), icon.n + x * Math.cos( a ) - z * Math.sin( a ) ] );
		paint( ring, GREEN );
		outlines.push( ring );

	}
	// (Breakwaters and groynes: a slim one the map has as land is sea bed under its own heap of rock, breakwaters-plan.js.)
	const spotOf = ( x, y ) => Math.min( rows - 1, Math.max( 0, Math.round( ( half - y ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( x + half ) / spacing ) ) );
	const breakwaters = wonder || ! region ? null : planBreakwaters( base.layers.infrastructure ?? [], {
		half, sea: ( x, y ) => kinds[ spotOf( x, y ) ] === SEA,
		free: ( x, y ) => ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ),
	} );
	for ( const ring of breakwaters ? heapRings( breakwaters ) : [] ) paint( ring, SEA );
	if ( breakwaters?.mounds.length ) counts.breakwaters = breakwaters.mounds.length;
	// (Its side canals are narrower than the grid's squares: all wide enough to be told, right along.)
	const narrows = canals.length ? narrowWaters( canals, { columns, rows, spacing, half }, { streets: roads.filter( ( _, i ) => ! decked.includes( i ) ).map( ( [ line, width ] ) => [ Array.from( { length: line.length / 2 }, ( _, i ) => [ line[ 2 * i ] / 10, line[ 2 * i + 1 ] / 10 ] ), width ] ) } ) : null;
	for ( const [ i, inside ] of narrows ?? [] ) if ( inside > 0 && kinds[ i ] !== SEA ) { dug.add( i ); kinds[ i ] = SEA; }
	for ( const [ , ring ] of polygons( 'land', p => p.subtype === 'forest' ) ) paint( ring, 1, wood );
	for ( const [ , ring ] of polygons( 'land_use', p => p.class === 'forest' ) ) paint( ring, 1, wood );
	const works = new Uint8Array( columns * rows );
	for ( const [ , ring ] of polygons( 'land_use', isWorks ) ) paint( ring, 1, works );
	// (The plain fields first, so a vineyard or a yard drawn inside one shows.)
	for ( const [ , ring, p, holes ] of polygons( 'land_use', p => farmOf( p ) ).sort( ( a, b ) => Math.abs( area2( b[ 1 ] ) ) - Math.abs( area2( a[ 1 ] ) ) ) ) {

		paint( ring, farmOf( p ), farm, holes );
		paint( ring, turnOf( ring ), farmTurn, holes );

	}
	// What covers the ground nobody mapped (the big patches first, so a clearing in a forest stays).
	const cover = new Uint8Array( columns * rows );
	{

		const span = ring => { let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity; for ( const q of ring ) { x0 = Math.min( x0, q[ 0 ] ); x1 = Math.max( x1, q[ 0 ] ); y0 = Math.min( y0, q[ 1 ] ); y1 = Math.max( y1, q[ 1 ] ); } return ( x1 - x0 ) * ( y1 - y0 ); };
		const patches = polygons( 'land_cover', q => COVER[ q.subtype ] ).map( ( [ , ring, q ] ) => [ span( ring ), ring, COVER[ q.subtype ] ] ).sort( ( a, b ) => b[ 0 ] - a[ 0 ] );
		for ( const [ , ring, kind ] of patches ) paint( ring, kind, cover );

	}

	// A lake or a wide river is water to sail like the sea. The game's water lies at height 0, so
	// the ground is lowered to bring each big water there: by the level of the nearest one, spread
	// smoothly between them (a river's fall along its valley goes with it; the hills beside keep
	// their height above their water). A pond stays a painted patch.
	// (How the ground is past the square's edge, evened as this square's is: ( column, row ) => m, and so many cells out.)
	let outer = null, outerCells = 0;
	if ( part_?.even && ! radar ) {

		const wet = i => kinds[ i ] === SEA || kinds[ i ] === LAKE, reach = Math.round( part_.even / spacing );
		// (`lows`: with a margin of the ground round the square, so that it's as even at the edge, where the next square's is too.)
		if ( ! part_.lows ) heights.set( evened( heights, { columns, rows, reach, wet } ) );
		else {

			const pad = reach + ( part_.smooth ?? 3 ), across = columns + 2 * pad, down = rows + 2 * pad, around = new Float32Array( across * down );
			const inner = i => { const c = i % across - pad, r = Math.floor( i / across ) - pad; return c >= 0 && r >= 0 && c < columns && r < rows ? r * columns + c : - 1; };
			for ( let i = 0; i < around.length; i ++ ) {

				const k = inner( i ), h = k >= 0 ? heights[ k ] : elevation.at( ...unproject( - half + ( i % across - pad ) * spacing, half - ( Math.floor( i / across ) - pad ) * spacing ) );
				around[ i ] = Number.isFinite( h ) ? h : 0;

			}

			const level = evened( around, { columns: across, rows: down, reach, low: part_.lows, passes: part_.smooth, wet: i => { const k = inner( i ); return k >= 0 && wet( k ); } } );
			// (`hills`: from the first height to the second, m above the sea, the ground's left more and more as it came: real hills beside a flat city.)
			const [ from, to ] = part_.hills ?? [ Infinity, Infinity ];
			const lowered = ( c, r ) => { const k = ( r + pad ) * across + c + pad, v = level[ k ], hill = v <= from ? 0 : Math.min( 1, ( v - from ) / ( to - from ) ); return v + ( around[ k ] - v ) * hill; };
			for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) heights[ r * columns + c ] = lowered( c, r );
			outer = ( c, r ) => { const h = around[ ( r + pad ) * across + c + pad ]; return h < 0.6 ? h : lowered( c, r ); };
			outerCells = pad;
			sunk( heights, { columns, rows, water: i => kinds[ i ] === LAKE, wet } );

		}

	}
	if ( radar ) {

		const seen = tilesOver( 14 ), xs = seen.map( t => t[ 1 ] ), ys = seen.map( t => t[ 2 ] );
		const made = townGround( {
			columns, rows, spacing, half, evened, built: ( built.layers.building ?? [] ).map( ( [ , ring ] ) => ring ),
			known: [ ...project( latOf( Math.max( ...ys ) + 1, 14 ), lonOf( Math.min( ...xs ), 14 ) ), ...project( latOf( Math.min( ...ys ), 14 ), lonOf( Math.max( ...xs ) + 1, 14 ) ) ],
			heightAt: ( c, r ) => c >= 0 && r >= 0 && c < columns && r < rows ? heights[ r * columns + c ] : elevation.at( ...unproject( c * spacing - half, half - r * spacing ) ),
			wet: i => kinds[ i ] === SEA || kinds[ i ] === LAKE,
			past: ( at, cells ) => { outer = at; outerCells = cells; },
		} );
		if ( made ) { heights.set( sunk( made, { columns, rows, water: i => kinds[ i ] === LAKE, wet: i => kinds[ i ] === SEA || kinds[ i ] === LAKE } ) ); counts.townGround = 1; }

	}
	// (With roofs still in it there, a freeway that crossed the edge of a square in Sydney ended 67 m up.)
	const outside = ( x, y ) => {

		const raw = elevation.at( ...unproject( x, y ) ), c = ( x + half ) / spacing, r = ( half - y ) / spacing;
		const off = outer ? Math.max( - c, - r, c - columns + 1, r - rows + 1 ) : Infinity, share = Math.min( 1, ( outerCells - 2 - off ) / 12 );
		if ( ! ( share > 0 ) ) return raw;
		const c0 = Math.floor( c ), r0 = Math.floor( r ), fc = c - c0, fr = r - r0, top = outer( c0, r0 ) * ( 1 - fc ) + outer( c0 + 1, r0 ) * fc, low = outer( c0, r0 + 1 ) * ( 1 - fc ) + outer( c0 + 1, r0 + 1 ) * fc;
		return raw + ( top + ( low - top ) * fr - raw ) * share;

	};
	settleShore();
	const before = heights.slice();
	if ( shift ) {

		// Joined to an area already built: moved down as that one was at its nearest spot, so the two
		// meet. A water that comes out at its level is sailed like its own; one higher up stays a patch.
		const { columns: sc, rows: sr, spacing: ss, half: sh, values, dx, dy } = shift;
		for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

			const x = - half + c * spacing - dx, y = half - r * spacing - dy;
			const cc = Math.min( sc - 1, Math.max( 0, Math.round( ( x + sh ) / ss ) ) ), rr = Math.min( sr - 1, Math.max( 0, Math.round( ( sh - y ) / ss ) ) );
			const i = r * columns + c;
			heights[ i ] -= values[ rr * sc + cc ];
			if ( kinds[ i ] === LAKE && heights[ i ] < 1.2 ) kinds[ i ] = SEA;

		}

	} else if ( wonder ) {

		// All of a wonder's country comes down by the same, so that it's one with its far cliffs (wonder-land.js).
		for ( let i = 0; i < heights.length; i ++ ) { heights[ i ] -= wonder.level; if ( kinds[ i ] === LAKE ) kinds[ i ] = heights[ i ] < 1.2 ? SEA : wonder.rapids ? BARE : LAKE; }
		const from = offsetOf( wonder, [ lat, lon ], cos0 );
		cutLedges( wonder, heights, { columns, rows, spacing, east: from.east - half, north: from.north + half, wide: from.wide } );

	} else if ( asItLies ) {

		asItIs( heights, kinds, columns, { SEA, LAKE } );

	} else {

		const level = new Float32Array( columns * rows ).fill( NaN ), seen = new Uint8Array( columns * rows );
		const queue = new Int32Array( columns * rows );
		let any = false;
		for ( let i = 0; i < kinds.length; i ++ ) {

			if ( seen[ i ] ) continue;
			if ( kinds[ i ] === SEA ) { level[ i ] = 0; any = true; continue; }
			if ( kinds[ i ] !== LAKE || seen[ i ] ) continue;
			// One water: its cells, flood-filled.
			let head = 0, tail = 0;
			queue[ tail ++ ] = i; seen[ i ] = 1;
			while ( head < tail ) {

				const k = queue[ head ++ ], r = ( k / columns ) | 0, c = k - r * columns;
				for ( const [ dr, dc ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) {

					const rr = r + dr, cc = c + dc;
					if ( rr < 0 || cc < 0 || rr >= rows || cc >= columns ) continue;
					const j = rr * columns + cc;
					if ( kinds[ j ] === LAKE && ! seen[ j ] ) { seen[ j ] = 1; queue[ tail ++ ] = j; }

				}

			}

			if ( tail < 150 ) continue;
			const cells = Array.from( queue.subarray( 0, tail ) );
			const sorted = cells.map( k => heights[ k ] ).sort( ( a, b ) => a - b );
			const middle = sorted[ sorted.length >> 1 ], still = sorted[ Math.floor( sorted.length * 0.9 ) ] - sorted[ Math.floor( sorted.length * 0.1 ) ] < 4;
			for ( const k of cells ) { level[ k ] = still ? middle : heights[ k ]; kinds[ k ] = SEA; }
			any = true;

		}

		if ( any ) {

			// Every spot takes its nearest water's level, then the levels are blurred over 400 m.
			let head = 0, tail = 0;
			for ( let i = 0; i < level.length; i ++ ) if ( ! Number.isNaN( level[ i ] ) ) queue[ tail ++ ] = i;
			while ( head < tail ) {

				const k = queue[ head ++ ], r = ( k / columns ) | 0, c = k - r * columns;
				for ( const [ dr, dc ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) {

					const rr = r + dr, cc = c + dc;
					if ( rr < 0 || cc < 0 || rr >= rows || cc >= columns ) continue;
					const j = rr * columns + cc;
					if ( Number.isNaN( level[ j ] ) ) { level[ j ] = level[ k ]; queue[ tail ++ ] = j; }

				}

			}

			const reach = 20, line = new Float32Array( Math.max( columns, rows ) );
			for ( let pass = 0; pass < 2; pass ++ ) for ( const across of [ true, false ] ) {

				const count = across ? columns : rows, lines = across ? rows : columns;
				for ( let l = 0; l < lines; l ++ ) {

					const at = k => across ? l * columns + k : k * columns + l;
					for ( let k = 0; k < count; k ++ ) line[ k ] = level[ at( k ) ];
					let sum = 0, n = 0;
					for ( let k = 0; k < Math.min( count, reach ); k ++ ) { sum += line[ k ]; n ++; }
					for ( let k = 0; k < count; k ++ ) {

						if ( k + reach < count ) { sum += line[ k + reach ]; n ++; }
						if ( k - reach - 1 >= 0 ) { sum -= line[ k - reach - 1 ]; n --; }
						level[ at( k ) ] = sum / n;

					}

				}

			}

			for ( let i = 0; i < heights.length; i ++ ) heights[ i ] -= level[ i ];

		} else {

			// No water to sail: the ground keeps its shape, lowered so its lowest spot is just above 0.
			let low = Infinity;
			for ( const h of heights ) low = Math.min( low, h );
			if ( low > 2 ) for ( let i = 0; i < heights.length; i ++ ) heights[ i ] -= low - 2;

		}

	}

	// How far each spot was moved down: an area joined to this one later is moved the same.
	const moved = new Float32Array( heights.length );
	for ( let i = 0; i < heights.length; i ++ ) moved[ i ] = before[ i ] - heights[ i ];
	if ( part_?.bank ) embank( part_.bank );
	const laid = part_?.beach ? layBeaches( part_.beach ) : null;
	for ( const icon of landmarks ) if ( icon.flat && ( icon.level !== undefined || icons.includes( icon ) ) ) level( icon );
	for ( const park of parks ) if ( park.lines.some( ( { line } ) => line.terrace ) ) for ( let i = 0; i < heights.length; i ++ ) if ( kinds[ i ] !== SEA ) heights[ i ] = banked( park, i % columns * spacing - half, half - Math.floor( i / columns ) * spacing, heights[ i ] );
	for ( const icon of icons ) if ( icon.lift ) lift( icon );
	for ( const icon of icons ) if ( icon.sink ) lift( icon, icon.sink, true );
	if ( airfield && ! part_?.canals ) levelAirfield();
	// The container docks (docks-plan.js): their stacks, cranes and ships, but where a landmark's own model has them; and their ground, level.
	const harbours = wonder || ! region ? { industrial: [], docks: [] } : planDocks( base.layers.land_use, {
		half, free: ( x, y ) => ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ),
		wet: ( x, y ) => kinds[ Math.min( rows - 1, Math.max( 0, Math.round( ( half - y ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( x + half ) / spacing ) ) ) ] === SEA,
	} );
	if ( harbours.industrial.length && ! part_?.canals ) counts.docks = levelDocks( harbours.grounds, { heights, columns, rows, spacing, half, wet: i => kinds[ i ] === SEA || kinds[ i ] === LAKE } );
	// (The works' own grounds where there's water for booms and barges to be tied up on: booms-plan.js.)
	const banks = wonder || ! region || ! kinds.includes( SEA ) ? [] : polygons( 'land_use', p => /^(industrial|port)$/.test( p.class ) ).filter( ( [ , ring ] ) => Math.abs( area2( ring ) ) > 8000 ).map( ( [ , ring ] ) => dm( ring ) );
	// The docks and yards for loose goods (bulk-plan.js): the same.
	const loose = wonder || ! region || drive ? [] : bulkGrounds( base.layers.land_use ), quayside = loose.length ? planQuays( loose, {
		half, free: ( x, y ) => ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ),
		wet: ( x, y ) => kinds[ Math.min( rows - 1, Math.max( 0, Math.round( ( half - y ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( x + half ) / spacing ) ) ) ] === SEA,
	} ) : { docks: [], loaders: [], ways: [] };
	if ( loose.length && ! part_?.canals ) counts.bulk = levelDocks( loose.filter( one => one.stuff !== 'indoors' || quayside.ways.length ).map( one => one.pieces ), { heights, columns, rows, spacing, half, wet: i => kinds[ i ] === SEA || kinds[ i ] === LAKE } );
	harbours.docks.push( ...quayside.docks );
	// (Tankers at the piers by an oil yard: tankers-plan.js.)
	const oilGrounds = wonder || ! region || drive ? [] : ( base.layers.land_use ?? [] ).filter( ( [ type, , p ] ) => type === 3 && isOilYard( p ) ).map( ( [ , ring ] ) => ring );
	const arms = [];
	if ( oilGrounds.length ) harbours.docks.push( ...planTankers( oilGrounds, ( base.layers.infrastructure ?? [] ).filter( ( [ type, , p ] ) => ( type === 2 || type === 3 ) && p.class === 'pier' && ! /"floating":"yes"/.test( p.source_tags ?? '' ) ).map( ( [ type, points ] ) => ( { ring: type === 3, points: Array.isArray( points[ 0 ]?.[ 0 ] ) ? points[ 0 ] : points, wide: 6 } ) ).filter( pier => pier.points.length > 1 ), {
		half, free: ( x, y ) => ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ),
		wet: ( x, y ) => kinds[ Math.min( rows - 1, Math.max( 0, Math.round( ( half - y ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( x + half ) / spacing ) ) ) ] === SEA,
		arms,
	} ) );
	for ( const [ x, y, heading ] of arms ) standalone.push( [ 'arms', x, y, 1, 25, 0, Math.round( heading * 100 ) ] );
	// (Their ground is what's spilled and driven in, not grass.)
	const dusty = new Uint8Array( heights.length );
	for ( const one of loose ) if ( one.stuff !== 'indoors' ) for ( const ring of one.pieces ) paint( ring, 1, dusty );
	// (And so's a quarry's, all but where its woods still stand.)
	for ( const [ , ring ] of polygons( 'land_use', p => !! quarryOf( p ) ) ) paint( ring, 2, dusty );
	// (All the ground a stadium stands on is made level, as its pitch is.)
	const pads = stands.filter( one => one.ground ).map( one => { const box = boxRound( one.ring ); return [ Math.round( box.x * 10 ), Math.round( box.y * 10 ), box.long, box.wide, Math.round( Math.atan2( box.dir[ 0 ], box.dir[ 1 ] ) * 100 ), 'stadium' ]; } );
	if ( pads.length ) gradePitches( pads, { heights, columns, rows, spacing, half, wet: i => kinds[ i ] === SEA || kinds[ i ] === LAKE } );
	counts.stands = stands.length;
	if ( sheds.length ) levelSheds( sheds.map( shed => shed.outline ), { heights, columns, rows, spacing, half, wet: i => kinds[ i ] === SEA || kinds[ i ] === LAKE } );
	if ( sports.pitches && ! drive ) counts.pitches = gradePitches( sports.pitches, { heights, columns, rows, spacing, half, wet: i => kinds[ i ] === SEA || kinds[ i ] === LAKE } );
	for ( const icon of landmarks ) if ( icon.isle ) for ( let i = 0; i < heights.length; i ++ ) {

		const dx = i % columns * spacing - half - icon.e, dy = half - Math.floor( i / columns ) * spacing - icon.n;
		if ( kinds[ i ] !== SEA && Math.abs( dx ) < icon.reach + 20 && Math.abs( dy ) < icon.reach + 20 ) heights[ i ] = isleHeight( icon.isle, ...ownAxes( icon, dx, dy ) ) ?? heights[ i ];

	}

	for ( let i = 0; i < heights.length; i ++ ) heights[ i ] = kinds[ i ] === SEA ? SEA_BED : Math.max( heights[ i ], 0.4 );
	let beds = [];	// (The streets with heights of their own: road-profiles.js.)
	counts.graded = grade();
	counts.beds = beds.length / 9;
	if ( drive ) setLand( drive, heights, { columns, rows, spacing, half } );
	raiseBridges();
	counts.bridges = deckBridges();
	if ( drive ) liftOver();
	const spare = ownBridges();
	stayedBridges();
	for ( const icon of spans ) layAcross( icon );
	const crossings = part_?.bank ? overRiver() : [], parkbridges = inThePark();
	const notHere = pylons();
	for ( const b of [ ...spare, ...moored() ] ) notHere.add( b );
	// (What the map has as buildings, and are boats: river-boats.js.)
	const cellAt = ( x, y ) => Math.min( rows - 1, Math.max( 0, Math.round( ( half - y ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( x + half ) / spacing ) ) );
	// (But for what stands on a pier: that's a building over the water.)
	const piers = ( base.layers.infrastructure ?? [] ).filter( ( [ type, , p ] ) => type === 3 && p.class === 'pier' ).map( ( [ , rings ] ) => Array.isArray( rings[ 0 ]?.[ 0 ] ) ? rings[ 0 ] : rings );
	const boats = boatsAfloat( records, outlines, { onWater: ( x, y ) => { const kind = kinds[ cellAt( x, y ) ]; if ( breakwaters && moundHeight( breakwaters.mounds, x, y ) !== null ) return false; return kind === SEA || kind === LAKE; }, piers, box: bounds, style: styleIndex( 'plain' ) } );
	for ( const b of boats.gone ) notHere.add( b );
	const jetties = overTheSea();
	// (The wide piers and jetties, mapped as outlines: pier-decks-plan.js. A landmark on the water has its own, as above.)
	const pierDecks = wonder || ! region ? [] : planPierDecks( base.layers.infrastructure ?? [], {
		half, wet: ( x, y ) => inFrame( x, y ) && kinds[ cellAt( x, y ) ] === SEA,
		free: ( x, y ) => ! landmarks.some( icon => { if ( icon.marina ) return false; if ( icon.afloat === undefined ) return !! partOf( icon, x - icon.e, y - icon.n ); const at = ownAxes( icon, x - icon.e, y - icon.n ); return Math.abs( at[ 0 ] ) < icon.size[ 0 ] / 2 && Math.abs( at[ 1 ] ) < icon.size[ 1 ] / 2; } ),
	} );
	if ( pierDecks.length ) counts.pierDecks = pierDecks.length;
	buildings.push( ...boats.come );
	const lifted = viaducts(), skyparks = parksOver();
	const under = goUnder();

	// The marinas' floats and the narrow piers the map has as lines, where they're out over the sea: harbour.js moors
	// boats along them, extras.js lays their planks, docks.js stands the pilings. ( A landmark on the water has its own,
	// but for one that says `marina`; and a footway along one is drawn with the streets. )
	function overTheSea() {

		const wet = ( [ x, y ] ) => inFrame( x, y ) && kinds[ cellAt( x, y ) ] === SEA, list = [], seen = new Set();
		const own = landmarks.filter( icon => icon.afloat !== undefined && ! icon.marina ), fleets = landmarks.filter( icon => icon.fleet );
		const ways = net.filter( w => w.path && ( w.deck || w.pier ) );
		const walked = ( [ x, y ] ) => ways.some( ( { line } ) => line.some( ( a, i ) => i && offLine( line[ i - 1 ], a, x, y ) < 2 ) );
		for ( const [ type, line, p ] of base.layers.infrastructure ?? [] ) {

			if ( type !== 2 || p.class !== 'pier' || line.length < 2 ) continue;
			const tags = p.source_tags ?? '', wide = Number( /"width\\?":\s*\\?"([\d.]+)/.exec( tags )?.[ 1 ] );
			const width = Math.min( 6, Math.max( 1.2, wide || ( /"floating\\?":\s*\\?"yes/.test( tags ) ? 2.2 : 2.6 ) ) );
			for ( let i = 1; i < line.length; i ++ ) {

				const a = line[ i - 1 ], b = line[ i ], mid = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
				const key = [ ...a, ...b ].map( Math.round ).join();
				if ( seen.has( key ) || Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) < 2 || ! wet( mid ) || ! wet( a ) && ! wet( b ) || walked( mid ) ) continue;
				if ( own.some( icon => { const at = ownAxes( icon, mid[ 0 ] - icon.e, mid[ 1 ] - icon.n ); return Math.abs( at[ 0 ] ) < icon.size[ 0 ] / 2 && Math.abs( at[ 1 ] ) < icon.size[ 1 ] / 2; } ) ) continue;
				seen.add( key );
				list.push( { far: Math.hypot( ...mid ), long: Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), float: [ [ ...a, ...b ].map( v => Math.round( v * 10 ) ), width, ...fleets.some( icon => Math.hypot( mid[ 0 ] - icon.e, mid[ 1 ] - icon.n ) < icon.fleet ) ? [ 1 ] : [] ] } );

			}

		}

		// (The nearest 9 km of them: about 2,000 boats, as Vancouver's harbour has.)
		let left = 9000;
		return list.sort( ( a, b ) => a.far - b.far ).filter( ( { long } ) => ( left -= long ) > 0 ).map( ( { float } ) => float );

	}

	/** A line in two where a terminal's `split` lies on it, if that's not at an end. */
	function cutAt( line, icon ) {

		const [ along, right ] = icon.ramps.split, h = icon.heading * Math.PI / 180;
		const x = icon.e + along * Math.sin( h ) + right * Math.cos( h ), y = icon.n + along * Math.cos( h ) - right * Math.sin( h );
		for ( let i = 1; i < line.length; i ++ ) {

			const a = line[ i - 1 ], b = line[ i ], dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], t = ( ( x - a[ 0 ] ) * dx + ( y - a[ 1 ] ) * dy ) / ( dx * dx + dy * dy || 1 );
			const q = [ a[ 0 ] + dx * t, a[ 1 ] + dy * t ];
			if ( t < 0 || t > 1 || Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) > 2 || [ line[ 0 ], line[ line.length - 1 ] ].some( e => Math.hypot( e[ 0 ] - q[ 0 ], e[ 1 ] - q[ 1 ] ) < 5 ) ) continue;
			return [ [ ...line.slice( 0, i ), q ], [ q, ...line.slice( i ) ] ];

		}

		return null;

	}

	function offLine( a, b, x, y ) {

		const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * dx + ( y - a[ 1 ] ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
		return Math.hypot( x - a[ 0 ] - dx * t, y - a[ 1 ] - dy * t );

	}

	// What a computer took for buildings from above, out on open water one or two together: a ferry at its landing, a barge.
	// (Many side by side are a village on stilts, or houseboats.)
	function moored() {

		const wet = ( [ x, y ] ) => { const c = Math.round( ( x + half ) / spacing ), r = Math.round( ( half - y ) / spacing ), kind = c >= 0 && r >= 0 && c < columns && r < rows ? kinds[ r * columns + c ] : LAND; return kind === SEA || kind === LAKE; };
		const afloat = [];
		for ( const [ b, { ring, p } ] of records ) if ( ! p[ '@name' ] && ! p.class && ! p.subtype && ring.every( wet ) ) afloat.push( { b, at: [ 0, 1 ].map( k => ring.reduce( ( sum, q ) => sum + q[ k ], 0 ) / ring.length ) } );
		return afloat.filter( a => wet( a.at ) && afloat.filter( o => Math.hypot( o.at[ 0 ] - a.at[ 0 ], o.at[ 1 ] - a.at[ 1 ] ) < 100 ).length < 3 ).map( a => a.b );

	}

	// A river between stone walls (regions.js's `bank`: how high (m) over it the city stands). The ground the map
	// gives is a radar's from orbit: roofs and all in a dense city, and running down into the water at the banks. So
	// none of it is lower than the walls, and what stands up out of the flat beside the river is let down to it, but
	// for a real hill. (Not toward the square's edge, where the next one's water is out of sight: the two still meet.)
	function embank( bank ) {

		// (A city at sea level is flat: its streets are all as high as its walls.)
		if ( part_.canals ) { for ( let i = 0; i < heights.length; i ++ ) if ( kinds[ i ] !== SEA ) heights[ i ] = bank; return; }
		const n = heights.length, far = awayFrom( i => kinds[ i ] === SEA );
		const ease = ( lo, hi, v ) => { const t = Math.max( 0, Math.min( 1, ( v - lo ) / ( hi - lo ) ) ); return t * t * ( 3 - 2 * t ); };
		for ( let i = 0; i < n; i ++ ) {

			if ( kinds[ i ] === SEA ) continue;
			const r = ( i / columns ) | 0, c = i - r * columns, edge = Math.min( r, c, rows - 1 - r, columns - 1 - c ) * spacing;
			const flat = bank + 0.03 * Math.min( far[ i ], 350 ) + 0.05 * Math.max( 0, far[ i ] - 350 ), over = heights[ i ] - flat;
			if ( over > 0 ) heights[ i ] -= over * ( 1 - ease( 8, 22, over ) ) * ease( 0, 250, edge );
			heights[ i ] = Math.max( heights[ i ], bank );

			// (`strand`: its beaches run down to the water from there, as Mostar's under the Old Bridge.)
			if ( part_.strand && kinds[ i ] === SAND ) heights[ i ] = Math.min( heights[ i ], 1.4 + 0.33 * Math.max( 0, far[ i ] - spacing ) );

		}

	}

	// How far (m) each spot of the ground is from the nearest one that is so.
	function awayFrom( is ) {

		const n = heights.length, far = new Float32Array( n ).fill( 1e5 ), a = spacing, b = spacing * 1.414;
		for ( let i = 0; i < n; i ++ ) if ( is( i ) ) far[ i ] = 0;
		const from = ( i, j, d ) => { if ( far[ j ] + d < far[ i ] ) far[ i ] = far[ j ] + d; };
		for ( const way of [ 1, - 1 ] ) for ( let q = 0; q < n; q ++ ) {

			const i = way > 0 ? q : n - 1 - q, r = ( i / columns ) | 0, c = i - r * columns, up = r - way, back = c - way;
			if ( back >= 0 && back < columns ) from( i, i - way, a );
			if ( up < 0 || up >= rows ) continue;
			from( i, i - way * columns, a );
			if ( c > 0 ) from( i, up * columns + c - 1, b );
			if ( c < columns - 1 ) from( i, up * columns + c + 1, b );

		}
		return far;

	}

	// Beaches under a steep town (regions.js's `beach`: how steep they are): the height map, with a spot every 30 m, has the hill run down
	// over them into the sea. They lie low along it, and the first houses behind a long one stand little higher; two streets back the hill is
	// itself again, and right behind a small cove, whose road may cross on a bridge. Gives how far each spot was let down.
	function layBeaches( steep ) {

		const sea = awayFrom( i => kinds[ i ] === SEA ), was = heights.slice(), whole = new Int32Array( heights.length ), isSand = i => kinds[ i ] === SAND && sea[ i ] < 120;
		for ( let s = 0; s < heights.length; s ++ ) if ( isSand( s ) && ! whole[ s ] ) {

			const part = [ s ];
			whole[ s ] = 1;
			for ( const i of part ) for ( const [ dc, dr ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) {

				const c = i % columns + dc, r = Math.floor( i / columns ) + dr, j = r * columns + c;
				if ( c >= 0 && r >= 0 && c < columns && r < rows && isSand( j ) && ! whole[ j ] ) { whole[ j ] = 1; part.push( j ); }

			}

			for ( const i of part ) whole[ i ] = part.length;

		}

		const long = awayFrom( i => whole[ i ] * spacing * spacing >= 3500 ), any = awayFrom( i => whole[ i ] > 0 );
		const behind = ( d, near, rise ) => 3.5 + 0.22 * Math.min( d, near ) + rise * Math.max( 0, Math.min( d, 45 ) - near ) + Math.max( rise, 1.6 ) * Math.max( 0, d - 45 );
		for ( let i = 0; i < heights.length; i ++ ) if ( kinds[ i ] !== SEA ) heights[ i ] = Math.min( heights[ i ], ! any[ i ] ? 1 + steep * sea[ i ] : Math.min( behind( long[ i ], 30, 0.75 ), behind( any[ i ], 8, 3 ) ) );
		return was.map( ( h, i ) => h - heights[ i ] );

	}

	// The height map has false hills out on the water here and there (New York's harbour stands 10 to 20 m up round Ellis
	// Island), and the land's edge beside one takes after it, in a row of dunes: there, it's no higher than the land behind it.
	function settleShore() {

		const near = new Uint8Array( heights.length ), at = ( i, dr, dc ) => { const c = i % columns + dc, r = Math.floor( i / columns ) + dr; return c < 0 || r < 0 || c >= columns || r >= rows ? - 1 : r * columns + c; };
		const round = ( i, reach, see ) => { for ( let dr = - reach; dr <= reach; dr ++ ) for ( let dc = - reach; dc <= reach; dc ++ ) { const j = at( i, dr, dc ); if ( j >= 0 && ( Math.abs( dr ) === reach || Math.abs( dc ) === reach ) ) see( j ); } };
		const edge = [];
		for ( let i = 0; i < heights.length; i ++ ) if ( kinds[ i ] === SEA && heights[ i ] > 3 ) for ( const reach of [ 1, 2 ] ) round( i, reach, j => { if ( kinds[ j ] !== SEA && kinds[ j ] !== LAKE && ! near[ j ] ) { near[ j ] = 1; edge.push( j ); } } );
		const kept = edge.map( i => {

			for ( let reach = 1; reach < 7; reach ++ ) {

				let high = - Infinity;
				round( i, reach, j => { if ( kinds[ j ] !== SEA && kinds[ j ] !== LAKE && ! near[ j ] ) high = Math.max( high, heights[ j ] ); } );
				if ( high > - Infinity ) return Math.min( heights[ i ], high );

			}

			return heights[ i ];

		} );
		edge.forEach( ( i, k ) => { heights[ i ] = kept[ k ]; } );

	}

	// The ground under a great building (icon-places.js's `flat`) made level, as it was for it: all of it at the height of
	// its middle, eased back to the lie of the land over 30 m. A number: so are the squares that many metres round it, at the height
	// of their lower parts (the height map takes a cathedral's roof for a hill, and slopes the square up to it).
	// A hill the height map has worn down, put back by a landmark that stands on it (icon-places.js's `lift`). Its height is over the
	// water there, or with `asl` over the sea (a town with no water stands on its own lowest spot, wherever its square happens to end).
	// (down: the other way about, for a shore road at the foot of a cliff that the height map has smeared over it: icon-places.js's `sink`.)
	function lift( icon, spots = icon.lift, down = false ) {

		for ( const [ x, z, near, far, over ] of spots ) for ( let i = 0; i < heights.length; i ++ ) {

			if ( kinds[ i ] === SEA ) continue;
			const high = over - ( icon.asl ? moved[ i ] : 0 );
			const [ u, v ] = ownAxes( icon, - half + ( i % columns ) * spacing - icon.e, half - Math.floor( i / columns ) * spacing - icon.n ), off = Math.hypot( u - x, v - z );
			if ( off > far || ( down ? heights[ i ] < high : heights[ i ] > high ) ) continue;
			const t = Math.max( 0, ( off - near ) / ( far - near ) );
			heights[ i ] += ( high - heights[ i ] ) * ( 1 - t * t * ( 3 - 2 * t ) );

		}

	}

	function level( icon ) {

		const y = evenGround( icon, { heights, columns, rows, spacing, west: - half, north: half }, i => kinds[ i ] === SEA, typeof icon.flat === 'number' ? icon.flat : 10 );
		if ( y === null || ! icon.hollow ) return;
		const a = icon.heading * Math.PI / 180;
		const [ hx0, hz0, hx1, hz1, deep ] = icon.hollow;
		for ( let i = 0; i < heights.length; i ++ ) {

			const dx = - half + ( i % columns ) * spacing - icon.e, dy = half - Math.floor( i / columns ) * spacing - icon.n;
			const x = dx * Math.sin( a ) + dy * Math.cos( a ), z = dx * Math.cos( a ) - dy * Math.sin( a );
			heights[ i ] = Math.min( heights[ i ], y - deep + Math.hypot( Math.max( hx0 - x, 0, x - hx1 ), Math.max( hz0 - z, 0, z - hz1 ) ) * 1.8 );

		}

	}

	// Streets cut level across, as they're built: the ground within a street's width and sidewalks
	// of its middle is brought to the height of its middle there, and eased back to the hillside
	// over the next 8 m, so a street across a slope is a shelf in it, not a tilted strip (build.js
	// lays each street level across). Bridges, tunnels and footpaths are left as they are.
	function grade() {

		// (Between a river's walls the water's bed is no part of the ground: a street along the quay doesn't lean down to it.)
		const before = part_?.bank ? heights.map( ( h, i ) => kinds[ i ] === SEA ? part_.bank : h ) : heights.slice(), target = new Float32Array( heights.length ), near = new Float32Array( heights.length ).fill( Infinity ), wide = new Float32Array( heights.length );
		const ground = ( x, y, land = before ) => {

			const c = Math.min( Math.max( ( x + half ) / spacing, 0 ), columns - 1.001 ), r = Math.min( Math.max( ( half - y ) / spacing, 0 ), rows - 1.001 );
			const c0 = Math.floor( c ), r0 = Math.floor( r ), fc = c - c0, fr = r - r0, i = r0 * columns + c0;
			const top = land[ i ] + ( land[ i + 1 ] - land[ i ] ) * fc, low = land[ i + columns ] + ( land[ i + columns + 1 ] - land[ i + columns ] ) * fc;
			return top + ( low - top ) * fr;

		};
		const skip = new Set( decked );
		const profiles = profileHighways( ground, skip );
		// (A famous drive's own road is laid to its own heights: setLand. The highways have theirs.)
		// (By the water, as high as the land there is, not down to its bed.)
		const shored = ( x, y, land = before ) => {

			const c = Math.min( Math.max( Math.floor( ( x + half ) / spacing ), 0 ), columns - 2 ), r = Math.min( Math.max( Math.floor( ( half - y ) / spacing ), 0 ), rows - 2 ), i = r * columns + c;
			const four = [ i, i + 1, i + columns, i + columns + 1 ], dry = four.filter( k => kinds[ k ] !== SEA );
			return dry.length === 4 ? ground( x, y, land ) : dry.length ? Math.max( ground( x, y, land ), dry.reduce( ( sum, k ) => sum + land[ k ], 0 ) / dry.length ) : Math.max( 1, ground( x, y, land ) );

		};
		const streets = drive ? [] : roads.flatMap( ( [ flat, width, cls ], id ) => {

			if ( cls === 'path' || skip.has( id ) || flat.length < 4 ) return [];
			const line = [];
			for ( let i = 0; i < flat.length; i += 2 ) line.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
			// (A town's street has its sidewalks on the same shelf: pavement.js.)
			return [ { id, line, wide: width / 2, name: roads[ id ][ 7 ] === HIGHWAY ? 'highway' : streetNames.get( roads[ id ] ), ...( width >= 6 && ! roads[ id ][ 7 ] && countryside( line ) < 1 ? { shelf: 2.8 } : {} ) } ];

		} );
		// In a town the height map has its houses and trees in it, a metre or three up and down between streets that are flat:
		// the land leaves a street's height over a longer way there. What's further off than that is a hill, and stays one.
		const EASY_LAND = 24, town = new Set( streets.filter( one => one.shelf ).map( one => one.id ) ), slow = new Uint8Array( heights.length );
		// (`only`: the streets it's brought to, all of them unless said.)
		const bring = ( only = null ) => {

			near.fill( Infinity );
			roads.forEach( ( [ line, width, cls ], index ) => {

				if ( cls === 'path' || skip.has( index ) || only && ! only.has( index ) ) return;
				const flat = width / 2 + 3, reach = flat + ( town.has( index ) ? 8 + EASY_LAND : 8 ), profile = profiles.get( index );
				let along = 0, last = 0;
				for ( let k = 0; k + 3 < line.length; k += 2 ) {

					const x0 = line[ k ] / 10, y0 = line[ k + 1 ] / 10, x1 = line[ k + 2 ] / 10, y1 = line[ k + 3 ] / 10;
					const ex = x1 - x0, ey = y1 - y0, l2 = ex * ex + ey * ey || 1;
					along += last;
					last = Math.sqrt( ex * ex + ey * ey );
					const c0 = Math.max( 0, Math.floor( ( Math.min( x0, x1 ) - reach + half ) / spacing ) ), c1 = Math.min( columns - 1, Math.ceil( ( Math.max( x0, x1 ) + reach + half ) / spacing ) );
					const r0 = Math.max( 0, Math.floor( ( half - Math.max( y0, y1 ) - reach ) / spacing ) ), r1 = Math.min( rows - 1, Math.ceil( ( half - Math.min( y0, y1 ) + reach ) / spacing ) );
					for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) {

						const i = r * columns + c;
						if ( kinds[ i ] === SEA ) continue;
						const x = - half + c * spacing, y = half - r * spacing;
						const t = Math.max( 0, Math.min( 1, ( ( x - x0 ) * ex + ( y - y0 ) * ey ) / l2 ) );
						const d = Math.hypot( x - x0 - ex * t, y - y0 - ey * t );
						if ( d > reach || d >= near[ i ] ) continue;
						near[ i ] = d; wide[ i ] = flat; slow[ i ] = town.has( index ) ? 1 : 0; target[ i ] = profile ? profile( along + last * t ) : ground( x0 + ex * t, y0 + ey * t );

					}

				}

			} );
			let count = 0;
			for ( let i = 0; i < heights.length; i ++ ) {

				if ( near[ i ] === Infinity ) continue;
				const hill = Math.min( 1, Math.max( 0, ( Math.abs( before[ i ] - target[ i ] ) - 2 ) / 3 ) ), over = 8 + slow[ i ] * EASY_LAND * ( 1 - hill );
				const k = Math.max( 0, Math.min( 1, ( near[ i ] - wide[ i ] ) / over ) ), ease = k * k * ( 3 - 2 * k );
				heights[ i ] = Math.max( 0.4, target[ i ] + ( before[ i ] - target[ i ] ) * ease );
				count ++;

			}
			return count;

		};
		// A lane or a driveway in a town goes by the land its streets leave, not by the height map's: it stood on a bank of its own
		// a metre or two over a parking lot that had been brought down to the street.
		const lanes = town.size ? streets.filter( one => ! one.shelf && one.wide < 3 && ! profiles.has( one.id ) ) : [];
		if ( lanes.length ) {

			const was = heights.slice();
			bring( town );
			const eased = heights.slice();
			for ( const one of lanes ) one.land = ( x, y ) => shored( x, y, eased );
			heights.set( was );

		}

		for ( const [ id, profile ] of roadProfiles( streets.map( one => profiles.has( one.id ) ? { ...one, was: profiles.get( one.id ) } : one ), ( x, y ) => shored( x, y ), half, { bores: tunnels.flatMap( one => one.kind === 'road' ? [ one.line[ 0 ], one.line[ one.line.length - 1 ] ] : [] ), held: [ ...skip ].flatMap( id => { const flat = roads[ id ]?.[ 0 ] ?? []; return flat.length < 4 ? [] : [ flat.slice( 0, 2 ), flat.slice( - 2 ) ].map( ( [ x, y ] ) => [ x / 10, y / 10 ] ); } ) } ) ) profiles.set( id, profile );
		const count = bring();
		beds = bedsOf( streets.map( one => ( { ...one, profile: profiles.get( one.id ) } ) ), { heights, columns, rows, spacing, half, still: i => kinds[ i ] === SEA } );
		return count;

	}

	// How high the highways on the ground run (highways.js), by their place in the list.
	function profileHighways( ground, skip ) {

		const ways = [], cells = new Map(), S = 40;
		roads.forEach( ( road, id ) => {

			if ( ! road[ 7 ] || skip.has( id ) ) return;
			const line = [];
			for ( let i = 0; i < road[ 0 ].length; i += 2 ) line.push( [ road[ 0 ][ i ] / 10, road[ 0 ][ i + 1 ] / 10 ] );
			ways.push( { id, line } );
			if ( road[ 7 ] === HIGHWAY ) for ( let i = 1; i < line.length; i ++ ) for ( const p of dense( [ line[ i - 1 ], line[ i ] ], S / 2 ) ) { const key = Math.floor( p[ 0 ] / S ) * 65536 + Math.floor( p[ 1 ] / S ); if ( ! cells.has( key ) ) cells.set( key, new Set() ); cells.get( key ).add( [ line[ i - 1 ], line[ i ] ] ); }

		} );
		if ( ! ways.length ) return new Map();
		// Where a street passes over one: how far short of room it is, by the ground at its ends.
		const over = [];
		for ( const { line, deck, path, rail } of net ) if ( deck && ! path && ! rail ) {

			const ends = Math.min( ground( ...line[ 0 ] ), ground( ...line[ line.length - 1 ] ) );
			let long = 0;
			for ( let i = 1; i < line.length; i ++ ) long += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] );
			if ( long > 160 ) continue;
			const spots = dense( line, 8 );
			for ( let i = 1; i < spots.length; i ++ ) for ( const [ c, d ] of cells.get( Math.floor( spots[ i ][ 0 ] / S ) * 65536 + Math.floor( spots[ i ][ 1 ] / S ) ) ?? [] ) {

				const [ a, b ] = [ spots[ i - 1 ], spots[ i ] ], ux = b[ 0 ] - a[ 0 ], uy = b[ 1 ] - a[ 1 ], vx = d[ 0 ] - c[ 0 ], vy = d[ 1 ] - c[ 1 ], det = ux * vy - uy * vx;
				if ( Math.abs( det ) < 1e-6 ) continue;
				const t = ( ( c[ 0 ] - a[ 0 ] ) * vy - ( c[ 1 ] - a[ 1 ] ) * vx ) / det, s = ( ( c[ 0 ] - a[ 0 ] ) * uy - ( c[ 1 ] - a[ 1 ] ) * ux ) / det;
				if ( t < 0 || t > 1 || s < 0 || s > 1 ) continue;
				const x = a[ 0 ] + ux * t, y = a[ 1 ] + uy * t, h = ground( x, y ), short = Math.min( 2.6, CLEAR + 0.6 - ( ends - h ), h - 1.5 );
				if ( short > 0.2 ) over.push( { x, y, short } );

			}

		}

		return highwayProfiles( ways, ground, over );

	}

	// The map calls the few metres of road under a bridge tower's arch (Tower Bridge's, the Queensboro's, one
	// at the end of the Charles Bridge) a tunnel, and a tunnel is dug under the ground: it left a gap in the
	// deck there, over the river. One no longer than that which meets a bridge is part of it where a bridge
	// goes on at its other end, and the street up to it where none does.
	function throughTowers() {

		const kindOf = ( [ type, , p, flags ] ) => type !== 2 || p.subtype !== 'road' ? null : ( flags ? flags.tunnel : share( p.road_flags, 'is_tunnel' ) > 0.5 ) ? 'tunnel' : ( flags ? flags.bridge : share( p.road_flags, 'is_bridge' ) > 0.3 ) ? 'bridge' : null;
		const keyOf = ( x, y ) => Math.round( x / 2 ) * 1048576 + Math.round( y / 2 ), ends = new Set(), met = ( [ x, y ] ) => { for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) if ( ends.has( ( Math.round( x / 2 ) + i ) * 1048576 + Math.round( y / 2 ) + j ) ) return true; return false; };
		const short = [];
		for ( const s of segments ) {

			const kind = kindOf( s ), line = s[ 1 ];
			if ( kind === 'bridge' ) for ( const [ x, y ] of [ line[ 0 ], line[ line.length - 1 ] ] ) ends.add( keyOf( x, y ) );
			if ( kind !== 'tunnel' || ( levelOf( s[ 2 ], s[ 3 ]?.mid ?? 0.5 ) ?? 0 ) < 0 ) continue;
			let length = 0;
			for ( let i = 1; i < line.length; i ++ ) length += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] );
			if ( length <= 40 ) short.push( s );

		}

		for ( const s of short ) {

			const line = s[ 1 ], at = [ line[ 0 ], line[ line.length - 1 ] ].filter( met ).length;
			if ( at ) s[ 3 ] = { tunnel: false, bridge: at === 2, mid: s[ 3 ]?.mid ?? 0.5 };

		}

	}

	// Nor is a street dug under what's only built over it (covered-streets.js). (One through a building is goUnder's to leave open.)
	function stayUp() {

		const short = [], ground = [], paths = [], rest = [], { built } = finder( [], buildings ), lower = ( [ , , p, flags ] ) => levelOf( p, flags?.mid ?? 0.5 ) ?? 0;
		for ( const s of segments ) {

			const [ type, line, p, flags ] = s, rail = p.subtype === 'rail';
			if ( type !== 2 || line.length < 2 || p.subtype !== 'road' && ! rail ) continue;
			const said = rail ? p.rail_flags : p.road_flags, tunnel = flags ? flags.tunnel : share( said, 'is_tunnel' ) > ( rail ? 0.3 : 0.5 );
			if ( ! tunnel ) { if ( ! ( flags ? flags.bridge : share( said, 'is_bridge' ) > 0.3 ) && ! /crosswalk|crossing|sidewalk/.test( p.subclass ?? '' ) ) ( PATHS[ p.class ] ? paths : ground ).push( line ); continue; }
			if ( PATHS[ p.class ] ) continue;
			if ( rail || flags?.dug || lower( s ) < - 1 || dense( line, 3 ).some( q => built( ...q ) ) ) { if ( ! rail ) rest.push( line ); continue; }
			short.push( s );

		}

		if ( short.length ) for ( const i of coveredStreets( short.map( s => s[ 1 ] ), ground, rest, ( x, y ) => elevation.at( ...unproject( x, y ) ), { low: i => lower( short[ i ] ) < 0, paths } ) ) short[ i ][ 3 ] = { bridge: false, mid: 0.5, ...short[ i ][ 3 ], tunnel: false };

	}

	// A bike lane or a footway along a bridge is on it, also where the map doesn't say so (bridge-paths.js).
	function alongBridges() {

		const paths = [], bridges = [], below = [];
		for ( const s of segments ) {

			const [ type, line, p, flags ] = s, rail = p.subtype === 'rail';
			if ( type !== 2 || line.length < 2 || p.subtype !== 'road' && ! rail ) continue;
			const said = rail ? p.rail_flags : p.road_flags, up = flags ? flags.bridge && ! flags.tunnel : share( said, 'is_bridge' ) > 0.3;
			if ( flags ? flags.tunnel : share( said, 'is_tunnel' ) > 0.3 ) continue;
			if ( PATHS[ p.class ] ) { if ( ! up && p.class !== 'steps' && ! /crosswalk|crossing|sidewalk/.test( p.subclass ?? '' ) && ! ( levelOf( p, flags?.mid ?? 0.5 ) < 0 ) ) paths.push( s ); continue; }
			// (Nobody walks along a motorway's.)
			if ( ! up ) below.push( line ); else if ( ! rail && p.class !== 'motorway' ) bridges.push( { line, half: ( ROADS[ p.class ] ?? 6 ) / 2 } );

		}

		const found = new Map();
		for ( const one of pathsOnBridges( paths.map( s => s[ 1 ] ), bridges, ( x, y ) => elevation.at( ...unproject( x, y ) ), below ) ) { const s = paths[ one.path ]; if ( ! found.has( s ) ) found.set( s, [] ); found.get( s ).push( one ); }
		if ( ! found.size ) return;
		for ( const s of segments.splice( 0 ) ) {

			if ( ! found.has( s ) ) { segments.push( s ); continue; }
			const [ type, line, p, flags ] = s, along = [ 0 ];
			for ( let i = 1; i < line.length; i ++ ) along.push( along[ i - 1 ] + Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) );
			const total = along[ along.length - 1 ], at = d => { let i = 1; while ( i < along.length - 1 && along[ i ] < d ) i ++; const t = along[ i ] > along[ i - 1 ] ? ( d - along[ i - 1 ] ) / ( along[ i ] - along[ i - 1 ] ) : 0; return line[ i ].map( ( v, k ) => line[ i - 1 ][ k ] + ( v - line[ i - 1 ][ k ] ) * t ); };
			const cut = ( from, to, as ) => { if ( to - from > 0.5 ) segments.push( [ type, [ at( from ), ...line.filter( ( _, i ) => along[ i ] > from + 0.1 && along[ i ] < to - 0.1 ), at( to ) ], p, as ] ); };
			let last = 0;
			// (One that's in the bridge's own street has its bike lane there: none of its own.)
			for ( const { from, to, on } of found.get( s ) ) { cut( last, from, flags ); if ( ! on ) cut( from, to, { mid: 0.5, ...flags, tunnel: false, bridge: true } ); last = to; }
			cut( last, total, flags );

		}

	}

	// The map's ways on one of the bridges with shapes of their own, each cut where that begins and ends, and what's on it laid where
	// the bridge has it (own-bridges.js).
	function takeOver( b ) {

		for ( const s of segments.splice( 0 ) ) {

			const [ type, line, p, flags ] = s, named = type === 2 && p.subtype === 'road' && ( b.test.test( nameOf( p ) ) || !! PATHS[ p.class ] && ! nameOf( p ) && walksOn( b, line ) );
			const laid = named ? layWay( b, line, { path: !! PATHS[ p.class ] || p.class === 'pedestrian', bike: p.class === 'cycleway', name: nameOf( p ), level: levelOf( p, flags?.mid ?? 0.5 ) ?? 0 } ) : null;
			if ( ! laid ) { segments.push( s ); continue; }
			for ( const { line: part, on, by, dug } of laid ) {

				segments.push( [ 2, part, p, on || dug ? { mid: 0.5, ...flags, tunnel: !! dug, bridge: ! dug, dug } : flags ] );
				if ( on ) onOurs.set( part, on );
				if ( by ) byOurs.set( part, by );

			}

		}

	}

	// A railway through the square that's a bridge or a tunnel in parts, with too few joints here to tell which parts: followed
	// out a tile at a time till there are enough (flag-spans.js). Nothing else in those tiles is used.
	async function followRails() {

		for ( let round = 0; round < 4; round ++ ) {

			const more = new Map(), after = new Set();
			for ( const [ id, { p, pieces } ] of parted ) {

				if ( p.subtype !== 'rail' ) continue;
				// (Nearly all of it one or the other, or neither: taken as all of it.)
				const parts = [ 'is_tunnel', 'is_bridge' ].map( flag => share( p.rail_flags ?? '', flag ) );
				if ( Math.max( ...parts ) > 0.9 || parts[ 0 ] + parts[ 1 ] < 0.1 ) continue;
				const lines = joinPieces( pieces );
				if ( ! lines.some( line => line.some( ( [ x, y ] ) => Math.max( Math.abs( x ), Math.abs( y ) ) < half ) && ! sharesOf( line, ownEnds( line, lines.length === 1, id ), p, joints ) ) ) continue;
				after.add( id );
				if ( ! traced.has( id ) ) traced.set( id, new Set() );
				for ( const line of lines ) for ( const tile of [ tileEnd( line[ 0 ], line[ 1 ] ), tileEnd( line[ line.length - 1 ], line[ line.length - 2 ] ) ] ) if ( tile && ! seen.has( tile ) && ! traced.get( id ).has( tile ) ) more.set( tile, tile.split( ',' ).map( Number ) );

			}

			if ( ! more.size || more.size > 6 ) return;
			try {

				const { layers } = await read( 'transportation', 14, [ ...more.values() ] );
				for ( const id of after ) for ( const tile of more.keys() ) traced.get( id ).add( tile );
				for ( const s of layers.segment ?? [] ) if ( s[ 0 ] === 2 && after.has( s[ 2 ].id ) ) parted.get( s[ 2 ].id ).pieces.push( s[ 1 ] );
				joints = new Map( [ ...jointSpots( layers.segment ?? [], tileEnd ), ...joints ] );

			} catch { return; }

		}

	}

	// A bridge that runs on past the map tiles over this square: the next ones along it too, so its
	// height is worked out from the whole of it, here as in the square next door.
	async function followBridges() {

		for ( let round = 0; round < 4; round ++ ) {

			const more = new Map();
			for ( const [ type, line, p ] of ways.layers.segment ?? [] ) {

				if ( type !== 2 || p.subtype !== 'road' || PATHS[ p.class ] || ! /is_bridge|is_tunnel/.test( p.road_flags ?? '' ) ) continue;
				for ( const [ [ x, y ], [ bx, by ] ] of [ [ line[ 0 ], line[ 1 ] ], [ line[ line.length - 1 ], line[ line.length - 2 ] ] ] ) {

					// (The tile a step on from its end.)
					const l = Math.hypot( x - bx, y - by ) || 1, [ la, lo ] = unproject( x + ( x - bx ) / l * 2, y + ( y - by ) / l * 2 );
					const tile = [ 14, Math.floor( tileX( lo, 14 ) ), Math.floor( tileY( la, 14 ) ) ];
					if ( ! seen.has( tile.join() ) && Math.max( Math.abs( x ), Math.abs( y ) ) < half + 2500 ) more.set( tile.join(), tile );

				}

			}

			if ( ! more.size || more.size > 6 ) return;
			for ( const key of more.keys() ) seen.add( key );
			try {

				const [ added ] = await Promise.all( [ read( 'transportation', 14, [ ...more.values() ] ), elevation.add( [ ...more.values() ] ) ] );
				ways.layers.segment.push( ...added.layers.segment ?? [] );
				ways.bytes += added.bytes;

			} catch { return; }

		}

	}

	// The ground's height anywhere the map was read, in this square or past it.
	function groundOf() {

		const cell = ( x, y ) => Math.min( rows - 1, Math.max( 0, Math.round( ( half - y ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( x + half ) / spacing ) ) );
		const within = ( x, y ) => Math.abs( x ) <= half && Math.abs( y ) <= half;
		const lie = ( x, y ) => {

			// (Flat: embank().)
			if ( part_?.canals ) return part_.bank;
			if ( ! within( x, y ) ) return outside( x, y ) - moved[ cell( x, y ) ] - ( laid?.[ cell( x, y ) ] ?? 0 );
			const c = Math.min( Math.max( ( x + half ) / spacing, 0 ), columns - 1.001 ), r = Math.min( Math.max( ( half - y ) / spacing, 0 ), rows - 1.001 );
			const c0 = Math.floor( c ), r0 = Math.floor( r ), fc = c - c0, fr = r - r0, i = r0 * columns + c0;
			const four = [ i, i + 1, i + columns, i + columns + 1 ], high = four.map( k => heights[ k ] );
			// (By a river's wall the ground goes on level to it, not down to the water's bed.)
			if ( part_?.bank ) {

				const dry = four.filter( k => kinds[ k ] !== SEA );
				if ( dry.length && dry.length < 4 ) { const mean = dry.reduce( ( sum, k ) => sum + heights[ k ], 0 ) / dry.length; four.forEach( ( k, n ) => { if ( kinds[ k ] === SEA ) high[ n ] = mean; } ); }

			}

			const top = high[ 0 ] + ( high[ 1 ] - high[ 0 ] ) * fc, low = high[ 2 ] + ( high[ 3 ] - high[ 2 ] ) * fc;
			return bedHeight( beds, x, y, top + ( low - top ) * fr );

		};
		return { lie, wet: ( x, y ) => within( x, y ) ? kinds[ cell( x, y ) ] === SEA : lie( x, y ) < 0.6 };

	}

	// Whether the map was read there at all.
	function read14( x, y ) {

		const [ la, lo ] = unproject( x, y );
		return seen.has( `14,${ Math.floor( tileX( lo, 14 ) ) },${ Math.floor( tileY( la, 14 ) ) }` );

	}

	// The bridges' heights (decks.js), and the ramps up to them: each piece of a bridge takes its deck's
	// height at its points, and a street that has to climb to one becomes a deck on walls (road[ 5 ]).
	function raiseBridges() {

		const { lie, wet } = groundOf();
		// (Between a river's walls the map often has a bridge end a step out from the bank: it stands as high as the bank does.)
		const steps = [ 12, 24, 34 ].flatMap( d => [ ...Array( 12 ).keys() ].map( k => [ Math.cos( k * Math.PI / 6 ) * d, Math.sin( k * Math.PI / 6 ) * d ] ) );
		const banked = ( x, y ) => { if ( wet( x, y ) ) for ( const [ dx, dy ] of steps ) if ( ! wet( x + dx, y + dy ) ) return lie( x + dx * 1.2, y + dy * 1.2 ); return lie( x, y ); };
		// (And one that ends at the edge of an island of a landmark's own is as high as the island is there.)
		const isles = landmarks.filter( icon => icon.isle );
		const isled = ( x, y ) => {

			for ( const icon of isles ) if ( Math.hypot( x - icon.e, y - icon.n ) < icon.reach + 10 ) for ( const [ dx, dy ] of [ [ 0, 0 ], ...steps.slice( 0, 12 ).map( ( [ u, v ] ) => [ u / 2, v / 2 ] ) ] ) { const h = isleHeight( icon.isle, ...ownAxes( icon, x + dx - icon.e, y + dy - icon.n ) ); if ( h !== null ) return h; }
			return null;

		};
		const under = part_?.bank ? banked : lie;
		const made = deckHeights( net, { ground: isles.length ? ( x, y ) => isled( x, y ) ?? under( x, y ) : under, wet, storey: part_?.storey, open: ( x, y ) => [ [ 3, 0 ], [ - 3, 0 ], [ 0, 3 ], [ 0, - 3 ] ].some( ( [ dx, dy ] ) => ! read14( x + dx, y + dy ) ) } );
		made.heights.forEach( ( whole, id ) => { net[ id ].raised = whole; } );
		counts.crossings = made.crossings;
		counts.tight = made.tight;
		counts.ramps = 0;
		const overpass = new Set( decked );
		// (A part of a road put in as a road of its own.)
		const apart = ( index, road ) => {

			pieceOf[ roads.length ] = pieceOf[ index ];
			roads.push( road );
			for ( const about of [ streetNames, ownRoads ] ) if ( about.has( roads[ index ] ) ) about.set( road, about.get( roads[ index ] ) );

		};
		roads.forEach( ( road, index ) => {

			const whole = made.heights[ pieceOf[ index ] ];
			if ( ! whole ) return;
			const heightAt = ( x, y ) => {

				let best = Infinity, h = 0;
				for ( let i = 1; i < whole.line.length; i ++ ) {

					const [ ax, ay ] = whole.line[ i - 1 ], [ bx, by ] = whole.line[ i ], ex = bx - ax, ey = by - ay;
					const t = Math.max( 0, Math.min( 1, ( ( x - ax ) * ex + ( y - ay ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ), d = Math.hypot( ax + ex * t - x, ay + ey * t - y );
					if ( d < best ) { best = d; h = whole.y[ i - 1 ] + ( whole.y[ i ] - whole.y[ i - 1 ] ) * t; }

				}

				return h;

			};
			const line = [];
			for ( let i = 0; i < road[ 0 ].length; i += 2 ) line.push( [ road[ 0 ][ i ] / 10, road[ 0 ][ i + 1 ] / 10 ] );
			const points = dense( line, 8 ), y = points.map( p => heightAt( ...p ) );
			if ( ! overpass.has( index ) && ! points.some( ( p, i ) => y[ i ] > Math.max( 0, lie( ...p ) ) + 0.3 ) ) return;
			const was = road[ 0 ].slice( 0, 4 ).join();
			// (A long street that climbs to a bridge only at its end is a street on the ground till then, with the
			// sidewalks, kerbs and lines of one: as a raised road it'd have none.)
			let from = 0, to = points.length - 1;
			if ( ! overpass.has( index ) ) {

				const flat = i => y[ i ] < Math.max( 0, lie( ...points[ i ] ) ) + 0.12;
				const far = ( i, j ) => { let d = 0; for ( let k = i; k < j; k ++ ) d += Math.hypot( points[ k + 1 ][ 0 ] - points[ k ][ 0 ], points[ k + 1 ][ 1 ] - points[ k ][ 1 ] ); return d; };
				while ( from < to && flat( from + 1 ) ) from ++;
				while ( to > from && flat( to - 1 ) ) to --;
				if ( ! flat( 0 ) || far( 0, from ) < 24 ) from = 0;
				if ( ! flat( points.length - 1 ) || far( to, points.length - 1 ) < 24 ) to = points.length - 1;
				if ( to <= from ) { from = 0; to = points.length - 1; }

			}
			const kept = road.slice();
			for ( const [ i, j ] of [ [ 0, from ], [ to, points.length - 1 ] ] ) if ( j > i ) {

				const line = dm( points.slice( i, j + 1 ) );
				apart( index, [ line, ...kept.slice( 1 ) ] );
				if ( lanes[ was ] ) lanes[ line.slice( 0, 4 ).join() ] = lanes[ was ];
				if ( limits[ was ] ) limits[ line.slice( 0, 4 ).join() ] = limits[ was ];

			}
			road[ 0 ] = dm( points.slice( from, to + 1 ) );
			road[ 3 ] = y.slice( from, to + 1 ).map( v => Math.round( v * 10 ) );
			if ( lanes[ was ] ) lanes[ road[ 0 ].slice( 0, 4 ).join() ] = lanes[ was ];
			if ( limits[ was ] ) limits[ road[ 0 ].slice( 0, 4 ).join() ] = limits[ was ];
			// (A walkway higher than a door is a footbridge, open under it, whatever the map calls it: on a ramp's walls it shut off
			// the street it goes over.)
			const aloft = road[ 2 ] === 'path' && points.slice( from, to + 1 ).some( ( p, i ) => y[ from + i ] > Math.max( 0, lie( ...p ) ) + 2.6 );
			if ( ! overpass.has( index ) && ! aloft ) { road[ 4 ] = 0; road[ 5 ] = 1; counts.ramps ++; }

		} );
		// (And level with each other where they meet.)
		const follow = ( from, line ) => { for ( const all of [ lanes, limits ] ) { const said = all[ from.slice( 0, 4 ).join() ]; if ( said ) all[ line.slice( 0, 4 ).join() ] = said; } };
		counts.mouths = levelMouths( roads, {
			ground: ( x, y ) => Math.max( 0, lie( x, y ) ), half,
			split: ( index, line ) => apart( index, [ line, ...roads[ index ].slice( 1 ) ] ),
			follow,
		} );
		counts.joints = levelJoints( roads, { half, follow } );

	}

	// The tunnels and the subway (underground.js): the roads through them go in with the others, at their
	// own depths (road[ 6 ]: 1), and so do the ramps let into the streets that lead down to them (2);
	// the tracks, the stations and the ways down to those come back for tunnels.js.
	function goUnder() {

		if ( UNDER ) return null;
		const { lie, wet } = groundOf();
		// (A short one that's nearly all inside buildings isn't under the ground: it's a street through
		// them, as Park Avenue goes through the Helmsley Building. Left open and lined, passages.js.)
		const { built: inBuilding } = finder( [], buildings );
		for ( let i = tunnels.length - 1; i >= 0; i -- ) {

			const { line, kind, width, cls, as } = tunnels[ i ];
			if ( kind !== 'road' || as ) continue;
			const spots = dense( line, 3 );
			let length = 0;
			for ( let k = 1; k < line.length; k ++ ) length += Math.hypot( line[ k ][ 0 ] - line[ k - 1 ][ 0 ], line[ k ][ 1 ] - line[ k - 1 ][ 1 ] );
			// (Through a landmark that has a model of its own: `shut`. An avenue goes on through it, on the ground; a lane or a
			// driveway has no way in, and it'd be dug under the streets beside it.)
			if ( length <= 160 && throughShut( spots, icons ) ) {

				tunnels.splice( i, 1 );
				if ( cls === 'major' ) for ( const piece of clipLine( line, - half, - half, half, half ) ) if ( piece.length > 1 ) roads.push( [ dm( piece ), width, cls ] );
				continue;

			}
			if ( length > 160 || spots.filter( p => inBuilding( ...p ) ).length < spots.length * 0.7 ) continue;
			tunnels.splice( i, 1 );
			for ( const piece of clipLine( line, - half, - half, half, half ) ) if ( piece.length > 1 ) { passages.push( [ dm( piece ), width, 1 ] ); roads.push( [ dm( piece ), width, cls ] ); }

		}

		const plan = planUnderground( {
			tunnels, stations, buildings, ground: lie, wet, inside: read14, square: ( x, y ) => icons.some( icon => ( icon.flat || icon.street ) && Math.hypot( x - icon.e, y - icon.n ) < icon.reach + 60 ),
			streets: net.map( way => ( { ...way, raised: way.raised ? ( x, y ) => { let d = Infinity, h = 0; way.raised.line.forEach( ( [ px, py ], i ) => { const v = Math.hypot( px - x, py - y ); if ( v < d ) { d = v; h = way.raised.y[ i ]; } } ); return h - lie( x, y ); } : null } ) ),
		} );
		counts.under = plan.count;
		const made = underRecord( plan, tunnels, half, half );
		roads.push( ...made.roads );
		Object.assign( lanes, made.lanes );
		// (No room for a tunnel there. A short road's stays as a street across; a long one, or a
		// footpath's, isn't drawn.)
		// (Whether a spot's well out on a street that lies on the ground there, not on the one that ends at the mouth.)
		const beside = ( [ x, y ] ) => net.some( way => {

			if ( way.path || way.rail || way.deck ) return false;
			for ( let i = 1; i < way.line.length; i ++ ) {

				const [ ax, ay ] = way.line[ i - 1 ], [ bx, by ] = way.line[ i ], ex = bx - ax, ey = by - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * ex + ( y - ay ) * ey ) / ( ex * ex + ey * ey || 1 ) ) );
				if ( Math.hypot( ax + ex * t - x, ay + ey * t - y ) < way.width / 2 - 1 && ! way.raised?.line.some( ( [ u, v ], k ) => Math.hypot( u - x, v - y ) < 8 && way.raised.y[ k ] > lie( u, v ) + 0.5 ) ) return true;

			}

			return false;

		} );
		for ( const id of made.shut ) {

			const { line, kind, width, cls } = tunnels[ id ];
			let length = 0;
			for ( let i = 1; i < line.length; i ++ ) length += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] );
			if ( length <= 90 && kind === 'road' ) for ( const piece of clipLine( line, - half, - half, half, half ) ) if ( piece.length > 1 ) roads.push( [ dm( piece ), width, cls ] );
			// (The street that led down to a long one stops short at its mouth, with a scrap of grass between it and the road that
			// passes there, as by the Pont d'Iéna: it goes on till it's on that road.)
			if ( length > 90 && kind === 'road' ) for ( const way of [ line, line.slice().reverse() ] ) {

				const stub = [];
				for ( const p of dense( way, 2 ) ) {

					stub.push( p );
					const far = 2 * ( stub.length - 1 );
					if ( far > 20 ) { stub.length = 0; break; }
					if ( far > 4 && beside( p ) ) break;

				}

				if ( stub.length > 2 ) for ( const piece of clipLine( stub, - half, - half, half, half ) ) if ( piece.length > 1 ) { roads.push( [ dm( piece ), width, cls ] ); counts.stubs = ( counts.stubs ?? 0 ) + 1; }

			}

		}

		return letUnder( made, roads, rails, lanes );

	}

	// Which bridges are hung (their heights are raiseBridges' already).
	function deckBridges( list = decked ) {

		const ground = ( x, y ) => {

			if ( part_?.canals ) return part_.bank;
			const c = Math.min( Math.max( ( x + half ) / spacing, 0 ), columns - 1.001 ), r = Math.min( Math.max( ( half - y ) / spacing, 0 ), rows - 1.001 );
			const c0 = Math.floor( c ), r0 = Math.floor( r ), fc = c - c0, fr = r - r0, i = r0 * columns + c0;
			const top = heights[ i ] + ( heights[ i + 1 ] - heights[ i ] ) * fc, low = heights[ i + columns ] + ( heights[ i + columns + 1 ] - heights[ i + columns ] ) * fc;
			return bedHeight( beds, x, y, top + ( low - top ) * fr );

		};
		// Ends within 2 m of each other are one joint.
		const parent = list.map( ( _, i ) => i );
		const root = i => parent[ i ] === i ? i : parent[ i ] = root( parent[ i ] );
		const joints = new Map(), keyOf = ( x, y ) => `${ Math.round( x / 20 ) },${ Math.round( y / 20 ) }`;
		const endsOf = k => { const line = roads[ list[ k ] ][ 0 ]; return [ [ line[ 0 ], line[ 1 ] ], [ line[ line.length - 2 ], line[ line.length - 1 ] ] ]; };
		list.forEach( ( _, k ) => {

			for ( const [ x, y ] of endsOf( k ) ) {

				for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const [ j, jx, jy ] of joints.get( `${ Math.round( x / 20 ) + dx },${ Math.round( y / 20 ) + dy }` ) ?? [] ) if ( Math.hypot( jx - x, jy - y ) <= 20 ) parent[ root( j ) ] = root( k );
				const key = keyOf( x, y );
				if ( ! joints.has( key ) ) joints.set( key, [] );
				joints.get( key ).push( [ k, x, y ] );

			}

		} );
		const groups = new Map();
		list.forEach( ( _, k ) => { const r = root( k ); if ( ! groups.has( r ) ) groups.set( r, [] ); groups.get( r ).push( k ); } );
		let made = 0;
		for ( const run of groups.values() ) {

			// Its free ends: an end no other piece of the run meets.
			const ends = [];
			let length = 0;
			for ( const k of run ) {

				const line = roads[ list[ k ] ][ 0 ];
				for ( let i = 2; i < line.length; i += 2 ) length += Math.hypot( line[ i ] - line[ i - 2 ], line[ i + 1 ] - line[ i - 1 ] ) / 10;
				for ( const [ x, y ] of endsOf( k ) ) {

					let met = false;
					for ( const j of run ) if ( j !== k ) for ( const [ ex, ey ] of endsOf( j ) ) if ( Math.hypot( ex - x, ey - y ) <= 20 ) met = true;
					if ( ! met ) ends.push( [ x / 10, y / 10, Math.max( 0, ground( x / 10, y / 10 ) ) ] );

				}

			}

			if ( ! ends.length ) continue;
			made ++;
			hang( run, ends, length );

		}

		return made;

	}

	// A bridge over the famous road here stands clear of it (m): raised in the middle, its ends where they were.
	function liftOver( clear = 5.4 ) {

		for ( const road of roads ) {

			const [ line, width, , deck, , , bored ] = road;
			if ( ! deck || bored ) continue;
			const along = [ 0 ];
			for ( let i = 1; i < deck.length; i ++ ) along.push( along[ i - 1 ] + Math.hypot( line[ 2 * i ] - line[ 2 * i - 2 ], line[ 2 * i + 1 ] - line[ 2 * i - 1 ] ) / 10 );
			let short = 0, from = Infinity, to = 0;
			for ( let i = 1; i < deck.length; i ++ ) for ( let t = 0; t <= 1; t += 0.125 ) {

				const x = ( line[ 2 * i - 2 ] + ( line[ 2 * i ] - line[ 2 * i - 2 ] ) * t ) / 10, y = ( line[ 2 * i - 1 ] + ( line[ 2 * i + 1 ] - line[ 2 * i - 1 ] ) * t ) / 10, s = drive.near( x, y, 24 );
				if ( ! s || s.d > drive.road.half[ s.i ] + 1 + width / 2 ) continue;
				const over = ( deck[ i - 1 ] + ( deck[ i ] - deck[ i - 1 ] ) * t ) / 10 - drive.road.high[ s.i ], at = along[ i - 1 ] + ( along[ i ] - along[ i - 1 ] ) * t;
				// (Under it, or level with it: not over it at all.)
				if ( over < 0.8 ) continue;
				short = Math.max( short, clear - over ); from = Math.min( from, at ); to = Math.max( to, at );

			}

			if ( ! short ) continue;
			const long = along.at( - 1 );
			road[ 3 ] = deck.map( ( h, i ) => { const m = along[ i ], t = m < from ? m / from : m > to ? ( long - m ) / ( long - to ) : 1; return Math.round( h + 10 * short * t * t * ( 3 - 2 * t ) ); } );

		}

	}

	// The map has big bridges' towers and piers as buildings, in stacked parts: with windows and doors
	// they'd be blocks of flats on the deck. Those of a bridge that's hung (below) go, for the towers
	// landmarks.js draws, which then stand where these did; any other bridge's are bare stone or steel.
	function pylons() {

		const C = 60, cells = new Map(), gone = new Set(), whole = new Set();
		for ( const k of decked ) {

			const [ line, width, , deck ] = roads[ k ];
			if ( ! deck ) continue;
			for ( let i = 0; i + 3 < line.length; i += 2 ) {

				const a = [ line[ i ] / 10, line[ i + 1 ] / 10 ], b = [ line[ i + 2 ] / 10, line[ i + 3 ] / 10 ], n = Math.max( 1, Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / C ) );
				const seg = { a, b, width, up: ( deck[ i / 2 ] + deck[ i / 2 + 1 ] ) / 20 };
				for ( let t = 0; t <= n; t ++ ) {

					const key = Math.floor( ( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t / n ) / C ) * 4096 + Math.floor( ( a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t / n ) / C );
					if ( ! cells.has( key ) ) cells.set( key, new Set() );
					cells.get( key ).add( seg );

				}

			}

		}

		const parents = new Map();
		for ( const [ , , p ] of built.layers.building ?? [] ) if ( p.has_parts ) parents.set( p.id, p );
		const middle = ring => ring.reduce( ( m, v ) => [ m[ 0 ] + v[ 0 ] / ring.length, m[ 1 ] + v[ 1 ] / ring.length ], [ 0, 0 ] );
		const groundOf = ( x, y ) => { const c = Math.round( ( x + half ) / spacing ), r = Math.round( ( half - y ) / spacing ); return c >= 0 && r >= 0 && c < columns && r < rows ? Math.max( 0, heights[ r * columns + c ] ) : 0; };
		const spots = suspended.map( () => [] );
		// Where along a hung bridge a spot is, if it's on it.
		const along = ( bridge, x, y ) => {

			const [ ax, ay, bx, by ] = bridge.line, l = Math.hypot( bx - ax, by - ay ), ux = ( bx - ax ) / l, uy = ( by - ay ) / l;
			const d = ( x - ax ) * ux + ( y - ay ) * uy;
			return d > 0 && d < l && Math.abs( ( y - ay ) * ux - ( x - ax ) * uy ) < bridge.wide + 50 ? d : null;

		};
		// How high the bridge over a spot is, or null where there's none.
		const deckOver = ( x, y ) => {

			const gx = Math.floor( x / C ), gy = Math.floor( y / C );
			let high = null;
			for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const { a, b, width, up } of cells.get( ( gx + dx ) * 4096 + gy + dy ) ?? [] ) {

				const ex = b[ 0 ] - a[ 0 ], ey = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * ex + ( y - a[ 1 ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) );
				if ( Math.hypot( a[ 0 ] + ex * t - x, a[ 1 ] + ey * t - y ) < width / 2 + 2 ) high = Math.max( high ?? up, up );

			}
			return high;

		};
		for ( const [ entry, { ring, area, top, p } ] of records ) {

			const parent = parents.get( p.building_id ), use = p.class || parent?.class || '';
			const bridge = ofBridge( p ) || !! parent && ofBridge( { class: p.class || parent.class, '@name': parent[ '@name' ] } );
			// (Granville Island's sheds, under its bridge: heights surveyed from the air have the deck for their roofs.)
			if ( ! bridge && part_?.surveyed && top > 9 ) {

				const spots_ = [ middle( ring ), ...ring, ...ring.map( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ]; return [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ]; } ) ];
				const over = spots_.map( q => deckOver( ...q ) ).filter( up => up !== null ), high = Math.max( ...over ) - groundOf( ...spots_[ 0 ] );
				if ( over.length > spots_.length * 0.12 && high > 9 && top > high - 7 && top < high + ( over.length > spots_.length * 0.3 ? 12 : 6 ) ) {

					const roof = Math.min( high - 5, area < 200 ? 5 : 8 );
					if ( entry[ 1 ] / 10 > roof - 2.5 ) gone.add( entry );
					else { entry[ 2 ] = Math.round( roof * 10 ); counts.lowered = ( counts.lowered ?? 0 ) + 1; }
					continue;

				}

			}

			// (Otherwise only what the map gives no use at all, on a hung bridge's own deck.)
			if ( ! bridge && ( use || p.subtype || parent?.subtype || area > 1200 || ! suspended.length ) ) continue;
			const [ x, y ] = middle( ring ), gx = Math.floor( x / C ), gy = Math.floor( y / C );
			let near = Infinity, up = 0;
			for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const { a, b, width, up: height } of cells.get( ( gx + dx ) * 4096 + gy + dy ) ?? [] ) {

				const ex = b[ 0 ] - a[ 0 ], ey = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * ex + ( y - a[ 1 ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) );
				const d = Math.hypot( a[ 0 ] + ex * t - x, a[ 1 ] + ey * t - y ) - width / 2;
				if ( d < near ) { near = d; up = height; }

			}

			const ground = groundOf( x, y ), clear = up - ground;
			if ( ! bridge && ( near > 6 || clear < 8 ) ) continue;
			const mapped = Number.isFinite( p.height );
			for ( let i = 0; i < suspended.length; i ++ ) {

				const d = along( suspended[ i ], x, y );
				if ( d === null ) continue;
				if ( top > clear + 30 && mapped ) spots[ i ].push( [ d, ground + top, x, y ] );
				if ( top > clear + 4 ) { gone.add( entry ); if ( p.building_id && top > clear + 30 ) whole.add( p.building_id ); }

			}

			if ( ! bridge ) continue;

			entry[ 4 ] = styleIndex( 'plain' );
			entry[ 5 ] = 0;
			entry.length = 6;
			entry[ 3 ] = p.facade_material === 'metal' || p.facade_material === 'steel' ? '#7f888c' : p.facade_material === 'concrete' ? '#b3afa6' : mapped ? '#b09f88' : '#aca79c';
			// (Piers with no height mapped reach the deck they hold.)
			if ( ! mapped && area < 200 && clear >= 8 && near <= 6 ) entry[ 2 ] = Math.max( entry[ 2 ], Math.round( ( clear - 1 ) * 10 ) );

		}

		// (What's left of a tower whose upper parts went: its foot and struts.)
		for ( const [ entry, { p } ] of records ) if ( whole.has( p.building_id ) ) gone.add( entry );
		suspended.forEach( ( bridge, i ) => {

			if ( bridge.own ) return;
			const ds = spots[ i ].map( s => s[ 0 ] ).sort( ( a, b ) => a - b ), l = bridge.length;
			if ( ds.length < 2 || ds[ ds.length - 1 ] - ds[ 0 ] < l * 0.25 ) return;
			// Its middle line is the one through them (hang()'s, end to end, can be a carriageway off), its
			// deck's height and width what the roads along that have.
			const mid = ( ds[ 0 ] + ds[ ds.length - 1 ] ) / 2, [ ax, ay, bx, by ] = bridge.line;
			const [ p, q ] = [ spots[ i ].filter( s => s[ 0 ] < mid ), spots[ i ].filter( s => s[ 0 ] >= mid ) ].map( list => [ 2, 3 ].map( k => ( Math.min( ...list.map( s => s[ k ] ) ) + Math.max( ...list.map( s => s[ k ] ) ) ) / 2 ) );
			const apart = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ), ux = ( q[ 0 ] - p[ 0 ] ) / apart, uy = ( q[ 1 ] - p[ 1 ] ) / apart;
			const from = ( ax - p[ 0 ] ) * ux + ( ay - p[ 1 ] ) * uy, to = ( bx - p[ 0 ] ) * ux + ( by - p[ 1 ] ) * uy;
			const start = [ p[ 0 ] + ux * from, p[ 1 ] + uy * from ], points = [];
			let reach = 0;
			for ( const k of decked ) {

				const [ line, width, cls, deck ] = roads[ k ];
				if ( ! deck ) continue;
				for ( let n = 0; n < line.length; n += 2 ) {

					const x = line[ n ] / 10 - start[ 0 ], y = line[ n + 1 ] / 10 - start[ 1 ], d = x * ux + y * uy, side = Math.abs( - x * uy + y * ux );
					if ( side > 16 || d < 0 || d > to - from ) continue;
					reach = Math.max( reach, side + width / 2 );
					if ( cls === 'major' ) points.push( [ d, deck[ n / 2 ] / 10 ] );

				}

			}

			bridge.towers = [ Math.round( - from ), Math.round( apart - from ) ];
			if ( points.length > 3 ) {

				points.sort( ( m, n ) => m[ 0 ] - n[ 0 ] );
				bridge.line = [ start[ 0 ], start[ 1 ], start[ 0 ] + ux * ( to - from ), start[ 1 ] + uy * ( to - from ) ].map( v => + v.toFixed( 1 ) );
				bridge.length = Math.round( to - from );
				bridge.wide = Math.max( 9, Math.min( 20, reach + 1 ) );
				// (Straight between the points the map has.)
				bridge.deck = bridge.deck.filter( ( [ d ] ) => d <= to - from ).map( ( [ d ] ) => {

					const n = points.findIndex( v => v[ 0 ] >= d ), next = points[ n < 0 ? points.length - 1 : n ], last = points[ Math.max( 0, ( n < 0 ? points.length : n ) - 1 ) ];
					const t = next[ 0 ] > last[ 0 ] ? Math.max( 0, Math.min( 1, ( d - last[ 0 ] ) / ( next[ 0 ] - last[ 0 ] ) ) ) : 0;
					return [ d, + ( last[ 1 ] + ( next[ 1 ] - last[ 1 ] ) * t ).toFixed( 1 ) ];

				} );

			}

			bridge.tower_top = Math.round( Math.max( ...spots[ i ].map( s => s[ 1 ] ) ) );

		} );
		return gone;

	}

	// The parks up on an old railway (sky-parks.js): the buildings let open for them, and what's in the square of each.
	function parksOver() {

		if ( ! parks.length ) return null;
		const ground = ( x, y ) => Math.max( 0, heights[ Math.min( rows - 1, Math.max( 0, Math.round( ( half - y ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( x + half ) / spacing ) ) ) ] );
		const runs = parks.flatMap( ( { entry } ) => {

			const park = layPark( entry, project, ground );
			passUnder( park, roads );
			const standing = buildings.filter( b => ! notHere.has( b ) ), { gone: through, made } = clearWay( park, standing, ground );
			for ( const building of through ) notHere.add( building );
			buildings.push( ...made );
			return parkRecord( park, half, openGround( park, roads, buildings.filter( b => ! notHere.has( b ) ) ), ground ) ?? [];

		} );
		return runs.length ? runs : null;

	}

	// The raised roadways with a shape of their own (viaducts.js): put level, and what's to be drawn of each.
	function viaducts() {

		const ground = ( x, y ) => heights[ Math.min( rows - 1, Math.max( 0, Math.round( ( half - y ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( x + half ) / spacing ) ) ) ];
		return VIADUCTS.map( entry => layViaduct( entry, project, half, ground ) ).filter( Boolean ).flatMap( v => {

			const { gone: under, shut, drawn } = raiseViaduct( v, roads, buildings );
			for ( const building of under ) notHere.add( building );
			for ( const road of shut ) gone.add( road );
			return drawn ? [ drawn ] : [];

		} );

	}

	// A road's deck parted where it comes on to something that carries it and where it leaves that ( from and to, in m
	// along: how far along a spot, in dm, is ): between them it runs at `level( m along )`, its sides and railings left to
	// what carries it, and it's brought to its own height within 35 m of either end. => the pieces between, by index.
	function lengthOf( line ) { let sum = 0; for ( let i = 2; i < line.length; i += 2 ) sum += Math.hypot( line[ i ] - line[ i - 2 ], line[ i + 1 ] - line[ i - 1 ] ); return sum; }

	function partDeck( k, along, from, to, level ) {

		// (A little bridge humps over its canal in more steps than the map has points for.)
		if ( part_?.hump ) {

			const [ line, , , deck ] = roads[ k ], more = [ line[ 0 ], line[ 1 ] ], high = [ deck[ 0 ] ];
			for ( let i = 1; i < deck.length; i ++ ) {

				const [ x0, y0, x1, y1 ] = line.slice( i * 2 - 2, i * 2 + 2 ), n = Math.max( 1, Math.min( 60, Math.ceil( Math.hypot( x1 - x0, y1 - y0 ) / 28 ) ) );
				for ( let j = 1; j <= n; j ++ ) { more.push( Math.round( x0 + ( x1 - x0 ) * j / n ), Math.round( y0 + ( y1 - y0 ) * j / n ) ); high.push( Math.round( deck[ i - 1 ] + ( deck[ i ] - deck[ i - 1 ] ) * j / n ) ); }

			}

			const paint = lanes[ line.slice( 0, 4 ).join() ];
			if ( paint ) lanes[ more.slice( 0, 4 ).join() ] = paint;
			roads[ k ] = Object.assign( [ ...roads[ k ] ], { 0: more, 3: high } );

		}

		const road = roads[ k ], [ line, width, cls, deck ] = road, at = deck.map( ( _, i ) => along( line[ i * 2 ], line[ i * 2 + 1 ] ) );
		// (Sooner, where it comes down to a street before that.)
		streetsAt ??= new Set( roads.filter( road => ! road[ 3 ] ).flatMap( ( [ spots ] ) => spots.filter( ( _, i ) => ! ( i % 2 ) ).map( ( x, i ) => `${ x },${ spots[ i * 2 + 1 ] }` ) ) );
		const down = [ from, to ].map( ( edge, side ) => { let far = 35; for ( const i of [ 0, at.length - 1 ] ) { const past = side ? at[ i ] - edge : edge - at[ i ]; if ( past > 6 && past < far && streetsAt.has( `${ line[ i * 2 ] },${ line[ i * 2 + 1 ] }` ) ) far = past; } return far; } );
		const within = s => s >= from && s <= to, parts = [ { line: [], deck: [], on: within( at[ 0 ] ) } ], on = [];
		const cut = ( i, edge ) => {

			const u = ( edge - at[ i - 1 ] ) / ( at[ i ] - at[ i - 1 ] ), spot = [ 0, 1 ].map( j => Math.round( line[ i * 2 - 2 + j ] + ( line[ i * 2 + j ] - line[ i * 2 - 2 + j ] ) * u ) ), last = parts[ parts.length - 1 ], high = Math.round( level( edge ) * 10 );
			last.line.push( ...spot ); last.deck.push( high );
			parts.push( { line: [ ...spot ], deck: [ high ], on: ! last.on } );

		};

		at.forEach( ( s, i ) => {

			// (One stretch can come on at one end and leave at the other.)
			if ( i && s !== at[ i - 1 ] ) for ( const edge of s > at[ i - 1 ] ? [ from, to ] : [ to, from ] ) if ( within( s ) !== within( at[ i - 1 ] ) || ( at[ i - 1 ] - from ) * ( s - from ) < 0 && ( at[ i - 1 ] - to ) * ( s - to ) < 0 ) if ( ( at[ i - 1 ] - edge ) * ( s - edge ) < 0 ) cut( i, edge );
			const last = parts[ parts.length - 1 ], off = Math.max( 0, ( from - s ) / down[ 0 ], ( s - to ) / down[ 1 ] ), t = off >= 1 ? 1 : off * off * ( 3 - 2 * off ), high = level( Math.min( to, Math.max( from, s ) ) ) * 10;
			last.line.push( line[ i * 2 ], line[ i * 2 + 1 ] );
			last.deck.push( Math.round( high + ( deck[ i ] - high ) * t ) );

		} );
		const paint = lanes[ line.slice( 0, 4 ).join() ], kept = parts.filter( part => part.line.length > 2 && lengthOf( part.line ) > ( part.on ? 0 : 5 ) );
		kept.forEach( ( part, i ) => {

			const index = i ? roads.length : k;
			if ( i && decked.includes( k ) ) { decked.push( index ); deckNames.set( index, deckNames.get( k ) ); }
			// (A few metres left over on the bank: the street there, with no railings of its own; a footway's not worth having.)
			const short = ! part.on && lengthOf( part.line ) < 120;
			roads[ index ] = [ part.line, width, cls, part.deck, ...( part.on || short ? [ 2 ] : road.slice( 4 ) ) ];
			if ( short && cls === 'path' ) gone.add( roads[ index ] );
			if ( paint ) lanes[ part.line.slice( 0, 4 ).join() ] = paint;
			if ( part.on ) on.push( index );

		} );
		return on;

	}

	// The road over a bridge that's a landmark with a model of its own (icon-places.js's `deck`).
	function layAcross( icon ) {

		const [ reach, , side = 12 ] = icon.deck, level = deckLevel( icon.deck ), own = ( x, y ) => ownAxes( icon, x / 10 - icon.e, y / 10 - icon.n );
		for ( let k = 0, many = roads.length; k < many; k ++ ) {

			const [ line, , cls, deck ] = roads[ k ];
			if ( ! deck || cls === 'path' ) continue;
			const at = deck.map( ( _, i ) => own( line[ i * 2 ], line[ i * 2 + 1 ] ) );
			// (Of two roads one over the other, which it is is as the map numbers them.)
			if ( icon.upper && net[ pieceOf[ k ] ]?.level > 1 ) {

				const [ from, to, high ] = icon.upper;
				if ( at.every( ( [ x, z ] ) => Math.abs( z ) < side || x < from || x > to ) && at.some( ( [ x, z ] ) => Math.abs( z ) < side && x > from - 35 && x < to + 35 ) ) partDeck( k, ( x, y ) => own( x, y )[ 0 ], from, to, () => high );

			} else if ( at.every( ( [ x, z ] ) => Math.abs( z ) < side || Math.abs( x ) > reach ) && at.some( ( [ x, z ] ) => Math.abs( z ) < side && Math.abs( x ) < reach + 35 ) ) partDeck( k, ( x, y ) => own( x, y )[ 0 ], - reach, reach, level );

		}

	}

	// A river city's other bridges: which roads go over each, evened out from bank to bank, for river-bridges.js to build the bridge itself round them.
	function overRiver() {

		const { wet } = groundOf(), list = decked.filter( k => roads[ k ][ 3 ] && roads[ k ][ 4 ] !== 2 );
		const spans = riverSpans( list.map( k => { const [ line, width, cls, deck ] = roads[ k ]; return { points: deck.map( ( _, i ) => [ line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10 ] ), heights: deck.map( h => h / 10 ), width, path: cls === 'path', name: deckNames.get( k ) }; } ), wet );
		return spans.map( ( { roads: over, paths, ...found } ) => {

			const span = { ...found, ...part_.hump ? { hump: part_.hump } : {} };

			const along = ( x, y ) => ( x / 10 - span.at[ 0 ] ) * span.dir[ 0 ] + ( y / 10 - span.at[ 1 ] ) * span.dir[ 1 ];
			for ( const i of over ) partDeck( list[ i ], along, span.from, span.to, s => spanHeight( span, s ) );
			// (Its footways are its own: what the map has of them stops at the banks.)
			for ( const i of paths ) for ( const k of partDeck( list[ i ], along, span.from, span.to, s => spanHeight( span, s ) ) ) gone.add( roads[ k ] );
			return { ...span, ...part_.footway ? { footway: part_.footway } : {}, at: span.at.map( v => + v.toFixed( 2 ) ), dir: span.dir.map( v => + v.toFixed( 5 ) ), ...Object.fromEntries( [ 'from', 'to', 'left', 'right' ].map( key => [ key, + span[ key ].toFixed( 1 ) ] ) ), ends: span.ends.map( v => + v.toFixed( 2 ) ),
				// (Cut off by the square's edge there, not come to a bank.)
				open: [ span.from, span.to ].map( s => Math.max( ...span.at.map( ( v, i ) => Math.abs( v + span.dir[ i ] * s ) ) ) > half - 2 ) };

		} );

	}

	// Central Park's little bridges that have a shape of their own (park-bridges.js): the path over each laid by it, from the map's line.
	function inThePark() {

		const found = [], { lie } = groundOf();
		for ( const entry of PARK_BRIDGES ) {

			const [ e, n ] = project( ...entry.at );
			if ( Math.max( Math.abs( e ), Math.abs( n ) ) > half + 20 ) continue;
			const away = k => { const [ line ] = roads[ k ], l = line.length; return Math.hypot( ( line[ 0 ] + line[ l - 2 ] ) / 20 - e, ( line[ 1 ] + line[ l - 1 ] ) / 20 - n ); };
			const k = decked.filter( i => roads[ i ][ 2 ] === 'path' && roads[ i ][ 3 ] && roads[ i ][ 4 ] !== 2 && ! gone.has( roads[ i ] ) && ( entry.name ? entry.name.test( deckNames.get( i ) ?? '' ) && away( i ) < 60 : away( i ) < 9 ) ).sort( ( a, b ) => away( a ) - away( b ) )[ 0 ];
			if ( k === undefined ) continue;
			const [ line, , cls, deck ] = roads[ k ], points = deck.map( ( _, i ) => [ line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10 ] );
			// (One cut off by the square's edge is left as the map has it: the next square has the rest.)
			if ( points.some( p => Math.max( Math.abs( p[ 0 ] ), Math.abs( p[ 1 ] ) ) > half - 1 ) ) continue;
			const span = parkSpan( entry, points, deck.map( ( h, i ) => i && i < deck.length - 1 ? h / 10 : Math.max( h / 10, lie( ...points[ i ] ) ) ) );
			if ( ! span ) continue;
			const laid = walkLine( span );
			roads[ k ] = [ laid.line, entry.wide - 0.4, cls, laid.deck, 2 ];
			found.push( span );

		}
		return found;

	}

	// How steeply the roads go down off one of them, over the block its cables are held in, m for each m: the steepest of them. And a
	// walk's between them, and how far that is from the middle, where there is one: the top of that block is under them all.
	function fallOff( b, end ) {

		let fall = null, dip = null, off = 0;
		for ( const [ line, , cls, deck ] of roads ) {

			if ( ! deck ) continue;
			for ( let i = 0; i < deck.length; i ++ ) {

				const [ d, s ] = b.spot( line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10 ), out = end ? d - b.long : - d;
				if ( out < 8 || out > b.foot[ end ] + 8 || Math.abs( s ) > b.half ) continue;
				const steep = Math.max( 0, ( b.ends[ end ] - deck[ i ] / 10 ) / out );
				if ( cls === 'path' && Math.abs( s ) < 3 ) { dip = Math.max( dip ?? 0, steep ); off = s; } else if ( steep < 0.14 ) fall = Math.max( fall ?? 0, steep );

			}

		}

		return [ + ( fall ?? 0.06 ).toFixed( 3 ), ...dip === null ? [] : [ + dip.toFixed( 3 ), + off.toFixed( 1 ) ] ];

	}

	// The hung bridges with a file of their own (TOWERS' `own`), from where their towers are, however much of one is in this square. Its
	// streets, which come in pieces narrowed by the towers' legs and at heights of their own, are put level across and even in width
	// from one side span's end to the other's, and a pick on it starts there.
	function ownBridges() {

		const gone = [], hand = drivesOn( [ lat, lon ] );
		for ( const b of ours ) {

			const { test, own, t0, t1, long, lead, side, ends, road: level, spot, place } = b, [ from, to ] = b.within( half );
			if ( to - from < 10 ) continue;
			let on = 0;
			// (Laid as it has them from the start: its own sides and railings are all that's left to say.)
			if ( b.lanes ) for ( const [ road, { bridge } ] of ownRoads ) { if ( bridge === own ) { on ++; road[ 4 ] = 2; } }
			// (Or its own pieces, and the ramps up to them, moved now.)
			else for ( const road of roads ) {

				const [ line, , cls, deck ] = road;
				if ( ! deck ) continue;
				const at = deck.map( ( _, i ) => spot( line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10 ) );
				// (Not what passes under it, nor what's off its ends: what goes along it, or is at its height.)
				if ( ! at.every( ( [ d, across ] ) => Math.abs( across ) < 16 && d > lead - 130 && d < long + 130 ) && at.some( ( [ d, across ], i ) => Math.abs( across ) > 24 || d < - 300 || d > long + 300 || Math.abs( deck[ i ] / 10 - level( d ) ) > 14 ) ) continue;
				road[ 1 ] = cls === 'path' ? 3 : 9.2;
				if ( ! at.some( ( [ d ] ) => d > lead - 110 && d < long + 110 ) ) continue;
				on ++;
				// (Level on it, and down or up to where the road off either end comes to it.)
				road[ 3 ] = deck.map( ( h, i ) => {

					const [ d ] = at[ i ], t = Math.max( 0, 1 - Math.max( lead - d, d - long, 0 ) / 105 );
					return Math.round( h + ( level( d ) * 10 - h ) * t * t * ( 3 - 2 * t ) );

				} );
				// (Its sides and railings are the bridge's own: build.js.)
				if ( at.every( ( [ d ] ) => d > lead - 2 && d < long + 2 ) ) road[ 4 ] = 2;

			}

			if ( ! on ) continue;
			// The ground kept clear below it, as it's cut away there: the heights come smoothed, and a hill beside it would stand over its paths.
			for ( let i = 0; i < heights.length; i ++ ) {

				if ( kinds[ i ] === SEA ) continue;
				const [ d, across ] = spot( i % columns * spacing - half, half - Math.floor( i / columns ) * spacing );
				if ( d < lead || d > long || Math.abs( across ) > 60 ) continue;
				heights[ i ] = Math.max( 0.4, Math.min( heights[ i ], level( d ) - ( b.under ?? 0 ) - ( b.lies ? 0.35 : 0 ) - 7 * Math.min( 1, Math.max( 0, Math.min( d - lead - ( b.lies ?? 0 ), long - d ) / 25 ) ) + Math.max( 0, Math.abs( across ) - 17 ) * 1.1 ) );

			}

			const deck = [];
			for ( let d = 0; d <= long + 10; d += 10 ) deck.push( [ d, + level( d ).toFixed( 2 ) ] );
			suspended.push( { id: `bridge-${ suspended.length }`, name: b.called ?? [ ...deckNames.values() ].filter( n => n && test.test( n ) ).sort( ( a, b ) => a.length - b.length )[ 0 ] ?? '', code: true, own, side, lead, part: [ from, to ].map( Math.round ), wide: b.half,
				line: [ ...place( 0, 0 ), ...place( long, 0 ) ].map( v => + v.toFixed( 1 ) ), length: Math.round( long ), ...b.lanes && { fall: [ 0, 1 ].map( end => fallOff( b, end ) ) }, towers: [ t0, t1 ].map( Math.round ), tower_top: b.top, deck } );
			// (What the map has standing on it, or for its ends: the bridge has its own.)
			for ( const building of buildings ) {

				const [ ring, , top ] = building;
				let near = false, far = 0, least = Infinity, most = - Infinity;
				for ( let i = 0; i < ring.length; i += 2 ) { const [ d, across ] = spot( ring[ i ] / 10, ring[ i + 1 ] / 10 ); near ||= Math.abs( across ) < 20 && d > lead - 12 && d < long + 115; far = Math.max( far, Math.abs( across ) ); least = Math.min( least, d ); most = Math.max( most, d ); }
				// (Where the ways are laid afresh, only what reaches up to its road, or stands where one of its own towers and ends does.)
				if ( b.lanes ) { const d = ( least + most ) / 2; near = far < b.half + 16 && d > - b.foot[ 0 ] && d < long + b.foot[ 1 ] && ( top / 10 > level( d ) - ( b.under ?? 0 ) - 9 || d < 0 || d > long || b.piers.some( t => Math.abs( d - t ) < 16 ) ); }
				if ( near && ( b.lanes || far < 30 ) ) gone.push( building );

			}

			// The way into town, far enough back to see the first tower whole.
			const [ here, off ] = spot( 0, 0 ), [ back, lane ] = b.start ?? [ 270, 4.5 ], d = Math.min( long - 40, to - 20, t1 + back );
			// (Or on to it from its other end, where the best way to come to it is that one.)
			if ( b.begin && from < 1 && Math.abs( off ) < 60 && here > lead && here < long ) { startSpots.push( { d: - 1, at: place( b.begin[ 0 ], b.begin[ 1 ] * hand ).map( v => + v.toFixed( 1 ) ), heading: Math.round( Math.atan2( b.ux, b.uy ) * 180 / Math.PI ) } ); continue; }
			if ( Math.abs( off ) < 60 && here > lead && here < long ) startSpots.push( { d: - 1, at: place( d, lane * hand ).map( v => + v.toFixed( 1 ) ), heading: Math.round( Math.atan2( - b.ux, - b.uy ) * 180 / Math.PI ) } );

		}

		return gone;

	}

	// What roads were moved up or down by ( `moved`: dm by spot, `done`: those roads ) goes on along the raised ones that leave them, less
	// and less ( stayed-spans.js's `fade` ), and nothing by where one meets a street on the ground.
	function spread( moved, done ) {

		const spot = ( line, i ) => `${ line[ i * 2 ] },${ line[ i * 2 + 1 ] }`, ground = new Set(), { lie } = groundOf();
		for ( const [ line, , , heights ] of roads ) if ( ! heights ) for ( let i = 0; i < line.length / 2; i ++ ) ground.add( spot( line, i ) );
		for ( let round = 0, more = true; round < 12 && more; round ++ ) {

			more = false;
			for ( const road of roads ) {

				const [ line, , , heights ] = road, n = heights?.length;
				if ( ! n || done.has( road ) || ! moved.has( spot( line, 0 ) ) && ! moved.has( spot( line, n - 1 ) ) ) continue;
				const along = [ 0 ];
				for ( let i = 1; i < n; i ++ ) along.push( along[ i - 1 ] + Math.hypot( line[ i * 2 ] - line[ i * 2 - 2 ], line[ i * 2 + 1 ] - line[ i * 2 - 1 ] ) / 10 );
				const long = along[ n - 1 ] || 1, less = by => Math.max( 0, 1 - long / fade( by ) ), ends = [ 0, n - 1 ].map( i => ground.has( spot( line, i ) ) ? 0 : moved.get( spot( line, i ) ) );
				const a = ends[ 0 ] ?? ends[ 1 ] * less( ends[ 1 ] ), b = ends[ 1 ] ?? ends[ 0 ] * less( ends[ 0 ] );
				road[ 3 ] = heights.map( ( h, i ) => {

					const by = a + ( b - a ) * along[ i ] / long, low = Math.round( lie( line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10 ) * 10 );
					const to = Math.max( Math.round( h + by ), Math.min( h, low + 3 ) );
					if ( ! moved.has( spot( line, i ) ) ) moved.set( spot( line, i ), to - h );
					return to;

				} );
				done.add( road );
				more = true;

			}

		}

	}

	// The ones held up by cables straight from their towers ( stayed-spans.js ), however much of one is in this square: its roads
	// at their real heights, and what stayed-bridges.js draws round them.
	function stayedBridges() {

		for ( const b of stays ) {

			const [ from, to ] = b.within( half ), moved = new Map(), done = new Set();
			let on = 0;
			if ( ! b.rail ) for ( const road of roads ) {

				const laid = road[ 3 ] && onSpan( b, road[ 0 ], road[ 3 ] );
				if ( ! laid ) continue;
				laid.forEach( ( h, i ) => moved.set( `${ road[ 0 ][ i * 2 ] },${ road[ 0 ][ i * 2 + 1 ] }`, h - road[ 3 ][ i ] ) );
				road[ 3 ] = laid;
				done.add( road );
				on ++;

			}

			if ( on ) spread( moved, done );

			if ( to - from < 10 || ! b.rail && ! on ) continue;
			const long = b.end - b.start, deck = [];
			for ( let d = 0; d <= long + 10; d += 10 ) deck.push( [ d, + b.road( d + b.start ).toFixed( 2 ) ] );
			suspended.push( { id: `bridge-${ suspended.length }`, name: b.name, code: true, own: b.id, stayed: true, wide: b.half, side: b.side, part: [ from, to ].map( d => Math.round( d - b.start ) ),
				line: [ ...b.place( b.start, 0 ), ...b.place( b.end, 0 ) ].map( v => + v.toFixed( 1 ) ), length: Math.round( long ), towers: b.towers.map( t => Math.round( t - b.start ) ),
				tops: b.towers.map( t => + ( b.top ?? b.road( t ) + b.over ).toFixed( 1 ) ), tower_top: b.top ?? Math.round( Math.max( ...b.towers.map( b.road ) ) + b.over ), deck } );

		}

	}

	// A long straight bridge over the water (a strait's or a bay's, a kilometre and more, a main
	// street's) is hung from two towers by cables, as such bridges are: landmarks.js draws them from
	// this, the same as the Lions Gate's. Its towers stand a sixth of the way in from each shore.
	function hang( run, ends, length ) {

		const mains = run.filter( k => roads[ decked[ k ] ][ 2 ] === 'major' );
		if ( length < 1000 || ! mains.length || ends.length < 2 ) return;
		let a = ends[ 0 ], b = ends[ 1 ], far = 0;
		for ( const p of ends ) for ( const q of ends ) { const d = Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ); if ( d > far ) { far = d; a = p; b = q; } }
		if ( far < 900 || far / length < 0.85 ) return;
		if ( a[ 1 ] > b[ 1 ] ) [ a, b ] = [ b, a ];
		// (Its other carriageway, a run of its own, is the same bridge.)
		const mid = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
		// (Nor one that's held up another way.)
		if ( mains.some( k => { const [ line ] = roads[ decked[ k ] ]; return stays.some( o => { const [ d, side ] = o.spot( line[ 0 ] / 10, line[ 1 ] / 10 ); return Math.abs( side ) < o.half + 5 && d > o.start && d < o.end; } ); } ) ) return;
		// (Nor one with a model of its own: a landmark's.)
		if ( spans.some( icon => { const [ x, z ] = ownAxes( icon, mid[ 0 ] - icon.e, mid[ 1 ] - icon.n ); return Math.abs( x ) < icon.deck[ 0 ] && Math.abs( z ) < ( icon.deck[ 2 ] ?? 12 ) + 5; } ) ) return;
		if ( suspended.some( o => Math.hypot( ( o.line[ 0 ] + o.line[ 2 ] ) / 2 - mid[ 0 ], ( o.line[ 1 ] + o.line[ 3 ] ) / 2 - mid[ 1 ] ) < 150 ) ) return;
		const dir = [ ( b[ 0 ] - a[ 0 ] ) / far, ( b[ 1 ] - a[ 1 ] ) / far ];
		// The deck along it, every 10 m: the nearest main piece's height there; and how wide its
		// pieces (with the paths beside it) reach either side.
		const points = [];
		let reach = 0;
		for ( const k of run ) {

			const [ line, , cls, deck ] = roads[ decked[ k ] ];
			for ( let i = 0; i < line.length; i += 2 ) {

				const x = line[ i ] / 10 - a[ 0 ], y = line[ i + 1 ] / 10 - a[ 1 ], d = x * dir[ 0 ] + y * dir[ 1 ], side = Math.abs( - x * dir[ 1 ] + y * dir[ 0 ] );
				if ( side > 30 ) continue;
				reach = Math.max( reach, side + roads[ decked[ k ] ][ 1 ] / 2 );
				if ( cls === 'major' && side < 14 ) points.push( [ d, deck[ i / 2 ] / 10 ] );

			}

		}

		if ( points.length < 4 ) return;
		const deck = [];
		for ( let d = 0; d <= far; d += 10 ) {

			let best = null, least = Infinity;
			for ( const [ pd, h ] of points ) if ( Math.abs( pd - d ) < least ) { least = Math.abs( pd - d ); best = h; }
			deck.push( [ d, + best.toFixed( 1 ) ] );

		}

		// Over the water: from the first spot the ground's under the sea to the last; and how much of it has water both sides
		// too (a road on legs along a shore, the FDR Drive's, is over the water and crosses none).
		let wet0 = - 1, wet1 = - 1, open = 0;
		const wetAt = ( d, s ) => { const c = Math.round( ( a[ 0 ] + dir[ 0 ] * d - dir[ 1 ] * s + half ) / spacing ), r = Math.round( ( half - a[ 1 ] - dir[ 1 ] * d - dir[ 0 ] * s ) / spacing ); return c >= 0 && r >= 0 && c < columns && r < rows && kinds[ r * columns + c ] === SEA; };
		for ( let d = 0; d <= far; d += 10 ) {

			if ( ! wetAt( d, 0 ) ) continue;
			if ( wet0 < 0 ) wet0 = d;
			wet1 = d;
			if ( wetAt( d, 60 ) && wetAt( d, - 60 ) ) open += 10;

		}

		const name = mains.map( k => deckNames.get( decked[ k ] ) ).find( n => n && /bridge|br[uü]cke|pont|puente|ponte|brug|bro\b|most/i.test( n ) ) ?? '';
		const known = TOWERS.find( t => t.test.test( name ) );
		if ( known?.own ) return;
		// (One with a long approach over land, the Lions Gate, only where it's known to be hung.)
		if ( ! known && ( wet0 < 0 || wet1 - wet0 < 0.5 * far || open < 0.35 * far ) ) return;
		let towers = [ wet0 + ( wet1 - wet0 ) / 6, wet1 - ( wet1 - wet0 ) / 6 ].map( Math.round );
		const at = d => deck[ Math.min( deck.length - 1, Math.round( d / 10 ) ) ][ 1 ];
		if ( known ) towers = known.at.map( ( [ la, lo ] ) => { const [ x, y ] = project( la, lo ); return Math.round( ( x - a[ 0 ] ) * dir[ 0 ] + ( y - a[ 1 ] ) * dir[ 1 ] ); } ).sort( ( p, q ) => p - q );
		suspended.push( { id: `bridge-${ suspended.length }`, name, ...( known?.model ? { model: known.model } : { code: true } ), colour: colourOf( name ), wide: Math.max( 9, Math.min( 20, reach + 1 ) ),
			line: [ + a[ 0 ].toFixed( 1 ), + a[ 1 ].toFixed( 1 ), + b[ 0 ].toFixed( 1 ), + b[ 1 ].toFixed( 1 ) ], length: Math.round( far ), towers,
			tower_top: known?.top ?? Math.round( Math.max( at( towers[ 0 ] ), at( towers[ 1 ] ) ) + ( towers[ 1 ] - towers[ 0 ] ) * 0.12 ), deck } );

	}

	// (Between a big station's tracks it's gravel and paving, whatever grows beside them.)
	const trackside = new Set();
	for ( const line of sheds.length ? rails : [] ) for ( let k = 2; k < line.length; k += 2 ) {

		const [ ax, ay, bx, by ] = [ line[ k - 2 ], line[ k - 1 ], line[ k ], line[ k + 1 ] ].map( v => v / 10 ), n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 8 ) );
		for ( let t = 0; t < n; t ++ ) { const x = ax + ( bx - ax ) * t / n, y = ay + ( by - ay ) * t / n; if ( sheds.some( ( { spots } ) => Math.hypot( spots[ spots.length >> 1 ][ 0 ] - x, spots[ spots.length >> 1 ][ 1 ] - y ) < 420 ) ) for ( const dx of [ - 9, 0, 9 ] ) for ( const dy of [ - 9, 0, 9 ] ) trackside.add( Math.round( ( half - y - dy ) / spacing ) * columns + Math.round( ( x + dx + half ) / spacing ) ); }

	}

	// Outside the town the ground is what covers it: a mapped wood is forest, and land nobody mapped,
	// 20 m and more from any building, takes the land cover's kind (forest, scrub, meadow, fields,
	// bare ground, snow, tundra, marsh). A slope too steep to hold soil is rock whatever grows round it.
	// props.js plants each kind; build.js colours it.
	{

		const tally = {};
		let yard = 0;
		// (Woods with hardly a tree in them, by the height map, are scrub, if it knows this place's woods at all.)
		const { cover: classes, canopy } = land ?? {};
		let woods = 0, high = 0;
		if ( canopy ) for ( let i = 0; i < canopy.length; i += 3 ) if ( classes[ i ] === SPACE.TREES && canopy[ i ] !== SPACE.UNKNOWN ) { woods ++; if ( canopy[ i ] >= 6 ) high ++; }
		const sure = high > woods * 0.35;
		const seenAt = i => {

			const kind = SEEN[ classes?.[ i ] ] ?? 0;
			if ( kind === SNOW && speck( i ) ) return 0;
			if ( kind === FOREST && sure && classes[ i ] === SPACE.TREES && canopy[ i ] < 4 ) return SCRUB;
			// (A tall wood it took for something else.)
			return kind && kind !== FOREST && canopy && canopy[ i ] !== SPACE.UNKNOWN && canopy[ i ] >= 24 ? FOREST : kind;

		};
		// (A rebuilt city's streets are swept: no odd white patch on a square in Stockholm or St Petersburg for being so far north in December. The hills round it keep their snow.)
		const swept = part_?.even && european( region );
		// (`snow` in regions.js: a high, dry country's winter brings it no snow: Lhasa.)
		const snowLine = part_?.snow ?? Math.max( part_?.even ? 500 : - Infinity, snowLineAt( lat, undefined, lon ) );
		const crag = part_?.crag ?? ( part_?.even ? 0 : 0.4 );
		counts.snowLine = Math.round( snowLine );
		const snowFrom = whiteFrom( snowLine );
		// (Its slope over 50 m or so: not each bank and ditch's own.)
		const wide = Math.max( 1, Math.round( 25 / spacing ) );
		whiteAt = ( r, c ) => {

			const over = real[ r * columns + c ] - snowFrom;
			if ( over < - 100 || over > 100 ) return over > 0 ? 1 : 0;
			const n = Math.max( 0, r - wide ), s = Math.min( rows - 1, r + wide );
			return snowOn( over, ( real[ n * columns + c ] - real[ s * columns + c ] ) / ( ( s - n ) * spacing ), lat < 0 );

		};
		// (A glacier or a field of snow goes on: an odd speck of white from space, below the line, is a roof or a glare.)
		const speck = i => {

			if ( real[ i ] > snowFrom ) return false;
			let white = 0;
			for ( let dr = - 4; dr <= 4; dr += 2 ) for ( let dc = - 4; dc <= 4; dc += 2 ) if ( classes[ i + dr * columns + dc ] === SPACE.ICE ) white ++;
			return white < 15;

		};
		// (The trees between a golf course's holes, as seen from space: where how tall they are is known, props.js plants them on the grass.)
		const treeLine = ( i, seen ) => seen === FOREST && linksAt[ i ] === 1 && ! canopy && ! woods;
		for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

			const i = r * columns + c;
			const was = kinds[ i ];
			// (Sand, gravel and whatever else is there by now lie under it as the rest does.)
			if ( was !== LAND && was !== GREEN || trackside.has( i ) ) { if ( was !== SEA && was !== LAKE && was !== ROCK && whiteAt( r, c ) >= DEEP ) kinds[ i ] = SNOW; continue; }
			if ( dusty[ i ] === 1 || dusty[ i ] && seenAt( i ) !== FOREST ) { kinds[ i ] = whiteAt( r, c ) >= DEEP ? SNOW : BARE; continue; }
			const x = - half + c * spacing, y = half - r * spacing;
			// (What's seen there from space, if anything is; the trees of a felled wood are gone, whatever the map says.)
			// (Grass that the map marks in a rebuilt city is mown, as round Pisa's tower, whatever it looks like from space.)
			let seen = swept && ( NO_FIELD.has( seenAt( i ) ) || was === GREEN && seenAt( i ) === MEADOW ) ? 0 : seenAt( i ), own = cover[ i ];
			// (A coal yard on a rain coast is no desert: Neptune Terminals, North Vancouver.)
			if ( works[ i ] && ( seen || own ) === BARE ) { yard ++; seen = own = 0; }
			if ( seen && ( wood[ i ] || was === GREEN && ! tended[ i ] || treeLine( i, seen ) ) ) kinds[ i ] = seen;
			else if ( wood[ i ] ) kinds[ i ] = FOREST;
			// (Nor is the square a landmark stands in bare earth, whatever it looks like from space.)
			// (Satellites take Sydney's harbour lawns, dry in a summer, for bare earth; and St Petersburg's pale squares for snow.)
			else if ( was === LAND && ( seen || own ) && ! ( ( seen || own ) === BARE && region === 'sydney' ) && ! ( swept && NO_FIELD.has( seen || own ) ) && clear( x, y ) >= CELL && ! inYard( yards, x, y ) && ! inYard( ports, x, y ) && ! icons.some( icon => icon.flat && Math.hypot( x - icon.e, y - icon.n ) < icon.reach + 70 ) ) kinds[ i ] = seen || own;
			if ( r > 0 && c > 0 && r < rows - 1 && c < columns - 1 && ( kinds[ i ] !== LAND || clear( x, y ) >= CELL ) ) {

				const slope = Math.hypot( heights[ i + 1 ] - heights[ i - 1 ], heights[ i + columns ] - heights[ i - columns ] ) / ( 2 * spacing );
				if ( slope > 1.05 ) kinds[ i ] = ROCK;
				// (A dry coast's park on a hillside is brush, not lawn: Griffith Park. `hills` in regions.js: how steep.)
				else if ( kinds[ i ] === GREEN && slope > ( part_?.hills ?? 9 ) ) kinds[ i ] = SCRUB;

			// (Between the houses of a town up a cliff, ground too steep to stand on is brush and rock, not paving. `crag` in regions.js: how steep; Valparaiso's hills, and any town's nobody rebuilt.)
			} else if ( crag && kinds[ i ] === LAND && r > 0 && c > 0 && r < rows - 1 && c < columns - 1 && clear( x, y ) > 4 ) {

				const slope = Math.hypot( heights[ i + 1 ] - heights[ i - 1 ], heights[ i + columns ] - heights[ i - columns ] ) / ( 2 * spacing );
				if ( slope > crag ) kinds[ i ] = slope > 1.05 ? ROCK : SCRUB;

			}
			// Above the snow line: snow (snow.js: the same rule as what's drawn); a forest there is a snowy one,
			// and a cliff stays bare rock.
			if ( kinds[ i ] !== ROCK && whiteAt( r, c ) >= DEEP ) kinds[ i ] = kinds[ i ] === FOREST ? FROST : SNOW;
			if ( kinds[ i ] !== was ) tally[ KINDS[ kinds[ i ] ] ] = ( tally[ KINDS[ kinds[ i ] ] ] ?? 0 ) + 1;

		}
		// Ski runs: groomed snow right down to the lift's foot in winter, mown grass in summer, and not a tree on them (pistes-plan.js).
		if ( pistes ) {

			const run = new Uint8Array( columns * rows ), white = skiing( lat ) ? SNOW : MEADOW;
			if ( white === SNOW ) snowed = run;
			for ( const ring of pistes.fields ) paint( ring, 1, run );
			for ( const { line, wide } of pistes.runs ) for ( let i = 1; i < line.length; i ++ ) { const ring = banksOf( [ line[ i - 1 ], line[ i ] ], Math.max( wide, spacing * 1.5 ) ); if ( ring ) paint( ring, 1, run ); }
			for ( let i = 0; i < run.length; i ++ ) {

				if ( ! run[ i ] || kinds[ i ] === SEA || kinds[ i ] === LAKE || kinds[ i ] === LAND && clear( - half + i % columns * spacing, half - Math.floor( i / columns ) * spacing ) < 4 ) continue;
				if ( kinds[ i ] !== SNOW ) kinds[ i ] = white;
				if ( canopy ) canopy[ i ] = 0;

			}

			// (And over the open ground they run through, 60 m out from each: a run's drawn thinner than it's cut.)
			if ( snowed ) for ( let step = 0; step * spacing < 60; step ++ ) {

				const next = [];
				for ( let i = columns; i < run.length - columns; i ++ ) if ( ! run[ i ] && ( kinds[ i ] === BARE || kinds[ i ] === MEADOW || kinds[ i ] === SCRUB ) && ( run[ i - 1 ] || run[ i + 1 ] || run[ i - columns ] || run[ i + columns ] ) ) next.push( i );
				for ( const i of next ) kinds[ i ] = SNOW, run[ i ] = 1;

			}

		}
		// (What the US's and Canada's own maps say is sown: crop-map.js.)
		if ( crops ) sow( farm, farmTurn, crops.farm, i => kinds[ i ] === CROP || kinds[ i ] === BARE ? 2 : kinds[ i ] === MEADOW ? 1 : 0 );
		// A farm's ground is tilled (a pasture's is grass), whatever it looked like from space; water, sand, rock and snow stay
		// themselves. No trees stand among its rows but its own (farms.js), except at its edges and on a pasture.
		for ( let i = 0; i < farm.length; i ++ ) {

			if ( ! farm[ i ] ) continue;
			const kind = kinds[ i ];
			if ( kind === SEA || kind === LAKE || kind === SAND || kind === ROCK || kind === SNOW || kind === FROST || works[ i ] ) { farm[ i ] = 0; continue; }
			const x = - half + i % columns * spacing, y = half - Math.floor( i / columns ) * spacing;
			if ( kind !== LAND || clear( x, y ) >= CELL ) kinds[ i ] = FARMS[ farm[ i ] ].meadow ? MEADOW : CROP;
			const inside = i >= columns && i < farm.length - columns && farm[ i - 1 ] === farm[ i ] && farm[ i + 1 ] === farm[ i ] && farm[ i - columns ] === farm[ i ] && farm[ i + columns ] === farm[ i ];
			if ( canopy && inside && ! FARMS[ farm[ i ] ].meadow ) canopy[ i ] = 0;
			counts.farms = ( counts.farms ?? 0 ) + 1;

		}


		// A small river nobody's drawn the banks of (the map has it as a line) runs as a pond's water does, between its own banks; under a
		// street on the ground it's piped, and not where it'd run by a house. (Streams narrower still are the trees along them. A city
		// rebuilt from its photos has its waters as they were checked.)
		if ( ! ownCity( region ) && ! mapped && ! wonder ) {

			const wet = new Uint8Array( columns * rows ), rings = [];
			for ( const [ type, line, p ] of base.layers.water ?? [] ) {

				if ( type !== 2 || ! NARROW[ p.class ] || p.level < 0 || p.is_intermittent ) continue;
				const ring = banksOf( line, NARROW[ p.class ] );
				if ( ring ) { rings.push( ring ); paint( ring, 1, wet ); }

			}

			if ( rings.length ) {

				// (A road with heights of its own is a bridge's: it goes over.)
				for ( const [ line, width, , deck ] of roads ) if ( ! deck ) for ( let k = 0; k + 3 < line.length; k += 2 ) {

					const [ x0, y0, x1, y1 ] = line.slice( k, k + 4 ).map( v => v / 10 ), length = Math.hypot( x1 - x0, y1 - y0 ), off = width / 2 + 9;
					for ( let d = 0; ; d = Math.min( length, d + 6 ) ) {

						const x = x0 + ( x1 - x0 ) * d / ( length || 1 ), y = y0 + ( y1 - y0 ) * d / ( length || 1 );
						for ( let r = Math.max( 0, Math.ceil( ( half - y - off ) / spacing ) ); r <= Math.min( rows - 1, ( half - y + off ) / spacing ); r ++ ) for ( let c = Math.max( 0, Math.ceil( ( x - off + half ) / spacing ) ); c <= Math.min( columns - 1, ( x + off + half ) / spacing ); c ++ ) if ( Math.hypot( - half + c * spacing - x, half - r * spacing - y ) < off ) wet[ r * columns + c ] = 0;
						if ( d >= length ) break;

					}

				}

				let some = 0;
				for ( let i = 0; i < wet.length; i ++ ) {

					if ( ! wet[ i ] || kinds[ i ] === SEA || kinds[ i ] === LAKE ) continue;
					const x = - half + ( i % columns ) * spacing, y = half - Math.floor( i / columns ) * spacing;
					if ( clear( x, y ) < 9 ) continue;
					kinds[ i ] = LAKE;
					some ++;

				}

				if ( some ) outlines.push( ...rings );
				counts.rivers = some;

			}

		}
		// (What a wonder has in their place.)
		if ( wonder?.kinds && ! town ) {

			const instead = KINDS.map( ( kind, k ) => wonder.kinds[ kind ] ? KINDS.indexOf( wonder.kinds[ kind ] ) : k );
			for ( let i = 0; i < kinds.length; i ++ ) kinds[ i ] = instead[ kinds[ i ] ];

		}
		counts.cover = tally;
		// How much of the open country is bare ground: a dry place's sign (looks.js).
		const open = Object.values( tally ).reduce( ( a, b ) => a + b, 0 );
		counts.dry = open > 2000 ? + ( ( ( tally.bare ?? 0 ) + ( tally.scrub ?? 0 ) * 0.4 ) / open ).toFixed( 2 ) : 0;
		counts.works = yard;

	}

	if ( airfield ) mowAirfield();
	if ( hallowed.length ) consecrate( roads );
	const graves = region ? bury( roads ) : [];
	counts.graves = graves.reduce( ( sum, g ) => sum + g.list.length / 4 * 3, 0 );
	counts.worship = worship.list.length;
	if ( region ) faceStreet();
	if ( part_?.fronts ) findFronts();
	progress( 0.82, 'Planting the trees' );
	const halts = ( base.layers.infrastructure ?? [] ).flatMap( ( [ type, at, p ] ) => type === 1 && p.class === 'stop' && inFrame( ...at ) ? at.map( v => Math.round( v * 10 ) ) : [] );
	// (And where it has give-way signs: streetlife.js.)
	const yields = ( base.layers.infrastructure ?? [] ).flatMap( ( [ type, at, p ] ) => type === 1 && p.class === 'give_way' && inFrame( ...at ) ? at.map( v => Math.round( v * 10 ) ) : [] );
	const props = { bench: [], hydrant: [], lamp: [], signal: [], stop: [], tree: [] };
	// (Not out on a river: a bridge has its own lamps, river-bridges.js.)
	const { wet: afloat } = groundOf(), put = ( kind, [ x, y ] ) => inFrame( x, y ) && ! ( part_?.bank && afloat( x, y ) ) && props[ kind ].push( Math.round( x * 10 ), Math.round( y * 10 ) );
	for ( const [ type, at, p ] of base.layers.land ?? [] ) if ( type === 1 && p.class === 'tree' ) put( 'tree', at );
	for ( const [ type, at, p ] of base.layers.infrastructure ?? [] ) {

		if ( type !== 1 ) continue;
		const kind = { street_lamp: 'lamp', traffic_signals: 'signal', bus_stop: 'stop', bench: 'bench', picnic_table: 'bench', fire_hydrant: 'hydrant' }[ p.class ];
		// (Nobody's put a red hydrant on an Indian street, whatever the map says of its fire mains; Japan's are under lids in the road.)
		if ( kind && ! ( kind === 'hydrant' && ( indian( region ) || japanese( region ) || eastern( region ) ) ) ) put( kind, at );

	}

	// The stops of a bus station (the map's area, or near its point): most have a bus in (models.js).
	const depots = ( base.layers.infrastructure ?? [] ).filter( ( [ type, , p ] ) => p.class === 'bus_station' && type !== 2 ), busbays = [];
	if ( depots.length ) for ( let i = 0; i < props.stop.length; i += 2 ) {

		const x = props.stop[ i ] / 10, y = props.stop[ i + 1 ] / 10;
		if ( depots.some( ( [ type, at ] ) => type === 1 ? Math.hypot( at[ 0 ] - x, at[ 1 ] - y ) < 60 : inside( at, x, y ) || at.some( ( [ px, py ] ) => Math.hypot( px - x, py - y ) < 8 ) ) ) busbays.push( props.stop[ i ], props.stop[ i + 1 ] );

	}

	if ( busbays.length ) counts.busbays = busbays.length / 2;
	// (A lamp every 34 m along a boardwalk, one side then the other, and benches down both.)
	for ( const { line, wide } of walks ) for ( let i = 1, along = 0; i < line.length; i ++ ) {

		const [ a, b ] = [ line[ i - 1 ], line[ i ] ], length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1, ux = ( b[ 0 ] - a[ 0 ] ) / length, uy = ( b[ 1 ] - a[ 1 ] ) / length;
		for ( ; along < length; along += 8.5 ) {

			const k = Math.round( ( a[ 0 ] + ux * along ) / 8.5 ), side = k % 2 ? 1 : - 1, off = side * ( wide / 2 - 1.1 );
			if ( k % 5 !== 0 ) put( k % 4 === 1 ? 'lamp' : 'bench', [ a[ 0 ] + ux * along - uy * off, a[ 1 ] + uy * along + ux * off ] );

		}

		along -= length;

	}

	// Every street tree, where the city lists them (props.js: four numbers a tree, its kind one of TREES), and what the city says stands on its sidewalks
	// (new-york-kerb.js: [ e, n ... ] in dm, by kind; `sheds` are spots in the buildings with scaffolding up).
	let trees, street;
	// (Or where a city lists only its trees, listed-trees.js: those, and the map's own where there's none listed near.)
	if ( listed && ! kept ) {

		const here = [], cells = new Map(), cell = ( x, y ) => Math.floor( x / 7 ) * 4096 + Math.floor( y / 7 );
		for ( const tree of listed.trees ) {

			const [ x, y ] = project( latOf( tree.y, 14 ), lonOf( tree.x, 14 ) );
			if ( ! inFrame( x, y ) ) continue;
			here.push( Math.round( x * 4 ), Math.round( y * 4 ), TREES.indexOf( tree.kind ), Math.round( tree.height * 10 ) );
			const key = cell( x, y );
			if ( ! cells.has( key ) ) cells.set( key, [] );
			cells.get( key ).push( x, y );

		}

		if ( here.length > 80 ) {

			// (The same tree twice when it's within 7 m: the two lists put it a little apart.)
			const same = ( x, y ) => [ - 7, 0, 7 ].some( i => [ - 7, 0, 7 ].some( j => { const about = cells.get( cell( x + i, y + j ) ) ?? []; for ( let k = 0; k < about.length; k += 2 ) if ( Math.hypot( about[ k ] - x, about[ k + 1 ] - y ) < 7 ) return true; return false; } ) );
			trees = here;
			const others = [];
			for ( let i = 0; i < props.tree.length; i += 2 ) if ( ! same( props.tree[ i ] / 10, props.tree[ i + 1 ] / 10 ) ) others.push( props.tree[ i ], props.tree[ i + 1 ] );
			props.tree = others;

		}

	}

	if ( kept ) {

		trees = [];
		const spotOf = ( { x, y } ) => project( latOf( y, 14 ), lonOf( x, 14 ) );
		for ( const tree of kept.trees ) { const [ x, y ] = spotOf( tree ); if ( inFrame( x, y ) ) trees.push( Math.round( x * 4 ), Math.round( y * 4 ), TREES.indexOf( tree.kind ), tree.height * 10 ); }
		// (And a landmark's own grove: `grove`, in rows, a tree here and there out of line.)
		for ( const icon of icons ) for ( const [ kind, tall, x0, z0, x1, z1, step ] of icon.grove ?? [] ) {

			const a = icon.heading * Math.PI / 180, sin = Math.sin( a ), cos = Math.cos( a );
			for ( let i = 0, x = x0; x <= x1; x += step, i ++ ) for ( let j = 0, z = z0; z <= z1; z += step, j ++ ) {

				const h = hash( `${ i },${ j }` ), u = x + ( h % 100 / 100 - 0.5 ) * step * 0.2, v = z + ( ( h >>> 8 ) % 100 / 100 - 0.5 ) * step * 0.35, e = icon.e + u * sin + v * cos, n = icon.n + u * cos - v * sin;
				if ( icon.isle && [ [ 0, 0 ], [ 13, 0 ], [ - 13, 0 ], [ 0, 13 ], [ 0, - 13 ] ].some( ( [ p, q ] ) => isleHeight( icon.isle, u + p, v + q ) === null ) ) continue;
				if ( inFrame( e, n ) ) trees.push( Math.round( e * 4 ), Math.round( n * 4 ), TREES.indexOf( kind ), Math.round( tall * ( 8.5 + ( h >>> 16 ) % 30 / 10 ) ) );

			}

		}
		street = {};
		for ( const name of THINGS ) { street[ name ] = []; for ( const thing of kept[ name ] ) { const [ x, y ] = spotOf( thing ); if ( inFrame( x, y ) ) street[ name ].push( Math.round( x * 10 ), Math.round( y * 10 ) ); } }
		// (The subway's stations, by name: the stairs down are worked out from the street corners there.)
		const names = [], upstairs = ( [ x, y ] ) => el?.tracks.some( ( [ track ] ) => { for ( let i = 0; i < track.length; i += 2 ) if ( Math.hypot( track[ i ] / 10 - x, track[ i + 1 ] / 10 - y ) < 25 ) return true; return false; } );
		street.subway = [];
		for ( const [ type, at, p ] of base.layers.infrastructure ?? [] ) if ( type === 1 && p.class === 'subway_station' && inFrame( ...at ) && ! upstairs( at ) ) { street.subway.push( Math.round( at[ 0 ] * 10 ), Math.round( at[ 1 ] * 10 ) ); names.push( nameOf( p ) ); }
		street.names = { subway: names };
		// (Dark stone at Times Square, pale gravel at the rest.)
		street.plazas = plazas.map( ring => { const [ la, lo ] = unproject( ...ring[ 0 ] ), cut = clipRing( ring, - half, - half, half, half ); return cut.length ? [ la > 40.7552 && la < 40.7632 && lo > - 73.9882 && lo < - 73.9815 ? 0 : 1, ...cut.flatMap( p => p.map( v => Math.round( v * 10 ) ) ) ] : null; } ).filter( Boolean );
		if ( street.hydrants.length ) props.hydrant = [];

	} else if ( KERBS[ region ]?.subway ) {

		// (A city with things of its own at the kerb, but no list of them: what the map has. paris-plan.js.)
		const names = [], found = { subway: [], fountains: [], post: [], hire: [], bins: [] };
		for ( const [ type, at, p ] of base.layers.infrastructure ?? [] ) {

			const list = type === 1 && inFrame( ...at ) ? { subway_station: found.subway, drinking_water: found.fountains, post_box: found.post, bicycle_rental: found.hire, waste_basket: found.bins }[ p.class ] : null;
			if ( ! list ) continue;
			list.push( Math.round( at[ 0 ] * 10 ), Math.round( at[ 1 ] * 10 ) );
			if ( list === found.subway ) names.push( nameOf( p ) );

		}

		street = { ...found, names: { subway: names } };

	}

	// The ways into car parks (parking.js).
	const entrances = [];
	for ( const [ type, at, p ] of base.layers.infrastructure ?? [] ) if ( type === 1 && p.class === 'parking_entrance' && inFrame( ...at ) ) entrances.push( [ Math.round( at[ 0 ] * 10 ), Math.round( at[ 1 ] * 10 ), 0 ] );
	if ( wonder?.clears ) {

		const from = offsetOf( wonder, [ lat, lon ], cos0 );
		for ( let i = buildings.length - 1; i >= 0; i -- ) { const [ x, y ] = buildings[ i ][ 0 ], e = ( x / 10 + from.east ) / from.wide, n = y / 10 + from.north; if ( wonder.clears.some( b => e > b[ 0 ] && n > b[ 1 ] && e < b[ 2 ] && n < b[ 3 ] ) ) buildings.splice( i, 1 ); }

	}
	if ( wonder?.low && ! town ) for ( const b of buildings ) if ( b[ 2 ] - b[ 1 ] > wonder.low * 10 ) b[ 2 ] = b[ 1 ] + wonder.low * 10;
	const stand = wonder && ! town && ! shift ? wonderStart( wonder, { lat, lon, cos: cos0 }, { columns, rows, spacing, half, heights }, startSpots.map( s => s.at ) ) : facing !== null && ! shift ? { d: - 1, at: [ Math.cos( facing * Math.PI / 180 ), - Math.sin( facing * Math.PI / 180 ) ].map( v => + ( v * 2 * drivesOn( [ lat, lon ] ) ).toFixed( 1 ) ), heading: facing } : sight && standOf( sight, sight.e, sight.n );
	// (An airport's own grass is clear of all of it.)
	if ( airfield ) for ( const kind in props ) { const from = props[ kind ], left = []; for ( let i = 0; i < from.length; i += 2 ) if ( ! airfield.test[ kind === 'tree' ? 'clear' : 'on' ]( from[ i ] / 10, from[ i + 1 ] / 10, 4 ) ) left.push( from[ i ], from[ i + 1 ] ); props[ kind ] = left; }
	// (Avenues and other rows the map has as a line: tree-rows-plan.js. Tuscany's, of no kind it says, are cypresses.)
	const treeRows = wonder && ! town ? [] : planRows( base.layers.land ?? [], {
		single: trees ? [ ...props.tree, ...trees.flatMap( ( v, i ) => i % 4 < 2 ? [ v * 2.5 ] : [] ) ] : props.tree, south: Math.abs( lat ) < 44.5, cypresses: lat > 42 && lat < 44.2 && lon > 9.8 && lon < 13,
		free: ( x, y ) => inFrame( x, y ) && ! ( airfield && ! airfield.test.clear( x, y, 4 ) ) && ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ),
	} );
	counts.treeRows = treeRows.length;
	// (A path, or a dirt road: a lane's first figure is what it's laid with, 3 gravel.)
	const summery = ( [ line, , cls ] ) => cls === 'path' || lanes[ line.slice( 0, 4 ).join() ]?.[ 0 ] === 3;
	const { wet: onWater } = groundOf(), runMarks = pistes ? markersOf( pistes.runs, ( x, y ) => inFrame( x, y ) && ! onWater( x, y ) && ! roads.some( ( [ line, width, cls ] ) => { if ( snowed && summery( [ line, width, cls ] ) ) return false; for ( let i = 0; i + 3 < line.length; i += 2 ) { const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, dx = line[ i + 2 ] / 10 - ax, dy = line[ i + 3 ] / 10 - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); if ( Math.hypot( ax + dx * t - x, ay + dy * t - y ) < width / 2 + 0.6 ) return true; } return false; } ) ) : [];
	const skied = snowed ? pistes.runs.flatMap( ( { line, wide, level } ) => clipLine( line, - half, - half, half, half ).filter( piece => piece.length > 1 ).map( piece => [ dm( piece ), wide, level ] ) ) : [];
	counts.runMarks = runMarks.length / 4;
	// Asked for an airport: out on the runway, lined up to go.
	const lined = airfield?.wanted && ! shift && ! stand ? runwayStart( airfield.record, [ 0, 0 ], half ) : null;
	const start = lined ?? openStart( stand ? [ stand, ...startSpots ] : startSpots, buildings ) ?? { at: [ 0, 0 ], heading: 0 };
	// (In winter a ski run's dirt roads and bike trails are under its snow: they start again at its edge.)
	if ( snowed ) for ( let k = 0, many = roads.length; k < many; k ++ ) {

		const [ line, width, cls, deck ] = roads[ k ];
		if ( deck || ! summery( roads[ k ] ) || gone.has( roads[ k ] ) ) continue;
		const { kept, cut } = outside( line, ( x, y ) => inFrame( x, y ) && snowed[ Math.round( ( half - y ) / spacing ) * columns + Math.round( ( x + half ) / spacing ) ] === 1 );
		if ( ! cut ) continue;
		gone.add( roads[ k ] );
		const laid = lanes[ line.slice( 0, 4 ).join() ], limit = limits[ line.slice( 0, 4 ).join() ];
		for ( const part of kept ) { roads.push( [ part, width, cls, ...roads[ k ].slice( 3 ) ] ); if ( laid ) lanes[ part.slice( 0, 4 ).join() ] = laid; if ( limit ) limits[ part.slice( 0, 4 ).join() ] = limit; }

	}
	strays( roads, half ).forEach( road => gone.add( road ) );
	let standing = gone.size ? roads.filter( road => ! gone.has( road ) ) : roads;
	// The streets' names, each once, and which of them each road has: one more than its place in the list, 0 for none.
	// (With a city's own things at the kerb in New York and London, by itself elsewhere.)
	let names = null;
	if ( streetNames.size ) {

		const streets = [ ...new Set( streetNames.values() ) ], which = new Map( streets.map( ( said, i ) => [ said, i + 1 ] ) );
		names = { streets, of: standing.map( road => which.get( streetNames.get( road ) ) ?? 0 ) };
		if ( street?.names && ( kept || KERBS[ region ]?.plates ) ) Object.assign( street.names, names ), names = null;

	}

	if ( drive ) {

		const pieces = piecesOf( drive, half );
		standing = standing.concat( pieces );
		if ( names ) names.of.push( ...pieces.map( () => 0 ) );
		for ( const [ line ] of pieces ) lanes[ line.slice( 0, 4 ).join() ] = [ 0, 0, 0, wonder.drive === 'race' ? 16 : 0 ];
		const { lie } = groundOf(), fall = ring => { let low = Infinity, top = - Infinity; for ( let k = 0; k < ring.length; k += 2 ) { const y = lie( ring[ k ] / 10, ring[ k + 1 ] / 10 ); low = Math.min( low, y ); top = Math.max( top, y ); } return top - low; };
		for ( let i = buildings.length - 1; i >= 0; i -- ) { const [ ring ] = buildings[ i ]; if ( wonder.masonry && ! town && fall( ring ) > 15 ) { buildings.splice( i, 1 ); continue; } for ( let k = 0; k < ring.length; k += 2 ) { const s = drive.near( ring[ k ] / 10, ring[ k + 1 ] / 10, 30 ); if ( s && s.d < drive.road.half[ s.i ] + ( s.left ? drive.road.left : drive.road.right )[ s.i ] + ( drive.road.bore[ s.i ] ? 14 : 1.5 ) ) { buildings.splice( i, 1 ); break; } } }

	}

	// (A bridge's streetcar tracks beside its roadway: a deck of their own.)
	if ( bridged.length ) trams.push( ...ontoDecks( standing, bridged ) );
	const carried = trams.length ? trackDecks( standing, trams ) : [];
	if ( carried.length ) {

		standing = standing.concat( carried );
		( names ?? street?.names )?.of?.push( ...carried.map( () => 0 ) );
		counts.trackDecks = carried.length;

	}

	const services = servicesRecord(), bulk = bulkRecord();
	let roofs = null;
	const parks_ = parkingLots(), golf = golfing(), fair = fairground(), cableways = await cablesOver(), inclines = hillways.length ? upTheHills() : null, platforms = region && ( rails.length || trams.length ) ? alongTheTracks() : null, ferries = sailed(), { hard, works: tracked } = paving(), pools = swimming(), over = overs.length ? railsOver() : null;
	roofs = roofsRecord( platforms );
	const gates = gatesRecord(), camps = campsRecord(), wells = wellsRecord(), quarries = quarriesRecord(), zoo = zooRecord(), racing = racingRecord(), exits = exitsRecord(), plots = plotsRecord() ?? ( part_?.fenced ? { lines: [], things: [], rings: [] } : null ), finds = findsRecord(), statues = statuesRecord(), poles = polesRecord(), yardFences = fencesRecord(), catenary = catenaryRecord();
	if ( yardFences ) plots.things = [ ...plots.things, ...yardFences.seats ];
	if ( airfield ) {

		airfield.record.planes = parkPlanes( airfield.record, airfield.gates, buildings, half );
		if ( ! shift ) airfield.record.tower = airfield.tower ?? towerSpot( airfield.record, airfield.gates, buildings, standing, half );

	}

	// (Not a landmark's own: its model has them.)
	const stairs = stairsOf( climbs.filter( ( { line } ) => { const [ x, y ] = line[ line.length >> 1 ]; return ! ( drive && ! town && upCliff( line ) ) && ! icons.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ); } ), groundOf().lie, climbs.length ? streetUnder( roads.filter( ( [ , , kind ] ) => kind !== 'path' ) ) : undefined );
	// (Old walls: city-walls.js.)
	const ramparts = wonder ? [] : cityWalls( base.layers.infrastructure ?? [], { inFrame, icons: landmarks, roads: standing, buildings: notHere.size ? buildings.filter( b => ! notHere.has( b ) ) : buildings, high: part_?.ramparts?.high, facts: records, roofed: !! part_?.ramparts?.roof, town: !! part_?.ramparts, gone: notHere } );
	// (Weirs across the rivers: weirs-plan.js.)
	const weirs = wonder ? null : planWeirs( base.layers.infrastructure, base.layers.water, {
		half, wet: ( x, y ) => { const kind = kinds[ cellAt( x, y ) ]; return kind === SEA || kind === LAKE; },
		free: ( x, y ) => ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ),
	} );
	// (Ditches, drains and creeks: ditches-plan.js.)
	const { ditches, creeks } = wonder ? { ditches: [], creeks: [] } : planDitches( base.layers.water, { half, free: ( x, y ) => ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ) && ! airfield?.test.on( x, y, 9 ) } );
	if ( ditches.length ) counts.ditches = ditches.length;
	if ( creeks.length ) counts.creeks = creeks.length;
	// (Bridges that open: drawbridges-plan.js.)
	const drawbridges = wonder ? [] : planDrawbridges( base.layers.infrastructure, {
		half, roads: standing, dutch: isDutch( lat, lon ), wet: ( x, y ) => { const kind = kinds[ cellAt( x, y ) ]; return kind === SEA || kind === LAKE; },
		free: ( x, y ) => ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ),
	} );
	if ( drawbridges.length ) counts.drawbridges = drawbridges.length;
	if ( weirs && ( weirs.lines.length || weirs.areas.length ) ) counts.weirs = weirs.lines.length + weirs.areas.length;
	// How white with snow each spot is, 0 to 255, for what's drawn: all that lies over the line, whatever it turned into since; and a
	// glacier or a ski run below it. (A wonder's country has its own colours.)
	let snow = null;
	if ( whiteAt && ! wonder ) for ( let r = 0, i = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++, i ++ ) {

		const kind = kinds[ i ];
		if ( kind === SEA || kind === LAKE ) continue;
		const lies = kind === SNOW || kind === FROST, white = whiteAt( r, c ), w = lies && white < DEEP ? 1 : white;
		if ( w <= 0 ) continue;
		( snow ??= new Uint8Array( columns * rows ) )[ i ] = Math.round( w * 255 );
		if ( w >= DEEP && ! lies && kind !== ROCK ) kinds[ i ] = kind === FOREST ? FROST : SNOW;

	}
	const city = {
		id: 'place', name, credit: PLACE_CREDIT + ( recorded?.length ? RECORDS_CREDIT[ region ] ?? '' : '' ) + ( photographed?.facts?.length ? LOOKS_CREDIT[ region ] ?? '' : '' ) + ( kept ? STREETS_CREDIT[ region ] ?? '' : trees ? listed.credit : '' ) + ( woods ? TREES_CREDIT[ region ] ?? '' : '' ) + ( land ? SPACE.LAND_CREDIT : '' ) + ( crops && counts.farms ? crops.credit : '' ) + groundCredit( region, lat, lon ), origin: [ lat, lon ], size: [ 2 * half, 2 * half ], raised: Math.round( raised ), dry: counts.dry ?? 0, cos: cos0,
		starts: [ { name, at: start.at, heading: start.heading } ],
		ground: { columns, rows, spacing, west: - half, north: half, kinds_names: KINDS, heights, kinds, moved, ...( snow ? { snow } : {} ), ...( beds.length ? { beds } : {} ), ...( breakwaters?.mounds.length ? { mounds: breakwaters.mounds } : {} ), ...( basins.length ? { basins: basins.map( b => [ ...b ] ) } : {} ), ...( land?.canopy ? { canopy: land.canopy } : {} ), ...( counts.farms ? { farm, farmTurn } : {} ), shores: narrows ? withNarrows( shoreFromRings( outlines, { columns, rows, spacing, half } ), narrows, i => kinds[ i ] === SEA || kinds[ i ] === LAKE, dug ) : shoreFromRings( outlines, { columns, rows, spacing, half } ), ...part_?.bank ? { walled: true } : {} },
		graded: true, ...banks.length && { banks }, ...( breakwaters?.fences.length || breakwaters?.floats.length ? { breakwaters: { fences: breakwaters.fences, floats: breakwaters.floats } } : {} ), ...( ramparts.length ? { ramparts } : {} ), ...( counts.weirs ? { weirs } : {} ), ...ditches.length && { ditches }, ...creeks.length && { creeks }, ...( drawbridges.length ? { drawbridges } : {} ), ...( airfield ? { airport: airfield.record } : {} ), ...parks_, ...golf && { golf }, ...gates && { gates }, ...camps && { camps }, ...wells && { wells }, ...quarries && { quarries }, ...zoo && { zoo }, ...racing && { racing }, ...busbays.length && { busbays }, ...exits && { exits }, ...plots && { plots }, ...treeRows.length && { treeRows }, ...halts.length && { halts }, ...yields.length && { yields }, ...settlers.length && { settlers }, limits, ...runMarks.length && { runMarks }, ...skied.length && { runs: skied }, ...poles && { poles }, ...yardFences && { yardFences: yardFences.fences }, ...catenary && { catenary }, ...finds && { finds }, ...statues.length && { statues }, ...mills.length && { windmills: millsRecord( mills ) }, ...sports, ...power && { power }, ...( graves.length || station ) && { grounds: groundsRecord() }, ...worship.list.length && { worship }, ...stands.length && { stands: standsRecord() }, ...inclines && { inclines }, ...platforms && { platforms }, ...sheds.length && { sheds: shedsRecord() }, ...services && { services }, ...roofs && { roofs }, ...bulk && { bulk }, ...harbours.industrial.length || harbours.docks.length ? { industrial: harbours.industrial, cranes: harbours.cranes ?? [], docks: harbours.docks } : {}, ...standalone.length && { works: standalone.map( ( [ kind, x, y, r, h, pick, ...facing ] ) => [ kind, Math.round( x * 10 ), Math.round( y * 10 ), Math.round( r * 10 ) / 10, Math.round( h * 10 ) / 10, pick, ...facing ] ) }, ...wonder && { wonder: wonder.id, ...wonder.water && { water: wonder.water }, ...wonder.drive && { drive: wonder.drive }, calm: !! wonder.calm && ! town, views: viewsOf( wonder, [ lat, lon ], cos0 ) }, region, styles, buildings: notHere.size ? buildings.filter( b => ! notHere.has( b ) ) : buildings, roads: standing, lanes, crosswalks, ...( names ? { names } : {} ), ...( el ? { el } : {} ), ...( over ? { over } : {} ), ...( lifted.length ? { viaducts: lifted } : {} ), ...( skyparks ? { skyparks } : {} ), ...( cableways ? { cableways } : {} ), ...( piered.size ? { piers: standing.flatMap( ( road, i ) => piered.has( road ) ? [ i ] : [] ) } : {} ), ...( jetties.length ? { pier_lines: jetties } : {} ), ...( pierDecks.length ? { pier_decks: pierDecks } : {} ), ...( ferries.length ? { ferries } : {} ), rails: rails.filter( ( _, i ) => ! paved[ i ] ), trams, ...crooked.length && { crooked: { lines: crooked, width: part_.crooked.width, deep: part_.crooked.deep } }, landmarks: icons.map( icon => ( { id: icon.id, ...( icon.as ? { as: icon.as } : {} ), ...( icon.kit ? {} : { code: true } ), at: [ + icon.e.toFixed( 1 ), + icon.n.toFixed( 1 ) ], heading: icon.heading, summit: icon.summit, ...icon.foot && { foot: icon.foot }, ...icon.yard && { yard: icon.yard }, ...icon.bare && { bare: icon.bare }, ...icon.works && { works: icon.works }, ...icon.parts && { parts: icon.parts }, ...icon.pits && { pits: icon.pits }, ...icon.deck && { deck: true }, ...icon.floats && { afloat: true }, ...icon.ride && { ride: icon.ride }, ...icon.skaters && { skaters: icon.skaters }, ...icon.ball && { ball: true }, size: icon.size ?? [ icon.reach * 2, icon.reach * 2 ], view: viewOf( icon, icon.e, icon.n ) ?? undefined } ) ).concat( ports.filter( icon => ! icons.includes( icon ) ).map( icon => ( { id: icon.id, off: true, at: [ + icon.e.toFixed( 1 ), + icon.n.toFixed( 1 ) ], heading: icon.heading, works: icon.works, size: icon.size } ) ) ), props, named_roads: {}, bridges: suspended, ...crossings.length && { spans: crossings }, ...parkbridges.length && { parkbridges }, under, passages, entrances, ...trees && { trees, ...! kept && { listed: true } }, ...street && { street }, ...woods && { woods }, ...fair && { fair }, ...hard.length && { hard }, ...tracked && { tracked }, ...pools.length && { pools }, ...stairs.length && { stairs },
	};
	progress( 0.9, 'Nearly there' );
	return { city, took: { all: Date.now() - began, fetched }, counts: { ...counts, buildings: buildings.length, roads: roads.length, trees: props.tree.length / 2, bytes: built.bytes + ways.bytes + base.bytes + elevation.bytes + ( land?.bytes ?? 0 ) + ( crops?.bytes ?? 0 ), land: land?.bytes ?? 0, release: version } };

	// (Steps up the cliffs by a famous road, steeper than the land's own shape has them: they'd stand on walls as high as the cliff.)
	function upCliff( line ) {

		const { lie } = groundOf();
		for ( let i = 1; i < line.length; i ++ ) { const run = Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ), side = [ - ( line[ i ][ 1 ] - line[ i - 1 ][ 1 ] ) / ( run || 1 ) * 3, ( line[ i ][ 0 ] - line[ i - 1 ][ 0 ] ) / ( run || 1 ) * 3 ], [ x, y ] = line[ i ]; if ( run > 1 && ( Math.abs( lie( ...line[ i ] ) - lie( ...line[ i - 1 ] ) ) > run * 0.8 || Math.abs( lie( x + side[ 0 ], y + side[ 1 ] ) - lie( x - side[ 0 ], y - side[ 1 ] ) ) > 6 ) ) return true; }
		return false;

	}

	// What the map has along a famous road gives way to it: its own ways there, and where others would cross its surface.
	function giveWay() {

		const race = wonder.drive === 'race', half = i => drive.road.half[ i ], rest = segments.splice( 0 );
		for ( const [ type, line, p, flags ] of rest ) {

			const main = ! race && /^(motorway|trunk|primary|secondary)$/.test( p.class ?? '' ), over = flags && ( flags.bridge || flags.tunnel );
			if ( type !== 2 || over && ! main ) { segments.push( [ type, line, p, flags ] ); continue; }
			for ( const piece of besides( drive, line, i => half( i ) + ( main ? 9 : race ? 5 : - 0.4 ) ) ) {

				let long = 0;
				for ( let i = 1; i < piece.length; i ++ ) long += Math.hypot( piece[ i ][ 0 ] - piece[ i - 1 ][ 0 ], piece[ i ][ 1 ] - piece[ i - 1 ][ 1 ] );
				if ( long > ( main ? 40 : 8 ) ) segments.push( flags ? [ type, piece, p, flags ] : [ type, piece, p ] );

			}

		}

		// (Its walls, rails and fences are its own as well.)
		base.layers.infrastructure = ( base.layers.infrastructure ?? [] ).filter( ( [ type, line ] ) => type !== 2 || ! line.some( q => { const s = drive.near( ...q, 16 ); return s && s.d < half( s.i ) + 7; } ) );

	}

	// The airport's record, its runways followed onto the next map tiles where they run off these, and how high its ground is.
	async function findAirfield() {

		const features = [ ...base.layers.infrastructure ], z = Math.min( 13, ( await archiveOf( version, 'base' ).getHeader() ).maxZoom ), have = new Set( tilesOver( z ).map( ( [ , x, y ] ) => `${ x },${ y }` ) );
		const tileAt = ( zoom, e, n ) => { const [ la, lo ] = unproject( e, n ); return [ Math.floor( tileX( lo, zoom ) ), Math.floor( tileY( la, zoom ) ) ]; };
		const round = ( zoom, reach ) => { const [ x0, y0 ] = tileAt( zoom, - reach, reach ), [ x1, y1 ] = tileAt( zoom, reach, - reach ), list = []; for ( let x = x0; x <= x1; x ++ ) for ( let y = y0; y <= y1; y ++ ) list.push( [ x, y ] ); return list; };
		const add = async list => {

			const more = list.filter( t => ! have.has( t.join() ) );
			if ( ! more.length ) return;
			for ( const t of more ) have.add( t.join() );
			try { features.push( ...( await read( 'base', 13, more.map( t => [ z, ...t ] ) ) ).layers.infrastructure ?? [] ); } catch { /* as far as it's known */ }

		};
		await add( round( z, half + 100 ) );
		for ( let k = 0; k < 3; k ++ ) {

			const more = tilesPast( joinRunways( features.filter( ( [ type, , p ] ) => type === 2 && p.subtype === 'airport' && p.class === 'runway' ).map( ( [ , line, p ] ) => ( { line, p } ) ) ), have, ( e, n ) => tileAt( z, e, n ) );
			if ( ! more.length ) break;
			await add( more );

		}

		const found = readAirfield( features, half );
		if ( ! found ) return null;
		const { record } = found, had = new Set( tilesOver( 14 ).map( ( [ , x, y ] ) => `${ x },${ y }` ) ), test = airfieldTest( record );
		await elevation.add( round( 14, half + LEVEL_MARGIN ).filter( t => ! had.has( t.join() ) ).map( t => [ 14, ...t ] ) );
		const near = test.off( 0, 0 ), wanted = record.runways.length > 0 && ( near.runway < 60 || found.grounds.some( ring => inside( ring, 0, 0 ) ) || /\b(airport|airfield|aerodrome|air base|airstrip|aeroport|aeropuerto|flughafen|aeroporto)\b/i.test( name.normalize( 'NFD' ).replace( /[\u0300-\u036f]/g, '' ) ) );
		return { ...found, test, wanted, height: levelGround( ( e, n ) => elevation.at( ...unproject( e, n ) ), [ lon * Math.PI / 180 * R * cos0, lat * Math.PI / 180 * R ] ) };

	}

	// What the map has standing or running across its pavement that isn't there: a computer's guesses at buildings from pictures of
	// parked planes and runway markings, and tracks over a runway. (Its jet bridges are ours to move: parkPlanes().)
	function clearAirfield() {

		const { test, gates } = airfield, middle = ring => [ 0, 1 ].map( k => ring.reduce( ( sum, q ) => sum + q[ k ], 0 ) / ring.length );
		// Its control tower, where the map has it: tall and thin, near the gates. airport.js draws it. (One over 136 m, the tallest there is, was written down in feet.)
		for ( const [ , ring, p ] of [ ...built.layers.building ?? [], ...built.layers.building_part ?? [] ] ) {

			const area = Math.abs( area2( ring ) ), top = heightOf( p );
			if ( ! ( top > 24 ) || area > 650 || top < 1.7 * Math.sqrt( area ) || gates.length < 8 ) continue;
			const [ x, y ] = middle( ring ), high = top > 136 ? top * 0.3048 : top;
			if ( Math.max( Math.abs( x ), Math.abs( y ) ) < half && high < 137 && ! ( airfield.tower?.[ 2 ] >= high ) && gates.some( g => Math.hypot( g[ 0 ] - x, g[ 1 ] - y ) < 700 ) ) airfield.tower = [ + x.toFixed( 1 ), + y.toFixed( 1 ), Math.round( Math.max( 28, high ) ) ];

		}

		if ( airfield.tower ) for ( const layer of [ 'building', 'building_part' ] ) built.layers[ layer ] = ( built.layers[ layer ] ?? [] ).filter( ( [ , ring ] ) => { const [ x, y ] = middle( ring ); return Math.abs( area2( ring ) ) > 650 || Math.hypot( x - airfield.tower[ 0 ], y - airfield.tower[ 1 ] ) > 14; } );
		if ( built.layers.building ) built.layers.building = built.layers.building.filter( ( [ , ring, p ] ) => {

			const x = ring.reduce( ( sum, q ) => sum + q[ 0 ], 0 ) / ring.length, y = ring.reduce( ( sum, q ) => sum + q[ 1 ], 0 ) / ring.length, off = test.off( x, y );
			if ( p[ '@name' ] || Math.min( off.runway, off.strip, off.apron ) > 60 ) return true;
			if ( off.runway < 3 || off.strip < 0 || ring.some( q => test.off( ...q ).runway < 0 ) ) return false;
			const area = Math.abs( area2( ring ) / 2 );
			return ! ( area < 500 && ( off.apron < - 4 || slender( ring, area ) < 7 && gates.some( g => Math.hypot( g[ 0 ] - x, g[ 1 ] - y ) < 55 ) ) );

		} );
		if ( ways.layers.segment ) ways.layers.segment = ways.layers.segment.flatMap( feature => {

			const [ type, line, p ] = feature;
			if ( type !== 2 || p.subtype !== 'road' || ! /^(service|track|path|footway|cycleway|pedestrian|steps|bridleway|unknown|unclassified)$/.test( p.class ?? 'unknown' ) || /is_tunnel|is_bridge/.test( p.road_flags ?? '' ) || ! line.some( ( q, i ) => i && test.on( ( q[ 0 ] + line[ i - 1 ][ 0 ] ) / 2, ( q[ 1 ] + line[ i - 1 ][ 1 ] ) / 2, 60 ) ) ) return [ feature ];
			const pieces = [], fine = line.flatMap( ( q, i ) => { const from = line[ i - 1 ], n = i ? Math.ceil( Math.hypot( q[ 0 ] - from[ 0 ], q[ 1 ] - from[ 1 ] ) / 6 ) : 1; return i ? Array.from( { length: n }, ( _, k ) => [ from[ 0 ] + ( q[ 0 ] - from[ 0 ] ) * ( k + 1 ) / n, from[ 1 ] + ( q[ 1 ] - from[ 1 ] ) * ( k + 1 ) / n ] ) : [ q ]; } );
			let piece = [];
			for ( const q of fine ) if ( test.on( ...q, 1 ) ) { if ( piece.length > 1 ) pieces.push( piece ); piece = []; } else piece.push( q );
			if ( piece.length > 1 ) pieces.push( piece );
			return pieces.length === 1 && pieces[ 0 ].length === fine.length ? [ feature ] : pieces.map( piece => [ 2, piece, p ] );

		} );

	}

	// What a building by an apron is made of: glass where planes stand at its gates, plain panels for a hangar or a cargo shed.
	function airside( ring, area, h ) {

		if ( ! airfield || area < 500 || ! ring.some( q => airfield.test.off( ...q ).apron < 12 ) ) return null;
		const gate = airfield.gates.some( g => Math.hypot( g[ 0 ] - ring[ 0 ][ 0 ], g[ 1 ] - ring[ 0 ][ 1 ] ) < 60 || ring.some( q => Math.hypot( g[ 0 ] - q[ 0 ], g[ 1 ] - q[ 1 ] ) < 60 ) );
		return { style: gate ? h % 2 ? 'glass_blue' : 'glass_teal' : 'metal_panel', colour: gate ? '#c3ccd0' : [ '#d6d9da', '#bfc5c8', '#cfd3cd', '#aab4ba' ][ h % 4 ], pitched: null, house: false };

	}

	// Its ground made level, as an airport's is, and dry: a runway out on a spit is all land.
	function levelAirfield() {

		let cells = 0;
		for ( let i = 0; i < heights.length; i ++ ) {

			const x = - half + i % columns * spacing, y = half - Math.floor( i / columns ) * spacing, share = levelShare( airfield.test, x, y );
			if ( ! share ) continue;
			const wet = kinds[ i ] === SEA || kinds[ i ] === LAKE;
			if ( wet && ! airfield.test.on( x, y, 9 ) ) continue;
			if ( wet ) kinds[ i ] = LAND;
			const to = Math.max( 1.4, airfield.height( x, y ) - moved[ i ] );
			heights[ i ] = wet ? to : heights[ i ] + ( to - heights[ i ] ) * share;
			cells ++;

		}

		counts.airfield = { runways: airfield.record.runways.length, strips: airfield.record.strips.length, cells };

	}

	// Short grass round its pavement, but where it's bare earth or snow that's there.
	function mowAirfield() {

		for ( let i = 0; i < kinds.length; i ++ ) {

			const kind = KINDS[ kinds[ i ] ];
			if ( kind !== 'green' && ! /land|sea|lake|sand|bare|snow|frost|rock|tundra/.test( kind ) && airfield.test.clear( - half + i % columns * spacing, half - Math.floor( i / columns ) * spacing ) ) kinds[ i ] = GREEN;
			else if ( kind === 'land' ) { const off = airfield.test.off( - half + i % columns * spacing, half - Math.floor( i / columns ) * spacing ); if ( off.runway < 45 || off.strip < 15 && off.apron > 25 ) kinds[ i ] = GREEN; }

		}

	}

	// The fairgrounds here and their roller coasters (fair.js draws them): each track whole, in the square that holds its middle. Not one indoors.
	function fairground() {

		const rings = polygons( 'land_use', p => p.class === 'theme_park' && ! NO_RIDES.test( nameOf( p ) ?? '' ) ).map( ( [ , ring ] ) => clipRing( ring, - half, - half, half, half ) ).filter( ring => ring.length > 2 && ! mills.some( m => inside( ring, m.x, m.y ) ) ).map( dm );
		// (Its lake, or the river along it: no ride stands in that.)
		const wet = rings.length ? polygons( 'water', () => true ).map( ( [ , ring ] ) => clipRing( ring, - half, - half, half, half ) ).filter( ring => ring.length > 2 ).map( dm ) : [];
		const pieces = ( base.layers.infrastructure ?? [] ).filter( ( [ type, , p ] ) => type === 2 && p.class === 'roller_coaster' ).map( ( [ , line, p ] ) => ( { name: nameOf( p ) ?? '', line } ) );
		const indoors = pieces.length ? buildings.map( ( [ ring ] ) => { const out = []; for ( let i = 0; i + 1 < ring.length; i += 2 ) out.push( [ ring[ i ] / 10, ring[ i + 1 ] / 10 ] ); return out; } ) : [];
		const coasters = joinTracks( pieces ).filter( ( { line } ) => {

			const [ x, y ] = line.reduce( ( sum, q ) => [ sum[ 0 ] + q[ 0 ] / line.length, sum[ 1 ] + q[ 1 ] / line.length ], [ 0, 0 ] );
			return x >= - half && x < half && y >= - half && y < half && ! ( line.filter( q => indoors.some( ring => inside( ring, ...q ) ) ).length > line.length * 0.5 );

		} ).map( ( { name, closed, line } ) => [ name || coasterNamed( ...unproject( ...[ 0, 1 ].map( k => ( Math.min( ...line.map( q => q[ k ] ) ) + Math.max( ...line.map( q => q[ k ] ) ) ) / 2 ) ) ), closed ? 1 : 0, dm( line ) ] );
		return rings.length || coasters.length ? { rings, coasters, ...wet.length && { wet } } : null;

	}

	// The ferry routes over the sea, a harbour or a river here (ferries.js).
	function sailed() {

		const pieces = ( ways.layers.segment ?? [] ).filter( ( [ type, , p ] ) => type === 2 && isFerry( p ) ).map( ( [ , line, p ] ) => ( { id: p.id, name: p[ '@name' ] ?? '', line } ) );
		if ( ! pieces.length ) return [];
		const wet = ( x, y ) => kinds[ Math.min( rows - 1, Math.max( 0, Math.round( ( half - y ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( x + half ) / spacing ) ) ) ] === SEA;
		// (One a road runs on to takes cars.)
		const ends = ( ways.layers.segment ?? [] ).filter( ( [ type, , p ] ) => type === 2 && p.subtype === 'road' && ! /^(footway|path|steps|pedestrian|cycleway|bridleway)$/.test( p.class ) ).flatMap( ( [ , line ] ) => [ line[ 0 ], line.at( - 1 ) ] ), driven = ( x, y ) => ends.some( q => Math.abs( q[ 0 ] - x ) < 4 && Math.abs( q[ 1 ] - y ) < 4 );
		const { lie } = groundOf(), round = p => p.map( v => + v.toFixed( 1 ) ), own = ( x, y ) => landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) );
		// (The shore's height a few metres in from its edge.)
		const ashore = ( { shore: [ x, y ], bow, gap } ) => Math.round( Math.max( 1.3, Math.min( 6, Math.max( ...[ 0, 5, 10 ].map( k => lie( x + ( x - bow[ 0 ] ) / gap * k, y + ( y - bow[ 1 ] ) / gap * k ) ) ) ) ) * 100 ) / 100;
		const theirs = ( x, y ) => landmarks.some( icon => icon.afloat && icon.floats && Math.hypot( x - icon.e, y - icon.n ) < icon.reach );
		const hoppers = planHoppers( pieces, { half, wet, driven, dock: dockTest( [ ...jetties, ...net.filter( w => w.path && ( w.deck || w.pier ) ).map( w => [ w.line.flat().map( v => v * 10 ), w.width ?? 3 ] ) ], piers ) } );
		return [ ...hoppers.routes, ...planFerries( hoppers.left, { half, wet, driven, theirs } ) ].map( ( { name, line, landings, ...rest } ) => ( { ...rest, line: line.map( round ), landings: landings.filter( l => l.gap > 3 && l.gap < 130 && Math.max( ...l.shore.map( Math.abs ), ...l.bow.map( Math.abs ) ) < half - 5 && ! own( ...l.shore ) && ! own( ...l.bow ) ).map( l => ( { shore: round( l.shore ), bow: round( l.bow ), y: ashore( l ), foot: Math.round( Math.max( 0.4, lie( l.shore[ 0 ] + ( l.shore[ 0 ] - l.bow[ 0 ] ) / l.gap * 14, l.shore[ 1 ] + ( l.shore[ 1 ] - l.bow[ 1 ] ) / l.gap * 14 ) ) * 100 ) / 100, piles: l.piles, name: name.split( /\s+[-–—]\s+/ ).length > 1 ? '' : name } ) ) } ) );

	}

	// The cable cars and lifts whose middle is in the square (cableways.js): the next tiles along read too, where one runs on past these.
	async function cablesOver() {

		const infra = base.layers.infrastructure ?? [];
		if ( ! infra.some( ( [ type, , p ] ) => type === 2 && isCableway( p ) ) ) return null;
		const seen = new Set( tilesOver( 13 ).map( t => t.join() ) ), high = new Set( tilesOver( 14 ).map( t => t.join() ) );
		for ( let round = 0; round < 3; round ++ ) {

			const more = new Map();
			for ( const [ type, line, p ] of infra ) if ( type === 2 && isCableway( p ) ) for ( const [ [ x, y ], [ bx, by ] ] of [ [ line[ 0 ], line[ 1 ] ], [ line.at( - 1 ), line.at( - 2 ) ] ] ) {

				const l = Math.hypot( x - bx, y - by ) || 1, [ la, lo ] = unproject( x + ( x - bx ) / l * 2, y + ( y - by ) / l * 2 ), tile = [ 13, Math.floor( tileX( lo, 13 ) ), Math.floor( tileY( la, 13 ) ) ];
				if ( ! seen.has( tile.join() ) && Math.max( Math.abs( x ), Math.abs( y ) ) < half + 2500 ) more.set( tile.join(), tile );

			}

			if ( ! more.size || more.size > 4 ) break;
			for ( const key of more.keys() ) seen.add( key );
			try {

				const added = await read( 'base', 13, [ ...more.values() ] );
				infra.push( ...added.layers.infrastructure ?? [] );
				base.bytes += added.bytes;

			} catch { break; }

		}

		// (And how high the ground is under them, out there.)
		const lines = infra.filter( ( [ type, , p ] ) => type === 2 && isCableway( p ) ), under = new Map();
		for ( const [ , line ] of lines ) for ( const [ x, y ] of densify( line, 400 ) ) {

			const [ la, lo ] = unproject( x, y ), tile = [ 14, Math.floor( tileX( lo, 14 ) ), Math.floor( tileY( la, 14 ) ) ];
			if ( ! high.has( tile.join() ) && Math.max( Math.abs( x ), Math.abs( y ) ) < half + 3000 ) under.set( tile.join(), tile );

		}
		if ( under.size && under.size < 13 ) await elevation.add( [ ...under.values() ] );
		const made = planCableways( lines.map( ( [ , line, p ] ) => ( { kind: p.class, name: nameOf( p ) ?? '', line } ) ),
			infra.filter( ( [ type, , p ] ) => type === 1 && p.class === TOWER ).map( ( [ , at ] ) => at ), { lie: groundOf().lie, half } );
		return made.length ? made.map( lift => ( { ...lift, stops: lift.stops.map( stop => stop.map( v => Math.round( v * 10 ) / 10 ) ) } ) ) : null;

	}

	// Whether a spot's on a street, or in a building.
	function streetsAndHouses() {

		const C = 20, cells = new Map(), key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C ), put = ( x, y, r ) => { const k = key( x, y ), list = cells.get( k ); if ( list ) list.push( [ x, y, r ] ); else cells.set( k, [ [ x, y, r ] ] ); };
		for ( const [ line, width, kind ] of roads ) if ( kind !== 'path' ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

			const [ ax, ay, bx, by ] = [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10 ], n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 4 ) );
			for ( let k = 0; k <= n; k ++ ) put( ax + ( bx - ax ) * k / n, ay + ( by - ay ) * k / n, width / 2 );

		}
		const onStreet = ( x, y ) => { for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const q of cells.get( key( x + a * C, y + b * C ) ) ?? [] ) if ( Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < q[ 2 ] ) return true; return false; };
		const spotsOf = ring => Array.from( { length: ring.length / 2 }, ( _, i ) => [ ring[ i * 2 ] / 10, ring[ i * 2 + 1 ] / 10 ] );
		const housed = ( x, y ) => buildings.some( ( [ ring ] ) => Math.abs( ring[ 0 ] / 10 - x ) < 90 && Math.abs( ring[ 1 ] / 10 - y ) < 90 && inside( spotsOf( ring ), x, y ) );
		return { onStreet, housed, spotsOf };

	}

	// Fire stations, schools and hospitals (services-plan.js): their fronts, on the walls that face a street.
	// The heaps of coal, ore and gravel, their machines, the quay's loaders and the conveyors (bulk-plan.js), off the roads, rails and buildings.
	function bulkRecord() {

		const belts = region && ! wonder && ! drive ? conveyorsOf( base.layers.infrastructure, { half } ) : [];
		if ( ! loose.length && ! belts.length ) return null;
		const C = 8, taken = new Set(), clear = openGround(), { lie, wet } = groundOf(), key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C );
		const mark = ( line, reach ) => { for ( let i = 0; i + 3 < line.length; i += 2 ) { const [ ax, ay, bx, by ] = [ 0, 1, 2, 3 ].map( k => line[ i + k ] / 10 ), n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 6 ) ); for ( let k = 0; k <= n; k ++ ) { const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n; for ( const u of [ - reach, 0, reach ] ) for ( const v of [ - reach, 0, reach ] ) taken.add( key( x + u, y + v ) ); } } };
		for ( const [ line, width, cls ] of roads ) if ( cls !== 'path' ) mark( line, Math.min( 7, width / 20 + 2 ) );
		for ( const line of rails ) mark( line, 3 );
		for ( const { line } of belts ) mark( dm( line ), 3 );
		const on = one => ( { ...one, at: one.at.map( v => Math.round( v * 10 ) / 10 ), y: Math.round( Math.max( 0, lie( ...one.at ) ) * 100 ) / 100 } );
		const { heaps, machines } = planHeaps( loose, { half, ways: quayside.ways, open: ( x, y ) => ! taken.has( key( x, y ) ) && ! wet( x, y ) && clear( x, y, 3 ) } );
		const conveyors = belts.map( ( { line } ) => ( { high: 7.5, spots: densify( line, 12 ).map( ( [ x, y ] ) => [ x, y, Math.max( 0, lie( x, y ) ) ].map( v => Math.round( v * 10 ) / 10 ) ) } ) );
		counts.heaps = heaps.length;
		if ( ! heaps.length && ! quayside.loaders.length && ! conveyors.length ) return null;
		return { rings: bulkRings( { heaps, machines } ).map( ring => dm( ring ) ), heaps: heaps.map( on ), machines: machines.map( on ), loaders: quayside.loaders.map( on ), conveyors };

	}

	// The highest roof over a spot near any of these buildings, by all that's drawn.
	function roofAt( near ) {

		const within = ( flat, x, y ) => { let hit = false; for ( let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2 ) if ( ( flat[ i + 1 ] > y ) !== ( flat[ j + 1 ] > y ) && x < ( flat[ j ] - flat[ i ] ) * ( y - flat[ i + 1 ] ) / ( flat[ j + 1 ] - flat[ i + 1 ] ) + flat[ i ] ) hit = ! hit; return hit; };
		const boxed = buildings.map( ( [ flat, , top ] ) => { let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity; for ( let i = 0; i < flat.length; i += 2 ) { x0 = Math.min( x0, flat[ i ] ); x1 = Math.max( x1, flat[ i ] ); y0 = Math.min( y0, flat[ i + 1 ] ); y1 = Math.max( y1, flat[ i + 1 ] ); } return { flat, top, x0, x1, y0, y1 }; } )
			.filter( b => near.some( ( { ring } ) => ring.some( q => q[ 0 ] * 10 > b.x0 - 1500 && q[ 0 ] * 10 < b.x1 + 1500 && q[ 1 ] * 10 > b.y0 - 1500 && q[ 1 ] * 10 < b.y1 + 1500 ) ) );
		return ( x, y ) => { let high = 0; for ( const b of boxed ) if ( b.top > high && x * 10 > b.x0 && x * 10 < b.x1 && y * 10 > b.y0 && y * 10 < b.y1 && within( b.flat, x * 10, y * 10 ) ) high = b.top; return high / 10; };

	}

	// The roofs on posts (roofs-plan.js), but for the ones over tracks: a platform's or a big station's has its own.
	function roofsRecord( platforms ) {

		const lots = polygons( 'land_use', p => /"amenity\\?":\\?"fuel/.test( p.source_tags ?? '' ) ).map( ( [ , ring ] ) => dm( ring ) );
		if ( ! roofed.length && ! lots.length ) return null;
		const { lie, wet } = groundOf(), { onStreet } = streetsAndHouses(), open = openGround(), held = [ ...sheds.map( shed => shed.outline ), ...stands.map( one => one.ring ), ...( platforms?.rings ?? [] ).map( flat => Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ] ) ) ];
		const tracks = [ ...rails, ...( el?.tracks ?? [] ).map( t => t[ 0 ] ) ], byTrack = ( x, y, by ) => tracks.some( line => { for ( let i = 0; i + 3 < line.length; i += 2 ) { const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, dx = line[ i + 2 ] / 10 - ax, dy = line[ i + 3 ] / 10 - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); if ( Math.hypot( ax + dx * t - x, ay + dy * t - y ) < by ) return true; } return false; } );
		const list = [], cm = v => Math.round( v * 100 ) / 100, high = ( x, y ) => Math.max( 0, lie( x, y ) );
		for ( const { ring, h, high: up } of roofed ) {

			const one = planRoof( ring, { high: up, free: ( x, y ) => ! onStreet( x, y ) && open( x, y, 0.3 ) && ! wet( x, y ) } );
			if ( ! one ) continue;
			const [ x, y ] = one.box.at;
			if ( held.some( outline => inside( outline, x, y ) || one.posts.some( q => inside( outline, ...q ) ) ) || byTrack( x, y, one.box.halfS + 3 ) ) continue;
			const { at, ux, uy, halfL, halfS, full } = one.box;
			list.push( { ring: dm( ring ), y: cm( Math.max( ...ring.map( q => high( ...q ) ), ...one.posts.map( q => high( ...q ) ) ) + one.up ), thick: one.thick, pick: h >>> 5 & 63, posts: one.posts.map( q => [ ...q, high( ...q ) ].map( cm ) ), box: { at: at.map( cm ), ux: cm( ux ), uy: cm( uy ), halfL: cm( halfL ), halfS: cm( halfS ), full: cm( full ) } } );

		}
		// (Roofs in a row are one job: they look the same.)
		list.forEach( ( one, i ) => { const near = list.slice( 0, i ).find( other => Math.hypot( other.box.at[ 0 ] - one.box.at[ 0 ], other.box.at[ 1 ] - one.box.at[ 1 ] ) < 25 ); if ( near ) one.pick = near.pick; } );
		counts.roofs = list.length;
		return list.length || lots.length ? { rings: list.map( one => one.ring ), list, ...lots.length && { lots } } : null;

	}

	function servicesRecord() {

		if ( ! serving.length ) return null;
		const cm = v => Math.round( v * 100 ) / 100, streets = [], { lie } = groundOf(), open = openGround();
		for ( const [ line, width, cls ] of roads ) if ( cls !== 'path' ) for ( let i = 0; i + 3 < line.length; i += 2 ) streets.push( [ line[ i ] / 10, line[ i + 1 ] / 10, line[ i + 2 ] / 10, line[ i + 3 ] / 10, width / 2 ] );
		const grounds = ( base.layers.land_use ?? [] ).filter( ( [ type, , p ] ) => type === 3 && isCampus( p ) ).map( ( [ , ring, p ] ) => ( { ring: Array.isArray( ring[ 0 ]?.[ 0 ] ) ? ring[ 0 ] : ring, name: nameOf( p ) || p[ '@name' ] } ) );
		const list = planServices( serving, { streets, zone: serviceZone( lat, lon ), lie: ( x, y ) => Math.max( 0, lie( x, y ) ), free: ( x, y ) => open( x, y, 0.5 ), half, roof: roofAt( serving ),
			grounds } );
		counts.services = list.length;
		// (A school's court and portables: on its own ground, off the streets, fields and car parks.)
		const { onStreet } = streetsAndHouses(), { wet } = groundOf(), laidOut = polygons( 'land_use', p => /^(pitch|track|playground|garden|grave_yard|recreation_ground)$/.test( p.class ) ).concat( polygons( 'infrastructure', p => p.class === 'parking' ) ).map( ( [ , ring ] ) => Array.isArray( ring[ 0 ]?.[ 0 ] ) ? ring[ 0 ] : ring );
		const yards = planYards( list, grounds, { half, lie: ( x, y ) => Math.max( 0, lie( x, y ) ), free: ( x, y ) => open( x, y, 1.2 ) && ! onStreet( x, y ) && ! wet( x, y ) && ! laidOut.some( ring => inside( ring, x, y ) ) } );
		counts.schoolyards = yards.length;
		return list.length ? { ...yards.length && { yards: yards.map( one => ( { ...one, at: one.at.map( cm ), out: one.out.map( v => Math.round( v * 1e4 ) / 1e4 ) } ) ) }, rings: [ ...list.map( one => dm( apronOf( one ) ) ), ...yardRings( yards ) ], list: list.map( one => ( { ...one, at: one.at.map( cm ), out: one.out.map( v => Math.round( v * 1e4 ) / 1e4 ), ground: one.ground.map( cm ) } ) ) } : null;

	}

	// The ways through under a raised station's tracks: which bays of its two sides, and whether its two ends, a street or a path goes in by.
	function passagesUnder( { spots, left, right } ) {

		const at = ( i, off ) => [ spots[ i ][ 0 ] - spots[ i ][ 3 ] * off, spots[ i ][ 1 ] + spots[ i ][ 2 ] * off ], last = spots.length - 1, open = [ [], [], [], [] ];
		const ways = roads.filter( road => ! road[ 3 ] ).map( ( [ line, width ] ) => ( { width: width / 10, line: Array.from( { length: line.length / 2 }, ( _, i ) => [ line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10 ] ) } ) );
		const crossed = ( a, b ) => { const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], l = Math.hypot( dx, dy ); return ways.some( ( { line, width } ) => line.some( ( q, k ) => {

			if ( ! k ) return false;
			const p = line[ k - 1 ], ex = q[ 0 ] - p[ 0 ], ey = q[ 1 ] - p[ 1 ], det = dx * ey - dy * ex;
			if ( Math.abs( det ) < 1e-6 ) return false;
			const t = ( ( p[ 0 ] - a[ 0 ] ) * ey - ( p[ 1 ] - a[ 1 ] ) * ex ) / det, s = ( ( p[ 0 ] - a[ 0 ] ) * dy - ( p[ 1 ] - a[ 1 ] ) * dx ) / det, room = width / 2 / l;
			return s >= 0 && s <= 1 && t > - room && t < 1 + room;

		} ) ); };
		for ( let i = 0; i < last; i ++ ) for ( const [ k, off ] of [ [ 0, left ], [ 1, - right ] ] ) if ( crossed( at( i, off ), at( i + 1, off ) ) ) open[ k ].push( i );
		const n = Math.max( 1, Math.round( ( left + right ) / 8 ) );
		for ( const [ k, i ] of [ [ 2, 0 ], [ 3, last ] ] ) for ( let j = 0; j < n; j ++ ) if ( crossed( at( i, - right + ( left + right ) * j / n ), at( i, - right + ( left + right ) * ( j + 1 ) / n ) ) ) open[ k ].push( j );
		return open;

	}

	function shedsRecord() {

		const cm = v => Math.round( v * 1000 ) / 1000, { lie } = groundOf(), { style } = platformZone( lat, lon );
		counts.sheds = sheds.length;
		return { rings: sheds.map( shed => dm( shed.outline ) ), gravel: [ ...trackside ], list: sheds.map( ( { spots, left, right, lines, tracks, vault, high, walls, raised } ) => ( { ...raised && { raised: true, open: passagesUnder( { spots, left, right } ) }, spots: spots.map( q => q.map( cm ) ), left: cm( left ), right: cm( right ), lines: lines.map( cm ), tracks: tracks.map( t => t.map( cm ) ), vault, high, walls, style, y: cm( spots.reduce( ( sum, q ) => sum + Math.max( 0, lie( q[ 0 ], q[ 1 ] ) ), 0 ) / spots.length ) } ) ) };

	}

	// The railways' and streetcars' platforms on the ground (platforms-plan.js); a raised track's are elevated.js's, and a big station's hall stands over its own.
	function alongTheTracks() {

		const infrastructure = base.layers.infrastructure ?? [], shapes = infrastructure.filter( ( [ type, , p ] ) => type !== 1 && p.class === 'platform' ).map( ( [ type, shape, p ] ) => { const line = Array.isArray( shape[ 0 ]?.[ 0 ] ) ? shape[ 0 ] : shape; return type === 3 ? { ring: line, p } : { line, p }; } );
		if ( ! shapes.length ) return null;
		const { onStreet, spotsOf } = streetsAndHouses(), big = buildings.map( ( [ ring ] ) => spotsOf( ring ) ).filter( ring => Math.abs( area2( ring ) ) > 500 ).map( ring => { const xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ); return [ ring, Math.min( ...xs ), Math.max( ...xs ), Math.min( ...ys ), Math.max( ...ys ) ]; } );
		const covered = ( x, y ) => big.some( ( [ ring, x0, x1, y0, y1 ] ) => x > x0 && x < x1 && y > y0 && y < y1 && inside( ring, x, y ) ) || icons.some( icon => partOf( icon, x - icon.e, y - icon.n ) );
		const tracks = [ [ rails, 'rail' ], [ trams, 'tram' ] ].flatMap( ( [ lines, kind ] ) => lines.map( line => ( { line: spotsOf( line ), kind } ) ) );
		const stations = infrastructure.filter( ( [ type, , p ] ) => type === 1 && ( STATION.test( p.class ) || p.class === 'platform' ) && ( p[ '@name' ] ?? nameOf( p ) ) ).map( ( [ , at, p ] ) => { const [ x, y ] = Array.isArray( at[ 0 ] ) ? at[ 0 ] : at; return { x, y, name: p[ '@name' ] ?? nameOf( p ) }; } ).filter( s => Number.isFinite( s.x ) );
		const list = planPlatforms( shapes, { tracks, stations, lie: ( x, y ) => Math.max( 0, groundOf().lie( x, y ) ), half, zone: platformZone( lat, lon ), covered, onStreet, under: ( x, y ) => sheds.some( shed => inside( shed.outline, x, y ) ) } );
		if ( ! list.length ) return null;
		counts.platforms = list.length;
		const cm = v => typeof v === 'number' ? Math.round( v * 100 ) / 100 : v;
		return { rings: list.map( one => dm( ringOf( one ) ) ), list: list.map( one => ( { ...one, spots: one.spots.map( s => s.map( cm ) ) } ) ) };

	}

	// The hill railways whose middle is in the square (inclines-plan.js), and the ground each wants clear.
	function upTheHills() {

		const { onStreet, housed } = streetsAndHouses();
		const list = planInclines( hillways, { lie: ( x, y ) => Math.max( 0, groundOf().lie( x, y ) ), half, onStreet, taken: ( x, y ) => onStreet( x, y ) || housed( x, y ) } ).filter( one => ! icons.some( icon => { const [ x, y ] = one.spots[ one.spots.length >> 1 ]; return partOf( icon, x - icon.e, y - icon.n ); } ) );
		if ( ! list.length ) return null;
		counts.inclines = list.length;
		const cm = v => Math.round( v * 100 ) / 100;
		return { rings: list.filter( one => ! one.street ).map( one => dm( stripRound( one.spots, one.span / 2 + 3, one.ends ) ) ), list: list.map( one => ( { ...one, span: cm( one.span ), spots: one.spots.map( s => s.map( cm ) ) } ) ) };

	}

	// The sports pitches and playgrounds (sports-plan.js), but where a landmark's own model or the airport stands.
	function playing() {

		const { pitches, playgrounds } = planSports( [ ...base.layers.land_use ?? [], ...( base.layers.infrastructure ?? [] ).filter( ( [ , , p ] ) => p.class === 'fountain' ) ], half );
		const free = ( [ x10, y10 ] ) => { const x = x10 / 10, y = y10 / 10; return ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ) && ! airfield?.test.on( x, y, 9 ); };
		// (A whole water park: its slides, where there's room for them.)
		const shapes = ( layer, test = () => true ) => ( layer ?? [] ).filter( ( [ type, , p ] ) => type === 3 && test( p ) ).map( ( [ , ring ] ) => ring ), ways_ = ( ways.layers.segment ?? [] ).filter( ( [ type, , p ] ) => type === 2 );
		if ( ( base.layers.land_use ?? [] ).some( ( [ , , p ] ) => p.class === 'water_park' ) ) pitches.push( ...planSlides( base.layers.land_use, half, {
			shut: [ ...shapes( built.layers.building ), ...shapes( base.layers.water ), ...shapes( base.layers.land_use, p => p.class === 'pitch' ) ],
			lines: ways_.filter( ( [ , , p ] ) => ! /^(footway|path|pedestrian|steps|cycleway|bridleway)$/.test( p.class ) ).map( ( [ , line ] ) => [ line, 5 ] ), paths: ways_.map( ( [ , line ] ) => [ line, 0 ] ),
		} ) );
		const list = pitches.filter( free ), play = playgrounds.filter( free );
		return { ...list.length && { pitches: list }, ...play.length && { playgrounds: play } };

	}

	// The swimming pools out of doors, as features.js draws them: gardens' small ones, and Kitsilano's of 137 m by the beach.
	function swimming() {

		return polygons( 'water', p => p.class === 'swimming_pool' && ! /"(location|indoor|covered)\\?":\\?"(indoor|roof|rooftop|underground|yes)/.test( p.source_tags ?? '' ) )
			.filter( ( [ , ring ] ) => ring.every( ( [ x, y ] ) => Math.abs( x ) < half && Math.abs( y ) < half ) && Math.abs( area2( ring ) ) > 24 )
			.map( ( [ , ring ] ) => dm( ring ) );

	}

	// The campgrounds' pitches (camps-plan.js).
	function campsRecord() {

		const rings = polygons( 'land_use', p => p.class === 'camp_site' || p.class === 'caravan_site' ).filter( ( [ , ring ] ) => Math.abs( area2( ring ) ) > 600 );
		if ( ! rings.length ) return null;
		const { onStreet, housed } = streetsAndHouses(), { wet } = groundOf(), pitches = polygons( 'land_use', p => /^(pitch|playground|parking)$/.test( p.class ) ).map( ( [ , ring ] ) => ring );
		const list = planCamps( rings.map( ( [ , ring, p ] ) => ( { ring, name: nameOf( p ) ?? '', ...p.class === 'caravan_site' && { wheels: true } } ) ), roads, { half: half - 8, free: ( x, y ) => ! onStreet( x, y ) && ! wet( x, y ) && ! housed( x, y ) && ! pitches.some( ring => inside( ring, x, y ) ) && ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) ) } );
		counts.camps = list.length;
		return list.length ? list : null;

	}

	// The zoos' pens and who's in each (zoo-plan.js).
	function zooRecord() {

		const zoos = polygons( 'land_use', p => !! zooOf( p ) ).map( ( [ , ring, p ] ) => ( { ring, kind: zooOf( p ) } ) ), ring = line => line.length > 3 && Math.hypot( line[ 0 ][ 0 ] - line.at( - 1 )[ 0 ], line[ 0 ][ 1 ] - line.at( - 1 )[ 1 ] ) < 6 ? line.slice( 0, - 1 ) : null;
		if ( ! zoos.length ) return null;
		// (A pen's fence is an area on the map, or a line that comes all but round to where it began.)
		const marks = [ 'infrastructure', 'land_use', 'land' ].flatMap( layer => ( base.layers[ layer ] ?? [] ).filter( ( [ type, , p ] ) => type > 1 && ! zooOf( p ) && pennedIn( p ) ).map( ( [ type, line, p ] ) => ( { ring: type === 3 ? line : ring( line ), who: pennedIn( p ) } ) ) ).filter( mark => mark.ring );
		const { onStreet, housed } = streetsAndHouses(), lying = ( x, y ) => kinds[ Math.min( rows - 1, Math.max( 0, Math.round( ( half - y ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( x + half ) / spacing ) ) ) ], wet = ( x, y ) => [ [ 0, 0 ], [ 5, 0 ], [ - 5, 0 ], [ 0, 5 ], [ 0, - 5 ] ].some( ( [ a, b ] ) => [ SEA, LAKE, MARSH ].includes( lying( x + a, y + b ) ) ), trod = onPathOf( roads );
		// (Nor over a stream, or a fence the map has there already.)
		const taken = new Set(), C = 4, key = ( x, y ) => Math.round( x / C ) * 100003 + Math.round( y / C ), xs = zoos.flatMap( z => z.ring.map( q => q[ 0 ] ) ), ys = zoos.flatMap( z => z.ring.map( q => q[ 1 ] ) ), box = [ Math.min( ...xs ), Math.max( ...xs ), Math.min( ...ys ), Math.max( ...ys ) ];
		for ( const [ layer, test ] of [ [ 'water', () => true ], [ 'infrastructure', p => p.subtype === 'barrier' ] ] ) for ( const [ type, line, p ] of base.layers[ layer ] ?? [] ) if ( type > 1 && test( p ) ) for ( let i = 0; i + 1 < line.length + ( type === 3 ? 1 : 0 ); i ++ ) {

			const a = line[ i ], b = line[ ( i + 1 ) % line.length ];
			if ( Math.max( a[ 0 ], b[ 0 ] ) < box[ 0 ] || Math.min( a[ 0 ], b[ 0 ] ) > box[ 1 ] || Math.max( a[ 1 ], b[ 1 ] ) < box[ 2 ] || Math.min( a[ 1 ], b[ 1 ] ) > box[ 3 ] ) continue;
			const n = Math.min( 2000, Math.max( 1, Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 2 ) ) );
			for ( let k = 0; k <= n; k ++ ) taken.add( key( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / n, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / n ) );

		}

		const crossed = ( x, y ) => { for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) if ( taken.has( key( x + i * C, y + j * C ) ) ) return true; return false; };
		const made = planZoo( zoos, marks, { half: half - 4, free: ( x, y ) => ! onStreet( x, y ) && ! trod( x, y ) && ! wet( x, y ) && ! crossed( x, y ) && ! housed( x, y ) && ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) ) } );
		counts.zoo = made?.pens.length ?? 0;
		return made;

	}

	// The quarries' and gravel pits' plants, heaps and trucks (quarry-plan.js).
	function quarriesRecord() {

		const lands = polygons( 'land_use', p => !! quarryOf( p ) ).map( ( [ , ring, p ] ) => ( { ring, kind: quarryOf( p ) } ) );
		if ( ! lands.length ) return null;
		const { onStreet, housed } = streetsAndHouses(), { wet, lie } = groundOf(), ways = room => [ [ 0, 0 ], ...[ room, room / 2 ].filter( r => r > 3 ).flatMap( r => Array.from( { length: r > 15 ? 12 : 6 }, ( _, k, n = r > 15 ? 12 : 6 ) => [ Math.sin( k / n * Math.PI * 2 ) * r, Math.cos( k / n * Math.PI * 2 ) * r ] ) ) ];
		const list = planQuarries( lands, { half: half - 14, lie, free: ( x, y, room ) => ways( room ).every( ( [ a, b ] ) => ! onStreet( x + a, y + b ) && ! wet( x + a, y + b ) && ! housed( x + a, y + b ) ) && ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) ) } );
		counts.quarries = list.length;
		return list.length ? list : null;

	}

	// The oil fields' pumping jacks and tanks (wells-plan.js).
	function wellsRecord() {

		const lands = polygons( 'land_use', p => !! oilOf( p ) ).map( ( [ , ring, p ] ) => ( { ring, kind: oilOf( p ) } ) );
		if ( ! lands.length ) return null;
		const { onStreet, housed } = streetsAndHouses(), { wet } = groundOf(), off = polygons( 'land_use', p => /^(residential|park|cemetery|school|golf_course|pitch|playground)$/.test( p.class ) ).map( ( [ , ring ] ) => ring ), ways = [ [ 0, 0 ], ...Array.from( { length: 8 }, ( _, k ) => [ Math.sin( k * Math.PI / 4 ), Math.cos( k * Math.PI / 4 ) ] ) ];
		const list = planWells( lands, { half: half - 14, free: ( x, y, room ) => ways.every( ( [ a, b ] ) => { const e = x + a * room, n = y + b * room; return ! onStreet( e, n ) && ! wet( e, n ) && ! housed( e, n ); } ) && ! off.some( ring => inside( ring, x, y ) ) && ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) ) } );
		counts.wells = list.length;
		return list.length ? list : null;

	}

	// Horse racecourses' rails, posts and boards (racing-plan.js).
	function racingRecord() {

		const tracks = polygons( 'land_use', p => p.class === 'track' ).flatMap( ( [ type, ring, p, holes ] ) => [ [ type, ring, p ], ...( holes ?? [] ).map( hole => [ type, hole, p ] ) ] );
		if ( ! tracks.length ) return null;
		const { onStreet, housed } = streetsAndHouses();
		const racing = planRacing( tracks, { american: lon < - 30 && lon > - 170, half: half - 3, free: ( x, y ) => ! onStreet( x, y ) && ! housed( x, y ) } );
		if ( racing ) counts.racing = racing.rails.length;
		return racing;

	}

	// The gates and toll booths over the lanes (gates-plan.js), but at a landmark's own model or on the airport's ground.
	function gatesRecord() {

		const spots = ( base.layers.infrastructure ?? [] ).filter( ( [ type, at, p ] ) => type === 1 && isGate( p ) && inFrame( ...at ) && ! landmarks.some( icon => partOf( icon, at[ 0 ] - icon.e, at[ 1 ] - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], ...at ) ) && ! airfield?.test.on( ...at, 9 ) );
		if ( ! spots.length ) return null;
		const { onStreet, housed } = streetsAndHouses(), { wet } = groundOf();
		const list = planGates( spots.map( ( [ , at, p ] ) => [ ...at, p.class, highOf( p ) ] ), roads, { hand: drivesOn( [ lat, lon ] ), plain: lon < - 30 && lon > - 170, half: half - 4, free: ( x, y ) => ! onStreet( x, y ) && ! housed( x, y ) && ! wet( x, y ) } );
		// (A booth the map has a roof over already needs no canopy, nor does a row where a building's in the way of it; and none stands in a building. gates-plan.js's planCanopies.)
		if ( list.some( g => g[ 0 ] === BOOTH ) ) {

			const roofs = ( built.layers.building ?? [] ).filter( ( [ type, , p ] ) => type === 3 && p.class === 'roof' ), roofed = ( x, y ) => roofs.some( ( [ , ring ] ) => inside( ring, x, y ) );
			for ( let i = list.length - 1; i >= 0; i -- ) if ( list[ i ][ 0 ] === BOOTH ) {

				const [ , x, y ] = list[ i ];
				if ( roofed( x / 10, y / 10 ) ) list[ i ].push( 1 ); else if ( housed( x / 10, y / 10 ) ) list.splice( i, 1 );

			}

			for ( const { e, n, turn, long, gates } of planCanopies( list ) ) {

				const s = Math.sin( turn ), c = Math.cos( turn );
				let clear = true;
				for ( let along = - long / 2; clear && along <= long / 2; along += long / Math.ceil( long / 4 ) ) for ( const across of [ - 6, 0, 6 ] ) if ( housed( e + s * along + c * across, n + c * along - s * across ) ) clear = false;
				if ( ! clear ) for ( const g of gates ) g.push( 1 );

			}

		}

		counts.gates = list.length;
		return list.length ? list : null;

	}

	// The signs before a highway's exits (exits-plan.js).
	function exitsRecord() {

		if ( wonder || ! ( base.layers.infrastructure ?? [] ).some( ( [ , , p ] ) => p.class === 'motorway_junction' ) ) return null;
		const { housed } = streetsAndHouses(), { wet } = groundOf();
		const list = planExits( ways.layers.segment ?? [], base.layers.infrastructure, roads.filter( road => ! gone.has( road ) ), { hand: drivesOn( [ lat, lon ] ), half: half - 4, free: ( x, y ) => ! housed( x, y ) && ! wet( x, y ) && ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) ) } );
		counts.exits = list.length;
		return list.length ? list : null;

	}

	// The fences, garden walls and hedges, community gardens, dog parks and car chargers (plots-plan.js), but on a landmark's own ground.
	function plotsRecord() {

		if ( wonder || ! region ) return null;
		const { onStreet } = streetsAndHouses(), { lie, wet } = groundOf(), open = openGround();
		let plan = planPlots( base.layers.land_use ?? [], base.layers.infrastructure ?? [], { half: half - 2, lon, dry: counts.dry > 0.3, way: wayTo( roads ), across: pathThrough( roads ), onPath: onPathOf( roads ), free: ( x, y, by ) => ! onStreet( x, y ) && ! wet( x, y ) && open( x, y, by ) } );
		// (And rails where a road has a drop beside it, but on a famous drive, which has its own walls.)
		if ( ! drive && ! part_?.canals ) {

			const cell = ( x, y ) => Math.floor( x / 5 ) * 65536 + Math.floor( y / 5 ), had = new Set(), { lines = [] } = plan ?? {};
			for ( let i = 0; i < lines.length; i += 6 ) if ( lines[ i ] !== HEDGE ) for ( const a of [ - 3, 0, 3 ] ) for ( const b of [ - 3, 0, 3 ] ) had.add( cell( lines[ i + 2 ] / 10 + a, lines[ i + 3 ] / 10 + b ) );
			const C = 45, homes = new Map(), block = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C );
			for ( const { ring, area } of found ) if ( area > 40 ) { const k = block( ...ring[ 0 ] ); homes.set( k, ( homes.get( k ) ?? 0 ) + Math.min( 6, 1 + area / 300 ) ); }
			const town = ( x, y ) => { let n = 0; for ( const a of [ - C, 0, C ] ) for ( const b of [ - C, 0, C ] ) n += homes.get( block( x + a, y + b ) ) ?? 0; return n > 4; };
			const rails = planDropRails( roads, { town, half: half - 2, lie, wet, street: onStreet, open, near: ( x, y ) => had.has( cell( x, y ) ) } );
			counts.dropRails = rails.length / 6;
			if ( rails.length ) plan = plan ? { ...plan, lines: [ ...lines, ...rails ] } : { lines: rails, things: [], rings: [] };

		}
		counts.plots = plan ? plan.things.length / 6 : 0;
		counts.fences = plan ? plan.lines.length / 6 : 0;
		return plan;

	}

	// The houses' middles, for what goes with them.
	function homesOf() {

		return found.filter( f => ! f.part && f.area > 45 && f.area < 420 ).map( ( { ring } ) => [ 0, 1 ].map( k => ring.reduce( ( sum, q ) => sum + q[ k ], 0 ) / ring.length ) );

	}

	// The fences before a village's gardens (village-plan.js).
	function fencesRecord() {

		if ( wonder || ! part_?.fenced ) return null;
		const { onStreet } = streetsAndHouses(), { wet } = groundOf(), open = openGround(), trod = onPathOf( roads );
		const list = planYardFences( roads, homesOf(), { half: half - 2, free: ( x, y ) => ! onStreet( x, y ) && ! trod( x, y ) && ! wet( x, y ) && ! crossed( x, y ) && open( x, y, 0.35 ) } );
		counts.yardFences = list.fences.length / 7;
		return list;

	}

	// The poles along streets and lanes, and their wires (poles-plan.js), but where the city has its own (tokyo-plan.js).
	function polesRecord() {

		if ( wonder || ! region || KERBS[ region ]?.poles ) return null;
		const { onStreet } = streetsAndHouses(), { wet } = groundOf(), open = openGround();
		// (A village whose map has no poles at all: down one side of each street, `wired` m apart.)
		const mapped = base.layers.infrastructure ?? [], bare = part_?.wired && ! mapped.some( ( [ type, , p ] ) => type === 1 && /^(power|utility)_pole$/.test( p.class ?? '' ) );
		const plan = planPoles( bare ? planVillagePoles( roads, homesOf(), { half: half - 2, apart: part_.wired, free: ( x, y ) => ! onStreet( x, y ) && ! wet( x, y ) && open( x, y, 0.3 ) } ) : mapped, { half: half - 2, crossed: lon < - 30 && lon > - 170 || lon > 110 && ( lat < - 9 || lon > 127 && lat > 24 && lat < 46 ), free: ( x, y ) => ! onStreet( x, y ) && ! wet( x, y ) && open( x, y, 0.12 ) } );
		counts.poles = plan ? plan.poles.length / 4 : 0;
		return plan;

	}

	// The wires over streetcar tracks and electric railways, and their masts (catenary-plan.js). Not where the city has its own
	// (trolley-wires.js), over a cable car's track, or on London's light railway, which has a third rail.
	function catenaryRecord() {

		if ( wonder || ! region || ! wiredTrams.length && ! wiredRails.length ) return null;
		const { onStreet } = streetsAndHouses(), { wet } = groundOf(), open = openGround(), housed = ( x, y ) => ! open( x, y, 0 ), near = ( x, y, r ) => Math.hypot( lat - x, ( lon - y ) * Math.cos( lat * Math.PI / 180 ) ) < r;
		const masts = ( base.layers.infrastructure ?? [] ).filter( ( [ type, , p ] ) => type === 1 && ( p.class === 'catenary_mast' || /catenary_mast/.test( p.source_tags ?? '' ) ) ).map( ( [ , at ] ) => Array.isArray( at[ 0 ] ) ? at[ 0 ] : at );
		const tram = near( 37.77, - 122.44, 0.2 ) || near( 51.51, - 0.05, 0.12 ) || /^(sanfrancisco|toronto|melbourne|vancouver)$/.test( region ) ? [] : wiredTrams, rail = electrified( lat, lon ) || masts.length > 25 && lon > - 30 ? wiredRails : [];
		const plan = planCatenary( { tram, rail }, { half: half - 2, masts, free: ( x, y ) => ! onStreet( x, y ) && ! housed( x, y ) && ! wet( x, y ), housed } );
		counts.masts = plan ? plan.supports.length / 9 : 0;
		return plan;

	}

	// Bicycle racks, drinks machines, post boxes and the rest of the street's small things, where the map has them (kerb-finds-plan.js).
	// (Paris, London and Rome have boxes, bins and fountains of their own shape there already; New York has all of it.)
	function findsRecord() {

		if ( wonder || ! region || KERBS[ region ]?.whole ) return null;
		const { onStreet } = streetsAndHouses(), { wet, lie } = groundOf(), open = openGround(), trod = onPathOf( roads );
		const plan = planFinds( base.layers.infrastructure ?? [], { half: half - 2, way: wayTo( roads ), land: lie, wet, trod, barred: barredBy( plots?.lines ), housed: ( x, y ) => ! open( x, y, 0 ), post: postOf( lat, lon ), arms: armsOf( lat, lon ), iron: lat > 49.8 && lat < 61 && lon > - 11 && lon < 1.8, basins: lat > 45.7 && lat < 48.3 && lon > 5.9 && lon < 15.5, americas: lon < - 30 && lon > - 170, skip: /^(paris|london|rome)$/.test( KERBS[ region ]?.beside ) ? [ 'post', 'bin', 'tap', 'news', 'bollard' ] : [],
			free: ( x, y, by ) => ! onStreet( x, y ) && ! wet( x, y ) && open( x, y, by ) } );
		counts.finds = plan?.kinds ?? null;
		return plan;

	}

	// Statues and sculptures (statues-plan.js), but where a landmark's own model or a fountain has them.
	function statuesRecord() {

		if ( wonder ) return [];
		const { onStreet } = streetsAndHouses(), { wet } = groundOf(), open = openGround();
		const free = ( x, y, by ) => ! onStreet( x, y ) && ! wet( x, y ) && open( x, y, by ) && ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || Math.hypot( x - icon.e, y - icon.n ) < 6 || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) );
		const list = planStatues( base.layers.infrastructure ?? [], { half: half - 2, way: wayTo( roads ), free } );
		counts.statues = list.length / 6;
		counts.windmills = mills.length;
		return list;

	}

	// The golf courses (golf-plan.js), but where a landmark's own model or the airport stands.
	function golfing() {

		const free = ( x, y ) => ! landmarks.some( icon => partOf( icon, x - icon.e, y - icon.n ) || inYard( [ { ...icon, at: [ icon.e, icon.n ] } ], x, y ) ) && ! airfield?.test.on( x, y, 9 );
		const golf = planGolf( polygons( 'land_use', p => p.subtype === 'golf' ), { cut: ring => clipRing( ring, - half, - half, half, half ), free, half: half - 4 } );
		counts.golf = golf?.pins.length ?? 0;
		return golf;

	}

	// The car parks out in the open, and their stalls (car-parks.js).
	function parkingLots() {

		const areas = polygons( 'infrastructure', p => p.class === 'parking' );
		if ( ! areas.length ) return {};
		// (Buildings by 32 m squares: only the ones a stall could stand in are asked.)
		const CELL = 320, near = new Map(), { wet } = groundOf();
		for ( const [ ring ] of buildings ) {

			let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
			for ( let i = 0; i + 1 < ring.length; i += 2 ) { x0 = Math.min( x0, ring[ i ] ); x1 = Math.max( x1, ring[ i ] ); y0 = Math.min( y0, ring[ i + 1 ] ); y1 = Math.max( y1, ring[ i + 1 ] ); }
			for ( let x = Math.floor( x0 / CELL ); x <= Math.floor( x1 / CELL ); x ++ ) for ( let y = Math.floor( y0 / CELL ); y <= Math.floor( y1 / CELL ); y ++ ) { const key = x * 65536 + y, list = near.get( key ); if ( list ) list.push( ring ); else near.set( key, [ ring ] ); }

		}

		const built = ( e, n ) => ( near.get( Math.floor( e * 10 / CELL ) * 65536 + Math.floor( n * 10 / CELL ) ) ?? [] ).some( ring => { let hit = false; for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ( ring[ i + 1 ] > n * 10 ) !== ( ring[ j + 1 ] > n * 10 ) && e * 10 < ( ring[ j ] - ring[ i ] ) * ( n * 10 - ring[ i + 1 ] ) / ( ring[ j + 1 ] - ring[ i + 1 ] ) + ring[ i ] ) hit = ! hit; return hit; } );
		const lots = carParks( areas, ring => clipRing( ring, - half, - half, half, half ), built );
		if ( ! lots.length ) return {};
		// (Nothing grows under tarmac: the map's wood or meadow round one stops at its edge.)
		const hard = lotTest( lots.filter( lot => lot[ 0 ] !== 2 ) );
		if ( hard ) for ( let i = 0; i < kinds.length; i ++ ) if ( kinds[ i ] !== LAND && kinds[ i ] !== SEA && kinds[ i ] !== LAKE && hard( i % columns * spacing - half, half - Math.floor( i / columns ) * spacing ) ) kinds[ i ] = LAND;
		const own = icons.map( icon => ( { ...icon, at: [ icon.e, icon.n ] } ) );
		return { lots, bays: layStalls( lots, standing, { built, keep: ( e, n ) => ! wet( e, n ) && ! inYard( own, e, n ) } ) };

	}

	// Open ground that's paved, however few buildings stand on it (`isPaved`), New York's round its shops and works too, and along a boardwalk's land side.
	// (Works and ports last: `tracked` is how many of them. Railway tracks run on over those, as over no square.)
	function paving() {

		const beside = walks.map( ( { line, wide, shift } ) => { const l = Math.hypot( ...shift ) || 1, off = k => line.map( ( [ x, y ] ) => [ x - shift[ 0 ] / l * k, y - shift[ 1 ] / l * k ] ); return [ ...off( wide / 2 - 1 ), ...off( wide / 2 + 42 ).reverse() ]; } );
		const rings = test => polygons( 'land_use', p => isPaved( p, region ) && test( p ) ).map( ( [ , ring ] ) => clipRing( ring, - half, - half, half, half ) ).filter( ring => ring.length > 2 );
		const works = rings( isWorks );
		return { hard: [ ...beside, ...yards.map( icon => yardOf( icon, icon.e, icon.n ) ), ...rings( p => ! isWorks( p ) ), ...works ].map( dm ), works: works.length };

	}

	// The raised railways in the square, and their platforms (elevated.js).
	function aloftRecord() {

		const near = ( a, b, reach ) => Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) < reach, tracks = [], halls = [];
		// (Not along a road's bridge, which carries them itself.)
		const decks = decked.flatMap( index => { const [ line ] = roads[ index ], found = []; for ( let i = 0; i < line.length; i += 2 ) found.push( [ line[ i ] / 10, line[ i + 1 ] / 10 ] ); return found; } );
		const onDeck = p => decks.some( q => near( p, q, 16 ) );
		for ( const { line, level, name } of steel ? above : longEnough( above ) ) {

			let along = 0;
			for ( let i = 1; i < line.length; i ++ ) along += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] );
			const low = [ line[ 0 ], line[ line.length - 1 ] ].map( end => endings.some( p => near( p, end, 1.5 ) ) );
			// (On a bridge whose heights are known, at those.)
			const { pin } = knownRails.find( k => k.stayed && ( ! name || k.test.test( name ) ) && k.reaches( line ) ) ?? {};
			for ( const piece of clipLine( densify( line, 20 ), - half, - half, half, half ) ) {

				if ( piece.length < 2 || piece.filter( onDeck ).length > piece.length * 0.4 && along > 60 ) continue;
				tracks.push( [ dm( piece ), level, ( low[ 0 ] && near( piece[ 0 ], line[ 0 ], 1 ) ? 1 : 0 ) + ( low[ 1 ] && near( piece[ piece.length - 1 ], line[ line.length - 1 ], 1 ) ? 2 : 0 ) ] );
				const known = pin ? piece.map( ( [ x, y ] ) => { const h = pin( x, y ); return h === null ? null : Math.round( h * 10 ); } ) : [];
				if ( known.some( h => h !== null ) ) tracks[ tracks.length - 1 ].push( known );

			}

		}

		const beside = ( [ x, y ] ) => above.some( ( { line } ) => line.some( ( b, i ) => {

			if ( ! i ) return false;
			const a = line[ i - 1 ], ex = b[ 0 ] - a[ 0 ], ey = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * ex + ( y - a[ 1 ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) );
			return Math.hypot( a[ 0 ] + ex * t - x, a[ 1 ] + ey * t - y ) < 12;

		} ) );
		for ( const [ type, rings, p ] of base.layers.infrastructure ?? [] ) {

			if ( type !== 3 || p.class !== 'platform' || p.level < 0 ) continue;
			const ring = Array.isArray( rings[ 0 ]?.[ 0 ] ) ? rings[ 0 ] : rings, mx = ring.reduce( ( sum, q ) => sum + q[ 0 ], 0 ) / ring.length, my = ring.reduce( ( sum, q ) => sum + q[ 1 ], 0 ) / ring.length;
			if ( inFrame( mx, my ) && beside( [ mx, my ] ) ) halls.push( dm( ring ) );

		}

		const carried = knownRails.filter( k => k.stayed && tracks.some( track => track[ 3 ] ) ).map( k => k.across.map( v => Math.round( v * 10 ) ) );
		return tracks.length ? { style: aloft, tracks, halls, ...carried.length && { carried } } : null;

	}

	// The railways' bridges and viaducts (rail-bridges.js): how high each runs, what's in the square of it. One too low
	// for the street under it after all is laid across that street with the rest of the rails.
	function railsOver() {

		const { lie, wet } = groundOf(), near = half + 500, meets = p => endings.some( q => Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ) < 1.5 );
		// (Not one laid in a road's own bridge, as a streetcar's is.)
		const decks = net.filter( w => w.deck && w.raised ).map( w => ( { line: w.line, half: w.width / 2 } ) );
		const inDeck = ( [ x, y ] ) => decks.some( ( { line, half: wide } ) => line.some( ( b, i ) => {

			if ( ! i ) return false;
			const a = line[ i - 1 ], ex = b[ 0 ] - a[ 0 ], ey = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * ex + ( y - a[ 1 ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) );
			return Math.hypot( a[ 0 ] + ex * t - x, a[ 1 ] + ey * t - y ) < wide + 1.5;

		} ) );
		const pieces = overs.filter( ( { line } ) => line.some( ( [ x, y ] ) => Math.abs( x ) < near && Math.abs( y ) < near ) ).filter( ( { line } ) => { const dots = densify( line, 12 ); return dots.filter( inDeck ).length < dots.length * 0.5; } )
			.map( ( { line, level, name: said } ) => ( { line, level, met: [ meets( line[ 0 ] ), meets( line[ line.length - 1 ] ) ], pin: knownRails.find( k => k.test.test( said ) && k.reaches( line ) )?.pin } ) );
		if ( ! pieces.length ) return null;
		const under = net.filter( w => ! w.rail ).map( w => w.raised ? { line: w.raised.line, y: w.raised.y, half: w.width / 2, level: w.level } : { line: w.line, y: null, half: w.width / 2, level: 0 } );
		const made = railHeights( pieces, { ground: ( x, y ) => Math.max( 0, lie( x, y ) ), wet, roads: under } ), tracks = [];
		for ( const id of made.flat ) for ( const piece of clipLine( pieces[ id ].line, - half, - half, half, half ) ) if ( piece.length > 1 ) { rails.push( dm( piece ) ); }
		for ( const { piece, line, y } of made.tracks ) {

			// (Cut to the square with its heights: they go along as a third number.)
			let run = [];
			const done = () => { if ( run.length > 1 ) tracks.push( [ dm( run ), pieces[ piece ].level, 0, run.map( q => Math.round( q[ 2 ] * 10 ) ) ] ); run = []; };
			for ( let i = 0; i < line.length; i ++ ) { const [ x, yy ] = line[ i ]; if ( Math.abs( x ) <= half + 4 && Math.abs( yy ) <= half + 4 ) run.push( [ x, yy, y[ i ] ] ); else done(); }
			done();

		}

		// (What a landmark's own model carries: icon-places.js.)
		const carried = knownRails.filter( k => k.stayed || landmarks.some( icon => icon.id === k.own ) ).map( k => k.across.map( v => Math.round( v * 10 ) ) );
		return tracks.length ? { tracks, halls: [], ...carried.length && { carried } } : null;

	}

	// The elevation tiles over the square, and the height (m) at a latitude and longitude between
	// their points.
	// What grows on each spot of the ground, from space, and how tall (land-cover.js; the same grid as the ground's, below).
	async function landHere() {

		const spacing = 10, n = Math.round( 2 * half / spacing ) + 1;
		return SPACE.landCover( { columns: n, rows: n, latAt: r => unproject( 0, half - r * spacing )[ 0 ], lonAt: c => unproject( c * spacing - half, 0 )[ 1 ] }, { read: site } ).catch( () => null );

	}

	// What's sown there, where a government's map says (crop-map.js; the same grid).
	async function cropsHere() {

		const spacing = 10, n = Math.round( 2 * half / spacing ) + 1;
		return cropMap( { columns: n, rows: n, latAt: r => unproject( 0, half - r * spacing )[ 0 ], lonAt: c => unproject( c * spacing - half, 0 )[ 1 ] }, { read: site } ).catch( () => null );

	}

	async function readElevation() {

		const z = 14;
		const tiles = new Map();
		let bytes = 0;
		await Promise.all( tilesOver( z, radar ? TOWN_MARGIN : 0 ).map( async ( [ , x, y ] ) => {

			try {

				const picture = await steadily( () => decodeElevation( `${ ELEVATION }/${ z }/${ wrapX( x, z ) }/${ y }.png` ), { tries: 2, patience: 12000 } );
				tiles.set( `${ x },${ y }`, picture );
				bytes += picture.bytes ?? 0;

			} catch { /* flat there */ }

		} ) );
		const pixel = ( px, py ) => {

			const tx = Math.floor( px / 256 ), ty = Math.floor( py / 256 );
			const t = tiles.get( `${ tx },${ ty }` );
			if ( ! t ) return null;
			const i = ( ( py - ty * 256 ) * t.width + ( px - tx * 256 ) ) * 4;
			const h = t.data[ i ] * 256 + t.data[ i + 1 ] + t.data[ i + 2 ] / 256 - 32768;
			// (Some tiles carry a row of nonsense, kilometres down: no land is below the Dead Sea's shore.)
			return h < - 450 || h > 8900 ? null : h;

		};

		const sample = withoutStrips( pixel ), flat = flatLand( region );
		// (A country's own lidar in their place, where the tiles are badly out: real-ground.js.)
		const real = realGround( region, site ), lump = lumpsNear( lat, lon );
		await real.add( tilesOver( z ) );

		return {
			bytes,
			// More tiles, for beyond the square.
			add: list => Promise.all( [ real.add( list ), ...list.map( async ( [ , x, y ] ) => { try { tiles.set( `${ x },${ y }`, await decodeElevation( `${ ELEVATION }/${ z }/${ wrapX( x, z ) }/${ y }.png` ) ); } catch { /* flat there */ } } ) ] ),
			at( la, lo ) {

				const fx = tileX( lo, z ) * 256 - 0.5, fy = tileY( la, z ) * 256 - 0.5;
				const x0 = Math.floor( fx ), y0 = Math.floor( fy ), ax = fx - x0, ay = fy - y0;
				const a = sample( x0, y0 ), b = sample( x0 + 1, y0 ), c = sample( x0, y0 + 1 ), d = sample( x0 + 1, y0 + 1 );
				const fallback = a ?? b ?? c ?? d ?? 1;
				const h = peaked( la, lo, ( ( a ?? fallback ) * ( 1 - ax ) + ( b ?? fallback ) * ax ) * ( 1 - ay ) + ( ( c ?? fallback ) * ( 1 - ax ) + ( d ?? fallback ) * ax ) * ay );
				const low = lump ? lump( la, lo, h ) : h;
				return real.at( la, lo, flat ? flat( la, lo, low ) : low );

			},
		};

	}

}

/** Water in among evened ground, no higher than the lowest of its banks: a stream between towers has their roofs' heights otherwise. In place. */
export function sunk( heights, { columns, rows, water, wet, reach = 8 } ) {

	const down = [];
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const i = r * columns + c;
		if ( ! water( i ) ) continue;
		let bank = Infinity;
		// (The nearest ring with any land in it.)
		for ( let by = 1; by <= reach && bank === Infinity; by ++ ) for ( let y = - by; y <= by; y ++ ) for ( let x = - by; x <= by; x += Math.abs( y ) === by ? 1 : 2 * by ) {

			if ( c + x < 0 || r + y < 0 || c + x >= columns || r + y >= rows ) continue;
			const k = i + y * columns + x;
			if ( ! wet( k ) ) bank = Math.min( bank, heights[ k ] );

		}
		if ( bank < heights[ i ] ) down.push( i, bank );

	}

	for ( let k = 0; k < down.length; k += 2 ) heights[ down[ k ] ] = down[ k + 1 ];
	return heights;

}

// The ground's heights without the pits of a city's basements and building sites, and the bumps its roofs leave, that the
// elevation has among level streets: each spot the middle one of those round it, `reach` spots each way (which leaves a
// slope as it was); `low` is how far up them from the lowest, under a half where towers fill most of the ground. At the square's edge it's as it came, as the next square has it. ( wet: spot => whether it's water. )
export function evened( heights, { columns, rows, reach, low = 0.5, passes = 3, wet = () => false } ) {

	const out = heights.slice(), list = new Float32Array( ( reach + 1 ) ** 2 ), mix = reach + 3, step = reach > 20 ? 4 : 2;
	for ( let r = 1; r < rows - 1; r ++ ) for ( let c = 1; c < columns - 1; c ++ ) {

		const i = r * columns + c;
		if ( wet( i ) ) continue;
		// (Every other one's enough, or one in four of a wide reach. As far one way as the other, so that a slope's middle is its middle.)
		const near = Math.min( reach, r, c, rows - 1 - r, columns - 1 - c ), far = near - ( near * 2 ) % step;
		let n = 0;
		for ( let y = - far; y <= far; y += step ) for ( let x = - far; x <= far; x += step ) { const k = i + y * columns + x; if ( ! wet( k ) ) list[ n ++ ] = heights[ k ]; }
		if ( ! n ) continue;
		const sorted = list.subarray( 0, n ).sort(), middle = ( sorted[ Math.floor( ( n - 1 ) * low ) ] + sorted[ Math.ceil( ( n - 1 ) * low ) ] ) / 2;
		out[ i ] += ( middle - out[ i ] ) * Math.min( 1, Math.min( r, c, rows - 1 - r, columns - 1 - c ) / mix );

	}

	// (And the steps between, smoothed: left in, the street shows through the islands and kerbs beside it.)
	for ( let pass = 0; pass < passes; pass ++ ) {

		const from = out.slice();
		for ( let r = 1; r < rows - 1; r ++ ) for ( let c = 1; c < columns - 1; c ++ ) {

			const i = r * columns + c;
			if ( ! wet( i ) && ! wet( i - 1 ) && ! wet( i + 1 ) && ! wet( i - columns ) && ! wet( i + columns ) ) out[ i ] = ( from[ i ] * 2 + from[ i - 1 ] + from[ i + 1 ] + from[ i - columns ] + from[ i + columns ] ) / 6;

		}

	}

	return out;

}

// The elevation tiles' heights, given as ( px, py ) => m or null, without the rows a row of nonsense was
// mixed into, hundreds of metres down (Lower Manhattan's subway was 300 m deep for one): a strip that
// much under the ground both sides of it is no ground.
export function withoutStrips( pixel ) {

	return ( px, py ) => {

		const h = pixel( px, py );
		if ( h === null || h > - 30 ) return h;
		for ( const [ dx, dy ] of [ [ 0, 4 ], [ 4, 0 ] ] ) {

			const a = pixel( px - dx, py - dy ), b = pixel( px + dx, py + dy );
			if ( ( a !== null || b !== null ) && h < Math.min( a ?? Infinity, b ?? Infinity ) - 25 ) return null;

		}

		return h;

	};

}

// A ring's longer and shorter side and the area of the upright box round it at its best turn (a
// coarse stand-in for the smallest box: tried every 7.5°).
function bounds( ring ) {

	let best = null;
	for ( let a = 0; a < 90; a += 7.5 ) {

		const c = Math.cos( a * Math.PI / 180 ), s = Math.sin( a * Math.PI / 180 );
		let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
		for ( const [ x, y ] of ring ) {

			const u = x * c + y * s, v = - x * s + y * c;
			x0 = Math.min( x0, u ); x1 = Math.max( x1, u ); y0 = Math.min( y0, v ); y1 = Math.max( y1, v );

		}

		const w = x1 - x0, h = y1 - y0;
		if ( ! best || w * h < best[ 2 ] ) best = [ Math.max( w, h ), Math.min( w, h ), w * h ];

	}

	return best;

}
