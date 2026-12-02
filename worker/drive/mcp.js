import { HttpError, json, randomToken } from '../http.js';
import { bearerAccount } from './oauth.js';
import { ACCOUNT_BYTES, LOG_KEEP_MS, blankColumn, countView, limitsOf, mayView, planOf } from './build.js';
import { salesOn } from './billing.js';
import { search } from './search.js';
import { VIEW_PIXELS, base64, siteView, tilesKey } from './site-view.js';
import CATALOG from './build-catalog.json' with { type: 'json' };
import { MAX_POINTS, MIN_POINTS, isSimple, polygonArea } from '../../src/polygon.js';
import { BLANK_AT, BLANK_NAME, MAX_SLOPE, blankOf, cleanSlope, describeSlope, slopeParam } from '../../src/blank-site.js';
import { DEFAULT_DEPTH, MAX_LENGTH, MIN_PATH, PIPES, normaliseTrench, pathOf, pathPlacement, pipeOf, saveTrench, trenchFlags, trenchGeometry, trenchVolumes, trenchWidth } from '../../src/trench-design.js';
import { trenchShoring } from '../../src/trench-shoring.js';
import { SHEETING } from '../../src/shoring-sizes.js';
import { SOILS, ratio, slopeOf } from '../../src/excavation-design.js';
import { RAIL_POSTS, TYPES, isShoredPit, manholeLevels, manholePit, nextLabel, normaliseManhole, saveManhole, structureSize } from '../../src/manhole-design.js';
import { manholeShoring } from '../../src/manhole-shoring.js';
import { COLOURS as MARKUP_COLOUR_VALUES, DEFAULT_COLOUR as DEFAULT_MARKUP_COLOUR, MAX_OFFSET as MAX_MARKUP_OFFSET, MAX_TEXT as MAX_MARKUP_TEXT, TYPES as MARKUP_TYPES, formatLength, measure as markupMeasure, pointCount } from '../../src/markup-design.js';
import { SECTION, lineOfSection, looksText, normalizeSection, sectionName } from '../../src/site-section.js';
import { layerById, normaliseLayers } from '../../src/cad-layers.js';
import { COLOURS as POLY_COLOURS, ROLLS, WEIGHTS, pileSheet, rollLabel, savePoly } from '../../src/poly-sheet.js';

// World Drive Build's MCP server (worlddrive.app/mcp, docs/build.md): Claude (or any MCP client)
// connected to someone's World Drive account through OAuth (oauth.js) lays out their construction
// sites: finds a site by address, makes a project there, looks at it from above (view_site: Google's
// satellite imagery with a metre grid and what's placed drawn on, site-view.js), looks up the
// library (build-catalog.json, npm run make-build-catalog: every item with its real size, and the
// sets) and places equipment, sets, rows, flatten areas, laydown areas, stockpiles, trenches,
// manholes and markups (dimensions, arrows and notes), moves and removes them, and shares the project. Projects are
// World Drive Build's own (build_layouts, build.js), so what Claude lays out opens in the editor
// (/build/app/), and the other way round. Build Pro and the owner only.
//
// Streamable HTTP, stateless: each POST is a JSON-RPC message (or a batch) answered with JSON; no
// event stream and no session. Positions are metres east and north of the project's site point (its
// lat and lon), headings degrees clockwise from north (the way an item's front faces).
//
// A project can be a blank site instead (src/blank-site.js: create_project's blank): no place on the
// map, plain ground with a metre grid, flat or on a gentle slope. Its view_site is that grid with
// what's placed drawn on, made here without asking Google for anything, and isn't a map view.
//
// Settings: MCP_HOURLY, the tool calls an account may make an hour (300 if unset). view_site's
// pictures are each one of those and one of the plan's map views a month as well (BUILD_PRO_MONTHLY,
// build.js), as the editor's 3D map is: Google bills both (a blank site's aren't map views).

const PROTOCOLS = [ '2025-06-18', '2025-03-26', '2024-11-05' ];
const PROJECT_ITEMS = 2000;
const PER_CALL = 200;
const LAYOUT_BYTES = 1024 * 1024;
const ID_PATTERN = /^[A-Za-z0-9_-]{16}$/;
const ITEMS = new Map( CATALOG.items.map( item => [ item.id, item ] ) );
const SETS = new Map( CATALOG.sets.map( set => [ set.id, set ] ) );
const MATERIALS = [ 'gravel', 'sand', 'topsoil', 'soil', 'road-base', 'riprap', 'coal', 'potash' ];
// src/flatten.js's fences, as named in what Claude is told.
const FENCE_NAMES = { mesh: 'chain-link', screened: 'green privacy screen', 'screened-black': 'black privacy screen', 'mesh-silt': 'chain-link with silt fence', silt: 'silt fence', safety: 'orange safety fence' };
const FENCES = Object.keys( FENCE_NAMES );
// src/flatten.js's surfaces (gravel is road base).
const SURFACES = [ 'gravel', 'clear-crush', 'pea-gravel', 'drain-rock', 'crusher-dust', 'pit-run', 'recycled-concrete', 'rip-rap', 'millings', 'asphalt', 'concrete', 'none' ];
// src/grade.js's grades, and what each takes.
const GRADES = [ 'level', 'follow', 'plane', 'slope', 'ridge', 'valley', 'terraces', 'points' ];
const TOWARD = [ 'front', 'back', 'left', 'right' ];
const BATTERS = [ 1.5, 2, 3 ];
// How high or low a flatten area's point can be set from the area's height (src/flatten.js's
// POINT_HEIGHT), m.
const POINT_HEIGHT = 50;
// What a flatten area keeps overhead (src/flatten.js's KEEPS).
const KEEPS = [ 'off', 'auto', 'height' ];
// Pieces placed touching end to end in a row; anything else a metre apart.
const TOUCHING = [ 'Barriers & fencing', 'Temporary covers' ];
// The largest the editor makes them (earthworks.js's normalizePile, laydown.js's clampSize): any
// bigger and it would quietly draw a smaller one than Claude said.
const PILE_VOLUME = 20000;
const PILE_SIZE = 200;
const LAYDOWN_SIZE = 1000;
// Markups (src/markup-design.js): their colours, how many points each takes, and the most words.
const MARKUP_KINDS = MARKUP_TYPES;
const MARKUP_COLOURS = Object.keys( MARKUP_COLOUR_VALUES );
const MARKUP_DEFAULT_COLOUR = DEFAULT_MARKUP_COLOUR;
const MARKUP_TEXT = MAX_MARKUP_TEXT;
const MARKUP_OFFSET = MAX_MARKUP_OFFSET;
// What a dimension measures (aligned, or linear: AutoCAD's DIMLINEAR) as add_markup and get_project
// say it, and as it's kept (its axis); and its ends.
const MARKUP_MEASURES = [ 'aligned', 'east-west', 'north-south' ];
const MARKUP_AXES = { 'east-west': 'east', 'north-south': 'north' };
const MARKUP_ENDS = [ 'ticks', 'arrows' ];
// Trenches (src/trench-design.js): what they carry, their pipes, and their sides as Claude names them
// (sloped for the soil, stepped, vertical, in a trench box, or shored with hydraulic shores, slide
// rail or sheet piles: src/trench-shoring.js), and the sheeting behind hydraulic shores' rails.
const CARRIES = [ 'pipe', 'duct' ];
const PIPE_MATERIALS = [ ...Object.keys( PIPES ), 'custom' ];
const TRENCH_SIDES = { sloped: { method: 'slope', slopeBy: 'soil' }, stepped: { method: 'bench' }, vertical: { method: 'slope', slopeBy: 'custom', slope: 0 }, box: { method: 'box' }, hydraulic: { method: 'hydraulic' }, 'slide-rail': { method: 'slide-rail' }, 'sheet-piles': { method: 'sheet-piles' } };
const SHEETINGS = Object.keys( SHEETING );
// What get_project calls a trench's sides, by its method.
const SIDES_SAID = { slope: 'sloped', bench: 'stepped', box: 'trench box', hydraulic: 'hydraulic shores', 'slide-rail': 'slide rail', 'sheet-piles': 'sheet piles' };
// Manholes (src/manhole-design.js): their types, and their pits' sides as Claude names them (sloped
// for the soil, stepped, vertical, or shored with a manhole box, slide rail, sheet piles or a
// hydraulic brace: src/manhole-shoring.js), and how a slide rail pit's posts stand.
const MANHOLE_TYPES = Object.keys( TYPES );
const PIT_SIDES = { sloped: { method: 'slope', slopeBy: 'soil' }, stepped: { method: 'bench' }, vertical: { method: 'slope', slopeBy: 'custom', slope: 0 }, box: { method: 'box' }, 'slide-rail': { method: 'slide-rail' }, 'sheet-piles': { method: 'sheet-piles' }, hydraulic: { method: 'hydraulic' } };
const RAIL_POSTS_SAID = Object.values( RAIL_POSTS );
// What get_project calls a manhole's pit, by its method.
const PIT_SAID = { slope: 'sloped', bench: 'stepped', box: 'manhole box', 'slide-rail': 'slide rail', 'sheet-piles': 'sheet piles', hydraulic: 'hydraulic brace' };

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, Mcp-Protocol-Version, Mcp-Session-Id', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Expose-Headers': 'WWW-Authenticate' };

export function isMcp( url ) {

	return url.pathname === '/mcp';

}

export async function mcp( context ) {

	const { request, url } = context;
	if ( request.method === 'OPTIONS' ) return new Response( null, { status: 204, headers: cors } );
	if ( request.method !== 'POST' ) return new Response( 'Method not allowed: POST JSON-RPC here', { status: 405, headers: { ...cors, Allow: 'POST' } } );
	const account = await bearerAccount( context );
	if ( ! account ) {

		return json( { error: 'Connect with World Drive Build first' }, 401, { ...cors, 'WWW-Authenticate': `Bearer resource_metadata="${ url.origin }/.well-known/oauth-protected-resource"` } );

	}

	let message;
	try {

		message = await request.json();

	} catch {

		return json( rpcError( null, - 32700, 'Parse error' ), 400, cors );

	}

	const batch = Array.isArray( message );
	const answers = [];
	for ( const one of batch ? message : [ message ] ) {

		const answer = await handle( { ...context, account }, one );
		if ( answer ) answers.push( answer );

	}

	if ( ! answers.length ) return new Response( null, { status: 202, headers: cors } );
	return json( batch ? answers : answers[ 0 ], 200, cors );

}

function rpcError( id, code, message ) {

	return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };

}

async function handle( context, message ) {

	if ( ! message || message.jsonrpc !== '2.0' || typeof message.method !== 'string' ) return rpcError( message?.id, - 32600, 'Invalid request' );
	const { id, method, params } = message;
	// Notifications (no id) get no answer.
	if ( id === undefined ) return null;
	const reply = result => ( { jsonrpc: '2.0', id, result } );
	switch ( method ) {

		case 'initialize': return reply( {
			protocolVersion: PROTOCOLS.includes( params?.protocolVersion ) ? params.protocolVersion : PROTOCOLS[ 0 ],
			capabilities: { tools: {} },
			serverInfo: { name: 'world-drive-build', title: 'World Drive Build', version: '1.0.0' },
			instructions: INSTRUCTIONS,
		} );
		case 'ping': return reply( {} );
		case 'tools/list': return reply( { tools: TOOLS.map( ( { run, ...tool } ) => tool ) } );
		case 'tools/call': return reply( await call( context, params ) );
		default: return rpcError( id, - 32601, `No method ${ method }` );

	}

}

const INSTRUCTIONS = `World Drive Build lays out construction sites on a 3D map of anywhere (worlddrive.app/build). Start with find_site for the address, then create_project there (or list_projects / get_project for one already made). Positions are metres east and north of the project's site point; a heading is degrees clockwise from north, the way an item's front faces. Before laying anything out, look at the site with view_site: a satellite picture, north up, with a grid in metres east and north of the site point, so you can see the roads, buildings, trees and open ground and read positions off it; look again afterwards to check what you placed (it's drawn on, numbered by index). Look sizes up with search_library before laying things out so they fit (a site office trailer is about 12 x 5 m, a 20 t excavator about 10 x 3 m, a tri-tri about 22 m long). With no address (or when the person wants no map), create_project with blank: true makes a blank site instead: plain ground with a metre grid, north up, flat or on a gentle slope, with no map at all; view_site then shows its grid and what's placed. Give the person the editor link at the end: they see it in 3D there.`;

// --- tools ------------------------------------------------------------------------------------

const point = { east: { type: 'number', description: 'Metres east of the site point (negative: west)' }, north: { type: 'number', description: 'Metres north of the site point (negative: south)' } };
const heading = { heading: { type: 'number', description: 'Degrees clockwise from north that its front faces (0 north, 90 east)', default: 0 } };
const project = { project_id: { type: 'string', description: 'The project\'s id (create_project, list_projects)' } };
const version = { version: { type: 'number', description: 'The project\'s version the indexes are from: get_project\'s, or the one the last change gave' } };

const TOOLS = [
	{
		name: 'find_site', title: 'Find a site', description: 'Look up an address, town or landmark: its places, each with lat and lon for create_project.',
		inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'e.g. "1200 Main St, Vancouver"' } }, required: [ 'query' ] },
		annotations: { readOnlyHint: true }, run: findSite,
	},
	{
		name: 'create_project', title: 'Make a project', description: 'Make a new, empty project at a site (place, lat and lon from find_site), or with blank: true on a blank site: no map at all, plain ground with a metre grid and north up, flat or falling `slope` % toward `toward` (no place, lat or lon then). Returns its id and the editor link.',
		inputSchema: { type: 'object', properties: { name: { type: 'string' }, place: { type: 'string', description: 'The site\'s name as people know it, e.g. "1200 Main St" (not for a blank site)' }, lat: { type: 'number' }, lon: { type: 'number' }, blank: { type: 'boolean', default: false, description: 'a blank site with no map, instead of a place' }, slope: { type: 'number', minimum: 0, maximum: MAX_SLOPE, default: 0, description: '% the blank site\'s ground falls (0 flat)' }, toward: { type: 'number', minimum: 0, maximum: 359, default: 0, description: 'degrees clockwise from north the blank site\'s ground falls toward (90 east)' } }, required: [ 'name' ] },
		run: createProject,
	},
	{
		name: 'list_projects', title: 'Your projects', description: 'The account\'s projects: id, name, site and when each was saved.',
		inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true }, run: listProjects,
	},
	{
		name: 'get_project', title: 'What\'s in a project', description: 'Everything placed in a project, each with its index (for move_item and remove_items), what it is, where and which way it faces, and its size, and locked: true on those the person locked in the editor (move_item and remove_items leave them be); layer: the drawing layer each is on, by name, with the project\'s layers listed (shown or off, locked or not: move_item and remove_items leave what\'s on a locked layer be too); and the project\'s version, which move_item and remove_items take so they don\'t act on indexes that have changed since.',
		inputSchema: { type: 'object', properties: { ...project }, required: [ 'project_id' ] }, annotations: { readOnlyHint: true }, run: getProject,
	},
	{
		name: 'view_site', title: 'Look at the site', description: `A top-down satellite picture of the project's site (Google's imagery), north up, ${ VIEW_PIXELS } px square: a grid every few metres labelled in metres east (along the top, E+20) and north (down the left, N+20) of the site point (a red cross), and everything placed drawn on as its footprint, numbered with its get_project index (equipment yellow, with a tick to its front; flatten areas cyan; laydown areas their own colour; stockpiles orange; trenches an orange line along their path; manholes grey; markups their colour; section lines red and dashed, A-A). Look before laying out, to see roads, buildings, trees, parking and open ground and to read positions for place_items off the grid, and again after, to check. The imagery can be a few years old. Each look is one of the plan's map views this month. A blank site (no map) is its plain ground with the grid instead, and isn't a map view.`,
		inputSchema: { type: 'object', properties: { ...project, size: { type: 'number', minimum: 20, maximum: 2000, default: 150, description: 'Metres across (and up and down): 150 for a building lot, 400 or more for the streets round it' }, east: { type: 'number', description: 'The middle, metres east of the site point (default 0)' }, north: { type: 'number', description: 'The middle, metres north of the site point (default 0)' } }, required: [ 'project_id' ] },
		annotations: { readOnlyHint: true }, run: viewSite,
	},
	{
		name: 'search_library', title: 'Search the library', description: 'Equipment, vehicles, trailers, barriers, materials and people to place, each with its id and real size in metres (length along its front, width, height). With no query: the categories.',
		inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'Words to match, e.g. "excavator", "office trailer", "jersey barrier"' }, category: { type: 'string' }, limit: { type: 'number', default: 25 } } },
		annotations: { readOnlyHint: true }, run: searchLibrary,
	},
	{
		name: 'list_sets', title: 'Sets', description: 'Ready-made groups laid out as on site (a site office compound, a concrete pour, gravel trucks...), for place_set.',
		inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true }, run: listSets,
	},
	{
		name: 'place_items', title: 'Place items', description: `Place library items (ids from search_library), each at its middle (unless search_library says it's placed by something else, as a tower crane is by its mast). Up to ${ PER_CALL } at a time.`,
		inputSchema: { type: 'object', properties: { ...project, items: { type: 'array', items: { type: 'object', properties: { item: { type: 'string', description: 'Library id' }, ...point, ...heading }, required: [ 'item', 'east', 'north' ] } } }, required: [ 'project_id', 'items' ] },
		run: placeItems,
	},
	{
		name: 'place_set', title: 'Place a set', description: 'Place a set (list_sets) with its middle at a point, turned to a heading.',
		inputSchema: { type: 'object', properties: { ...project, set_id: { type: 'string' }, ...point, ...heading }, required: [ 'project_id', 'set_id', 'east', 'north' ] },
		run: placeSet,
	},
	{
		name: 'place_row', title: 'Place a row', description: 'Place a library item over and over along a line through points (a fence line, barriers, cones down a lane), each facing along it. Barriers and fencing touch end to end; anything else is a metre apart, unless spacing (m, middle to middle) is given.',
		inputSchema: { type: 'object', properties: { ...project, item: { type: 'string' }, points: { type: 'array', description: '[[east, north], ...], at least two', items: { type: 'array', items: { type: 'number' } } }, spacing: { type: 'number' } }, required: [ 'project_id', 'item', 'points' ] },
		run: placeRow,
	},
	{
		name: 'add_flatten_area', title: 'Flatten an area', description: 'Clear a rectangle (east, north, width, length) or any other shape (points: its corners in order, 3 to 50, no edges crossing) of the 3D map (what\'s there is pressed flat), grade it and surface it: gravel (road base), clear-crush, pea-gravel, drain-rock, crusher-dust, pit-run, recycled-concrete, rip-rap, millings, asphalt, concrete, or none. Graded (anything but level), its edges meet the ground on batters: an embankment where it\'s built up, a cut slope where it\'s dug in; over 300 m wide or long it is only pressed down onto its shape, with no batters. Under a bridge, viaduct, overpass or canopy, keep_overhead keeps what passes over it: auto keeps what has open space under it (a deck, a canopy, and the pillars under it) and clears the rest, hiding the walls Google\'s 3D map hangs from a deck\'s edge; height keeps everything higher than keep_above m over the area\'s floor. Your own slopes: give points an up each (m above or below the area\'s own height, the ground\'s height it snaps to plus any raise) and grade points: the ground is the triangles between the points, each a plane through the heights at its corners; a point without one takes the plane through those that have one.',
		inputSchema: { type: 'object', properties: { ...project, ...point, width: { type: 'number', description: 'm, across its heading (a rectangle)' }, length: { type: 'number', description: 'm, along its heading (a rectangle)' }, points: { type: 'array', minItems: MIN_POINTS, maxItems: MAX_POINTS, description: 'instead of east, north, width and length: the area\'s corners in order round it (any shape, edges not crossing), metres east and north of the site point, each with an optional up (m from the area\'s height) for grade points', items: { type: 'object', properties: { east: { type: 'number' }, north: { type: 'number' }, up: { type: 'number', minimum: - POINT_HEIGHT, maximum: POINT_HEIGHT } }, required: [ 'east', 'north' ] } }, ...heading, surface: { type: 'string', enum: SURFACES, default: 'gravel' }, fence: { type: 'string', enum: [ 'none', ...FENCES ], default: 'none', description: 'round its edge: mesh (chain-link temp fence panels, see-through), screened (green privacy screen), screened-black, mesh-silt (panels with silt fence at their foot), silt (silt fence alone), safety (orange plastic fence on T-posts, see-through)' }, entrances: { type: 'integer', minimum: 0, maximum: 8, description: '24 ft entrances (open double gates in panel fence, gaps in silt or safety fence), one to a side in turn: the front (the side it faces), back, right, left' }, grade: { type: 'string', enum: GRADES, default: 'follow', description: 'level (dead flat: at the ground\'s usual height under it when surfaced, down to the lowest ground under it with surface none), follow (a smoothed copy of the bare ground: follows the grade as it changes across the area, with what stands on it, bumps and debris taken away, smoothed over `smoothing` m; max_grade caps it), plane (one best-fit slope through the ground, as follow was before; max_grade caps it), slope (one plane falling `fall` % toward a side), ridge (a crown down the middle falling `fall` % to both sides), valley (a swale down the middle), terraces (`steps` level benches down the ground\'s slope), points (your own slopes: the heights given at its points, the default when any point has an up)' }, fall: { type: 'number', minimum: 0.5, maximum: 20, default: 2, description: '%, for slope, ridge and valley' }, toward: { type: 'string', enum: TOWARD, default: 'front', description: 'the side a slope falls toward (front is the way it faces)' }, ridge_along: { type: 'string', enum: [ 'length', 'width' ], default: 'length', description: 'which way a ridge or valley runs' }, steps: { type: 'integer', minimum: 2, maximum: 8, default: 3, description: 'benches, for terraces' }, smoothing: { type: 'number', minimum: 2, maximum: 50, default: 10, description: 'm a follow area\'s ground is smoothed over: small hugs the ground, large is gentle' }, max_grade: { type: 'number', minimum: 0, maximum: 50, default: 0, description: '% steepest a follow or plane area may be anywhere, 0 for as steep as the ground' }, batter: { type: 'number', enum: BATTERS, default: 2, description: 'edge batters, horizontal to 1 vertical' }, keep_overhead: { type: 'string', enum: KEEPS, default: 'off', description: 'what passing over the area is kept: off (everything above the floor is flattened), auto (what has open space under it at least 2.5 m up: a bridge deck, a viaduct, a canopy, and its pillars), height (everything higher than keep_above)' }, keep_above: { type: 'number', minimum: 0.5, maximum: 200, default: 5, description: 'm above the area\'s floor, for keep_overhead height' }, raise: { type: 'number', minimum: - 30, maximum: 30, default: 0, description: 'm to raise (positive) or lower (negative) the whole finished area, every shape and its batters, from the ground\'s height it otherwise takes; it keeps this wherever it\'s moved' }, finished_height: { type: 'number', minimum: - 500, maximum: 9000, description: 'an exact finished height instead of raise: m above the project site\'s origin, as the editor\'s "up" (it stays there wherever it\'s moved)' } }, required: [ 'project_id' ] },
		run: addFlatten,
	},
	{
		name: 'add_laydown_area', title: 'Mark a laydown area', description: 'Mark out a rectangle where materials and equipment go, with a label.',
		inputSchema: { type: 'object', properties: { ...project, ...point, width: { type: 'number', minimum: 1, maximum: LAYDOWN_SIZE }, length: { type: 'number', minimum: 1, maximum: LAYDOWN_SIZE }, ...heading, label: { type: 'string' }, colour: { type: 'string', description: '#rrggbb', default: '#ffd60a' }, note: { type: 'string' } }, required: [ 'project_id', 'east', 'north', 'width', 'length' ] },
		run: addLaydown,
	},
	{
		name: 'add_stockpile', title: 'Add a stockpile', description: 'A pile of material: a cone of a volume, or a ridge filling width x length. With poly: true it\'s covered in 6 mil polyethylene, draped over it with a skirt on the ground round its toe, its seams lapped 12 in and held down with sandbags or tires along the edges and seams; the reply gives roughly how much poly that takes on flat ground.',
		inputSchema: { type: 'object', properties: { ...project, ...point, material: { type: 'string', enum: MATERIALS, default: 'gravel' }, shape: { type: 'string', enum: [ 'cone', 'ridge' ], default: 'cone' }, volume: { type: 'number', minimum: 0.5, maximum: PILE_VOLUME, description: 'm³, for a cone', default: 50 }, width: { type: 'number', minimum: 1, maximum: PILE_SIZE, description: 'm, for a ridge' }, length: { type: 'number', minimum: 1, maximum: PILE_SIZE, description: 'm, for a ridge' }, ...heading, poly: { type: 'boolean', default: false, description: 'covered in 6 mil poly' }, poly_colour: { type: 'string', enum: Object.keys( POLY_COLOURS ), default: 'white' }, poly_weights: { type: 'string', enum: Object.keys( WEIGHTS ), default: 'sandbags', description: 'what holds the poly down' }, poly_roll: { type: 'string', enum: Object.keys( ROLLS ), default: '20x100', description: 'the rolls ordered, width x length in feet' } }, required: [ 'project_id', 'east', 'north' ] },
		run: addStockpile,
	},
	{
		name: 'add_trench', title: 'Dig a trench', description: `A pipe or duct-bank trench dug along a path (points, 2 to 50, no longer than ${ MAX_LENGTH } m on plan), its floor on grade between the inverts (the pipe's bottom) at its ends. What goes in it: a pipe (pvc: SDR 35 sewer, 4 to 24 in; hdpe: dual-wall corrugated, 12 to 36 in; rcp: reinforced concrete, 12 to 36 in; custom: od in mm) or a duct bank (duct_width x duct_height m). Its levels: depth_start and depth_end (m from the ground down to the invert at each end, ${ DEFAULT_DEPTH } m unless given), or fixed invert_start and invert_end (m above the site point, as the editor's up), or invert_start and a grade (%, falling from the first point to the last). It's as wide at the floor as the pipe or duct bank plus clearance each side (and a trench box's panels), unless width is given; the pipe lies on bedding. Its sides: sloped for the soil (A hard and solid, B, C soft or filled, wet), stepped (benched), vertical, or shored: box (steel trench boxes, set back at bends, stacked for the depth, the spreaders raised to clear a big pipe up to 2 m), hydraulic (aluminium hydraulic shores at the spacing for soil A or B, to 15 ft (4.57 m) wide and 20 ft (6.1 m) deep, as OSHA's tables have them; not tabulated in soil C; sheeting none, plywood or finform behind the rails), slide-rail (posts and panels in bays of up to 4 m, corner posts at bends, to about 7.5 m deep) or sheet-piles (sheets with walers and struts at levels clear of the pipe: a professional engineer designs them). The width grows by each system's wall. The editor shows its cover, quantities, profile and the WorkSafeBC checks. A planning aid: levels are checked against the ground, not designed.`,
		inputSchema: { type: 'object', properties: { ...project, points: { type: 'array', minItems: MIN_PATH, maxItems: MAX_POINTS, description: 'the path, first point to last, metres east and north of the site point', items: { type: 'object', properties: { east: { type: 'number' }, north: { type: 'number' } }, required: [ 'east', 'north' ] } }, carries: { type: 'string', enum: CARRIES, default: 'pipe' }, material: { type: 'string', enum: PIPE_MATERIALS, default: 'pvc' }, size: { type: 'number', description: 'nominal inches, the nearest standard size for the material is taken', default: 8 }, od: { type: 'number', minimum: 50, maximum: 3000, description: 'mm, the outside diameter of a custom pipe' }, duct_width: { type: 'number', minimum: 0.1, maximum: 3, default: 0.5, description: 'm' }, duct_height: { type: 'number', minimum: 0.1, maximum: 3, default: 0.4, description: 'm' }, depth_start: { type: 'number', minimum: 0.3, maximum: 20, default: DEFAULT_DEPTH, description: 'm from the ground to the invert at the first point' }, depth_end: { type: 'number', minimum: 0.3, maximum: 20, default: DEFAULT_DEPTH, description: 'm from the ground to the invert at the last point' }, invert_start: { type: 'number', description: 'm above the site point, instead of the depths' }, invert_end: { type: 'number', description: 'm above the site point, with invert_start' }, grade: { type: 'number', minimum: - 20, maximum: 20, description: '%, falling to the last point, with invert_start instead of invert_end' }, bedding: { type: 'number', minimum: 0, maximum: 0.6, default: 0.15, description: 'm under the pipe' }, clearance: { type: 'number', minimum: 0, maximum: 1.5, default: 0.3, description: 'm each side of the pipe' }, width: { type: 'number', minimum: 0.3, maximum: 20, description: 'm at the floor, instead of the pipe plus clearance' }, sides: { type: 'string', enum: Object.keys( TRENCH_SIDES ), default: 'sloped' }, sheeting: { type: 'string', enum: SHEETINGS, default: 'none', description: 'behind hydraulic shores\' rails: plywood (28.6 mm) or finform (19 mm); only with sides hydraulic' }, soil: { type: 'string', enum: Object.keys( SOILS ), default: 'C' }, min_cover: { type: 'number', minimum: 0, maximum: 5, default: 0.9, description: 'm over the pipe, less is flagged' }, from_manhole: { type: 'number', description: 'get_project index of the manhole (add_manhole) the first point joins: that end goes to its middle and takes its invert; needs version' }, to_manhole: { type: 'number', description: 'likewise, the manhole the last point joins' }, drop_start: { type: 'number', minimum: 0, maximum: 5, default: 0, description: 'm the pipe comes in above from_manhole\'s invert' }, drop_end: { type: 'number', minimum: 0, maximum: 5, default: 0, description: 'm the pipe comes in above to_manhole\'s invert' }, ...version }, required: [ 'project_id', 'points' ] },
		run: addTrench,
	},
	{
		name: 'add_manhole', title: 'Set a manhole', description: `A manhole, catch basin, utility vault or handhole (the library's precast structures: manhole 1200 mm round, ${ TYPES.manhole.depth } m to its invert unless depth is given; catch-basin 0.61 × 0.91 m inside with a ${ TYPES[ 'catch-basin' ].sump } m sump, ${ TYPES[ 'catch-basin' ].depth } m; vault 2.44 × 3.66 m inside, ${ TYPES.vault.depth } m; handhole 0.61 × 0.91 m, ${ TYPES.handhole.depth } m), set in its own pit dug round it (clearance m each side to the pit's floor, its sides sloped for the soil, stepped or vertical, or shored: box (a four-sided steel manhole box, 6 to 16 ft inside in 2 ft steps, stacked for the rim and invert, a pipe cut-out where each trench comes in), slide-rail (four-sided, rail_posts corner where each side is 4 m or less, else linear posts with end panels and roller struts; an opening for each trench), sheet-piles (round the pit on a waler frame, corner braces 6 m and over across: a professional engineer designs them) or hydraulic (a hydraulic manhole brace for pits to 12 ft (3.66 m) a side and 20 ft (6.1 m) deep, sheeting plywood unless none or finform); the pit grows by the shoring's wall). Its rim follows the ground unless rim (m above the site point) is given; its invert is depth below the rim. add_trench's from_manhole and to_manhole join trenches to it: they take their inverts from it. Labelled MH1, CB1, VLT1, HH1... in turn unless label is given.`,
		inputSchema: { type: 'object', properties: { ...project, ...point, ...heading, type: { type: 'string', enum: MANHOLE_TYPES, default: 'manhole' }, label: { type: 'string', maxLength: 12 }, depth: { type: 'number', minimum: 0.3, maximum: 12, description: 'm from the rim to the invert' }, rim: { type: 'number', description: 'm above the site point; omitted, it follows the ground' }, sump: { type: 'number', minimum: 0, maximum: 2, description: 'm below the invert' }, clearance: { type: 'number', minimum: 0, maximum: 3, default: 0.6, description: 'm round it to its pit\'s floor' }, sides: { type: 'string', enum: Object.keys( PIT_SIDES ), default: 'sloped' }, rail_posts: { type: 'string', enum: RAIL_POSTS_SAID, default: 'auto', description: 'a slide rail pit\'s posts: auto (corner posts where they fit), corner or linear; only with sides slide-rail' }, sheeting: { type: 'string', enum: SHEETINGS, default: 'plywood', description: 'behind a hydraulic brace\'s walers; only with sides hydraulic' }, soil: { type: 'string', enum: Object.keys( SOILS ), default: 'C' } }, required: [ 'project_id', 'east', 'north' ] },
		run: addManhole,
	},
	{
		name: 'add_markup', title: 'Add a markup', description: 'Mark up the site as on a drawing: a dimension (a measured line between two points, labelled with its length on plan in metres: aligned along the two points, or linear, measuring only east-west or north-south as AutoCAD\'s DIMLINEAR, with measures; or with height: true the difference in height between them; ticks or closed arrows at its ends), an arrow (a leader: from the point called out, where the arrowhead is, to where its words sit) or a note (a callout pinned to a spot: red for a hazard, amber for caution, blue for information). Points are metres east and north of the site point, and up (m above the site point, as the editor\'s "up") if given for every point; without up the markup sits on the ground. Returns the markup as stored (get_project lists it; remove_items takes it away).',
		inputSchema: { type: 'object', properties: { ...project, kind: { type: 'string', enum: MARKUP_KINDS }, points: { type: 'array', minItems: 1, maxItems: 2, items: { type: 'object', properties: { east: { type: 'number' }, north: { type: 'number' }, up: { type: 'number', description: 'm above the site point (optional; all or none)' } }, required: [ 'east', 'north' ] }, description: 'dimension: [ A, B ]; arrow: [ the point called out, where the words go ]; note: [ the spot ]' }, text: { type: 'string', maxLength: MARKUP_TEXT, description: 'the arrow\'s or note\'s words (a note needs some)' }, colour: { type: 'string', enum: MARKUP_COLOURS, description: 'red (hazard), amber (caution), blue (info), green, white. Default: white for a dimension, red for an arrow, blue for a note' }, height: { type: 'boolean', default: false, description: 'a dimension measuring the difference in height between its points (both need up)' }, offset: { type: 'number', minimum: - MARKUP_OFFSET, maximum: MARKUP_OFFSET, default: 0, description: 'm a dimension\'s line is drawn to the left of A -> B (negative: to the right), with extension lines back to the points; for a linear one, m north (east-west) or east (north-south) of the points\' middle' }, measures: { type: 'string', enum: MARKUP_MEASURES, default: 'aligned', description: 'a dimension: aligned (the distance between its points on plan), or linear: east-west or north-south only' }, ends: { type: 'string', enum: MARKUP_ENDS, default: 'ticks', description: 'a dimension\'s ends: architectural ticks or closed arrows' } }, required: [ 'project_id', 'kind', 'points' ] },
		run: addMarkup,
	},
	{
		name: 'move_item', title: 'Move an item', description: 'Move or turn something already placed (its index from get_project). Not one that\'s locked: the person unlocks it in the editor first.',
		inputSchema: { type: 'object', properties: { ...project, ...version, index: { type: 'number' }, east: { type: 'number' }, north: { type: 'number' }, heading: { type: 'number' } }, required: [ 'project_id', 'version', 'index' ] },
		run: moveItem,
	},
	{
		name: 'remove_items', title: 'Remove items', description: 'Remove things already placed, by their indexes from get_project. Not those that are locked: the person unlocks them in the editor first.',
		inputSchema: { type: 'object', properties: { ...project, ...version, indexes: { type: 'array', items: { type: 'number' } } }, required: [ 'project_id', 'version', 'indexes' ] },
		annotations: { destructiveHint: true }, run: removeItems,
	},
	{
		name: 'share_project', title: 'Share a project', description: 'A link anyone can open to see the project (read only).',
		inputSchema: { type: 'object', properties: { ...project }, required: [ 'project_id' ] }, run: shareProject,
	},
];

class ToolError extends Error {}

async function call( context, params ) {

	const tool = TOOLS.find( t => t.name === params?.name );
	if ( ! tool ) return text( `No tool ${ params?.name }`, true );
	const { env, account, now } = context;
	// With buying hidden (BUILD_SALES not 'on', billing.js) it says so plainly, with nowhere to buy.
	if ( ( await planOf( env, account ) ).tier === 'free' ) return text( salesOn( env )
		? 'World Drive Build\'s Claude connector comes with Build Pro. Upgrade at https://worlddrive.app/build/ and try again.'
		: 'World Drive Build\'s Claude connector is part of Build Pro, which this account isn\'t on. Build Pro isn\'t available to buy right now.', true );
	const hourly = Number.isFinite( Number( env.MCP_HOURLY ) ) && env.MCP_HOURLY !== undefined && env.MCP_HOURLY !== '' ? Number( env.MCP_HOURLY ) : 300;
	const used = ( await env.DB.prepare( 'SELECT COUNT(*) AS n FROM mcp_calls WHERE account_id = ? AND at > ?' ).bind( account.id, now - 3600 * 1000 ).first() )?.n ?? 0;
	if ( used >= hourly ) return text( `That's ${ hourly } changes this hour, the most an account makes. Try again later.`, true );
	// Calls older than the Privacy Policy keeps them (LOG_KEEP_MS) go as new ones come, a few at a time.
	await env.DB.batch( [
		env.DB.prepare( 'INSERT INTO mcp_calls ( account_id, at ) VALUES ( ?, ? )' ).bind( account.id, now ),
		env.DB.prepare( 'DELETE FROM mcp_calls WHERE rowid IN ( SELECT rowid FROM mcp_calls WHERE at < ? LIMIT 100 )' ).bind( now - LOG_KEEP_MS ),
	] );
	try {

		return await tool.run( context, params.arguments ?? {} );

	} catch ( err ) {

		if ( err instanceof ToolError || err instanceof HttpError ) return text( err.message, true );
		console.error( 'MCP tool error', tool.name, err?.name, err?.message );
		return text( 'Something went wrong. Try again.', true );

	}

}

function text( value, isError = false ) {

	return { content: [ { type: 'text', text: typeof value === 'string' ? value : JSON.stringify( value, null, 1 ) } ], ...( isError ? { isError: true } : {} ) };

}

const round = v => Math.round( v * 100 ) / 100;

function number( value, name, { min = - 1e6, max = 1e6, fallback } = {} ) {

	const n = value === undefined || value === null ? fallback : Number( value );
	if ( ! Number.isFinite( n ) || n < min || n > max ) throw new ToolError( `${ name } must be a number from ${ min } to ${ max }` );
	return n;

}

const where = args => ( { east: round( number( args.east, 'east', { min: - 20000, max: 20000 } ) ), north: round( number( args.north, 'north', { min: - 20000, max: 20000 } ) ) } );
const turned = value => round( ( ( number( value, 'heading', { fallback: 0, min: - 3600, max: 3600 } ) % 360 ) + 360 ) % 360 );

// row: { id, site, lat, lon, blank } (blank: a blank site's { slope, toward }, or null).
function editorLink( origin, row ) {

	const url = new URL( '/build/app/', origin );
	siteInLink( url, row );
	url.searchParams.set( 'project', row.id );
	return url.href;

}

// Where the editor opens: ?blank for a blank site (src/blank-site.js), else ?at and ?place.
function siteInLink( url, row ) {

	if ( row.blank ) {

		url.searchParams.set( 'blank', slopeParam( row.blank ) );
		return;

	}

	if ( row.lat !== null && row.lat !== undefined ) url.searchParams.set( 'at', `${ Number( row.lat ).toFixed( 6 ) },${ Number( row.lon ).toFixed( 6 ) }` );
	url.searchParams.set( 'place', row.site );

}

// A blank site as Claude is told it: { slope (%), toward (degrees from north it falls to), ground }.
function blankOut( blank ) {

	return { slope: blank.slope, toward: blank.toward, ground: describeSlope( blank ) };

}

// --- projects --------------------------------------------------------------------------------

async function ownProject( env, account, id ) {

	if ( typeof id !== 'string' || ! ID_PATTERN.test( id ) ) throw new ToolError( 'No such project: list_projects has their ids' );
	const row = await env.DB.prepare( 'SELECT id, site, name, data, lat, lon, updated_at, share_token FROM build_layouts WHERE id = ? AND account_id = ?' ).bind( id, account.id ).first();
	if ( ! row ) throw new ToolError( 'No such project: list_projects has their ids' );
	const layout = JSON.parse( row.data );
	return { ...row, layout, blank: blankOf( layout ) };

}

// Saves a project's layout after a change (the editor, if open on it, says it changed and offers
// it), within what the account may store in all as the editor's saves are (build.js's
// updateLayout), so they don't then fail for the account being full. Returns its new version.
async function save( env, account, row, layout, now ) {

	if ( layout.items.length > PROJECT_ITEMS ) throw new ToolError( `A project holds at most ${ PROJECT_ITEMS } things` );
	const data = JSON.stringify( layout );
	if ( data.length > LAYOUT_BYTES ) throw new ToolError( 'That makes the project too big to save' );
	const { bytes } = await env.DB.prepare( 'SELECT COALESCE( SUM( LENGTH( data ) ), 0 ) AS bytes FROM build_layouts WHERE account_id = ?' ).bind( account.id ).first();
	if ( bytes - row.data.length + data.length > ACCOUNT_BYTES ) throw new ToolError( 'The account is full: that would store more than it may. Delete some projects in the editor first.' );
	const updatedAt = Math.max( now, row.updated_at + 1 );
	const updated = await env.DB.prepare( 'UPDATE build_layouts SET data = ?, updated_at = ? WHERE id = ? AND updated_at = ?' )
		.bind( data, updatedAt, row.id, row.updated_at ).run();
	if ( ! updated.meta.changes ) throw new ToolError( 'The project was changed somewhere else just then. Try again.' );
	return updatedAt;

}

// A change to a project: fn( layout ) changes it and says what it did. Given `version` (what
// indexes were read from), it's refused if the project has been saved since: the editor saves its
// items in the order they finished loading, and anyone's add or remove shifts the rest, so an old
// index may well be something else now. The new version comes back, unless the change renumbers
// what's left (removing), when the old indexes are no good anyway.
async function change( context, id, fn, { version, renumbers = false } = {} ) {

	const { env, account, now, url } = context;
	const row = await ownProject( env, account, id );
	if ( version !== undefined ) sameVersion( row, version );
	const said = fn( row.layout );
	const updatedAt = await save( env, account, row, row.layout, now );
	const versionText = renumbers ? '' : ` (version ${ updatedAt }: indexes from before still hold)`;
	return text( `${ said }\nThe project has ${ row.layout.items.length } things now${ versionText }. Open it: ${ editorLink( url.origin, row ) }` );

}

function sameVersion( row, value ) {

	if ( value === undefined || value === null ) throw new ToolError( 'version: the one get_project gave with the indexes' );
	if ( Number( value ) !== row.updated_at ) throw new ToolError( 'The project has changed since those indexes were read (in the editor, or by another change), so they may be other things now. get_project again for its indexes and version.' );

}

async function findSite( context, args ) {

	const q = String( args.query ?? '' ).trim();
	if ( ! q ) throw new ToolError( 'query: an address, town or landmark' );
	const url = new URL( `/api/search?q=${ encodeURIComponent( q ) }`, context.url.origin );
	const res = await search( { ...context, url } );
	const { results, streetOnly } = await res.json();
	if ( ! results?.length ) return text( 'Nothing found. Try a street address with its town, or a landmark.' );
	// exact: a building or numbered address (search.js's house), not just its street; those come first.
	const places = results.map( r => ( { place: r.name, lat: r.lat, lon: r.lon, exact: r.house === true } ) );
	return text( streetOnly ? { note: 'Street only: the exact address wasn\'t found. Tell the person to move the site into place in the editor.', places } : places );

}

async function createProject( context, args ) {

	const { env, account, now, url } = context;
	const name = String( args.name ?? '' ).trim().slice( 0, 100 );
	// A blank site has no place: its name, the fixed point it's reckoned from, and its slope.
	const blank = args.blank === true ? cleanSlope( { slope: number( args.slope, 'slope', { min: 0, max: MAX_SLOPE, fallback: 0 } ), toward: number( args.toward, 'toward', { min: - 3600, max: 3600, fallback: 0 } ) } ) : null;
	const place = blank ? BLANK_NAME : String( args.place ?? '' ).trim().slice( 0, 100 );
	if ( ! name || ! place ) throw new ToolError( 'name and place, please (or blank: true for a blank site, with no place)' );
	const lat = blank ? BLANK_AT.lat : number( args.lat, 'lat', { min: - 85, max: 85 } );
	const lon = blank ? BLANK_AT.lon : number( args.lon, 'lon', { min: - 180, max: 180 } );
	const plan = await planOf( env, account );
	// The same limits as a project made in the editor (build.js's createLayout): a blank site is a
	// project like any other.
	const most = plan.tier === 'free' ? 1 : limitsOf( env ).layouts;
	const layout = { version: 2, site: place, lat, lon, ...blank ? { blank } : {}, items: [], extras: {} };
	const { count, bytes } = await env.DB.prepare( 'SELECT COUNT(*) AS count, COALESCE( SUM( LENGTH( data ) ), 0 ) AS bytes FROM build_layouts WHERE account_id = ?' ).bind( account.id ).first();
	if ( count >= most ) throw new ToolError( 'The account has as many projects as it can. Delete some in the editor first.' );
	if ( bytes + JSON.stringify( layout ).length > ACCOUNT_BYTES ) throw new ToolError( 'The account is full. Delete some projects in the editor first.' );
	const id = randomToken( 12 );
	await env.DB.prepare( 'INSERT INTO build_layouts ( id, account_id, site, name, data, created_at, updated_at, lat, lon ) VALUES ( ?, ?, ?, ?, ?, ?, ?, ?, ? )' )
		.bind( id, account.id, place, name, JSON.stringify( layout ), now, now, lat, lon ).run();
	const made = { project_id: id, name, site: place, editor: editorLink( url.origin, { id, site: place, lat, lon, blank } ) };
	return text( blank ? { ...made, blank: blankOut( blank ) } : made );

}

async function listProjects( { env, account, url } ) {

	const { results } = await env.DB.prepare( 'SELECT id, site, name, lat, lon, updated_at, json_extract( data, \'$.blank\' ) AS blank FROM build_layouts WHERE account_id = ? ORDER BY updated_at DESC' ).bind( account.id ).all();
	if ( ! results.length ) return text( 'No projects yet: find_site, then create_project.' );
	return text( results.map( r => {

		const blank = blankColumn( r.blank );
		const out = { project_id: r.id, name: r.name, site: r.site, saved: new Date( r.updated_at ).toISOString(), editor: editorLink( url.origin, { ...r, blank } ) };
		return blank ? { ...out, blank: blankOut( blank ) } : out;

	} ) );

}

// What a placed thing is, for get_project.
function describe( item, index, layers = null ) {

	const known = ITEMS.get( item.library );
	const out = { index, item: item.library ?? item.kind ?? null, name: item.name ?? known?.name ?? item.kind, east: item.east, north: item.north, heading: item.heading ?? 0 };
	if ( item.kind && item.params ) out.params = item.params;
	// A flatten area shaped by its points: where they are on the site, as add_flatten_area takes them.
	if ( item.kind === 'flatten-zone' && Array.isArray( item.params?.points ) && Number.isFinite( item.east ) && Number.isFinite( item.north ) ) out.points = pointsOut( item );
	// A manhole: its type and label, and the id trenches joined to it name.
	if ( item.kind === 'manhole' ) {

		const params = normaliseManhole( item.params ?? {} );
		Object.assign( out, { type: params.type, label: params.label, ...( item.id ? { id: item.id } : {} ) } );
		// Its pit's sides as add_manhole names them (vertical: sloped at 0), a slide rail pit's posts
		// where they're set, and a brace's sheeting.
		out.pit = params.method === 'slope' && params.slopeBy === 'custom' && params.slope === 0 ? 'vertical' : PIT_SAID[ params.method ];
		if ( params.method === 'slide-rail' && params.railPosts !== 'auto' ) out.rail_posts = params.railPosts;
		if ( params.method === 'hydraulic' ) out.sheeting = params.sheeting;

	}

	// A trench: its path on the site, as add_trench takes it, how long and what's in it.
	if ( item.kind === 'trench' && Array.isArray( item.params?.points ) && Number.isFinite( item.east ) && Number.isFinite( item.north ) ) {

		out.points = pointsOut( item );
		const params = normaliseTrench( item.params );
		// Its sides as add_trench names them (vertical: sloped at 0), and the sheeting behind hydraulic
		// shores where it has some.
		if ( params ) Object.assign( out, { length: round( pathOf( params.points ).length ), carries: pipeOf( params ).label, sides: params.method === 'slope' && params.slopeBy === 'custom' && params.slope === 0 ? 'vertical' : SIDES_SAID[ params.method ], ...( params.method === 'hydraulic' && params.sheeting !== 'none' ? { sheeting: params.sheeting } : {} ) } );

	}
	// A dimension's length (or height) as its label in the editor says it.
	const [ a, b ] = item.kind === 'markup' && item.params?.type === 'dimension' && Array.isArray( item.params.points ) ? item.params.points : [];
	if ( a && b ) {

		out.measures = formatLength( markupMeasure( { ...item.params, points: [ a, b ].map( p => [ p[ 0 ], p[ 1 ], p[ 2 ] ?? 0 ] ) } ) );
		// A linear one says which way (an aligned one, as dimensions always were, says nothing more).
		const linear = ! item.params.vertical && Object.keys( MARKUP_AXES ).find( k => MARKUP_AXES[ k ] === item.params.axis );
		if ( linear ) out.linear = linear;
		if ( item.params.ends === 'arrows' ) out.ends = 'arrows';

	}
	// A section line (A-A): where it runs and which way it looks, as the editor's P panel says it.
	if ( item.kind === SECTION ) {

		const line = lineOfSection( item );
		const p = q => `(${ round( q[ 0 ] ) }, ${ round( q[ 1 ] ) })`;
		const name = sectionName( normalizeSection( item.params ) );
		Object.assign( out, { name, section: `${ name } from ${ p( line.a ) } to ${ p( line.b ) }, looking ${ looksText( line ) }`, length: round( line.length ), points: [ line.a, line.b ].map( q => ( { east: round( q[ 0 ] ), north: round( q[ 1 ] ) } ) ) } );

	}

	if ( known?.dimensions ) out.size = known.dimensions;
	const by = placedBy( item.kind, item.params );
	if ( by ) out.placed = by;
	// Locked in the editor, so it isn't changed by accident (move_item and remove_items refuse it).
	if ( item.locked === true ) out.locked = true;
	// The drawing layer it's on (the editor's Show panel), by name.
	const layer = layers && layerById( layers, item.layer );
	if ( layer ) out.layer = layer.name;
	return out;

}

async function getProject( { env, account, url }, args ) {

	const row = await ownProject( env, account, args.project_id );
	// A blank site is nowhere on the map: no lat and lon, but its ground.
	const where = row.blank ? { blank: blankOut( row.blank ) } : { lat: row.lat, lon: row.lon };
	// The drawing layers, when the project has any (the layout's cadLayers, cad-layers.js).
	const layers = normaliseLayers( row.layout.extras?.cadLayers );
	const drawing = layers.layers.length ? { layers: layers.layers.map( layer => ( { name: layer.name, colour: layer.colour, ...layer.shown ? {} : { shown: false }, ...layer.locked ? { locked: true } : {}, ...layers.current === layer.id ? { current: true } : {} } ) ) } : {};
	return text( { project_id: row.id, name: row.name, site: row.site, ...where, version: row.updated_at, editor: editorLink( url.origin, row ), ...drawing, items: row.layout.items.map( ( item, i ) => describe( item, i, layers ) ) } );

}

// --- looking at the site ---------------------------------------------------------------------

// What's placed is drawn in these (r, g, b); laydown areas and markups in their own colours.
const COLOURS = {
	equipment: [ 255, 225, 77 ], flatten: [ 56, 217, 255 ], laydown: [ 255, 214, 10 ], stockpile: [ 255, 154, 60 ], trench: [ 217, 130, 43 ], manhole: [ 200, 200, 196 ], section: [ 255, 107, 90 ],
	red: [ 255, 59, 48 ], amber: [ 255, 176, 0 ], blue: [ 58, 134, 255 ], green: [ 52, 199, 89 ], white: [ 255, 255, 255 ],
};
// src/terrain.js's materials' angles of repose (degrees), for a cone pile's footprint.
const REPOSE = { gravel: 37, sand: 33, topsoil: 35, soil: 34, 'road-base': 38, riprap: 40, coal: 38, potash: 32 };

const rgbOf = hex => /^#[0-9a-f]{6}$/i.test( hex ?? '' ) ? [ 1, 3, 5 ].map( k => parseInt( hex.slice( k, k + 2 ), 16 ) ) : null;
const short = words => words.length > 24 ? `${ words.slice( 0, 23 ) }…` : words;

// A placed thing as view_site draws it (site-view.js's shapes): its footprint from its size and
// heading, numbered with its index. Areas go under everything else, and their labels after.
function shapeOf( item, index ) {

	const at = { east: Number( item.east ) || 0, north: Number( item.north ) || 0 };
	const heading = Number( item.heading ) || 0;
	const scale = Number( item.scale ) || 1;
	const p = item.params ?? {};
	const label = String( index );
	const sized = Number( p.width ) > 0 && Number( p.length ) > 0;
	// A flatten area shaped by its points: that shape, not the box round it.
	if ( item.kind === 'flatten-zone' && Array.isArray( p.points ) && p.points.length >= MIN_POINTS ) return { type: 'polygon', points: pointsOut( item ).map( q => [ q.east, q.north ] ), colour: COLOURS.flatten, fill: 0.12, label, area: true };
	// A manhole: its outside, round or a box, grey.
	if ( item.kind === 'manhole' ) {

		const params = normaliseManhole( p );
		const size = structureSize( params );
		const label = `${ index }${ params.label ? ` ${ short( params.label ) }` : '' }`;
		if ( size.round ) return { type: 'circle', ...at, radius: size.outside[ 0 ] / 2, colour: COLOURS.manhole, label };
		return { type: 'box', ...at, heading, width: size.outside[ 0 ], length: size.outside[ 1 ], colour: COLOURS.manhole, fill: 0.4, label };

	}

	// A trench: its path, orange as a pit's lines are in the editor.
	if ( item.kind === 'trench' && Array.isArray( p.points ) && p.points.length >= MIN_PATH ) return { type: 'line', points: pointsOut( item ).map( q => [ q.east, q.north ] ), colour: COLOURS.trench, label: `${ index } trench` };
	if ( item.kind === 'flatten-zone' && sized ) return { type: 'box', ...at, heading, width: p.width, length: p.length, colour: COLOURS.flatten, fill: 0.12, label, area: true };
	if ( item.kind === 'laydown' && sized ) return { type: 'box', ...at, heading, width: p.width, length: p.length, colour: rgbOf( p.colour ) ?? COLOURS.laydown, fill: 0.15, label: p.label ? `${ index } ${ short( String( p.label ) ) }` : label, area: true };
	if ( item.kind === 'stockpile' ) {

		if ( p.shape === 'ridge' && sized ) return { type: 'box', ...at, heading, width: p.width, length: p.length, colour: COLOURS.stockpile, fill: 0.2, label };
		// A cone at its material's angle of repose (src/terrain.js's coneRadius).
		const tan = Math.tan( ( REPOSE[ p.material ] ?? 37 ) * Math.PI / 180 );
		return { type: 'circle', ...at, radius: Math.cbrt( 3 * ( Number( p.volume ) || 50 ) * tan * tan / Math.PI ) / tan, colour: COLOURS.stockpile, label };

	}

	if ( item.kind === 'markup' && Array.isArray( p.points ) && p.points.length ) {

		const colour = COLOURS[ p.colour ] ?? COLOURS.white;
		const points = p.points.map( q => [ at.east + ( Number( q[ 0 ] ) || 0 ), at.north + ( Number( q[ 1 ] ) || 0 ) ] );
		const words = String( p.text ?? '' ).trim();
		if ( p.type === 'note' || points.length < 2 ) return { type: 'spot', east: points[ 0 ][ 0 ], north: points[ 0 ][ 1 ], colour, label: words ? `${ index } ${ short( words ) }` : label };
		if ( p.type === 'arrow' ) return { type: 'line', points, arrow: true, colour, label: words ? `${ index } ${ short( words ) }` : label };
		return { type: 'line', points, colour, label: p.vertical ? label : `${ index } ${ describe( item, index ).measures ?? '' }`.trim() };

	}

	// A section line: dashed, red, labelled A-A.
	if ( item.kind === SECTION ) {

		const line = lineOfSection( item );
		const letter = normalizeSection( item.params ).label;
		return { type: 'line', points: [ line.a, line.b ], dashed: true, colour: COLOURS.section, label: `${ index } ${ letter }-${ letter }` };

	}

	// A tower crane stands by its mast (placedBy): its jib out in front, its counter-jib behind.
	if ( item.kind === 'tower-crane' ) {

		const jib = Math.min( 80, Math.max( 20, Number( p.jib ) || 50 ) );
		const front = jib + 1, back = Math.max( 12, Math.round( jib * 0.32 ) );
		const h = heading * Math.PI / 180;
		const ahead = ( front - back ) / 2;
		return { type: 'box', east: at.east + Math.sin( h ) * ahead, north: at.north + Math.cos( h ) * ahead, heading, length: front + back, width: 4, colour: COLOURS.equipment, front: true, label };

	}

	const known = ITEMS.get( item.library )?.dimensions;
	if ( known ) return { type: 'box', ...at, heading, length: known.length * scale, width: known.width * scale, colour: COLOURS.equipment, front: true, label };
	// Anything else with a size (another kind of area), else a spot where it is.
	if ( sized ) return { type: 'box', ...at, heading, width: p.width * scale, length: p.length * scale, colour: COLOURS.equipment, fill: 0.1, label, area: true };
	return { type: 'spot', ...at, colour: COLOURS.equipment, label };

}

async function viewSite( context, args ) {

	const { env, account, now, url, ctx } = context;
	const row = await ownProject( env, account, args.project_id );
	if ( row.blank ) return viewBlankSite( row, args );
	if ( row.lat === null || row.lon === null ) throw new ToolError( 'The project has no site point on the map to look at. Open it in the editor and save it there first.' );
	const key = tilesKey( env, context.mapsKey );
	if ( ! key ) throw new ToolError( 'There\'s no Google map key on the server, so no pictures of sites for now. Carry on without: get_project has what\'s placed.' );
	const { size, centre } = viewArea( args );
	const { tier } = await planOf( env, account, now );
	const allowed = await mayView( env, account, tier, now );
	if ( ! allowed.ok ) throw new ToolError( `This month's map views are used up (${ allowed.limit } on the plan: each look with view_site is one, as each time the editor opens the 3D map is). They start again on the 1st. Carry on without the picture: get_project has what's placed.` );
	const shapes = row.layout.items.map( shapeOf );
	const ordered = [ ...shapes.filter( s => s.area ), ...shapes.filter( s => ! s.area ) ];
	const view = await siteView( { env, ctx, key, origin: url.origin }, { at: { lat: row.lat, lon: row.lon }, centre, size, shapes: ordered } );
	await countView( env, account, tier, now );
	const m = v => round( v );
	const counted = allowed.limit === null ? 'The owner\'s views aren\'t counted.' : `This was one of the plan's map views: ${ allowed.used + 1 } of ${ allowed.limit } this month.`;
	const words = [
		`${ row.site }, from above (Google's satellite imagery), north up: ${ m( size ) } m across in ${ view.width } × ${ view.height } px, ${ m( view.metresPerPixel ) } m a pixel. It runs from ${ m( view.east[ 0 ] ) } to ${ m( view.east[ 1 ] ) } m east and ${ m( view.north[ 0 ] ) } to ${ m( view.north[ 1 ] ) } m north of the site point (the red cross, 0, 0).`,
		`Grid lines every ${ view.step } m, labelled along the top in metres east (E+${ view.step }) and down the left in metres north (N+${ view.step }) of the site point: read positions for place_items off them. Left (west) is negative east, down (south) is negative north.`,
		`Drawn on: ${ view.shown } of the project's ${ row.layout.items.length } things in view, each numbered with its get_project index: equipment yellow (a tick from its middle to its front), flatten areas cyan, laydown areas their own colour with their label, stockpiles orange, markups their colour, section lines red and dashed (A-A).`,
		'The imagery can be a few years old, and trees, shadows and bridges hide the ground: what\'s on site now may differ.',
		counted,
		`Imagery: Google, ${ view.copyright }.`,
	].join( '\n' );
	return { content: [ { type: 'text', text: words }, { type: 'image', data: base64( view.bytes ), mimeType: view.mimeType } ] };

}

// A blank site from above: its grid and what's placed, drawn on plain ground (site-view.js's blank),
// with nothing asked of Google and no map view counted.
async function viewBlankSite( row, args ) {

	const { size, centre } = viewArea( args );
	const shapes = row.layout.items.map( shapeOf );
	const view = await siteView( null, { centre, size, shapes: [ ...shapes.filter( s => s.area ), ...shapes.filter( s => ! s.area ) ], blank: true } );
	const m = v => round( v );
	const words = [
		`${ row.name }, a blank site (no map: plain ground, ${ describeSlope( row.blank ).toLowerCase() }), from above, north up: ${ m( size ) } m across in ${ view.width } × ${ view.height } px, ${ m( view.metresPerPixel ) } m a pixel. It runs from ${ m( view.east[ 0 ] ) } to ${ m( view.east[ 1 ] ) } m east and ${ m( view.north[ 0 ] ) } to ${ m( view.north[ 1 ] ) } m north of the site point (the red cross, 0, 0).`,
		`Grid lines every ${ view.step } m (fainter ones between), labelled along the top in metres east (E+${ view.step }) and down the left in metres north (N+${ view.step }) of the site point. Left (west) is negative east, down (south) is negative north. There's nothing on the ground but what's placed: lay it out wherever suits.`,
		`Drawn on: ${ view.shown } of the project's ${ row.layout.items.length } things in view, each numbered with its get_project index: equipment yellow (a tick from its middle to its front), flatten areas cyan, laydown areas their own colour with their label, stockpiles orange, markups their colour, section lines red and dashed (A-A).`,
		'A blank site has no map, so this look isn\'t one of the plan\'s map views.',
	].join( '\n' );
	return { content: [ { type: 'text', text: words }, { type: 'image', data: base64( view.bytes ), mimeType: view.mimeType } ] };

}

// view_site's size (m across) and centre ({ east, north }), from its arguments.
function viewArea( args ) {

	return {
		size: round( number( args.size, 'size', { min: 20, max: 2000, fallback: 150 } ) ),
		centre: {
			east: round( number( args.east, 'east', { min: - 20000, max: 20000, fallback: 0 } ) ),
			north: round( number( args.north, 'north', { min: - 20000, max: 20000, fallback: 0 } ) ),
		},
	};

}

// --- the library -----------------------------------------------------------------------------

async function searchLibrary( context, args ) {

	const words = String( args.query ?? '' ).toLowerCase().split( /\s+/ ).filter( Boolean );
	const category = typeof args.category === 'string' ? args.category.toLowerCase() : '';
	if ( ! words.length && ! category ) {

		const counts = {};
		for ( const item of CATALOG.items ) counts[ item.category ] = ( counts[ item.category ] ?? 0 ) + 1;
		return text( { categories: counts, note: 'Search with a query (and/or a category) for items and their ids.' } );

	}

	const limit = Math.min( 100, Math.max( 1, Math.floor( Number( args.limit ) || 25 ) ) );
	const found = CATALOG.items.filter( item => {

		const hay = `${ item.id } ${ item.name } ${ item.category }`.toLowerCase();
		return ( ! category || item.category.toLowerCase() === category ) && words.every( w => hay.includes( w ) );

	} ).slice( 0, limit );
	if ( ! found.length ) return text( 'Nothing matches. Try fewer or other words, or search with no query for the categories.' );
	return text( found.map( i => {

		const by = placedBy( i.kind, i.params );
		return { id: i.id, name: i.name, category: i.category, size: i.dimensions, ...( by ? { placed: by } : {} ) };

	} ) );

}

// Where an item built in code is placed by, if not its middle: it isn't recentred (models.js), so
// a tower crane stands where it's put by its mast, its jib out the way it faces and its counter-jib
// behind (tower-crane.js's shape), and its size is for the jib it's listed with.
function placedBy( kind, params ) {

	if ( kind !== 'tower-crane' ) return null;
	const jib = Math.min( 80, Math.max( 20, Number( params?.jib ) || 50 ) );
	return `by its mast, not its middle: the jib reaches ${ round( jib + 1 ) } m the way it faces (heading), the counter-jib ${ Math.max( 12, Math.round( jib * 0.32 ) ) } m behind; the hook works up to ${ jib } m from the mast all round`;

}

async function listSets() {

	return text( CATALOG.sets.map( s => ( { id: s.id, name: s.name, pieces: s.members.length } ) ) );

}

// A placed library item, as the editor saves one (layout.js resolves the rest from the library).
function configOf( id, at ) {

	const item = ITEMS.get( id );
	if ( ! item ) throw new ToolError( `No library item ${ JSON.stringify( id ) }: search_library has the ids` );
	if ( item.kind ) return { name: item.name, kind: item.kind, params: { ...item.params }, east: at.east, north: at.north, up: null, heading: at.heading, scale: 1 };
	return { name: item.name, library: item.id, east: at.east, north: at.north, up: null, heading: at.heading, scale: 1 };

}

async function placeItems( context, args ) {

	const items = Array.isArray( args.items ) ? args.items : [];
	if ( ! items.length || items.length > PER_CALL ) throw new ToolError( `items: one to ${ PER_CALL }` );
	const configs = items.map( item => configOf( item.item, { ...where( item ), heading: turned( item.heading ) } ) );
	return await change( context, args.project_id, layout => {

		layout.items.push( ...configs );
		return `Placed ${ configs.length }: ${ summary( configs ) }.`;

	} );

}

function summary( configs ) {

	const counts = new Map();
	for ( const c of configs ) counts.set( c.name, ( counts.get( c.name ) ?? 0 ) + 1 );
	return [ ...counts ].map( ( [ name, n ] ) => n > 1 ? `${ n } × ${ name }` : name ).join( ', ' );

}

// Where a set's piece stands for the set at (east, north) facing `heading` (sets.js's memberPlacement).
function memberAt( member, east, north, heading ) {

	const h = heading * Math.PI / 180;
	return {
		east: round( east + member.right * Math.cos( h ) + member.forward * Math.sin( h ) ),
		north: round( north - member.right * Math.sin( h ) + member.forward * Math.cos( h ) ),
		heading: round( ( heading + member.turn + 360 ) % 360 ),
	};

}

async function placeSet( context, args ) {

	const set = SETS.get( args.set_id );
	if ( ! set ) throw new ToolError( 'No such set: list_sets has their ids' );
	const { east, north } = where( args );
	const h = turned( args.heading );
	const configs = set.members.map( m => configOf( m.item, memberAt( m, east, north, h ) ) );
	return await change( context, args.project_id, layout => {

		layout.items.push( ...configs );
		return `Placed ${ set.name }: ${ summary( configs ) }.`;

	} );

}

async function placeRow( context, args ) {

	const item = ITEMS.get( args.item );
	if ( ! item ) throw new ToolError( `No library item ${ JSON.stringify( args.item ) }: search_library has the ids` );
	const points = Array.isArray( args.points ) ? args.points.map( p => where( { east: p?.[ 0 ], north: p?.[ 1 ] } ) ) : [];
	if ( points.length < 2 || points.length > 100 ) throw new ToolError( 'points: two to a hundred [east, north] pairs' );
	// Each piece runs along the line by its longer side: a fence panel is wider than it's deep, so it
	// turns a quarter for its width to follow the line.
	const { length: along = 1, width: across = 0 } = item.dimensions ?? {};
	const sideways = across > along;
	const length = sideways ? across : along;
	const facing = ( a, b ) => {

		const h = ( Math.atan2( b.east - a.east, b.north - a.north ) * 180 / Math.PI + 360 ) % 360;
		return round( sideways ? ( h + 270 ) % 360 : h );

	};

	const configs = [];
	let left = '';
	if ( args.spacing === undefined && TOUCHING.includes( item.category ) ) {

		// End to end as the editor's rows lay them (rows.js's layOut): each piece from where the last
		// ended to where the line is its length away, cutting across a corner rather than stopping
		// short of it or sticking out past it. Pieces that share their joints (a fence panel's feet)
		// are rowLength apart, not their box's length.
		const links = chain( points, item.rowLength ?? length );
		const spare = links.total - ( links.length ? links[ links.length - 1 ][ 1 ] : 0 );
		const closed = points.length > 3 && Math.hypot( points[ 0 ].east - points.at( - 1 ).east, points[ 0 ].north - points.at( - 1 ).north ) < 0.05;
		// Along an open line, what's over is split between its ends; round a loop, it's where it closes.
		const shifted = ! closed && spare > 1e-3 ? chain( points, item.rowLength ?? length, spare / 2 ) : links;
		const used = shifted.length === links.length ? shifted : links;
		for ( const [ sa, sb ] of used ) {

			const a = links.point( sa ), b = links.point( sb );
			configs.push( configOf( item.id, { east: round( ( a.east + b.east ) / 2 ), north: round( ( a.north + b.north ) / 2 ), heading: facing( a, b ) } ) );

		}

		if ( spare >= 0.05 ) left = closed ? ` It leaves a ${ round( spare ) } m gap where the loop closes, shorter than a piece.` : ` It stops ${ round( used === shifted ? spare / 2 : spare ) } m short of ${ used === shifted ? 'each end' : 'the end' }, less than a piece.`;

	} else {

		const step = args.spacing !== undefined ? number( args.spacing, 'spacing', { min: 0.2, max: 500 } ) : length + 1;
		// Along each stretch, the first copy's middle half its length in, then a step apart.
		let carry = length / 2;
		for ( let i = 0; i < points.length - 1; i ++ ) {

			const a = points[ i ], b = points[ i + 1 ];
			const run = Math.hypot( b.east - a.east, b.north - a.north );
			if ( run < 0.01 ) continue;
			let at = carry;
			for ( ; at <= run + 1e-6; at += step ) {

				const t = at / run;
				configs.push( configOf( item.id, { east: round( a.east + ( b.east - a.east ) * t ), north: round( a.north + ( b.north - a.north ) * t ), heading: facing( a, b ) } ) );
				if ( configs.length > 500 ) break;

			}

			carry = at - run;

		}

	}

	if ( configs.length > 500 ) throw new ToolError( 'That row would be more than 500 pieces: a shorter line or a wider spacing' );
	if ( ! configs.length ) throw new ToolError( 'The line is shorter than one piece' );
	return await change( context, args.project_id, layout => {

		layout.items.push( ...configs );
		return `Placed a row of ${ configs.length } × ${ item.name }.${ left }`;

	} );

}

// Pieces `extent` long end to end along a line of points from `start` metres along it: each
// [ from, to ] in metres along the line, where `to` is the first point on it `extent` from `from` in
// a straight line (rows.js's reach). The list also has the line's total and point( s ), the point
// s metres along it.
function chain( points, extent, start = 0 ) {

	const starts = [ 0 ];
	for ( let k = 1; k < points.length; k ++ ) starts.push( starts[ k - 1 ] + Math.hypot( points[ k ].east - points[ k - 1 ].east, points[ k ].north - points[ k - 1 ].north ) );
	const total = starts.at( - 1 );
	const at = s => {

		s = Math.min( total, Math.max( 0, s ) );
		let k = 0;
		while ( k < points.length - 2 && starts[ k + 1 ] <= s ) k ++;
		const run = starts[ k + 1 ] - starts[ k ];
		const f = run > 0 ? ( s - starts[ k ] ) / run : 0;
		const a = points[ k ], b = points[ k + 1 ];
		return { east: a.east + ( b.east - a.east ) * f, north: a.north + ( b.north - a.north ) * f, k, f };

	};

	const reach = s => {

		const from = at( s );
		for ( let k = from.k; k < points.length - 1; k ++ ) {

			const de = points[ k + 1 ].east - points[ k ].east;
			const dn = points[ k + 1 ].north - points[ k ].north;
			const square = de * de + dn * dn;
			const fe = points[ k ].east - from.east;
			const fn = points[ k ].north - from.north;
			const b = fe * de + fn * dn;
			const disc = b * b - square * ( fe * fe + fn * fn - extent * extent );
			if ( square === 0 || disc < 0 ) continue;
			// Where the stretch leaves the circle of that radius round where the piece starts.
			const f = ( - b + Math.sqrt( disc ) ) / square;
			if ( f >= ( k === from.k ? from.f : 0 ) - 1e-9 && f <= 1 + 1e-9 ) return starts[ k ] + Math.min( 1, Math.max( 0, f ) ) * Math.sqrt( square );

		}

		return null;

	};

	const links = [];
	for ( let s = start, end; links.length <= 500 && ( end = reach( s ) ) !== null; s = end ) links.push( [ s, end ] );
	return Object.assign( links, { total, point: at } );

}

function size( value, name, max ) {

	return round( number( value, name, { min: 1, max } ) );

}

async function addFlatten( context, args ) {

	const surface = SURFACES.includes( args.surface ) ? args.surface : 'gravel';
	const fence = FENCES.includes( args.fence ) ? args.fence : 'none';
	const gates = fence === 'none' ? 0 : Math.min( 8, Math.max( 0, Math.round( Number( args.entrances ) || 0 ) ) );
	const heading = turned( args.heading );
	const shape = args.points === undefined || args.points === null ? null : areaShape( args.points, heading );
	// Heights given at its points: graded by them, unless another grade is asked for.
	const grading = gradeOf( shape?.heights && args.grade === undefined ? { ...args, grade: 'points' } : args );
	const overhead = keepOf( args );
	const height = heightOf( args );
	const box = shape ? { width: shape.width, length: shape.length } : { width: size( args.width, 'width', 2000 ), length: size( args.length, 'length', 2000 ) };
	const params = { ...box, height: overhead.height, ...overhead.params, ...height.params, surface, ...( fence === 'none' ? {} : { fence, gates } ), ...grading.params, ...( shape ? { points: shape.points } : {} ) };
	const config = { name: 'Flattened area', kind: 'flatten-zone', params, ...( shape ? { east: shape.east, north: shape.north } : where( args ) ), up: null, heading, scale: 1 };
	return await change( context, args.project_id, layout => {

		layout.items.push( config );
		return `Flattened ${ shape ? `a ${ shape.points.length }-point area of ${ Math.round( polygonArea( shape.points ) ).toLocaleString( 'en-CA' ) } m² (${ params.width } × ${ params.length } m across)` : `${ params.width } × ${ params.length } m` }${ surface === 'none' ? '' : `, surfaced with ${ surface }` }${ fence === 'none' ? '' : `, fenced (${ FENCE_NAMES[ fence ] }) with ${ gates } ${ gates === 1 ? 'entrance' : 'entrances' }` }, ${ grading.text }${ height.text }${ overhead.text }.`;

	} );

}

// A flatten area shaped by its points (src/flatten.js's points), from [ { east, north, up? } ] in the
// site's frame: its middle (the box round them, as the editor keeps it), and each point [ east,
// north, height? ] from there as if it faced north (turned back by its heading), to the
// centimetre. Refused unless there are 3 to 50, no edge crosses another and it's no more than
// 2000 m across.
function areaShape( list, heading ) {

	if ( ! Array.isArray( list ) || list.length < MIN_POINTS || list.length > MAX_POINTS ) throw new ToolError( `points: ${ MIN_POINTS } to ${ MAX_POINTS } corners, in order round the area` );
	const given = list.map( ( p, i ) => {

		if ( ! p || typeof p !== 'object' ) throw new ToolError( `points[ ${ i } ]: { east, north, up? }` );
		const at = { east: number( p.east, `points[ ${ i } ].east`, { min: - 20000, max: 20000 } ), north: number( p.north, `points[ ${ i } ].north`, { min: - 20000, max: 20000 } ) };
		if ( p.up !== undefined && p.up !== null ) at.up = round( number( p.up, `points[ ${ i } ].up`, { min: - POINT_HEIGHT, max: POINT_HEIGHT } ) );
		return at;

	} );
	const span = k => Math.max( ...given.map( p => p[ k ] ) ) - Math.min( ...given.map( p => p[ k ] ) );
	const middle = k => round( ( Math.max( ...given.map( p => p[ k ] ) ) + Math.min( ...given.map( p => p[ k ] ) ) ) / 2 );
	const east = middle( 'east' ), north = middle( 'north' );
	const r = heading * Math.PI / 180;
	const cos = Math.cos( r ), sin = Math.sin( r );
	const points = given.map( p => {

		const de = p.east - east, dn = p.north - north;
		const at = [ round( de * cos - dn * sin ), round( de * sin + dn * cos ) ];
		return p.up === undefined ? at : [ ...at, p.up ];

	} );
	if ( ! isSimple( points ) ) throw new ToolError( 'points: the edges cross (or two corners are in the same place); give the corners in order round the area' );
	const across = k => round( Math.max( ...points.map( p => p[ k ] ) ) - Math.min( ...points.map( p => p[ k ] ) ) );
	const width = across( 0 ), length = across( 1 );
	if ( Math.max( width, length, span( 'east' ), span( 'north' ) ) > 2000 ) throw new ToolError( 'points: an area is no more than 2000 m across' );
	if ( polygonArea( points ) < 1 ) throw new ToolError( 'points: the area is too small (under 1 m²)' );
	// Turned, the box round them has its middle somewhere else: set it there, as the editor does.
	const mu = ( Math.max( ...points.map( p => p[ 0 ] ) ) + Math.min( ...points.map( p => p[ 0 ] ) ) ) / 2;
	const mv = ( Math.max( ...points.map( p => p[ 1 ] ) ) + Math.min( ...points.map( p => p[ 1 ] ) ) ) / 2;
	return {
		east: round( east + mu * cos + mv * sin ),
		north: round( north - mu * sin + mv * cos ),
		points: points.map( ( [ u, v, ...rest ] ) => [ round( u - mu ), round( v - mv ), ...rest ] ),
		width: Math.max( 1, width ),
		length: Math.max( 1, length ),
		heights: given.some( p => p.up !== undefined ),
	};

}

// A flatten area shaped by its points, as get_project gives them: each { east, north } in the site's
// frame, with up where it has a height (m from the area's height).
function pointsOut( item ) {

	const r = ( item.heading ?? 0 ) * Math.PI / 180;
	const cos = Math.cos( r ), sin = Math.sin( r );
	return item.params.points.map( ( [ e, n, h ] ) => ( {
		east: round( item.east + e * cos + n * sin ),
		north: round( item.north - e * sin + n * cos ),
		...( Number.isFinite( h ) ? { up: h } : {} ),
	} ) );

}

// A flatten area raised or lowered from the ground's height (clamped to the editor's ±30 m, to the
// centimetre), or at an exact finished height, as saved (src/flatten.js: raise, finished; nothing at
// the ground's height) and in words.
function heightOf( args ) {

	if ( args.finished_height !== undefined && args.finished_height !== null ) {

		const finished = round( Math.min( 9000, Math.max( - 500, number( args.finished_height, 'finished_height' ) ) ) );
		return { params: { finished }, text: `, finished at ${ finished } m (as the editor's up)` };

	}

	const raise = args.raise === undefined || args.raise === null ? 0 : round( Math.min( 30, Math.max( - 30, number( args.raise, 'raise' ) ) ) );
	if ( ! raise ) return { params: {}, text: '' };
	return { params: { raise }, text: `, ${ raise > 0 ? 'raised' : 'lowered' } ${ Math.abs( raise ) } m from the ground's height` };

}

// What a flatten area keeps overhead, as saved (src/flatten.js: a height limit as `height`, auto as
// keep) and in words. An unknown choice is refused; the height is clamped to what the editor offers.
function keepOf( args ) {

	const keep = args.keep_overhead ?? 'off';
	if ( ! KEEPS.includes( keep ) ) throw new ToolError( `keep_overhead must be one of ${ KEEPS.join( ', ' ) }` );
	if ( keep === 'auto' ) return { height: 0, params: { keep }, text: ', keeping what passes over it with open space under it (decks, canopies) and its pillars' };
	if ( keep === 'off' ) return { height: 0, params: {}, text: '' };
	const height = args.keep_above === undefined ? 5 : Math.round( Math.min( 200, Math.max( 0.5, number( args.keep_above, 'keep_above' ) ) ) * 2 ) / 2;
	return { height, params: {}, text: `, keeping everything more than ${ height } m above it` };

}

// A flatten area's grading as saved (src/grade.js saveGrade: nothing for level) and in words.
// Unknown values are refused; numbers are clamped to what the editor offers.
function gradeOf( args ) {

	const grade = args.grade ?? 'follow';
	if ( ! GRADES.includes( grade ) ) throw new ToolError( `grade must be one of ${ GRADES.join( ', ' ) }` );
	if ( grade === 'level' ) return { params: {}, text: 'level' };
	const clamp = ( value, name, min, max, fallback ) => value === undefined ? fallback : Math.min( max, Math.max( min, number( value, name ) ) );
	const batter = args.batter === undefined ? 2 : BATTERS.reduce( ( best, b ) => Math.abs( b - number( args.batter, 'batter' ) ) < Math.abs( best - Number( args.batter ) ) ? b : best, 2 );
	const params = { grade, batter };
	let text = '';
	if ( grade === 'follow' || grade === 'plane' ) {

		const maxGrade = round( clamp( args.max_grade, 'max_grade', 0, 50, 0 ) );
		if ( maxGrade > 0 ) params.maxGrade = maxGrade;
		// The usual 10 m isn't saved (src/grade.js saveGrade).
		const smoothing = grade === 'follow' ? Math.round( clamp( args.smoothing, 'smoothing', 2, 50, 10 ) ) : 10;
		if ( smoothing !== 10 ) params.smoothing = smoothing;
		const capped = maxGrade > 0 ? `, no steeper than ${ maxGrade }%` : '';
		text = grade === 'follow' ? `following the ground (smoothed over ${ smoothing } m${ capped })` : `on one slope fitted through the ground${ capped ? ` (${ capped.slice( 2 ) })` : '' }`;

	} else if ( grade === 'terraces' ) {

		params.steps = Math.round( clamp( args.steps, 'steps', 2, 8, 3 ) );
		text = `in ${ params.steps } terraces`;

	} else if ( grade === 'points' ) {

		// (A rectangle graded by points is shaped by its four corners, with no heights yet: level
		// until some are set in the editor.)
		text = 'graded through the heights at its points';

	} else {

		params.fall = Math.round( clamp( args.fall, 'fall', 0.5, 20, 2 ) * 2 ) / 2;
		if ( grade === 'slope' ) {

			const toward = args.toward ?? 'front';
			if ( ! TOWARD.includes( toward ) ) throw new ToolError( `toward must be one of ${ TOWARD.join( ', ' ) }` );
			params.toward = toward;
			text = `falling ${ params.fall }% to the ${ toward }`;

		} else {

			const along = args.ridge_along ?? 'length';
			if ( along !== 'length' && along !== 'width' ) throw new ToolError( 'ridge_along must be length or width' );
			params.ridgeAlong = along;
			text = `${ grade === 'ridge' ? 'crowned' : 'with a swale' } (${ params.fall }% each way, along its ${ along })`;

		}

	}

	return { params, text: `${ text }, edges battered ${ batter } : 1` };

}

async function addLaydown( context, args ) {

	const colour = /^#[0-9a-f]{6}$/i.test( args.colour ?? '' ) ? args.colour : '#ffd60a';
	const label = String( args.label ?? 'Laydown' ).slice( 0, 60 );
	const config = { name: label || 'Laydown area', kind: 'laydown', params: { label, colour, width: size( args.width, 'width', LAYDOWN_SIZE ), length: size( args.length, 'length', LAYDOWN_SIZE ), note: String( args.note ?? '' ).slice( 0, 200 ) }, ...where( args ), up: null, heading: turned( args.heading ), scale: 1 };
	return await change( context, args.project_id, layout => {

		layout.items.push( config );
		return `Marked "${ label }", ${ config.params.width } × ${ config.params.length } m.`;

	} );

}

async function addStockpile( context, args ) {

	const material = MATERIALS.includes( args.material ) ? args.material : 'gravel';
	const shape = args.shape === 'ridge' ? 'ridge' : 'cone';
	const params = shape === 'cone'
		? { shape, volume: round( number( args.volume, 'volume', { min: 0.5, max: PILE_VOLUME, fallback: 50 } ) ), material }
		: { shape, width: size( args.width, 'width', PILE_SIZE ), length: size( args.length, 'length', PILE_SIZE ), maxHeight: 0, material };
	const sheet = pilePoly( args, params, material );
	const config = { name: 'Stockpile', kind: 'stockpile', params: sheet.params, ...where( args ), up: null, heading: turned( args.heading ), scale: 1 };
	return await change( context, args.project_id, layout => {

		layout.items.push( config );
		return `Piled ${ material }${ shape === 'cone' ? `, ${ params.volume } m³` : `, a ridge ${ params.width } × ${ params.length } m` }${ sheet.text }.`;

	} );

}

// A stockpile's poly cover (poly_*): its params as the editor saves them (savePoly: none of the
// poly keys while it's off, and none at their defaults), and in words, with roughly how much it
// takes on flat ground (pileSheet). Refused for a colour, weight or roll that isn't one.
function pilePoly( args, params, material ) {

	if ( args.poly !== undefined && typeof args.poly !== 'boolean' ) throw new ToolError( 'poly must be true or false' );
	const choose = ( value, list, name, fallback ) => {

		if ( value === undefined ) return fallback;
		if ( ! Object.hasOwn( list, value ) ) throw new ToolError( `${ name } must be one of ${ Object.keys( list ).join( ', ' ) }` );
		return value;

	};
	const polyColour = choose( args.poly_colour, POLY_COLOURS, 'poly_colour', 'white' );
	const polyWeights = choose( args.poly_weights, WEIGHTS, 'poly_weights', 'sandbags' );
	const polyRoll = choose( args.poly_roll, ROLLS, 'poly_roll', '20x100' );
	if ( args.poly !== true ) return { params, text: '' };
	const tan = Math.tan( ( REPOSE[ material ] ?? 37 ) * Math.PI / 180 );
	const { area, rolls } = pileSheet( params, tan, polyRoll );
	return {
		params: savePoly( { ...params, poly: true, polyColour, polyWeights, polyRoll } ),
		text: `, covered in 6 mil poly (about ${ Math.round( area ) } m², ${ rolls } roll${ rolls === 1 ? '' : 's' } of ${ rollLabel( polyRoll ) }, held down with ${ WEIGHTS[ polyWeights ].label })`,
	};

}

// A trench along points ([ { east, north } ] on the site, 2 to 50): its middle and its points from
// there (pathPlacement, as the editor keeps them), its params as the editor saves them (saveTrench:
// nothing at its default), and in words, with what it digs on level ground where its depths say.
// Refused with both depths and levels, an end level without the other or a grade, or over 1000 m.
async function addTrench( context, args ) {

	const list = args.points;
	if ( ! Array.isArray( list ) || list.length < MIN_PATH || list.length > MAX_POINTS ) throw new ToolError( `points: ${ MIN_PATH } to ${ MAX_POINTS } points along the trench, first to last` );
	const world = list.map( ( p, i ) => {

		if ( ! p || typeof p !== 'object' ) throw new ToolError( `points[ ${ i } ]: { east, north }` );
		return [ number( p.east, `points[ ${ i } ].east`, { min: - 20000, max: 20000 } ), number( p.north, `points[ ${ i } ].north`, { min: - 20000, max: 20000 } ) ];

	} );
	const given = value => value !== undefined && value !== null;
	const joins = given( args.from_manhole ) || given( args.to_manhole );
	if ( given( args.from_manhole ) && given( args.to_manhole ) && Number( args.from_manhole ) === Number( args.to_manhole ) ) throw new ToolError( 'from_manhole and to_manhole: a trench can\'t start and end at the same manhole' );
	const carries = args.carries ?? 'pipe';
	if ( ! CARRIES.includes( carries ) ) throw new ToolError( `carries must be one of ${ CARRIES.join( ', ' ) }` );
	const material = args.material ?? 'pvc';
	if ( ! PIPE_MATERIALS.includes( material ) ) throw new ToolError( `material must be one of ${ PIPE_MATERIALS.join( ', ' ) }` );
	const sides = args.sides ?? 'sloped';
	if ( ! Object.hasOwn( TRENCH_SIDES, sides ) ) throw new ToolError( `sides must be one of ${ Object.keys( TRENCH_SIDES ).join( ', ' ) }` );
	const soil = args.soil ?? 'C';
	if ( ! Object.hasOwn( SOILS, soil ) ) throw new ToolError( `soil must be one of ${ Object.keys( SOILS ).join( ', ' ) }` );
	if ( given( args.sheeting ) && ! SHEETINGS.includes( args.sheeting ) ) throw new ToolError( `sheeting must be one of ${ SHEETINGS.join( ', ' ) }` );
	if ( given( args.sheeting ) && args.sheeting !== 'none' && sides !== 'hydraulic' ) throw new ToolError( 'sheeting goes behind hydraulic shores\' rails: only with sides hydraulic' );
	const depths = given( args.depth_start ) || given( args.depth_end );
	const levels = given( args.invert_start ) || given( args.invert_end ) || given( args.grade );
	if ( depths && levels ) throw new ToolError( 'Either depths (depth_start, depth_end) or levels (invert_start with invert_end or a grade), not both' );
	const raw = { carries, material, soil, ...TRENCH_SIDES[ sides ] };
	if ( given( args.sheeting ) ) raw.sheeting = args.sheeting;
	if ( material === 'custom' ) raw.od = number( args.od, 'od', { min: 50, max: 3000 } ) / 1000;
	else if ( given( args.size ) ) raw.size = number( args.size, 'size', { min: 1, max: 120 } );
	if ( carries === 'duct' ) Object.assign( raw, { ductWidth: number( args.duct_width, 'duct_width', { min: 0.1, max: 3, fallback: 0.5 } ), ductHeight: number( args.duct_height, 'duct_height', { min: 0.1, max: 3, fallback: 0.4 } ) } );
	for ( const [ key, name, max ] of [ [ 'bedding', 'bedding', 0.6 ], [ 'clearance', 'clearance', 1.5 ], [ 'minCover', 'min_cover', 5 ] ] ) if ( given( args[ name ] ) ) raw[ key ] = number( args[ name ], name, { min: 0, max } );
	if ( given( args.width ) ) raw.width = number( args.width, 'width', { min: 0.3, max: 20 } );
	for ( const [ key, name ] of [ [ 'startDrop', 'drop_start' ], [ 'endDrop', 'drop_end' ] ] ) if ( given( args[ name ] ) ) raw[ key ] = number( args[ name ], name, { min: 0, max: 5 } );
	const length = pathOf( pathPlacement( world, 0 ).points ).length;
	// Joined to a manhole, it's checked once its ends are on them (make, below).
	if ( length > MAX_LENGTH && ! joins ) throw new ToolError( `points: ${ round( length ) } m long, and a trench is at most ${ MAX_LENGTH } m: dig it in parts` );
	if ( levels ) {

		if ( ! given( args.invert_start ) ) throw new ToolError( 'invert_start: the invert at the first point (with invert_end or a grade)' );
		if ( given( args.invert_end ) === given( args.grade ) ) throw new ToolError( 'With invert_start, give invert_end or a grade (%), one of them' );
		const start = number( args.invert_start, 'invert_start', { min: - 1000, max: 9000 } );
		const end = given( args.grade ) ? start - number( args.grade, 'grade', { min: - 20, max: 20 } ) * length / 100 : number( args.invert_end, 'invert_end', { min: - 1000, max: 9000 } );
		Object.assign( raw, { invertBy: 'level', invertStart: start, invertEnd: end } );

	} else {

		raw.depthStart = number( args.depth_start, 'depth_start', { min: 0.3, max: 20, fallback: DEFAULT_DEPTH } );
		raw.depthEnd = number( args.depth_end, 'depth_end', { min: 0.3, max: 20, fallback: DEFAULT_DEPTH } );

	}

	// The trench as stored, its ends on the manholes it joins (given ids if they have none).
	const make = layout => {

		const ends = { start: null, end: null };
		for ( const [ end, name, k ] of [ [ 'start', 'from_manhole', 0 ], [ 'end', 'to_manhole', world.length - 1 ] ] ) {

			if ( ! given( args[ name ] ) ) continue;
			const item = layout.items[ index( layout, args[ name ] ) ];
			if ( item.kind !== 'manhole' ) throw new ToolError( `${ name }: item ${ args[ name ] } is ${ item.name ?? 'something else' }, not a manhole (add_manhole)` );
			item.id ??= newId();
			world[ k ] = [ Number( item.east ) || 0, Number( item.north ) || 0 ];
			ends[ end ] = item;

		}

		const placed = pathPlacement( world, 0 );
		// Its ends moved to the manholes can make it longer than it was given.
		const long = pathOf( placed.points ).length;
		if ( long > MAX_LENGTH ) throw new ToolError( `points: ${ round( long ) } m long from manhole to manhole, and a trench is at most ${ MAX_LENGTH } m: dig it in parts` );
		const params = normaliseTrench( { ...raw, points: placed.points, startManhole: ends.start?.id ?? '', endManhole: ends.end?.id ?? '' } );
		if ( ! params ) throw new ToolError( 'points: they\'re all in one place' );
		return { params, ends, config: { name: 'Trench', kind: 'trench', params: saveTrench( params ), east: placed.east, north: placed.north, up: null, heading: 0, scale: 1 } };

	};
	const params = normaliseTrench( { ...raw, points: pathPlacement( world, 0 ).points } );
	if ( ! params ) throw new ToolError( 'points: they\'re all in one place' );
	const width = trenchWidth( params );
	const sheeted = params.sheeting === 'none' ? '' : ` with ${ params.sheeting === 'finform' ? 'FinForm' : 'plywood' } sheeting`;
	const sidesText = { slope: params.slopeBy === 'soil' || params.slope > 0 ? `sides sloped ${ ratio( slopeOf( params ) ) }${ params.slopeBy === 'soil' ? ` for soil ${ soil }` : '' }` : 'vertical sides', bench: `stepped (benched) sides for soil ${ soil }`, box: 'in a trench box', hydraulic: `shored with aluminium hydraulic shores${ sheeted } in soil ${ soil }`, 'slide-rail': 'shored with slide rail', 'sheet-piles': 'shored with sheet piles, walers and struts' }[ params.method ] ?? '';
	const levelsText = params.invertBy === 'level'
		? `inverts ${ params.invertStart } m at the start and ${ params.invertEnd } m at the end (${ ( ( params.invertStart - params.invertEnd ) / length * 100 ).toFixed( 2 ) } %)`
		: `${ params.depthStart } m to the invert at the start and ${ params.depthEnd } m at the end`;
	// What it digs on level ground (the editor's figure is from the ground it's on), and its shoring
	// there (trench-shoring.js): what it's made of, and anything that stops it.
	let dug = '';
	let shored = '';
	if ( params.invertBy === 'depth' && ! joins ) {

		const along = new Float64Array( Math.ceil( length ) + 2 );
		const geom = trenchGeometry( params, { along, step: 1 } );
		const { cut } = trenchVolumes( geom, params );
		dug = `: about ${ Math.round( cut ).toLocaleString( 'en-CA' ) } m³ to dig on level ground`;
		const plan = trenchShoring( geom, params );
		if ( plan.system ) {

			shored = ` Its shoring on level ground: ${ plan.summary }.${ checks( [ ...trenchFlags( params, geom ), ...plan.flags ] ) } A layout from typical sizes and tables: real shoring is used to its maker's tabulated data, or an engineer's design for sheet piles.`;

		}

	}

	return await change( context, args.project_id, layout => {

		const { config, ends } = make( layout );
		const labelOf = item => normaliseManhole( item.params ).label || item.name || 'its manhole';
		const between = ends.start || ends.end ? `, from ${ ends.start ? labelOf( ends.start ) : 'its first point' } to ${ ends.end ? labelOf( ends.end ) : 'its last point' }` : '';
		const levelsSaid = ends.start && ends.end ? 'its inverts from the manholes' : ends.start || ends.end ? `${ levelsText } (the joined end's from its manhole)` : levelsText;
		layout.items.push( config );
		return `Dug a ${ pathOf( config.params.points ).length.toFixed( 1 ) } m trench for ${ pipeOf( params ).label }, ${ width.toFixed( 2 ) } m wide at the floor${ between }, ${ levelsSaid }, ${ sidesText }${ dug }.${ shored }`;

	}, joins ? { version: args.version ?? null } : {} );

}

// What a shoring plan's checks say, for a reply: what stops it, then what it warns of (each with its
// source); '' when there's neither. Notes are left to the editor's P panel.
function checks( flags ) {

	const said = level => flags.filter( flag => flag.level === level ).map( flag => `${ flag.text } (${ flag.source })` ).join( ' ' );
	const [ stops, warns ] = [ said( 'stop' ), said( 'warn' ) ];
	return `${ stops ? ` Checks: ${ stops }` : '' }${ warns ? ` Warnings: ${ warns }` : '' }`;

}

// An item's id for what's joined to it, as the editor gives them (models.js idOf).
function newId() {

	return `i${ Array.from( crypto.getRandomValues( new Uint8Array( 8 ) ), b => ( b % 36 ).toString( 36 ) ).join( '' ) }`;

}

// A manhole, catch basin, vault or handhole (src/manhole-design.js) at a point, labelled in turn by
// type unless a label is given, saved as the editor saves it (saveManhole).
async function addManhole( context, args ) {

	const given = value => value !== undefined && value !== null;
	const type = args.type ?? 'manhole';
	if ( ! MANHOLE_TYPES.includes( type ) ) throw new ToolError( `type must be one of ${ MANHOLE_TYPES.join( ', ' ) }` );
	const sides = args.sides ?? 'sloped';
	if ( ! Object.hasOwn( PIT_SIDES, sides ) ) throw new ToolError( `sides must be one of ${ Object.keys( PIT_SIDES ).join( ', ' ) }` );
	const soil = args.soil ?? 'C';
	if ( ! Object.hasOwn( SOILS, soil ) ) throw new ToolError( `soil must be one of ${ Object.keys( SOILS ).join( ', ' ) }` );
	const raw = { type, soil, ...PIT_SIDES[ sides ] };
	if ( given( args.rail_posts ) ) {

		if ( ! RAIL_POSTS_SAID.includes( args.rail_posts ) ) throw new ToolError( `rail_posts must be one of ${ RAIL_POSTS_SAID.join( ', ' ) }` );
		if ( sides !== 'slide-rail' && args.rail_posts !== 'auto' ) throw new ToolError( 'rail_posts are a slide rail pit\'s: only with sides slide-rail' );
		if ( sides === 'slide-rail' ) raw.railPosts = args.rail_posts;

	}

	if ( given( args.sheeting ) ) {

		if ( ! SHEETINGS.includes( args.sheeting ) ) throw new ToolError( `sheeting must be one of ${ SHEETINGS.join( ', ' ) }` );
		if ( sides !== 'hydraulic' && args.sheeting !== 'plywood' ) throw new ToolError( 'sheeting goes behind a hydraulic brace\'s walers: only with sides hydraulic' );
		if ( sides === 'hydraulic' ) raw.sheeting = args.sheeting;

	}

	if ( given( args.depth ) ) raw.depth = number( args.depth, 'depth', { min: 0.3, max: 12 } );
	if ( given( args.sump ) ) raw.sump = number( args.sump, 'sump', { min: 0, max: 2 } );
	if ( given( args.clearance ) ) raw.clearance = number( args.clearance, 'clearance', { min: 0, max: 3 } );
	if ( given( args.rim ) ) Object.assign( raw, { rimBy: 'level', rimLevel: number( args.rim, 'rim', { min: - 1000, max: 9000 } ) } );
	const at = where( args );
	const facing = turned( args.heading );
	return await change( context, args.project_id, layout => {

		const taken = layout.items.filter( item => item.kind === 'manhole' ).map( item => item.params?.label );
		const label = given( args.label ) && String( args.label ).trim() ? String( args.label ).trim().slice( 0, 12 ) : nextLabel( type, taken );
		const params = normaliseManhole( { ...raw, label } );
		layout.items.push( { name: label, kind: 'manhole', params: saveManhole( params ), ...at, up: null, heading: facing, scale: 1 } );
		const pit = manholePit( params, 0 );
		// Its shoring on level ground (manhole-shoring.js): what it's made of, and anything that stops it.
		let shored = '';
		if ( isShoredPit( params ) ) {

			const plan = manholeShoring( params, { levels: manholeLevels( params, 0 ) } );
			const what = { box: 'a manhole box', 'slide-rail': 'slide rail', 'sheet-piles': 'sheet piles on a waler frame', hydraulic: 'a hydraulic manhole brace' }[ plan.system ];
			shored = `, shored with ${ what }: ${ plan.summary }.${ checks( plan.flags ) } A layout from typical sizes and tables: real shoring is used to its maker's tabulated data, or an engineer's design for sheet piles`;

		}

		return `Set ${ label } (${ TYPES[ type ].label.replace( /^[A-Z]/, c => c.toLowerCase() ) }), ${ params.depth } m to its invert, ${ params.rimBy === 'level' ? `its rim at ${ params.rimLevel } m` : 'following the ground' }, in a pit ${ pit.width.toFixed( 2 ) } × ${ pit.length.toFixed( 2 ) } m at its floor${ shored }.`;

	} );

}

// A markup (src/markups.js): its origin in the middle of its points on plan, at the first one's
// height (or null: on the ground), its points from there as [ east, north, up ].
function markupOf( args ) {

	const kind = args.kind;
	if ( ! MARKUP_KINDS.includes( kind ) ) throw new ToolError( `kind must be one of ${ MARKUP_KINDS.join( ', ' ) }` );
	const count = pointCount( kind );
	if ( ! Array.isArray( args.points ) || args.points.length !== count ) throw new ToolError( `points: a ${ kind } takes ${ count === 1 ? 'one point' : `${ count } points` } ({ east, north, up? })` );
	const points = args.points.map( ( p, i ) => {

		const value = Array.isArray( p ) ? { east: p[ 0 ], north: p[ 1 ], up: p[ 2 ] } : p ?? {};
		const at = where( { east: value.east, north: value.north } );
		const up = value.up === undefined || value.up === null ? null : round( number( value.up, `points[${ i }].up`, { min: - 500, max: 9000 } ) );
		return { ...at, up };

	} );
	const heights = points.filter( p => p.up !== null ).length;
	if ( heights && heights !== points.length ) throw new ToolError( 'points: give up for every point or for none' );
	const height = args.height === true;
	if ( args.height !== undefined && typeof args.height !== 'boolean' ) throw new ToolError( 'height: true or false' );
	if ( height && kind !== 'dimension' ) throw new ToolError( 'height: only for a dimension' );
	if ( height && ! heights ) throw new ToolError( 'height: a height dimension needs up for both points' );
	if ( args.measures !== undefined && ! MARKUP_MEASURES.includes( args.measures ) ) throw new ToolError( `measures must be one of ${ MARKUP_MEASURES.join( ', ' ) }` );
	if ( args.measures !== undefined && kind !== 'dimension' ) throw new ToolError( 'measures: only for a dimension' );
	const axis = MARKUP_AXES[ args.measures ] ?? null;
	if ( axis && height ) throw new ToolError( 'measures: a height dimension measures height, not east-west or north-south' );
	if ( args.ends !== undefined && ! MARKUP_ENDS.includes( args.ends ) ) throw new ToolError( `ends must be one of ${ MARKUP_ENDS.join( ', ' ) }` );
	if ( args.ends !== undefined && kind !== 'dimension' ) throw new ToolError( 'ends: only for a dimension' );
	if ( args.text !== undefined && typeof args.text !== 'string' ) throw new ToolError( 'text: words' );
	const text = String( args.text ?? '' ).trim();
	if ( text.length > MARKUP_TEXT ) throw new ToolError( `text: at most ${ MARKUP_TEXT } characters` );
	if ( kind === 'note' && ! text ) throw new ToolError( 'text: what the note says' );
	if ( args.colour !== undefined && ! MARKUP_COLOURS.includes( args.colour ) ) throw new ToolError( `colour must be one of ${ MARKUP_COLOURS.join( ', ' ) }` );
	const colour = args.colour ?? MARKUP_DEFAULT_COLOUR[ kind ];
	const middle = k => round( ( Math.min( ...points.map( p => p[ k ] ) ) + Math.max( ...points.map( p => p[ k ] ) ) ) / 2 );
	const east = middle( 'east' );
	const north = middle( 'north' );
	const up = heights ? points[ 0 ].up : null;
	const params = { type: kind, points: points.map( p => [ round( p.east - east ), round( p.north - north ), heights ? round( p.up - up ) : 0 ] ), colour, text: kind === 'dimension' ? '' : text };
	let measured = null;
	if ( kind === 'dimension' ) {

		const [ a, b ] = points;
		measured = height ? Math.abs( b.up - a.up ) : axis === 'east' ? Math.abs( b.east - a.east ) : axis === 'north' ? Math.abs( b.north - a.north ) : Math.hypot( b.east - a.east, b.north - a.north );
		if ( measured < 0.01 ) throw new ToolError( height ? 'points: a height dimension\'s points must be at different heights' : axis ? `points: an ${ args.measures } dimension's points must be apart ${ args.measures }` : 'points: a dimension\'s points must be apart' );
		params.offset = round( number( args.offset, 'offset', { min: - MARKUP_OFFSET, max: MARKUP_OFFSET, fallback: 0 } ) );
		params.vertical = height;
		// Only when they're not the default, as the editor saves them (markup-design.js).
		if ( axis ) params.axis = axis;
		if ( args.ends === 'arrows' ) params.ends = 'arrows';

	}

	if ( kind === 'arrow' ) {

		const [ a, b ] = points;
		if ( Math.hypot( b.east - a.east, b.north - a.north, heights ? b.up - a.up : 0 ) < 0.05 ) throw new ToolError( 'points: an arrow\'s points must be apart' );

	}

	const name = kind === 'dimension' ? ( height ? 'Height' : 'Dimension' ) : kind === 'arrow' ? 'Arrow' : 'Note';
	return { config: { name, kind: 'markup', params, east, north, up, heading: 0, scale: 1 }, measured };

}

async function addMarkup( context, args ) {

	const { config, measured } = markupOf( args );
	return await change( context, args.project_id, layout => {

		layout.items.push( config );
		const linear = Object.keys( MARKUP_AXES ).find( k => MARKUP_AXES[ k ] === config.params.axis );
		const what = measured !== null ? `${ config.params.vertical ? 'a height dimension' : 'a dimension' } of ${ measured.toFixed( 1 ) } m${ linear ? ` ${ linear }` : '' }${ config.params.ends === 'arrows' ? ' with arrows' : '' }` : `${ config.params.type === 'arrow' ? 'an arrow' : 'a note' }${ config.params.text ? ` saying "${ config.params.text }"` : '' }`;
		return `Added ${ what } (${ config.params.colour }), item ${ layout.items.length - 1 }: ${ JSON.stringify( config ) }`;

	} );

}

function index( layout, value ) {

	const i = Number( value );
	if ( ! Number.isInteger( i ) || i < 0 || i >= layout.items.length ) throw new ToolError( `No item ${ value }: get_project has the indexes (0 to ${ layout.items.length - 1 })` );
	return i;

}

// Items locked in the editor (the person's Lock, saved as locked: true) aren't moved or removed
// from here either: they asked for them to stay as they are. Nor are those on a locked drawing layer,
// or of a kind whose Show panel row is locked (cad-layers.js).
function refuseLocked( layout, indexes ) {

	const layers = normaliseLayers( layout.extras?.cadLayers );
	const onLocked = item => layerById( layers, item.layer )?.locked === true || ( !! item.kind && layers.kindLocks.includes( `kind:${ item.kind }` ) );
	const onLayer = indexes.filter( i => layout.items[ i ].locked !== true && onLocked( layout.items[ i ] ) );
	if ( onLayer.length ) {

		const [ first ] = onLayer;
		const item = layout.items[ first ];
		const where = layerById( layers, item.layer )?.locked ? `on the locked layer ${ layerById( layers, item.layer ).name }` : 'of a kind locked in the Show panel';
		if ( onLayer.length === 1 ) throw new ToolError( `Item ${ first } (${ item.name ?? 'it' }) is ${ where }; unlock it in the editor's Show panel first. Nothing was changed.` );
		throw new ToolError( `Items ${ onLayer.join( ', ' ) } are on locked layers; unlock them in the editor's Show panel first. Nothing was changed.` );

	}

	const locked = indexes.filter( i => layout.items[ i ].locked === true );
	if ( locked.length === 0 ) return;
	const [ first ] = locked;
	if ( locked.length === 1 ) throw new ToolError( `Item ${ first } (${ layout.items[ first ].name ?? 'it' }) is locked in the editor; unlock it there first. Nothing was changed.` );
	throw new ToolError( `Items ${ locked.join( ', ' ) } are locked in the editor; unlock them there first. Nothing was changed.` );

}

async function moveItem( context, args ) {

	return await change( context, args.project_id, layout => {

		const i = index( layout, args.index );
		refuseLocked( layout, [ i ] );
		const item = layout.items[ i ];
		if ( args.east !== undefined ) item.east = where( { east: args.east, north: 0 } ).east;
		if ( args.north !== undefined ) item.north = where( { east: 0, north: args.north } ).north;
		if ( args.heading !== undefined ) item.heading = turned( args.heading );
		return `Moved ${ item.name } to ${ item.east } m east, ${ item.north } m north, facing ${ item.heading }°.`;

	}, { version: args.version ?? null } );

}

async function removeItems( context, args ) {

	const indexes = Array.isArray( args.indexes ) ? args.indexes : [];
	if ( ! indexes.length ) throw new ToolError( 'indexes: which to remove (get_project)' );
	return await change( context, args.project_id, layout => {

		const gone = new Set( indexes.map( i => index( layout, i ) ) );
		refuseLocked( layout, [ ...gone ] );
		const names = [ ...gone ].map( i => layout.items[ i ] );
		layout.items = layout.items.filter( ( _, i ) => ! gone.has( i ) );
		return `Removed ${ gone.size }: ${ summary( names ) }. The rest are numbered again: get_project for their indexes.`;

	}, { version: args.version ?? null, renumbers: true } );

}

async function shareProject( { env, account, url }, args ) {

	const row = await ownProject( env, account, args.project_id );
	let token = row.share_token;
	if ( ! token ) {

		token = randomToken( 16 );
		await env.DB.prepare( 'UPDATE build_layouts SET share_token = ? WHERE id = ? AND account_id = ?' ).bind( token, row.id, account.id ).run();

	}

	const link = new URL( '/build/app/', url.origin );
	siteInLink( link, row );
	link.searchParams.set( 'view', token );
	return text( { share: link.href, note: 'Anyone with the link sees the project, read only.' } );

}
