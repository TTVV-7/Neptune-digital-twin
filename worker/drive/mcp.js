import { HttpError, json, randomToken } from '../http.js';
import { bearerAccount } from './oauth.js';
import { ACCOUNT_BYTES, LOG_KEEP_MS, blankColumn, countView, mayView, planOf, projectLimit, projectLimitMessage } from './build.js';
import { salesOn } from './billing.js';
import { exportLink, projectIfc } from './build-exports.js';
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
import { COLOURS as MARKUP_COLOUR_VALUES, DEFAULT_COLOUR as DEFAULT_MARKUP_COLOUR, MAX_OFFSET as MAX_MARKUP_OFFSET, MAX_POINTS as MAX_MARKUP_POINTS, MAX_TEXT as MAX_MARKUP_TEXT, STYLES as MARKUP_STYLES, TYPES as MARKUP_TYPES, WEIGHTS as MARKUP_WEIGHTS, arcThrough, draftedLines, formatArea, formatLength, isDrafting, markupName, measure as markupMeasure, measureDrafting, normalizeMarkup, pointCount } from '../../src/markup-design.js';
import { SECTION, lineOfSection, looksText, nextLetter, normalizeSection, saveSection, sectionLine, sectionName, siteSection } from '../../src/site-section.js';
import { layerById, normaliseLayers, rowCategories, showRowOf } from '../../src/cad-layers.js';
import { MAX_PHASES, addPhase, findPhase, inPhase, normalisePhases, normaliseRange, phaseById, phaseIndex, removePhase, renamePhase, savePhases } from '../../src/phases.js';
import { KIND as UNDERLAY, normalizeUnderlay, underlayExtentsOnSite, underlayShapes, underlaySummary } from '../../src/cad-underlay-design.js';
import { IMAGE_KIND, heightOf as imageHeightOf, imageSummary, normalizeImage } from '../../src/image-underlay-design.js';
import { COLOURS as POLY_COLOURS, ROLLS, WEIGHTS, pileSheet, rollLabel, savePoly } from '../../src/poly-sheet.js';
import { COLUMN, COLUMN_FORMS, COLUMN_SECTIONS, FOOTING, FOOTING_FORMS, SLAB, SLAB_SUPPORTS, STATUSES, WALL, WALL_FORMS, columnLength, existingFlags, isExisting, isLoop, nextLabel as nextPourLabel, normaliseColumn, normaliseFooting, normaliseSlab, normaliseWall, padOutline, padUnder, pourFlags, pourLevels, pourShape, saveColumn, saveFooting, saveSlab, saveWall, standsOn, stripOutline, NEW_STAGE, unstripped } from '../../src/concrete-design.js';
import { DEFLECTION, EXPOSURES, FC, FT2, LB, TIE_OPTIONS } from '../../src/concrete-sizes.js';
import { CEMENTS, PLACEMENTS } from '../../src/form-pressure.js';
import { BAR_OPTIONS, sizeText } from '../../src/rebar-sizes.js';
import { DATUM_RANGE, datumText, normaliseDatum, saveDatum } from '../../src/datum.js';
import { originHeight } from '../../src/origin-design.js';
import { ESTIMATE_WITHIN, geoidHeight, loadGeoid, mapElevation } from '../../src/geoid.js';
import { againstOf, facesCompass, facesTouching, pourFaces } from '../../src/against-design.js';
import { facesOnSite, fixedLevels, isWorkItem, levelsOf, pourWorks, ringsOnSite, tiersOnSite, topRings, touchingOf } from '../../src/pour-works.js';
import { ADHESIVES } from '../../src/concrete-design.js';
import { itemKey, logAppend, onlyAppended, onlyAppendedSince } from './mcp-appends.js';
import { EMBED, INSTALLS as EMBED_INSTALLS, PATTERNS as EMBED_PATTERNS, ROD_SIZES, embedTakeoff, nextEmbedLabel, normaliseEmbed, saveEmbed } from '../../src/embed-design.js';
import { COMPASS, faceTowards, faceWords, sideFaces } from '../../src/embed-face.js';
import { BARS } from '../../src/rebar-sizes.js';
import { GROUP_BY, TRUCK_M3, embedConcrete, linesOf, rowOut, tabulate } from '../../src/takeoff-design.js';
import { EXISTING, existingColour, existingLevels, existingShape, nextExistingLabel, normaliseExisting, rectangleOutline, saveExisting } from '../../src/existing-design.js';
import { EXTRUDE, nextExtrudeLabel, normaliseExtrude, saveExtrude } from '../../src/extrude-design.js';
import { mirrorEdges, mirrorOwnPoints, mirrorPlacement, offsetOutline, rotatePlacement } from '../../src/precision.js';
import { checksOut, concreteSources, existingAfter, existingArgs, existingMore, existingTail, extrudeChecks, extrudeEditValue, extrudeMaker, extrudeOut, extrudeShapeOn, fromLayers, shapeTools, solidEditChecks, tags as existingTags } from './mcp-shapes.js';

// World Drive Build's MCP server (worlddrive.app/mcp, docs/build.md): Claude (or any MCP client)
// connected to someone's World Drive account through OAuth (oauth.js) lays out their construction
// sites: finds a site by address, makes a project there, looks at it from above (view_site: Google's
// satellite imagery with a metre grid and what's placed drawn on, site-view.js), looks up the
// library (build-catalog.json, npm run make-build-catalog: every item with its real size, and the
// sets) and places equipment, sets, rows, flatten areas, laydown areas, stockpiles, trenches,
// manholes, concrete pours (footings, walls, slabs and columns with their forms and bars) and markups
// (dimensions, arrows and notes), moves and removes them, and shares the project. Projects are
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
// The Show panel's rows (cad-layers.js showRowOf), from the catalogue as the editor works them out
// from its library: a row of library items (rows.js) goes in its item's category.
const SHOW_ROWS = rowCategories( CATALOG.items );
const rowItemOf = item => item.kind === 'row' ? item.params?.item ?? null : null;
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
// add_concrete's elements: the kind each is, and what each takes besides project_id, element and
// version.
const POUR_KINDS = { 'strip-footing': FOOTING, 'pad-footing': FOOTING, wall: WALL, slab: SLAB, column: COLUMN };
const POUR_ELEMENTS = Object.keys( POUR_KINDS );

// Pours, extruded pours, existing work and anchor rods are named by their labels (on, against, the
// takeoff's rows, the editor's P panels), so a label is one item's alone, whatever its case: one
// already used is refused, as a section's is. labelsIn: those used, for the next free one.
const LABELLED = new Set( [ FOOTING, WALL, SLAB, COLUMN, EXTRUDE, EXISTING, EMBED ] );
const labelsIn = layout => layout.items.filter( item => LABELLED.has( item.kind ) ).map( item => item.params?.label );
function labelFree( layout, label ) {

	const want = String( label ?? '' ).trim().toLowerCase();
	const at = want ? layout.items.findIndex( item => LABELLED.has( item.kind ) && String( item.params?.label ?? '' ).trim().toLowerCase() === want ) : - 1;
	if ( at >= 0 ) throw new ToolError( `label: there's a ${ layout.items[ at ].params.label } already (index ${ at }): give another label, or leave it out for the next free one` );
	return label;

}
const POUR_SHARED = [ 'label', 'fc', 'exposure', 'code', 'bars', 'status', 'against', 'against_faces', 'against_item', 'dowels', 'pour', 'grout', 'top' ];
// What an existing or demo pour doesn't take: it has no forms, bars or pour.
const POUR_NOT_EXISTING = [ 'against', 'against_faces', 'against_item', 'dowels', 'grout', 'bars', 'forms', 'tie', 'stud', 'waler', 'surface', 'support', 'beams', 'reshores', 'buggies', 'rate', 'temp', 'cement', 'placement' ];
const POUR_PLACED = [ 'rate', 'temp', 'cement', 'placement' ];
const POUR_TAKES = {
	'strip-footing': [ 'points', 'loop', 'width', 'depth', 'bottom', 'on', 'forms', 'surface', ...POUR_PLACED ],
	'pad-footing': [ 'east', 'north', 'heading', 'width', 'length', 'depth', 'bottom', 'on', 'forms', 'surface', ...POUR_PLACED ],
	wall: [ 'points', 'loop', 'thickness', 'height', 'bottom', 'on', 'forms', 'tie', 'stud', 'waler', 'surface', ...POUR_PLACED ],
	slab: [ 'points', 'thickness', 'soffit', 'soffit_height', 'support', 'beams', 'reshores', 'buggies' ],
	column: [ 'east', 'north', 'heading', 'section', 'width', 'length', 'diameter', 'height', 'bottom', 'on', 'forms', 'surface', ...POUR_PLACED ],
};
// The forms each element takes, as add_concrete names them.
const POUR_FORMS = { 'strip-footing': Object.values( FOOTING_FORMS ), 'pad-footing': Object.values( FOOTING_FORMS ), wall: Object.values( WALL_FORMS ), column: [ ...Object.values( COLUMN_FORMS( 'square' ) ), ...Object.values( COLUMN_FORMS( 'round' ) ) ] };
// What each element's bars object takes.
const POUR_BARS = { 'strip-footing': [ 'size', 'count', 'top_count', 'cross' ], 'pad-footing': [ 'size', 'spacing', 'top_spacing' ], wall: [ 'vertical', 'horizontal', 'curtains', 'dowels' ], slab: [ 'bottom', 'top' ], column: [ 'size', 'count', 'ties', 'lap_above' ] };
// How faces are numbered, said in add_concrete's description and its refusals.
const FACES_HELP = 'A pad\'s or column\'s: 1 front (the way its heading faces), 2 right, 3 back, 4 left, clockwise seen from above (heading 0: 1 north, 2 east, 3 south, 4 west); a wall\'s or strip\'s round its outline: its right side leg by leg (looking from its first point to its last), its far end, its left side back, its near end; a slab\'s edges in order round it';
// Said in every add_concrete reply: what the figures are, and aren't.
const CONCRETE_AID = 'A planning aid, not a design: nothing here sizes a footing, wall, slab or column for its loads. Forms and shores are laid out from typical capacities and the standard three-span checks; the formwork and falsework actually built are to a professional engineer\'s design where WorkSafeBC Part 20 and CSA S269.1 require one, and the reinforcement is the structural engineer\'s: this only checks how it\'s detailed.';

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
		case 'tools/list': return reply( { tools: TOOLS.map( ( { run, phased, ...tool } ) => tool ) } );
		case 'tools/call': return reply( await call( context, params ) );
		default: return rpcError( id, - 32601, `No method ${ method }` );

	}

}

const INSTRUCTIONS = `World Drive Build lays out construction sites on a 3D map of anywhere (worlddrive.app/build). Start with find_site for the address, then create_project there (or list_projects / get_project for one already made). Positions are metres east and north of the project's site point; a heading is degrees clockwise from north, the way an item's front faces. Before laying anything out, look at the site with view_site: a satellite picture, north up, with a grid in metres east and north of the site point, so you can see the roads, buildings, trees and open ground and read positions off it; look again afterwards to check what you placed (it's drawn on, numbered by index). Look sizes up with search_library before laying things out so they fit (a site office trailer is about 12 x 5 m, a 20 t excavator about 10 x 3 m, a tri-tri about 22 m long). With no address (or when the person wants no map), create_project with blank: true makes a blank site instead: plain ground with a metre grid, north up, flat or on a gentle slope, with no map at all; view_site then shows its grid and what's placed. Give the person the editor link at the end: they see it in 3D there. Levels are metres above the site point (level 0: on the map, the ground at the site point; on a blank site, its ground there); with the project's datum set (set_datum), get_project gives each as an EL too (bottom_el...) and every level argument X also takes X_el, a geodetic EL.`;

// --- tools ------------------------------------------------------------------------------------

const point = { east: { type: 'number', description: 'Metres east of the site point (negative: west)' }, north: { type: 'number', description: 'Metres north of the site point (negative: south)' } };
const heading = { heading: { type: 'number', description: 'Degrees clockwise from north that its front faces (0 north, 90 east)', default: 0 } };
const project = { project_id: { type: 'string', description: 'The project\'s id (create_project, list_projects)' } };
const version = { version: { type: 'number', description: 'The project\'s version the indexes are from: get_project\'s, or the one the last change gave' } };
// What's placed in construction phases (set_phases, src/phases.js): { from, to }, a name or number
// each, or one name or number for just that phase.
const PHASES_ARG = { type: [ 'object', 'string', 'number', 'null' ], properties: { from: { type: [ 'string', 'number' ], description: 'The first phase it\'s in: its name or number. Left out: from the first' }, to: { type: [ 'string', 'number' ], description: 'The last phase it\'s in. Left out: to the last' } }, description: 'The construction phases it\'s in (set_phases makes them): { from, to } by name or number (1 for the first), or one name or number for just that phase. Left out: every phase' };

const TOOLS = [
	{
		name: 'find_site', title: 'Find a site', description: 'Look up an address, town or landmark: its places, each with lat and lon for create_project.',
		inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'e.g. "1200 Main St, Vancouver"' } }, required: [ 'query' ] },
		annotations: { readOnlyHint: true }, run: findSite,
	},
	{
		name: 'create_project', title: 'Make a project', description: 'Make a new, empty project at a site (place, lat and lon from find_site), or with blank: true on a blank site: no map at all, plain ground with a metre grid and north up, flat or falling `slope` % toward `toward` (no place, lat or lon then). Returns its id and the editor link.',
		inputSchema: { type: 'object', properties: { name: { type: 'string' }, place: { type: 'string', description: 'The site\'s name as people know it, e.g. "1200 Main St" (not for a blank site)' }, lat: { type: 'number' }, lon: { type: 'number' }, datum: { type: 'number', description: 'the site point\'s geodetic elevation (m): levels are then also given and taken as EL (set_datum changes it)' }, datum_el: { type: 'number', description: 'the same as datum' }, blank: { type: 'boolean', default: false, description: 'a blank site with no map, instead of a place' }, slope: { type: 'number', minimum: 0, maximum: MAX_SLOPE, default: 0, description: '% the blank site\'s ground falls (0 flat)' }, toward: { type: 'number', minimum: 0, maximum: 359, default: 0, description: 'degrees clockwise from north the blank site\'s ground falls toward (90 east)' } }, required: [ 'name' ] },
		run: createProject,
	},
	{
		name: 'set_datum', title: 'Set the datum', description: 'Set (or clear, with el null) the project\'s datum: the geodetic elevation of its site point (level 0, what every level here is measured from). With one set, get_project gives each level\'s EL beside it (bottom_el, top_el...), every level argument X also takes X_el (an EL: X = X_el - datum), and the editor\'s panels and sections read in EL.',
		inputSchema: { type: 'object', properties: { ...project, el: { type: [ 'number', 'null' ], description: 'm, the site point\'s EL; null clears it' } }, required: [ 'project_id', 'el' ] },
		run: setDatum,
	},
	{
		name: 'list_projects', title: 'Your projects', description: 'The account\'s projects: id, name, site and when each was saved.',
		inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true }, run: listProjects,
	},
	{
		name: 'get_project', title: 'What\'s in a project', description: 'Everything placed in a project, each with its index (for move_item and remove_items), what it is, where and which way it faces, and its size, and locked: true on those the person locked in the editor (move_item and remove_items leave them be); layer: the drawing layer each is on, by name, with the project\'s layers listed (shown or off, locked or not: move_item and remove_items leave what\'s on a locked layer be too); and the project\'s version, which move_item and remove_items take so they don\'t act on indexes that have changed since. With construction phases (set_phases), phases lists them in order and each item in some has phases: { from, to } by name (from alone: from that phase on; to alone: up to it; none: every phase). A CAD drawing the person imported in the editor (an AutoCAD DXF laid over the site: item cad-underlay) is listed with underlay: its file, units, base point (the drawing\'s x, y at east, north), rotation, whether it\'s draped on the ground or flat at a level, its extents on the site (metres east and north) and its layers (lines, texts, shown or off, locked) rather than its linework; view_site draws it. An image laid over the site (item image-underlay: a site plan, a scan, an aerial photo) is listed with image: its file, width and height on the ground, pixels, metres a pixel, middle, rotation, opacity, elevation and extents, not the picture; view_site draws its outline.',
		inputSchema: { type: 'object', properties: { ...project }, required: [ 'project_id' ] }, annotations: { readOnlyHint: true }, run: getProject,
	},
	{
		name: 'view_site', title: 'Look at the site', description: `A top-down satellite picture of the project's site (Google's imagery), north up, ${ VIEW_PIXELS } px square: a grid every few metres labelled in metres east (along the top, E+20) and north (down the left, N+20) of the site point (a red cross), and everything placed drawn on as its footprint, numbered with its get_project index (equipment yellow, with a tick to its front; flatten areas cyan; laydown areas their own colour; stockpiles orange; trenches an orange line along their path; manholes grey; concrete pours light grey, existing ones darker, demo red; existing structures their colour, demo red; markups their colour; section lines red and dashed, A-A; an imported CAD drawing as its linework in its layers' colours, those shown). Look before laying out, to see roads, buildings, trees, parking and open ground and to read positions for place_items off the grid, and again after, to check. The imagery can be a few years old. Each look is one of the plan's map views this month. A blank site (no map) is its plain ground with the grid instead, and isn't a map view.`,
		inputSchema: { type: 'object', properties: { ...project, size: { type: 'number', minimum: 20, maximum: 2000, default: 150, description: 'Metres across (and up and down): 150 for a building lot, 400 or more for the streets round it' }, east: { type: 'number', description: 'The middle, metres east of the site point (default 0)' }, north: { type: 'number', description: 'The middle, metres north of the site point (default 0)' }, phase: { type: [ 'string', 'number' ], description: 'A construction phase (set_phases), by name or number: only what\'s in it is drawn. Default: everything' } }, required: [ 'project_id' ] },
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
		name: 'add_concrete', title: 'Place a concrete pour', description: `A concrete pour drawn at real size with the forms a crew would build for it and the bars a rodbuster would place in it, as the editor's Footing, Wall, Slab and Column tools make them. element: strip-footing (along points, 2 to 50, loop: true to close it; 0.6 m wide, 0.3 m deep unless width and depth are given; forms lumber (side boards on stakes, to 0.6 m deep), ply (a short wall form) or earth (cast against it); bars { size, count, top_count, cross: { size, spacing } }, 2-15M along its bottom by default), pad-footing (east, north, heading; width across, length along, depth; 1.5 × 1.5 × 0.3 m; forms as a strip's; bars { size, spacing, top_spacing }, a 15M mat at 0.3 m each way), wall (along points, loop: true to close it; 0.2 m thick, 2.4 m tall; forms job-built (Plyform, 2x4 or 2x6 studs, doubled walers, ties: snap 10.0 kN, snap-heavy 14.9, coil 26.7, she-bolt 40.0, spaced from the concrete's pressure by ACI 347), hand-set (aluminium panels rated 50 kPa) or gang (crane-set panels rated 80 kPa), a panel past its rating flagged with the fastest pour it takes; on: the get_project index of the strip or pad footing it stands on (its path within it; needs version), dowelled into it; bars { vertical: { size, spacing }, horizontal: { size, spacing }, curtains: 1 or 2, dowels }, 15M at 0.4 m both ways, two curtains over 210 mm thick), slab (a suspended slab round points, 3 to 50, no edges crossing; 200 mm thick, its soffit soffit_height m over the ground (3) or at a soffit level; support post-shores (steel, 20 kN), alu-shores (45 kN), frames (22 kN a leg) or on-grade, under aluminium or timber (H20) joists and stringers, reshores 0 to 3 levels below, buggies for motorized buggies' heavier live load; bars { bottom: { size, spacing }, top: { size, spacing } }, a 15M bottom mat at 0.3 m) or column (east, north, heading; section square, rect or round; 400 mm square, 3 m tall; width (and length for rect) or diameter; forms job-built (ply with column clamps) or steel for square and rect, tube (fibre, Sonotube-type) or steel-round for round; on: a pad footing's index; bars { size, count, ties: { size, spacing, type: ties or spiral }, lap_above (true: lapped for the next lift even under grout or anchor rods, false: stopped under its top; left out, lapped unless grout or rods are on it) }, 8-25M with 10M ties at the most the code allows). Every element takes label (F1, W1, S1, C1... in turn unless given), fc (MPa: ${ Object.values( FC ).join( ', ' ) }), exposure (CSA A23.1: ${ Object.keys( EXPOSURES ).join( ', ' ) }), code (csa: metric bars 10M to 55M by CSA A23.1/A23.3, or aci: #3 to #18 by ACI 318; sizes in the other system are refused), bottom (m above the site point, else on the ground under it; a slab's is soffit), and for walls, columns and ply footings the pour: rate (m/h), temp (°C), cement and placement. Existing work: status existing or demo (drawn for reference or to remove: no forms, bars or order); on also takes an existing structure (add_existing) or existing pour, for any element but a slab; against_faces: faces cast against existing work or the earth, no forms there (${ FACES_HELP }); against_item: the get_project index (or indexes) of existing work it's cast against: the faces lying on each (within 25 mm, sharing height), formed above or below it (needs version); against: either (a bare number is an index with version, else a face). top (or top_el) instead of height (a wall's, column's), depth (a footing's) or thickness (a slab's, over its soffit level). dowels: { size, count or spacing, embed, projection, into (an index: existing work, drilled and epoxied; or the new footing it stands on, cast in), adhesive (${ Object.keys( ADHESIVES ).join( ', ' ) }), face ('top' or face numbers) }: hole, embedment, edge distance, spacing and adhesive cartridges (typical, verify with the maker). pour: a pour group ('Pour 1') for takeoff's trucks. grout: { thickness (m), type: non-shrink } on its top. The reply: the concrete to order (m³, yd³), form contact (faces cast against and formed, with their compass directions), the forms or shoring on level ground, the rebar by size, the dowels and adhesive, grout, and the checks; the editor has the bar list. ${ CONCRETE_AID }`,
		inputSchema: { type: 'object', properties: {
			...project,
			element: { type: 'string', enum: POUR_ELEMENTS },
			points: { type: 'array', minItems: MIN_PATH, maxItems: MAX_POINTS, description: 'a strip footing\'s or wall\'s centreline, or a slab\'s outline (3 or more), metres east and north of the site point', items: { type: 'object', properties: { east: { type: 'number' }, north: { type: 'number' } }, required: [ 'east', 'north' ] } },
			loop: { type: 'boolean', default: false, description: 'a strip footing or wall: its last point back to its first' },
			...point, ...heading,
			label: { type: 'string', maxLength: 12 },
			width: { type: 'number', minimum: 0.15, maximum: 10, description: 'm: a footing\'s across, a column\'s side' },
			length: { type: 'number', minimum: 0.15, maximum: 20, description: 'm: a pad\'s along, a rect column\'s other side' },
			depth: { type: 'number', minimum: 0.1, maximum: 3, description: 'm, a footing\'s' },
			thickness: { type: 'number', minimum: 0.075, maximum: 1.5, description: 'm, a wall\'s or slab\'s' },
			height: { type: 'number', minimum: 0.3, maximum: 15, description: 'm, a wall\'s or column\'s' },
			diameter: { type: 'number', minimum: 0.15, maximum: 3, description: 'm, a round column\'s' },
			section: { type: 'string', enum: Object.values( COLUMN_SECTIONS ), default: 'square' },
			bottom: { type: 'number', description: 'm above the site point; omitted, it stands on the ground under it' },
			soffit: { type: 'number', description: 'm above the site point, a slab\'s underside' },
			soffit_height: { type: 'number', minimum: 0.5, maximum: 30, default: 3, description: 'm, a slab\'s underside over the ground' },
			on: { type: 'number', description: 'get_project index of the footing a wall or column stands on; needs version' },
			forms: { type: 'string', enum: [ ...new Set( Object.values( POUR_FORMS ).flat() ) ] },
			tie: { type: 'string', enum: Object.values( TIE_OPTIONS ), default: 'snap' },
			stud: { type: 'string', enum: [ '2x4', '2x6' ], default: '2x4' },
			waler: { type: 'string', enum: [ '2x4', '2x6' ], default: '2x4', description: 'doubled' },
			surface: { type: 'string', enum: Object.keys( DEFLECTION ), description: 'the surface job-built forms leave, its class setting how far they may deflect: A-B (exposed, L/360; a wall\'s and column\'s) or C (buried or covered, L/270; a footing\'s)' },
			support: { type: 'string', enum: Object.values( SLAB_SUPPORTS ), default: 'post-shores' },
			beams: { type: 'string', enum: [ 'aluminium', 'timber' ], default: 'aluminium' },
			reshores: { type: 'number', minimum: 0, maximum: 3, default: 0 },
			buggies: { type: 'boolean', default: false },
			rate: { type: 'number', minimum: 0.1, maximum: 10, default: 1.5, description: 'm/h, the rise of the concrete in the form' },
			temp: { type: 'number', minimum: - 10, maximum: 40, default: 10, description: '°C, the concrete as placed' },
			cement: { type: 'string', enum: Object.values( CEMENTS ), default: 'gu' },
			placement: { type: 'string', enum: Object.values( PLACEMENTS ), description: 'top, or full-head (SCC, pumped from the bottom, slump over 175 mm, deep vibration); a column\'s is full-head' },
			fc: { type: 'number', enum: Object.values( FC ), description: 'MPa; 25, a slab\'s or column\'s 30' },
			exposure: { type: 'string', enum: Object.keys( EXPOSURES ), description: 'CSA A23.1 class: N; a wall F-2' },
			code: { type: 'string', enum: [ 'csa', 'aci' ], default: 'csa' },
			bars: { type: 'object', description: 'the element\'s bars, as the description gives them; sizes in the code\'s system (15M or #5)' },
			against_faces: { anyOf: [ { type: 'array', items: { type: 'number' } }, { type: 'number' }, { type: 'string' } ], description: `faces cast against (no forms there): [ 2, 4 ], 3, "2,4" or 'all'. ${ FACES_HELP }` },
			against_item: { anyOf: [ { type: 'number' }, { type: 'array', items: { type: 'number' } }, { type: 'string' } ], description: 'get_project index (or [ indexes ]) of existing work it\'s cast against: forms off the faces touching each, over the height they share; needs version' },
			against: { anyOf: [ { type: 'array', items: { type: 'number' } }, { type: 'number' }, { type: 'string' } ], description: 'against_faces or against_item in one (kept for older clients): a bare number is an item index when version is given, else a face' },
			top: { type: 'number', description: 'm above the site point, its top: instead of height (wall, column), depth (footing) or thickness (slab, over its soffit); measured from bottom, soffit or what it stands on' },
			dowels: { type: 'object', description: 'dowels into what it stands on or is cast against: { size, count | spacing (m), embed (m), projection (m), into (get_project index; needs version), adhesive, face (\'top\' or face numbers) }' },
			pour: { type: 'string', maxLength: 24, description: 'the pour it goes in (\'Pour 1\'): takeoff groups by it, trucks per pour' },
			grout: { type: 'object', description: '{ thickness (m, 0.005 to 0.2), type: \'non-shrink\' } on its top' },
			status: { type: 'string', enum: Object.values( STATUSES ), default: 'new', description: 'new (to pour), existing (in place: drawn hatched grey) or demo (to remove: drawn red); existing and demo have no forms, bars, pour or order' },
			...version,
		}, required: [ 'project_id', 'element' ] },
		run: addConcrete,
	},
	{
		name: 'add_existing', title: 'Add an existing structure', description: 'Something already on site that new work stands on, is cast against or is dowelled into (an old foundation, a wall, a pedestal), or that comes out: an outline (points, 3 to 50 corners; or a rectangle: east, north, width, length, heading) extruded between its bottom and its top (m above the site point; bottom and top, bottom and height, or top and height; with none, 1 m tall on the ground). status existing (drawn hatched grey, or colour) or demo (to be demolished, drawn red: the reply gives the volume to break out). Labelled E1, E2... unless label is given. add_concrete\'s on and against take its index.',
		inputSchema: { type: 'object', properties: {
			...project,
			points: { type: 'array', minItems: MIN_POINTS, maxItems: MAX_POINTS, description: 'its outline, corner by corner, metres east and north of the site point', items: { type: 'object', properties: { east: { type: 'number' }, north: { type: 'number' } }, required: [ 'east', 'north' ] } },
			...point, ...heading,
			width: { type: 'number', minimum: 0.05, maximum: 500, description: 'm across (a rectangle)' },
			length: { type: 'number', minimum: 0.05, maximum: 500, description: 'm along (a rectangle)' },
			bottom: { type: 'number', description: 'm above the site point' },
			top: { type: 'number', description: 'm above the site point' },
			height: { type: 'number', minimum: 0.05, maximum: 100, description: 'm, its top over its bottom' },
			label: { type: 'string', maxLength: 24 },
			colour: { type: 'string', description: '#rrggbb (existing only)' },
			status: { type: 'string', enum: [ 'existing', 'demo' ], default: 'existing' },
		}, required: [ 'project_id' ] },
		run: addExisting,
	},
	{
		name: 'add_embed', title: 'Set anchor rods', description: 'Anchor rods (and their base plate, sleeves and template) set into a pour or existing concrete, drawn at real size: into (a get_project index; needs version) at its top, centred on it unless east and north are given, turned with it unless heading is; or at east, north and a top level. A bolt circle (diameter, count; the first rod on its front, clockwise) or a grid (rows × cols at spacing). install: cast-in (into new concrete, the default there: a heavy hex nut and plate washer on each embedded end, a template) or post-installed (drilled and bonded once it has hardened, the default into existing work, which also gets a GPR scan: rods threaded full length, holes (diameter, depth), adhesive a hole and in all in the adhesive\'s cartridges (HIT-RE500 V3 500 mL, HIT-HY200 330 mL, epoxy: generic 600 mL), its cure time, and into new concrete its least age, 21 days unless the maker approves earlier). The reply: the rod list (mark, size, length = embed + projection + a nut allowance, count), nuts and washers, sleeves, template, plate grout (bags), holes and adhesive, and the checks (embedment, edge distance, spacing: typical values to verify, ACI 318 Ch. 17 / CSA A23.3 Annex D; the anchors\' design is the engineer\'s). Labelled AR1, AR2... unless label is given. In a side face instead of the top (an embed plate on a wall\'s or block\'s side, its rods level, straight into it): face (with into): its number (round each tier\'s outline from its first point, the bottom tier first, as an extruded pour\'s faces are numbered) or north, east, south or west (the outermost facing that way at the plate\'s level); the plate\'s middle below m under the concrete\'s top (or at level / level_el), along m right of the face\'s middle seen from outside, the pattern turned turn degrees clockwise in the face (a grid\'s across runs along the face, its along up it). bars: { per_rod, size, length }: straight bars beside each rod within 50 mm of it (anchor reinforcement), counted with the rods and in the takeoff\'s rebar.',
		inputSchema: { type: 'object', properties: {
			...project, ...version,
			into: { type: 'number', description: 'get_project index of the pour or existing structure they go into (needs version)' },
			...point, ...heading,
			top: { type: 'number', description: 'm above the site point, the concrete\'s top they stand out of (without into)' },
			size: { type: 'string', enum: Object.keys( ROD_SIZES ), default: '3/4"' },
			pattern: { type: 'string', enum: EMBED_PATTERNS, default: 'circle' },
			diameter: { type: 'number', minimum: 0.05, maximum: 5, default: 0.3, description: 'm, a bolt circle\'s' },
			count: { type: 'number', minimum: 1, maximum: 64, default: 4, description: 'rods in a bolt circle' },
			rows: { type: 'number', minimum: 1, maximum: 20, default: 2 },
			cols: { type: 'number', minimum: 1, maximum: 20, default: 2 },
			spacing: { anyOf: [ { type: 'number' }, { type: 'array', items: { type: 'number' } } ], description: 'm a grid\'s rods apart: one figure, or [ across, along ]' },
			projection: { type: 'number', minimum: 0.01, maximum: 2, default: 0.15, description: 'm out of the concrete (through grout and plate)' },
			embed: { type: 'number', minimum: 0.03, maximum: 3, default: 0.3, description: 'm into the concrete' },
			sleeves: { type: 'object', description: '{ diameter (m), length (m) }: sleeves round the rods\' tops' },
			template: { type: 'boolean', default: true },
			plate: { type: 'object', description: '{ width, length, thickness } (m): the base plate' },
			grout: { anyOf: [ { type: 'object' }, { type: 'number' } ], description: '{ thickness (m), type: non-shrink } under the plate' },
			label: { type: 'string', maxLength: 12 },
			install: { type: 'string', enum: [ 'cast-in', 'post-installed' ], description: 'left out: cast into new concrete, post-installed into existing' },
			adhesive: { type: 'string', description: `post-installed rods' adhesive: ${ Object.keys( ADHESIVES ).join( ', ' ) } (epoxy, a generic one, unless given; named alone into new concrete, they're post-installed)` },
			face: { type: [ 'number', 'string' ], description: 'with into: the side face they go in, its number or north, east, south or west (left out: its top)' },
			below: { type: 'number', minimum: 0, maximum: 100, description: 'm from the concrete\'s top down to the plate\'s middle, in a side face (default 0.3)' },
			level: { type: 'number', description: 'm above the site point: the plate\'s middle, in a side face (instead of below)' },
			level_el: { type: 'number', description: 'level as a geodetic EL (needs the project\'s datum)' },
			along: { type: 'number', description: 'm right of the face\'s middle (seen from outside; negative: left), in a side face' },
			turn: { type: 'number', minimum: - 180, maximum: 180, description: 'degrees the pattern is turned clockwise in the face, seen from outside' },
			bars: { type: 'object', description: '{ per_rod (1-4), size (e.g. 20M), length (m, default 1) }: straight bars beside each rod, within 50 mm of it' },
		}, required: [ 'project_id' ] },
		run: addEmbed,
	},
	{
		name: 'add_concrete_batch', title: 'Place several pours', description: 'Several add_concrete elements in one change: each as add_concrete takes it (without project_id), checked in turn, all placed or none, saved once. An element can name one placed before it in the batch as "$0", "$1"... (its place in elements) in on, against_item and dowels.into. element: embed is add_embed\'s anchor rods (its arguments; into: "$n" or an index), placed in the same change. The reply: each one\'s index and add_concrete\'s reply, then their takeoff together. version: needed where an element names an index from get_project.',
		inputSchema: { type: 'object', properties: { ...project, ...version, elements: { type: 'array', minItems: 1, maxItems: 50, items: { type: 'object' }, description: 'add_concrete arguments, each with its element; or element: embed with add_embed\'s' } }, required: [ 'project_id', 'elements' ] },
		run: addConcreteBatch,
	},
	{
		name: 'takeoff', title: 'Takeoff', description: `The project's quantities in one table, as the editor works them out: concrete (m³ neat, m³ and yd³ to order, waste), mixer trucks (each group's order over truck_m3, ${ TRUCK_M3 } m³ for the library's 10 yd³ truck), form contact, rebar by size (kg), demo (m³, t at 2.4 t/m³), dowels (count, holes drilled, adhesive cartridges), anchor rods (by size and length), grout (m³, bags). group_by status (new, demo), label (each pour) or pour (each pour's pour group). As JSON and as CSV text.`,
		inputSchema: { type: 'object', properties: { ...project, group_by: { type: 'string', enum: GROUP_BY, default: 'status' }, truck_m3: { type: 'number', minimum: 1, maximum: 15, default: TRUCK_M3, description: 'a mixer truck\'s load (m³): 7.65 for 10 yd³, 8...' } }, required: [ 'project_id' ] },
		annotations: { readOnlyHint: true }, run: takeoffOf,
	},
	{
		name: 'add_markup', title: 'Add a markup', description: 'Mark up the site as on a drawing: a dimension (a measured line between two points, labelled with its length on plan in metres: aligned along the two points, or linear, measuring only east-west or north-south as AutoCAD\'s DIMLINEAR, with measures; or with height: true the difference in height between them; ticks or closed arrows at its ends), an arrow (a leader: from the point called out, where the arrowhead is, to where its words sit), a note (a callout pinned to a spot: red for a hazard, amber for caution, blue for information), or drafting, as a CAD program\'s basic drawing commands: a line (two ends), a polyline (its points, 2 or more; closed: true joins the last to the first, a polygon, its area worked out), an arc (AutoCAD\'s three-point arc: its start, a point on it, its end), a circle (its centre and a point on it) or a rectangle (two opposite corners; its sides east-west and north-south), each thin, medium or thick (weight) and solid or dashed (style), with label: true writing its length (a closed one\'s area, a rectangle\'s sides, a circle\'s radius) on it. Points are metres east and north of the site point, and up (m above the site point, as the editor\'s "up") if given for every point; without up the markup sits on the ground. Returns the markup as stored (get_project lists it; remove_items takes it away).',
		inputSchema: { type: 'object', properties: { ...project, kind: { type: 'string', enum: MARKUP_KINDS }, points: { type: 'array', minItems: 1, maxItems: MAX_MARKUP_POINTS, items: { type: 'object', properties: { east: { type: 'number' }, north: { type: 'number' }, up: { type: 'number', description: 'm above the site point (optional; all or none)' } }, required: [ 'east', 'north' ] }, description: 'dimension: [ A, B ]; arrow: [ the point called out, where the words go ]; note: [ the spot ]; line: [ one end, the other ]; polyline: its points in order (2 or more); arc: [ start, a point on it, end ]; circle: [ centre, a point on it ]; rectangle: [ a corner, the opposite corner ]' }, text: { type: 'string', maxLength: MARKUP_TEXT, description: 'the arrow\'s or note\'s words (a note needs some)' }, colour: { type: 'string', enum: MARKUP_COLOURS, description: 'red (hazard), amber (caution), blue (info), green, white. Default: white for a dimension and for drafting, red for an arrow, blue for a note' }, height: { type: 'boolean', default: false, description: 'a dimension measuring the difference in height between its points (both need up)' }, offset: { type: 'number', minimum: - MARKUP_OFFSET, maximum: MARKUP_OFFSET, default: 0, description: 'm a dimension\'s line is drawn to the left of A -> B (negative: to the right), with extension lines back to the points; for a linear one, m north (east-west) or east (north-south) of the points\' middle' }, measures: { type: 'string', enum: MARKUP_MEASURES, default: 'aligned', description: 'a dimension: aligned (the distance between its points on plan), or linear: east-west or north-south only' }, ends: { type: 'string', enum: MARKUP_ENDS, default: 'ticks', description: 'a dimension\'s ends: architectural ticks or closed arrows' }, closed: { type: 'boolean', default: false, description: 'a polyline (3 points or more): its last point joins its first, a polygon' }, weight: { type: 'string', enum: MARKUP_WEIGHTS, default: 'medium', description: 'a line, polyline, arc, circle or rectangle: how heavy its line is' }, style: { type: 'string', enum: MARKUP_STYLES, default: 'solid', description: 'a line, polyline, arc, circle or rectangle: solid or dashed' }, label: { type: 'boolean', default: false, description: 'a line, polyline, arc, circle or rectangle: write its length on it (a closed polyline\'s area, a rectangle\'s sides, a circle\'s radius)' } }, required: [ 'project_id', 'kind', 'points' ] },
		run: addMarkup,
	},
	{
		name: 'add_section', title: 'Cut a section', description: 'A section line (A-A, B-B... in turn unless label is given) from a to b, looking left or right of a -> b (left: the default), as the editor\'s Section tool draws one: its drawing, to scale, is in the editor (its P panel\'s Open section), cutting the ground, pits, trenches, manholes, concrete pours and existing structures, levels in EL with a datum. The reply says what it cuts; get_project lists it under sections.',
		inputSchema: { type: 'object', properties: {
			...project,
			a: { type: 'object', properties: { east: { type: 'number' }, north: { type: 'number' } }, required: [ 'east', 'north' ], description: 'where it starts, metres east and north of the site point' },
			b: { type: 'object', properties: { east: { type: 'number' }, north: { type: 'number' } }, required: [ 'east', 'north' ], description: 'where it ends' },
			looks: { type: 'string', enum: [ 'left', 'right' ], default: 'left', description: 'which side of a -> b it looks toward' },
			label: { type: 'string', description: 'its letter, A to ZZZ' },
			below: { type: 'number', minimum: 0.5, maximum: 20, default: 2, description: 'm the drawing goes under the deepest thing it cuts' },
		}, required: [ 'project_id', 'a', 'b' ] },
		run: addSection,
	},
	{
		name: 'move_item', title: 'Move an item', description: 'Move or turn something already placed (its index from get_project), or change its construction phases (phases: { from, to } by name or number, null for every phase; set_phases). Anchor rods set in it, and the columns and walls standing on a footing, move and turn with it. Not one that\'s locked: the person unlocks it in the editor first.',
		inputSchema: { type: 'object', properties: { ...project, ...version, index: { type: 'number' }, east: { type: 'number' }, north: { type: 'number' }, heading: { type: 'number' }, phases: PHASES_ARG }, required: [ 'project_id', 'version', 'index' ] },
		run: moveItem,
	},
	{
		name: 'transform_items', title: 'Move, turn, mirror, copy or offset', description: `CAD's edit commands for things already placed (indexes from get_project), with what's set in them or stands on them going with them, as in the editor's Precise tools. op: move (by: { east, north } m, from where each is), rotate (angle: degrees clockwise, minus for anticlockwise, about: { east, north }, the middle of them all unless given), mirror (line: two points { east, north } it's mirrored in; an outline (a pour's, an existing structure's, a pit's) is mirrored point by point, a library model turned to match; one whose faces are numbered for what's cast against them, set in them or bulkheads is refused, its faces would be others) or offset (one outline, a slab's, an extruded pour's, an existing structure's, a pit's or a flatten area's, or a rectangle's, moved out by distance m all round, minus: in). copies: 0 (the default) changes them where they are; 1 or more leaves them and makes that many copies, each the change again from the last: a move's a row (copies at by, 2 x by...), a rotate's a ring round the point (angle between each), a mirror's or an offset's one copy. Copies get the next free labels. Up to 50 copies; ${ PER_CALL } things made at most. Not those locked in the editor, unless copied.`,
		inputSchema: { type: 'object', properties: { ...project, ...version, indexes: { type: 'array', items: { type: 'number' } }, op: { type: 'string', enum: [ 'move', 'rotate', 'mirror', 'offset' ] }, by: { type: 'object', properties: { east: { type: 'number' }, north: { type: 'number' } } }, angle: { type: 'number' }, about: { type: 'object', properties: { east: { type: 'number' }, north: { type: 'number' } } }, line: { type: 'array', items: { type: 'object', properties: { east: { type: 'number' }, north: { type: 'number' } } }, minItems: 2, maxItems: 2 }, distance: { type: 'number' }, copies: { type: 'number' } }, required: [ 'project_id', 'version', 'indexes', 'op' ] },
		run: transformItems,
	},
	{
		name: 'edit_item', title: 'Edit an item in place', description: 'Change an item\'s settings where it is, keeping it (its index, its id, what\'s set in it or stands on it, its phases and layer) rather than removing and adding it again: a concrete pour (footing, wall, slab, column), an extruded pour, an existing structure, a trench, a manhole, anchor rods or a section line (its index from get_project). With index alone: its settings as they\'re kept, by name (camelCase, as saved: an extruded pour\'s height, bottom, levelBy, bars { cage, faces, top, bottom, mid, cover }, dowels; a footing\'s width, length, depth...), every one, defaults included. With set: { name: value, ... } those changed, checked and kept within limits as the editor keeps them (the reply says what each became, and any it couldn\'t take as asked); null puts one back to its default. A level set at a level (bottom, soffit) also needs levelBy: \'level\', and on needs levelBy: \'footing\'. points (and steps\' points) as get_project gives them ({ east, north } on the site) or as listed here ([ u, v ] in its own frame, turned with it); an outline it can\'t keep as given (its edges crossing, too few points) is refused. on, dowelInto, a dowel set\'s into and adjacent take get_project\'s index (or the item\'s id or label). An extruded pour\'s bars are merged with those it has (bars: { faces: [...] } changes its face bars and keeps the rest; a part given null takes it away), and its bulkheads take the P panel\'s words ("2 keyway 15M@300 x600; 4"). Anchor rods\' face takes its number or the way it faces (north...). The add tools\' checks are made (labels, tiers that overlap, faces that aren\'t there), and the reply names any new stop or warning, its own or of what stands on it. Faces are numbered from the first point, so new points or steps can make them other faces: the reply names what names them by number, to check. Not one that\'s locked: the person unlocks it in the editor first.',
		inputSchema: { type: 'object', properties: { ...project, ...version, index: { type: 'number' }, set: { type: 'object', description: 'Settings to change, by the names edit_item lists (index alone lists them).' } }, required: [ 'project_id', 'version', 'index' ] },
		run: editItem,
	},
	{
		name: 'remove_items', title: 'Remove items', description: 'Remove things already placed, by their indexes from get_project. Anchor rods set in what goes, and the columns and walls standing on a footing that goes, go with it (the reply names them). Not those that are locked: the person unlocks them in the editor first.',
		inputSchema: { type: 'object', properties: { ...project, ...version, indexes: { type: 'array', items: { type: 'number' } } }, required: [ 'project_id', 'version', 'indexes' ] },
		annotations: { destructiveHint: true }, run: removeItems,
	},
	{
		name: 'set_phases', title: 'Construction phases', description: `The project's construction phases, in order (the editor's Show panel steps through them with B: before, each phase, all): add new ones (after the others), rename them, or remove them, by name or number (1 for the first). Then place_items, place_set, place_row, every add_ tool and import_underlay take phases: { from, to } (a name or number each; from alone is from that phase on, to alone up to it, a single name or number just that one) and move_item changes them; anything given none is in every phase. A phase removed: what was in it keeps the rest of its range (only in it: the next phase). At most ${ MAX_PHASES }.`,
		inputSchema: { type: 'object', properties: { ...project, add: { type: 'array', items: { type: 'string' }, description: 'Names of new phases, in order, after the others ("Demolition", "Bulk excavation")' }, rename: { type: 'array', items: { type: 'object', properties: { phase: { type: [ 'string', 'number' ], description: 'Its name or number' }, name: { type: 'string', description: 'Its new name' } }, required: [ 'phase', 'name' ] } }, remove: { type: 'array', items: { type: [ 'string', 'number' ] }, description: 'Names or numbers of phases to take away' } }, required: [ 'project_id' ] },
		run: setPhases,
	},
	{
		name: 'share_project', title: 'Share a project', description: 'A link anyone can open to see the project (read only).',
		inputSchema: { type: 'object', properties: { ...project }, required: [ 'project_id' ] }, run: shareProject,
	},
	{
		name: 'export_ifc', title: 'Export an IFC file', description: 'The project\'s concrete as an IFC4 file for BIM software (Revit, Tekla, Navisworks, Solibri), the same file as the editor\'s Export IFC: a download link that works for an hour for anyone who has it, and what\'s in the file. Real elements: footings, walls, slabs, columns and extruded pours, every bar, existing structures and what\'s demolished of them, anchor rods with their plates and grout; metres, x east and y north of the site point, z its EL with a datum set. Not in it: solids drawn in the editor (its own Export IFC has those), equipment, earthworks, trenches, markups, and anything hidden or on a layer that\'s off. phase: only what\'s there in that construction phase. Give the person the link: the file is written from the project as it\'s saved when it\'s opened.',
		inputSchema: { type: 'object', properties: { ...project, phase: { type: [ 'string', 'number' ], description: 'a construction phase\'s name or number (set_phases)' } }, required: [ 'project_id' ] }, run: exportIfc,
	},
];

class ToolError extends Error {}

async function call( context, params ) {

	const tool = TOOLS.find( t => t.name === params?.name );
	if ( ! tool ) return text( `No tool ${ params?.name }`, true );
	const { env, account, now } = context;
	// With buying hidden (BUILD_SALES not 'on', billing.js) it says so plainly, with nowhere to buy.
	if ( ( await planOf( env, account ) ).tier === 'free' ) return text( salesOn( env )
		? 'World Drive Build\'s Claude connector comes with World Drive\'s Supporter Pass (https://worlddrive.app/?pass=build) or Build Pro (https://worlddrive.app/build/). Get one and try again.'
		: 'World Drive Build\'s Claude connector comes with World Drive\'s Supporter Pass, which this account doesn\'t have. Get it at https://worlddrive.app/?pass=build and try again.', true );
	const hourly = Number.isFinite( Number( env.MCP_HOURLY ) ) && env.MCP_HOURLY !== undefined && env.MCP_HOURLY !== '' ? Number( env.MCP_HOURLY ) : 300;
	const used = ( await env.DB.prepare( 'SELECT COUNT(*) AS n FROM mcp_calls WHERE account_id = ? AND at > ?' ).bind( account.id, now - 3600 * 1000 ).first() )?.n ?? 0;
	if ( used >= hourly ) return text( `That's ${ hourly } changes this hour, the most an account makes. Try again later.`, true );
	// Calls older than the Privacy Policy keeps them (LOG_KEEP_MS) go as new ones come, a few at a time.
	await env.DB.batch( [
		env.DB.prepare( 'INSERT INTO mcp_calls ( account_id, at ) VALUES ( ?, ? )' ).bind( account.id, now ),
		env.DB.prepare( 'DELETE FROM mcp_calls WHERE rowid IN ( SELECT rowid FROM mcp_calls WHERE at < ? LIMIT 100 )' ).bind( now - LOG_KEEP_MS ),
	] );
	try {

		const args = await elevationsOf( context, tool.name, coerced( tool.inputSchema, params.arguments ?? {} ) );
		// What's added goes in these phases (change() puts it there).
		return await tool.run( tool.phased && args.phases !== undefined && args.phases !== null ? { ...context, phasesArg: args.phases } : context, args );

	} catch ( err ) {

		if ( err instanceof ToolError || err instanceof HttpError ) return text( err.message, true );
		console.error( 'MCP tool error', tool.name, err?.name, err?.message );
		return text( 'Something went wrong. Try again.', true );

	}

}

function text( value, isError = false ) {

	return { content: [ { type: 'text', text: typeof value === 'string' ? value : JSON.stringify( value, null, 1 ) } ], ...( isError ? { isError: true } : {} ) };

}

// Arguments as the schema has them, from clients with stale schemas that send every value as a
// string: a numeric string where a number goes, 'true' or 'false' where a boolean does, JSON where
// an array or object does (and their items and properties likewise). Anything that can be a string
// is left to its tool to read.
function coerced( schema, value ) {

	if ( value === null || value === undefined || ! schema || typeof schema !== 'object' ) return value;
	const types = [ schema.type ?? ( schema.anyOf ?? schema.oneOf ?? [] ).map( s => s.type ) ].flat().filter( Boolean );
	if ( typeof value === 'string' && ! types.includes( 'string' ) ) {

		const t = value.trim();
		if ( types.includes( 'number' ) && t !== '' && Number.isFinite( Number( t ) ) ) return Number( t );
		if ( types.includes( 'boolean' ) && ( t === 'true' || t === 'false' ) ) return t === 'true';
		if ( ( types.includes( 'array' ) || types.includes( 'object' ) ) && /^[[{]/.test( t ) ) {

			try {

				return coerced( schema, JSON.parse( t ) );

			} catch {

				return value;

			}

		}

		return value;

	}

	if ( Array.isArray( value ) ) return schema.items ? value.map( v => coerced( schema.items, v ) ) : value;
	if ( typeof value === 'object' && schema.properties ) {

		const out = { ...value };
		for ( const [ key, sub ] of Object.entries( schema.properties ) ) if ( Object.hasOwn( out, key ) ) out[ key ] = coerced( sub, out[ key ] );
		return out;

	}

	return value;

}

// A list from what a client sends: a number, a numeric string, an array, a JSON array ("[2,4]"), a
// comma or space list ("2, 4"), or 'all' (null where nothing's given).
function listArg( value ) {

	if ( value === undefined || value === null || value === '' ) return null;
	if ( typeof value === 'number' ) return [ value ];
	if ( Array.isArray( value ) ) return value.flatMap( v => listArg( v ) ?? [] );
	const t = String( value ).trim();
	if ( t.toLowerCase() === 'all' ) return 'all';
	if ( t.startsWith( '[' ) ) {

		try {

			return listArg( JSON.parse( t ) );

		} catch {

			// As words.

		}

	}

	return t.replace( /[[\]]/g, ' ' ).split( /[\s,;]+/ ).filter( Boolean ).map( w => /^\$\d+$/.test( w ) ? w : Number( w ) );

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
// updateLayout), so they don't then fail for the account being full. Saved only over the version it
// was read at (compare and swap): its new version, or null when another save got in first.
async function save( env, account, row, layout, now ) {

	if ( layout.items.length > PROJECT_ITEMS ) throw new ToolError( `A project holds at most ${ PROJECT_ITEMS } things` );
	const data = JSON.stringify( layout );
	if ( data.length > LAYOUT_BYTES ) throw new ToolError( 'That makes the project too big to save' );
	const { bytes } = await env.DB.prepare( 'SELECT COALESCE( SUM( LENGTH( data ) ), 0 ) AS bytes FROM build_layouts WHERE account_id = ?' ).bind( account.id ).first();
	if ( bytes - row.data.length + data.length > ACCOUNT_BYTES ) throw new ToolError( 'The account is full: that would store more than it may. Delete some projects in the editor first.' );
	const updatedAt = Math.max( now, row.updated_at + 1 );
	const updated = await env.DB.prepare( 'UPDATE build_layouts SET data = ?, updated_at = ? WHERE id = ? AND updated_at = ?' )
		.bind( data, updatedAt, row.id, row.updated_at ).run();
	return updated.meta.changes ? updatedAt : null;

}

// How many times a change is read and made again when another save lands first.
const SAVE_TRIES = 12;

// A change to a project: fn( layout ) changes it and says what it did. Given `version` (what
// indexes were read from), it's refused if the project has been saved since, unless every save since
// only appended (nothing removed, moved, edited or reordered, so the indexes still hold): the editor
// saves its items in the order they finished loading, and anyone's add or remove shifts the rest, so
// an old index may well be something else now. Saved over the version it read; if another save got
// in first (two appends at once), it's read and made again over that one, so neither is lost. The
// new version comes back, unless the change renumbers what's left (removing), when the old indexes
// are no good anyway.
async function change( context, id, fn, { version, renumbers = false } = {} ) {

	const { env, account, now, url } = context;
	for ( let tries = 1; ; tries ++ ) {

		const row = await ownProject( env, account, id );
		if ( version !== undefined ) sameVersion( row, version );
		const before = row.layout.items.map( itemKey );
		let said = fn( row.layout );
		const { items } = row.layout;
		// What was added, in the phases asked for (place_items, add_...: phases).
		if ( context.phasesArg !== undefined && items.length > before.length ) said += putInPhases( row.layout, items.slice( before.length ), context.phasesArg );
		const appended = onlyAppended( before, items );
		const next = Math.max( now, row.updated_at + 1 );
		logAppend( row.layout, appended ? { v: next, from: row.updated_at, n: before.length } : null );
		const updatedAt = await save( env, account, row, row.layout, next );
		if ( updatedAt === null ) {

			if ( tries < SAVE_TRIES ) continue;
			throw new ToolError( 'The project was changed somewhere else just then. Try again.' );

		}

		const versionText = renumbers ? '' : ` (version ${ updatedAt }: indexes from before still hold)`;
		return text( `${ said }\nThe project has ${ items.length } things now${ versionText }. Open it: ${ editorLink( url.origin, row ) }` );

	}

}

// Indexes read at version `value` still hold: it's the project's version, or every save since it only
// appended.
function sameVersion( row, value ) {

	if ( value === undefined || value === null ) throw new ToolError( 'version: the one get_project gave with the indexes' );
	const wanted = Number( value );
	if ( wanted === row.updated_at ) return;
	if ( ! onlyAppendedSince( row.layout, row.updated_at, wanted ) ) throw new ToolError( 'The project has changed since those indexes were read (something removed, moved or edited since, in the editor or by another change), so they may be other things now. get_project again for its indexes and version.' );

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
	const most = projectLimit( env, plan.tier );
	const given = value => value !== undefined && value !== null;
	if ( given( args.datum ) && given( args.datum_el ) && Number( args.datum ) !== Number( args.datum_el ) ) throw new ToolError( 'datum and datum_el are the same thing: give one' );
	const datumArg = given( args.datum ) ? args.datum : args.datum_el;
	const datum = ! given( datumArg ) ? null : saveDatum( { el: number( datumArg, 'datum (the site point\'s EL, m)', { min: - DATUM_RANGE, max: DATUM_RANGE } ) } );
	const layout = { version: 2, site: place, lat, lon, ...blank ? { blank } : {}, items: [], extras: datum ? { datum } : {} };
	const { count, bytes } = await env.DB.prepare( 'SELECT COUNT(*) AS count, COALESCE( SUM( LENGTH( data ) ), 0 ) AS bytes FROM build_layouts WHERE account_id = ?' ).bind( account.id ).first();
	if ( count >= most ) throw new ToolError( projectLimitMessage( env, plan.tier ) );
	if ( bytes + JSON.stringify( layout ).length > ACCOUNT_BYTES ) throw new ToolError( 'The account is full. Delete some projects in the editor first.' );
	const id = randomToken( 12 );
	await env.DB.prepare( 'INSERT INTO build_layouts ( id, account_id, site, name, data, created_at, updated_at, lat, lon ) VALUES ( ?, ?, ?, ?, ?, ?, ?, ?, ? )' )
		.bind( id, account.id, place, name, JSON.stringify( layout ), now, now, lat, lon ).run();
	const made = { project_id: id, name, site: place, editor: editorLink( url.origin, { id, site: place, lat, lon, blank } ), ...datum ? { datum: datumText( datum.el ) } : {} };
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

// Where a thing is on plan: its east and north, except rods in a pour's side face, which are where
// that face is (their saved east and north are left from where they were first put, and go stale
// when the pour moves): the plate's middle there.
function onPlan( item, items ) {

	const at = { east: item.east, north: item.north };
	if ( item.kind !== EMBED || ! ( Number( item.params?.face ) > 0 ) || ! item.params?.on ) return at;
	try {

		const origin = embedConcrete( item, items )?.placement?.origin;
		return origin ? { east: round( origin[ 0 ] ), north: round( origin[ 1 ] ) } : at;

	} catch {

		return at;

	}

}

// What a placed thing is, for get_project.
function describe( item, index, layers = null, items = [] ) {

	const known = ITEMS.get( item.library );
	const out = { index, item: item.library ?? item.kind ?? null, name: item.name ?? known?.name ?? item.kind, ...onPlan( item, items ), heading: item.heading ?? 0 };
	// A CAD underlay (an imported DXF): what it is, where, and its layers, not its packed linework.
	if ( item.kind === UNDERLAY ) {

		out.underlay = underlaySummary( item, layers );
		if ( item.locked === true ) out.locked = true;
		return out;

	}

	// An image underlay: what it is and where, not its picture.
	if ( item.kind === IMAGE_KIND ) {

		out.image = imageSummary( item );
		if ( item.locked === true ) out.locked = true;
		return out;

	}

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
	// A concrete pour: what it is, its size, volume, forms, stage, rebar, its points on the site, and
	// the footing it stands on (its index).
	if ( isPourItem( item ) && Number.isFinite( item.east ) && Number.isFinite( item.north ) ) Object.assign( out, pourOut( item, items ) );
	// An existing structure: its outline on the site, its levels and status.
	if ( item.kind === EXISTING && item.params && Number.isFinite( item.east ) && Number.isFinite( item.north ) ) Object.assign( out, existingOut( item, items ) );
	// Anchor rods: what, how many, and what they're set in (its index).
	if ( item.kind === EMBED && item.params ) Object.assign( out, embedOut( item, items ) );
	// An extruded pour (mcp-shapes.js): its outline and tiers on the site, levels, volume, forms.
	if ( item.kind === EXTRUDE && item.params && Number.isFinite( item.east ) && Number.isFinite( item.north ) ) Object.assign( out, extrudeOut( item, items ) );
	// A dimension's length (or height) as its label in the editor says it.
	const [ a, b ] = item.kind === 'markup' && item.params?.type === 'dimension' && Array.isArray( item.params.points ) ? item.params.points : [];
	if ( a && b ) {

		out.measures = formatLength( markupMeasure( { ...item.params, points: [ a, b ].map( p => [ p[ 0 ], p[ 1 ], p[ 2 ] ?? 0 ] ) } ) );
		// A linear one says which way (an aligned one, as dimensions always were, says nothing more).
		const linear = ! item.params.vertical && Object.keys( MARKUP_AXES ).find( k => MARKUP_AXES[ k ] === item.params.axis );
		if ( linear ) out.linear = linear;
		if ( item.params.ends === 'arrows' ) out.ends = 'arrows';

	}
	// A drafted shape's figures on plan, as its P panel says them: its length (round a closed one),
	// area, a rectangle's sides and a circle's or an arc's radius.
	if ( item.kind === 'markup' && isDrafting( item.params?.type ) && Array.isArray( item.params.points ) ) {

		const m = measureDrafting( normalizeMarkup( item.params ) );
		out.length = formatLength( m.length );
		if ( m.area !== null ) out.area = formatArea( m.area );
		if ( m.width !== null ) out.sides = `${ formatLength( m.width ).replace( / m$/, '' ) } × ${ formatLength( m.height ) }`;
		if ( m.radius !== null ) out.radius = formatLength( m.radius );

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

// The geoid table (geoid.js), from the site's own files, fetched once per Worker.
let geoid = null;
let geoidLoaded = false;
async function geoidTable( env, url ) {

	if ( geoidLoaded ) return geoid;
	if ( ! env.ASSETS ) return null;
	geoid = await loadGeoid( path => env.ASSETS.fetch( new Request( new URL( path, url ?? 'https://worlddrive.app' ).href ) ) );
	geoidLoaded = geoid !== null;
	return geoid;

}

async function getProject( { env, account, url }, args ) {

	const row = await ownProject( env, account, args.project_id );
	// A blank site is nowhere on the map: no lat and lon, but its ground.
	const where = row.blank ? { blank: blankOut( row.blank ) } : { lat: row.lat, lon: row.lon };
	// The drawing layers, when the project has any (the layout's cadLayers, cad-layers.js).
	const layers = normaliseLayers( row.layout.extras?.cadLayers );
	// (Your own: a CAD underlay's are listed with it.)
	const own = layers.layers.filter( layer => ! layer.group );
	const drawing = own.length ? { layers: own.map( layer => ( { name: layer.name, colour: layer.colour, ...layer.shown ? {} : { shown: false }, ...layer.locked ? { locked: true } : {}, ...layers.current === layer.id ? { current: true } : {} } ) ) } : {};
	// The datum, and each level's EL beside it.
	const { el } = normaliseDatum( row.layout.extras?.datum );
	// The construction phases, in order, and each item's (by name).
	const phases = normalisePhases( row.layout.extras?.phases );
	const listed = row.layout.items.map( ( item, index, items ) => withElevations( withPhases( describe( item, index, layers, items ), item, phases ), el ) );
	// The section lines, A-A and on, by index.
	const sections = listed.filter( item => item.item === SECTION ).map( item => ( { index: item.index, name: item.name, section: item.section } ) );
	// Two with the same letter (from a project imported into another, before that was relabelled):
	// say so, as the drawings can't tell them apart.
	const named = new Map();
	for ( const section of sections ) named.set( section.name, [ ...named.get( section.name ) ?? [], section.index ] );
	for ( const section of sections ) if ( named.get( section.name ).length > 1 ) section.same_letter_as = named.get( section.name ).filter( i => i !== section.index );
	// Existing work tagged VERIFY ON SITE.
	const verify = listed.filter( item => item.verify === true ).map( item => ( { index: item.index, label: item.label ?? item.name } ) );
	// On the map, level 0 is the ground at the site point (origin-height.js), kept once the editor
	// has measured it off the map.
	const origin = row.blank ? null : originHeight( row.layout, { lat: row.lat, lon: row.lon } );
	const level0 = row.blank ? {} : { level_0: origin === null ? 'the ground at the site point (the editor sets it from the map when it next opens the project)' : `the ground at the site point, ${ origin.toFixed( 2 ) } m over the WGS84 ellipsoid` };
	// With it, the site point's EL as the map gives it (that less the geoid's height), to help pick
	// a datum when the drawings' survey EL isn't to hand.
	const mapEl = origin === null ? null : mapElevation( origin, geoidHeight( await geoidTable( env, url ), row.lat, row.lon ) );
	if ( mapEl !== null && geoidLoaded ) level0.site_point_el_from_map = { el: mapEl, within_m: ESTIMATE_WITHIN, note: `Google's ground at the site point over the EGM96 geoid: an estimate. ${ el === null ? 'set_datum with the surveyed EL from the drawings (or this, until there is one).' : `The datum set is EL ${ el.toFixed( 3 ) }${ Math.abs( el - mapEl ) > ESTIMATE_WITHIN * 2 ? `, ${ Math.abs( el - mapEl ).toFixed( 1 ) } m from it: check the datum and the drawings' vertical datum` : '' }.` }` };
	// Things far from the site point: most likely left there by mistake (drawn at another place).
	const strays = listed.filter( item => Math.hypot( item.east ?? 0, item.north ?? 0 ) > FAR_FROM_SITE ).map( item => ( { index: item.index, name: item.name, east: item.east, north: item.north } ) );
	return text( { project_id: row.id, name: row.name, site: row.site, ...where, ...level0, ...el === null ? {} : { datum: { site_point_el: el } }, ...strays.length ? { far_from_site: { note: `More than ${ FAR_FROM_SITE / 1000 } km from the site point: most likely put there by mistake. Move or remove them.`, items: strays } } : {}, version: row.updated_at, editor: editorLink( url.origin, row ), ...drawing, ...phases.phases.length ? { phases: phases.phases.map( phase => phase.name ) } : {}, ...sections.length ? { sections } : {}, ...verify.length ? { verify_on_site: verify } : {}, items: listed } );

}

// An item's construction phases as get_project gives them: { from, to } by name, each only when it
// has one (from alone: from that phase on; neither: every phase, and no phases key at all).
function withPhases( out, item, phases ) {

	const range = normaliseRange( item.phases );
	if ( ! range || ! phases.phases.length ) return out;
	const from = phaseById( phases, range.from );
	const to = phaseById( phases, range.to );
	if ( from || to ) out.phases = { ...from ? { from: from.name } : {}, ...to ? { to: to.name } : {} };
	return out;

}

// How far from the site point (m) an item is said to be far from the site.
const FAR_FROM_SITE = 2000;

// The levels get_project gives (m above the site point), each given again as an EL with a datum.
const LEVELS = [ 'bottom', 'top', 'soffit', 'rim', 'invert', 'invert_start', 'invert_end', 'cut_at' ];
function withElevations( out, el ) {

	if ( el === null ) return out;
	for ( const key of LEVELS ) if ( Number.isFinite( out[ key ] ) ) out[ `${ key }_el` ] = round3( out[ key ] + el );
	return out;

}

// The project's datum set or cleared.
async function setDatum( context, args ) {

	if ( args.el !== null && args.el !== undefined ) number( args.el, 'el (the site point\'s EL, m)', { min: - DATUM_RANGE, max: DATUM_RANGE } );
	return await change( context, args.project_id, layout => {

		const datum = saveDatum( { el: args.el ?? null } );
		layout.extras = { ...layout.extras ?? {} };
		if ( datum ) layout.extras.datum = datum;
		else delete layout.extras.datum;
		return datum ? `Datum set: ${ datumText( datum.el ) }. Levels are now also given as EL (get_project's bottom_el, top_el...), and any level argument X also takes X_el.` : 'Datum cleared: levels are above the site point.';

	} );

}

// Level arguments as geodetic ELs (X_el for X) by tool, turned into levels above the site point with
// the project's datum before the tool runs. A markup's points take up_el.
const ELEVATION_ARGS = { add_flatten_area: [ 'finished_height' ], add_trench: [ 'invert_start', 'invert_end' ], add_manhole: [ 'rim' ], add_concrete: [ 'bottom', 'soffit', 'top' ], add_existing: [ 'bottom', 'top' ], add_markup: [ 'points.up' ], add_embed: [ 'top', 'level' ] };
// Each tool's schema takes X_el beside X.
for ( const tool of TOOLS ) {

	for ( const key of ELEVATION_ARGS[ tool.name ] ?? [] ) {

		const props = tool.inputSchema.properties;
		if ( key.startsWith( 'points.' ) ) {

			const name = key.slice( 7 );
			const items = props.points?.items;
			if ( items ) items.properties = { ...items.properties, [ `${ name }_el` ]: { type: 'number', description: `${ name } as a geodetic EL (needs the project's datum)` } };

		} else props[ `${ key }_el` ] = { type: 'number', description: `${ key } as a geodetic EL (m; needs the project's datum: ${ key } = ${ key }_el - datum)` };

	}

}

async function elevationsOf( context, name, args ) {

	const keys = ELEVATION_ARGS[ name ] ?? [];
	const pointKeys = keys.filter( k => k.startsWith( 'points.' ) ).map( k => k.slice( 7 ) );
	const named = keys.filter( k => ! k.startsWith( 'points.' ) && args[ `${ k }_el` ] !== undefined && args[ `${ k }_el` ] !== null );
	const pointsEl = Array.isArray( args.points ) && pointKeys.some( k => args.points.some( p => p?.[ `${ k }_el` ] !== undefined && p?.[ `${ k }_el` ] !== null ) );
	if ( ! named.length && ! pointsEl ) return args;
	const row = await ownProject( context.env, context.account, args.project_id );
	const { el } = normaliseDatum( row.layout.extras?.datum );
	if ( el === null ) throw new ToolError( `${ named.length ? `${ named[ 0 ] }_el` : `points' ${ pointKeys[ 0 ] }_el` }: the project has no datum (set_datum first), so levels are above the site point: give ${ named[ 0 ] ?? pointKeys[ 0 ] } instead` );
	const out = { ...args };
	for ( const k of named ) {

		if ( args[ k ] !== undefined && args[ k ] !== null ) throw new ToolError( `Either ${ k } or ${ k }_el, not both` );
		out[ k ] = round3( number( args[ `${ k }_el` ], `${ k }_el (EL, m)` ) - el );
		delete out[ `${ k }_el` ];

	}

	if ( pointsEl ) out.points = args.points.map( p => {

		const q = { ...p };
		for ( const k of pointKeys ) {

			if ( q[ `${ k }_el` ] === undefined || q[ `${ k }_el` ] === null ) continue;
			if ( q[ k ] !== undefined && q[ k ] !== null ) throw new ToolError( `Either ${ k } or ${ k }_el on a point, not both` );
			q[ k ] = round3( number( q[ `${ k }_el` ], `${ k }_el (EL, m)` ) - el );
			delete q[ `${ k }_el` ];

		}

		return q;

	} );
	return out;

}

// --- looking at the site ---------------------------------------------------------------------

// What's placed is drawn in these (r, g, b); laydown areas and markups in their own colours.
const COLOURS = {
	equipment: [ 255, 225, 77 ], flatten: [ 56, 217, 255 ], laydown: [ 255, 214, 10 ], stockpile: [ 255, 154, 60 ], trench: [ 217, 130, 43 ], manhole: [ 200, 200, 196 ], section: [ 255, 107, 90 ], concrete: [ 190, 190, 184 ], existing: [ 128, 130, 134 ], demo: [ 235, 64, 40 ],
	red: [ 255, 59, 48 ], amber: [ 255, 176, 0 ], blue: [ 58, 134, 255 ], green: [ 52, 199, 89 ], white: [ 255, 255, 255 ],
};
// src/terrain.js's materials' angles of repose (degrees), for a cone pile's footprint.
const REPOSE = { gravel: 37, sand: 33, topsoil: 35, soil: 34, 'road-base': 38, riprap: 40, coal: 38, potash: 32 };

const rgbOf = hex => /^#[0-9a-f]{6}$/i.test( hex ?? '' ) ? [ 1, 3, 5 ].map( k => parseInt( hex.slice( k, k + 2 ), 16 ) ) : null;
const short = words => words.length > 24 ? `${ words.slice( 0, 23 ) }…` : words;

// A placed thing as view_site draws it (site-view.js's shapes): its footprint from its size and
// heading, numbered with its index. Areas go under everything else, and their labels after.
function shapeOf( item, index, layers = null, items = [] ) {

	const plan = onPlan( item, items );
	const at = { east: Number( plan.east ) || 0, north: Number( plan.north ) || 0 };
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

	// A concrete pour: its outline on the site, light grey, labelled with its index and label.
	if ( isPourItem( item ) ) return pourShapeOn( item, index );
	// An existing structure: its outline, its colour (demo red), labelled likewise.
	if ( item.kind === EXISTING ) {

		const params = normaliseExisting( p );
		return { type: 'polygon', points: pointsOut( { ...item, params } ).map( q => [ q.east, q.north ] ), colour: params.status === 'demo' ? COLOURS.demo : rgbOf( existingColour( params ) ), fill: 0.35, label: `${ index }${ params.label ? ` ${ short( params.label ) }` : '' }${ existingTags( params ) }` };

	}
	// Anchor rods: a circle round their pattern, yellow as equipment.
	if ( item.kind === EMBED ) {

		const params = normaliseEmbed( p );
		const radius = params.pattern === 'circle' ? params.diameter / 2 : Math.hypot( ( params.cols - 1 ) * params.spacingX, ( params.rows - 1 ) * params.spacingY ) / 2;
		return { type: 'circle', ...at, radius: Math.max( 0.1, radius ), colour: COLOURS.equipment, label: `${ index }${ params.label ? ` ${ short( params.label ) }` : '' }` };

	}
	if ( item.kind === EXTRUDE && item.params ) return extrudeShapeOn( item, index, COLOURS );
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
		// A drafted shape: its lines (an arc's and a circle's round them), labelled in its middle.
		if ( isDrafting( p.type ) ) {

			const shapes = draftedLines( normalizeMarkup( p ) );
			const lines = shapes.map( s => ( { points: [ ...s.points, ...s.closed ? [ s.points[ 0 ] ] : [] ].map( q => [ at.east + q[ 0 ], at.north + q[ 1 ] ] ), colour } ) );
			const all = lines.flatMap( l => l.points );
			const mid = k => ( Math.min( ...all.map( q => q[ k ] ) ) + Math.max( ...all.map( q => q[ k ] ) ) ) / 2;
			return { type: 'drawing', lines, east: mid( 0 ), north: mid( 1 ), colour, label };

		}

		if ( p.type === 'note' || points.length < 2 ) return { type: 'spot', east: points[ 0 ][ 0 ], north: points[ 0 ][ 1 ], colour, label: words ? `${ index } ${ short( words ) }` : label };
		if ( p.type === 'arrow' ) return { type: 'line', points, arrow: true, colour, label: words ? `${ index } ${ short( words ) }` : label };
		return { type: 'line', points, colour, label: p.vertical ? label : `${ index } ${ describe( item, index ).measures ?? '' }`.trim() };

	}

	// A CAD underlay: its linework in its layers' colours (those shown), labelled at its middle.
	if ( item.kind === UNDERLAY ) {

		const params = normalizeUnderlay( p );
		const box = underlayExtentsOnSite( params, { east: at.east, north: at.north, heading } );
		const lines = underlayShapes( item, layers ).map( l => ( { points: l.points, colour: l.colour } ) );
		return { type: 'drawing', lines, east: ( box.east0 + box.east1 ) / 2, north: ( box.north0 + box.north1 ) / 2, colour: COLOURS.white, label: `${ index } ${ short( String( item.name ?? params.file ) ) } (CAD)`, area: true };

	}

	// An image underlay: its outline (its picture isn't drawn), labelled.
	if ( item.kind === IMAGE_KIND ) {

		const params = normalizeImage( p );
		return { type: 'box', ...at, heading, width: params.width, length: imageHeightOf( params ), colour: COLOURS.white, label: `${ index } ${ short( String( item.name ?? params.file ) ) } (image)`, area: true };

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
	const inView = phaseFilter( row.layout, args.phase );
	if ( ! allowed.ok ) throw new ToolError( `This month's map views are used up (${ allowed.limit } on the plan: each look with view_site is one, as each time the editor opens the 3D map is). They start again on the 1st. Carry on without the picture: get_project has what's placed.` );
	const layers = normaliseLayers( row.layout.extras?.cadLayers );
	const shapes = row.layout.items.map( ( item, index ) => inView.keep( item ) ? shapeOf( item, index, layers, row.layout.items ) : null ).filter( Boolean );
	const ordered = [ ...shapes.filter( s => s.area ), ...shapes.filter( s => ! s.area ) ];
	const view = await siteView( { env, ctx, key, origin: url.origin }, { at: { lat: row.lat, lon: row.lon }, centre, size, shapes: ordered } );
	await countView( env, account, tier, now );
	const m = v => round( v );
	const counted = allowed.limit === null ? 'The owner\'s views aren\'t counted.' : `This was one of the plan's map views: ${ allowed.used + 1 } of ${ allowed.limit } this month.`;
	const words = [
		`${ row.site }, from above (Google's satellite imagery), north up: ${ m( size ) } m across in ${ view.width } × ${ view.height } px, ${ m( view.metresPerPixel ) } m a pixel. It runs from ${ m( view.east[ 0 ] ) } to ${ m( view.east[ 1 ] ) } m east and ${ m( view.north[ 0 ] ) } to ${ m( view.north[ 1 ] ) } m north of the site point (the red cross, 0, 0).`,
		`Grid lines every ${ view.step } m, labelled along the top in metres east (E+${ view.step }) and down the left in metres north (N+${ view.step }) of the site point: read positions for place_items off them. Left (west) is negative east, down (south) is negative north.`,
		`Drawn on: ${ view.shown } of the project's ${ row.layout.items.length } things in view, each numbered with its get_project index: equipment yellow (a tick from its middle to its front), flatten areas cyan, laydown areas their own colour with their label, stockpiles orange, markups their colour, section lines red and dashed (A-A), CAD drawings (imported DXF underlays) as their linework in their layers' colours, images (image underlays) as their outline.${ inView.said }`,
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
	const inView = phaseFilter( row.layout, args.phase );
	const layers = normaliseLayers( row.layout.extras?.cadLayers );
	const shapes = row.layout.items.map( ( item, index ) => inView.keep( item ) ? shapeOf( item, index, layers, row.layout.items ) : null ).filter( Boolean );
	const view = await siteView( null, { centre, size, shapes: [ ...shapes.filter( s => s.area ), ...shapes.filter( s => ! s.area ) ], blank: true } );
	const m = v => round( v );
	const words = [
		`${ row.name }, a blank site (no map: plain ground, ${ describeSlope( row.blank ).toLowerCase() }), from above, north up: ${ m( size ) } m across in ${ view.width } × ${ view.height } px, ${ m( view.metresPerPixel ) } m a pixel. It runs from ${ m( view.east[ 0 ] ) } to ${ m( view.east[ 1 ] ) } m east and ${ m( view.north[ 0 ] ) } to ${ m( view.north[ 1 ] ) } m north of the site point (the red cross, 0, 0).`,
		`Grid lines every ${ view.step } m (fainter ones between), labelled along the top in metres east (E+${ view.step }) and down the left in metres north (N+${ view.step }) of the site point. Left (west) is negative east, down (south) is negative north. There's nothing on the ground but what's placed: lay it out wherever suits.`,
		`Drawn on: ${ view.shown } of the project's ${ row.layout.items.length } things in view, each numbered with its get_project index: equipment yellow (a tick from its middle to its front), flatten areas cyan, laydown areas their own colour with their label, stockpiles orange, markups their colour, section lines red and dashed (A-A), CAD drawings (imported DXF underlays) as their linework in their layers' colours, images (image underlays) as their outline.${ inView.said }`,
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
		const el = normaliseDatum( layout.extras?.datum ).el;
		const elSaid = el !== null && params.invertBy === 'level' && ! ends.start && ! ends.end ? ` (EL ${ round3( params.invertStart + el ).toFixed( 3 ) } and ${ round3( params.invertEnd + el ).toFixed( 3 ) })` : '';
		return `Dug a ${ pathOf( config.params.points ).length.toFixed( 1 ) } m trench for ${ pipeOf( params ).label }, ${ width.toFixed( 2 ) } m wide at the floor${ between }, ${ levelsSaid }${ elSaid }, ${ sidesText }${ dug }.${ shored }`;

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

		return `Set ${ label } (${ TYPES[ type ].label.replace( /^[A-Z]/, c => c.toLowerCase() ) }), ${ params.depth } m to its invert, ${ params.rimBy === 'level' ? `its rim at ${ levelWords( params.rimLevel, normaliseDatum( layout.extras?.datum ).el ) }, its invert at ${ levelWords( params.rimLevel - params.depth, normaliseDatum( layout.extras?.datum ).el ) }` : 'following the ground' }, in a pit ${ pit.width.toFixed( 2 ) } × ${ pit.length.toFixed( 2 ) } m at its floor${ shored }.`;

	} );

}

// --- concrete --------------------------------------------------------------------------------------

// The editor's normalise and save for a kind (src/concrete-design.js).
const POUR_SAVE = { [ FOOTING ]: [ normaliseFooting, saveFooting ], [ WALL ]: [ normaliseWall, saveWall ], [ SLAB ]: [ normaliseSlab, saveSlab ], [ COLUMN ]: [ normaliseColumn, saveColumn ] };
const isPourItem = item => Object.hasOwn( POUR_SAVE, item?.kind ) && item.params;
const pourOf = item => POUR_SAVE[ item.kind ][ 0 ]( item.params );
// A pour as get_project names it.
const elementOf = item => item.kind === FOOTING ? ( item.params?.shape === 'pad' ? 'pad-footing' : 'strip-footing' ) : item.kind === WALL ? 'wall' : item.kind;

// A pour as get_project lists it: { element, label, size, volume (m³, neat), forms, stage, rebar_kg,
// code (aci, where its bars are # bars), id (where something stands on it), points (a strip's, wall's
// or slab's on the site, as add_concrete takes them), on (the index of the footing a wall or column
// stands on) }.
function pourOut( item, items ) {

	const params = pourOf( item );
	const kind = item.kind;
	const shape = pourShape( kind, params );
	const at = k => Math.round( k * 1000 ) / 1000;
	const size = {
		[ FOOTING ]: params.shape === 'pad' ? { width: params.width, length: params.length, depth: params.depth } : { width: params.width, depth: params.depth, length: round( shape.length ) },
		[ WALL ]: { thickness: params.thickness, height: params.height, length: round( shape.length ) },
		[ SLAB ]: { thickness: params.thickness, area: round( shape.area ), ...( params.levelBy === 'level' && params.soffit !== null ? { soffit: params.soffit } : { soffit_height: params.height } ) },
		[ COLUMN ]: params.section === 'round' ? { section: 'round', diameter: params.width, height: params.height } : { section: params.section, width: params.width, ...( params.section === 'rect' ? { length: params.length } : {} ), height: params.height },
	}[ kind ];
	const footingIndex = params.on && kind !== SLAB && params.levelBy === 'footing' ? items.findIndex( other => other.id === params.on && ( other.kind === FOOTING || other.kind === EXISTING || isPourItem( other ) ) ) : - 1;
	// Its bars as the takeoff has them (pour-works.js): with its dowels, and capped under rods on its top.
	const works = isExisting( params ) ? null : pourWorks( item, items );
	const out = isExisting( params )
		? { element: elementOf( item ), label: params.label, status: params.status, size, volume: at( shape.volume ) }
		: { element: elementOf( item ), label: params.label, size, volume: at( shape.volume ), forms: kind === SLAB ? params.support : params.forms, stage: params.stage, rebar_kg: works.rebar.total };
	if ( params.code === 'aci' ) out.code = 'aci';
	if ( params.against === 'all' || params.against?.length ) out.against = params.against;
	// Its levels where they're set (on the ground they're the ground's, which the editor knows).
	if ( kind === SLAB && params.levelBy === 'level' && params.soffit !== null && params.support !== 'on-grade' ) Object.assign( out, { soffit: params.soffit, top: round3( params.soffit + params.thickness ) } );
	else if ( kind !== SLAB && params.levelBy === 'level' && params.bottom !== null ) Object.assign( out, { bottom: params.bottom, top: round3( params.bottom + shape.height ) } );
	// Standing on a footing (or existing work) that's at a level: its bottom that one's top.
	else if ( kind !== SLAB && params.levelBy === 'footing' ) {

		const fixed = fixedLevels( item, items );
		if ( fixed ) Object.assign( out, { bottom: round3( fixed.bottom ), top: round3( fixed.bottom + shape.height ) } );

	}
	// The id walls and columns standing on it name (models.js idOf), where it has one.
	if ( item.id ) out.id = item.id;
	if ( params.points && ( kind !== FOOTING || params.shape !== 'pad' ) ) out.points = pointsOut( { ...item, params } );
	if ( footingIndex >= 0 ) out.on = footingIndex;
	// Its checks, as its add_concrete reply and the editor's P panel give them (set on a footing it
	// isn't over any more, dowels into nothing...).
	const said = works ? checksOut( works.flags ) : [];
	if ( said.length ) out.checks = said;
	return out;

}

// A pour as view_site draws it: a strip's or wall's outline (a loop's outside edge), a slab's
// outline, a pad or square column's box, a round column's circle; light grey, its index and label.
function pourShapeOn( item, index ) {

	const params = pourOf( item );
	const at = { east: Number( item.east ) || 0, north: Number( item.north ) || 0 };
	const heading = Number( item.heading ) || 0;
	const label = `${ index }${ params.label ? ` ${ short( params.label ) }` : '' }`;
	// Existing concrete darker grey, demo red.
	const colour = COLOURS[ params.status === 'new' ? 'concrete' : params.status ];
	const onSite = ring => pointsOut( { ...at, heading, params: { points: ring } } ).map( q => [ q.east, q.north ] );
	if ( item.kind === COLUMN && params.section === 'round' ) return { type: 'circle', ...at, radius: params.width / 2, colour, label };
	if ( item.kind === COLUMN ) return { type: 'box', ...at, heading, width: params.width, length: columnLength( params ), colour, fill: 0.4, label };
	if ( item.kind === FOOTING && params.shape === 'pad' ) return { type: 'box', ...at, heading, width: params.width, length: params.length, colour, fill: 0.3, label };
	if ( item.kind === SLAB ) return { type: 'polygon', points: onSite( params.points ), colour, fill: 0.2, label, area: true };
	const rings = stripOutline( params.points, item.kind === WALL ? params.thickness : params.width ).sort( ( a, b ) => polygonArea( b ) - polygonArea( a ) );
	return { type: 'polygon', points: onSite( rings[ 0 ] ), colour, fill: isLoop( params.points ) ? 0 : 0.3, label };

}

// A bar size in a pour's code, or refused naming the code's sizes.
function barSize( value, code, name ) {

	const sizes = Object.values( BAR_OPTIONS( code ) );
	if ( ! sizes.includes( value ) ) throw new ToolError( `${ name } must be one of ${ sizes.join( ', ' ) } (${ code === 'aci' ? 'ACI 318\'s # bars' : 'CSA\'s metric bars; code: aci for # bars' })` );
	return value;

}

// A bars object's keys as the element's params: { size, count, ... } -> { longSize, longCount, ... }.
function pourBars( element, bars, code ) {

	if ( bars === undefined || bars === null ) return {};
	if ( typeof bars !== 'object' || Array.isArray( bars ) ) throw new ToolError( 'bars: an object, as the description gives it for the element' );
	for ( const key of Object.keys( bars ) ) if ( ! POUR_BARS[ element ].includes( key ) ) throw new ToolError( `bars.${ key } doesn't go with a ${ element }: its bars take ${ POUR_BARS[ element ].join( ', ' ) }` );
	const given = value => value !== undefined && value !== null;
	const out = {};
	const spacing = ( value, name ) => number( value, name, { min: 0, max: 1 } );
	// A { size, spacing } pair into two keys.
	const pair = ( value, name, sizeKey, atKey ) => {

		if ( ! given( value ) ) return;
		if ( typeof value !== 'object' ) throw new ToolError( `bars.${ name }: { size, spacing }` );
		if ( given( value.size ) ) out[ sizeKey ] = barSize( value.size, code, `bars.${ name }.size` );
		if ( given( value.spacing ) ) out[ atKey ] = spacing( value.spacing, `bars.${ name }.spacing (m, 0 for none)` );

	};
	if ( element === 'strip-footing' ) {

		if ( given( bars.size ) ) out.longSize = barSize( bars.size, code, 'bars.size' );
		if ( given( bars.count ) ) out.longCount = number( bars.count, 'bars.count', { min: 0, max: 20 } );
		if ( given( bars.top_count ) ) out.topCount = number( bars.top_count, 'bars.top_count', { min: 0, max: 20 } );
		pair( bars.cross, 'cross', 'crossSize', 'crossAt' );

	} else if ( element === 'pad-footing' ) {

		if ( given( bars.size ) ) out.matSize = barSize( bars.size, code, 'bars.size' );
		if ( given( bars.spacing ) ) out.matAt = spacing( bars.spacing, 'bars.spacing (m)' );
		if ( given( bars.top_spacing ) ) out.topMatAt = spacing( bars.top_spacing, 'bars.top_spacing (m, 0 for none)' );

	} else if ( element === 'wall' ) {

		pair( bars.vertical, 'vertical', 'vertSize', 'vertAt' );
		pair( bars.horizontal, 'horizontal', 'horizSize', 'horizAt' );
		if ( given( bars.curtains ) && ! [ 1, 2 ].includes( bars.curtains ) ) throw new ToolError( 'bars.curtains: 1 (down the middle) or 2 (one at each face)' );
		if ( given( bars.curtains ) ) out.curtains = bars.curtains;
		if ( given( bars.dowels ) ) out.dowels = bars.dowels === true;

	} else if ( element === 'slab' ) {

		pair( bars.bottom, 'bottom', 'botSize', 'botAt' );
		pair( bars.top, 'top', 'topSize', 'topAt' );

	} else if ( element === 'column' ) {

		if ( given( bars.size ) ) out.barSize = barSize( bars.size, code, 'bars.size' );
		if ( given( bars.count ) ) out.barCount = number( bars.count, 'bars.count', { min: 0, max: 64 } );
		if ( given( bars.ties ) ) {

			const ties = bars.ties;
			if ( typeof ties !== 'object' ) throw new ToolError( 'bars.ties: { size, spacing, type }' );
			if ( given( ties.size ) ) out.tieSize = barSize( ties.size, code, 'bars.ties.size' );
			if ( given( ties.spacing ) ) out.tieAt = spacing( ties.spacing, 'bars.ties.spacing (m, 0 for the most allowed)' );
			if ( given( ties.type ) && ! [ 'ties', 'spiral' ].includes( ties.type ) ) throw new ToolError( 'bars.ties.type: ties or spiral' );
			if ( given( ties.type ) ) out.tieType = ties.type;

		}

		if ( given( bars.lap_above ) ) out.lapAbove = bars.lap_above === true;

	}

	return out;

}

// A footing item (strip or pad) on the site, as concrete-design.js standsOn takes it.
function footingOnSite( item ) {

	const params = normaliseFooting( item.params );
	if ( params.shape !== 'pad' ) return { shape: 'strip', path: pointsOut( { ...item, params } ).map( q => [ q.east, q.north ] ), width: params.width };
	const ring = padOutline( params )[ 0 ].map( ( [ u, v ] ) => [ u, v ] );
	return { shape: 'pad', outline: pointsOut( { ...item, params: { points: ring } } ).map( q => [ q.east, q.north ] ) };

}

// Existing work (isWorkItem), its levels (levelsOf) and its rings on the site (ringsOnSite):
// src/pour-works.js's, as the editor and the takeoff have them.

// A concrete pour (src/concrete-design.js): a strip or pad footing, a wall, a slab or a column, with
// its forms (formwork-design.js, falsework-design.js) and its bars (rebar-design.js), saved as the
// editor saves it and labelled in turn by kind; the reply says what it takes on level ground.
// add_concrete's arguments read and checked, and make( layout ): the pour placed in it (its faces
// against, its footing, its dowels worked out there), { full, touched, config }; indexed: whether it
// names indexes (needs version).
function concreteMaker( args ) {

	const given = value => value !== undefined && value !== null;
	const element = args.element;
	if ( ! POUR_ELEMENTS.includes( element ) ) throw new ToolError( `element must be one of ${ POUR_ELEMENTS.join( ', ' ) }` );
	const kind = POUR_KINDS[ element ];
	// Anything that doesn't go with the element, refused, naming what does.
	const takes = [ ...POUR_SHARED, ...POUR_TAKES[ element ] ];
	for ( const key of Object.keys( args ) ) {

		if ( [ 'project_id', 'element', 'version' ].includes( key ) || ! given( args[ key ] ) || takes.includes( key ) ) continue;
		const goes = POUR_ELEMENTS.filter( e => POUR_TAKES[ e ].includes( key ) || POUR_SHARED.includes( key ) );
		throw new ToolError( `${ key } doesn't go with a ${ element }${ goes.length ? ` (it goes with ${ goes.join( ', ' ) })` : '' }: a ${ element } takes ${ takes.join( ', ' ) }` );

	}

	const status = args.status ?? 'new';
	if ( ! Object.values( STATUSES ).includes( status ) ) throw new ToolError( `status must be one of ${ Object.values( STATUSES ).join( ', ' ) }` );
	if ( status !== 'new' ) for ( const key of POUR_NOT_EXISTING ) if ( given( args[ key ] ) ) throw new ToolError( `${ key }: ${ status } concrete has no forms, bars or pour; leave it out` );
	const code = args.code ?? 'csa';
	if ( ! [ 'csa', 'aci' ].includes( code ) ) throw new ToolError( 'code must be csa (metric bars, CSA A23.1 / A23.3) or aci (# bars, ACI 318)' );
	// A new pour is shown poured, its forms on, as the editor's tools place one.
	const raw = { code, ...( status !== 'new' ? { status } : { stage: NEW_STAGE } ) };
	if ( given( args.fc ) ) {

		if ( ! Object.values( FC ).includes( Number( args.fc ) ) ) throw new ToolError( `fc must be one of ${ Object.values( FC ).join( ', ' ) } (MPa)` );
		raw.fc = Number( args.fc );

	}

	if ( given( args.exposure ) ) {

		if ( ! Object.hasOwn( EXPOSURES, args.exposure ) ) throw new ToolError( `exposure must be one of ${ Object.keys( EXPOSURES ).join( ', ' ) } (CSA A23.1 Table 1)` );
		raw.exposure = args.exposure;

	}

	// The forms, and the pour's rate, temperature, cement and how it's placed.
	if ( given( args.forms ) ) {

		const forms = element === 'column' ? ( args.section === 'round' ? Object.values( COLUMN_FORMS( 'round' ) ) : Object.values( COLUMN_FORMS( 'square' ) ) ) : POUR_FORMS[ element ];
		// The same words across the elements: job-built and ply are a footing's ply forms and a wall's
		// or square column's job-built ply; none is earth.
		const word = String( args.forms ).trim().toLowerCase();
		const alias = { 'job-built': 'ply', none: 'earth', ply: 'job-built' }[ word ];
		const said = forms.includes( word ) ? word : forms.includes( alias ) ? alias : null;
		if ( ! said ) throw new ToolError( `forms must be one of ${ forms.join( ', ' ) } for a ${ element === 'column' ? `${ args.section === 'round' ? 'round' : 'square or rectangular' } column` : element }${ forms.includes( 'job-built' ) ? ' (ply: job-built)' : forms.includes( 'ply' ) ? ' (job-built: ply)' : '' }` );
		raw.forms = said;

	}

	if ( given( args.tie ) ) {

		if ( ! Object.values( TIE_OPTIONS ).includes( args.tie ) ) throw new ToolError( `tie must be one of ${ Object.values( TIE_OPTIONS ).join( ', ' ) }` );
		raw.tie = args.tie;

	}

	if ( given( args.surface ) ) {

		if ( ! Object.hasOwn( DEFLECTION, args.surface ) ) throw new ToolError( `surface must be one of ${ Object.keys( DEFLECTION ).join( ', ' ) }` );
		raw.surface = args.surface;

	}

	for ( const key of [ 'stud', 'waler' ] ) {

		if ( ! given( args[ key ] ) ) continue;
		if ( ! [ '2x4', '2x6' ].includes( args[ key ] ) ) throw new ToolError( `${ key } must be 2x4 or 2x6` );
		raw[ key ] = args[ key ];

	}

	if ( given( args.rate ) ) raw.rate = number( args.rate, 'rate (m/h)', { min: 0.1, max: 10 } );
	if ( given( args.temp ) ) raw.temp = number( args.temp, 'temp (°C)', { min: - 10, max: 40 } );
	if ( given( args.cement ) ) {

		if ( ! Object.values( CEMENTS ).includes( args.cement ) ) throw new ToolError( `cement must be one of ${ Object.values( CEMENTS ).join( ', ' ) }` );
		raw.cement = args.cement;

	}

	if ( given( args.placement ) ) {

		if ( ! Object.values( PLACEMENTS ).includes( args.placement ) ) throw new ToolError( `placement must be one of ${ Object.values( PLACEMENTS ).join( ', ' ) }` );
		raw.placement = args.placement;

	}

	// Its size and level.
	const size = ( name, min, max, key = name ) => {

		if ( given( args[ name ] ) ) raw[ key ] = number( args[ name ], `${ name } (m)`, { min, max } );

	};
	if ( element === 'strip-footing' || element === 'pad-footing' ) {

		if ( element === 'pad-footing' ) raw.shape = 'pad';
		size( 'width', 0.2, 10 );
		size( 'length', 0.2, 20 );
		size( 'depth', 0.1, 3 );

	} else if ( element === 'wall' ) {

		size( 'thickness', 0.1, 1.5 );
		size( 'height', 0.3, 12 );

	} else if ( element === 'slab' ) {

		size( 'thickness', 0.075, 1.5 );
		if ( given( args.support ) && ! Object.values( SLAB_SUPPORTS ).includes( args.support ) ) throw new ToolError( `support must be one of ${ Object.values( SLAB_SUPPORTS ).join( ', ' ) }` );
		if ( given( args.support ) ) raw.support = args.support;
		if ( given( args.beams ) && ! [ 'aluminium', 'timber' ].includes( args.beams ) ) throw new ToolError( 'beams must be aluminium or timber (H20)' );
		if ( given( args.beams ) ) raw.beams = args.beams;
		if ( given( args.reshores ) ) raw.reshores = number( args.reshores, 'reshores (levels below)', { min: 0, max: 3 } );
		if ( given( args.buggies ) ) raw.buggies = args.buggies === true;
		if ( given( args.soffit ) && given( args.soffit_height ) ) throw new ToolError( 'Either soffit (a level) or soffit_height (over the ground), not both' );
		if ( given( args.soffit ) ) Object.assign( raw, { levelBy: 'level', soffit: number( args.soffit, 'soffit (m above the site point)', { min: - 1000, max: 9000 } ) } );
		size( 'soffit_height', 0.5, 30, 'height' );

	} else if ( element === 'column' ) {

		if ( given( args.section ) && ! Object.values( COLUMN_SECTIONS ).includes( args.section ) ) throw new ToolError( `section must be one of ${ Object.values( COLUMN_SECTIONS ).join( ', ' ) }` );
		raw.section = args.section ?? ( given( args.diameter ) ? 'round' : 'square' );
		if ( given( args.diameter ) && raw.section !== 'round' ) throw new ToolError( 'diameter: a round column\'s (section: round); a square or rectangular one takes width (and length)' );
		if ( raw.section === 'round' && ( given( args.width ) || given( args.length ) ) ) throw new ToolError( 'A round column takes its diameter, not width or length' );
		if ( raw.section === 'square' && given( args.length ) ) throw new ToolError( 'length: a rectangular column\'s (section: rect); a square one takes its width' );
		size( 'width', 0.15, 3 );
		size( 'length', 0.15, 3 );
		size( 'diameter', 0.15, 3, 'width' );
		size( 'height', 0.3, 15 );

	}

	if ( given( args.bottom ) ) {

		if ( given( args.on ) ) throw new ToolError( 'Either bottom (a level) or on (a footing to stand on), not both' );
		Object.assign( raw, { levelBy: 'level', bottom: number( args.bottom, 'bottom (m above the site point)', { min: - 1000, max: 9000 } ) } );

	}

	Object.assign( raw, pourBars( element, args.bars, code ) );
	// A pad's and a rectangular column's faces front first, clockwise (against-design.js).
	if ( element === 'pad-footing' || ( element === 'column' && raw.section !== 'round' ) ) raw.faceOrder = 'front';
	// Faces cast against: by number, and (worked out once it's placed) by the existing work they lie on.
	const { faces: facesGiven, items: againstItems } = againstArgs( args );
	const againstIndex = againstItems.length > 0;
	if ( facesGiven !== null ) raw.against = againstOf( facesGiven );

	// A round column has no faces to name: all round, or none.
	if ( element === 'column' && raw.section === 'round' && ( againstIndex || Array.isArray( raw.against ) && raw.against.length ) ) throw new ToolError( 'against: a round column is cast against all round (\'all\') or not at all, not by face number or an item\'s index' );
	// Its pour (takeoff's group), grout on its top, its dowels, and its top for its height.
	if ( given( args.pour ) && String( args.pour ).trim() ) raw.pour = String( args.pour ).trim().slice( 0, 24 );
	if ( given( args.grout ) ) raw.grout = groutArg( args.grout );
	const dowels = dowelsArg( args.dowels, code );
	if ( dowels ) Object.assign( raw, dowels.raw );
	const top = given( args.top ) ? number( args.top, 'top (m above the site point)', { min: - 1000, max: 9000 } ) : null;

	// Where: along points (a strip, a wall, a slab's outline), or at a point.
	const path = element === 'strip-footing' || element === 'wall' || element === 'slab';
	let at = null;
	let world = null;
	if ( path ) {

		const slab = element === 'slab';
		const least = slab ? MIN_POINTS : MIN_PATH;
		if ( ! Array.isArray( args.points ) || args.points.length < least || args.points.length > MAX_POINTS ) throw new ToolError( `points: ${ least } to ${ MAX_POINTS } { east, north }, ${ slab ? 'round its outline' : 'along its centreline' }` );
		world = args.points.map( ( p, i ) => [ round( number( p?.east, `points[${ i }].east`, { min: - 20000, max: 20000 } ) ), round( number( p?.north, `points[${ i }].north`, { min: - 20000, max: 20000 } ) ) ] );
		if ( args.loop === true && ! slab ) world.push( [ ...world[ 0 ] ] );

	} else {

		at = where( args );

	}

	const facing = path ? 0 : turned( args.heading );
	const make = layout => {

		const params = { ...raw };
		let east = at?.east, north = at?.north;
		if ( path ) {

			const placed = pathPlacement( world, 0 );
			( { east, north } = placed );
			params.points = placed.points;
			if ( element === 'slab' ) {

				if ( ! isSimple( params.points ) ) throw new ToolError( 'points: its edges cross, or two corners are in one place: give the outline corner by corner, round it one way' );

			} else if ( pathOf( params.points ).length < 0.2 ) throw new ToolError( 'points: they\'re all in one place' );

		}

		// Standing on a footing (its get_project index): a wall's path within a strip or pad, a
		// column's middle on a pad.
		// Or on existing work (an existing structure, or an existing pour): any but a slab, dowelled
		// into it, drilled and epoxied.
		let footing = null;
		let work = false;
		if ( given( args.on ) ) {

			footing = layout.items[ index( layout, args.on ) ];
			work = isWorkItem( footing );
			if ( element === 'slab' ) throw new ToolError( 'on: a slab doesn\'t stand on anything here; give its soffit' );
			if ( ! work && footing.kind !== FOOTING ) throw new ToolError( `on: item ${ args.on } is ${ footing.name ?? 'something else' }, not a footing (add_concrete strip-footing or pad-footing) or existing work (add_existing, or a pour with status existing)` );
			if ( ! work && kind === FOOTING ) throw new ToolError( `on: a footing stands on existing work (add_existing), not on footing ${ args.on }` );
			const site = work && ! ( footing.kind === FOOTING && pourOf( footing ).shape !== 'pad' ) ? { shape: 'pad', outline: topRings( tiersOnSite( footing, layout.items ) )[ 0 ] } : footingOnSite( footing );
			const what = work ? `existing work ${ args.on }` : `footing ${ args.on }`;
			if ( element === 'column' && ( site.shape !== 'pad' || ! padUnder( [ east, north ], [ site ] ) ) ) throw new ToolError( `on: the column at ${ east }, ${ north } isn't on ${ work ? what : `pad footing ${ args.on }` }: a column stands on a pad or existing work, its middle inside it` );
			if ( element === 'wall' && ! standsOn( pointsOut( { east, north, heading: 0, params } ).map( q => [ q.east, q.north ] ), site ) ) throw new ToolError( `on: the wall's path isn't within ${ what } (within its width less 50 mm each side, and not past its ends)` );
			if ( kind === FOOTING ) {

				const r = facing * Math.PI / 180;
				const ring = params.shape === 'pad' ? pourShape( FOOTING, normaliseFooting( params ) ).outline[ 0 ] : params.points;
				const spots = ring.map( ( [ u, v ] ) => [ east + u * Math.cos( r ) + v * Math.sin( r ), north - u * Math.sin( r ) + v * Math.cos( r ) ] );
				if ( ! standsOn( spots, site ) ) throw new ToolError( `on: the footing isn't within ${ what }` );

			}

			footing.id ??= newId();
			Object.assign( params, { levelBy: 'footing', on: footing.id } );
			// A footing is poured and stripped before the wall or column on it is formed: shown so, as
			// the editor does.
			if ( ! work && ( kind === WALL || kind === COLUMN ) && footing.params && unstripped( normaliseFooting( footing.params ).stage ) ) footing.params = saveFooting( { ...normaliseFooting( footing.params ), stage: 'stripped' } );

		}

		const [ normalise, saved ] = POUR_SAVE[ kind ];
		// Its faces on the site, as placed.
		const faces = () => {

			const r = facing * Math.PI / 180;
			const site = ( [ u, v ] ) => [ east + u * Math.cos( r ) + v * Math.sin( r ), north - u * Math.sin( r ) + v * Math.cos( r ) ];
			return pourFaces( kind, normalise( params ) ).map( face => ( { ...face, a: site( face.a ), b: site( face.b ) } ) );

		};
		// Its height (or depth, or thickness) from its top, measured from its bottom: a level, its
		// soffit's, or the top of what it stands on where that's at a level.
		if ( top !== null ) {

			const [ key, name, min, max ] = { [ WALL ]: [ 'height', 'height', 0.3, 12 ], [ COLUMN ]: [ 'height', 'height', 0.3, 15 ], [ FOOTING ]: [ 'depth', 'depth', 0.1, 3 ], [ SLAB ]: [ 'thickness', 'thickness', 0.075, 1.5 ] }[ kind ];
			let from = kind === SLAB ? ( params.levelBy === 'level' ? params.soffit : null ) : params.levelBy === 'level' ? params.bottom : footing ? fixedLevels( footing, layout.items )?.top ?? null : null;
			// On the ground with its size given too, as an extrude takes them: its bottom (a slab's
			// soffit) that much under its top.
			const sized = key === 'thickness' ? args.thickness : args[ name ];
			if ( ( from === null || from === undefined ) && ! footing && given( sized ) ) {

				from = round3( top - number( sized, `${ name } (m)` ) );
				Object.assign( params, kind === SLAB ? { levelBy: 'level', soffit: from } : { levelBy: 'level', bottom: from } );

			}

			if ( from === null || from === undefined ) throw new ToolError( `top: its ${ name } is measured from its ${ kind === SLAB ? 'soffit level (soffit or soffit_el)' : 'bottom (bottom or bottom_el), or the top of what it stands on (on) where that\'s at a level' }; on the ground, give ${ name } instead` );
			const value = round3( top - from );
			if ( value < min || value > max ) throw new ToolError( `top: ${ top } m less its ${ kind === SLAB ? 'soffit' : 'bottom' } at ${ round3( from ) } m is ${ value } m, and its ${ name } is ${ min } to ${ max } m` );
			const said = key === 'thickness' ? args.thickness : args[ name ];
			if ( given( said ) && Math.abs( Number( said ) - value ) > 0.005 ) throw new ToolError( `Either top or ${ name }, or both agreeing: top ${ top } m less its ${ kind === SLAB ? 'soffit' : 'bottom' } at ${ round3( from ) } m is ${ value } m, not the ${ said } m given` );
			params[ key ] = value;

		}

		// Cast against existing work by its index (one or more): the faces lying on each, within 25 mm
		// on plan and sharing at least 10 mm of height with it, as the editor finds them.
		const touched = [];
		if ( againstIndex ) {

			const mine = pourLevels( kind, normalise( params ), 0, { footingTop: footing ? levelsOf( footing, layout.items ).top : null } );
			const self = { east, north, heading: facing, kind };
			for ( const at of againstItems ) {

				const other = layout.items[ index( layout, at ) ];
				touched.push( againstItem( self, normalise( params ), mine, layout.items, other, at ) );

			}

			const named = touched.flatMap( t => t.faces );
			params.against = params.against === 'all' ? 'all' : againstOf( [ ...( params.against ?? [] ), ...named ] );

		}

		if ( Array.isArray( params.against ) ) {

			const count = faces().length;
			const over = params.against.filter( n => n > count );
			if ( over.length ) throw new ToolError( `against: it has ${ count } faces (1 to ${ count }); there's no face ${ over.join( ', ' ) }. ${ FACES_HELP }.` );

		}

		// The dowels given: into an item (its id), and where (its top, or faces).
		if ( dowels ) {

			let face = dowels.face;
			const numbers = () => faces().map( f => f.n );
			if ( dowels.into !== null ) {

				const target = layout.items[ index( layout, dowels.into ) ];
				const name = `item ${ dowels.into } (${ target.params?.label || target.name || '' })`;
				if ( ! ringsOnSite( target ) ) throw new ToolError( `dowels.into: ${ name } is ${ target.name ?? 'something else' }, not existing work (add_existing) or a concrete pour` );
				const existingWork = isWorkItem( target );
				if ( face === null ) {

					if ( footing === target ) face = 'top';
					else if ( existingWork ) {

						const mine = pourLevels( kind, normalise( params ), 0, { footingTop: footing ? levelsOf( footing, layout.items ).top : null } );
						const touching = touchingOf( { east, north, heading: facing, kind }, normalise( params ), mine, layout.items, [ target ] )[ 0 ]?.faces ?? [];
						if ( ! touching.length ) throw new ToolError( `dowels.into: it neither stands on ${ name } (on) nor has a face lying on it (within 25 mm, sharing height)` );
						face = touching;

					}

				}

				if ( ! existingWork && footing !== target ) throw new ToolError( `dowels.into: ${ name } is new concrete: dowels cast into it go into its top, and it stands on it (on: ${ dowels.into })` );
				if ( ! existingWork ) face = 'top';
				target.id ??= newId();
				params.dowelInto = target.id;

			} else if ( face === null ) {

				face = footing ? 'top' : params.against === 'all' ? 'all' : Array.isArray( params.against ) && params.against.length ? params.against : null;
				if ( face === null ) throw new ToolError( 'dowels: into what? It stands on nothing (on) and is cast against nothing (against_faces, against_item): give one, or dowels.into' );

			}

			if ( face === 'top' && ! footing ) throw new ToolError( 'dowels.face top: it stands on nothing (on): its dowels go into the faces it\'s cast against, or give on' );
			if ( face === 'all' ) face = numbers();
			if ( Array.isArray( face ) && face.some( n => ! numbers().includes( n ) ) ) throw new ToolError( `dowels.face: it has faces 1 to ${ numbers().length }. ${ FACES_HELP }` );
			params.dowelFace = face;

		}

		params.label = given( args.label ) && String( args.label ).trim() ? labelFree( layout, String( args.label ).trim().slice( 0, 12 ) ) : nextPourLabel( kind, labelsIn( layout ) );
		const full = normalise( params );
		return { full, touched, config: { name: full.label, kind, params: saved( full ), east, north, up: null, heading: facing, scale: 1 } };

	};
	return { make, indexed: given( args.on ) || againstIndex || ( dowels?.into ?? null ) !== null };

}

async function addConcrete( context, args ) {

	const { make, indexed } = concreteMaker( args );
	return await change( context, args.project_id, layout => {

		const { touched, config } = make( layout );
		layout.items.push( config );
		return pourSaid( config, layout.items, { touched, el: normaliseDatum( layout.extras?.datum ).el } );

	}, indexed ? { version: args.version ?? null } : {} );

}

// Faces cast against, by number and by the existing work they lie on: { faces: 'all' | [ n ] | null,
// items: [ index ] }. against_faces and against_item, and against for older clients: a bare number in
// it an item's index when version is given, else a face; anything else faces.
function againstArgs( args ) {

	let faces = null;
	const items = [];
	const add = list => {

		faces = faces === 'all' || list === 'all' ? 'all' : [ ...( faces ?? [] ), ...list ];

	};
	const facesOf = ( value, name ) => {

		const list = listArg( value );
		if ( list === 'all' ) return 'all';
		if ( ! list?.length || ! list.every( n => Number.isInteger( n ) && n >= 1 ) ) throw new ToolError( `${ name }: face numbers ([ 2, 4 ], 3, "2,4") or 'all'. ${ FACES_HELP }. Or against_item: the index of existing work it's cast against` );
		return list;

	};
	if ( args.against_faces !== undefined && args.against_faces !== null ) add( facesOf( args.against_faces, 'against_faces' ) );
	if ( args.against_item !== undefined && args.against_item !== null ) {

		const list = listArg( args.against_item );
		if ( list === 'all' || ! list?.length || ! list.every( n => Number.isInteger( n ) && n >= 0 ) ) throw new ToolError( 'against_item: the get_project index of the existing work it\'s cast against, or [ indexes ]' );
		items.push( ...list );

	}

	if ( args.against !== undefined && args.against !== null && args.against !== '' ) {

		const bare = typeof args.against === 'number' || ( typeof args.against === 'string' && /^\s*\d+\s*$/.test( args.against ) );
		if ( bare && args.version !== undefined && args.version !== null ) items.push( Number( args.against ) );
		else add( facesOf( args.against, 'against' ) );

	}

	return { faces, items: [ ...new Set( items ) ] };

}

// Cast against an item by its index (against_item): the faces lying on it within 25 mm on plan and
// sharing at least 10 mm of height with it, tier by tier (pour-works.js touchingOf), refused where
// none does. self: { east, north, heading, kind } as placed; params normalised; mine, its levels.
// { index, label, faces }.
function againstItem( self, params, mine, items, other, at ) {

	const name = `item ${ at } (${ other.params?.label || other.name || '' })`;
	const rings = ringsOnSite( other );
	if ( ! rings ) throw new ToolError( `against_item: ${ name } is ${ other.name ?? 'something else' }, not an existing structure (add_existing), an extruded pour or a concrete pour` );
	if ( ! facesTouching( facesOnSite( self, params ), rings ).length ) throw new ToolError( `against_item: none of its faces lies on ${ name } within 25 mm: give the faces by number (against_faces: ${ FACES_HELP }), or place it against it` );
	const hit = touchingOf( self, params, mine, items, [ other ] )[ 0 ];
	if ( ! hit ) {

		const theirs = levelsOf( other, items );
		throw new ToolError( `against_item: its faces lie on ${ name } on plan, but not at its height (it's ${ round( mine.bottom ) } to ${ round( mine.top ) } m, item ${ at } ${ round( theirs.bottom ) } to ${ round( theirs.top ) } m): give the faces by number, or its level` );

	}

	return { index: at, label: other.params?.label || other.name || `item ${ at }`, faces: hit.faces };

}

// grout: { thickness (m), type } -> its thickness.
function groutArg( value ) {

	const grout = typeof value === 'number' ? { thickness: value } : value;
	if ( ! grout || typeof grout !== 'object' || Array.isArray( grout ) ) throw new ToolError( 'grout: { thickness (m), type: non-shrink }' );
	if ( grout.type !== undefined && grout.type !== null && grout.type !== 'non-shrink' ) throw new ToolError( 'grout.type: non-shrink' );
	return round3( number( grout.thickness, 'grout.thickness (m)', { min: 0.005, max: 0.2 } ) );

}

// dowels: { size, count | spacing, embed, projection, into, adhesive, face } -> { raw (its params),
// into (an index, or null), face ('top', faces, 'all', or null: worked out once placed) }.
const ADHESIVE_NAMES = { HITRE500: 'HIT-RE500', RE500: 'HIT-RE500', HITRE500V3: 'HIT-RE500', HITHY200: 'HIT-HY200', HY200: 'HIT-HY200', HITHY200A: 'HIT-HY200', HITHY200R: 'HIT-HY200', EPOXY: 'epoxy' };
function dowelsArg( value, code ) {

	if ( value === undefined || value === null ) return null;
	// A list of one, as an extrude takes a list.
	if ( Array.isArray( value ) && value.length === 1 ) value = value[ 0 ];
	else if ( Array.isArray( value ) ) throw new ToolError( 'dowels: one group here ({ size, count or spacing, embed, projection, into, adhesive, face }, or a list of one); a list of several is an extrude\'s (element extrude)' );
	if ( typeof value !== 'object' || ! value ) throw new ToolError( 'dowels: { size, count or spacing, embed, projection, into, adhesive, face }' );
	const keys = [ 'size', 'count', 'spacing', 'embed', 'projection', 'into', 'adhesive', 'face' ];
	for ( const key of Object.keys( value ) ) if ( ! keys.includes( key ) ) throw new ToolError( `dowels.${ key }: dowels take ${ keys.join( ', ' ) }` );
	const given = k => value[ k ] !== undefined && value[ k ] !== null && value[ k ] !== '';
	const raw = {};
	if ( given( 'size' ) ) raw.dowelSize = barSize( String( value.size ).trim(), code, 'dowels.size' );
	if ( given( 'count' ) && given( 'spacing' ) ) throw new ToolError( 'dowels: count or spacing, not both' );
	if ( given( 'count' ) ) {

		raw.dowelCount = number( value.count, 'dowels.count', { min: 1, max: 500 } );
		if ( ! Number.isInteger( raw.dowelCount ) ) throw new ToolError( 'dowels.count: a whole number' );

	}

	if ( given( 'spacing' ) ) raw.dowelAt = round3( number( value.spacing, 'dowels.spacing (m)', { min: 0.05, max: 1 } ) );
	if ( given( 'embed' ) ) raw.dowelEmbed = round3( number( value.embed, 'dowels.embed (m)', { min: 0.05, max: 3 } ) );
	if ( given( 'projection' ) ) raw.dowelProjection = round3( number( value.projection, 'dowels.projection (m)', { min: 0.05, max: 3 } ) );
	if ( given( 'adhesive' ) ) {

		const key = ADHESIVE_NAMES[ String( value.adhesive ).toUpperCase().replace( /[\s-]/g, '' ) ];
		if ( ! key ) throw new ToolError( `dowels.adhesive: ${ Object.keys( ADHESIVES ).join( ', ' ) } (epoxy: a generic epoxy anchoring adhesive)` );
		raw.adhesive = key;

	}

	let face = null;
	if ( given( 'face' ) ) {

		const list = String( value.face ).trim().toLowerCase() === 'top' ? 'top' : listArg( value.face );
		if ( list !== 'top' && list !== 'all' && ! ( list?.length && list.every( n => Number.isInteger( n ) && n >= 1 ) ) ) throw new ToolError( `dowels.face: 'top' (into what it stands on) or face numbers. ${ FACES_HELP }` );
		face = list;

	}

	let into = null;
	if ( given( 'into' ) ) {

		into = Number( value.into );
		if ( ! Number.isInteger( into ) || into < 0 ) throw new ToolError( 'dowels.into: the get_project index of what they go into' );

	}

	return { raw, into, face };

}

// A level in words, with its EL where the project has a datum: "-0.5 m (EL 2.118)".
const levelWords = ( m, el ) => `${ round3( m ) } m${ el === null || el === undefined ? '' : ` (EL ${ round3( m + el ).toFixed( 3 ) })` }`;

// What a pour takes, on level ground, as add_concrete says it (src/pour-works.js, as the editor works
// it out): placed where and at what level, the concrete to order, form contact (the faces cast
// against and those formed, with the way each faces), the forms' or falsework's summary, the bars by
// size, the dowels and their adhesive, grout, its checks, and that it's a planning aid. touched: the
// existing work it was cast against by index, [ { label, faces } ]; el: the project's datum.
function pourSaid( config, items, { touched = [], el = null } = {} ) {

	const kind = config.kind;
	const works = pourWorks( config, items );
	const { params, shape, levels } = works;
	const lvl = m => levelWords( m, el );
	if ( isExisting( params ) ) {

		const level = params.levelBy === 'level' && params.bottom !== null && kind !== SLAB ? `its bottom at ${ lvl( params.bottom ) } (top ${ lvl( levels.top ) })` : kind === SLAB && params.levelBy === 'level' && params.soffit !== null ? `its soffit at ${ lvl( params.soffit ) }` : 'on the ground under it';
		return `Placed ${ params.label }, ${ params.status === 'demo' ? 'to be demolished' : 'existing' } ${ elementOf( { kind, params } ).replace( '-', ' ' ) }, ${ level }: ${ shape.volume.toFixed( 2 ) } m³ in place. No forms, bars or concrete to order. ${ existingFlags( params, shape ).map( flag => flag.text ).join( ' ' ) }`;

	}

	const { plan, rebar, dowels, order, grout, support } = works;
	const nameOf = item => item.params?.label || item.name || 'it';
	// Only the kind's own words are worked out: the others' sizes aren't in its params.
	const what = {
		[ FOOTING ]: () => params.shape === 'pad' ? `a pad footing ${ params.width.toFixed( 2 ) } × ${ params.length.toFixed( 2 ) } m, ${ params.depth.toFixed( 2 ) } m deep` : `a ${ shape.length.toFixed( 1 ) } m strip footing${ isLoop( params.points ) ? ' round a loop' : '' }, ${ params.width.toFixed( 2 ) } m wide, ${ params.depth.toFixed( 2 ) } m deep`,
		[ WALL ]: () => `a ${ shape.length.toFixed( 1 ) } m wall${ isLoop( params.points ) ? ' round a loop' : '' }, ${ params.thickness.toFixed( 2 ) } m thick, ${ params.height.toFixed( 2 ) } m tall`,
		[ SLAB ]: () => `a ${ shape.area.toFixed( 1 ) } m² slab, ${ sizeText( params.thickness, params.code ) } thick${ params.support === 'on-grade' ? ', on grade' : '' }`,
		[ COLUMN ]: () => `a ${ params.section === 'round' ? `${ sizeText( params.width, params.code ) } round` : params.code === 'aci' ? `${ sizeText( params.width, 'aci' ) } × ${ sizeText( columnLength( params ), 'aci' ) }` : `${ Math.round( params.width * 1000 ) } × ${ Math.round( columnLength( params ) * 1000 ) } mm` } column, ${ params.height.toFixed( 2 ) } m tall`,
	}[ kind ]();
	let level = 'on the ground under it';
	if ( params.levelBy === 'footing' && support ) level = support.work ? `standing on ${ nameOf( support.item ) } (existing: ${ dowels?.groups.some( g => ! g.cast ) ? 'dowels drilled and epoxied into it' : 'no dowels into it' })` : `standing on ${ nameOf( support.item ) } (dowelled into it)`;
	else if ( params.levelBy === 'level' && kind !== SLAB ) level = `its bottom at ${ lvl( params.bottom ) }`;
	if ( kind === SLAB ) level = params.support === 'on-grade' ? 'on grade' : params.levelBy === 'level' && params.soffit !== null ? `its soffit at ${ lvl( params.soffit ) }` : `its soffit ${ params.height } m over the ground`;
	if ( params.levelBy === 'level' || ( support && fixedLevels( support.item, items ) ) ) level += `, its top at ${ lvl( levels.top ) }`;
	// The faces cast against and those formed, each with the way it faces.
	const compass = facesCompass( kind, params, config.heading ?? 0 );
	const face = n => `${ n } (${ compass[ n ] })`;
	const join = list => list.length > 1 ? `${ list.slice( 0, - 1 ).join( ', ' ) } and ${ list.at( - 1 ) }` : list[ 0 ] ?? '';
	const againstName = touched.length ? join( [ ...new Set( touched.map( t => t.label ) ) ] ) : works.touching.length ? join( works.touching.map( t => t.label ) ) : 'existing work or the earth';
	const all = Object.keys( compass ).map( Number );
	const cast = plan.against ? plan.against.faces : [];
	const formed = all.filter( n => ! cast.includes( n ) );
	const boxy = all.length <= 8;
	const castWords = boxy ? join( cast.map( face ) ) : cast.join( ', ' );
	const byItem = touched.length > 1 || ( touched.length === 1 && touched[ 0 ].faces.length !== cast.length ) ? ` (${ touched.map( t => `face${ t.faces.length > 1 ? 's' : '' } ${ t.faces.join( ', ' ) } on ${ t.label }` ).join( '; ' ) })` : '';
	const formedWords = formed.length && boxy ? `; formed ${ join( formed.map( face ) ) }` : '';
	const less = plan.against ? `, face${ cast.length > 1 ? 's' : '' } ${ castWords } cast against ${ againstName }${ byItem } (${ plan.against.area.toFixed( 1 ) } m² less)${ formedWords }` : '';
	const contact = plan.contact > 0 ? `${ plan.contact.toFixed( 1 ) } m² (${ Math.round( plan.contact / FT2 ).toLocaleString( 'en-CA' ) } ft²) of form contact${ less }` : plan.against ? `cast against on every face (no forms)${ boxy && cast.length ? `: ${ castWords } against ${ againstName }${ byItem }` : '' }` : 'cast against the earth (no forms)';
	const bars = rebar.bars.length ? `Rebar: ${ rebar.total.toFixed( 1 ) } kg (${ Math.round( rebar.total / LB ).toLocaleString( 'en-CA' ) } lb): ${ Object.entries( rebar.mass ).map( ( [ s, kg ] ) => `${ s } ${ kg.toFixed( 1 ) } kg` ).join( ', ' ) }; the bar list (marks, counts, lengths, shapes) is in the editor (the pour's Bar list).` : 'No bars: plain concrete.';
	// Sizes as the pour's code writes them: mm by CSA, inches by ACI.
	const mm = m => sizeText( m, params.code );
	const epoxied = dowels.groups.filter( g => ! g.cast );
	const castIn = dowels.groups.filter( g => g.cast );
	const doweled = [
		epoxied.length ? ` Dowels: ${ epoxied.map( g => `${ g.count } ${ g.size } drilled and epoxied into ${ g.into } (${ g.where }), ${ g.hole.words } holes ${ mm( g.embed ) } deep, lapped ${ mm( g.projection ) } into it, ${ mm( g.edge ) } from the existing edge at the least, ${ g.count > 1 ? `${ mm( g.spacing ) } apart at the least, ` : '' }adhesive about ${ Math.round( g.adhesive.perHole ) } mL a hole: ${ g.adhesive.cartridges } × ${ g.adhesive.cartridge } mL cartridge${ g.adhesive.cartridges > 1 ? 's' : '' } of ${ g.adhesive.name }` ).join( '; ' ) } (typical adhesive-anchor values: verify against the adhesive maker's ESR / CCMC data and calculator; GPR scan the existing concrete for bars before drilling); in the bar list.` : '',
		castIn.length ? ` Cast-in dowels: ${ castIn.map( g => `${ g.count } ${ g.size } into ${ g.into }, ${ mm( g.embed ) } in and ${ mm( g.projection ) } out (${ mm( g.length ) } long)` ).join( '; ' ) }; set before it's poured, in the bar list.` : '',
	].join( '' );
	const grouted = grout ? ` Grout: ${ grout.flag.text }` : '';
	const pour = params.pour ? ` In ${ params.pour }.` : '';
	const flags = [ ...pourFlags( kind, params, shape, levels ), ...plan.flags, ...rebar.flags ];
	const onLevel = kind === SLAB && params.support !== 'on-grade' ? ' (its shores from flat ground at its level; the editor takes them from the ground under each)' : '';
	// The forms' name, unless their summary starts with it.
	const forms = plan.summary.toLowerCase().startsWith( plan.label.toLowerCase() ) ? `${ capitalised( plan.summary ) }${ onLevel }` : `${ capitalised( plan.label ) }${ onLevel }: ${ plan.summary }`;
	return `Placed ${ params.label }, ${ what }, ${ level }: ${ order.neat.toFixed( 2 ) } m³ neat (${ order.yd3.toFixed( 2 ) } yd³), order ${ order.order.toFixed( 2 ) } m³ with ${ order.waste } % waste; ${ contact }. ${ forms }. ${ bars }${ doweled }${ grouted }${ pour }${ checks( flags ) } ${ CONCRETE_AID }`;

}

// The items an element's dowels name (into): one group's, or each of a list's.
const dowelIntos = dowels => ( Array.isArray( dowels ) ? dowels : [ dowels ] ).map( d => d?.into );

// Several pours in one change: each element made as add_concrete makes it, in turn, "$n" naming the
// nth placed before it; any refusal refuses the lot (nothing's saved); their takeoff together.
async function addConcreteBatch( context, args ) {

	const elements = Array.isArray( args.elements ) ? args.elements : null;
	if ( ! elements?.length || elements.length > 50 ) throw new ToolError( 'elements: 1 to 50 add_concrete arguments, each with its element' );
	const schema = TOOLS.find( t => t.name === 'add_concrete' ).inputSchema;
	const embedSchema = TOOLS.find( t => t.name === 'add_embed' ).inputSchema;
	const prepared = [];
	let indexed = false;
	for ( const [ i, raw ] of elements.entries() ) {

		if ( ! raw || typeof raw !== 'object' || Array.isArray( raw ) ) throw new ToolError( `elements[${ i }]: add_concrete's arguments, { element, ... }` );
		if ( raw.element === 'embed' ) {

			// Anchor rods, as add_embed takes them; into "$n" (one placed before it) or an index.
			const el = await elevationsOf( context, 'add_embed', coerced( embedSchema, { ...raw, project_id: args.project_id } ) );
			const into = typeof el.into === 'string' && /^\s*\$\d+\s*$/.test( el.into ) ? el.into.trim() : null;
			try {

				if ( into !== null && Number( into.slice( 1 ) ) >= i ) throw new ToolError( `${ into } is element ${ into.slice( 1 ) }, not one placed before it` );
				const index = into === null ? embedInto( el.into ) : null;
				if ( index !== null ) indexed = true;
				prepared.push( { ...el, embed: { raw: embedRaw( el, into !== null || index !== null ), into: into ?? index } } );

			} catch ( err ) {

				if ( err instanceof ToolError ) throw new ToolError( `elements[${ i }] (embed): ${ err.message }` );
				throw err;

			}

			continue;

		}

		// As add_concrete takes it: levels as EL, outlines and paths off an underlay's layers.
		const el = await fromLayers( kit(), context, await elevationsOf( context, 'add_concrete', coerced( schema, { ...raw, project_id: args.project_id } ) ) );
		// A reference to one before it ("$0") is to what this batch placed; anything else, get_project's.
		const refs = [ el.on, el.against_item, ...dowelIntos( el.dowels ) ];
		if ( el.against !== undefined && el.against !== null && /\$/.test( JSON.stringify( el.against ) ) ) {

			el.against_item = [ ...( listArg( el.against_item ) ?? [] ), ...listArg( el.against ) ];
			delete el.against;

		}

		const bare = v => typeof v === 'number' || ( typeof v === 'string' && /^\s*\d+\s*$/.test( v ) );
		if ( refs.some( v => ( listArg( v ) ?? [] ).some( w => typeof w === 'number' ) ) || bare( el.against ) ) indexed = true;
		for ( const ref of [ el.on, el.against_item, ...dowelIntos( el.dowels ) ].flatMap( v => listArg( v ) ?? [] ) ) {

			if ( typeof ref === 'string' && Number( ref.slice( 1 ) ) >= i ) throw new ToolError( `elements[${ i }]: ${ ref } is element ${ ref.slice( 1 ) }, not one placed before it` );

		}

		prepared.push( el );

	}

	if ( indexed && ( args.version === undefined || args.version === null ) ) throw new ToolError( 'version: an element names a get_project index, so the version those indexes are from' );
	return await change( context, args.project_id, layout => {

		const base = layout.items.length;
		const ref = v => {

			if ( v === undefined || v === null ) return v;
			const list = listArg( v );
			const resolved = ( Array.isArray( list ) ? list : [] ).map( w => typeof w === 'string' && w.startsWith( '$' ) ? base + Number( w.slice( 1 ) ) : w );
			return Array.isArray( v ) || resolved.length > 1 ? resolved : resolved[ 0 ];

		};
		const made = [];
		for ( const [ i, el ] of prepared.entries() ) {

			if ( el.embed ) {

				try {

					const { raw, into } = el.embed;
					const config = placeEmbed( layout, el, { ...raw }, typeof into === 'string' ? base + Number( into.slice( 1 ) ) : into );
					made.push( { config, index: layout.items.length - 1, said: ( items, at ) => embedSaid( config, items, at, normaliseDatum( layout.extras?.datum ).el ) } );

				} catch ( err ) {

					if ( err instanceof ToolError ) throw new ToolError( `elements[${ i }] (embed): ${ err.message } Nothing was placed.` );
					throw err;

				}

				continue;

			}

			const args1 = { ...el, version: args.version ?? 0, on: ref( el.on ), against_item: ref( el.against_item ), ...el.dowels ? { dowels: Array.isArray( el.dowels ) ? el.dowels.map( d => d && typeof d === 'object' ? { ...d, into: ref( d.into ) } : d ) : { ...el.dowels, into: ref( el.dowels.into ) } } : {} };
			for ( const key of [ 'on', 'against_item', 'dowels', 'version' ] ) if ( args1[ key ] === undefined ) delete args1[ key ];
			// A bare number in against is a face here unless the element was given version itself.
			if ( el.version === undefined && args1.against !== undefined ) delete args1.version;
			try {

				// An extruded pour as add_concrete makes one (mcp-shapes.js), any other pour here.
				const one = el.element === 'extrude' ? extrudeMaker( kit(), args1 ).make( layout ) : concreteMaker( args1 ).make( layout );
				layout.items.push( one.config );
				made.push( { ...one, index: layout.items.length - 1 } );

			} catch ( err ) {

				if ( err instanceof ToolError ) throw new ToolError( `elements[${ i }] (${ el.element ?? '?' }): ${ err.message } Nothing was placed.` );
				throw err;

			}

		}

		const el = normaliseDatum( layout.extras?.datum ).el;
		const said = made.map( ( { config, touched, said: words, index: at }, i ) => `[$${ i } = index ${ base + i }] ${ ( words ? words( layout.items, at ) : pourSaid( config, layout.items, { touched, el } ) ).replace( ` ${ CONCRETE_AID }`, '' ) }` );
		// Their lines alone, worked out among everything in the project.
		const table = tabulate( linesOf( made.map( m => m.config ), null, layout.items ), { groupBy: made.some( m => m.config.params.pour ) ? 'pour' : 'status' } );
		return `${ said.join( '\n' ) }\nTogether: ${ JSON.stringify( { rows: table.rows.map( rowOut ), total: rowOut( table.total ) } ) }\n${ CONCRETE_AID }`;

	}, indexed ? { version: args.version } : {} );

}

// The project's takeoff (src/takeoff-design.js), grouped, as JSON rows and CSV.
async function takeoffOf( { env, account }, args ) {

	const row = await ownProject( env, account, args.project_id );
	const groupBy = args.group_by ?? 'status';
	if ( ! GROUP_BY.includes( groupBy ) ) throw new ToolError( `group_by: ${ GROUP_BY.join( ', ' ) }` );
	const truckM3 = args.truck_m3 === undefined || args.truck_m3 === null ? TRUCK_M3 : number( args.truck_m3, 'truck_m3 (m³ a truck)', { min: 1, max: 15 } );
	const table = tabulate( linesOf( row.layout.items ), { groupBy, truckM3 } );
	if ( ! table.rows.length ) return text( 'Nothing to take off: no new or demo concrete, existing structures to demolish or anchor rods.' );
	return text( { group_by: groupBy, truck_m3: truckM3, rows: table.rows.map( rowOut ), total: rowOut( table.total ), csv: table.csv, note: `Concrete ordered per group to the next 0.25 m³ with each pour's waste; trucks of ${ truckM3 } m³ per group. Adhesive in whole cartridges and grout in 25 kg bags of about ${ 0.0125 } m³ (10 % over): verify with the makers. ${ CONCRETE_AID }` } );

}

// Anchor rods (src/embed-design.js) into a pour or existing work (its id, at its top), or at a
// point and level.
async function addEmbed( context, args ) {

	const into = embedInto( args.into );
	const raw = embedRaw( args, into !== null );
	return await change( context, args.project_id, layout => {

		const config = placeEmbed( layout, args, { ...raw }, into );
		return embedSaid( config, layout.items, layout.items.length - 1, normaliseDatum( layout.extras?.datum ).el );

	}, into !== null ? { version: args.version ?? null } : {} );

}

// add_embed's into: a get_project index, or null.
function embedInto( value ) {

	if ( value === undefined || value === null || value === '' ) return null;
	const into = Number( value );
	if ( ! Number.isInteger( into ) || into < 0 ) throw new ToolError( 'into: the get_project index of the pour or existing structure they go into' );
	return into;

}

// add_embed's arguments as an embed's params (but where it's set in, and its label): checked before
// anything's read. hasInto: they go into something (not at a level).
function embedRaw( args, hasInto ) {

	const given = value => value !== undefined && value !== null && value !== '';
	const raw = {};
	if ( given( args.size ) ) {

		const size = String( args.size ).trim().replace( /in(ch)?$/i, '"' ).replace( /^m/, 'M' );
		if ( ! Object.hasOwn( ROD_SIZES, size ) ) throw new ToolError( `size: ${ Object.keys( ROD_SIZES ).join( ', ' ) }` );
		raw.size = size;

	}

	if ( given( args.pattern ) ) {

		if ( ! EMBED_PATTERNS.includes( args.pattern ) ) throw new ToolError( `pattern: ${ EMBED_PATTERNS.join( ' or ' ) }` );
		raw.pattern = args.pattern;

	}

	const whole = ( key, min, max ) => {

		const n = number( args[ key ], key, { min, max } );
		if ( ! Number.isInteger( n ) ) throw new ToolError( `${ key }: a whole number` );
		return n;

	};
	if ( given( args.diameter ) ) raw.diameter = round3( number( args.diameter, 'diameter (m)', { min: 0.05, max: 5 } ) );
	if ( given( args.count ) ) raw.count = whole( 'count', 1, 64 );
	if ( given( args.rows ) ) raw.rows = whole( 'rows', 1, 20 );
	if ( given( args.cols ) ) raw.cols = whole( 'cols', 1, 20 );
	if ( given( args.spacing ) ) {

		const list = listArg( args.spacing );
		if ( ! Array.isArray( list ) || ! list.length || list.length > 2 ) throw new ToolError( 'spacing: m apart, or [ across, along ]' );
		[ raw.spacingX, raw.spacingY ] = [ list[ 0 ], list[ 1 ] ?? list[ 0 ] ].map( v => round3( number( v, 'spacing (m)', { min: 0.02, max: 5 } ) ) );

	}

	if ( ( raw.rows || raw.cols || raw.spacingX ) && ( raw.pattern ?? 'circle' ) === 'circle' && ! given( args.pattern ) ) raw.pattern = 'grid';
	if ( given( args.projection ) ) raw.projection = round3( number( args.projection, 'projection (m)', { min: 0.01, max: 2 } ) );
	if ( given( args.embed ) ) raw.embed = round3( number( args.embed, 'embed (m)', { min: 0.03, max: 3 } ) );
	if ( given( args.sleeves ) ) {

		if ( typeof args.sleeves !== 'object' ) throw new ToolError( 'sleeves: { diameter (m), length (m) }' );
		raw.sleeveDia = round3( number( args.sleeves.diameter, 'sleeves.diameter (m)', { min: 0.01, max: 0.3 } ) );
		raw.sleeveLength = round3( number( args.sleeves.length, 'sleeves.length (m)', { min: 0.01, max: 2 } ) );

	}

	if ( args.template === false ) raw.template = false;
	if ( given( args.plate ) ) {

		if ( typeof args.plate !== 'object' ) throw new ToolError( 'plate: { width, length, thickness } (m)' );
		raw.plateWidth = round3( number( args.plate.width, 'plate.width (m)', { min: 0.05, max: 3 } ) );
		raw.plateLength = round3( number( args.plate.length ?? args.plate.width, 'plate.length (m)', { min: 0.05, max: 3 } ) );
		if ( given( args.plate.thickness ) ) raw.plateThickness = round3( number( args.plate.thickness, 'plate.thickness (m)', { min: 0.005, max: 0.15 } ) );

	}

	if ( given( args.grout ) ) {

		if ( ! raw.plateWidth ) throw new ToolError( 'grout: under a plate (give plate: { width, length, thickness }); grout on a pour\'s top is add_concrete\'s grout' );
		raw.grout = groutArg( args.grout );

	}

	// Post-installed (drilled and bonded) or cast in; an adhesive named alone means post-installed.
	if ( given( args.install ) ) {

		const install = String( args.install ).trim().toLowerCase().replace( /[\s_]+/g, '-' ).replace( /^castin$/, 'cast-in' ).replace( /^post-?installed$/, 'post-installed' );
		if ( ! EMBED_INSTALLS.includes( install ) ) throw new ToolError( `install: ${ EMBED_INSTALLS.join( ' or ' ) } (left out: cast into new concrete, post-installed into existing)` );
		raw.install = install;

	}

	if ( given( args.adhesive ) ) {

		const key = ADHESIVE_NAMES[ String( args.adhesive ).toUpperCase().replace( /[\s-]/g, '' ) ];
		if ( ! key ) throw new ToolError( `adhesive: ${ Object.keys( ADHESIVES ).join( ', ' ) } (epoxy: a generic epoxy anchoring adhesive)` );
		if ( raw.install === 'cast-in' ) throw new ToolError( 'adhesive: cast-in rods take none; it\'s for post-installed ones (install: post-installed)' );
		raw.adhesive = key;

	}

	if ( given( args.bars ) ) {

		if ( typeof args.bars !== 'object' ) throw new ToolError( 'bars: { per_rod (1-4), size, length (m) }' );
		raw.barsPerRod = Math.round( number( args.bars.per_rod ?? args.bars.count ?? 2, 'bars.per_rod', { min: 0, max: 4 } ) );
		if ( given( args.bars.size ) ) {

			const size = String( args.bars.size ).trim().toUpperCase().replace( /^(\d+)M$/, '$1M' );
			if ( ! Object.hasOwn( BARS, size ) ) throw new ToolError( `bars.size: ${ Object.keys( BARS ).join( ', ' ) }` );
			raw.barSize = size;

		}

		if ( given( args.bars.length ) ) raw.barLength = round3( number( args.bars.length, 'bars.length (m)', { min: 0.2, max: 6 } ) );

	}

	// In a side face: where on it (the face itself is looked up in placeEmbed, with what it's in).
	const sideArgs = [ 'below', 'level', 'along', 'turn' ].filter( key => given( args[ key ] ) );
	if ( given( args.face ) ) {

		if ( ! hasInto ) throw new ToolError( 'face: with into (the pour or existing structure whose side they go in)' );
		const word = String( args.face ).trim().toLowerCase();
		if ( ! Object.hasOwn( COMPASS, word ) && ! ( Number.isInteger( Number( args.face ) ) && Number( args.face ) >= 1 ) ) throw new ToolError( 'face: its number (1, 2...) or north, east, south or west' );
		if ( given( args.below ) && given( args.level ) ) throw new ToolError( 'below or level, not both' );
		if ( given( args.below ) ) raw.below = round3( number( args.below, 'below (m)', { min: 0, max: 100 } ) );
		if ( given( args.along ) ) raw.along = round3( number( args.along, 'along (m)', { min: - 100, max: 100 } ) );
		if ( given( args.turn ) ) raw.turn = Math.round( number( args.turn, 'turn (degrees)', { min: - 180, max: 180 } ) * 10 ) / 10;
		if ( given( args.grout ) ) throw new ToolError( 'grout: under a plate on a pour\'s top; not in a side face' );

	} else if ( sideArgs.length ) throw new ToolError( `${ sideArgs.join( ', ' ) }: in a side face (give face)` );

	if ( ! hasInto && ( ! given( args.east ) || ! given( args.north ) || ! given( args.top ) ) ) throw new ToolError( 'into (the index of the pour or existing structure), or east, north and top' );
	if ( hasInto && given( args.top ) ) throw new ToolError( 'top: they stand out of the top of what they go into; leave top out with into' );
	if ( given( args.top ) ) raw.top = round3( number( args.top, 'top (m above the site point)', { min: - 1000, max: 9000 } ) );
	return raw;

}

// Anchor rods placed in a layout (pushed onto its items): raw from embedRaw, into an index or null.
// Their config.
function placeEmbed( layout, args, raw, into ) {

	const given = value => value !== undefined && value !== null && value !== '';
	let at = given( args.east ) || given( args.north ) ? where( args ) : null;
	let facing = given( args.heading ) ? turned( args.heading ) : 0;
	if ( into !== null ) {

		const target = layout.items[ index( layout, into ) ];
		if ( ! ringsOnSite( target ) ) throw new ToolError( `into: item ${ into } is ${ target.name ?? 'something else' }, not a concrete pour, an extruded pour or an existing structure` );
		target.id ??= newId();
		raw.on = target.id;
		at ??= { east: Number( target.east ) || 0, north: Number( target.north ) || 0 };
		if ( ! given( args.heading ) ) facing = Number( target.heading ) || 0;
		if ( given( args.face ) ) {

			const levels = levelsOf( target, layout.items );
			const faces = sideFaces( target, layout.items, levels );
			const level = given( args.level ) ? number( args.level, 'level (m)', { min: - 1000, max: 9000 } ) : null;
			const word = String( args.face ).trim().toLowerCase();
			const face = Object.hasOwn( COMPASS, word ) ? faceTowards( faces, word, level ?? levels.top - ( raw.below ?? 0.3 ) ) : faces.find( f => f.n === Number( args.face ) );
			if ( ! face ) throw new ToolError( `face: ${ target.name ?? 'it' } has ${ Object.hasOwn( COMPASS, word ) ? `no face towards the ${ word }` : `no face ${ args.face }` }; its faces: ${ faces.map( faceWords ).join( ', ' ) }` );
			raw.face = face.n;
			if ( level !== null ) raw.below = round3( levels.top - level );
			if ( raw.below < 0 ) throw new ToolError( 'level: above the concrete\'s top' );

		}

	}

	raw.label = given( args.label ) && String( args.label ).trim() ? labelFree( layout, String( args.label ).trim().slice( 0, 12 ) ) : nextEmbedLabel( labelsIn( layout ) );
	const config = { name: raw.label, kind: EMBED, params: {}, east: at.east, north: at.north, up: null, heading: facing, scale: 1 };
	// Into existing work they're post-installed anyway (install saved only when asked for); into new
	// concrete, an adhesive alone makes them post-installed.
	const concrete = embedConcrete( { ...config, params: saveEmbed( normaliseEmbed( raw ) ) }, layout.items );
	if ( concrete?.existing && raw.install === 'cast-in' ) throw new ToolError( `install: ${ concrete.label } is existing concrete: rods can only be drilled and bonded into it (post-installed; leave install out)` );
	if ( raw.adhesive && ! raw.install && ! concrete?.existing ) raw.install = 'post-installed';
	const params = normaliseEmbed( raw );
	config.name = params.label;
	config.params = saveEmbed( params );
	layout.items.push( config );
	return config;

}

// What anchor rods take, and their checks, as add_embed says it.
function embedSaid( config, items, at, el ) {

	const params = normaliseEmbed( config.params );
	const concrete = embedConcrete( config, items );
	const take = embedTakeoff( params, concrete );
	// Sizes as the pour they're in writes them: mm by CSA, inches by ACI.
	const mm = m => sizeText( m, take.code );
	const pattern = params.pattern === 'circle' ? ( params.count === 1 ? 'a single rod' : `a ${ mm( params.diameter ) } bolt circle` ) : `a ${ params.rows } × ${ params.cols } grid at ${ mm( params.spacingX ) } × ${ mm( params.spacingY ) }`;
	const post = take.install === 'post-installed';
	const how = concrete?.existing ? 'existing: drilled and epoxied' : post ? 'post-installed: drilled and bonded' : 'cast in';
	const into = concrete ? ` into ${ concrete.label } (${ how })` : post ? ' (post-installed: drilled and bonded)' : '';
	const fixed = concrete ? fixedLevels( concrete.item, items ) : null;
	const onFace = concrete?.placement;
	const top = onFace ? `, in its ${ faceWords( onFace.face ) }: the plate's middle ${ mm( params.below ) } below its top${ fixed ? ` (${ levelWords( onFace.origin[ 2 ], el ) })` : '' }${ params.along ? `, ${ mm( Math.abs( params.along ) ) } ${ params.along > 0 ? 'right' : 'left' } of the face's middle` : '' }${ params.turn ? `, turned ${ params.turn }°` : '' }, the rods level into it` : concrete ? ( fixed ? `, its top at ${ levelWords( fixed.top, el ) }` : ', at its top' ) : params.top !== null ? `, the concrete's top at ${ levelWords( params.top, el ) }` : '';
	const rods = [ ...take.rods.map( r => `${ r.mark }: ${ r.count } × ${ r.size } × ${ mm( r.length ) }` ), ...take.bars ? [ `bars ${ take.bars.mark }: ${ take.bars.count } × ${ take.bars.size } × ${ mm( take.bars.length ) } (${ take.bars.kg } kg)` ] : [] ].join( '; ' );
	const parts = [ `${ take.nuts } nuts`, `${ take.washers } washers` ];
	if ( take.sleeves ) parts.push( `${ take.sleeves.count } sleeves ${ mm( take.sleeves.diameter ) } × ${ mm( take.sleeves.length ) }` );
	if ( take.template ) parts.push( 'a setting template' );
	if ( take.plate ) parts.push( `a ${ mm( take.plate.width ) } × ${ mm( take.plate.length ) } × ${ mm( take.plate.thickness ) } base plate` );
	const notes = take.flags.filter( f => f.level === 'note' && f.id !== 'rods' ).map( f => f.text ).join( ' ' );
	return `Placed ${ params.label } (index ${ at }), ${ take.rods[ 0 ].count } ${ params.size } anchor rod${ take.rods[ 0 ].count > 1 ? 's' : '' } in ${ pattern }${ into }${ top }. Rods: ${ rods } (${ mm( params.embed ) } embedded + ${ mm( params.projection ) } out + the nut and washer${ post ? ', threaded full length' : '' }). ${ parts.join( ', ' ) }.${ checks( take.flags ) } ${ notes }`;

}

// Anchor rods as get_project lists them.
function embedOut( item, items ) {

	const params = normaliseEmbed( item.params );
	const intoIndex = params.on ? items.findIndex( other => other.id === params.on ) : - 1;
	const out = { element: EMBED, label: params.label, size: params.size, pattern: params.pattern, rods: params.pattern === 'circle' ? params.count : params.rows * params.cols, embed: params.embed, projection: params.projection };
	if ( params.pattern === 'circle' ) out.diameter = params.diameter;
	if ( intoIndex >= 0 ) out.into = intoIndex;
	if ( params.top !== null ) out.top = params.top;
	if ( params.face > 0 ) {

		const into = intoIndex >= 0 ? items[ intoIndex ] : null;
		const face = into ? sideFaces( into, items ).find( f => f.n === params.face ) : null;
		Object.assign( out, { face: params.face, face_words: face ? faceWords( face ) : `face ${ params.face } (not found)`, below: params.below, along: params.along, turn: params.turn } );
		// Where they are: the plate's middle on the face (their east and north don't place them).
		const placed = embedConcrete( item, items )?.placement;
		if ( placed ) out.plate_middle = { east: round( placed.origin[ 0 ] ), north: round( placed.origin[ 1 ] ), level: round3( placed.origin[ 2 ] ) };

	}

	if ( params.barsPerRod > 0 ) out.bars = { per_rod: params.barsPerRod, size: params.barSize, length: params.barLength };
	if ( params.install ) out.install = params.install;
	if ( params.install === 'post-installed' || params.adhesive !== 'epoxy' ) out.adhesive = params.adhesive;
	return out;

}

// A section line (src/site-section.js, the editor's section-lines.js): its origin the middle of A
// and B, its points from there, lettered in turn; the reply says what it cuts (concrete and existing
// structures, as far as the server can tell: the ground and the earthworks are the editor's).
async function addSection( context, args ) {

	const at = ( p, name ) => {

		if ( ! p || typeof p !== 'object' ) throw new ToolError( `${ name }: { east, north }` );
		return [ round( number( p.east, `${ name }.east`, { min: - 20000, max: 20000 } ) ), round( number( p.north, `${ name }.north`, { min: - 20000, max: 20000 } ) ) ];

	};
	const [ a, b ] = [ at( args.a, 'a' ), at( args.b, 'b' ) ];
	if ( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) < 0.5 ) throw new ToolError( 'a and b are less than 0.5 m apart' );
	if ( args.looks !== undefined && ! [ 'left', 'right' ].includes( args.looks ) ) throw new ToolError( 'looks: left or right (of a -> b)' );
	const label = args.label === undefined || args.label === null ? null : String( args.label ).trim().toUpperCase();
	if ( label !== null && ! /^[A-Z]{1,3}$/.test( label ) ) throw new ToolError( 'label: a letter, A to ZZZ' );
	const below = args.below === undefined || args.below === null ? undefined : number( args.below, 'below (m)', { min: 0.5, max: 20 } );
	return await change( context, args.project_id, layout => {

		const used = layout.items.filter( item => item.kind === SECTION ).map( item => normalizeSection( item.params ).label );
		if ( label && used.includes( label ) ) throw new ToolError( `There's a section ${ label }-${ label } already: give another label, or leave it out for the next free one` );
		const letter = label ?? nextLetter( used );
		const middle = [ round( ( a[ 0 ] + b[ 0 ] ) / 2 ), round( ( a[ 1 ] + b[ 1 ] ) / 2 ) ];
		const params = saveSection( { points: [ a, b ].map( p => [ round3( p[ 0 ] - middle[ 0 ] ), round3( p[ 1 ] - middle[ 1 ] ) ] ), label: letter, looks: args.looks === 'right' ? - 1 : 1, ...below !== undefined ? { below } : {} } );
		const config = { kind: SECTION, name: sectionName( { label: letter } ), params, east: middle[ 0 ], north: middle[ 1 ], up: null, heading: 0, scale: 1 };
		layout.items.push( config );
		const line = lineOfSection( config );
		const p = q => `(${ round( q[ 0 ] ) }, ${ round( q[ 1 ] ) })`;
		// What it cuts of the concrete and existing structures.
		const concrete = concreteSources( kit(), layout.items );
		const parts = siteSection( sectionLine( line.a, line.b, line.looks ), { concrete } ).parts;
		const cuts = [ ...new Set( parts.map( part => `${ part.name }${ part.kind === 'existing' || part.kind === 'demo' ? ` (${ part.kind })` : '' }` ) ) ];
		return `Added ${ sectionName( { label: letter } ) } (index ${ layout.items.length - 1 }) from ${ p( line.a ) } to ${ p( line.b ) }, ${ round( line.length ) } m, looking ${ looksText( line ) }. ${ cuts.length ? `It cuts ${ cuts.join( ', ' ) }` : 'It cuts no concrete or existing structures' } (and the ground, and whatever's dug or placed there, in the editor). The drawing, to scale, is in the editor (its P panel's Open section), and view_section shows it here.`;

	} );

}

// An existing structure (src/existing-design.js): an outline (points, or a rectangle) between its
// bottom and its top, saved as the editor saves it, labelled E1, E2... in turn.
async function addExisting( context, args ) {

	const given = value => value !== undefined && value !== null;
	const raw = {};
	if ( given( args.status ) && ! [ 'existing', 'demo' ].includes( args.status ) ) throw new ToolError( 'status must be existing or demo' );
	if ( args.status === 'demo' ) raw.status = 'demo';
	// Its chamfers (and its steps, condition, verify and adjacency in the change: mcp-shapes.js).
	Object.assign( raw, existingArgs( kit(), args ).raw );
	if ( given( args.colour ) ) {

		if ( typeof args.colour !== 'string' || ! /^#[0-9a-f]{6}$/i.test( args.colour ) ) throw new ToolError( 'colour: #rrggbb' );
		raw.colour = args.colour;

	}

	// Its levels: bottom and top, bottom and height, top and height, or height alone on the ground.
	const level = name => number( args[ name ], `${ name } (m above the site point)`, { min: - 1000, max: 9000 } );
	const has = { bottom: given( args.bottom ), top: given( args.top ), height: given( args.height ) };
	if ( has.bottom && has.top && has.height ) throw new ToolError( 'Two of bottom, top and height, not all three' );
	const height = has.height ? number( args.height, 'height (m)', { min: 0.05, max: 100 } ) : null;
	if ( has.bottom && has.top ) {

		const [ bottom, top ] = [ level( 'bottom' ), level( 'top' ) ];
		if ( top - bottom < 0.05 ) throw new ToolError( 'top must be at least 0.05 m over bottom' );
		if ( top - bottom > 100 ) throw new ToolError( `top is ${ round( top - bottom ) } m over bottom: an existing structure is 100 m tall at the most` );
		Object.assign( raw, { levelBy: 'level', bottom, height: round3( top - bottom ) } );

	} else if ( has.bottom ) Object.assign( raw, { levelBy: 'level', bottom: level( 'bottom' ), ...( height !== null ? { height } : {} ) } );
	else if ( has.top ) {

		if ( height === null ) throw new ToolError( 'top needs bottom or height with it (else it stands on the ground, 1 m tall)' );
		Object.assign( raw, { levelBy: 'level', bottom: round3( level( 'top' ) - height ), height } );

	} else if ( height !== null ) raw.height = height;
	// Where: its outline's corners, or a rectangle turned to a heading.
	let at, facing = 0;
	if ( given( args.points ) ) {

		if ( given( args.width ) || given( args.length ) ) throw new ToolError( 'Either points (its outline) or east, north, width and length (a rectangle), not both' );
		if ( ! Array.isArray( args.points ) || args.points.length < MIN_POINTS || args.points.length > MAX_POINTS ) throw new ToolError( `points: ${ MIN_POINTS } to ${ MAX_POINTS } { east, north }, round its outline` );
		const world = args.points.map( ( p, i ) => [ round( number( p?.east, `points[${ i }].east`, { min: - 20000, max: 20000 } ) ), round( number( p?.north, `points[${ i }].north`, { min: - 20000, max: 20000 } ) ) ] );
		const placed = pathPlacement( world, 0 );
		raw.points = placed.points;
		if ( ! isSimple( raw.points ) ) throw new ToolError( 'points: its edges cross, or two corners are in one place: give the outline corner by corner, round it one way' );
		at = { east: placed.east, north: placed.north };

	} else {

		if ( ! given( args.width ) || ! given( args.length ) ) throw new ToolError( 'points (its outline), or east, north, width and length (a rectangle)' );
		raw.points = rectangleOutline( number( args.width, 'width (m)', { min: 0.05, max: 500 } ), number( args.length, 'length (m)', { min: 0.05, max: 500 } ) );
		at = where( args );
		facing = turned( args.heading );

	}

	return await change( context, args.project_id, layout => {

		const label = given( args.label ) && String( args.label ).trim() ? labelFree( layout, String( args.label ).trim().slice( 0, 24 ) ) : nextExistingLabel( labelsIn( layout ) );
		const more = existingAfter( kit(), layout, args, { ...raw, label } );
		const params = normaliseExisting( more.params );
		if ( more.at ) [ at, facing ] = [ more.at, 0 ];
		const config = { name: label, kind: EXISTING, params: saveExisting( params ), east: at.east, north: at.north, up: null, heading: facing, scale: 1 };
		layout.items.push( config );
		const shape = existingShape( params );
		const levels = existingLevels( params, 0 );
		const el = normaliseDatum( layout.extras?.datum ).el;
		const where = params.levelBy === 'level' ? `its bottom at ${ levels.bottom.toFixed( 3 ) } m${ el === null ? '' : ` (EL ${ round3( levels.bottom + el ).toFixed( 3 ) })` }, its top at ${ levels.top.toFixed( 3 ) } m${ el === null ? '' : ` (EL ${ round3( levels.top + el ).toFixed( 3 ) })` }` : `on the ground under it, ${ params.height.toFixed( 2 ) } m tall`;
		const demo = params.status === 'demo' ? ` To be demolished: about ${ shape.volume.toFixed( 2 ) } m³ to break out and haul (about ${ ( shape.volume * 2.4 ).toFixed( 1 ) } t if it's concrete).` : '';
		return `Placed ${ label } (index ${ layout.items.length - 1 }), ${ params.status === 'demo' ? 'an existing structure to be demolished' : 'an existing structure' }, ${ params.points.length } corners, ${ shape.area.toFixed( 2 ) } m² on plan, ${ where }: ${ shape.volume.toFixed( 2 ) } m³.${ demo } add_concrete's on and against take its index: new pours stand on it, are cast against it, and are dowelled into it (drilled and epoxied).${ existingTail( params, layout.items ) }`;

	}, given( args.adjacent ) ? { version: args.version ?? null } : {} );

}

const round3 = v => Math.round( v * 1000 ) / 1000;

// An existing structure as get_project lists it.
function existingOut( item, items = [] ) {

	const params = normaliseExisting( item.params );
	const shape = existingShape( params );
	const out = { element: EXISTING, label: params.label, status: params.status, points: pointsOut( { ...item, params } ), area: round( shape.area ), height: params.height, volume: round3( shape.volume ) };
	if ( params.levelBy === 'level' ) Object.assign( out, { bottom: params.bottom, top: round3( params.bottom + params.height ) } );
	if ( params.colour ) out.colour = params.colour;
	Object.assign( out, existingMore( item, items, params ) );
	if ( item.id ) out.id = item.id;
	return out;

}

const capitalised = words => String( words ).charAt( 0 ).toUpperCase() + String( words ).slice( 1 );

// A drafted markup in words, with what it comes to on plan (m: markup-design.js measureDrafting):
// "a closed polyline of 4 points, 30.0 m round, 50.0 m²", "a circle of radius 5.0 m", and how it's
// drawn when it isn't medium and solid.
function draftedWords( params, m ) {

	const how = [ params.weight, params.style ].filter( Boolean );
	const drawn = how.length ? ` (${ how.join( ', ' ) })` : '';
	const area = m.area !== null ? `, ${ formatArea( m.area ) }` : '';
	if ( params.type === 'line' ) return `a line ${ formatLength( m.length ) } long${ drawn }`;
	if ( params.type === 'polyline' ) return `${ params.closed ? 'a closed polyline' : 'a polyline' } of ${ params.points.length } points, ${ formatLength( m.length ) }${ params.closed ? ' round' : ' long' }${ area }${ drawn }`;
	if ( params.type === 'arc' ) return `an arc of radius ${ formatLength( m.radius ) }, ${ formatLength( m.length ) } long${ drawn }`;
	if ( params.type === 'circle' ) return `a circle of radius ${ formatLength( m.radius ) }${ area }${ drawn }`;
	return `a rectangle ${ formatLength( m.width ).replace( / m$/, '' ) } × ${ formatLength( m.height ) }${ area }${ drawn }`;

}

// A markup (src/markups.js): its origin in the middle of its points on plan, at the first one's
// height (or null: on the ground), its points from there as [ east, north, up ].
function markupOf( args ) {

	const kind = args.kind;
	if ( ! MARKUP_KINDS.includes( kind ) ) throw new ToolError( `kind must be one of ${ MARKUP_KINDS.join( ', ' ) }` );
	const count = pointCount( kind );
	if ( kind === 'polyline' ) {

		if ( ! Array.isArray( args.points ) || args.points.length < 2 || args.points.length > MAX_MARKUP_POINTS ) throw new ToolError( `points: a polyline takes 2 to ${ MAX_MARKUP_POINTS } points ({ east, north, up? })` );

	} else if ( ! Array.isArray( args.points ) || args.points.length !== count ) throw new ToolError( `points: ${ kind === 'arc' ? 'an' : 'a' } ${ kind } takes ${ count === 1 ? 'one point' : `${ count } points` } ({ east, north, up? })` );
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

	// A drafted shape: its weight, style, whether a polyline is closed and whether its figure is
	// written on it, kept only when they aren't the default (as the editor saves them).
	for ( const [ key, values ] of [ [ 'weight', MARKUP_WEIGHTS ], [ 'style', MARKUP_STYLES ] ] ) {

		if ( args[ key ] === undefined ) continue;
		if ( ! values.includes( args[ key ] ) ) throw new ToolError( `${ key } must be one of ${ values.join( ', ' ) }` );
		if ( ! isDrafting( kind ) ) throw new ToolError( `${ key }: only for a line, polyline, arc, circle or rectangle` );

	}

	for ( const key of [ 'closed', 'label' ] ) if ( args[ key ] !== undefined && typeof args[ key ] !== 'boolean' ) throw new ToolError( `${ key }: true or false` );
	if ( args.closed !== undefined && kind !== 'polyline' ) throw new ToolError( 'closed: only for a polyline' );
	if ( args.closed === true && points.length < 3 ) throw new ToolError( 'closed: a closed polyline takes 3 points or more' );
	if ( args.label !== undefined && ! isDrafting( kind ) ) throw new ToolError( 'label: only for a line, polyline, arc, circle or rectangle' );
	let drafted = null;
	if ( isDrafting( kind ) ) {

		const apart = ( a, b ) => Math.hypot( b.east - a.east, b.north - a.north ) >= 0.05;
		if ( ( kind === 'line' || kind === 'polyline' ) && points.some( ( p, i ) => i > 0 && ! apart( points[ i - 1 ], p ) ) ) throw new ToolError( `points: a ${ kind }'s points next to each other must be apart` );
		if ( kind === 'circle' && ! apart( ...points ) ) throw new ToolError( 'points: a circle\'s point on it must be away from its centre' );
		if ( kind === 'rectangle' && ( Math.abs( points[ 1 ].east - points[ 0 ].east ) < 0.05 || Math.abs( points[ 1 ].north - points[ 0 ].north ) < 0.05 ) ) throw new ToolError( 'points: a rectangle\'s corners must be apart east-west and north-south' );
		if ( kind === 'arc' && ! arcThrough( ...points.map( p => [ p.east, p.north ] ) ) ) throw new ToolError( 'points: an arc\'s three points mustn\'t be in a line' );
		delete params.text;
		if ( args.weight !== undefined && args.weight !== 'medium' ) params.weight = args.weight;
		if ( args.style === 'dashed' ) params.style = 'dashed';
		if ( args.closed === true ) params.closed = true;
		if ( args.label === true ) params.label = true;
		drafted = measureDrafting( params );

	}

	const name = markupName( { ...params, vertical: height } );
	return { config: { name, kind: 'markup', params, east, north, up, heading: 0, scale: 1 }, measured, drafted };

}

async function addMarkup( context, args ) {

	const { config, measured, drafted } = markupOf( args );
	return await change( context, args.project_id, layout => {

		layout.items.push( config );
		const linear = Object.keys( MARKUP_AXES ).find( k => MARKUP_AXES[ k ] === config.params.axis );
		const what = drafted ? draftedWords( config.params, drafted ) : measured !== null ? `${ config.params.vertical ? 'a height dimension' : 'a dimension' } of ${ measured.toFixed( 1 ) } m${ linear ? ` ${ linear }` : '' }${ config.params.ends === 'arrows' ? ' with arrows' : '' }` : `${ config.params.type === 'arrow' ? 'an arrow' : 'a note' }${ config.params.text ? ` saying "${ config.params.text }"` : '' }`;
		const el = normaliseDatum( layout.extras?.datum ).el;
		const ups = config.params.points.filter( q => Number.isFinite( q[ 2 ] ) ).map( q => q[ 2 ] + ( Number( config.up ) || 0 ) );
		// (Not every point of a long polyline.)
		const elSaid = el !== null && ups.length && ups.length <= 3 ? ` At ${ ups.map( u => levelWords( u, el ) ).join( ' and ' ) }.` : '';
		return `Added ${ what } (${ config.params.colour }), item ${ layout.items.length - 1 }:${ elSaid } ${ JSON.stringify( config ) }`;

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
	// Its kind's row (kind:excavation) or its library category's (category:Containers), as layers.js
	// works them out.
	const onLocked = item => layerById( layers, item.layer )?.locked === true || layers.kindLocks.includes( showRowOf( item, SHOW_ROWS, rowItemOf ) );
	const onLayer = indexes.filter( i => layout.items[ i ].locked !== true && onLocked( layout.items[ i ] ) );
	if ( onLayer.length ) {

		const [ first ] = onLayer;
		const item = layout.items[ first ];
		const row = showRowOf( item, SHOW_ROWS, rowItemOf );
		const where = layerById( layers, item.layer )?.locked ? `on the locked layer ${ layerById( layers, item.layer ).name }` : row.startsWith( 'category:' ) ? `in ${ row.slice( 'category:'.length ) }, locked in the Show panel` : 'of a kind locked in the Show panel';
		if ( onLayer.length === 1 ) throw new ToolError( `Item ${ first } (${ item.name ?? 'it' }) is ${ where }; unlock it in the editor's Show panel first. Nothing was changed.` );
		throw new ToolError( `Items ${ onLayer.join( ', ' ) } are on locked layers; unlock them in the editor's Show panel first. Nothing was changed.` );

	}

	const locked = indexes.filter( i => layout.items[ i ].locked === true );
	if ( locked.length === 0 ) return;
	const [ first ] = locked;
	if ( locked.length === 1 ) throw new ToolError( `Item ${ first } (${ layout.items[ first ].name ?? 'it' }) is locked in the editor; unlock it there first. Nothing was changed.` );
	throw new ToolError( `Items ${ locked.join( ', ' ) } are locked in the editor; unlock them there first. Nothing was changed.` );

}

// What follows an item, as in the editor: anchor rods set in it, and when it's a footing the columns
// and walls standing on it (each params.on its id), and what follows those in turn; each as
// { item, in: what it follows }.
function followersOf( layout, item, seen = new Set( [ item ] ) ) {

	if ( ! item?.id ) return [];
	const carries = other => other.kind === 'embed' || ( item.kind === FOOTING && ( other.kind === COLUMN || other.kind === WALL ) && other.params?.levelBy === 'footing' );
	const direct = layout.items.filter( other => ! seen.has( other ) && other.params?.on === item.id && carries( other ) );
	for ( const other of direct ) seen.add( other );
	return direct.flatMap( other => [ { item: other, in: item }, ...followersOf( layout, other, seen ) ] );

}

// What followed an item, in words: "C1 (standing on it), AR1 (set in C1)".
function followersSaid( item, followers ) {

	const name = one => one.params?.label || one.name;
	return followers.map( f => `${ name( f.item ) } (${ f.item.kind === 'embed' ? 'set in' : 'standing on' } ${ f.in === item ? 'it' : name( f.in ) })` ).join( ', ' );

}

// (east, north) turned clockwise by degrees, as a heading turns.
function turnBy( east, north, degrees ) {

	const a = degrees * Math.PI / 180;
	return [ east * Math.cos( a ) + north * Math.sin( a ), north * Math.cos( a ) - east * Math.sin( a ) ];

}

// --- construction phases (src/phases.js) ---------------------------------------------------------

// A phase by name or number (1 for the first), or a ToolError naming the project's.
function phaseArg( phases, value, what = 'phases' ) {

	if ( ! phases.phases.length ) throw new ToolError( `${ what }: the project has no construction phases yet: set_phases adds them` );
	const phase = findPhase( phases, value );
	if ( ! phase ) throw new ToolError( `${ what }: no phase ${ JSON.stringify( value ) }. The project's phases: ${ phases.phases.map( ( p, i ) => `${ i + 1 } ${ p.name }` ).join( ', ' ) }` );
	return phase;

}

// Items put in phases ({ from, to } by name or number, or one name or number for just that one):
// saved on each as the editor does (phase ids, open ends left out). What to say about it.
function putInPhases( layout, items, value ) {

	const phases = normalisePhases( layout.extras?.phases );
	const single = typeof value === 'string' || typeof value === 'number';
	if ( ! single && ( ! value || typeof value !== 'object' || Array.isArray( value ) ) ) throw new ToolError( 'phases: { from, to } by name or number, or one name or number' );
	const from = single ? phaseArg( phases, value ) : value.from === undefined || value.from === null ? null : phaseArg( phases, value.from, 'phases.from' );
	const to = single ? from : value.to === undefined || value.to === null ? null : phaseArg( phases, value.to, 'phases.to' );
	if ( from && to && phaseIndex( phases, from.id ) > phaseIndex( phases, to.id ) ) throw new ToolError( `phases: ${ from.name } comes after ${ to.name }` );
	const range = normaliseRange( { from: from?.id, to: to?.id } );
	for ( const item of items ) {

		if ( range ) item.phases = range;
		else delete item.phases;

	}

	if ( ! range ) return ' In every phase.';
	if ( from && to ) return from === to ? ` In phase ${ from.name } only.` : ` In phases ${ from.name } to ${ to.name }.`;
	return from ? ` In phase ${ from.name } and those after it.` : ` In the phases up to ${ to.name }.`;

}

// view_site's phase: which items it draws ({ keep( item ) }) and what it says about it.
function phaseFilter( layout, value ) {

	if ( value === undefined || value === null || value === '' ) return { keep: () => true, said: '' };
	const phases = normalisePhases( layout.extras?.phases );
	const phase = phaseArg( phases, value, 'phase' );
	const at = phaseIndex( phases, phase.id );
	return { keep: item => inPhase( item, phases, at ), said: ` Only what's in ${ phase.name } (phase ${ at + 1 } of ${ phases.phases.length }) is drawn.` };

}

// set_phases: phases added, renamed and removed (what was in one removed keeps the rest of its range).
async function setPhases( context, args ) {

	const list = value => value === undefined || value === null ? [] : Array.isArray( value ) ? value : [ value ];
	const add = list( args.add );
	const rename = list( args.rename );
	const remove = list( args.remove );
	if ( ! add.length && ! rename.length && ! remove.length ) throw new ToolError( 'add, rename or remove: what to change about the phases' );
	return await change( context, args.project_id, layout => {

		let phases = normalisePhases( layout.extras?.phases );
		const said = [];
		for ( const value of remove ) {

			const phase = phaseArg( phases, value, 'remove' );
			const { state, changed } = removePhase( phases, phase.id, layout.items.map( ( item, id ) => ( { id, phases: item.phases } ) ) );
			for ( const { id, phases: range } of changed ) {

				if ( range ) layout.items[ id ].phases = range;
				else delete layout.items[ id ].phases;

			}

			phases = state;
			said.push( `Removed ${ phase.name }${ changed.length ? ` (${ changed.length } thing${ changed.length === 1 ? '' : 's' } in it kept the phases next to it)` : '' }.` );

		}

		for ( const { phase: which, name } of rename ) {

			const phase = phaseArg( phases, which, 'rename' );
			phases = renamePhase( phases, phase.id, String( name ?? '' ) );
			said.push( `Renamed ${ phase.name } to ${ phaseById( phases, phase.id ).name }.` );

		}

		for ( const name of add ) {

			const made = addPhase( phases, { name: String( name ?? '' ) } );
			if ( ! made.phase ) throw new ToolError( `A project has at most ${ MAX_PHASES } phases. Nothing was changed.` );
			phases = made.state;
			said.push( `Added ${ made.phase.name }.` );

		}

		layout.extras = { ...layout.extras ?? {} };
		const saved = savePhases( phases );
		if ( saved ) layout.extras.phases = saved;
		else delete layout.extras.phases;
		return `${ said.join( ' ' ) } The phases now: ${ phases.phases.length ? phases.phases.map( ( p, i ) => `${ i + 1 } ${ p.name }` ).join( ', ' ) : 'none (everything is in every phase)' }.`;

	} );

}

async function moveItem( context, args ) {

	return await change( context, args.project_id, layout => {

		const i = index( layout, args.index );
		refuseLocked( layout, [ i ] );
		const item = layout.items[ i ];
		// Rods in a pour's side face are where that face is: their east, north and heading don't place
		// them (embed-face.js facePlacement), so moving them by those would move nothing.
		const onFace = item.kind === EMBED && Number( item.params?.face ) > 0 && item.params?.on && layout.items.some( other => other.id === item.params.on );
		if ( onFace && [ 'east', 'north', 'heading' ].some( key => args[ key ] !== undefined ) ) throw new ToolError( `${ item.params.label || item.name } ${ item.params.label ? 'are' : 'is' } set in a side face (face ${ item.params.face }) of what ${ item.params.label ? 'they\'re' : 'it\'s' } in: ${ item.params.label ? 'they go' : 'it goes' } where that face is. edit_item moves them on it (along: m right of the face's middle, seen from outside; below: m under its top), or sets face 0 for its top; nothing was changed` );
		const was = { east: Number( item.east ) || 0, north: Number( item.north ) || 0, heading: Number( item.heading ) || 0 };
		if ( args.east !== undefined ) item.east = where( { east: args.east, north: 0 } ).east;
		if ( args.north !== undefined ) item.north = where( { east: 0, north: args.north } ).north;
		if ( args.heading !== undefined ) item.heading = turned( args.heading );
		// Its construction phases: null for every phase.
		let phaseSaid = '';
		if ( args.phases === null ) {

			delete item.phases;
			phaseSaid = ' In every phase.';

		} else if ( args.phases !== undefined ) phaseSaid = putInPhases( layout, [ item ], args.phases );
		// Anchor rods set in it, and columns and walls on a footing, move and turn with it, where they
		// stood on it (as in the editor); one locked in the editor stays, and what follows it with it.
		const moving = new Set( [ item ] );
		const all = followersOf( layout, item );
		const followers = all.filter( f => {

			if ( f.item.locked === true || ! moving.has( f.in ) ) return false;
			moving.add( f.item );
			return true;

		} );
		const stayed = all.filter( f => f.item.locked === true && moving.has( f.in ) );
		for ( const { item: rod } of followers ) {

			const [ u, v ] = turnBy( ( Number( rod.east ) || 0 ) - was.east, ( Number( rod.north ) || 0 ) - was.north, - was.heading );
			const [ e, n ] = turnBy( u, v, item.heading );
			rod.east = round( item.east + e );
			rod.north = round( item.north + n );
			rod.heading = turned( ( Number( rod.heading ) || 0 ) + item.heading - was.heading );

		}

		const withIt = `${ followers.length ? ` ${ followersSaid( item, followers ) } moved with it.` : '' }${ stayed.length ? ` ${ followersSaid( item, stayed ) } ${ stayed.length > 1 ? 'are' : 'is' } locked in the editor, so stayed${ stayed.length > 1 ? '' : ' where it was' }, with what's on or in ${ stayed.length > 1 ? 'them' : 'it' }.` : '' }`;
		const moved = [ 'east', 'north', 'heading' ].some( key => args[ key ] !== undefined );
		return moved || ! phaseSaid ? `Moved ${ item.name } to ${ item.east } m east, ${ item.north } m north, facing ${ item.heading }°.${ withIt }${ phaseSaid }` : `${ item.name }:${ phaseSaid }`;

	}, { version: args.version ?? null } );

}

// --- transform_items: CAD's move, rotate, mirror, copy, array and offset (src/precision.js) ------

// Outlines whose points go round (mirrored the other way round, so they keep their winding), and
// paths whose points go from a start to an end (mirrored in order).
const CLOSED_OUTLINES = new Set( [ SLAB, EXTRUDE, EXISTING, 'excavation', 'flatten-zone' ] );
const OPEN_PATHS = new Set( [ FOOTING, WALL, 'trench', SECTION ] );
const MAX_COPIES = 50;

async function transformItems( context, args ) {

	const op = String( args.op ?? '' );
	if ( ! [ 'move', 'rotate', 'mirror', 'offset' ].includes( op ) ) throw new ToolError( 'op: move, rotate, mirror or offset' );
	const copies = Math.round( number( args.copies, 'copies', { min: 0, max: MAX_COPIES, fallback: 0 } ) );
	if ( ( op === 'mirror' || op === 'offset' ) && copies > 1 ) throw new ToolError( `copies: 0 or 1 for ${ op } (a ${ op }ed copy)` );
	const indexes = [ ...new Set( ( Array.isArray( args.indexes ) ? args.indexes : [ args.indexes ] ) ) ];
	if ( ! indexes.length ) throw new ToolError( 'indexes: the get_project indexes of what to change' );
	if ( op === 'offset' && indexes.length !== 1 ) throw new ToolError( 'offset: one item at a time' );
	const point = ( value, name ) => {

		if ( ! value || typeof value !== 'object' ) throw new ToolError( `${ name }: { east, north }` );
		return [ number( value.east, `${ name }.east`, { min: - 20000, max: 20000 } ), number( value.north, `${ name }.north`, { min: - 20000, max: 20000 } ) ];

	};

	return await change( context, args.project_id, layout => {

		const picked = indexes.map( i => index( layout, i ) );
		if ( ! copies ) refuseLocked( layout, picked );
		// What's set in them or stands on them goes too (a locked one stays put, as move_item has it).
		const group = [];
		for ( const i of picked ) {

			const item = layout.items[ i ];
			if ( ! group.includes( item ) ) group.push( item );
			for ( const f of followersOf( layout, item ) ) if ( ! group.includes( f.item ) && ( copies || f.item.locked !== true ) ) group.push( f.item );

		}

		const placeOf = item => ( { east: Number( item.east ) || 0, north: Number( item.north ) || 0, heading: Number( item.heading ) || 0 } );
		const name = item => item.params?.label || item.name || item.kind || 'it';

		// The change, as placement -> placement and params -> params (null: unchanged), applied k times.
		let place;
		let paramsOf = () => null;
		let said;
		if ( op === 'move' ) {

			const [ de, dn ] = point( args.by, 'by' );
			if ( ! de && ! dn ) throw new ToolError( 'by: how far east and north (m), not both 0' );
			place = ( p, k ) => ( { east: round3( p.east + de * k ), north: round3( p.north + dn * k ), heading: p.heading } );
			said = `${ de } m east, ${ dn } m north`;

		} else if ( op === 'rotate' ) {

			const angle = number( args.angle, 'angle (degrees, clockwise)', { min: - 360, max: 360 } );
			if ( ! angle ) throw new ToolError( 'angle: degrees clockwise (minus for anticlockwise), not 0' );
			const pivot = args.about ? point( args.about, 'about' ) : middleOfItems( picked.map( i => layout.items[ i ] ) );
			place = ( p, k ) => {

				const r = rotatePlacement( p, pivot, angle * k );
				return { east: round3( r.east ), north: round3( r.north ), heading: round( r.heading ) };

			};
			said = `${ angle }° about ${ round3( pivot[ 0 ] ) } m east, ${ round3( pivot[ 1 ] ) } m north`;

		} else if ( op === 'mirror' ) {

			if ( ! Array.isArray( args.line ) || args.line.length !== 2 ) throw new ToolError( 'line: two points { east, north } to mirror in' );
			const [ a, b ] = args.line.map( ( p, i ) => point( p, `line[${ i }]` ) );
			if ( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) < 0.001 ) throw new ToolError( 'line: two points apart' );
			for ( const item of group ) {

				const why = cantMirrorItem( layout, item );
				if ( why ) throw new ToolError( `${ name( item ) } ${ why }: mirrored, they'd be on other faces. Rotate it, or draw the mirror image. Nothing was changed.` );

			}

			place = p => {

				const r = mirrorPlacement( p, a, b );
				return { east: round3( r.east ), north: round3( r.north ), heading: round( r.heading ) };

			};
			paramsOf = item => mirroredParams( item );
			said = `in the line from ${ a.join( ', ' ) } to ${ b.join( ', ' ) }`;

		} else {

			const d = number( args.distance, 'distance (m, minus: in)', { min: - 100, max: 100 } );
			if ( ! d ) throw new ToolError( 'distance: how far out (m), minus for in, not 0' );
			const [ item ] = group;
			const params = offsetParamsOf( item, d );
			if ( params === undefined ) throw new ToolError( `${ name( item ) } isn't an outline offset takes (a slab, an extruded pour, an existing structure, a pit, a flatten area, a laydown area)` );
			if ( params === null ) throw new ToolError( `${ name( item ) } offset ${ d } m would turn inside out or vanish. Nothing was changed.` );
			group.length = 1;
			place = p => p;
			paramsOf = one => offsetParamsOf( one, d );
			said = `${ d > 0 ? 'out' : 'in' } ${ Math.abs( d ) } m all round`;

		}

		if ( ! copies ) {

			for ( const item of group ) {

				const p = place( placeOf( item ), 1 );
				Object.assign( item, p );
				const params = paramsOf( item );
				if ( params ) item.params = params;

			}

			const others = group.length > picked.length ? ` (with ${ group.length - picked.length } set in or standing on ${ picked.length > 1 ? 'them' : 'it' })` : '';
			return `${ op === 'move' ? 'Moved' : op === 'rotate' ? 'Turned' : op === 'mirror' ? 'Mirrored' : 'Offset' } ${ picked.map( i => name( layout.items[ i ] ) ).join( ', ' ) }${ others } ${ said }.`;

		}

		if ( group.length * copies > PER_CALL ) throw new ToolError( `That's ${ group.length * copies } things to make: at most ${ PER_CALL } at a time` );
		const start = layout.items.length;
		for ( let k = 1; k <= copies; k ++ ) {

			// New ids, followers linked to their own leader's copy, the next free labels.
			const fresh = new Map();
			for ( const item of group ) if ( item.id ) fresh.set( item.id, newId() );
			for ( const item of group ) {

				const { locked, hidden, keep, sharedId, inConfig, ...rest } = structuredClone( item );
				const copy = rest;
				if ( item.id ) copy.id = fresh.get( item.id );
				if ( copy.params ) {

					for ( const key of [ 'on', 'dowelInto' ] ) if ( fresh.has( copy.params[ key ] ) ) copy.params[ key ] = fresh.get( copy.params[ key ] );
					if ( copy.kind === 'trench' ) Object.assign( copy.params, { startManhole: '', endManhole: '' } );
					if ( LABELLED.has( copy.kind ) && copy.params.label ) copy.params.label = copy.kind === EXISTING ? nextExistingLabel( labelsIn( layout ) ) : copy.kind === EMBED ? nextEmbedLabel( labelsIn( layout ) ) : copy.kind === EXTRUDE ? nextExtrudeLabel( labelsIn( layout ) ) : nextPourLabel( copy.kind, labelsIn( layout ) );
					if ( copy.kind === SECTION ) copy.params.label = nextLetter( layout.items.filter( other => other.kind === SECTION ).map( other => normalizeSection( other.params ).label ) );

				}

				Object.assign( copy, place( placeOf( item ), op === 'move' || op === 'rotate' ? k : 1 ) );
				const params = paramsOf( copy );
				if ( params ) copy.params = params;
				layout.items.push( copy );

			}

		}

		const made = layout.items.length - start;
		return `Made ${ made } ${ made === 1 ? 'copy' : 'copies' } of ${ picked.map( i => name( layout.items[ i ] ) ).join( ', ' ) }${ group.length > picked.length ? ' with what\'s set in or standing on them' : '' } (${ op } ${ said }${ copies > 1 ? `, ${ copies } times` : '' }): indexes ${ start } to ${ layout.items.length - 1 }.`;

	}, { version: args.version ?? null } );

}

// The middle of items' placements: halfway between the furthest each way.
function middleOfItems( items ) {

	const easts = items.map( item => Number( item.east ) || 0 );
	const norths = items.map( item => Number( item.north ) || 0 );
	return [ ( Math.min( ...easts ) + Math.max( ...easts ) ) / 2, ( Math.min( ...norths ) + Math.max( ...norths ) ) / 2 ];

}

// Why an item can't be mirrored (its faces numbered for what's on them), or null.
function cantMirrorItem( layout, item ) {

	const p = item.params ?? {};
	if ( item.kind === EXTRUDE && Array.isArray( p.steps ) && p.steps.length ) return 'is stepped';
	const faces = [ Array.isArray( p.against ) ? p.against.length : p.against && 'cast against', Array.isArray( p.bulkheads ) ? p.bulkheads.length : p.bulkheads && 'bulkheads', Array.isArray( p.dowels ) && p.dowels.some( d => /face/i.test( JSON.stringify( d ) ) ) ].filter( Boolean );
	if ( faces.length ) return 'has faces numbered for what\'s cast against them, bulkheads or dowels';
	if ( item.id && layout.items.some( other => other.kind === EMBED && other.params?.on === item.id && Number( other.params?.face ) > 0 ) ) return 'has anchor rods set in a side face';
	if ( Array.isArray( p.points ) && ! CLOSED_OUTLINES.has( item.kind ) && ! OPEN_PATHS.has( item.kind ) ) return 'is drawn by points that aren\'t mirrored here (mirror it in the editor)';
	return null;

}

// Its params mirrored across its own front-back axis (an outline or a path), or null (none to).
function mirroredParams( item ) {

	const p = item.params;
	if ( ! Array.isArray( p?.points ) ) return null;
	const closed = CLOSED_OUTLINES.has( item.kind ) || ( item.kind === FOOTING && p.loop === true );
	const points = p.points.map( q => Array.isArray( q ) ? q : [ Number( q?.u ) || 0, Number( q?.v ) || 0 ] );
	const next = { ...p, points: mirrorOwnPoints( points, closed ) };
	if ( closed && Array.isArray( p.edges ) && p.edges.length === points.length ) next.edges = mirrorEdges( p.edges );
	return next;

}

// Its params offset d m all round (an outline's points, a rectangle's width and length), null if
// that undoes it, undefined if it isn't one offset takes.
function offsetParamsOf( item, d ) {

	const p = item.params ?? {};
	if ( CLOSED_OUTLINES.has( item.kind ) && Array.isArray( p.points ) && p.points.length >= 3 ) {

		if ( item.kind === EXTRUDE && Array.isArray( p.steps ) && p.steps.length ) return undefined;
		const out = offsetOutline( p.points, d );
		if ( ! out || ! isSimple( out ) ) return null;
		return { ...p, points: out.map( ( [ u, v ] ) => [ round3( u ), round3( v ) ] ) };

	}

	if ( [ 'excavation', 'laydown' ].includes( item.kind ) && Number.isFinite( p.width ) && Number.isFinite( p.length ) ) {

		const width = round3( p.width + 2 * d );
		const length = round3( p.length + 2 * d );
		return width > 0 && length > 0 ? { ...p, width, length } : null;

	}

	return undefined;

}

// The kinds edit_item changes in place: how their settings are filled in and checked, and kept.
const EDITABLE = {
	[ FOOTING ]: [ normaliseFooting, saveFooting ],
	[ WALL ]: [ normaliseWall, saveWall ],
	[ SLAB ]: [ normaliseSlab, saveSlab ],
	[ COLUMN ]: [ normaliseColumn, saveColumn ],
	[ EXTRUDE ]: [ normaliseExtrude, saveExtrude ],
	[ EXISTING ]: [ normaliseExisting, saveExisting ],
	trench: [ normaliseTrench, saveTrench ],
	manhole: [ normaliseManhole, saveManhole ],
	[ EMBED ]: [ normaliseEmbed, saveEmbed ],
	[ SECTION ]: [ normalizeSection, saveSection ],
};

async function editItem( context, args ) {

	const set = args.set;
	if ( set !== undefined && ( ! set || typeof set !== 'object' || Array.isArray( set ) ) ) throw new ToolError( 'set: { name: value, ... }, the settings to change (edit_item with index alone lists them)' );
	if ( set === undefined ) {

		// Just its settings: read, nothing saved.
		const row = await ownProject( context.env, context.account, args.project_id );
		if ( args.version !== undefined && args.version !== null ) sameVersion( row, args.version );
		const item = row.layout.items[ index( row.layout, args.index ) ];
		const [ normalise ] = editable( item );
		return text( { index: args.index, name: item.name, kind: item.kind, settings: normalise( item.params ?? {} ) } );

	}

	if ( ! Object.keys( set ).length ) throw new ToolError( 'set: at least one setting to change' );
	return await change( context, args.project_id, layout => {

		const i = index( layout, args.index );
		refuseLocked( layout, [ i ] );
		const item = layout.items[ i ];
		const [ normalise, save ] = editable( item );
		const before = normalise( item.params ?? {} ) ?? {};
		const asked = editAsked( layout, item, before, set );
		const after = normalise( asked );
		// One it can't keep at all (a trench's path of fewer than 2 points): refused, nothing changed.
		if ( ! after ) throw new ToolError( item.kind === 'trench' ? `points: ${ MIN_PATH } to ${ MAX_POINTS } points along its path, as get_project gives them ({ east, north } on the site) or as edit_item lists them ([ u, v ] in its own frame); nothing was changed` : `${ Object.keys( set ).join( ', ' ) }: couldn't take ${ JSON.stringify( set ) }; nothing was changed` );
		const unknown = Object.keys( set ).filter( key => ! Object.hasOwn( after, key ) && ! Object.hasOwn( before, key ) && ! OPTIONAL_KEYS[ item.kind ]?.includes( key ) );
		if ( unknown.length ) throw new ToolError( `${ unknown.join( ', ' ) }: not ${ unknown.length === 1 ? 'a setting' : 'settings' } of ${ item.name } (edit_item with index alone lists them)` );
		editRefusals( layout, item, set, asked, after );
		// Its checks, and those of what stands on it or is dowelled into it, before and after: any new
		// ones are said (dowels that place none now, a column its pad no longer is under...).
		const linked = [ item, ...item.id ? layout.items.filter( other => other !== item && namesId( other.params, item.id ) ) : [] ];
		const was = linked.map( one => new Set( warningsOf( one, layout.items ) ) );
		item.params = save( after );
		const fresh = linked.flatMap( ( one, n ) => warningsOf( one, layout.items ).filter( text => ! was[ n ].has( text ) ).map( text => one === item ? text : `${ one.params?.label || one.name }: ${ text }` ) );
		const said = Object.keys( set ).map( key => {

			const was = JSON.stringify( before[ key ] ?? null );
			const now = JSON.stringify( after[ key ] ?? null );
			const wanted = set[ key ] === null ? null : JSON.stringify( set[ key ] );
			const note = wanted !== null && wanted !== now ? ` (asked ${ wanted })` : '';
			// A level kept but not used: it's at that level only with levelBy 'level'.
			const unused = [ 'bottom', 'soffit' ].includes( key ) && set[ key ] !== null && after.levelBy !== undefined && after.levelBy !== 'level' ? ` (kept, but not used while levelBy is '${ after.levelBy }': set levelBy 'level' with it)`
				: key === 'on' && after.on && after.levelBy !== undefined && after.levelBy !== 'footing' ? ` (kept, but not used while levelBy is '${ after.levelBy }': set levelBy 'footing' with it to stand it on that)`
					: key === 'grout' && item.kind === EMBED && after.face > 0 && after.grout > 0 ? ' (not used: a plate in a side face takes no grout)' : '';
			return was === now ? `${ key } unchanged at ${ now }${ note }${ unused }` : `${ key } ${ was } -> ${ now }${ note }${ unused }`;

		} );
		// A new outline numbers its faces again, round each tier from its first point: what names them
		// by number is said, to check (they aren't renumbered).
		const reshaped = [ 'points', 'steps' ].some( key => set[ key ] !== undefined ) && JSON.stringify( [ before.points, before.steps ?? null ] ) !== JSON.stringify( [ after.points, after.steps ?? null ] );
		const onFaces = reshaped ? facesNamed( layout, item, after ) : [];
		const refaced = onFaces.length ? ` Its faces are numbered round ${ after.steps?.length ? 'each tier' : 'it' } from its first point, so they may be other faces now: check ${ onFaces.join( ', ' ) } (get_project lists its faces' numbers).` : '';
		return `Edited ${ item.params?.label || item.name } in place: ${ said.join( '; ' ) }.${ refaced }${ fresh.length ? ` Checks now: ${ fresh.join( ' ' ) }` : '' }`;

	}, { version: args.version ?? null } );

}

// Settings an item keeps only where they're set, so not listed when they aren't.
const OPTIONAL_KEYS = {
	[ EXTRUDE ]: [ 'steps' ],
	[ EXISTING ]: [ 'steps', 'chamferTop', 'chamferBottom', 'chamferVertical', 'cutAt', 'condition', 'verify', 'adjacent', 'joined' ],
};

// edit_item's settings, in the form they're kept: points (and steps' points) given as get_project
// gives them ({ east, north } on the site) in the item's own frame; what it's on, dowelled into or
// adjoins given as get_project's index (or the item's id or label) as its id; an extruded pour's
// bars merged with those it has and its bulkheads in words (mcp-shapes.js extrudeEditValue); anchor
// rods' face as a way it faces (north...). Refused (a ToolError) where one can't be read.
function editAsked( layout, item, before, set ) {

	const asked = { ...before };
	const frame = frameOf( item );
	for ( const [ key, value ] of Object.entries( set ) ) {

		if ( value === null ) delete asked[ key ];
		else if ( key === 'points' ) asked.points = framed( value, frame, 'points' );
		else if ( key === 'steps' && Array.isArray( value ) ) asked.steps = value.map( ( s, n ) => s && typeof s === 'object' && ! Array.isArray( s ) && s.points !== undefined ? { ...s, points: framed( s.points, frame, `steps[${ n }].points` ) } : s );
		else if ( key === 'on' || key === 'dowelInto' ) asked[ key ] = linkOf( layout, item, key, value );
		else if ( key === 'dowels' && Array.isArray( value ) ) asked.dowels = value.map( ( d, n ) => d && typeof d === 'object' && ! Array.isArray( d ) && d.into !== undefined && d.into !== null ? { ...d, into: linkOf( layout, item, `dowels[${ n }].into`, d.into ) } : d );
		else if ( key === 'adjacent' && Array.isArray( value ) ) asked.adjacent = value.map( ( a, n ) => linkOf( layout, item, `adjacent[${ n }]`, a, false ) );
		else asked[ key ] = value;
		if ( item.kind === EXTRUDE && [ 'bars', 'bulkheads', 'dowels' ].includes( key ) && value !== null ) asked[ key ] = extrudeEditValue( kit(), key, asked[ key ], before[ key ] );

	}

	// Rods' face as the way it faces, on what they're set in (once that's read).
	if ( item.kind === EMBED && typeof set.face === 'string' && ! /^\d+$/.test( set.face.trim() ) ) {

		const word = set.face.trim().toLowerCase();
		if ( ! Object.hasOwn( COMPASS, word ) ) throw new ToolError( `face: its number, or the way it faces (${ Object.keys( COMPASS ).join( ', ' ) }); 0 for its top` );
		const host = asked.on ? layout.items.find( other => other !== item && other.id === asked.on ) : null;
		if ( ! host ) throw new ToolError( 'face: they\'re set in nothing (on): give on with it' );
		const levels = levelsOf( host, layout.items );
		const faces = sideFaces( host, layout.items, levels );
		const face = faceTowards( faces, word, levels.top - ( Number( asked.below ) || 0.3 ) );
		if ( ! face ) throw new ToolError( `face: ${ host.params?.label || host.name || 'it' } has no face towards the ${ word }; its faces: ${ faces.map( faceWords ).join( ', ' ) }` );
		asked.face = face.n;

	}

	return asked;

}

// A site point (east, north) in an item's own frame ([ u, v ], turned by its heading), to the cm.
function frameOf( item ) {

	const r = ( Number( item.heading ) || 0 ) * Math.PI / 180;
	const cos = Math.cos( r ), sin = Math.sin( r );
	const [ e0, n0 ] = [ Number( item.east ) || 0, Number( item.north ) || 0 ];
	return ( east, north ) => [ round( ( east - e0 ) * cos - ( north - n0 ) * sin ), round( ( east - e0 ) * sin + ( north - n0 ) * cos ) ];

}

// Points as edit_item keeps them, [ u, v ] in the item's frame: each given as get_project gives them
// ({ east, north } on the site) or as edit_item lists them ([ u, v ]).
function framed( list, frame, name ) {

	if ( ! Array.isArray( list ) ) return list;
	return list.map( ( p, n ) => {

		if ( Array.isArray( p ) ) return p;
		if ( p && typeof p === 'object' && p.east !== undefined && p.north !== undefined ) return frame( number( p.east, `${ name }[${ n }].east`, { min: - 20000, max: 20000 } ), number( p.north, `${ name }[${ n }].north`, { min: - 20000, max: 20000 } ) );
		throw new ToolError( `${ name }[${ n }]: { east, north } on the site (as get_project gives them), or [ u, v ] in its own frame (as edit_item lists them)` );

	} );

}

// What a link setting names (on, dowelInto, a dowel set's into, adjacent), as its id: given as
// get_project's index, or the item's id or label; '' for none. Concrete only (a pour, an extruded pour
// or existing work) unless any = false; never the item itself.
function linkOf( layout, item, name, value, concrete = true ) {

	if ( value === '' ) return '';
	let other = null;
	if ( typeof value === 'number' || ( typeof value === 'string' && /^\d+$/.test( value.trim() ) ) ) other = layout.items[ index( layout, value ) ];
	else if ( typeof value === 'string' ) {

		const want = value.trim();
		other = layout.items.find( one => one.id === want ) ?? layout.items.find( one => LABELLED.has( one.kind ) && String( one.params?.label ?? '' ).trim().toLowerCase() === want.toLowerCase() ) ?? null;

	}

	if ( ! other ) throw new ToolError( `${ name }: no item ${ JSON.stringify( value ) }: give its index from get_project (or its id or label), or '' for none; nothing was changed` );
	if ( other === item ) throw new ToolError( `${ name }: not ${ item.params?.label || item.name } itself` );
	if ( concrete && ! ringsOnSite( other ) ) throw new ToolError( `${ name }: item ${ layout.items.indexOf( other ) } is ${ other.name ?? 'something else' }, not a concrete pour, an extruded pour or an existing structure` );
	other.id ??= newId();
	return other.id;

}

// Whether two lists of points are the same to the cm (the normalisers keep them to the cm, without a
// repeat of one in the same place, and an outline without its first again at its end).
function samePoints( a, b ) {

	if ( ! Array.isArray( a ) || ! Array.isArray( b ) ) return false;
	const kept = [];
	for ( const p of a ) {

		if ( ! Array.isArray( p ) ) return false;
		const q = [ Math.round( Number( p[ 0 ] ) * 100 ) / 100, Math.round( Number( p[ 1 ] ) * 100 ) / 100 ];
		if ( ! q.every( Number.isFinite ) ) return false;
		const last = kept[ kept.length - 1 ];
		if ( ! last || last[ 0 ] !== q[ 0 ] || last[ 1 ] !== q[ 1 ] ) kept.push( q );

	}

	const same = list => list.length === b.length && list.every( ( q, n ) => Math.abs( q[ 0 ] - b[ n ][ 0 ] ) < 0.006 && Math.abs( q[ 1 ] - b[ n ][ 1 ] ) < 0.006 );
	return same( kept ) || ( kept.length > 2 && same( kept.slice( 0, - 1 ) ) );

}

// edit_item's checks on what it would keep, as the add tools check them: the outline (or steps) kept
// as given, not replaced by a default; a label no other item has; links kept; a join's name kept;
// anchor rods in a face their pour has; an extruded pour's bars and dowels as given, tiers that don't
// overlap and chamfers that fit (mcp-shapes.js solidEditChecks). A ToolError for the first that fails.
function editRefusals( layout, item, set, asked, after ) {

	const has = key => set[ key ] !== undefined && set[ key ] !== null;
	const path = item.kind === 'trench' || item.kind === WALL || ( item.kind === FOOTING && after.shape !== 'pad' );
	if ( has( 'points' ) && ! samePoints( asked.points, after.points ) ) throw new ToolError( `points: couldn't take them as given (${ path ? `${ MIN_PATH } to ${ MAX_POINTS } points along its path` : `${ MIN_POINTS } to ${ MAX_POINTS } corners round its outline, its edges not crossing, no two in one place` }, within 1000 m of it): give them as get_project gives them ({ east, north } on the site) or as edit_item lists them ([ u, v ] in its own frame); nothing was changed` );
	if ( has( 'steps' ) ) {

		const want = Array.isArray( asked.steps ) ? asked.steps : null;
		const got = after.steps?.length ? after.steps : want?.length === 1 ? [ { points: after.points } ] : [];
		if ( ! want || got.length !== want.length || ! want.every( ( s, n ) => samePoints( s?.points, got[ n ].points ) ) ) throw new ToolError( `steps: its tiers bottom up, [ { points (${ MIN_POINTS } to ${ MAX_POINTS } corners, its edges not crossing; { east, north } on the site or [ u, v ] in its own frame), from, to (m over its bottom) } ], or [] for none; nothing was changed` );

	}

	if ( has( 'label' ) && LABELLED.has( item.kind ) ) {

		if ( ! after.label ) throw new ToolError( 'label: give it one (up to 12 characters)' );
		const other = layout.items.findIndex( one => one !== item && LABELLED.has( one.kind ) && String( one.params?.label ?? '' ).trim().toLowerCase() === after.label.toLowerCase() );
		if ( other >= 0 ) throw new ToolError( `label: there's a ${ layout.items[ other ].params.label } already (index ${ other }): give another label` );

	}

	for ( const key of [ 'on', 'dowelInto' ] ) if ( has( key ) && ( after[ key ] ?? '' ) !== asked[ key ] ) throw new ToolError( `${ key }: couldn't keep ${ JSON.stringify( set[ key ] ) }; nothing was changed` );
	if ( has( 'joined' ) && after.joined !== set.joined ) throw new ToolError( `joined: a join's name (letters, digits, - and _, up to 24: J1, J2...), or null to take it out of its join; nothing was changed` );
	if ( item.kind === EMBED && after.face > 0 && ( has( 'face' ) || has( 'on' ) ) ) {

		const host = after.on ? layout.items.find( other => other !== item && other.id === after.on ) : null;
		if ( ! host ) throw new ToolError( 'face: they\'re set in nothing (on): give on with it, or face 0 for a top' );
		const faces = sideFaces( host, layout.items, levelsOf( host, layout.items ) );
		if ( ! faces.some( f => f.n === after.face ) ) throw new ToolError( `face: ${ host.params?.label || host.name || 'it' } has no face ${ after.face }; its faces: ${ faces.map( faceWords ).join( ', ' ) }` );

	}

	if ( item.kind === EXTRUDE || item.kind === EXISTING ) solidEditChecks( kit(), item.kind, set, after );

}

// What names an item's faces by number: its against, bulkheads, dowels' faces, and anchor rods set
// in a face of it. In words: [ 'against [ 2, 4 ]', 'AR1 (face 3)' ].
function facesNamed( layout, item, params ) {

	const out = [];
	if ( Array.isArray( params.against ) && params.against.length ) out.push( `against ${ JSON.stringify( params.against ) }` );
	if ( Array.isArray( params.bulkheads ) && params.bulkheads.length ) out.push( `bulkheads on face${ params.bulkheads.length > 1 ? 's' : '' } ${ params.bulkheads.map( b => b.face ).join( ', ' ) }` );
	if ( Array.isArray( params.dowels ) ) params.dowels.forEach( ( d, n ) => typeof d?.face === 'number' && out.push( `dowels ${ n + 1 } (face ${ d.face })` ) );
	if ( Array.isArray( params.dowelFace ) && params.dowelFace.length ) out.push( `dowelFace ${ JSON.stringify( params.dowelFace ) }` );
	if ( item.id ) for ( const other of layout.items ) if ( other.kind === EMBED && other.params?.on === item.id && Number( other.params.face ) > 0 ) out.push( `${ other.params.label || other.name } (face ${ other.params.face })` );
	return out;

}

// Whether params name an item's id: standing on it, dowelled into it.
function namesId( params, id ) {

	return !! params && ( params.on === id || params.dowelInto === id || ( Array.isArray( params.dowels ) && params.dowels.some( d => d?.into === id ) ) );

}

// An item's checks (stops and warnings), as its add tool's reply and the editor give them:
// [ 'stop: ...', 'warn: ...' ].
function warningsOf( item, items ) {

	try {

		if ( item.kind === EXTRUDE ) return checksOut( extrudeChecks( item, items ) );
		if ( isPourItem( item ) ) return checksOut( pourWorks( item, items ).flags );
		if ( item.kind === EMBED ) return checksOut( embedTakeoff( normaliseEmbed( item.params ), embedConcrete( item, items ) ).flags );

	} catch {

		// Not one to keep an edit from being made.

	}

	return [];

}

function editable( item ) {

	const pair = EDITABLE[ item?.kind ];
	if ( ! pair ) throw new ToolError( `${ item?.name ?? 'That' } isn't one edit_item changes (pours, extruded pours, existing structures, trenches, manholes, anchor rods, section lines): move_item moves it, or remove_items and add it again.` );
	return pair;

}

async function removeItems( context, args ) {

	const indexes = Array.isArray( args.indexes ) ? args.indexes : [];
	if ( ! indexes.length ) throw new ToolError( 'indexes: which to remove (get_project)' );
	return await change( context, args.project_id, layout => {

		const gone = new Set( indexes.map( i => index( layout, i ) ) );
		// Anchor rods set in what goes, and columns and walls on a footing that goes, go with it (as in
		// the editor), said in the reply.
		const went = [];
		for ( const i of [ ...gone ] ) for ( const f of followersOf( layout, layout.items[ i ] ) ) {

			const at = layout.items.indexOf( f.item );
			if ( gone.has( at ) ) continue;
			gone.add( at );
			went.push( `${ f.item.params?.label || f.item.name } (${ f.item.kind === 'embed' ? 'set in' : 'standing on' } ${ f.in.params?.label || f.in.name })` );

		}

		refuseLocked( layout, [ ...gone ] );
		const names = [ ...gone ].map( i => layout.items[ i ] );
		// What stays but stood on what goes, or was dowelled into it: said, as it changes with it (on the
		// ground under it now; its dowels into it gone).
		const goneIds = new Set( names.map( item => item.id ).filter( Boolean ) );
		const name = item => item.params?.label || item.name;
		const changed = layout.items.filter( ( other, i ) => ! gone.has( i ) && other.params && goneIds.size ).flatMap( other => {

			const p = other.params;
			const what = [];
			const under = goneIds.has( p.on ) ? names.find( item => item.id === p.on ) : null;
			if ( under && p.levelBy === 'footing' ) what.push( `stood on ${ name( under ) }: on the ground under it now` );
			const into = [ p.dowelInto, ...Array.isArray( p.dowels ) ? p.dowels.map( d => d?.into ) : [] ].filter( id => goneIds.has( id ) );
			if ( into.length ) what.push( `its dowels into ${ [ ...new Set( into ) ].map( id => name( names.find( item => item.id === id ) ) ).join( ' and ' ) } go` );
			return what.length ? [ `${ name( other ) } ${ what.join( '; ' ) }` ] : [];

		} );
		layout.items = layout.items.filter( ( _, i ) => ! gone.has( i ) );
		// A CAD underlay's drawing layers go with it.
		const groups = new Set( names.filter( item => item.kind === UNDERLAY && item.id ).map( item => item.id ) );
		const cad = layout.extras?.cadLayers;
		if ( groups.size && Array.isArray( cad?.layers ) ) {

			cad.layers = cad.layers.filter( layer => ! groups.has( layer.group ) );
			if ( ! cad.layers.length ) delete cad.layers;
			if ( ! Object.keys( cad ).length ) delete layout.extras.cadLayers;

		}

		const withThem = went.length ? ` ${ went.join( ', ' ) } went with ${ indexes.length === 1 ? 'it' : 'them' }.` : '';
		const left = changed.length ? ` ${ changed.join( '. ' ) }.` : '';
		return `Removed ${ gone.size }: ${ summary( names ) }.${ withThem }${ left } The rest are numbered again: get_project for their indexes.`;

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

// The project's IFC file (build-exports.js) as a link to download it: it's too big to send back here.
async function exportIfc( context, args ) {

	const { env, account, now } = context;
	const row = await ownProject( env, account, args.project_id );
	const phase = args.phase === undefined || args.phase === null || args.phase === '' ? null : phaseArg( normalisePhases( row.layout.extras?.phases ), args.phase, 'phase' );
	const { counts, summary: said, skipped, hidden, file, text: ifc } = projectIfc( row, row.layout, { phase: phase?.id ?? null, now } );
	if ( ! counts.elements && ! counts.rods ) throw new ToolError( `Nothing to export to IFC${ phase ? ` in ${ phase.name }` : '' }: no concrete pours, existing structures or anchor rods shown${ skipped.solid ? ' (its solids only go in the editor\'s own Export IFC)' : '' }.` );
	const link = await exportLink( context, row, { format: 'ifc', phase: phase?.id ?? null } );
	return text( {
		download: link.url, file, size_kb: Math.ceil( ifc.length / 1024 ), works_until: new Date( link.expires ).toISOString(), contents: said,
		...phase ? { phase: phase.name } : {},
		...hidden ? { hidden_left_out: hidden } : {},
		...skipped.solid ? { solids: 'The solids aren\'t in this file: Export IFC in the editor\'s library footer writes them too.' } : {},
		note: 'Anyone with the link can download the file until then. A planning model: the structure is the engineer of record\'s.',
	} );

}

// mcp-shapes.js's tools (extruded pours, partial demo, sections as pictures, CAD underlays) and its
// additions to add_concrete, add_existing, add_trench and add_section, with the helpers it shares.
function kit() {

	return { ToolError, number, change, ownProject, index, newId, checks, barSize, text, CONCRETE_AID, isPourItem, pourOf, againstArgs, groutArg, againstItem, FACES_HELP, labelFree, labelsIn };

}

shapeTools( TOOLS, kit );

// What adds to a project can put what it adds in construction phases (set_phases): change() does.
for ( const tool of TOOLS ) {

	if ( ! /^(place_|add_)/.test( tool.name ) && tool.name !== 'import_underlay' ) continue;
	tool.phased = true;
	tool.inputSchema.properties.phases = PHASES_ARG;

}
