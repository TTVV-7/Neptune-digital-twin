// Drawing layers, as AutoCAD has them, as plain data: the layers of your own a project has (each
// with a name, a colour, whether it's shown and whether it's locked), which of them new things go
// on (the current layer), which of the Show panel's rows by kind are locked, and the drawing's
// settings (how dimensions are written). No three.js and no page, so Node tests and the MCP server
// (worker/drive/mcp.js) can import it; layers.js is the Show panel that edits it.
//
// The state, as kept and as saved in the layout extra `cadLayers` (layout.js):
//   layers: [ { id, name, colour, shown, locked } ]  your own layers, in the order listed;
//           colour '#rrggbb'; saved without shown: true and locked: false (their defaults)
//   current: a layer's id or null: where new markups, dimensions, sections and items go
//   kindLocks: [ 'kind:excavation', 'category:Containers', ... ]  the Show panel's rows by kind or
//           library category (layers.js's ids) that are locked
//   precision: 0.1 | 0.01 | 0.001  what dimension and Measure lengths are written to (m); saved
//           only when not 0.1
// A layout with none of these saves no extra, so a layout from before saves byte for byte.
//
// A drawing imported as a CAD underlay (cad-underlays.js) brings a layer for each of its own (DXF)
// layers, listed under it in the Show panel: those have `group`, the underlay's item id (saved).
// Their names are unique within their group (two drawings can each have WALLS), they can't be the
// current layer, and MAX_LAYERS is for your own: a drawing can bring up to MAX_GROUPED more.
//
// An item's layer is its config's `layer: id` (models.js), saved only when it has one; an id that
// isn't in the list is no layer. Whether an item on a layer is shown or locked is the layer's
// say together with its kind row's: off or locked if either is.

// Layers' colours, offered in turn as layers are added (any '#rrggbb' can be chosen after).
export const LAYER_COLOURS = [ '#34d06b', '#3d9bff', '#ffb020', '#ff453a', '#c77dff', '#2ed1d1', '#f4f7fa' ];
// What lengths can be written to (m): a tenth of a metre (as dimensions always were), a centimetre
// or a millimetre.
export const PRECISIONS = [ 0.1, 0.01, 0.001 ];
export const DEFAULT_PRECISION = 0.1;
// A markup's colour that means "the colour of its layer" (markup-design.js COLOURS has the rest).
export const BY_LAYER = 'layer';
// What a 'layer'-coloured thing is drawn in while it isn't on a layer: white, as dimensions are.
export const NO_LAYER_COLOUR = '#f4f7fa';
export const MAX_NAME = 60;
export const MAX_LAYERS = 100;
export const MAX_GROUPED = 2000;

const HEX = /^#[0-9a-f]{6}$/i;

// A state with nothing in it: no layers, nothing current or locked, lengths to 0.1 m.
export function emptyLayers() {

	return { layers: [], current: null, kindLocks: [], precision: DEFAULT_PRECISION };

}

// A state from what was saved (or anything else): every field there and sensible, layers with
// unique ids and names, a current layer that exists.
export function normaliseLayers( data ) {

	const state = emptyLayers();
	if ( ! data || typeof data !== 'object' ) return state;
	const ids = new Set();
	let own = 0, grouped = 0;
	for ( const layer of Array.isArray( data.layers ) ? data.layers : [] ) {

		if ( ! layer || typeof layer.id !== 'string' || ! layer.id || ids.has( layer.id ) ) continue;
		const group = typeof layer.group === 'string' && layer.group ? layer.group : null;
		if ( group ? grouped >= MAX_GROUPED : own >= MAX_LAYERS ) continue;
		if ( group ) grouped ++;
		else own ++;
		ids.add( layer.id );
		state.layers.push( {
			id: layer.id,
			name: cleanName( layer.name ) || `Layer ${ state.layers.length + 1 }`,
			colour: HEX.test( layer.colour ) ? layer.colour.toLowerCase() : LAYER_COLOURS[ state.layers.length % LAYER_COLOURS.length ],
			shown: layer.shown !== false,
			locked: layer.locked === true,
			...group ? { group } : {},
		} );

	}

	state.current = ids.has( data.current ) && ! layerById( state, data.current ).group ? data.current : null;
	state.kindLocks = [ ...new Set( ( Array.isArray( data.kindLocks ) ? data.kindLocks : [] ).filter( id => typeof id === 'string' && id ) ) ];
	state.precision = PRECISIONS.includes( data.precision ) ? data.precision : DEFAULT_PRECISION;
	return state;

}

// The state as saved: defaults left out, and null when there's nothing to save (no extra at all).
export function saveLayers( state ) {

	const out = {};
	if ( state.layers.length ) out.layers = state.layers.map( ( { id, name, colour, shown, locked, group } ) => ( { id, name, colour, ...shown ? {} : { shown: false }, ...locked ? { locked: true } : {}, ...group ? { group } : {} } ) );
	if ( state.current ) out.current = state.current;
	if ( state.kindLocks.length ) out.kindLocks = [ ...state.kindLocks ];
	if ( state.precision !== DEFAULT_PRECISION ) out.precision = state.precision;
	return Object.keys( out ).length ? out : null;

}

// The layer of that id, or null (no layer, or one that's gone).
export function layerById( state, id ) {

	return typeof id === 'string' ? state.layers.find( layer => layer.id === id ) ?? null : null;

}

// A new layer, after the others: "Layer n" (the first n not taken) in the next colour, unless a
// name or colour is given. Returns { state, layer }; the state given isn't changed.
export function addLayer( state, { name, colour } = {} ) {

	const id = freeId( state );
	const own = state.layers.filter( layer => ! layer.group );
	const names = new Set( own.map( layer => layer.name ) );
	let number = own.length + 1;
	while ( names.has( `Layer ${ number }` ) ) number ++;
	const layer = {
		id,
		name: uniqueName( state, cleanName( name ) || `Layer ${ number }` ),
		colour: HEX.test( colour ) ? colour.toLowerCase() : LAYER_COLOURS[ own.length % LAYER_COLOURS.length ],
		shown: true,
		locked: false,
	};
	return { state: { ...state, layers: [ ...state.layers, layer ] }, layer };

}

// The first id 'l<n>' not taken.
function freeId( state, taken = new Set( state.layers.map( layer => layer.id ) ) ) {

	let n = 1;
	while ( taken.has( `l${ n }` ) ) n ++;
	return `l${ n }`;

}

// A drawing's layers (cad-underlays.js), in a group of their own (its item id), after the others:
// [ { name, colour, shown, locked } ]. Returns { state, ids } (their ids, in the same order).
export function addGroupLayers( state, group, list ) {

	const taken = new Set( state.layers.map( layer => layer.id ) );
	const layers = [ ...state.layers ];
	const ids = [];
	for ( const [ i, spec ] of list.entries() ) {

		const id = freeId( state, taken );
		taken.add( id );
		const next = { layers };
		const layer = {
			id,
			name: uniqueName( next, cleanName( spec.name ) || `Layer ${ i + 1 }`, null, group ),
			colour: HEX.test( spec.colour ) ? spec.colour.toLowerCase() : LAYER_COLOURS[ i % LAYER_COLOURS.length ],
			shown: spec.shown !== false,
			locked: spec.locked === true,
			group,
		};
		layers.push( layer );
		ids.push( id );

	}

	return { state: { ...state, layers }, ids };

}

// A group's layers, in order.
export function groupLayers( state, group ) {

	return state.layers.filter( layer => layer.group === group );

}

// A group's layers taken away (its underlay deleted).
export function removeGroup( state, group ) {

	return { ...state, layers: state.layers.filter( layer => layer.group !== group ), current: layerById( state, state.current )?.group === group ? null : state.current };

}

// A layer changed ({ name, colour, shown, locked }); a name taken by another layer gets a number.
export function updateLayer( state, id, changes ) {

	return { ...state, layers: state.layers.map( layer => {

		if ( layer.id !== id ) return layer;
		const next = { ...layer };
		if ( 'name' in changes ) next.name = uniqueName( state, cleanName( changes.name ) || layer.name, id, layer.group ?? null );
		if ( HEX.test( changes.colour ) ) next.colour = changes.colour.toLowerCase();
		if ( 'shown' in changes ) next.shown = changes.shown !== false;
		if ( 'locked' in changes ) next.locked = changes.locked === true;
		return next;

	} ) };

}

// A layer taken away: what was on it goes back to no layer. `items`: [ { id, layer } ] (an item's id
// in the layout and its layer). Returns { state, freed: [ item ids ] }; the current layer, if it was
// this one, is none.
export function removeLayer( state, id, items = [] ) {

	const freed = items.filter( item => item.layer === id ).map( item => item.id );
	return {
		state: { ...state, layers: state.layers.filter( layer => layer.id !== id ), current: state.current === id ? null : state.current },
		freed,
	};

}

// The Show panel's rows for things that aren't library items: models of your own (dropped on the
// page or listed in config.js), and library ids the library doesn't have.
export const YOUR_MODELS = 'Your models';
export const OTHER_CATEGORY = 'Other';

// What the Show panel's rows are worked out from, from the library ([ { id, category, kind } ]: the
// editor's library.js, or the Worker's catalogue): each library id's category, and the category of
// each library item placed as a kind (the tower crane, set up in the P panel), which goes in its
// category's row with the other cranes, not with the site's areas.
export function rowCategories( library ) {

	return {
		categories: new Map( library.map( item => [ item.id, item.category ] ) ),
		kindCategories: new Map( library.filter( item => item.kind ).map( item => [ item.kind, item.category ] ) ),
	};

}

// The id of the Show panel's row an item ({ kind, library }, as placed or as saved) is in, as
// layers.js lists them: 'kind:<kind>' for a kind of its own (a pit, a markup), else
// 'category:<name>' for a library item's category. itemOf( item ): the library id a kind stands for,
// or null (a row of barriers goes with Barriers & fencing: rows.js).
export function showRowOf( item, { categories, kindCategories }, itemOf = () => null ) {

	const of = itemOf( item ) || null;
	if ( item.kind && ! kindCategories.has( item.kind ) && ! of ) return `kind:${ item.kind }`;
	const category = kindCategories.get( item.kind ) ?? categories.get( of ?? item.library ) ?? ( item.library ? OTHER_CATEGORY : YOUR_MODELS );
	return `category:${ category }`;

}

// A row by kind locked or unlocked.
export function setKindLocked( state, kindId, locked ) {

	const rest = state.kindLocks.filter( id => id !== kindId );
	return { ...state, kindLocks: locked ? [ ...rest, kindId ] : rest };

}

// Whether an item ({ layer }) is drawn: its kind row on (kindShown, the Show panel's per-viewer
// eye) and its layer, if it has one, on too.
export function itemShown( item, state, kindShown = true ) {

	if ( ! kindShown ) return false;
	const layer = layerById( state, item?.layer );
	return ! layer || layer.shown;

}

// Whether an item ({ layer }) is on a locked layer, or of a locked kind row (kindOf( item ): its
// row's id, layers.js's layerOf). Such an item can't be selected, moved or deleted at all, unlike
// an item locked by itself, which can still be selected.
export function itemLocked( item, state, kindOf = () => null ) {

	if ( layerById( state, item?.layer )?.locked ) return true;
	const kind = kindOf( item );
	return kind !== null && state.kindLocks.includes( kind );

}

// What colour something ({ layer, colour }) is drawn in: its layer's when its colour is by layer
// ('layer'), white for one by layer on no layer; else its own, through `colours` (a colour's name
// to its '#rrggbb', markup-design.js COLOURS) when it has one there.
export function layerColour( item, state, colours = {} ) {

	if ( item?.colour === BY_LAYER ) return layerById( state, item.layer )?.colour ?? NO_LAYER_COLOUR;
	return colours[ item?.colour ] ?? item?.colour ?? null;

}

// What's on each layer: { [ id ]: count } of `items` ([ { layer } ]).
export function layerCounts( state, items ) {

	const counts = Object.fromEntries( state.layers.map( layer => [ layer.id, 0 ] ) );
	for ( const item of items ) if ( item.layer in counts ) counts[ item.layer ] ++;
	return counts;

}

function cleanName( name ) {

	return typeof name === 'string' ? name.replace( /\s+/g, ' ' ).trim().slice( 0, MAX_NAME ) : '';

}

// `name`, or with " 2", " 3" ... after it if another layer (not `except`) in the same group (or
// none) has it.
function uniqueName( state, name, except = null, group = null ) {

	const taken = new Set( state.layers.filter( layer => layer.id !== except && ( layer.group ?? null ) === group ).map( layer => layer.name ) );
	if ( ! taken.has( name ) ) return name;
	let n = 2;
	while ( taken.has( `${ name } ${ n }` ) ) n ++;
	return `${ name } ${ n }`;

}
