// The MCP server's shapes (mcp.js): extruded pours (add_concrete element extrude: any outline, steps,
// chamfers), existing structures' steps, chamfers, condition, VERIFY ON SITE and adjacency, partial
// demo (cut_existing), CAD underlays imported by MCP (import_underlay, list_layers) with outlines
// and paths taken off their layers (outline_from, path_from), and section drawings as pictures
// (view_section). Kept apart from mcp.js so it stays small there: mcp.js hands over its helpers as a
// kit (ToolError, number, change, ownProject, index...) and its tools are patched here (shapeTools).

import { MAX_POINTS, MIN_POINTS, isSimple } from '../../src/polygon.js';
import { pathPlacement } from '../../src/trench-design.js';
import { normaliseDatum } from '../../src/datum.js';
import { CEMENTS, PLACEMENTS } from '../../src/form-pressure.js';
import { DEFLECTION, EXPOSURES, FC, FT2, LB } from '../../src/concrete-sizes.js';
import { DEMO_DENSITY, againstOf, pourShape } from '../../src/concrete-design.js';
import { extrudeWorks, levelsOf, ringsOnSite } from '../../src/pour-works.js';
import { EXISTING, existingDemo, existingLevels, existingNotes, existingShape, normaliseExisting, saveExisting } from '../../src/existing-design.js';
import { CONDITIONS, EXTRUDE, demoOf, extrudeFaces, extrudeFlags, extrudeLevels, extrudeShape, nextExtrudeLabel, normaliseExtrude, overlappingTiers, saveExtrude } from '../../src/extrude-design.js';
import { CHAMFER_MOST, MOST_TIERS, insetHolds, sectionTiers, solidShape, tiersOf } from '../../src/extrude-shape.js';
import { SECTION, lineOfSection, looksText, normalizeSection, sectionLine, sectionName, siteSection } from '../../src/site-section.js';
import { blankOf } from '../../src/blank-site.js';
import { DxfError, parseDxf } from '../../src/dxf.js';
import { POINT_MM, PdfError, parsePdf, pdfInMillimetres, pdfReferences, pdfScale } from '../../src/pdf.js';
import { KIND as UNDERLAY, UNITS, decodeLayer, makeUnderlay, normalizeUnderlay, placeUnderlay, saveUnderlay, simplifyLine, underlayRoom } from '../../src/cad-underlay-design.js';
import { base64 } from './site-view.js';
import { sectionView } from './section-view.js';

const round = v => Math.round( v * 100 ) / 100;
const round3 = v => Math.round( v * 1000 ) / 1000;
const given = value => value !== undefined && value !== null;
const DEG = Math.PI / 180;
// A DXF fetched by URL: at most this big (bytes), this long (ms).
const DXF_BYTES = 12 * 1024 * 1024;
const DXF_WAIT = 15000;
const DXF_HOPS = 5;
// Lines meeting within this (m) join into one loop (outline_from).
const JOIN = 0.005;

// --- the tools' schemas and runs -------------------------------------------------------------------

const siteXY = { type: 'object', properties: { east: { type: 'number' }, north: { type: 'number' } }, required: [ 'east', 'north' ] };
const fromLayer = what => ( { type: 'object', properties: { layer: { type: 'string', description: 'an underlay layer\'s name (list_layers)' }, near: { description: '[ east, north ] (or { east, north }): the one nearest this point' }, underlay: { type: 'number', description: 'get_project index of the underlay, if more than one has that layer' } }, required: [ 'layer', 'near' ], description: `${ what }, taken off an imported DXF's or PDF's layer (import_underlay) instead of points` } );
const outlineFrom = fromLayer( 'the closed polyline (or loop of lines) on the layer nearest near, as its outline' );
const pathFrom = fromLayer( 'the polyline on the layer nearest near, as its path' );
const chamferSchema = { type: 'object', properties: { top: { type: 'number', minimum: 0, maximum: CHAMFER_MOST }, bottom: { type: 'number', minimum: 0, maximum: CHAMFER_MOST }, vertical: { type: 'number', minimum: 0, maximum: CHAMFER_MOST } }, description: '45° chamfers, m: top (its top edges), bottom (its bottom edges), vertical (its convex corners)' };
const stepsSchema = { type: 'array', minItems: 2, maxItems: MOST_TIERS, description: 'tiers, bottom up: each an outline between levels ({ points | outline_from, bottom, top } or with _el; bottom defaults to the tier below\'s top, the first\'s to the element\'s bottom): an L-shaped notched block is the full L to the notch, then the notched L', items: { type: 'object', properties: { points: { type: 'array', minItems: MIN_POINTS, maxItems: MAX_POINTS, items: siteXY }, outline_from: outlineFrom, bottom: { type: 'number' }, top: { type: 'number' }, bottom_el: { type: 'number' }, top_el: { type: 'number' }, height: { type: 'number' } } } };
const existingExtras = {
	condition: { type: 'string', enum: CONDITIONS, description: 'existing work\'s condition' },
	verify: { type: 'boolean', description: 'true: tagged VERIFY ON SITE (in 3D, on plan and in sections; get_project lists it)' },
	adjacent: { type: 'array', items: { type: 'number' }, description: 'get_project indexes of the items it adjoins (new pours cast against it, other existing work): reported in get_project and labelled in sections; needs version' },
};

// The new tools, as mcp.js lists them (their run takes ( kit, context, args )).
export const SHAPE_TOOLS = [
	{
		name: 'cut_existing', title: 'Cut existing work (partial demo)', description: 'Partial demolition: an existing structure (add_existing) or existing pour, cut at a level: existing below it, demo above (drawn two-tone in 3D and in sections). cut_at (m above the site point) or cut_at_el. An existing pour of another element becomes an existing structure of the same outline and levels. The reply gives the demo m³ and tonnes (2.4 t/m³), what\'s left, the saw cut\'s length and area at the cut, and the GPR / shoring notes. cut_at null clears the cut.',
		inputSchema: { type: 'object', properties: { project_id: { type: 'string' }, version: { type: 'number' }, index: { type: 'number' }, cut_at: { type: [ 'number', 'null' ], description: 'm above the site point' }, cut_at_el: { type: 'number', description: 'the cut as a geodetic EL (needs the project\'s datum)' } }, required: [ 'project_id', 'version', 'index' ] },
		annotations: { destructiveHint: true }, run: cutExisting,
	},
	{
		name: 'view_section', title: 'Look at a section', description: 'A section line\'s drawing (add_section) as a PNG, to scale: the ground (level at the site point on a map site, as the server doesn\'t know the terrain; a blank site\'s slope), concrete pours and existing structures cut (new stippled, existing grey hatched, demo red hatched, partial demo two-tone, steps and chamfers as they are), labelled with their tops, bottoms and cuts in EL (with a datum), level datums down the left and chainages along the bottom. The editor\'s section card also cuts pits, trenches, manholes and the terrain. scale: 1:n across (fits by default); vertical: exaggeration.',
		inputSchema: { type: 'object', properties: { project_id: { type: 'string' }, index: { type: 'number', description: 'the section\'s get_project index' }, scale: { type: 'number', minimum: 20, maximum: 2000, description: 'n of 1:n; refitted if the picture would be too big' }, vertical: { type: 'number', enum: [ 1, 2, 5, 10 ], default: 1 } }, required: [ 'project_id', 'index' ] },
		annotations: { readOnlyHint: true }, run: viewSection,
	},
	{
		name: 'import_underlay', title: 'Import a CAD underlay', description: 'A DXF drawing, or a page of a vector PDF plotted from CAD (a structural sheet), as an underlay to trace (the editor\'s CAD import): dxf (the file\'s text), pdf (the PDF, base64) or url (https, a .dxf or .pdf). A PDF takes page (1 on) and scale: \'1:50\', an imperial one (\'1/4" = 1\'-0"\'), or { ref: [ { page: [ x, y ], site: [ east, north ] }, a second one ] }: two points of the sheet (PDF points, 1/72 in, from its bottom left as shown) where they are on the site, which fix its scale, turn and place; its layers are its own (optional content) or else its colours; a scanned page is refused. A DXF\'s units: what a drawing unit is (the DXF\'s own, else guessed). placement: site (its coordinates are metres, in its units, east and north of the site point; a PDF\'s, its sheet\'s corner on the site point), centre (its middle on the site point), or { base: [ x, y ] in drawing units (a PDF\'s in points), at: [ east, north ] }; rotation (degrees clockwise); level (m above the site point, or level_el; omitted, draped on the ground). Kept within the project\'s room (hatch, then text left out, then lines simplified; layers: [ names ] imports only those). Its layers then feed outline_from / path_from on add_concrete, add_existing and add_trench; list_layers lists them.',
		inputSchema: { type: 'object', properties: { project_id: { type: 'string' }, dxf: { type: 'string', description: 'the DXF file\'s text' }, pdf: { type: 'string', description: 'a vector PDF, base64' }, url: { type: 'string', description: 'https URL of a .dxf or .pdf' }, page: { type: 'integer', minimum: 1, default: 1, description: 'a PDF\'s page' }, scale: { description: 'a PDF\'s: \'1:50\', \'1/4" = 1\'-0"\', or { ref: [ { page: [ x, y ], site: [ east, north ] }, two ] }' }, name: { type: 'string', description: 'its file name (default from the URL, else drawing.dxf or drawing.pdf)' }, units: { type: 'string', enum: Object.keys( UNITS ) }, layers: { type: 'array', items: { type: 'string' }, description: 'only these of its layers (all by default): for a drawing too big for the project' }, placement: { description: 'site, centre, or { base: [ x, y ], at: [ east, north ] }' }, rotation: { type: 'number', default: 0 }, level: { type: 'number' }, level_el: { type: 'number' } }, required: [ 'project_id' ] },
		run: importUnderlay,
	},
	{
		name: 'list_layers', title: 'List underlay layers', description: 'Each CAD underlay\'s layers (import_underlay, or imported in the editor): name, colour, shown, entity counts (polylines, closed ones, lines, circles, texts) and extents on the site (m east and north of the site point), for outline_from and path_from.',
		inputSchema: { type: 'object', properties: { project_id: { type: 'string' } }, required: [ 'project_id' ] },
		annotations: { readOnlyHint: true }, run: listLayers,
	},
];

// mcp.js's tools patched: add_concrete takes element extrude (and outline_from / path_from), add_existing
// steps, chamfer, condition, verify, adjacent and outline_from, add_trench path_from, add_section
// points and depth. kit(): mcp.js's helpers.
export function shapeTools( tools, kit ) {

	for ( const tool of tools ) {

		const props = tool.inputSchema?.properties;
		const run = tool.run;
		if ( tool.name === 'add_concrete' ) {

			props.element = { ...props.element, enum: [ ...props.element.enum, 'extrude' ] };
			// Merged with what add_concrete's own say (its top, top_el, height), not over them.
			for ( const [ key, value ] of Object.entries( { outline_from: outlineFrom, path_from: pathFrom, steps: stepsSchema, chamfer: chamferSchema, top: { type: 'number', description: 'an extrude\'s top (m above the site point), with bottom or alone with height' }, top_el: { type: 'number', description: 'top as a geodetic EL' }, height: { type: 'number', description: 'an extrude\'s, m' }, ...existingExtras } ) ) props[ key ] = described( props[ key ], value );
			tool.description += ' extrude: any outline (points, 3 to 50, or outline_from an underlay layer) between bottom and top (or height; _el with a datum), steps for tiers (an L-shaped notched block), chamfer { top, bottom, vertical } (m, 45°); new: exact volume, job-built ply forms round each tier (faces numbered round each tier\'s outline from its first point, tier by tier: against takes them, or an index), bars { size, spacing, top_spacing } only if given (a mat each way like a pad); existing or demo: condition, verify, adjacent.';
			tool.run = async ( context, args ) => {

				const resolved = await fromLayers( kit(), context, args );
				return resolved.element === 'extrude' ? addExtrude( kit(), context, resolved ) : run( context, resolved );

			};

		} else if ( tool.name === 'add_existing' ) {

			Object.assign( props, { outline_from: outlineFrom, steps: stepsSchema, chamfer: chamferSchema, ...existingExtras } );
			props.version ??= { type: 'number', description: 'the project\'s version the indexes are from (with adjacent)' };
			tool.description += ' steps: tiers (as add_concrete extrude\'s); chamfer { top, bottom, vertical } (m); condition (sound, delaminated, unknown); verify: true tags it VERIFY ON SITE; adjacent: indexes of the items it adjoins; outline_from: its outline off an underlay layer.';
			tool.run = async ( context, args ) => {

				const resolved = await fromLayers( kit(), context, args, 'outline' );
				if ( ! given( resolved.steps ) ) return run( context, resolved );
				if ( given( resolved.points ) || given( resolved.width ) || given( resolved.length ) ) throw new ( kit().ToolError )( 'Either steps (its tiers, each with points) or points (or a rectangle), not both' );
				if ( ! Array.isArray( resolved.steps ) || ! resolved.steps.length ) throw new ( kit().ToolError )( `steps: 2 to ${ MOST_TIERS } tiers, bottom up ({ points, bottom, top })` );
				// Its place and levels are worked out again from its steps in the change (existingAfter).
				return run( context, { ...resolved, points: resolved.steps[ 0 ]?.points } );

			};

		} else if ( tool.name === 'add_trench' ) {

			props.path_from = pathFrom;
			tool.inputSchema.required = tool.inputSchema.required.filter( key => key !== 'points' );
			tool.description += ' path_from: its path off an underlay layer instead of points.';
			tool.run = async ( context, args ) => run( context, await fromLayers( kit(), context, args, 'path' ) );

		} else if ( tool.name === 'add_section' ) {

			Object.assign( props, { points: { type: 'array', minItems: 2, maxItems: 2, items: siteXY, description: '[ A, B ] instead of a and b' }, depth: { type: 'number', minimum: 0.5, maximum: 20, description: 'm the drawing goes under the deepest thing it cuts (as below)' } } );
			tool.inputSchema.required = [ 'project_id' ];
			tool.description += ' points: [ A, B ] in place of a and b; depth: as below. view_section shows its drawing as a picture.';
			tool.run = ( context, args ) => {

				const out = { ...args };
				if ( given( args.points ) ) {

					if ( given( args.a ) || given( args.b ) ) throw new ( kit().ToolError )( 'Either points [ A, B ] or a and b, not both' );
					if ( ! Array.isArray( args.points ) || args.points.length !== 2 ) throw new ( kit().ToolError )( 'points: [ A, B ], two { east, north }' );
					[ out.a, out.b ] = args.points;
					delete out.points;

				}

				if ( given( args.depth ) ) {

					if ( given( args.below ) ) throw new ( kit().ToolError )( 'Either depth or below (the same), not both' );
					out.below = args.depth;
					delete out.depth;

				}

				if ( ! given( out.a ) || ! given( out.b ) ) throw new ( kit().ToolError )( 'a and b (or points: [ A, B ]): where the section line starts and ends' );
				return run( context, out );

			};

		}

	}

	for ( const tool of SHAPE_TOOLS ) {

		if ( tools.some( t => t.name === tool.name ) ) continue;
		const run = tool.run;
		tools.push( { ...tool, run: ( context, args ) => run( kit(), context, args ) } );

	}

}

// A schema property merged with another's: the one there first keeps its type, their descriptions
// joined.
const described = ( old, add ) => old ? { ...add, ...old, description: [ old.description, add.description ].filter( Boolean ).join( '; ' ) } : add;

// --- levels ------------------------------------------------------------------------------------------

const elOf = layout => normaliseDatum( layout.extras?.datum ).el;

// A level argument key (m above the site point) or key_el (an EL, with the project's datum), or
// null where neither is given.
function levelOf( kit, source, key, el, what = key ) {

	const [ a, b ] = [ source?.[ key ], source?.[ `${ key }_el` ] ];
	if ( given( a ) && given( b ) ) throw new kit.ToolError( `Either ${ what } or ${ what }_el, not both` );
	if ( given( b ) ) {

		if ( el === null ) throw new kit.ToolError( `${ what }_el: the project has no datum (set_datum first), so give ${ what } (m above the site point)` );
		return round3( kit.number( b, `${ what }_el (EL, m)` ) - el );

	}

	return given( a ) ? round3( kit.number( a, `${ what } (m above the site point)`, { min: - 1000, max: 9000 } ) ) : null;

}

// Points [ { east, north } ] as [ [ e, n ] ], refused unless 3 to 50.
function sitePoints( kit, list, name ) {

	if ( ! Array.isArray( list ) || list.length < MIN_POINTS || list.length > MAX_POINTS ) throw new kit.ToolError( `${ name }: ${ MIN_POINTS } to ${ MAX_POINTS } { east, north }, round its outline` );
	return list.map( ( p, i ) => [ round( kit.number( p?.east, `${ name }[${ i }].east`, { min: - 20000, max: 20000 } ) ), round( kit.number( p?.north, `${ name }[${ i }].north`, { min: - 20000, max: 20000 } ) ) ] );

}

// Where it goes and its tiers, from points or steps (site points) and its levels: { at: { east,
// north }, points (its frame), steps (its frame, from / to over its bottom) | null, bottom (a level,
// or null on the ground), height }. With no levels: on the ground, `height` tall (1 m).
export function placeSolid( kit, args, el, { defaultHeight = 1, maxHeight = 30 } = {} ) {

	const has = { bottom: given( args.bottom ) || given( args.bottom_el ), top: given( args.top ) || given( args.top_el ), height: given( args.height ) };
	if ( given( args.steps ) ) {

		if ( given( args.points ) || given( args.width ) || given( args.length ) ) throw new kit.ToolError( 'Either steps (its tiers, each with points) or points, not both' );
		if ( has.top || has.height ) throw new kit.ToolError( 'With steps, each step has its own top (or height); give the element\'s bottom only' );
		if ( ! Array.isArray( args.steps ) || args.steps.length < 2 || args.steps.length > MOST_TIERS ) throw new kit.ToolError( `steps: 2 to ${ MOST_TIERS } tiers, bottom up ({ points, bottom, top })` );
		let below = levelOf( kit, args, 'bottom', el );
		const ground = below === null;
		const tiers = args.steps.map( ( step, i ) => {

			const points = sitePoints( kit, step?.points, `steps[${ i }].points` );
			if ( ! isSimple( points ) ) throw new kit.ToolError( `steps[${ i }].points: its edges cross, or two corners are in one place` );
			let bottom = levelOf( kit, step, 'bottom', el, `steps[${ i }].bottom` );
			let top = levelOf( kit, step, 'top', el, `steps[${ i }].top` );
			const height = given( step?.height ) ? kit.number( step.height, `steps[${ i }].height (m)`, { min: 0.01, max: maxHeight } ) : null;
			if ( bottom === null ) bottom = top !== null && height !== null ? round3( top - height ) : below ?? 0;
			if ( top === null ) {

				if ( height === null ) throw new kit.ToolError( `steps[${ i }]: its top (or top_el, or height)` );
				top = round3( bottom + height );

			}

			if ( top - bottom < 0.01 ) throw new kit.ToolError( `steps[${ i }]: its top must be over its bottom` );
			below = top;
			return { points, bottom, top };

		} );
		const low = Math.min( ...tiers.map( t => t.bottom ) );
		const high = Math.max( ...tiers.map( t => t.top ) );
		if ( high - low > maxHeight ) throw new kit.ToolError( `steps: ${ round( high - low ) } m from the lowest bottom to the highest top, ${ maxHeight } m at the most` );
		const placed = pathPlacement( tiers[ 0 ].points, 0 );
		const frame = p => [ round( p[ 0 ] - placed.east ), round( p[ 1 ] - placed.north ) ];
		const steps = tiers.map( t => ( { points: t.points.map( frame ), from: round3( t.bottom - low ), to: round3( t.top - low ) } ) );
		const overlaps = overlappingTiers( { steps } );
		if ( overlaps.length ) throw new kit.ToolError( `steps ${ overlaps.map( ( [ a, b ] ) => `${ a } and ${ b }` ).join( ', ' ) } overlap at the same height (the same concrete counted twice): stack them, or give each its own part of the plan` );
		// On the ground (no levels given): its lowest bottom is the ground's (0 here).
		return { at: { east: placed.east, north: placed.north }, points: steps[ 0 ].points, steps, bottom: ground && low === 0 ? null : low, height: round3( high - low ) };

	}

	const world = sitePoints( kit, args.points, 'points' );
	const placed = pathPlacement( world, 0 );
	if ( ! isSimple( placed.points ) ) throw new kit.ToolError( 'points: its edges cross, or two corners are in one place: give the outline corner by corner, round it one way' );
	if ( has.bottom && has.top && has.height ) throw new kit.ToolError( 'Two of bottom, top and height, not all three' );
	const bottomGiven = levelOf( kit, args, 'bottom', el );
	const topGiven = levelOf( kit, args, 'top', el );
	const height = has.height ? kit.number( args.height, 'height (m)', { min: 0.05, max: maxHeight } ) : null;
	let bottom = null, h = height ?? defaultHeight;
	if ( bottomGiven !== null && topGiven !== null ) {

		h = round3( topGiven - bottomGiven );
		if ( h < 0.05 ) throw new kit.ToolError( 'top must be at least 0.05 m over bottom' );
		if ( h > maxHeight ) throw new kit.ToolError( `top is ${ round( h ) } m over bottom: ${ maxHeight } m at the most` );
		bottom = bottomGiven;

	} else if ( bottomGiven !== null ) bottom = bottomGiven;
	else if ( topGiven !== null ) {

		if ( height === null ) throw new kit.ToolError( 'top needs bottom or height with it (else it stands on the ground)' );
		bottom = round3( topGiven - height );

	}

	return { at: { east: placed.east, north: placed.north }, points: placed.points, steps: null, bottom, height: round3( h ) };

}

// chamfer { top, bottom, vertical } as params, refused past CHAMFER_MOST.
function chamferParams( kit, chamfer ) {

	if ( ! given( chamfer ) ) return {};
	if ( typeof chamfer !== 'object' || Array.isArray( chamfer ) ) throw new kit.ToolError( 'chamfer: { top, bottom, vertical } in m' );
	const out = {};
	for ( const [ key, param ] of [ [ 'top', 'chamferTop' ], [ 'bottom', 'chamferBottom' ], [ 'vertical', 'chamferVertical' ] ] ) {

		if ( given( chamfer[ key ] ) ) out[ param ] = round3( kit.number( chamfer[ key ], `chamfer.${ key } (m)`, { min: 0, max: CHAMFER_MOST } ) );

	}

	for ( const key of Object.keys( chamfer ) ) if ( ! [ 'top', 'bottom', 'vertical' ].includes( key ) ) throw new kit.ToolError( `chamfer.${ key }: chamfer takes top, bottom and vertical` );
	return out;

}

// condition, verify and adjacent (indexes to ids) for existing work, as params.
function existingParams( kit, layout, args ) {

	const out = {};
	if ( given( args.condition ) ) {

		if ( ! CONDITIONS.includes( args.condition ) ) throw new kit.ToolError( `condition: ${ CONDITIONS.join( ', ' ) }` );
		out.condition = args.condition;

	}

	if ( given( args.verify ) ) out.verify = args.verify === true;
	if ( given( args.adjacent ) ) {

		if ( ! Array.isArray( args.adjacent ) ) throw new kit.ToolError( 'adjacent: get_project indexes, [ 3, 5 ]' );
		out.adjacent = args.adjacent.map( value => {

			const other = layout.items[ kit.index( layout, value ) ];
			other.id ??= kit.newId();
			return other.id;

		} );

	}

	return out;

}

// The checks after a solid's levels: chamfers that fit each tier.
function checkChamfers( kit, params ) {

	const shape = solidShape( params );
	for ( const [ i, tier ] of shape.tiers.entries() ) {

		for ( const c of [ tier.top, tier.bottom ] ) {

			if ( c > 0 && ( ! insetHolds( tier.ring, c ) || tier.terms.area - tier.terms.perimeter * c + tier.terms.k * c * c <= 0 ) ) throw new kit.ToolError( `chamfer: ${ Math.round( c * 1000 ) } mm is too big for ${ shape.tiers.length > 1 ? `tier ${ i + 1 }` : 'its outline' }: it would meet in the middle` );

		}

	}

}

// --- existing structures: the extras add_existing takes ----------------------------------------------

// What add_existing takes besides what it always did: { raw (params to merge), placed (from steps:
// { at, points, steps, bottom, height }) | null, adjacent (args.adjacent, resolved inside the change) }.
// mcp.js's addExisting calls it first, and existingAfter in the change.
export function existingArgs( kit, args ) {

	const raw = chamferParams( kit, args.chamfer );
	if ( given( args.condition ) && ! CONDITIONS.includes( args.condition ) ) throw new kit.ToolError( `condition: ${ CONDITIONS.join( ', ' ) }` );
	return { raw, steps: given( args.steps ) };

}

// Inside add_existing's change: its steps (placed with the datum), condition, verify and adjacency
// merged into its params; { params, at } where steps placed it.
export function existingAfter( kit, layout, args, params ) {

	const out = { ...params, ...existingParams( kit, layout, args ) };
	let at = null;
	if ( given( args.steps ) ) {

		const placed = placeSolid( kit, { ...args, points: undefined }, elOf( layout ), { maxHeight: 100 } );
		Object.assign( out, { points: placed.points, steps: placed.steps, height: placed.height, ...placed.bottom === null ? { levelBy: 'ground', bottom: null } : { levelBy: 'level', bottom: placed.bottom } } );
		( { at } = placed );

	}

	checkChamfers( kit, normaliseExisting( out ) );
	return { params: out, at };

}

// What get_project adds for an existing structure: steps on the site, chamfer, cut (and the demo
// above it), condition, verify, adjacent (indexes).
export function existingMore( item, items, p ) {

	const out = {};
	const r = ( Number( item.heading ) || 0 ) * DEG;
	const site = ( [ u, v ] ) => ( { east: round( item.east + u * Math.cos( r ) + v * Math.sin( r ) ), north: round( item.north - u * Math.sin( r ) + v * Math.cos( r ) ) } );
	if ( p.steps ) out.steps = p.steps.map( s => ( { points: s.points.map( site ), from: s.from, to: s.to } ) );
	if ( p.chamferTop || p.chamferBottom || p.chamferVertical ) out.chamfer = { top: p.chamferTop ?? 0, bottom: p.chamferBottom ?? 0, vertical: p.chamferVertical ?? 0 };
	const levels = existingLevels( p, 0 );
	if ( Number.isFinite( p.cutAt ) ) {

		out.cut_at = p.cutAt;
		const demo = existingDemo( p, levels );
		if ( demo ) out.demo = { volume: round3( demo.volume ), tonnes: round( demo.tonnes ), left_in_place: round3( demo.below ), saw_cut: { length: round( demo.cut.length ), area: round3( demo.cut.area ) } };

	} else if ( p.status === 'demo' ) out.demo = { volume: round3( existingShape( p ).volume ), tonnes: round( existingShape( p ).volume * DEMO_DENSITY ) };
	if ( p.condition ) out.condition = p.condition;
	if ( p.verify ) out.verify = true;
	if ( p.adjacent?.length ) out.adjacent = adjacentIndexes( p.adjacent, items );
	return out;

}

// What add_existing's reply adds: its steps and chamfers, and its notes for VERIFY, condition and
// adjacency.
export function existingTail( params, items ) {

	const words = [];
	if ( params.steps ) words.push( `${ params.steps.length } tiers (${ params.steps.map( ( s, i ) => `${ i + 1 }: ${ s.points.length } corners, ${ s.from.toFixed( 3 ) } to ${ s.to.toFixed( 3 ) } m up` ).join( '; ' ) })` );
	const chamfers = [ [ 'top', params.chamferTop ], [ 'bottom', params.chamferBottom ], [ 'vertical', params.chamferVertical ] ].filter( ( [ , c ] ) => c > 0 ).map( ( [ k, c ] ) => `${ Math.round( c * 1000 ) } mm ${ k }` );
	if ( chamfers.length ) words.push( `chamfered ${ chamfers.join( ', ' ) }` );
	if ( params.condition ) words.push( `condition ${ params.condition }` );
	if ( params.adjacent?.length ) words.push( `adjoining ${ adjacentIndexes( params.adjacent, items ).map( i => `${ i } (${ items[ i ].params?.label || items[ i ].name || 'it' })` ).join( ', ' ) }` );
	const notes = existingNotes( params, existingShape( params ) ).filter( n => [ 'delaminated', 'condition-unknown', 'verify' ].includes( n.id ) ).map( n => n.text );
	return `${ words.length ? ` ${ capital( words.join( '; ' ) ) }.` : '' }${ notes.length ? ` ${ notes.join( ' ' ) }` : '' }`;

}

const capital = words => words.charAt( 0 ).toUpperCase() + words.slice( 1 );

const adjacentIndexes = ( ids, items ) => ids.map( id => items.findIndex( other => other.id === id ) ).filter( i => i >= 0 );

// --- extruded pours ----------------------------------------------------------------------------------

const EXTRUDE_TAKES = [ 'project_id', 'element', 'version', 'label', 'points', 'steps', 'bottom', 'bottom_el', 'top', 'top_el', 'height', 'chamfer', 'status', 'against', 'against_faces', 'against_item', 'bars', 'fc', 'exposure', 'code', 'forms', 'surface', 'rate', 'temp', 'cement', 'placement', 'pour', 'grout', 'condition', 'verify', 'adjacent' ];
const NEW_ONLY = [ 'against', 'against_faces', 'against_item', 'bars', 'forms', 'surface', 'rate', 'temp', 'cement', 'placement', 'pour', 'grout' ];
const EXISTING_ONLY = [ 'condition', 'verify', 'adjacent' ];

// An extruded pour's params from add_concrete's arguments (but its place and levels): { raw,
// againstItems (indexes of what it's cast against) }.
function extrudeRaw( kit, args ) {

	if ( given( args.dowels ) ) throw new kit.ToolError( 'dowels: an extruded pour\'s dowels aren\'t designed here (its faces run tier by tier): leave them out and detail them as the engineer has them, or place the element as a pad footing, wall or column, whose dowels are' );
	if ( given( args.on ) ) throw new kit.ToolError( 'on: an extruded pour stands at its bottom (bottom or bottom_el), or on the ground under it' );
	for ( const key of Object.keys( args ) ) if ( given( args[ key ] ) && ! EXTRUDE_TAKES.includes( key ) ) throw new kit.ToolError( `${ key } doesn't go with an extrude: it takes ${ EXTRUDE_TAKES.slice( 3 ).join( ', ' ) }` );
	const status = args.status ?? 'new';
	if ( ! [ 'new', 'existing', 'demo' ].includes( status ) ) throw new kit.ToolError( 'status must be new, existing or demo' );
	if ( status !== 'new' ) for ( const key of NEW_ONLY ) if ( given( args[ key ] ) ) throw new kit.ToolError( `${ key }: ${ status } concrete has no forms, bars or pour; leave it out` );
	if ( status === 'new' ) for ( const key of EXISTING_ONLY ) if ( given( args[ key ] ) ) throw new kit.ToolError( `${ key }: for existing or demo work (status existing or demo)` );
	const code = args.code ?? 'csa';
	if ( ! [ 'csa', 'aci' ].includes( code ) ) throw new kit.ToolError( 'code must be csa or aci' );
	const raw = { code, ...status !== 'new' ? { status } : {}, ...chamferParams( kit, args.chamfer ) };
	if ( given( args.fc ) ) {

		if ( ! Object.values( FC ).includes( Number( args.fc ) ) ) throw new kit.ToolError( `fc must be one of ${ Object.values( FC ).join( ', ' ) } (MPa)` );
		raw.fc = Number( args.fc );

	}

	if ( given( args.exposure ) ) {

		if ( ! Object.hasOwn( EXPOSURES, args.exposure ) ) throw new kit.ToolError( `exposure must be one of ${ Object.keys( EXPOSURES ).join( ', ' ) }` );
		raw.exposure = args.exposure;

	}

	if ( given( args.forms ) ) {

		if ( ! [ 'ply', 'earth' ].includes( args.forms ) ) throw new kit.ToolError( 'forms: ply (job-built round its faces) or earth (cast against the excavation)' );
		raw.forms = args.forms;

	}

	if ( given( args.surface ) ) {

		if ( ! Object.hasOwn( DEFLECTION, args.surface ) ) throw new kit.ToolError( `surface must be one of ${ Object.keys( DEFLECTION ).join( ', ' ) }` );
		raw.surface = args.surface;

	}

	if ( given( args.rate ) ) raw.rate = kit.number( args.rate, 'rate (m/h)', { min: 0.1, max: 10 } );
	if ( given( args.temp ) ) raw.temp = kit.number( args.temp, 'temp (°C)', { min: - 10, max: 40 } );
	if ( given( args.cement ) ) {

		if ( ! Object.values( CEMENTS ).includes( args.cement ) ) throw new kit.ToolError( `cement must be one of ${ Object.values( CEMENTS ).join( ', ' ) }` );
		raw.cement = args.cement;

	}

	if ( given( args.placement ) ) {

		if ( ! Object.values( PLACEMENTS ).includes( args.placement ) ) throw new kit.ToolError( `placement must be one of ${ Object.values( PLACEMENTS ).join( ', ' ) }` );
		raw.placement = args.placement;

	}

	if ( given( args.bars ) ) {

		const bars = args.bars;
		if ( typeof bars !== 'object' || Array.isArray( bars ) ) throw new kit.ToolError( 'bars: { size, spacing, top_spacing }' );
		for ( const key of Object.keys( bars ) ) if ( ! [ 'size', 'spacing', 'top_spacing' ].includes( key ) ) throw new kit.ToolError( `bars.${ key }: an extrude's bars take size, spacing and top_spacing (a mat each way, as a pad's)` );
		if ( given( bars.size ) ) raw.barSize = kit.barSize( bars.size, code, 'bars.size' );
		raw.barAt = given( bars.spacing ) ? kit.number( bars.spacing, 'bars.spacing (m)', { min: 0.05, max: 1 } ) : 0.3;
		if ( given( bars.top_spacing ) ) raw.topBarAt = kit.number( bars.top_spacing, 'bars.top_spacing (m, 0 for none)', { min: 0, max: 1 } );

	}

	// Faces cast against: by number (against_faces, or against: [ 1, 3 ], "1,3", 'all') and by the
	// work they lie on (against_item, or a bare index in against with version), as add_concrete's.
	const { faces, items } = kit.againstArgs( args );
	if ( faces !== null ) raw.against = againstOf( faces );
	if ( given( args.pour ) && String( args.pour ).trim() ) raw.pour = String( args.pour ).trim().slice( 0, 24 );
	if ( given( args.grout ) ) raw.grout = kit.groutArg( args.grout );
	return { raw, againstItems: items };

}

// add_concrete element extrude: its arguments read and checked, and make( layout ): it placed in it
// (its faces lying on what against_item names found), { config, touched, said( items, index ) }.
// add_concrete_batch makes it so too.
export function extrudeMaker( kit, args ) {

	const { raw, againstItems } = extrudeRaw( kit, args );
	const make = layout => {

		const placed = placeSolid( kit, args, elOf( layout ) );
		const params = { ...raw, points: placed.points, height: placed.height, ...placed.steps ? { steps: placed.steps } : {}, ...placed.bottom === null ? {} : { levelBy: 'level', bottom: placed.bottom }, ...existingParams( kit, layout, args ) };
		const full0 = normaliseExtrude( params );
		checkChamfers( kit, full0 );
		const { east, north } = placed.at;
		const faces = extrudeFaces( full0 );
		// Cast against by index: each face lying on it within 25 mm at its tier's height.
		const self = { east, north, heading: 0, kind: EXTRUDE };
		const touched = againstItems.map( at => kit.againstItem( self, full0, extrudeLevels( full0, 0 ), layout.items, layout.items[ kit.index( layout, at ) ], at ) );
		if ( touched.length ) params.against = params.against === 'all' ? 'all' : againstOf( [ ...Array.isArray( params.against ) ? params.against : [], ...touched.flatMap( t => t.faces ) ] );
		if ( Array.isArray( params.against ) ) {

			const over = params.against.filter( n => n > faces.length );
			if ( over.length ) throw new kit.ToolError( `against: it has ${ faces.length } faces (1 to ${ faces.length }, round each tier's outline from its first point, tier by tier); there's no face ${ over.join( ', ' ) }` );

		}

		params.label = given( args.label ) && String( args.label ).trim() ? String( args.label ).trim().slice( 0, 12 ) : nextExtrudeLabel( layout.items.filter( item => item.kind === EXTRUDE ).map( item => item.params?.label ) );
		const full = normaliseExtrude( params );
		const config = { name: full.label, kind: EXTRUDE, params: saveExtrude( full ), east, north, up: null, heading: 0, scale: 1 };
		return { config, touched, said: ( items, index ) => extrudeSaid( kit, config, items, index, touched ) };

	};
	return { make, indexed: againstItems.length > 0 || given( args.adjacent ) };

}

// add_concrete element extrude.
export async function addExtrude( kit, context, args ) {

	const { make, indexed } = extrudeMaker( kit, args );
	return await kit.change( context, args.project_id, layout => {

		const { config, said } = make( layout );
		layout.items.push( config );
		return said( layout.items, layout.items.length - 1 );

	}, args.version !== undefined || indexed ? { version: args.version ?? null } : {} );

}

// What an extruded pour takes, as add_concrete says it (pour-works.js extrudeWorks: its forms off the
// faces lying on existing work only as far up as that goes, tier by tier).
function extrudeSaid( kit, config, items, index, touched = [] ) {

	const works = extrudeWorks( config, items );
	const { params, shape, levels } = works;
	const tiers = tiersOf( params );
	const level = params.levelBy === 'level' && params.bottom !== null ? `its bottom at ${ levels.bottom.toFixed( 3 ) } m, its top at ${ levels.top.toFixed( 3 ) } m` : `on the ground under it, ${ params.height.toFixed( 2 ) } m tall`;
	const chamfers = [ [ 'top', params.chamferTop ], [ 'bottom', params.chamferBottom ], [ 'vertical', params.chamferVertical ] ].filter( ( [ , c ] ) => c > 0 ).map( ( [ k, c ] ) => `${ Math.round( c * 1000 ) } mm ${ k }` );
	const what0 = `${ tiers.length > 1 ? `${ tiers.length } tiers (${ tiers.map( ( t, i ) => `${ i + 1 }: ${ t.points.length } corners, ${ t.from.toFixed( 3 ) } to ${ t.to.toFixed( 3 ) } m up` ).join( '; ' ) })` : `${ params.points.length } corners` }, ${ shape.area.toFixed( 2 ) } m² on plan${ chamfers.length ? `, chamfered ${ chamfers.join( ', ' ) }` : '' }`;
	if ( params.status !== 'new' ) {

		const demo = demoOf( params, shape, levels );
		const notes = extrudeFlags( params, shape, levels ).map( f => f.text ).join( ' ' );
		return `Placed ${ params.label } (index ${ index }), ${ params.status === 'demo' ? 'to be demolished' : 'existing' }: an extrude of ${ what0 }, ${ level }: ${ shape.volume.toFixed( 3 ) } m³ in place${ demo ? `; ${ demo.volume.toFixed( 3 ) } m³ to break out (about ${ demo.tonnes.toFixed( 1 ) } t at ${ DEMO_DENSITY } t/m³)` : '' }. No forms, bars or concrete to order. ${ notes }`;

	}

	const { forms, order, rebar, grout } = works;
	const named = touched.length ? touched : works.touching;
	const what = named.length ? [ ...new Set( named.map( t => t.label ) ) ].join( ' and ' ) : 'existing work or the earth';
	const faces = extrudeFaces( params );
	const ranges = tiers.map( ( t, i ) => {

		const own = faces.filter( f => f.tier === i + 1 );
		return `${ tiers.length > 1 ? `tier ${ i + 1 } ` : '' }faces ${ own[ 0 ].n }-${ own.at( - 1 ).n }`;

	} ).join( ', ' );
	const against = forms.against?.faces?.length ? `, face${ forms.against.faces.length > 1 ? 's' : '' } ${ forms.against.faces.join( ', ' ) } cast against ${ what } (${ forms.against.area.toFixed( 2 ) } m² less)` : '';
	const contact = forms.system === 'earth' ? 'cast against the earth (no forms)' : forms.contact > 0 ? `${ forms.contact.toFixed( 2 ) } m² (${ Math.round( forms.contact / FT2 ).toLocaleString( 'en-CA' ) } ft²) of form contact (${ ranges }, numbered round each tier's outline from its first point${ against })` : `cast against on every face (no forms)${ against }`;
	const bars = rebar.bars.length ? `Rebar: ${ rebar.total.toFixed( 1 ) } kg (${ Math.round( rebar.total / LB ).toLocaleString( 'en-CA' ) } lb): ${ rebar.bars.map( b => `${ b.count } ${ b.size } × ${ b.length.toFixed( 2 ) } m (${ b.layer })` ).join( '; ' ) }.` : 'No bars (none given: bars { size, spacing, top_spacing } for a mat each way).';
	const flags = [ ...extrudeFlags( params, shape, levels ), ...forms.flags, ...rebar.flags ];
	const formsWords = forms.summary ? ` Forms (job-built ply round each tier, the footing forms' design, no ties through): ${ forms.summary }.` : '';
	const grouted = grout ? ` Grout: ${ grout.flag.text }` : '';
	const pour = params.pour ? ` In ${ params.pour }.` : '';
	return `Placed ${ params.label } (index ${ index }), an extruded pour: ${ what0 }, ${ level }: ${ order.neat.toFixed( 3 ) } m³ neat, exact with its chamfers (${ order.yd3.toFixed( 2 ) } yd³), order ${ order.order.toFixed( 2 ) } m³ with ${ order.waste } % waste; ${ contact }.${ formsWords } ${ bars }${ grouted }${ pour }${ kit.checks( flags ) } ${ kit.CONCRETE_AID }`;

}

// get_project's listing of an extruded pour.
export function extrudeOut( item, items ) {

	const p = normaliseExtrude( item.params );
	const shape = extrudeShape( p );
	const levels = extrudeLevels( p, 0 );
	const site = ( [ u, v ] ) => {

		const r = ( Number( item.heading ) || 0 ) * DEG;
		return { east: round( item.east + u * Math.cos( r ) + v * Math.sin( r ) ), north: round( item.north - u * Math.sin( r ) + v * Math.cos( r ) ) };

	};
	const out = { element: 'extrude', label: p.label, ...p.status !== 'new' ? { status: p.status } : {}, points: p.points.map( site ), area: round( shape.area ), height: p.height, volume: round3( shape.volume ) };
	if ( p.steps ) out.steps = p.steps.map( s => ( { points: s.points.map( site ), from: s.from, to: s.to } ) );
	if ( p.chamferTop || p.chamferBottom || p.chamferVertical ) out.chamfer = { top: p.chamferTop, bottom: p.chamferBottom, vertical: p.chamferVertical };
	if ( p.levelBy === 'level' && p.bottom !== null ) Object.assign( out, { bottom: p.bottom, top: round3( p.bottom + p.height ) } );
	if ( p.status === 'new' ) {

		const works = extrudeWorks( item, items );
		Object.assign( out, { forms: p.forms, contact: round( works.forms.contact ), rebar_kg: round( works.rebar.total ) } );
		if ( p.pour ) out.pour = p.pour;
		if ( p.grout ) out.grout = p.grout;
		if ( p.against === 'all' || p.against.length ) out.against = p.against;

	} else {

		const demo = demoOf( p, shape, levels );
		if ( p.cutAt !== null ) out.cut_at = p.cutAt;
		if ( demo ) out.demo = { volume: round3( demo.volume ), tonnes: round( demo.tonnes ), ...demo.cut ? { left_in_place: round3( demo.below ), saw_cut: { length: round( demo.cut.length ), area: round3( demo.cut.area ) } } : {} };
		if ( p.condition ) out.condition = p.condition;
		if ( p.verify ) out.verify = true;
		if ( p.adjacent.length ) out.adjacent = adjacentIndexes( p.adjacent, items );

	}

	if ( item.id ) out.id = item.id;
	return out;

}

// An extruded pour's tiers' rings on the site (all of them), its levels with the ground at 0.
export function extrudeRings( item ) {

	const p = normaliseExtrude( item.params );
	const r = ( Number( item.heading ) || 0 ) * DEG;
	const site = ( [ u, v ] ) => [ item.east + u * Math.cos( r ) + v * Math.sin( r ), item.north - u * Math.sin( r ) + v * Math.cos( r ) ];
	return tiersOf( p ).map( t => t.points.map( site ) );

}

// view_site's shape for an extruded pour: its biggest tier's outline, labelled (VERIFY, cut).
export function extrudeShapeOn( item, index, colours ) {

	const p = normaliseExtrude( item.params );
	const rings = extrudeRings( item );
	const biggest = rings.reduce( ( best, ring, i ) => solidShape( { points: ring, height: 1 } ).area > solidShape( { points: rings[ best ], height: 1 } ).area ? i : best, 0 );
	const colour = colours[ p.status === 'new' ? 'concrete' : p.status ];
	return { type: 'polygon', points: rings[ biggest ], colour, fill: 0.35, label: `${ index }${ p.label ? ` ${ p.label }` : '' }${ tags( p ) }` };

}

// " VERIFY", " cut": what view_site's label adds for existing work.
export const tags = p => `${ p.cutAt !== null && p.cutAt !== undefined && p.status === 'existing' ? ' cut' : '' }${ p.verify ? ' VERIFY' : '' }`;

// --- partial demo ------------------------------------------------------------------------------------

// cut_existing: an existing structure or existing pour cut at a level.
async function cutExisting( kit, context, args ) {

	return await kit.change( context, args.project_id, layout => {

		const i = kit.index( layout, args.index );
		let item = layout.items[ i ];
		const el = elOf( layout );
		const clearing = Object.hasOwn( args, 'cut_at' ) && args.cut_at === null && ! given( args.cut_at_el );
		const cut = clearing ? null : levelOf( kit, args, 'cut_at', el );
		if ( ! clearing && cut === null ) throw new kit.ToolError( 'cut_at (m above the site point) or cut_at_el (EL), or cut_at null to clear the cut' );
		if ( item.locked === true ) throw new kit.ToolError( `Item ${ i } is locked in the editor: the person unlocks it first` );
		let converted = '';
		// An existing pour of another element: an existing structure of the same outline and levels.
		if ( kit.isPourItem( item ) && cut !== null ) {

			const p = kit.pourOf( item );
			const kindWas = item.kind;
			if ( p.status !== 'existing' ) throw new kit.ToolError( `Item ${ i } (${ p.label }) is ${ p.status === 'demo' ? 'all to be demolished already' : 'new concrete, not existing' }: cut_existing cuts existing work` );
			const shape = pourShape( item.kind, p );
			if ( shape.outline.length !== 1 || shape.outline[ 0 ].length > MAX_POINTS ) throw new kit.ToolError( `Item ${ i } (${ p.label }) runs round a loop: add it as existing structures (add_existing) to cut it` );
			const levels = levelsOf( item, layout.items );
			const params = { label: p.label, points: shape.outline[ 0 ].map( q => [ round( q[ 0 ] ), round( q[ 1 ] ) ] ), height: round3( levels.top - levels.bottom ), ...p.levelBy === 'ground' ? {} : { levelBy: 'level', bottom: round3( levels.bottom ) } };
			item = { ...item, kind: EXISTING, name: p.label || item.name, params: saveExisting( normaliseExisting( params ) ) };
			layout.items[ i ] = item;
			converted = ` (it was an existing ${ kindWas } pour; it's an existing structure now, its outline and levels the same, so it can be cut)`;

		}

		if ( item.kind === EXTRUDE ) {

			const p = normaliseExtrude( item.params );
			if ( p.status !== 'existing' ) throw new kit.ToolError( `Item ${ i } (${ p.label }) is ${ p.status === 'demo' ? 'all to be demolished already' : 'new concrete' }: cut_existing cuts existing work` );
			const levels = extrudeLevels( p, 0 );
			if ( cut !== null && ( cut <= levels.bottom + 1e-3 || cut >= levels.top - 1e-3 ) ) throw new kit.ToolError( `cut_at ${ cut } isn't between its bottom (${ round3( levels.bottom ) }) and its top (${ round3( levels.top ) })${ p.levelBy === 'ground' ? ' (it stands on the ground, taken here as level 0)' : '' }` );
			const next = normaliseExtrude( { ...p, cutAt: cut, ...cut !== null && p.levelBy !== 'level' ? { levelBy: 'level', bottom: 0 } : {} } );
			if ( cut !== null && p.levelBy !== 'level' ) converted += FROZEN;
			item.params = saveExtrude( next );
			return cutSaid( next.label, i, demoOf( next, extrudeShape( next ), extrudeLevels( next, 0 ) ), extrudeShape( next ).volume, el, converted );

		}

		if ( item.kind !== EXISTING ) throw new kit.ToolError( `Item ${ i } is ${ item.name ?? 'something else' }, not existing work (add_existing, or a pour with status existing)` );
		const p = normaliseExisting( item.params );
		if ( p.status !== 'existing' ) throw new kit.ToolError( `Item ${ i } (${ p.label }) is all to be demolished already: cut_existing cuts existing work` );
		const levels = existingLevels( p, 0 );
		if ( cut !== null && ( cut <= levels.bottom + 1e-3 || cut >= levels.top - 1e-3 ) ) throw new kit.ToolError( `cut_at ${ cut } isn't between its bottom (${ round3( levels.bottom ) }) and its top (${ round3( levels.top ) })${ p.levelBy === 'ground' ? ' (it stands on the ground, taken here as level 0)' : '' }` );
		const next = { ...p };
		if ( cut === null ) delete next.cutAt;
		else next.cutAt = cut;
		// Cut at a level, it stands at a level: on the ground, the ground here is the site point's.
		if ( cut !== null && p.levelBy !== 'level' ) {

			Object.assign( next, { levelBy: 'level', bottom: 0 } );
			converted += FROZEN;

		}

		const full = normaliseExisting( next );
		item.params = saveExisting( full );
		return cutSaid( full.label, i, existingDemo( full, existingLevels( full, 0 ) ), existingShape( full ).volume, el, converted );

	}, { version: args.version ?? null } );

}

const FROZEN = ' (it stood on the ground: its bottom is set at the site point\'s level now, 0 m, the ground the server knows; if it\'s elsewhere, set its bottom in the editor\'s P panel)';

function cutSaid( label, i, demo, volume, el, converted ) {

	if ( ! demo ) return `${ label } (index ${ i }): its cut cleared: all of it existing, ${ volume.toFixed( 3 ) } m³${ converted }.`;
	const level = el === null ? `${ demo.cut.level.toFixed( 3 ) } m` : `EL ${ ( demo.cut.level + el ).toFixed( 3 ) }`;
	return `${ label } (index ${ i }) cut at ${ level }${ converted }: ${ demo.volume.toFixed( 3 ) } m³ above it to break out and haul (about ${ demo.tonnes.toFixed( 2 ) } t at ${ DEMO_DENSITY } t/m³), ${ demo.below.toFixed( 3 ) } m³ left in place (existing below the cut, demo above: drawn two-tone in 3D and in sections). Saw cut at the cut plane: ${ demo.cut.length.toFixed( 2 ) } m round, ${ demo.cut.area.toFixed( 3 ) } m² of section. Scan it (GPR) for bars, post-tensioning and services before cutting, shore whatever it holds up before it's cut, and check the cut face (the bars left projecting, their cover) with the engineer. A planning aid: verify its size and levels on site.`;

}

// --- sections ------------------------------------------------------------------------------------------

// What a section cuts of the concrete pours, existing structures and extruded pours: site-section.js's
// concrete sources.
export function concreteSources( kit, items ) {

	const nameOf = id => {

		const other = items.find( x => x.id === id );
		return other ? other.params?.label || other.name || 'it' : null;

	};
	return items.flatMap( item => {

		if ( item.kind === EXTRUDE && item.params ) {

			const p = normaliseExtrude( item.params );
			const rings = extrudeRings( item );
			const levels = extrudeLevels( p, 0 );
			const tiers = sectionTiers( solidShape( p ), levels.bottom ).map( ( t, k ) => ( { rings: [ rings[ k ] ], bottom: t.bottom, top: t.top, chamfer: t.chamfer } ) );
			return [ { name: p.label || item.name, tiers, bottom: levels.bottom, top: levels.top, status: p.status, cut: levels.cut, verify: p.verify, condition: p.condition, adjacent: p.adjacent.map( nameOf ).filter( Boolean ) } ];

		}

		if ( item.kind === EXISTING && item.params ) {

			const p = normaliseExisting( item.params );
			const levels = existingLevels( p, 0 );
			const r = ( Number( item.heading ) || 0 ) * DEG;
			const site = ( [ u, v ] ) => [ item.east + u * Math.cos( r ) + v * Math.sin( r ), item.north - u * Math.sin( r ) + v * Math.cos( r ) ];
			const tiers = sectionTiers( solidShape( p ), levels.bottom ).map( t => ( { rings: [ t.points.map( site ) ], bottom: t.bottom, top: t.top, chamfer: t.chamfer } ) );
			return [ { name: p.label || item.name, tiers, bottom: levels.bottom, top: levels.top, status: p.status, cut: levels.cut ?? null, verify: p.verify, condition: p.condition, adjacent: ( p.adjacent ?? [] ).map( nameOf ).filter( Boolean ) } ];

		}

		if ( kit.isPourItem( item ) ) {

			const rings = ringsOnSite( item );
			const levels = levelsOf( item, items );
			return [ { name: item.params?.label || item.name, rings, bottom: levels.bottom, top: levels.top, status: kit.pourOf( item ).status } ];

		}

		return [];

	} );

}

// view_section: a section line's drawing as a PNG.
async function viewSection( kit, context, args ) {

	const row = await kit.ownProject( context.env, context.account, args.project_id );
	const layout = row.layout;
	const i = kit.index( layout, args.index );
	const item = layout.items[ i ];
	if ( item.kind !== SECTION ) throw new kit.ToolError( `Item ${ i } is ${ item.name ?? 'something else' }, not a section line (add_section; get_project lists them under sections)` );
	const vertical = given( args.vertical ) ? Number( args.vertical ) : 1;
	if ( ! [ 1, 2, 5, 10 ].includes( vertical ) ) throw new kit.ToolError( 'vertical: 1, 2, 5 or 10' );
	const scale = given( args.scale ) ? kit.number( args.scale, 'scale (n of 1:n)', { min: 20, max: 2000 } ) : null;
	const params = normalizeSection( item.params );
	const line = lineOfSection( item );
	const el = elOf( layout );
	// The ground: a blank site's slope, else level at the site point (the server has no terrain).
	const blank = blankOf( layout );
	const fall = blank ? Math.tan( Math.atan( blank.slope / 100 ) ) : 0;
	const toward = blank ? blank.toward * DEG : 0;
	const groundAt = ( e, n ) => blank ? - fall * ( e * Math.sin( toward ) + n * Math.cos( toward ) ) : 0;
	const sources = { groundBefore: groundAt, concrete: concreteSources( kit, layout.items ), datum: el };
	const drawing = siteSection( sectionLine( line.a, line.b, line.looks ), sources, { below: params.below, levelStep: 0.5 } );
	const name = sectionName( params );
	const view = await sectionView( drawing, { scale, vertical, title: `${ name } (looking ${ looksText( line ) })` } );
	const cuts = [ ...new Map( drawing.parts.map( part => [ `${ part.name }|${ part.kind }`, part ] ) ).values() ];
	const level = y => el === null ? `${ y.toFixed( 3 ) } m` : `EL ${ ( y + el ).toFixed( 3 ) }`;
	const said = sources.concrete.filter( c => cuts.some( part => part.name === c.name ) ).map( c => `${ c.name } (${ c.status === 'existing' && c.cut !== null && c.cut !== undefined ? `existing, demo above the cut at ${ level( c.cut ) }` : c.status ?? 'new' }): ${ level( c.bottom ) } to ${ level( c.top ) }${ c.verify ? ', VERIFY ON SITE' : '' }` );
	const words = [
		`${ name }, from (${ round( line.a[ 0 ] ) }, ${ round( line.a[ 1 ] ) }) to (${ round( line.b[ 0 ] ) }, ${ round( line.b[ 1 ] ) }), ${ round( line.length ) } m, looking ${ looksText( line ) }: drawn at 1:${ view.scale }${ view.refitted ? ` (refitted: the scale asked for made too big a picture)` : '' }${ vertical !== 1 ? `, its heights ${ vertical } times` : '' }, ${ view.width } × ${ view.height } px.`,
		said.length ? `It cuts: ${ said.join( '; ' ) }.` : 'It cuts no concrete or existing structures.',
		`New concrete stippled, existing hatched grey, demo hatched red; levels ${ el === null ? 'm above the site point' : 'in EL' }. The ground is ${ blank ? 'the blank site\'s slope' : 'drawn level at the site point (the server doesn\'t know the terrain)' }; the editor's section card (its P panel's Open section) also cuts the terrain, pits, trenches and manholes.`,
	].join( '\n' );
	return { content: [ { type: 'text', text: words }, { type: 'image', data: base64( view.bytes ), mimeType: view.mimeType } ] };

}

// --- underlays -----------------------------------------------------------------------------------------

// import_underlay.
async function importUnderlay( kit, context, args ) {

	if ( [ args.dxf, args.pdf, args.url ].filter( given ).length !== 1 ) throw new kit.ToolError( 'dxf (the file\'s text), pdf (a PDF, base64) or url (https, a .dxf or .pdf), one of them' );
	let source = args.dxf;
	let name = given( args.name ) ? String( args.name ).trim().slice( 0, 100 ) : null;
	if ( given( args.pdf ) ) {

		const text = String( args.pdf ).replace( /^data:[^,]*,/, '' ).replace( /\s+/g, '' );
		if ( text.length > Math.ceil( DXF_BYTES / 3 ) * 4 ) throw new kit.ToolError( `pdf: more than ${ DXF_BYTES / 1e6 | 0 } MB` );
		try {

			source = Uint8Array.from( atob( text ), c => c.charCodeAt( 0 ) );

		} catch {

			throw new kit.ToolError( 'pdf: the PDF\'s bytes as base64' );

		}

	}

	if ( given( args.url ) ) {

		let url;
		try {

			url = new URL( String( args.url ) );

		} catch {

			throw new kit.ToolError( 'url: an https URL of a .dxf or .pdf' );

		}

		if ( url.protocol !== 'https:' ) throw new kit.ToolError( 'url: https only' );
		// The project's theirs before anything's fetched for it.
		await kit.ownProject( context.env, context.account, args.project_id );
		source = await fetchDxf( kit, url );
		if ( name === null ) {

			try {

				name = decodeURIComponent( url.pathname.split( '/' ).pop() ) || null;

			} catch {

				throw new kit.ToolError( 'url: its file name isn\'t valid percent-encoding: give name, or fix the URL' );

			}

		}

	}

	if ( typeof source === 'string' && source.length > DXF_BYTES ) throw new kit.ToolError( `dxf: more than ${ DXF_BYTES / 1e6 | 0 } MB` );
	const isPdf = source instanceof Uint8Array && /%PDF-/.test( String.fromCharCode( ...source.subarray( 0, 1024 ) ) );
	if ( given( args.pdf ) && ! isPdf ) throw new kit.ToolError( `${ name ?? 'pdf' }: it isn't a PDF` );
	name ??= isPdf ? 'drawing.pdf' : 'drawing.dxf';
	if ( given( args.units ) && ! UNITS[ args.units ] ) throw new kit.ToolError( `units: ${ Object.keys( UNITS ).join( ', ' ) }` );
	let drawing, pdf = null;
	if ( isPdf ) ( { drawing, pdf } = await pdfDrawing( kit, source, name, args ) );
	else {

		try {

			drawing = parseDxf( source );

		} catch ( err ) {

			if ( err instanceof DxfError ) throw new kit.ToolError( `${ name }: ${ err.message }` );
			throw new kit.ToolError( `${ name } couldn't be read as a DXF` );

		}

	}

	if ( given( args.layers ) ) {

		const used = new Set( [ ...drawing.lines, ...drawing.texts ].map( item => item.layer ) );
		const allLayers = drawing.layers.map( l => l.name ).filter( n => used.has( n ) );

		// Only these layers (as the editor's card unticks the rest).
		const keep = new Set( Array.isArray( args.layers ) ? args.layers.map( String ) : [] );
		const unknown = [ ...keep ].filter( n => ! drawing.layers.some( l => l.name === n ) );
		if ( ! keep.size || unknown.length ) throw new kit.ToolError( `layers: ${ unknown.length ? `no layer ${ unknown.join( ', ' ) } in ${ name }; ` : '' }some of its layers by name: ${ allLayers.join( ', ' ) }` );
		const on = item => keep.has( item.layer );
		drawing = { ...drawing, lines: drawing.lines.filter( on ), circles: ( drawing.circles ?? [] ).filter( on ), texts: drawing.texts.filter( on ), points: drawing.points.filter( on ) };

	}

	if ( ! drawing.lines.length && ! drawing.texts.length && ! drawing.points.length && ! drawing.circles?.length ) throw new kit.ToolError( `${ name } has nothing in it that can be drawn (lines, arcs, polylines, text): explode or flatten it, or export the model space` );
	const rotation = pdf?.ref ? Math.round( pdf.ref.heading * 100 ) / 100 : ( ( kit.number( args.rotation, 'rotation (degrees)', { min: - 3600, max: 3600, fallback: 0 } ) % 360 ) + 360 ) % 360;
	return await kit.change( context, args.project_id, layout => {

		const room = underlayRoom( JSON.stringify( layout ).length );
		const { params, report } = makeUnderlay( drawing, { name, units: args.units ?? null, maxBytes: room } );
		if ( ! report.fits ) throw new kit.ToolError( `${ name }: ${ report.warnings.find( w => /^Too big/.test( w ) ) ?? 'too big for the project' }. Here, give layers: [ names ] to import only those you need (its layers: ${ report.layers.map( l => `${ l.name } ${ l.lines + l.hatch } lines` ).join( ', ' ) })` );
		let placed;
		const placement = pdf?.ref ? { base: pdf.ref.base, at: pdf.ref.at } : args.placement ?? 'centre';
		// A PDF's base is in points on the sheet; its drawing is in millimetres on the site.
		const k0 = pdf ? pdf.mm : 1;
		if ( placement === 'site' ) placed = placeUnderlay( params, 'origin' );
		else if ( placement === 'centre' ) placed = placeUnderlay( params, 'centre', { centre: { east: 0, north: 0 } } );
		else if ( placement && typeof placement === 'object' && Array.isArray( placement.base ) && Array.isArray( placement.at ) ) {

			placed = placeUnderlay( params, 'point', { point: placement.base.map( v => Number( v ) * k0 ) } );
			placed.east = round3( kit.number( placement.at[ 0 ], 'placement.at[0] (east)', { min: - 20000, max: 20000 } ) );
			placed.north = round3( kit.number( placement.at[ 1 ], 'placement.at[1] (north)', { min: - 20000, max: 20000 } ) );

		} else throw new kit.ToolError( 'placement: site, centre, or { base: [ x, y ], at: [ east, north ] }' );
		const level = levelOf( kit, args, 'level', elOf( layout ) );
		const config = { kind: UNDERLAY, name: name.replace( /\.(dxf|pdf)$/i, '' ), east: placed.east, north: placed.north, up: level, heading: rotation, scale: 1, params: saveUnderlay( placed.params ) };
		layout.items.push( config );
		const box = extentsOf( config );
		const k = Number( UNITS[ params.units ]?.metres ?? 1 );
		const layers = report.layers.map( l => `${ l.name } (${ [ l.lines && `${ l.lines } lines`, l.circles && `${ l.circles } circles`, l.texts && `${ l.texts } texts`, l.points && `${ l.points } points` ].filter( Boolean ).join( ', ' ) || 'empty' }${ l.off ? ', off' : '' })` );
		const notes = report.warnings.length ? ` ${ report.warnings.join( '. ' ) }.` : '';
		const what = pdf
			? `${ name } page ${ pdf.page } of ${ pdf.count } (index ${ layout.items.length - 1 }) as a CAD underlay at 1:${ round( pdf.ratio ) }${ pdf.ref ? ' (by your two points)' : '' } (a point on the sheet is ${ round3( pdf.mm ) } mm on the site; the sheet is ${ Math.round( pdf.width ) } × ${ Math.round( pdf.height ) } points)`
			: `${ name } (index ${ layout.items.length - 1 }) as a CAD underlay: units ${ params.units } (${ report.guessedUnits ? 'guessed: give units if that\'s wrong' : 'as the DXF says' }; a unit is ${ k } m)`;
		const where = pdf?.ref ? `its point (${ pdf.ref.base.map( round ).join( ', ' ) }) on the sheet at (${ placed.east }, ${ placed.north })` : placement === 'site' ? `by its own coordinates (${ pdf ? 'its sheet\'s bottom left corner on the site point' : 'metres east and north of the site point, in its units' })` : placement === 'centre' ? 'with its middle on the site point' : `its point (${ placement.base.join( ', ' ) }) at (${ placed.east }, ${ placed.north })`;
		return `Imported ${ what }, ${ Math.round( report.bytes / 1000 ) } kB of the project's ${ Math.round( room / 1000 ) } kB of room, placed ${ where }${ rotation ? `, turned ${ rotation }°` : '' }${ level === null ? ', draped on the ground' : `, flat at ${ level } m` }. On the site it spans ${ round( box.east0 ) } to ${ round( box.east1 ) } m east, ${ round( box.north0 ) } to ${ round( box.north1 ) } m north. ${ layers.length } layers: ${ layers.join( '; ' ) }.${ notes } list_layers gives each layer's extents; add_concrete, add_existing and add_trench take outline_from / path_from { layer, near }.`;

	} );

}

// A PDF's page (args.page) read and scaled (args.scale: a ratio, or two reference points) into
// millimetres on the site: { drawing, pdf: { page, count, width, height, ratio, mm (a point is), ref } }.
async function pdfDrawing( kit, bytes, name, args ) {

	if ( given( args.units ) ) throw new kit.ToolError( 'units: for a DXF; a PDF\'s size on the site comes from its scale' );
	const scale = args.scale;
	const ref = scale && typeof scale === 'object' && ! Array.isArray( scale ) && given( scale.ref );
	if ( ! given( scale ) || ( ! ref && pdfScale( scale ) === null ) ) throw new kit.ToolError( 'scale: \'1:50\' (the drawing\'s scale), an imperial one (\'1/4" = 1\'-0"\'), or { ref: [ { page: [ x, y ], site: [ east, north ] }, a second one ] }: two points of the sheet (PDF points from its bottom left) where they are on the site' );
	if ( ref && ( given( args.placement ) || given( args.rotation ) ) ) throw new kit.ToolError( 'placement and rotation: not with scale.ref, whose two points place and turn it' );
	const page = kit.number( args.page, 'page', { min: 1, max: 100000, fallback: 1 } );
	let drawing, refs = null;
	try {

		if ( ref ) refs = pdfReferences( scale.ref );
		drawing = await parsePdf( bytes, { page: Math.round( page ) } );

	} catch ( err ) {

		if ( err instanceof PdfError ) throw new kit.ToolError( refs || ! ref ? `${ name }: ${ err.message }` : `scale.${ err.message }` );
		throw new kit.ToolError( `${ name } couldn't be read as a PDF` );

	}

	if ( refs && ( Math.abs( refs.at[ 0 ] ) > 20000 || Math.abs( refs.at[ 1 ] ) > 20000 ) ) throw new kit.ToolError( 'scale.ref: its site points must be within 20 km of the site point' );
	const mm = refs ? refs.mmPerPoint : POINT_MM * pdfScale( scale );
	return { drawing: pdfInMillimetres( drawing, mm ), pdf: { ...drawing.page, page: drawing.page.number, ratio: mm / POINT_MM, mm, ref: refs } };

}

// A DXF by https URL: redirects followed by hand (at most DXF_HOPS, each https), its body read as it
// comes and refused past DXF_BYTES, all within DXF_WAIT. Its bytes.
export async function fetchDxf( kit, url ) {

	const signal = AbortSignal.timeout( DXF_WAIT );
	let res = null;
	for ( let hop = 0; ; hop ++ ) {

		res = await fetch( url, { signal, redirect: 'manual' } ).catch( () => null );
		if ( ! res ) throw new kit.ToolError( 'url: couldn\'t fetch it' );
		if ( res.status < 300 || res.status >= 400 ) break;
		const to = res.headers.get( 'location' );
		await res.body?.cancel().catch( () => {} );
		if ( ! to || hop >= DXF_HOPS ) throw new kit.ToolError( `url: ${ to ? `more than ${ DXF_HOPS } redirects` : `a redirect (HTTP ${ res.status }) with nowhere to go` }` );
		try {

			url = new URL( to, url );

		} catch {

			throw new kit.ToolError( 'url: it redirects to something that isn\'t a URL' );

		}

		if ( url.protocol !== 'https:' ) throw new kit.ToolError( 'url: it redirects off https; https only' );

	}

	if ( ! res.ok ) throw new kit.ToolError( `url: couldn't fetch it (HTTP ${ res.status })` );
	const length = Number( res.headers.get( 'content-length' ) );
	const tooBig = () => new kit.ToolError( `url: more than ${ DXF_BYTES / 1e6 | 0 } MB, more than a DXF can be here` );
	if ( length > DXF_BYTES ) {

		await res.body?.cancel().catch( () => {} );
		throw tooBig();

	}

	const chunks = [];
	let total = 0;
	const reader = res.body.getReader();
	try {

		for ( ;; ) {

			const { done, value } = await reader.read();
			if ( done ) break;
			total += value.length;
			if ( total > DXF_BYTES ) {

				await reader.cancel().catch( () => {} );
				throw tooBig();

			}

			chunks.push( value );

		}

	} catch ( err ) {

		if ( err instanceof kit.ToolError ) throw err;
		throw new kit.ToolError( 'url: the download was cut off (or took too long)' );

	}

	const bytes = new Uint8Array( total );
	let at = 0;
	for ( const chunk of chunks ) {

		bytes.set( chunk, at );
		at += chunk.length;

	}

	return bytes;

}

// An underlay's lines on the site, by layer: Map( layer name -> { colour, off, lines: [ { points, closed } ], circles, texts } ).
function underlayOnSite( item ) {

	const params = normalizeUnderlay( item.params );
	const r = ( Number( item.heading ) || 0 ) * DEG;
	const [ cos, sin ] = [ Math.cos( r ), Math.sin( r ) ];
	const site = ( [ u, v ] ) => [ ( Number( item.east ) || 0 ) + u * cos + v * sin, ( Number( item.north ) || 0 ) - u * sin + v * cos ];
	const out = new Map();
	for ( const layer of params.layers ) {

		const g = decodeLayer( params, layer );
		out.set( layer.name, {
			colour: layer.colour,
			off: !! layer.off,
			lines: g.lines.map( l => ( { points: l.points.map( site ), closed: l.closed } ) ),
			circles: g.circles.map( c => ( { centre: site( c.centre ), radius: c.radius } ) ),
			texts: g.texts.length,
			points: g.points.length,
		} );

	}

	return out;

}

function extentsOf( item ) {

	let [ east0, east1, north0, north1 ] = [ Infinity, - Infinity, Infinity, - Infinity ];
	for ( const g of underlayOnSite( item ).values() ) for ( const l of g.lines ) for ( const [ e, n ] of l.points ) {

		[ east0, east1, north0, north1 ] = [ Math.min( east0, e ), Math.max( east1, e ), Math.min( north0, n ), Math.max( north1, n ) ];

	}

	return Number.isFinite( east0 ) ? { east0, east1, north0, north1 } : { east0: item.east, east1: item.east, north0: item.north, north1: item.north };

}

// list_layers.
async function listLayers( kit, context, args ) {

	const row = await kit.ownProject( context.env, context.account, args.project_id );
	const underlays = row.layout.items.map( ( item, index ) => ( { item, index } ) ).filter( ( { item } ) => item.kind === UNDERLAY );
	if ( ! underlays.length ) return kit.text( 'No CAD underlays in this project: import_underlay (or the editor\'s CAD import) first.' );
	return kit.text( underlays.map( ( { item, index } ) => {

		const layers = [];
		for ( const [ name, g ] of underlayOnSite( item ) ) {

			const all = [ ...g.lines.flatMap( l => l.points ), ...g.circles.map( c => c.centre ) ];
			const closed = g.lines.filter( l => l.closed || isClosed( l.points ) ).length;
			const out = { name, colour: g.colour, polylines: g.lines.filter( l => l.points.length > 2 ).length, closed, lines: g.lines.filter( l => l.points.length === 2 ).length };
			if ( g.circles.length ) out.circles = g.circles.length;
			if ( g.texts ) out.texts = g.texts;
			if ( g.points ) out.points = g.points;
			if ( g.off ) out.shown = false;
			if ( all.length ) out.extents = { east: [ round( Math.min( ...all.map( p => p[ 0 ] ) ) ), round( Math.max( ...all.map( p => p[ 0 ] ) ) ) ], north: [ round( Math.min( ...all.map( p => p[ 1 ] ) ) ), round( Math.max( ...all.map( p => p[ 1 ] ) ) ) ] };
			layers.push( out );

		}

		return { index, name: item.name, file: normalizeUnderlay( item.params ).file, layers };

	} ) );

}

const isClosed = points => points.length > 3 && Math.hypot( points[ 0 ][ 0 ] - points.at( - 1 )[ 0 ], points[ 0 ][ 1 ] - points.at( - 1 )[ 1 ] ) <= JOIN;

// Lines that meet end to end joined into chains: [ { points, closed } ] (closed where a chain comes
// back to where it started).
export function joinLines( lines, tol = JOIN ) {

	const key = ( [ e, n ] ) => `${ Math.round( e / tol ) },${ Math.round( n / tol ) }`;
	const open = lines.filter( l => ! l.closed && ! isClosed( l.points ) );
	const ends = new Map();
	open.forEach( ( l, i ) => {

		for ( const end of [ 0, 1 ] ) {

			const k = key( end ? l.points.at( - 1 ) : l.points[ 0 ] );
			if ( ! ends.has( k ) ) ends.set( k, [] );
			ends.get( k ).push( [ i, end ] );

		}

	} );
	const used = new Set();
	const out = [];
	for ( let i = 0; i < open.length; i ++ ) {

		if ( used.has( i ) ) continue;
		used.add( i );
		let chain = [ ...open[ i ].points ];
		// Grow it at its end, then at its start, while just one other line meets there.
		for ( const forward of [ true, false ] ) {

			for ( ;; ) {

				const tip = forward ? chain.at( - 1 ) : chain[ 0 ];
				const next = ( ends.get( key( tip ) ) ?? [] ).filter( ( [ j ] ) => ! used.has( j ) );
				if ( next.length !== 1 ) break;
				const [ j, end ] = next[ 0 ];
				used.add( j );
				let pts = open[ j ].points;
				if ( forward ) chain = [ ...chain, ...( end ? [ ...pts ].reverse() : pts ).slice( 1 ) ];
				else chain = [ ...( end ? pts : [ ...pts ].reverse() ).slice( 0, - 1 ), ...chain ];

			}

		}

		out.push( { points: chain, closed: chain.length > 3 && key( chain[ 0 ] ) === key( chain.at( - 1 ) ) } );

	}

	return out;

}

// The point's distance from a polyline.
function distanceTo( points, [ x, y ], closed ) {

	let best = Infinity;
	const n = points.length;
	for ( let i = 0; i < ( closed ? n : n - 1 ); i ++ ) {

		const [ p, q ] = [ points[ i ], points[ ( i + 1 ) % n ] ];
		const [ ex, ey ] = [ q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ];
		const l2 = ex * ex + ey * ey;
		const t = l2 > 0 ? Math.max( 0, Math.min( 1, ( ( x - p[ 0 ] ) * ex + ( y - p[ 1 ] ) * ey ) / l2 ) ) : 0;
		best = Math.min( best, Math.hypot( x - p[ 0 ] - ex * t, y - p[ 1 ] - ey * t ) );

	}

	return best;

}

function inside( ring, [ x, y ] ) {

	let odd = false;
	for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

		const [ xi, yi ] = ring[ i ], [ xj, yj ] = ring[ j ];
		if ( ( yi > y ) !== ( yj > y ) && x < ( xj - xi ) * ( y - yi ) / ( yj - yi ) + xi ) odd = ! odd;

	}

	return odd;

}

// The shape on an underlay's layer nearest a point: 'outline' (a closed polyline, or a loop of lines
// end to end; one round the point first, the smallest such) or 'path' (any polyline). [ [ e, n ] ]
// on the site, at most MAX_POINTS (simplified to fit), without a closing repeat; and what it was.
export function shapeFromLayer( kit, layout, spec, mode ) {

	if ( ! spec || typeof spec !== 'object' || typeof spec.layer !== 'string' ) throw new kit.ToolError( `${ mode }_from: { layer, near: [ east, north ] }` );
	const near = Array.isArray( spec.near ) ? spec.near : spec.near && typeof spec.near === 'object' ? [ spec.near.east, spec.near.north ] : null;
	if ( ! near || near.length < 2 ) throw new kit.ToolError( `${ mode === 'outline' ? 'outline' : 'path' }_from.near: [ east, north ]` );
	const at = [ kit.number( near[ 0 ], 'near[0] (east)', { min: - 20000, max: 20000 } ), kit.number( near[ 1 ], 'near[1] (north)', { min: - 20000, max: 20000 } ) ];
	const underlays = layout.items.map( ( item, index ) => ( { item, index } ) ).filter( ( { item, index } ) => item.kind === UNDERLAY && ( ! given( spec.underlay ) || index === Number( spec.underlay ) ) );
	if ( ! underlays.length ) throw new kit.ToolError( given( spec.underlay ) ? `${ mode }_from.underlay: item ${ spec.underlay } isn't a CAD underlay` : `${ mode }_from: the project has no CAD underlay (import_underlay first)` );
	const wanted = spec.layer.trim().toLowerCase();
	const lines = [];
	const names = new Set();
	for ( const { item } of underlays ) {

		for ( const [ name, g ] of underlayOnSite( item ) ) {

			names.add( name );
			if ( name.toLowerCase() !== wanted ) continue;
			lines.push( ...g.lines, ...g.circles.map( c => ( { points: Array.from( { length: 24 }, ( _, k ) => [ c.centre[ 0 ] + c.radius * Math.cos( k * Math.PI / 12 ), c.centre[ 1 ] + c.radius * Math.sin( k * Math.PI / 12 ) ] ), closed: true } ) ) );

		}

	}

	if ( ! lines.length ) throw new kit.ToolError( `${ mode }_from.layer: no layer ${ spec.layer } with lines on it${ names.size ? ` (its layers: ${ [ ...names ].slice( 0, 40 ).join( ', ' ) })` : '' }` );
	let pick = null;
	if ( mode === 'outline' ) {

		const loops = [ ...lines.filter( l => l.closed || isClosed( l.points ) ), ...joinLines( lines ).filter( l => l.closed ) ].map( l => {

			const ring = isClosed( l.points ) ? l.points.slice( 0, - 1 ) : l.points;
			return { ring, around: inside( ring, at ), distance: distanceTo( ring, at, true ), area: Math.abs( solidShape( { points: ring, height: 1 } ).area ) };

		} ).filter( l => l.ring.length >= MIN_POINTS );
		if ( ! loops.length ) throw new kit.ToolError( `${ mode }_from: layer ${ spec.layer } has no closed polylines or loops of lines` );
		loops.sort( ( a, b ) => ( b.around - a.around ) || ( a.around ? a.area - b.area : a.distance - b.distance ) );
		pick = { points: loops[ 0 ].ring, closed: true, distance: loops[ 0 ].around ? 0 : loops[ 0 ].distance };

	} else {

		const all = [ ...lines, ...joinLines( lines ).filter( l => l.points.length > 2 ) ];
		all.sort( ( a, b ) => distanceTo( a.points, at, a.closed ) - distanceTo( b.points, at, b.closed ) );
		pick = { points: all[ 0 ].points, closed: all[ 0 ].closed, distance: distanceTo( all[ 0 ].points, at, all[ 0 ].closed ) };

	}

	let points = pick.points.map( ( [ e, n ] ) => [ round( e ), round( n ) ] );
	points = points.filter( ( p, i ) => ! i || p[ 0 ] !== points[ i - 1 ][ 0 ] || p[ 1 ] !== points[ i - 1 ][ 1 ] );
	if ( pick.closed && points.length > 3 && points[ 0 ][ 0 ] === points.at( - 1 )[ 0 ] && points[ 0 ][ 1 ] === points.at( - 1 )[ 1 ] ) points.pop();
	let tolerance = 0.002;
	while ( points.length > MAX_POINTS && tolerance < 10 ) {

		tolerance *= 2;
		points = simplifyLine( pick.points, tolerance, pick.closed ).map( ( [ e, n ] ) => [ round( e ), round( n ) ] );
		if ( pick.closed && points.length > 3 && points[ 0 ][ 0 ] === points.at( - 1 )[ 0 ] && points[ 0 ][ 1 ] === points.at( - 1 )[ 1 ] ) points.pop();

	}

	return { points, closed: pick.closed, distance: pick.distance, simplified: tolerance > 0.002 ? tolerance : 0 };

}

// A tool's outline_from / path_from (and its steps') turned into points before it runs. mode:
// 'outline' or 'path' (add_concrete's by its element unless given). add_concrete_batch's elements too.
export async function fromLayers( kit, context, args, mode = args.element === 'slab' || args.element === 'extrude' || args.element === 'pad-footing' ? 'outline' : 'path' ) {

	const uses = given( args.outline_from ) || given( args.path_from ) || ( Array.isArray( args.steps ) && args.steps.some( s => given( s?.outline_from ) ) );
	if ( ! uses ) return args;
	if ( given( args.points ) && ( given( args.outline_from ) || given( args.path_from ) ) ) throw new kit.ToolError( 'Either points or outline_from / path_from, not both' );
	const row = await kit.ownProject( context.env, context.account, args.project_id );
	const out = { ...args };
	const asPoints = list => list.map( ( [ east, north ] ) => ( { east, north } ) );
	if ( given( args.outline_from ) || given( args.path_from ) ) {

		const spec = args.outline_from ?? args.path_from;
		const shape = shapeFromLayer( kit, row.layout, spec, given( args.outline_from ) ? 'outline' : 'path' );
		delete out.outline_from;
		delete out.path_from;
		if ( args.element === 'pad-footing' ) Object.assign( out, padOf( kit, shape.points ) );
		else out.points = asPoints( shape.points );
		if ( mode === 'path' && shape.closed && ( args.element === 'strip-footing' || args.element === 'wall' ) ) out.loop = true;

	}

	if ( Array.isArray( args.steps ) ) out.steps = args.steps.map( step => {

		if ( ! given( step?.outline_from ) ) return step;
		const { outline_from: spec, ...rest } = step;
		return { ...rest, points: asPoints( shapeFromLayer( kit, row.layout, spec, 'outline' ).points ) };

	} );
	return out;

}

// A pad footing from a rectangle's four corners: { east, north, width, length, heading }.
function padOf( kit, ring ) {

	if ( ring.length !== 4 ) throw new kit.ToolError( `outline_from: that outline has ${ ring.length } corners: a pad footing is a rectangle (use element extrude for any other shape)` );
	const edge = ( a, b ) => [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ];
	const [ e1, e2 ] = [ edge( ring[ 0 ], ring[ 1 ] ), edge( ring[ 1 ], ring[ 2 ] ) ];
	const [ l1, l2 ] = [ Math.hypot( ...e1 ), Math.hypot( ...e2 ) ];
	if ( Math.abs( e1[ 0 ] * e2[ 0 ] + e1[ 1 ] * e2[ 1 ] ) / ( l1 * l2 ) > Math.sin( 2 * DEG ) ) throw new kit.ToolError( 'outline_from: that outline isn\'t a rectangle (use element extrude for any other shape)' );
	const centre = [ 0, 1 ].map( k => ring.reduce( ( s, p ) => s + p[ k ], 0 ) / 4 );
	const heading = ( ( Math.atan2( e2[ 0 ], e2[ 1 ] ) / DEG ) % 180 + 180 ) % 180;
	return { east: round( centre[ 0 ] ), north: round( centre[ 1 ] ), width: round3( l1 ), length: round3( l2 ), heading: round( heading ) };

}
